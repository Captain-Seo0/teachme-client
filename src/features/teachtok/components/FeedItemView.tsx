import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabBarClearance } from '@/features/home/components/HomeTabBar';
import { showComingSoon } from '@/features/home/comingSoon';
import { AVATAR_OPTIONS } from '@/features/onboarding/constants';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

import type { FeedItem } from '../types';
import { CrownIcon } from './TeachTokIcons';
import { SideActions } from './SideActions';

type Props = { item: FeedItem; height: number; active: boolean };

const PROGRESS_BG = '#9C9C9C';
const PROGRESS_FG = '#EF4242';
const PILL_BG = 'rgba(255,255,255,0.2)';

/** One full-screen feed card: video, side buttons, author/caption, progress bar (Figma TOK-01). */
export function FeedItemView({ item, height, active }: Props) {
  const insets = useSafeAreaInsets();
  const [liked, setLiked] = useState(item.viewer.liked);
  const [saved, setSaved] = useState(item.viewer.saved);
  const [likeCount, setLikeCount] = useState(item.like_count);
  const [paused, setPaused] = useState(false);

  const player = useVideoPlayer(item.video_url, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.25;
  });

  // Plays only while the card is the visible one and the user has not tapped to pause.
  const shouldPlay = active && !paused && item.video_url !== null;
  useEffect(() => {
    if (shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay]);

  const time = useEvent(player, 'timeUpdate', { currentTime: 0, bufferedPosition: 0, currentLiveTimestamp: null, currentOffsetFromLive: null });
  const duration = player.duration > 0 ? player.duration : item.duration_sec;
  const progress = Math.min(1, Math.max(0, time.currentTime / duration));

  const avatarColor = AVATAR_OPTIONS.find((a) => a.id === item.author.avatar_key)?.color ?? colors.green[100];

  const toggleLike = () => {
    setLikeCount((n) => n + (liked ? -1 : 1));
    setLiked((v) => !v);
  };

  return (
    <View style={[styles.card, { height }]}>
      {item.video_url ? (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.noVideo]}>
          <Text style={styles.noVideoText}>{item.unit_name}</Text>
        </View>
      )}
      <Pressable
        accessibilityLabel={paused ? '재생' : '일시정지'}
        style={StyleSheet.absoluteFill}
        onPress={() => setPaused((v) => !v)}
      />

      <View
        pointerEvents="box-none"
        style={[styles.overlay, { paddingBottom: tabBarClearance(insets.bottom) + spacing[16] }]}
      >
        <View style={styles.bottomRow} pointerEvents="box-none">
          <View style={styles.caption} pointerEvents="box-none">
            <Pressable style={styles.authorRow} onPress={showComingSoon} accessibilityRole="button">
              <View style={[styles.avatar, { backgroundColor: avatarColor }]} />
              <Text style={styles.nickname}>@{item.author.nickname}</Text>
            </Pressable>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.hashtags} numberOfLines={1}>
              {item.hashtags.map((t) => `#${t}`).join(' ')}
            </Text>
            {item.ai_generated ? (
              <View style={styles.pill}>
                <CrownIcon />
                <Text style={styles.pillText}>AI로 자동 생성됨</Text>
              </View>
            ) : null}
          </View>
          <SideActions
            liked={liked}
            saved={saved}
            likeCount={likeCount}
            commentCount={item.comment_count}
            onLike={toggleLike}
            onComment={showComingSoon}
            onSave={() => setSaved((v) => !v)}
            onShare={showComingSoon}
          />
        </View>
      </View>

      <View style={[styles.track, { bottom: tabBarClearance(insets.bottom) - spacing[4] }]}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        <View style={[styles.knob, { left: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#000000', overflow: 'hidden' },
  noVideo: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green[900] },
  noVideoText: { fontFamily: fontFamily.display, fontSize: 32, color: '#FFFFFF' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', paddingHorizontal: layout.screenMargin },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing[16] },
  caption: { flex: 1, gap: spacing[8] },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[8] },
  avatar: { width: 32, height: 32, borderRadius: radius.full, borderWidth: 1, borderColor: '#FFFFFF' },
  nickname: { fontFamily: fontFamily.body.bold, fontSize: 15, lineHeight: 22, color: '#FFFFFF' },
  title: { fontFamily: fontFamily.body.medium, fontSize: 14, lineHeight: 22, color: '#FFFFFF' },
  hashtags: { fontFamily: fontFamily.body.medium, fontSize: 13, lineHeight: 20, color: 'rgba(255,255,255,0.8)' },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[4],
    borderRadius: radius.full,
    backgroundColor: PILL_BG,
  },
  pillText: { fontFamily: fontFamily.body.bold, fontSize: 11, lineHeight: 16, color: '#FFFFFF' },
  track: { position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: PROGRESS_BG },
  fill: { height: 3, backgroundColor: PROGRESS_FG },
  knob: { position: 'absolute', top: -4.5, width: 12, height: 12, marginLeft: -6, borderRadius: 6, backgroundColor: PROGRESS_FG },
});
