import { Stack } from 'expo-router';

import { LessonSetupProvider } from '@/features/lesson/LessonSetupProvider';

// The setup state (subject, materials, student) lives here so it survives subject → student navigation.
export default function LessonLayout() {
  return (
    <LessonSetupProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Set here (not inside the screens) so the iOS swipe-back is off from the first frame, even while loading.
            live keeps its own setting in LiveScreen. */}
        <Stack.Screen name="ready" options={{ gestureEnabled: false }} />
        <Stack.Screen name="end" options={{ gestureEnabled: false }} />
        <Stack.Screen name="report" options={{ gestureEnabled: false }} />
      </Stack>
    </LessonSetupProvider>
  );
}
