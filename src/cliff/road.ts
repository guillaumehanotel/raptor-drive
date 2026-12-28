import * as THREE from 'three';
import { floorMaterial } from '../architecture/ground';
import type { Mood } from '../architecture/material';
import type { Ensemble } from '../quarter/ensemble';
import { along, ease, EDGE, roadLevel, WAY } from './plan';

/** The ground of the corniche: beaten earth with its ruts, a strip along the way, with its collider. */
export function road(mood: Mood, town: Ensemble): THREE.Mesh {
  const s0 = along(326), s1 = along(-326), offs = [-EDGE - 0.35, -3.6, -3, -2.4, -1.75, -1.35, -0.95, -0.55, -0.1, 0.35, 0.75, 1.15, 1.55, 2.2, 3, 3.8, 4.8, 6.4], position: number[] = [], normal: number[] = [], lay: number[] = [], color: number[] = [], index: number[] = [];
  const earth = new THREE.Color(0xe6ab7e), rose = new THREE.Color(0xcf8560), /** The land it comes out on. */ plateau = new THREE.Color(0xa87450), one = new THREE.Color();
  let rows = 0;
  for (let s = s0; s <= s1;) {
    for (const off of offs) {
      const [x, z] = WAY.beside(s, off), y = roadLevel(x, off), wave = Math.sin(s * 0.83 + off) * Math.sin(s * 0.31 - off * 1.7);
      position.push(x, y + 0.012 * wave, z);
      const e = 0.2, [ax] = WAY.beside(s, off + e), [bx] = WAY.beside(s + e, off), dx = (roadLevel(ax, off + e) - y) / e, ds = (roadLevel(bx, off) - y) / e, { dx: tx, dz: tz } = WAY.at(s), n = new THREE.Vector3(-(tx * ds + tz * dx), 1, -(tz * ds - tx * dx)).normalize();
      normal.push(n.x, n.y, n.z);
      const rut = Math.exp(-(((Math.abs(off - 0.1) - 0.85) / 0.45) ** 2)), side = Math.max(0, Math.abs(off) - 2.6) / 1.6;
      lay.push(0.75 * Math.exp(-(((off - 0.1) / 0.34) ** 2)) * Math.max(0, Math.sin(s * 0.37) + 0.35 * Math.sin(s * 1.3)), 0, Math.min(1, 0.25 + 0.6 * side), rut);
      one.copy(earth).lerp(rose, Math.min(1, 0.6 * rut + 0.3 * side)).lerp(plateau, 0.92 * ease(215, 308, Math.abs(x) + 9 * wave));
      color.push(one.r, one.g, one.b);
    }
    rows++;
    s += Math.abs(WAY.at(s).x + 20) < 70 ? 0.5 : 2;
  }
  const n = offs.length;
  for (let r = 0; r + 1 < rows; r++) for (let k = 0; k + 1 < n; k++) { const a = r * n + k; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  // Faces upward, whichever way the road goes.
  const [i, j, k] = index, up = (position[j * 3 + 2] - position[i * 3 + 2]) * (position[k * 3] - position[i * 3]) - (position[j * 3] - position[i * 3]) * (position[k * 3 + 2] - position[i * 3 + 2]);
  if (up < 0) for (let t = 0; t < index.length; t += 3) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('lay', new THREE.Float32BufferAttribute(lay, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, floorMaterial(mood, { paving: 'flags', coloured: true }));
  mesh.receiveShadow = true;
  void town.pave(position, index);
  return mesh;
}
