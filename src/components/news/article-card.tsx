import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { readTime, timeAgo } from '@/features/news/time';
import type { ArticleSummary } from '@/features/news/types';

/** One article in the list: its picture, category, headline, a short excerpt, and how fresh it is. */
function ArticleCardBase({ article }: { article: ArticleSummary }) {
  const meta = [timeAgo(article.publishedAt), readTime(article.readingTime)].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${meta}`}
      onPress={() =>
        router.push({ pathname: '/news/[category]/[slug]', params: { category: article.category.slug, slug: article.slug } })
      }
      style={styles.card}>
      {article.cover && (
        <Image
          source={{ uri: article.cover.url }}
          style={styles.cover}
          contentFit="cover"
          cachePolicy="disk"
          transition={150}
          accessibilityLabel={article.cover.alt}
        />
      )}
      <View style={styles.labels}>
        {article.isBreaking && <ThemedText style={styles.breaking}>BREAKING</ThemedText>}
        <ThemedText type="small" style={styles.category}>
          {article.category.name}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={styles.title} numberOfLines={3}>
        {article.title}
      </ThemedText>
      {article.excerpt ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {article.excerpt}
        </ThemedText>
      ) : null}
      {meta ? (
        <ThemedText type="small" themeColor="textSecondary">
          {meta}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

export const ArticleCard = memo(ArticleCardBase);

const styles = StyleSheet.create({
  card: { gap: Spacing.one + 2, paddingVertical: Spacing.three },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: 'rgba(128,128,128,0.15)' },
  labels: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  breaking: { backgroundColor: '#e11d48', color: '#fff', fontSize: 10, lineHeight: 14, fontWeight: '800', paddingHorizontal: 6, borderRadius: 4, overflow: 'hidden' },
  category: { color: ACCENT, fontWeight: '700', textTransform: 'uppercase', fontSize: 12 },
  title: { fontSize: 19, lineHeight: 25 },
});
