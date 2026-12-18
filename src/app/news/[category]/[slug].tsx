import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListAd } from '@/features/ads/ListAd';
import { RelatedBlock } from '@/components/news/related';
import { ArticleBlocks } from '@/components/news/article-blocks';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Heading, MaxContentWidth, Spacing } from '@/constants/theme';
import { readTime, timeAgo } from '@/features/news/time';
import { useArticle } from '@/features/news/useNews';
import { Icon } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

const SITE = 'https://www.alltimescores.com';

/** The height of the top bar below the status bar. */
const BAR_HEIGHT = 56;

/** One article: picture, headline, who and when, then the story. Shareable as a link to the website's own page. */
export default function ArticleScreen() {
  const { t } = useTranslation();
  const { category, slug } = useLocalSearchParams<{ category: string; slug: string }>();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useArticle(category, slug);

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // The picture runs under the status bar: its height is the usual 16:9 plus the bar's own.
  const coverHeight = Math.min(width, MaxContentWidth) * (9 / 16) + insets.top;
  const hasCover = isPending || !!data?.cover;
  // Over the picture the bar is see-through with light icons. Once the picture has scrolled away the bar is solid, and
  // so is the strip behind the clock and battery, so the story can never run under them.
  const [pastPicture, setPastPicture] = useState(false);
  const solid = !hasCover || pastPicture;
  const [solidAnim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(solidAnim, { toValue: solid ? 1 : 0, duration: 150, useNativeDriver: true }).start();
  }, [solid, solidAnim]);

  // The bar leaves when the reader scrolls down and comes back the moment they scroll up, as they do to look for it.
  const hideBy = insets.top + BAR_HEIGHT;
  const [shift] = useState(() => new Animated.Value(0));
  const shown = useRef(true);
  const lastY = useRef(0);
  const show = (next: boolean) => {
    if (shown.current === next) return;
    shown.current = next;
    Animated.timing(shift, { toValue: next ? 0 : -hideBy, duration: 180, useNativeDriver: true }).start();
  };
  const onScroll = (y: number) => {
    const past = y > coverHeight - insets.top - BAR_HEIGHT - 8;
    if (past !== pastPicture) setPastPicture(past);

    const delta = y - lastY.current;
    lastY.current = y;
    if (y < 48) show(true);
    else if (delta > 6) show(false);
    else if (delta < -6) show(true);
  };

  const meta = data ? [data.author, timeAgo(data.publishedAt), readTime(data.readingTime)].filter(Boolean).join(' · ') : '';

  return (
    <ThemedView style={styles.root}>
      <StatusBar style={hasCover && !pastPicture ? 'light' : 'auto'} />
      <View style={styles.safe}>
        {/* Behind the clock and battery once the story is scrolling: solid, so nothing shows through. */}
        <Animated.View pointerEvents="none" style={[styles.statusBackdrop, { height: insets.top, backgroundColor: theme.background, opacity: solidAnim }]} />
        {/* Over the picture it is see-through with round shaded buttons; past it, a solid bar with the headline. */}
        <Animated.View style={[styles.bar, { paddingTop: insets.top, transform: [{ translateY: shift }] }]} pointerEvents="box-none">
          <Animated.View pointerEvents="none" style={[styles.barFill, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected, opacity: solidAnim }]} />
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={[styles.barButton, solid && styles.barButtonBare]}>
            <Icon name="left" size={24} color={solid ? theme.text : '#fff'} />
          </Pressable>
          <View style={styles.barTitle} pointerEvents="none">
            {solid && data ? (
              <ThemedText type="smallBold" numberOfLines={1}>
                {data.title}
              </ThemedText>
            ) : null}
          </View>
          {data && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('news.share')}
              onPress={() => void Share.share({ message: `${data.title}\n${SITE}/en/${data.contentType}/news/${data.category.slug}/${data.slug}` })}
              style={[styles.barButton, solid && styles.barButtonBare]}>
              <Icon name="share" size={22} color={solid ? theme.text : '#fff'} />
            </Pressable>
          )}
        </Animated.View>

        <Animated.ScrollView showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.content, !hasCover && { paddingTop: insets.top + BAR_HEIGHT + Spacing.two }]}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)}>
          {isPending && (
            <View style={{ gap: Spacing.three }}>
              <View style={[styles.block, { height: coverHeight, marginHorizontal: -Spacing.three, borderRadius: 0 }]} />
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
                  <Image source={{ uri: data.cover.url }} style={{ width: '100%', height: coverHeight, backgroundColor: 'rgba(128,128,128,0.15)' }} contentFit="cover" cachePolicy="disk" accessibilityLabel={data.cover.alt} />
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
              <ThemedText type="headline" accessibilityRole="header" style={styles.headline}>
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
                    // A tag opens the search with it typed in: that article's club, competition or country, and more stories on it.
                    <Pressable key={tag} accessibilityRole="link" accessibilityLabel={tag} onPress={() => router.push({ pathname: '/search', params: { q: tag } })} style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small">{tag}</ThemedText>
                    </Pressable>
                  ))}
                </View>
              )}
              <RelatedBlock category={category} slug={slug} />
            </>
          )}
        </Animated.ScrollView>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  statusBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3 },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two, minHeight: BAR_HEIGHT },
  barFill: { ...(StyleSheet.absoluteFill as object), borderBottomWidth: StyleSheet.hairlineWidth },
  barButton: { width: 40, height: 40, borderRadius: 20, margin: Spacing.one, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  barButtonBare: { backgroundColor: 'transparent' },
  barTitle: { flex: 1, paddingHorizontal: Spacing.two, justifyContent: 'center' },
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.six, gap: Spacing.three },
  bleed: { marginHorizontal: -Spacing.three, gap: 6 },
  caption: { paddingHorizontal: Spacing.three },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingTop: Spacing.two },
  tag: { borderRadius: 16, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  category: { color: ACCENT, fontWeight: '700', textTransform: 'uppercase', fontSize: 12 },
  headline: { fontFamily: Heading.extra, fontSize: 28, lineHeight: 34 },
  block: { backgroundColor: 'rgba(128,128,128,0.12)', borderRadius: 8 },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
