import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MODAL_BACKDROP, useModalCard } from '@/components/modal-card';
import { Crest } from '@/components/matches/crest';
import { SoftChip } from '@/components/soft-chip';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { Meeting } from '@/features/match/types';
import { Loading } from '@/components/loading';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import { teamFixturesQuery } from '@/features/matches/teamFixtures';
import { useTheme } from '@/hooks/use-theme';

const shown = (n: number | null) => (n === null ? '-' : String(n));

export type Row = Pick<Meeting, 'id' | 'date' | 'goals'> & { league: { id: number; name: string }; home: { id: number; name: string; winner?: boolean | null }; away: { id: number; name: string; winner?: boolean | null } };

const RESULT_COLOUR = { W: '#16a34a', D: '#9ca3af', L: '#dc2626' } as const;

/** How one team did in a match: win, draw or loss; null before there is a score or when it wasn't playing. */
export function resultFor(m: Row, teamId: number): 'W' | 'D' | 'L' | null {
  const { home, away } = m.goals;
  if (home === null || away === null || (m.home.id !== teamId && m.away.id !== teamId)) return null;
  if (home === away) return 'D';
  return (m.home.id === teamId ? home > away : away > home) ? 'W' : 'L';
}

export function MeetingRow({ m, current, result }: { m: Row; current: number; result?: 'W' | 'D' | 'L' | null }) {
  const { i18n } = useTranslation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={m.id === current}
      onPress={() => router.push({ pathname: '/match/[id]', params: { id: String(m.id) } })}
      style={[styles.meeting, { borderBottomColor: theme.backgroundSelected }]}>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          {new Date(m.date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {m.league.name}
        </ThemedText>
      </View>
      <View style={styles.teams}>
        <View style={styles.side}>
          <ThemedText numberOfLines={1} style={[styles.name, m.home.winner ? styles.won : null]}>
            {m.home.name}
          </ThemedText>
          <Crest id={m.home.id} size={22} />
        </View>
        <ThemedText type="smallBold" style={[styles.score, { color: ACCENT }]}>
          {m.goals.home === null && m.goals.away === null
            ? new Date(m.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : `${shown(m.goals.home)} - ${shown(m.goals.away)}`}
        </ThemedText>
        <View style={styles.side}>
          <Crest id={m.away.id} size={22} />
          <ThemedText numberOfLines={1} style={[styles.name, { textAlign: 'left' }, m.away.winner ? styles.won : null]}>
            {m.away.name}
          </ThemedText>
        </View>
        {result ? (
          <View style={[styles.badge, { backgroundColor: RESULT_COLOUR[result] }]}>
            <ThemedText style={styles.badgeText}>{result}</ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** A dropdown of "All" and each competition the matches come from, so a long history can be narrowed to one of them. */
export function LeagueFilter({ matches, selected, onSelect, minLeagues = 2 }: { matches: readonly Row[]; selected: number | null; onSelect: (id: number | null) => void; /** How many competitions it takes for the dropdown to show; 1 keeps it on screen even when there is only one. */ minLeagues?: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const modalCard = useModalCard();
  const [open, setOpen] = useState(false);
  const leagues = [...new Map(matches.map((m) => [m.league.id, m.league.name])).entries()];
  // Fewer competitions than this: nothing to choose between.
  if (leagues.length < minLeagues) return null;
  const options: [number | null, string][] = [[null, t('match.allLeagues')], ...leagues];
  const current = options.find(([id]) => id === selected)?.[1] ?? t('match.allLeagues');
  const choose = (id: number | null) => {
    setOpen(false);
    onSelect(id);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('match.league')}: ${current}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={[styles.select, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('match.league')}
        </ThemedText>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.selectValue}>
          {current}
        </ThemedText>
        <Icon name="down" size={18} color={theme.textSecondary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.menu, modalCard]}>
            <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>
              {options.map(([id, name]) => {
                const active = id === selected;
                return (
                  <Pressable
                    key={id ?? 'all'}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: active }}
                    onPress={() => choose(id)}
                    style={[styles.option, active && { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText numberOfLines={1} style={{ flex: 1, fontWeight: active ? '700' : '400' }}>
                      {name}
                    </ThemedText>
                    {active ? <Icon name="check" size={20} color={ACCENT} strokeWidth={3} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

type View_ = 'h2h' | 'home' | 'away';

/** One team's own recent results, whoever they played (the clubs we cover). */
function TeamForm({ team, current }: { team: { id: number; name: string }; current: number }) {
  const { t } = useTranslation();
  const [league, setLeague] = useState<number | null>(null);
  const { data, isPending, isError, refetch } = useQuery(teamFixturesQuery(team.id));
  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;
  const recent = [...(data?.recent ?? [])].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 10);
  if (recent.length === 0) return <ThemedText themeColor="textSecondary">{t('match.noForm')}</ThemedText>;
  const shownRows = recent.filter((m) => league === null || m.league.id === league);
  return (
    <View style={styles.wrap}>
      <LeagueFilter matches={recent} selected={league} onSelect={setLeague} />
      {withLongListAd(shownRows, () => true).map((row) =>
        'type' in row ? <ListAd key={row.key} /> : <MeetingRow key={row.id} m={row} current={current} result={resultFor(row, team.id)} />,
      )}
    </View>
  );
}

export function Retry({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.retryBox}>
      <ThemedText themeColor="textSecondary">{t('matches.error')}</ThemedText>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.retry}>
        <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
      </Pressable>
    </View>
  );
}

/**
 * Three views, as on the website: the two teams' past meetings, and each team's own
 * recent results. The tally of the meetings sits above their list.
 */
export function H2HTab({
  meetings,
  home,
  away,
  current,
  failed,
  retry,
}: {
  meetings: readonly Meeting[];
  home: { id: number; name: string };
  away: { id: number; name: string };
  current: number;
  failed: boolean;
  retry: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [view, setView] = useState<View_>('h2h');
  const [league, setLeague] = useState<number | null>(null);
  // A competition chosen and then gone (new data without it) falls back to all.
  const chosen = league !== null && meetings.some((m) => m.league.id === league) ? league : null;
  const all = meetings;
  const shownMeetings = all.filter((m) => chosen === null || m.league.id === chosen);

  const wins = (id: number) => shownMeetings.filter((m) => (m.home.id === id && m.home.winner) || (m.away.id === id && m.away.winner)).length;
  const draws = shownMeetings.filter((m) => m.goals.home !== null && m.goals.home === m.goals.away).length;
  const tally = [
    [t('match.h2hWins', { name: home.name }), wins(home.id)],
    [t('match.h2hDraws'), draws],
    [t('match.h2hWins', { name: away.name }), wins(away.id)],
  ] as const;

  const pills: [View_, string][] = [['h2h', t('match.h2h')], ['home', home.name], ['away', away.name]];

  return (
    <View style={styles.wrap}>
      <View style={styles.pills}>
        {pills.map(([key, label]) => (
          <SoftChip key={key} active={view === key} onPress={() => setView(key)} style={styles.pill}>
            <ThemedText type="smallBold" numberOfLines={1} style={{ color: view === key ? theme.text : theme.textSecondary }}>
              {label}
            </ThemedText>
          </SoftChip>
        ))}
      </View>

      {view === 'h2h' &&
        (failed ? (
          <Retry onPress={retry} />
        ) : meetings.length === 0 ? (
          <ThemedText themeColor="textSecondary">{t('match.noH2h')}</ThemedText>
        ) : (
          <>
            <LeagueFilter matches={all} selected={chosen} onSelect={setLeague} />
            <ThemedText type="smallBold">{t('match.h2hSummary', { count: shownMeetings.length })}</ThemedText>
            <View style={styles.tally}>
              {tally.map(([label, n], i) => (
                <View key={i} style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText style={styles.big}>{n}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={styles.centre}>
                    {label}
                  </ThemedText>
                </View>
              ))}
            </View>
            <View>
              {withLongListAd(shownMeetings, () => true).map((row) =>
                'type' in row ? <ListAd key={row.key} /> : <MeetingRow key={row.id} m={row} current={current} />,
              )}
            </View>
          </>
        ))}
      {view === 'home' && <TeamForm team={home} current={current} />}
      {view === 'away' && <TeamForm team={away} current={current} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  tally: { flexDirection: 'row', gap: Spacing.two },
  box: { flex: 1, borderRadius: 12, padding: Spacing.three, alignItems: 'center', gap: 2 },
  big: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  centre: { textAlign: 'center' },
  meeting: { gap: 4, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  teams: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { flex: 1, textAlign: 'right' },
  won: { fontWeight: '700' },
  select: { minHeight: 44, borderRadius: 12, paddingHorizontal: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  selectValue: { flex: 1, textAlign: 'right' },
  backdrop: { flex: 1, backgroundColor: MODAL_BACKDROP, justifyContent: 'center', padding: Spacing.four },
  menu: { maxHeight: '70%', overflow: 'hidden' },
  option: { minHeight: 52, paddingHorizontal: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  pills: { flexDirection: 'row', gap: Spacing.two },
  pill: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two },
  badge: { width: 22, height: 22, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  retryBox: { alignItems: 'center', gap: Spacing.one },
  retry: { minHeight: 44, justifyContent: 'center' },
  score: { minWidth: 52, textAlign: 'center' },
});
