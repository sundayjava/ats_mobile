import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import { openPlayer } from '@/features/player/open';
import type { Injury } from '@/features/match/types';

/** Who is missing from this match, by team: ruled out (red) before doubts (amber). */
export function InjuriesTab({ injuries }: { injuries: readonly Injury[] }) {
  const { t } = useTranslation();
  if (injuries.length === 0) return <ThemedText themeColor="textSecondary">{t('match.noInjuries')}</ThemedText>;

  const teams = [...new Map(injuries.map((i) => [i.team.id, i.team])).values()];

  // Team headings and players in one flat list, so a long list can take an ad inside it.
  type Flat = { type: 'head'; key: string; team: { id: number; name: string } } | { type: 'player'; key: string; injury: Injury };
  const flat: Flat[] = teams.flatMap((team): Flat[] => [
    { type: 'head', key: `h-${team.id}`, team },
    ...injuries.filter((i) => i.team.id === team.id).map((injury): Flat => ({ type: 'player', key: `p-${injury.player.id}`, injury })),
  ]);
  const rows = withLongListAd(flat, (r) => r.type === 'player');

  return (
    <View style={styles.wrap}>
      {rows.map((row) => {
        if (row.type === 'ad') return <ListAd key={row.key} />;
        if (row.type === 'head') {
          return (
            <View key={row.key} style={styles.team}>
              <Crest id={row.team.id} size={24} />
              <ThemedText type="smallBold">{row.team.name}</ThemedText>
            </View>
          );
        }
        const i = row.injury;
        const out = i.type === 'Missing Fixture';
        return (
          <Pressable key={row.key} accessibilityRole="link" onPress={() => openPlayer(i.player.id)} style={styles.row}>
            <View style={styles.who}>
              <ThemedText numberOfLines={1}>{i.player.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {i.reason}
              </ThemedText>
            </View>
            <ThemedText type="smallBold" style={{ color: out ? '#dc2626' : '#d97706' }}>
              {out ? t('match.out') : t('match.doubt')}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  team: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 48 },
  who: { flex: 1 },
});
