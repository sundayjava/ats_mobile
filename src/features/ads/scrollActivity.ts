import { useSyncExternalStore } from 'react';

/**
 * Whether a list is being scrolled right now. An ad is a whole web view: creating one in the middle of a
 * scroll is a stall the finger can feel, so ads wait for the list to be still. A list that never reports
 * its scrolling is simply always still, and its ads behave as before.
 */
let scrolling = false;
const listeners = new Set<() => void>();

export function setScrolling(next: boolean) {
  if (next === scrolling) return;
  scrolling = next;
  listeners.forEach((listener) => listener());
}

export const isScrolling = () => scrolling;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useIsScrolling = () => useSyncExternalStore(subscribe, () => scrolling, () => false);

/** The props that make a list report its scrolling: a drag, and the glide after it. */
export const scrollReporting = {
  onScrollBeginDrag: () => setScrolling(true),
  onScrollEndDrag: () => setScrolling(false),
  onMomentumScrollBegin: () => setScrolling(true),
  onMomentumScrollEnd: () => setScrolling(false),
};
