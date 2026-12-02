import { router } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LeagueLogo } from '@/components/matches/league-logo';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { TABLE_LEAGUES } from '@/features/tables/leagues';
import { useTableRequest } from '@/features/tables/selection';

/** The countries the app covers. Opening one lists its competitions; choosing a competition opens its table. */
export default function Countries() {
  const { t } = useTranslation();
  const request = useTableRequest((s) => s.request);
  const [open, setOpen] = useState<string | null>(null);

  const countries = useMemo(() => {
    const byCountry = new Map<string, typeof TABLE_LEAGUES[number][]>();
    for (const league of TABLE_LEAGUES) byCountry.set(league.country, [...(byCountry.get(league.country) ?? []), league]);
    return [...byCountry.entries()].sort(([a], [b]) => (a === 'Europe' ? 1 : b === 'Europe' ? -1 : a.localeCompare(b)));
  }, []);

  const show = (id: number) => {
    request(id);
    router.dismissTo('/tables');
  };

  return (
    <StackScreen title={t('explore.countries')}>
      <Section>
        {countries.map(([country, leagues], i) => {
          const isOpen = open === country;
          return (
            <Fragment key={country}>
              <Row
                icon="globe"
                label={country}
                note={t('explore.competitionCount', { count: leagues.length })}
                divider={i > 0}
                onPress={() => setOpen(isOpen ? null : country)}
              />
              {isOpen && leagues.map((league) => <Row key={league.id} leading={<LeagueLogo id={league.id} size={30} />} label={league.name} onPress={() => show(league.id)} />)}
            </Fragment>
          );
        })}
      </Section>
    </StackScreen>
  );
}
