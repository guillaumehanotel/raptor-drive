import * as THREE from 'three';
import { adopt, type Extras, hasKit, type Part, weathered } from './kit';
import { random } from './noise';

/**
 * What the truck takes off from, from generation 4 on. Two kinds: earth heaped up by whoever played there before, and
 * planks on a frame. Local axes: one climbs toward +X, the lip is at x = 0, on the ground at y = 0. They are models of
 * the kit like the others, and the wheels roll on the very faces that are drawn.
 */
type Tone = [number, number, number, number]; // linear colour, then wear
const EARTH: Tone = [0.3, 0.19, 0.1, 0.02], PACKED: Tone = [0.4, 0.27, 0.15, 0.02], WOOD: Tone = [0.24, 0.17, 0.1, 0.1], STEEL: Tone = [0.33, 0.13, 0.07, 0.75], STRIPE: Tone = [0.72, 0.52, 0.1, 0.45];

class Shape {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];

  /** A flat face, corners turning to the left when one looks at it. */
  face(tone: Tone, ...corners: [number, number, number][]): void {
    const first = this.position.length / 3;
    for (const corner of corners) { this.position.push(...corner); this.color.push(...tone); }
    for (let k = 2; k < corners.length; k++) this.index.push(first, first + k - 1, first + k);
  }

  part(): Part {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 4));
    geometry.setIndex(new THREE.Uint32BufferAttribute(this.index, 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return { geometry, material: weathered };
  }
}

/** Heaped earth: the way up is packed by the wheels, the sides slide away. */
function earth(length: number, width: number, height: number, steps: number, seed: number): Part {
  const shape = new Shape(), rows: [number, number, number][][] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, x = -length * (1 - t), y = height * t ** 1.35, foot = width / 2 + 0.7 * y, lump = (n: number) => (k && k < steps ? 0.09 * (random(k, n, seed) - 0.5) * height : 0);
    rows.push([[x, k ? -0.4 : -0.05, -foot - 0.3], [x, y * 0.55 + lump(1), -width / 2 - 0.3 * y], [x, y, -width / 2], [x, y, width / 2], [x, y * 0.55 + lump(2), width / 2 + 0.3 * y], [x, k ? -0.4 : -0.05, foot + 0.3]]);
  }
  for (let k = 1; k <= steps; k++) for (let n = 0; n < 5; n++) shape.face(n === 2 ? PACKED : EARTH, rows[k - 1][n], rows[k - 1][n + 1], rows[k][n + 1], rows[k][n]);
  // Behind the lip the earth falls at its own slope.
  const [a, b, c, d, e, f] = rows[steps], back = height * 0.75, foot = (p: [number, number, number]): [number, number, number] => [back, -0.4, p[2]];
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, e], [e, f]]) shape.face(EARTH, p, q, foot(q), foot(p));
  return shape.part();
}

/** Planks on a steel frame. */
function planks(length: number, width: number, height: number, count: number, seed: number): Part {
  const shape = new Shape(), at = (t: number): [number, number] => [-length * (1 - t), height * t], half = width / 2;
  for (let k = 0; k < count; k++) {
    const [x0, y0] = at(k / count), [x1, y1] = at((k + 1) / count), tone: Tone = k === count - 1 ? STRIPE : WOOD.map((v, n) => v * (n < 3 ? 0.75 + 0.5 * random(k, n, seed) : 1)) as Tone;
    shape.face(tone, [x0, y0, -half], [x0, y0, half], [x1, y1, half], [x1, y1, -half]);
  }
  for (const side of [-1, 1]) {
    const z = side * half, wall: [number, number, number][] = [[-length, -0.3, z], [0, -0.3, z], [0, height, z]];
    shape.face(STEEL, ...(side > 0 ? wall : wall.reverse() as typeof wall));
  }
  shape.face(STEEL, [0, -0.3, half], [0, -0.3, -half], [0, height, -half], [0, height, half]);
  return shape.part();
}

const sizeOf = ({ geometry }: Part): Extras => { const { min, max } = geometry.boundingBox!; return { box: [...min.toArray(), ...max.toArray()] }; };

/** Once the kit is loaded: without it the places keep plain boxes. */
export function addRamps(): void {
  if (!hasKit()) return;
  const models: [string, Part, Part][] = [
    ['kicker', earth(9, 5.4, 1.5, 7, 11), earth(9, 5.4, 1.5, 2, 11)],
    ['mound', earth(17, 7.5, 3.1, 9, 12), earth(17, 7.5, 3.1, 3, 12)],
    ['ramp', planks(8, 4.6, 1.7, 9, 13), planks(8, 4.6, 1.7, 1, 13)],
  ];
  for (const [name, near, far] of models) adopt(name, { near: [near], mid: [near], far: [far] }, sizeOf(near));
}
/** m from the lip to where the wheels touch the ground first. */
export const RAMPS = { kicker: 9, mound: 17, ramp: 8 } as const;
