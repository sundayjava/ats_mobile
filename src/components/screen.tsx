import type { ReactNode } from 'react';
import { ScrollView, type ScrollViewProps, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenTitle } from '@/components/screen-title';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

/** The frame every tab screen sits in: safe areas, a pinned title (at the same place as on Matches, News and Tables), the right bottom space, and (on list screens) a banner. */
export function Screen({
  title,
  children,
  refreshControl,
}: {
  title: string;
  children: ReactNode;
  refreshControl?: ScrollViewProps['refreshControl'];
}) {
  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.pinned}>
          <ScreenTitle>{title}</ScreenTitle>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={refreshControl}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  pinned: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  content: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one, paddingBottom: BottomTabInset + Spacing.three, gap: Spacing.three },
});
