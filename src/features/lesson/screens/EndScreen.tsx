import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { colors, spacing, typography } from '@/theme';
import type { LessonSession } from '@/types/lesson';

import { formatDuration, formatLessonTitle } from '../live/format';
import { CheckIcon } from '../live/LiveIcons';
import { endSession, fetchLessonForSession, fetchReport, SessionServiceError } from '../sessionService';
import { useLockSwipeBack } from '../useLockSwipeBack';

// Source: Figma "수업 종료!": green check, lesson title and time. Shown while the report job runs;
// polls `sessions/report` and opens the report when it is done.
const POLL_MS = 2000;
const MIN_SHOW_MS = 1800;
const CHECK_SIZE = 126;

export function EndScreen() {
  useLockSwipeBack();
  const router = useRouter();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const [lesson, setLesson] = useState<LessonSession | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const shownAt = useRef(Date.now());
  const scale = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, [scale]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!lessonId) return;
    fetchLessonForSession(lessonId)
      .then(({ lesson: l }) => setLesson(l))
      .catch(() => {});
  }, [lessonId]);

  const openReport = useCallback(() => {
    const wait = Math.max(0, MIN_SHOW_MS - (Date.now() - shownAt.current));
    setTimeout(() => router.replace({ pathname: '/lesson/report', params: { lessonId } }), wait);
  }, [router, lessonId]);

  useEffect(() => {
    if (!lessonId) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const res = await fetchReport(lessonId);
        if (!alive) return;
        if (res.status === 'done') return openReport();
        if (res.status === 'failed') return setFailed('리포트를 만들지 못했어요.');
      } catch (e) {
        if (!alive) return;
        // report_not_found: the end call did not reach the server; the retry button sends it again.
        if (e instanceof SessionServiceError && e.code === 'report_not_found') return setFailed('수업 저장이 끝나지 않았어요.');
      }
      timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [lessonId, attempt, openReport]);

  async function retry() {
    if (!lessonId) return;
    setFailed(null);
    try {
      await endSession(lessonId, lesson?.duration_sec ?? 0);
    } catch {
      // Polling below reports the state either way.
    }
    setAttempt((n) => n + 1);
  }

  if (!lessonId) return <Redirect href="/(tabs)" />;

  return (
    <View style={styles.root}>
      <Text style={styles.heading}>수업 종료!</Text>
      <Animated.View style={[styles.check, { transform: [{ scale }] }]}>
        <CheckIcon size={72} />
      </Animated.View>
      {lesson ? (
        <>
          <Text style={styles.title}>{formatLessonTitle(new Date(lesson.started_at ?? lesson.created_at), lesson.subject_name)}</Text>
          <Text style={styles.time}>{formatDuration(lesson.duration_sec ?? 0)}</Text>
        </>
      ) : null}

      <View style={styles.status} accessibilityLiveRegion="polite">
        {failed ? (
          <>
            <Text style={[styles.statusText, { color: colors.semantic.error }]}>{failed}</Text>
            <Button label="다시 시도" size="M" variant="secondary" onPress={retry} />
          </>
        ) : (
          <>
            <ActivityIndicator color={colors.green[500]} />
            <Text style={styles.statusText}>AI가 오늘 수업을 분석하고 있어요</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface, paddingHorizontal: spacing[24] },
  heading: { ...typography.heading1, color: colors.text.primary },
  check: {
    width: CHECK_SIZE,
    height: CHECK_SIZE,
    borderRadius: CHECK_SIZE / 2,
    backgroundColor: colors.green[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing[32],
  },
  title: { ...typography.heading3, fontFamily: typography.body1.fontFamily, color: colors.text.primary, marginTop: spacing[40] },
  time: { ...typography.displayMd, color: colors.text.primary, marginTop: spacing[4], fontVariant: ['tabular-nums'] },
  status: { position: 'absolute', bottom: 96, alignItems: 'center', gap: spacing[12] },
  statusText: { ...typography.body2, color: colors.text.secondary },
});
