import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { fetchMyPredictions, fetchPredictMatches, type MyPrediction, type PredictMatch, savePrediction } from '@/features/game/api';
import { formatDollars } from '@/features/game/litter';
import { RequireAccount } from '@/features/game/require-account';
import { useTheme } from '@/hooks/use-theme';

const KEY = ['game', 'predict'] as const;
const MINE = ['game', 'predict', 'mine'] as const;

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Predict the score of the big leagues' coming matches; change it until kick-off. */
export default function PredictScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'matches' | 'mine'>('matches');
  const theme = useTheme();
  return (
    <RequireAccount title={t('predict.title')}>
      <ThemedText type="small" themeColor="textSecondary">
        {t('predict.intro')}
      </ThemedText>
      <View style={styles.tabs}>
        {(['matches', 'mine'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            onPress={() => setTab(k)}
            style={[styles.tab, { backgroundColor: tab === k ? ACCENT : theme.backgroundElement }]}
          >
            <ThemedText style={{ fontWeight: '700', color: tab === k ? '#fff' : theme.text }}>
              {t(k === 'matches' ? 'predict.tabMatches' : 'predict.tabMine')}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      {tab === 'matches' ? <Matches /> : <Mine />}
    </RequireAccount>
  );
}

function Matches() {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: KEY, queryFn: fetchPredictMatches, staleTime: 60_000 });
  if (query.isPending) return <Loading />;
  if (!query.data || query.data.length === 0) {
    return (
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
        {t('predict.none')}
      </ThemedText>
    );
  }
  return (
    <View style={{ gap: Spacing.three }}>
      {query.data.map((m) => (
        <MatchCard key={m.fixtureId} match={m} />
      ))}
    </View>
  );
}

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`+ ${label}`}
        onPress={() => onChange(Math.min(15, value + 1))}
        hitSlop={6}
        style={[styles.step, { backgroundColor: theme.backgroundSelected }]}
      >
        <ThemedText style={styles.stepText}>+</ThemedText>
      </Pressable>
      <ThemedText style={styles.score}>{value}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`- ${label}`}
        onPress={() => onChange(Math.max(0, value - 1))}
        hitSlop={6}
        style={[styles.step, { backgroundColor: theme.backgroundSelected }]}
      >
        <ThemedText style={styles.stepText}>−</ThemedText>
      </Pressable>
    </View>
  );
}

function MatchCard({ match }: { match: PredictMatch }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const client = useQueryClient();
  const [draft, setDraft] = useState({ home: match.prediction?.home ?? 0, away: match.prediction?.away ?? 0 });
  const [failed, setFailed] = useState(false);
  const [now] = useState(() => Date.now());
  const save = useMutation({
    mutationFn: () => savePrediction(match.fixtureId, draft.home, draft.away),
    onSuccess: (matches) => {
      setFailed(false);
      client.setQueryData(KEY, matches);
    },
    onError: () => setFailed(true),
  });

  const kick = new Date(match.kickoff);
  const day = sameDay(kick, new Date(now)) ? t('predict.today') : sameDay(kick, new Date(now + 86_400_000)) ? t('predict.tomorrow') : kick.toLocaleDateString();
  const saved = match.prediction !== null && match.prediction.home === draft.home && match.prediction.away === draft.away;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {[match.leagueName, `${day} ${clock(match.kickoff)}`].filter(Boolean).join(' · ')}
      </ThemedText>
      <View style={styles.teams}>
        <View style={styles.team}>
          <Crest id={match.home.id} size={40} />
          <ThemedText style={styles.teamName} numberOfLines={2}>
            {match.home.name}
          </ThemedText>
          <Stepper value={draft.home} onChange={(n) => setDraft((d) => ({ ...d, home: n }))} label={match.home.name} />
        </View>
        <ThemedText themeColor="textSecondary" style={{ fontWeight: '800', fontSize: 20 }}>
          :
        </ThemedText>
        <View style={styles.team}>
          <Crest id={match.away.id} size={40} />
          <ThemedText style={styles.teamName} numberOfLines={2}>
            {match.away.name}
          </ThemedText>
          <Stepper value={draft.away} onChange={(n) => setDraft((d) => ({ ...d, away: n }))} label={match.away.name} />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={saved || save.isPending}
        onPress={() => save.mutate()}
        style={[styles.save, { backgroundColor: saved ? 'rgba(22,163,74,0.14)' : ACCENT }]}
      >
        <ThemedText style={{ fontWeight: '800', color: saved ? '#16a34a' : '#fff' }}>
          {save.isPending ? t('predict.saving') : saved ? t('predict.saved') : t('predict.save')}
        </ThemedText>
      </Pressable>
      {failed ? (
        <ThemedText type="small" style={{ color: '#dc2626', textAlign: 'center' }}>
          {t('predict.error')}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Mine() {
  const { t } = useTranslation();
  const theme = useTheme();
  const query = useQuery({ queryKey: MINE, queryFn: fetchMyPredictions, staleTime: 30_000 });
  if (query.isPending) return <Loading />;
  if (!query.data || query.data.length === 0) {
    return (
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
        {t('predict.noneMine')}
      </ThemedText>
    );
  }
  const verdict = (p: MyPrediction) =>
    p.status === 'VOID'
      ? { text: t('predict.void'), colour: theme.textSecondary }
      : p.status === 'PENDING'
        ? { text: t('predict.pending'), colour: theme.textSecondary }
        : p.outcome === 'EXACT'
          ? { text: t('predict.exact', { amount: formatDollars(p.rewardCents / 100) }), colour: '#16a34a' }
          : p.outcome === 'RESULT'
            ? { text: t('predict.result', { amount: formatDollars(p.rewardCents / 100) }), colour: '#16a34a' }
            : { text: t('predict.miss'), colour: theme.textSecondary };
  return (
    <View style={{ gap: Spacing.two }}>
      {query.data.map((p) => {
        const v = verdict(p);
        return (
          <View key={p.fixtureId} style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <Crest id={p.home.id} size={28} />
            <View style={{ flex: 1 }}>
              <ThemedText style={{ fontWeight: '700' }} numberOfLines={1}>
                {p.home.name} v {p.away.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[
                  t('predict.yourGuess', { home: p.guess.home, away: p.guess.away }),
                  p.final ? t('predict.final', { home: p.final.home, away: p.final.away }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: v.colour, fontWeight: '700', textAlign: 'right', maxWidth: 120 }}>
              {v.text}
            </ThemedText>
            <Crest id={p.away.id} size={28} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: Spacing.two, marginVertical: Spacing.three },
  tab: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two, borderRadius: 999 },
  card: { borderRadius: 18, padding: Spacing.three, gap: Spacing.three },
  teams: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  team: { flex: 1, alignItems: 'center', gap: Spacing.two },
  teamName: { fontWeight: '700', textAlign: 'center', minHeight: 40 },
  stepper: { alignItems: 'center', gap: 6 },
  step: { width: 40, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, fontWeight: '800', lineHeight: 24 },
  score: { fontSize: 32, fontWeight: '800', lineHeight: 38 },
  save: { alignItems: 'center', paddingVertical: Spacing.three, borderRadius: 999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: 14 },
});
