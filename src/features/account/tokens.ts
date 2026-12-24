import * as SecureStore from 'expo-secure-store';

/** The game account's two tokens, kept in the phone's secure storage (not in the plain storage the clubs use). */
const ACCESS = 'ats.account.access';
const REFRESH = 'ats.account.refresh';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export async function readTokens(): Promise<Tokens | null> {
  try {
    const [accessToken, refreshToken] = await Promise.all([SecureStore.getItemAsync(ACCESS), SecureStore.getItemAsync(REFRESH)]);
    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  } catch {
    return null;
  }
}

export async function saveTokens(tokens: Tokens): Promise<void> {
  await Promise.all([SecureStore.setItemAsync(ACCESS, tokens.accessToken), SecureStore.setItemAsync(REFRESH, tokens.refreshToken)]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([SecureStore.deleteItemAsync(ACCESS), SecureStore.deleteItemAsync(REFRESH)]).catch(() => undefined);
}
