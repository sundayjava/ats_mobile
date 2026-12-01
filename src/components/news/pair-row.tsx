import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { timeAgo } from '@/features/news/time';
import type { ArticleSummary } from '@/features/news/types';

function GridCard({ article }: { article: ArticleSummary }) {
  const ago = timeAgo(article.publishedAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${ago}`}
      onPress={() =>
        router.push({ pathname: '/news/[category]/[slug]', params: { category: article.category.slug, slug: article.slug } })
      }
      style={styles.card}>
      {article.cover ? (
        <Image
          source={{ uri: article.cover.url }}
          style={styles.cover}
          contentFit="cover"
          cachePolicy="disk"
          transition={150}
          accessibilityLabel={article.cover.alt}
        />
      ) : (
        <View style={styles.cover} />
      )}
      <ThemedText type="small" style={styles.category} numberOfLines={1}>
        {article.isBreaking ? 'BREAKING · ' : ''}
        {article.category.name}
      </ThemedText>
      <ThemedText type="smallBold" numberOfLines={3} style={styles.title}>
        {article.title}
      </ThemedText>
      {ago ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
          {ago}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

/** Two stories side by side. A single one (the last of a list) takes the left half, not the whole width. */
export function PairRow({ articles }: { articles: readonly ArticleSummary[] }) {
  return (
    <View style={styles.row}>
      {articles.map((article) => (
        <GridCard key={article.id} article={article} />
      ))}
      {articles.length === 1 && <View style={styles.card} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.two },
  card: { flex: 1, gap: 4 },
  cover: { width: '100%', aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: 'rgba(128,128,128,0.15)' },
  category: { color: ACCENT, fontWeight: '700', textTransform: 'uppercase', fontSize: 11, marginTop: 4 },
  title: { fontSize: 15, lineHeight: 20 },
  time: { fontSize: 12 },
});
