import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { PlayerPhoto } from '@/components/match/player-photo';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTeamSquad } from '@/features/team/useTeam';

const ORDER = ['Goalkeeper', 'Defender', 'Midfielder', 'Attacker'];

/** The coach, then the players grouped by position: shirt number, photo, name, age. */
export function SquadTab({ teamId }: { teamId: number }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useTeamSquad(teamId, true);
  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;
  if (data.players.length === 0 && !data.coach) return <ThemedText themeColor="textSecondary">{t('team.noSquad')}</ThemedText>;

  const positions = [...ORDER, ...new Set(data.players.map((p) => p.position).filter((p) => p && !ORDER.includes(p)))];

  return (
    <View style={styles.wrap}>
      {data.coach ? (
        <View>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
            {t('team.coach')}
          </ThemedText>
          <View style={styles.row}>
            <PlayerPhoto id={null} name={data.coach.name} size={40} radius={20} />
            <View style={{ flex: 1 }}>
              <ThemedText>{data.coach.name}</ThemedText>
              {data.coach.nationality ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {data.coach.nationality}
                </ThemedText>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}

      {positions.map((position) => {
        const players = data.players.filter((p) => p.position === position);
        if (players.length === 0) return null;
        return (
          <View key={position}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
              {t(`team.pos_${position}`, { defaultValue: position })}
            </ThemedText>
            {players.map((p) => (
              <View key={p.id} style={styles.row}>
                <ThemedText themeColor="textSecondary" style={styles.number}>
                  {p.number ?? ''}
                </ThemedText>
                <PlayerPhoto id={p.id} name={p.name} size={40} radius={20} />
                <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                  {p.name}
                </ThemedText>
                {p.age ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {p.age}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.four },
  heading: { paddingBottom: Spacing.one },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  number: { width: 28, textAlign: 'right' },
});
