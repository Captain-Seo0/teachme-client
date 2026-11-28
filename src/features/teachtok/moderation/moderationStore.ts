import { useSyncExternalStore } from 'react';

// In-memory block / report state until the server is wired up.
// TODO(server): blocks -> insert/delete user_blocks (the server also removes follows);
//               reports -> insert content_reports; a 23505 (duplicate) error means "already reported".
export type ReportTarget = 'shortform' | 'comment' | 'user';

export const REPORT_REASONS = [
  '스팸 · 광고',
  '부적절하거나 불쾌한 내용',
  '괴롭힘 · 혐오 표현',
  '잘못된 학습 정보',
  '기타',
] as const;

let blocked: ReadonlySet<string> = new Set();
const reported = new Set<string>();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useBlockedIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => blocked);
}

export function blockUser(userId: string) {
  blocked = new Set(blocked).add(userId);
  emit();
}

export function unblockUser(userId: string) {
  const next = new Set(blocked);
  next.delete(userId);
  blocked = next;
  emit();
}

export function submitReport(target: ReportTarget, targetId: string, _reason: string) {
  reported.add(`${target}:${targetId}`);
}

export function hasReported(target: ReportTarget, targetId: string): boolean {
  return reported.has(`${target}:${targetId}`);
}
