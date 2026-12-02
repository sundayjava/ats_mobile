import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Crest } from '@/components/matches/crest';
import { groupByRow, type PlayerMarks, playerMarks, ratingColour } from '@/features/match/pitch';
import type { Lineup, LineupPlayer, MatchEvent } from '@/features/match/types';

const GRASS = '#45704f';
const LINE = 'rgba(255,255,255,0.25)';
const ROW_HEIGHT = 92;
const PHOTO = 44;

const initials = (name: string | null) =>
  (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** A small round badge on a corner of the player's photo. */
function Badge({ style, children }: { style: object; children: React.ReactNode }) {
  return <View style={[styles.badge, style]}>{children}</View>;
}

function PitchPlayer({ player, marks, rating }: { player: LineupPlayer['player']; marks: PlayerMarks | undefined; rating: string | undefined }) {
  const colour = rating ? ratingColour(Number(rating)) : null;
  const name = player.name ?? 'Unknown';
  const said = [
    marks && marks.goals > 0 ? `${marks.goals} goal${marks.goals > 1 ? 's' : ''}` : null,
    marks && marks.assists > 0 ? `${marks.assists} assist${marks.assists > 1 ? 's' : ''}` : null,
    marks?.card ? `${marks.card} card` : null,
    marks?.subbedOff ? `substituted off ${marks.subbedOff}` : null,
    rating ? `rating ${rating}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.player} accessible accessibilityLabel={`${player.number ?? ''} ${name}${said ? `, ${said}` : ''}`}>
      <View style={styles.photoWrap}>
        <View style={[styles.photo, styles.fallback]}>
          <Text style={styles.initials}>{initials(player.name)}</Text>
          {player.id ? (
            <Image
              source={{ uri: `https://media.api-sports.io/football/players/${player.id}.png` }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              cachePolicy="disk"
              accessibilityElementsHidden
            />
          ) : null}
        </View>

        {marks?.subbedOff ? (
          <Badge style={{ top: -6, left: -6, backgroundColor: '#b91c1c' }}>
            <Icon name="down" size={11} color="#fff" strokeWidth={3} />
          </Badge>
        ) : null}
        {marks?.card ? <View style={[styles.card, { backgroundColor: marks.card === 'red' ? '#dc2626' : '#facc15' }]} /> : null}
        {marks && marks.goals > 0 ? (
          <Badge style={{ top: PHOTO / 2 - 9, right: -9, backgroundColor: '#fff' }}>
            <Icon name="football" size={12} color="#18181b" solid />
            {marks.goals > 1 ? <Text style={styles.count}>{marks.goals}</Text> : null}
          </Badge>
        ) : null}
        {marks && marks.assists > 0 ? (
          <Badge style={{ bottom: -2, left: -9, backgroundColor: '#fff' }}>
            <Text style={styles.count}>A{marks.assists > 1 ? marks.assists : ''}</Text>
          </Badge>
        ) : null}
        {colour && rating ? (
          <View style={[styles.rating, { backgroundColor: colour.background }]}>
            <Text style={[styles.ratingText, { color: colour.text }]}>{rating}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={styles.name}>
        {player.number !== null ? `${player.number} ` : ''}
        {name}
      </Text>
    </View>
  );
}

function TeamBar({ lineup }: { lineup: Lineup }) {
  return (
    <View style={styles.bar}>
      <View style={styles.barTeam}>
        <Crest id={lineup.team.id} size={24} />
        <Text numberOfLines={1} style={styles.barName}>
          {lineup.team.name}
        </Text>
      </View>
      {lineup.formation ? (
        <View style={styles.formation}>
          <Text style={styles.formationText}>{lineup.formation}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** One team's half: its rows (keeper at its own end, so the away half is mirrored) and its box. */
function Half({ lineup, marks, ratings, away }: { lineup: Lineup; marks: Map<number, PlayerMarks>; ratings: Record<number, string>; away: boolean }) {
  const rows = groupByRow(lineup.startXI);
  const ordered = away ? [...rows].reverse() : rows;
  return (
    <View>
      {!away && <TeamBar lineup={lineup} />}
      <View style={[styles.box, away ? styles.boxBottom : styles.boxTop]} pointerEvents="none">
        <View style={[styles.sixYard, away ? { marginTop: 56, borderBottomWidth: 0 } : { borderTopWidth: 0 }]} />
      </View>
      <View style={{ minHeight: rows.length * ROW_HEIGHT, justifyContent: 'space-around', paddingVertical: 8 }}>
        {ordered.map((row, i) => (
          <View key={i} style={styles.row}>
            {row.map((p, j) => (
              <PitchPlayer
                key={p.player.id ?? `${p.player.number}-${j}`}
                player={p.player}
                marks={p.player.id ? marks.get(p.player.id) : undefined}
                rating={p.player.id ? ratings[p.player.id] : undefined}
              />
            ))}
          </View>
        ))}
      </View>
      {away && <TeamBar lineup={lineup} />}
    </View>
  );
}

/** Both teams on one green pitch, the home side on top, with who scored, was booked, went off and how they rated. */
export function LineupPitch({ home, away, events, ratings }: { home: Lineup; away: Lineup; events: readonly MatchEvent[]; ratings: Record<number, string> }) {
  const marks = playerMarks(events);
  return (
    <View style={styles.pitch}>
      <Half lineup={home} marks={marks} ratings={ratings} away={false} />
      <View style={styles.halfway}>
        <View style={styles.circle} />
      </View>
      <Half lineup={away} marks={marks} ratings={ratings} away />
    </View>
  );
}

const styles = StyleSheet.create({
  pitch: { backgroundColor: GRASS, borderRadius: 8, overflow: 'hidden' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  barTeam: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  barName: { flexShrink: 1, color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '600' },
  formation: { backgroundColor: '#1f5a35', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  formationText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  box: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  boxTop: { top: 48 },
  boxBottom: { bottom: 48 },
  sixYard: { width: '36%', height: 44, borderWidth: 2, borderColor: LINE },
  row: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8 },
  player: { flex: 1, maxWidth: 80, alignItems: 'center' },
  photoWrap: { width: PHOTO, height: PHOTO },
  photo: { width: PHOTO, height: PHOTO, borderRadius: 10, overflow: 'hidden' },
  fallback: { backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontWeight: '700' },
  badge: { position: 'absolute', minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 9, fontWeight: '800', color: '#18181b' },
  card: { position: 'absolute', top: -4, right: -4, width: 10, height: 14, borderRadius: 2 },
  rating: { position: 'absolute', bottom: -8, alignSelf: 'center', left: 8, right: 8, borderRadius: 999, alignItems: 'center', paddingVertical: 1 },
  ratingText: { fontSize: 10, fontWeight: '800' },
  name: { marginTop: 12, color: '#fff', fontSize: 10, lineHeight: 12, fontWeight: '500', textAlign: 'center' },
  halfway: { height: 2, backgroundColor: LINE, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: LINE },
});
