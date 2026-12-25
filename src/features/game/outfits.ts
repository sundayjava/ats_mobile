import { type Piece, type PieceGroup, PIECES } from './art/layers.generated';

/** The shop's categories: the stadium's five, and the referee's wardrobe. */
export type ShopGroup = PieceGroup | 'Referee';
export type ShopPiece = Omit<Piece, 'group'> & { group: ShopGroup };

export interface Outfit {
  id: string;
  name: string;
  /** In dollars, like the stadium pieces. */
  cost: number;
  needs: string[];
  shirt: string;
  collar: string;
}

/** What the referee wears until something else is bought. Free, so it is never in the shop. */
export const FREE_OUTFIT: Outfit = { id: 'classic', name: 'Classic black', cost: 0, needs: [], shirt: '#1d2127', collar: '#ffd21f' };

/** Kits for sale. The server keeps the same prices (football-api/src/game/catalog.ts): change both together. */
export const OUTFITS: Outfit[] = [
  { id: 'ref_red', name: 'Red kit', cost: 60, needs: [], shirt: '#b3261e', collar: '#ffffff' },
  { id: 'ref_blue', name: 'Blue kit', cost: 60, needs: [], shirt: '#1d4ed8', collar: '#ffffff' },
  { id: 'ref_green', name: 'Green kit', cost: 60, needs: [], shirt: '#15803d', collar: '#facc15' },
  { id: 'ref_pink', name: 'Pink kit', cost: 80, needs: [], shirt: '#db2777', collar: '#ffffff' },
  { id: 'ref_orange', name: 'Neon orange kit', cost: 100, needs: [], shirt: '#f97316', collar: '#111111' },
  { id: 'ref_white', name: 'Legend kit', cost: 150, needs: [], shirt: '#f4f4f5', collar: '#111111' },
  { id: 'ref_gold', name: 'Gold cup kit', cost: 250, needs: ['ref_white'], shirt: '#d4a017', collar: '#111111' },
];

export const outfitById = (id: string | null | undefined): Outfit => OUTFITS.find((o) => o.id === id) ?? FREE_OUTFIT;

/** The outfits as shop pieces, so they are bought, priced and checked exactly as the stadium is. */
export const OUTFIT_PIECES: ShopPiece[] = OUTFITS.map((o) => ({ id: o.id, name: o.name, group: 'Referee', needs: o.needs, cost: o.cost }));

/** Everything the shop sells. */
export const CATALOG: ShopPiece[] = [...PIECES, ...OUTFIT_PIECES];
