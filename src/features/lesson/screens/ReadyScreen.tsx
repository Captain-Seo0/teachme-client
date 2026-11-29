import { requestRecordingPermissionsAsync } from 'expo-audio';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { colors, fontFamily, spacing, typography } from '@/theme';

import { ClassroomStage } from '../live/ClassroomStage';
import { formatLessonTitle } from '../live/format';
import {
  HEADER_HEIGHT,
  HEADER_TOP_GAP,
  LessonHeader,
  LessonToolbar,
  STOP_SIZE,
  StopButton,
  toolbarBottom,
} from '../live/LiveControls';
import {
  fetchLessonForSession,
  fetchMaterialStatuses,
  startMaterialProcessing,
  type LessonForSession,
  type SessionMaterial,
} from '../sessionService';
import { useLockSwipeBack } from '../useLockSwipeBack';

// Source: Figma "수업 진행중" (READY). The live classroom is dimmed under a dark layer with
// "수업을 시작합니다", the guide text, a green READY and a big 5 → 1 count. When it ends the
// mic permission is asked and the live lesson opens on its own (REQ-20).
const COUNTDOWN_SECONDS = 5;
const BOARD_GAP = 36;
const STOP_GAP = 28;
const GUIDE =
  '오늘 공부한 내용을 학생이 이해할 수 있도록 최대한 알기 쉽게 전달해주세요. 모르는 개념이나 이해가 안되는 부분에 유의하여 학생의 질문에 답변하세요.';
const OVERLAY = 'rgba(27, 38, 32, 0.72)';
/** The countdown waits until the AI student has read the materials (questions come from them). */
const MATERIAL_POLL_MS = 2000;
const MATERIAL_WAIT_MAX_MS = 120_000;
const isReading = (m: SessionMaterial) => m.processing_status === 'pending' || m.processing_status === 'processing';
const COUNT_SIZE = 132;

export function ReadyScreen() {
  useLockSwipeBack();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const [data, setData] = useState<LessonForSession | null>(null);
  const [error, setError] = useState<string>();
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  const leaving = useRef(false);
  const goingHome = useRef(false);
  const pop = useRef(new Animated.Value(1)).current;
  const [materials, setMaterials] = useState<SessionMaterial[] | null>(null);
  const [waitedOut, setWaitedOut] = useState(false);

  useEffect(() => {
    if (!lessonId) return;
    // Material processing (RAG) starts now so it can finish while the user teaches.
    startMaterialProcessing(lessonId);
    fetchLessonForSession(lessonId)
      .then(setData)
      .catch(() => setError('수업을 불러오지 못했어요.'));
  }, [lessonId]);

  // Wait for material processing (or give up after a while and teach without it).
  useEffect(() => {
    if (!lessonId) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();
    const poll = async () => {
      try {
        const list = await fetchMaterialStatuses(lessonId);
        if (!alive) return;
        setMaterials(list);
        if (!list.some(isReading)) return;
      } catch {
        // keep polling; the network may come back
      }
      if (Date.now() - startedAt > MATERIAL_WAIT_MAX_MS) return alive && setWaitedOut(true);
      timer = setTimeout(poll, MATERIAL_POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [lessonId]);

  const reading = !waitedOut && (materials === null || materials.some(isReading));
  const failedCount = materials?.filter((m) => m.processing_status === 'failed').length ?? 0;
  const doneCount = materials?.filter((m) => !isReading(m)).length ?? 0;

  async function goLive() {
    if (leaving.current || !lessonId) return;
    leaving.current = true;
    let granted = false;
    try {
      granted = (await requestRecordingPermissionsAsync()).granted;
    } catch {
      granted = false;
    }
    if (goingHome.current) return; // went home while the mic permission prompt was open
    router.replace({ pathname: '/lesson/live', params: { lessonId, mic: granted ? '1' : '0' } });
  }

  // Closed by any route (swipe, back, unmount): a pending mic-permission prompt must not open live afterwards.
  useEffect(() => () => {
    goingHome.current = true;
  }, []);

  // Back (Android) goes home instead of returning to the setup screens; `goingHome` stops a pending goLive.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goingHome.current = true;
      router.replace('/(tabs)');
      return true;
    });
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    if (!data || reading) return;
    if (left <= 0) {
      goLive();
      return;
    }
    pop.setValue(1.3);
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
    // goLive is stable for this screen (guarded by `leaving`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, left, reading]);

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

  const stageTop = insets.top + HEADER_TOP_GAP + HEADER_HEIGHT + BOARD_GAP;
  const barBottom = toolbarBottom(insets.bottom);

  return (
    <View style={styles.root}>
      {/* The live screen underneath, as in the design */}
      <ClassroomStage student={student} top={stageTop} />
      <LessonHeader title={formatLessonTitle(new Date(), data.lesson.subject_name)} elapsed={0} />
      <View style={[styles.bottom, { bottom: barBottom }]} pointerEvents="none">
        <View style={styles.stop}>
          <StopButton onPress={() => {}} />
        </View>
        <LessonToolbar active={null} micOn={false} onPress={() => {}} disabled />
      </View>

      <View style={[styles.overlay, { paddingTop: insets.top + spacing[40] + spacing[32] }]}>
        <Text style={styles.title}>수업을 시작합니다</Text>
        <Text style={styles.guide}>{GUIDE}</Text>
        {reading ? (
          <View style={styles.reading} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.green[400]} size="large" />
            <Text style={styles.readingTitle}>AI 학생이 교재를 읽고 있어요</Text>
            <Text style={styles.readingSub}>
              {materials && materials.length > 1 ? `${doneCount} / ${materials.length}개 완료 · ` : ''}자료가 길면 1~2분 걸려요
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.ready}>READY</Text>
            <Animated.Text
              style={[styles.count, { transform: [{ scale: pop }] }]}
              accessibilityLiveRegion="polite"
              accessibilityLabel={`${Math.max(left, 1)}초 뒤 수업 시작`}
            >
              {Math.max(left, 1)}
            </Animated.Text>
            {failedCount > 0 || waitedOut ? (
              <Text style={styles.readingSub}>
                {waitedOut ? '교재를 아직 다 못 읽었어요. 읽는 대로 질문에 반영할게요.' : '일부 자료를 읽지 못해서 그 자료 없이 수업해요.'}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[16], backgroundColor: colors.bg.canvas },
  error: { ...typography.body1, color: colors.text.secondary },
  bottom: { position: 'absolute', left: 0, right: 0 },
  stop: { alignItems: 'center', marginBottom: STOP_GAP, height: STOP_SIZE },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: OVERLAY,
    alignItems: 'center',
    paddingHorizontal: spacing[32],
  },
  title: { ...typography.displayMd, color: colors.text.onBrand },
  guide: { ...typography.body1, fontSize: 15, lineHeight: 25, color: colors.text.onBrand, marginTop: spacing[16] },
  ready: { ...typography.displayLg, fontStyle: 'italic', color: colors.green[400], marginTop: 96 },
  reading: { alignItems: 'center', marginTop: 96, gap: spacing[12] },
  readingTitle: { ...typography.heading3, color: colors.text.onBrand, marginTop: spacing[8] },
  readingSub: { ...typography.body2, color: colors.neutral[300], textAlign: 'center', marginTop: spacing[8] },
  count: {
    fontFamily: fontFamily.display,
    fontSize: COUNT_SIZE,
    lineHeight: COUNT_SIZE + 12,
    color: colors.green[400],
    marginTop: spacing[8],
    fontVariant: ['tabular-nums'],
  },
});
