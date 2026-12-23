import * as THREE from 'three';
import type { BuiltSite } from '../../sites';
import { inKit } from '../../kit';
import { clamp, during, smooth } from '../climate';
import { Rover } from '../driver';
import { LIGHT, type Rgb, SMOKE, spread } from '../field';
import { Flight } from '../flight';
import { Herd } from '../herd';
import { Scene } from '../scene';
import type { EventKind } from '../types';
import { between, one, openGround, rolls } from './util';

const AFAR = 40000, TAU = Math.PI * 2;
type Place = NonNullable<EventKind['place']>;
/** Far on one side, to cross in front of the truck. */
const across = (from: number, most = 0.35): Place => (c, _spot, roll, land) => {
  for (let n = 0; n < 12; n++) {
    const side = roll(n) < 0.5 ? -1 : 1, ahead = between(roll(n + 20), 0.45, 0.9), a = c.truck.heading + side * ahead, x = c.truck.x + Math.sin(a) * from, z = c.truck.z + Math.cos(a) * from, yaw = c.truck.heading - side * between(roll(n + 40), 1.2, 1.75);
    let rough = 0;
    for (let d = 0; d < from * 1.6; d += 60) rough = Math.max(rough, land.steep(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, 14));
    if (rough < most) return { x, y: land.height(x, z), z, yaw };
  }
  return null;
};
const town = (kinds: string[], reach: number): Place => (c, _spot, _roll, land) => {
  const s = land.sites(c.truck.x, c.truck.z, reach).find((o) => kinds.includes(o.kind) && Math.hypot(o.x - c.truck.x, o.z - c.truck.z) > 150);
  return s ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, data: { radius: s.radius } } : null;
};
const at = (built: BuiltSite, h: { x: number; z: number }) => Math.hypot(built.site.x - h.x, built.site.z - h.z) < 5;

/** Very rare, never announced. */
export const MYSTERIES: EventKind[] = [
  { type: 'ghost-convoy', family: 'mystery', scale: 'exceptional', every: 5400, duration: 150, range: 3000, weight: (c) => 1.6 * during(c.hour, 21.5, 4.5), place: across(620), act: (h, field) => {
    const roll = rolls(h), names = ['hauler', 'bus', 'pickup90', 'tipper', 'tanker', 'armored', 'pickup70', 'hauler', 'pickup50', 'bus', 'pickup90'], faded = names.map(() => -1), m = new THREE.Matrix4();
    return { update: (age) => {
      const { truck } = field, k = smooth(0, 4, age) * smooth(150, 143, age);
      for (const [n, name] of names.entries()) {
        const s = age * 8.5 - n * 19, wave = 9 * Math.sin(s * 0.011 + 1), x = h.x + Math.sin(h.yaw) * s + Math.cos(h.yaw) * wave, z = h.z + Math.cos(h.yaw) * s - Math.sin(h.yaw) * wave;
        if (n === 5) { h.at.x = x; h.at.z = z; }
        // Close to them, there is only sand.
        if (faded[n] < 0 && Math.hypot(x - truck.x, z - truck.z) < 34) faded[n] = field.time;
        if (faded[n] >= 0) { field.cloud({ x, y: field.height(x, z) + 1, z }, field.time - faded[n], { size: 9, life: 5, count: 18, alpha: 0.8 }); if (field.time - faded[n] < 0.1) field.sound.play('gust', { x, y: truck.y, z }, 1, 40, 0.6); continue; }
        field.laid(x, z, h.yaw + 0.1 * Math.cos(s * 0.011 + 1), m);
        field.car(name, m, { roll: s, lights: 0.5 * k * (roll(n + 40) < 0.3 && Math.sin(field.time * 13 + n) > 0.4 ? 0.2 : 1) });
        for (let q = 0; q < 3; q++) { const back = 4 + q * 4, px = x - Math.sin(h.yaw) * back, pz = z - Math.cos(h.yaw) * back; field.puffs.add(px, field.height(px, pz) + 0.7, pz, { look: 'wisp', size: 3 + q, spin: q + s * 0.1, color: [0.32, 0.35, 0.42], alpha: 0.34 * k }); }
      }
      field.sound.loop(h.id, 'creak', { x: h.at.x, y: h.y, z: h.at.z }, 0.7 * k, 130, 0.5); field.sound.loop(`${h.id} low`, 'strange', { x: h.at.x, y: h.y, z: h.at.z }, 0.5 * k, 160, 0.5);
    } };
  } },
  { type: 'sky-light', family: 'mystery', scale: 'exceptional', every: 5400, duration: 140, range: AFAR, weight: (c) => 1.8 * during(c.hour, 21, 4.8), place: (c, spot, roll, land) => {
    const a = c.truck.heading + (roll(1) - 0.5) * 0.9, d = between(roll(2), 700, 1000);
    return openGround({ ...spot, x: c.truck.x + Math.sin(a) * d, z: c.truck.z + Math.cos(a) * d }, land, roll, 0.16, 60, 14, 300);
  }, act: (h, field) => {
    let gone = -1;
    return { update: (age) => {
      if (!h.data.crater) { h.data.crater = 1; field.spawn('quarantine-crater', { x: h.x, z: h.z, yaw: h.yaw }); }
      if (gone < 0 && (age > 118 || (age > 10 && field.away(h.x, h.z) < 95))) { gone = age; field.sound.play('blast', { x: h.x, y: h.y + 90, z: h.z }, 0.9, 500, 0.35); field.places.cut(field, h.x, h.z, 1500, 25); }
      const u = gone < 0 ? 0 : age - gone, x = h.x + 4 * Math.sin(age * 0.4), y = h.y + 88 + 5 * Math.sin(age * 0.7) + 2600 * u ** 3, z = h.z + 4 * Math.cos(age * 0.31), k = smooth(0, 9, age) * smooth(1.6, 0.9, u), d = field.from(x, y, z), white: Rgb = [2, 2.5, 2.9];
      if (u > 3) return false;
      field.focus.set(x, y, z);
      field.puffs.add(x, y, z, { look: 'halo', size: 60 + d * 0.03, color: [0.5, 0.9, 1.5], alpha: 0.6 * k, glow: 1, haze: 0 });
      field.puffs.add(x, y, z, { look: 'halo', size: 15 + d * 0.012, color: white, alpha: k, glow: 1, haze: 0 });
      for (let n = 0; n < 7; n++) { const a = age * 1.7 + (n / 7) * TAU; field.puffs.add(x + 9 * Math.sin(a), y - 1.5, z + 9 * Math.cos(a), { look: 'halo', size: 3 + d * 0.004, color: n % 2 ? [2.6, 1.5, 0.6] : white, alpha: k, glow: 1, haze: 0 }); }
      if (u < 0.3) { field.puffs.beam({ x, y, z }, { x: h.x, y: h.y, z: h.z }, { look: 'beam', size: 16, color: [0.7, 1.1, 1.5], alpha: 0.3 * k, glow: 1 }); field.puffs.add(h.x, h.y + 1, h.z, { look: 'halo', size: 42, color: [0.7, 1.1, 1.5], alpha: 0.5 * k, glow: 1 }); }
      field.sound.loop(h.id, 'strange', { x, y, z }, 1.1 * k, 260, 0.75 + 0.05 * Math.sin(age)); field.sound.loop(`${h.id} hum`, 'hum', { x, y, z }, k, 200, 0.6);
    } };
  } },
  // Every window at once, then nothing.
  { type: 'town-awake', family: 'mystery', scale: 'exceptional', every: 5400, duration: 34, range: 3000, weight: (c) => (c.near?.kind === 'ruins' ? 6 : 1.4) * during(c.hour, 20.5, 4.8), place: town(['ruins'], 1100), act: (h, field) => {
    let panes: { x: number; y: number; z: number; nx: number; nz: number }[] | null = null;
    return { update: (age) => {
      if (!panes || !panes.length) {
        const built = [...field.terrain.loadedSites()].find((b) => at(b, h));
        if (!built) return;
        panes = [];
        const p = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4();
        built.root.updateMatrixWorld();
        for (const { frame, size: [w, high, l] } of built.facades) {
          m.copy(frame).premultiply(built.root.matrixWorld);
          for (const side of [0, 1, 2, 3]) {
            const flat = side < 2, long = flat ? l : w, out = (flat ? w : l) / 2 + 0.25, s = side % 2 ? 1 : -1, columns = Math.max(1, Math.min(5, Math.floor(long / 3.6)));
            for (let row = 0; row < Math.min(18, Math.floor(high / 3.4)); row++) for (let c = 0; c < columns; c++) {
              const along = ((c + 0.5) / columns - 0.5) * long * 0.86;
              p.set(flat ? s * out : along, 2 + row * 3.4, flat ? along : s * out).applyMatrix4(m); n.set(flat ? s : 0, 0, flat ? 0 : s).transformDirection(m);
              panes.push({ x: p.x, y: p.y, z: p.z, nx: n.x, nz: n.z });
            }
          }
        }
      }
      const on = age > 3 && age < 31 ? (age < 3.5 || (age > 29.4 && Math.sin(age * 47) > 0) ? 0.5 : 1) : 0;
      if (on && !h.data.on) { h.data.on = 1; field.sound.play('blast', { x: h.x, y: h.y + 5, z: h.z }, 0.5, 200, 0.4); }
      if (!on) { if (h.data.on === 1 && age > 31) { h.data.on = 2; field.sound.play('crack', { x: h.x, y: h.y + 5, z: h.z }, 1, 160, 0.5); } return; }
      const { eye } = field, seen = panes.filter((w) => (eye.x - w.x) * w.nx + (eye.z - w.z) * w.nz > 0), step = Math.max(1, Math.ceil(seen.length / 620));
      for (let k = 0; k < seen.length; k += step) { const w = seen[k], d = Math.hypot(eye.x - w.x, eye.z - w.z); field.puffs.add(w.x, w.y, w.z, { look: 'halo', size: 1.2 + spread(d), color: [2.2, 1.15, 0.36], alpha: on, glow: 1, haze: field.haze(d, 8000) }); }
      field.sound.loop(h.id, 'hum', { x: h.x, y: h.y + 4, z: h.z }, on, 140, 0.8);
      field.puffs.add(h.x, h.y + 14, h.z, { look: 'halo', size: 130, color: [0.9, 0.62, 0.3], alpha: 0.22 * on, glow: 1, haze: field.haze(field.away(h.x, h.z)) });
    } };
  } },
  { type: 'wild-hunt', family: 'mystery', scale: 'exceptional', every: 5400, duration: 95, range: 2600, cost: { animals: 90 }, weight: (c) => (['Mojave', 'Arizona', 'Namib', 'Outback'].includes(c.climate) ? 3.4 : 1.2) * during(c.hour, 5, 8), place: across(420, 0.42), act: (h, field) => new Herd(h, field, { species: 'horse', count: 100, mood: 'flee', apart: 4.4, young: 0.12 }) },
  // It looks for the only runway there is: the road.
  { type: 'last-flight', family: 'mystery', scale: 'exceptional', every: 5400, duration: 1e6, lasting: true, range: 9000, weight: (c) => (c.road && !c.road.dirt && inKit('freighter') ? 2 : 0), place: (c, _spot, _roll, land) => {
    const here = land.lane(c.truck.x, c.truck.z, 40);
    if (!here || here.lane.dirt) return null;
    const way = Math.cos(here.lane.yaw - c.truck.heading) > 0 ? 1 : -1, unit = Math.abs(here.kind === 'main' ? Math.cos(here.lane.yaw) : Math.sin(here.lane.yaw));
    // From where it touches to where it stops, nothing on the road, and hardly a bend.
    for (let d = 700; d < 1300; d += 100) {
      const lanes = [0, 1, 2, 3, 4, 5].map((k) => land.follow(here.kind, here.index, here.at + way * (d + k * 90) * unit));
      if (lanes.some((l) => !l || l.dirt || l.crossing.away < 120 || Math.abs(Math.sin(l.yaw - lanes[0]!.yaw)) > 0.09)) continue;
      const stop = lanes[5]!;
      if (lanes.some((l) => land.sites(l!.x, l!.z, 130).some((s) => Math.hypot(s.x - l!.x, s.z - l!.z) < s.radius + 26 && s.radius > 6))) continue;
      const yaw = Math.atan2(stop.x - lanes[0]!.x, stop.z - lanes[0]!.z);
      return { x: stop.x, y: stop.y, z: stop.z, yaw };
    }
    return null;
  }, act: (h, field) => {
    const TOUCH = 21, STOP = 33, SLIDE = 450, s = Math.sin(h.yaw), c = Math.cos(h.yaw), low = -field.boxOf('freighter')[1], end = 13, owner = {};
    const ground = (d: number) => field.height(h.x + s * d, h.z + c * d);
    const run = (t: number) => (t >= STOP ? 0 : t >= TOUCH ? -SLIDE * (1 - (t - TOUCH) / (STOP - TOUCH)) ** 2 : -SLIDE - (TOUCH - t) * 75);
    const flight = new Flight(field, (t) => { const d = run(t), up = t < TOUCH ? 150 * ((TOUCH - t) / TOUCH) ** 1.25 : 0, off = t > TOUCH ? end * smooth(TOUCH + 3, STOP, t) : 0; return { x: h.x + s * d + c * off, y: Math.max(ground(d) + low * 0.55 + up, ground(d) + low * 0.55), z: h.z + c * d - s * off }; }, 0.3);
    const still = field.laid(h.x + c * end, h.z - s * end, h.yaw + 0.3, undefined, low * 0.42).multiply(new THREE.Matrix4().makeRotationZ(0.09)), engine = new THREE.Vector3(9, 2, 3).applyMatrix4(still); engine.y = Math.max(engine.y, field.height(engine.x, engine.z) + 1.6);
    return { update: (age, dt) => {
      const { stage, sound } = field;
      if (age < STOP + 1) {
        if (age < STOP) flight.at(age, { pitch: age > TOUCH - 3 && age < TOUCH + 1.5 ? -0.07 : 0, roll: 0.13 * Math.sin(age * 1.4) * smooth(TOUCH + 1, TOUCH - 6, age) + 0.09 * smooth(TOUCH, STOP, age) });
        const p = flight.path(age), u = clamp((age - STOP + 3) / 3);
        if (u > 0) { const q = new THREE.Quaternion().setFromRotationMatrix(flight.matrix).slerp(new THREE.Quaternion().setFromRotationMatrix(still), u), v = new THREE.Vector3().setFromMatrixPosition(flight.matrix).lerp(new THREE.Vector3().setFromMatrixPosition(still), u); flight.matrix.compose(v, q, new THREE.Vector3(1, 1, 1)); }
        if (field.from(p.x, p.y, p.z) < 700) stage.put('freighter', flight.matrix); else flight.draw('freighter');
        flight.wake(age, { length: 9, count: 60, from: 5, to: 30, color: SMOKE.black, alpha: 0.9, drift: 2 });
        field.lamp(p, LIGHT.ember, 1, 5); field.puffs.add(p.x + c * 9, p.y + 1, p.z - s * 9, { look: 'flame', size: 6, color: [2.6, 1, 0.2], alpha: 0.9, glow: 0.5, spin: age * 3 });
        flight.heard(age, 'whirr', 2.2, 330, h.id);
        if (age > TOUCH) {
          const speed = 1 - (age - TOUCH) / (STOP - TOUCH), low2 = { x: p.x, y: ground(run(age)) + 0.4, z: p.z };
          sound.loop(`${h.id} slide`, 'slide', p, 2 * speed, 220, 0.6);
          for (let k = 0; k < 60; k++) { const a = field.roll(Math.floor(field.time * 40) + k, 1), v = field.roll(k, 7); field.puffs.add(low2.x - s * 26 * a + c * (v - 0.5) * 9, low2.y + 1.6 * a * v, low2.z - c * 26 * a - s * (v - 0.5) * 9, { look: 'halo', size: 0.22, color: [2.9, 1.8, 0.6], alpha: speed, glow: 1 }); }
          field.trail((back) => { const q = flight.path(Math.max(TOUCH, age - back)); return { x: q.x, y: ground(run(Math.max(TOUCH, age - back))), z: q.z }; }, 60 * speed, 2.4, 6);
          if (field.away(p.x, p.z) < 500) field.shake = Math.max(field.shake, 0.5 * speed * smooth(500, 60, field.away(p.x, p.z)));
          if (!h.data.down) { h.data.down = 1; sound.play('bang', p, 2.4, 420, 0.4); }
          if (field.away(p.x, p.z) < 90) field.solid(owner, flight.matrix, [-3, -3, -17, 3, 4, 17], true);
        }
      } else {
        stage.put('freighter', still);
        if (field.away(h.x, h.z) < 160) field.solid(owner, still, [-3, -3, -17, 3, 4, 17]);
        const burn = smooth(520, 260, age);
        if (age < STOP + 40) field.blast(engine, age - STOP - 24, dt, 15, 6);
        field.fire(engine, 4.5, burn, h.id); field.fire({ x: h.x + c * end, y: h.y + 3.4, z: h.z - s * end }, 3.4, burn * smooth(STOP + 24, STOP + 40, age), `${h.id}b`);
        field.column(engine, { height: 460, from: 6, to: 80, count: 38, rise: 13, color: SMOKE.black, alpha: 0.92 * smooth(900, 420, age), age: age - STOP + 14, fire: 0.8 * burn, seed: h.seed & 255 });
      }
      if (age > 90 && !h.data.crowd) { h.data.crowd = 1; if (age < 120) field.spawn('wreck-crowd', { x: h.x + c * end, z: h.z - s * end }); }
    } };
  } },
  // A race that nobody has ended.
  { type: 'ghost-race', family: 'mystery', scale: 'exceptional', every: 5400, duration: 75, range: 2600, cost: { cars: 5 }, weight: (c) => (inKit('buggy') && ['sand', 'plain', 'salt'].includes(c.form) ? 1.9 : 0.6), place: across(520, 0.45), act: (h, field) => {
    const roll = rolls(h), names = ['racer', 'buggy', 'racer', 'buggy', 'buggy', 'racer'].filter((n) => inKit(n)), cars = names.map((name, k) => new Rover(field, name, h.x + Math.cos(h.yaw) * (k % 2 ? 9 : -7) * (1 + roll(k)) - Math.sin(h.yaw) * k * 17, h.z - Math.sin(h.yaw) * (k % 2 ? 9 : -7) * (1 + roll(k)) - Math.cos(h.yaw) * k * 17, h.yaw, 30, `${h.id} ${k}`, { sound: 1.35 + 0.1 * k, springs: 1 }));
    return { update: (age, dt) => {
      const fade = smooth(75, 66, age), here = cars[1] ?? cars[0];
      for (const [k, one] of cars.entries()) {
        if (age < 68) { one.update(dt, 33 + 4 * Math.sin(age * 0.4 + k * 2), h.yaw + 0.22 * Math.sin(age * 0.31 + k * 1.3)); one.draw(2.6, 1); }
        for (let n = 0; n < 7; n++) { const u = (field.time * 0.3 + n / 7) % 1, x = one.x - Math.sin(one.yaw) * 60 * u, z = one.z - Math.cos(one.yaw) * 60 * u, s = 5 + 13 * u; field.puffs.add(x, field.height(x, z) + s * 0.35, z, { look: n % 2 ? 'dust' : 'smoke', size: s, spin: n + u, color: field.dust(x, z), alpha: 0.75 * fade * (1 - u) * smooth(0, 0.12, u) }); }
      }
      if (here) { h.at.x = here.x; h.at.z = here.z; }
    } };
  } },
  // Something repeats itself on the radio. Here is what sends it.
  { type: 'signal-station', family: 'mystery', scale: 'exceptional', every: 5400, duration: 1e6, lasting: true, range: 4200, weight: () => 1, place: (c, spot, roll, land) => {
    const a = c.truck.heading + (roll(1) - 0.5) * 1.1, d = between(roll(2), 1000, 1500);
    return openGround({ ...spot, x: c.truck.x + Math.sin(a) * d, z: c.truck.z + Math.cos(a) * d }, land, roll, 0.12, 80, 16, 380);
  }, act: (h, field) => {
    const scene = new Scene(field, h, false), slabs = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * TAU, u = Math.sin(a) * 17, v = Math.cos(a) * 17, p = scene.spot(u, v), high = 5.5 + (k % 3); return { x: p.x, z: p.z, y: p.y + high, m: field.laid(p.x, p.z, a, undefined, high / 2 - 0.4).scale(new THREE.Vector3(1.9, high, 0.7)), box: [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5], owner: {} }; });
    scene.put('dish', 0, 0, 0.4); scene.put('generator', 5, 6, 1); scene.put('container_grey', -7, 5, 2.1);
    return { update: (age) => {
      scene.update();
      const d = field.away(h.x, h.z), beat = field.time % 4.2, on = [0, 0.32, 0.64, 1.3, 1.9, 2.5].some((t, k) => beat > t && beat < t + (k < 3 ? 0.14 : 0.42)), since = h.data.found ? field.time - h.data.found : -1;
      if (d < 20 && !h.data.found) { h.data.found = field.time; field.sound.play('strange', { x: h.x, y: h.y + 4, z: h.z }, 1.6, 60, 0.5); }
      const mute = since >= 0 && since < 9; // one arrives, and it stops
      if (since > 9 && h.data.told !== 1) { h.data.told = 1; field.sound.play('blast', { x: h.x, y: h.y + 4, z: h.z }, 1.2, 120, 0.3); field.shake = 0.8; }
      for (const [k, s] of slabs.entries()) {
        field.stage.shape('box', s.m, undefined, [0.02, 0.02, 0.024, 0]);
        if (d < 120) field.solid(s.owner, s.m, s.box);
        if (!mute && (on || (since > 9 && since < 14))) field.lamp({ x: s.x, y: s.y + 0.3, z: s.z }, k % 3 ? LIGHT.red : [0.6, 1.4, 2.6], 0.9, 1.2, 5);
      }
      if (!mute) { field.radio('signal', smooth(3200, 60, d) ** 1.4); field.sound.loop(h.id, 'morse', { x: h.x, y: h.y + 5, z: h.z }, 0.7, 55, 0.8); field.sound.loop(`${h.id} hum`, 'hum', { x: h.x, y: h.y + 3, z: h.z }, 0.8, 45, 0.5); }
      void age;
    } };
  } },
  // Engines that have not run for years, for half a minute.
  { type: 'graveyard-awake', family: 'mystery', scale: 'exceptional', every: 5400, duration: 40, range: 3000, weight: (c) => (c.near?.kind === 'scrapyard' ? 6 : 1.4) * (0.25 + during(c.hour, 19.5, 5.5)), place: town(['scrapyard'], 1100), act: (h, field) => {
    const roll = rolls(h), names = ['pickup50', 'pickup70', 'pickup90', 'covered_car', 'hauler', 'pickup70', 'bus', 'pickup50'], rows: { name: string; m: THREE.Matrix4; late: number; x: number; z: number }[] = [], radius = h.data.radius ?? 60;
    // Those of the yard, and all those that sleep in the sand behind it.
    for (let k = 0; k < 150; k++) {
      const a = k * 2.399 + roll(1) * 6, d = radius + 4 + 7.6 * Math.sqrt(k), x = h.x + Math.sin(a) * d + (roll(k + 10) - 0.5) * 4, z = h.z + Math.cos(a) * d + (roll(k + 170) - 0.5) * 4;
      if (field.land.lane(x, z, 16) || field.steep(x, z, 6) > 0.4) continue;
      rows.push({ name: one(roll(k + 330), names), x, z, late: 1.5 + 6 * roll(k + 490), m: field.laid(x, z, Math.floor(roll(k + 650) * 4) * 1.57 + (roll(k + 810) - 0.5) * 0.7, undefined, -between(roll(k + 970), 0.1, 0.7)) });
    }
    return { update: (age) => {
      const built = [...field.terrain.loadedSites()].find((b) => at(b, h)), end = smooth(39, 33, age), flick = (k: number, late: number) => (age < late ? 0 : (age < late + 1.2 && Math.sin(age * 40 + k) < 0.3 ? 0.1 : 1) * end);
      if (built) for (const [k, thing] of built.placed.entries()) if (/pickup|car|bus|hauler|tipper|tanker|armored/.test(thing.name) && !/_wheel/.test(thing.name)) { const m = thing.matrix.clone().premultiply(built.root.matrixWorld); field.lamps(thing.name, m, flick(k, 0.5 + (k % 7) * 0.4)); }
      for (const [k, r] of rows.entries()) { const d = field.away(r.x, r.z); if (d < 260) field.stage.put(r.name, r.m); const on = flick(k, r.late); if (on > 0.05) field.lamps(r.name, r.m, on * 0.8); if (d < 170 && on > 0.3 && k % 4 === 0) field.puffs.add(r.x, r.m.elements[13] + 0.9, r.z, { look: 'wisp', size: 2.4, spin: age + k, color: [0.5, 0.5, 0.52], alpha: 0.25 * on }); }
      for (let k = 0; k < 4; k++) { const r = rows[Math.floor((k + 0.5) * rows.length / 4)]; if (r) field.sound.loop(`${h.id} ${k}`, 'engine', { x: r.x, y: h.y + 1, z: r.z }, 0.95 * flick(k, r.late), 80, 0.4 + 0.12 * k + 0.05 * Math.sin(age * 3 + k)); }
      if (age > 6 && !h.data.horn) { h.data.horn = 1; field.sound.play('horn', { x: h.x, y: h.y + 2, z: h.z }, 1.2, 160, 0.55); }
    } };
  } },
  // Every siren of the country, for a few minutes, for nobody.
  { type: 'all-sirens', family: 'mystery', scale: 'exceptional', every: 5400, duration: 110, range: AFAR, weight: () => 0.9, place: (c, spot, _roll, land) => (land.sites(c.truck.x, c.truck.z, 4500).length > 2 ? { ...spot, x: c.truck.x, z: c.truck.z } : null), act: (h, field) => {
    const posts = field.land.sites(h.x, h.z, 5200).filter((s) => s.radius > 14).slice(0, 14).map((s) => ({ x: s.x, y: s.y, z: s.z, mast: field.places.lampOf(s, 'red') }));
    return { update: (age) => {
      const k = smooth(0, 7, age) * smooth(110, 92, age);
      h.at.x = field.truck.x; h.at.z = field.truck.z;
      const near = posts.map((s, n) => ({ s, n, d: field.away(s.x, s.z) })).sort((a, b) => a.d - b.d);
      for (const [rank, { s, n, d }] of near.entries()) {
        const swing = 0.5 + 0.5 * Math.sin(age * 0.55 + n * 0.9), y = s.y + 20;
        if (rank < 4) field.sound.loop(`${h.id} ${n}`, 'siren', { x: s.x, y, z: s.z }, (1.1 - 0.2 * rank) * k, 620, 0.55 + 0.4 * swing * k);
        if (s.mast) field.puffs.add(s.mast.x, s.mast.y, s.mast.z, { look: 'halo', size: 2.5 + 2 * spread(d), color: LIGHT.red, alpha: k * (0.35 + 0.65 * +(Math.sin(age * 6 + n) > 0)) * (0.35 + 0.65 * field.night), glow: 1, haze: field.haze(d, 15000) * 0.7 });
      }
    } };
  } },
];
