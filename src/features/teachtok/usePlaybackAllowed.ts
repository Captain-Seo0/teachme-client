import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * True only while the screen is focused (not another tab or a pushed screen) and the app is in the foreground.
 * Tab screens stay mounted when you leave them, so the feed must pause its videos from this instead of unmounting.
 */
export function usePlaybackAllowed(): boolean {
  const focused = useIsFocused();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => sub.remove();
  }, []);

  return focused && appActive;
}
