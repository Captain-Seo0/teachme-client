// Mirrors teachme-server docs/db-schema.md (`subjects`, `lessons`, `lesson_materials`).
import type { AiStudent } from './profile';

export type Subject = {
  id: string;
  name: string;
};

export type LessonStatus = 'setup' | 'live' | 'ended';

export type Lesson = {
  id: string;
  user_id: string;
  /** Free text (1~50 chars, trimmed). Not a foreign key to `subjects`. */
  subject_name: string;
  ai_student: AiStudent | null;
  status: LessonStatus;
  created_at: string;
  updated_at: string;
};

export type MaterialMime = 'application/pdf' | 'image/png' | 'image/jpeg';

export type MaterialStatus = 'pending' | 'processing' | 'done' | 'failed';

export type LessonMaterial = {
  id: string;
  lesson_id: string;
  user_id: string;
  /** `{user_id}/{lesson_id}/{uuid}.{ext}` in the private `lesson-materials` bucket. */
  file_path: string;
  /** Original file name. */
  file_name: string;
  mime_type: MaterialMime;
  size_bytes: number;
  /** The range to teach from this material (max 200 chars). */
  note: string | null;
  processing_status: MaterialStatus;
  created_at: string;
};
