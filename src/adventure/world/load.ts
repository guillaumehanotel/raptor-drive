import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Builder } from '../../architecture/mesh';
import { PAINT } from '../../architecture/parts';
import type { Arena } from '../../labs/contract';
import { type Belt, type Mark, place } from '../tools/belt';
import type { Hitch, Winch } from '../tools/winch';
import type { Things } from './things';
import { moving } from './skin';

export interface LoadPlan {
  /** Where its rope is tied, up there. */
  from: THREE.Vector3;
  /** m of rope. */
  long: number;
  /** m, half its width; its weight follows. */
  half?: number;
  /** N of the lasso that break the rope. */
  bears?: number;
  onFall?(): void;
  /** Where it came to rest. */
  onLand?(at: THREE.Vector3): void;
}
export interface HungLoad { readonly body: RAPIER.RigidBody; readonly at: THREE.Vector3; fallen: boolean; cut(): void; reset(): void }

/** A net full of crates over somebody: a shot in its rope, a spine, or a good pull, and it falls. One can hang from it too. */
export function hungLoad({ arena, belt, winch, things }: { arena: Arena; belt: Belt; winch: Winch; things: Things }, { from, long, half = 0.8, bears = 1500, onFall, onLand }: LoadPlan): HungLoad {
  const { scene, world, sound } = arena, b = new Builder(false, 0.3).reseed(11);
  for (const [x, y, z, s, tint] of [[-0.42, -0.95, -0.4, 0.95, PAINT.wood], [0.46, -0.95, -0.34, 0.8, PAINT.plank], [-0.05, -0.95, 0.5, 0.85, PAINT.wood], [0, -0.1, 0, 0.9, PAINT.plank], [0.4, -0.12, 0.5, 0.5, PAINT.turquoise]] as const) b.at([x * half, y * half, z * half], b.between(-0.3, 0.3), () => b.box(s * half, s * half, s * half, { color: tint, kind: 'wood', bevel: 0.03 }));
  // The net: knotted cords from the ring down and under.
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = a + 0.35; b.tube([[0, half * 1.9, 0], [Math.sin(a) * half * 0.75, half * 0.75, Math.cos(a) * half * 0.75], [Math.sin(c) * half * 1.12, -half * 0.3, Math.cos(c) * half * 1.12], [Math.sin(c) * half * 0.5, -half * 1.05, Math.cos(c) * half * 0.5]], 0.028, 5, { color: PAINT.bread, kind: 'cloth', ghost: true }); }
  for (const [y, r] of [[0.55, 0.9], [-0.1, 1.13], [-0.65, 1.02]]) b.tube(Array.from({ length: 13 }, (_, k) => [Math.sin((k / 12) * 6.2832) * r * half, y * half, Math.cos((k / 12) * 6.2832) * r * half] as [number, number, number]), 0.022, 5, { color: PAINT.bread, kind: 'cloth', ghost: true }, false);
  b.at([0, half * 1.95, 0], 0, () => b.lathe([[0.1, -0.03], [0.14, 0], [0.1, 0.03], [0.07, 0], [0.1, -0.03]], 14, { color: PAINT.gold, kind: 'metal', ghost: true }), Math.PI / 2);
  const model = moving(b), hang = new THREE.Vector3(from.x, from.y - long - half * 1.95, from.z);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(hang.x, hang.y, hang.z).setLinearDamping(0.25).setAngularDamping(1.2).setCcdEnabled(true));
  body.userData = 'wood';
  const collider = world.createCollider(RAPIER.ColliderDesc.roundCuboid(half * 0.85, half * 0.95, half * 0.85, 0.08).setMass(420 * half ** 3).setFriction(0.8), body);
  const post = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(from.x, from.y, from.z));
  let joint: RAPIER.ImpulseJoint | null = null;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ name: 'Corde', color: '#c9a56a' }));
  scene.add(model, rope);
  const tie = () => { joint = world.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: long + half * 1.95, z: 0 }), post, body, true); };
  tie();
  // The mark is on the rope, larger than the rope: nobody should have to aim at a thread.
  const spot = new THREE.Vector3(), mark = belt.aim({ kind: 'mark', at: spot, radius: 0.5, ready: () => !one.fallen, struck: () => one.cut() } as Mark) as Mark;
  const hitch: Hitch = { kind: 'loose', at: new THREE.Vector3(), body, local: new THREE.Vector3(0, -half * 0.4, 0), collider, name: 'au filet', pulled(force) { if (!one.fallen && force > bears) one.cut(); } };
  winch.hitch(hitch);
  const ring = belt.aim({ kind: 'anchor', at: new THREE.Vector3(), body, local: new THREE.Vector3(0, half * 1.95, 0), collider, ready: () => !one.fallen, reach: 18 });
  const before = new THREE.Vector3().copy(hang), now = hang.clone(), turnBefore = new THREE.Quaternion(), turn = new THREE.Quaternion(), way = new THREE.Vector3();
  let speed = 0, air = 0;
  const one: HungLoad = {
    body, at: now, fallen: false,
    cut() {
      if (one.fallen) return;
      one.fallen = true;
      air = 0;
      if (joint) world.removeImpulseJoint(joint, true);
      joint = null;
      sound.play('bang', spot, 0.4, 40, 2);
      sound.play('whoosh', spot, 0.6, 40, 0.8);
      onFall?.();
    },
    reset() {
      body.setTranslation(hang, true); body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      if (!joint) tie();
      one.fallen = false;
      now.copy(hang); before.copy(hang);
    },
  };
  arena.add({
    step(dt) { const v = body.linvel(); speed = Math.hypot(v.x, v.y, v.z); if (one.fallen) air += dt; },
    after() {
      before.copy(now); turnBefore.copy(turn);
      now.copy(body.translation() as THREE.Vector3);
      const r = body.rotation(); turn.set(r.x, r.y, r.z, r.w);
      place(body, NECK.set(0, half * 1.95, 0), spot).lerp(from, 0.45);
      if (!one.fallen || air > 6) return;
      if (speed > 4) things.strike(now, half * 1.35, way.set(0, 0, 0).copy(now).sub(before).normalize(), 5);
      const v = body.linvel();
      if (speed - Math.hypot(v.x, v.y, v.z) > 3) {
        sound.play('crack', now, 0.8, 60, 0.6); sound.play('thud', now, 0.9, 60, 0.6);
        for (let i = 0; i < 10; i++) { const a = i * 0.63; arena.spray.emit(now, way.set(Math.sin(a) * 4, 1.4, Math.cos(a) * 4), 2, 1, DUST.clone().multiply(arena.daylight.tint)); }
        things.shatter(now, 10, () => PLANK, 5);
        arena.hero.jolt = Math.max(arena.hero.jolt, Math.min(0.8, 6 / Math.max(6, now.distanceTo(arena.focus))));
        onLand?.(now);
      }
    },
    update(_dt, alpha) {
      model.position.lerpVectors(before, now, alpha); model.quaternion.slerpQuaternions(turnBefore, turn, alpha);
      rope.position.copy(from);
      const end = NECK.set(0, half * 1.95, 0).applyQuaternion(model.quaternion).add(model.position), far = one.fallen ? long * 0.4 : end.distanceTo(from);
      rope.scale.y = far;
      if (one.fallen) rope.quaternion.identity(); else rope.quaternion.setFromUnitVectors(DOWN, end.sub(from).normalize());
    },
    dispose() { scene.remove(model, rope); world.removeRigidBody(body); world.removeRigidBody(post); belt.forget(mark); belt.forget(ring); winch.unhitch(hitch); },
  });
  return one;
}
const NECK = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), DUST = new THREE.Color('#c79a63'), PLANK = new THREE.Color('#94623a');
