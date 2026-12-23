import { CLIMATES } from '../../atlas';
import type { Species } from '../beasts';
import { bird, Flock, perched } from '../birds';
import type { Climate } from '../climate';
import { clamp, during, smooth } from '../climate';
import type { Field } from '../field';
import { Herd, NATURE, type Pack } from '../herd';
import type { Actor, Context, EventKind, Happening, Spot } from '../types';
import { swarm } from './micro';
import { between, carcass, one, onRoad, openGround, roadside, rolls } from './util';

type Place = NonNullable<EventKind['place']>;
/** Beside the road, about to cross it. */
const toCross = (away: number): Place => (_c, spot, roll, land) => {
  const at = onRoad(spot, land, 500);
  if (!at) return openGround(spot, land, roll);
  const side = roll(91) < 0.5 ? -1 : 1, x = at.x + Math.cos(at.yaw) * away * side, z = at.z - Math.sin(at.yaw) * away * side;
  return land.steep(x, z, 12) > 0.45 ? null : { x, y: land.height(x, z), z, yaw: at.yaw - (Math.PI / 2) * side + (roll(92) - 0.5) * 0.5 };
};
const open: Place = (_c, spot, roll, land) => openGround(spot, land, roll, 0.3, 30);
const pack = (h: Happening, field: Field, p: Pack) => new Herd(h, field, p);
const inside = (c: Context, list: Partial<Record<Climate, number>>) => (list[c.climate] ?? 0) * (1 - 0.7 * c.rain) * (c.form === 'salt' ? 0.15 : 1);
const herd = (type: string, scale: EventKind['scale'], weight: EventKind['weight'], place: Place, make: (h: Happening, roll: (n: number) => number) => Pack, extra: Partial<EventKind> = {}): EventKind => ({
  type, family: 'herd', scale, weight, place, duration: 170, range: 1100, cost: { animals: 14 }, act: (h, field) => pack(h, field, make(h, rolls(h))), ...extra,
});

const GAME: Record<Climate, [Species, number][]> = {
  Sahara: [['camel', 14], ['gazelle', 18]], Mojave: [['horse', 12], ['coyote', 5]], Outback: [['kangaroo', 16], ['camel', 10]],
  Atacama: [['vicuna', 16]], Namib: [['oryx', 16], ['gazelle', 20]], Arizona: [['horse', 14], ['goat', 12]],
};
export const gameOf = (climate: Climate, roll: number) => one(roll, GAME[climate]);

export const FAUNA: EventKind[] = [
  herd('camels', 'local', (c) => 1.5 * inside(c, { Sahara: 1.6, Outback: 0.5 }) * (0.4 + during(c.hour, 6, 19)), toCross(65), (_h, r) => ({ species: 'camel', count: 7 + Math.floor(r(1) * 9), mood: 'cross', pace: 1.5, apart: 5.2 })),
  herd('wild-horses', 'local', (c) => 1.6 * inside(c, { Mojave: 1.2, Arizona: 1.4, Namib: 0.6 }) * (c.form === 'mountain' ? 0.3 : 1) * during(c.hour, 6, 20), (_c, spot, roll, land) => {
    const at = onRoad(spot, land, 500);
    if (!at) return openGround(spot, land, roll, 0.25, 30);
    const side = roll(91) < 0.5 ? -1 : 1, x = at.x + Math.cos(at.yaw) * 34 * side, z = at.z - Math.sin(at.yaw) * 34 * side;
    return land.steep(x, z, 14) > 0.35 ? null : { x, y: land.height(x, z), z, yaw: at.yaw };
  }, (_h, r) => ({ species: 'horse', count: 8 + Math.floor(r(1) * 9), mood: 'along', apart: 4.6 }), { duration: 75 }),
  herd('oryx', 'local', (c) => 1.6 * inside(c, { Namib: 1.5, Sahara: 0.4 }) * (0.5 + during(c.hour, 5, 19)), open, (_h, r) => ({ species: 'oryx', count: 7 + Math.floor(r(1) * 9), mood: 'graze', apart: 6 })),
  herd('gazelles', 'local', (c) => 1.4 * inside(c, { Namib: 0.9, Sahara: 1 }) * during(c.hour, 5, 20), open, (_h, r) => ({ species: 'gazelle', count: 9 + Math.floor(r(1) * 10), mood: 'graze', apart: 5 }), { cost: { animals: 18 } }),
  herd('vicunas', 'local', (c) => 2.2 * inside(c, { Atacama: 1.5 }) * during(c.hour, 5, 20), open, (_h, r) => ({ species: 'vicuna', count: 7 + Math.floor(r(1) * 10), mood: 'graze', apart: 5.5 })),
  herd('kangaroos', 'local', (c) => 2 * inside(c, { Outback: 1.6 }) * (0.25 + during(c.hour, 4, 9) + during(c.hour, 17, 23)), toCross(55), (_h, r) => ({ species: 'kangaroo', count: 6 + Math.floor(r(1) * 9), mood: r(2) < 0.6 ? 'cross' : 'graze', pace: 6.5, apart: 6 })),
  herd('wild-goats', 'local', (c) => (c.form === 'mountain' || c.form === 'plateau' || c.form === 'rocks' ? 1.3 : 0.05) * inside(c, { Sahara: 1, Arizona: 1, Atacama: 0.6, Namib: 0.6, Mojave: 0.8 }), (_c, spot, roll, land) => {
    for (let k = 0; k < 16; k++) { const x = spot.x + (roll(100 + k) - 0.5) * 300, z = spot.z + (roll(130 + k) - 0.5) * 300, s = land.steep(x, z, 8); if (s > 0.22 && s < 0.58) return { x, y: land.height(x, z), z, yaw: roll(5) * 6 }; }
    return null;
  }, (_h, r) => ({ species: 'goat', count: 6 + Math.floor(r(1) * 9), mood: 'graze', apart: 3.8 })),
  herd('coyotes', 'local', (c) => 1.2 * inside(c, { Mojave: 1.5, Arizona: 1.2 }) * (0.3 + during(c.hour, 17, 8)), (c, spot, roll, land) => { const at = roadside(c, spot, land, roll, 26, 400); return at && land.steep(at.x, at.z, 10) < 0.45 ? at : openGround(spot, land, roll); }, (_h, r) => ({ species: 'coyote', count: 2 + Math.floor(r(1) * 4), mood: 'watch', apart: 5, young: 0 }), { cost: { animals: 5 } }),
  { type: 'howl', family: 'far-sound', scale: 'micro', every: 90, duration: 9, weight: (c) => (['Mojave', 'Arizona', 'Namib', 'Sahara'].includes(c.climate) ? 1.4 * c.night : 0), act: (h, field) => { const roll = rolls(h); let k = 0; return { update: (age) => { if (age > k * 2.6 && k < 3) { field.sound.play('howl', { x: h.x + (roll(k) - 0.5) * 300, y: h.y + 4, z: h.z + (roll(k + 4) - 0.5) * 300 }, 0.9, 160, 0.92 + 0.2 * roll(k + 8)); k++; } } }; } },
  { type: 'jackals', family: 'herd', scale: 'local', duration: 170, range: 900, cost: { animals: 5 }, weight: (c) => 1.2 * inside(c, { Namib: 1.4, Sahara: 0.9 }) * (0.3 + during(c.hour, 16, 9)), place: open,
    act: (h, field) => { const roll = rolls(h), animals = pack(h, field, { species: 'jackal', count: 3 + Math.floor(roll(1) * 3), mood: 'graze', apart: 2.2, young: 0 }), body = field.laid(h.x, h.z, h.yaw).scale(field.stage.root.scale.clone().setScalar(0.13)); return { update: (age, dt) => { carcass(field, body); swarm(field, h.x, h.y + 0.9, h.z, h.id); animals.update(age, dt); h.at.x = h.x; h.at.z = h.z; } }; } },
  herd('fennecs', 'micro', (c) => inside(c, { Sahara: 1.6, Namib: 0.5 }) * during(c.hour, 18, 7), (_c, spot, roll, land) => openGround(spot, land, roll, 0.4, 14, 6, 60), () => ({ species: 'fennec', count: 2, mood: 'graze', apart: 2.4, young: 0.5 }), { duration: 45, cost: { animals: 2 }, range: 260, every: 60 }),
  herd('meerkats', 'micro', (c) => inside(c, { Namib: 1.6, Sahara: 0.4 }) * during(c.hour, 7, 18), (_c, spot, roll, land) => openGround(spot, land, roll, 0.3, 14, 6, 60), (_h, r) => ({ species: 'meerkat', count: 5 + Math.floor(r(1) * 4), mood: 'watch', apart: 1.1 }), { duration: 60, cost: { animals: 6 }, range: 220, every: 80 }),
  herd('stray-dogs', 'local', (c) => (c.near && ['ruins', 'camp', 'fuel', 'truckstop', 'scrapyard', 'roadblock', 'depot', 'railyard'].includes(c.near.kind) ? 3 : 0.05), (c, spot) => (c.near ? { ...spot, x: c.near.x + Math.cos(c.near.yaw) * (c.near.radius * 0.5 + 6), z: c.near.z - Math.sin(c.near.yaw) * (c.near.radius * 0.5 + 6) } : spot), (_h, r) => ({ species: 'dog', count: 3 + Math.floor(r(1) * 4), mood: 'chase', apart: 2.4 }), { cost: { animals: 6 }, duration: 90 }),
  // A herd in flight says that something is coming.
  herd('fleeing-herd', 'regional', (c) => 0.5 * (c.form === 'mountain' ? 0.2 : 1), (_c, spot, roll, land) => {
    const at = openGround(spot, land, roll, 0.25, 30, 9, 400);
    return at && { ...at, yaw: Math.atan2(land.roll(1, 2, 3) - 0.5, land.roll(4, 5, 6) - 0.5) };
  }, () => ({ species: 'horse', count: 1, mood: 'flee' }), { // made below: the species depend on the desert
    duration: 70, range: 1500, cost: { animals: 24 },
    act: (h, field) => {
      const roll = rolls(h), [species, count] = gameOf(CLIMATES[field.atlas.climate], roll(1)), animals = pack(h, field, { species, count: Math.round(count * 1.4), mood: 'flee', apart: NATURE[species].height * 2.2 });
      let told = false;
      return { update: (age, dt) => {
        if (!told && age > 12) { told = true; field.spawn(roll(3) < 0.4 ? 'earthquake' : roll(3) < 0.75 ? 'sand-front' : 'rockfall', { x: h.x - Math.sin(h.yaw) * 500, z: h.z - Math.cos(h.yaw) * 500 }, 10 + 20 * roll(4)); }
        animals.update(age, dt);
      } };
    },
  }),
  { type: 'vultures', family: 'birds', scale: 'local', every: 200, duration: 240, range: 2400, weight: (c) => 1.7 * during(c.hour, 8, 19) * (1 - c.rain) * (c.climate === 'Outback' ? 0.6 : 1), place: open, act: (h, field) => vultures(h, field) },
  { type: 'crows', family: 'birds', scale: 'local', every: 160, duration: 260, range: 700, weight: (c) => 1.4 * during(c.hour, 6, 20), place: (c, spot, roll, land) => roadside(c, spot, land, roll, 2.6, 500) ?? openGround(spot, land, roll),
    act: (h, field) => {
      const roll = rolls(h), name = one(roll(1), ['covered_car', 'pickup70', 'pickup50', 'pickup90']), matrix = field.laid(h.x, h.z, h.yaw + (roll(2) - 0.5) * 1.6), box = field.boxOf(name), owner = {};
      const flock = new Flock({ shape: 'crow', count: 7 + Math.floor(roll(3) * 8), seed: h.seed, scale: 1.25, fear: 26, speed: 12, beat: 3.6, cry: 'caw', spots: (k) => {
        const r = (n: number) => field.roll(h.seed + k * 31, n);
        if (k < 5) { const p = field.eye.clone().set((r(1) - 0.5) * (box[3] - box[0]) * 0.7, box[4] * 0.97 - (r(2) < 0.4 ? 0.5 : 0), (r(3) - 0.5) * 1.2).applyMatrix4(matrix); return { x: p.x, y: p.y, z: p.z }; }
        const x = h.x + (r(1) - 0.5) * 11, z = h.z + (r(3) - 0.5) * 11; return { x, y: field.height(x, z), z };
      } });
      return { update: (_age, dt) => { field.stage.put(name, matrix); field.solid(owner, matrix, box); flock.update(field, h, dt); } };
    } },
  { type: 'startled-crows', family: 'birds', scale: 'micro', every: 70, duration: 40, range: 420, weight: (c) => 0.9 * during(c.hour, 6, 20) * (c.near ? 1.6 : 1), act: (h, field) => {
    const flock = new Flock({ shape: 'crow', count: 5 + (h.seed % 7), seed: h.seed, scale: 1.2, fear: 24, speed: 11, beat: 3.8, cry: 'caw', spots: (k) => { const x = h.x + (field.roll(h.seed + k, 1) - 0.5) * 9, z = h.z + (field.roll(h.seed + k, 2) - 0.5) * 9; return { x, y: field.height(x, z), z }; } });
    return { update: (_age, dt) => flock.update(field, h, dt) };
  } },
  { type: 'bats', family: 'birds', scale: 'local', every: 300, duration: 60, range: 900, weight: (c) => 5 * during(c.hour, 17.8, 21) * (c.near && ['tunnel', 'bridge', 'broken', 'portal'].includes(c.near.kind) ? 2 : 0.35),
    // They tell where the holes are: a tunnel, a bridge, the foot of a cliff.
    place: (_c, spot, roll, land) => {
      const [hole] = land.sites(spot.x, spot.z, 1500, (s) => ['tunnel', 'portal', 'bridge', 'broken'].includes(s.kind));
      if (hole) return { x: hole.x, y: hole.y + 4, z: hole.z, yaw: hole.yaw };
      for (let k = 0; k < 20; k++) { const x = spot.x + (roll(100 + k) - 0.5) * 420, z = spot.z + (roll(130 + k) - 0.5) * 420; if (land.steep(x, z, 5) > 0.8) return { x, y: land.height(x, z) + 1, z, yaw: roll(3) * 6 }; }
      return null;
    }, act: (h, field) => bats(h, field) },
  { type: 'flamingos', family: 'birds', scale: 'encounter', every: 700, duration: 420, range: 1500, weight: (c) => (c.form === 'salt' ? 4 : 0) * during(c.hour, 5, 20) * (c.climate === 'Atacama' ? 1.6 : 1),
    place: (_c, spot, roll, land) => { const at = openGround(spot, land, roll, 0.05, 90); return at && land.form(at.x, at.z) === 'salt' ? at : null; },
    act: (h, field) => {
      const roll = rolls(h), radius = between(roll(1), 55, 95), flock = new Flock({ shape: 'flamingo', stand: 'wader', count: 46, seed: h.seed, scale: 1.05, fear: 55, speed: 13, beat: 2.1, cry: 'screech', spots: (k) => {
        const a = field.roll(h.seed + k, 1) * 6.28, r = Math.sqrt(field.roll(h.seed + k, 2)) * radius * 0.55, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r * 0.6; return { x, y: field.height(x, z), z };
      } });
      return { update: (age, dt) => {
        field.air.lake = { x: h.x, z: h.z, radius, strength: smooth(0, 1, age) };
        flock.update(field, h, dt);
        swarm(field, h.x + radius * 0.8, h.y + 1.2, h.z, h.id);
        if (field.away(h.x, h.z) < radius * 0.8 && field.truck.speed > 3) splash(field);
      } };
    } },
  { type: 'high-flight', family: 'birds', scale: 'regional', every: 500, duration: 90, range: 4000, weight: (c) => 0.9 * (during(c.hour, 6, 10) + during(c.hour, 16, 20)), place: (_c, spot) => ({ ...spot, y: spot.y + 130, yaw: 2.2 }),
    act: (h, field) => ({ update: (age) => {
      const s = (age - 45) * 14;
      for (let k = 0; k < 23; k++) {
        const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1, x0 = side * row * 2.3, z0 = s - row * 2.6 + Math.sin(age * 0.4 + k) * 0.5, x = field.truck.x * 0 + h.x + x0 * Math.cos(h.yaw) + z0 * Math.sin(h.yaw), z = h.z - x0 * Math.sin(h.yaw) + z0 * Math.cos(h.yaw);
        bird(field, 'flamingo', x, h.y + Math.sin(age * 0.5 + row) * 0.7, z, h.yaw, { flap: age * 2 - row * 0.18, scale: 1.4 });
      }
    } }) },
];


/** Thrown by the wheels in shallow water. */
export function splash(field: Field): void {
  const { truck, puffs, time } = field, s = Math.sin(truck.heading), c = Math.cos(truck.heading), force = clamp(truck.speed / 16);
  for (let k = 0; k < 22; k++) {
    const u = (time * 2.1 + k * 0.618) % 1, side = k % 2 ? 1 : -1, out = side * (truck.half.x + u * 2.6 * force), back = -truck.half.z * (k % 4 < 2 ? 0.6 : -0.55) - u * truck.speed * 0.25;
    puffs.add(truck.x + c * out + s * back, truck.y - truck.half.y + 2.2 * force * Math.sin(u * Math.PI) + 0.1, truck.z - s * out + c * back, { look: k % 3 ? 'dust' : 'smoke', size: 0.3 + 0.9 * u, spin: k, color: [0.9, 0.93, 0.96], alpha: 0.5 * force * (1 - u) });
  }
  field.sound.loop('splash', 'water', null, 0.4 * force, 1);
}

/** Circles above what is dead. Also asked by the accidents. */
export function vultures(h: Happening, field: Field): Actor {
  const roll = rolls(h), count = h.data.count || 4 + Math.floor(roll(1) * 4), bare = h.data.bare > 0, body = field.laid(h.x, h.z, h.yaw), high = between(roll(2), 34, 62);
  body.scale(field.stage.root.scale.clone().setScalar(0.15));
  let next = 4;
  return { update: (age, dt) => {
    if (!bare) { carcass(field, body); swarm(field, h.x, h.y + 0.9, h.z, h.id); }
    const near = field.away(h.x, h.z), wary = clamp(1.6 - near / 70), t = age + 40;
    for (let k = 0; k < count; k++) {
      const r = (n: number) => field.roll(h.seed + k * 19, n), radius = between(r(1), 16, 40), way = r(2) < 0.75 ? 1 : -1, speed = 8.5 + 2 * r(3), a = way * (t * speed) / radius + r(4) * 6.28;
      const y = h.y + high * (0.65 + 0.6 * r(5)) + 3 * Math.sin(t * 0.21 + k) + wary * 12;
      const flap = Math.sin(t * 0.37 + k * 2.3) > 0.88;
      bird(field, 'vulture', h.x + Math.sin(a) * radius, y, h.z + Math.cos(a) * radius, a + (way * Math.PI) / 2, { flap: t * 1.5, soar: flap ? 0.35 : 1, bank: -way * 0.38, scale: 1.15 });
    }
    // Two of them are already at table.
    for (let k = 0; k < 2; k++) {
      const shy = clamp((52 - near) / 30), a = k * 2.4 + roll(6) * 6, r = 1.7 + shy * 16, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r, y = field.height(x, z);
      if (shy > 0.02) bird(field, 'vulture', x, y + shy * 15, z, a, { flap: t * 2.2, climb: 0.3 });
      else perched(field, 'vulture', x, y + 0.12, z, a + Math.PI + 0.3 * Math.sin(age * 0.6 + k), 1.05, 0.55 * Math.max(0, Math.sin(age * 1.3 + k * 2)));
    }
    if ((next -= dt) < 0) { next = 7 + 9 * field.roll(h.seed, Math.floor(age)); field.sound.play('screech', { x: h.x, y: h.y + high, z: h.z }, 0.55, 90); }
  } };
}

function bats(h: Happening, field: Field): Actor {
  const roll = rolls(h), a0 = h.yaw + (roll(1) - 0.5);
  return { update: (age) => {
    for (let k = 0; k < 90; k++) {
      const t = age - k * 0.32 - field.roll(k, 1) * 0.5;
      if (t < 0 || t > 24) continue;
      // A ribbon that winds upwards, each bat zigzagging around it.
      const run = t * 7.5, a = a0 + 0.8 * Math.sin(t * 0.35 + age * 0.03), wide = 0.8 + t * 0.35, x = h.x + Math.sin(a) * run + wide * Math.sin(t * 5.1 + k * 7), z = h.z + Math.cos(a) * run + wide * Math.cos(t * 4.3 + k * 3), y = h.y + 1.5 + t * 1.5 + 6 * Math.sin(t * 0.22) + wide * 0.7 * Math.sin(t * 6.3 + k);
      bird(field, 'bat', x, y, z, a + 0.9 * Math.cos(t * 5.1 + k * 7), { flap: t * 9 + k, scale: 2.1 });
    }
    if (field.roll(Math.floor(age * 3), 2) < 0.4) field.sound.play('flap', { x: h.x, y: h.y + 4, z: h.z }, 0.25, 20, 2.4);
  } };
}
