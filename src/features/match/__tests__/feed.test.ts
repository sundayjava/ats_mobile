import { nameEvents, scorerLines } from '../detail';
import { buildFeed } from '../feed';
import type { MatchEvent } from '../types';

const HOME = 1;
const ev = (over: Partial<MatchEvent> & Pick<MatchEvent, 'type' | 'detail'>, elapsed: number, team = HOME): MatchEvent => ({
  time: { elapsed, extra: null },
  team: { id: team, name: team === HOME ? 'Home' : 'Away' },
  player: { id: 10, name: 'Ann' },
  assist: { id: null, name: null },
  comments: null,
  ...over,
});

describe('the summary feed', () => {
  it('runs newest first, with kick-off at the bottom and half-time and full-time from the real scores', () => {
    const feed = buildFeed(HOME, [ev({ type: 'Goal', detail: 'Normal Goal' }, 10), ev({ type: 'Goal', detail: 'Normal Goal' }, 60, 2)], [], {
      halftime: { home: 1, away: 0 },
      fulltime: { home: 1, away: 1 },
    });
    expect(feed.map((i) => (i.kind === 'marker' ? i.label : i.kind))).toEqual(['Full-time', 'goal', 'Half-time', 'goal', 'Kick-off']);
    expect(feed[0]).toMatchObject({ score: '1 - 1' });
  });

  it('tracks the score after each goal, and files an own goal under the team it benefits', () => {
    const feed = buildFeed(HOME, [ev({ type: 'Goal', detail: 'Normal Goal' }, 10), ev({ type: 'Goal', detail: 'Own Goal' }, 20, 2)], [], undefined);
    const goals = feed.filter((i) => i.kind === 'goal');
    expect(goals.map((g) => g.kind === 'goal' && g.score)).toEqual(['1 - 1', '1 - 0']);
  });

  it('does not move the score for a missed penalty', () => {
    const feed = buildFeed(HOME, [ev({ type: 'Goal', detail: 'Missed Penalty' }, 10), ev({ type: 'Goal', detail: 'Normal Goal' }, 20)], [], undefined);
    expect(feed.find((i) => i.kind === 'missedPenalty')).toBeDefined();
    expect(feed.find((i) => i.kind === 'goal')).toMatchObject({ score: '1 - 0' });
  });

  it('words the opening goal and a comeback', () => {
    const feed = buildFeed(
      HOME,
      [ev({ type: 'Goal', detail: 'Normal Goal', assist: { id: 11, name: 'Bo' } }, 10), ev({ type: 'Goal', detail: 'Normal Goal' }, 20, 2)],
      [],
      undefined,
    );
    const sentences = feed.filter((i) => i.kind === 'goal').map((g) => (g.kind === 'goal' ? g.sentence : ''));
    expect(sentences[1]).toBe('Goal! Home take the lead, 1 - 0 thanks to a goal from Ann. Assisted by Bo.');
    expect(sentences[0]).toBe('Goal! Away pull level at 1 - 1 thanks to a goal from Ann.');
  });

  it('tells a second yellow from a straight red, and reads a substitution the right way round', () => {
    const feed = buildFeed(
      HOME,
      [
        ev({ type: 'Card', detail: 'Second Yellow card' }, 30),
        ev({ type: 'Card', detail: 'Red Card' }, 31),
        ev({ type: 'subst', detail: 'Substitution 1', player: { id: 5, name: 'Off' }, assist: { id: 6, name: 'On' } }, 60),
      ],
      [],
      undefined,
    );
    expect(feed.filter((i) => i.kind === 'card').map((c) => c.kind === 'card' && c.card)).toEqual(['red', 'secondYellow']);
    expect(feed.find((i) => i.kind === 'sub')).toMatchObject({ on: { name: 'On' }, off: { name: 'Off' }, sentence: 'On replaces Off for Home.' });
  });

  it('adds a half-time marker only when the score is known, and none for a match in progress', () => {
    expect(buildFeed(HOME, [], [], undefined).map((i) => i.kind === 'marker' && i.label)).toEqual(['Kick-off']);
  });

  it('words a goal and a card without a name when the provider has not named the player', () => {
    const feed = buildFeed(
      HOME,
      [ev({ type: 'Goal', detail: 'Normal Goal', player: { id: null, name: null } }, 10), ev({ type: 'Card', detail: 'Yellow Card', player: { id: null, name: null } }, 20, 2)],
      [],
      undefined,
    );
    const texts = feed.map((i) => ('sentence' in i ? i.sentence : ''));
    expect(texts).toContain('A Away player has been shown a yellow card.');
    expect(texts).toContain('Goal! Home take the lead, 1 - 0.');
    expect(JSON.stringify(feed)).not.toContain('Unknown');
  });
});

describe('naming events from the line-ups', () => {
  const lineup = (id: number, name: string) => ({
    team: { id: HOME, name: 'Home' },
    formation: null,
    coach: null,
    startXI: [{ player: { id, name, number: 9, pos: 'F', grid: null } }],
    substitutes: [],
  });

  it('fills a missing name from the squad by id, and leaves a player with no id or no squad entry empty', () => {
    const named = nameEvents(
      [ev({ type: 'Goal', detail: 'Normal Goal', player: { id: 10, name: null } }, 5), ev({ type: 'Goal', detail: 'Normal Goal', player: { id: 99, name: null } }, 6), ev({ type: 'Goal', detail: 'Normal Goal', player: { id: null, name: null } }, 7)],
      [lineup(10, 'Ann Striker')],
    );
    expect(named.map((e) => e.player.name)).toEqual(['Ann Striker', null, null]);
  });

  it('shows just the minute under the score for an unnamed scorer', () => {
    const lines = scorerLines(HOME, [ev({ type: 'Goal', detail: 'Normal Goal', player: { id: null, name: null } }, 5)]);
    expect(lines).toEqual([{ side: 'home', text: "5'" }]);
  });

  it('draws a VAR check the provider gave no outcome for, instead of failing (Atlético v Betis closed the app)', () => {
    const feed = buildFeed(HOME, [ev({ type: 'Var', detail: null }, 81), ev({ type: 'Var', detail: 'Goal confirmed' }, 82)], [], undefined);
    const vars = feed.filter((i) => i.kind === 'var');
    expect(vars).toHaveLength(2);
    expect(vars.every((i) => i.kind === 'var' && i.title.length > 0 && !i.sentence.includes('null'))).toBe(true);
    expect(vars.map((i) => (i.kind === 'var' ? i.title : '')).sort()).toEqual(['Goal confirmed', 'VAR check']);
  });
});
