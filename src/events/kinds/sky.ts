import * as THREE from 'three';
import { SKY } from '../../sky';
import { clamp, during, mix, smooth } from '../climate';
import { type Field, LIGHT, type Rgb, SMOKE } from '../field';
import { Flight, type Path } from '../flight';
import type { Context, EventKind, Happening, Spot } from '../types';
import { between, one, openGround, rolls } from './util';

type Place = NonNullable<EventKind['place']>;
const AFAR = 40000; // m: always shown
const tau = Math.PI * 2;

/** Straight on, over the place at half of its time. */
const straight = (h: Happening, speed: number, high: (t: number) => number, middle = h.duration / 2, bend = 0): Path => (t) => {
  const s = (t - middle) * speed, a = h.yaw + bend * (t - middle), side = bend ? Math.sin(bend * (t - middle)) * speed * 4 : 0;
  return { x: h.x + Math.sin(a) * s + Math.cos(h.yaw) * side, y: high(t), z: h.z + Math.cos(a) * s - Math.sin(h.yaw) * side };
};
/** Across the way of the truck, where it will be by then. */
const across = (after: number, spread = 400): Place => (c, spot, roll, land) => {
  const { truck, speed } = c, d = Math.max(speed, 8) * after + 120, side = (roll(81) - 0.5) * 2 * spread, x = truck.x + Math.sin(truck.heading) * d + Math.cos(truck.heading) * side, z = truck.z + Math.cos(truck.heading) * d - Math.sin(truck.heading) * side;
  void spot;
  return { x, y: land.height(x, z), z, yaw: roll(82) * tau };
};
/** The lowest it may fly: above the hills under its way, smoothly. */
function skim(field: Field, path: Path, duration: number, clearance: number): (t: number) => number {
  const step = 0.5, n = Math.ceil(duration / step) + 6, ground = Array.from({ length: n }, (_, k) => { const p = path(k * step); return field.height(p.x, p.z); });
  const top = ground.map((_, k) => Math.max(...ground.slice(Math.max(0, k - 4), k + 5)));
  const calm = top.map((_, k) => { let sum = 0, w = 0; for (let j = -4; j <= 4; j++) { const v = top[k + j]; if (v !== undefined) { sum += v; w++; } } return sum / w; });
  return (t) => { const u = clamp(t / step / (n - 2)) * (n - 2), i = Math.floor(u); return mix(Math.max(calm[i], ground[i]), Math.max(calm[i + 1], ground[i + 1]), u - i) + clearance; };
}
const flying = (weight: (c: Context) => number) => (c: Context) => weight(c) * (1 - c.sand) * (1 - 0.7 * c.rain);

/** A light in the sky, far beyond everything. Direction given by two angles. */
function streak(field: Field, a: number, up: number, da: number, dup: number, u: number, o: { color: Rgb; size: number; length: number; alpha: number }): void {
  const R = 5200, at = (k: number) => { const t = u - k, b = a + da * t, e = up + dup * t; return { x: field.eye.x + Math.sin(b) * Math.cos(e) * R, y: field.eye.y + Math.sin(e) * R, z: field.eye.z + Math.cos(b) * Math.cos(e) * R }; };
  const head = at(0);
  if (Math.sin(up + dup * u) < 0.03) return;
  field.focus.set(head.x, head.y, head.z);
  field.puffs.beam(at(o.length), head, { look: 'halo', size: o.size * 0.32, color: o.color, alpha: o.alpha, glow: 1, haze: 0 });
  field.puffs.add(head.x, head.y, head.z, { look: 'halo', size: o.size, color: o.color, alpha: o.alpha, glow: 1, haze: 0 });
}

export const FLYERS: EventKind[] = [
  { type: 'airliner', family: 'flight', scale: 'regional', every: 500, duration: 120, range: AFAR, weight: flying(() => 1), place: across(60, 1800),
    act: (h, field) => {
      const roll = rolls(h), high = h.y + between(roll(1), 2300, 3100), f = new Flight(field, straight(h, 170, () => high)), offset = [-1, 1];
      return { update: (age) => {
        f.at(age); f.draw('airliner');
        const day = 1 - 0.85 * field.night, color: Rgb = [0.95 * day, 0.96 * day, 1 * day];
        for (const side of offset) {
          // Two white lines, drawn in pieces that widen.
          let from = f.path(age - 0.25);
          for (let k = 1; k <= 12; k++) {
            const back = 0.25 + k * k * 0.28;
            if (back > age + 30) break;
            const to = f.path(age - back * 1.12 - 0.3), next = f.path(age - back), wide = 15 + back * 0.9, cx = Math.cos(h.yaw) * 7 * side, cz = -Math.sin(h.yaw) * 7 * side;
            field.puffs.beam({ x: to.x + cx, y: to.y, z: to.z + cz }, { x: from.x + cx, y: from.y, z: from.z + cz }, { look: 'halo', size: wide, color, alpha: 0.75 * (1 - k / 13), haze: 0.05 });
            from = next;
          }
        }
        f.lamps(age, 17, 18, field.night * 0.9);
        f.heard(age, 'rumble', 0.5, 2600, h.id);
      } };
    } },
  { type: 'bushplane', family: 'flight', scale: 'regional', every: 460, duration: 80, range: AFAR, weight: flying((c) => 1.2 * during(c.hour, 6, 19)), place: across(38, 160),
    act: (h, field) => {
      const flat = straight(h, 48, () => 0, h.duration / 2, 0.004), high = skim(field, flat, h.duration, 75), f = new Flight(field, (t) => ({ ...flat(t), y: high(t) + 5 * Math.sin(t * 0.5) })), name = rolls(h)(3) < 0.6 ? 'bushplane' : 'warbird';
      return { update: (age) => { f.at(age, { roll: 0.06 * Math.sin(age * 0.7) }); f.draw(name); f.lamps(age, 5, 4, field.night); f.heard(age, 'engine', 1.1, 170, h.id); } };
    } },
  { type: 'helicopter', family: 'flight', scale: 'regional', every: 480, duration: 95, range: AFAR, weight: flying((c) => 1.2 * (0.35 + during(c.hour, 6, 12) + 0.5 * during(c.hour, 18, 23))), place: across(40, 90),
    act: (h, field) => {
      const roll = rolls(h), big = roll(1) < 0.35, name = big ? 'chinook' : 'helicopter', flat = straight(h, big ? 42 : 38, () => 0, 45, roll(2) < 0.5 ? 0.012 : -0.012), high = skim(field, flat, h.duration, big ? 66 : 38), f = new Flight(field, (t) => ({ ...flat(t), y: high(t) }), 0.5);
      return { update: (age) => {
        f.at(age, { pitch: 0.12 }); f.draw(name); f.rotors(name, age * 26);
        f.heard(age, 'helicopter', big ? 1.6 : 1.3, 150, h.id);
        const p = f.path(age), ground = field.height(p.x, p.z);
        if (big && roll(7) < 0.75) {
          // A container on its sling: late in the turns, swinging.
          const swing = 0.09 * Math.sin(age * 0.9) + 0.03 * Math.sin(age * 2.3), long = 17, back = f.path(age - 0.9), x = back.x + Math.cos(h.yaw) * Math.sin(swing) * long, z = back.z - Math.sin(h.yaw) * Math.sin(swing) * long, y = p.y - long;
          for (const s of [-2.6, 2.6]) field.puffs.beam({ x: p.x, y: p.y + 0.3, z: p.z }, { x: x + Math.cos(h.yaw + age * 0.05) * s, y: y + 2.6, z: z - Math.sin(h.yaw + age * 0.05) * s }, { look: 'halo', size: 0.09, color: [0.02, 0.02, 0.02], alpha: 1 });
          f.draw('container_red', field.stage.pose(x, y, z, h.yaw + age * 0.05, swing * 0.6, swing));
        }
        f.lamps(age, 1.6, 5, 0.25 + 0.75 * field.night);
        // The wind of the blades on the sand, and at night a light that searches.
        if (p.y - ground < 70 && field.from(p.x, ground, p.z) < 500) for (let k = 0; k < 14; k++) {
          const u = (field.time * 0.8 + k * 0.618) % 1, a = k * 2.4, r = 6 + 22 * u;
          field.puffs.add(p.x + Math.sin(a) * r, ground + 1 + u * 2, p.z + Math.cos(a) * r, { look: 'dust', size: 4 + 7 * u, spin: k + u, color: field.dust(p.x, p.z).clone().multiplyScalar(0.85), alpha: 0.5 * smooth(0, 0.2, u) * (1 - u), ground: ground - 0.4 });
        }
        if (field.night > 0.3) searchlight(field, p, age * 0.5, 0.45, field.night);
      } };
    } },
  { type: 'fighters', family: 'flight', scale: 'regional', every: 900, duration: 22, range: AFAR, weight: flying((c) => 0.9 * during(c.hour, 6, 20)),
    // From behind, right above the truck.
    place: (c, _spot, roll, land) => { const { x, z, heading } = c.truck, d = c.speed * 9; return { x: x + Math.sin(heading) * d, y: land.height(x, z), z: z + Math.cos(heading) * d, yaw: heading + (roll(1) - 0.5) * 0.35 }; },
    act: (h, field) => {
      const flat = straight(h, 285, () => 0, 9), high = skim(field, flat, 24, 30), lead: Path = (t) => ({ ...flat(t), y: high(t) + 260 * smooth(12, 22, t) });
      const pair = [0, 1].map((k) => new Flight(field, (t) => { const p = lead(t - k * 0.09); return { x: p.x + Math.cos(h.yaw) * (k ? 26 : -5), y: p.y + k * 5, z: p.z - Math.sin(h.yaw) * (k ? 26 : -5) }; }, 0.3));
      let passed = 0;
      return { update: (age) => {
        for (const [k, f] of pair.entries()) {
          f.at(age, { roll: 0.05 * Math.sin(age * 2 + k) + 0.7 * smooth(11, 14, age) * (k ? 1 : -1) }); f.shape('fighter');
          const p = f.path(age), tail = f.path(age - 0.028);
          field.puffs.add(tail.x, tail.y, tail.z, { look: 'halo', size: 2 + field.from(p.x, p.y, p.z) * 0.004, color: LIGHT.ember, alpha: 0.35 + 0.5 * field.night, glow: 1, haze: 0 });
          field.puffs.beam(f.path(age - 0.06), tail, { look: 'flame', size: 0.8, color: [2.6, 1.4, 0.7], alpha: 0.8, glow: 1, haze: 0 });
          f.heard(age, 'rumble', 2.4, 260, `${h.id}${k}`);
          if (passed <= k && field.away(p.x, p.z) < 190) { passed++; field.sound.play('jet', p, 1.7, 420, 1 + 0.06 * k, 0.12); field.shake = Math.max(field.shake, 0.75); }
          // Sand torn from the ground, a line behind each.
          for (let n = 0; n < 34; n++) {
            const back = 0.05 + n * 0.055 + (age % 0.055), q = f.path(age - back), ground = field.height(q.x, q.z);
            if (back > age || q.y - ground > 75) continue;
            const u = back / 1.95, s = 3 + 13 * u ** 0.7, r = field.roll(Math.round((age - back) / 0.055), 4) - 0.5;
            field.puffs.add(q.x + r * 8, ground + s * 0.42, q.z + r * 5, { look: n % 2 ? 'dust' : 'smoke', size: s, spin: n * 2.1, color: field.dust(q.x, q.z).clone().multiplyScalar(0.86), alpha: 0.85 * smooth(0, 0.08, u) * (1 - u) ** 1.1, ground: ground - 0.5, haze: field.haze(field.from(q.x, ground, q.z)) });
          }
        }
      } };
    } },
  { type: 'cargo-drop', family: 'flight', scale: 'regional', every: 1100, duration: 420, range: AFAR, lasting: true, weight: flying((c) => 0.8 * during(c.hour, 6, 21)),
    place: (c, spot, roll, land) => { const at = across(34, 60)(c, spot, roll, land)!; return { ...at, yaw: c.truck.heading + (roll(3) - 0.5) * 1.4 }; },
    act: (h, field) => {
      const roll = rolls(h), high = h.y + 230, f = new Flight(field, straight(h, 78, () => high, 26)), FALL = 8.5;
      const loads = Array.from({ length: 4 }, (_, k) => {
        const s = (k - 1.5) * 52, x = h.x + Math.sin(h.yaw) * s + (roll(10 + k) - 0.5) * 14, z = h.z + Math.cos(h.yaw) * s + (roll(20 + k) - 0.5) * 14, ground = field.height(x, z);
        return { x, z, ground, left: 26 + s / 78 + 0.4, lands: 26 + s / 78 + 0.4 + (high - ground - 8) / FALL, yaw: roll(30 + k) * 6, owner: {}, matrix: new THREE.Matrix4(), state: h.data[`open${k}`] ?? 0, hit: false };
      });
      return { update: (age) => {
        if (age < 80) { f.at(age); f.draw('freighter'); f.lamps(age, 18, 16, 0.2 + field.night); f.heard(age, 'whirr', 1.8, 320, h.id); }
        for (const [k, l] of loads.entries()) {
          if (age < l.left || l.state) continue;
          const t = age - l.left, open = smooth(0.4, 1.8, t), down = age >= l.lands;
          const y = down ? l.ground : high - 3 - Math.min(9 * t * t * 0.5, 4 + FALL * t * 0.98), at = down ? l.ground : Math.max(l.ground, y), swing = down ? 0 : 0.16 * Math.sin(t * 1.4 + k), drift = down ? 0 : (l.lands - age) * -1.4;
          const x = l.x + field.weather.direction.x * drift, z = l.z + field.weather.direction.y * drift;
          if (down && !l.hit) { l.hit = true; if (age - l.lands < 1) field.sound.play('bang', { x, y: at, z }, 1, 60, 0.6); }
          l.matrix.copy(down ? field.laid(l.x, l.z, l.yaw, l.matrix, 0.72) : field.stage.pose(x, at + 0.8, z, l.yaw + t * 0.2, swing, swing * 0.7)).scale(field.stage.root.scale.clone().setScalar(1.55));
          field.stage.shape('crate', field.stage.nearer(l.matrix, 0.9));
          if (down) {
            field.cloud({ x, y: at, z }, age - l.lands, { size: 5, life: 4, seed: k });
            // The canopy settles beside it and trembles in the wind.
            field.stage.shape('cloth', field.stage.pose(l.x + 3.4, l.ground + 0.25, l.z + 1, l.yaw, 0, 0, 1.9), [0.12 * field.weather.gust, field.time * 5 + k, 1, 0], [1.5, 1.45, 1.3, 0]);
            field.solid(l.owner, l.matrix, [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
            if (field.truck.speed > 6 && field.touching(l.matrix, [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5], 0.5)) {
              l.state = h.data[`open${k}`] = 1;
              field.sound.play('bang', { x, y: at, z }, 1.2, 40, 0.8);
              const { vx, vz } = field.truck;
              for (const [n, name] of (['pallet', 'barrel', 'gas', 'sheet', 'barrel'] as const).entries()) field.drop(name, field.compose(x + (n - 2) * 0.5, at + 0.5 + 0.2 * n, z + (n % 2) * 0.6, n), { x: vx * 0.9 + (n - 2) * 2, y: 3 + n, z: vz * 0.9 });
            }
          } else {
            field.stage.shape('parachute', field.stage.nearer(field.stage.pose(x + swing * 5, at + 1.6, z, l.yaw, swing, swing * 0.7, Math.max(0.15, open)), 0.9));
          }
        }
      } };
    } },
  { type: 'weather-balloon', family: 'flight', scale: 'local', every: 700, duration: 200, range: 5000, weight: flying((c) => 0.35 * during(c.hour, 6, 19)), place: (_c, spot, roll, land) => openGround(spot, land, roll, 0.4),
    act: (h, field) => ({ update: (age) => {
      const direction = { x: h.data.wx ??= field.weather.direction.x, y: h.data.wz ??= field.weather.direction.y }, x = h.x + direction.x * age * 3.4, z = h.z + direction.y * age * 3.4, y = h.y + 5 + age * 1.7;
      h.at.x = x; h.at.z = z;
      field.focus.set(x, y, z);
      field.stage.shape('balloon', field.stage.nearer(field.stage.pose(x, y, z, age * 0.2, 0.05 * Math.sin(age * 0.8), 0.05 * Math.sin(age)), 0.4));
      if (age % 1.6 < 0.1) field.lamp({ x, y, z }, LIGHT.red, 0.3 + field.night, 0.5);
    } }) },
  { type: 'drone', family: 'flight', scale: 'local', every: 500, duration: 46, range: 1500, weight: flying((c) => 0.6 * (c.near ? 1.8 : 1)),
    act: (h, field) => {
      // It comes, looks at the truck for a while, and goes back where it came from.
      const p = new THREE.Vector3(h.x, h.y + 60, h.z), want = new THREE.Vector3();
      return { update: (age, dt) => {
        const { truck } = field, looking = age > 1 && age < 32, a = truck.heading + 0.7 + 0.25 * Math.sin(age * 0.3);
        want.set(...(looking ? [truck.x + Math.sin(a) * 15 + truck.vx * 0.5, truck.y + 8 + Math.sin(age * 0.9), truck.z + Math.cos(a) * 15 + truck.vz * 0.5] : [h.x, h.y + 90, h.z]) as [number, number, number]);
        want.y = Math.max(want.y, field.height(p.x, p.z) + 5);
        const d = want.distanceTo(p), step = Math.min(d, Math.min(48, 4 + d * 1.3) * dt);
        const lean = clamp(step / Math.max(dt, 0.001) / 48) * 0.45;
        if (d > 0.01) p.addScaledVector(want.sub(p).normalize(), step);
        h.at.x = p.x; h.at.z = p.z;
        field.focus.copy(p);
        const yaw = Math.atan2(truck.x - p.x, truck.z - p.z);
        field.stage.shape('drone', field.stage.pose(p.x, p.y, p.z, yaw, lean, 0.05 * Math.sin(age * 3), 1.5));
        field.lamp({ x: p.x, y: p.y - 0.15, z: p.z }, age % 0.8 < 0.4 ? LIGHT.red : LIGHT.green, 0.9, 0.22);
        field.sound.loop(h.id, 'whirr', p, 0.55, 22);
      } };
    } },
  { type: 'signal-flare', family: 'flare', scale: 'regional', every: 420, duration: 46, range: AFAR, weight: (c) => 0.25 + 2.2 * during(c.hour, 19, 23.5) + 0.5 * c.night, place: (c, spot, roll, land) => {
      const d = between(roll(1), 420, 1100), a = c.truck.heading + (roll(2) - 0.5) * 1.5, x = c.truck.x + Math.sin(a) * d, z = c.truck.z + Math.cos(a) * d; void spot; return { x, y: land.height(x, z), z, yaw: a };
    }, act: (h, field) => { const color = one(rolls(h)(5), [LIGHT.flare, LIGHT.flare, [0.5, 2.8, 0.7] as Rgb, [3, 2.7, 2] as Rgb]); let shot = false; return { update: (age) => {
      if (!shot) { shot = true; field.sound.play('blast', h, 0.35, 220, 2.2); }
      const up = 3.4, rise = 190 * (1 - Math.exp(-age * 1.1)), y = h.y + (age < up ? rise : 185 - (age - up) * 3.6), x = h.x + field.weather.direction.x * Math.max(0, age - up) * 2.2, z = h.z + field.weather.direction.y * Math.max(0, age - up) * 2.2;
      const k = smooth(0, 0.3, age) * smooth(46, 40, age) * (0.86 + 0.14 * Math.sin(age * 23) * Math.sin(age * 13));
      const d = field.from(x, y, z);
      field.focus.set(x, y, z);
      field.puffs.add(x, y, z, { look: 'star', size: 5 + d * 0.015, color, alpha: k, glow: 1, haze: field.haze(d, 12000) });
      field.lamp({ x, y, z }, color, k, 8);
      field.puffs.add(x, y - 10, z, { look: 'halo', size: 150, color, alpha: 0.12 * k * (0.35 + field.night), glow: 1, haze: 0 });
      // Its light on the desert below.
      if (field.night > 0.2) for (let n = 0; n < 5; n++) { const a = n * 1.257, gx = x + Math.sin(a) * 55 * +(n > 0), gz = z + Math.cos(a) * 55 * +(n > 0); field.puffs.add(gx, field.height(gx, gz) + 3, gz, { look: 'halo', size: 90, color, alpha: 0.13 * k * field.night, glow: 1 }); }
      for (let n = 0; n < 26; n++) {
        const back = n * 0.35 + (age % 0.35), t = age - back;
        if (t < 0) break;
        const py = h.y + (t < up ? 190 * (1 - Math.exp(-t * 1.1)) : 185 - (t - up) * 3.6), w = Math.max(0, age - up) * 2.2;
        field.puffs.add(h.x + field.weather.direction.x * w, py, h.z + field.weather.direction.y * w, { look: 'smoke', size: 2 + back * 1.1, spin: n, color: [0.5 + color[0] * 0.12, 0.48 + color[1] * 0.12, 0.46 + color[2] * 0.12], alpha: 0.4 * (1 - n / 26), haze: field.haze(d) });
      }
    } }; } },
  // The first link of a chain: see `air-crash`.
  { type: 'failing-plane', family: 'flight', scale: 'regional', every: 1800, duration: 40, range: AFAR, weight: flying((c) => 0.55 * during(c.hour, 6, 22)),
    place: (c, spot, roll, land) => {
      // It ends far ahead, behind a height when there is one.
      let best: Spot | null = null, most = -Infinity;
      for (let n = 0; n < 14; n++) {
        const a = c.truck.heading + (roll(10 + n) - 0.5) * 1.5, d = between(roll(30 + n), 1300, 2600), x = c.truck.x + Math.sin(a) * d, z = c.truck.z + Math.cos(a) * d, y = land.height(x, z);
        const ridge = Math.max(land.height(x - Math.sin(a) * 250, z - Math.cos(a) * 250), land.height(x - Math.sin(a) * 450, z - Math.cos(a) * 450)), score = ridge - y - 60 * land.steep(x, z, 15) - (land.lane(x, z, 40) ? 100 : 0) - (land.sites(x, z, 200).length ? 200 : 0);
        if (score > most) { most = score; best = { x, y, z, yaw: a + (roll(50) - 0.5) * 0.9 }; }
      }
      void spot; return best;
    }, act: (h, field) => {
      const T = 34, f = new Flight(field, (t) => { const s = (t - T) * 74, fall = clamp((T - t) / T); return { x: h.x + Math.sin(h.yaw) * s + 40 * Math.sin(t * 0.4) * fall, y: h.y + 2 + (h.y * 0 + 520) * fall ** 1.5, z: h.z + Math.cos(h.yaw) * s + 40 * Math.cos(t * 0.3) * fall }; }, 0.4);
      let down = false;
      return { update: (age) => {
        if (age < T) {
          f.at(age, { roll: 0.35 * Math.sin(age * 1.1) * smooth(4, 25, age) }); f.draw('freighter');
          const p = f.path(age);
          f.wake(age, { length: 16, count: 64, from: 9, to: 44, color: SMOKE.black, alpha: 0.92, drift: 2 });
          field.puffs.add(p.x, p.y + 1, p.z, { look: 'flame', size: 7, color: [2.6, 1, 0.2], alpha: 0.9, glow: 0.5, spin: age * 3, haze: field.haze(field.from(p.x, p.y, p.z), 12000) });
          field.lamp(p, LIGHT.ember, 0.3 + 0.5 * field.night, 5);
          f.heard(age, 'whirr', 2, 380, h.id);
          if (Math.floor(age * 1.2) !== Math.floor((age - field.dt) * 1.2) && field.roll(Math.floor(age * 1.2), h.seed) < 0.3) field.sound.play('blast', p, 0.4, 300, 1.7);
        } else if (!down) { down = true; field.spawn('air-crash', { x: h.x, y: h.y, z: h.z, yaw: h.yaw }); }
      } };
    } },
  { type: 'air-crash', family: 'crash', scale: 'encounter', every: 0, duration: 1e6, lasting: true, range: 9000, weight: () => 0,
    act: (h, field) => {
      const roll = rolls(h), parts = ([['wreck_wing', -20, -52, 2.3], ['wreck_tail', 7, -30, 0.5], ['wreck_middle', 3, 4, -0.3], ['wreck_nose', 13, 36, 0.7]] as const).map(([name, u, v, turn]) => {
        const c = Math.cos(h.yaw), s = Math.sin(h.yaw), x = h.x + c * u + s * v, z = h.z - s * u + c * v; return { name, x, z, matrix: field.laid(x, z, h.yaw + turn + (roll(v + 60) - 0.5) * 0.5, undefined, name === 'wreck_wing' ? -0.2 : -1.4), owner: {} };
      });
      const chunks = Array.from({ length: 26 }, (_, k) => { const a = h.yaw + (roll(100 + k) - 0.5) * 1.5, r = 12 + 80 * roll(130 + k), x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; return { name: one(roll(160 + k), ['sheet_torn', 'sheet', 'sheet_torn', 'pallet', 'trashbag', 'tire']), matrix: field.laid(x, z, roll(190 + k) * 6, undefined, 0.05) }; });
      let called = 0;
      return { update: (age, dt) => {
        const flying = smooth(2.2, 0.2, age);
        if (age < 15) { field.blast({ x: h.x, y: h.y + 3, z: h.z }, age, dt, 26, 5); field.blast({ x: h.x + 14, y: h.y + 3, z: h.z + 10 }, age - 0.7, dt, 15, 9); }
        const burn = smooth(330, 150, age), k = smooth(700, 260, age);
        field.column({ x: h.x, y: h.y + 3, z: h.z }, { height: 520, from: 9, to: 95, count: 40, rise: 15, color: SMOKE.black, alpha: 0.92 * k, seed: h.seed & 255, lean: 0.4, age, fire: 0.9 * burn });
        for (const p of parts) { field.stage.put(p.name, p.matrix); if (field.away(p.x, p.z) < 130) field.solid(p.owner, p.matrix, field.boxOf(p.name)); }
        for (const [n, c] of chunks.entries()) {
          if (flying > 0.01) { const e = c.matrix.elements; field.stage.set(c.name, h.x + (e[12] - h.x) * (1 - flying), e[13] + 34 * flying * (1 - flying) * 2 * (0.4 + roll(n)), h.z + (e[14] - h.z) * (1 - flying), age * 5 + n, age * 4 + n, n); } else field.stage.put(c.name, c.matrix);
        }
        for (const [n, u, v] of [[0, 3, 6], [1, -4, -6], [2, 12, 34], [3, 8, -28]]) { const x = h.x + Math.cos(h.yaw) * u + Math.sin(h.yaw) * v, z = h.z - Math.sin(h.yaw) * u + Math.cos(h.yaw) * v; field.fire({ x, y: field.height(x, z) + 0.8, z }, 4.5 - n * 0.7, burn, `${h.id}${n}`); }
        // Then come those who eat.
        if (called === 0 && age > 50) { called = 1; if (age < 60) field.spawn('vultures', { x: h.x + 6, z: h.z + 12 }, 0, { bare: 1, count: 7 }); }
        if (called === 1 && age > 75) { called = 2; if (age < 90) field.spawn('wreck-crowd', { x: h.x, z: h.z }); }
      } };
    } },
];

/** A cone of light and its spot on the ground. */
export function searchlight(field: Field, from: { x: number; y: number; z: number }, a: number, down: number, strength: number, color: Rgb = LIGHT.white): { x: number; z: number } {
  const dx = Math.sin(a), dz = Math.cos(a), start = from.y;
  let reach = 30;
  for (; reach < 420; reach += 14) if (field.height(from.x + dx * reach, from.z + dz * reach) > start - down * reach) break;
  const x = from.x + dx * reach, z = from.z + dz * reach, y = field.height(x, z), d = field.from(from.x, from.y, from.z);
  field.puffs.beam(from, { x, y, z }, { look: 'beam', size: 2 + reach * 0.045, color, alpha: 0.2 * strength * (1 + field.weather.sand), glow: 1, haze: field.haze(d) });
  field.puffs.add(x, y + 0.8, z, { look: 'halo', size: 7 + reach * 0.04, color, alpha: 0.4 * strength, glow: 1, haze: field.haze(d) });
  field.lamp(from, color, strength, 1.2);
  return { x, z };
}

export const HEAVENS: EventKind[] = [
  { type: 'shooting-star', family: 'stars', scale: 'micro', every: 45, duration: 1.4, range: AFAR, weight: (c) => 1.6 * c.night * (1 - c.sand), act: (h, field) => { const r = rolls(h), a = field.truck.heading + (r(1) - 0.5) * 1.9, up = 0.25 + 0.5 * r(2), way = r(3) < 0.5 ? 1 : -1; return { update: (age) => {
    const u = age / 1.1; if (u > 1) return false;
    streak(field, a, up, 0.5 * way, -0.18, u, { color: [1.8, 2, 2.3], size: 55, length: 0.16, alpha: Math.sin(u * Math.PI) }); return true;
  } }; } },
  { type: 'satellite', family: 'stars', scale: 'local', every: 420, duration: 95, range: AFAR, weight: (c) => 1.3 * c.night * (1 - c.sand), act: (h, field) => { const r = rolls(h), a = r(1) * tau, tilt = 0.4 + 0.9 * r(2); return { update: (age) => {
    const u = (age / 95) * Math.PI, R = 5200, x = Math.cos(u), y = Math.sin(u) * Math.sin(tilt), s = Math.sin(u) * Math.cos(tilt);
    h.at.x = field.truck.x; h.at.z = field.truck.z;
    field.puffs.add(field.eye.x + R * (Math.cos(a) * x + Math.sin(a) * s), field.eye.y + R * y, field.eye.z + R * (Math.cos(a) * s - Math.sin(a) * x), { look: 'halo', size: 26, color: [1.9, 1.9, 1.8], alpha: field.night * smooth(0.02, 0.12, y), glow: 1, haze: 0 });
  } }; } },
  { type: 'meteor-shower', family: 'meteors', scale: 'regional', every: 3000, duration: 170, range: AFAR, weight: (c) => 0.5 * c.night * during(c.hour, 22, 4) * (1 - c.sand), act: (h, field) => { const r = rolls(h), a0 = field.truck.heading + (r(1) - 0.5), up0 = 0.75; return { update: (age) => {
    h.at.x = field.truck.x; h.at.z = field.truck.z;
    // All of them from the same corner of the sky.
    for (let k = 0; k < 6; k++) {
      const lap = Math.floor(age / 1.9 + k / 6), u = (age / 1.9 + k / 6 - lap) * 1.7, q = (n: number) => field.roll(h.seed + lap * 6 + k, n);
      if (u > 1 || q(1) > 0.35 + 0.6 * Math.sin((age / 170) * Math.PI)) continue;
      const b = q(2) * tau, out = 0.15 + 0.5 * q(3), a = a0 + Math.sin(b) * out * 1.5, up = up0 + Math.cos(b) * out * 0.7, big = q(4) > 0.9;
      streak(field, a, up, Math.sin(b) * 0.5, Math.cos(b) * 0.28 - 0.1, u, { color: big ? [1.2, 2.6, 1.6] : [1.9, 1.9, 2], size: big ? 130 : 45, length: big ? 0.35 : 0.2, alpha: Math.sin(u * Math.PI) });
    }
  } }; } },
  { type: 'reentry', family: 'meteors', scale: 'exceptional', duration: 40, range: AFAR, weight: (c) => 0.8 * Math.max(c.night, during(c.hour, 18, 6)), act: (h, field) => { const r = rolls(h), a = field.truck.heading + (r(1) < 0.5 ? -1.5 : 1.5), way = a > field.truck.heading ? -1 : 1; let heard = false; return { update: (age) => {
    h.at.x = field.truck.x; h.at.z = field.truck.z;
    for (let k = 0; k < 15; k++) {
      const q = (n: number) => field.roll(h.seed + k, n), born = k ? 3 + 11 * q(1) : 0, late = k ? (age - born) * 0.02 * q(2) : 0, u = age / 24 - late;
      if (age < born || u > 1) continue;
      const main = k === 0, k2 = main ? 1 : clamp((age - born) / 2) * smooth(1, 0.55, u);
      streak(field, a + way * 0.0, 0.62 - (main ? 0 : 0.05 * (q(3) - 0.5) * (age - born) * 0.3), way * 3, -0.28 - (main ? 0 : 0.12 * q(4)), u, { color: main ? [3, 2.4, 1.6] : [2.8, 1.3 + q(5), 0.5], size: main ? 150 : 40 + 40 * q(6), length: main ? 0.12 : 0.06, alpha: Math.sin(Math.min(1, u * 5) * 1.57) * k2 * (0.75 + 0.25 * Math.sin(age * 19 + k)) });
    }
    if (!heard && age > 22) { heard = true; field.sound.play('thunder', null, 0.8, 1, 0.6); }
    // Some of it reaches the ground.
    for (let k = 0; k < 5; k++) {
      const q = (n: number) => field.roll(h.seed + 90 + k, n), b = a + (q(1) - 0.5) * 1.6, d = 900 + 1500 * q(2), x = h.x + Math.sin(b) * d, z = h.z + Math.cos(b) * d, t = age - 21 - 9 * q(3);
      if (t < -1.2 || t > 15) continue;
      const y = field.height(x, z);
      if (t < 0) { const from = { x: x + 700 * -t, y: y + 900 * -t, z: z + 200 * -t }; field.puffs.beam(from, { x: from.x + 90, y: from.y + 116, z: from.z + 26 }, { look: 'beam', size: 9, color: [3, 1.8, 0.7], alpha: 1, glow: 1 }); field.puffs.add(from.x, from.y, from.z, { look: 'halo', size: 60, color: [3, 1.8, 0.8], alpha: 1, glow: 1 }); }
      else { field.blast({ x, y: y + 2, z }, t, field.dt, 22, k); if (t < 0.4) field.puffs.add(x, y + 10, z, { look: 'halo', size: 420, color: [2.4, 1.5, 0.8], alpha: 1 - t / 0.4, glow: 1 }); if (!(h.data[`hit${k}`])) { h.data[`hit${k}`] = 1; field.spawn('impact', { x, z }); } }
    }
  } }; } },
  { type: 'impact', family: 'fire', scale: 'local', every: 0, duration: 300, range: 7000, weight: () => 0, act: (h, field) => ({ update: (age) => {
    const k = smooth(0, 6, age) * smooth(300, 170, age);
    field.fire(h, 3, k * smooth(200, 90, age), h.id); field.column({ x: h.x, y: h.y + 1.5, z: h.z }, { height: 190, from: 3, to: 32, count: 22, rise: 8, color: SMOKE.grey, alpha: 0.8 * k, age, fire: 0.6 });
  } }) },
  { type: 'eclipse', family: 'eclipse', scale: 'exceptional', duration: 150, range: AFAR, weight: (c) => 1.1 * during(c.hour, 8.5, 16.5) * (1 - c.sand), act: (h, field) => ({ update: (age) => {
      h.at.x = field.truck.x; h.at.z = field.truck.z;
      field.focus.copy(field.eye).addScaledVector(SKY.uSun.value, 3000);
      const u = (age - 75) / 62; // the moon touches the sun at -1, leaves it at 1
      SKY.uEclipse.value.set(clamp(Math.abs(u)) === 1 ? 9 : u * 2.05, smooth(0.16, 0.02, Math.abs(u)));
      field.weather.add({ eclipse: smooth(1, 0.08, Math.abs(u)) ** 1.6, wind: 0.8 * smooth(0.6, 0, Math.abs(u)) });
    }, end: () => { SKY.uEclipse.value.set(9, 0); } }) },
];
