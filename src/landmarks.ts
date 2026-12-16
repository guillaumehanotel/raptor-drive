import { hash, random, smoothstep, valueNoise3 } from './noise';

/**
 * Rock arches and mushroom rocks. A height map has one height per point, so it cannot
 * make overhangs: these are 3D density functions, turned into a mesh.
 */
export interface Landmark {
  x: number;
  y: number; // ground level
  z: number;
  yaw: number;
  size: number;
  kind: 'arch' | 'mushroom';
  seed: number;
}

export interface LandmarkMesh {
  position: Float32Array; // relative to the landmark
  normal: Float32Array;
  index: Uint32Array;
}

export const LANDMARK_RADIUS = 20; // m, for size 1

/** Signed distance to the rock, in meters (negative inside), at a world position. */
export function landmarkDistance(l: Landmark, wx: number, wy: number, wz: number): number {
  const [dx, dy, dz] = [(wx - l.x) / l.size, (wy - l.y) / l.size, (wz - l.z) / l.size];
  const [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)];
  const x = dx * c - dz * s;
  const z = dx * s + dz * c;
  let d: number;
  if (l.kind === 'arch') {
    const ring = Math.abs(Math.hypot(x / 11, (dy + 1) / 13) - 1) * 11.5;
    const foot = smoothstep(8, -2, dy);
    d = Math.hypot(ring, z * 0.8) - (2.1 + 1.7 * foot);
  } else {
    d = Infinity;
    for (let i = 0; i < 3; i++) {
      const [px, pz, tall] = [[0, 0, 1], [8.5, 3.5, 0.72], [-5.5, 8, 0.5]][i];
      const y = dy / tall;
      const radius = (1.5 + 1.9 * smoothstep(6, -2, y) + 2.6 * smoothstep(8, 10.5, y) * smoothstep(14.5, 12.5, y)) * (0.45 + 0.55 * tall);
      d = Math.min(d, Math.max(Math.hypot(x - px, z - pz) - radius, (y - 13.5) * tall));
    }
  }
  const rough = valueNoise3(x * 0.22, dy * 0.22, z * 0.22, l.seed) * 2 - 1 + (valueNoise3(x * 0.7, dy * 0.7, z * 0.7, l.seed + 9) - 0.5) * 0.8;
  return (d + rough * 0.9 + Math.sin(dy * 2.1 + l.seed) * 0.16) * 0.8 * l.size;
}

/** At most one landmark per large cell, placed on a spot accepted by `pick`. */
export function landmarkInCell(
  cx: number, cz: number, cell: number, seed: number,
  pick: (x: number, z: number, roll: number) => { y: number; kind: Landmark['kind'] } | null,
): Landmark | null {
  // A few tries per cell: the first suitable spot wins.
  for (let k = 0; k < 6; k++) {
    const x = (cx + 0.1 + 0.8 * random(cx, cz, seed + k * 3)) * cell;
    const z = (cz + 0.1 + 0.8 * random(cx, cz, seed + k * 3 + 1)) * cell;
    const roll = random(cx, cz, seed + k * 3 + 2);
    const found = pick(x, z, roll);
    if (found) {
      return { x, z, ...found, yaw: roll * 40, size: 0.85 + 0.6 * random(cx, cz, seed + 50), seed: hash(cx, cz, seed) % 10000 };
    }
  }
  return null;
}

/** Naive surface nets: one vertex per cell crossed by the surface, joined across each crossing edge. */
export function meshLandmark(l: Landmark): LandmarkMesh {
  const step = 0.8 * l.size;
  const half = Math.ceil((LANDMARK_RADIUS * l.size) / step);
  const low = Math.ceil((6 * l.size) / step); // buried part
  const high = Math.ceil((19 * l.size) / step);
  const [nx, ny, nz] = [half * 2 + 1, low + high + 1, half * 2 + 1];
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const place = (i: number, j: number, k: number) => [(i - half) * step, (j - low) * step, (k - half) * step];
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const [x, y, z] = place(i, j, k);
        const border = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1;
        field[at(i, j, k)] = border ? 1 : landmarkDistance(l, l.x + x, l.y + y, l.z + z);
      }
    }
  }

  const vertexOf = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let [sx, sy, sz, n] = [0, 0, 0, 0];
        for (let e = 0; e < 12; e++) {
          const axis = e >> 2;
          const [a, b] = [e & 1, (e >> 1) & 1];
          const p = axis === 0 ? [0, a, b] : axis === 1 ? [a, 0, b] : [a, b, 0];
          const q = [...p];
          q[axis] = 1;
          const v0 = field[at(i + p[0], j + p[1], k + p[2])];
          const v1 = field[at(i + q[0], j + q[1], k + q[2])];
          if (v0 < 0 === v1 < 0) continue;
          const t = v0 / (v0 - v1);
          sx += p[0] + (q[0] - p[0]) * t;
          sy += p[1] + (q[1] - p[1]) * t;
          sz += p[2] + (q[2] - p[2]) * t;
          n++;
        }
        if (!n) continue;
        vertexOf[at(i, j, k)] = position.length / 3;
        position.push(...place(i + sx / n, j + sy / n, k + sz / n));
      }
    }
  }
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const inside = field[at(i, j, k)] < 0;
        const quad = (next: number, a: number, b: number, c: number, d: number) => {
          if (inside === field[next] < 0) return;
          const [p, q, r, s] = [vertexOf[a], vertexOf[b], vertexOf[c], vertexOf[d]];
          if (inside) index.push(p, q, r, p, r, s);
          else index.push(p, r, q, p, s, r);
        };
        quad(at(i + 1, j, k), at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k));
        quad(at(i, j + 1, k), at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1));
        quad(at(i, j, k + 1), at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k));
      }
    }
  }
  const normal = new Float32Array(position.length);
  for (let v = 0; v < position.length; v += 3) {
    const [x, y, z] = [l.x + position[v], l.y + position[v + 1], l.z + position[v + 2]];
    const e = 0.3;
    const gx = landmarkDistance(l, x + e, y, z) - landmarkDistance(l, x - e, y, z);
    const gy = landmarkDistance(l, x, y + e, z) - landmarkDistance(l, x, y - e, z);
    const gz = landmarkDistance(l, x, y, z + e) - landmarkDistance(l, x, y, z - e);
    const len = Math.hypot(gx, gy, gz) || 1;
    normal.set([gx / len, gy / len, gz / len], v);
  }
  return { position: new Float32Array(position), normal, index: new Uint32Array(index) };
}
