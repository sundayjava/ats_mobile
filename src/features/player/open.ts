import { router } from 'expo-router';

/** Opens a player's screen. A player the provider gave no id for has nothing to open, so it does nothing. */
export function openPlayer(id: number | null | undefined): void {
  if (!id) return;
  router.push({ pathname: '/player/[id]', params: { id: String(id) } });
}
