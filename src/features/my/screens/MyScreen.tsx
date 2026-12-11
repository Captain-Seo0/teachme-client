import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { tabBarClearance } from '@/features/home/components/HomeTabBar';
import { showComingSoon } from '@/features/home/comingSoon';
import { confirmAction, notify } from '@/lib/dialog';
import { colors, layout, radius, spacing, typography } from '@/theme';

import { ProfileCard } from '../components/ProfileCard';
import { RecentLessons } from '../components/RecentLessons';
import { SettingsCard } from '../components/SettingsCard';
import { StatsCard } from '../components/StatsCard';
import { Card } from '../components/parts';
import { useMyPage } from '../useMyPage';

// Source: Figma 마이페이지 (16:1299), 375 x 1446. Light gray canvas, white cards 16 apart.
export function MyScreen() {
  const insets = useSafeAreaInsets();
  const { session, profile, signOut } = useAuth();
  const { stats, followers, loading, error, reload } = useMyPage(session?.user.id ?? null);

  function confirmSignOut() {
    confirmAction({
      title: '로그아웃',
      message: '로그아웃할까요?',
      confirmText: '로그아웃',
      destructive: true,
      onConfirm: () => {
        signOut().catch((e) => notify('로그아웃하지 못했어요', e instanceof Error ? e.message : undefined));
      },
    });
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing[8], paddingBottom: tabBarClearance(insets.bottom) + spacing[24] },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>마이</Text>

      {profile ? <ProfileCard profile={profile} followers={followers} onPress={showComingSoon} /> : null}

      {stats ? (
        <>
          <StatsCard stats={stats} />
          <RecentLessons lessons={stats.recent} onSeeAll={showComingSoon} />
        </>
      ) : (
        <Card style={styles.status}>
          {loading ? (
            <ActivityIndicator color={colors.green[500]} />
          ) : (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error ?? '정보를 불러오지 못했어요.'}</Text>
              <Button label="다시 시도" variant="outline" size="M" onPress={reload} />
            </View>
          )}
        </Card>
      )}
      {stats && error ? (
        <Pressable onPress={reload}>
          <Text style={styles.errorText}>{`${error} 눌러서 다시 시도`}</Text>
        </Pressable>
      ) : null}

      <SettingsCard onPress={showComingSoon} />

      <Pressable accessibilityRole="button" onPress={confirmSignOut} hitSlop={spacing[8]} style={styles.signOut}>
        <Text style={styles.signOutText}>로그아웃</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.default },
  content: { paddingHorizontal: layout.screenMargin, gap: spacing[16] },
  title: { ...typography.heading1, fontSize: 28, lineHeight: 35, color: colors.text.primary, paddingVertical: spacing[8] },
  status: { minHeight: 160, alignItems: 'center', justifyContent: 'center', padding: spacing[24] },
  errorBox: { alignItems: 'center', gap: spacing[12] },
  errorText: { ...typography.body1, color: colors.text.secondary, textAlign: 'center' },
  signOut: { alignSelf: 'center', paddingVertical: spacing[8], paddingHorizontal: spacing[16], borderRadius: radius.md },
  signOutText: { ...typography.caption, color: colors.text.tertiary },
});
