import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { type Board, fetchBoard, type Period, type Scope } from '@/features/game/api';
import { formatDollars } from '@/features/game/litter';
import { RequireAccount } from '@/features/game/require-account';
import { useClub } from '@/features/club/store';
import { useTheme } from '@/hooks/use-theme';

const PERIODS: Period[] = ['week', 'all'];
const SCOPES: Scope[] = ['everyone', 'country', 'club'];

/** Who has earned the most: this week or all time, everyone, your country or your club. */
export default function LeaderboardScreen() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>('week');
  const [scope, setScope] = useState<Scope>('everyone');
  return (
    <RequireAccount title={t('leaderboard.title')}>
      <ThemedText type="small" themeColor="textSecondary">
        {t('leaderboard.note')}
      </ThemedText>
      <Chips options={PERIODS} value={period} onChange={setPeriod} label={(p) => t(`leaderboard.${p}`)} />
      <Chips options={SCOPES} value={scope} onChange={setScope} label={(s) => t(`leaderboard.${s}`)} />
      <Table period={period} scope={scope} />
    </RequireAccount>
  );
}

function Chips<T extends string>({ options, value, onChange, label }: { options: T[]; value: T; onChange: (v: T) => void; label: (v: T) => string }) {
  const theme = useTheme();
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pressable
          key={o}
          accessibilityRole="tab"
          accessibilityState={{ selected: o === value }}
          onPress={() => onChange(o)}
          style={[styles.chip, { backgroundColor: o === value ? ACCENT : theme.backgroundElement }]}
        >
          <ThemedText type="small" style={{ fontWeight: '700', color: o === value ? '#fff' : theme.text }}>
            {label(o)}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function Table({ period, scope }: { period: Period; scope: Scope }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const hasClub = useClub((s) => s.clubs.length > 0);
  const query = useQuery<Board>({ queryKey: ['game', 'board', period, scope], queryFn: () => fetchBoard(period, scope), staleTime: 60_000 });

  if (query.isPending) return <Loading />;
  const board = query.data;
  if (!board || board.top.length === 0) {
    return (
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
        {scope === 'club' && !hasClub ? t('leaderboard.noClub') : t('leaderboard.empty')}
      </ThemedText>
    );
  }
  const medal = (rank: number) => (rank === 1 ? '#f5b301' : rank === 2 ? '#9ca3af' : rank === 3 ? '#b7791f' : null);
  return (
    <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
      {board.top.map((r) => (
        <View key={`${r.rank}-${r.nickname}`} style={[styles.row, { backgroundColor: r.you ? 'rgba(14,165,233,0.14)' : theme.backgroundElement }]}>
          <View style={[styles.rank, { backgroundColor: medal(r.rank) ?? theme.backgroundSelected }]}>
            <ThemedText style={{ fontWeight: '800', color: medal(r.rank) ? '#fff' : theme.text }}>{r.rank}</ThemedText>
          </View>
          <ThemedText style={{ flex: 1, fontWeight: r.you ? '800' : '600' }} numberOfLines={1}>
            {r.nickname}
            {r.you ? ` (${t('leaderboard.you')})` : ''}
          </ThemedText>
          {r.countryCode ? (
            <ThemedText type="small" themeColor="textSecondary">
              {r.countryCode}
            </ThemedText>
          ) : null}
          <ThemedText style={{ fontWeight: '800', color: ACCENT }}>{formatDollars(r.earnedCents / 100)}</ThemedText>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.two }}>
        {board.me ? t('leaderboard.yourRank', { rank: board.me.rank }) : t('leaderboard.unranked')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: 8, borderRadius: 999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.two, borderRadius: 14 },
  rank: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
