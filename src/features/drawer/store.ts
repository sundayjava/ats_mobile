import { create } from 'zustand';

/** Whether the side drawer is open. Any screen's menu button opens it; choosing something in it closes it. */
export const useDrawer = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
