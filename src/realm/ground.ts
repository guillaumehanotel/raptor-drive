import { lerp, perlin, random, smoothstep } from '../noise';
import { type Place, World } from '../worldgen';
import { Border } from './border';
import type { RealmConfig, RoadSpec, ZoneSpec } from './config';
import { RealmBiomes } from './regions';

const CELL = 512; // m, squares by which what is laid on the ground is found again
const BANK = 46; // m of slope on both sides of a road of the realm
const CRATER = 560; // m, at most one in each square of a corrupted zone
interface Pad { x: number; z: number; radius: number; level: number; skirt: number }
interface Piece { x: number; z: number; y: number; dx: number; dz: number; dy: number; inverse: number; width: number; dirt: boolean }

/** What the realm lays on the endless world: levelled towns, its own roads, corrupted ground, and an end. In the coordinates of the realm. */
class Overlay {
  private readonly pads = new Map<number, Pad[]>();
  private readonly pieces = new Map<number, Piece[]>();
  private readonly zones: ZoneSpec[];

  constructor(private readonly config: RealmConfig, readonly border: Border) {
    for (const { x, z, radius, level } of config.places ?? []) if (level !== undefined) {
      const pad = { x, z, radius, level, skirt: 90 + 0.45 * radius };
      this.file(this.pads, x, z, radius + pad.skirt, pad);
    }
    for (const road of config.roads ?? []) this.lay(road);
    this.zones = (config.zones ?? []).filter((z) => z.kind === 'corrupted');
  }

  private file<T>(map: Map<number, T[]>, x: number, z: number, reach: number, one: T): void {
    for (let b = Math.floor((z - reach) / CELL); b <= Math.floor((z + reach) / CELL); b++) for (let a = Math.floor((x - reach) / CELL); a <= Math.floor((x + reach) / CELL); a++) {
      const key = a * 65536 + b, list = map.get(key);
      if (list) list.push(one); else map.set(key, [one]);
    }
  }

  private lay({ points, width, dirt }: RoadSpec): void {
    for (let n = 1; n < points.length; n++) {
      const [x, z, y] = points[n - 1], dx = points[n][0] - x, dz = points[n][1] - z, long = Math.hypot(dx, dz);
      if (long > 0) this.file(this.pieces, x + dx / 2, z + dz / 2, long / 2 + width + BANK + 6, { x, z, y, dx, dz, dy: points[n][2] - y, inverse: 1 / (long * long), width, dirt });
    }
  }

  /** How corrupted a place is, 0..1. */
  corruption(x: number, z: number): number {
    let most = 0;
    for (const zone of this.zones) {
      const d = Math.hypot(x - zone.x, z - zone.z);
      if (d < zone.radius) most = Math.max(most, smoothstep(zone.radius, zone.radius * 0.45, d + 0.2 * zone.radius * perlin(x / 260, z / 260, this.config.seed + 91)));
    }
    return most;
  }

  apply(p: Place, x: number, z: number): void {
    const key = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
    for (const zone of this.zones) if (Math.abs(x - zone.x) < zone.radius && Math.abs(z - zone.z) < zone.radius) { this.spoil(p, x, z); break; }
    const pads = this.pads.get(key);
    if (pads) for (const pad of pads) {
      const flat = smoothstep(pad.radius + pad.skirt, pad.radius, Math.hypot(x - pad.x, z - pad.z));
      if (!flat) continue;
      p.height = lerp(p.height, pad.level, flat);
      p.rock *= 1 - flat;
      p.trail *= 1 - flat;
      p.mud *= 1 - flat;
    }
    const pieces = this.pieces.get(key);
    if (pieces) this.road(p, x, z, pieces);
    this.border.shape(p, x, z);
  }

  private road(p: Place, x: number, z: number, pieces: Piece[]): void {
    let best = Infinity, near!: Piece, along = 0;
    for (const s of pieces) {
      const u = x - s.x, v = z - s.z, t = Math.min(1, Math.max(0, (u * s.dx + v * s.dz) * s.inverse)), d = (u - t * s.dx) ** 2 + (v - t * s.dz) ** 2;
      if (d < best) { best = d; near = s; along = t; }
    }
    const d = Math.sqrt(best), w = near.width, mix = smoothstep(w + 4 + BANK, w + 4, d);
    if (!mix) return;
    // Where it reaches a road of the network, that road keeps its paint and its level.
    const kept = p.road > 0.2 || p.reserve > 0.5 ? 1 : 0;
    if (kept) return;
    p.height = lerp(p.height, near.y + along * near.dy, mix);
    const verge = smoothstep(w + 20, w + 4, d), on = smoothstep(w + 1, w - 1, d + 0.55 * perlin(x / 8, z / 8, this.config.seed + 44));
    p.rock *= 1 - verge; p.salt *= 1 - verge; p.mud *= 1 - verge;
    p.gravel = lerp(p.gravel, near.dirt ? 0.85 : 0.12, verge);
    if (on > p.road) { p.road = on; p.width = near.dirt ? -w : w; p.axis = ((x - near.x) * near.dz - (z - near.z) * near.dx) * Math.sqrt(near.inverse); }
    p.reserve = Math.max(p.reserve, smoothstep(w + 6, w + 3, d));
    p.away = Math.min(p.away ?? Infinity, d - w);
  }

  /** The water has gone from below: the ground has fallen in, in round holes, away from the roads. */
  private spoil(p: Place, x: number, z: number): void {
    const sick = this.corruption(x, z);
    if (!sick) return;
    const a = Math.floor(x / CRATER), b = Math.floor(z / CRATER), s = this.config.seed * 1000 + 9500, dice = (n: number) => random(a, b, s + n);
    p.gravel = Math.max(p.gravel, 0.55 * sick * (1 - p.rock));
    if (dice(0) > 0.62) return;
    const radius = 45 + 95 * dice(1) ** 1.6, cx = (a + 0.5 + (dice(2) - 0.5) * (1 - 2.4 * radius / CRATER)) * CRATER, cz = (b + 0.5 + (dice(3) - 0.5) * (1 - 2.4 * radius / CRATER)) * CRATER;
    const r = (Math.hypot(x - cx, z - cz) + 0.07 * radius * perlin(x / 31, z / 31, s + 5)) / radius;
    if (r > 1.35) return;
    const keep = smoothstep(18, 70, p.away ?? 1e9) * smoothstep(0.1, 0.5, sick), deep = 0.17 * radius;
    p.height += keep * (r < 1 ? -deep * (1 - r ** 3) + 0.22 * deep * smoothstep(0.7, 1, r) : 0.22 * deep * smoothstep(1.35, 1, r));
    p.rock = Math.max(p.rock, 0.8 * keep * smoothstep(0.5, 0.8, r) * smoothstep(1.02, 0.94, r));
    p.mud = Math.max(p.mud, 0.55 * keep * smoothstep(0.42, 0.2, r));
  }
}

/**
 * The generator of the fifth generation, with one patch of each desert and an end. Being a `World`, it can be given to
 * whatever shows the endless one (terrain, minimap, workers). Like it, it counts from its start: (0, 0) is where the
 * generator found the best place to begin, `origin` is where that stands in the realm.
 */
export class RealmWorld extends World {
  readonly border: Border;
  readonly overlay: Overlay;

  constructor(config: RealmConfig) {
    const border = new Border(config);
    super(config.seed, 5, new RealmBiomes(config, border));
    this.border = border;
    this.overlay = new Overlay(config, border);
  }

  override place(x: number, z: number): Place {
    const p = super.place(x, z);
    // (The generator already asks for places while it finds its start.)
    this.overlay?.apply(p, x + this.origin.x, z + this.origin.z);
    return p;
  }
  override relief(x: number, z: number): Place {
    const p = super.relief(x, z);
    this.overlay?.border.shape(p, x + this.origin.x, z + this.origin.z);
    return p;
  }
}
