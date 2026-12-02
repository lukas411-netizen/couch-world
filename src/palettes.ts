// Bob's colour palettes. The full set of 37 comes from bob_palettes.json
// (made alongside the model). The game uses TEN of them as unlockable skins.
import raw from './bob_palettes.json';

export type Finish = 'gloss' | 'satin' | 'matte';
export interface Palette {
  label: string;
  shell: [string, Finish, number, number];
  pod: [string, Finish, number, number] | null;
  joint: [string, number, number];
  accent: string;
  accent2: string;
  wheels: string;
  hub: string;
  col: string;
  cam: string;
  btn: string;
  glow: [string, string, string];
  visor: string;
  bg: string;
}

export const ALL_PALETTES = (raw as any).palettes as Record<string, Palette>;

export interface Skin {
  id: string;          // key into ALL_PALETTES
  name: string;        // name shown in the game
  price: number;       // price in bolts (earned in game)
  usd?: string;        // optional "buy now" price for the store
}

// The ten skins. Emerald is Bob's original look and is free.
// Prices are first guesses and easy to tune.
export const SKINS: Skin[] = [
  { id: 'emerald',   name: 'Emerald',     price: 0 },
  { id: 'sky',       name: 'Sky Blue',    price: 150 },
  { id: 'orange',    name: 'Hot Rod',     price: 300 },
  { id: 'yellow',    name: 'Bumblebee',   price: 450 },
  { id: 'bubblegum', name: 'Bubblegum',   price: 600 },
  { id: 'lagoon',    name: 'Lagoon',      price: 800 },
  { id: 'red',       name: 'Fire Truck',  price: 1000 },
  { id: 'cobalt',    name: 'Cobalt',      price: 1300 },
  { id: 'violet',    name: 'Cosmic',      price: 1700 },
  { id: 'gold',      name: 'Gold Rush',   price: 2500 },
];

// The GLB was saved in the emerald palette, and its materials are named
// mat_<hex>. This maps those hex colours back to the palette role they play.
const e = ALL_PALETTES['emerald'];
export const ROLE_BY_HEX: Record<string, string> = {
  [e.shell[0]]: 'shell',
  [(e.pod ?? e.shell)[0]]: 'pod',
  [e.joint[0]]: 'joint',
  [e.accent]: 'accent',
  [e.wheels]: 'wheels',
  [e.col]: 'col',
  [e.glow[0]]: 'glow',
  '#c8a24a': 'joint',
};
