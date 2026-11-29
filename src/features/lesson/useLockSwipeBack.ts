import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback } from 'react';

/**
 * Turns off the iOS swipe-back of the OUTER stack (app/_layout's `lesson` screen) while this screen is focused.
 * The lesson group has one outer screen, so swiping there closes the whole lesson to the home tab; the inner
 * stack's own `gestureEnabled: false` (app/lesson/_layout) cannot stop that. Restored on blur/unmount so the
 * subject and student screens can still swipe out.
 */
export function useLockSwipeBack() {
  const navigation = useNavigation();
  useFocusEffect(
    useCallback(() => {
      const parent = navigation.getParent();
      parent?.setOptions({ gestureEnabled: false });
      return () => parent?.setOptions({ gestureEnabled: true });
    }, [navigation]),
  );
}
