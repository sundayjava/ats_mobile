import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArticleCard } from '@/components/news/article-card';
import { HeadlinesBlock } from '@/components/news/headlines-block';
import { PairRow } from '@/components/news/pair-row';
import { Loading } from '@/components/loading';
import { ScreenTitle } from '@/components/screen-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { scrollReporting } from '@/features/ads/scrollActivity';
import { buildNewsSections, type NewsSection } from '@/features/news/rows';
import { askForFreshNews, useNews } from '@/features/news/useNews';

export default function NewsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useNews();
  const [pulling, setPulling] = useState(false);

  const sections = useMemo(
    () => buildNewsSections(data?.pages.flatMap((p) => p.items) ?? [], { complete: !hasNextPage }),
    [data, hasNextPage],
  );

  const renderItem = useCallback(
    ({ item }: { item: NewsSection }) => {
      switch (item.type) {
        case 'ad':
          return <ListAd />;
        case 'hero':
          return <ArticleCard article={item.article} />;
        case 'pair':
          return <PairRow articles={item.articles} />;
        case 'headlines':
          return <HeadlinesBlock articles={item.articles} title={item.topic?.label ?? t('news.trending')} />;
      }
    },
    [t],
  );

  const pull = useCallback(async () => {
    setPulling(true);
    try {
      // Only the first page again: the rest are fetched as they are scrolled to.
      queryClient.setQueryData(['news'], (old: typeof data) => (old ? { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) } : old));
      askForFreshNews();
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [queryClient, refetch]);

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.pinned}>
          <ScreenTitle>{t('tabs.news')}</ScreenTitle>
        </View>
        <FlatList showsHorizontalScrollIndicator={false}
          data={sections}
          keyExtractor={(section) => section.key}
          renderItem={renderItem}
          ListEmptyComponent={
            isPending ? (
              <View>
                <Loading />
                {Array.from({ length: 3 }, (_, i) => (
                  <View key={i} style={styles.skeleton}>
                    <View style={[styles.block, styles.skeletonCover]} />
                    <View style={[styles.block, { width: '90%', height: 18 }]} />
                    <View style={[styles.block, { width: '60%', height: 18 }]} />
                  </View>
                ))}
              </View>
            ) : isError ? (
              <View style={styles.center}>
                <ThemedText themeColor="textSecondary">{t('news.error')}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                  <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText themeColor="textSecondary">{t('news.none')}</ThemedText>
            )
          }
          // Off explicitly (FlatList turns it on by default on Android): re-attaching rows of different heights made a list shake.
          {...scrollReporting}
          removeClippedSubviews={false}
          // More is fetched while the last few are still on screen, so the end of the list is never a wait.
          onEndReached={() => hasNextPage && !isFetchingNextPage && void fetchNextPage()}
          onEndReachedThreshold={1.5}
          refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} />}
          contentContainerStyle={styles.content}
          initialNumToRender={5}
          windowSize={7}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.three },
  pinned: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  skeleton: { gap: Spacing.two, paddingVertical: Spacing.three },
  skeletonCover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12 },
  block: { backgroundColor: 'rgba(128,128,128,0.12)', borderRadius: 8 },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
