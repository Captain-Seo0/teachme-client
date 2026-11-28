import { Stack } from 'expo-router';

import { LessonSetupProvider } from '@/features/lesson/LessonSetupProvider';

// The setup state (subject, materials, student) lives here so it survives subject → student navigation.
export default function LessonLayout() {
  return (
    <LessonSetupProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </LessonSetupProvider>
  );
}
