import type { CantonLand } from '../canton/land';
import { along, roadLevel, roadOff, WAY as CORNICHE } from '../cliff/plan';
import { floorAt, QUAY } from '../harbour/plan';
import { floorLevel, WAY } from '../quarter/plan';
import type { Spot } from './fleet';

/** Where they are left in the canton. In the towns: by the street, m from its start and to the side of the houses of the baker. */
const CLIFF = { x: 1750, y: 76, z: -3900 }, ledge = (x: number, z: number): number => CLIFF.y + roadLevel(x - CLIFF.x, roadOff(x - CLIFF.x, z - CLIFF.z));
const PORT = { x: 5400, y: 12, z: -2250 }, paving = (x: number, z: number): number => { const at = WAY.locate(x, z, 40)!; return floorLevel(at.s, at.off); }, quay = (x: number, z: number): number => PORT.y + (floorAt(x - PORT.x, z - PORT.z) ?? QUAY);

export function parked(land: CantonLand): Spot[] {
  const s = 37.2, { dx, dz } = WAY.at(s), [x, z] = WAY.beside(s, 2.75);
  const there = along(38.5), corniche = CORNICHE.at(there), [cx, cz] = CORNICHE.beside(there, 2.85);
  return [
    // La Corolle: before the bakery, against its wall; and on the square, its tap toward the baths.
    { id: 'oven', x, z, yaw: Math.atan2(dx, dz) + Math.PI, floor: paving },
    { id: 'jug', x: 2.6, z: -180.7, yaw: 2.0, floor: paving },
    // Port-à-Sec: at the foot of the mole, and another one on the salt, seen from the road.
    { id: 'barge', x: 5389.2, z: -2203, yaw: 2.7, floor: quay },
    { id: 'barge', x: 5497, z: -3424.6, yaw: 0.3 },
    // Les Balcons: on the corniche, past the workshop of the mender, against the rock.
    { id: 'stairs', x: CLIFF.x + cx, z: CLIFF.z + cz, yaw: Math.atan2(corniche.dx, corniche.dz), floor: ledge },
    // Pneu-Crevé: it went no farther. Arrose-Toi: one arrives with water, one leaves.
    { id: 'pod', x: 5312.5, z: -4119, yaw: 0.12 },
    { id: 'jug', x: 972.5, z: -4177.5, yaw: -2.2 },
    { id: 'grove', x: 992, z: -4150, yaw: 0.66 },
    { id: 'pod', x: 5027, z: -203.5, yaw: 1.72 },
  ];
}
