import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { PlayerPhoto } from '@/components/match/player-photo';
import type { HostView } from '@/components/xi/xi-board';
import { Crest } from '@/components/matches/crest';
import { groupByRow } from '@/features/match/pitch';
import type { PitchLook } from '@/features/match/pitchLook';
import type { Lineup } from '@/features/match/types';

/** The picture's size: the same 4:5 as the XI builder's, whatever the phone. */
export const CARD = { width: 1024, height: 1280 } as const;
const W = 360;
const H = 450;

/** One team's confirmed eleven on a 4:5 card: the keeper at the bottom, the attack at the top. Drawn only while it is being captured. */
function Card({ lineup, opponent, look }: { lineup: Lineup; opponent: string; look: PitchLook }) {
  const rows = [...groupByRow(lineup.startXI)].reverse();
  const photo = rows.length > 4 ? 38 : 44;
  return (
    <View collapsable={false} style={[styles.card, { backgroundColor: look.background }]}>
      <View style={styles.watermark}>
        <Crest id={lineup.team.id} size={300} />
      </View>
      <View style={styles.head}>
        <Crest id={lineup.team.id} size={34} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.team}>
            {lineup.team.name}
          </Text>
          <Text numberOfLines={1} style={styles.sub}>
            v {opponent}
          </Text>
        </View>
        {lineup.formation ? (
          <View style={styles.formation}>
            <Text style={styles.formationText}>{lineup.formation}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.pitch}>
        {rows.map((row, i) => (
          <View key={i} style={styles.row}>
            {row.map((p, j) => (
              <View key={p.player.id ?? `${p.player.number}-${j}`} style={styles.player}>
                <PlayerPhoto id={p.player.id} name={p.player.name} size={photo} />
                <Text numberOfLines={2} style={styles.name}>
                  {p.player.number !== null ? `${p.player.number} ` : ''}
                  {p.player.name ?? ''}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      <View style={styles.foot}>
        <Text style={styles.footText}>CONFIRMED LINE-UP</Text>
        <Text style={styles.footText}>alltimescores.com</Text>
      </View>
    </View>
  );
}

/** Both elevens side by side on one card, each keeper at the bottom, so the two formations line up row for row. */
function BothCard({ home, away, look }: { home: Lineup; away: Lineup; look: PitchLook }) {
  const columns = [home, away].map((l) => ({ lineup: l, rows: [...groupByRow(l.startXI)].reverse() }));
  const most = Math.max(...columns.map((c) => c.rows.length));
  const photo = most > 4 ? 30 : 34;
  return (
    <View collapsable={false} style={[styles.card, { backgroundColor: look.background }]}>
      <View style={styles.head}>
        <View style={styles.side}>
          <Crest id={home.team.id} size={30} />
          <Text numberOfLines={1} style={styles.teamSmall}>
            {home.team.name}
          </Text>
        </View>
        <Text style={styles.v}>v</Text>
        <View style={[styles.side, { justifyContent: 'flex-end' }]}>
          <Text numberOfLines={1} style={[styles.teamSmall, { textAlign: 'right' }]}>
            {away.team.name}
          </Text>
          <Crest id={away.team.id} size={30} />
        </View>
      </View>
      <View style={styles.formations}>
        <Text style={styles.formationPlain}>{home.formation ?? ''}</Text>
        <Text style={styles.formationPlain}>{away.formation ?? ''}</Text>
      </View>
      <View style={styles.both}>
        {columns.map(({ lineup, rows }, c) => (
          <View key={lineup.team.id} style={[styles.column, c === 0 && styles.divider]}>
            <View style={styles.watermark}>
              <Crest id={lineup.team.id} size={170} />
            </View>
            {rows.map((row, i) => (
              <View key={i} style={styles.colRow}>
                {row.map((p, j) => (
                  <View key={p.player.id ?? `${p.player.number}-${j}`} style={styles.colPlayer}>
                    <PlayerPhoto id={p.player.id} name={p.player.name} size={photo} radius={8} />
                    <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.colName}>
                      {p.player.name ?? ''}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
      </View>
      <View style={styles.foot}>
        <Text style={styles.footText}>CONFIRMED LINE-UPS</Text>
        <Text style={styles.footText}>alltimescores.com</Text>
      </View>
    </View>
  );
}

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 700));

/**
 * Shares one team's line-up as a picture. `card` is what to put in the tree (off screen) while it is captured;
 * `share(lineup)` draws it, waits for the photos, captures it at 1024 by 1280 and opens the phone's share sheet.
 */
export function useLineupShare(opponentOf: (lineup: Lineup) => string, look: PitchLook) {
  type Target = readonly Lineup[];
  const ref = useRef<HostView>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [failed, setFailed] = useState(false);

  const share = useCallback(
    async (lineups: Target) => {
      if (target) return;
      setFailed(false);
      setTarget(lineups);
      try {
        await settle();
        const uri = await captureRef(ref, { format: 'png', quality: 1, width: CARD.width, height: CARD.height, result: 'tmpfile' });
        if (!(await Sharing.isAvailableAsync())) throw new Error('no share sheet');
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
      } catch {
        setFailed(true);
      } finally {
        setTarget(null);
      }
    },
    [target],
  );

  const card = target ? (
    <View ref={ref} collapsable={false} pointerEvents="none" style={styles.offscreen}>
      {target.length === 2 ? <BothCard home={target[0]!} away={target[1]!} look={look} /> : <Card lineup={target[0]!} opponent={opponentOf(target[0]!)} look={look} />}
    </View>
  ) : null;

  return { share, sharing: target ? (target.length === 2 ? 'both' : target[0]!.team.id) : null, failed, card };
}

const styles = StyleSheet.create({
  offscreen: { position: 'absolute', left: -10000, top: 0, width: W, height: H },
  card: { width: W, height: H, overflow: 'hidden' },
  watermark: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', opacity: 0.2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 },
  team: { color: '#fff', fontSize: 18, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '500' },
  formation: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  formationText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  pitch: { flex: 1, justifyContent: 'space-around', paddingVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8 },
  player: { flex: 1, maxWidth: 82, alignItems: 'center' },
  name: { marginTop: 4, color: '#fff', fontSize: 10, lineHeight: 12, fontWeight: '600', textAlign: 'center' },
  teamSmall: { flexShrink: 1, color: '#fff', fontSize: 14, fontWeight: '800' },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  v: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  formations: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 2 },
  formationPlain: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' },
  both: { flex: 1, flexDirection: 'row' },
  column: { flex: 1, justifyContent: 'space-around', paddingVertical: 4 },
  divider: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.2)' },
  colRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 2 },
  colPlayer: { flex: 1, maxWidth: 46, alignItems: 'center' },
  colName: { marginTop: 3, color: '#fff', fontSize: 9, lineHeight: 10, fontWeight: '600', textAlign: 'center' },
  foot: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 10 },
  footText: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
});
