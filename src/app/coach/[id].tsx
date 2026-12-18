import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { PlayerPhoto } from '@/components/match/player-photo';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ZigzagBand, ZigzagHeader } from '@/components/zigzag-header';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { dateLabel } from '@/features/player/format';
import { useCoach } from '@/features/player/usePlayer';
import { useTheme } from '@/hooks/use-theme';

const year = (iso: string | null) => (iso ? iso.slice(0, 4) : null);

/** A coach: photo and facts, then the clubs they have managed, newest first. The website has no coach page; this reads what the provider lists. */
export default function CoachScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, isError, error, refetch } = useCoach(Number(raw));
  const unavailable = isError && (error as { status?: number }).status === 404;

  const facts = data ? [t('team.coach'), data.nationality, data.age ? t('player.years', { count: data.age }) : null].filter(Boolean) : [];
  const born = data?.birthDate ? t('player.born', { date: dateLabel(data.birthDate), place: [data.birthPlace, data.birthCountry].filter(Boolean).join(', ') }).replace(/ in $/, '') : null;

  return (
    <ThemedView style={styles.root}>
      <ZigzagBand />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={styles.barButton}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
        </View>
        {isPending ? (
          <Loading />
        ) : unavailable ? (
          <ThemedText themeColor="textSecondary" style={styles.message}>
            {t('player.unavailable')}
          </ThemedText>
        ) : isError || !data ? (
          <Retry onPress={() => void refetch()} />
        ) : (
          <ScrollView showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <ZigzagHeader style={styles.header}>
              <PlayerPhoto id={null} name={data.name} size={72} radius={36} />
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={2}>
                  {data.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {facts.join(' · ')}
                </ThemedText>
                {born ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {born}
                  </ThemedText>
                ) : null}
              </View>
            </ZigzagHeader>

            <View style={styles.panel}>
              <ThemedText type="smallBold">{t('player.career')}</ThemedText>
              {data.career.length === 0 ? (
                <ThemedText themeColor="textSecondary">{t('player.noCareer')}</ThemedText>
              ) : (
                data.career.map((c, i) => (
                  <Pressable
                    key={`${c.team?.id}-${c.start}-${i}`}
                    accessibilityRole="link"
                    disabled={!c.team}
                    onPress={() => c.team && router.push({ pathname: '/team/[id]', params: { id: String(c.team.id) } })}
                    style={[styles.spell, { backgroundColor: theme.backgroundElement }]}>
                    {c.team ? <Crest id={c.team.id} size={28} /> : null}
                    <View style={{ flex: 1 }}>
                      <ThemedText numberOfLines={1}>{c.team?.name ?? '–'}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {[year(c.start), c.end ? year(c.end) : t('player.present')].filter(Boolean).join(' – ')}
                      </ThemedText>
                    </View>
                  </Pressable>
                ))
              )}
              <ListAd />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: Spacing.six },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  panel: { padding: Spacing.three, gap: Spacing.two },
  spell: { minHeight: 56, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  message: { padding: Spacing.four, textAlign: 'center' },
});
