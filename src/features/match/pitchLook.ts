import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export interface PitchLook {
  key: string;
  label: string;
  /** The pitch's colour. */
  background: string;
}

/** The backgrounds a line-up can have, on the match screen and in the picture that is shared. */
export const PITCH_LOOKS: readonly PitchLook[] = [
  { key: 'grass', label: 'Grass', background: '#45704f' },
  { key: 'night', label: 'Night', background: '#0f172a' },
  { key: 'royal', label: 'Royal', background: '#1e3a8a' },
  { key: 'charcoal', label: 'Charcoal', background: '#27272a' },
  { key: 'claret', label: 'Claret', background: '#7f1d1d' },
];

const KEY = 'ats.lineup-look';

export const lookOf = (key: string | null | undefined): PitchLook => PITCH_LOOKS.find((l) => l.key === key) ?? PITCH_LOOKS[0]!;

/** The chosen background, remembered on the phone. */
export function usePitchLook(): [PitchLook, (key: string) => void] {
  const [key, setKey] = useState<string>(PITCH_LOOKS[0]!.key);
  useEffect(() => {
    void AsyncStorage.getItem(KEY)
      .then((saved) => saved && setKey(lookOf(saved).key))
      .catch(() => undefined);
  }, []);
  const choose = useCallback((next: string) => {
    setKey(next);
    void AsyncStorage.setItem(KEY, next).catch(() => undefined);
  }, []);
  return [lookOf(key), choose];
}
