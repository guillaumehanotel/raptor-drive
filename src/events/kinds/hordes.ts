import type { Kind as SiteKind } from '../../atlas';
import { Band, type Stand } from '../band';
import { during, mix, smooth } from '../climate';
import { LIGHT, SMOKE, type Field } from '../field';
import type { Land } from '../land';
import { clearRoad, Scene } from '../scene';
import type { Actor, Context, EventKind, Happening, Spot } from '../types';
import { banks } from './air';
import { vultures } from './fauna';
import { between, one, onRoad, openGround, roadside, rolls } from './util';

const TAU = Math.PI * 2;
const near = (c: Context, ...kinds: SiteKind[]) => (c.near && kinds.includes(c.near.kind) ? 1 : 0);
const site = (kinds: SiteKind[], reach = 900) => (_c: Context, spot: Spot, _roll: unknown, land: Land): Spot | null => {
  const [s] = land.sites(spot.x, spot.z, reach, (o) => kinds.includes(o.kind));
  return s ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, data: { radius: s.radius, kind: kinds.indexOf(s.kind) } } : null;
};
/** From the frame of an event to the world: `u` to its left, `v` ahead. */
const spread = (h: { x: number; z: number; yaw: number }, u: number, v: number) => ({ x: h.x + Math.cos(h.yaw) * u + Math.sin(h.yaw) * v, z: h.z - Math.sin(h.yaw) * u + Math.cos(h.yaw) * v });
const toward = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);
/** A place in a round crowd, denser in the middle. */
const cluster = (field: Field, h: Happening, k: number, radius: number) => { const a = field.roll(h.seed + k * 5, 1) * TAU, r = radius * field.roll(h.seed + k * 5, 2) ** 0.65; return { u: Math.sin(a) * r, v: Math.cos(a) * r }; };
/** Moans of many throats, far away. */
const moan = (field: Field, h: Happening, at: { x: number; z: number }, level: number, half = 45) => field.sound.loop(`moan ${h.id}`, 'howl', { x: at.x, y: field.height(at.x, at.z) + 1.5, z: at.z }, level * (0.55 + 0.45 * Math.sin(field.time * 0.7)), half, 0.38);
const drums = (field: Field, h: Happening, at: { x: number; z: number }, level: number, beat = 1.1) => {
  const now = Math.floor(field.time / beat);
  if (h.data.beat === now) return;
  h.data.beat = now;
  if (field.away(at.x, at.z) < 900) field.sound.play('bang', { x: at.x, y: field.height(at.x, at.z) + 1, z: at.z }, level * (now % 4 ? 0.55 : 1), 70, now % 4 ? 0.42 : 0.34);
};

/** A crowd that walks in one direction, dust included. */
function march(h: Happening, field: Field, o: { count: number; wide: number; deep: number; speed: number; uruk?: boolean; back?: number; ranks?: number; dust?: number }): Actor {
  const { count, wide, deep, speed, back = 0 } = o;
  const band = new Band(field, h, {
    count, uruk: o.uruk ? (k) => k % 2 : undefined,
    where: (k, age) => {
      const r = (n: number) => field.roll(h.seed + k * 5, n), rank = o.ranks ? Math.floor(k / o.ranks) : 0;
      const u = o.ranks ? ((k % o.ranks) - (o.ranks - 1) / 2) * 1.9 + (r(1) - 0.5) * 0.3 : (r(1) + r(3) - 1) * wide + 1.6 * Math.sin(age * 0.05 + k), v0 = o.ranks ? -rank * 2.3 : (r(2) - 0.5) * deep;
      const pace = speed * (o.ranks ? 1 : 0.86 + 0.28 * r(4)), at = spread(h, u, v0 - back + age * pace);
      return { ...at, yaw: h.yaw + (o.ranks ? 0 : 0.35 * Math.sin(age * 0.11 + k * 3)), mode: 'walk', pace };
    },
    order: (_k, s) => ({ goal: { x: s.x + Math.sin(h.yaw) * 400, z: s.z + Math.cos(h.yaw) * 400 } }),
  });
  return { update: (age, dt) => {
    band.update(age, dt);
    const head = spread(h, 0, age * speed - back);
    h.at.x = head.x; h.at.z = head.z;
    const d = field.away(head.x, head.z);
    if (d < 1200 && o.dust) for (let k = 0; k < 10; k++) {
      const lap = Math.floor(field.time * 0.12 + k * 0.1), u = (field.time * 0.12 + k * 0.1) % 1, at = spread(h, (field.roll(lap, k) - 0.5) * wide * 1.5, age * speed - back - deep * field.roll(lap, k + 20)), s = 4 + 9 * u;
      field.puffs.add(at.x, field.height(at.x, at.z) + s * 0.3, at.z, { look: k % 2 ? 'dust' : 'smoke', size: s, spin: k + u, color: field.dust(at.x, at.z), alpha: o.dust * Math.sin(u * Math.PI), haze: field.haze(d) });
    }
    if (o.uruk) drums(field, h, head, 0.5, 0.86); else moan(field, h, head, Math.min(0.6, count / 120));
  } };
}

const plain = (most = 0.2, away = 70) => (_c: Context, spot: Spot, roll: (n: number) => number, land: Land) => openGround(spot, land, roll, most, away, 12, 300);
/** Where they come from: beside the way of the truck, and across it. */
const crossing = (c: Context, spot: Spot, roll: (n: number) => number, land: Land): Spot | null => {
  const at = plain(0.24, 40)(c, spot, roll, land), side = roll(80) < 0.5 ? 1 : -1;
  return at && { ...at, yaw: c.truck.heading + side * between(roll(81), 1.1, 2) };
};

export const HORDES: EventKind[] = [
  { type: 'highway-band', family: 'horde', scale: 'encounter', undead: true, duration: 420, range: 1300, weight: (c) => (c.road?.kind === 'main' && !c.road.dirt ? 1.5 : 0) * (c.near ? 0.5 : 1), place: (_c, spot, roll, land) => { const at = onRoad(spot, land); return at && { ...at, yaw: at.yaw + (roll(9) < 0.5 ? Math.PI : 0) }; },
    act: (h, field) => march(h, field, { count: 24, wide: 7, deep: 46, speed: 0.75 }) },
  // A plain, and three or four hundred silhouettes going the same way.
  { type: 'migration', family: 'horde', scale: 'encounter', every: 1100, undead: true, duration: 480, range: 1500, weight: (c) => (['plain', 'salt', 'sand'].includes(c.form) ? 0.9 : 0) * (c.steep < 0.2 ? 1 : 0), place: crossing,
    act: (h, field) => march(h, field, { count: 130, wide: 34, deep: 75, speed: 0.8, back: 130, dust: 0.22 }) },
  { type: 'great-horde', family: 'horde', scale: 'exceptional', every: 2600, undead: true, duration: 560, range: 2600, weight: (c) => (['plain', 'salt', 'sand'].includes(c.form) ? 1.5 : 0.4), place: crossing,
    act: (h, field) => march(h, field, { count: 300 + (h.seed % 201), wide: 62, deep: 150, speed: 0.85, back: 230, dust: 0.3 }) },
  { type: 'bunker-door', family: 'horde', scale: 'local', every: 500, undead: true, duration: 600, range: 900, weight: (c) => 6 * near(c, 'silo'), place: site(['silo']), act: (h, field) => {
    // The second pad of the silo is shut. They heard something under it.
    const door = spread(h, 30, 28), band = new Band(field, h, { count: 34, wake: 70, where: (k, age) => {
      const a = field.roll(h.seed + k, 1) * TAU, r = 9.5 + 7 * field.roll(h.seed + k, 2), at = { x: door.x + Math.sin(a) * r, z: door.z + Math.cos(a) * r };
      return { ...at, yaw: toward(at, door) + 0.3 * Math.sin(age * 0.4 + k), mode: 'idle' };
    } });
    h.at.x = door.x; h.at.z = door.z;
    return { update: (age, dt) => { band.update(age, dt); moan(field, h, door, 0.4, 35); if (Math.floor(age / 1.9) !== Math.floor((age - dt) / 1.9) && field.away(door.x, door.z) < 260) field.sound.play('bang', { ...door, y: h.y + 1 }, 0.7, 40, 0.5); } };
  } },
  // A tipper stopped with its bed up: they were in it.
  { type: 'dead-load', family: 'horde', scale: 'encounter', undead: true, duration: 900, range: 900, weight: (c) => (c.road && !c.near ? 1.1 : 0), place: (c, spot, _roll, land) => clearRoad(c, spot, land), act: (h, field) => {
    const { side = 1, width = 5 } = h.data, scene = new Scene(field, h), u = side * width * 0.75, roll = rolls(h);
    scene.put('tipper', u, 0, side * 0.12, { car: true });
    const back = scene.spot(u, -3.7), band = new Band(field, h, { count: 13, wake: 60, where: (k) => {
      const t = h.data.open ? field.time - h.data.open - k * 0.75 : -1, rest = scene.spot(u + (roll(k) - 0.5) * 0.9, -0.4 - 2.4 * roll(k + 20)), land = scene.spot(u + (roll(k + 40) - 0.5) * 4, -5.6 - 3 * roll(k + 60));
      if (t < 0) return { x: rest.x, z: rest.z, y: rest.y + 1.55, yaw: h.yaw + Math.PI + (roll(k + 80) - 0.5), mode: 'idle', held: true };
      const go = Math.min(1, t / 0.8), up = Math.max(0, 1.55 * (1 - go * go)), stand = smooth(1.5, 2.8, t);
      return { x: mix(rest.x, land.x, go), z: mix(rest.z, land.z, go), y: mix(rest.y, land.y, go) + up, yaw: h.yaw + Math.PI, mode: 'idle', down: go < 1 ? go * 0.6 : 0.6 + 0.4 * smooth(0.8, 1, t) - stand, held: stand < 1 };
    }, order: () => ({ hunt: 22 }) });
    return { update: (age, dt) => {
      scene.update();
      if (!h.data.open && field.away(h.x, h.z) < 75) { h.data.open = field.time; field.sound.play('creak', back, 1, 40, 0.7); field.sound.play('bang', back, 0.9, 40, 0.8, 0.5); }
      band.update(age, dt);
    } };
  } },
  { type: 'storm-walkers', family: 'horde', scale: 'local', every: 420, undead: true, duration: 130, range: 420, weight: (c) => (c.sand > 0.25 ? 7 : 0), place: (c, _spot, roll) => { const a = c.truck.heading + (roll(1) - 0.5) * 0.7, x = c.truck.x + Math.sin(a) * 170, z = c.truck.z + Math.cos(a) * 170; return { x, y: 0, z, yaw: a + Math.PI }; },
    act: (h, field) => march(h, field, { count: 38, wide: 42, deep: 40, speed: 0.95 }) },
  // An empty station. It is the horn that empties it.
  { type: 'station-trap', family: 'horde', scale: 'local', every: 600, undead: true, duration: 900, range: 800, weight: (c) => 5 * near(c, 'fuel', 'truckstop'), place: site(['fuel', 'truckstop']), act: (h, field) => {
    const home = field.land.sites(h.x, h.z, 30)[0], roof = (home && field.places.lampOf(home, 'white')) || { x: h.x, y: h.y + 4, z: h.z };
    const radius = h.data.radius * 0.62, band = new Band(field, h, { count: 20, wake: 200, where: (k) => {
      const t = h.data.woken ? field.time - h.data.woken - k * 0.35 : -1, a = (k / 20) * TAU + field.roll(h.seed, k), at = { x: h.x + Math.sin(a) * radius, z: h.z + Math.cos(a) * radius };
      return { ...at, yaw: toward(at, field.truck), mode: 'idle', hidden: t < 0 };
    }, order: () => ({ hunt: 40 }) });
    return { update: (age, dt) => {
      if (!h.data.woken && field.honked < 0.5 && field.away(h.x, h.z) < 130) { h.data.woken = field.time; field.sound.play('sparks', { x: h.x, y: h.y + 4, z: h.z }, 0.9, 40); field.sound.play('bang', { x: h.x, y: h.y + 1, z: h.z }, 1, 45, 0.6, 0.7); }
      const t = h.data.woken ? field.time - h.data.woken : -1;
      if (t >= 0 && t < 40) { field.lamp(roof, LIGHT.white, (Math.sin(t * 31) * Math.sin(t * 7.3) > -0.2 ? 1 : 0.1) * smooth(40, 30, t), 1.4, 16); field.sound.loop(`station ${h.id}`, 'neon', { x: h.x, y: h.y + 5, z: h.z }, 0.7, 25); }
      band.update(age, dt);
    } };
  } },
  { type: 'wreck-sleepers', family: 'horde', scale: 'local', every: 500, undead: true, duration: 900, range: 700, weight: (c) => 5 * near(c, 'scrapyard', 'boneyard', 'wreck'), place: site(['scrapyard', 'boneyard', 'wreck']), act: (h, field) => {
    const roll = rolls(h), up: Record<number, number> = {};
    const band = new Band(field, h, { count: 26, wake: 45, where: (k) => {
      const c = cluster(field, h, k, h.data.radius * 0.8), at = spread(h, c.u, c.v), d = field.away(at.x, at.z);
      if (up[k] === undefined && (d < 24 + 12 * roll(k) || (field.honked < 1 && d < 120))) up[k] = field.time + roll(k + 40) * 1.6;
      const down = up[k] === undefined ? 1 : 1 - smooth(0, 1.7, field.time - up[k]);
      return { ...at, yaw: roll(k + 80) * TAU, mode: 'idle', down, held: down > 0 };
    }, order: () => ({ hunt: 18 }) });
    return { update: (age, dt) => band.update(age, dt) };
  } },
  // A car calls them, and calls again.
  { type: 'car-alarm', family: 'horde', scale: 'local', undead: true, duration: 300, range: 900, weight: (c) => (c.road ? 1.5 : 0) + near(c, 'ruins', 'camp'), place: (c, spot, roll, land) => roadside(c, spot, land, roll, 2.4), act: (h, field) => {
    const roll = rolls(h), name = one(roll(1), ['pickup70', 'pickup90', 'covered_car', 'pickup50']), matrix = field.laid(h.x, h.z, h.yaw + (roll(2) - 0.5)), owner = {};
    const band = new Band(field, h, { count: 26, wake: 75, where: (k, age) => {
      const a = roll(k + 10) * TAU, stop = 2.9 + 2.2 * roll(k + 50), start = between(roll(k + 90), 12, 130), pace = 0.7 + 0.25 * roll(k + 130), r = Math.max(stop, start - age * pace), at = { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r };
      return { ...at, yaw: a + Math.PI, mode: r > stop ? 'walk' : 'idle', pace };
    }, order: () => ({ goal: h }) });
    return { update: (age, dt) => {
      const on = age % 1 < 0.5 ? 1 : 0, dying = smooth(300, 200, age);
      field.stage.put(name, matrix); field.solid(owner, matrix, field.boxOf(name));
      if (on && dying > 0.1) { field.lamps(name, matrix, 0.8 * dying); field.lamp({ x: h.x, y: h.y + 1.1, z: h.z }, LIGHT.ember, 0.7 * dying, 1.2, 6); }
      field.sound.loop(`alarm ${h.id}`, 'alarm', { x: h.x, y: h.y + 1, z: h.z }, (age % 1 < 0.62 ? 0.75 : 0.12) * dying, 85, 1.25 - 0.3 * (1 - dying));
      band.update(age, dt);
    } };
  } },
  { type: 'tunnel-dusk', family: 'horde', scale: 'local', every: 700, undead: true, duration: 420, range: 1000, weight: (c) => 8 * near(c, 'tunnel', 'portal') * during(c.hour, 17.8, 20.5), place: site(['tunnel', 'portal'], 1200), act: (h, field) => {
    const way = field.roll(h.seed, 3) < 0.5 ? 1 : -1, tunnel = h.data.kind === 0, mouth = tunnel ? 60 : 6;
    const band = new Band(field, h, { count: 46, wake: 80, where: (k, age) => {
      const t = age - k * 2.4, out = t * 0.85, a = (field.roll(h.seed + k, 1) - 0.5) * 1.1, at = spread(h, (field.roll(h.seed + k, 2) - 0.5) * 7 + Math.max(0, out) * Math.sin(a) * 0.6, way * (mouth - 4 + Math.min(out, 90)));
      return { ...at, y: out < 8 ? h.y + 0.05 : undefined, yaw: h.yaw + (way < 0 ? Math.PI : 0) + a * way, mode: out > 90 ? 'idle' : 'walk', pace: 0.85, hidden: t < 0, held: out < 7 };
    } });
    Object.assign(h.at, spread(h, 0, way * (mouth + 14)));
    return { update: (age, dt) => { band.update(age, dt); const at = spread(h, 0, way * mouth); moan(field, h, at, 0.6, 60); } };
  } },
  // They were on the bridge, one passes under it.
  { type: 'bridge-drop', family: 'horde', scale: 'local', every: 500, undead: true, duration: 900, range: 700, weight: (c) => 6 * near(c, 'interchange', 'aqueduct'), place: site(['interchange', 'aqueduct']), act: (h, field) => {
    const deck = (field.floor(h.x, h.z, h.y + 9) > h.y + 5 ? field.floor(h.x, h.z, h.y + 9) : field.floor(h.x, h.z, h.y + 18)) - h.y, high = deck > 4 ? deck : h.data.kind ? 17 : 8;
    const band = new Band(field, h, { count: 15, wake: 40, where: (k) => {
      const r = (n: number) => field.roll(h.seed + k, n), t = h.data.fall ? field.time - h.data.fall - k * 0.33 : -1, side = k % 2 ? 1 : -1, u = (r(1) - 0.5) * 16, edge = side * between(r(2), 3, 4.4), run = Math.max(0, Math.min(1.2, t)) * 2.4 * side, at = spread(h, u, edge + run);
      const drop = Math.max(0, t - 0.4), y = Math.max(field.height(at.x, at.z), h.y + high + 0.1 - 4.9 * drop * drop), low = y <= field.height(at.x, at.z) + 0.01, since = t - 0.4 - Math.sqrt(high / 4.9);
      return { ...at, y, yaw: h.yaw + (side < 0 ? Math.PI : 0), mode: 'idle', down: t < 0.4 ? 0 : low ? 1 - smooth(1, 2.6, since) : Math.min(1, drop), held: !low || since < 2.6 };
    }, order: () => ({ hunt: 25 }) });
    return { update: (age, dt) => { if (!h.data.fall && field.away(h.x, h.z) < 62) { h.data.fall = field.time; field.sound.play('howl', { x: h.x, y: h.y + high, z: h.z }, 0.7, 40, 0.5); } band.update(age, dt); } };
  } },
  { type: 'mist-column', family: 'horde', scale: 'encounter', undead: true, duration: 420, range: 1000, weight: (c) => 6 * during(c.hour, 5, 7.6), place: (c, spot, roll, land) => crossing(c, spot, roll, land), act: (h, field) => {
    const walk = march(h, field, { count: 64, wide: 5, deep: 120, speed: 0.8, back: 60 });
    return { update: (age, dt) => { walk.update(age, dt); const near = smooth(700, 350, field.away(h.at.x, h.at.z)); field.weather.add({ mist: 0.9 * near }); banks(field, h, 150, 0.8 * near, [0.8, 0.79, 0.78]); } };
  } },
  // The birds tell where they are, before one sees them.
  { type: 'hidden-horde', family: 'horde', scale: 'encounter', undead: true, duration: 600, range: 1500, weight: (c) => 1.1 * during(c.hour, 7, 19) * (c.form === 'salt' || c.form === 'plain' ? 0.4 : 1), place: (c, spot, roll, land) => {
      let best: Spot | null = null;
      for (let n = 0; n < 16; n++) { const at = openGround({ ...spot, x: spot.x + (roll(n) - 0.5) * 420, z: spot.z + (roll(n + 20) - 0.5) * 420 }, land, roll, 0.3, 45, 1); if (at && (!best || at.y < best.y)) best = at; }
      return best && { ...best, data: { bare: 1, count: 9 }, yaw: c.truck.heading };
    }, act: (h, field) => {
      const birds = vultures(h, field), band = new Band(field, h, { count: 42, where: (k, age) => { const c = cluster(field, h, k, 19), at = spread(h, c.u, c.v); return { ...at, yaw: k * 2.4 + 0.2 * Math.sin(age * 0.3 + k), mode: 'idle' }; }, order: () => ({ hunt: field.shake > 0.2 || field.honked < 2 ? 20 : 0 }) });
      return { update: (age, dt) => { birds.update(age, dt); band.update(age, dt); moan(field, h, h, 0.5, 60); } };
    } },
  // Something has just crashed: they come from everywhere.
  { type: 'wreck-crowd', family: 'horde', scale: 'encounter', every: 0, undead: true, duration: 420, range: 1500, weight: () => 0, act: (h, field) => {
    const roll = rolls(h), count = h.data.crowd || 44, band = new Band(field, h, { count, wake: 85, where: (k, age) => {
      const a = roll(k) * TAU, stop = 7 + 7 * roll(k + 100), pace = 0.8 + 0.3 * roll(k + 200), r = Math.max(stop, between(roll(k + 300), 60, 260) - age * pace), at = { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r };
      return { ...at, yaw: a + Math.PI, mode: r > stop ? 'walk' : 'idle', pace };
    }, order: () => ({ goal: h }) });
    return { update: (age, dt) => { band.update(age, dt); moan(field, h, h, 0.5, 50); } };
  } },
];

// ------------------------------------------------------------- the others, who know what they do

const URUK = { undead: true, family: 'uruk' } as const;
const brazier = (field: Field, at: { x: number; z: number }, key: string, size = 0.9) => {
  const m = field.laid(at.x, at.z, 0.7), y = field.height(at.x, at.z);
  field.stage.put('drum', m);
  field.fire({ x: at.x, y: y + 0.85, z: at.z }, size, 1, key);
  field.lamp({ x: at.x, y: y + 1.3, z: at.z }, LIGHT.ember, 0.75 + 0.15 * Math.sin(field.time * 13 + at.x), 1.4, 9);
};
/** Turned to what happens: the fire, then the truck. */
const guard = (field: Field, at: { x: number; z: number }, else_: number, range = 130) => (field.away(at.x, at.z) < range ? toward(at, field.truck) : else_);

export const URUKS: EventKind[] = [
  { ...URUK, type: 'uruk-patrol', scale: 'encounter', duration: 200, range: 1100, weight: (c) => (c.road ? 1.3 : 0.7), place: (_c, spot, roll, land) => { const at = roadside(_c, spot, land, roll, 9) ?? openGround(spot, land, roll); return at && { ...at, yaw: at.yaw + (roll(9) < 0.5 ? Math.PI : 0) }; },
    act: (h, field) => march(h, field, { count: 10, wide: 2, deep: 10, speed: 2.9, uruk: true, ranks: 2, back: 260, dust: 0.12 }) },
  { ...URUK, type: 'uruk-column', scale: 'encounter', duration: 210, range: 1300, weight: (c) => (['mountain', 'rocks', 'plateau'].includes(c.form) ? 1.8 : 0), place: (_c, spot, roll, land) => {
      // Between two walls, when there are some.
      let best: Spot | null = null, most = 0.12;
      for (let n = 0; n < 9; n++) {
        const at = onRoad({ ...spot, x: spot.x + (roll(n) - 0.5) * 500, z: spot.z + (roll(n + 20) - 0.5) * 500 }, land);
        if (!at) continue;
        const rise = Math.min(...[-1, 1].map((s) => (land.height(at.x + Math.cos(at.yaw) * 70 * s, at.z - Math.sin(at.yaw) * 70 * s) - at.y) / 70));
        if (rise > most) { most = rise; best = at; }
      }
      return best;
    }, act: (h, field) => {
      const lane = (at: number) => field.land.follow(h.data.main ? 'main' : 'side', h.data.road, at), way = field.roll(h.seed, 2) < 0.5 ? 1 : -1;
      const band = new Band(field, h, { count: 36, uruk: (k) => k % 2, where: (k, age) => {
        const l = lane(h.data.at + way * (age * 2.9 - 300 - Math.floor(k / 3) * 2.4)), u = ((k % 3) - 1) * 1.9;
        if (!l) return { x: h.x, z: h.z, yaw: 0, hidden: true };
        const yaw = l.yaw + (way < 0 ? Math.PI : 0), x = l.x + Math.cos(yaw) * u, z = l.z - Math.sin(yaw) * u;
        return { x, z, yaw, y: field.floor(x, z, l.y), mode: 'walk', pace: 2.9 };
      } });
      return { update: (age, dt) => { const l = lane(h.data.at + way * (age * 2.9 - 300)); if (!l) return false; h.at.x = l.x; h.at.z = l.z; band.update(age, dt); drums(field, h, l, 0.9, 0.86); return true; } };
    } },
  { ...URUK, type: 'uruk-barrage', scale: 'encounter', duration: 900, range: 1100, weight: (c) => (c.road ? 1.3 : 0), place: (c, spot, _roll, land) => clearRoad(c, spot, land), act: (h, field) => {
    const { side = 1, width = 5 } = h.data, scene = new Scene(field, h);
    for (let k = 0; k < Math.ceil(width / 2.4) + 1; k++) scene.put(k % 3 === 1 ? 'pallet' : 'blockade', side * (width + 1 - k * 2.5), (k % 2) * 0.8, Math.PI / 2 * 0 + (field.roll(h.seed, k) - 0.5) * 0.5, { solid: true });
    scene.put('pickup70', side * (width + 3.4), 1, 1.3, { solid: true });
    const fires = [scene.spot(side * (width + 1), -4), scene.spot(-side * 0.3 * width, 3.4)];
    const band = new Band(field, h, { count: 12, uruk: (k) => k % 2, wake: 120, where: (k) => { const at = scene.spot(side * (width + 2 - k * 1.25), 3 + 2.5 * field.roll(h.seed, k + 20)); return { x: at.x, z: at.z, yaw: guard(field, at, h.yaw + Math.PI), mode: 'idle' }; } });
    return { update: (age, dt) => { scene.update(); fires.forEach((f, k) => brazier(field, f, `${h.id}${k}`)); band.update(age, dt); if (field.away(h.x, h.z) < 300) drums(field, h, h, 0.6, 1.3); } };
  } },
  { ...URUK, type: 'uruk-camp', scale: 'encounter', duration: 900, range: 1700, weight: (c) => 0.5 + 1.5 * during(c.hour, 18, 6), place: plain(0.16, 60), act: (h, field) => {
    const scene = new Scene(field, h, false), roll = rolls(h), fires = [spread(h, 0, 0), spread(h, 13, 6), spread(h, -12, 8), spread(h, 3, -14)];
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + roll(k) * 0.4, r = 21 + 5 * roll(k + 9); scene.put(k % 3 ? 'tent' : 'tent_big', Math.sin(a) * r, Math.cos(a) * r, a + Math.PI, { solid: true }); }
    for (let k = 0; k < 7; k++) { const a = roll(k + 20) * TAU, r = 9 + 15 * roll(k + 30); scene.put(one(roll(k + 40), ['pallet', 'barrel', 'log', 'tire', 'stones']), Math.sin(a) * r, Math.cos(a) * r, roll(k + 50) * 6); }
    const band = new Band(field, h, { count: 24, uruk: (k) => k % 2, wake: 90, where: (k) => { const f = fires[k % 4], a = roll(k + 60) * TAU, r = 2.4 + 2.2 * roll(k + 90), at = { x: f.x + Math.sin(a) * r, z: f.z + Math.cos(a) * r }; return { ...at, yaw: guard(field, at, a + Math.PI, 85), mode: 'idle' }; } });
    return { update: (age, dt) => {
      scene.update(); fires.forEach((f, k) => brazier(field, f, `${h.id}${k}`, k ? 0.9 : 1.6)); band.update(age, dt); drums(field, h, h, 0.55, 1.5);
      field.column({ x: h.x, y: h.y + 1.5, z: h.z }, { height: 60, from: 1.2, to: 9, count: 14, rise: 4, color: SMOKE.grey, alpha: 0.4, seed: h.seed % 90 });
    } };
  } },
  { ...URUK, type: 'uruk-fire', scale: 'local', duration: 600, range: 1300, weight: (c) => 1.6 * during(c.hour, 19.5, 5), place: plain(0.2, 30), act: (h, field) => {
    const roll = rolls(h), scene = new Scene(field, h, false);
    for (let k = 0; k < 3; k++) scene.put('log', Math.sin(k * 2.1) * 3.1, Math.cos(k * 2.1) * 3.1, k * 2.1);
    const band = new Band(field, h, { count: 8, uruk: (k) => k % 2, wake: 70, where: (k, age) => { const a = (k / 8) * TAU + 0.3 * roll(k), at = { x: h.x + Math.sin(a) * 3.9, z: h.z + Math.cos(a) * 3.9 }; return { ...at, yaw: guard(field, at, a + Math.PI, 60), mode: (age + k * 5) % 31 < 2.4 ? 'roar' : 'idle' }; } });
    return { update: (age, dt) => { scene.update(); field.fire({ x: h.x, y: field.height(h.x, h.z), z: h.z }, 1.8, 1, h.id); field.lamp({ x: h.x, y: h.y + 1.4, z: h.z }, LIGHT.ember, 0.9, 2, 15); band.update(age, dt); } };
  } },
  // From the top of a slope, all together.
  { ...URUK, type: 'uruk-charge', scale: 'encounter', duration: 500, range: 800, weight: (c) => (c.steep > 0.12 || ['mountain', 'rocks', 'sand'].includes(c.form) ? 1.4 : 0), place: (_c, spot, roll, land) => {
      const road = land.lane(spot.x, spot.z, 400);
      if (!road) return null;
      for (let n = 0; n < 12; n++) {
        const side = n % 2 ? 1 : -1, off = between(roll(n), 60, 120), v = (roll(n + 20) - 0.5) * 160, { lane } = road, x = lane.x + Math.cos(lane.yaw) * off * side + Math.sin(lane.yaw) * v, z = lane.z - Math.sin(lane.yaw) * off * side + Math.cos(lane.yaw) * v, y = land.height(x, z);
        if (y - lane.y > 11 && land.steep(x, z, 10) < 0.6 && land.steep((x + lane.x) / 2, (z + lane.z) / 2, 10) < 0.62) return { x, y, z, yaw: toward({ x, z }, lane) };
      }
      return null;
    }, act: (h, field) => {
      const roll = rolls(h), band = new Band(field, h, { count: 18, uruk: (k) => k % 2, wake: 90, where: (k) => {
        const t = h.data.go ? Math.max(0, field.time - h.data.go - 1.2 - roll(k)) : 0, run = Math.min(140, t * 5.4), at = spread(h, (k - 8.5) * 2.1, (roll(k + 20) - 0.5) * 3 + run), fresh = h.data.go && field.time - h.data.go < 1.2 + roll(k);
        return { ...at, yaw: h.yaw, mode: fresh ? 'roar' : t > 0 && run < 140 ? 'chase' : 'idle', pace: 5.4, held: !h.data.go || t <= 0 };
      }, order: () => ({ hunt: 30 }) });
      return { update: (age, dt) => { if (!h.data.go && field.away(h.x, h.z) < 190) { h.data.go = field.time; field.sound.play('howl', { x: h.x, y: h.y + 2, z: h.z }, 1.2, 120, 0.5); } band.update(age, dt); } };
    } },
  { ...URUK, type: 'uruk-sentinels', scale: 'local', every: 500, duration: 900, range: 900, weight: (c) => 3.5 * near(c, 'aqueduct', 'interchange', 'broken'), place: site(['aqueduct', 'interchange', 'broken']), act: (h, field) => {
    const broken = h.data.kind === 2, tops = Array.from({ length: 5 }, (_, k): Stand & { y: number } => {
      const at = broken ? spread(h, (k % 2 ? 5 : -5), (k < 2 ? -1 : 1) * (6.5 + 1.5 * (k % 3))) : spread(h, (k - 2) * 5, k % 2 ? 2.8 : -2.8);
      let y = h.y;
      for (const up of [18, 9, 3]) y = Math.max(y, field.floor(at.x, at.z, h.y + up));
      return { ...at, y, yaw: 0 };
    });
    let told = false;
    const band = new Band(field, h, { count: 5, uruk: (k) => k % 2, wake: 34, where: (k, age) => ({ ...tops[k], yaw: guard(field, tops[k], k * 1.3 + 0.8 * Math.sin(age * 0.12 + k), 260), mode: told && (age + k * 2) % 13 < 2.4 ? 'roar' : 'idle' }) });
    return { update: (age, dt) => { if (!told && field.away(h.x, h.z) < 150) { told = true; field.sound.play('howl', { x: h.x, y: h.y + 9, z: h.z }, 1, 90, 0.52); } band.update(age, dt); } };
  } },
  // They do not get on with the others.
  { ...URUK, type: 'uruk-battle', scale: 'encounter', duration: 420, range: 1300, weight: (c) => (c.steep < 0.25 ? 0.9 : 0.2), place: plain(0.2, 25), act: (h, field) => {
    const roll = rolls(h), dead = (k: number, age: number) => smooth(0, 0.7, age - 25 - 330 * roll(k + 300));
    const orcs = new Band(field, h, { count: 18, uruk: (k) => k % 2, wake: 60, where: (k, age) => {
      const u = (k - 8.5) * 2.2, t = age * 2.2, v = Math.min(-1.2 + 1.2 * Math.sin(age * 0.6 + k), -45 + t), at = spread(h, u, v);
      return { ...at, yaw: h.yaw, mode: v < -4 ? 'chase' : 'attack', pace: 5 };
    } });
    const other: Happening = { ...h, seed: h.seed + 77 }, others = new Band(field, other, { key: 'other', count: 44, wake: 60, where: (k, age) => {
      const row = 1.3 + 14 * roll(k + 200) ** 1.6, u = (roll(k + 100) - 0.5) * 42, at = spread(h, u, Math.max(row, 32 + row - age * 1.1)), down = dead(k, age);
      return { ...at, yaw: h.yaw + Math.PI, mode: row > 32 + row - age * 1.1 ? 'idle' : 'walk', pace: 1.1, down, held: down > 0 };
    } });
    return { update: (age, dt) => {
      orcs.update(age, dt); others.update(age, dt); moan(field, h, h, 0.5, 60);
      const beat = Math.floor(field.time * 1.7);
      if (h.data.hit !== beat && age > 18 && field.away(h.x, h.z) < 500) { h.data.hit = beat; if (roll(beat % 400) < 0.6) field.sound.play(roll(beat % 300) < 0.3 ? 'crack' : 'bang', { x: h.x, y: h.y + 1, z: h.z }, 0.6, 45, 1.2 + roll(beat % 200)); }
      if (age > 18) field.cloud({ x: h.x, y: h.y, z: h.z }, (age % 6), { size: 14, life: 6, count: 9, alpha: 0.28, seed: Math.floor(age / 6), rise: 0.1 });
    } };
  } },
];

