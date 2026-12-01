import { create } from 'zustand';

/** A competition another screen (the drawer's lists) wants the Tables tab to open on. The tab takes it once, then clears it. */
export const useTableRequest = create<{ requested: number | null; request: (id: number) => void; clear: () => void }>((set) => ({
  requested: null,
  request: (requested) => set({ requested }),
  clear: () => set({ requested: null }),
}));
