import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabBarClearance } from '@/features/home/components/HomeTabBar';
import { colors, fontFamily, layout } from '@/theme';

import { FeedItemView } from '../components/FeedItemView';
import { FeedTabs } from '../components/FeedTabs';
import { BackIcon } from '../components/TeachTokIcons';
import { ACTIVE_VIEW_PERCENT } from '../constants';
import { MOCK_FEED } from '../mockFeed';
import { useBlockedIds } from '../moderation/moderationStore';
import type { FeedItem, FeedTab } from '../types';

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
  // Videos from blocked users disappear from the feed. TODO(server): get_teachtok_feed already excludes them.
  const feed = useMemo(() => MOCK_FEED.filter((i) => !blocked.has(i.author.id)), [blocked]);
  const [activeId, setActiveId] = useState<string | null>(MOCK_FEED[0]?.id ?? null);

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: { item: FeedItem }[] }) => {
    const first = viewableItems[0]?.item;
    if (first) setActiveId(first.id);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => <FeedItemView item={item} height={areaHeight} active={item.id === activeId} />,
    [areaHeight, activeId],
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
            extraData={activeId}
            pagingEnabled
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: areaHeight, offset: areaHeight * index, index })}
            viewabilityConfig={{ itemVisiblePercentThreshold: ACTIVE_VIEW_PERCENT }}
            onViewableItemsChanged={onViewableItemsChanged}
          />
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
          <FeedTabs value={tab} onChange={setTab} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  videoArea: { flex: 1 },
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
