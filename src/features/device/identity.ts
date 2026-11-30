import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Who this install is, without an account.
 *
 * A random id and a random secret are made once and kept in the phone's secure
 * storage. The backend stores only the secret's hash, and only a caller who
 * presents the secret can change this device's settings, so knowing the id is
 * not enough to redirect someone's notifications.
 */
const ID_KEY = 'ats.device.id';
const SECRET_KEY = 'ats.device.secret';

export const isInstallId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const isSecret = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value);

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export interface Identity {
  installId: string;
  secret: string;
}

let cached: Promise<Identity> | null = null;

export function getIdentity(): Promise<Identity> {
  cached ??= (async () => {
    const [id, secret] = await Promise.all([
      SecureStore.getItemAsync(ID_KEY).catch(() => null),
      SecureStore.getItemAsync(SECRET_KEY).catch(() => null),
    ]);
    if (isInstallId(id) && isSecret(secret)) return { installId: id, secret };

    const made = { installId: Crypto.randomUUID(), secret: toHex(Crypto.getRandomBytes(32)) };
    await Promise.all([SecureStore.setItemAsync(ID_KEY, made.installId), SecureStore.setItemAsync(SECRET_KEY, made.secret)]);
    return made;
  })().catch((error) => {
    cached = null;
    throw error;
  });
  return cached;
}
