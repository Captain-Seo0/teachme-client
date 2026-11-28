import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, spacing } from '@/theme';

import { formatCount } from '../utils';
import { BookmarkIcon, CommentIcon, LikeIcon, ShareIcon } from './TeachTokIcons';

type Props = {
  liked: boolean;
  saved: boolean;
  likeCount: number;
  commentCount: number;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onShare: () => void;
};

/** Right-hand button stack: like / comment / bookmark / share (Figma 티치톡 사이드 버튼). */
export function SideActions(p: Props) {
  return (
    <View style={styles.stack}>
      <Action label="좋아요" count={p.likeCount} onPress={p.onLike} selected={p.liked} iconHeight={32.64}>
        <LikeIcon filled={p.liked} />
      </Action>
      <Action label="댓글" count={p.commentCount} onPress={p.onComment}>
        <CommentIcon />
      </Action>
      <Action label="저장" onPress={p.onSave} selected={p.saved}>
        <BookmarkIcon filled={p.saved} />
      </Action>
      <Action label="공유" onPress={p.onShare}>
        <ShareIcon />
      </Action>
    </View>
  );
}

type ActionProps = {
  label: string;
  count?: number;
  selected?: boolean;
  /** Icon box height from Figma: 32.64 for like, 35 for the rest. */
  iconHeight?: number;
  onPress: () => void;
  children: React.ReactNode;
};

function Action({ label, count, selected, iconHeight = 35, onPress, children }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={spacing[8]}
      onPress={onPress}
      style={styles.action}
    >
      <View style={[styles.icon, { height: iconHeight }]}>{children}</View>
      {count !== undefined ? <Text style={styles.count}>{formatCount(count)}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: { alignItems: 'center', gap: 28 },
  action: { width: 35, alignItems: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  count: {
    marginTop: 5.44,
    fontFamily: fontFamily.display,
    fontSize: 13.6,
    lineHeight: 13.6,
    letterSpacing: -0.272,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
