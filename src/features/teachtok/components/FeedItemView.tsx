import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, layout, radius } from '@/theme';

import { setLiked as setLikedRemote, setSaved as setSavedRemote } from '../api';
import { AVATAR_IMAGES } from '../constants';
import type { FeedItem } from '../types';
import { avatarIndexFor } from '../utils';
import { CommentsSheet } from './CommentsSheet';
import { GradientOverlay } from './GradientOverlay';
import { ShareSheet } from './ShareSheet';
import { SideActions } from './SideActions';

type Props = { item: FeedItem; height: number; active: boolean };

// Source: Figma TOK-01 (node 4:4105), 375 x 812. Video area is 690 high; the tab bar sits below it.
const TRACK_BG = '#9C9C9C';
const TRACK_FG = '#EF4242';
const AVATAR_SIZE = 40;
const BOTTOM_ROW_GAP = 13; // author row bottom -> progress line
const SIDE_STACK_HEIGHT = 258;
// Side stack center sits at 373 of the 690 high video area.
const SIDE_STACK_CENTER = 373 / 690;

/** One feed card: video, gradients, side buttons, author row and progress line. */
export function FeedItemView({ item, height, active }: Props) {
  const router = useRouter();
  const [liked, setLiked] = useState(item.viewer.liked);
  const [saved, setSaved] = useState(item.viewer.saved);
  const [likeCount, setLikeCount] = useState(item.like_count);
  const [commentCount, setCommentCount] = useState(item.comment_count);
  const [paused, setPaused] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const player = useVideoPlayer(item.video_url, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.25;
  });

  // Plays only while the card is the visible one and the user has not tapped to pause.
  const shouldPlay = active && !paused && !commentsOpen && !shareOpen && item.video_url !== null;
  useEffect(() => {
    if (shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay]);

  // Never leave a player sounding after the card goes away.
  useEffect(
    () => () => {
      try {
        player.pause();
      } catch {
        // already released
      }
    },
    [player],
  );

  const time = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    bufferedPosition: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
  });
  const duration = player.duration > 0 ? player.duration : item.duration_sec;
  const progress = Math.min(1, Math.max(0, time.currentTime / duration));

  const avatar = AVATAR_IMAGES[avatarIndexFor(item.author.id, AVATAR_IMAGES.length)];

  const toggleLike = () => {
    const next = !liked;
    setLikeCount((n) => n + (next ? 1 : -1));
    setLiked(next);
    setLikedRemote(item.id, next).catch(() => {
      setLikeCount((n) => n + (next ? -1 : 1));
      setLiked(!next);
      Alert.alert('좋아요를 저장하지 못했어요', '잠시 후 다시 시도해 주세요.');
    });
  };

  const changeSaved = (next: boolean) => {
    setSaved(next);
    setSavedRemote(item.id, next).catch(() => {
      setSaved(!next);
      Alert.alert('보관함에 저장하지 못했어요', '잠시 후 다시 시도해 주세요.');
    });
  };

  return (
    <View style={[styles.card, { height }]}>
      {item.video_url ? (
        <VideoView player={player} style={styles.video} contentFit="cover" nativeControls={false} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.noVideo]}>
          <Text style={styles.noVideoText}>{item.unit_name}</Text>
        </View>
      )}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim]} />
      <GradientOverlay position="top" height={321} from="rgba(15,26,19,0.7)" to="rgba(15,26,19,0)" />
      <GradientOverlay position="bottom" height={180} from="rgba(15,26,19,0)" to="rgba(15,26,19,0.45)" />
      <Pressable
        accessibilityLabel={paused ? '재생' : '일시정지'}
        style={StyleSheet.absoluteFill}
        onPress={() => setPaused((v) => !v)}
      />

      <View
        pointerEvents="box-none"
        style={[styles.side, { top: height * SIDE_STACK_CENTER - SIDE_STACK_HEIGHT / 2 }]}
      >
        <SideActions
          liked={liked}
          saved={saved}
          likeCount={likeCount}
          commentCount={commentCount}
          onLike={toggleLike}
          onComment={() => setCommentsOpen(true)}
          onSave={() => changeSaved(!saved)}
          onShare={() => setShareOpen(true)}
        />
      </View>

      <View pointerEvents="box-none" style={styles.authorWrap}>
        <Pressable
          style={styles.authorRow}
          onPress={() => router.push(`/profile/${item.author.id}`)}
          accessibilityRole="button"
        >
          <Image source={avatar} style={styles.avatar} />
          <View style={styles.authorBody}>
            <View style={styles.names}>
              <Text style={styles.nickname}>@{item.author.nickname}</Text>
              <Text style={styles.hashtags} numberOfLines={1}>
                {item.hashtags.map((t) => `#${t}`).join('  ')}
              </Text>
            </View>
            {item.ai_generated ? (
              <View style={styles.pill}>
                <Text style={styles.pillText}>AI로 자동 생성됨</Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      </View>

      <CommentsSheet
        visible={commentsOpen}
        shortformId={item.id}
        commentCount={commentCount}
        onClose={() => setCommentsOpen(false)}
        onAdded={() => setCommentCount((n) => n + 1)}
      />
      <ShareSheet
        visible={shareOpen}
        item={item}
        onClose={() => setShareOpen(false)}
        onSave={() => changeSaved(true)}
      />

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        <View style={[styles.knob, { left: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#000000', overflow: 'hidden' },
  // Web renders a <video> tag, which keeps its own size with only top/left/right/bottom set,
  // so width and height are spelled out to make it fill the card.
  video: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  dim: { backgroundColor: 'rgba(15,26,19,0.12)' },
  noVideo: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green[900] },
  noVideoText: { fontFamily: fontFamily.display, fontSize: 32, color: '#FFFFFF' },
  side: { position: 'absolute', right: layout.screenMargin, height: SIDE_STACK_HEIGHT },
  authorWrap: { position: 'absolute', left: layout.screenMargin, right: layout.screenMargin, bottom: BOTTOM_ROW_GAP },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: radius.full },
  authorBody: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  names: { flexShrink: 1, gap: 4 },
  nickname: { fontFamily: fontFamily.display, fontSize: 20, lineHeight: 20, letterSpacing: -0.4, color: '#FFFFFF' },
  hashtags: {
    fontFamily: fontFamily.body.medium,
    fontSize: 12,
    lineHeight: 19,
    letterSpacing: -0.12,
    color: '#FFFFFF',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: '#F5F5F5',
  },
  pillText: {
    fontFamily: fontFamily.body.medium,
    fontSize: 12,
    lineHeight: 19,
    letterSpacing: -0.12,
    color: '#535353',
  },
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: TRACK_BG },
  fill: { height: 3, backgroundColor: TRACK_FG },
  knob: { position: 'absolute', top: -4.5, width: 12, height: 12, marginLeft: -6, borderRadius: 6, backgroundColor: TRACK_FG },
});
