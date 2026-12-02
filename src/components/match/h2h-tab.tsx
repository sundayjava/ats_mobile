import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { Meeting } from '@/features/match/types';
import { useTheme } from '@/hooks/use-theme';

const shown = (n: number | null) => (n === null ? '-' : String(n));

/** The tally of the last meetings (each side's wins and the draws), then each one, newest first. */
export function H2HTab({ meetings, home, away, current }: { meetings: readonly Meeting[]; home: { id: number; name: string }; away: { id: number; name: string }; current: number }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  if (meetings.length === 0) return <ThemedText themeColor="textSecondary">{t('match.noH2h')}</ThemedText>;

  const wins = (id: number) => meetings.filter((m) => (m.home.id === id && m.home.winner) || (m.away.id === id && m.away.winner)).length;
  const draws = meetings.filter((m) => m.home.winner === null && m.away.winner === null && m.goals.home !== null).length;

  const tally = [
    [t('match.h2hWins', { name: home.name }), wins(home.id)],
    [t('match.h2hDraws'), draws],
    [t('match.h2hWins', { name: away.name }), wins(away.id)],
  ] as const;

  return (
    <View style={styles.wrap}>
      <ThemedText type="smallBold">{t('match.h2hSummary', { count: meetings.length })}</ThemedText>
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

      {meetings.map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          disabled={m.id === current}
          onPress={() => router.push({ pathname: '/match/[id]', params: { id: String(m.id) } })}
          style={[styles.meeting, { borderBottomColor: theme.backgroundSelected }]}>
          <View style={styles.meta}>
            <ThemedText type="small" themeColor="textSecondary">
              {new Date(m.date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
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
              {shown(m.goals.home)} - {shown(m.goals.away)}
            </ThemedText>
            <View style={styles.side}>
              <Crest id={m.away.id} size={22} />
              <ThemedText numberOfLines={1} style={[styles.name, { textAlign: 'left' }, m.away.winner ? styles.won : null]}>
                {m.away.name}
              </ThemedText>
            </View>
          </View>
        </Pressable>
      ))}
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
  score: { minWidth: 52, textAlign: 'center' },
});
