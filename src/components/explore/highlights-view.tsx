import { useIsFocused } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { HighlightCard } from '@/components/highlights/highlight-card';
import { Loading } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { type AdRow, HIGHLIGHT_LIST_ADS, insertAds } from '@/features/ads/placement';
import { scrollReporting } from '@/features/ads/scrollActivity';
import type { Highlight } from '@/features/highlights/types';
import { askForFreshHighlights, useHighlights } from '@/features/highlights/useHighlights';
import { LOW_END } from '@/lib/low-end';

// A video starts only once its card has been mostly in view for a moment, so a flick through the list starts none.
const VIEWABILITY = { itemVisiblePercentThreshold: 70, minimumViewTime: 700 };

type Row = Highlight | AdRow;
const isAd = (row: Row): row is AdRow => 'type' in row;
const keyOf = (row: Row) => (isAd(row) ? row.key : row.videoId);


/** The newest match highlights from the official channels. Choosing one plays it. */
export function HighlightsView() {
  const { t } = useTranslation();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useHighlights();
  // Nothing plays while another screen is on top (a video opened in full, another tab).
  const focused = useIsFocused();
  const [pulling, setPulling] = useState(false);
  // The video playing in place is the one most in view; only one plays at a time.
  const [activeId, setActiveId] = useState<string | null>(null);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { item: Row; isViewable: boolean }[] }) => {
    // A phone with little memory does not play videos inside the list (each is a web view): a tap opens one.
    if (LOW_END) return;
    const first = viewableItems.find((v) => v.isViewable && !isAd(v.item));
    setActiveId(first ? (first.item as Highlight).videoId : null);
  }, []);
  // Ads sit between the cards, never first or last; the same video is never listed twice.
  const items = useMemo((): Row[] => {
    const seen = new Set<string>();
    const all = (data?.pages.flatMap((p) => p.items) ?? []).filter((h) => !seen.has(h.videoId) && !!seen.add(h.videoId));
    return insertAds(all, () => true, HIGHLIGHT_LIST_ADS);
  }, [data]);
  const renderItem = useCallback(
    ({ item }: { item: Row }) => (isAd(item) ? <ListAd /> : <HighlightCard highlight={item} active={focused && item.videoId === activeId} />),
    [focused, activeId],
  );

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
        keyExtractor={keyOf}
        extraData={activeId}
        // Light: few cards drawn ahead, in small batches, so a scroll never waits on a big draw.
        initialNumToRender={3}
        windowSize={5}
        maxToRenderPerBatch={3}
        updateCellsBatchingPeriod={60}
        {...scrollReporting}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        renderItem={renderItem}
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
