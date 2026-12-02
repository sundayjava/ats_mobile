import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MatchRow } from '@/components/matches/match-row';
import { PairRow } from '@/components/news/pair-row';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useRelated } from '@/features/news/useNews';

/**
 * Under an article: today's matches of the clubs it is tagged with (each opens the match), then stories to
 * read next. Either part is left out when there is nothing to show, and it all stays quiet while it loads or
 * if it fails: the article is the point, this is a bonus.
 */
export function RelatedBlock({ category, slug }: { category: string; slug: string }) {
  const { t } = useTranslation();
  const { data } = useRelated(category, slug);
  if (!data || (data.fixtures.length === 0 && data.stories.length === 0)) return null;

  const pairs = Array.from({ length: Math.ceil(data.stories.length / 2) }, (_, i) => data.stories.slice(i * 2, i * 2 + 2));

  return (
    <View style={styles.wrap}>
      {data.fixtures.length > 0 && (
        <View style={styles.part}>
          <ThemedText type="smallBold" style={styles.heading}>
            {t('news.matchesToday')}
          </ThemedText>
          {data.fixtures.map((fixture, i) => (
            <MatchRow key={fixture.id} fixture={fixture} divider={i < data.fixtures.length - 1} />
          ))}
        </View>
      )}
      {data.stories.length > 0 && (
        <View style={styles.part}>
          <ThemedText type="smallBold" style={styles.heading}>
            {t('news.related')}
          </ThemedText>
          {pairs.map((pair) => (
            <PairRow key={pair[0]!.id} articles={pair} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.four, paddingTop: Spacing.three },
  part: { gap: Spacing.two },
  heading: { color: ACCENT, textTransform: 'uppercase', fontSize: 13 },
});
