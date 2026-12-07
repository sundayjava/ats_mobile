import { lineups, scorerLines, statRows, timeline } from '../detail';
import type { MatchEvent } from '../types';

const HOME = 49;
const ev = (
  team: number,
  elapsed: number,
  type: string,
  detail: string,
  player: string | null,
  assist: string | null = null,
  extra: number | null = null,
  comments: string | null = null,
): MatchEvent => ({
  time: { elapsed, extra },
  team: { id: team, name: team === HOME ? 'Chelsea' : 'Arsenal' },
  player: { id: player ? 1 : null, name: player },
  assist: { id: assist ? 2 : null, name: assist },
  type,
  detail,
  comments,
});

describe('the scorers under the scoreline', () => {
  it('lists goals in match order, whatever order they arrive in, on the side of the team they are filed under', () => {
    const lines = scorerLines(HOME, [ev(42, 70, 'Goal', 'Normal Goal', 'Saka'), ev(HOME, 23, 'Goal', 'Normal Goal', 'Palmer')]);
    expect(lines).toEqual([
      { side: 'home', text: "Palmer 23'" },
      { side: 'away', text: "Saka 70'" },
    ]);
  });

  it('marks penalties and own goals, and shows stoppage time', () => {
    const lines = scorerLines(HOME, [
      ev(HOME, 10, 'Goal', 'Penalty', 'Palmer'),
      ev(HOME, 55, 'Goal', 'Own Goal', 'Gabriel'),
      ev(42, 90, 'Goal', 'Normal Goal', 'Saka', null, 4),
    ]);
    expect(lines.map((l) => l.text)).toEqual(["Palmer 10' (P)", "Gabriel 55' (OG)", "Saka 90+4'"]);
  });

  it('does not count a missed penalty or a shoot-out kick as a goal', () => {
    expect(scorerLines(HOME, [ev(HOME, 10, 'Goal', 'Missed Penalty', 'Palmer'), ev(HOME, 120, 'Goal', 'Penalty', 'X', null, null, 'Penalty Shootout')])).toEqual([]);
  });

  it('includes sendings-off, a second yellow among them, and not ordinary yellows', () => {
    const lines = scorerLines(HOME, [
      ev(HOME, 30, 'Card', 'Yellow Card', 'A'),
      ev(HOME, 60, 'Card', 'Red Card', 'B'),
      ev(42, 70, 'Card', 'Second Yellow card', 'C'),
    ]);
    expect(lines.map((l) => l.text)).toEqual(["🟥 B 60'", "🟥 C 70'"]);
  });

  it('shows just the minute when the provider has not named the scorer yet', () => {
    expect(scorerLines(HOME, [ev(HOME, 10, 'Goal', 'Normal Goal', null)])[0]!.text).toBe("10'");
  });
});

describe('the timeline', () => {
  it('reads a substitution the right way round: the provider\'s "player" goes OFF and its "assist" comes ON', () => {
    const [item] = timeline(HOME, [ev(HOME, 60, 'subst', 'Substitution 1', 'Off Player', 'On Player')]);
    expect(item).toMatchObject({ kind: 'sub', player: 'On Player', other: 'Off Player', side: 'home', minute: "60'" });
  });

  it('puts goals, cards, penalties and VAR in order and drops what it does not know', () => {
    const items = timeline(HOME, [
      ev(42, 80, 'Var', 'Goal cancelled', 'Someone'),
      ev(HOME, 10, 'Goal', 'Normal Goal', 'Palmer', 'Enzo'),
      ev(HOME, 20, 'Card', 'Yellow Card', 'Caicedo'),
      ev(HOME, 30, 'Goal', 'Missed Penalty', 'Palmer'),
      ev(HOME, 40, 'Mystery', 'x', 'Y'),
    ]);
    expect(items.map((i) => i.kind)).toEqual(['goal', 'yellow', 'missedPenalty', 'var']);
    expect(items[0]).toMatchObject({ player: 'Palmer', other: 'Enzo' });
  });

  it('gives every item its own key', () => {
    const items = timeline(HOME, [ev(HOME, 10, 'Goal', 'Normal Goal', 'A'), ev(HOME, 10, 'Goal', 'Normal Goal', 'A')]);
    expect(new Set(items.map((i) => i.key)).size).toBe(2);
  });
});

describe('the statistics', () => {
  const team = (id: number, stats: [string, string | number | null][]) => ({
    team: { id, name: 'T' },
    statistics: stats.map(([type, value]) => ({ type, value })),
  });

  it('pairs both teams, in a fixed order, with labels people read', () => {
    const rows = statRows(
      [team(42, [['Total Shots', 10], ['Ball Possession', '40%']]), team(HOME, [['Ball Possession', '60%'], ['Total Shots', 5]])],
      HOME,
    );
    expect(rows.map((r) => r.label)).toEqual(['Possession (%)', 'Total shots']);
    expect(rows[0]).toMatchObject({ home: '60%', away: '40%' });
    expect(rows[0]!.homeShare).toBeCloseTo(0.6);
    expect(rows[1]!.homeShare).toBeCloseTo(1 / 3);
  });

  it('shows a value one side lacks as 0, and a 0-0 statistic as an even bar', () => {
    const rows = statRows([team(HOME, [['Fouls', 0], ['Corner Kicks', 4]]), team(42, [['Fouls', 0]])], HOME);
    expect(rows.map((r) => r.label)).toEqual(['Corner kicks', 'Fouls']);
    expect(rows[0]).toMatchObject({ home: '4', away: '0', homeShare: 1, awayShare: 0 });
    expect(rows[1]).toMatchObject({ home: '0', away: '0', homeShare: 0, awayShare: 0 });
  });

  it('drops a statistic both sides left empty', () => {
    expect(statRows([team(HOME, [['Fouls', null]]), team(42, [['Fouls', null]])], HOME)).toEqual([]);
  });

  it('keeps a statistic it has no label for, under the provider\'s name, and is empty without both teams', () => {
    expect(statRows([team(HOME, [['Mystery', 1]]), team(42, [['Mystery', 2]])], HOME).map((r) => r.label)).toEqual(['Mystery']);
    expect(statRows([team(HOME, [['Fouls', 1]])], HOME)).toEqual([]);
    expect(statRows([], HOME)).toEqual([]);
  });
});

describe('the line-ups', () => {
  const player = (name: string, number: number) => ({ player: { id: number, name, number, pos: 'M', grid: null } });
  const side = (id: number, name: string) => ({
    team: { id, name },
    formation: '4-3-3',
    coach: { name: 'Coach' },
    startXI: [player('A', 1)],
    substitutes: [player('B', 12)],
  });

  it('lists the home team first whatever order they arrive in', () => {
    const views = lineups([side(42, 'Arsenal'), side(HOME, 'Chelsea')], HOME);
    expect(views.map((v) => v.name)).toEqual(['Chelsea', 'Arsenal']);
    expect(views[0]).toMatchObject({ formation: '4-3-3', coach: 'Coach', starters: [{ name: 'A', number: 1 }], substitutes: [{ name: 'B', number: 12 }] });
  });

  it('is empty when the provider has published none', () => {
    expect(lineups([], HOME)).toEqual([]);
  });
});
