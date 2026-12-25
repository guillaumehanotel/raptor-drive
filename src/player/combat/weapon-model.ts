import * as THREE from 'three';
import { loadModel } from '../../loading';
import type { Figure } from '../figure';

export const REVOLVER_FILE = 'pete-revolver.glb';

/** Where the gun hangs, from his hip joint: m, rad. The holster hangs there too. Muzzle down, grips to the back. */
export const HOLSTER = { at: new THREE.Vector3(-0.25, 0.012, -0.05), turn: new THREE.Euler(Math.PI / 2 + 0.16, 0, -0.1, 'YXZ') };

const NOTCH = Math.PI / 3; // rad, from one round to the next
const COCK = 0.75; // rad, how far back the hammer goes

export type PointName = 'grip' | 'muzzle' | 'hammer' | 'cylinder' | 'wrist';
const ONE = new THREE.Vector3(1, 1, 1);

/** The gun, its holster and the hand closed on it. There is a single gun: it goes from the hip to the hand and back. */
export class WeaponModel {
  /** Its own frame: muzzle to +Z, up +Y, the origin in the palm. */
  readonly gun: THREE.Object3D;
  readonly holster = new THREE.Group();
  /** In the frame of the gun. */
  readonly points: Record<PointName, THREE.Vector3>;
  /** The right hand bone, seen from the gun when the fist is closed on it. */
  readonly hand = new THREE.Matrix4();
  readonly handTurn = new THREE.Quaternion();
  /** The gun as it hangs, seen from the hips. */
  readonly hung = new THREE.Matrix4();
  private readonly held = new THREE.Matrix4();
  private readonly fist?: THREE.Object3D;
  private readonly open?: THREE.Object3D;
  private readonly drum?: THREE.Object3D;
  private readonly cock?: THREE.Object3D;
  private leather?: THREE.Material;
  private inHand = false;

  static async load(figure: Figure): Promise<WeaponModel | null> {
    try {
      const { scene } = await loadModel(REVOLVER_FILE);
      return new WeaponModel(scene, figure);
    } catch (error) {
      console.warn('Revolver', error);
      return null; // he keeps his hands free
    }
  }

  private constructor(scene: THREE.Object3D, private readonly figure: Figure) {
    const gun = this.gun = scene.getObjectByName('revolver')!;
    const point = (name: PointName) => gun.getObjectByName(`at_${name}`)!.position.clone();
    this.points = { grip: point('grip'), muzzle: point('muzzle'), hammer: point('hammer'), cylinder: point('cylinder'), wrist: point('wrist') };
    this.drum = gun.getObjectByName('drum');
    this.cock = gun.getObjectByName('cock');
    this.fist = gun.getObjectByName('fist');
    this.open = figure.root.getObjectByName('glove_R');
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = figure.dress(o.material);
      if (o.name === 'holster' || o.name === 'belt') o.material = this.leather ??= darker(o.material);
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false; // always before the camera, like him
      if (o instanceof THREE.SkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.4);
    });

    // The right hand has its fingers to -X, its palm down and its thumb ahead. On the gun: along the forearm, thumb up.
    const along = new THREE.Vector3(0, 0, 1).applyQuaternion(gun.getObjectByName('at_wrist')!.quaternion), x = along.clone().negate();
    const z = new THREE.Vector3(0, 1, 0).addScaledVector(x, -x.y).normalize();
    this.hand.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z).setPosition(this.points.wrist);
    this.handTurn.setFromRotationMatrix(this.hand);
    this.held.copy(this.hand).invert();
    this.hung.compose(HOLSTER.at, new THREE.Quaternion().setFromEuler(HOLSTER.turn), ONE);

    const { hips } = figure.bones, leather = scene.getObjectByName('holster'), belt = scene.getObjectByName('belt');
    if (leather) this.holster.add(leather);
    this.hung.decompose(this.holster.position, this.holster.quaternion, this.holster.scale);
    hips.add(this.holster);
    if (belt) {
      belt.position.copy(figure.rest.hips).negate(); // drawn standing on the ground
      hips.add(belt);
    }
    this.put(false);
  }

  get drawn(): boolean { return this.inHand; }

  /** From the hip to the hand, or back. */
  put(inHand: boolean): void {
    this.inHand = inHand;
    const { gun, figure } = this;
    (inHand ? figure.bones.hand_R : figure.bones.hips).add(gun);
    this.settle();
    if (this.fist) this.fist.visible = inHand;
    if (this.open) this.open.visible = !inHand;
    this.turn(0);
    this.lift(0);
  }

  /** Where it belongs, in the hand or in the holster. `spin`: rad around the finger, muzzle over the hand. */
  settle(spin = 0): void {
    const { gun, inHand } = this;
    (inHand ? this.held : this.hung).decompose(gun.position, gun.quaternion, gun.scale);
    if (!spin) return;
    // Around the trigger, not around the palm.
    TURN.setFromAxisAngle(ACROSS, -spin);
    OFF.copy(TRIGGER).applyQuaternion(TURN).negate().add(TRIGGER).applyQuaternion(gun.quaternion);
    gun.position.add(OFF);
    gun.quaternion.multiply(TURN);
  }

  /** Rounds gone past the barrel; fractions while it turns. */
  turn(rounds: number): void { if (this.drum) this.drum.rotation.z = rounds * NOTCH; }
  /** 0 = down, 1 = cocked. */
  lift(cocked: number): void { if (this.cock) this.cock.rotation.x = -cocked * COCK; }
  /** The open hand, for a moment, even with the gun around its finger. */
  grip(closed: boolean): void {
    if (this.fist) this.fist.visible = closed;
    if (this.open) this.open.visible = !closed;
  }
}
/** The leather of his gloves, worn and tanned by the years. */
function darker(from: THREE.MeshStandardMaterial): THREE.Material {
  const own = from.clone();
  own.color.multiply(new THREE.Color(0x8d6a52));
  own.onBeforeCompile = from.onBeforeCompile;
  own.customProgramCacheKey = from.customProgramCacheKey;
  return own;
}
const TRIGGER = new THREE.Vector3(0, 0.012, 0.045), ACROSS = new THREE.Vector3(1, 0, 0);
const TURN = new THREE.Quaternion(), OFF = new THREE.Vector3();
