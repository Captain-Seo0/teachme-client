import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import type { LessonMemo, SessionEvent } from '@/types/lesson';

import {
  endSession,
  fetchLessonForSession,
  requestHint,
  requestNudge,
  saveMemo,
  sendTurn,
  SessionServiceError,
  startSession,
  type LessonForSession,
  type SpeechChunk,
} from '../sessionService';

import { bubbleReducer, describeAction, initialBubble, moodOf, type BubbleAction } from './bubbleState';

/** REQ-33: the student shows "생각 중" only if a reply takes longer than this. */
const THINKING_DELAY_MS = 3000;
const UNDERSTOOD_SHOW_MS = 2500;
/** Opening question: shortly after the lesson opens (after the "마이크 ON" toast). */
const OPENING_DELAY_MS = 1500;
/**
 * Silence: the student speaks up after this long without the user explaining anything.
 * With an unanswered question on screen the server re-asks it, so wait long (20s) to give
 * the user time to think. With none pending (just understood, or nothing asked yet) the
 * server makes a brand-new question, so a short wait (8s) keeps the screen from sitting idle.
 */
const SILENCE_REASK_MS = 20_000;
const SILENCE_NEW_QUESTION_MS = 8_000;
/** …but at most this many times in a row, so an idle screen does not keep talking. */
const MAX_SILENCE_NUDGES = 2;
const SILENCE_CHECK_MS = 2000;
/** No nudge while the mic heard voice this recently (the user is talking). */
const SPEAKING_GRACE_MS = 2000;

export type LivePhase = 'loading' | 'live' | 'ending' | 'error';

/**
 * State of one live lesson: clock, AI student reactions, hint, memo and ending.
 * Chunks are sent one at a time in order; reactions arrive as `SessionEvent`s.
 */
export function useLiveSession(
  lessonId: string,
  userId: string | undefined,
  /** True while the student may speak up on silence (mic on, no memo/material panel open). */
  silenceNudgeEnabled = true,
) {
  const [phase, setPhase] = useState<LivePhase>('loading');
  const [data, setData] = useState<LessonForSession | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [planned, setPlanned] = useState(12);
  const [startAsked, setStartAsked] = useState(0);
  /** Speech bubble: changed only through `dispatch` (see bubbleState.ts). */
  const [bubble, rawDispatch] = useReducer(bubbleReducer, initialBubble);
  const [memo, setMemo] = useState<LessonMemo>({ mode: 'handwriting', strokes: [], text: '' });
  const [notice, setNotice] = useState<{ text: string; key: number }>({ text: '', key: 0 });
  const [error, setError] = useState<string | null>(null);

  const queue = useRef<Promise<void>>(Promise.resolve());
  const lastRetryToast = useRef(0);
  /** Last time something happened in the conversation (user speech, student line). */
  const lastActivity = useRef(Date.now());
  /**
   * Last time the mic level was above the voice threshold. Only used to hold a nudge back while the
   * user is talking right now: room noise also crosses the threshold, so it must not reset the
   * silence count (that is reset by real transcripts only).
   */
  const lastVoice = useRef(0);
  const silenceNudges = useRef(0);
  /** Requests in flight (turns + nudges). No nudge while the student is already answering. */
  const inFlight = useRef(0);
  /** Mirrors `bubble.pending` for the silence timer (an interval reads it). */
  const hasPendingQuestion = useRef(false);
  hasPendingQuestion.current = bubble.pending !== null;
  const openingAsked = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const memoRef = useRef(memo);
  memoRef.current = memo;

  const notify = useCallback((text: string) => setNotice((n) => ({ text, key: n.key + 1 })), []);

  /** Dev builds log every bubble action with the time, so a flicker can be read back in order. */
  const dispatch = useCallback((action: BubbleAction) => {
    if (__DEV__) console.log(`[bubble] ${clock()} ${describeAction(action)}`);
    rawDispatch(action);
  }, []);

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
        setStartAsked(started.asked_questions);
        lastActivity.current = Date.now();
        openingAsked.current = started.asked_questions;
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

  const mood = moodOf(bubble);

  // Dev log: the mood the bubble actually shows, after each render that changed it.
  useEffect(() => {
    if (__DEV__) console.log(`[bubble] ${clock()} → ${mood}${bubble.pending ? ` (#${bubble.pending.seq})` : ''}`);
    // Only on a mood change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood]);

  // The reaction stays UNDERSTOOD_SHOW_MS; each new `understood` restarts the timer (reactionKey).
  useEffect(() => {
    if (!bubble.reacting) return;
    const key = bubble.reactionKey;
    const t = setTimeout(() => dispatch({ type: 'reactionDone', key }), UNDERSTOOD_SHOW_MS);
    return () => clearTimeout(t);
  }, [bubble.reacting, bubble.reactionKey, dispatch]);

  /** Marks a request as "slow" (shows 생각 중) if it is still running after THINKING_DELAY_MS. Call the result when done. */
  const trackSlow = useCallback(() => {
    let slow = false;
    const t = setTimeout(() => {
      slow = true;
      dispatch({ type: 'slowStart' });
    }, THINKING_DELAY_MS);
    return () => {
      clearTimeout(t);
      if (slow) dispatch({ type: 'slowEnd' });
    };
  }, [dispatch]);

  const applyEvent = useCallback(
    (event: SessionEvent) => {
      if (event.type === 'retry') {
        // Silent chunks also come back as retry; do not repeat the toast too often.
        if (Date.now() - lastRetryToast.current > 20_000) {
          lastRetryToast.current = Date.now();
          notify('잘 못 들었어요. 다시 한 번 말해 주세요');
        }
        return;
      }
      dispatch({ type: 'event', event });
    },
    [notify, dispatch],
  );

  /** The mic hears something above the voice threshold: hold the student back for a moment. */
  const markVoice = useCallback(() => {
    lastVoice.current = Date.now();
  }, []);

  /** Called by the recorder for every chunk. Chunks are sent one after another. */
  const sendSpeech = useCallback(
    (chunk: SpeechChunk) => {
      queue.current = queue.current.then(async () => {
        const done = trackSlow();
        inFlight.current += 1;
        try {
          const { transcript, event, ignored } = await sendTurn(lessonId, chunk);
          if (ignored === true) {
            // Nothing was said (or STT made it up): no toast, no activity reset.
            return;
          }
          if (event.type !== 'retry' && transcript) {
            // The user explained something: the silence count starts over.
            lastActivity.current = Date.now();
            silenceNudges.current = 0;
          }
          // Dev builds show what the server heard, to check STT during rehearsal.
          if (__DEV__ && transcript && event.type !== 'retry') notify(`🎙 ${transcript.slice(0, 40)}`);
          applyEvent(event);
        } catch (e) {
          notify(e instanceof SessionServiceError ? e.message : 'AI 학생에게 전달하지 못했어요.');
        } finally {
          done();
          inFlight.current -= 1;
        }
      });
    },
    [lessonId, applyEvent, notify, trackSlow],
  );

  /** The student speaks first (REQ: opening question, silence follow-up). Failures are quiet. */
  const nudge = useCallback(
    async (reason: 'opening' | 'silence') => {
      if (inFlight.current > 0) return;
      inFlight.current += 1;
      lastActivity.current = Date.now();
      const done = trackSlow();
      try {
        applyEvent(await requestNudge(lessonId, reason));
      } catch {
        // Quiet: the next silence check tries again.
      } finally {
        done();
        inFlight.current -= 1;
        lastActivity.current = Date.now();
      }
    },
    [lessonId, applyEvent, trackSlow],
  );

  // A: the student opens the lesson with a question (only when nothing has been asked yet).
  useEffect(() => {
    if (phase !== 'live' || openingAsked.current !== 0) return;
    openingAsked.current = -1;
    const t = setTimeout(() => nudge('opening'), OPENING_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase, nudge]);

  // B: after a long silence the student speaks up again (at most twice in a row).
  useEffect(() => {
    if (phase !== 'live' || !silenceNudgeEnabled) return;
    const id = setInterval(() => {
      if (inFlight.current > 0 || silenceNudges.current >= MAX_SILENCE_NUDGES) return;
      // The user may be mid-sentence: wait until the mic has been quiet for a moment.
      if (Date.now() - lastVoice.current < SPEAKING_GRACE_MS) return;
      const limit = hasPendingQuestion.current ? SILENCE_REASK_MS : SILENCE_NEW_QUESTION_MS;
      if (Date.now() - lastActivity.current < limit) return;
      silenceNudges.current += 1;
      nudge('silence');
    }, SILENCE_CHECK_MS);
    return () => clearInterval(id);
  }, [phase, silenceNudgeEnabled, nudge]);

  const lastQuestionId = bubble.last?.id;
  const getHint = useCallback(() => requestHint(lessonId, lastQuestionId), [lessonId, lastQuestionId]);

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
    remaining: Math.max(0, planned - Math.max(startAsked, bubble.asked)),
    mood,
    question: bubble.pending ?? bubble.last,
    reaction: bubble.reaction,
    memo,
    setMemo,
    notice,
    notify,
    error,
    sendSpeech,
    markVoice,
    getHint,
    persistMemo,
    end,
  };
}

/** hh:mm:ss.mmm for the dev log. */
function clock() {
  return new Date().toISOString().slice(11, 23);
}
