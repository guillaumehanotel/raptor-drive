import * as THREE from 'three';
import { random } from '../noise';
import { clamp, smooth } from './climate';
import type { Field, Rgb } from './field';
import type { Litter } from './litter';

const TAU = Math.PI * 2;

/**
 * A column of turning sand, from the height of a man to a giant seen for kilometres.
 * Foot, funnel and crown are cards that go around: nothing to keep between two images.
 */
export function whirl(field: Field, at: { x: number; y: number; z: number }, o: { height: number; radius: number; strength: number; seed: number; color?: THREE.Color; dark?: number; litter?: Litter | null; key: string }): void {
  const { puffs, time } = field, { height, radius, strength, seed } = o;
  if (strength <= 0.01) return;
  const d = field.from(at.x, at.y + height / 2, at.z), haze = field.haze(d, 7000), big = height > 160;
  const color: Rgb = (() => { const c = o.color ?? field.dust(at.x, at.z), k = 0.86 - (o.dark ?? 0); return [c.r * k, c.g * k, c.b * k]; })();
  const sway = (h: number, k: number) => radius * (big ? 1.1 : 1.8) * h * Math.sin(time * (big ? 0.13 : 0.6) + h * 3.1 + seed + k);
  const wide = (h: number) => radius * (0.55 + 1.15 * h ** 1.4);
  const layers = Math.min(big ? 26 : 16, Math.round(10 + height * 0.3)), around = d > 700 && !big ? 2 : 3, pace = 7.5 / Math.sqrt(radius + 1);
  for (let k = 0; k < layers; k++) {
    const h = ((k + (time * (big ? 0.35 : 0.9)) % 1) / layers) ** 1.15, r = wide(h), cx = at.x + sway(h, 0), cz = at.z + sway(h, 1.9);
    for (let n = 0; n < around; n++) {
      const a = time * pace * (1.25 - 0.5 * h) + (n / around) * TAU + k * 2.4 + seed, size = r * (1.3 + 0.6 * random(k, n, seed)) + (big ? 6 : 0.55);
      puffs.add(cx + Math.sin(a) * r * 0.55, at.y + h * height, cz + Math.cos(a) * r * 0.55, {
        look: (k + n) % 3 ? 'smoke' : 'dust', size, spin: a, color, alpha: strength * (big ? 0.62 : 0.55) * smooth(0, 0.06, h + 0.03) * (1 - h) ** 0.7, haze,
      });
    }
  }
  // Skirt of dust around the foot.
  const skirt = big ? 18 : 9;
  for (let n = 0; n < skirt; n++) {
    const turn = time * 0.55 + n / skirt, u = turn % 1, a = n * 2.4 + time * pace * 0.6 + seed, r = radius * (0.6 + 2.4 * u), s = radius * (0.9 + 1.5 * u);
    puffs.add(at.x + Math.sin(a) * r, at.y + s * 0.4 + u * radius * 0.5, at.z + Math.cos(a) * r, { look: n % 2 ? 'dust' : 'smoke', size: s, spin: a, color, alpha: strength * 0.5 * Math.sin(u * Math.PI) , haze, ground: at.y - 0.4 });
  }
  if (d < 1500) field.sound.loop(`whirl ${o.key}`, 'wind', { x: at.x, y: at.y + 2, z: at.z }, 0.75 * strength * Math.min(1.6, 0.5 + radius / 8), 14 + radius * 6, 1.25);

  // What is light goes up with it, the truck is pushed around.
  if (o.litter) for (const one of o.litter.near(at.x, at.z, radius * 3.2)) {
    const dx = one.p.x - at.x, dz = one.p.z - at.z, away = Math.hypot(dx, dz) + 0.4, k = strength * clamp(1.4 - away / (radius * 3.2)) * 13, high = clamp(1 - (one.p.y - at.y) / (height * 0.7));
    one.pull.set((dz / away) * k - (dx / away) * k * 0.55, k * 0.75 * high, (-dx / away) * k - (dz / away) * k * 0.55);
  }
  const { truck } = field, dx = truck.x - at.x, dz = truck.z - at.z, away = Math.hypot(dx, dz), inside = clamp(1.25 - away / (radius * 1.6));
  if (inside > 0 && truck.y < at.y + height) {
    field.weather.add({ sand: 0.55 * inside * strength, storm: (big ? 0.75 : Math.min(0.5, 0.24 + radius * 0.03)) * inside * strength, wind: 2.5 * inside });
    const { chassis } = field.vehicle, k = chassis.mass() * field.dt * strength * inside * Math.min(big ? 16 : 5, 1 + radius * 0.4) / (away + 0.8);
    chassis.applyImpulse({ x: dz * k, y: big ? chassis.mass() * field.dt * 5 * inside : 0, z: -dx * k }, true);
  }
  for (const { thing } of field.loose) {
    const p = thing.body.translation(), x = p.x - at.x, z = p.z - at.z, r = Math.hypot(x, z) + 0.5;
    if (r > radius * 2.4 || p.y > at.y + height * 0.5) continue;
    const m = thing.body.mass(), light = Math.min(1, 45 / m) * m * field.dt * strength * 14;
    thing.body.applyImpulse({ x: (z / r) * light - (x / r) * light * 0.5, y: light * 0.95, z: (-x / r) * light - (z / r) * light * 0.5 }, true);
  }
}
