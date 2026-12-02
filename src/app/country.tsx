import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AdSections } from '@/components/ad-sections';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { LeagueLogo } from '@/components/matches/league-logo';
import { Row } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { ListAd } from '@/features/ads/ListAd';
import { type CountryCompetition, useCountryCompetitions } from '@/features/league/useCountries';

/** A country's leagues, then its cups; choosing one opens the competition's page. */
export default function CountryScreen() {
  const { t } = useTranslation();
  const { name } = useLocalSearchParams<{ name: string }>();
  const { data, isPending, isError, refetch } = useCountryCompetitions(name ?? '');

  const render = (c: CountryCompetition, first: boolean) => (
    <Row leading={<LeagueLogo id={c.id} size={30} />} label={c.name} divider={!first} onPress={() => router.push({ pathname: '/league/[id]', params: { id: String(c.id) } })} />
  );
  const leagues = data?.filter((c) => c.type === 'league') ?? [];
  const cups = data?.filter((c) => c.type === 'cup') ?? [];

  return (
    <StackScreen title={name ?? ''}>
      {isPending ? (
        <Loading />
      ) : isError ? (
        <Retry onPress={() => void refetch()} />
      ) : leagues.length + cups.length === 0 ? (
        <ThemedText themeColor="textSecondary">{t('explore.noCompetitions')}</ThemedText>
      ) : (
        <>
          <AdSections title={t('explore.leaguesTitle')} items={leagues} keyOf={(c) => String(c.id)} render={render} />
          <AdSections title={t('explore.cups')} items={cups} keyOf={(c) => String(c.id)} render={render} />
          <ListAd />
        </>
      )}
    </StackScreen>
  );
}
