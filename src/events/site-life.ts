import * as THREE from 'three';
import { type Kind, minor, type Site } from '../atlas';
import { kitExtras } from '../kit';
import { random } from '../noise';
import { type BuiltSite, type Frail, MACHINES } from '../sites';
import { clamp, during, smooth } from './climate';
import { type Field, LIGHT, type Rgb, SMOKE, spread } from './field';
import { searchlight } from './kinds/sky';
import type { ShapeName } from './shapes';

const FAR = 3300; // m, lamps are seen from there
const NEAR = 260; // m, things react from there
const MOST = 9; // places lit at once

/** Lamps of each kind of place, in its own axes: across, along, height, m. On something that is there, or on a mast of its own (tools/check-lamps.mjs). */
type Lamp = [u: number, v: number, high: number, what: 'white' | 'lamp' | 'neon' | 'red' | 'fire' | 'green', size: number, mast?: 'mast'];
export const LAMPS: Partial<Record<Kind, Lamp[]>> = {
  fuel: [[-11.65, 9.75, 7.98, 'lamp', 1], [-4.6, -6.5, 4.05, 'white', 0.9], [-4.6, 0.1, 4.05, 'white', 0.9], [6, -3, 3.3, 'lamp', 0.8]],
  truckstop: [[-3, -1.6, 2.05, 'neon', 1.1], [-8.5, -1.6, 2.05, 'white', 0.8], [8, 18.4, 2.5, 'lamp', 0.8], [15, -7.85, 3.7, 'lamp', 0.8]],
  roadblock: [[4, 17, 8.5, 'white', 1.2], [-9, -20, 1.4, 'red', 0.6], [-9, 20, 1.4, 'red', 0.6], [-1, 8, 0.9, 'fire', 0.9]],
  camp: [[4, 3, 0.9, 'fire', 1.5], [22, -12, 0.9, 'fire', 1.1], [20, 15, 0.9, 'fire', 1.1], [30.05, 8.1, 0.85, 'lamp', 0.6], [-30, 34, 8.5, 'lamp', 0.9]],
  depot: [[61.9, 1.95, 18.45, 'red', 0.9], [30, 0, 5.2, 'white', 1.1, 'mast'], [-8, 34.5, 4.6, 'lamp', 0.9, 'mast']],
  plant: [[-14.3, 39, 18.15, 'red', 1], [-25.3, -14.7, 6.4, 'lamp', 1.1], [-13.3, 27.1, 6.9, 'lamp', 1.1], [14.05, 46.45, 12, 'white', 1]],
  railyard: [[44.6, 3.4, 14.05, 'white', 1.2], [-15, 20, 5, 'lamp', 0.9, 'mast']],
  base: [[-40, -20, 8.5, 'white', 1.1], [-40, 20, 8.5, 'white', 1.1], [74.3, 39.4, 30.2, 'red', 1.1], [29, 45, 5, 'lamp', 0.9, 'mast']],
  silo: [[68.05, 47.45, 26.45, 'red', 1.1], [6, -39.5, 1.7, 'red', 0.7], [25.8, 30.2, 3.7, 'red', 0.7], [50, -33, 5, 'lamp', 0.9, 'mast']],
  radar: [[46.35, -5.8, 37.7, 'red', 1.2], [20, 2, 2.7, 'lamp', 0.8]],
  airfield: [[-51.15, 81.15, 20.05, 'white', 1.3], [-63.7, 59.4, 30.2, 'red', 1.1], ...[-160, -100, -40, 20, 80, 140].flatMap((z) => [[-14, z, 0.4, 'green', 0.6], [14, z, 0.4, 'green', 0.6]] as Lamp[])],
  wind: [[-4, -52, 38.46, 'red', 0.9], [40, -46, 38.46, 'red', 0.9], [66, 0, 38.46, 'red', 0.9], [36, 48, 38.46, 'red', 0.9], [-10, 50, 38.46, 'red', 0.9]],
  pump: [[44, 58, 2.7, 'lamp', 0.8], [46, 22, 10.65, 'red', 0.7]],
  crash: [[-24, 25, 0.9, 'fire', 1.1]],
  oasis: [[42, 0, 0.9, 'fire', 1.2]],
};
/** How often somebody, or a forgotten generator, keeps the place alight. */
const LIT: Partial<Record<Kind, number>> = { fuel: 0.7, truckstop: 0.65, roadblock: 0.6, camp: 0.85, depot: 0.5, plant: 0.6, railyard: 0.45, base: 0.7, silo: 0.6, radar: 0.8, airfield: 0.55, wind: 0.8, pump: 0.6, crash: 0.35, oasis: 0.5 };
const NEON: Rgb[] = [[2.6, 0.5, 0.7], [0.5, 1.6, 2.6], [2.7, 1.3, 0.3], [0.7, 2.4, 1.2]];
const GLOW: Record<Lamp[3], Rgb> = { white: LIGHT.white, lamp: LIGHT.lamp, neon: LIGHT.lamp, red: LIGHT.red, fire: LIGHT.fire, green: LIGHT.green };
const HEAVY = ['watertower', 'silo', 'silo_torn', 'guardtower', 'radiotower'];

/** Things made of a few pieces that fly apart when the truck runs into them. */
type Piece = { name: string; shape?: boolean; at: [number, number, number]; turn?: [number, number, number]; scale?: number | [number, number, number]; tint?: [number, number, number, number]; wave?: number };
interface Assembly { u: number; v: number; yaw?: number; box: number[]; sound: 'bang' | 'crack' | 'rattle' | 'flap'; pieces: Piece[]; chance: number }
const RED: Piece['tint'] = [2.6, 0.35, 0.25, 0.05], WHITE: Piece['tint'] = [2.4, 2.3, 2.1, 0.05];
const row = <T>(n: number, make: (k: number) => T): T[] => Array.from({ length: n }, (_, k) => make(k));
const laundry = (u: number, v: number): Assembly => ({ u, v, yaw: 0.4, box: [-4, 0, -0.4, 4, 2.4, 0.4], sound: 'flap', chance: 0.8, pieces: [
  ...[-4, 4].map((x) => ({ name: 'box', shape: true, at: [x, 1.15, 0], scale: [0.09, 2.3, 0.09] }) as Piece), { name: 'box', shape: true, at: [0, 2.2, 0], scale: [8, 0.02, 0.02] },
  ...row(5, (k) => ({ name: 'cloth', shape: true, at: [-3 + k * 1.5, 1.62, 0], turn: [Math.PI / 2, 0, 0], scale: 0.62, wave: 0.1, tint: ([[1.6, 1.5, 1.35, 0], [0.7, 0.9, 1.5, 0], [1.6, 0.5, 0.4, 0], [1.5, 1.2, 0.6, 0], [1.1, 1.3, 1.1, 0]] as const)[k] as Piece['tint'] }) as Piece),
] });
const ASSEMBLIES: Partial<Record<Kind, Assembly[]>> = {
  camp: [laundry(12, 22), {
    // A greenhouse: hoops of iron, panes of glass.
    u: 30, v: -20, yaw: 0.3, box: [-2.2, 0, -4.2, 2.2, 2.7, 4.2], sound: 'crack', chance: 0.8, pieces: [
      ...row(6, (k) => row(2, (s) => ({ name: 'box', shape: true, at: [(s ? 1 : -1) * 2, 0.85, -3.6 + k * 1.44], turn: [0, 0, 0], scale: [0.04, 1.6, 1.34], tint: [0.62, 0.86, 0.8, 0] }) as Piece)).flat(),
      ...row(6, (k) => row(2, (s) => ({ name: 'box', shape: true, at: [(s ? 1 : -1) * 1.02, 2.12, -3.6 + k * 1.44], turn: [0, 0, (s ? -1 : 1) * 0.46], scale: [2.2, 0.04, 1.34], tint: [0.7, 0.95, 0.88, 0] }) as Piece)).flat(),
    ] }],
  truckstop: [{
    // A billboard on two legs, beside the way in.
    u: -21, v: 17, yaw: 0.9, box: [-3.4, 0, -0.6, 3.4, 6.6, 0.6], sound: 'bang', chance: 0.9, pieces: [
      ...[-2, 2].map((x) => ({ name: 'box', shape: true, at: [x, 2.6, 0], scale: [0.22, 5.2, 0.22], tint: [0.7, 0.6, 0.5, 0] }) as Piece),
      ...row(8, (k) => ({ name: k === 5 ? 'sheet_torn' : 'sheet', at: [-2.45 + (k % 4) * 1.63, 3.2 + Math.floor(k / 4) * 2.2, 0.14], turn: [Math.PI / 2, 0, k === 2 ? 0.16 : 0], scale: 1.14 }) as Piece),
    ] }, {
    // An awning in front of a trailer, with its chairs.
    u: 12.7, v: -4.2, yaw: 0, box: [-1.9, 0, -1.7, 1.9, 2.4, 1.7], sound: 'rattle', chance: 0.8, pieces: [
      { name: 'cloth', shape: true, at: [0, 2.3, 0], scale: 1.9, wave: 0.12, tint: [1.7, 0.7, 0.4, 0] },
      ...[[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]].map(([x, z]) => ({ name: 'box', shape: true, at: [x, 1.15, z], scale: [0.07, 2.3, 0.07] }) as Piece),
      { name: 'pallet', at: [0, 0.35, 0], scale: 0.9 }, { name: 'gas', at: [1, 0, 0.7] }, { name: 'barrel', at: [-1.1, 0, 0.6] },
    ] }],
  roadblock: [{
    // The bar across the way in, red and white.
    u: -13, v: 0, yaw: Math.PI / 2, box: [-3.4, 0, -0.35, 3.4, 1.3, 0.35], sound: 'crack', chance: 0.95, pieces: [
      ...row(6, (k) => ({ name: 'box', shape: true, at: [-2.75 + k * 1.1, 1.1, 0], scale: [1.1, 0.16, 0.1], tint: k % 2 ? WHITE : RED }) as Piece), { name: 'box', shape: true, at: [-3.4, 0.6, 0], scale: [0.35, 1.2, 0.35], tint: [0.9, 0.9, 0.9, 0] },
    ] }],
};

interface Wound { at: number; hits: number; fallen?: number; yaw?: number; x: number; z: number }
interface Flying { vx: number; vy: number; vz: number; spin: number }
interface Part { thing: string; index: number; matrix: THREE.Matrix4; box: number[]; frail?: Frail }
interface Known { site: Site; parts: Part[]; built: BuiltSite; assemblies: { of: Assembly; matrix: THREE.Matrix4; pieces: THREE.Matrix4[]; index: number }[]; windows: { x: number; y: number; z: number; nx: number; nz: number; index: number }[]; pumps: THREE.Vector3[] }

/** What goes on in the places by itself: lamps in the evening, machines, and what the truck breaks. */
export class SiteLife {
  private around: Site[] = [];
  private known = new Map<BuiltSite, Known>();
  /** What was broken stays so, by place then by thing. */
  private readonly wounds = new Map<string, Map<number, Wound>>();
  private readonly dark: { x: number; z: number; reach: number; until: number }[] = [];
  private since = Infinity;
  private fast = 0;
  private alarm = -100;
  private struck = -100;
  private readonly at = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly n = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly size = new THREE.Vector3();

  update(field: Field, dt: number): void {
    const { truck } = field;
    this.since += dt;
    this.fast = Math.max(truck.speed, this.fast - dt * 60); // the speed before the shock
    if (this.since > 1) { this.since = 0; this.look(field); }
    MACHINES.wind = 0.5 + 0.9 * field.weather.gust;
    const evening = during(field.hour, 18.6, 5.6);
    if (evening > 0.01 || field.weather.gloom > 0.5) this.lights(field, Math.max(evening, smooth(0.5, 0.8, field.weather.gloom)));
    for (const known of this.known.values()) {
      const d = field.away(known.site.x, known.site.z);
      if (d < NEAR + known.site.radius) this.near(field, known, dt);
      if (known.windows.length && evening > 0.3) this.windows(field, known, evening);
      this.work(field, known);
    }
    this.poles(field);
    this.crossings(field);
    this.masts(field);
  }

  /** What holds the lamps that hang from nothing else: a mast, an arm, a head turned down. */
  private masts(field: Field): void {
    for (const site of this.around) {
      if (field.away(site.x, site.z) > 700) continue;
      const c = Math.cos(site.yaw), s = Math.sin(site.yaw), { stage } = field;
      for (const [u, v, high, , , mast] of LAMPS[site.kind]!) {
        if (!mast) continue;
        const x = site.x + c * u + s * v, z = site.z - s * u + c * v, top = site.y + high + 0.12, bx = x - c * 0.75, bz = z + s * 0.75, y = field.height(bx, bz) - 0.2;
        stage.shape('box', this.m.makeScale(0.13, top - y, 0.13).setPosition(bx, (top + y) / 2, bz), undefined, [0.3, 0.28, 0.25, 0]);
        stage.shape('box', stage.pose((x + bx) / 2, top, (z + bz) / 2, site.yaw, 0, 0, this.size.set(0.8, 0.07, 0.07)), undefined, [0.3, 0.28, 0.25, 0]);
        stage.shape('box', stage.pose(x, top, z, site.yaw, 0, 0, this.size.set(0.5, 0.13, 0.26)), undefined, [0.2, 0.19, 0.18, 0]);
      }
    }
  }

  /** Two posts on each side of the road where it crosses the railway. They wink and ring when a train comes. */
  private crossings(field: Field): void {
    for (const lane of field.land.crossings(field.truck.x, field.truck.z, 1500)) {
      const d = field.away(lane.x, lane.z), warned = field.trainNear(lane.x, lane.z, 520), c = Math.cos(lane.yaw), s = Math.sin(lane.yaw), blink = field.time % 1 < 0.5;
      for (const way of [-1, 1]) {
        const u = -way * (lane.width + 1.6), v = way * -6.5, x = lane.x + c * u + s * v, z = lane.z - s * u + c * v, y = field.height(x, z), yaw = lane.yaw + (way < 0 ? 0 : Math.PI), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        field.stage.shape('box', this.m.makeScale(0.14, 3.6, 0.14).setPosition(x, y + 1.8, z), undefined, [0.32, 0.31, 0.29, 0]);
        for (const lean of [-0.75, 0.75]) field.stage.shape('box', field.stage.pose(x + fx * 0.1, y + 3.35, z + fz * 0.1, yaw, 0, lean, this.size.set(1.7, 0.2, 0.05)), undefined, [0.62, 0.58, 0.52, 0]);
        field.stage.shape('box', field.stage.pose(x + fx * 0.08, y + 2.5, z + fz * 0.08, yaw, 0, 0, this.size.set(1.1, 0.16, 0.08)), undefined, [0.05, 0.05, 0.05, 0]);
        for (const k of [-1, 1]) {
          const lit = warned && blink === k > 0, px = x + rx * k * 0.42 + fx * 0.15, pz = z + rz * k * 0.42 + fz * 0.15;
          field.stage.shape('plate', field.stage.pose(px, y + 2.5, pz, yaw, Math.PI / 2, 0, this.size.set(0.36, 2, 0.36)), undefined, lit ? [1, 0.08, 0.04, 2.5] : [0.16, 0.02, 0.015, 0]);
          if (lit) field.lamp({ x: px + fx * 0.1, y: y + 2.5, z: pz + fz * 0.1 }, LIGHT.red, 1.3, 1.2, 0);
        }
      }
      if (warned && d < 400) field.sound.loop(`bell ${Math.round(lane.x)}`, 'crossing-bell', { x: lane.x, y: lane.y + 3, z: lane.z }, 0.7, 45);
    }
  }

  clear(): void {
    this.around = [];
    this.known.clear();
    this.wounds.clear();
    this.dark.length = 0;
    this.since = Infinity;
    this.alarm = this.struck = -100;
  }

  /** No current any more around a point, for a while. */
  cut(field: Field, x: number, z: number, reach: number, time = 300): void { this.dark.push({ x, z, reach, until: field.time + time }); }
  powered(field: Field, x: number, z: number): boolean { return !this.dark.some((d) => d.until > field.time && Math.hypot(d.x - x, d.z - z) < d.reach); }

  /** Whether somebody, or something, lights its lamps in the evening. */
  lit(site: Site): boolean { return !minor(site) && !!LAMPS[site.kind] && random(1, 0, site.seed + 11) < (LIT[site.kind] ?? 0); }

  /** Where the first lamp of this colour hangs in a place, if there is one. */
  lampOf({ kind, x, y, z, yaw }: Site, colour: Lamp[3]): { x: number; y: number; z: number } | null {
    const lamp = LAMPS[kind]?.find(([, , , what]) => what === colour), c = Math.cos(yaw), s = Math.sin(yaw);
    return lamp ? { x: x + c * lamp[0] + s * lamp[1], y: y + lamp[2], z: z - s * lamp[0] + c * lamp[1] } : null;
  }

  private key(site: Site): string { return `${Math.round(site.x)},${Math.round(site.z)}`; }
  private woundsOf(site: Site): Map<number, Wound> {
    const key = this.key(site);
    let known = this.wounds.get(key);
    if (!known) this.wounds.set(key, known = new Map());
    return known;
  }

  /** Which places are around, and what stands in those that are drawn. */
  private look(field: Field): void {
    const { truck, terrain } = field, present = new Set<BuiltSite>();
    this.around = field.land.sites(truck.x, truck.z, FAR).filter((s) => this.lit(s)).slice(0, MOST);
    for (const built of terrain.loadedSites()) {
      if (minor(built.site)) continue;
      present.add(built);
      if (this.known.has(built)) continue;
      const { site, root } = built, wounds = this.woundsOf(site), parts: Part[] = [];
      root.updateMatrixWorld();
      built.placed.forEach((thing, index) => {
        if (thing.name !== 'tanker' && !built.frail.some((f) => f.thing === thing)) return;
        const frail = built.frail.find((f) => f.thing === thing);
        parts.push({ thing: thing.name, index, matrix: thing.matrix.clone().premultiply(root.matrixWorld), box: kitExtras(thing.name).box, frail });
        if (frail && wounds.get(index)?.fallen !== undefined) terrain.fell(built, frail);
      });
      const assemblies = (ASSEMBLIES[site.kind] ?? []).flatMap((of, k) => {
        if (random(k, 1, site.seed + 5) > of.chance) return [];
        const p = this.at.set(of.u, 0, of.v).applyMatrix4(root.matrixWorld), matrix = field.compose(p.x, field.height(p.x, p.z), p.z, site.yaw + (of.yaw ?? 0));
        const pieces = of.pieces.map(({ at, turn = [0, 0, 0], scale = 1 }) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale)));
        return [{ of, matrix, pieces, index: 1000 + k * 20 }];
      });
      const windows: Known['windows'] = [];
      if (random(2, 0, site.seed + 3) < 0.75) built.facades.forEach(({ frame, size: [w, h, l] }, k) => {
        const world = frame.clone().premultiply(root.matrixWorld);
        for (let n = 0; n < 3; n++) {
          const r = (m: number) => random(k * 5 + n, m, site.seed + 77);
          if (r(1) > 0.34) continue;
          const side = Math.floor(r(2) * 4), out = side < 2 ? w / 2 : l / 2, along = (r(3) - 0.5) * 0.7 * (side < 2 ? l : w), high = 2 + Math.floor(r(4) * Math.min(9, h / 3.6)) * 3.4, s = side % 2 ? 1 : -1;
          const p = new THREE.Vector3(side < 2 ? s * (out + 0.25) : along, high, side < 2 ? along : s * (out + 0.25)).applyMatrix4(world), nrm = new THREE.Vector3(side < 2 ? s : 0, 0, side < 2 ? 0 : s).transformDirection(world);
          windows.push({ x: p.x, y: p.y, z: p.z, nx: nrm.x, nz: nrm.z, index: k * 5 + n });
        }
      });
      const pumps = site.kind === 'fuel' ? [-7.95, -5.05, -1.3].map((v) => new THREE.Vector3(-4.6, 0.6, v).applyMatrix4(root.matrixWorld)) : [];
      this.known.set(built, { site, built, parts, assemblies, windows, pumps });
    }
    for (const built of this.known.keys()) if (!present.has(built)) this.known.delete(built);
    for (let k = this.dark.length - 1; k >= 0; k--) if (this.dark[k].until < field.time) this.dark.splice(k, 1);
  }

  // ------------------------------------------------------------- evening

  private lights(field: Field, evening: number): void {
    const { time } = field;
    for (const site of this.around) {
      const r = (n: number) => random(n, 2, site.seed + 19), c = Math.cos(site.yaw), s = Math.sin(site.yaw), powered = this.powered(field, site.x, site.z), d = field.away(site.x, site.z), wounds = this.wounds.get(this.key(site));
      for (const [k, [u, v, high, what, size]] of LAMPS[site.kind]!.entries()) {
        // One after the other, and some never come back.
        const on = smooth(0.15 + 0.5 * r(k), 0.25 + 0.5 * r(k), evening);
        if (on <= 0 || r(k + 30) < 0.12) continue;
        const x = site.x + c * u + s * v, z = site.z - s * u + c * v, y = site.y + high;
        if (what === 'fire') {
          field.fire({ x, y: y - 0.3, z }, size, on, `${site.seed}${k}`);
          if (d < 900) field.lamp({ x, y: y + 0.4, z }, LIGHT.ember, 0.5 * on, 2, 11);
          continue;
        }
        if (!powered) continue;
        let glow = on, color = GLOW[what];
        if (what === 'red') glow *= smooth(-0.1, 0.5, Math.sin(time * 2.2 + r(k) * 6)); // aircraft beware
        else if (what === 'neon') {
          color = NEON[site.seed % NEON.length];
          const beat = random(Math.floor(time * 11), k, site.seed);
          glow *= Math.sin(time * 0.31 + r(k) * 9) > 0.35 ? (beat < 0.45 ? 0.15 : 0.9) : 1;
          if (d < 500) field.sound.loop(`neon ${site.seed}`, 'neon', { x, y, z }, 0.35 + 0.3 * +(glow < 0.5), 26);
        } else if (r(k + 60) < 0.2) glow *= random(Math.floor(time * 7), k, site.seed) < 0.2 ? 0.25 : 1;
        field.lamp({ x, y, z }, color, glow, size, what === 'white' || what === 'lamp' || what === 'neon' ? 17 : 0);
      }
      if (d < 260 && powered && !wounds?.size) field.sound.loop(`hum ${site.seed}`, 'hum', { x: site.x, y: site.y + 2, z: site.z }, 0.35 * evening, 30);
      if (site.kind === 'base' && powered && d < 2600) this.sweep(field, site, evening, c, s);
    }
  }

  /** The beams of a base. Caught in one of them, the truck wakes everything up. */
  private sweep(field: Field, site: Site, evening: number, c: number, s: number): void {
    const { time, truck } = field, alert = time - this.alarm < 25;
    for (const [k, [u, v]] of [[-40, -20], [78, 62]].entries()) {
      const x = site.x + c * u + s * v, z = site.z - s * u + c * v, from = { x, y: field.height(x, z) + 8.6, z };
      const toward = Math.atan2(truck.x - x, truck.z - z), idle = site.yaw + k * 2 + Math.sin(time * 0.16 + k * 2) * 1.9 + time * 0.05;
      const spot = searchlight(field, from, alert ? toward + 0.05 * Math.sin(time * 3 + k) : idle, alert ? clamp(8.6 / Math.max(20, field.away(x, z))) * 1.05 : 0.075, 0.9 * evening);
      if (!alert && Math.hypot(spot.x - truck.x, spot.z - truck.z) < 13) this.alarm = time;
    }
    if (alert) {
      field.sound.loop(`alarm ${site.seed}`, 'alarm', { x: site.x, y: site.y + 8, z: site.z }, 0.8, 130);
      for (const [u, v] of [[-44, -10], [-44, 10], [30, 0]]) field.lamp({ x: site.x + c * u + s * v, y: site.y + 3, z: site.z - s * u + c * v }, LIGHT.red, time * 2 % 1 < 0.5 ? 1 : 0.1, 2, 26);
    }
  }

  /** Lamps behind a few windows of an empty town. Somebody walks past them. They go out when one comes near. */
  private windows(field: Field, { site, windows }: Known, evening: number): void {
    const { eye, time } = field;
    for (const w of windows) {
      const dx = eye.x - w.x, dz = eye.z - w.z, d = Math.hypot(dx, dz), r = (n: number) => random(w.index, n, site.seed + 5), lap = Math.floor(time / 47 + r(1));
      if (dx * w.nx + dz * w.nz < 0 || d > 1500 || random(lap, w.index, site.seed) > 0.62) continue;
      const shy = smooth(45, 75, d), pace = ((time * (0.09 + 0.05 * r(2)) + r(3)) % 1) * 5 - 2; // passes, then a while without
      const seen = Math.exp(-((pace - 0.5) ** 2) * 30) * 0.85;
      const k = evening * shy * (0.9 + 0.1 * Math.sin(time * 9 + w.index)), haze = field.haze(d, 7000);
      if (k < 0.02) continue;
      field.puffs.add(w.x, w.y, w.z, { look: 'halo', size: 1 + spread(d), color: r(4) < 0.75 ? [2.5, 1.5, 0.55] : [0.8, 1.4, 2.2], alpha: k * (1 - seen), glow: 1, haze });
      if (d < 260) field.puffs.add(w.x - w.nz * (pace - 0.5) * 1.4, w.y - 0.2, w.z + w.nx * (pace - 0.5) * 1.4, { look: 'dust', size: 0.75, color: [0.01, 0.01, 0.012], alpha: seen * k, haze: 0 });
    }
  }

  // ------------------------------------------------------------- machines

  private work(field: Field, { site, built }: Known): void {
    const d = field.away(site.x, site.z);
    if (site.kind === 'pump' && d < 400) for (const [k, one] of built.rotors.entries()) {
      if (one.way !== 'beam' || !one.on) continue;
      const p = one.object.getWorldPosition(this.at);
      field.sound.loop(`pump ${site.seed}${k}`, 'creak', p, 0.32 * Math.max(0, Math.sin(one.turn)), 20, 0.55);
    }
    if (site.kind === 'wind' && d < 500) for (const [k, one] of built.rotors.entries()) if (one.on > 0.05) field.sound.loop(`blade ${site.seed}${k}`, 'gust', one.object.getWorldPosition(this.at), 0.3 * one.on * (0.6 + 0.4 * Math.sin(one.turn * 3)), 55, 0.7);
    // The mill still turns some days: smoke, dust, and stones going up the belt.
    if (site.kind === 'plant' && random(3, 0, site.seed) < 0.6) {
      const k = during(field.hour, 8.5, 18);
      if (k < 0.05) return;
      const c = Math.cos(site.yaw), s = Math.sin(site.yaw), world = (u: number, v: number, high: number) => ({ x: site.x + c * u + s * v, y: site.y + high, z: site.z - s * u + c * v });
      field.column(world(12, -40, 18), { height: 130, from: 5, to: 34, count: 20, rise: 5, color: SMOKE.pale, alpha: 0.55 * k, seed: site.seed & 63, lean: 0.8 });
      if (d < 420) {
        field.sound.loop(`mill ${site.seed}`, 'rumble', world(0, 0, 4), 0.55 * k, 60, 1.3);
        const base = world(-48, 0, 0), top = world(-33, 0, 9), yaw = Math.atan2(top.x - base.x, top.z - base.z), tilt = -Math.atan2(9, 15);
        base.y = field.height(base.x, base.z) + 0.6;
        field.stage.shape('box', this.m.compose(this.at.set((base.x + top.x) / 2, (base.y + top.y) / 2, (base.z + top.z) / 2), this.q.setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')), new THREE.Vector3(1.3, 0.22, 17.5)), undefined, [0.5, 0.45, 0.42, 0]);
        for (const t of [0.35, 0.75]) { const x = base.x + (top.x - base.x) * t, z = base.z + (top.z - base.z) * t, y = base.y + (top.y - base.y) * t, g = field.height(x, z); field.stage.shape('box', this.m.makeScale(0.3, y - g, 0.3).setPosition(x, (y + g) / 2, z), undefined, [0.6, 0.5, 0.45, 0]); }
        for (let n = 0; n < 12; n++) {
          const u = (field.time * 0.05 + n / 12) % 1, fall = u > 0.94 ? (u - 0.94) / 0.06 : 0, t = Math.min(u / 0.94, 1);
          field.stage.shape((['rock_a', 'rock_b', 'rock_c'] as const)[n % 3], field.stage.pose(base.x + (top.x - base.x) * (t + fall * 0.06), base.y + 0.35 + (top.y - base.y) * t - 6 * fall * fall, base.z + (top.z - base.z) * (t + fall * 0.06), n, fall * 4, n, 0.32));
        }
        const p = top; field.cloud({ x: p.x, y: p.y - 6, z: p.z }, (field.time * 0.4 % 1) * 2, { size: 2.4, life: 2, count: 5, alpha: 0.4 });
      }
    }
  }

  // ------------------------------------------------------------- shocks

  private near(field: Field, known: Known, dt: number): void {
    const { site, built, parts, assemblies, pumps } = known, wounds = this.woundsOf(site), { time, truck } = field;
    for (const part of parts) {
      const wound = wounds.get(part.index), heavy = HEAVY.includes(part.thing);
      if (wound?.fallen === undefined && truck.speed + this.fast > 5 && this.fast > 5 && (!wound || time - wound.at > 1.5) && field.touching(part.matrix, part.box, 0.35)) {
        const next: Wound = wound ?? { at: time, hits: 0, x: truck.x, z: truck.z };
        next.hits++; next.x = truck.x; next.z = truck.z;
        if (!wound || !['tanker'].includes(part.thing)) next.at = time;
        wounds.set(part.index, next);
        field.sound.play('bang', truck, 1.1, 60, heavy ? 0.6 : 1);
        const down = heavy ? this.fast > 13 || next.hits > 1 : part.thing !== 'tanker';
        if (down && part.frail) {
          next.fallen = time + (heavy ? 0.6 : 0);
          next.yaw = Math.atan2(part.matrix.elements[12] - truck.x, part.matrix.elements[14] - truck.z);
          field.terrain.fell(built, part.frail);
          if (!heavy) { field.drop(part.thing, part.matrix, { x: truck.vx * 0.8, y: 3, z: truck.vz * 0.8 }); if (part.thing === 'generator') this.cut(field, site.x, site.z, site.radius + 30, 1e9); }
          else field.sound.play('creak', truck, 1.3, 90, 0.6);
          if (part.thing === 'radiotower') this.cut(field, site.x, site.z, site.radius + 30, 600);
        }
      }
      if (wound) this.wound(field, part, wound, dt);
    }
    // A blade stops for good when its mast is struck.
    for (const [k, one] of built.rotors.entries()) if (one.way === 'wind') {
      const index = 2000 + k, p = one.object.getWorldPosition(this.at), wound = wounds.get(index);
      if (!wound && this.fast > 9 && field.away(p.x, p.z) < 6.4) { wounds.set(index, { at: time, hits: 1, x: p.x, z: p.z }); field.sound.play('bang', p, 1.4, 90, 0.5); }
      if (!wound) continue;
      const age = time - wound.at;
      one.on = Math.max(0, one.on - dt * 0.18);
      if (age < 9) { this.sparks(field, p, age, 14); if (one.on > 0.02) field.sound.loop(`stop ${index}`, 'creak', p, 0.9, 70, 0.7); }
      field.column(p, { height: 60, from: 2.5, to: 14, count: 14, rise: 5, color: SMOKE.black, alpha: 0.8 * smooth(120, 60, age), age, fire: smooth(40, 10, age) });
    }
    for (const [k, pump] of pumps.entries()) {
      const index = 3000 + k, wound = wounds.get(index);
      if (!wound && this.fast > 7 && field.touching(this.m.makeRotationY(site.yaw).setPosition(pump), [-0.35, -0.6, -0.5, 0.35, 1.6, 0.5], 0.7)) wounds.set(index, { at: time, hits: 1, x: pump.x, z: pump.z });
      if (!wound) continue;
      const age = time - wound.at;
      if (age < 1.2) this.sparks(field, pump, age, 1.2);
      else { field.blast(pump, age - 1.2, dt, 4.5, k + 3); field.fire(pump, 3.4, smooth(150, 100, age) * smooth(1.2, 3, age), `pump${index}`); field.column({ x: pump.x, y: pump.y + 2, z: pump.z }, { height: 170, from: 2, to: 30, count: 24, rise: 9, color: SMOKE.black, alpha: 0.85 * smooth(190, 120, age), age: age - 1.2, fire: 0.6 }); }
      if (age > 1.2 && age < 1.5 && k === 0) this.cut(field, site.x, site.z, site.radius, 900);
    }
    for (const one of assemblies) this.assembly(field, one, wounds);
  }

  private sparks(field: Field, at: { x: number; y: number; z: number }, age: number, life: number): void {
    if (age > life) return;
    for (let k = 0; k < 14; k++) {
      const turn = field.time * 1.9 + k * 0.137, u = turn % 1, lap = Math.floor(turn), a = random(k, lap, 7) * 6.28, v = 2 + 4 * random(k, lap, 9), t = u * 0.9;
      if (random(lap, k, 3) > 0.7) continue;
      const x = at.x + Math.sin(a) * v * t, y = at.y + (3 * random(k, lap, 5)) * t - 4.9 * t * t, z = at.z + Math.cos(a) * v * t;
      field.puffs.beam({ x: x - Math.sin(a) * 0.16, y: y + 0.12, z: z - Math.cos(a) * 0.16 }, { x, y, z }, { look: 'halo', size: 0.06, color: [3, 2.2, 1.1], alpha: 1 - u, glow: 1 });
    }
    const flash = random(Math.floor(field.time * 13), 1, 2);
    if (flash > 0.6) field.lamp(at, [1.8, 2.2, 3], 1, 2.4, 9);
    field.sound.loop(`sparks ${Math.round(at.x)}`, 'sparks', at, 0.7, 30);
  }

  private wound(field: Field, { thing, matrix, box, index }: Part, wound: Wound, dt: number): void {
    const { time } = field, age = time - wound.at, e = matrix.elements, x = e[12], y = e[13], z = e[14], high = box[4] * Math.hypot(e[4], e[5], e[6]);
    if (thing === 'tanker') {
      // Heard first, then not at all any more.
      const p = { x, y: y + 1.4, z };
      if (age < 6) {
        field.sound.loop(`leak ${index}`, 'steam', p, 0.9, 30, 1.2);
        for (let k = 0; k < 9; k++) { const u = (time * 1.6 + k / 9) % 1; field.puffs.add(x + (wound.x - x) * 0.5 * (1 + u), y + 1.2 + u * 1.2, z + (wound.z - z) * 0.5 * (1 + u), { look: 'wisp', size: 0.5 + 2.4 * u, spin: k, color: SMOKE.white, alpha: 0.6 * (1 - u) }); }
      } else {
        field.blast(p, age - 6, dt, 11, 7);
        field.fire(p, 5, smooth(200, 140, age), `tanker${index}`);
        field.column(p, { height: 330, from: 4, to: 60, count: 34, rise: 12, color: SMOKE.black, alpha: 0.9 * smooth(260, 160, age), age: age - 6, fire: 0.8 });
      }
      return;
    }
    if (thing === 'generator') { if (age < 5) this.sparks(field, { x, y: y + 0.6, z }, age, 5); return; }
    if (thing === 'cistern') { if (age < 2.5) this.splash(field, { x, y, z }, age, 2.5); return; }
    const water = thing === 'watertower', grain = thing.startsWith('silo');
    if (wound.fallen === undefined || time < wound.fallen) {
      if (wound.fallen !== undefined) field.stage.put(thing, matrix);
      if (water && age < 80) {
        // Three jets, weaker and weaker.
        const force = smooth(80, 20, age);
        for (let j = 0; j < 3; j++) {
          const a = j * 2.2 + index, from = high * (0.62 + 0.05 * j), v = (2 + j) * (0.4 + 0.6 * force);
          for (let k = 0; k < 12; k++) {
            const t = ((time * 1.1 + k / 12 + j * 0.3) % 1) * 1.75, r = 3 + v * t, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, py = y + from - 4.9 * t * t;
            if (py > y) field.puffs.add(px, py, pz, { look: k % 2 ? 'drop' : 'wisp', size: 0.35 + 0.5 * t, spin: k, color: [0.75, 0.85, 0.95], alpha: 0.75 * force });
          }
        }
        field.sound.loop(`jet ${index}`, 'water', { x, y: y + 3, z }, 0.9 * force, 26);
      }
      if (grain && age < 45) {
        const force = smooth(45, 25, age), a = Math.atan2(wound.x - x, wound.z - z), heap = smooth(0, 40, age);
        for (let k = 0; k < 16; k++) { const u = (time * 1.5 + k / 16) % 1; field.puffs.add(x + Math.sin(a) * (1.9 + 1.2 * u), y + 2.4 - 2.4 * u * u, z + Math.cos(a) * (1.9 + 1.2 * u), { look: 'dust', size: 0.5 + 0.5 * u, spin: k, color: [0.72, 0.5, 0.2], alpha: 0.95 * force }); }
        this.heap(field, x + Math.sin(a) * 2.9, z + Math.cos(a) * 2.9, 0.4 + 2 * heap);
        field.sound.loop(`grain ${index}`, 'sand', { x, y, z }, 0.7 * force, 20, 1.5);
      } else if (grain) this.heap(field, x + Math.sin(Math.atan2(wound.x - x, wound.z - z)) * 2.9, z + Math.cos(Math.atan2(wound.x - x, wound.z - z)) * 2.9, 2.4);
      if (thing === 'radiotower') this.sparks(field, { x, y: y + 2, z }, age, 6);
      return;
    }
    // It turns around its foot, slowly then very fast.
    const fall = time - wound.fallen, last = high > 25 ? 3.6 : 2.2, u = Math.min(1, fall / last), yaw = wound.yaw ?? 0, reach = high * 0.93;
    const hx = x + Math.sin(yaw) * reach, hz = z + Math.cos(yaw) * reach, drop = Math.atan2(field.height(hx, hz) - y + 1.2, reach), angle = (Math.PI / 2 - drop) * u ** 2.6 + (u >= 1 ? 0.012 * Math.exp(-(fall - last) * 5) * Math.sin(fall * 30) : 0);
    this.q.setFromAxisAngle(this.at.set(Math.cos(yaw), 0, -Math.sin(yaw)), angle);
    const lying = this.m.makeRotationFromQuaternion(this.q).setPosition(x, y, z).multiply(this.n.copy(matrix).setPosition(0, 0, 0));
    field.stage.put(thing, lying);
    if (u < 1) return;
    const after = fall - last;
    if (after - dt <= 0) { field.sound.play('blast', { x: hx, y, z: hz }, 1.1, 120, 1.5); field.sound.play('bang', { x: hx, y, z: hz }, 1.5, 120, 0.4); field.shake = Math.max(field.shake, clamp(1.1 - field.away(hx, hz) / 90)); }
    for (const t of [0.35, 0.7, 1]) field.cloud({ x: x + (hx - x) * t, y: field.height(x + (hx - x) * t, z + (hz - z) * t), z: z + (hz - z) * t }, after, { size: 6 + 5 * t, life: 7, seed: index + t * 10, count: 9 });
    if (water) this.splash(field, { x: hx, y: field.height(hx, hz), z: hz }, after, 5, 3.5);
    if (grain) { this.heap(field, hx, hz, 3 * smooth(0, 1.5, after)); }
    field.solid(wound, this.n.makeRotationFromQuaternion(this.q.setFromAxisAngle(this.at.set(0, 1, 0), yaw)).setPosition(x, y, z), [box[0] * 0.8, 0, 1, box[3] * 0.8, 1.8, reach]);
  }

  private heap(field: Field, x: number, z: number, size: number): void {
    if (size < 0.2) return;
    field.stage.shape('rock_a', this.m.makeScale(size * 1.3, size * 0.62, size * 1.3).setPosition(x, field.height(x, z), z), undefined, [2.1, 1.35, 0.5, 0]);
  }

  private splash(field: Field, at: { x: number; y: number; z: number }, age: number, life: number, size = 1): void {
    if (age > life) return;
    if (age < 0.1) field.sound.play('water', at, 1.3, 60, 0.8);
    for (let k = 0; k < 40; k++) {
      const a = random(k, 1, 3) * 6.28, v = (2 + 5 * random(k, 2, 3)) * size ** 0.6, t = age, px = at.x + Math.sin(a) * v * Math.min(t, 1.4), py = at.y + 0.3 + v * 0.9 * t - 4.9 * t * t, pz = at.z + Math.cos(a) * v * Math.min(t, 1.4);
      if (py < at.y) continue;
      field.puffs.add(px, py, pz, { look: k % 3 ? 'wisp' : 'drop', size: (0.4 + 0.9 * random(k, 3, 3)) * size, spin: k, color: [0.78, 0.87, 0.95], alpha: 0.8 * smooth(1.6, 0.6, t) });
    }
  }

  private assembly(field: Field, { of, matrix, pieces, index }: Known['assemblies'][number], wounds: Map<number, Wound>): void {
    const { time, truck } = field, e = matrix.elements, wound = wounds.get(index);
    if (field.away(e[12], e[14]) > 240) return;
    if (!wound && truck.speed > 3 && field.touching(matrix, of.box, 0.15)) {
      wounds.set(index, { at: time, hits: 1, x: truck.vx, z: truck.vz });
      field.sound.play(of.sound, truck, 1, 50, 1);
      if (of.sound === 'crack') for (let k = 1; k < 4; k++) field.sound.play('rattle', truck, 0.7, 40, 1.3 + 0.2 * k, 0.07 * k);
      field.sound.play('bang', truck, 0.5, 40, 1.4);
    }
    const age = wound ? time - wound.at : 0;
    pieces.forEach((own, k) => {
      const piece = of.pieces[k], place = this.m.multiplyMatrices(matrix, own);
      if (wound) {
        // Thrown with the truck, then down on the ground.
        const r = (n: number) => random(k, n, index), f: Flying = { vx: wound.x * (0.5 + 0.7 * r(1)) + (r(2) - 0.5) * 5, vy: 2 + 6 * r(3), vz: wound.z * (0.5 + 0.7 * r(1)) + (r(4) - 0.5) * 5, spin: (r(5) - 0.5) * 14 };
        const p = place.elements, x0 = p[12], y0 = p[13], z0 = p[14], ground = field.height(x0 + f.vx, z0 + f.vz) + 0.08, lands = (f.vy + Math.sqrt(Math.max(0, f.vy ** 2 + 19.6 * Math.max(0, y0 - ground)))) / 9.8, t = Math.min(age, lands), slide = age > lands ? 1 - Math.exp(-(age - lands) * 3) : 0;
        const x = x0 + f.vx * (t + slide * 0.22), z = z0 + f.vz * (t + slide * 0.22);
        if (slide) {
          // Flat on its largest face.
          own.decompose(this.at, this.q, this.size);
          const { x: sx, y: sy, z: sz } = this.size, thin = Math.min(sx, sy, sz);
          field.laid(x, z, f.spin * t, place, 0.05 + thin * +(piece.name === 'box') * 0.5).multiply(this.n.makeRotationFromEuler(new THREE.Euler(thin === sz && sz < sy ? Math.PI / 2 : 0, 0, thin === sx && sx < sy ? Math.PI / 2 : 0))).scale(this.size);
        } else {
          this.q.setFromEuler(new THREE.Euler(f.spin * t, f.spin * 0.6 * t, f.spin * 0.7 * t));
          this.n.makeRotationFromQuaternion(this.q);
          this.n.multiply(place.setPosition(0, 0, 0));
          place.copy(this.n).setPosition(x, y0 + f.vy * t - 4.9 * t * t, z);
        }
      }
      if (piece.shape) field.stage.shape(piece.name as ShapeName, place, piece.wave ? [piece.wave * field.weather.gust, time * 5 + k, wound ? 0 : 1, 0] : undefined, piece.tint);
      else field.stage.put(piece.name, place);
    });
    if (of.sound === 'flap' && !wound) field.sound.loop(`cloth ${index}`, 'flap', { x: e[12], y: e[13] + 1.5, z: e[14] }, 0.25 * field.weather.gust, 12);
  }

  /** A power pole struck by the truck: sparks, and no light for half a kilometre around. */
  private poles(field: Field): void {
    const { time, truck } = field;
    if (this.fast > 8 && time - this.struck > 6) for (const { site } of field.terrain.loadedSites()) {
      if (site.kind !== 'power' || Math.abs(site.x - truck.x) > 4 || Math.abs(site.z - truck.z) > 4 || Math.hypot(site.x - truck.x, site.z - truck.z) > truck.half.x + 1.5) continue;
      this.struck = time;
      this.pole.set(site.x, site.y + 8.6, site.z);
      this.cut(field, site.x, site.z, 900, 240);
      field.sound.play('crack', this.pole, 1.4, 60, 1);
    }
    if (time - this.struck < 6) this.sparks(field, this.pole, time - this.struck, 6);
  }
  private readonly pole = new THREE.Vector3();
}
