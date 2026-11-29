import { ApiError, callFunction } from '@/lib/api';
import type { CreateShortResponse, ShortformInfo, ShortStatusResponse } from '@/types/lesson';

// Highlight short-form of a finished lesson. Endpoints: teachme-server docs/api-spec.md (`shorts`).
// `POST /shorts` starts the job (202); `GET /shorts?lesson_id=` reports progress.
// selecting → rendering → ready | failed. A ready short shows up in the TeachTok feed.

/** Failure with a Korean message that is safe to show to the user. */
export class ShortsServiceError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = 'ShortsServiceError';
  }
}

export const DEFAULT_SHORTS_ERROR = '숏폼을 만들지 못했어요. 잠시 후 다시 시도해 주세요.';

const MESSAGES: Record<string, string> = {
  report_not_ready: '리포트가 아직 준비되지 않았어요. 잠시 후 다시 시도해 주세요.',
  lesson_not_ended: '수업을 먼저 끝내 주세요.',
  lesson_not_found: '수업을 찾을 수 없어요.',
  no_highlight_found: '숏폼으로 만들 만큼 설명이 충분하지 않아요. 15초 이상 설명하면 만들 수 있어요.',
  render_request_failed: '영상 제작을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
  server_misconfigured: '숏폼 서버 설정이 아직 끝나지 않았어요.',
};

/** What to tell the user when a short ended as `failed` (the server's `error_code`). */
const FAILED_MESSAGES: Record<string, string> = {
  render_failed: '영상을 만드는 중에 문제가 생겼어요. 다시 만들어 볼까요?',
  store_failed: '완성된 영상을 저장하지 못했어요. 다시 만들어 볼까요?',
  audio_unavailable: '녹음 파일을 불러오지 못했어요. 다시 만들어 볼까요?',
};

export function failedMessage(errorCode: string | null | undefined): string {
  return (errorCode && FAILED_MESSAGES[errorCode]) || '영상을 만들지 못했어요. 다시 만들어 볼까요?';
}

function toServiceError(e: unknown): ShortsServiceError {
  if (e instanceof ShortsServiceError) return e;
  if (e instanceof ApiError) {
    if (e.status === undefined) return new ShortsServiceError('네트워크 연결을 확인해 주세요.', 'network');
    return new ShortsServiceError((e.code && MESSAGES[e.code]) || DEFAULT_SHORTS_ERROR, e.code);
  }
  return new ShortsServiceError(DEFAULT_SHORTS_ERROR);
}

/** The lesson's short-form, or null when none was requested yet. */
export async function fetchShortStatus(lessonId: string): Promise<ShortformInfo | null> {
  try {
    const res = await callFunction<ShortStatusResponse>(`shorts?lesson_id=${encodeURIComponent(lessonId)}`, undefined, 'GET');
    return res.shortform;
  } catch (e) {
    throw toServiceError(e);
  }
}

/** Starts the job. If one already exists (409) the existing one is returned instead of an error. */
export async function startShort(lessonId: string, targetDurationSec = 45): Promise<ShortformInfo> {
  try {
    const res = await callFunction<CreateShortResponse>('shorts', {
      lesson_id: lessonId,
      target_duration_sec: targetDurationSec,
    });
    return res.shortform;
  } catch (e) {
    if (e instanceof ApiError && e.code === 'shortform_already_exists') {
      const existing = await fetchShortStatus(lessonId);
      if (existing) return existing;
    }
    throw toServiceError(e);
  }
}
