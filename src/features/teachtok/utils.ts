/** 1234 -> "1.2K" style counts for the side buttons. */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, '')}K`;
  return `${Math.floor(n / 1000)}K`;
}
