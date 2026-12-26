import type * as THREE from 'three';
import { ASKED } from '../daylight';
import { AIR, CREEP } from '../ground';
import { GUST } from '../props';
import { clamp, during, smooth } from './climate';
import type { Field } from './field';

const STONES = 130;

/** What the weather does everywhere around: ground, plants, veils, hail, sound, and the push of the gusts. */
export class Air {
  /** Clouds that pass, asked by an event. */
  clouds = 0;
  shower = { x: 0, z: 0, radius: 1, strength: 0 };
  lake = { x: 0, z: 0, radius: 1, strength: 0 };
  private shade = 0;
  private bolt = 0;
  /** m, how far the sand driven along the ground has run: its two veils, each within its own pattern. */
  private readonly crept = [0, 0];

  update(field: Field, dt: number, fog: THREE.Fog): void {
    const { weather, time, eye, truck, hour, puffs, sound } = field, { direction, gust, sand, storm, rain, hail } = weather;
    this.shade += (this.clouds - this.shade) * (1 - Math.exp(-dt * 0.2));
    const heat = during(hour, 11.5, 16) * (1 - weather.wet) * (1 - sand) * (1 - weather.dark) * (1 - storm);
    AIR.uAir.value.set(weather.wet, 0, heat, time);
    ASKED.clouds = this.shade;
    AIR.uShower.value.set(this.shower.x, this.shower.z, Math.max(1, this.shower.radius), this.shower.strength);
    AIR.uLake.value.set(this.lake.x, this.lake.z, Math.max(1, this.lake.radius), this.lake.strength);
    this.shower.strength = this.lake.strength = 0;
    this.clouds = 0;
    // Sand runs along the ground with each gust, on dry ground: it comes and goes.
    this.crept[0] = (this.crept[0] + dt * 6.5 * gust) % CREEP[0][0];
    this.crept[1] = (this.crept[1] + dt * 10 * gust) % CREEP[1][0];
    AIR.uCreep.value.set(this.crept[0], this.crept[1], clamp((gust - 0.7) * 1.1) * (1 - weather.wet) * (1 - rain));
    AIR.uCreepWay.value.copy(direction);
    GUST.uGust.value = 0.6 + 1.5 * Math.max(0, gust - 0.6);
    GUST.uDraught.value.set(truck.x, truck.z, 3 + 0.09 * truck.speed, 0.55 * clamp((truck.speed - 9) / 26));

    // Streaks of sand along the ground once the wind is up.
    const veil = clamp((gust - 1.35) * 0.55 + sand * 0.7 + storm) * (1 - rain);
    if (veil > 0.05 && !(fog.far < 60)) {
      const count = Math.round(34 * veil), color = field.dust(truck.x, truck.z);
      for (let k = 0; k < count; k++) {
        const lap = Math.floor(time * 0.7 + k * 0.618), u = (time * 0.7 + k * 0.618) % 1, a = field.roll(lap, k) * 6.283, r = 6 + 52 * field.roll(lap, k + 70), run = (u - 0.5) * 12 * gust;
        const x = eye.x + Math.sin(a) * r + direction.x * run, z = eye.z + Math.cos(a) * r + direction.y * run, y = field.height(x, z), long = 2.4 + 2 * gust;
        puffs.beam({ x, y: y + 0.12, z }, { x: x + direction.x * long, y: field.height(x + direction.x * long, z + direction.y * long) + 0.2, z: z + direction.y * long }, { look: 'wisp', size: 0.55 + 0.7 * field.roll(lap, k + 9), color, alpha: 0.5 * veil * Math.sin(u * Math.PI) });
      }
    }
    if (hail > 0.05) {
      for (let k = 0; k < STONES * hail; k++) {
        const u = (time * 1.6 + k * 0.7548) % 1, lap = Math.floor(time * 1.6 + k * 0.7548), a = field.roll(lap, k) * 6.283, r = 1.5 + 15 * Math.sqrt(field.roll(lap, k + 200)), x = eye.x + Math.sin(a) * r, z = eye.z + Math.cos(a) * r, floor = field.height(x, z);
        // Falls, then bounces once.
        const y = u < 0.55 ? floor + (0.55 - u) * 26 : floor + 0.9 * Math.sin(((u - 0.55) / 0.45) * Math.PI);
        puffs.add(x, y, z, { look: 'halo', size: 0.055, color: [1.6, 1.65, 1.7], alpha: 1, glow: 0 });
      }
      sound.loop('hail', 'hail', null, 0.55 * hail, 1);
      if (field.roll(Math.floor(time * 5), 3) < 0.22 * hail) sound.play('bang', null, 0.12, 1, 2.4 + field.roll(Math.floor(time * 5), 4));
    }
    sound.loop('air', 'wind', null, 0.05 * smooth(0.7, 1.5, gust) + 0.36 * clamp((gust - 1.3) / 2.4) + 0.3 * storm, 1, 0.85 + 0.12 * gust);
    if (sand + storm > 0.1) sound.loop('grains', 'sand', null, 0.12 * sand + 0.3 * storm, 1);

    // Across a strong wind, the truck has to be held.
    this.bolt -= dt;
    if (gust > 1.7 && truck.speed > 14 && !field.walker) {
      const { chassis } = field.vehicle, side = Math.cos(truck.heading) * direction.x - Math.sin(truck.heading) * direction.y;
      const push = chassis.mass() * dt * side * (gust - 1.5) * 1.15 * clamp(truck.speed / 32);
      chassis.applyImpulse({ x: Math.cos(truck.heading) * push, y: 0, z: -Math.sin(truck.heading) * push }, true);
    }
  }

  clear(): void {
    this.shade = this.clouds = ASKED.clouds = 0;
    this.shower.strength = 0;
    AIR.uAir.value.set(0, 0, 0, 0);
    AIR.uShower.value.set(0, 0, 1, 0);
    AIR.uLake.value.set(0, 0, 1, 0);
    AIR.uCreep.value.z = 0;
    GUST.uDraught.value.w = 0;
    GUST.uGust.value = 1;
  }
}
