import * as THREE from 'three';
import { wallMaterial, type Mood } from '../architecture/material';
import type { Model } from '../architecture/model';

/** Things that arrive one by one: what stands rises from its foot, what hangs comes down from its cord. */
export interface Reveal { wall: THREE.Material; age: { value: number }; meshes: THREE.Mesh[] }
/** s: over which they all come. */
const SPREAD = 3.6;

/** Finds the separate things of a model, once, and gives each its anchor. */
function anchors(geometry: THREE.BufferGeometry, index: ArrayLike<number>): void {
  const at = geometry.attributes.position, n = at.count, up = new Int32Array(n).map((_, k) => k), find = (k: number): number => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; };
  for (let k = 0; k < index.length; k += 3) { const a = find(index[k]), b = find(index[k + 1]), c = find(index[k + 2]); up[b] = a; up[find(c)] = a; }
  // Shells that touch are one thing: a table and its cloth.
  const boxes = new Map<number, number[]>();
  for (let k = 0; k < n; k++) { const root = find(k), x = at.getX(k), y = at.getY(k), z = at.getZ(k), box = boxes.get(root); if (!box) boxes.set(root, [x, y, z, x, y, z]); else { if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (z < box[2]) box[2] = z; if (x > box[3]) box[3] = x; if (y > box[4]) box[4] = y; if (z > box[5]) box[5] = z; } }
  const roots = [...boxes.keys()].sort((a, b) => boxes.get(a)![0] - boxes.get(b)![0]), owner = new Map<number, number>(roots.map((one) => [one, one])), top = (k: number): number => { while (owner.get(k) !== k) k = owner.get(k)!; return k; };
  for (let i = 0; i < roots.length; i++) { const p = boxes.get(roots[i])!; for (let j = i + 1; j < roots.length; j++) { const q = boxes.get(roots[j])!; if (q[0] > p[3] + 0.04) break; if (q[1] <= p[4] + 0.04 && p[1] <= q[4] + 0.04 && q[2] <= p[5] + 0.04 && p[2] <= q[5] + 0.04) { const a = top(roots[i]), b = top(roots[j]); if (a !== b) owner.set(b, a); } } }
  const whole = new Map<number, number[]>();
  for (const one of roots) { const root = top(one), p = boxes.get(one)!, box = whole.get(root); if (!box) whole.set(root, [...p]); else for (let c = 0; c < 3; c++) { box[c] = Math.min(box[c], p[c]); box[c + 3] = Math.max(box[c + 3], p[c + 3]); } }
  const anchor = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) { const root = top(find(k)), [x0, y0, z0, x1, y1, z1] = whole.get(root)!, hung = y0 > 0.9; anchor[k * 4] = (x0 + x1) / 2; anchor[k * 4 + 1] = hung ? y1 : y0; anchor[k * 4 + 2] = (z0 + z1) / 2; anchor[k * 4 + 3] = (Math.sin(root * 12.9898) * 43758.5453 % 1 + 1) % 1; }
  geometry.setAttribute('anchor', new THREE.BufferAttribute(anchor, 4));
}
/** Finds the things of a model, under a loading: `start` holds them back, `unveil` lets them come. */
export function reveal(model: Model, mood: Mood): Reveal {
  const age = { value: 0 }, wall = wallMaterial(mood), before = wall.onBeforeCompile;
  wall.onBeforeCompile = (shader, renderer) => {
    before.call(wall, shader, renderer); shader.uniforms.uAge = age;
    shader.vertexShader = `attribute vec4 anchor;\nuniform float uAge;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float since = max(0.0, uAge - anchor.w * ${SPREAD.toFixed(1)}) / 0.75, came = since >= 1.0 ? 1.0 : 1.0 - cos(since * 9.0) * exp(-since * 4.6);
      transformed = anchor.xyz + (transformed - anchor.xyz) * vec3(mix(came, 1.0, 0.25 * step(0.01, came)), came, mix(came, 1.0, 0.25 * step(0.01, came)));`);
  };
  wall.customProgramCacheKey = () => 'relay-reveal';
  const meshes: THREE.Mesh[] = [], from = (model.builder as { solid: { index: ArrayLike<number> } }).solid.index, done = new Set<THREE.BufferAttribute | THREE.InterleavedBufferAttribute>();
  let anchor: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | null = null;
  model.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
    const at = o.geometry.attributes.position; if (at.count * 3 !== (model.builder as { solid: { position: ArrayLike<number> } }).solid.position.length) return; // the sharp one waits for the end
    if (!done.has(at)) { done.add(at); anchors(o.geometry, from); anchor = o.geometry.attributes.anchor; } else o.geometry.setAttribute('anchor', anchor!);
    meshes.push(o);
  });
  return { wall, age, meshes };
}
export const unveil = (one: Reveal, age: number): void => { one.age.value = age; };
export const start = (one: Reveal): Reveal => { one.age.value = 0; for (const mesh of one.meshes) mesh.material = one.wall; return one; };
