import { byMinute, isGoal, isMissedPenalty, isOwnGoal, isPenalty, isSecondYellow, isSendingOff, minuteLabel } from './detail';
import type { Lineup, MatchEvent, Score } from './types';

/**
 * The Summary tab as the website tells it: a commentary feed, newest first, with a card for each goal,
 * VAR review, card, substitution and missed penalty, and kick-off, half-time and full-time between them.
 * Every sentence is built from the event's own fields; nothing is invented. Same rules as the site's
 * `buildFeed`: a missed penalty arrives as a goal and moves no score, an own goal is filed under the team
 * it benefits, a second yellow is a sending-off, and the half-time and full-time markers come from the
 * real scores (the events have none).
 */
interface Team {
  id: number;
  name: string;
}

export interface PlayerRef {
  id: number | null;
  name: string;
  /** "Midfielder #8", from the line-ups when they are known. */
  role: string | null;
}

export type FeedItem =
  | { kind: 'marker'; key: string; label: 'Kick-off' | 'Half-time' | 'Full-time'; score: string | null }
  | { kind: 'goal'; key: string; minute: string; team: Team; player: PlayerRef; variant: 'Own goal' | 'Penalty goal' | null; score: string; sentence: string }
  | { kind: 'missedPenalty'; key: string; minute: string; team: Team; player: PlayerRef; sentence: string }
  | { kind: 'card'; key: string; minute: string; team: Team; player: PlayerRef; card: 'yellow' | 'red' | 'secondYellow'; sentence: string }
  | { kind: 'sub'; key: string; minute: string; team: Team; on: PlayerRef; off: PlayerRef; sentence: string }
  | { kind: 'var'; key: string; minute: string; team: Team; title: string; sentence: string };

const POSITION: Record<string, string> = { G: 'Goalkeeper', D: 'Defender', M: 'Midfielder', F: 'Forward' };

/** Each player's position and shirt number, by id, from both line-ups. */
function rolesById(lineups: readonly Lineup[]): Map<number, string> {
  const roles = new Map<number, string>();
  for (const lineup of lineups) {
    for (const { player } of [...(lineup.startXI ?? []), ...(lineup.substitutes ?? [])]) {
      const parts = [player.pos ? POSITION[player.pos] : null, player.number !== null ? `#${player.number}` : null].filter(Boolean);
      if (player.id !== null && parts.length > 0) roles.set(player.id, parts.join(' '));
    }
  }
  return roles;
}

const scoreText = (home: number, away: number) => `${home} - ${away}`;

function goalSentence(e: MatchEvent, scorer: Team, before: { home: number; away: number }, after: { home: number; away: number }, side: 'home' | 'away'): string {
  const mine = side === 'home' ? after.home : after.away;
  const theirs = side === 'home' ? after.away : after.home;
  const score = scoreText(after.home, after.away);
  const name = e.player.name?.trim();
  const opening = before.home + before.away === 0;

  const state = opening
    ? `${scorer.name} take the lead, ${score}`
    : mine > theirs
      ? `${scorer.name} now lead ${score}`
      : mine < theirs
        ? `${scorer.name} now trail${theirs - mine <= 2 ? ' just' : ''} ${score}`
        : `${scorer.name} pull level at ${score}`;

  // The scorer is sometimes not named yet: the sentence then just leaves them out.
  const cause = isOwnGoal(e)
    ? `after an own goal${name ? ` from ${name}` : ''}`
    : isPenalty(e)
      ? `thanks to a penalty${name ? ` from ${name}` : ''}`
      : name
        ? `thanks to a goal from ${name}`
        : '';
  const assist = e.assist.name ? ` Assisted by ${e.assist.name}.` : '';
  return `Goal! ${state}${cause ? ` ${cause}` : ''}.${assist}`;
}

export function buildFeed(
  homeId: number,
  events: readonly MatchEvent[],
  lineups: readonly Lineup[],
  score: { halftime?: Score; fulltime?: Score } | undefined,
): FeedItem[] {
  const roles = rolesById(lineups);
  const ref = (p: { id: number | null; name: string | null }): PlayerRef => ({
    id: p.id,
    name: p.name?.trim() ?? '',
    role: p.id !== null ? (roles.get(p.id) ?? null) : null,
  });

  const items: FeedItem[] = [{ kind: 'marker', key: 'kickoff', label: 'Kick-off', score: null }];
  const running = { home: 0, away: 0 };
  let halftimeAdded = false;

  const addHalftime = () => {
    const ht = score?.halftime;
    if (halftimeAdded || !ht || ht.home === null) return;
    items.push({ kind: 'marker', key: 'half', label: 'Half-time', score: scoreText(ht.home, ht.away ?? 0) });
    halftimeAdded = true;
  };

  [...events].sort(byMinute).forEach((e, i) => {
    if ((e.time.elapsed ?? 0) > 45) addHalftime();

    const minute = minuteLabel(e);
    const team = e.team;
    const player = ref(e.player);
    const who = player.name ? `${player.name} (${team.name})` : `A ${team.name} player`;
    const key = `${i}-${e.time.elapsed}-${e.type}-${e.player.id ?? ''}`;

    if (isMissedPenalty(e)) {
      items.push({ kind: 'missedPenalty', key, minute, team, player, sentence: `Penalty missed! ${who} fails to score from the spot.` });
    } else if (isGoal(e)) {
      const side = team.id === homeId ? 'home' : 'away';
      const before = { ...running };
      running[side] += 1;
      items.push({
        kind: 'goal',
        key,
        minute,
        team,
        player,
        variant: isOwnGoal(e) ? 'Own goal' : isPenalty(e) ? 'Penalty goal' : null,
        score: scoreText(running.home, running.away),
        sentence: goalSentence(e, team, before, { ...running }, side),
      });
    } else if (e.type === 'Card') {
      const card = isSecondYellow(e) ? 'secondYellow' : isSendingOff(e) ? 'red' : 'yellow';
      items.push({
        kind: 'card',
        key,
        minute,
        team,
        player,
        card,
        sentence:
          card === 'red'
            ? `${who} has been shown a straight red card.`
            : card === 'secondYellow'
              ? `${who} is sent off after a second yellow card.`
              : `${who} has been shown a yellow card.`,
      });
    } else if (e.type === 'subst') {
      // In the data the player is the one leaving the pitch and the assist the one coming on.
      const on = ref(e.assist);
      const off = ref(e.player);
      items.push({ kind: 'sub', key, minute, team, on, off, sentence: `${on.name || 'A substitute'} replaces ${off.name || 'a player'} for ${team.name}.` });
    } else if (e.type === 'Var') {
      // A check can come with no outcome stated: it is still shown, just without one.
      const outcome = e.detail?.trim() ?? '';
      items.push({
        kind: 'var',
        key,
        minute,
        team,
        title: outcome || 'VAR check',
        sentence: outcome ? `VAR review complete: ${outcome} (${team.name}).` : `VAR checked a decision (${team.name}).`,
      });
    }
  });

  addHalftime();

  const ft = score?.fulltime;
  if (ft && ft.home !== null) items.push({ kind: 'marker', key: 'full', label: 'Full-time', score: scoreText(ft.home, ft.away ?? 0) });

  return items.reverse();
}
