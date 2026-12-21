import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { Lightning } from './lightning';

/** What the pod feels, in its own axes: left = +x, forward = +z. */
export interface PodMotion {
  speed: number; // m/s
  boost: number;
  /** m/s² */
  felt: THREE.Vector3;
  steer: number; // -1..1, left
  braking: number; // 0..1
  /** Height of the ground under the left and right engines, m from the usual one. */
  ground: readonly [number, number];
}

// Two engines pull a cabin at the end of their cables: they lead, it follows late and swings.
const BANK = { gain: 0.024, max: 0.32, frequency: 1.5, damping: 0.62 }; // rad per m/s² of cornering, into the turn
const NOSE = { yaw: 0.15, pitch: 0.007, lift: 0.1 }; // rad at full lock, rad per m/s², rad of boost
const ENGINE = { frequency: 2.6, damping: 0.4, ground: 0.6, reach: 0.22, thrust: 0.012, kick: 2.6 }; // m, m per m/s², m/s back when the boost lights
const SPREAD = { speed: 0.3, turn: 0.4, brake: 0.12, boost: 1.6, drift: 0.34, frequency: 1.1, damping: 0.35 }; // m outwards for each engine, m/s inwards when the boost lights
const CABIN = { sway: 0.062, reach: 0.95, pull: 0.016, sink: 0.012, bank: 0.75, frequency: 0.85, damping: 0.34 }; // m per m/s²
const HOVER = { height: 0.045, cabin: 0.06, shake: 0.007 }; // m
const FLAP = { brake: 0.95, turn: 0.55, trim: 0.3, frequency: 3.2, damping: 0.7 }; // rad
const CENTER = new THREE.Vector3(0, 2.35, -2.95); // of the cabin
const SIDES = ['001', ''] as const; // left, right: the model faces backwards
const { clamp, lerp } = THREE.MathUtils;

/** -1..1: never the same twice, sometimes calm, sometimes brisk. */
function wander(time: number, seed: number): number {
  const t = time + seed;
  const mood = 0.55 + 0.45 * Math.sin(t * 0.37 + 1);
  return (Math.sin(t * 0.83) + 0.7 * Math.sin(t * 1.71 + 2) + mood * Math.sin(t * 3.13 + 4)) / 2.2;
}

/** A value pulled to its target, going a little past it. */
class Spring {
  value = 0;
  before = 0;
  rate = 0;

  constructor(private readonly frequency: number, private readonly damping: number) {}

  step(target: number, dt: number): void {
    this.before = this.value;
    const w = 2 * Math.PI * this.frequency;
    this.rate += (w * w * (target - this.value) - 2 * this.damping * w * this.rate) * dt;
    this.value += this.rate * dt;
  }

  at(alpha: number): number {
    return lerp(this.before, this.value, alpha);
  }
}

interface Flap { bone: THREE.Object3D; rest: THREE.Quaternion; hinge: THREE.Vector3; upper: number; spring: Spring }

/** One engine and the cable that ties it to the cabin. */
interface Side {
  sign: number; // 1 = left
  cable: THREE.Object3D; // turns around its hook on the cabin
  hook: THREE.Object3D; // carries the engine
  cableRest: THREE.Matrix4;
  hookRest: THREE.Matrix4;
  parentRest: THREE.Matrix4;
  center: THREE.Vector3;
  offset: THREE.Matrix4; // of the engine from its usual place
  spread: Spring;
  rise: Spring;
  surge: Spring;
  flaps: Flap[];
}

export class Pod {
  readonly model = new THREE.Group();
  readonly engines: THREE.Object3D[] = [];
  /** Follows the cabin; at rest, the same axes as the model. */
  readonly seat = new THREE.Group();
  private readonly scene: THREE.Object3D;
  private readonly sceneRest: THREE.Matrix4;
  private readonly sides: Side[];
  private readonly mixer: THREE.AnimationMixer;
  private readonly jets: THREE.Mesh[] = [];
  private readonly lightning: Lightning;
  private readonly wheel: { bone: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3 };
  private readonly bank = new Spring(BANK.frequency, BANK.damping);
  private readonly yaw = new Spring(2, 0.7);
  private readonly pitch = new Spring(1.8, 0.5);
  private readonly sway = new Spring(CABIN.frequency, CABIN.damping);
  private readonly pull = new Spring(1.1, 0.4);
  private readonly sink = new Spring(1.3, 0.35);
  private readonly tilt = new Spring(0.95, 0.4);
  private time = 0;
  private power = 0;
  private boost = 0;
  private played = 0; // s of the clip already shown
  private clip = 0;

  constructor({ scene, animations }: GLTF) {
    this.scene = scene;
    scene.rotation.y = Math.PI;
    scene.scale.setScalar(0.0009);
    scene.position.set(0, 2.45, -2.95);
    this.model.add(scene, this.seat);
    const part = (name: string) => {
      const found = scene.getObjectByName(name);
      if (!found) throw new Error(`Missing ${name} in the pod`);
      return found;
    };

    // The first image of the clip is the pose at rest. Then only the fans keep their own movement.
    const pose = new THREE.AnimationMixer(scene);
    pose.clipAction(animations[0]).play();
    pose.update(0);
    const still = new Map<THREE.Object3D, [THREE.Vector3, THREE.Quaternion, THREE.Vector3]>();
    scene.traverse((o) => still.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
    pose.stopAllAction();
    for (const [o, [p, q, s]] of still) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
    part('Propulsores-001_low002_Rayos_0').removeFromParent(); // the arc of the model, see Lightning
    this.model.updateMatrixWorld(true);
    this.mixer = new THREE.AnimationMixer(scene);
    const own = animations[0].tracks.filter((track) => /Helice/.test(track.name));
    this.mixer.clipAction(new THREE.AnimationClip('engines', animations[0].duration, own)).play();
    this.mixer.update(0);
    scene.updateMatrixWorld(true);

    // Keep an unscaled coordinate frame on each engine.
    for (const suffix of SIDES) {
      const mesh = part('Propulsores-001_low' + suffix + '_Propulsores_0');
      const marker = new THREE.Group();
      new THREE.Box3().setFromObject(mesh, true).getCenter(marker.position);
      mesh.attach(marker);
      this.engines.push(marker);
    }

    this.sceneRest = scene.matrixWorld.clone();
    this.sides = [['001_013', '001_014', '001_016', '001_017'], ['05', '06', '08', '09']].map((ids, i) => {
      const name = (base: string, id: string) => part(base + (i ? '_' : '') + id);
      const cable = name('Bone_Girar-Propulsores', ids[0]), hook = name('Bone_Enganche-Propulsores', ids[1]);
      const flaps = [name('Bone_Propulsores-Aleron-1', ids[2]), name('Bone_Propulsores-Aleron-2', ids[3])].map((bone, k): Flap => {
        const end = bone.children.find((child) => child.name.includes('_end_'))!;
        const hinge = end.position.clone().normalize();
        // Around +x, the trailing edge goes up.
        if (hinge.clone().transformDirection(bone.matrixWorld).x < 0) hinge.negate();
        return { bone, rest: bone.quaternion.clone(), hinge, upper: k ? -1 : 1, spring: new Spring(FLAP.frequency, FLAP.damping) };
      });
      cable.matrixAutoUpdate = hook.matrixAutoUpdate = false;
      return {
        sign: i ? -1 : 1, cable, hook, flaps,
        cableRest: cable.matrixWorld.clone(), hookRest: hook.matrixWorld.clone(), parentRest: cable.parent!.matrixWorld.clone(),
        center: this.model.worldToLocal(this.engines[i].getWorldPosition(new THREE.Vector3())),
        offset: new THREE.Matrix4(), spread: new Spring(SPREAD.frequency + 0.12 * i, SPREAD.damping), rise: new Spring(ENGINE.frequency, ENGINE.damping), surge: new Spring(1.9 + 0.25 * i, 0.38),
      };
    });
    // Inside the two emitters of the model, so that the ends never show.
    const [from, to] = [440, -440].map((x) => new THREE.Vector3(x, -1223, -6082).applyMatrix4(this.sceneRest)).sort((a, b) => b.x - a.x);
    this.lightning = new Lightning(from, to, this.sides[0].offset, this.sides[1].offset);
    const bone = part('Bone_Timon_02');
    this.wheel = { bone, rest: bone.quaternion.clone(), axis: part('Bone_Timon_end_021').position.clone().normalize() };
    scene.matrixAutoUpdate = this.seat.matrixAutoUpdate = false;
    this.pose(1);
  }

  ignite() {
    const plume = new THREE.ConeGeometry(0.17, 1, 16).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
    const colors = [];
    for (let i = 0; i < plume.attributes.position.count; i++) {
      const t = 1 + plume.attributes.position.getZ(i);
      colors.push(t * 0.12, t * 0.44, t, 0.84 * t);
    }
    plume.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    const glow = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    for (const engine of this.engines) {
      const jet = new THREE.Mesh(plume, glow);
      jet.position.z = -1.92;
      engine.add(jet);
      this.jets.push(jet);
    }
    this.model.add(this.lightning.mesh);
  }

  /** At each physics step. Only the picture moves: the vehicle is one box for the physics. */
  step({ speed, boost, felt, steer, braking, ground }: PodMotion, dt: number): void {
    this.time += dt;
    this.power = Math.min(1, Math.abs(speed) / 95);
    this.played = this.clip;
    this.clip += dt * (0.65 + 1.6 * this.power + 0.6 * boost);
    const lit = boost > 0.05 && this.boost <= 0.05;
    this.boost = boost;
    const pace = Math.min(1, Math.abs(speed) / 12);
    const turn = steer * pace;
    const bank = clamp(-felt.x * BANK.gain, -BANK.max, BANK.max);
    this.bank.step(bank, dt);
    this.yaw.step(turn * NOSE.yaw, dt);
    this.pitch.step(clamp(-felt.z * NOSE.pitch, -0.1, 0.1) - NOSE.lift * boost, dt);
    this.sway.step(clamp(-felt.x * CABIN.sway, -CABIN.reach, CABIN.reach), dt);
    this.pull.step(clamp(-felt.z * CABIN.pull, -0.28, 0.28), dt);
    this.sink.step(clamp(-felt.y * CABIN.sink, -0.3, 0.3), dt);
    this.tilt.step(bank * CABIN.bank, dt);
    this.sides.forEach((side, i) => {
      const { sign, spread, rise, surge, flaps } = side;
      if (lit) {
        surge.rate -= ENGINE.kick * (i ? 0.8 : 1.15);
        spread.rate -= SPREAD.boost;
      }
      spread.step(SPREAD.speed * this.power + SPREAD.turn * Math.abs(turn) - SPREAD.brake * braking, dt);
      rise.step(clamp(ground[i] * ENGINE.ground, -ENGINE.reach, ENGINE.reach), dt);
      surge.step(clamp(felt.z * ENGINE.thrust, -0.15, 0.15) + 0.12 * boost - sign * 0.14 * turn, dt); // the outer one runs ahead
      const inside = Math.max(0, sign * turn);
      for (const { spring, upper } of flaps) spring.step(upper * Math.max(FLAP.brake * braking, FLAP.turn * inside) + FLAP.trim * sign * turn, dt);
    });
  }

  /** Between the last two steps. */
  pose(alpha: number): void {
    const { sides, scene, power, boost } = this;
    const time = this.time + (alpha - 1) / 60;
    this.mixer.setTime(lerp(this.played, this.clip, alpha));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shake = calm ? 0 : HOVER.shake * (0.3 + power + 1.3 * boost);
    const bank = this.bank.at(alpha), yaw = this.yaw.at(alpha), pitch = this.pitch.at(alpha);

    // The cabin points at the engines, wherever it swings.
    const sway = this.sway.at(alpha);
    const drift = calm ? 0 : HOVER.cabin * Math.sin(time * 1.9);
    this.place.set(sway + 0.35 * drift, this.sink.at(alpha) + drift, this.pull.at(alpha)).add(CENTER);
    this.turn.set(0.35 * pitch + 0.02 * Math.sin(time * 1.4), Math.atan(-sway / 5.1), this.tilt.at(alpha) - 0.09 * this.sway.rate, 'YXZ');
    const cabin = this.seat.matrix.makeRotationFromEuler(this.turn).setPosition(this.place).multiply(this.shift.makeTranslation(-CENTER.x, -CENTER.y, -CENTER.z));
    this.seat.matrixWorldNeedsUpdate = true;
    scene.matrix.multiplyMatrices(cabin, this.sceneRest);
    scene.matrixWorldNeedsUpdate = true;

    sides.forEach((side, i) => {
      const { center, sign, offset, cable, hook } = side;
      const phase = sign * 1.7;
      const float = calm ? 0 : HOVER.height * (Math.sin(time * 2.7 + phase) + 0.5 * Math.sin(time * 4.3 + 2 * phase));
      const apart = Math.max(-0.12, side.spread.at(alpha) + (calm ? 0 : SPREAD.drift * Math.min(1, 2 * power) * wander(time, 40 * i)));
      this.place.set(
        sign * apart + shake * Math.sin(time * 83 + phase),
        center.x * Math.tan(bank) + side.rise.at(alpha) + float + shake * Math.sin(time * 97 + 3 * phase),
        side.surge.at(alpha),
      ).add(center);
      this.turn.set(pitch - 0.35 * float - 0.06 * side.rise.rate, yaw, 1.15 * bank + 0.3 * sign * float, 'YXZ');
      offset.makeRotationFromEuler(this.turn).setPosition(this.place).multiply(this.shift.makeTranslation(-center.x, -center.y, -center.z));

      // Tie the cable from the cabin to the engine: aim it, then stretch it by the few centimetres missing.
      const engine = this.target.multiplyMatrices(offset, side.hookRest);
      this.from.setFromMatrixPosition(side.cableRest).applyMatrix4(cabin);
      this.along.setFromMatrixPosition(side.hookRest).applyMatrix4(cabin).sub(this.from);
      this.wanted.setFromMatrixPosition(engine).sub(this.from);
      const stretch = this.wanted.length() / this.along.length();
      this.aim.setFromUnitVectors(this.along.normalize(), this.wanted.normalize());
      const tied = this.tied.compose(this.from, this.aim, this.size.setScalar(stretch))
        .multiply(this.shift.makeTranslation(-this.from.x, -this.from.y, -this.from.z)).multiply(cabin).multiply(side.cableRest);
      cable.matrix.multiplyMatrices(cabin, side.parentRest).invert().multiply(tied);
      hook.matrix.copy(tied).invert().multiply(engine);
      cable.matrixWorldNeedsUpdate = hook.matrixWorldNeedsUpdate = true;
      for (const { bone, rest, hinge, spring } of side.flaps) bone.quaternion.copy(rest).multiply(this.aim.setFromAxisAngle(hinge, spring.at(alpha)));
    });
    this.wheel.bone.quaternion.copy(this.wheel.rest).multiply(this.aim.setFromAxisAngle(this.wheel.axis, 3 * yaw));
    this.lightning.update(time, Math.min(1, 0.55 * power + 0.6 * boost), 0.05 * (power + boost), calm);

    for (const jet of this.jets) jet.scale.z = (0.55 + (power + boost) * 0.85) * (0.85 + Math.random() * 0.3);
  }

  // Reused at each image.
  private readonly place = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly wanted = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private readonly turn = new THREE.Euler();
  private readonly aim = new THREE.Quaternion();
  private readonly shift = new THREE.Matrix4();
  private readonly target = new THREE.Matrix4();
  private readonly tied = new THREE.Matrix4();
}
