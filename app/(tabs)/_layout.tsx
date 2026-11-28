import { Tabs } from 'expo-router';

import { HomeTabBar } from '@/features/home/components/HomeTabBar';

// The live lesson routes (app/lesson/*) sit outside (tabs), so this bar is hidden there.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <HomeTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: '홈' }} />
      <Tabs.Screen name="teachtok" options={{ title: '티치톡' }} />
      <Tabs.Screen name="my" options={{ title: 'MY' }} />
    </Tabs>
  );
}
