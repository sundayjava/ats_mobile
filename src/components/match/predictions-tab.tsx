import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { Prediction } from '@/features/match/types';
import { useTheme } from '@/hooks/use-theme';

/** Two shares of a whole, as one bar: the home side in the accent, the away side in grey. */
function Versus({ home, away }: { home: number; away: number }) {
  const theme = useTheme();
  const total = home + away || 1;
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
      <View style={{ width: `${(home / total) * 100}%`, backgroundColor: ACCENT }} />
    </View>
  );
}

/** Before kick-off: the chances of each result, the pick, the goals expected, and how the sides compare. */
export function PredictionsTab({ prediction, home, away }: { prediction: Prediction | null; home: string; away: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!prediction) return <ThemedText themeColor="textSecondary">{t('match.noPrediction')}</ThemedText>;

  const { percent, advice, goals, comparison } = prediction;
  const chances = [
    [home, percent.home],
    [t('match.predDraw'), percent.draw],
    [away, percent.away],
  ] as const;

  return (
    <View style={styles.wrap}>
      <ThemedText type="smallBold">{t('match.predWin')}</ThemedText>
      <View style={styles.chances}>
        {chances.map(([label, value]) => (
          <View key={label} style={[styles.chance, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.big}>{Math.round(value)}%</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {label}
            </ThemedText>
          </View>
        ))}
      </View>

      {advice ? (
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('match.predAdvice')}
          </ThemedText>
          <ThemedText type="smallBold">{advice}</ThemedText>
        </View>
      ) : null}

      {goals.home || goals.away || goals.total ? (
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('match.predGoals')}
          </ThemedText>
          <ThemedText type="smallBold">
            {[goals.home && `${home} ${goals.home}`, goals.away && `${away} ${goals.away}`, goals.total && `${t('match.predTotal')} ${goals.total}`]
              .filter(Boolean)
              .join('   ·   ')}
          </ThemedText>
        </View>
      ) : null}

      <ThemedText type="smallBold" style={styles.heading}>
        {t('match.predCompare')}
      </ThemedText>
      {comparison.map((c) => (
        <View key={c.factor} style={styles.factor}>
          <View style={styles.factorHead}>
            <ThemedText type="smallBold">{Math.round(c.home)}%</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t(`match.factor_${c.factor}`)}
            </ThemedText>
            <ThemedText type="smallBold">{Math.round(c.away)}%</ThemedText>
          </View>
          <Versus home={c.home} away={c.away} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  chances: { flexDirection: 'row', gap: Spacing.two },
  chance: { flex: 1, borderRadius: 12, padding: Spacing.three, alignItems: 'center', gap: 2 },
  big: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  card: { borderRadius: 12, padding: Spacing.three, gap: 4 },
  heading: { marginTop: Spacing.two },
  factor: { gap: 6 },
  factorHead: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
});
