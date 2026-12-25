import type { Landform } from './biomes';
import { type Formation, FORMATIONS, formationShape, isFormation } from './formations';
import { perlin, random, smoothstep, spline } from './noise';

/**
 * Single great shapes that can be recognised from a kilometer away: at most one per road district,
 * standing in the middle of it, clear of the roads around.
 */
type Classic = 'monolith' | 'volcano' | 'cinder' | 'cirque' | 'gates';
export type FeatureKind = Classic | Formation; // formations: from generation 4 on, see formations.ts

export interface Feature {
  kind: FeatureKind;
  x: number; // world coordinates
  z: number;
  radius: number; // m, nothing of it lies further
  height: number;
  yaw: number;
  seed: number;
}

/** What a feature does to a place: `cover` 1 replaces the ground, `height` stands above its level. */
export interface Shape { cover: number; height: number; rock: number; basalt: number; floor: number; salt?: number }

/** Where features may stand, and how often. */
export interface FeatureRule { kind: FeatureKind; forms: Landform[]; chance: number }

const SIZES: Record<Classic, { radius: [number, number]; height: [number, number] }> = {
  monolith: { radius: [300, 420], height: [105, 150] },
  volcano: { radius: [480, 600], height: [170, 230] },
  cinder: { radius: [230, 330], height: [70, 105] },
  cirque: { radius: [390, 460], height: [72, 92] },
  gates: { radius: [300, 350], height: [80, 105] },
};
const sizesOf = (kind: FeatureKind) => (isFormation(kind) ? FORMATIONS[kind] : SIZES[kind]);
const NOUNS: Record<Classic, string[]> = {
  monolith: ['Monolithe', 'Rocher'], volcano: ['Volcan', 'Cratère'], cinder: ['Cratère', 'Cône'], cirque: ['Cirque', 'Amphithéâtre'], gates: ['Portes'],
};
export const nounsOf = (kind: FeatureKind): string[] => (isFormation(kind) ? FORMATIONS[kind].nouns : NOUNS[kind]);
/** The free rectangle in the middle of a district, between its roads: center and half size, m from its south-west junction. */
const ROOM = { x: 1536, z: 840, halfX: 640, halfZ: 610 };

/** Foot to top of a cliff made of two hard layers: talus, wall, ledge, wall. In 0..1, out 0..1. */
export const CLIFF = spline([[0, 0], [0.26, 0.1], [0.34, 0.16], [0.52, 0.54], [0.68, 0.58], [0.86, 0.97], [1, 1]]);

/** The feature of district (i, j), whose south-west junction is at (x0, z0). `formAt` tells what the region is made of. */
export function featureOf(
  i: number, j: number, x0: number, z0: number, seed: number, rules: FeatureRule[], formAt: (x: number, z: number) => Landform,
  whole: boolean, // the ground must suit it all around, and not only in the middle
): Feature | null {
  if (!rules.length) return null;
  const roll = (n: number) => random(i, j, seed + n);
  // The start has one in sight if its region allows: the desert introduces itself.
  const start = i === 0 && j === 0;
  const rule = rules[Math.floor(roll(1) * rules.length)];
  if (!start && roll(2) > rule.chance) return null;
  const between = ([low, high]: [number, number], t: number) => low + (high - low) * t;
  const { radius: radii, height } = sizesOf(rule.kind);
  const radius = between(radii, roll(3));
  const x = start ? radius + 190 : x0 + ROOM.x + (roll(4) * 2 - 1) * Math.max(0, ROOM.halfX - radius);
  const z = start ? 1090 - radius : z0 + ROOM.z + (roll(5) * 2 - 1) * Math.max(0, ROOM.halfZ - radius);
  const suits = (form: Landform) => (start ? form !== 'mountain' && form !== 'plateau' : rule.forms.includes(form));
  if (!suits(formAt(x, z))) return null;
  if (whole) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!suits(formAt(x + dx * radius, z + dz * radius))) return null;
  return { kind: rule.kind, x, z, radius, height: between(height, roll(6)), yaw: roll(7) * Math.PI * 2, seed: Math.floor(roll(8) * 1e6) };
}

/** The great shape in the middle of a triangle of roads, at least `away` m from each of them, if it has one. */
export function featureIn(
  place: { x: number; z: number; radius: number; corners: { x: number; z: number }[] }, away: number, rules: FeatureRule[], formAt: (x: number, z: number) => Landform, roll: (n: number) => number, start: boolean,
  /** From generation 4 on: where the way in looks, if it leads to a road. The largest shapes are then the rarest. */
  toward?: { x: number; z: number } | null,
): Feature | null {
  if (!rules.length) return null;
  const rule = rules[Math.floor(roll(1) * rules.length)], { radius: [least, most], height } = sizesOf(rule.kind), room = place.radius - away;
  if ((!start && roll(2) > rule.chance) || room < least) return null;
  const radius = least + (Math.min(most, room) - least) * (toward === undefined ? roll(3) : roll(3) ** 1.6), free = (x: number, z: number) => place.corners.every((a, k) => {
    const b = place.corners[(k + 1) % 3], dx = b.x - a.x, dz = b.z - a.z;
    return Math.abs((x - a.x) * dz - (z - a.z) * dx) / Math.hypot(dx, dz) >= radius + away - 1e-6;
  });
  let { x, z } = place;
  // The desert introduces itself: the one of the start stands as close to the road as the two others allow.
  if (start) for (const share of [1, 0.8, 0.6, 0.4, 0.2]) {
    const nearX = place.x + share * (Math.min(place.x, radius + 190) - place.x), nearZ = place.z + share * (Math.min(place.z, 1090 - radius) - place.z);
    if (!free(nearX, nearZ)) continue;
    [x, z] = [nearX, nearZ];
    break;
  }
  const suits = (form: Landform) => (start ? form !== 'mountain' && form !== 'plateau' : rule.forms.includes(form));
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (!suits(formAt(x + dx * radius, z + dz * radius))) return null;
  return { kind: rule.kind, x, z, radius, height: height[0] + (height[1] - height[0]) * roll(6), yaw: toward ? Math.atan2(z - toward.z, toward.x - x) : roll(7) * Math.PI * 2, seed: Math.floor(roll(8) * 1e6) };
}

const superellipse = (u: number, v: number) => (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** (1 / 2.6);

export function shapeOf(f: Feature, x: number, z: number): Shape | null {
  const [dx, dz] = [x - f.x, z - f.z];
  const d = Math.hypot(dx, dz);
  if (d >= f.radius) return null;
  const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
  const [u, v] = [dx * c - dz * s, dx * s + dz * c];
  const edge = smoothstep(f.radius, f.radius * 0.96, d); // whatever the outline, nothing is left at the radius
  const uneven = perlin(x / 75, z / 75, f.seed) * 0.045 + perlin(x / 210, z / 210, f.seed + 1) * 0.07;
  if (isFormation(f.kind)) return formationShape(f, u, v, d, uneven);
  if (f.kind === 'volcano' || f.kind === 'cinder') {
    const t = d / f.radius, rim = f.kind === 'volcano' ? 0.17 : 0.24;
    const gullies = perlin(dx / Math.max(d, 1) * 5, dz / Math.max(d, 1) * 5, f.seed + 2) * smoothstep(0.05, 0.35, t) * smoothstep(1, 0.6, t);
    const cone = (1 - Math.max(t, rim)) ** 1.5 + 0.045 * gullies;
    const crater = t < rim ? 0.24 * (1 - (t / rim) ** 2) : 0;
    const basalt = smoothstep(0.96, 0.7, t + uneven * 2) * smoothstep(1, 0.88, t);
    return { cover: 0, height: f.height * (cone - crater), rock: 0.2 * basalt, basalt, floor: 0 };
  }
  if (f.kind === 'monolith') {
    const ribs = 0.05 * perlin(u / 26, v / 90, f.seed + 2);
    const e = superellipse(u / (f.radius * 0.92), v / (f.radius * 0.55)) + uneven * 0.7;
    const body = smoothstep(1, 0.72, e + ribs * smoothstep(0.6, 0.9, e)) ** 0.8;
    return { cover: edge * smoothstep(1.02, 0.94, e), height: edge * f.height * body * (0.84 + 0.16 * (1 - Math.min(1, e * e))), rock: edge * smoothstep(1.01, 0.96, e), basalt: 0, floor: 0 };
  }
  let wall: number, floor = 0; // m from the foot of the cliff, toward the rock
  if (f.kind === 'gates') {
    // Two towers of rock, and a way between them.
    const side = v < 0 ? -1 : 1;
    const e = superellipse(u / (f.radius * 0.58), (v - side * (f.radius * 0.45 + 21)) / (f.radius * 0.45));
    wall = (1 - e - uneven * 0.8) * f.radius * 0.45;
    floor = smoothstep(26, 18, Math.abs(v)) * smoothstep(f.radius * 0.6, f.radius * 0.6 - 12, Math.abs(u));
  } else {
    // A bowl in a block of rock, with a single door.
    const inner = d - f.radius * (0.52 + uneven), outer = f.radius * (0.93 + uneven) - d;
    const door = u > 0 ? Math.abs(v + 18 * Math.sin(u / 60)) - 17 : Infinity;
    wall = Math.min(inner, outer, door);
    floor = smoothstep(6, -6, Math.min(inner, door)) * smoothstep(0, 30, outer);
  }
  const rise = CLIFF(wall / 44) * edge;
  return { cover: smoothstep(f.radius, f.radius * 0.93, d), height: f.height * rise, rock: smoothstep(0.03, 0.12, rise), basalt: 0, floor: floor * edge };
}
