import { authed } from '@/features/account/api';

/** What the server keeps for a player. Money is whole cents. */
export interface Wallet {
  balanceCents: number;
  earnedCents: number;
  owned: string[];
  /** The last day (YYYY-MM-DD) whose pitch was cleaned and paid for. */
  cleanDay: string | null;
  /** A red card sends the player off for the rest of this day. */
  lockedDay: string | null;
  /** Fines still to pay. Until they are paid, nothing can be bought or earned. */
  fines: Fine[];
  /** The team the player supports: its cards and penalties cost them fines. */
  favourite: { teamId: number; teamName: string; since: string | null } | null;
  serverTime: string;
}

export interface Fine {
  id: string;
  card: 'YELLOW' | 'RED' | 'PENALTY';
  player: string | null;
  minute: number | null;
  teamName: string;
  amountCents: number;
}

export interface Round {
  day: string;
  alreadyCleaned: boolean;
  startedAt: string | null;
}

export const fetchWallet = () => authed<Wallet>('/game/wallet');

export const startRound = (day: string) => authed<Round>('/game/clean/start', { method: 'POST', body: { day } });

export const completeRound = (day: string) => authed<Wallet & { rewardCents: number }>('/game/clean/complete', { method: 'POST', body: { day } });

export const buyPiece = (pieceId: string) => authed<Wallet>('/game/shop/buy', { method: 'POST', body: { pieceId } });

/** Testing only: the server refuses anyone who is not on its list of testers. */
export const grantTestCents = (cents: number) => authed<Wallet>('/game/test/grant', { method: 'POST', body: { cents } });
export const resetTestWallet = () => authed<Wallet>('/game/test/reset', { method: 'POST' });

export const setFavouriteTeam = (teamId: number, teamName: string) => authed<Wallet>('/game/favourite', { method: 'PUT', body: { teamId, teamName } });
export const payFineOnServer = (id: string, day: string) => authed<Wallet>(`/game/fines/${id}/pay`, { method: 'POST', body: { day } });
export const testFine = (kind: Fine['card']) => authed<Wallet>('/game/test/fine', { method: 'POST', body: { kind } });
