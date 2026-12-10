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

// ---------------------------------------------------------------------------
// Teaching session + report. Mirrors teachme-server docs/db-schema.md
// (`lesson_questions`, `lesson_memos`, `lesson_reports`, `material_chunks`) and
// docs/api-spec.md (`sessions`, `materials`).
// ---------------------------------------------------------------------------

/** `lessons` columns added for the live session. */
export type LessonSession = Lesson & {
  started_at: string | null;
  ended_at: string | null;
  duration_sec: number | null;
  used_hint: boolean;
};

export type SessionQuestion = {
  id: string;
  seq: number;
  text: string;
  asked_at_sec: number;
};

/** `POST /sessions/turn` → `event`. */
export type SessionEvent =
  | { type: 'listening' }
  | { type: 'question'; question: SessionQuestion }
  /** `next_question`: the next question, shown right after the reaction (null when none is left). */
  | { type: 'understood'; text: string; next_question?: SessionQuestion | null }
  | { type: 'retry' };

/**
 * Where the lesson stands, decided by the server (start / turn / nudge responses).
 * asking = a question waits, listening = the user explains, finished = all questions asked and answered.
 */
export type LessonState = {
  phase: 'asking' | 'listening' | 'finished';
  asked: number;
  planned: number;
};

export type StartSessionResponse = {
  lesson_id: string;
  status: 'live';
  started_at: string;
  planned_questions: number;
  asked_questions: number;
  /** Older servers leave it out. */
  state?: LessonState;
};

export type MemoMode = 'handwriting' | 'keyboard';
export type StrokeColor = 'black' | 'red' | 'blue';
export type StrokeWidth = 1 | 2 | 3;

export type MemoStroke = {
  id: string;
  color: StrokeColor;
  width: StrokeWidth;
  points: { x: number; y: number }[];
};

/** `lesson_memos` row body (one memo per lesson). */
export type LessonMemo = {
  mode: MemoMode;
  strokes: MemoStroke[];
  text: string;
};

export type ReportStatus = 'pending' | 'processing' | 'done' | 'failed';

export type Evidence = { page: number; quote: string | null } | null;

export type ReportQuestion = SessionQuestion & {
  result: 'solved' | 'blocked';
  my_answer: string;
  hint_used: boolean;
};

export type WeakConcept = {
  concept: string;
  feedback: string;
  needs_review: boolean;
  evidence: Evidence;
};

export type ConceptStatus = 'correct' | 'vague' | 'missing' | 'misconception';

export type LessonReport = {
  subject_name: string;
  unit_title: string | null;
  ai_student: AiStudent;
  ai_student_name: string;
  started_at: string | null;
  duration_sec: number;
  used_hint: boolean;
  understanding: number;
  planned_questions: number;
  questions: ReportQuestion[];
  weak_concepts: WeakConcept[];
  concept_results: { concept: string; status: ConceptStatus; reason: string; evidence: Evidence }[];
  summary: string | null;
};

/** `POST /sessions/report`. `report` is present only when `status` is `done`. */
export type ReportResponse = {
  lesson_id: string;
  status: ReportStatus;
  error?: string | null;
  report?: LessonReport;
};

export type MaterialChunk = {
  material_id: string;
  page: number;
  chunk_index: number;
  content: string;
};

export type ShortformStatus = 'selecting' | 'rendering' | 'ready' | 'failed';

/** One highlight short-form of a lesson (`shorts` Edge Function). */
export type ShortformInfo = {
  id: string;
  lesson_id: string;
  status: ShortformStatus;
  title: string;
  duration_sec: number | null;
  error_code?: string | null;
  published_at?: string | null;
};

/** `POST /shorts` (202). */
export type CreateShortResponse = { shortform: ShortformInfo; poll_after_ms: number };

/** `GET /shorts?lesson_id=`. `shortform` is null until one is requested. */
export type ShortStatusResponse = { shortform: ShortformInfo | null };
