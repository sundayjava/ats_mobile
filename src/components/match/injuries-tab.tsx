import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Injury } from '@/features/match/types';

/** Who is missing from this match, by team: ruled out (red) before doubts (amber). */
export function InjuriesTab({ injuries }: { injuries: readonly Injury[] }) {
  const { t } = useTranslation();
  if (injuries.length === 0) return <ThemedText themeColor="textSecondary">{t('match.noInjuries')}</ThemedText>;

  const teams = [...new Map(injuries.map((i) => [i.team.id, i.team])).values()];
  return (
    <View style={styles.wrap}>
      {teams.map((team) => (
        <View key={team.id} style={styles.group}>
          <View style={styles.team}>
            <Crest id={team.id} size={24} />
            <ThemedText type="smallBold">{team.name}</ThemedText>
          </View>
          {injuries
            .filter((i) => i.team.id === team.id)
            .map((i) => {
              const out = i.type === 'Missing Fixture';
              return (
                <View key={i.player.id} style={styles.row}>
                  <View style={styles.who}>
                    <ThemedText numberOfLines={1}>{i.player.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {i.reason}
                    </ThemedText>
                  </View>
                  <ThemedText type="smallBold" style={{ color: out ? '#dc2626' : '#d97706' }}>
                    {out ? t('match.out') : t('match.doubt')}
                  </ThemedText>
                </View>
              );
            })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.four },
  group: { gap: Spacing.one },
  team: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 48 },
  who: { flex: 1 },
});
