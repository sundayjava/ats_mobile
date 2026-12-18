import { useIsFocused } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { HighlightCard } from '@/components/highlights/highlight-card';
import { Loading } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Highlight } from '@/features/highlights/types';
import { askForFreshHighlights, useHighlights } from '@/features/highlights/useHighlights';

const VIEWABILITY = { itemVisiblePercentThreshold: 70, minimumViewTime: 400 };

/** The newest match highlights from the official channels. Choosing one plays it. */
export function HighlightsView() {
  const { t } = useTranslation();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useHighlights();
  // Nothing plays while another screen is on top (a video opened in full, another tab).
  const focused = useIsFocused();
  const [pulling, setPulling] = useState(false);
  // The video playing in place is the one most in view; only one plays at a time.
  const [activeId, setActiveId] = useState<string | null>(null);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { item: Highlight; isViewable: boolean }[] }) => {
    setActiveId(viewableItems.find((v) => v.isViewable)?.item.videoId ?? null);
  }, []);
  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);

  const pull = useCallback(async () => {
    setPulling(true);
    try {
      askForFreshHighlights();
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [refetch]);

  return (
    <FlatList showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(h) => h.videoId}
        extraData={activeId}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        renderItem={({ item }) => <HighlightCard highlight={item} active={focused && item.videoId === activeId} />}
        ListEmptyComponent={
          isPending ? (
            <Loading />
          ) : isError ? (
            <View style={styles.center}>
              <ThemedText themeColor="textSecondary">{t('highlights.error')}</ThemedText>
              <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
              </Pressable>
            </View>
          ) : (
            <ThemedText themeColor="textSecondary">{t('highlights.none')}</ThemedText>
          )
        }
        ListFooterComponent={
          items.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.credit}>
              {t('highlights.credit')}
            </ThemedText>
          ) : undefined
        }
        onEndReached={() => hasNextPage && !isFetchingNextPage && void fetchNextPage()}
        onEndReachedThreshold={1.5}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} />}
        contentContainerStyle={styles.content}
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.six },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  credit: { textAlign: 'center', paddingVertical: Spacing.four },
});
