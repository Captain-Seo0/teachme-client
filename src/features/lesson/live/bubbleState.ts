import type { LessonState, SessionEvent, SessionQuestion } from '@/types/lesson';

import type { StudentMood } from './ClassroomStage';

// Everything the AI student's speech bubble shows lives in this one reducer.
// Server events, the reaction timer and "생각 중" all go through `bubbleReducer`, so two replies
// arriving at almost the same moment are applied one after the other instead of overwriting
// each other's useState values. The bubble's mood is derived from the state (`moodOf`).

export type BubbleState = {
  /** Question the server still waits on: set by `question`, cleared by `understood`. */
  pending: SessionQuestion | null;
  /** Latest question asked (kept after it is answered, for hints). */
  last: SessionQuestion | null;
  /** Reaction line of the latest `understood`. */
  reaction: string | null;
  /** True while the reaction is on screen (the hook ends it with `reactionDone`). */
  reacting: boolean;
  /** Changes on every `understood`, so the hook restarts the reaction timer. */
  reactionKey: number;
  /** Requests running longer than the "생각 중" delay. */
  slow: number;
  asked: number;
  /** Latest lesson state from the server (null until the first response that has one). */
  lesson: LessonState | null;
};

export type BubbleAction =
  | { type: 'event'; event: SessionEvent }
  | { type: 'reactionDone'; key: number }
  | { type: 'slowStart' }
  | { type: 'slowEnd' }
  | { type: 'state'; state: LessonState };

export const initialBubble: BubbleState = {
  pending: null,
  last: null,
  reaction: null,
  reacting: false,
  reactionKey: 0,
  slow: 0,
  asked: 0,
  lesson: null,
};

/** reaction > asking (pending question) > thinking > listening. A question that arrives during the reaction shows right after it. */
export function moodOf(s: BubbleState): StudentMood {
  if (s.reacting) return 'understood';
  if (s.pending) return 'asking';
  if (s.slow > 0) return 'thinking';
  return 'listening';
}

export function bubbleReducer(s: BubbleState, a: BubbleAction): BubbleState {
  switch (a.type) {
    case 'slowStart':
      return { ...s, slow: s.slow + 1 };
    case 'slowEnd':
      return { ...s, slow: Math.max(0, s.slow - 1) };
    case 'reactionDone':
      // A late timer from an earlier reaction must not cut a newer one short.
      return a.key === s.reactionKey && s.reacting ? { ...s, reacting: false } : s;
    case 'state':
      return { ...s, lesson: a.state, asked: Math.max(s.asked, a.state.asked) };
    case 'event':
      return applyEvent(s, a.event);
  }
}

function applyEvent(s: BubbleState, e: SessionEvent): BubbleState {
  switch (e.type) {
    case 'question': {
      const q = e.question;
      // An older question arriving late (slow request) must not replace a newer one.
      if (s.pending && q.id !== s.pending.id && q.seq < s.pending.seq) return s;
      return { ...s, pending: q, last: q, asked: Math.max(s.asked, q.seq) };
    }
    case 'understood': {
      // The next question comes with the reaction. It is pending now but shows only after the
      // reaction (moodOf puts reacting first), so the student asks right away with no silence gap.
      const next = e.next_question ?? null;
      return {
        ...s,
        pending: next,
        last: next ?? s.last,
        asked: next ? Math.max(s.asked, next.seq) : s.asked,
        reaction: e.text,
        reacting: true,
        reactionKey: s.reactionKey + 1,
      };
    }
    default:
      // listening / retry: a pending question stays until it is answered or replaced.
      return s;
  }
}

/** One line per action for the dev log. */
export function describeAction(a: BubbleAction): string {
  if (a.type === 'state') return `state ${a.state.phase} ${a.state.asked}/${a.state.planned}`;
  if (a.type !== 'event') return a.type;
  const e = a.event;
  if (e.type === 'question') return `question #${e.question.seq} ${e.question.id.slice(0, 8)}`;
  if (e.type === 'understood') {
    return `understood "${e.text.slice(0, 20)}"${e.next_question ? ` next #${e.next_question.seq}` : ' (no next)'}`;
  }
  return e.type;
}
