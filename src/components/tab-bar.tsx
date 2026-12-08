import { Image } from 'expo-image';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { AdBanner } from '@/features/ads/AdBanner';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Outlined when not selected, filled when selected: one pair of pictures per tab. */
const pair = (outline: number, filled: number) => ({ default: outline, selected: filled });
const ICONS: Record<string, { default: number; selected: number }> = {
  matches: pair(require('../../assets/tab-icons/matches.png'), require('../../assets/tab-icons/matches-filled.png')),
  news: pair(require('../../assets/tab-icons/news.png'), require('../../assets/tab-icons/news-filled.png')),
  tables: pair(require('../../assets/tab-icons/tables.png'), require('../../assets/tab-icons/tables-filled.png')),
  explore: pair(require('../../assets/tab-icons/teams.png'), require('../../assets/tab-icons/teams-filled.png')),
  me: pair(require('../../assets/tab-icons/settings.png'), require('../../assets/tab-icons/settings-filled.png')),
};

/**
 * The bottom bar. The selected tab sits in a pill that wraps its picture AND its name, filled with the
 * opposite of the theme (white in the dark theme, black in the light one), with the picture and name drawn
 * in the theme's own background colour so they read on it. The other tabs are plain, in the secondary colour.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View>
      <AdBanner />
      <View style={[styles.bar, { backgroundColor: colors.background, borderTopColor: colors.backgroundSelected, paddingBottom: Math.max(insets.bottom, 6) }]} role="tablist">
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const options = descriptors[route.key]?.options;
          const label = typeof options?.title === 'string' ? options.title : route.name;
          const icon = ICONS[route.name];
          const tint = focused ? colors.background : colors.textSecondary;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}>
              <View style={styles.pill}>
                {/*
                  The rounded background is always there and only its opacity changes. Adding and removing a
                  background colour on a view with rounded corners made Android drop the corners after a few
                  taps (the pill went square); a property that is never added or removed cannot be lost.
                */}
                <View pointerEvents="none" style={[styles.fill, { backgroundColor: colors.text, opacity: focused ? 1 : 0 }]} />
                {icon ? <Image source={focused ? icon.selected : icon.default} style={styles.icon} tintColor={tint} contentFit="contain" /> : null}
                <Text numberOfLines={1} style={[styles.label, { color: tint }]}>
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  pill: { alignItems: 'center', justifyContent: 'center', gap: 1, minWidth: 58, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16 },
  icon: { width: 21, height: 21 },
  label: { fontSize: 10, fontWeight: '600' },
});
