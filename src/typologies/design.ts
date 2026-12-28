import * as THREE from 'three';
import type { Builder, Look } from '../architecture/mesh';
import { HUE } from '../quarter/fittings';

/** All that decides of a building. Two equal designs are the same building, to the last tile. */
export interface Design {
  type: string;
  seed: number;
  floors: number;
  /** m along the street. */
  width: number;
  /** 0 bare walls .. 1 all that somebody has hung, mended and carried there. */
  rich: number;
  matter: Matter;
  dress: string;
  /** 0 coated last spring .. 1 one wall in three has lost its coat. */
  wear: number;
  /** 0 .. 1 what the Porte-Greffe holds of it. */
  corruption: number;
  /** Somebody lives there. Otherwise it is as the water left it. */
  alive: boolean;
}

export const MATTERS = { adobe: 'Adobe', lime: 'Chaux', stone: 'Pierre', brick: 'Brique', wood: 'Planches', tin: 'Tôle' } as const;
export type Matter = keyof typeof MATTERS;

/** The five paints of a front (docs/aventure/v17/bible.md, § 3): walls 60 %, foot and frame 25 %, roof 10 %, bright 5 %. */
export interface Dress { name: string; walls: readonly number[]; foot: number; wood: number; roof: number; door: number; bright: number; cloth: readonly [number, number] }
export const DRESSES: Record<string, Dress> = {
  petals: { name: 'Pétales', walls: [HUE.olive, HUE.apricot, HUE.rose, HUE.cream], foot: HUE.foot, wood: HUE.wood, roof: HUE.tile, door: HUE.door, bright: HUE.red, cloth: [HUE.red, HUE.ivory] },
  pistil: { name: 'Pistil', walls: [HUE.pale, 0xd9c29a], foot: HUE.foot, wood: HUE.dark, roof: HUE.copper, door: HUE.slate, bright: HUE.brass, cloth: [HUE.slate, HUE.ivory] },
  belt: { name: 'Ceinture', walls: [HUE.gold, 0xcf9f68], foot: 0x8a5a3e, wood: HUE.dark, roof: HUE.tile, door: 0x46548c, bright: 0x2f7fb5, cloth: [0x46548c, HUE.ivory] },
  gardens: { name: 'Jardinières', walls: [HUE.chalk, 0xe9ddc2], foot: HUE.earth, wood: HUE.green, roof: 0xc9683f, door: HUE.green, bright: HUE.chevron, cloth: [HUE.green, HUE.ivory] },
  under: { name: 'Dessous', walls: [0xcf9a78, 0xb98a68], foot: 0x7a4c3a, wood: HUE.grey, roof: 0xa5503f, door: 0x3b4a9a, bright: HUE.chevron, cloth: [0x8f5a48, 0xcdb98f] },
  edge: { name: 'Confins', walls: [0xcf9a66, 0xc48b5c], foot: 0x6f6058, wood: 0x8a6a4a, roof: 0xb9b0ad, door: 0x9c3f30, bright: 0xe8d6bd, cloth: [0x9c3f30, 0xe8d6bd] },
  cliff: { name: 'Balcons', walls: [0xe3c08c, 0xefc9ae], foot: 0xb5533a, wood: 0x6b4a34, roof: 0x5a9c86, door: 0x46548c, bright: 0xc9b84e, cloth: [0x6f9b63, HUE.ivory] },
  harbour: { name: 'Port-à-Sec', walls: [0xd3bfc2, 0xe6cf8f], foot: 0x7b4a2e, wood: 0x4b3a33, roof: 0x7c2b2c, door: 0x7fa9b5, bright: 0xb9782c, cloth: [0x8f3026, 0xe6dccb] },
};

/** Eleven summers without anybody to paint: the sun takes the colour, the dust gives its own. */
const DUST = new THREE.Color(0xc4ab8a);
export function bleached(color: number, by = 0.4): number { const c = new THREE.Color(color), grey = (c.r + c.g + c.b) / 3; return c.lerp(new THREE.Color(grey, grey, grey), by * 0.7).lerp(DUST, by * 0.6).getHex(); }
const faded = ({ name, walls, foot, wood, roof, door, bright, cloth }: Dress): Dress => ({ name, walls: walls.map((c) => bleached(c, 0.35)), foot: bleached(foot, 0.35), wood: bleached(wood, 0.45), roof: bleached(roof, 0.3), door: bleached(door, 0.45), bright: bleached(bright, 0.45), cloth: [bleached(cloth[0], 0.6), bleached(cloth[1], 0.5)] });

export interface Typology {
  name: string;
  floors: readonly [least: number, most: number];
  width: readonly [least: number, most: number];
  /** m behind the front, at most. */
  deep: number;
  /** What it can be built of, its own first. */
  matters: readonly Matter[];
  /** Its own first. */
  dresses: readonly string[];
  /** Names of its plans: not one front dressed three ways, but as many ways of building it. The seed picks one, unless it is asked. */
  plans: readonly string[];
  draw(b: Builder, own: Own): void;
}

/** A design ready to be drawn: its paints, its looks, and what depends on who lives there. */
export class Own {
  dress: Dress;
  /** Which of the `plans`. */
  readonly plan: number;
  wall: Look;
  foot: Look;
  readonly inside: Look;
  readonly wood: Look;
  constructor(readonly design: Design, plans: number) {
    const { seed, matter, wear } = design, dress = (this.dress = design.alive ? DRESSES[design.dress] ?? DRESSES.petals : faded(DRESSES[design.dress] ?? DRESSES.petals));
    this.plan = plans ? ((seed % plans) + plans) % plans : 0;
    // The turn of the plan is taken out of the dice first: two neighbours of a comparison differ by their plan and by their paint.
    const color = dress.walls[(Math.floor(seed / Math.max(1, plans)) + seed) % dress.walls.length], kinds = { adobe: 'plaster', lime: 'plaster', stone: 'stone', brick: 'brick', wood: 'wood', tin: 'metal' } as const;
    const tones: Partial<Record<Matter, number>> = { lime: HUE.chalk, brick: 0xb4663f, wood: HUE.grey, tin: 0xa39a92 };
    this.wall = { color: tones[matter] ?? color, kind: kinds[matter], wear: 0.05 + wear * 0.25 };
    this.foot = { color: dress.foot, wear: 0.1 + wear * 0.2 };
    this.inside = { color: 0xb98a5c, wear: 0.2 };
    this.wood = { color: dress.wood, kind: 'wood', wear: 0.1 + wear * 0.2 };
  }
  /** Some of its paints, chosen by its owner. */
  repaint(over: Partial<Dress>, wall = this.wall.color): void { this.dress = { ...this.dress, ...over }; this.wall = { ...this.wall, color: wall }; this.foot = { ...this.foot, color: this.dress.foot }; }
  get alive(): boolean { return this.design.alive; }
  /** One or the other, each with its own dice: what stands beside does not move when somebody comes home. */
  lived(b: Builder, home: () => void, left: () => void = () => {}): void { b.apart(this.alive ? home : left); }
  /** Only from that richness on (0..1). */
  extra(b: Builder, from: number, draw: () => void): void { if (this.design.rich >= from) b.apart(draw); else b.random(); }
  /** How many of `most`, as richness goes. */
  some(most: number, least = 0): number { return Math.round(least + (most - least) * this.design.rich); }
}

/** The typologies: src/typologies/types/<id>.ts, which exports TYPE. */
const FOUND = import.meta.glob<{ TYPE?: Typology }>('./types/*.ts', { eager: true });
export const TYPES: Readonly<Record<string, Typology>> = Object.fromEntries(Object.entries(FOUND).flatMap(([file, { TYPE }]) => (TYPE ? [[file.slice(8, -3), TYPE] as const] : [])));

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** Any wish to a design its typology can build. */
export function settle(wish: Partial<Design> & { type: string }): Design {
  const type = wish.type in TYPES ? wish.type : Object.keys(TYPES)[0], own = TYPES[type], { matters, dresses } = own;
  return {
    type, seed: Math.max(0, Math.round(wish.seed ?? 0)), floors: clamp(Math.round(wish.floors ?? own.floors[0]), own.floors), width: clamp(wish.width ?? (own.width[0] + own.width[1]) / 2, own.width),
    rich: clamp(wish.rich ?? 0.7, [0, 1]), wear: clamp(wish.wear ?? 0.3, [0, 1]), corruption: clamp(wish.corruption ?? 0, [0, 1]), alive: wish.alive ?? true,
    matter: wish.matter && matters.includes(wish.matter) ? wish.matter : matters[0], dress: wish.dress && wish.dress in DRESSES ? wish.dress : dresses[0],
  };
}
