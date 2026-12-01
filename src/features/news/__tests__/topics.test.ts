import { mentions, TOPICS, topicsOf } from '../topics';

const story = (title: string, tags: string[] = []) => ({ title, tags });

describe('finding a subject in a title', () => {
  it('matches whole words and phrases, in any case', () => {
    expect(mentions('Arsenal lead the Premier League table', 'premier league')).toBe(true);
    expect(mentions('PREMIER LEAGUE: Arsenal', 'premier league')).toBe(true);
    expect(mentions('Why Serie A is back', 'serie a')).toBe(true);
    expect(mentions('Süper Lig title race', 'süper lig')).toBe(true);
  });

  it('does not match inside another word', () => {
    expect(mentions('The people want change', 'epl')).toBe(false);
    expect(mentions('Series A funding round', 'serie a')).toBe(false);
    expect(mentions('Transfers rumours', 'transfer')).toBe(false); // "transfers" is its own alias
    expect(mentions('Arsenal and the UCLA team', 'ucl')).toBe(false);
  });

  it('finds a later occurrence when an earlier one is inside a word', () => {
    expect(mentions('people love the EPL', 'epl')).toBe(true);
  });
});

describe('what a story is about', () => {
  it('reads the title', () => {
    expect(topicsOf(story('Arsenal Premier League title chase looks risky')).map((t) => t.id)).toEqual(['premier-league']);
    expect(topicsOf(story('Real Madrid win in La Liga and the Champions League')).map((t) => t.id)).toEqual(['la-liga', 'champions-league']);
  });

  it('reads the editor\'s tags, because a title often does not name the competition', () => {
    expect(topicsOf(story('Arsenal title chase', ['Premier League', 'Arsenal'])).map((t) => t.id)).toEqual(['premier-league']);
  });

  it('ignores a long tag that merely contains a competition name', () => {
    expect(topicsOf(story('Match preview', ['Arsenal v Chelsea Premier League matchday preview and predictions'])).map((t) => t.id)).toEqual([]);
  });

  it('is about nothing when it names nothing', () => {
    expect(topicsOf(story('A quiet day at the training ground'))).toEqual([]);
    expect(topicsOf({ title: 'x', tags: undefined as never })).toEqual([]);
  });

  it('lists each subject once, with a name to show', () => {
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(t.label.length).toBeGreaterThan(0);
      expect(t.aliases.length).toBeGreaterThan(0);
      for (const alias of t.aliases) expect(alias).toBe(alias.toLowerCase());
    }
  });
});
