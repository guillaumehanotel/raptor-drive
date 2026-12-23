import * as THREE from 'three';
import { minor } from '../../atlas';
import { Blown, type NatureName } from '../blown';
import { clamp, during, smooth } from '../climate';
import type { Field } from '../field';
import { LIGHT } from '../field';
import type { Actor, Context, EventKind, Happening, Spot } from '../types';
import { whirl } from '../whirl';
import { between, carcass, onRoad, openGround, roadside, rolls } from './util';

const usual = (c: Context) => 1 - 0.8 * c.rain;
/** Comes from the side the wind blows from, to cross in front. */
const upwind = (spot: Spot, land: Parameters<NonNullable<EventKind['place']>>[3], from: number): Spot => {
  const x = spot.x - 0.414 * from, z = spot.z - 0.91 * from;
  return { ...spot, x, z, y: land.height(x, z) };
};

/** Several light things let go together. */
function released(h: Happening, field: Field, list: [NatureName, number][], spread: number, push: number, wind: number, high = 0.4): Actor {
  const roll = rolls(h), things: Blown[] = [];
  let k = 0;
  for (const [name, count] of list) for (let n = 0; n < count; n++, k++) {
    const x = h.x + (roll(k * 5) - 0.5) * spread, z = h.z + (roll(k * 5 + 1) - 0.5) * spread, one = new Blown(name, x, field.height(x, z) + high * (0.3 + roll(k * 5 + 2)), z, roll(k * 5 + 3), name === 'weed' ? 0.75 + 0.7 * roll(k * 5 + 4) : 1);
    one.v.set(field.weather.direction.x * push, 1.6 * roll(k * 5 + 4), field.weather.direction.y * push);
    things.push(one);
  }
  return { update: (age, dt) => { for (const one of things) one.update(field, dt, wind * (age < 20 ? 1 : 0.6)); } };
}

/** A small creature that runs from one point to another. */
function runner(h: Happening, field: Field, shape: 'lizard' | 'snake', speed: number, sway: number, scale: number): Actor {
  const roll = rolls(h), matrix = new THREE.Matrix4(), grow = new THREE.Matrix4().makeScale(scale, scale, scale);
  let x = h.x, z = h.z, yaw = h.yaw, scared = shape === 'snake', gone = 0, driven = 0;
  return { update: (_age, dt) => {
    const away = field.away(x, z);
    if (!scared && away < 14 + field.truck.speed * 0.7) { scared = true; yaw = Math.atan2(x - field.truck.x, z - field.truck.z) + (roll(3) - 0.5) * 1.6; }
    // Runs by fits and starts.
    const moving = scared && (shape === 'snake' || Math.sin(gone * 5 + roll(4) * 6) > -0.55);
    if (scared) gone += dt;
    if (moving) { x += Math.sin(yaw) * speed * dt; z += Math.cos(yaw) * speed * dt; driven += speed * dt; yaw += Math.sin(gone * 2.3 + roll(5) * 9) * dt * 0.8; }
    if (Math.hypot(x - field.truck.x, z - field.truck.z) < 60) field.stage.shape(shape, field.laid(x, z, yaw, matrix, 0.01).multiply(grow), [sway * (moving ? 1 : 0.15), -driven * (shape === 'snake' ? 9 : 34), 0, 0]);
    return shape === 'snake' || gone < 5;
  } };
}

export const MICRO: EventKind[] = [
  { type: 'tumbleweed', family: 'litter', scale: 'micro', duration: 34, every: 22, weight: (c) => (c.form === 'salt' ? 0.5 : 1.6) * usual(c) * (0.6 + 0.5 * c.wind),
    place: (_c, spot, _roll, land) => upwind(spot, land, 32), act: (h, field) => released(h, field, [['weed', 1 + Math.floor(rolls(h)(70) * 2.6)]], 16, 4, 1.7) },
  { type: 'plastic-bag', family: 'litter', scale: 'micro', duration: 30, weight: (c) => (c.road || c.near ? 1 : 0.25) * usual(c),
    place: (_c, spot, _roll, land) => upwind(spot, land, 16), act: (h, field) => released(h, field, [['bag', 1 + Math.floor(rolls(h)(70) * 2)]], 6, 3, 1.5, 2) },
  { type: 'newspapers', family: 'litter', scale: 'micro', duration: 32, weight: (c) => (c.near ? 1.6 : c.road ? 0.9 : 0.1) * usual(c),
    place: (c, spot, roll, land) => roadside(c, spot, land, roll, 1.5), act: (h, field) => released(h, field, [['paper', 9]], 5, 1.5, 1.35) },
  { type: 'small-whirl', family: 'whirl', scale: 'micro', duration: 11, weight: (c) => 1.4 * during(c.hour, 10, 18) * usual(c) * (c.form === 'mountain' ? 0.4 : 1),
    act: (h, field) => { const roll = rolls(h), speed = between(roll(1), 1.5, 4); return { update: (age) => {
      const x = h.x + field.weather.direction.x * speed * age + Math.sin(age * 0.9 + roll(2) * 6) * 1.6, z = h.z + field.weather.direction.y * speed * age;
      whirl(field, { x, y: field.height(x, z), z }, { height: between(roll(3), 2.5, 7), radius: between(roll(4), 0.35, 0.9), strength: Math.sin(clamp(age / 11) * Math.PI) ** 0.6 * 0.9, seed: roll(5) * 90, key: h.id, litter: null });
    } }; } },
  { type: 'sand-gust', family: 'gust', scale: 'micro', duration: 9, weight: (c) => (c.form === 'sand' ? 2 : c.form === 'rocks' ? 0.4 : 1) * usual(c) * (0.5 + 0.5 * c.wind),
    place: (_c, spot, _roll, land) => upwind(spot, land, 26), act: (h, field) => gust(h, field, 24, 26, 9) },
  { type: 'lizard', family: 'critter', scale: 'micro', duration: 40, weight: (c) => 0.8 * during(c.hour, 8, 19) * usual(c) * (c.form === 'salt' ? 0.1 : 1), act: (h, field) => runner(h, field, 'lizard', 4.2, 0.05, 1.7) },
  { type: 'snake', family: 'critter', scale: 'micro', duration: 45, weight: (c) => 0.6 * (during(c.hour, 7, 11) + during(c.hour, 16, 22)) * usual(c) * (c.road ? 1.5 : 0.6),
    place: (_c, spot, _roll, land) => { const at = onRoad(spot, land, 120) ?? spot; return { ...at, x: at.x - Math.cos(at.yaw) * 5, z: at.z + Math.sin(at.yaw) * 5, yaw: at.yaw + Math.PI / 2 }; }, act: (h, field) => runner(h, field, 'snake', 0.55, 0.16, 1.8) },
  { type: 'bent-plants', family: 'gust', scale: 'micro', duration: 7, weight: (c) => (c.form === 'salt' ? 0.1 : 0.9) * (0.5 + 0.5 * c.wind),
    act: (h, field) => { let heard = false; return { update: (age) => {
      if (!heard) { heard = true; field.sound.play('gust', { x: h.x, y: h.y + 1, z: h.z }, 0.7, 40); }
      field.weather.add({ wind: 2.4 * Math.sin(clamp(age / 7) * Math.PI) });
    } }; } },
  { type: 'shaking-sign', family: 'metal', scale: 'micro', duration: 45, weight: (c) => (c.road && !c.near ? 1 : 0),
    place: (c, spot, roll, land) => roadside(c, spot, land, roll, 1.8, 80), act: (h, field) => sign(h, field) },
  { type: 'flying-sheet', family: 'metal', scale: 'micro', duration: 60, cost: { bodies: 1 }, weight: (c) => (c.near && c.near.away < c.near.radius + 40 ? 1.7 : 0) * usual(c),
    act: (h, field) => { let done = false; return { update: () => {
      if (done) return;
      done = true;
      const roll = rolls(h), { direction } = field.weather, k = 7 + 6 * roll(1);
      field.drop(roll(2) < 0.5 ? 'sheet' : 'sheet_torn', field.compose(h.x, h.y + 3 + 3 * roll(3), h.z, h.yaw, roll(4) * 0.8, roll(5) * 0.8), { x: direction.x * k, y: 4, z: direction.y * k }, { x: 3, y: 2 * roll(6), z: 4 });
      field.sound.play('bang', { x: h.x, y: h.y + 3, z: h.z }, 0.8, 25, 0.8);
    } }; } },
  { type: 'pebbles', family: 'rocks', scale: 'micro', duration: 14, weight: (c) => (c.steep > 0.45 ? 2.5 : 0),
    act: (h, field) => pebbles(h, field, 7, 0.34) },
  { type: 'loose-cable', family: 'metal', scale: 'micro', duration: 60, range: 340, weight: (c) => (c.road ? 0.9 : 0),
    place: (_c, spot, _roll, land) => { const [pole] = land.sites(spot.x, spot.z, 190, (s) => s.kind === 'power'); return pole ? { x: pole.x, y: pole.y, z: pole.z, yaw: pole.yaw } : null; }, act: (h, field) => cable(h, field) },
  { type: 'insects', family: 'critter', scale: 'micro', duration: 60, weight: (c) => (c.near?.kind === 'oasis' ? 3 : 0.35) * during(c.hour, 6, 20) * usual(c),
    place: (c, spot, roll, land) => (c.near?.kind === 'oasis' ? spot : openGround(spot, land, roll, 0.35, 9, 6, 40)),
    act: (h, field) => { const oasis = field.atlas.nearby(h.x, h.z)?.kind === 'oasis', matrix = field.laid(h.x, h.z, h.yaw).multiply(new THREE.Matrix4().makeScale(0.11, 0.11, 0.11)); return { update: () => {
      if (!oasis) carcass(field, matrix);
      swarm(field, h.x, h.y + (oasis ? 1.7 : 0.8), h.z, h.id);
    } }; } },
  { type: 'crest-dust', family: 'gust', scale: 'micro', duration: 16, range: 700, weight: (c) => (c.form === 'sand' ? 2.4 : c.form === 'plain' ? 0.5 : 0) * usual(c),
    place: (c, spot, roll, land) => crest(c, spot, roll, land), act: (h, field) => ({ update: (age) => plume(field, h, age, 16) }) },
  { type: 'rolling-can', family: 'litter', scale: 'micro', duration: 30, weight: (c) => (c.road && !c.road.dirt ? 1 : 0),
    place: (_c, spot, _roll, land) => { const at = onRoad(spot, land, 60); return at && { ...at, x: at.x - 3, y: at.y + 0.1 }; },
    act: (h, field) => { const it = new Blown('can', h.x, field.height(h.x, h.z) + 0.1, h.z, rolls(h)(1), 1.25); it.v.set(field.weather.direction.x * 3, 0.5, field.weather.direction.y * 3); return { update: (_a, dt) => {
      it.update(field, dt, 2);
      if (!it.resting) field.sound.loop(h.id, 'rattle', it.p, 0.12, 7, 1.7);
    } }; } },
  { type: 'neon', family: 'light', scale: 'micro', duration: 55, range: 900, weight: (c) => (c.near && ['fuel', 'truckstop', 'ruins', 'camp', 'scrapyard'].includes(c.near.kind) ? 3 * c.night : 0),
    place: (c, spot) => (c.near ? { x: c.near.x, y: c.near.y, z: c.near.z, yaw: c.near.yaw } : spot), act: (h, field) => neon(h, field) },
  { type: 'flapping-tarp', family: 'cloth', scale: 'micro', duration: 60, weight: (c) => (c.road || c.near ? 0.9 : 0.15) * (0.4 + 0.6 * c.wind),
    place: (c, spot, roll, land) => roadside(c, spot, land, roll, 3.5, 90) ?? spot, act: (h, field) => tarp(h, field) },
];

export function swarm(field: Field, x: number, y: number, z: number, key: string): void {
  const { time } = field, d = field.from(x, y, z);
  if (d > 70) return;
  for (let k = 0; k < 26; k++) {
    const a = time * (1.7 + (k % 5) * 0.5) + k * 1.9, b = time * (2.3 + (k % 7) * 0.35) + k;
    field.puffs.add(x + Math.sin(a) * 0.8 + Math.sin(b * 2.1) * 0.25, y + Math.sin(b) * 0.4, z + Math.cos(a * 0.9 + k) * 0.8, { look: 'halo', size: 0.028, color: [0.01, 0.01, 0.01], alpha: 1 });
  }
  field.sound.loop(`swarm ${key}`, 'insects', { x, y, z }, 0.35, 4);
}

/** A band of sand which runs over the ground, across the road. */
export function gust(h: Happening, field: Field, wide: number, count: number, life: number): Actor {
  const roll = rolls(h), direction = field.weather.direction.clone(), color = field.dust(h.x, h.z).clone().multiplyScalar(0.8);
  let heard = false;
  return { update: (age) => {
    if (!heard) { heard = true; field.sound.play('gust', { x: h.x + direction.x * 25, y: h.y + 1, z: h.z + direction.y * 25 }, 0.8, 30); }
    const strength = Math.sin(clamp(age / life) * Math.PI), front = age * 9.5;
    for (let k = 0; k < count; k++) {
      const across = (roll(k) - 0.5) * wide, back = roll(k + 60) * 22, u = (age * 0.5 + roll(k + 120)) % 1, along = front - back + u * 5;
      const x = h.x + direction.x * along - direction.y * across, z = h.z + direction.y * along + direction.x * across, y = field.height(x, z), s = 1.8 + 3 * u;
      field.puffs.add(x, y + s * 0.35, z, { look: k % 3 ? 'dust' : 'smoke', size: s, spin: roll(k) * 6 + u, color, alpha: 0.85 * strength * Math.sin(u * Math.PI), ground: y - 0.2 });
      if (k % 2) field.puffs.beam({ x: x - direction.x * 3, y: y + 0.12, z: z - direction.y * 3 }, { x: x + direction.x * 3, y: y + 0.18, z: z + direction.y * 3 }, { look: 'wisp', size: 0.8, color, alpha: 0.7 * strength * Math.sin(u * Math.PI) });
    }
    const near = clamp(1.3 - Math.abs(field.away(h.x + direction.x * front, h.z + direction.y * front)) / 24);
    if (near > 0) field.weather.add({ sand: 0.35 * near * strength, wind: 2.2 * near });
  } };
}

/** The highest ground around, with a slope below the wind. */
export function crest(_c: Context, spot: Spot, roll: (n: number) => number, land: Parameters<NonNullable<EventKind['place']>>[3]): Spot | null {
  let best: Spot | null = null, most = 2.2;
  for (let k = 0; k < 14; k++) {
    const x = spot.x + (roll(200 + k) - 0.5) * 340, z = spot.z + (roll(220 + k) - 0.5) * 340, y = land.height(x, z);
    const fall = y - (land.height(x + 0.414 * 22, z + 0.91 * 22) + land.height(x - 0.414 * 22, z - 0.91 * 22)) / 2;
    if (fall > most) { most = fall; best = { x, y, z, yaw: 0 }; }
  }
  return best;
}
/** Sand torn from a crest, all along it. */
export function plume(field: Field, at: { x: number; y: number; z: number }, age: number, life: number, wide = 34): void {
  const { direction, gust: force } = field.weather, strength = Math.sin(clamp(age / life) * Math.PI) ** 0.7, color = field.dust(at.x, at.z).clone();
  const haze = field.haze(field.from(at.x, at.y, at.z));
  for (let k = 0; k < 16; k++) {
    const across = (k / 15 - 0.5) * wide, x0 = at.x - direction.y * across, z0 = at.z + direction.x * across, y0 = field.height(x0, z0);
    for (let n = 0; n < 2; n++) {
      const u = (age * 0.42 + k * 0.37 + n * 0.5) % 1, far = u * (15 + 7 * force), s = 1.6 + 5.5 * u;
      field.puffs.add(x0 + direction.x * far, y0 + 0.4 + s * 0.2 - u * 1.2, z0 + direction.y * far, { look: n ? 'smoke' : 'dust', size: s, spin: k + u, color, alpha: 0.95 * strength * smooth(0, 0.1, u) * (1 - u), haze });
    }
  }
}

/** Small stones that roll down, without weight for the truck. */
export function pebbles(h: Happening, field: Field, count: number, size: number): Actor {
  const roll = rolls(h), matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), scale = new THREE.Vector3(), color = field.dust(h.x, h.z).clone().multiplyScalar(0.8);
  const stones = Array.from({ length: count }, (_, k) => ({ p: new THREE.Vector3(h.x + (roll(k) - 0.5) * 7, 0, h.z + (roll(k + 20) - 0.5) * 7), v: new THREE.Vector3(), late: roll(k + 40) * 3, s: size * (0.3 + 0.7 * roll(k + 60)) }));
  for (const s of stones) s.p.y = field.height(s.p.x, s.p.z);
  let knocked = 0;
  return { update: (age, dt) => {
    knocked -= dt;
    for (const [k, s] of stones.entries()) {
      if (age > s.late) {
        const n = field.terrain.normal(s.p.x, s.p.z, axis), ground = field.height(s.p.x, s.p.z);
        s.v.x += n.x * 9 * dt; s.v.z += n.z * 9 * dt; s.v.y -= 9.8 * dt;
        s.p.addScaledVector(s.v, dt);
        const drag = Math.exp(-dt * (n.y > 0.94 ? 2.4 : 0.25));
        s.v.x *= drag; s.v.z *= drag;
        const floor = Math.max(ground, field.height(s.p.x, s.p.z));
        if (s.p.y < floor + s.s * 0.4) {
          s.p.y = floor + s.s * 0.4;
          if (s.v.y < -2 && knocked <= 0) { knocked = 0.25; field.sound.play('slide', s.p, 0.3, 14, 2.4); }
          s.v.y = Math.max(0, -s.v.y * 0.42) + (Math.hypot(s.v.x, s.v.z) > 3 ? 0.6 : 0);
        }
        const speed = Math.hypot(s.v.x, s.v.z);
        if (speed > 0.2) q.setFromAxisAngle(axis.set(s.v.z, 0, -s.v.x).normalize(), (age * speed) / Math.max(0.1, s.s));
        if (speed > 2 && k % 2) field.puffs.add(s.p.x, s.p.y, s.p.z, { look: 'dust', size: 0.8, spin: age + k, color, alpha: 0.25 });
      } else q.identity();
      field.stage.shape(k % 2 ? 'rock_a' : 'rock_c', matrix.compose(s.p, q, scale.setScalar(s.s)), undefined, [color.r * 1.6, color.g * 1.6, color.b * 1.6, 0]);
    }
  } };
}

function sign(h: Happening, field: Field): Actor {
  const roll = rolls(h), post = new THREE.Matrix4(), plate = new THREE.Matrix4(), rust = [0.32, 0.17, 0.1, 0], face = roll(3) < 0.5 ? [0.75, 0.72, 0.62, 0] : [0.62, 0.46, 0.12, 0], q = new THREE.Quaternion(), e = new THREE.Euler();
  let next = 0.5;
  return { update: (age) => {
    const shake = Math.max(0, field.weather.gust - 0.7) * 0.05 + 0.25 * clamp(1 - field.away(h.x, h.z) / (6 + field.truck.speed * 0.25)) * clamp(field.truck.speed / 25);
    const lean = 0.14 * (roll(1) - 0.5) + shake * Math.sin(age * 31), y = field.height(h.x, h.z);
    q.setFromEuler(e.set(shake * 0.6 * Math.sin(age * 23), h.yaw + shake * Math.sin(age * 27 + 1), lean));
    field.stage.shape('box', post.compose(new THREE.Vector3(h.x, y + 1.1, h.z), q, new THREE.Vector3(0.07, 2.3, 0.07)), undefined, rust);
    const top = new THREE.Vector3(0, 1.0, 0.05).applyQuaternion(q);
    field.stage.shape('box', plate.compose(top.add(new THREE.Vector3(h.x, y + 1.1, h.z)), q, new THREE.Vector3(0.75, 0.75, 0.025)), undefined, face);
    if ((next -= field.dt) < 0) { next = 1.2 + 2.6 * roll(Math.floor(age)); if (shake > 0.01) field.sound.play(shake > 0.09 ? 'rattle' : 'creak', { x: h.x, y: y + 1.5, z: h.z }, 0.35 + 2 * shake, 10, 1.5); }
  } };
}

/** A line hanging from its pole, that swings and sometimes sparks. */
function cable(h: Happening, field: Field): Actor {
  const roll = rolls(h);
  let spark = 0, next = 1;
  return { update: (age, dt) => {
    const top = { x: h.x, y: h.y + 7.6, z: h.z }, swing = 0.5 * field.weather.gust * Math.sin(age * 1.7) + 0.3 * Math.sin(age * 2.9), { direction } = field.weather, n = 9;
    let last = top;
    for (let k = 1; k <= n; k++) {
      const u = k / n, bend = u * u, p = { x: h.x + direction.x * (swing * bend * 1.6) + 1.2 * Math.sin(h.yaw) * u, y: top.y - 6.3 * u, z: h.z + direction.y * (swing * bend * 1.6) + 1.2 * Math.cos(h.yaw) * u };
      field.puffs.beam(last, p, { look: 'beam', size: 0.045, color: [0.02, 0.02, 0.02], alpha: 1 });
      last = p;
    }
    field.sound.loop(h.id, 'hum', top, 0.22, 9);
    if ((next -= dt) < 0) { next = 2 + 5 * roll(Math.floor(age) + 5); spark = 0.5; field.sound.play('sparks', last, 0.6, 14); }
    if ((spark -= dt) > 0) sparks(field, last, 0.5 - spark, Math.floor(age));
  } };
}
/** White-blue sparks that fall. */
export function sparks(field: Field, at: { x: number; y: number; z: number }, age: number, seed: number, count = 12): void {
  field.puffs.add(at.x, at.y, at.z, { look: 'star', size: 1.6 * (1 - age), color: LIGHT.white, alpha: Math.max(0, 0.9 - age * 1.6) * (Math.sin(age * 90) > -0.3 ? 1 : 0.2), glow: 1 });
  for (let k = 0; k < count; k++) {
    const a = field.roll(seed + 9, k) * 6.28, v = 1 + 3 * field.roll(seed + 9, k + 30), x = at.x + Math.sin(a) * v * age, z = at.z + Math.cos(a) * v * age, y = at.y + v * 1.2 * age - 6 * age * age;
    field.puffs.beam({ x, y, z }, { x: x + Math.sin(a) * 0.12 * v, y: y - 0.12 - age, z: z + Math.cos(a) * 0.12 * v }, { look: 'beam', size: 0.03, color: [3, 2.2, 1.2], alpha: 1 - age, glow: 1 });
  }
}

function neon(h: Happening, field: Field): Actor {
  const roll = rolls(h), color = [[2.6, 0.2, 0.5], [0.2, 1.6, 2.4], [2.6, 0.9, 0.1]][Math.floor(roll(1) * 3)] as [number, number, number];
  const x = h.x + Math.cos(h.yaw) * -14, z = h.z + Math.sin(h.yaw) * 14, y = field.height(x, z) + 5.2;
  return { update: (age) => {
    const flicker = field.roll(h.seed, Math.floor(age * 13)) < 0.42 ? 0.12 : 1, on = (Math.sin(age * 0.7 + roll(2) * 6) > -0.4 ? flicker : 0.04) * smooth(0, 1, age);
    const c = Math.cos(h.yaw), s = -Math.sin(h.yaw);
    for (const [a, b] of [[[-1.6, 0.7], [1.6, 0.7]], [[-1.6, -0.7], [1.6, -0.7]], [[-1.6, -0.7], [-1.6, 0.7]], [[1.6, -0.7], [1.6, 0.7]], [[-1, -0.25], [0, 0.3]], [[0, 0.3], [1, -0.25]]]) {
      field.puffs.beam({ x: x + s * a[0], y: y + a[1], z: z + c * a[0] }, { x: x + s * b[0], y: y + b[1], z: z + c * b[0] }, { look: 'beam', size: 0.09, color, alpha: on, glow: 1 });
    }
    field.lamp({ x, y, z }, color, 0.35 * on, 1.8, 9);
    field.stage.shape('box', field.stage.pose(x, y - 2.8, z, h.yaw, 0, 0, new THREE.Vector3(0.14, 5.6, 0.14)), undefined, [0.16, 0.14, 0.13, 0]);
    field.sound.loop(h.id, 'neon', { x, y, z }, 0.35 * on, 9);
  } };
}

/** Torn cloth held by two posts, that cracks in the wind. */
function tarp(h: Happening, field: Field): Actor {
  const y = field.height(h.x, h.z), post = new THREE.Vector3(0.07, 1.9, 0.07), tint = [0.8, 0.7, 0.55, 0], matrix = new THREE.Matrix4(), turn = new THREE.Matrix4();
  let next = 0;
  return { update: (age, dt) => {
    const { gust: force } = field.weather;
    for (const d of [-1.1, 1.1]) field.stage.shape('box', field.stage.pose(h.x + Math.cos(h.yaw) * d, y + 0.95, h.z - Math.sin(h.yaw) * d, h.yaw, 0, 0.05 * d, post), undefined, [0.2, 0.15, 0.11, 0]);
    matrix.makeTranslation(h.x, y + 1.7, h.z).multiply(turn.makeRotationY(h.yaw)).multiply(turn.makeRotationX(1.15 - 0.55 * Math.min(1.6, force))).multiply(turn.makeTranslation(0, 0, 0.8));
    field.stage.shape('cloth', matrix, [0.09 + 0.09 * force, age * (7 + 4 * force), 1, 0], tint);
    if ((next -= dt) < 0) { next = 0.7 + 1.6 * field.roll(h.seed, Math.floor(age * 2)); field.sound.play('flap', { x: h.x, y: y + 1.4, z: h.z }, 0.25 + 0.2 * force, 9, 0.8 + 0.3 * field.roll(h.seed, 7 + Math.floor(age))); }
  } };
}
export { minor };
