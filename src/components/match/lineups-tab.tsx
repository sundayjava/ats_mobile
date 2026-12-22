import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { LineupPitch } from '@/components/match/lineup-pitch';
import { useLineupShare } from '@/components/match/lineup-share';
import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { PITCH_LOOKS, usePitchLook } from '@/features/match/pitchLook';
import { useTheme } from '@/hooks/use-theme';
import { openPlayer } from '@/features/player/open';
import type { TimelineItem } from '@/features/match/detail';
import type { Lineup, MatchEvent } from '@/features/match/types';

const POSITION: Record<string, string> = { G: 'GK', D: 'DEF', M: 'MID', F: 'FWD' };

function Bench({ lineup }: { lineup: Lineup }) {
  const { t } = useTranslation();
  return (
    <View style={styles.list}>
      <View style={styles.head}>
        <Crest id={lineup.team.id} size={22} />
        <ThemedText type="smallBold" numberOfLines={1} style={{ flex: 1 }}>
          {lineup.team.name} · {t('match.bench')}
        </ThemedText>
      </View>
      {lineup.substitutes.map((s, i) => (
        <Pressable key={`${s.player.id}-${i}`} accessibilityRole="link" onPress={() => openPlayer(s.player.id)} style={styles.player}>
          <ThemedText style={styles.number} themeColor="textSecondary">
            {s.player.number ?? ''}
          </ThemedText>
          <ThemedText style={{ flex: 1 }} numberOfLines={1}>
            {s.player.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {s.player.pos ? (POSITION[s.player.pos] ?? s.player.pos) : ''}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

/** The pitch with both starting elevens, then the substitutions, each bench, and the coaches. */
export function LineupsTab({
  lineups,
  homeId,
  events,
  ratings,
  subs,
  finished = false,
}: {
  lineups: readonly Lineup[];
  homeId: number;
  events: readonly MatchEvent[];
  ratings: Record<number, string>;
  subs: readonly TimelineItem[];
  /** The match is over: no line-ups then means none were published, not "not yet". */
  finished?: boolean;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const home = lineups.find((l) => l.team.id === homeId) ?? lineups[0];
  const away = lineups.find((l) => l !== home);
  const [look, chooseLook] = usePitchLook();
  const { share, sharing, failed, card } = useLineupShare((l) => lineups.find((o) => o !== l)?.team.name ?? '', look);
  if (!home || !away) {
    return (
      <View style={[styles.pending, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText themeColor="textSecondary">{finished ? t('match.lineupsMissing') : t('match.lineupsPending')}</ThemedText>
      </View>
    );
  }

  return (
    <View style={{ gap: Spacing.four }}>
      <View style={styles.looks}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('match.background')}
        </ThemedText>
        {PITCH_LOOKS.map((l) => (
          <Pressable
            key={l.key}
            accessibilityRole="button"
            accessibilityLabel={l.label}
            accessibilityState={{ selected: look.key === l.key }}
            onPress={() => chooseLook(l.key)}
            hitSlop={6}
            style={[styles.swatch, { backgroundColor: l.background, borderColor: look.key === l.key ? ACCENT : 'transparent' }]}
          />
        ))}
      </View>

      <LineupPitch home={home} away={away} events={events} ratings={ratings} look={look} />

      <View style={styles.shares}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('match.shareLineups')}
        </ThemedText>
        <View style={styles.shareRow}>
          {[home, away].map((l) => (
            <Pressable key={l.team.id} accessibilityRole="button" accessibilityLabel={t('match.shareLineup', { team: l.team.name })} disabled={sharing !== null} onPress={() => void share([l])} style={[styles.share, sharing !== null && { opacity: 0.5 }]}>
              <Crest id={l.team.id} size={18} />
              <ThemedText type="smallBold" numberOfLines={1} style={styles.shareText}>
                {sharing === l.team.id ? '…' : l.team.name}
              </ThemedText>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.shareBoth')} disabled={sharing !== null} onPress={() => void share([home, away])} style={[styles.share, styles.shareBoth, sharing !== null && { opacity: 0.5 }]}>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.shareText}>
              {sharing === 'both' ? '…' : t('match.both')}
            </ThemedText>
          </Pressable>
        </View>
        {failed ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('match.shareLineupFailed')}
          </ThemedText>
        ) : null}
      </View>
      {card}

      {subs.length > 0 && (
        <View style={styles.list}>
          <ThemedText type="smallBold">{t('match.subs')}</ThemedText>
          {subs.map((s) => (
            <View key={s.key} style={styles.player}>
              <ThemedText style={styles.minute} themeColor="textSecondary">
                {s.minute}
              </ThemedText>
              <View style={{ flex: 1 }}>
                <ThemedText numberOfLines={1} style={{ color: '#16a34a' }}>
                  ↑ {s.player || t('match.unnamed')}
                </ThemedText>
                {s.other ? (
                  <ThemedText type="small" numberOfLines={1} style={{ color: '#dc2626' }}>
                    ↓ {s.other}
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {s.side === 'home' ? home.team.name : away.team.name}
              </ThemedText>
            </View>
          ))}
        </View>
      )}

      <Bench lineup={home} />
      <Bench lineup={away} />

      <View style={styles.list}>
        <ThemedText type="smallBold">{t('match.coaches')}</ThemedText>
        {[home, away].map((l) => (
          <View key={l.team.id} style={styles.player}>
            <Crest id={l.team.id} size={22} />
            <ThemedText style={{ flex: 1 }} numberOfLines={1}>
              {l.coach?.name ?? t('match.tbd')}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.one },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.one },
  player: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  number: { width: 28, textAlign: 'right' },
  minute: { width: 40 },
  looks: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 3 },
  shares: { gap: Spacing.one },
  shareRow: { flexDirection: 'row', gap: Spacing.two },
  share: { flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: ACCENT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: Spacing.two },
  shareBoth: { flex: 0.7 },
  shareText: { color: '#fff', flexShrink: 1, fontSize: 13 },
  pending: { borderRadius: 16, paddingHorizontal: Spacing.four, paddingVertical: Spacing.four },
});
