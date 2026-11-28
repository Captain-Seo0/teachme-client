import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ILLUSTRATIONS, STUDENT_INFO } from '@/features/onboarding/constants';
import { colors, fontFamily, radius, shadow, spacing, typography } from '@/theme';
import type { AiStudent } from '@/types/profile';

import { STUDENT_CARD } from '../constants';
import { DifficultyStars } from './LessonIcons';

// Source: Figma AI 학생 유형 - 카드형 (16:696 답답이 / 16:747 깐족이 / 16:818 초롱이 / 16:869 똑똑이).
// The stage shows the full-body illustration cropped into the 128px circle (head + shoulders).
const STAGE_HEIGHT = 196;
const RING = 136;
const CIRCLE = 128;
const RING_BORDER = (RING - CIRCLE) / 2;
const CHECK = 30;
// Full-body image is 157 x 286 with a 149px head: scale so the head fills the circle.
const IMAGE_WIDTH = (CIRCLE * 157) / 149;
const IMAGE_HEIGHT = (IMAGE_WIDTH * 858) / 471;
const LABEL_WIDTH = 40;

export function StudentCard({ student, width }: { student: AiStudent; width: number }) {
  const info = STUDENT_INFO[student];
  const card = STUDENT_CARD[student];

  return (
    <View style={[styles.card, { width }]}>
      <View style={[styles.stage, { width }]}>
        <Svg width={width} height={STAGE_HEIGHT} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="stage" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.green[100]} />
              <Stop offset="1" stopColor={colors.bg.surface} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={STAGE_HEIGHT} fill="url(#stage)" />
        </Svg>
        <View style={styles.shadow} />
        <View style={styles.ring}>
          <View style={styles.circle}>
            <Image
              source={ILLUSTRATIONS.studentsFull[student]}
              accessibilityLabel={info.name}
              style={styles.image}
            />
          </View>
        </View>
        <View style={styles.check}>
          <View style={styles.checkMark} />
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{info.name}</Text>
        <View style={styles.quote}>
          <Text style={styles.quoteText}>{card.quote}</Text>
        </View>

        <View style={styles.details}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>설명</Text>
            <Text style={styles.detailText}>{card.description}</Text>
          </View>
          <View style={styles.rule} />
          <View style={[styles.detailRow, styles.centered]}>
            <Text style={styles.detailLabel}>유형</Text>
            <View style={styles.tags}>
              {card.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.rule} />
          <View style={[styles.detailRow, styles.centered]}>
            <Text style={styles.detailLabel}>난이도</Text>
            <DifficultyStars value={card.difficulty} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.surface,
    borderRadius: radius['3xl'],
    overflow: 'hidden',
    paddingBottom: spacing[24],
    ...shadow.e1,
  },
  stage: { height: STAGE_HEIGHT, alignItems: 'center' },
  shadow: {
    position: 'absolute',
    top: 162,
    width: 96,
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.green[900],
    opacity: 0.1,
  },
  ring: {
    position: 'absolute',
    top: 23,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: RING_BORDER,
    borderColor: colors.green[500],
    backgroundColor: colors.illustration.skin,
  },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, overflow: 'hidden', alignItems: 'center' },
  image: { width: IMAGE_WIDTH, height: IMAGE_HEIGHT },
  check: {
    position: 'absolute',
    top: 129,
    left: '50%',
    marginLeft: 38,
    width: CHECK,
    height: CHECK,
    borderRadius: CHECK / 2,
    backgroundColor: colors.green[500],
    borderWidth: 2,
    borderColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Check glyph drawn with borders (no SVG dependency): rotated L shape.
  checkMark: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: colors.text.onBrand,
    transform: [{ rotate: '45deg' }],
  },
  info: { paddingHorizontal: spacing[20], gap: 10, alignItems: 'center' },
  name: { fontFamily: fontFamily.display, fontSize: 22, lineHeight: 32, color: colors.text.primary },
  quote: {
    alignSelf: 'stretch',
    paddingHorizontal: 14,
    paddingVertical: spacing[8],
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
  },
  quoteText: { ...typography.caption, color: colors.green[900], textAlign: 'center' },
  details: {
    alignSelf: 'stretch',
    gap: spacing[12],
    paddingHorizontal: spacing[16],
    paddingVertical: 14,
    borderRadius: radius.xl,
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  detailRow: { flexDirection: 'row', gap: spacing[12], alignItems: 'flex-start' },
  centered: { alignItems: 'center' },
  detailLabel: { ...typography.caption, fontFamily: fontFamily.body.bold, color: colors.green[500], width: LABEL_WIDTH },
  detailText: { ...typography.micro, fontFamily: fontFamily.body.regular, lineHeight: 16, flex: 1, color: colors.text.primary },
  rule: { height: 1, backgroundColor: colors.border.default },
  tags: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: spacing[4] },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  tagText: { ...typography.micro, fontFamily: fontFamily.body.medium, color: colors.text.secondary },
});
