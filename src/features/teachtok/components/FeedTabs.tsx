import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, spacing } from '@/theme';

import { FEED_TABS } from '../constants';
import type { FeedTab } from '../types';

type Props = { value: FeedTab; onChange: (tab: FeedTab) => void };

const ACTIVE = '#FFFFFF';
const INACTIVE = 'rgba(255,255,255,0.6)';

/** Top tab row over the video (Figma TOK-01). */
export function FeedTabs({ value, onChange }: Props) {
  return (
    <View style={styles.row} role="tablist">
      {FEED_TABS.map((tab) => {
        const selected = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            role="tab"
            accessibilityState={{ selected }}
            hitSlop={spacing[8]}
            onPress={() => onChange(tab.value)}
          >
            <Text style={[styles.label, { color: selected ? ACTIVE : INACTIVE }]}>{tab.label}</Text>
            {selected ? <View style={styles.underline} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[20] },
  label: { fontFamily: fontFamily.body.bold, fontSize: 16, lineHeight: 24 },
  underline: { height: 2, marginTop: 2, borderRadius: 1, backgroundColor: ACTIVE },
});
