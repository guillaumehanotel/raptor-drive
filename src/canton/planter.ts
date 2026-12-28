import { fbm, perlin, random, smoothstep } from '../noise';
import { swept } from '../stories/dam/plan';
import { hides } from '../stories/first/plan';
import type { CantonLand } from './land';
import { FURNITURE, OUTSKIRTS, PLACES, SIGNS, WRECKS } from './plan';
import type { Line } from './roads';

/** Everything that stands in the canton by the thousand. Its shapes are in `models.ts`. */
export const NEAR_CELL = 64, WIDE_CELL = 256; // m
/** For each instance: its matrix, then its colour. */
export const STRIDE = 19;
export type Sown = { type: string; list: Float32Array }[];

type Rgb = readonly [number, number, number];
const WHITE: Rgb = [1, 1, 1];

/** Decides what grows, lies or was planted in a square of land. Runs in the threads. */
export class Planter {
  /** What was built along the roads, by wide cell: worked out once. */
  private readonly built = new Map<string, Map<string, number[]>>();
  private lists = new Map<string, number[]>();
  constructor(private readonly land: CantonLand) { this.furnish(); }

  sow(near: boolean, i: number, j: number): Sown {
    this.lists = near ? new Map() : new Map([...(this.built.get(`${i}:${j}`) ?? [])].map(([type, list]) => [type, [...list]]));
    if (near) this.small(i, j); else this.large(i, j);
    return [...this.lists].map(([type, list]) => ({ type, list: Float32Array.from(list) }));
  }

  private put(type: string, x: number, y: number, z: number, size: number, yaw: number, tint: Rgb | number[] = WHITE, pitch = 0, roll = 0, sy = size, sz = size, lists = this.lists): void {
    let list = lists.get(type);
    if (!list) lists.set(type, list = []);
    // Turned around y, then leaning forward, then sideways.
    const cy = Math.cos(yaw), siy = Math.sin(yaw), cx = Math.cos(pitch), six = Math.sin(pitch), cz = Math.cos(roll), siz = Math.sin(roll);
    list.push((cy * cz + siy * six * siz) * size, cx * siz * size, (-siy * cz + cy * six * siz) * size, 0, (-cy * siz + siy * six * cz) * sy, cx * cz * sy, (siy * siz + cy * six * cz) * sy, 0, siy * cx * sz, -six * sz, cy * cx * sz, 0, x, y, z, 1, tint[0], tint[1], tint[2]);
  }
  /** m of free ground between a thing and the closest road. */
  private free(x: number, z: number): number { let gap = 70; for (const o of this.land.roads.around(x, z)) gap = Math.min(gap, o.gap - o.road.half); return gap; }
  private taken(x: number, z: number, margin: number): boolean {
    if (swept(x, z, margin)) return true;
    for (const p of PLACES) { const reach = (p.kind === 'town' ? p.radius + 12 : p.flat ?? (p.id === 'trois-gouttes' ? 58 : p.id === 'poste-engloutie' ? 24 : 0)) + margin; if ((p.x - x) ** 2 + (p.z - z) ** 2 < reach * reach) return true; }
    if (x * x + z * z < 1500 * 1500) for (const lot of OUTSKIRTS) if ((lot.x - x) ** 2 + (lot.z - z) ** 2 < (20 + margin) ** 2) return true;
    return false;
  }

  private large(ci: number, cj: number): void {
    const { land } = this, STEP = 9.14, count = 28, stone = [0, 0, 0];
    for (let b = 0; b < count; b++) for (let a = 0; a < count; a++) {
      const i = ci * count + a, j = cj * count + b, x = (i + random(i, j, 1)) * STEP, z = (j + random(i, j, 2)) * STEP, roll = random(i, j, 3), pick = random(i, j, 4), size = random(i, j, 5), yaw = random(i, j, 6) * Math.PI * 2;
      const salt = land.salt(x, z), steep = land.steep(x, z);
      if (salt > 0.35 || this.taken(x, z, 6)) continue;
      const free = this.free(x, z);
      if (free < 3) continue;
      const y = land.height(x, z), plants = land.plants(x, z), dune = land.dune(x, z), wash = land.wash(x, z), grove = 0.5 + 0.9 * fbm(x / 230, z / 230, 2, 97), stones = 0.5 + 0.9 * fbm(x / 170, z / 170, 2, 98);
      const lay = (type: string, r: number, sink: number, squat = 1) => { land.stone(x, z, stone, 0.1 + 0.4 * pick); this.put(type, x, y - sink * r, z, r * (0.85 + 0.3 * pick), yaw, stone, 0.2 * (size - 0.5), 0.24 * (pick - 0.5), r * squat, r); };
      if (steep > 1.05) continue;
      // Rubble at the foot of the walls; blocks that rolled further; then what stands out of the ground, in families.
      if (steep > 0.3) { if (roll < 0.34 * smoothstep(0.25, 0.7, steep)) { const r = 0.8 + 3.4 * size ** 3; if (free > r + 2) lay(pick < 0.4 ? 'block' : pick < 0.75 ? 'slab' : 'round', r, 0.3); continue; } if (steep > 0.62) continue; }
      if (dune > 0.5) { if (roll < 0.05) this.put('sage', x, y, z, 0.8 + 0.7 * size, yaw, this.leaf(pick, 0.5)); continue; }
      const rocky = smoothstep(0.62, 0.95, stones);
      if (roll < 0.014 * rocky + 0.0016) { const r = 3 + 7 * size * size; if (free > r * 1.6 + 4 && land.steep(x + 20, z) < 0.45 && !swept(x, z, 2.4 * r) && !this.piped(x, z, r + 4) && !hides(x, z)) { this.scene(x, z, r, i * 7 + j); continue; } }
      if (roll > 0.955 - 0.1 * rocky && roll < 0.965) { const r = 0.7 + 2.6 * size ** 3; if (free > r + 1) lay(pick < 0.45 ? 'block' : pick < 0.7 ? 'slab' : 'round', r, 0.32); continue; }
      const wet = 1 + 1.1 * wash;
      if (roll < 0.1 * plants * grove && free > 5) {
        if (hides(x, z)) continue;
        const kind = random(i, j, 7), high = y > 60 ? 0.35 : 0.72;
        if (kind < high) this.put(pick < 0.4 ? 'saguaro_a' : pick < 0.75 ? 'saguaro_c' : 'saguaro_d', x, y - 0.1, z, 2.3 + 2 * size, yaw);
        else if (kind < high + 0.2) this.put('joshua_b', x, y - 0.1, z, 2.2 + 1.5 * size, yaw);
        else this.put('ocotillo', x, y - 0.05, z, 2.4 + 1.6 * size, yaw);
      } else if (roll < 0.74 * plants * grove * wet) this.put('sage', x, y - 0.06, z, 0.65 + 0.85 * size, yaw, this.leaf(pick, wash));
      else if (roll < 0.8 * plants * grove * wet) this.put('agave', x, y - 0.04, z, 0.7 + 0.8 * size, yaw, [0.9 + 0.2 * pick, 1, 0.95]);
      else if (roll < 0.85 * plants * grove * wet) this.put('prickly', x, y - 0.05, z, 0.8 + 0.7 * size, yaw);
    }
  }
  /** A rock that stands out, what broke off it, and what grows in its shade: the foreground of a picture. */
  private scene(x: number, z: number, r: number, seed: number, lists?: (x: number, z: number) => Map<string, number[]>): void {
    const { land } = this, luck = (n: number) => random(seed, n, 61), stone = land.stone(x, z, [0, 0, 0], 0.1 + 0.25 * luck(1)), tower = luck(2) < 0.42, yaw = luck(3) * 6.28;
    const drop = (type: string, u: number, v: number, size: number, sink: number, turn: number, tint: Rgb | number[] = WHITE, tall = size, lean = 0) => { if (this.free(u, v) < size * (type === 'sage' ? 1 : 1.2) + 0.8) return; this.put(type, u, land.height(u, v) - sink, v, size, turn, tint, lean, lean * 0.6, tall, size, lists?.(u, v)); };
    drop(tower ? 'tower' : 'ledge', x, z, r, 0.2 * r, yaw, stone, r * (tower ? 0.9 + 0.35 * luck(4) : 0.8 + 0.4 * luck(4)));
    const count = 4 + Math.floor(luck(5) * 4);
    for (let k = 0; k < count; k++) { const a = luck(10 + k) * 6.28, far = r * (1.1 + 0.9 * luck(20 + k)), size = r * (0.12 + 0.3 * luck(30 + k) ** 2); drop(k % 3 ? 'block' : 'slab', x + Math.sin(a) * far, z + Math.cos(a) * far, size, size * 0.3, a * 3, stone, size, 0.3 * (luck(40 + k) - 0.5)); }
    for (let k = 0; k < 5; k++) { const a = luck(50 + k) * 6.28, far = r * (1.15 + 0.7 * luck(60 + k)) + 0.6, size = 0.8 + 0.7 * luck(70 + k); drop(k === 3 ? 'agave' : k === 4 ? 'prickly' : 'sage', x + Math.sin(a) * far, z + Math.cos(a) * far, size, 0.05, a, k < 3 ? this.leaf(luck(80 + k), 0.4) : WHITE); }
    if (luck(6) < 0.6) { const a = luck(7) * 6.28, far = r * 1.35 + 1.5; drop(luck(8) < 0.5 ? 'saguaro_a' : 'saguaro_c', x + Math.sin(a) * far, z + Math.cos(a) * far, 2.8 + 1.8 * luck(9), 0.1, a); }
  }
  private readonly pipes: { x: number; z: number }[] = [];
  private piped(x: number, z: number, reach: number): boolean { return this.pipes.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < reach * reach); }
  private leaf(pick: number, green: number): Rgb { return [1.06 - 0.24 * green + 0.18 * pick, 1 + 0.04 * pick, 0.92 - 0.14 * pick]; }

  private small(ci: number, cj: number): void {
    const { land } = this, count = 22, STEP = NEAR_CELL / count, stone = [0, 0, 0];
    for (let b = 0; b < count; b++) for (let a = 0; a < count; a++) {
      const i = ci * count + a, j = cj * count + b, x = (i + random(i, j, 11)) * STEP, z = (j + random(i, j, 12)) * STEP, roll = random(i, j, 13), pick = random(i, j, 14), size = random(i, j, 15), yaw = random(i, j, 16) * Math.PI * 2;
      if (land.salt(x, z) > 0.3 || this.taken(x, z, -4)) continue;
      const free = this.free(x, z), steep = land.steep(x, z);
      if (free < 0.7 || steep > 0.8) continue;
      const y = land.height(x, z), dune = land.dune(x, z), wash = land.wash(x, z), patch = 0.5 + 0.8 * perlin(x / 26, z / 26, 95), edge = smoothstep(9, 1.5, free);
      if (dune > 0.55) { if (roll < 0.05) this.put('tuft', x, y, z, 0.5 + 0.5 * size, yaw, [1.1, 1, 0.8]); continue; }
      const gravel = 0.05 + 0.16 * edge + 0.14 * wash + 0.2 * smoothstep(0.25, 0.6, steep);
      if (roll < gravel) { land.stone(x, z, stone, 0.3 * pick); const r = 0.09 + 0.34 * size ** 3; this.put('pebble', x, y - 0.25 * r, z, r * (0.9 + 0.5 * pick), yaw, stone, 0, 0, r * 0.8, r); continue; }
      const grow = land.plants(x, z) * (0.08 + 0.42 * smoothstep(0.45, 0.85, patch) + 0.12 * wash);
      if (roll < gravel + grow) { if (pick < 0.7 || free < 2) this.put('tuft', x, y - 0.03, z, 0.35 + 0.5 * size, yaw, [0.95 + 0.25 * size, 0.95 + 0.1 * pick, 0.72]); else this.put('sprig', x, y - 0.04, z, 0.4 + 0.4 * size, yaw, this.leaf(pick, wash)); }
    }
  }

  // ---- What people put along the roads

  private furnish(): void {
    const { land } = this;
    const into = (x: number, z: number) => { const key = `${Math.floor(x / WIDE_CELL)}:${Math.floor(z / WIDE_CELL)}`; let lists = this.built.get(key); if (!lists) this.built.set(key, lists = new Map()); return lists; };
    const put = (type: string, x: number, y: number, z: number, yaw: number, pitch = 0, long = 1, tint: Rgb = WHITE, size = 1) => this.put(type, x, y, z, size, yaw, tint, pitch, 0, size, long * size, into(x, z));
    const near = (road: Line, [x, z]: readonly [number, number]) => { let best = 0, gap = Infinity; for (let k = 0; k < road.count; k++) { const d = (road.x[k] - x) ** 2 + (road.z[k] - z) ** 2; if (d < gap) { gap = d; best = k; } } return road.s[best]; };
    FURNITURE.forEach(({ kind, road: id, from, to, side, off, keep = 1 }, n) => {
      const road = land.roads.line(id), [s0, s1] = [near(road, from), near(road, to)].sort((a, b) => a - b), step = { pipe: 11, fence: 3.4, poles: 46, rail: 8, guard: 4, posts: 26 }[kind], count = Math.floor((s1 - s0) / step), hung: boolean[] = [];
      // (Along a bridge it hangs beside it.)
      const over = (s: number) => (kind === 'pipe' ? road.spans.reduce((most, [a, b]) => Math.max(most, 1 - smoothstep(0, 70, Math.max(road.s[a] - s, s - road.s[b], 0))), 0) : 0);
      const spot = (k: number) => { const s = s0 + k * step, held = over(s), p = road.beside(s, side * (off + (7.3 - off) * held)); if (held > 0.98) return { ...p, y: p.y - 0.9 }; return { ...p, y: kind === 'rail' || kind === 'guard' || kind === 'posts' ? p.y : land.height(p.x, p.z) }; };
      const list = Array.from({ length: count + 1 }, (_, k) => spot(k));
      if (kind === 'pipe') { // held level by its supports: it does not follow every bump
        const top = list.map(({ y }) => y + 1.25);
        for (let turn = 0; turn < 6; turn++) for (let k = 1; k < count; k++) top[k] = Math.max(list[k].y + 1.05, Math.min(list[k].y + 6, (top[k - 1] + 2 * top[k] + top[k + 1]) / 4));
        list.forEach((p, k) => { p.y = top[k]; });
      }
      for (let k = 0; k <= count; k++) hung[k] = over(s0 + k * step) > 0.98;
      for (let k = 0; k < count; k++) {
        const a = list[k], b = list[k + 1], dx = b.x - a.x, dz = b.z - a.z, flat = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), pitch = -Math.atan2(b.y - a.y, flat), long = Math.hypot(flat, b.y - a.y) / step, luck = random(n, k, 41);
        // Nothing across another road.
        if (kind !== 'rail' && land.roads.around((a.x + b.x) / 2, (a.z + b.z) / 2).some((o) => o.road !== road && o.gap < o.road.half + (kind === 'poles' ? 1 : 3))) continue;
        if (kind === 'poles') { if (luck > 0.97 * keep) continue; put('pole', a.x, a.y - 0.4, a.z, yaw + 0.05 * (luck - 0.5), 0.05 * (luck - 0.5)); if (luck < 0.86) put('wire', a.x, a.y, a.z, yaw, pitch, long); continue; }
        if (luck > keep) continue;
        const [middle, high] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
        if (kind === 'pipe') { this.pipes.push({ x: middle, z: high }); put('pipe', a.x, a.y, a.z, yaw, pitch, long, luck < 0.3 ? [0.86, 0.82, 0.8] : luck < 0.6 ? [1.05, 1.05, 1.05] : WHITE); put(hung[k] ? 'bracket' : 'support', a.x, a.y, a.z, yaw); if (k % 9 === 4) put('valve', middle, (a.y + b.y) / 2, high, yaw); }
        else if (kind === 'fence') put('fence', a.x, a.y, a.z, yaw, pitch, long, [0.85 + 0.3 * luck, 0.85 + 0.25 * luck, 0.85 + 0.2 * luck]);
        else if (kind === 'rail') put('rails', a.x, a.y + 0.05, a.z, yaw, pitch, long);
        else if (kind === 'guard') put('guard', a.x, a.y, a.z, yaw, pitch, long);
        else put('post', a.x, a.y - 0.05, a.z, yaw, 0.08 * (luck - 0.5));
      }
    });
    // Now a rock, now a grove, on one side then the other: the road is never bare for long, nor full on both sides.
    for (const road of land.roads.lines) if (road.kind !== 'rail') for (let s = 40, k = 0, side = 1; s < road.long - 60; s += (road.kind === 'track' ? 120 : 75) + 110 * random(k, 1, 62), k++, side *= random(k, 2, 62) < 0.7 ? -1 : 1) {
      const r = 2.2 + 6.5 * random(k, 3, 62 + road.rank) ** 1.7, p = road.beside(s, side * (road.half + 6 + r * 1.5 + 16 * random(k, 4, 62) ** 2)), steep = land.steep(p.x, p.z);
      if (road.spanAt(road.at(s).k) || land.salt(p.x, p.z) > 0.1 || land.dune(p.x, p.z) > 0.4 || steep > 0.6 || this.taken(p.x, p.z, r + 8) || hides(p.x, p.z) || this.piped(p.x, p.z, r * 1.2 + 3) || SIGNS.some(({ at: [x, z] }) => Math.hypot(x - p.x, z - p.z) < 70)) continue;
      this.scene(p.x, p.z, r, Math.round(s) + road.rank * 977, into);
    }
    for (const { type, x, z, heading, size = 1, sink = 0 } of WRECKS) put(type, x, land.height(x, z) - sink, z, heading, 0, 1, WHITE, size);
    SIGNS.forEach(({ road: id, at: [x, z], side, back, off }, n) => { const road = land.roads.line(id), p = road.beside(near(road, [x, z]), (off ?? road.half + 2.6) * side), turn = p.heading + (back ? 0 : Math.PI) + (back ? 0.12 : -0.12) * side; put(`sign_${n}`, p.x, land.height(p.x, p.z) - 0.1, p.z, turn); });
  }
}
