import * as THREE from 'three';
import { clamp, during, mix, smooth } from '../climate';
import { SMOKE, type Field } from '../field';
import { ceiling, front, strike, type Front } from '../front';
import type { Land } from '../land';
import { Scene } from '../scene';
import { whirl } from '../whirl';
import { curtain } from './air';
import type { Actor, Context, EventKind, Happening, Spot } from '../types';
import { waterHalf } from '../shapes';
import { between, one, onRoad, rolls } from './util';

const AFAR = 40000;
/** Comes from ahead, towards where the truck will be. */
const upwind = (c: Context, _spot: Spot, roll: (n: number) => number): Spot => ({ x: c.truck.x, y: 0, z: c.truck.z, yaw: c.truck.heading + Math.PI + (roll(1) - 0.5) * 1.1 });
const sandy = (c: Context) => ({ Sahara: 1.5, Namib: 1.2, Outback: 1.1, Mojave: 1, Arizona: 0.9, Atacama: 0.7 })[c.climate];

/** The wall comes, passes, and leaves its traces on the road. */
function passing(h: Happening, field: Field, o: Front): Actor & { update(age: number, dt: number): boolean | void } {
  const roll = rolls(h);
  let devils = 0;
  return { update: (age) => {
    const { ahead, inside } = front(field, h, age, o), { truck } = field, { data } = h;
    // Small whirls run before it.
    if (devils < 3 && ahead < 2300 - devils * 420 && ahead > 500) { devils++; const a = h.yaw + Math.PI + (roll(devils) - 0.5) * 1.4, d = between(roll(devils + 9), 260, 480); field.spawn('dust-devil', { x: truck.x + Math.sin(a) * d, z: truck.z + Math.cos(a) * d }); }
    // One sees nothing: the road can change.
    if (inside > 0.75 && !data.left) {
      data.left = 1;
      for (let k = 0; k < 4; k++) { const d = [150, 330, 560, 820][k], a = truck.heading + (roll(k + 20) - 0.5) * 0.12; field.spawn(k === 1 ? 'buried-convoy' : 'sand-drift', { x: truck.x + Math.sin(a) * d, z: truck.z + Math.cos(a) * d }, k); }
    }
    if (ahead < -o.deep - 500) return false;
  } };
}

export const STORMS: EventKind[] = [
  { type: 'sand-front', family: 'storm', scale: 'regional', every: 1300, duration: 420, range: AFAR, weight: (c) => 0.95 * sandy(c) * (1 - c.sand) * (1 - c.rain) * (0.6 + 0.6 * during(c.hour, 12, 19)), place: upwind,
    act: (h, field) => passing(h, field, { speed: 17, from: 2900, height: 330, deep: 1500, blind: 0.9 }) },
  // The same, for the whole horizon and with nothing behind it.
  { type: 'the-wall', family: 'storm', scale: 'exceptional', every: 5400, duration: 640, range: AFAR, weight: (c) => 0.9 * sandy(c) * (1 - c.sand), place: upwind,
    act: (h, field) => passing(h, field, { speed: 15, from: 4300, height: 820, deep: 2600, blind: 0.97 }) },
  { type: 'red-storm', family: 'storm', scale: 'exceptional', every: 5400, duration: 400, range: AFAR, weight: (c) => 0.9 * sandy(c) * (1 - c.sand), place: upwind,
    act: (h, field) => passing(h, field, { speed: 18, from: 2400, height: 460, deep: 2100, blind: 0.98, red: 0.95 }) },
  { type: 'electric-storm', family: 'storm', scale: 'regional', every: 2000, duration: 420, range: AFAR, weight: (c) => 0.4 * sandy(c) * (1 - c.sand), place: upwind,
    act: (h, field) => passing(h, field, { speed: 16, from: 2700, height: 420, deep: 1700, blind: 0.86, sparks: 0.8 }) },
  // By night, the flashes show what stands in it.
  { type: 'night-storm', family: 'storm', scale: 'regional', every: 1500, duration: 420, range: AFAR, weight: (c) => 1.5 * during(c.hour, 20.5, 4) * (1 - c.sand), place: upwind, act: (h, field) => {
    const storm = passing(h, field, { speed: 17, from: 2400, height: 420, deep: 1900, blind: 0.88 });
    return { update: (age, dt) => {
      if (storm.update(age, dt) === false) return false;
      const { truck, night } = field, k = field.weather.storm;
      if (k < 0.5 || night < 0.2) return;
      const beat = 4.6, slot = Math.floor(field.time / beat), t = field.time - slot * beat, r = (n: number) => field.roll(h.seed + slot * 11, n);
      if (r(0) > 0.8) return;
      const a = truck.heading + (r(1) - 0.5) * 0.9, x = truck.x + Math.sin(a) * 95, z = truck.z + Math.cos(a) * 95, light = strike(field, { x, y: field.height(x, z), z }, 130, t, slot + h.seed, 1.4, r(2) < 0.7);
      if (h.data.flash !== slot) { h.data.flash = slot; field.sound.play('thunder', { x, y: truck.y + 60, z }, 1.6, 300, 0.7 + 0.4 * r(3)); }
      if (light <= 0.05) return;
      for (let n = 0; n < 15; n++) {
        const u = (n - 7) * 3.4 + (r(n + 10) - 0.5) * 3, d = 44 + 20 * r(n + 30), px = truck.x + Math.sin(a) * d + Math.cos(a) * u, pz = truck.z + Math.cos(a) * d - Math.sin(a) * u, m = field.compose(px, field.height(px, pz), pz, a + Math.PI + (r(n + 50) - 0.5));
        if (field.zombies.enabled) field.zombies.figure(slot % 3 ? -1 : n % 2, m, 'idle', n);
        else if (n % 7 === 3) field.stage.put(one(r(60), ['erector', 'pumpjack', 'watertower', 'dish']), m);
      }
    } };
  } },
  { type: 'dry-lightning', family: 'thunder', scale: 'regional', every: 900, duration: 260, range: 9000, weight: (c) => 0.8 * (1 - c.rain) * (1 - c.sand) * (0.5 + during(c.hour, 16, 23)), act: (h, field) => {
    const roll = rolls(h), radius = 1050;
    return { update: (age) => {
      const k = smooth(0, 26, age) * smooth(260, 225, age), near = field.away(h.x, h.z);
      ceiling(field, h, radius, k);
      field.weather.add({ dark: 0.4 * k * smooth(radius * 1.5, radius * 0.5, near), wind: 0.8 * k });
      const slot = Math.floor(age / 3.1), t = age - slot * 3.1 - roll(slot + 200) * 1.8;
      if (k < 0.5 || roll(slot) > 0.72) return;
      const a = roll(slot + 50) * 6.283, d = radius * 0.85 * Math.sqrt(roll(slot + 100)), x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d, y = field.height(x, z);
      strike(field, { x, y, z }, 350, t, slot + h.seed, 1, roll(slot + 150) < 0.75);
      if (t > 0 && h.data.slot !== slot) {
        h.data.slot = slot;
        field.sound.play('thunder', { x, y: y + 120, z }, 1.7, 700, 0.75 + 0.4 * roll(slot + 250));
        // Now and then something catches fire, or a line gives way.
        if (roll(slot + 300) < 0.16 && field.away(x, z) > 200) field.spawn(field.land.sites(x, z, 420, (s) => ['power', 'fuel', 'ruins', 'plant', 'base'].includes(s.kind)).length ? 'power-failure' : 'struck-bush', { x, z }, 0.2);
      }
    } };
  } },
  { type: 'struck-bush', family: 'fire', scale: 'local', every: 0, duration: 150, range: 2500, weight: () => 0, act: (h, field) => ({ update: (age) => {
    const k = smooth(0, 5, age) * smooth(150, 100, age);
    field.fire(h, 1.9, k, h.id);
    field.column({ x: h.x, y: h.y + 1.5, z: h.z }, { height: 90, from: 1.5, to: 14, count: 16, rise: 5, color: SMOKE.grey, alpha: 0.5 * k, age });
  } }) },
  // The desert drinks: a cell of its own, born beside the road, which crosses it and goes on without the truck.
  { type: 'desert-rain', family: 'rain', scale: 'regional', every: 1500, duration: 260, range: AFAR, weight: (c) => (c.climate === 'Atacama' ? 0.12 : 0.6) * (1 - c.rain) * (1 - c.sand),
    place: (c) => { const ahead = Math.min(1900, 650 + 24 * c.speed); return { x: c.truck.x + Math.sin(c.truck.heading) * ahead, y: 0, z: c.truck.z + Math.cos(c.truck.heading) * ahead, yaw: 0 }; },
    act: (h, field) => {
      const roll = rolls(h), direction = { x: h.data.wx ??= field.weather.direction.x, y: h.data.wz ??= field.weather.direction.y }, radius = 760;
      return { update: (age) => {
        // On the road 60 s after its birth, whatever the wind.
        const s = 6.5 * (age - 60), x = h.at.x = h.x + direction.x * s, z = h.at.z = h.z + direction.y * s, k = smooth(0, 24, age) * smooth(0, 40, h.duration - age), away = field.away(x, z), here = smooth(radius * 1.02, radius * 0.55, away) * k;
        ceiling(field, { x, z }, radius * 1.1, k, 0.3);
        curtain(field, { x, z }, radius, 0.95 * k, away);
        field.air.shower = { x, z, radius, strength: 0.95 * k };
        field.weather.add({ rain: 0.98 * here, dark: 0.7 * here, wind: 0.6 * here });
        const slot = Math.floor(age / 9);
        if (roll(slot) < 0.4 && k > 0.5 && away < 2600) {
          const a = roll(slot + 40) * 6.28, d = radius * (0.3 + 0.6 * roll(slot + 80)), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
          strike(field, { x: px, y: field.height(px, pz), z: pz }, 340, age - slot * 9 - 2, slot, 0.9);
          if (h.data.slot !== slot && age - slot * 9 > 2) { h.data.slot = slot; field.sound.play('thunder', { x: px, y: field.truck.y, z: pz }, 1.6, 700); }
        }
      } };
    } },
  // Down the ravine under a bridge, once it has rained somewhere upstream.
  { type: 'flash-flood', family: 'flood', scale: 'encounter', every: 900, duration: 300, range: 1500, weight: (c) => (c.near && ['bridge', 'broken'].includes(c.near.kind) ? 0.9 + 4 * c.rain : 0), place: (_c, spot, _roll, land) => { const [s] = land.sites(spot.x, spot.z, 900, (o) => ['bridge', 'broken'].includes(o.kind)); return s && ends(s, (x, z) => land.height(x, z)) ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, data: { radius: s.radius } } : null; }, act: (h, field) => flood(h, field) },
  { type: 'giant-whirl', family: 'whirl', scale: 'regional', every: 1600, duration: 260, range: 9000, weight: (c) => (['plain', 'salt', 'sand'].includes(c.form) ? 0.8 : 0.3) * during(c.hour, 10, 19) * (1 - c.rain), act: (h, field) => {
    const roll = rolls(h), a = Math.atan2(field.truck.x - h.x, field.truck.z - h.z) + (roll(1) < 0.5 ? 0.3 : -0.3), tall = between(roll(2), 380, 620), radius = between(roll(3), 20, 30);
    return { update: (age, dt) => {
      const s = age * 9.5, x = h.at.x = h.x + Math.sin(a) * s + 60 * Math.sin(age * 0.09), z = h.at.z = h.z + Math.cos(a) * s + 60 * Math.cos(age * 0.07), k = smooth(0, 16, age) * smooth(260, 238, age), y = field.height(x, z);
      whirl(field, { x, y, z }, { height: tall, radius, strength: k, seed: h.seed % 97, litter: field.litter, key: h.id, dark: 0.16 });
      field.sound.loop(`${h.id} deep`, 'rumble', { x, y, z }, k, 260, 0.7);
      field.weather.add({ dark: 0.25 * k * smooth(1200, 200, field.away(x, z)) });
      // Things turn around it.
      for (let n = 0; n < 12; n++) { const r = radius * (0.9 + 1.1 * roll(n + 20)), up = ((age * 0.05 * (1 + roll(n + 40)) + roll(n + 60)) % 1), t = age * (2.2 - up) + n * 2; field.stage.put(one(roll(n + 80), ['pallet', 'drum', 'sheet', 'tire', 'barrel', 'sheet_torn']), field.compose(x + Math.sin(t) * r, y + up * tall * 0.4, z + Math.cos(t) * r, t, age * 2 + n, n)); }
      if (field.away(x, z) < radius * 3.5) field.shake = Math.max(field.shake, 0.35 * k);
      void dt;
    } };
  } },
  { type: 'hailstorm', family: 'rain', scale: 'local', every: 900, duration: 75, range: 3000, weight: (c) => 0.35 * (1 - c.sand) * (c.climate === 'Atacama' ? 0.4 : 1) * during(c.hour, 12, 21), act: (h, field) => ({ update: (age) => {
    const { truck } = field, k = smooth(0, 12, age) * smooth(75, 58, age), pull = smooth(0, 22, age), x = h.at.x = mix(h.x, truck.x, pull), z = h.at.z = mix(h.z, truck.z, pull), here = smooth(420, 160, field.away(x, z)) * k;
    ceiling(field, { x, z }, 620, k, 0.27);
    field.weather.add({ hail: here, dark: 0.45 * here, wind: 0.8 * here, rain: 0.15 * here });
    for (let n = 0; n < 60 * here; n++) { const c = Math.floor(n / 60 * 8), px = Math.round(truck.x / 9) * 9 + (field.roll(Math.round(truck.x / 9) + n * 7, 1) - 0.5) * 34, pz = Math.round(truck.z / 9) * 9 + (field.roll(Math.round(truck.z / 9) + n * 7, 2) - 0.5) * 34; void c; if (age > 14) field.puffs.add(px, field.height(px, pz) + 0.03, pz, { look: 'halo', size: 0.09, color: [1.5, 1.55, 1.6], alpha: 0.9 * here }); }
  } }) },
  { type: 'ash-cloud', family: 'ash', scale: 'regional', every: 1600, duration: 300, range: AFAR, weight: (c) => (c.climate === 'Atacama' ? 1.3 : 0.05) * (1 - c.sand), act: (h, field) => {
    const roll = rolls(h), a = field.truck.heading + (roll(1) - 0.5) * 1.2, far = { x: field.truck.x + Math.sin(a) * 6200, z: field.truck.z + Math.cos(a) * 6200, y: 0 };
    far.y = field.height(far.x, far.z);
    return { update: (age) => {
      const k = smooth(0, 60, age) * smooth(300, 245, age), { eye, time, weather } = field, { direction } = weather;
      h.at.x = far.x; h.at.z = far.z;
      // The mountain that breathes, on the horizon.
      field.column(far, { height: 2300, from: 260, to: 1500, count: 60, rise: 34, color: [0.13, 0.12, 0.12], alpha: 0.95 * smooth(0, 8, age) * smooth(300, 260, age), age: age + 9, lean: 0.12, fire: 0.7 });
      if (age > 4 && !h.data.told) { h.data.told = 1; field.sound.play('blast', { ...far, y: field.truck.y }, 2.2, 1500, 0.4); }
      weather.add({ ash: 0.85 * k, dark: 0.25 * k, wind: 0.4 * k });
      for (let n = 0; n < 150 * k; n++) {
        const turn = time * 0.13 + n * 0.618, lap = Math.floor(turn), u = turn % 1, b = field.roll(lap, n) * 6.283, r = 2 + 21 * Math.sqrt(field.roll(lap, n + 300)), x = eye.x + Math.sin(b) * r + direction.x * (u - 0.5) * 9, z = eye.z + Math.cos(b) * r + direction.y * (u - 0.5) * 9;
        field.puffs.add(x + 0.5 * Math.sin(time * 1.3 + n), eye.y + 7 - 13 * u, z, { look: 'dust', size: 0.07 + 0.05 * field.roll(n, 9), spin: turn, color: [0.55, 0.53, 0.52], alpha: 0.9 * Math.sin(u * Math.PI) });
      }
    } };
  } },
  // What a storm leaves behind it.
  { type: 'sand-drift', family: 'drift', scale: 'local', every: 0, duration: 1e6, lasting: true, range: 700, weight: () => 0, place: (_c, spot, _roll, land) => clear(spot, land), act: (h, field) => {
    const roll = rolls(h), scene = new Scene(field, h, false), width = h.data.width ?? 5, dunes = Array.from({ length: 7 }, (_, k) => ({ u: (roll(k) - 0.5) * 2.4 * width, v: (roll(k + 20) - 0.5) * 34, w: between(roll(k + 40), 3.5, 7), l: between(roll(k + 60), 3, 6), t: between(roll(k + 80), 0.22, 0.5) }));
    for (let k = 0; k < 6; k++) scene.loose(one(roll(k + 100), ['sheet_torn', 'pallet', 'cone', 'trashbag', 'drum', 'sheet']), (roll(k + 120) - 0.5) * 2 * (width + 5), (roll(k + 140) - 0.5) * 44, roll(k + 160) * 6);
    const color = field.dust(h.x + 30, h.z + 30), tint = [color.r, color.g, color.b, 0], marks = dunes.map((d) => { const at = scene.spot(d.u, d.v); return field.laid(at.x, at.z, field.weather.direction.angle() + d.t, undefined, -0.05, at.y).scale(new THREE.Vector3(d.w, d.t, d.l)); });
    return { update: () => { scene.update(); for (const m of marks) field.stage.shape('dune', m, undefined, tint); } };
  } },
  { type: 'buried-convoy', family: 'wreckage', scale: 'encounter', every: 0, duration: 1e6, lasting: true, range: 1100, weight: () => 0, place: (_c, spot, _roll, land) => clear(spot, land), act: (h, field) => {
    const roll = rolls(h), scene = new Scene(field, h), width = h.data.width ?? 5, side = roll(1) < 0.5 ? 1 : -1, names = ['armored', 'tipper', 'pickup90', 'hauler', 'tanker'], color = field.dust(h.x + 30, h.z + 30), tint = [color.r, color.g, color.b, 0], piles: THREE.Matrix4[] = [];
    for (let k = 0; k < 4; k++) {
      const name = names[(k + h.seed) % 5], u = side * (width * 0.55 + 1.5 + 2.6 * roll(k + 5)), v = (k - 1.5) * 11.5, sunk = between(roll(k + 10), 0.35, 1);
      scene.put(name, u, v, (roll(k + 15) - 0.5) * 0.9 + (k === 1 ? 0.8 : 0), { lift: -sunk, roll: (roll(k + 20) - 0.5) * 0.3, pitch: (roll(k + 25) - 0.5) * 0.16, car: true });
      const at = scene.spot(u + side * 1.2, v + 1); piles.push(field.laid(at.x, at.z, roll(k + 30) * 6, undefined, -0.1, at.y).scale(new THREE.Vector3(4.6, 1.5 + sunk * 0.6, 4.4)));
    }
    return { update: (age) => {
      scene.update();
      for (const m of piles) field.stage.shape('dune', m, undefined, tint);
      if (age < 200) for (const v of [-17, 6]) { const at = scene.spot(side * (width * 0.55 + 2), v, 1.4); field.lamp(at, [1, 0.45, 0.08], (age * 1.4) % 1 < 0.5 ? smooth(200, 150, age) : 0, 0.8, 5); }
    } };
  } },
];

function clear(spot: Spot, land: Land): Spot | null {
  const at = onRoad(spot, land, 260);
  if (!at || (at.data?.clear ?? 999) < 70 || land.sites(at.x, at.z, 220).some((s) => Math.hypot(s.x - at.x, s.z - at.z) < s.radius + 25)) return null;
  return at;
}

const HIGH = 3.4, WIDE = 74; // m of water at its fullest
/** How far the ravine goes on each side of the bridge before its floor climbs above the water. Null when it lies open. */
function ends(at: { x: number; z: number; yaw: number }, height: (x: number, z: number) => number): { bed: number; low: number; high: number; full: number } | null {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw), floor = (u: number, v: number) => height(at.x + c * u + s * v, at.z - s * u + c * v);
  const bed = Math.min(...[-20, -10, 0, 10, 20].map((v) => floor(0, v))), reach = (way: number) => {
    for (let u = 20; u < 175; u += 3) if ([-12, 0, 12].every((v) => floor(way * u, v) > bed + HIGH + 0.2)) return way * (u + 3);
    return 0;
  };
  const low = reach(-1), high = reach(1);
  if (!low || !high) return null;
  // As high as its lowest bank allows.
  let bank = Infinity;
  for (let k = 0; k <= 24; k++) for (const side of [-1, 1]) bank = Math.min(bank, floor(low + (high - low) * (k / 24), side * WIDE * waterHalf(k / 24)));
  const full = Math.min(HIGH, bank - bed - 0.15);
  return full > 1.5 ? { bed, low, high, full } : null;
}
/** The wave runs down the ravine, the level rises, then it all drains away. */
function flood(h: Happening, field: Field): Actor {
  const roll = rolls(h), c = Math.cos(h.yaw), s = Math.sin(h.yaw), way = roll(1) < 0.5 ? 1 : -1, put = (u: number, v: number) => ({ x: h.x + c * u + s * v, z: h.z - s * u + c * v });
  const { bed, low, high: far, full } = ends(h, (x, z) => field.height(x, z)) ?? { bed: h.y - 7, low: -40, high: 40, full: 1.5 }, from = way > 0 ? low : -far, LONG = way > 0 ? far : -low, whole = LONG - from;
  const logs = Array.from({ length: 16 }, (_, k) => ({ v: (roll(k + 10) - 0.5) * 34, u: roll(k + 30), name: one(roll(k + 50), ['log', 'drum', 'pallet', 'tire', 'barrel', 'log']) }));
  return { update: (age, dt) => {
    const head = Math.min(LONG, from + age * 11), level = bed + full * (0.35 * smooth(0, 6, age) + 0.65 * smooth(6, 60, age)) * smooth(300, 210, age) - 0.05, high = level - bed, near = field.away(h.x, h.z);
    if (high < 0.03) return;
    const middle = put(way * (from + head) / 2, 0);
    field.stage.shape('water', field.compose(middle.x, level, middle.z, h.yaw, 0.004 * Math.sin(age * 2.1), 0.004 * Math.sin(age * 1.3)).scale(field.poolSize.set(head - from, 1, WIDE)), undefined, [0.15, 0.088, 0.05, 0]);
    // Foam, drawn along by the current.
    for (let k = 0; k < 110; k++) {
      const u = ((roll(k + 100) + (age * 5 * (1 + roll(k + 180))) / whole) % 1) * whole + from, v = (roll(k + 260) - 0.5) * 44;
      if (u > head) continue;
      const p = put(way * u, v), y = level + 0.12, ground = field.height(p.x, p.z);
      if (ground > y) continue;
      const edge = smooth(2.2, 0.2, y - ground), wave = smooth(24, 0, head - u) * (head < LONG ? 1 : 0), size = 1.5 + 2 * edge + 5 * wave;
      field.puffs.add(p.x, y + size * 0.12, p.z, { look: k % 2 ? 'dust' : 'wisp', size, spin: k + age * 0.2, color: [0.5, 0.39, 0.29], alpha: 0.3 + 0.3 * edge + 0.4 * wave, haze: field.haze(near), ground: y - 0.4 });
    }
    // Where it eats at the banks.
    for (let k = 0; k < 84; k++) {
      const side = k % 2 ? 1 : -1, u = (((k + age * 0.5 * (1 + roll(k + 400) * 0.4)) / 84) % 1) * whole + from;
      if (u > head) continue;
      let v = 24;
      while (v < 37) { const p = put(way * u, side * v); if (field.height(p.x, p.z) > level) break; v += 1; }
      const p = put(way * u, side * (v - 0.6)), size = 1.7 + 1.2 * roll(k + 440) + 0.3 * Math.sin(age * 2 + k);
      field.puffs.add(p.x, level + 0.25, p.z, { look: k % 3 ? 'dust' : 'wisp', size, spin: k + age * 0.3, color: [0.62, 0.5, 0.39], alpha: 0.7, haze: field.haze(near) });
    }
    for (const [k, l] of logs.entries()) {
      const u = ((l.u + (age * 6) / whole) % 1) * whole + from, p = put(way * u, l.v + 2 * Math.sin(age * 0.3 + k)), y = level - 0.1;
      if (u < head && field.height(p.x, p.z) < y) field.stage.put(l.name, field.compose(p.x, y + 0.1 * Math.sin(age * 2 + k), p.z, age * 0.2 + k, 0.15 * Math.sin(age * 1.3 + k), l.name === 'drum' || l.name === 'barrel' ? 1.5 : 0.1));
    }
    field.sound.loop(`flood ${h.id}`, 'water', { x: h.x, y: level, z: h.z }, 1.1 * clamp(high / 2), 85, 0.62);
    field.sound.loop(`flood2 ${h.id}`, 'rumble', { x: h.x, y: level, z: h.z }, 0.8 * clamp(high / 2), 90, 1.1);
    // The truck in the water: held back, and taken along.
    const { truck } = field, dx = truck.x - h.x, dz = truck.z - h.z, u = (dx * c - dz * s) * way, v = dx * s + dz * c, deep = clamp((level - (truck.y - truck.half.y - 0.3)) / 1.5);
    if (Math.abs(v) < 36 && u > from && u < head && deep > 0) {
      const { chassis } = field.vehicle, m = chassis.mass() * dt * deep, vel = chassis.linvel();
      chassis.applyImpulse({ x: m * (c * way * 6.5 - vel.x * 0.9), y: m * 5.5 * deep, z: m * (-s * way * 6.5 - vel.z * 0.9) }, true);
      field.terrain.slicks.push({ x: truck.x, z: truck.z, radius: 6, strength: 0.85 * deep });
      if (truck.speed > 2) field.splash();
    }
  } };
}
