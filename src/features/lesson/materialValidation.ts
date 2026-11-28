import type { MaterialMime } from '@/types/lesson';

import {
  ALLOWED_MIME,
  EXTENSION_MIME,
  MAX_MATERIAL_BYTES,
  MAX_MATERIAL_MB,
  MAX_MATERIALS,
  MAX_SUBJECT_LENGTH,
} from './constants';

export const UNSUPPORTED_FORMAT_MESSAGE = 'PDF로 변환해서 올려주세요. (PDF, PNG, JPG만 올릴 수 있어요)';
export const TOO_LARGE_MESSAGE = `파일은 ${MAX_MATERIAL_MB}MB 이하만 올릴 수 있어요.`;
export const EMPTY_FILE_MESSAGE = '비어 있는 파일은 올릴 수 없어요.';
export const TOO_MANY_MESSAGE = `자료는 최대 ${MAX_MATERIALS}개까지 올릴 수 있어요.`;

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

/** Resolves the mime type from the picker value, falling back to the file extension. Null when unsupported. */
export function resolveMime(name: string, mimeType?: string | null): MaterialMime | null {
  const reported = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  if (reported && (ALLOWED_MIME as readonly string[]).includes(reported)) return reported as MaterialMime;
  // Some pickers report generic types (application/octet-stream); trust the extension only then.
  if (!reported || reported === 'application/octet-stream') return EXTENSION_MIME[extensionOf(name)] ?? null;
  return null;
}

export type FileCheck = { ok: true; mime: MaterialMime } | { ok: false; message: string };

/** Checks one picked file against the format and size rules. `size` may be unknown (re-checked at upload). */
export function checkPickedFile(name: string, size: number | undefined, mimeType?: string | null): FileCheck {
  const mime = resolveMime(name, mimeType);
  if (!mime) return { ok: false, message: UNSUPPORTED_FORMAT_MESSAGE };
  if (size !== undefined && size <= 0) return { ok: false, message: EMPTY_FILE_MESSAGE };
  if (size !== undefined && size > MAX_MATERIAL_BYTES) return { ok: false, message: TOO_LARGE_MESSAGE };
  return { ok: true, mime };
}

export function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return '';
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

/** Trimmed subject name when valid (1~50 chars), otherwise null. */
export function normalizeSubjectName(raw: string): string | null {
  const value = raw.trim();
  const length = Array.from(value).length;
  return length >= 1 && length <= MAX_SUBJECT_LENGTH ? value : null;
}

/** RFC 4122 v4 id for storage file names (no crypto dependency; not used for security). */
export function randomId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
