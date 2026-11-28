import { supabase } from '@/lib/supabase';
import type { Subject } from '@/types/lesson';

/** Failure with a Korean message that is safe to show to the user. */
export class SubjectServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SubjectServiceError';
  }
}

let cache: Subject[] | null = null;

/** Reads the fixed subject list once and keeps it in memory; searching happens on the client. */
export async function fetchSubjects(): Promise<Subject[]> {
  if (cache) return cache;
  const { data, error } = await supabase.from('subjects').select('id, name').order('name');
  if (error) {
    throw new SubjectServiceError(
      /network|fetch/i.test(error.message) ? '네트워크 연결을 확인해 주세요.' : '과목 목록을 불러오지 못했어요.',
    );
  }
  cache = (data ?? []) as Subject[];
  return cache;
}
