import * as THREE from 'three';
import { Mood, wallMaterial } from '../architecture/material';
import { Skyline } from '../canton/skyline';

/** m between Les Trois-Gouttes and the great collector, in the canton. */
const FAR = 5000;
/** La Corolle where no canton shows it: the light silhouette made from the real one, as large in the eye as it is from the relay. `near`: m, how far it is really put. For the eye only. */
export async function corolle(toward: THREE.Vector3, from: THREE.Vector3, near = 1400): Promise<THREE.Group> {
  const mood = new Mood().set({ uGrime: 0.25, uSandy: 0.15, uPower: 0 }), all = new THREE.Group(), way = toward.clone().sub(from).setY(0).normalize();
  await Skyline.fetch('corolle', wallMaterial(mood), { x: 0, y: 0, z: 0 }, 0).then((far) => { all.add(far.group); }, (error: unknown) => { console.warn(String(error)); });
  all.scale.setScalar(near / FAR); all.position.copy(from).addScaledVector(way, near); all.rotation.y = Math.atan2(-way.x, -way.z); all.userData.mood = mood;
  return all;
}
/** Its windows, by the hour. */
export function glow(city: THREE.Group, night: number): void { (city.userData.mood as Mood).uniforms.uPower.value = night; }
