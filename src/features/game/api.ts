import { authed } from '@/features/account/api';

/** What the server keeps for a player. Money is whole cents. */
export interface Wallet {
  balanceCents: number;
  earnedCents: number;
  owned: string[];
  /** The last day (YYYY-MM-DD) whose pitch was cleaned and paid for. */
  cleanDay: string | null;
  serverTime: string;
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
