import { supabase } from '@/lib/supabase';

import type { EndedLesson } from './stats';

export class MyPageError extends Error {}

type LessonRow = Omit<EndedLesson, 'report'> & {
  // lesson_reports.lesson_id is its primary key, so PostgREST embeds one row (an array on older setups).
  lesson_reports: EndedLesson['report'] | EndedLesson['report'][] | null;
};

/** All of my ended lessons with their reports (RLS limits both tables to the owner). */
export async function fetchEndedLessons(userId: string): Promise<EndedLesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select(
      'id, subject_name, ai_student, started_at, ended_at, duration_sec, created_at, ' +
        'lesson_reports(status, understanding, summary, unit_title, concept_results)',
    )
    .eq('user_id', userId)
    .eq('status', 'ended')
    .order('ended_at', { ascending: false });
  if (error) throw new MyPageError('수업 기록을 불러오지 못했어요.');
  return ((data ?? []) as unknown as LessonRow[]).map(({ lesson_reports, ...lesson }) => ({
    ...lesson,
    report: Array.isArray(lesson_reports) ? (lesson_reports[0] ?? null) : lesson_reports,
  }));
}

/** Follower count only (`get_teachtok_profile` aggregates `follows`, which the client cannot read directly). */
export async function fetchFollowerCount(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc('get_teachtok_profile', { p_user_id: userId });
  if (error) throw new MyPageError('팔로워 수를 불러오지 못했어요.');
  const row = (Array.isArray(data) ? data[0] : data) as { follower_count?: number } | null;
  return row?.follower_count ?? 0;
}
