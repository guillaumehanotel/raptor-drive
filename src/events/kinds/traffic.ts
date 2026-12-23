import * as THREE from 'three';
import { inKit } from '../../kit';
import { clamp, during, smooth } from '../climate';
import { deckOf, Driver, Rover, type Way } from '../driver';
import { LIGHT, SMOKE, type Field } from '../field';
import type { Land } from '../land';
import type { Context, EventKind, Happening, Spot } from '../types';
import { between, one, rolls } from './util';

type Place = NonNullable<EventKind['place']>;
const PICKUPS = ['pickup50', 'pickup70', 'pickup90'];
const MET = { family: 'traffic', scale: 'encounter', duration: 260, range: 1900 } as const;
const road = (weight: number) => (c: Context) => (c.road ? (c.road.dirt ? 0.4 : 1) * weight * (1 - 0.6 * during(c.hour, 9, 16)) * (c.sand > 0.6 ? 0.2 : 1) : 0);

function wayOf(land: Land, x: number, z: number, heading: number, same: boolean): (Spot & { data: Record<string, number> }) | null {
  const found = land.lane(x, z, 300);
  if (!found || found.lane.crossing.kind === 'broken' && found.lane.crossing.away < 420) return null;
  const { lane } = found, along = Math.cos(lane.yaw - heading) > 0 ? 1 : -1;
  return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { index: found.index, main: found.kind === 'main' ? 1 : 0, at: found.at, way: same ? along : -along } };
}
/** On the road, coming, or going the same way as the truck. */
const coming: Place = (c, spot, _roll, land) => wayOf(land, spot.x, spot.z, c.truck.heading, false);
const ahead: Place = (c, spot, _roll, land) => wayOf(land, spot.x, spot.z, c.truck.heading, true);
const either: Place = (c, spot, roll, land) => (roll(77) < 0.5 ? coming : ahead)(c, spot, roll, land);
/** Out of the mirrors, on the road the truck follows. */
const behind: Place = (c, _spot, _roll, land) => {
  const here = land.lane(c.truck.x, c.truck.z, 14);
  if (!here || c.speed < 8) return null;
  return wayOf(land, c.truck.x - Math.sin(c.truck.heading) * 430, c.truck.z - Math.cos(c.truck.heading) * 430, c.truck.heading, true);
};
/** Somewhere aside, far, crossing the desert. */
const crossing: Place = (c, spot, roll, land) => {
  for (let n = 0; n < 8; n++) {
    const side = roll(n) < 0.5 ? -1 : 1, a = c.truck.heading + side * between(roll(n + 9), 0.5, 1.2), d = between(roll(n + 19), 480, 1000), x = c.truck.x + Math.sin(a) * d, z = c.truck.z + Math.cos(a) * d;
    if (land.steep(x, z, 14) > 0.5 || land.sites(x, z, 160).length) continue;
    return { x, y: land.height(x, z), z, yaw: c.truck.heading - side * between(roll(n + 29), 0.75, 1.75) };
  }
  void spot;
  return null;
};
const way = (h: Happening, further = 0): Way => ({ kind: h.data.main ? 'main' : 'side', index: h.data.index, at: h.data.at + h.data.way * further, way: h.data.way });
const follow = (h: Happening, one: { x: number; z: number }) => { h.at.x = one.x; h.at.z = one.z; };
/** One vehicle, one speed. */
const alone = (look: ConstructorParameters<typeof Driver>[2], speed: [number, number], extra?: (d: Driver, field: Field, h: Happening, age: number, dt: number) => { wanted?: number; side?: number; hurry?: number } | void): EventKind['act'] => (h, field) => {
  const roll = rolls(h), wanted = between(roll(1), ...speed), driver = new Driver(field, way(h), look, wanted * 0.9, h.id);
  return { update: (age, dt) => {
    const more = driver.crashed < 0 ? extra?.(driver, field, h, age, dt) : undefined;
    if (!driver.update(dt, more?.wanted ?? wanted, more?.side, more?.hurry)) return false;
    driver.draw();
    follow(h, driver);
  } };
};

const CARGO = ['drum', 'barrel', 'drum_red', 'pallet', 'gas', 'tire', 'trashbag', 'cone'];

export const TRAFFIC: EventKind[] = [
  { ...MET, type: 'slow-tanker', every: 800, cost: { cars: 1 }, weight: (c) => (c.road && !c.road.dirt ? road(1.4)(c) : 0), place: either, act: alone({ name: 'tanker', sound: 0.62, loud: 1 }, [11, 15]) },
  { ...MET, type: 'convoy', every: 1500, cost: { cars: 5 }, weight: (c) => road(0.9)(c) * (1 + during(c.hour, 6, 9)), place: either, act: (h, field) => {
    const roll = rolls(h), count = 3 + Math.floor(roll(1) * 4), wanted = between(roll(2), 13, 18), names = ['armored', 'hauler', 'armored', 'tipper', 'hauler', 'armored'];
    const all = Array.from({ length: count }, (_, k) => new Driver(field, way(h, -k * 21), { name: names[k], sound: 0.7, loud: k ? 0.5 : 0.9 }, wanted, `${h.id}${k}`));
    const deck = new THREE.Matrix4();
    return { update: (_age, dt) => {
      // Each keeps its distance to the one before; when one is hit the others stop.
      const down = all.some((d) => d.crashed >= 0);
      let alive = false;
      for (const [k, d] of all.entries()) {
        const before = all[k - 1], gap = before ? Math.hypot(before.x - d.x, before.z - d.z) : 21;
        if (!d.update(dt, down && d.crashed < 0 ? 0 : wanted + (gap - 21) * 0.35, undefined, 5)) continue;
        alive = true;
        d.draw();
        if (d.look.name === 'hauler') field.stage.put(k === 1 ? 'generator' : 'container_grey', deck.copy(d.matrix).multiply(new THREE.Matrix4().makeTranslation(0, deckOf('hauler'), -1.6)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).scale(new THREE.Vector3(0.75, 0.75, 0.75)));
      }
      follow(h, all[0]);
      return alive;
    } };
  } },
  { ...MET, type: 'survivors', every: 700, cost: { cars: 1 }, weight: (c) => 1.1 * (c.steep < 0.3 ? 1 : 0.3), place: crossing, act: (h, field) => {
    const roll = rolls(h), rover = new Rover(field, one(roll(1), PICKUPS), h.x, h.z, h.yaw, 17, h.id, { sound: 1.05 }), load = new THREE.Matrix4();
    return { update: (age, dt) => {
      const d = field.away(rover.x, rover.z);
      // They keep away from the truck.
      const flee = d < 70 ? Math.atan2(rover.x - field.truck.x, rover.z - field.truck.z) : h.yaw + 0.25 * Math.sin(age * 0.13);
      rover.update(dt, d < 90 ? 25 : 18, flee);
      rover.draw(1);
      if (d < 260) for (const [k, z] of [-0.9, -1.7].entries()) field.stage.put(['trashbag', 'drum'][k], load.copy(rover.matrix).multiply(new THREE.Matrix4().makeTranslation(k ? 0.35 : -0.3, 0.85, z)));
      follow(h, rover);
    } };
  } },
  // Four of them, faster than you. Further on they leave the road.
  { ...MET, type: 'bikers', every: 1100, cost: { cars: 2 }, weight: (c) => (inKit('biker') && c.speed > 9 ? road(1.6)(c) : 0), place: behind, act: (h, field) => {
    const roll = rolls(h), count = 3 + Math.round(roll(1)), all = Array.from({ length: count }, (_, k) => ({ d: new Driver(field, way(h, -k * 9), { name: 'biker', sound: 0.95 + 0.12 * roll(k + 5), loud: 0.7, careful: false }, 24, `${h.id}${k}`), r: null as Rover | null, passed: 0 }));
    return { update: (age, dt) => {
      const { truck } = field;
      for (const [k, b] of all.entries()) {
        if (b.r) {
          b.r.update(dt, 21, b.r.yaw + 0.25 * Math.sin(age * 0.5 + k));
          b.r.draw(0.8);
          continue;
        }
        const { d } = b, to = (truck.x - d.x) * Math.sin(d.yaw) + (truck.z - d.z) * Math.cos(d.yaw), w = d.lane?.width ?? 5;
        const near = to > -8 && to < 45, side = near ? (d.offset > 0 && !b.passed ? -w * 0.5 : d.offset) : w * (k % 2 ? 0.25 : 0.6);
        if (!d.update(dt, Math.min(46, Math.max(22, truck.speed + (to > -30 ? 9 : 4))) - k * 0.4, side, 6)) return false;
        if (to < -170 - k * 14 && d.crashed < 0) { b.r = new Rover(field, 'biker', d.x, d.z, d.yaw + (roll(2) < 0.5 ? -1 : 1) * 0.5, d.speed, `${h.id}${k}`, { sound: 1.1, springs: -2 }); continue; }
        // They lean.
        d.draw();
      }
      follow(h, all[0].r ?? all[0].d);
    } };
  } },
  // Catch up with him and he takes it for a challenge.
  { ...MET, type: 'lone-racer', every: 1200, cost: { cars: 1 }, weight: (c) => (inKit('racer') && c.road && !c.road.dirt ? road(1.2)(c) : 0), place: ahead, act: (h, field) => {
    const driver = new Driver(field, way(h), { name: 'racer', sound: 1.1, loud: 1.1, careful: false }, 17, h.id);
    let race = 0;
    return { update: (age, dt) => {
      const d = field.away(driver.x, driver.z), { truck } = field, to = (truck.x - driver.x) * Math.sin(driver.yaw) + (truck.z - driver.z) * Math.cos(driver.yaw), w = driver.lane?.width ?? 5;
      if (!race && d < 55) { race = age; field.sound.play('horn', driver, 0.9, 70, 1.2); }
      const wanted = race && age - race < 100 ? Math.min(54, Math.max(26, truck.speed + (to > -25 ? 7 : -1.5))) : 17;
      if (!driver.update(dt, wanted, w * 0.45 + (race ? 0.5 * Math.sin(age * 0.7) : 0), race ? 7.5 : 3)) return false;
      driver.draw();
      follow(h, driver);
    } };
  } },
  // Flat out, all over the road, the horn stuck.
  { ...MET, type: 'mad-truck', every: 1300, cost: { cars: 1 }, weight: (c) => (c.road && !c.road.dirt ? road(0.9)(c) : 0), place: coming, act: (h, field) => {
    const driver = new Driver(field, way(h), { name: 'hauler', trailer: 'trailer', sound: 0.8, loud: 1.4, careful: false }, 28, h.id);
    return { update: (age, dt) => {
      const w = driver.lane?.width ?? 5, wild = Math.sin(age * 0.62) * 0.75 + Math.sin(age * 1.43 + 1) * 0.35;
      if (!driver.update(dt, 31, wild * w * 0.95, 4)) return false;
      driver.draw();
      const nose = { x: driver.x + Math.sin(driver.yaw) * 4, y: driver.y + 2, z: driver.z + Math.cos(driver.yaw) * 4 };
      if (driver.crashed < 0) {
        field.sound.loop(`${h.id}horn`, 'horn', nose, age % 9 < 6.5 ? 1 : 0, 150, 0.72);
        const away = Math.abs(driver.offset) > w * 0.8 ? 1 : 0;
        if (away && field.away(driver.x, driver.z) < 200) field.sound.loop(`${h.id}slide`, 'slide', nose, 0.6, 60, 1.2);
        for (let k = 0; k < 9; k++) { const back = k * 0.16 + (age % 0.16), p = driver.point(-driver.speed * back); if (p) field.puffs.add(p.x, driver.y + 3.6 + back * 1.5, p.z, { look: 'smoke', size: 0.8 + back * 2.4, spin: k, color: SMOKE.black, alpha: 0.6 * (1 - back / 1.6) }); }
      }
      follow(h, driver);
    } };
  } },
  { ...MET, type: 'rally-buggy', every: 900, cost: { cars: 1 }, weight: (c) => (inKit('buggy') ? (c.form === 'sand' ? 2 : c.form === 'plain' || c.form === 'salt' ? 1.2 : 0.4) : 0), place: crossing, act: (h, field) => {
    const roll = rolls(h), rover = new Rover(field, 'buggy', h.x, h.z, h.yaw, 24, h.id, { sound: 1.35 });
    return { update: (age, dt) => {
      rover.update(dt, 27 + 5 * Math.sin(age * 0.2), h.yaw + 0.55 * Math.sin(age * 0.23 + roll(1) * 6), 9);
      rover.draw(1.1);
      follow(h, rover);
    } };
  } },
  { ...MET, type: 'tow-truck', every: 1000, cost: { cars: 1 }, weight: road(1), place: either, act: (h, field) => {
    const roll = rolls(h), wreck = one(roll(2), PICKUPS), driver = new Driver(field, way(h), { name: 'hauler', sound: 0.75 }, 14, h.id), deck = new THREE.Matrix4();
    return { update: (age, dt) => {
      if (!driver.update(dt, 15)) return false;
      driver.draw();
      field.stage.put(wreck, deck.copy(driver.matrix).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.05, Math.PI, 0)).setPosition(0, deckOf('hauler') - 0.12, -1.7)));
      const flash = age % 0.9 < 0.45 ? 1 : -1;
      if (driver.crashed < 0) field.lamp(new THREE.Vector3(flash * 0.7, 3.3, 2.5).applyMatrix4(driver.matrix), LIGHT.lamp, 1, 1, 10);
      follow(h, driver);
    } };
  } },
  // Nobody at the wheel, and the road goes down.
  { ...MET, type: 'runaway-bus', every: 1700, cost: { cars: 1 }, weight: (c) => (c.road ? 1.4 : 0), place: (c, spot, _roll, land) => {
      const found = land.lane(spot.x, spot.z, 300);
      if (!found) return null;
      for (let n = 0; n < 9; n++) {
        const at = found.at + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 70, lane = land.follow(found.kind, found.index, at);
        if (!lane || lane.crossing.away < 300 || Math.abs(lane.pitch) < 0.028) continue;
        return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { index: found.index, main: found.kind === 'main' ? 1 : 0, at, way: lane.pitch > 0 ? 1 : -1 } };
      }
      void c;
      return null;
    }, act: (h, field) => {
      const driver = new Driver(field, way(h), { name: 'bus', sound: 0.3, loud: 0, careful: false, lights: 0 }, 2, h.id), side = field.roll(h.seed, 4) < 0.5 ? -1 : 1;
      let fell = -1;
      const over = new THREE.Matrix4();
      return { update: (age, dt) => {
        const slope = driver.lane ? driver.lane.pitch * driver.way.way : 0, w = driver.lane?.width ?? 5;
        // It gains speed, misses the bend, and lies down in the sand.
        const leaving = age > 24 || driver.speed > 25;
        if (fell < 0) {
          if (!driver.update(dt, Math.max(0, driver.speed + (slope * 9.8 - 0.12) * 1.5), leaving ? side * (w + 14) : w * 0.3 * Math.sin(age * 0.3), 4)) return false;
          if ((Math.abs(driver.offset) > w + 7 || (age > 20 && driver.speed < 0.5)) && driver.crashed < 0) { fell = age; driver.hit(); driver.crashed = Math.max(0, driver.crashed); field.sound.play('bang', driver, 1.4, 120, 0.5); }
          driver.draw(0);
          field.sound.loop(`${h.id}creak`, 'creak', driver, 0.8, 60, 0.8 + driver.speed / 60);
        } else {
          driver.update(dt, 0);
          const t = Math.min(1, (age - fell) / 1.1), lean = -side * 1.5 * t * t;
          over.copy(driver.matrix).multiply(new THREE.Matrix4().makeRotationZ(lean)).multiply(new THREE.Matrix4().makeTranslation(side * 1.4 * t * t, 0, 0));
          field.car('bus', over, { roll: driver.rolled });
          if (field.away(driver.x, driver.z) < 110) field.solid(over, over, field.boxOf('bus'));
          field.cloud(driver, age - fell - 0.9, { size: 13, life: 8, count: 18 });
        }
        follow(h, driver);
      } };
    } },
  // One flees, two hunt.
  { ...MET, type: 'chase', every: 1500, cost: { cars: 3 }, weight: (c) => road(0.9)(c) * (1 + c.night), place: coming, act: (h, field) => {
    const roll = rolls(h), all = ['pickup70', 'armored', 'pickup90'].map((name, k) => new Driver(field, way(h, -k * 24), { name, sound: 1.1 - k * 0.1, careful: false }, 25, `${h.id}${k}`));
    return { update: (age, dt) => {
      const lost = all[0].crashed >= 0;
      for (const [k, d] of all.entries()) {
        const w = d.lane?.width ?? 5;
        if (!d.update(dt, lost && k ? 0 : 29 + (k ? 0.6 * Math.sin(age * 0.4 + k) : 0), k ? w * (k === 1 ? 0.4 : -0.35) : w * 0.6 * Math.sin(age * 0.8), 6)) return false;
        d.draw();
        // Shots, by bursts.
        const burst = Math.floor(age / 2.3), n = Math.floor(age * 9), shooting = k > 0 && !lost && d.crashed < 0 && field.roll(burst, k + roll(3) * 50) < 0.5 && age % 2.3 < 0.8;
        if (!shooting) continue;
        const p = new THREE.Vector3(-0.9, 1.7, 1.4).applyMatrix4(d.matrix), before = field.roll(n - 1, 40 + k) < 0.7 && n > (h.data[`n${k}`] ?? 0);
        if (age * 9 % 1 < 0.4) field.lamp(p, LIGHT.fire, 1.4, 1.1, 6);
        if (before) { h.data[`n${k}`] = n; field.sound.play('crack', p, 0.8, 160, 1.5 + 0.3 * roll(n % 30), field.away(p.x, p.z) / 340); }
        const t = age * 9 % 1, target = new THREE.Vector3(all[0].x, all[0].y + 1, all[0].z), from = p.clone().lerp(target, t * 0.8), to = p.clone().lerp(target, Math.min(1, t * 0.8 + 0.2));
        field.puffs.beam(from, to, { look: 'halo', size: 0.12, color: LIGHT.fire, alpha: 0.9, glow: 1 });
      }
      follow(h, all[0]);
    } };
  } },
  { ...MET, type: 'goods-truck', every: 900, cost: { cars: 1, bodies: 4 }, weight: road(1), place: either, act: (h, field) => {
    const roll = rolls(h), driver = new Driver(field, way(h), { name: 'hauler', sound: 0.72 }, 14, h.id), deck = new THREE.Matrix4();
    const load = Array.from({ length: 9 }, (_, k) => ({ name: one(roll(k + 3), ['drum', 'barrel', 'pallet', 'drum_red', 'cistern']), x: (k % 2 ? 0.6 : -0.6), y: 0, z: 0.3 - Math.floor(k / 2) * 1.05, yaw: roll(k + 30), gone: false }));
    let next = between(roll(1), 9, 16);
    return { update: (age, dt) => {
      if (!driver.update(dt, 16)) return false;
      driver.draw();
      const high = deckOf('hauler'), sin = Math.sin(driver.yaw), cos = Math.cos(driver.yaw);
      let last: (typeof load)[number] | undefined;
      for (const one of load) {
        if (one.gone) continue;
        last = one;
        field.stage.put(one.name, deck.copy(driver.matrix).multiply(new THREE.Matrix4().makeRotationY(one.yaw).setPosition(one.x, high + 0.02 + 0.02 * Math.abs(Math.sin(age * 9 + one.z)), one.z)));
      }
      const close = field.away(driver.x, driver.z) < 170;
      if (last && close && (next -= dt) < 0) {
        next = 7 + 9 * field.roll(Math.floor(age), 2);
        last.gone = true;
        field.drop(last.name, driver.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(last.x, high + 0.3, -5.2)), { x: sin * driver.speed * 0.75, y: 1.2, z: cos * driver.speed * 0.75 });
        field.sound.play('bang', driver, 0.6, 40, 1.4);
      }
      follow(h, driver);
    } };
  } },
  // The door shakes for a while. Then it opens.
  { ...MET, type: 'loose-trailer', every: 1000, duration: 420, cost: { cars: 1, bodies: 18 }, weight: (c) => (c.road && !c.road.dirt ? road(1.9)(c) : 0), place: ahead, act: (h, field) => {
    const driver = new Driver(field, way(h), { name: 'hauler', trailer: 'trailer', sound: 0.72, loud: 1 }, 14, h.id), COUNT = 46, door = new THREE.Matrix4();
    let shaking = -1, open = -1, out = 0;
    return { update: (age, dt) => {
      if (!driver.update(dt, 16)) return false;
      driver.draw();
      const { truck } = field, box = field.boxOf('trailer'), rear = new THREE.Vector3(0, 1.4, box[2]).applyMatrix4(driver.back), d = field.away(rear.x, rear.z);
      const following = (truck.x - driver.x) * Math.sin(driver.yaw) + (truck.z - driver.z) * Math.cos(driver.yaw) < 0;
      if (shaking < 0 && d < 75 && following) shaking = age;
      const s = shaking < 0 ? -1 : age - shaking;
      if (open < 0 && s > 5.5) { open = age; field.sound.play('bang', rear, 1.4, 70, 0.8); field.sound.play('creak', rear, 1, 60, 1.2); }
      const t = open < 0 ? -1 : age - open;
      if (s >= 0 && t < 0) field.sound.loop(`${h.id}rattle`, 'rattle', rear, 0.35 + 0.15 * s, 34, 0.9 + s * 0.06);
      // Two leaves: they shake, then swing and beat in the wind.
      for (const side of [-1, 1]) {
        const angle = t < 0 ? (s < 0 ? 0 : Math.abs(0.02 * s * Math.sin(age * 23 + side))) : 2.3 * smooth(0, 0.6, t) + 0.22 * Math.sin(age * 5 + side) * smooth(0.4, 1.5, t);
        door.copy(driver.back).multiply(new THREE.Matrix4().makeTranslation(side * 1.24, 2.42, box[2] - 0.05)).multiply(new THREE.Matrix4().makeRotationY(side * angle)).multiply(new THREE.Matrix4().makeTranslation(-side * 0.62, 0, 0)).scale(new THREE.Vector3(1.22, 2.7, 0.07));
        field.stage.shape('box', door, undefined, [0.27, 0.2, 0.15, 0]);
      }
      if (t >= 0) {
        const dark = driver.back.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.42, box[2] - 0.02)).scale(new THREE.Vector3(2.4, 2.65, 0.03));
        field.stage.shape('box', dark, undefined, [0.012, 0.011, 0.01, 0]);
        // In bursts, each at its own speed.
        const due = Math.floor(Math.min(COUNT, 7 * smooth(0.2, 0.8, t) + 2.6 * Math.max(0, t - 0.8)));
        if (out < due && d < 230) {
          const k = out++, r = (n: number) => field.roll(h.seed + k, n), v = driver.speed * between(r(1), 0.25, 0.95), aside = (r(2) - 0.5) * 5, sin = Math.sin(driver.yaw), cos = Math.cos(driver.yaw);
          const from = driver.back.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r(3) * 3, r(4) * 3, 0)).setPosition((r(5) - 0.5) * 1.5, 1.5 + r(6), box[2] - 1));
          field.drop(one(r(7), CARGO), from, { x: sin * v + cos * aside, y: 1 + r(8), z: cos * v - sin * aside }, { x: (r(9) - 0.5) * 12, y: 0, z: (r(10) - 0.5) * 12 });
          if (k % 3 === 0) field.sound.play('bang', rear, 0.6, 45, 1 + r(11));
        }
      }
      follow(h, driver);
    } };
  } },
  // Two lamps that come, very fast, without a sound. There is no car.
  { ...MET, type: 'ghost-car', every: 1800, weight: (c) => (c.road ? 1.7 * during(c.hour, 21.5, 4.5) : 0), place: coming, act: (h, field) => {
    const driver = new Driver(field, way(h), { name: 'racer', loud: 0, careful: false }, 27, h.id);
    let gone = 1, cold = false;
    return { update: (_age, dt) => {
      if (gone <= 0 || !driver.update(dt, 30)) return false;
      const d = field.away(driver.x, driver.z), bend = Math.abs(Math.sin(driver.yaw - (driver.point(60)?.yaw ?? driver.yaw)));
      if (d < 75 || (bend > 0.12 && d < 420)) gone -= dt * 2.5;
      if (gone < 0.6 && !cold && d < 110) { cold = true; field.sound.play('gust', field.truck, 1, 40, 0.6); field.sound.play('strange', field.truck, 0.5, 40, 0.8); }
      field.lamps(inKit('racer') ? 'racer' : 'pickup70', driver.matrix, clamp(gone) * field.night);
      follow(h, driver);
    } };
  } },
];
