import Constants from 'expo-constants';

interface Extra {
  variant?: string;
  apiUrl?: string;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

/** Where the app talks to the AllTimeScores backend. Never the provider's API directly. */
export const API_URL = (extra.apiUrl ?? 'http://10.0.2.2:4000/api/v1').replace(/\/$/, '');

export const IS_PRODUCTION = extra.variant === 'production';
