import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { HighlightCard } from '@/components/highlights/highlight-card';
import { Loading } from '@/components/loading';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { askForFreshHighlights, useHighlights } from '@/features/highlights/useHighlights';

/** The newest match highlights from the official channels. Choosing one plays it. */
export default function HighlightsScreen() {
  const { t } = useTranslation();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useHighlights();
  const [pulling, setPulling] = useState(false);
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
    <StackScreen title={t('highlights.title')} scrollable={false}>
      <FlatList
        data={items}
        keyExtractor={(h) => h.videoId}
        renderItem={({ item }) => <HighlightCard highlight={item} />}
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
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.six },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  credit: { textAlign: 'center', paddingVertical: Spacing.four },
});
