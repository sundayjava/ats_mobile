import AsyncStorage from '@react-native-async-storage/async-storage';

/** What the game keeps on the phone about one player. (The look and sound choices belong to the phone, not the player, so they stay.) */
export const GAME_KEYS = {
  state: 'ats.game.v2',
  greeted: 'ats.game.greeted',
  predictionsSeen: 'ats.game.predictionsSeen',
} as const;

/** Forgets the player's game on this phone. Called when the account is deleted. */
export async function clearLocalGameData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(GAME_KEYS)).catch(() => undefined);
}
