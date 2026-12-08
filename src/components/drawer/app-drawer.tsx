import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { ThemedText } from '@/components/themed-text';
import { Wordmark } from '@/components/wordmark';
import { Spacing } from '@/constants/theme';
import { useDrawer } from '@/features/drawer/store';
import { useTheme } from '@/hooks/use-theme';

interface Item {
  icon: IconName;
  label: string;
  note?: string;
  href: string;
}

/**
 * The side drawer, from the right: everything that is not one of the five tabs (competitions, countries and the XI builder).
 * It slides in over the screen, closes on a tap outside it or the back button, and
 * closes itself on choosing something. It is mounted once, at the app's root.
 */
export function AppDrawer() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const open = useDrawer((s) => s.open);
  const hide = useDrawer((s) => s.hide);
  const panelWidth = Math.min(320, width * 0.82);
  const [slide] = useState(() => new Animated.Value(panelWidth));

  useEffect(() => {
    if (!open) return;
    slide.setValue(panelWidth);
    Animated.timing(slide, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open, panelWidth, slide]);

  const items: Item[] = [
    { icon: 'trophy', label: t('explore.competitions'), note: t('explore.competitionsNote'), href: '/competitions' },
    { icon: 'globe', label: t('explore.countries'), note: t('explore.countriesNote'), href: '/countries' },
    { icon: 'play', label: t('explore.highlights'), note: t('explore.highlightsNote'), href: '/highlights' },
    { icon: 'shirt', label: t('explore.xi'), note: t('explore.xiNote'), href: '/xi' },
  ];

  const go = (href: string) => {
    hide();
    router.push(href as never);
  };

  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={hide}>
      <View style={styles.root}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close menu" style={styles.backdrop} onPress={hide} />
        <Animated.View style={[styles.panel, { width: panelWidth, backgroundColor: theme.background, transform: [{ translateX: slide }] }]}>
          <SafeAreaView style={{ flex: 1 }}>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>
                <Wordmark />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={hide} hitSlop={8} style={styles.close}>
                <Icon name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.group}>
              {t('explore.title').toUpperCase()}
            </ThemedText>
            {items.map((item) => (
              <Pressable key={item.href} accessibilityRole="button" onPress={() => go(item.href)} style={styles.row}>
                <Icon name={item.icon} size={22} color={theme.text} />
                <View style={{ flex: 1 }}>
                  <ThemedText>{item.label}</ThemedText>
                  {item.note ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {item.note}
                    </ThemedText>
                  ) : null}
                </View>
                <Icon name="right" size={18} color={theme.textSecondary} />
              </Pressable>
            ))}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end' },
  backdrop: { ...(StyleSheet.absoluteFill as object), backgroundColor: 'rgba(0,0,0,0.45)' },
  // A fixed panel the height of the screen: its few items always fit, so it has nothing to scroll.
  panel: { height: '100%', overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', padding: Spacing.three },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  group: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three },
});
