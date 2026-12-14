import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useAppFrame } from '@/hooks/useAppFrame';
import { colors, layout, radius, spacing, typography } from '@/theme';
import type { AiStudent } from '@/types/profile';

import { LessonLayout } from '../components/LessonLayout';
import { StudentCard } from '../components/StudentCard';
import { LARGE_MATERIAL_BYTES, STUDENT_ORDER } from '../constants';
import { createLesson, LessonServiceError } from '../lessonService';
import { useLessonSetup } from '../LessonSetupProvider';

// Source: Figma AI 학생 유형 - 카드형 (16:696~16:869). Swiping the card changes the selected student.
const DOTS = { size: 6, activeWidth: 18, gap: 6 };

export function StudentScreen() {
  const router = useRouter();
  const { session, profile } = useAuth();
  const { subjectName, materials, aiStudent, setAiStudent, reset } = useLessonSetup();
  const { width } = useAppFrame();
  const pagerRef = useRef<ScrollViewInstance>(null);
  /** True once the pager has been scrolled to the starting student (scroll events before that are ignored). */
  const placed = useRef(false);

  const selected: AiStudent = aiStudent ?? profile?.matched_student ?? STUDENT_ORDER[0];
  const index = Math.max(0, STUDENT_ORDER.indexOf(selected));
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; name: string; large: boolean }>();
  const [error, setError] = useState<string>();
  // Set once the lesson is saved: reset() empties the setup state, which must not bounce us back to subject.
  const saved = useRef(false);

  // Opened without going through the subject screen (e.g. restored route): start over there.
  if (!saved.current && (!subjectName.trim() || materials.length === 0)) return <Redirect href="/lesson/subject" />;

  const cardWidth = width - layout.screenMargin * 2;

  function goTo(i: number) {
    setAiStudent(STUDENT_ORDER[i]);
    pagerRef.current?.scrollTo({ x: i * width, animated: true });
  }

  // The page under the scroll position is the selected student. onScroll (not onMomentumScrollEnd): the web
  // ScrollView never fires the momentum event, so the dots and the saved student used to stay on the first one.
  function onPagerScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!placed.current || width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    const student = STUDENT_ORDER[Math.min(Math.max(next, 0), STUDENT_ORDER.length - 1)];
    if (student !== selected) setAiStudent(student);
  }

  async function save() {
    const userId = session?.user.id;
    if (saving || !userId) return;
    setError(undefined);
    setProgress(undefined);
    setSaving(true);
    try {
      const { lessonId } = await createLesson(
        userId,
        {
          subjectName,
          aiStudent: selected,
          materials: materials.map((m) => ({ uri: m.uri, name: m.name, mime: m.mime, size: m.size, note: m.note })),
        },
        (current, total, file) =>
          setProgress({ current, total, name: file.name, large: (file.size ?? 0) >= LARGE_MATERIAL_BYTES }),
      );
      // Clear the setup so going back never re-submits the same subject and files as a duplicate lesson.
      saved.current = true;
      router.replace({ pathname: '/lesson/ready', params: { lessonId } });
      reset();
    } catch (e) {
      // The service already rolled back; the setup state is kept so the user can retry.
      setError(e instanceof LessonServiceError ? e.message : '수업을 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
      setSaving(false);
    }
  }

  return (
    <LessonLayout
      title="AI 학생 유형 선택하기"
      step={2}
      onBack={() => router.back()}
      cta={{ label: '수업 시작하기', onPress: save, loading: saving }}
      footerNote={
        saving && progress ? (
          <Text accessibilityLiveRegion="polite" style={styles.progress} numberOfLines={3}>
            {`${progress.current}/${progress.total}개 업로드 중\n${progress.name}`}
            {progress.large ? '\n큰 파일은 시간이 조금 걸려요. 잠시만 기다려 주세요.' : ''}
          </Text>
        ) : error ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        ) : null
      }
    >
      <View style={styles.body}>
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          scrollEnabled={!saving}
          showsHorizontalScrollIndicator={false}
          onLayout={() => {
            // Start on the selected student once; after that the scroll position decides.
            if (placed.current) return;
            pagerRef.current?.scrollTo({ x: index * width, animated: false });
            requestAnimationFrame(() => {
              placed.current = true;
            });
          }}
          scrollEventThrottle={16}
          onScroll={onPagerScroll}
          onMomentumScrollEnd={onPagerScroll}
        >
          {STUDENT_ORDER.map((student) => (
            <View key={student} style={[styles.page, { width }]}>
              <StudentCard student={student} width={cardWidth} />
            </View>
          ))}
        </ScrollView>

        <View style={styles.dots} accessibilityLabel={`${STUDENT_ORDER.length}명 중 ${index + 1}번째`}>
          {STUDENT_ORDER.map((student, i) => (
            // A dot moves the pager there: with a mouse on the web, swiping the card is hard.
            <Pressable
              key={student}
              onPress={() => goTo(i)}
              disabled={saving}
              hitSlop={{ top: 12, bottom: 12, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}번째 AI 학생 보기`}
              accessibilityState={{ selected: i === index }}
            >
              <View
                style={[
                  styles.dot,
                  i === index
                    ? { width: DOTS.activeWidth, backgroundColor: colors.green[500] }
                    : { backgroundColor: colors.neutral[200] },
                ]}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </LessonLayout>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing[24], gap: spacing[16] },
  page: { paddingHorizontal: layout.screenMargin },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: DOTS.gap },
  dot: { width: DOTS.size, height: DOTS.size, borderRadius: radius.xs },
  progress: { ...typography.caption, color: colors.text.secondary, textAlign: 'center' },
  error: { ...typography.caption, color: colors.semantic.error, textAlign: 'center' },
});
