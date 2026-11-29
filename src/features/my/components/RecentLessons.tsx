import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { ILLUSTRATIONS } from '@/features/onboarding/constants';
import { colors, fontFamily, radius, spacing, typography } from '@/theme';

import type { RecentLesson } from '../stats';
import { Card, CardTitle, Chevron, Divider } from './parts';

// Source: Figma 마이페이지 수업 기록 리스트 (16:1348). Rows 114 high, thumbnail 76, text column to its right.
const THUMB = 76;

function Chip({ label, brand }: { label: string; brand?: boolean }) {
  return (
    <View style={[styles.chip, brand ? styles.chipBrand : styles.chipNeutral]}>
      <Text style={[styles.chipText, brand && styles.chipTextBrand]}>{label}</Text>
    </View>
  );
}

function Row({ lesson }: { lesson: RecentLesson }) {
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        {lesson.aiStudent ? (
          <Image source={ILLUSTRATIONS.students[lesson.aiStudent]} style={styles.thumbImage} resizeMode="contain" />
        ) : null}
      </View>
      <View style={styles.text}>
        <Text style={styles.date} numberOfLines={1}>{`${lesson.dateLabel} · ${lesson.subject}`}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {lesson.title}
        </Text>
        {lesson.summary ? (
          <Text style={styles.summary} numberOfLines={1}>
            {lesson.summary}
          </Text>
        ) : null}
        <View style={styles.chips}>
          {lesson.minutes !== null ? <Chip label={`${lesson.minutes}분`} /> : null}
          {lesson.understanding !== null ? <Chip brand label={`이해도 ${lesson.understanding}%`} /> : null}
        </View>
      </View>
    </View>
  );
}

type Props = { lessons: RecentLesson[]; onSeeAll: () => void };

export function RecentLessons({ lessons, onSeeAll }: Props) {
  return (
    <Card>
      <CardTitle>최근 공부</CardTitle>
      {lessons.length === 0 ? (
        <Text style={styles.empty}>아직 수업 기록이 없어요</Text>
      ) : (
        <>
          {lessons.map((lesson) => (
            <Row key={lesson.id} lesson={lesson} />
          ))}
          <Divider />
          <Pressable accessibilityRole="button" onPress={onSeeAll} style={styles.seeAll}>
            <Text style={styles.seeAllText}>전체보기</Text>
            <Chevron />
          </Pressable>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { ...typography.body1, color: colors.text.tertiary, textAlign: 'center', paddingVertical: spacing[32] },
  row: { flexDirection: 'row', gap: spacing[16], paddingHorizontal: 14, paddingVertical: spacing[16] },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.lg,
    backgroundColor: colors.illustration.board,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: THUMB - spacing[8], height: THUMB - spacing[8] },
  text: { flex: 1, gap: 3 },
  date: { ...typography.caption, color: colors.text.tertiary },
  title: { ...typography.title2, color: colors.text.primary },
  summary: { ...typography.body2, color: colors.text.secondary },
  chips: { flexDirection: 'row', gap: 6, marginTop: spacing[4] },
  chip: { height: 19, paddingHorizontal: spacing[8], borderRadius: radius.full, justifyContent: 'center' },
  chipNeutral: { backgroundColor: colors.neutral[200] },
  chipBrand: { backgroundColor: colors.green[100] },
  chipText: { ...typography.micro, fontFamily: fontFamily.body.medium, color: colors.text.secondary },
  chipTextBrand: { color: colors.green[800] },
  seeAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[8], height: 48 },
  seeAllText: { ...typography.caption, color: colors.text.secondary },
});
