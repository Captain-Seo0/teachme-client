import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

import { FeedItemView } from '../components/FeedItemView';
import { FeedTabs } from '../components/FeedTabs';
import { ACTIVE_VIEW_PERCENT } from '../constants';
import { MOCK_FEED } from '../mockFeed';
import type { FeedItem, FeedTab } from '../types';

// Source: Figma "티치톡" feed (node 1:3354). Data is mocked until the feed endpoint exists.
export default function TeachTokScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<FeedTab>('recommended');
  const [height, setHeight] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(MOCK_FEED[0]?.id ?? null);

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: { item: FeedItem }[] }) => {
    const first = viewableItems[0]?.item;
    if (first) setActiveId(first.id);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => <FeedItemView item={item} height={height} active={item.id === activeId} />,
    [height, activeId],
  );

  return (
    <View style={styles.root} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 ? (
        <FlatList
          data={MOCK_FEED}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          extraData={activeId}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          viewabilityConfig={{ itemVisiblePercentThreshold: ACTIVE_VIEW_PERCENT }}
          onViewableItemsChanged={onViewableItemsChanged}
        />
      ) : null}
      <View pointerEvents="box-none" style={[styles.tabs, { paddingTop: insets.top + spacing[8] }]}>
        <FeedTabs value={tab} onChange={setTab} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.green[900] },
  tabs: { position: 'absolute', top: 0, left: 0, right: 0 },
});
