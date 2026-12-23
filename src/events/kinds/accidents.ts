import * as THREE from 'three';
import { clamp, mix, smooth } from '../climate';
import { LIGHT, SMOKE } from '../field';
import { brink, clearRoad, Scene } from '../scene';
import type { Context, EventKind } from '../types';
import { one, rolls } from './util';

type Place = NonNullable<EventKind['place']>;
const PICKUPS = ['pickup50', 'pickup70', 'pickup90'];
const WRECKS = [...PICKUPS, 'pickup70', 'hauler', 'armored', 'pickup50', 'bus'];
const LASTING = { scale: 'encounter', every: 900, duration: 1e6, lasting: true, range: 1700 } as const;
const onRoad = (weight: number) => (c: Context) => (c.road && !c.road.dirt ? weight : c.road ? weight * 0.35 : 0);
const clear: Place = (c, spot, _roll, land) => clearRoad(c, spot, land);
const over: Place = (_c, spot, roll, land) => brink(spot, land, roll);
/** Birds find it first. */
const signal = (field: Parameters<EventKind['act']>[1], h: { x: number; z: number; data: Record<string, number> }) => { if (!h.data.birds) { h.data.birds = 1; field.spawn('vultures', { x: h.x + 5, z: h.z + 4 }, 0, { bare: 1, count: 4 }); } };

export const ACCIDENTS: EventKind[] = [
  // A truck on its side, across the road.
  { ...LASTING, type: 'overturned-truck', family: 'wreckage', weight: onRoad(1.1), cost: { bodies: 8 }, place: clear, act: (h, field) => {
    const roll = rolls(h), side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h);
    scene.put('trailer', side * (w * 0.55), 1, side * 1.32, { roll: Math.PI / 2, lift: 1.32, car: true });
    scene.put('hauler', side * (w + 5.5), 7.5, side * 0.5, { roll: 0.05, car: true });
    for (let k = 0; k < 9; k++) scene.loose(one(roll(k), ['pallet', 'barrel', 'drum', 'pallet', 'trashbag', 'gas']), side * (w * 0.4 - 4 - 7 * roll(k + 20)), -3 + 11 * roll(k + 40), roll(k + 60) * 6);
    return { update: (age) => {
      scene.update();
      scene.marks([[side * -w * 0.45, -42], [side * -w * 0.35, -22], [side * w * 0.1, -8]]);
      const p = scene.spot(side * (w + 5.5), 9.5, 1.6);
      field.column(p, { height: 60, from: 1.2, to: 13, count: 15, rise: 3.5, color: SMOKE.grey, alpha: 0.55 * smooth(900, 500, age), seed: h.seed & 63 });
      if (field.night > 0.2) field.lamp(scene.spot(side * (w + 4), 11, 1.2), LIGHT.head, field.roll(Math.floor(field.time * 5), 2) < 0.8 ? 0.7 : 0.1, 0.8, 8);
      if (age > 20) signal(field, h);
    } };
  } },
  // It leaks: whoever comes near sees the fire run up to the tank.
  { ...LASTING, type: 'leaking-tanker', family: 'wreckage', weight: onRoad(1), place: clear, act: (h, field) => {
    const side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h), LONG = 74, flat = new THREE.Vector3();
    scene.put('tanker', side * (w * 0.75), 3, side * 0.85, { roll: side * 0.13, car: true });
    const trail = Array.from({ length: 37 }, (_, k) => { const v = 1 - k * 2, u = side * (w * 0.6 - 2.2 * smooth(0, 30, k * 2)) + Math.sin(k * 0.7) * 0.7, p = scene.spot(u, v); return { p, m: field.laid(p.x, p.z, h.yaw + 0.2 * Math.sin(k), undefined, 0.022, p.y).scale(flat.set(0.5 + 0.45 * Math.sin(k * 1.7) ** 2, 0.012, 2.3).clone()) }; });
    const tank = scene.spot(side * (w * 0.75), 3, 1.6);
    return { update: (age, dt) => {
      scene.update();
      const { time, truck } = field, lit = h.data.lit ?? 0;
      const last = trail[trail.length - 1].p, near = Math.min(field.away(last.x, last.z), field.away(tank.x, tank.z));
      if (!lit) {
        if (near < 260) for (let k = 0; k < 5; k++) { const u = (time * 1.3 + k / 5) % 1; field.puffs.add(tank.x - side * 0.6, tank.y - 0.4 - 1.1 * u, tank.z, { look: 'drop', size: 0.22, color: [0.05, 0.045, 0.05], alpha: 0.9 }); }
        field.sound.loop(`drip ${h.id}`, 'water', tank, 0.4, 14, 1.4);
        // A hot exhaust over the line is enough.
        if (truck.speed > 2 && trail.some(({ p }, k) => k > 6 && Math.hypot(p.x - truck.x, p.z - truck.z) < 2.4)) h.data.lit = time;
        if (near < 48 && truck.speed > 5 && field.roll(h.seed, 5) < 0.6) h.data.lit = time;
      }
      const t = lit ? time - lit : -1, front = t * 17, reach = LONG - front, burnt = t > LONG / 17;
      for (const [k, { p, m }] of trail.entries()) {
        const d = k * 2;
        if (field.away(p.x, p.z) < 240) field.stage.shape('box', m, undefined, lit && d > reach ? [0.02, 0.018, 0.016, 0] : [0.035, 0.034, 0.04, 0]);
        if (lit && d > reach && k % 2 === 0) { const since = (d - reach) / 17, f = smooth(0, 0.3, since) * smooth(26, 12, since); if (f > 0.02) field.fire({ x: p.x, y: p.y, z: p.z }, 1.5, f, `${h.id}${k % 8}`); }
      }
      if (burnt) {
        const after = t - LONG / 17;
        field.blast(tank, after, dt, 13, 9);
        field.fire(tank, 6, smooth(300, 180, after), `${h.id}tank`);
        field.column(tank, { height: 380, from: 5, to: 70, count: 36, rise: 12, color: SMOKE.black, alpha: 0.9 * smooth(420, 250, after), age: after, fire: 0.8, seed: 4 });
      } else if (age > 30) signal(field, h);
    } };
  } },
  // Its lower deck still down: nobody could have built a better ramp.
  { ...LASTING, type: 'car-carrier', family: 'wreckage', weight: onRoad(1.2), place: clear, act: (h, field) => {
    const roll = rolls(h), side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h), u = side * w * 0.42;
    scene.put('hauler', u, 12.5, 0.04, { car: true });
    for (const [k, [a, b, turn]] of [[side * (w + 3), -7, 0.9], [side * (w + 6), 3, 2.2], [side * (w + 4), 17, -0.4]].entries()) scene.put(PICKUPS[k], a, b, turn, { car: true, ...(k === 1 ? { roll: Math.PI, lift: 1.75 } : {}) });
    const LENGTH = 15, TOP = 3.7, tilt = Math.asin(TOP / LENGTH), middle = scene.spot(u, 0.2), turn = field.laid(middle.x, middle.z, h.yaw, undefined, TOP / 2 - 0.08, middle.y).multiply(new THREE.Matrix4().makeRotationX(-tilt));
    const part = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => turn.clone().multiply(new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z));
    const bars = [...[-1.05, 1.05].map((x) => part(x, 0, 0, 1.05, 0.12, LENGTH)), ...[-1.62, 1.62].map((x) => part(x, 0.14, 0, 0.1, 0.4, LENGTH)), ...Array.from({ length: 8 }, (_, k) => part(0, -0.12, -6.6 + k * 1.9, 3.2, 0.12, 0.16))];
    const legs = [3.4, 7].flatMap((z) => [-1.5, 1.5].map((x) => { const top = new THREE.Vector3(x, 0, z).applyMatrix4(turn), y = field.height(top.x, top.z), high = top.y - y; return new THREE.Matrix4().makeRotationY(h.yaw).scale(new THREE.Vector3(0.16, high, 0.16)).setPosition(top.x, y + high / 2, top.z); }));
    const deck = part(0, 0, 0, 3.3, 0.16, LENGTH), owner = {};
    for (let k = 0; k < 5; k++) scene.loose(one(roll(k), ['tire', 'tire', 'sheet_torn']), side * -w * 0.5 + (roll(k + 9) - 0.5) * 6, 14 + 9 * roll(k + 20), roll(k + 30) * 6);
    return { update: (age) => {
      scene.update();
      scene.marks([[u - 1, -60], [u + side * 0.6, -30], [u, -8]]);
      for (const m of bars) field.stage.shape('box', m, undefined, [0.2, 0.1, 0.06, 0]);
      for (const m of legs) field.stage.shape('box', m, undefined, [0.13, 0.08, 0.06, 0]);
      field.solid(owner, deck, [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
      if (age > 30) signal(field, h);
    } };
  } },
  // Half of it over the void. The slightest thing and it goes.
  { ...LASTING, type: 'hanging-trailer', family: 'wreckage', weight: (c) => (c.near && ['bridge', 'broken'].includes(c.near.kind) ? 2.4 : c.road ? 0.5 : 0), place: over, act: (h, field) => {
    const { side = 1, edge = 9, depth = 8 } = h.data, scene = new Scene(field, h, false), yaw = h.yaw + side * Math.PI / 2, dx = Math.sin(yaw), dz = Math.cos(yaw);
    const x = h.x + dx * (edge - 1.5), z = h.z + dz * (edge - 1.5), top = field.height(h.x + dx * (edge - 3), h.z + dz * (edge - 3)) + 0.1, owner = {}, m = new THREE.Matrix4();
    let fell = 0, landed = false;
    return { update: (age, dt) => {
      scene.marks([[-side * 42, 7], [-side * 16, 3], [side * (edge - 4), 0]], 1.9);
      const near = field.away(x, z), t = h.data.gone ? field.time - h.data.gone : -1;
      if (!h.data.gone && near < 26 && (field.truck.speed > 9 || near < 11)) { h.data.gone = field.time; field.sound.play('creak', { x, y: top, z }, 1.5, 70, 0.6); }
      // Balanced, then sliding, then falling along the slope.
      const sway = 0.045 * Math.sin(age * 0.8) + 0.02 * Math.sin(age * 1.9), slide = t < 0 ? 0 : t < 1.1 ? 1.2 * t * t : 1.45 + 6 * (t - 1.1) + 4.6 * (t - 1.1) ** 2;
      const most = edge > 0 ? 9 + depth * 1.9 : 20, s = Math.min(slide, most), px = x + dx * s, pz = z + dz * s, ground = field.height(px, pz), ahead = field.height(px + dx * 5, pz + dz * 5);
      const lean = t < 0 ? 0.12 + sway : mix(0.16, Math.atan2(field.height(px - dx * 5, pz - dz * 5) - ahead, 10) + 0.12, smooth(0.4, 2, t)), spin = t < 0 ? 0 : 0.9 * smooth(1.6, 3.2, t) * side;
      const y = t < 0 ? top : Math.max(ground + 0.1 + 1.3 * Math.sin(spin), top - 0.2 - 4.9 * Math.max(0, t - 1.1) ** 2);
      m.copy(field.stage.pose(px, y, pz, yaw + 0.06, lean, spin));
      field.car('trailer', m);
      if (near < 120) field.solid(owner, m, field.boxOf('trailer'), true);
      if (t < 0) field.sound.loop(`hang ${h.id}`, 'creak', { x, y: top, z }, 0.5 * Math.abs(Math.cos(age * 0.8)), 26, 0.5);
      else if (s < most) { field.sound.loop(`hang ${h.id}`, 'slide', { x: px, y, z: pz }, 1.1, 90, 0.9); field.cloud({ x: px, y: ground, z: pz }, (t % 0.7) * 3, { size: 5, life: 2.6, count: 8, seed: Math.floor(t / 0.7) }); }
      if (s >= most && !landed) { landed = true; fell = age; if (t < 12) { field.sound.play('blast', { x: px, y, z: pz }, 0.9, 140, 1.3); field.sound.play('bang', { x: px, y, z: pz }, 1.4, 140, 0.5); field.shake = Math.max(field.shake, clamp(0.7 - near / 120)); } else fell = -100; }
      if (landed) field.cloud({ x: px, y: ground, z: pz }, age - fell, { size: 15, life: 9, count: 16, rise: 0.3 });
      void dt;
    } };
  } },
  // Fifteen of them, on a road wide enough for that. There is a way through.
  { ...LASTING, type: 'pile-up', family: 'wreckage', every: 1500, weight: (c) => (c.road && c.road.width > 9 ? 2.6 : 0), place: clear, act: (h, field) => {
    const roll = rolls(h), w = h.data.width || 12, scene = new Scene(field, h), lines = Math.floor((w * 2) / 4.6);
    let count = 0;
    for (let row = 0; row < 8 && count < 15; row++) {
      const gap = Math.round((lines - 1) * (0.5 + 0.42 * Math.sin(row * 1.1 + roll(1) * 6)));
      for (let k = 0; k < lines && count < 15; k++) {
        if (Math.abs(k - gap) < 1.5 || roll(row * 9 + k) < 0.3) continue;
        const name = one(roll(row * 9 + k + 100), WRECKS), over = roll(row * 9 + k + 200), long = name === 'bus' || name === 'hauler';
        scene.put(name, (k - (lines - 1) / 2) * 4.6 + (roll(row * 9 + k + 300) - 0.5), row * 8.5 - 30 + 2 * roll(row * 9 + k + 400), (roll(row * 9 + k + 500) - 0.5) * (long ? 0.7 : 2.6),
          over < 0.12 && !long ? { roll: Math.PI, lift: 1.8, car: true } : over < 0.24 && !long ? { roll: Math.PI / 2, lift: 1, car: true } : { car: true });
        count++;
      }
    }
    const smoking = scene.things.filter((_, k) => k % 5 === 1), burning = scene.things[Math.min(3, scene.things.length - 1)];
    return { update: (age) => {
      scene.update();
      for (const [k, t] of smoking.entries()) field.column({ x: t.x, y: t.matrix.elements[13] + 1.4, z: t.z }, { height: 70, from: 1.4, to: 15, count: 13, rise: 4, color: k % 2 ? SMOKE.grey : SMOKE.black, alpha: 0.65 * smooth(1500, 800, age), seed: k * 7 });
      if (burning) field.fire({ x: burning.x, y: burning.matrix.elements[13] + 1.1, z: burning.z }, 2.2, smooth(700, 400, age), h.id);
      // One alarm which will not give up.
      if (field.away(h.x, h.z) < 300) field.sound.loop(`alarm ${h.id}`, 'alarm', scene.spot(3, 8, 1), age % 14 < 8 ? 0.5 : 0, 40, 1.15);
      for (const [k, t] of scene.things.entries()) if (k % 4 === 0) { const on = field.time % 0.9 < 0.45, p = { x: t.x, y: t.matrix.elements[13] + 0.9, z: t.z }; if (on) field.lamp(p, LIGHT.lamp, 0.6, 1.4); }
      if (age > 20) signal(field, h);
    } };
  } },
  // Its passengers are still inside, in a way.
  { ...LASTING, type: 'bus-of-dead', family: 'wreckage', undead: true, weight: onRoad(1), place: clear, act: (h, field) => {
    const side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h);
    scene.put('bus', side * w * 0.7, 0, side * 0.75, { roll: side * Math.PI / 2, lift: 1.5, car: true });
    const way = scene.spot(side * w * 0.7 - side * 4.5, -4);
    return { update: () => {
      scene.update();
      scene.marks([[-side * w * 0.3, -50], [side * w * 0.1, -20], [side * w * 0.6, -6]], 1.9);
      const near = field.away(h.x, h.z);
      if (near < 120) field.sound.loop(`knock ${h.id}`, 'bang', scene.spot(side * w * 0.7, 1, 1.4), field.time % 1.7 < 0.25 ? 0.5 : 0, 26, 0.7);
      // They come out one by one when they hear an engine.
      if (near < 95 && !h.data.out) h.data.out = field.time;
      const n = h.data.count ?? 0;
      if (h.data.out && n < 14 && field.time - h.data.out > n * 0.7) { h.data.count = n + 1; field.zombies.summon(new THREE.Vector3(way.x + (field.roll(h.seed, n) - 0.5) * 5, way.y, way.z + (field.roll(h.seed, n + 30) - 0.5) * 5), { hunt: 25 }); }
    } };
  } },
  // The deck lets go of its edges when one drives on it.
  { ...LASTING, type: 'falling-bridge', family: 'bridge', weight: (c) => (c.near && ['bridge', 'aqueduct', 'interchange', 'broken'].includes(c.near.kind) ? 3 : 0), place: (_c, spot, _roll, land) => { const s = land.sites(spot.x, spot.z, 900).find((o) => ['bridge', 'aqueduct', 'interchange', 'broken'].includes(o.kind)); return s ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, data: { across: s.kind === 'aqueduct' || s.kind === 'interchange' ? 1 : 0, high: s.kind === 'aqueduct' ? 17 : s.kind === 'interchange' ? 8 : 0 } } : null; }, act: (h, field) => {
    const roll = rolls(h), c = Math.cos(h.yaw), s = Math.sin(h.yaw);
    const chunks = Array.from({ length: 13 }, (_, k) => {
      const along = (k - 6) * 6 + 3 * roll(k), side = (roll(k + 20) < 0.5 ? -1 : 1) * (h.data.across ? 4.6 : 7.8), [u, v] = h.data.across ? [along, side] : [side, along];
      return { x: h.x + c * u + s * v, z: h.z - s * u + c * v, size: 0.7 + 1.1 * roll(k + 40), when: 0.4 + k * 0.42 + roll(k + 60), out: Math.sign(side), name: one(roll(k + 80), ['slab', 'rubble', 'stones', 'slab']) };
    });
    return { update: (age, dt) => {
      const near = field.away(h.x, h.z);
      if (!h.data.go && near < 46 && field.truck.speed > 4) { h.data.go = field.time; field.sound.play('crack', h, 1.3, 90, 0.6); }
      if (!h.data.go) return;
      const t = field.time - h.data.go;
      if (t < 8) { field.shake = Math.max(field.shake, 0.35 * smooth(8, 4, t) * smooth(110, 30, near)); field.sound.loop(`deck ${h.id}`, 'rumble', h, 0.9 * smooth(8, 5, t), 70, 0.9); }
      for (const [k, one] of chunks.entries()) {
        const a = t - one.when, y0 = h.y + h.data.high + 0.6, g = field.height(one.x, one.z);
        if (a < 0) continue;
        const x = one.x + (h.data.across ? s : c) * one.out * 1.6 * Math.min(a, 2.4), z = one.z + (h.data.across ? c : -s) * one.out * 1.6 * Math.min(a, 2.4), y = y0 - 4.9 * a * a, down = y < g;
        const last = Math.sqrt(Math.max(0.1, (y0 - g) / 4.9)), spin = Math.min(a, last) * 2.4 + k;
        field.stage.set(one.name, x, down ? g - 0.2 : y, z, spin, down ? 0.2 : spin, down ? 0.1 : spin * 0.7, one.size);
        if (a - dt <= last && a > last) field.sound.play('bang', { x, y: g, z }, 1, 90, 0.4);
        field.cloud({ x, y: g, z }, a - last, { size: 5 * one.size, life: 5, count: 7, seed: k });
        if (a < 1.2) field.cloud({ x: one.x, y: y0 - 0.5, z: one.z }, a, { size: 2.6, life: 1.6, count: 5, seed: k + 30 });
      }
      void age;
    } };
  } },
  // Lamps on, engine running, nobody.
  { ...LASTING, type: 'idling-car', family: 'abandoned', weight: (c) => onRoad(1.1)(c) * (1 + 0.8 * c.night), place: clear, act: (h, field) => {
    const roll = rolls(h), side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h), name = one(roll(1), PICKUPS), yaw = side * (0.12 + 0.3 * roll(2));
    const body = scene.put(name, side * (w * 0.62), 0, yaw, { car: true }), tail = new THREE.Vector3(0.6, 0.45, field.boxOf(name)[2] - 0.1).applyMatrix4(body), bag = scene.spot(side * (w * 0.62) + 2.4, 1.5);
    void bag;
    scene.loose('trashbag', side * (w * 0.62) - 2.2, 1.4, 1); scene.loose('gas', side * (w * 0.62) - 2.6, -0.4, 2);
    return { update: () => {
      scene.update();
      field.lamps(name, body, 0.35 + 0.65 * field.night);
      const d = field.away(h.x, h.z);
      field.sound.loop(`idle ${h.id}`, 'engine', { x: h.x, y: h.y + 1, z: h.z }, 0.7, 16, 0.55);
      field.sound.loop(`radio ${h.id}`, 'static', { x: h.x, y: h.y + 1, z: h.z }, 0.35, 9);
      if (d < 130) for (let k = 0; k < 7; k++) { const u = (field.time * 0.6 + k / 7) % 1; field.puffs.add(tail.x - Math.sin(h.yaw + yaw) * u * 1.8, tail.y + 0.7 * u, tail.z - Math.cos(h.yaw + yaw) * u * 1.8, { look: 'wisp', size: 0.25 + 1.1 * u, spin: k + u, color: SMOKE.pale, alpha: 0.5 * (1 - u) }); }
    } };
  } },
  // The marks go straight on where the road turns.
  { ...LASTING, type: 'broken-barrier', family: 'wreckage', weight: (c) => (c.near && ['bridge', 'broken'].includes(c.near.kind) ? 2.2 : c.road ? 0.5 : 0), place: over, act: (h, field) => {
    const { side = 1, edge = 9 } = h.data, scene = new Scene(field, h, false), roll = rolls(h);
    for (let k = -5; k <= 5; k++) if (Math.abs(k) > 1) scene.put('blockade', side * (edge - 1.6), k * 2.4, Math.PI / 2 + (Math.abs(k) === 2 ? side * k * 0.25 : 0));
    scene.put('blockade', side * (edge + 3), 1.6, 0.6, { roll: 1.2, lift: 0.4 });
    const down = edge + 9 + 6 * roll(1), wreck = scene.put(one(roll(2), PICKUPS), side * down, 1, 1.1, { roll: Math.PI, lift: 1.75, car: true });
    return { update: (age) => {
      scene.update();
      scene.marks([[-side * 42, 9], [-side * 20, 4], [side * (edge - 4), 0.5], [side * edge, 0]]);
      const p = { x: wreck.elements[12], y: wreck.elements[13] + 0.3, z: wreck.elements[14] };
      field.column(p, { height: 90, from: 1.3, to: 17, count: 17, rise: 4, color: SMOKE.black, alpha: 0.75 * smooth(1400, 700, age), seed: h.seed & 31 });
      field.fire(p, 1.8, smooth(260, 130, age), h.id);
      if (age > 15) signal(field, h);
    } };
  } },
  // The logs went on without the truck.
  { ...LASTING, type: 'log-truck', family: 'wreckage', weight: onRoad(1), cost: { bodies: 12 }, place: clear, act: (h, field) => {
    const roll = rolls(h), side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h);
    scene.put('hauler', side * (w * 0.8), 10, side * 0.35, { car: true });
    for (let k = 0; k < 4; k++) scene.put('log', side * (w * 0.8) - 0.3 + k * 0.24, 1 + (k % 2) * 0.9, Math.PI / 2 + side * 0.3 + (roll(k) - 0.5) * 0.3, { lift: 0.12 * k, scale: 1.7 });
    for (let k = 0; k < 11; k++) scene.loose('log', side * w * 0.6 - side * (roll(k + 9) * w * 1.6), -10 + 20 * roll(k + 30), roll(k + 50) * 3);
    return { update: (age) => { scene.update(); scene.marks([[0, -50], [side * 1.2, -20], [side * w * 0.7, -2]], 1.9); if (age > 30) signal(field, h); } };
  } },
  // A trailer opens uphill: forty tires come down the road.
  { ...LASTING, type: 'tire-slide', family: 'wreckage', every: 1300, weight: onRoad(1), cost: { bodies: 14 }, place: clear, act: (h, field) => {
    const roll = rolls(h), side = h.data.side || 1, w = h.data.width || 5, scene = new Scene(field, h), up = field.height(h.x + Math.sin(h.yaw) * 60, h.z + Math.cos(h.yaw) * 60) > h.y ? 1 : -1;
    const toward = up > 0 ? h.yaw + Math.PI : h.yaw; // they roll down
    scene.put('trailer', side * w * 0.7, up * 4, up > 0 ? 0.1 : Math.PI + 0.1, { car: true });
    for (let k = 0; k < 6; k++) scene.loose('tire', side * w * 0.7 + (roll(k) - 0.5) * 4, up * -6 + (roll(k + 9) - 0.5) * 4, 0, 0.05 + 0.1 * k);
    const LIVES = Array.from({ length: 40 }, (_, k) => ({ born: k * 0.21 + 0.3 * roll(k + 40), u: side * w * 0.7 + (roll(k + 90) - 0.5) * 2, drift: (roll(k + 140) - 0.62) * 0.16 * side, v: 7 + 7 * roll(k + 190), hop: 0.6 + 1.6 * roll(k + 240), size: 0.8 + 0.4 * roll(k + 290), m: new THREE.Matrix4(), gone: false }));
    return { update: () => {
      scene.update();
      const near = field.away(h.x, h.z);
      if (!h.data.go && near < 130) { h.data.go = field.time; field.sound.play('bang', h, 1.3, 90, 0.6); field.sound.play('creak', h, 1, 70, 0.8); }
      if (!h.data.go) return;
      const t = field.time - h.data.go, c = Math.cos(toward), s = Math.sin(toward), along = -up * 7;
      for (const [k, one] of LIVES.entries()) {
        const a = t - one.born, stop = 13 + 6 * one.hop;
        if (a < 0 || one.gone) continue;
        // Rolls, bounces, wobbles, then lies down.
        const run = one.v * (Math.min(a, stop) - Math.min(a, stop) ** 2 / (2.6 * stop)), u = one.u * (up > 0 ? -1 : 1) + one.drift * run, x = h.x + Math.sin(h.yaw) * along + s * run + c * u, z = h.z + Math.cos(h.yaw) * along + c * run - s * u;
        const ground = field.floor(x, z, h.y + 2), hop = Math.abs(Math.sin(a * 3.1 / one.hop ** 0.5)) * one.hop * Math.exp(-a * 0.32), r = 0.36 * one.size, lying = smooth(stop - 1.2, stop, a);
        one.m.makeRotationFromEuler(new THREE.Euler(0, toward + one.drift, (1 - lying) * (Math.PI / 2 + 0.12 * Math.sin(a * 4)), 'YXZ')).multiply(new THREE.Matrix4().makeRotationY((run / r) * (1 - lying))).scale(new THREE.Vector3(one.size, one.size, one.size)).setPosition(x, ground + r * (1 - lying) + hop + 0.02, z);
        field.stage.put('tire', one.m);
        if (a < 5 && k % 3 === 0) field.puffs.add(x, ground + 0.3, z, { look: 'dust', size: 0.9, spin: k, color: field.dust(x, z), alpha: 0.3 * Math.exp(-hop * 3) });
        // Under the wheels it becomes a real one.
        if (Math.hypot(x - field.truck.x, z - field.truck.z) < 4.4 && field.truck.speed > 1) {
          const speed = one.v * (1 - Math.min(a, stop) / (1.3 * stop)) * (1 - lying);
          one.gone = true;
          if (!field.drop('tire', one.m, { x: s * speed, y: 0.4, z: c * speed })) continue;
        }
      }
      if (t < 16) field.sound.loop(`tires ${h.id}`, 'rattle', { x: h.x + s * t * 7, y: h.y, z: h.z + c * t * 7 }, 0.8 * smooth(16, 9, t), 40, 0.5);
    } };
  } },
];
