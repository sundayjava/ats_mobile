import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { DayStrip } from '@/components/matches/day-strip';
import { MatchRow } from '@/components/matches/match-row';
import { ThemedText } from '@/components/themed-text';
import { ACCENT_SOFT, Spacing } from '@/constants/theme';
import { useClub } from '@/features/club/store';
import { dayKey, dayStrip } from '@/features/matches/days';
import { groupFixtures } from '@/features/matches/group';
import { useFixtures } from '@/features/matches/useFixtures';

export default function MatchesScreen() {
  const { t } = useTranslation();
  const club = useClub((s) => s.club);
  const days = useMemo(() => dayStrip(new Date()), []);
  const [day, setDay] = useState(dayKey(new Date()));
  const { data, isPending, isError, isFetching, refetch } = useFixtures(day);

  const grouped = useMemo(() => groupFixtures(data ?? [], club?.id ?? null), [data, club?.id]);
  const empty = data !== undefined && data.length === 0;

  return (
    <Screen
      title={t('tabs.matches')}
      ads
      refreshControl={<RefreshControl refreshing={isFetching && !isPending} onRefresh={() => void refetch()} />}>
      <DayStrip days={days} selected={day} onSelect={setDay} todayLabel={t('matches.today')} />

      {!club && (
        <Link href="/onboarding" asChild>
          <Pressable accessibilityRole="button" style={styles.cta}>
            <ThemedText>{t('matches.pickClub')}</ThemedText>
            <ThemedText type="linkPrimary">{t('matches.pickClubButton')}</ThemedText>
          </Pressable>
        </Link>
      )}

      {isPending && <ActivityIndicator style={styles.center} />}

      {isError && data === undefined && (
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary">{t('matches.error')}</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
            <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
          </Pressable>
        </View>
      )}

      {empty && <ThemedText themeColor="textSecondary">{t('matches.nothing')}</ThemedText>}

      {grouped.mine.length > 0 && (
        <Section title={t('matches.yourClub')}>
          {grouped.mine.map((f) => (
            <MatchRow key={f.id} fixture={f} highlight />
          ))}
        </Section>
      )}

      {grouped.live.length > 0 && (
        <Section title={t('matches.liveNow')}>
          {grouped.live.map((f) => (
            <MatchRow key={f.id} fixture={f} />
          ))}
        </Section>
      )}

      {grouped.leagues.map(({ league, fixtures }) => (
        <Section key={league.id} title={league.name} subtitle={league.country}>
          {fixtures.map((f) => (
            <MatchRow key={f.id} fixture={f} />
          ))}
        </Section>
      ))}
    </Screen>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" accessibilityRole="header">
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cta: { padding: Spacing.three, borderRadius: 12, gap: Spacing.one, backgroundColor: ACCENT_SOFT },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingTop: Spacing.two },
});
