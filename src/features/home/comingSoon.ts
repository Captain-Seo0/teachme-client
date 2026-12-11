import { notify } from '@/lib/dialog';

/** Shown by entry points whose screens another teammate is still building. */
export function showComingSoon() {
  notify('준비 중이에요');
}
