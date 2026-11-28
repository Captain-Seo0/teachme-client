import { type ComponentRef, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily } from '@/theme';

import { CardMoreIcon, LockBadgeIcon, PinBadgeIcon } from '../components/ProfileIcons';
import { GradientOverlay } from '../components/GradientOverlay';
import { formatViews } from '../utils';
import type { ProfileShort } from './types';

type Props = {
  item: ProfileShort;
  width: number;
  onPress: () => void;
  /** Only passed for my own shorts; opens the manage menu at the button's screen position. */
  onMore?: (anchor: { x: number; y: number }) => void;
};

// Source: Figma TOK profile grid (node 4:5037): 109 x 146 tile, radius 12.
const BASE_WIDTH = 109;
const BASE_HEIGHT = 146;
const SERIF = Platform.select({ ios: 'Times New Roman', default: 'serif' });

export function ShortCard({ item, width, onPress, onMore }: Props) {
  const moreRef = useRef<ComponentRef<typeof View>>(null);
  const height = (width * BASE_HEIGHT) / BASE_WIDTH;
  const { style } = item;

  const openMenu = () => {
    moreRef.current?.measureInWindow((x, y, w, h) => onMore?.({ x: x + w, y: y + h }));
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={onPress}
      style={[styles.card, { width, height, backgroundColor: style.bg }]}
    >
      {style.ruled
        ? [14, 30, 46, 62, 78, 94, 110].map((top) => <View key={top} style={[styles.rule, { top }]} />)
        : null}
      <Text style={[styles.glyph, { color: style.glyphColor, fontSize: style.glyphSize, fontFamily: SERIF }]}>
        {style.glyph}
      </Text>
      <GradientOverlay position="bottom" height={76} from="rgba(0,0,0,0)" to="rgba(15,26,19,0.62)" />
      <Text style={styles.title} numberOfLines={2}>
        {item.title}
      </Text>
      <View style={styles.views}>
        <Text style={styles.heart}>♥</Text>
        <Text style={styles.viewsText}>{formatViews(item.like_count)}</Text>
      </View>
      {onMore ? (
        <Pressable
          ref={moreRef}
          accessibilityRole="button"
          accessibilityLabel="쇼츠 관리"
          hitSlop={6}
          onPress={openMenu}
          style={styles.more}
        >
          <CardMoreIcon />
        </Pressable>
      ) : null}
      {item.pinned ? (
        <View style={[styles.badge, { backgroundColor: '#25B851' }]}>
          <PinBadgeIcon />
          <Text style={styles.badgeText}>고정</Text>
        </View>
      ) : null}
      {item.is_private ? (
        <View style={[styles.badge, { backgroundColor: '#5E6B63' }]}>
          <LockBadgeIcon />
          <Text style={styles.badgeText}>비공개</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', borderRadius: 12 },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#D8E6DC' },
  glyph: { position: 'absolute', top: 24, left: 0, right: 0, textAlign: 'center' },
  title: {
    position: 'absolute',
    left: 8,
    right: 6,
    bottom: 22,
    fontFamily: fontFamily.body.bold,
    fontSize: 11,
    lineHeight: 15.4,
    color: '#FFFFFF',
  },
  views: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 3 },
  heart: { fontSize: 9, lineHeight: 14, color: '#FFFFFF' },
  viewsText: { fontFamily: fontFamily.body.medium, fontSize: 10, lineHeight: 14, color: '#FFFFFF' },
  more: { position: 'absolute', right: 4, top: 4 },
  badge: {
    position: 'absolute',
    left: 6,
    top: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: { fontFamily: fontFamily.body.bold, fontSize: 10, lineHeight: 14, color: '#FFFFFF' },
});
