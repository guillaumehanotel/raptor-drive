import * as THREE from 'three';
import { Mood, plantMaterial, wallMaterial } from '../architecture/material';
import { Builder } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { fetchModel } from '../quarter/ensemble';

/** m between Les Trois-Gouttes and the great collector, in the canton. */
const FAR = 5000;
/** La Corolle where no canton shows it: the true collector on its hill, as large in the eye as it is from the relay. `near`: m, how far it is really put. For the eye only. */
export async function corolle(toward: THREE.Vector3, from: THREE.Vector3, near = 1400): Promise<THREE.Group> {
  const mood = new Mood().set({ uGrime: 0.25, uSandy: 0.15, uPower: 0 }), materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) }, all = new THREE.Group(), kinds = [0, 3, 5, 9];
  const [trunk, cups, terraces, ...houses] = await Promise.all(['collector.trunk', 'collector.cups', 'collector.terraces.far', ...kinds.map((k) => `blocks.${k}.low`)].map(fetchModel));
  const add = (model: Model) => { model.group.traverse((one) => { one.castShadow = false; }); all.add(model.group); return model; };
  for (const one of [trunk, cups, terraces]) add(new Model(one, mood, materials)).group.position.y = 26;
  // Its hill, then the roofs, ring over ring.
  const b = new Builder(true, 0.1).reseed(7), land = (r: number) => 26 * Math.max(0, 1 - r / 330) ** 0.8;
  b.sheet((u, v) => { const a = (1 - u) * Math.PI * 2, r = v * 420; return [Math.sin(a) * r, land(r) - 2 - 14 * v * v, Math.cos(a) * r]; }, 40, 10, 1, { color: 0xb98a58, kind: 'sand', ghost: true });
  add(new Model(b, mood, materials));
  const places: THREE.Matrix4[][] = kinds.map(() => []), up = new THREE.Vector3(0, 1, 0);
  for (let r = 62; r < 330; r += 21) for (let k = 0, n = Math.floor((r * 6.283) / 17); k < n; k++) { const a = ((k + b.between(-0.3, 0.3)) / n) * Math.PI * 2, far = r + b.between(-5, 5), size = b.between(0.85, 1.15); if (b.random() < 0.16 + r / 900) continue; places[Math.floor(b.random() * kinds.length)].push(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * far, land(far) - 0.5, Math.cos(a) * far), new THREE.Quaternion().setFromAxisAngle(up, a + b.between(-0.3, 0.3)), new THREE.Vector3(size, size, size))); }
  houses.forEach((house, k) => { const mesh = new Model(house, mood, materials).group.children[0] as THREE.Mesh, many = new THREE.InstancedMesh(mesh.geometry, materials.wall, places[k].length); places[k].forEach((place, n) => many.setMatrixAt(n, place)); many.frustumCulled = false; all.add(many); });
  const way = toward.clone().sub(from).setY(0).normalize();
  all.scale.setScalar(near / FAR); all.position.copy(from).addScaledVector(way, near); all.rotation.y = Math.atan2(-way.x, -way.z); all.userData.mood = mood;
  return all;
}
/** Its windows, by the hour. */
export function glow(city: THREE.Group, night: number): void { (city.userData.mood as Mood).uniforms.uPower.value = night; }
