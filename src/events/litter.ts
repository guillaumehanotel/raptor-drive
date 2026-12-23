import { minor } from '../atlas';
import { random } from '../noise';
import { Blown, type NatureName } from './blown';
import type { Field } from './field';

const CELL = 22; // m
const REACH = 95;
const MOST = 70;
const WHAT: [NatureName, number][] = [['paper', 0.46], ['can', 0.2], ['bag', 0.16], ['weed', 0.12], ['cloth', 0.06]];

/** Rubbish lying along the roads and around the places: it only wakes up when something blows on it. */
export class Litter {
  private readonly cells = new Map<string, Blown[]>();
  private since = Infinity;
  private banged = 0;

  update(field: Field, dt: number): void {
    this.since += dt;
    this.banged -= dt;
    const { truck } = field;
    if (this.since > 0.4) {
      this.since = 0;
      this.populate(field);
    }
    let blown = 0, x = 0, z = 0;
    for (const things of this.cells.values()) for (const one of things) {
      const slept = one.resting;
      one.update(field, dt);
      if (slept && !one.resting && field.away(one.p.x, one.p.z) < 12) { blown++; x = one.p.x; z = one.p.z; }
    }
    if (blown && this.banged <= 0) {
      this.banged = 0.7;
      field.sound.play('flap', { x, y: truck.y, z }, 0.3 + 0.1 * blown, 9, 0.9 + 0.1 * blown);
    }
  }

  private populate(field: Field): void {
    const { truck, terrain, seed } = field, wanted = new Set<string>(), n = Math.ceil(REACH / CELL), ci = Math.floor(truck.x / CELL), ck = Math.floor(truck.z / CELL);
    let total = 0;
    for (const [key, things] of this.cells) {
      const [i, k] = key.split(',').map(Number);
      if (Math.abs(i - ci) > n + 1 || Math.abs(k - ck) > n + 1) this.cells.delete(key);
      else total += things.length;
    }
    for (let k = ck - n; k <= ck + n; k++) for (let i = ci - n; i <= ci + n; i++) {
      const key = `${i},${k}`;
      wanted.add(key);
      if (this.cells.has(key) || total > MOST) continue;
      const roll = (m: number) => random(i * 7 + m, k, seed + 5100), x = (i + roll(1)) * CELL, z = (k + roll(2)) * CELL, site = terrain.generator.atlas.nearby(x, z);
      const ground = terrain.surface(x, z), roadside = Math.max(ground.asphalt, ground.dirt * 0.4);
      const share = site && !minor(site) && Math.hypot(site.x - x, site.z - z) < site.radius ? 0.55 : roadside > 0.02 ? 0.12 : 0.012, things: Blown[] = [];
      for (let m = 0; m < 3; m++) {
        if (roll(10 + m) > share) continue;
        let r = roll(20 + m);
        const [name] = WHAT.find(([, s]) => (r -= s) < 0) ?? WHAT[0], px = x + (roll(30 + m) - 0.5) * 9, pz = z + (roll(40 + m) - 0.5) * 9;
        things.push(new Blown(name, px, field.height(px, pz), pz, roll(50 + m), name === 'cloth' ? 0.6 : name === 'weed' ? 0.7 + 0.6 * roll(60 + m) : 1));
      }
      total += things.length;
      this.cells.set(key, things);
    }
  }

  /** Lent to the whirls. */
  *near(x: number, z: number, reach: number): Iterable<Blown> {
    for (const things of this.cells.values()) for (const one of things) if ((one.p.x - x) ** 2 + (one.p.z - z) ** 2 < reach * reach) yield one;
  }

  clear(): void {
    this.cells.clear();
    this.since = Infinity;
  }
}
