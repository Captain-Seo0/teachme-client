/** 1234 -> "1.2K" style counts for the side buttons. */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, '')}K`;
  return `${Math.floor(n / 1000)}K`;
}

/** Stable avatar picture for a user id until profiles carry their own choice. */
export function avatarIndexFor(userId: string, count: number): number {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return h % count;
}

/** "2일 전" style label for comment timestamps. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const sec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (sec < 60) return '방금 전';
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
  return `${Math.floor(sec / 86400)}일 전`;
}

/** Profile stat: "2,847" below 10,000, then "4.5만". */
export function formatStat(n: number): string {
  if (n < 10000) return n.toLocaleString('en-US');
  return `${trimZero((n / 10000).toFixed(1))}만`;
}

/** View count on a short card: "7.8천", "12.4만". */
export function formatViews(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${trimZero((n / 1000).toFixed(1))}천`;
  return `${trimZero((n / 10000).toFixed(1))}만`;
}

function trimZero(s: string): string {
  return s.replace(/\.0$/, '');
}
