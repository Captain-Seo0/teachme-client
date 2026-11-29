import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, radius, spacing, typography } from '@/theme';

import type { MyStats } from '../stats';
import { Card } from './parts';

// Source: Figma 마이페이지 누적 강의 시간 + 서브 지표 (16:1315). Green block 160 high, metrics row 86 high.
const HERO_HEIGHT = 160;
const PAD = 24;

// Math-symbol pattern behind the hero (Figma bg-pattern 16:1317): glyph, left, top, font size.
const PATTERN: { glyph: string; x: number; y: number; size: number }[] = [
  { glyph: '∑', x: 272, y: -6, size: 72 },
  { glyph: 'π', x: 218, y: 6, size: 40 },
  { glyph: '√x', x: 300, y: 74, size: 36 },
  { glyph: '∫', x: 230, y: 72, size: 56 },
  { glyph: 'x²', x: 188, y: 112, size: 32 },
  { glyph: 'A', x: 282, y: 124, size: 40 },
  { glyph: '∞', x: 180, y: -4, size: 28 },
  { glyph: 'Δ', x: 316, y: 30, size: 30 },
  { glyph: 'a+b', x: 238, y: 128, size: 28 },
  { glyph: '÷', x: 206, y: 42, size: 26 },
  { glyph: 'B', x: 150, y: 128, size: 30 },
  { glyph: '=', x: 326, y: 128, size: 28 },
  { glyph: '%', x: 0, y: 124, size: 26 },
  { glyph: 'θ', x: 128, y: 2, size: 24 },
];

function Unit({ value, unit }: { value: number; unit: string }) {
  return (
    <Text style={styles.big}>
      {value}
      <Text style={styles.bigUnit}>{unit}</Text>
    </Text>
  );
}

function Metric({ value, unit, label }: { value: number; unit: string; label: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>
        {value}
        <Text style={styles.metricUnit}>{unit}</Text>
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export function StatsCard({ stats }: { stats: MyStats }) {
  return (
    <Card>
      <View style={styles.hero}>
        {PATTERN.map((p) => (
          <Text key={p.glyph} style={[styles.glyph, { left: p.x, top: p.y, fontSize: p.size }]}>
            {p.glyph}
          </Text>
        ))}
        <Text style={styles.heroLabel}>지금까지 가르친 시간</Text>
        <View style={styles.bigRow}>
          <Unit value={stats.totalHours} unit="시간 " />
          <Unit value={stats.totalMinutes} unit="분" />
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{`총 ${stats.lessonCount}교시 완강`}</Text>
        </View>
      </View>

      <View style={styles.metrics}>
        <Metric value={stats.averageUnderstanding} unit="%" label="평균 이해도" />
        <View style={styles.separator} />
        <Metric value={stats.filledGaps} unit="개" label="메운 개념 구멍" />
        <View style={styles.separator} />
        <Metric value={stats.streakDays} unit="일" label="연속 수업" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { height: HERO_HEIGHT, backgroundColor: colors.green[500], padding: PAD, overflow: 'hidden' },
  glyph: { position: 'absolute', color: colors.green[400], fontFamily: fontFamily.display },
  heroLabel: { ...typography.body1, color: colors.text.onBrand },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing[4] },
  big: { ...typography.displayLg, color: colors.text.onBrand },
  bigUnit: { fontFamily: fontFamily.display, fontSize: 24, color: colors.text.onBrand },
  pill: {
    position: 'absolute',
    left: PAD,
    bottom: PAD,
    height: 28,
    paddingHorizontal: spacing[12],
    borderRadius: radius.full,
    backgroundColor: colors.green[400],
    justifyContent: 'center',
  },
  pillText: { ...typography.caption, fontFamily: fontFamily.body.bold, color: colors.text.onBrand },
  metrics: { height: 86, flexDirection: 'row', alignItems: 'center' },
  metric: { flex: 1, alignItems: 'center', gap: spacing[4] },
  metricValue: { ...typography.heading2, color: colors.green[500], fontFamily: fontFamily.display },
  metricUnit: { ...typography.body1, color: colors.green[500], fontFamily: fontFamily.body.bold },
  metricLabel: { ...typography.caption, color: colors.text.tertiary },
  separator: { width: 1, height: 36, backgroundColor: colors.border.default },
});
