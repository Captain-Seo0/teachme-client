import type { AiStudent } from '@/types/profile';

// Pure calculations for the MY page. Kept free of supabase/React so they are easy to change and check.

/** One ended lesson with its report (if any), as read from `lessons` + `lesson_reports`. */
export type EndedLesson = {
  id: string;
  subject_name: string;
  ai_student: AiStudent | null;
  started_at: string | null;
  ended_at: string | null;
  duration_sec: number | null;
  created_at: string;
  report: {
    status: string;
    understanding: number | null;
    summary: string | null;
    unit_title: string | null;
    concept_results: unknown;
  } | null;
};

export type RecentLesson = {
  id: string;
  dateLabel: string; // YYYY.MM.DD (KST)
  subject: string;
  title: string;
  summary: string | null;
  minutes: number | null;
  understanding: number | null;
  aiStudent: AiStudent | null;
};

export type MyStats = {
  totalHours: number;
  totalMinutes: number;
  lessonCount: number;
  averageUnderstanding: number;
  filledGaps: number;
  streakDays: number;
  recent: RecentLesson[];
};

/** Fixed text the server writes when a lesson ended without any explanation; not worth showing as a review. */
export const EMPTY_SUMMARY = '설명한 내용이 없어요.';
export const RECENT_COUNT = 3;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of an instant in Korea time. */
function kstDayKey(ms: number): string {
  return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function endedAtMs(l: EndedLesson): number {
  return Date.parse(l.ended_at ?? l.started_at ?? l.created_at);
}

const isDone = (l: EndedLesson) => l.report?.status === 'done';

/** Sum of the ended lessons' duration. */
export function totalTeachingSeconds(lessons: EndedLesson[]): number {
  return lessons.reduce((sum, l) => sum + Math.max(0, l.duration_sec ?? 0), 0);
}

/** Average of `understanding` (0~100) over done reports, rounded. 0 when there is none. */
export function averageUnderstanding(lessons: EndedLesson[]): number {
  const scores = lessons
    .filter(isDone)
    .map((l) => l.report?.understanding)
    .filter((v): v is number => typeof v === 'number');
  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/**
 * "메운 개념 구멍" — the single place that defines it. Counted as the concepts judged `correct`
 * in done reports (`lesson_reports.concept_results = [{ concept, status: correct|vague|missing|misconception, ... }]`).
 * Change this function if the definition changes (e.g. only concepts that improved from a weak status).
 */
export function countFilledGaps(lessons: EndedLesson[]): number {
  let count = 0;
  for (const l of lessons) {
    const results = l.report?.concept_results;
    if (!isDone(l) || !Array.isArray(results)) continue;
    for (const item of results as unknown[]) {
      if (item && typeof item === 'object' && (item as { status?: unknown }).status === 'correct') count += 1;
    }
  }
  return count;
}

/**
 * Consecutive days with at least one ended lesson (Korea time), counted back from today,
 * or from yesterday when there is none today yet. 0 without lessons.
 */
export function streakDays(lessons: EndedLesson[], now: number = Date.now()): number {
  const days = new Set(lessons.map((l) => kstDayKey(endedAtMs(l))));
  let cursor = now;
  if (!days.has(kstDayKey(cursor))) cursor -= DAY_MS;
  let streak = 0;
  while (days.has(kstDayKey(cursor))) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}

function toRecent(l: EndedLesson): RecentLesson {
  const summary = l.report?.summary?.trim();
  const done = isDone(l);
  return {
    id: l.id,
    dateLabel: kstDayKey(endedAtMs(l)).replace(/-/g, '.'),
    subject: l.subject_name,
    title: l.report?.unit_title?.trim() || l.subject_name,
    summary: done && summary && summary !== EMPTY_SUMMARY ? summary : null,
    minutes: l.duration_sec ? Math.max(1, Math.round(l.duration_sec / 60)) : null,
    understanding: done && typeof l.report?.understanding === 'number' ? l.report.understanding : null,
    aiStudent: l.ai_student,
  };
}

export function computeMyStats(lessons: EndedLesson[], now: number = Date.now()): MyStats {
  const seconds = totalTeachingSeconds(lessons);
  const recent = [...lessons].sort((a, b) => endedAtMs(b) - endedAtMs(a)).slice(0, RECENT_COUNT);
  return {
    totalHours: Math.floor(seconds / 3600),
    totalMinutes: Math.floor((seconds % 3600) / 60),
    lessonCount: lessons.length,
    averageUnderstanding: averageUnderstanding(lessons),
    filledGaps: countFilledGaps(lessons),
    streakDays: streakDays(lessons, now),
    recent: recent.map(toRecent),
  };
}
