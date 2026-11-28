import { useCallback, useEffect, useRef, useState } from 'react';

import type { LessonMemo, SessionEvent, SessionQuestion } from '@/types/lesson';

import {
  endSession,
  fetchLessonForSession,
  requestHint,
  saveMemo,
  sendTurn,
  SessionServiceError,
  startSession,
  type LessonForSession,
  type SpeechChunk,
} from '../sessionService';

import type { StudentMood } from './ClassroomStage';

/** REQ-33: the student shows "생각 중" only if a reply takes longer than this. */
const THINKING_DELAY_MS = 3000;
const UNDERSTOOD_SHOW_MS = 2500;

export type LivePhase = 'loading' | 'live' | 'ending' | 'error';

/**
 * State of one live lesson: clock, AI student reactions, hint, memo and ending.
 * Chunks are sent one at a time in order; reactions arrive as `SessionEvent`s.
 */
export function useLiveSession(lessonId: string, userId: string | undefined) {
  const [phase, setPhase] = useState<LivePhase>('loading');
  const [data, setData] = useState<LessonForSession | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [planned, setPlanned] = useState(12);
  const [asked, setAsked] = useState(0);
  const [mood, setMood] = useState<StudentMood>('listening');
  const [question, setQuestion] = useState<SessionQuestion | null>(null);
  const [reaction, setReaction] = useState<string | null>(null);
  const [memo, setMemo] = useState<LessonMemo>({ mode: 'handwriting', strokes: [], text: '' });
  const [notice, setNotice] = useState<{ text: string; key: number }>({ text: '', key: 0 });
  const [error, setError] = useState<string | null>(null);

  const queue = useRef<Promise<void>>(Promise.resolve());
  const startedAtRef = useRef<number | null>(null);
  const memoRef = useRef(memo);
  memoRef.current = memo;

  const notify = useCallback((text: string) => setNotice((n) => ({ text, key: n.key + 1 })), []);

  // ---- load + start (idempotent on the server, so re-entering the screen is safe) ----
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [loaded, started] = await Promise.all([fetchLessonForSession(lessonId), startSession(lessonId)]);
        if (!alive) return;
        const t = Date.parse(started.started_at);
        startedAtRef.current = t;
        setData(loaded);
        setStartedAt(t);
        setPlanned(started.planned_questions);
        setAsked(started.asked_questions);
        setPhase('live');
      } catch (e) {
        if (!alive) return;
        setError(e instanceof SessionServiceError ? e.message : '수업을 시작하지 못했어요.');
        setPhase('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [lessonId]);

  // ---- clock (REQ-36): from the server start time, so it survives reloads ----
  useEffect(() => {
    if (startedAt === null || phase === 'error') return;
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [startedAt, phase]);

  const getElapsedSec = useCallback(
    () => (startedAtRef.current === null ? 0 : Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))),
    [],
  );

  const applyEvent = useCallback(
    (event: SessionEvent) => {
      switch (event.type) {
        case 'question':
          setQuestion(event.question);
          setAsked((n) => Math.max(n, event.question.seq));
          setMood('asking');
          break;
        case 'understood':
          setReaction(event.text);
          setMood('understood');
          setTimeout(() => setMood((m) => (m === 'understood' ? 'listening' : m)), UNDERSTOOD_SHOW_MS);
          break;
        case 'retry':
          notify('잘 못 들었어요. 다시 한 번 말해 주세요');
          setMood((m) => (m === 'thinking' ? 'listening' : m));
          break;
        default:
          // A pending question stays on screen until it is answered or replaced.
          setMood((m) => (m === 'thinking' ? (question ? 'asking' : 'listening') : m));
      }
    },
    [notify, question],
  );

  /** Called by the recorder for every chunk. Chunks are sent one after another. */
  const sendSpeech = useCallback(
    (chunk: SpeechChunk) => {
      queue.current = queue.current.then(async () => {
        const thinking = setTimeout(() => setMood('thinking'), THINKING_DELAY_MS);
        try {
          const { event } = await sendTurn(lessonId, chunk);
          applyEvent(event);
        } catch (e) {
          notify(e instanceof SessionServiceError ? e.message : 'AI 학생에게 전달하지 못했어요.');
          setMood((m) => (m === 'thinking' ? 'listening' : m));
        } finally {
          clearTimeout(thinking);
        }
      });
    },
    [lessonId, applyEvent, notify],
  );

  const getHint = useCallback(() => requestHint(lessonId, question?.id), [lessonId, question?.id]);

  const persistMemo = useCallback(() => {
    if (!userId) return;
    saveMemo(userId, lessonId, memoRef.current).catch(() => notify('메모를 저장하지 못했어요.'));
  }, [userId, lessonId, notify]);

  /** Saves the lesson (after the last chunk is sent) and starts the report (REQ-38, 40). */
  const end = useCallback(async () => {
    setPhase('ending');
    try {
      await queue.current;
      await endSession(lessonId, getElapsedSec(), memoRef.current);
      return true;
    } catch (e) {
      notify(e instanceof SessionServiceError ? e.message : '수업을 저장하지 못했어요.');
      setPhase('live');
      return false;
    }
  }, [lessonId, getElapsedSec, notify]);

  return {
    phase,
    lesson: data?.lesson ?? null,
    materials: data?.materials ?? [],
    startedAt,
    elapsed,
    getElapsedSec,
    remaining: Math.max(0, planned - asked),
    mood,
    question,
    reaction,
    memo,
    setMemo,
    notice,
    notify,
    error,
    sendSpeech,
    getHint,
    persistMemo,
    end,
  };
}
