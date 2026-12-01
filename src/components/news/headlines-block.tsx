import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { timeAgo } from '@/features/news/time';
import type { ArticleSummary } from '@/features/news/types';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from '@/components/icon';

/** A scan list of headlines: just each title and when it was published, for breadth between the bigger stories. */
export function HeadlinesBlock({ articles, title }: { articles: readonly ArticleSummary[]; title: string }) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.heading}>
        <View style={styles.bar} />
        <ThemedText type="smallBold" accessibilityRole="header" style={styles.label}>
          {title}
        </ThemedText>
      </View>
      {articles.map((article, i) => (
        <Pressable
          key={article.id}
          accessibilityRole="button"
          accessibilityLabel={`${article.title}. ${timeAgo(article.publishedAt)}`}
          onPress={() =>
            router.push({ pathname: '/news/[category]/[slug]', params: { category: article.category.slug, slug: article.slug } })
          }
          style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" numberOfLines={2} style={styles.headline}>
            {article.title}
          </ThemedText>
          {article.publishedAt ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
              <Icon name="clock" size={12} color={theme.textSecondary} /> {timeAgo(article.publishedAt)}
            </ThemedText>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, marginVertical: Spacing.two },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  bar: { width: 4, height: 16, borderRadius: 2, backgroundColor: ACCENT },
  label: { textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 12 },
  row: { paddingVertical: Spacing.two + 2, gap: 4 },
  headline: { fontSize: 15, lineHeight: 21 },
  time: { fontSize: 12 },
});
