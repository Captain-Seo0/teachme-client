import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ILLUSTRATIONS } from '@/features/onboarding/constants';
import { colors, layout, radius, shadow, spacing, typography } from '@/theme';
import type { LessonReport, ReportQuestion } from '@/types/lesson';

import { formatDuration, formatLessonTitle } from '../live/format';
import { PlayIcon, SmallXIcon } from '../live/LiveIcons';
import { fetchReport, SessionServiceError } from '../sessionService';
import { type ShortsUi, useShortsJob } from '../useShortsJob';
import { useLockSwipeBack } from '../useLockSwipeBack';

// Source: Figma "수업 종료 - 카드형" (AI 분석 리포트). REQ-44 요약, REQ-46 질문 타임라인
// (막힌 질문 빨간 칸, 누르면 그때 내 설명), REQ-48 부족한 개념, REQ-50 하이라이트 숏폼 버튼.
const AVATAR = 88;
const PILL_HEIGHT = 44;

export function ReportScreen() {
  useLockSwipeBack();
  const router = useRouter();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const [report, setReport] = useState<LessonReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shorts = useShortsJob(lessonId ?? '');

  useEffect(() => {
    if (!lessonId) return;
    fetchReport(lessonId)
      .then((res) => {
        if (res.status === 'done' && res.report) setReport(res.report);
        else router.replace({ pathname: '/lesson/end', params: { lessonId } }); // not ready yet
      })
      .catch((e) => setError(e instanceof SessionServiceError ? e.message : '리포트를 불러오지 못했어요.'));
  }, [lessonId, router]);

  // Android back goes home; the end/live screens are already behind us.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.replace('/(tabs)');
      return true;
    });
    return () => sub.remove();
  }, [router]);

  if (!lessonId) return <Redirect href="/(tabs)" />;

  const goHome = () => router.replace('/(tabs)');

  if (error || !report) {
    return (
      <View style={styles.center}>
        {error ? (
          <>
            <Text style={styles.body}>{error}</Text>
            <Button label="홈으로" variant="outline" onPress={goHome} />
          </>
        ) : (
          <ActivityIndicator color={colors.green[500]} />
        )}
      </View>
    );
  }

  return <ReportView report={report} onHome={goHome} shorts={shorts} onOpenFeed={() => router.replace('/(tabs)/teachtok')} />;
}

export function ReportView({
  report,
  onHome,
  shorts,
  onOpenFeed,
}: {
  report: LessonReport;
  onHome: () => void;
  shorts: ShortsUi;
  onOpenFeed: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<ReportQuestion | null>(null);
  const blocked = report.questions.filter((q) => q.result === 'blocked').length;
  const weak = report.weak_concepts[0];
  const startedAt = new Date(report.started_at ?? Date.now());

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>AI 분석 리포트</Text>
        <Text style={styles.unit}>{[report.unit_title, report.subject_name].filter(Boolean).join(' · ')}</Text>

        {/* Summary */}
        <View style={styles.card}>
          <View style={styles.studentRow}>
            <View style={styles.avatar}>
              <Image source={ILLUSTRATIONS.students[report.ai_student]} style={styles.avatarImage} resizeMode="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.caption}>함께한 AI 학생 · {report.ai_student_name}</Text>
              <Text style={styles.done}>수업을 마쳤어요!</Text>
            </View>
          </View>
          <View style={styles.hr} />
          <View style={styles.metrics}>
            <View style={{ flex: 1 }}>
              <Text style={styles.caption}>수업 시간</Text>
              <Text style={styles.metric}>{formatDuration(report.duration_sec)}</Text>
              <Text style={styles.metricSub} numberOfLines={1} adjustsFontSizeToFit>
                {formatLessonTitle(startedAt, report.subject_name)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.caption}>AI 학생 이해도</Text>
              <Text style={[styles.metric, { color: colors.green[600] }]}>{report.understanding}%</Text>
              <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: report.understanding }}>
                <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, report.understanding))}%` }]} />
              </View>
            </View>
          </View>
        </View>

        {/* Question timeline */}
        <View style={styles.card}>
          <Text style={styles.caption}>AI 학생 질문</Text>
          <Text style={styles.cardTitle}>
            {report.questions.length}개 중 <Text style={{ color: colors.semantic.error }}>{blocked}개</Text> 막혔어요
          </Text>
          {report.questions.length > 0 ? (
            <>
              <View style={styles.timeline}>
                {report.questions.map((q) => {
                  const isBlocked = q.result === 'blocked';
                  const isSolved = q.result === 'solved';
                  const on = selected?.id === q.id;
                  return (
                    <Pressable
                      key={q.id}
                      onPress={() => setSelected(on ? null : q)}
                      style={[styles.pill, isBlocked && styles.pillBlocked, isSolved && styles.pillSolved, on && styles.pillOn]}
                      accessibilityRole="button"
                      accessibilityLabel={`${q.seq}번째 질문, ${isBlocked ? '막힘' : isSolved ? '해결' : '답 기다리는 중'}`}
                      accessibilityState={{ selected: on }}
                    >
                      {isBlocked ? <SmallXIcon /> : null}
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.timelineLabels}>
                <Text style={styles.caption}>수업 시작</Text>
                <Text style={styles.caption}>수업 끝</Text>
              </View>
            </>
          ) : (
            <Text style={[styles.body, { marginTop: spacing[12] }]}>이번 수업에서는 질문이 없었어요.</Text>
          )}
          {selected ? (
            <View style={styles.detail}>
              <Text style={styles.caption}>
                {formatDuration(selected.asked_at_sec)} · {selected.result === 'blocked' ? '막힌 질문' : '해결한 질문'}
                {selected.hint_used ? ' · 힌트 사용' : ''}
              </Text>
              <Text style={styles.detailQ}>“{selected.text}”</Text>
              <Text style={[styles.caption, { marginTop: spacing[12] }]}>그때 내 설명</Text>
              <Text style={styles.body}>{selected.my_answer || '설명하지 않았어요.'}</Text>
            </View>
          ) : null}
        </View>

        {/* Weak concept */}
        {weak ? (
          <View style={styles.card}>
            <View style={styles.weakHead}>
              <Text style={styles.cardTitle}>부족한 개념</Text>
              {weak.needs_review ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>복습 필요</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.feedback}>{weak.feedback}</Text>
            {weak.evidence ? (
              <Text style={[styles.caption, { marginTop: spacing[12] }]}>
                교재 p.{weak.evidence.page}
                {weak.evidence.quote ? ` · “${weak.evidence.quote}”` : ''}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[8] }]}>
        {shorts.message ? <Text style={styles.shortsMessage}>{shorts.message}</Text> : null}
        {shorts.phase === 'working' ? <Text style={styles.shortsMessage}>보통 1~2분 걸려요. 다른 화면으로 가도 계속 만들어요.</Text> : null}
        {shorts.phase === 'ready' ? (
          <Button label="티치톡에서 보기" fullWidth leftIcon={<PlayIcon />} onPress={onOpenFeed} />
        ) : (
          <Button
            label={shorts.phase === 'working' ? '숏폼 만드는 중이에요' : shorts.phase === 'failed' ? '다시 만들기' : '하이라이트 숏폼 만들기'}
            fullWidth
            leftIcon={<PlayIcon />}
            loading={shorts.phase === 'working'}
            onPress={shorts.start}
          />
        )}
        <Pressable onPress={onHome} hitSlop={spacing[8]} style={styles.home} accessibilityRole="button">
          <Text style={styles.homeText}>홈으로</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.default },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[16], backgroundColor: colors.bg.default },
  scroll: { paddingHorizontal: layout.screenMargin, paddingBottom: spacing[24] },
  h1: { ...typography.displayMd, color: colors.text.primary, marginTop: spacing[24] },
  unit: { ...typography.body1, color: colors.text.tertiary, marginTop: spacing[8], marginBottom: spacing[20] },
  card: { backgroundColor: colors.bg.surface, borderRadius: radius['2xl'], padding: spacing[24], marginBottom: layout.cardGap, ...shadow.e1 },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[16] },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.illustration.skin,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: AVATAR * 0.9, height: AVATAR * 0.9 },
  caption: { ...typography.body2, color: colors.text.tertiary },
  done: { ...typography.heading2, color: colors.text.primary, marginTop: spacing[4] },
  hr: { height: 1, backgroundColor: colors.border.default, marginVertical: spacing[20] },
  metrics: { flexDirection: 'row', gap: spacing[16] },
  metric: { ...typography.displayMd, color: colors.text.primary, marginTop: spacing[4], fontVariant: ['tabular-nums'] },
  metricSub: { ...typography.body2, color: colors.text.primary },
  track: { height: 10, borderRadius: radius.xs, backgroundColor: colors.green[100], marginTop: spacing[12], overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.xs, backgroundColor: colors.green[500] },
  cardTitle: { ...typography.heading2, color: colors.text.primary, marginTop: spacing[4] },
  timeline: { flexDirection: 'row', gap: 6, marginTop: spacing[20] },
  pill: { flex: 1, height: PILL_HEIGHT, borderRadius: radius.md, backgroundColor: colors.neutral[300], alignItems: 'center', justifyContent: 'center' },
  pillBlocked: { backgroundColor: colors.semantic.error },
  // Solved questions in TeachMe green (brand), so they stand apart from the red blocked ones (unanswered stay grey).
  pillSolved: { backgroundColor: colors.green[500] },
  pillOn: { borderWidth: 2, borderColor: colors.green[900] },
  timelineLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing[12] },
  detail: { marginTop: spacing[16], backgroundColor: colors.bg.subtle, borderRadius: radius.lg, padding: spacing[16] },
  detailQ: { ...typography.subtitle, color: colors.text.primary, marginTop: spacing[4] },
  body: { ...typography.body1, color: colors.text.secondary },
  weakHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[8] },
  badge: { backgroundColor: colors.semantic.errorBg, borderRadius: radius.sm, paddingHorizontal: spacing[8], paddingVertical: 2, marginTop: spacing[4] },
  badgeText: { ...typography.caption, color: colors.semantic.error },
  feedback: { ...typography.body1, fontSize: 15, lineHeight: 26, color: colors.text.secondary, marginTop: spacing[16] },
  footer: { paddingHorizontal: layout.screenMargin, paddingTop: spacing[12], backgroundColor: colors.bg.default, alignItems: 'center' },
  shortsMessage: { ...typography.body2, color: colors.text.tertiary, textAlign: 'center', marginBottom: spacing[8] },
  home: { paddingVertical: spacing[12] },
  homeText: { ...typography.body1, color: colors.text.tertiary },
});
