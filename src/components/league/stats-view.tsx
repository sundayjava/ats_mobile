import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { Retry } from '@/components/match/h2h-tab';
import { PlayerPhoto } from '@/components/match/player-photo';
import { Crest } from '@/components/matches/crest';
import { Select } from '@/components/player/select';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import type { LeaderKind } from '@/features/league/types';
import { rankTeams, TEAM_METRICS, type TeamMetric } from '@/features/league/rounds';
import { useLeaders } from '@/features/league/useLeague';
import { statGroups } from '@/features/player/format';
import { useStandings } from '@/features/tables/useStandings';
import { useTheme } from '@/hooks/use-theme';

const KINDS = ['scorers', 'assists', 'yellow', 'red', 'teams'] as const;
type Kind = (typeof KINDS)[number];

/** The figure a leaderboard is ranked by. */
const VALUE: Record<LeaderKind, 'goals' | 'assists' | 'yellow' | 'red'> = { scorers: 'goals', assists: 'assists', yellow: 'yellow', red: 'red' };

/** Statistics: pick a leaderboard (scorers, assists, cards) or rank the teams by a measure. */
export function LeagueStats({ leagueId }: { leagueId: number }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind>('scorers');
  return (
    <View style={styles.wrap}>
      <MatchTabBar tabs={KINDS.map((k) => ({ key: k, label: t(`league.k_${k}`) }))} selected={kind} onSelect={setKind} />
      {kind === 'teams' ? <TeamBoard leagueId={leagueId} /> : <PlayerBoard key={kind} leagueId={leagueId} kind={kind} />}
    </View>
  );
}

function PlayerBoard({ leagueId, kind }: { leagueId: number; kind: LeaderKind }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const q = useLeaders(leagueId, kind, true);
  const [open, setOpen] = useState<number | null>(null);
  if (q.isPending) return <Loading />;
  if (q.isError) return <Retry onPress={() => void q.refetch()} />;
  if (q.data.length === 0) return <ThemedText themeColor="textSecondary">{t('league.noLeaders')}</ThemedText>;

  const rows = withLongListAd(q.data.map((leader, i) => ({ type: 'row' as const, leader, rank: i + 1 })), (r) => r.type === 'row');
  return (
    <View style={styles.wrap}>
      {rows.map((r) => {
        if (r.type === 'ad') return <ListAd key={r.key} />;
        const { leader: l } = r;
        const isOpen = open === l.player.id;
        return (
          <View key={l.player.id} style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setOpen(isOpen ? null : l.player.id)} style={styles.line}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.rank}>
                {r.rank}
              </ThemedText>
              <PlayerPhoto id={l.player.id} name={l.player.name} size={40} radius={20} />
              <View style={{ flex: 1 }}>
                <ThemedText numberOfLines={1}>{l.player.name}</ThemedText>
                <View style={styles.inline}>
                  <Crest id={l.team.id} size={14} />
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {l.team.name}
                  </ThemedText>
                </View>
              </View>
              <ThemedText type="subtitle" style={{ color: ACCENT }}>
                {l[VALUE[kind]] ?? 0}
              </ThemedText>
              <Icon name={isOpen ? 'up' : 'down'} size={18} color={theme.textSecondary} />
            </Pressable>
            {isOpen && (
              <View style={styles.detail}>
                {statGroups(l).map((g) => (
                  <View key={g.key}>
                    <ThemedText type="smallBold">{t(`player.g_${g.key}`)}</ThemedText>
                    {g.items.map(([k, v]) => (
                      <View key={k} style={styles.fact}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {t(`player.f_${k}`)}
                        </ThemedText>
                        <ThemedText type="smallBold">{v}</ThemedText>
                      </View>
                    ))}
                  </View>
                ))}
                <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/player/[id]', params: { id: String(l.player.id) } })} style={styles.profile}>
                  <ThemedText type="linkPrimary">{t('league.viewPlayer')}</ThemedText>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Every team ranked by one measure, read from the table (no request of its own beyond it). */
function TeamBoard({ leagueId }: { leagueId: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useStandings(leagueId);
  const [metric, setMetric] = useState<TeamMetric>('goalsFor');
  if (isPending) return <Loading />;
  if (isError || !data) return <Retry onPress={() => void refetch()} />;

  const ranked = rankTeams(data, metric);
  if (ranked.length === 0) return <ThemedText themeColor="textSecondary">{t('match.noTable')}</ThemedText>;
  const rows = withLongListAd(ranked.map((row, i) => ({ type: 'row' as const, row, rank: i + 1 })), (r) => r.type === 'row');
  return (
    <View style={styles.wrap}>
      <Select label={t('league.measure')} options={(Object.keys(TEAM_METRICS) as TeamMetric[]).map((m) => ({ id: m, label: t(`league.m_${m}`) }))} value={metric} onChange={setMetric} />
      {rows.map((r) =>
        r.type === 'ad' ? (
          <ListAd key={r.key} />
        ) : (
          <Pressable
            key={r.row.team.id}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(r.row.team.id), league: String(leagueId) } })}
            style={[styles.card, styles.line, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.rank}>
              {r.rank}
            </ThemedText>
            <Crest id={r.row.team.id} size={28} />
            <ThemedText numberOfLines={1} style={{ flex: 1 }}>
              {r.row.team.name}
            </ThemedText>
            <ThemedText type="subtitle" style={{ color: ACCENT }}>
              {r.row[metric]}
            </ThemedText>
          </Pressable>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  card: { borderRadius: 12, overflow: 'hidden' },
  line: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  rank: { width: 24, textAlign: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  detail: { padding: Spacing.three, gap: Spacing.three },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  profile: { minHeight: 44, justifyContent: 'center' },
});
