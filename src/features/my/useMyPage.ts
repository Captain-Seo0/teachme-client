import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { fetchEndedLessons, fetchFollowerCount, MyPageError } from './myService';
import { computeMyStats, type MyStats } from './stats';

type State = { stats: MyStats | null; followers: number; loading: boolean; error: string | null };

/** Loads the MY page numbers every time the tab gains focus (so a lesson just finished shows up). */
export function useMyPage(userId: string | null) {
  const [state, setState] = useState<State>({ stats: null, followers: 0, loading: true, error: null });
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!userId) return;
    const id = ++requestId.current;
    // Keep what is on screen while refreshing; only the first load shows the loading state.
    setState((s) => ({ ...s, loading: s.stats === null, error: null }));
    try {
      const [lessons, followers] = await Promise.all([
        fetchEndedLessons(userId),
        // The follower count is secondary: a failure there must not blank the whole page.
        fetchFollowerCount(userId).catch(() => null),
      ]);
      if (id !== requestId.current) return;
      setState((s) => ({
        stats: computeMyStats(lessons),
        followers: followers ?? s.followers,
        loading: false,
        error: null,
      }));
    } catch (e) {
      if (id !== requestId.current) return;
      setState((s) => ({
        ...s,
        loading: false,
        error: e instanceof MyPageError ? e.message : '정보를 불러오지 못했어요.',
      }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { ...state, reload: load };
}
