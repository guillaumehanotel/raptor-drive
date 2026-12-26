import * as THREE from 'three';
import type { Lane } from '../../atlas';
import { during, smooth } from '../climate';
import { deckOf } from '../driver';
import { LIGHT, SMOKE, type Field } from '../field';
import type { Context, EventKind, Happening, Spot } from '../types';
import type { Land } from '../land';
import { between, one, rolls } from './util';

const RAIL = 0.14; // m, top of the rails above their bed
const REACH = 2600;
const GAP = 1.1;
type Variant = 'freight' | 'military' | 'burning' | 'ghost' | 'dead' | 'spilling';
interface Wagon { name: string; half: number; load?: (field: Field, deck: THREE.Matrix4, k: number, near: number, h: Happening) => void }

const scratch = new THREE.Matrix4(), tilt = new THREE.Matrix4(), offset = new THREE.Matrix4();
const on = (base: THREE.Matrix4, x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, scale = 1) => offset.copy(base).multiply(scratch.makeTranslation(x, y, z)).multiply(tilt.makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))).scale(new THREE.Vector3(scale, scale, scale));
const plate = (base: THREE.Matrix4, x: number, y: number, z: number, sx: number, sy: number, sz: number) => offset.copy(base).multiply(scratch.makeTranslation(x, y, z)).scale(new THREE.Vector3(sx, sy, sz));

/** A tank lying along the wagon. */
function tank(field: Field, deck: THREE.Matrix4, dark: number): void {
  const m = offset.copy(deck).multiply(scratch.makeTranslation(0, 1.35, 0)).multiply(tilt.makeRotationX(Math.PI / 2)).scale(new THREE.Vector3(2.6, 17.4 / 0.02, 2.6));
  field.stage.shape('plate', m, undefined, [dark, dark * 0.92, dark * 0.84, 0]);
  for (const z of [-6.5, 0, 6.5]) field.stage.shape('box', plate(deck, 0, 0.35, z, 2.3, 0.7, 0.5), undefined, [0.09, 0.07, 0.06, 0]);
  field.stage.shape('box', plate(deck, 0, 2.75, 0, 0.9, 0.35, 0.9), undefined, [dark * 0.8, dark * 0.7, dark * 0.62, 0]);
}
const FLAT = 10.66;
const flat = (load: Wagon['load']): Wagon => ({ name: 'flatwagon', half: FLAT, load });
const cars = (names: string[]): Wagon => flat((field, deck, k) => { for (const [n, z] of [-6.6, 0, 6.6].entries()) if (field.roll(k * 7 + n, 11) < 0.85) field.car(one(field.roll(k * 7 + n, 12), names), on(deck, 0, 0, z, n % 2 ? Math.PI : 0)); });
const armour: Wagon = flat((field, deck, k) => { const heavy = field.roll(k, 21) < 0.5; if (heavy) field.stage.put('tank', on(deck, 0, 0, 0, k % 2 ? Math.PI : 0)); else for (const z of [-5, 4.6]) { if (field.roll(k, 22) < 0.5) field.stage.put('tank_light', on(deck, 0, 0, z)); else field.car('armored', on(deck, 0, 0, z)); } });
const heap = ['drum', 'barrel', 'pallet', 'drum_red', 'log', 'cistern'];
const goods: Wagon = flat((field, deck, k, near) => { if (near > 700) return; for (let n = 0; n < 12; n++) field.stage.put(one(field.roll(k * 13 + n, 31), heap), on(deck, (n % 2 ? 0.65 : -0.65), 0, -8.4 + Math.floor(n / 2) * 3.3, field.roll(k * 13 + n, 32) * 0.6)); });
/** Open boxes full of them, only the shoulders come out. */
const dead: Wagon = flat((field, deck, k, near) => {
  const tint = one(field.roll(k, 41), [[0.22, 0.09, 0.05, 0], [0.12, 0.15, 0.17, 0], [0.2, 0.17, 0.12, 0]] as const);
  for (const z of [-5.1, 5.1]) {
    for (const x of [-1.25, 1.25]) field.stage.shape('box', plate(deck, x, 0.72, z, 0.1, 1.44, 9.4), undefined, tint);
    for (const e of [-4.7, 4.7]) field.stage.shape('box', plate(deck, 0, 0.72, z + e, 2.5, 1.44, 0.1), undefined, tint);
    if (near < 900) for (let n = 0; n < 15; n++) field.zombies.figure(-1, on(deck, (field.roll(k * 40 + n, 42) - 0.5) * 1.9, 0.05 + 0.12 * Math.abs(Math.sin(field.time * 2 + n)), z - 4.2 + n * 0.6, field.roll(k * 40 + n, 43) * 6.28), 'idle', field.time + n * 0.37, k * 40 + n);
  }
});
const box: Wagon = { name: 'boxwagon', half: FLAT }, well: Wagon = { name: 'wellwagon', half: 10.96 };
const tanks = (burning: number, count: number): Wagon[] => Array.from({ length: count }, (_, k) => flat((field, deck, _k, near) => {
  tank(field, deck, k === burning ? 0.05 : 0.17);
  if (k !== burning) return;
  const p = new THREE.Vector3(0, 2.6, 0).applyMatrix4(deck);
  field.fire(p, 5.2, 1, 'wagon');
  if (near < 900) { field.fire(new THREE.Vector3(0, 1.6, 6).applyMatrix4(deck), 3, 0.8, 'wagon2'); field.fire(new THREE.Vector3(0, 1.8, -5.5).applyMatrix4(deck), 3.6, 0.9, 'wagon3'); }
}));

function wagonsOf(variant: Variant, roll: (n: number) => number): Wagon[] {
  const count = Math.round(between(roll(1), 10, variant === 'freight' ? 40 : 22));
  if (variant === 'burning') return tanks(Math.floor(count * 0.35), count);
  const from: Wagon[] = variant === 'military' ? [armour, armour, armour, box] : variant === 'dead' ? [dead, dead, dead, box] : variant === 'spilling' ? [goods, goods, box] : variant === 'ghost' ? [box, flat(undefined), well] : [box, well, box, cars(['pickup50', 'pickup70', 'pickup90']), goods, well, flat(undefined)];
  return Array.from({ length: count }, (_, k) => one(roll(k + 10), from));
}

/** On the railway of the row nearest to the truck. */
const beside: NonNullable<EventKind['place']> = (c, _spot, roll, land) => {
  const [way] = land.railways(c.truck.x, c.truck.z, REACH);
  if (!way) return null;
  const dir = roll(3) < 0.5 ? -1 : 1;
  return { x: way.lane.x, y: way.lane.y, z: way.lane.z, yaw: way.lane.yaw, data: { row: way.row, dir, from: way.at - dir * between(roll(4), 1500, 2300) } };
};

function train(variant: Variant, h: Happening, field: Field) {
  const roll = rolls(h), { row, dir = 1, from = 0 } = h.data, wagons = wagonsOf(variant, roll), rails = (at: number) => field.atlas.rails(row, at) as Lane;
  const speed = variant === 'freight' ? between(roll(5), 13, 27) : variant === 'ghost' ? 16 : between(roll(5), 12, 21), locos = variant === 'freight' && wagons.length > 24 ? 2 : 1;
  const all: Wagon[] = [...Array.from({ length: locos }, () => ({ name: 'loco', half: 11.38 })), ...wagons], length = all.reduce((sum, w) => sum + w.half * 2 + GAP, 0), owners = all.map(() => ({})), m = new THREE.Matrix4(), deck = new THREE.Matrix4();
  // `front` and `x` are places along the line, see `Lane.stride`.
  let front = from, horn = 0, dropped = 0, thrown = 0, hit = 0;
  const smoke = Array.from({ length: 46 }, () => ({ x: 0, y: 0, z: 0, born: -100 }));
  let puffed = 0;
  return { update: (age: number, dt: number) => {
    if (field.blockedRows.has(row)) return false;
    const { truck, stage, time } = field;
    front = from + dir * speed * age * 0.985;
    let x = front, nearest = Infinity, nearestX = front, nearestZ = h.z;
    for (const [k, w] of all.entries()) {
      const head = rails(x);
      if (!head) return;
      const middle = x - dir * w.half * head.stride, lane = rails(middle);
      x = middle - dir * (w.half + GAP) * lane.stride;
      const d = field.away(lane.x, lane.z);
      if (d < nearest) { nearest = d; nearestX = lane.x; nearestZ = lane.z; }
      if (d > stage.limit + 200) continue;
      // Between its two bogies, so that it follows the curve and the slope.
      const reach = w.half * 0.65, a = rails(middle + reach), b = rails(middle - reach), yaw = Math.atan2(a.x - b.x, a.z - b.z) + (dir < 0 ? Math.PI : 0), pitch = -Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)) * dir;
      const rock = d < 300 ? 0.008 * Math.sin(time * 5.1 + k * 1.7) : 0;
      m.copy(stage.pose((a.x + b.x) / 2, (a.y + b.y) / 2 + RAIL, (a.z + b.z) / 2, yaw, pitch, rock));
      stage.put(w.name, m);
      if (w.load) w.load(field, deck.copy(m).multiply(scratch.makeTranslation(0, deckOf('flatwagon'), 0)), k, d, h);
      if (d < 120) {
        const shape = field.boxOf(w.name), full = w.load ? [shape[0], 0, shape[2], shape[3], Math.max(shape[4], 2.6), shape[5]] : shape;
        field.solid(owners[k], m, full, true);
        if (d < 40 && time - hit > 1.2 && field.touching(m, full, 0.15)) { hit = time; field.sound.play('bang', { x: lane.x, y: lane.y, z: lane.z }, 1.6, 90, 0.5); field.shake = 1; }
      }
      if (variant === 'spilling' && w.load && d < 150 && age - dropped > 1.1 && field.roll(Math.floor(age * 3), k) < 0.25) {
        dropped = age;
        const p = on(deck, 1.7 * (field.roll(k, Math.floor(age)) < 0.5 ? -1 : 1), 0.4, 6 * (field.roll(k, 9) - 0.5)).clone(), v = speed * 0.8 * dir;
        field.drop(one(field.roll(Math.floor(age * 7), 3), ['drum', 'barrel', 'pallet', 'log']), p, { x: v * Math.sin(lane.yaw), y: 1, z: v * Math.cos(lane.yaw) });
      }
      // Where it crosses the road, a door gives way.
      if (variant === 'spilling' && w.load && !h.data.lost && k > 3 && lane.crossing.away < 9 && d < 700 && d > 45) {
        h.data.lost = 1;
        field.sound.play('bang', lane, 1.4, 160, 0.6);
        const [crossing] = field.land.crossings(lane.x, lane.z, 60);
        if (crossing) field.spawn('lost-goods', { x: crossing.x + 12 * Math.sin(crossing.yaw), z: crossing.z + 12 * Math.cos(crossing.yaw) }, (all.length - k) * (w.half * 2 + GAP) / speed * 0.2);
      }
      if (variant === 'dead' && w.load && d < 55 && thrown < 12 && age - dropped > 0.8) {
        dropped = age; thrown++;
        const side = Math.sign((truck.x - lane.x) * Math.cos(lane.yaw) - (truck.z - lane.z) * Math.sin(lane.yaw)) || 1, px = lane.x + Math.cos(lane.yaw) * side * 4, pz = lane.z - Math.sin(lane.yaw) * side * 4;
        if (field.zombies.summon(new THREE.Vector3(px, field.height(px, pz), pz), { hunt: 20 })) field.cloud({ x: px, y: field.height(px, pz), z: pz }, 0.2, { size: 2, life: 2 });
      }
      if (d < 420 && field.steep(lane.x, lane.z, 6) < 2) {
        const u = time * 1.7 + k * 0.61, lap = Math.floor(u), r = field.roll(lap, k), age1 = u - lap;
        field.puffs.add(lane.x + (r - 0.5) * 5, lane.y + 0.6 + age1 * 1.2, lane.z + (field.roll(lap, k + 50) - 0.5) * 5, { look: 'dust', size: 2 + 4 * age1, spin: r * 6, color: field.dust(lane.x, lane.z), alpha: 0.28 * (1 - age1) });
      }
    }
    const { x: fx, y: fy, z: fz, yaw: along } = rails(front), yaw = along + (dir < 0 ? Math.PI : 0), nose = { x: fx, y: fy + 3.4, z: fz }, d = field.away(fx, fz);
    h.at.x = nearestX; h.at.z = nearestZ;
    if (variant !== 'ghost') {
      const lit = Math.max(0.5, field.night);
      field.lamp(nose, LIGHT.head, lit, 1.6, 0);
      if (field.night > 0.2) field.puffs.beam(nose, { x: fx + Math.sin(yaw) * 70, y: fy + 0.6, z: fz + Math.cos(yaw) * 70 }, { look: 'beam', size: 9, color: LIGHT.head, alpha: 0.2 * field.night, glow: 1 });
    }
    // Diesel smoke, left where it was made.
    const every = 0.33;
    if (age - puffed > every) { puffed = age; const oldest = smoke.reduce((p, q) => (q.born < p.born ? q : p)); Object.assign(oldest, { x: fx - Math.sin(yaw) * 14, y: fy + 4.9, z: fz - Math.cos(yaw) * 14, born: age }); }
    const wind = field.weather.direction, haze = field.haze(field.from(fx, fy + 10, fz), 6000);
    for (const [k, s] of smoke.entries()) { const a = age - s.born; if (a > 15) continue; const size = 1.4 + 1.1 * a; field.puffs.add(s.x + wind.x * a * 2.2, s.y + 7 * (1 - Math.exp(-a * 0.5)) + a * 0.5, s.z + wind.y * a * 2.2, { look: k % 2 ? 'smoke' : 'dust', size, spin: k + a * 0.1, color: variant === 'burning' ? SMOKE.grey : SMOKE.black, alpha: 0.75 * smooth(0, 0.3, a) * (1 - a / 15) ** 1.4, haze }); }
    if (variant === 'burning') {
      const at = front - dir * ((Math.floor(wagons.length * 0.35) + locos) * (FLAT * 2 + GAP) + 12), lane = rails(at);
      if (lane) for (let k = 0; k < 40; k++) { const a = ((time * 2.6 + k) % 40) / 2.6, born = rails(at - dir * speed * a); if (!born) continue; field.puffs.add(born.x + wind.x * a * 3, born.y + 5 + 15 * (1 - Math.exp(-a * 0.24)), born.z + wind.y * a * 3, { look: 'smoke', size: 3 + 1.7 * a, spin: k * 2.1, color: a < 0.7 ? [0.6, 0.2, 0.05] : SMOKE.black, alpha: 0.85 * (1 - a / 15.4) ** 1.2, haze }); }
    }
    // The ground says it before the ears.
    const feel = smooth(75, 8, nearest);
    if (feel > 0) { field.shake = Math.max(field.shake, 0.3 * feel * (0.75 + 0.25 * Math.sin(time * 7))); }
    const heard = { x: nearestX, y: h.y + 2, z: nearestZ };
    field.sound.loop(`train ${h.id}`, 'train-pass', heard, variant === 'ghost' ? 0.7 : 1.1, 95, 0.75 + speed / 80);
    field.sound.loop(`loco ${h.id}`, 'engine', { x: fx, y: fy + 3, z: fz }, variant === 'ghost' ? 0 : 1.2, 130, 0.42);
    if (field.roll(Math.floor(time * 0.7), 8) < 0.12) field.sound.loop(`squeal ${h.id}`, 'creak', heard, 0.35, 60, 2);
    if (variant !== 'ghost') {
      // At each road, and when the truck stands close to the rails.
      const to = rails(front + dir * speed * 11).crossing.away < speed * 2, danger = nearest > 60 && d < 420 && field.land.railways(truck.x, truck.z, 16).some((r) => r.row === row);
      if ((to || danger || age < 0.1) && time - horn > (danger ? 6 : 14)) { horn = time; field.sound.play('train-horn', nose, 1.6, 420, 0.94 + 0.1 * roll(7), Math.min(4, d / 340)); }
    }
    if (nearest > 3200 && age > 60) return false;
    field.trains.set(row, { front, back: x, dir, time });
    void dt;
  } };
}

const running = (variant: Variant, weight: (c: Context) => number, more: Partial<EventKind> = {}): EventKind => ({
  type: `${variant}-train`, family: 'train', scale: 'regional', every: 420, duration: 420, range: 9000, weight, place: beside, act: (h, field) => train(variant, h, field), ...more,
});

export const TRAINS: EventKind[] = [
  running('freight', () => 3),
  running('military', () => 0.8, { every: 1500 }),
  running('burning', () => 0.7, { every: 1800 }),
  running('ghost', (c) => 3 * during(c.hour, 21, 4.5), { every: 1500 }),
  running('dead', () => 0.9, { every: 1500, undead: true }),
  running('spilling', () => 0.9, { every: 1500 }),
  // One that will not arrive. Nothing runs on this line any more.
  { type: 'derailed-train', family: 'train', scale: 'regional', every: 3600, duration: 1e6, lasting: true, range: 3200, weight: () => 0.8, place: (c, _spot, roll, land) => derailment(c, roll, land), act: (h, field) => {
    const roll = rolls(h), { row, dir = 1 } = h.data, rails = (at: number) => field.atlas.rails(row, at) as Lane, owners: object[] = [], still: { name: string; m: THREE.Matrix4 }[] = [];
    let x = h.data.at;
    for (let k = 0; k < 11; k++) {
      const lane = rails(x), half = k ? FLAT : 11.38, out = Math.max(0, 1 - k / 7), side = k % 2 ? 1 : -1, turn = k === 0 ? 0.35 : side * out * between(roll(k), 0.5, 1.15), off = k === 0 ? 5 : side * out * 3.4;
      const px = lane.x + Math.cos(lane.yaw) * off, pz = lane.z - Math.sin(lane.yaw) * off, over = k === 0 ? 1.25 : out > 0.25 && roll(k + 20) < 0.45 ? side * 1.45 : 0;
      const m = field.laid(px, pz, lane.yaw + (dir < 0 ? Math.PI : 0) + turn, undefined, over ? 1.25 : out ? 0 : RAIL, over || out ? field.height(px, pz) : lane.y);
      if (over) m.multiply(new THREE.Matrix4().makeRotationZ(over));
      still.push({ name: k ? one(roll(k + 40), ['boxwagon', 'wellwagon', 'flatwagon', 'boxwagon']) : 'loco', m });
      owners.push({});
      x -= dir * (half * (out ? 1.15 : 2) + GAP) * lane.stride;
    }
    const engine = new THREE.Vector3(0, 3, 4).applyMatrix4(still[0].m), scattered = Array.from({ length: 16 }, (_, k) => { const lane = rails(h.data.at - dir * roll(k + 60) * 90), off = (roll(k + 80) - 0.5) * 34; return { name: one(roll(k + 100), ['drum', 'barrel', 'pallet', 'container_grey', 'log', 'container_red']), m: field.laid(lane.x + Math.cos(lane.yaw) * off, lane.z - Math.sin(lane.yaw) * off, roll(k + 120) * 6) }; });
    return { update: (age) => {
      field.blockedRows.add(row);
      field.blocks.push({ x: h.x, z: h.z });
      for (const [k, { name, m }] of still.entries()) { field.stage.put(name, m); if (field.away(m.elements[12], m.elements[14]) < 120) field.solid(owners[k], m, field.boxOf(name)); }
      for (const { name, m } of scattered) field.stage.put(name, m);
      field.column(engine, { height: 420, from: 4, to: 62, count: 34, rise: 11, color: SMOKE.black, alpha: 0.85 * smooth(2400, 1200, age), fire: 0.7, seed: 9 });
      field.fire(engine, 4.5, smooth(1500, 700, age), h.id);
      if (age < 1) field.sound.play('train-horn', h, 0, 1);
      if (age > 30 && !h.data.birds) { h.data.birds = 1; field.spawn('vultures', { x: h.x + 10, z: h.z }, 0, { bare: 1, count: 5 }); }
    } };
  } },
];

function derailment(c: Context, roll: (n: number) => number, land: Land): Spot | null {
  const [way] = land.railways(c.truck.x, c.truck.z, 1500);
  if (!way) return null;
  let best: Spot | null = null, score = -Infinity;
  for (let n = 0; n < 14; n++) {
    const at = way.at + (Math.cos(way.lane.yaw - c.truck.heading) < 0 ? -1 : 1) * between(n / 13, 650, 2100), lane = land.atlas.rails(way.row, at);
    if (!lane || lane.crossing.away < 330) continue;
    const [u, v] = [40 * Math.cos(lane.yaw), -40 * Math.sin(lane.yaw)], walls = Math.max(land.height(lane.x + u, lane.z + v) - lane.y, 0) + Math.max(land.height(lane.x - u, lane.z - v) - lane.y, 0); // a canyon if there is one
    if (walls > score) { score = walls; best = { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { row: way.row, at, dir: roll(3) < 0.5 ? -1 : 1 } }; }
  }
  return best;
}
