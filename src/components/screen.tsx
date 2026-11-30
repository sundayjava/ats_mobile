import type { ReactNode } from 'react';
import { ScrollView, type ScrollViewProps, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { AdBanner } from '@/features/ads/AdBanner';

/** The frame every tab screen sits in: safe areas, a title, the right bottom space, and (on list screens) a banner. */
export function Screen({
  title,
  children,
  ads = false,
  refreshControl,
}: {
  title: string;
  children: ReactNode;
  ads?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
}) {
  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={refreshControl}>
          <ThemedText type="title" accessibilityRole="header">
            {title}
          </ThemedText>
          {children}
        </ScrollView>
        {ads && <AdBanner />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { padding: Spacing.three, paddingBottom: BottomTabInset + Spacing.three, gap: Spacing.three },
});
