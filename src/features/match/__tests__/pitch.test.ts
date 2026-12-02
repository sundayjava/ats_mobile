import { groupByRow, playerMarks, ratingColour } from '../pitch';
import type { LineupPlayer, MatchEvent } from '../types';

const p = (id: number, grid: string | null): LineupPlayer => ({ player: { id, name: `P${id}`, number: id, pos: null, grid } });
const ev = (type: string, detail: string, player: number | null, assist: number | null = null): MatchEvent => ({
  time: { elapsed: 10, extra: null },
  team: { id: 1, name: 'T' },
  player: { id: player, name: null },
  assist: { id: assist, name: null },
  type,
  detail,
  comments: null,
});

describe('the pitch', () => {
  it('groups the XI by formation row, keeper first, each row left to right', () => {
    const rows = groupByRow([p(9, '3:2'), p(1, '1:1'), p(8, '3:1'), p(5, '2:1')]);
    expect(rows.map((r) => r.map((x) => x.player.id))).toEqual([[1], [5], [8, 9]]);
  });

  it('puts a player with no grid in the keeper row', () => {
    expect(groupByRow([p(1, null)]).map((r) => r.length)).toEqual([1]);
  });

  it('counts goals and assists, but not own goals or missed penalties', () => {
    const m = playerMarks([ev('Goal', 'Normal Goal', 7, 8), ev('Goal', 'Normal Goal', 7), ev('Goal', 'Own Goal', 9), ev('Goal', 'Missed Penalty', 6)]);
    expect(m.get(7)).toMatchObject({ goals: 2, assists: 0 });
    expect(m.get(8)).toMatchObject({ goals: 0, assists: 1 });
    expect(m.get(9)).toBeUndefined();
    expect(m.get(6)).toBeUndefined();
  });

  it('shows a red card over an earlier yellow, and who was taken off', () => {
    const m = playerMarks([ev('Card', 'Yellow Card', 4), ev('Card', 'Red Card', 4), ev('Card', 'Yellow Card', 5), ev('subst', 'Substitution 1', 6, 12)]);
    expect(m.get(4)?.card).toBe('red');
    expect(m.get(5)?.card).toBe('yellow');
    expect(m.get(6)?.subbedOff).toBe("10'");
    expect(m.get(12)).toBeUndefined();
  });

  it('colours ratings green, amber, red at 6.5 and 5', () => {
    expect(ratingColour(7).background).toBe('#15803d');
    expect(ratingColour(6.5).background).toBe('#15803d');
    expect(ratingColour(5).background).toBe('#facc15');
    expect(ratingColour(4.9).background).toBe('#b91c1c');
  });
});
