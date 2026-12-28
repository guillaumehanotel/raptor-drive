import * as THREE from 'three';
import type { Belt, Target } from '../tools/belt';

/** Names that a model may give to what one can hang from: `hook`, `ring`, `beam`, `hookable…`. */
const NAMES = /hook|(^|_)ring|beam|crochet|anneau|poutre/i;

export interface HookLook {
  /** m, instead of the reach of the grapple. */
  reach?: number;
  /** Where he is put down: the ring of a roof, which pulls him all the way up. */
  perch?: THREE.Vector3;
  ready?(): boolean;
}

/** One can hang from that point. `follow`: an object that moves, `at` is then in its frame. */
export function hook(belt: Belt, at: THREE.Vector3, look: HookLook = {}, follow?: THREE.Object3D): Target {
  const target = belt.aim({ kind: 'anchor', at: at.clone(), ...look });
  if (follow) belt.arena.add({ step() { target.at.copy(at).applyMatrix4(follow.matrixWorld); } });
  return target;
}

/** Every part of an object named as something to hang from becomes a hook. A beam gives one at each end and one in its middle. */
export function hookable(belt: Belt, object: THREE.Object3D, look: HookLook = {}, moves = false): Target[] {
  const found: Target[] = [], box = new THREE.Box3(), middle = new THREE.Vector3(), size = new THREE.Vector3();
  object.updateWorldMatrix(true, true);
  object.traverse((one) => {
    if (!NAMES.test(one.name)) return;
    box.setFromObject(one).getCenter(middle);
    box.getSize(size);
    const long = Math.max(size.x, size.z), spots = long > 2.5 ? [-0.42, 0, 0.42] : [0];
    for (const share of spots) {
      const at = middle.clone();
      if (size.x > size.z) at.x += share * size.x; else at.z += share * size.z;
      if (long > 2.5) at.y = box.min.y;
      found.push(moves ? hook(belt, object.worldToLocal(at), look, object) : hook(belt, at, look));
    }
  });
  return found;
}
