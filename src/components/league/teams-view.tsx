import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useStandings } from '@/features/tables/useStandings';
import { clubsOf, padToRows } from '@/features/teams/clubs';
import { useTheme } from '@/hooks/use-theme';

const COLUMNS = 3;

/** Every club of a competition, A to Z, as badges that open the club's page. The clubs come from the table, so this costs no request of its own once the Table tab has been seen. */
export function LeagueTeams({ leagueId }: { leagueId: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useStandings(leagueId);
  const rows = useMemo(() => {
    const padded = padToRows(clubsOf(data), COLUMNS);
    const out: typeof padded[] = [];
    for (let i = 0; i < padded.length; i += COLUMNS) out.push(padded.slice(i, i + COLUMNS));
    return out;
  }, [data]);

  if (rows.length === 0) {
    if (isPending) return <Loading />;
    if (isError) return <Retry onPress={() => void refetch()} />;
    return (
      <ThemedText themeColor="textSecondary" style={styles.message}>
        {t('teams.none')}
      </ThemedText>
    );
  }

  return (
    <View>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((club, i) =>
            club ? (
              <Pressable
                key={club.id}
                accessibilityRole="button"
                accessibilityLabel={club.name}
                onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(club.id), league: String(leagueId) } })}
                style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
                <Crest id={club.id} size={52} />
                <ThemedText type="small" numberOfLines={2} style={styles.name}>
                  {club.name}
                </ThemedText>
              </Pressable>
            ) : (
              <View key={`blank-${i}`} style={styles.tile} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, marginBottom: Spacing.two },
  tile: { flex: 1, minHeight: 118, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.three },
  name: { textAlign: 'center', minHeight: 34 },
  message: { paddingVertical: Spacing.four, textAlign: 'center' },
});
