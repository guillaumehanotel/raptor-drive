import { fbm, lerp, perlin, smoothstep } from '../noise';
import type { Place } from '../worldgen';
import { type Limit, type RealmConfig, SIDES } from './config';

/** m inside the line where each limit begins to show. Beyond the line, nobody goes. */
export const REACH: Record<Limit, number> = { range: 1500, rift: 260, sandsea: 1300, storm: 900, blight: 1100, roots: 320 };
const WIDEST = 1500;
const CAPE = 2200; // m, how far a cape or a bay goes, each way, at its most
const ROUND = 0.24; // of the shortest side: the corners

export interface Edge {
  /** m to the line, less than nothing beyond it. */
  distance: number;
  /** What stands there, looking from the middle of the realm. */
  limit: Limit;
}

/** The outline of the realm and what it is made of. */
export class Border {
  private readonly half: [number, number];
  private readonly corner: number;
  private readonly cape: number;
  private readonly s: number;
  private readonly edge: Edge = { distance: 0, limit: 'range' };

  constructor(private readonly config: RealmConfig) {
    this.half = [config.width / 2, config.height / 2];
    this.corner = ROUND * Math.min(config.width, config.height);
    this.cape = CAPE * config.ragged * Math.min(1, Math.min(config.width, config.height) / 36000);
    this.s = config.seed * 1000 + 9400;
  }

  /** m to the line, inside. An estimate, right to a few percent near the line. */
  distance(x: number, z: number): number {
    const { corner, cape, half: [w, h] } = this, u = Math.abs(x) - w + corner, v = Math.abs(z) - h + corner;
    const box = corner - Math.hypot(Math.max(0, u), Math.max(0, v)) - Math.min(0, Math.max(u, v));
    if (box > 2 * cape + WIDEST + 400) return box - cape;
    return box - cape * (1 + Math.max(-1, Math.min(1, 1.9 * fbm(x / 7600, z / 7600, 2, this.s) + 0.5 * fbm(x / 1700, z / 1700, 2, this.s + 7))));
  }

  /** The same object every time: read it at once. */
  at(x: number, z: number): Edge {
    this.edge.distance = this.distance(x, z);
    this.edge.limit = this.limitAt(x, z);
    return this.edge;
  }

  limitAt(x: number, z: number): Limit { return this.config.limits[SIDES[this.sector(x, z)]]; }

  /** Rank in SIDES of the side a place looks at. The passages between two limits wander. */
  sector(x: number, z: number): number {
    const { width, height } = this.config, turn = Math.atan2(x / width, -z / height) / (Math.PI / 4) + 0.35 * perlin(x / 5200, z / 5200, this.s + 20);
    return ((Math.round(turn) % 8) + 8) % 8;
  }

  /** Raises, digs or spoils the ground near the line. `p` in the coordinates of the realm. */
  shape(p: Place, x: number, z: number): void {
    const d = this.distance(x, z);
    if (d > WIDEST) return;
    // Two limits meet over a few hundred metres: each gives what is left to it.
    const { width, height } = this.config, turn = Math.atan2(x / width, -z / height) / (Math.PI / 4) + 0.35 * perlin(x / 5200, z / 5200, this.s + 20);
    const here = Math.round(turn), off = turn - here, share = smoothstep(0.53, 0.47, Math.abs(off)), next = here + Math.sign(off), wrap = (n: number) => ((n % 8) + 8) % 8;
    const { limits } = this.config, one = limits[SIDES[wrap(here)]], two = limits[SIDES[wrap(next)]];
    if (one === two || share >= 1) return this.raise(p, x, z, d, one, 1);
    const half = 0.5 + 0.5 * share;
    this.raise(p, x, z, d, one, half);
    this.raise(p, x, z, d, two, 1 - half);
  }

  private raise(p: Place, x: number, z: number, d: number, limit: Limit, share: number): void {
    if (d > REACH[limit] || share <= 0.01) return;
    const { s } = this, bury = (from: number, to: number) => { const lost = share * smoothstep(from, to, d); p.road *= 1 - lost; p.reserve *= 1 - lost; if (lost > 0.6) p.width = 0; return lost; };
    if (limit === 'range') {
      // Foothills one may climb, then walls.
      const spine = 1 - Math.abs(perlin(x / 900, z / 900, s + 31)) * 2.2, spur = 1 - Math.abs(perlin(x / 310, z / 310, s + 32)) * 2;
      const foot = smoothstep(1500, 300, d), wall = smoothstep(420, -520, d);
      p.height += share * (foot * (34 + 30 * spine + 14 * spur) + wall * (210 + 110 * spine + 60 * spur + 16 * perlin(x / 70, z / 70, s + 33)));
      p.rock = Math.max(p.rock, share * smoothstep(0.03, 0.2, wall + 0.12 * foot * spur));
      p.salt *= 1 - share * foot;
      p.mud *= 1 - share * foot;
      p.gravel = Math.max(p.gravel * (1 - p.rock), 0.8 * share * smoothstep(0.2, 0.8, foot) * (1 - p.rock));
      bury(520, 200);
    } else if (limit === 'rift') {
      // The ground stops. The other side is there, too far.
      const lip = d + 26 * perlin(x / 140, z / 140, s + 41) + 9 * perlin(x / 38, z / 38, s + 42);
      const fall = smoothstep(46, 4, lip) * 0.45 + smoothstep(-20, -62, lip) * 0.55, back = smoothstep(-820, -980, lip);
      const cut = share * fall * (1 - back);
      p.height = lerp(p.height, p.height - 185 + 12 * perlin(x / 90, z / 90, s + 43), cut);
      p.rock = Math.max(p.rock, share * smoothstep(60, 8, lip) * (1 - smoothstep(-1040, -1100, lip)));
      p.salt *= 1 - share * smoothstep(60, 8, lip);
      bury(54, 20);
    } else if (limit === 'sandsea') {
      const swell = smoothstep(1300, 100, d), along = (x * 0.414 + z * 0.91) / 520 + 0.5 * perlin(x / 900, z / 900, s + 51), f = along - Math.floor(along);
      const dune = f < 0.72 ? (f / 0.72) ** 2 * (1.9 - 0.9 * f / 0.72) : 1 - (f - 0.72) / 0.28;
      p.height += share * swell * (10 + 62 * dune * (0.75 + 0.4 * perlin(x / 420, z / 420, s + 52)));
      const loose = share * smoothstep(1100, 500, d);
      p.rock *= 1 - loose; p.salt *= 1 - loose; p.gravel *= 1 - loose;
      p.heat = lerp(p.heat, 0.85, loose);
      // It swallows the wheels little by little.
      p.mud = Math.max(p.mud, share * 0.95 * smoothstep(420, 0, d));
      bury(900, 420);
    } else if (limit === 'blight') {
      const sick = smoothstep(1100, 200, d), pool = smoothstep(0.02, 0.3, perlin(x / 210, z / 210, s + 61) + 0.35 * perlin(x / 60, z / 60, s + 62) + 0.4 * smoothstep(300, -300, d));
      p.height += share * sick * (-5.5 * pool + 5 * Math.abs(perlin(x / 120, z / 120, s + 63)) + 1.4 * perlin(x / 26, z / 26, s + 64));
      p.mud = Math.max(p.mud, share * sick * pool);
      p.gravel = Math.max(p.gravel, 0.7 * share * sick);
      p.salt *= 1 - share * sick;
      bury(620, 260);
    } else if (limit === 'roots') {
      // A bank of upturned earth. The roots themselves are drawn by who shows the place.
      const out = d + 40 * perlin(x / 180, z / 180, s + 71), bank = smoothstep(200, 30, out) * (1 - 0.5 * smoothstep(-160, -420, out));
      p.height += share * bank * (30 + 13 * perlin(x / 75, z / 75, s + 72));
      p.rock = Math.max(p.rock * (1 - share * bank), 0.35 * share * smoothstep(0.1, 0.5, bank));
      p.gravel = Math.max(p.gravel, 0.8 * share * bank);
      p.salt *= 1 - share * bank;
      bury(180, 90);
    } else bury(300, -100); // the storm leaves the ground alone, and buries what one follows
  }
}
