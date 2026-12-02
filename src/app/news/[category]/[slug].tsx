import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListAd } from '@/features/ads/ListAd';
import { RelatedBlock } from '@/components/news/related';
import { ArticleBlocks } from '@/components/news/article-blocks';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, MaxContentWidth, Spacing } from '@/constants/theme';
import { readTime, timeAgo } from '@/features/news/time';
import { useArticle } from '@/features/news/useNews';
import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

const SITE = 'https://www.alltimescores.com';

/** One article: picture, headline, who and when, then the story. Shareable as a link to the website's own page. */
export default function ArticleScreen() {
  const { t } = useTranslation();
  const { category, slug } = useLocalSearchParams<{ category: string; slug: string }>();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useArticle(category, slug);

  const meta = data ? [data.author, timeAgo(data.publishedAt), readTime(data.readingTime)].filter(Boolean).join(' · ') : '';

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={styles.barButton}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {data && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('news.share')}
              onPress={() => void Share.share({ message: `${data.title}\n${SITE}/en/${data.contentType}/news/${data.category.slug}/${data.slug}` })}
              style={styles.barButton}>
              <Icon name="share" size={22} color={theme.text} />
            </Pressable>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {isPending && (
            <View style={{ gap: Spacing.three }}>
              <View style={[styles.block, { aspectRatio: 16 / 9, marginHorizontal: -Spacing.three }]} />
              <View style={[styles.block, { height: 28, width: '90%' }]} />
              <View style={[styles.block, { height: 18, width: '100%' }]} />
              <View style={[styles.block, { height: 18, width: '80%' }]} />
            </View>
          )}

          {isError && (
            <View style={styles.center}>
              <ThemedText themeColor="textSecondary">{t('news.articleError')}</ThemedText>
              <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
              </Pressable>
            </View>
          )}

          {data && (
            <>
              {data.cover && (
                // Edge to edge: the picture runs the full width of the screen, past the page's own side padding.
                <View style={styles.bleed}>
                  <Image source={{ uri: data.cover.url }} style={styles.cover} contentFit="cover" cachePolicy="disk" accessibilityLabel={data.cover.alt} />
                  {data.caption ? (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.caption}>
                      {data.caption}
                    </ThemedText>
                  ) : null}
                </View>
              )}
              <ThemedText type="small" style={styles.category}>
                {data.category.name}
              </ThemedText>
              <ThemedText accessibilityRole="header" style={styles.headline}>
                {data.title}
              </ThemedText>
              {meta ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {meta}
                </ThemedText>
              ) : null}
              {/* The article's first ad: straight after who wrote it and when, before the story. */}
              <ListAd />
              <ArticleBlocks blocks={data.blocks} />
              {data.tags.length > 0 && (
                <View style={styles.tags} accessibilityLabel={t('news.tags')}>
                  {data.tags.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small">{tag}</ThemedText>
                    </View>
                  ))}
                </View>
              )}
              <RelatedBlock category={category} slug={slug} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  barIcon: { fontSize: 26, lineHeight: 30 },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  bleed: { marginHorizontal: -Spacing.three, gap: 6 },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: 'rgba(128,128,128,0.15)' },
  caption: { paddingHorizontal: Spacing.three },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingTop: Spacing.two },
  tag: { borderRadius: 16, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  category: { color: ACCENT, fontWeight: '700', textTransform: 'uppercase', fontSize: 12 },
  headline: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  block: { backgroundColor: 'rgba(128,128,128,0.12)', borderRadius: 8 },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
