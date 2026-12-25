import { clearLocalGameData, GAME_KEYS } from '../local-data';

const removed: string[][] = [];
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    multiRemove: jest.fn((keys: string[]) => {
      removed.push(keys);
      return Promise.resolve();
    }),
  },
}));

describe('clearLocalGameData', () => {
  it('removes everything the game keeps about the player, and nothing else', async () => {
    await clearLocalGameData();
    expect(removed[0]).toEqual(Object.values(GAME_KEYS));
    expect(removed[0]).not.toContain('ats.game.look');
  });
});
