const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 5568 → "1:32:48" (Figma shows H:MM:SS). */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** "24일 (목) 생명과학I 수업" */
export function formatLessonTitle(date: Date, subjectName: string): string {
  return `${date.getDate()}일 (${WEEKDAYS[date.getDay()]}) ${subjectName} 수업`;
}

/** Splits "**bold**" markup (hints, feedback) into pieces. */
export function parseBold(text: string): { text: string; bold: boolean }[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false },
    );
}
