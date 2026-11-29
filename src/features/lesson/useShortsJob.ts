import { useCallback, useEffect, useRef, useState } from 'react';

import type { ShortformInfo } from '@/types/lesson';

import {
  DEFAULT_SHORTS_ERROR,
  failedMessage,
  fetchShortStatus,
  ShortsServiceError,
  startShort,
} from './shortsService';

const POLL_MS = 5000;
const MAX_WAIT_MS = 10 * 60 * 1000;

export type ShortsPhase = 'idle' | 'working' | 'ready' | 'failed';

export type ShortsUi = {
  phase: ShortsPhase;
  /** Error / hint text for the user. */
  message: string | null;
  /** Start (or retry) the job. */
  start: () => void;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Progress of the lesson's highlight short-form: asks the server once on mount (so coming back to the
 * report shows the real state), starts the job on `start`, then polls until it is ready or failed.
 */
export function useShortsJob(lessonId: string): ShortsUi {
  const [phase, setPhase] = useState<ShortsPhase>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const alive = useRef(true);
  const watching = useRef(false);

  /** Applies the server state. Returns true once the job reached an end (ready / failed). */
  const settle = useCallback((info: ShortformInfo | null): boolean => {
    if (!info) return false;
    if (info.status === 'ready') {
      setPhase('ready');
      setMessage(null);
      return true;
    }
    if (info.status === 'failed') {
      setPhase('failed');
      setMessage(failedMessage(info.error_code));
      return true;
    }
    setPhase('working');
    return false;
  }, []);

  const watch = useCallback(async () => {
    if (watching.current) return;
    watching.current = true;
    const startedAt = Date.now();
    try {
      while (alive.current && Date.now() - startedAt < MAX_WAIT_MS) {
        await sleep(POLL_MS);
        if (!alive.current) return;
        try {
          if (settle(await fetchShortStatus(lessonId))) return;
        } catch {
          // A network blip must not stop the job: try again on the next tick.
        }
      }
      if (alive.current) {
        setPhase('failed');
        setMessage('시간이 오래 걸리고 있어요. 잠시 뒤에 이 화면에서 다시 확인해 주세요.');
      }
    } finally {
      watching.current = false;
    }
  }, [lessonId, settle]);

  useEffect(() => {
    alive.current = true;
    if (lessonId) {
      fetchShortStatus(lessonId)
        .then((info) => {
          if (alive.current && info && !settle(info)) void watch();
        })
        .catch(() => {
          // No state yet (or offline): the button stays available.
        });
    }
    return () => {
      alive.current = false;
    };
  }, [lessonId, settle, watch]);

  const start = useCallback(() => {
    if (!lessonId || phase === 'working') return;
    setPhase('working');
    setMessage(null);
    startShort(lessonId)
      .then((info) => {
        if (alive.current && !settle(info)) void watch();
      })
      .catch((e) => {
        if (!alive.current) return;
        setPhase('failed');
        setMessage(e instanceof ShortsServiceError ? e.message : DEFAULT_SHORTS_ERROR);
      });
  }, [lessonId, phase, settle, watch]);

  return { phase, message, start };
}
