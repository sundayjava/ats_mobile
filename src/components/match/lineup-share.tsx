import * as Sharing from 'expo-sharing';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { Icon } from '@/components/icon';
import { PitchMarkings } from '@/components/match/pitch-markings';
import { PlayerPhoto } from '@/components/match/player-photo';
import type { HostView } from '@/components/xi/xi-board';
import { Crest } from '@/components/matches/crest';
import { groupByRow, type PlayerMarks, playerMarks, ratingColour } from '@/features/match/pitch';
import { type Frame, project, rowDepths } from '@/features/match/perspective';
import type { PitchLook } from '@/features/match/pitchLook';
import type { Lineup, MatchEvent } from '@/features/match/types';

/** The picture's size: the same 4:5 as the XI builder's, whatever the phone. */
export const CARD = { width: 1024, height: 1280 } as const;
const W = 360;
const H = 450;

const FRAME: Frame = { left: 10, top: 84, width: 340, height: 336, far: 0.72 };

/** One team's confirmed eleven on a 4:5 card, on a tilted pitch: the keeper at the near end, the attack at the far end. Drawn only while it is being captured. */
function Card({ lineup, opponent, look, ratings, marks }: { lineup: Lineup; opponent: string; look: PitchLook; ratings: Record<number, string>; marks: Map<number, PlayerMarks> }) {
  const rows = groupByRow(lineup.startXI);
  const depths = rowDepths(rows.length);
  const photo = rows.length > 5 ? 32 : 38;
  return (
    <View collapsable={false} style={[styles.card, { backgroundColor: look.background }]}>
      <PitchMarkings frame={FRAME} width={W} height={H} />
      <View style={styles.head}>
        <Crest id={lineup.team.id} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>STARTING XI</Text>
          <Text numberOfLines={1} style={styles.team}>
            {lineup.team.name.toUpperCase()}
            <Text style={styles.sub}>{`  v ${opponent}`}</Text>
          </Text>
        </View>
        {lineup.formation ? (
          <View style={styles.formation}>
            <Text style={styles.formationText}>{lineup.formation}</Text>
          </View>
        ) : null}
      </View>
      {rows.map((row, i) =>
        row.map((p, j) => {
          const at = project(FRAME, (j + 1) / (row.length + 1), depths[i]!);
          const size = photo * at.scale;
          const boxW = 76 * at.scale;
          const rating = p.player.id ? ratings[p.player.id] : undefined;
          const mark = p.player.id ? marks.get(p.player.id) : undefined;
          const colour = rating ? ratingColour(Number(rating)) : null;
          return (
            <View key={p.player.id ?? `${p.player.number}-${j}`} style={[styles.player, { left: at.x - boxW / 2, top: at.y - size / 2, width: boxW }]}>
              <View>
                <PlayerPhoto id={p.player.id} name={p.player.name} size={size} />
                {mark?.card ? <View style={[styles.cardMark, { backgroundColor: mark.card === 'red' ? '#dc2626' : '#facc15' }]} /> : null}
                {mark && mark.goals > 0 ? (
                  <View style={[styles.goal, { right: -10 }]}>
                    <Icon name="football" size={12} color="#18181b" solid />
                    {mark.goals > 1 ? <Text style={styles.count}>{mark.goals}</Text> : null}
                  </View>
                ) : null}
                {mark && mark.assists > 0 ? (
                  <View style={[styles.goal, { left: -10, top: undefined, bottom: 2 }]}>
                    <Text style={styles.count}>A{mark.assists > 1 ? mark.assists : ''}</Text>
                  </View>
                ) : null}
                {rating ? (
                  <View style={[styles.rating, { backgroundColor: colour!.background }]}>
                    <Text style={[styles.ratingText, { color: colour!.text }]}>{rating}</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={2} style={[styles.name, { fontSize: 10.5 * at.scale, lineHeight: 12 * at.scale, marginTop: rating ? 9 : 2 }]}>
                {p.player.name ?? ''}
              </Text>
            </View>
          );
        }),
      )}
      <View style={styles.foot}>
        <Text style={styles.footText}>{lineup.startXI.some((p) => p.player.id && ratings[p.player.id]) ? 'LINE-UP · PLAYER RATINGS' : 'CONFIRMED LINE-UP'}</Text>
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
export function useLineupShare(opponentOf: (lineup: Lineup) => string, look: PitchLook, ratings: Record<number, string>, events: readonly MatchEvent[]) {
  const marks = useMemo(() => playerMarks(events), [events]);
  const ref = useRef<HostView>(null);
  const [target, setTarget] = useState<Lineup | null>(null);
  const [failed, setFailed] = useState(false);

  const share = useCallback(
    async (lineup: Lineup) => {
      if (target) return;
      setFailed(false);
      setTarget(lineup);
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
      <Card lineup={target} opponent={opponentOf(target)} look={look} ratings={ratings} marks={marks} />
    </View>
  ) : null;

  return { share, sharing: target?.team.id ?? null, failed, card };
}

const styles = StyleSheet.create({
  offscreen: { position: 'absolute', left: -10000, top: 0, width: W, height: H },
  card: { width: W, height: H, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 14 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 4 },
  team: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', letterSpacing: 1 },
  sub: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '500', letterSpacing: 0 },
  formation: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  formationText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  player: { position: 'absolute', alignItems: 'center' },
  rating: { position: 'absolute', bottom: -6, alignSelf: 'center', minWidth: 26, borderRadius: 999, alignItems: 'center', paddingVertical: 1, paddingHorizontal: 4 },
  goal: { position: 'absolute', top: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  count: { fontSize: 9, fontWeight: '800', color: '#18181b' },
  cardMark: { position: 'absolute', top: -3, right: -3, width: 9, height: 12, borderRadius: 2 },
  ratingText: { fontSize: 10, fontWeight: '800' },
  name: { marginTop: 2, color: '#fff', fontWeight: '600', textAlign: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 10 },
  footText: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
});
