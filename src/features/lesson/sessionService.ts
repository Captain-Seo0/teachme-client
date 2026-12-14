import { ApiError, callFunction } from '@/lib/api';
import { LESSON_MATERIALS_BUCKET } from '@/features/lesson/constants';
import { supabase } from '@/lib/supabase';
import type {
  LessonMaterial,
  LessonMemo,
  LessonSession,
  LessonState,
  MaterialChunk,
  ReportResponse,
  SessionEvent,
  StartSessionResponse,
} from '@/types/lesson';

// All calls for the live lesson and the report. Endpoints: teachme-server docs/api-spec.md
// (`sessions/*`, `materials`). Tables read directly with RLS: lessons, lesson_materials,
// material_chunks, lesson_memos.

/** Failure with a Korean message that is safe to show to the user. */
export class SessionServiceError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = 'SessionServiceError';
  }
}

const NETWORK_MESSAGE = '네트워크 연결을 확인해 주세요.';

function toServiceError(e: unknown, fallback: string): SessionServiceError {
  if (e instanceof SessionServiceError) return e;
  if (e instanceof ApiError) {
    if (e.code === 'request_failed') return new SessionServiceError(fallback, e.code); // not a network problem
    if (e.status === undefined) return new SessionServiceError(NETWORK_MESSAGE, 'network');
    if (e.code === 'lesson_not_found') return new SessionServiceError('수업을 찾을 수 없어요.', e.code);
    if (e.code?.startsWith('ai_')) return new SessionServiceError('AI 학생이 잠깐 멈췄어요. 잠시 후 다시 시도해 주세요.', e.code);
    return new SessionServiceError(fallback, e.code);
  }
  return new SessionServiceError(fallback);
}

export type SessionMaterial = Pick<LessonMaterial, 'id' | 'file_name' | 'file_path' | 'mime_type' | 'processing_status'>;

export type LessonForSession = {
  lesson: LessonSession;
  materials: SessionMaterial[];
};

const MATERIAL_COLUMNS = 'id, file_name, file_path, mime_type, processing_status';

export async function fetchLessonForSession(lessonId: string): Promise<LessonForSession> {
  const [lessonRes, materialsRes] = await Promise.all([
    supabase.from('lessons').select('*').eq('id', lessonId).maybeSingle(),
    supabase
      .from('lesson_materials')
      .select(MATERIAL_COLUMNS)
      .eq('lesson_id', lessonId)
      .order('created_at'),
  ]);
  if (lessonRes.error || materialsRes.error) throw new SessionServiceError(NETWORK_MESSAGE, 'network');
  if (!lessonRes.data) throw new SessionServiceError('수업을 찾을 수 없어요.', 'lesson_not_found');
  return { lesson: lessonRes.data as LessonSession, materials: materialsRes.data ?? [] };
}

/** Starts material processing (RAG). Safe to call again; failures are ignored (the lesson still works). */
export async function startMaterialProcessing(lessonId: string): Promise<void> {
  try {
    await callFunction('materials', { lesson_id: lessonId });
  } catch (e) {
    console.warn('[lesson] material processing could not start', e);
  }
}

/** Processing state of the lesson's materials (polled by the ready screen). */
export async function fetchMaterialStatuses(lessonId: string): Promise<SessionMaterial[]> {
  const { data, error } = await supabase
    .from('lesson_materials')
    .select(MATERIAL_COLUMNS)
    .eq('lesson_id', lessonId)
    .order('created_at');
  if (error) throw new SessionServiceError(NETWORK_MESSAGE, 'network');
  return (data ?? []) as SessionMaterial[];
}

/** Short-lived link to the original file in the private `lesson-materials` bucket (in-lesson viewer). */
export async function getMaterialUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage.from(LESSON_MATERIALS_BUCKET).createSignedUrl(filePath, 60 * 60);
  if (error || !data?.signedUrl) throw new SessionServiceError('자료를 열지 못했어요.', error?.name);
  return data.signedUrl;
}

/** Processed material text, in page order (kept for debugging what the AI student reads). */
export async function fetchMaterialChunks(lessonId: string): Promise<MaterialChunk[]> {
  const { data, error } = await supabase
    .from('material_chunks')
    .select('material_id, page, chunk_index, content')
    .eq('lesson_id', lessonId)
    .order('chunk_index');
  if (error) throw new SessionServiceError(NETWORK_MESSAGE, 'network');
  return (data ?? []) as MaterialChunk[];
}

export async function startSession(lessonId: string): Promise<StartSessionResponse> {
  try {
    return await callFunction<StartSessionResponse>('sessions/start', { lesson_id: lessonId });
  } catch (e) {
    throw toServiceError(e, '수업을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

export type SpeechChunk = {
  uri: string;
  startSec: number;
  endSec: number;
  /** Where the voice starts / ends inside the recording (ms from the file start). Null when the device gives no mic level. */
  speechStartMs?: number | null;
  speechEndMs?: number | null;
};

/**
 * `sessions/turn` response. `ignored` sits next to `event` (not inside it): the server sets it, together with
 * `event.type = 'retry'` and an empty transcript, for chunks with no speech or an STT hallucination.
 */
export type TurnResponse = { transcript: string; event: SessionEvent; ignored?: boolean; state?: LessonState };

const AUDIO_BUCKET = 'lesson-audio';

/**
 * File type of a recording. On the web the uri is `blob:https://host/<id>` (no extension), so the blob's own
 * type comes first; the uri extension is used only when it is a real audio extension (native file:// uris).
 */
function audioFormat(blobType: string, uri: string): { ext: string; mime: string } {
  const type = blobType.split(';')[0].trim().toLowerCase();
  if (type.includes('webm')) return { ext: 'webm', mime: 'audio/webm' };
  if (type.includes('ogg')) return { ext: 'webm', mime: 'audio/webm' };
  if (type.includes('wav')) return { ext: 'wav', mime: 'audio/wav' };
  if (type.includes('mpeg')) return { ext: 'mp3', mime: 'audio/mpeg' };
  if (type.includes('mp4') || type.includes('m4a') || type.includes('aac')) return { ext: 'm4a', mime: 'audio/m4a' };
  const last = uri.split('?')[0].split('#')[0].split('/').pop() ?? '';
  const uriExt = last.includes('.') ? (last.split('.').pop() ?? '').toLowerCase() : '';
  if (uriExt === 'webm') return { ext: 'webm', mime: 'audio/webm' };
  if (uriExt === 'wav') return { ext: 'wav', mime: 'audio/wav' };
  if (uriExt === 'mp3') return { ext: 'mp3', mime: 'audio/mpeg' };
  return { ext: 'm4a', mime: 'audio/m4a' };
}

/**
 * Sends one recorded explanation chunk. The server transcribes it and returns the AI student's reaction.
 * The recording goes straight to Storage first and `sessions/turn` gets only its path: a multipart audio body
 * sent to the Edge Function was sometimes blocked by the gateway firewall (403 with no CORS header).
 */
export async function sendTurn(lessonId: string, chunk: SpeechChunk): Promise<TurnResponse> {
  const [{ data: sessionData }, recorded] = await Promise.all([
    supabase.auth.getSession(),
    fetch(chunk.uri)
      .then((r) => r.blob())
      .catch(() => null),
  ]);
  if (!recorded) throw new SessionServiceError('녹음 파일을 읽지 못했어요.', 'audio_read_failed');
  const userId = sessionData.session?.user.id;
  if (!userId) throw new SessionServiceError('다시 로그인해 주세요.', 'unauthorized');
  const { ext, mime } = audioFormat(recorded.type, chunk.uri);
  const audio = await recorded.arrayBuffer();

  // Same path the server used before: {user_id}/{lesson_id}/{start_sec}.{ext} (upsert: a retry overwrites it).
  const audioPath = `${userId}/${lessonId}/${String(chunk.startSec).padStart(5, '0')}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(AUDIO_BUCKET)
    .upload(audioPath, audio, { contentType: mime, upsert: true });
  if (uploadError) {
    const network = /network|fetch/i.test(uploadError.message ?? '');
    throw new SessionServiceError(network ? NETWORK_MESSAGE : 'AI 학생에게 전달하지 못했어요.', 'audio_upload_failed');
  }

  const body: Record<string, unknown> = {
    lesson_id: lessonId,
    audio_path: audioPath,
    start_sec: chunk.startSec,
    end_sec: chunk.endSec,
  };
  // Lets the server cut the quiet parts out of the highlight short.
  if (chunk.speechStartMs != null && chunk.speechEndMs != null && chunk.speechEndMs > chunk.speechStartMs) {
    body.speech_start_ms = chunk.speechStartMs;
    body.speech_end_ms = chunk.speechEndMs;
  }
  try {
    return await callFunction<TurnResponse>('sessions/turn', body);
  } catch (e) {
    throw toServiceError(e, 'AI 학생에게 전달하지 못했어요.');
  }
}

/** The AI student speaks first: once at the start, or after the user has been quiet (`sessions/nudge`). */
export async function requestNudge(
  lessonId: string,
  reason: 'opening' | 'silence',
): Promise<{ event: SessionEvent; state?: LessonState }> {
  try {
    return await callFunction<{ event: SessionEvent; state?: LessonState }>('sessions/nudge', {
      lesson_id: lessonId,
      reason,
    });
  } catch (e) {
    throw toServiceError(e, 'AI 학생이 잠깐 멈췄어요.');
  }
}

export async function requestHint(lessonId: string, questionId?: string): Promise<string> {
  try {
    const res = await callFunction<{ hint: string }>('sessions/hint', { lesson_id: lessonId, question_id: questionId });
    return res.hint;
  } catch (e) {
    throw toServiceError(e, '힌트를 불러오지 못했어요.');
  }
}

export async function saveMemo(userId: string, lessonId: string, memo: LessonMemo): Promise<void> {
  const { error } = await supabase
    .from('lesson_memos')
    .upsert({ lesson_id: lessonId, user_id: userId, mode: memo.mode, strokes: memo.strokes, text: memo.text });
  if (error) throw new SessionServiceError('메모를 저장하지 못했어요.', error.code);
}

export async function endSession(lessonId: string, durationSec: number, memo?: LessonMemo): Promise<void> {
  try {
    await callFunction('sessions/end', { lesson_id: lessonId, duration_sec: Math.max(0, Math.round(durationSec)), memo });
  } catch (e) {
    throw toServiceError(e, '수업을 저장하지 못했어요. 다시 시도해 주세요.');
  }
}

export async function fetchReport(lessonId: string): Promise<ReportResponse> {
  try {
    return await callFunction<ReportResponse>('sessions/report', { lesson_id: lessonId });
  } catch (e) {
    throw toServiceError(e, '리포트를 불러오지 못했어요.');
  }
}
