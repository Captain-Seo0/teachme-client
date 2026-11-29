import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabBarClearance } from '@/features/home/components/HomeTabBar';
import { colors, fontFamily, layout } from '@/theme';

import { FeedItemView } from '../components/FeedItemView';
import { FeedTabs } from '../components/FeedTabs';
import { BackIcon } from '../components/TeachTokIcons';
import { ACTIVE_VIEW_PERCENT } from '../constants';
import { fetchFeed } from '../api';
import { loadBlockedIds, useBlockedIds } from '../moderation/moderationStore';
import type { FeedItem, FeedTab } from '../types';
import { usePlaybackAllowed } from '../usePlaybackAllowed';

// Source: Figma TOK-01 (node 4:4105), 375 x 812. Status bar 54, header row (back + title) at 66.66,
// tabs at 99, video area 690 high, floating tab bar below it. Data is mocked until the feed endpoint exists.
const STATUS_BAR = 54;
const HEADER_TOP = 12.66; // below the status bar
const HEADER_ICON = 30;
const TABS_TOP = 99 - 54 - HEADER_TOP - HEADER_ICON; // gap between header row and tabs
const VIDEO_TO_TAB_BAR_GAP = 14;

export default function TeachTokScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<FeedTab>('recommended');
  const [areaHeight, setAreaHeight] = useState(0);
  const blocked = useBlockedIds();
  const playbackAllowed = usePlaybackAllowed();
  // One loaded page list per tab; `page.tab !== tab` means the new tab is still loading.
  const [page, setPage] = useState<{ tab: FeedTab; items: FeedItem[]; nextOffset: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFeed(tab, 0).then(
      (res) => {
        if (cancelled) return;
        setPage({ tab, items: res.items, nextOffset: res.nextOffset });
        setActiveId(res.items[0]?.id ?? null);
      },
      (e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : '피드를 불러오지 못했어요.');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [tab, reloadKey]);

  // Seeds the block list so hidden users stay hidden after an app restart. Failure is not fatal.
  useEffect(() => {
    loadBlockedIds().catch(() => undefined);
  }, []);

  const changeTab = (next: FeedTab) => {
    setError(null);
    setTab(next);
  };

  const loading = !error && page?.tab !== tab;
  // Videos from blocked users disappear from the feed (the server already excludes them on reload).
  const feed = useMemo(
    () => (page?.tab === tab ? page.items.filter((i) => !blocked.has(i.author.id)) : []),
    [page, tab, blocked],
  );

  const loadMore = () => {
    if (!page || page.tab !== tab || page.nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    fetchFeed(tab, page.nextOffset)
      .then((res) =>
        setPage((cur) =>
          cur && cur.tab === tab ? { tab, items: [...cur.items, ...res.items], nextOffset: res.nextOffset } : cur,
        ),
      )
      .catch(() => undefined)
      .finally(() => setLoadingMore(false));
  };

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: { item: FeedItem }[] }) => {
    const first = viewableItems[0]?.item;
    if (first) setActiveId(first.id);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => (
      <FeedItemView item={item} height={areaHeight} active={playbackAllowed && item.id === activeId} />
    ),
    [areaHeight, activeId, playbackAllowed],
  );

  const bottomSpace = tabBarClearance(insets.bottom) + VIDEO_TO_TAB_BAR_GAP;
  const statusBar = Math.max(insets.top, STATUS_BAR - 10);

  return (
    <View style={styles.root}>
      <View
        style={[styles.videoArea, { marginBottom: bottomSpace }]}
        onLayout={(e) => setAreaHeight(e.nativeEvent.layout.height)}
      >
        {areaHeight > 0 ? (
          <FlatList
            data={feed}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            extraData={`${activeId}:${playbackAllowed}`}
            pagingEnabled
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: areaHeight, offset: areaHeight * index, index })}
            viewabilityConfig={{ itemVisiblePercentThreshold: ACTIVE_VIEW_PERCENT }}
            onViewableItemsChanged={onViewableItemsChanged}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
          />
        ) : null}
        {loading ? <ActivityIndicator color="#FFFFFF" style={styles.center} /> : null}
        {error ? (
          <View style={styles.center}>
            <Text style={styles.message}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setError(null);
                setReloadKey((k) => k + 1);
              }}
              style={styles.retry}
            >
              <Text style={styles.retryText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
        {!loading && !error && feed.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.message}>
              {tab === 'following' ? '팔로우한 사람의 영상이 아직 없어요' : '아직 올라온 영상이 없어요'}
            </Text>
          </View>
        ) : null}
      </View>

      <View pointerEvents="box-none" style={[styles.header, { paddingTop: statusBar + HEADER_TOP }]}>
        <View style={styles.titleRow} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로"
            hitSlop={8}
            onPress={() => router.navigate('/')}
            style={styles.back}
          >
            <BackIcon />
          </Pressable>
          <Text style={styles.title} pointerEvents="none">
            Teach Tok
          </Text>
        </View>
        <View style={{ marginTop: TABS_TOP }}>
          <FeedTabs value={tab} onChange={changeTab} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  videoArea: { flex: 1 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12 },
  message: { fontFamily: fontFamily.body.medium, fontSize: 14, lineHeight: 20, color: '#FFFFFF' },
  retry: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)' },
  retryText: { fontFamily: fontFamily.body.bold, fontSize: 13, color: '#FFFFFF' },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  titleRow: { height: HEADER_ICON, justifyContent: 'center' },
  back: { position: 'absolute', left: layout.screenMargin - 0.19, width: HEADER_ICON, height: HEADER_ICON },
  title: {
    textAlign: 'center',
    fontFamily: fontFamily.display,
    fontSize: 20,
    lineHeight: 20,
    letterSpacing: -0.4,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.15)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
  },
});
