import type { ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { colors, fontFamily, layout, radius, shadow, spacing } from '@/theme';

import { HomeTabIcon, MyTabIcon, TeachTokTabIcon } from './HomeIcons';

// Source: Figma "홈 화면" navigationbar (node 16:187): white pill 335 x 70, three 72 x 60 buttons.
// Figma only draws the selected state for 홈; the other tabs use the same selected colors.
// Colors below are Figma values that are not in the theme tokens.
const BAR_HEIGHT = 70;
const BAR_RADIUS = 24;
const BUTTON = { width: 72, height: 60 };
const BAR_GAP = 36;
const ACTIVE_BG = '#EEFFEA';
const ACTIVE_COLOR = '#2AA132';
const INACTIVE_COLOR = '#B1B5BB';

/** Distance from the screen bottom to the bar's bottom edge. */
function bottomOffset(insetBottom: number) {
  return Math.max(insetBottom, spacing[12]) + spacing[4];
}

/** Space the floating bar occupies at the bottom, for screens that keep content clear of it. */
export function tabBarClearance(insetBottom: number) {
  return BAR_HEIGHT + bottomOffset(insetBottom);
}

const TABS: Record<string, { label: string; Icon: ComponentType<{ color: string }> }> = {
  index: { label: '홈', Icon: HomeTabIcon },
  teachtok: { label: '티치톡', Icon: TeachTokTabIcon },
  my: { label: '마이', Icon: MyTabIcon },
};

export function HomeTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: bottomOffset(insets.bottom) }]}
    >
      <View style={styles.bar} role="tablist">
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = index === state.index;
          const color = focused ? ACTIVE_COLOR : INACTIVE_COLOR;

          return (
            <Pressable
              key={route.key}
              role="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={[styles.button, focused && { backgroundColor: ACTIVE_BG }]}
            >
              <tab.Icon color={color} />
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenMargin,
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: BAR_RADIUS,
    backgroundColor: colors.bg.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: BAR_GAP,
    ...shadow.e1,
  },
  button: {
    width: BUTTON.width,
    height: BUTTON.height,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamily.body.bold,
    fontSize: 12,
    lineHeight: 12,
    letterSpacing: -0.24,
    marginTop: -2,
  },
});
