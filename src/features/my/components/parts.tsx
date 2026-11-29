import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, typography } from '@/theme';

// Shared pieces of the MY page. Source: Figma 마이페이지 (node 16:1299).

export const CARD_PADDING = 20;
const CHEVRON = { size: 8, stroke: 2 };

/** White rounded card. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Card heading with the hairline under it ("최근 공부", "설정"). */
export function CardTitle({ children }: { children: string }) {
  return (
    <View>
      <Text style={styles.cardTitle}>{children}</Text>
      <View style={styles.divider} />
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

/** Right-pointing chevron drawn with borders (no icon dependency). */
export function Chevron() {
  return <View style={styles.chevron} />;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg.surface, borderRadius: radius['2xl'], overflow: 'hidden' },
  cardTitle: {
    ...typography.title1,
    color: colors.text.primary,
    paddingHorizontal: CARD_PADDING,
    paddingTop: CARD_PADDING,
    paddingBottom: 13,
  },
  divider: { height: 1, backgroundColor: colors.border.default, marginHorizontal: CARD_PADDING },
  chevron: {
    width: CHEVRON.size,
    height: CHEVRON.size,
    borderTopWidth: CHEVRON.stroke,
    borderRightWidth: CHEVRON.stroke,
    borderColor: colors.neutral[500],
    transform: [{ rotate: '45deg' }],
  },
});
