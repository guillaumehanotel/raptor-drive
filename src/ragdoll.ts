import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const V = THREE.Vector3;
const Q = THREE.Quaternion;
const up = new V(0, 1, 0);
const joint = (node: THREE.Object3D) => node.getWorldPosition(new V());

// Parent first. The spine carries the shoulders and the hip carries both legs.
const parts: [string, string, number, number][] = [
  ['Hips', 'Neck', 0.19, -1], ['Neck', 'Head', 0.13, 0],
  ...['Left', 'Right'].flatMap((side): [string, string, number, number][] => [
    [side + 'Arm', side + 'ForeArm', 0.082, 0],
    [side + 'ForeArm', side + 'Hand', 0.067, side === 'Left' ? 2 : 6],
    [side + 'UpLeg', side + 'Leg', 0.106, 0],
    [side + 'Leg', side + 'Foot', 0.084, side === 'Left' ? 4 : 8],
  ]),
];

interface Segment {
  bone: THREE.Object3D;
  body: RAPIER.RigidBody;
  rest: THREE.Quaternion;
  offset: THREE.Vector3;
}

/** Physical capsules take over the animated pose without moving the skin off its skeleton. */
export class Ragdoll {
  private readonly segments: Segment[] = [];
  age = 0;
  landed = false;

  constructor(private world: RAPIER.World, readonly root: THREE.Object3D, velocity: THREE.Vector3, spin: THREE.Vector3) {
    root.updateMatrixWorld(true);
    const bones = new Map<string, THREE.Object3D>();
    root.traverse(n => {
      if (n instanceof THREE.Bone) bones.set(n.name.replace(/^mixamorig:?/, '').replace(/_\d+$/, ''), n);
    });
    const endpoints = parts.map(([a, b]) => {
      const bone = bones.get(a), end = bones.get(b);
      if (!bone || !end) throw Error('Missing Hazmat joint ' + a + '/' + b);
      return { bone, start: joint(bone), end: joint(end) };
    });
    for (const [i, { bone, start, end }] of endpoints.entries()) {
      const [, , radius, parent] = parts[i];
      if (i === 1) end.lerpVectors(start, end, 1.65);
      const center = start.clone().lerp(end, 0.5);
      const direction = end.clone().sub(start);
      const length = direction.length();
      const rot = new Q().setFromUnitVectors(up, direction.normalize());
      const v = velocity.clone().add(spin.clone().cross(center.clone().sub(endpoints[0].start)));
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(center.x, center.y, center.z).setRotation(rot)
        .setLinvel(v.x, v.y, v.z).setAngvel(spin).setAngularDamping(1.55).setLinearDamping(0.3)
        .setCcdEnabled(true));
      world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.02, length * 0.5 - radius * 0.55), radius)
        .setCollisionGroups(0x0004fffb).setFriction(0.93).setRestitution(0.12).setMass(i === 0 ? 20 : 5), body);
      const local = start.clone().sub(center).applyQuaternion(rot.clone().invert());
      if (parent >= 0) {
        const p = this.segments[parent].body;
        const anchor = start.clone().sub(p.translation()).applyQuaternion(new Q().copy(p.rotation()).invert());
        world.createImpulseJoint(RAPIER.JointData.spherical(anchor, local), p, body, true);
      }
      this.segments.push({ body, bone, offset: local, rest: rot.invert().multiply(bone.getWorldQuaternion(new Q())) });
    }
  }

  position() { return this.segments[0].body.translation(); }

  pose() {
    for (const { body, bone, offset, rest } of this.segments) {
      const rot = new Q().copy(body.rotation());
      const parent = bone.parent!;
      if (bone === this.segments[0].bone) {
        bone.position.copy(parent.worldToLocal(offset.clone().applyQuaternion(rot).add(body.translation())));
      }
      bone.quaternion.copy(parent.getWorldQuaternion(new Q()).invert().multiply(rot).multiply(rest));
    }
  }

  dispose() {
    for (const part of this.segments) this.world.removeRigidBody(part.body);
  }
}
