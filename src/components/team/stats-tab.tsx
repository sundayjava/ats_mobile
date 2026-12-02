import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { MinuteRow, Split } from '@/features/team/types';
import { useTeamStats } from '@/features/team/useTeam';
import { useTheme } from '@/hooks/use-theme';

const RESULT_COLOUR = { W: '#16a34a', D: '#71717a', L: '#dc2626' } as const;
const show = (v: number | string | null) => v ?? '–';

function Block({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.block, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
      <View style={{ marginTop: Spacing.two, gap: Spacing.two }}>{children}</View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string | number | null }) {
  return (
    <View style={styles.fact}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{show(value)}</ThemedText>
    </View>
  );
}

function Facts({ items }: { items: [string, string | number | null][] }) {
  return (
    <View style={styles.facts}>
      {items.map(([label, value]) => (
        <Fact key={label} label={label} value={value} />
      ))}
    </View>
  );
}

/** Rows of a figure split into total, home and away. */
function SplitTable({ rows }: { rows: [string, Split][] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View>
      <View style={styles.splitRow}>
        <View style={{ flex: 1 }} />
        {[t('team.total'), t('team.home'), t('team.away')].map((h) => (
          <ThemedText key={h} type="small" themeColor="textSecondary" style={styles.splitCell}>
            {h}
          </ThemedText>
        ))}
      </View>
      {rows.map(([label, v]) => (
        <View key={label} style={[styles.splitRow, { borderTopColor: theme.backgroundSelected, borderTopWidth: StyleSheet.hairlineWidth }]}>
          <ThemedText type="small" style={{ flex: 1 }}>
            {label}
          </ThemedText>
          <ThemedText type="smallBold" style={styles.splitCell}>
            {show(v.total)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.splitCell}>
            {show(v.home)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.splitCell}>
            {show(v.away)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** One bar per match period, scaled to the busiest, with its count and share. */
function MinuteBars({ rows, colour }: { rows: readonly MinuteRow[]; colour: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (rows.every((r) => r.total === 0)) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {t('team.none')}
      </ThemedText>
    );
  }
  const max = Math.max(...rows.map((r) => r.total), 1);
  return (
    <View style={{ gap: 6 }}>
      {rows.map((r) => (
        <View key={r.label} style={styles.minute}>
          <ThemedText type="small" themeColor="textSecondary" style={{ width: 56 }}>
            {r.label}′
          </ThemedText>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <View style={{ width: `${(r.total / max) * 100}%`, height: '100%', backgroundColor: colour, borderRadius: 5 }} />
          </View>
          <ThemedText type="smallBold" style={{ width: 70, textAlign: 'right' }}>
            {r.total}
            {r.percentage ? <ThemedText type="small" themeColor="textSecondary"> {r.percentage.replace(/\.00%$/, '%')}</ThemedText> : null}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** A club's season in the competition it plays in: form, matches, goals, records, penalties, formations, cards. */
export function StatsTab({ teamId }: { teamId: number }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useTeamStats(teamId, true);
  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;
  if (!data) return <ThemedText themeColor="textSecondary">{t('team.noStats')}</ThemedText>;

  const r = data.records;
  return (
    <View style={styles.wrap}>
      {data.form ? (
        <Block title={t('team.form')} note={t('team.formNote')}>
          <View style={styles.form}>
            {[...data.form].map((c, i) => (
              <View key={i} style={[styles.dot, { backgroundColor: RESULT_COLOUR[c as 'W' | 'D' | 'L'] }]}>
                <ThemedText style={styles.dotText}>{c}</ThemedText>
              </View>
            ))}
          </View>
        </Block>
      ) : null}

      <Block title={t('team.matches')}>
        <SplitTable
          rows={[
            [t('team.played'), data.played],
            [t('team.won'), data.wins],
            [t('team.drawn'), data.draws],
            [t('team.lost'), data.loses],
            [t('team.cleanSheets'), data.cleanSheet],
            [t('team.failedToScore'), data.failedToScore],
          ]}
        />
      </Block>

      <Block title={t('team.goals')}>
        <SplitTable rows={[[t('team.scored'), data.goalsFor], [t('team.conceded'), data.goalsAgainst]]} />
        <Facts items={[[t('team.scoredPerMatch'), data.averageFor], [t('team.concededPerMatch'), data.averageAgainst]]} />
      </Block>

      <Block title={t('team.scoredByMinute')}>
        <MinuteBars rows={data.minutesFor} colour={ACCENT} />
      </Block>
      <Block title={t('team.concededByMinute')}>
        <MinuteBars rows={data.minutesAgainst} colour="#71717a" />
      </Block>

      {data.overUnder.length > 0 ? (
        <Block title={t('team.goalsInMatch')} note={t('team.goalsInMatchNote')}>
          <View style={styles.splitRow}>
            <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
              {t('team.line')}
            </ThemedText>
            {[t('team.scoredOver'), t('team.under'), t('team.concededOver'), t('team.under')].map((h, i) => (
              <ThemedText key={i} type="small" themeColor="textSecondary" style={styles.splitCell}>
                {h}
              </ThemedText>
            ))}
          </View>
          {data.overUnder.map((l) => (
            <View key={l.line} style={styles.splitRow}>
              <ThemedText type="small" style={{ flex: 1 }}>
                {l.line}
              </ThemedText>
              <ThemedText type="smallBold" style={styles.splitCell}>{show(l.scoredOver)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.splitCell}>{show(l.scoredUnder)}</ThemedText>
              <ThemedText type="smallBold" style={styles.splitCell}>{show(l.concededOver)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.splitCell}>{show(l.concededUnder)}</ThemedText>
            </View>
          ))}
        </Block>
      ) : null}

      <Block title={t('team.records')}>
        <Facts
          items={[
            [t('team.winRun'), r.winStreak],
            [t('team.drawRun'), r.drawStreak],
            [t('team.loseRun'), r.loseStreak],
            [t('team.bigWinHome'), r.biggestWinHome],
            [t('team.bigWinAway'), r.biggestWinAway],
            [t('team.bigLossHome'), r.biggestLossHome],
            [t('team.bigLossAway'), r.biggestLossAway],
            [t('team.mostScoredHome'), r.mostScoredHome],
            [t('team.mostScoredAway'), r.mostScoredAway],
            [t('team.mostConcededHome'), r.mostConcededHome],
            [t('team.mostConcededAway'), r.mostConcededAway],
          ]}
        />
      </Block>

      {data.penalty ? (
        <Block title={t('team.penalties')}>
          <Facts items={[[t('team.taken'), data.penalty.total], [t('team.scored'), data.penalty.scored], [t('team.missed'), data.penalty.missed]]} />
        </Block>
      ) : null}

      {data.formations.length > 0 ? (
        <Block title={t('team.formations')}>
          <View style={styles.form}>
            {data.formations.map((f) => (
              <View key={f.formation} style={styles.pill}>
                <ThemedText type="smallBold">
                  {f.formation} <ThemedText type="small" themeColor="textSecondary">· {t('team.matchCount', { count: f.played })}</ThemedText>
                </ThemedText>
              </View>
            ))}
          </View>
        </Block>
      ) : null}

      <Block title={t('team.yellowByMinute')}>
        <MinuteBars rows={data.yellow} colour="#facc15" />
      </Block>
      <Block title={t('team.redByMinute')}>
        <MinuteBars rows={data.red} colour="#dc2626" />
      </Block>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  block: { borderRadius: 12, padding: Spacing.three },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.two },
  fact: { width: '50%', gap: 2, paddingRight: Spacing.two },
  form: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  splitRow: { flexDirection: 'row', alignItems: 'center', minHeight: 34 },
  splitCell: { width: 62, textAlign: 'center' },
  minute: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(128,128,128,0.18)' },
});
