import * as THREE from 'three';
import { smooth } from '../climate';
import { LIGHT, SMOKE } from '../field';
import { strike } from '../front';
import { Scene } from '../scene';
import type { EventKind } from '../types';
import { between, one, onRoad, openGround, roadside, rolls } from './util';

const TOWNS = ['ruins', 'fuel', 'truckstop', 'plant', 'depot', 'base', 'camp', 'railyard'];

/** What only follows something else, or leads to it. */
export const CHAINS: EventKind[] = [
  // Lightning, a transformer, the dark, the alarms, those they wake, and the station which burns.
  { type: 'power-failure', family: 'power', scale: 'local', every: 1500, duration: 620, range: 2600, weight: (c) => (c.near && TOWNS.includes(c.near.kind) ? 0.5 + 1.2 * c.night + 1.5 * c.rain : 0),
    place: (c, spot, roll, land) => {
      const town = land.sites(spot.x, spot.z, 900).find((s) => TOWNS.includes(s.kind));
      if (!town) return null;
      const fuel = land.sites(town.x, town.z, 900).find((s) => s.kind === 'fuel' || s.kind === 'truckstop'), at = roadside(c, town, land, roll, 6, 420) ?? town;
      return { x: at.x, y: land.height(at.x, at.z), z: at.z, yaw: at.yaw, data: { tx: town.x, tz: town.z, fuel: fuel ? 1 : 0, fx: fuel?.x ?? 0, fz: fuel?.z ?? 0 } };
    }, act: (h, field) => {
      const roll = rolls(h), { tx, tz, fuel, fx = 0, fz = 0 } = h.data, top = { x: h.x, y: h.y + 6.4, z: h.z }, m = field.laid(h.x, h.z, h.yaw), owner = {};
      const alarms = [0, 1, 2].map((k) => ({ x: tx + (roll(k) - 0.5) * 60, z: tz + (roll(k + 5) - 0.5) * 60, late: 4 + 3.2 * k, rate: between(roll(k + 9), 0.8, 1.3) }));
      return { update: (age, dt) => {
        field.stage.put('pylon', m); field.solid(owner, m, [-0.5, 0, -0.5, 0.5, 9, 0.5]);
        if (age < 0.6) { strike(field, top, 260, age, h.seed, 1.2); if (!h.data.struck) { h.data.struck = 1; field.sound.play('thunder', { ...top, y: top.y + 60 }, 1.8, 700); } }
        // The transformer: a blue flash, then a rain of sparks.
        field.blast(top, age - 0.35, dt, 5, h.seed & 63);
        if (age > 0.35 && age < 3.6) {
          const u = age - 0.35;
          field.puffs.add(top.x, top.y, top.z, { look: 'halo', size: 34, color: [0.8, 1.4, 2.8], alpha: field.roll(Math.floor(field.time * 24), 5) < 0.6 ? smooth(1.4, 0, u) : 0, glow: 1 });
          for (let k = 0; k < 70; k++) { const a = roll(k + 20) * 6.283, v = 2 + 7 * roll(k + 100), t = u - 0.9 * roll(k + 180); if (t < 0) continue; const y = top.y + (6 * roll(k + 260) - 1) * t - 4.9 * t * t; if (y < h.y) continue; field.puffs.add(top.x + Math.sin(a) * v * t, y, top.z + Math.cos(a) * v * t, { look: 'halo', size: 0.16, color: [2.8, 2, 0.9], alpha: smooth(2.4, 1, t), glow: 1 }); }
          field.sound.loop(`${h.id} sparks`, 'sparks', top, 1, 60);
        }
        if (age > 0.5 && !h.data.dark) { h.data.dark = 1; field.places.cut(field, tx, tz, 420, 560); }
        const burn = smooth(0.5, 6, age) * smooth(190, 120, age);
        field.fire(top, 1.3, burn, h.id);
        field.column(top, { height: 110, from: 1.2, to: 14, count: 18, rise: 5, color: SMOKE.black, alpha: 0.75 * burn, age });
        for (const [k, a] of alarms.entries()) {
          if (field.away(a.x, a.z) < 500) field.stage.shape('box', field.stage.pose(a.x, field.height(a.x, a.z) + 1.2, a.z, 0, 0, 0, new THREE.Vector3(0.1, 2.8, 0.1)), undefined, [0.25, 0.23, 0.2, 0]); // the post it is on
          const k2 = smooth(a.late, a.late + 1, age) * smooth(150 + 20 * k, 120 + 20 * k, age);
          if (k2 > 0) { field.sound.loop(`${h.id} ${k}`, 'alarm', { x: a.x, y: h.y + 2, z: a.z }, ((age * a.rate + k) % 1.1 < 0.65 ? 0.8 : 0.15) * k2, 150, a.rate); if ((age * a.rate) % 1 < 0.5) field.lamp({ x: a.x, y: field.height(a.x, a.z) + 2.6, z: a.z }, LIGHT.red, k2, 1.2); }
        }
        // They come to the noise.
        if (age > 24 && !h.data.called) { h.data.called = 1; field.spawn('wreck-crowd', { x: tx, z: tz }); }
        if (fuel && age > 46 && !h.data.lit) { h.data.lit = 1; field.spawn('station-fire', { x: fx + 9, z: fz - 4 }); }
      } };
    } },
  { type: 'station-fire', family: 'fire', scale: 'local', every: 0, duration: 520, range: 7000, weight: () => 0, act: (h, field) => ({ update: (age, dt) => {
    const k = smooth(0, 9, age) * smooth(520, 400, age);
    field.blast({ x: h.x, y: h.y + 1.5, z: h.z }, age - 11, dt, 13, 4);
    field.fire({ x: h.x, y: h.y + 0.5, z: h.z }, 4.6, k, h.id); field.fire({ x: h.x + 4, y: h.y + 0.5, z: h.z + 5 }, 3.2, k * smooth(11, 14, age), `${h.id}b`); field.fire({ x: h.x - 3, y: h.y + 0.5, z: h.z - 5 }, 2.6, k * smooth(11, 17, age), `${h.id}c`);
    field.column({ x: h.x, y: h.y + 3, z: h.z }, { height: 330, from: 5, to: 58, count: 34, rise: 10, color: SMOKE.black, alpha: 0.92 * k, age, fire: 0.8, seed: h.seed & 255 });
  } }) },
  // What a train loses where it crosses the road.
  { type: 'lost-goods', family: 'drift', scale: 'local', every: 0, duration: 1e6, lasting: true, range: 900, weight: () => 0, place: (_c, spot, _roll, land) => onRoad(spot, land, 60), act: (h, field) => {
    const roll = rolls(h), scene = new Scene(field, h), width = h.data.width ?? 5, side = roll(1) < 0.5 ? 1 : -1;
    // One half of the road stays free.
    for (let k = 0; k < 9; k++) scene.loose(one(roll(k + 10), ['drum', 'barrel', 'pallet', 'drum_red', 'log', 'gas']), side * between(roll(k + 30), 0.4, width + 2), (roll(k + 50) - 0.5) * 17, roll(k + 70) * 6);
    scene.put('container_grey', side * (width * 0.5 + 2.4), 11, 0.5 + roll(5), { roll: 0 });
    return { update: () => scene.update() };
  } },
  // Somebody calls. The voice gets clearer on the way to them.
  { type: 'distress-call', family: 'distress', scale: 'regional', every: 1100, duration: 900, range: 3000, weight: (c) => 1.1 * (1 - 0.6 * c.sand), place: (c, spot, roll, land) => {
    const a = c.truck.heading + (roll(1) - 0.5) * 1.3, d = between(roll(2), 800, 1300);
    return openGround({ ...spot, x: c.truck.x + Math.sin(a) * d, z: c.truck.z + Math.cos(a) * d }, land, roll, 0.16, 50, 14, 320);
  }, act: (h, field) => {
    const roll = rolls(h), scene = new Scene(field, h, false), voice = roll(3) < 0.5 ? 'distress-1' : 'distress-2', mast = scene.spot(0, 0), pole = field.laid(mast.x, mast.z, 0, undefined, 3).scale(new THREE.Vector3(0.09, 6.2, 0.09)), tip = new THREE.Vector3(0, 0.515, 0).applyMatrix4(pole);
    scene.put(one(roll(4), ['tipper', 'hauler', 'armored']), 7, -5, 0.6, { roll: 1.5, lift: 1.1 }); scene.put('tent', -5, 4, 1.9); scene.put('generator', 1.6, 1.2, 0.4);
    for (const [k, name] of ['drum', 'gas', 'pallet', 'trashbag', 'tire'].entries()) scene.loose(name, (roll(k + 20) - 0.5) * 16, (roll(k + 30) - 0.5) * 14, roll(k + 40) * 6);
    return { update: (age) => {
      scene.update();
      const d = field.away(h.x, h.z), fade = smooth(900, 860, age);
      field.stage.shape('box', pole, undefined, [0.2, 0.19, 0.18, 0]);
      field.lamp(tip, LIGHT.red, fade * (0.55 + 0.45 * Math.sin(age * 3)), 1.6, 9);
      // Found: the tape stops. There was only the tape.
      if (d < 13 && !h.data.found) { h.data.found = field.time || 1; field.sound.play('crack', { x: h.x, y: h.y + 1, z: h.z }, 0.7, 20, 1.6); }
      if (!h.data.found) field.radio(voice, fade * smooth(1500, 70, d) ** 1.3);
      else if (field.time - h.data.found < 7) field.sound.loop(h.id, 'static', { x: h.x, y: h.y + 1, z: h.z }, 0.5, 14);
    } };
  } },
  // Something fell here long ago, and somebody drew a line around it.
  { type: 'quarantine-crater', family: 'crater', scale: 'local', every: 1500, duration: 1e6, lasting: true, range: 1600, weight: (c) => (c.near || c.steep > 0.18 ? 0 : 0.45), place: (_c, spot, roll, land) => { const at = openGround(spot, land, roll, 0.13, 60, 12, 420); return at; }, act: (h, field) => {
    const roll = rolls(h), r = between(roll(1), 13, 19), soil = field.dust(h.x, h.z), tint = [soil.r * 0.6, soil.g * 0.58, soil.b * 0.56, 0];
    const lift = field.above(h.x, h.z, r), bowl = field.laid(h.x, h.z, roll(2) * 6, undefined, 0.02 + lift * 0.5).scale(new THREE.Vector3(r, r * 0.62, r)), floor = field.laid(h.x, h.z, 0, undefined, 0.09 + lift).scale(new THREE.Vector3(r * 1.94, 1, r * 1.94)), ash = field.laid(h.x, h.z, 1, undefined, 0.13 + lift).scale(new THREE.Vector3(r * 1.25, 1, r * 1.1));
    const stones = Array.from({ length: 34 }, (_, k) => { const a = roll(k + 10) * 6.283, d = r * between(roll(k + 60), 0.85, 2.3), s = between(roll(k + 110), 0.3, 1.5) * (d < r * 1.4 ? 1.3 : 0.7), x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; return { shape: one(roll(k + 160), ['rock_a', 'rock_b', 'rock_c'] as const), m: field.laid(x, z, a * 5, undefined, 0.1 * s).scale(new THREE.Vector3(s, s * 0.8, s)) }; });
    // The perimeter, with a way through on one side.
    const scene = new Scene(field, h, false), ring = r * 2.5;
    for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.283; if (k === 5 || k === 6) continue; const name = k % 4 === 0 ? 'blockade' : k % 2 ? 'cone' : 'drum_red'; if (roll(k + 200) < 0.12) continue; if (name === 'blockade') scene.put(name, Math.sin(a) * ring, Math.cos(a) * ring, a); else scene.loose(name, Math.sin(a) * ring, Math.cos(a) * ring, a); }
    scene.put('guardtower', Math.sin(1.9) * (ring + 7), Math.cos(1.9) * (ring + 7), 1.9 + Math.PI); scene.put('tent', Math.sin(1.4) * (ring + 9), Math.cos(1.4) * (ring + 9), 0.3); scene.put('generator', Math.sin(1.55) * (ring + 3), Math.cos(1.55) * (ring + 3), 1);
    return { update: (age) => {
      scene.update();
      field.stage.shape('rim', bowl, undefined, tint); field.stage.shape('plate', floor, undefined, [tint[0] * 0.55, tint[1] * 0.52, tint[2] * 0.5, 0]); field.stage.shape('plate', ash, undefined, [0.035, 0.03, 0.028, 0]);
      for (const s of stones) field.stage.shape(s.shape, s.m, undefined, [tint[0] * 0.7, tint[1] * 0.7, tint[2] * 0.7, 0]);
      if (field.night > 0.25) for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + 0.1, x = h.x + Math.sin(a) * ring, z = h.z + Math.cos(a) * ring; field.lamp({ x, y: field.height(x, z) + 1.3, z }, [1.6, 0.8, 0.1], (age * 0.9 + k * 0.17) % 1 < 0.4 ? 1 : 0, 0.8, 4); }
      field.column({ x: h.x, y: h.y, z: h.z }, { height: 24, from: 1.5, to: 7, count: 9, rise: 1.6, color: SMOKE.pale, alpha: 0.3, seed: 4 });
    } };
  } },
  { type: 'black-dunes', family: 'dunes', scale: 'local', every: 1300, duration: 1e6, lasting: true, range: 1500, weight: (c) => (c.near || c.steep > 0.22 ? 0 : c.climate === 'Atacama' ? 1.2 : 0.06), place: (_c, spot, roll, land) => openGround(spot, land, roll, 0.16, 95, 12, 420), act: (h, field) => {
    const roll = rolls(h), turn = field.weather.direction.angle(), dunes = Array.from({ length: 15 }, (_, k) => { const a = k * 2.399, d = 13 * Math.sqrt(k), x = h.x + Math.sin(a) * d + (roll(k) - 0.5) * 8, z = h.z + Math.cos(a) * d + (roll(k + 20) - 0.5) * 8, s = between(roll(k + 40), 5, 12); return field.laid(x, z, turn + (roll(k + 60) - 0.5) * 0.5, undefined, -0.15).scale(new THREE.Vector3(s, s * 0.24, s * 1.1)); });
    return { update: () => { for (const [k, m] of dunes.entries()) { const t = 0.05 + 0.02 * roll(k + 80); field.stage.shape('dune', m, undefined, [t * 1.08, t, t * 1.02, 0]); } } };
  } },
];
