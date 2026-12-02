import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { LeagueLogo } from '@/components/matches/league-logo';
import { Row, Section } from '@/components/settings';
import { StackScreen } from '@/components/stack-screen';
import { TABLE_LEAGUES } from '@/features/tables/leagues';

/** Every competition the app has a table for. Choosing one opens its page. */
export default function Competitions() {
  const { t } = useTranslation();
  const open = (id: number) => router.push({ pathname: '/league/[id]', params: { id: String(id) } });

  const groups = [
    { title: t('explore.domestic'), leagues: TABLE_LEAGUES.filter((l) => l.country !== 'Europe') },
    { title: t('explore.europe'), leagues: TABLE_LEAGUES.filter((l) => l.country === 'Europe') },
  ];

  return (
    <StackScreen title={t('explore.competitions')}>
      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          {group.leagues.map((league, i) => (
            <Row key={league.id} leading={<LeagueLogo id={league.id} size={30} />} label={league.name} note={league.country} divider={i > 0} onPress={() => open(league.id)} />
          ))}
        </Section>
      ))}
    </StackScreen>
  );
}
