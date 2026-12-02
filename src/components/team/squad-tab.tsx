import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { PlayerPhoto } from '@/components/match/player-photo';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import type { Squad } from '@/features/team/types';
import { useTeamSquad } from '@/features/team/useTeam';

type Flat = { type: 'head'; key: string; position: string } | { type: 'player'; key: string; player: Squad['players'][number] };

const ORDER = ['Goalkeeper', 'Defender', 'Midfielder', 'Attacker'];

/** The coach, then the players grouped by position: shirt number, photo, name, age. */
export function SquadTab({ teamId }: { teamId: number }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useTeamSquad(teamId, true);
  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;
  if (data.players.length === 0 && !data.coach) return <ThemedText themeColor="textSecondary">{t('team.noSquad')}</ThemedText>;

  const positions = [...ORDER, ...new Set(data.players.map((p) => p.position).filter((p) => p && !ORDER.includes(p)))];

  // Position headings and players in one flat list, so a long squad can take an ad inside it.
  const flat: Flat[] = positions.flatMap((position): Flat[] => {
    const players = data.players.filter((p) => p.position === position);
    return players.length === 0 ? [] : [{ type: 'head', key: `h-${position}`, position }, ...players.map((player): Flat => ({ type: 'player', key: `p-${player.id}`, player }))];
  });
  const rows = withLongListAd(flat, (r) => r.type === 'player');

  return (
    <View style={styles.wrap}>
      {data.coach ? (
        <View>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
            {t('team.coach')}
          </ThemedText>
          <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/coach/[id]', params: { id: String(data.coach!.id) } })} style={styles.row}>
            <PlayerPhoto id={null} name={data.coach.name} size={40} radius={20} />
            <View style={{ flex: 1 }}>
              <ThemedText>{data.coach.name}</ThemedText>
              {data.coach.nationality ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {data.coach.nationality}
                </ThemedText>
              ) : null}
            </View>
          </Pressable>
        </View>
      ) : null}

      {rows.map((row) =>
        row.type === 'ad' ? (
          <ListAd key={row.key} />
        ) : row.type === 'head' ? (
          <ThemedText key={row.key} type="smallBold" themeColor="textSecondary" style={styles.heading}>
            {t(`team.pos_${row.position}`, { defaultValue: row.position })}
          </ThemedText>
        ) : (
          <Pressable key={row.key} accessibilityRole="link" onPress={() => router.push({ pathname: '/player/[id]', params: { id: String(row.player.id) } })} style={styles.row}>
            <ThemedText themeColor="textSecondary" style={styles.number}>
              {row.player.number ?? ''}
            </ThemedText>
            <PlayerPhoto id={row.player.id} name={row.player.name} size={40} radius={20} />
            <ThemedText numberOfLines={1} style={{ flex: 1 }}>
              {row.player.name}
            </ThemedText>
            {row.player.age ? (
              <ThemedText type="small" themeColor="textSecondary">
                {row.player.age}
              </ThemedText>
            ) : null}
          </Pressable>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.four },
  heading: { paddingBottom: Spacing.one },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  number: { width: 28, textAlign: 'right' },
});
