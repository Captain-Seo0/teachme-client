import { supabase } from '@/lib/supabase';
import type { Lesson, MaterialMime } from '@/types/lesson';
import type { AiStudent } from '@/types/profile';

import {
  LESSON_MATERIALS_BUCKET,
  MAX_MATERIAL_BYTES,
  MAX_MATERIALS,
  MAX_NOTE_LENGTH,
  MIME_EXTENSION,
} from './constants';
import {
  EMPTY_FILE_MESSAGE,
  TOO_LARGE_MESSAGE,
  TOO_MANY_MESSAGE,
  normalizeSubjectName,
  randomId,
} from './materialValidation';

/** Failure with a Korean message that is safe to show to the user. */
export class LessonServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LessonServiceError';
  }
}

const NETWORK_MESSAGE = '네트워크 연결을 확인해 주세요.';
const GENERIC_MESSAGE = '수업을 만들지 못했어요. 잠시 후 다시 시도해 주세요.';
const UPLOAD_MESSAGE = '자료 업로드에 실패했어요. 잠시 후 다시 시도해 주세요.';

function messageFor(error: { code?: string; message?: string }, fallback: string): string {
  if (/network|fetch/i.test(error.message ?? '')) return NETWORK_MESSAGE;
  if (error.code === '23514') {
    return /at most 5 materials/i.test(error.message ?? '') ? TOO_MANY_MESSAGE : '입력한 정보를 다시 확인해 주세요.';
  }
  return fallback;
}

export type LessonMaterialDraft = {
  /** Local file uri (from the document picker). */
  uri: string;
  /** Original file name, stored as `file_name`. */
  name: string;
  mime: MaterialMime;
  /** Size reported by the picker, only used for the progress hint (the real size is measured at upload). */
  size?: number;
  note: string;
};

export type NewLessonInput = {
  subjectName: string;
  aiStudent: AiStudent;
  materials: LessonMaterialDraft[];
};

/** Called when uploads start and after each one finishes: `current` is the 1-based file now in progress. */
export type UploadProgress = (current: number, total: number, file: { name: string; size?: number }) => void;

/**
 * Creates the lesson in one go: insert lessons row → upload every file → insert lesson_materials rows.
 * Any failure rolls back (uploaded files and the lessons row are deleted) and throws LessonServiceError.
 * `processing_status` is left to its default (`pending`).
 */
export async function createLesson(
  userId: string,
  input: NewLessonInput,
  onProgress?: UploadProgress,
): Promise<{ lessonId: string }> {
  const subjectName = normalizeSubjectName(input.subjectName);
  if (!subjectName) throw new LessonServiceError('과목명은 1~50자로 입력해 주세요.');
  if (input.materials.length > MAX_MATERIALS) throw new LessonServiceError(TOO_MANY_MESSAGE);

  const { data: lesson, error: lessonError } = await supabase
    .from('lessons')
    .insert({ user_id: userId, subject_name: subjectName, ai_student: input.aiStudent })
    .select()
    .single();
  if (lessonError || !lesson) throw new LessonServiceError(messageFor(lessonError ?? {}, GENERIC_MESSAGE));
  const lessonId = (lesson as Lesson).id;

  const uploadedPaths: string[] = [];
  try {
    // All files upload at the same time (at most 5), so the wait is the slowest file, not the sum.
    const total = input.materials.length;
    let done = 0;
    const report = () => {
      const next = input.materials[Math.min(done, total - 1)];
      if (next) onProgress?.(Math.min(done + 1, total), total, { name: next.name, size: next.size });
    };
    report();

    // allSettled: on a failure, wait for the other uploads to finish so the rollback removes them too.
    const results = await Promise.allSettled(
      input.materials.map(async (material) => {
        const body = await (await fetch(material.uri)).arrayBuffer();
        if (body.byteLength === 0) throw new LessonServiceError(EMPTY_FILE_MESSAGE);
        if (body.byteLength > MAX_MATERIAL_BYTES) throw new LessonServiceError(TOO_LARGE_MESSAGE);

        // The original name never goes into the storage path.
        const filePath = `${userId}/${lessonId}/${randomId()}.${MIME_EXTENSION[material.mime]}`;
        const { error: uploadError } = await supabase.storage
          .from(LESSON_MATERIALS_BUCKET)
          .upload(filePath, body, { contentType: material.mime });
        if (uploadError) throw new LessonServiceError(messageFor(uploadError, UPLOAD_MESSAGE));
        uploadedPaths.push(filePath);
        done += 1;
        report();

        const note = material.note.trim().slice(0, MAX_NOTE_LENGTH);
        return {
          lesson_id: lessonId,
          user_id: userId,
          file_path: filePath,
          file_name: material.name.slice(0, 255),
          mime_type: material.mime,
          size_bytes: body.byteLength,
          note: note.length > 0 ? note : null,
        };
      }),
    );
    const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (failed) throw failed.reason;
    const rows = results.map((r) => (r as PromiseFulfilledResult<Record<string, unknown>>).value);

    const { error: insertError } = await supabase.from('lesson_materials').insert(rows);
    if (insertError) throw new LessonServiceError(messageFor(insertError, GENERIC_MESSAGE));
    return { lessonId };
  } catch (e) {
    await rollback(lessonId, uploadedPaths);
    if (e instanceof LessonServiceError) throw e;
    const message = e instanceof Error ? e.message : '';
    throw new LessonServiceError(/network|fetch/i.test(message) ? NETWORK_MESSAGE : GENERIC_MESSAGE);
  }
}

/** Best effort: remove uploaded files, then the lessons row (materials rows cascade). */
async function rollback(lessonId: string, uploadedPaths: string[]): Promise<void> {
  try {
    if (uploadedPaths.length > 0) {
      await supabase.storage.from(LESSON_MATERIALS_BUCKET).remove(uploadedPaths);
    }
  } catch {
    // Nothing more can be done; the lessons row below is still removed.
  }
  try {
    await supabase.from('lessons').delete().eq('id', lessonId);
  } catch {
    // Ignored: the user can retry, which creates a fresh lesson.
  }
}
