import { Stack } from 'expo-router';

// Profile screens sit outside (tabs) so the floating tab bar is hidden (Figma draws none here).
export default function ProfileLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
