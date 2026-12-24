import * as THREE from 'three';
import type { Site } from '../../atlas';
import { during, smooth } from '../climate';
import { LIGHT, spread } from '../field';
import { KNOWN } from '../land';
import type { EventKind, Spot } from '../types';
import { between, one, rolls } from './util';

export const NIGHT: EventKind[] = [
  // An empty town, and its siren which still obeys a clock.
  { type: 'ghost-siren', family: 'siren', scale: 'regional', every: 700, duration: 42, range: 6000,
    weight: (c) => (c.near && ['ruins', 'base', 'silo', 'plant'].includes(c.near.kind) ? 1.4 : 0.12) * (0.25 + 1.2 * during(c.hour, 20, 5)),
    place: (c, spot, _roll, land) => { const far = (s: Site) => Math.hypot(s.x - spot.x, s.z - spot.z), [town] = land.sites(c.truck.x, c.truck.z, KNOWN).filter((s) => ['ruins', 'base', 'silo', 'plant'].includes(s.kind) && far(s) < 2600).sort((a, b) => far(a) - far(b)); return town ? { x: town.x, y: town.y, z: town.z, yaw: town.yaw } : null; },
    act: (h, field) => { const home = field.land.sites(h.x, h.z, 30)[0], mast = home ? field.places.lampOf(home, 'red') : null; return { update: (age) => {
      const k = smooth(0, 5, age) * smooth(42, 33, age);
      field.sound.loop(h.id, 'siren', { x: h.x, y: h.y + 14, z: h.z }, 1.3 * k, 420, 0.62 + 0.38 * k);
      // The place wakes with it: the red light of its mast, if it has one.
      if (mast && field.night > 0.2) field.lamp(mast, LIGHT.red, k * (0.3 + 0.7 * Math.max(0, Math.sin(age * 5))), 1.6);
    } }; } },
  // The light of a peak, for planes which no longer fly.
  { type: 'peak-beacon', family: 'beacon', scale: 'regional', every: 380, duration: 330, range: 12000, weight: (c) => 1.5 * during(c.hour, 19, 5.5), place: (c, _spot, roll, land) => {
      let best: Spot | null = null;
      for (let n = 0; n < 34; n++) {
        const a = c.truck.heading + (roll(n) - 0.5) * 2.4, d = between(roll(n + 40), 1100, 3600), x = c.truck.x + Math.sin(a) * d, z = c.truck.z + Math.cos(a) * d, y = land.height(x, z);
        if (!best || y > best.y) best = { x, y, z, yaw: a };
      }
      return best && best.y > land.height(c.truck.x, c.truck.z) + 40 ? best : null;
    }, act: (h, field) => ({ update: (age) => {
      const beat = smooth(0.25, 0.95, Math.sin(age * 1.9)), d = field.from(h.x, h.y + 12, h.z), k = beat * smooth(0, 6, age) * smooth(330, 320, age);
      const mast = field.laid(h.x, h.z, h.yaw, undefined, -0.4).multiply(field.compose(0, 0, 0, 0, 0, 0, 0.4)), top = new THREE.Vector3(2.93, 37.75, -0.77).applyMatrix4(mast); // the tip of the model
      if (d < 1200) field.stage.put('radiotower', mast);
      field.puffs.add(top.x, top.y, top.z, { look: 'halo', size: 2.5 + 2 * spread(d), color: LIGHT.red, alpha: k, glow: 1, haze: field.haze(d, 20000) * 0.7 });
    } }) },
  // Somebody drives on another road, far away. Behind a bend, nobody.
  { type: 'ghost-lights', family: 'lights', scale: 'regional', every: 420, duration: 110, range: 5000, weight: (c) => 1.7 * during(c.hour, 20, 4.5), place: (c, _spot, roll, land) => {
      for (let n = 0; n < 10; n++) {
        const a = c.truck.heading + (roll(n) < 0.5 ? -1 : 1) * between(roll(n + 20), 0.25, 1.3), d = between(roll(n + 40), 700, 1900), road = land.lane(c.truck.x + Math.sin(a) * d, c.truck.z + Math.cos(a) * d, 900);
        if (!road || Math.hypot(road.lane.x - c.truck.x, road.lane.z - c.truck.z) < 500) continue;
        return { x: road.lane.x, y: road.lane.y, z: road.lane.z, yaw: road.lane.yaw, data: { road: road.index, main: road.kind === 'main' ? 1 : 0, at: road.at, way: roll(60) < 0.5 ? -1 : 1 } };
      }
      return null;
    }, act: (h, field) => {
      const roll = rolls(h), { road, main, at: start, way = 1 } = h.data, name = one(roll(1), ['pickup70', 'pickup50', 'hauler', 'pickup90']), speed = between(roll(2), 13, 24);
      let gone = 1;
      return { update: (age, dt) => {
        const lane = field.land.follow(main ? 'main' : 'side', road, start + way * age * speed);
        if (!lane) return false;
        const yaw = lane.yaw + (way < 0 ? Math.PI : 0);
        const x = lane.x - Math.cos(yaw) * lane.width * 0.45, z = lane.z + Math.sin(yaw) * lane.width * 0.45;
        h.at.x = x; h.at.z = z;
        const d = field.away(x, z);
        // Come too close and there was never anybody.
        gone = Math.max(0, Math.min(1, gone + (d < 190 ? -dt * 1.4 : 0)));
        const k = gone * smooth(0, 4, age) * smooth(110, 104, age);
        if (k <= 0) return age < 5;
        const matrix = field.laid(x, z, yaw, undefined, 0, field.floor(x, z, lane.y));
        if (d < 420 && k > 0.95) field.car(name, matrix, { roll: age * speed, lights: field.night * k });
        else field.lamps(name, matrix, field.night * k);
        field.sound.loop(h.id, 'engine', { x, y: lane.y, z }, 0.5 * k, 60, 0.9);
        return true;
      } };
    } },
];
