import { useSyncExternalStore } from 'react';

import { fetchBlockedIds, sendReport, setBlocked } from '../api';

// Block / report state. The set is the local mirror of user_blocks; changes are sent through api.ts
// (a no-op while EXPO_PUBLIC_TEACHTOK_MOCK is on).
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

/** Replaces the mirror with the server's list (called when the feed opens). */
export async function loadBlockedIds() {
  blocked = new Set(await fetchBlockedIds());
  emit();
}

/** Blocks on the server first; the local set (and so the UI) only changes when that succeeds. */
export async function blockUser(userId: string) {
  await setBlocked(userId, true);
  blocked = new Set(blocked).add(userId);
  emit();
}

export async function unblockUser(userId: string) {
  await setBlocked(userId, false);
  const next = new Set(blocked);
  next.delete(userId);
  blocked = next;
  emit();
}

export async function submitReport(target: ReportTarget, targetId: string, reason: string) {
  await sendReport(target, targetId, reason);
  reported.add(`${target}:${targetId}`);
}

export function hasReported(target: ReportTarget, targetId: string): boolean {
  return reported.has(`${target}:${targetId}`);
}
