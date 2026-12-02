import { isGoal, isSendingOff, minuteLabel } from './detail';
import type { LineupPlayer, MatchEvent } from './types';

/** "3:2" is the third row from the keeper, second from the left; no grid means the keeper's spot. */
function gridPosition(p: LineupPlayer): { row: number; col: number } {
  const [row, col] = (p.player.grid ?? '1:1').split(':').map(Number);
  return { row: row || 1, col: col || 1 };
}

/** The starting XI by formation row (row 1 is the goalkeeper), each row left to right. */
export function groupByRow(startXI: readonly LineupPlayer[]): LineupPlayer[][] {
  const rows = new Map<number, LineupPlayer[]>();
  for (const p of startXI) {
    const { row } = gridPosition(p);
    rows.set(row, [...(rows.get(row) ?? []), p]);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, players]) => players.sort((a, b) => gridPosition(a).col - gridPosition(b).col));
}

export interface PlayerMarks {
  goals: number;
  assists: number;
  card: 'yellow' | 'red' | null;
  /** The minute of the substitution that took the player off, if any. */
  subbedOff: string | null;
}

/**
 * What happened to each player, by id: the badges on the pitch. Missed penalties and own
 * goals earn no goal; a sending-off shows as red and replaces an earlier yellow.
 */
export function playerMarks(events: readonly MatchEvent[]): Map<number, PlayerMarks> {
  const marks = new Map<number, PlayerMarks>();
  const of = (id: number) => {
    let m = marks.get(id);
    if (!m) marks.set(id, (m = { goals: 0, assists: 0, card: null, subbedOff: null }));
    return m;
  };

  for (const e of events) {
    const id = e.player.id;
    if (isGoal(e) && !(e.detail ?? '').toLowerCase().includes('own goal')) {
      if (id !== null) of(id).goals += 1;
      if (e.assist.id !== null) of(e.assist.id).assists += 1;
    } else if (e.type === 'Card' && id !== null) {
      const m = of(id);
      if (isSendingOff(e)) m.card = 'red';
      else if (m.card === null) m.card = 'yellow';
    } else if (e.type === 'subst' && id !== null) {
      // In the data the player is the one leaving the pitch.
      of(id).subbedOff = minuteLabel(e);
    }
  }
  return marks;
}

/** Green from 6.5, amber from 5, red below: the website's bands. */
export function ratingColour(rating: number): { background: string; text: string } {
  if (rating >= 6.5) return { background: '#15803d', text: '#fff' };
  if (rating >= 5) return { background: '#facc15', text: '#18181b' };
  return { background: '#b91c1c', text: '#fff' };
}
