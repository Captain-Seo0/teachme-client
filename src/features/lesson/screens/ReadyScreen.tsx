import { requestRecordingPermissionsAsync } from 'expo-audio';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { STUDENT_INFO } from '@/features/onboarding/constants';
import { colors, fontFamily, layout, radius, spacing, typography } from '@/theme';

import { ClassroomStage } from '../live/ClassroomStage';
import { formatLessonTitle } from '../live/format';
import { HEADER_HEIGHT, HEADER_TOP_GAP, LessonHeader } from '../live/LiveControls';
import { fetchLessonForSession, startMaterialProcessing, type LessonForSession } from '../sessionService';

// Source: Figma "수업 시작 카운트다운 (v2)". The classroom is dimmed, the board counts down
// "수업 시작까지 3초", and a sheet explains the lesson. When the count ends (or "바로 시작하기"),
// the mic permission is asked and the live lesson opens (REQ-20).
const COUNTDOWN_SECONDS = 3;
const BOARD_GAP = 36;
const GUIDE = '오늘 공부한 내용을 학생이 이해할 수 있도록 최대한 알기 쉽게 전달해주세요.';

export function ReadyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const [data, setData] = useState<LessonForSession | null>(null);
  const [error, setError] = useState<string>();
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  const leaving = useRef(false);

  useEffect(() => {
    if (!lessonId) return;
    // Material processing (RAG) starts now so it can finish while the user teaches.
    startMaterialProcessing(lessonId);
    fetchLessonForSession(lessonId)
      .then(setData)
      .catch(() => setError('수업을 불러오지 못했어요.'));
  }, [lessonId]);

  async function goLive() {
    if (leaving.current || !lessonId) return;
    leaving.current = true;
    let granted = false;
    try {
      granted = (await requestRecordingPermissionsAsync()).granted;
    } catch {
      granted = false;
    }
    router.replace({ pathname: '/lesson/live', params: { lessonId, mic: granted ? '1' : '0' } });
  }

  useEffect(() => {
    if (!data) return;
    if (left <= 0) {
      goLive();
      return;
    }
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
    // goLive is stable for this screen (guarded by `leaving`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, left]);

  if (!lessonId) return <Redirect href="/(tabs)" />;

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Button label="홈으로" variant="outline" onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  const student = data?.lesson.ai_student;
  if (!data || !student) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.green[500]} />
      </View>
    );
  }

  const { lesson } = data;
  const stageTop = insets.top + HEADER_TOP_GAP + HEADER_HEIGHT + BOARD_GAP;

  return (
    <View style={styles.root}>
      <ClassroomStage
        student={student}
        top={stageTop}
        dimmed
        boardContent={
          <View style={styles.chalkRow} accessibilityLiveRegion="polite" accessibilityLabel={`수업 시작까지 ${Math.max(left, 1)}초`}>
            <Text style={styles.chalk}>수업 시작까지</Text>
            <Text style={styles.chalkBig}>{Math.max(left, 1)}</Text>
            <Text style={styles.chalk}>초</Text>
          </View>
        }
      />
      <LessonHeader title={formatLessonTitle(new Date(), lesson.subject_name)} elapsed={0} />

      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing[24] }]}>
        <Text style={styles.kicker}>AI 학생 · {STUDENT_INFO[student].name}</Text>
        <Text style={styles.title}>수업을 시작합니다</Text>
        <Text style={styles.desc}>{GUIDE}</Text>
        <Button label="바로 시작하기" fullWidth onPress={goLive} style={{ marginTop: spacing[32] }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[16], backgroundColor: colors.bg.canvas },
  error: { ...typography.body1, color: colors.text.secondary },
  chalkRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[8] },
  chalk: { fontFamily: fontFamily.chalk, fontSize: 26, lineHeight: 40, color: colors.text.onBrand },
  chalkBig: { fontFamily: fontFamily.chalk, fontSize: 64, lineHeight: 70, color: colors.text.onBrand },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg.surface,
    borderTopLeftRadius: radius['3xl'],
    borderTopRightRadius: radius['3xl'],
    paddingHorizontal: layout.screenMargin + spacing[4],
    paddingTop: spacing[32],
  },
  kicker: { ...typography.subtitle, color: colors.green[600] },
  title: { ...typography.displayMd, color: colors.text.primary, marginTop: spacing[8] },
  desc: { ...typography.body1, fontSize: 16, lineHeight: 26, color: colors.text.secondary, marginTop: spacing[16] },
});
