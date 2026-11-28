import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily } from '@/theme';

import { FEED_TABS } from '../constants';
import type { FeedTab } from '../types';
import { CrownIcon } from './TeachTokIcons';

type Props = { value: FeedTab; onChange: (tab: FeedTab) => void };

const ACCENT = '#14E753';

// Source: Figma TOK-01 "Top Tab Bar" (node 0:251): 12px label, 12 x 5 padding, 16 gap, selected = green + underline.
// Paperlogy Medium / SemiBold are not loaded (only Bold), so the display font is used for both.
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
            onPress={() => onChange(tab.value)}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            {selected && tab.value === 'popular' ? <CrownIcon /> : null}
            <Text style={[styles.label, { color: selected ? ACCENT : '#FFFFFF' }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  tabSelected: { borderBottomColor: ACCENT },
  label: {
    fontFamily: fontFamily.display,
    fontSize: 12,
    lineHeight: 19,
    letterSpacing: -0.12,
    textAlign: 'center',
  },
});
