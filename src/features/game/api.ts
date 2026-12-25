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

export interface PredictMatch {
  fixtureId: number;
  leagueId: number;
  leagueName: string | null;
  kickoff: string;
  home: { id: number; name: string };
  away: { id: number; name: string };
  prediction: { home: number; away: number } | null;
}

export interface MyPrediction {
  fixtureId: number;
  leagueName: string | null;
  kickoff: string;
  home: { id: number; name: string };
  away: { id: number; name: string };
  guess: { home: number; away: number };
  status: 'PENDING' | 'SETTLED' | 'VOID';
  outcome: 'EXACT' | 'RESULT' | 'MISS' | null;
  rewardCents: number;
  final: { home: number; away: number } | null;
  settledAt: string | null;
}

export type Period = 'week' | 'all';
export type Scope = 'everyone' | 'country' | 'club';

export interface Board {
  period: Period;
  scope: Scope;
  top: { rank: number; nickname: string; countryCode: string | null; earnedCents: number; you: boolean }[];
  me: { rank: number; earnedCents: number } | null;
}

export const fetchPredictMatches = () => authed<PredictMatch[]>('/game/predict/matches');
export const savePrediction = (fixtureId: number, home: number, away: number) =>
  authed<PredictMatch[]>('/game/predict', { method: 'POST', body: { fixtureId, home, away } });
export const fetchMyPredictions = () => authed<MyPrediction[]>('/game/predict/mine');
export const fetchBoard = (period: Period, scope: Scope) => authed<Board>(`/game/leaderboard?period=${period}&scope=${scope}`);

export interface QuizState {
  day: string;
  total: number;
  correctRewardCents: number;
  perfectBonusCents: number;
  /** Text and options only: the server never says which is right until it is answered. */
  questions: { id: number; text: string; options: string[] }[];
  answered: { choice: number; right: number }[];
  done: boolean;
  correct: number;
  rewardCents: number;
}

export const fetchQuiz = () => authed<QuizState>('/game/quiz');
export const answerQuiz = (question: number, choice: number) => authed<QuizState>('/game/quiz/answer', { method: 'POST', body: { question, choice } });

export interface AdStatus {
  watched: number;
  max: number;
  rewardCents: number;
}

export const fetchAdStatus = () => authed<AdStatus>('/game/ads');
/** Before an ad: a ticket whose id travels with the ad, so Google can tell the server which watching it is confirming. */
export const startAd = () => authed<AdStatus & { ticketId: string }>('/game/ads/start', { method: 'POST' });
export const fetchAdTicket = (id: string) => authed<{ status: 'PENDING' | 'PAID' | 'REFUSED'; rewardCents: number }>(`/game/ads/ticket/${id}`);
