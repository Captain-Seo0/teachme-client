import type { FeedTab } from './types';

/** Feed tabs in display order (Figma TOK-01). */
export const FEED_TABS: { value: FeedTab; label: string }[] = [
  { value: 'recommended', label: '추천' },
  { value: 'popular', label: '일타 피드' },
  { value: 'school', label: '우리 학교' },
  { value: 'following', label: '팔로잉' },
];

/** A view counts as the active video once this share of it is visible. */
export const ACTIVE_VIEW_PERCENT = 80;
