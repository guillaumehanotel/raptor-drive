import * as THREE from 'three';
import type { Body } from '../body';
import type { Blueprint } from '../blueprint';

export interface Shows { skeleton: boolean; colliders: boolean; joints: boolean; support: boolean }

const V = THREE.Vector3;
/** m above where it rests: lower than that, the end of a leg is on the ground. */
export const GROUNDED = 0.012;
const UP = new V(0, 1, 0);
const A = new V(), B = new V();
const above = { depthTest: false, depthWrite: false, transparent: true };
const BONE = new THREE.LineBasicMaterial({ color: 0xfff3c4, ...above });
const SHELL = new THREE.LineBasicMaterial({ color: 0x66e0ff, opacity: 0.55, ...above });
const DOT = new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, vertexColors: true, ...above });
const REST = new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.5, side: THREE.DoubleSide, ...above });
const DOWN = new THREE.MeshBasicMaterial({ color: 0x4be07a, side: THREE.DoubleSide, ...above });
const LIFTED = new THREE.MeshBasicMaterial({ color: 0xff5a4a, side: THREE.DoubleSide, ...above });
/** A joint by what it lets through: free at the root, a ball, a hinge. */
const KINDS = { root: new THREE.Color(0xffffff), ball: new THREE.Color(0x66e0ff), hinge: new THREE.Color(0xffa23a) };
const flat = (geometry: THREE.BufferGeometry) => geometry.rotateX(-Math.PI / 2);
const RING = flat(new THREE.RingGeometry(0.055, 0.075, 20)), DISC = flat(new THREE.CircleGeometry(0.04, 14));

/** What is under the skin of one creature, drawn over it: its bones, its physical pieces, its joints, where its feet go. */
export class Overlay {
  readonly group = new THREE.Group();
  private readonly bones: THREE.LineSegments;
  private readonly joints: THREE.Points;
  private readonly shells: THREE.LineSegments[];
  private readonly rests: THREE.Mesh[];
  private readonly feet: THREE.Mesh[];

  constructor(private readonly body: Body, private readonly blueprint: Blueprint) {
    const { design } = blueprint;
    this.bones = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(design.bones.length * 6), 3)), BONE);
    const colors = new Float32Array(design.parts.length * 3);
    design.parts.forEach((part, k) => KINDS[part.parent < 0 ? 'root' : part.joint?.kind ?? 'ball'].toArray(colors, k * 3));
    this.joints = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(design.parts.length * 3), 3)).setAttribute('color', new THREE.BufferAttribute(colors, 3)), DOT);
    // The same capsules as the ones the physics gets when the creature is knocked down.
    this.shells = design.parts.map((part) => {
      const length = part.tip.distanceTo(design.bones[part.bone].at);
      return new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.CapsuleGeometry(part.radius, 2 * Math.max(0.02, length / 2 - part.radius * 0.55), 3, 8)), SHELL);
    });
    this.rests = design.legs.map(() => new THREE.Mesh(RING, REST));
    this.feet = design.legs.map(() => new THREE.Mesh(DISC, DOWN));
    for (const one of [this.bones, this.joints, ...this.shells, ...this.rests, ...this.feet]) {
      one.frustumCulled = false;
      one.renderOrder = 10;
      this.group.add(one);
    }
  }

  /** After the creature is posed. */
  update(shows: Shows): void {
    const { design } = this.blueprint, { bones } = this.body.skeleton, root = this.body.root;
    root.updateMatrixWorld(true);
    this.bones.visible = shows.skeleton;
    this.joints.visible = shows.joints;
    for (const shell of this.shells) shell.visible = shows.colliders;
    for (const mark of [...this.rests, ...this.feet]) mark.visible = shows.support;
    if (shows.skeleton) {
      const at = this.bones.geometry.attributes.position as THREE.BufferAttribute;
      design.bones.forEach((spec, k) => {
        A.setFromMatrixPosition(bones[k].matrixWorld);
        B.setFromMatrixPosition(bones[spec.parent < 0 ? k : spec.parent].matrixWorld);
        at.setXYZ(k * 2, A.x, A.y, A.z);
        at.setXYZ(k * 2 + 1, B.x, B.y, B.z);
      });
      at.needsUpdate = true;
    }
    if (shows.joints) {
      const at = this.joints.geometry.attributes.position as THREE.BufferAttribute;
      design.parts.forEach((part, k) => { A.setFromMatrixPosition(bones[part.bone].matrixWorld); at.setXYZ(k, A.x, A.y, A.z); });
      at.needsUpdate = true;
    }
    if (shows.colliders) design.parts.forEach((part, k) => {
      const bone = bones[part.bone], shell = this.shells[k];
      A.setFromMatrixPosition(bone.matrixWorld);
      B.subVectors(part.tip, design.bones[part.bone].at).applyMatrix4(bone.matrixWorld);
      shell.position.lerpVectors(A, B, 0.5);
      shell.quaternion.setFromUnitVectors(UP, B.sub(A).normalize());
    });
    if (shows.support) design.legs.forEach((leg, k) => {
      // Where the foot rests when the creature stands still, and where it is now: green on the ground, red in the air.
      this.rests[k].position.copy(A.copy(leg.end).setY(0.004).applyMatrix4(root.matrixWorld));
      B.subVectors(leg.end, design.bones[leg.lower].at).applyMatrix4(bones[leg.lower].matrixWorld);
      const foot = this.feet[k], height = B.y - root.position.y;
      foot.material = height < leg.end.y + GROUNDED ? DOWN : LIFTED;
      foot.position.set(B.x, root.position.y + 0.006, B.z);
    });
  }

  dispose(): void {
    this.group.removeFromParent();
    this.bones.geometry.dispose();
    this.joints.geometry.dispose();
    for (const shell of this.shells) shell.geometry.dispose();
  }
}
