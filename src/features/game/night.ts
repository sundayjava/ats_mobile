import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'ats.game.look';

/** Dark from 7 in the evening until 6 in the morning, by the phone's clock. */
export const isNightHour = (hour: number) => hour >= 19 || hour < 6;

/**
 * Whether the stadium is shown at night. It follows the time of day until the player picks day or night with the button, and
 * then remembers that choice.
 */
export function useNight(): [boolean, () => void] {
  const [night, setNight] = useState(() => isNightHour(new Date().getHours()));

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (alive && (saved === 'day' || saved === 'night')) setNight(saved === 'night');
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const toggle = useCallback(() => {
    setNight((was) => {
      void AsyncStorage.setItem(KEY, was ? 'day' : 'night').catch(() => undefined);
      return !was;
    });
  }, []);

  return [night, toggle];
}
