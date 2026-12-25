import * as THREE from 'three';
import type { Animator } from '../animation';
import type { BoneName, Figure } from '../figure';
import { GUN, type Revolver } from './revolver';
import type { WeaponModel } from './weapon-model';

/**
 * Everything that gives him his way of shooting. Positions in m from the joint of his chest: to his left, up, towards the
 * target. The arms are short: the gun comes to the middle, the chest turns, and the left hand has a real way to go.
 */
export const DUEL = {
  /** The gun, shot by shot, then when the left hand works. */
  aim: { at: [-0.2, -0.085, 0.235], roll: -0.12, blade: -0.3 },
  fan: { at: [-0.215, -0.07, 0.215], roll: -0.3, blade: -0.7 },
  recoil: { single: 0.5, fanned: 0.36, rise: 0.008, fall: 0.052, back: 0.034 }, // rad, rad, s, s, m
  twist: { most: 0.95, hips: 0.15, spine: 0.35, chest: 0.5 }, // rad, then the share of each joint
  crouch: { shot: 0.022, fall: 0.11 }, // m, s
  settle: 0.045, // s, how fast one movement forgets the one before
};

/** The left hand around the hammer: s from the shot, m from the hammer, m/s. Then its fingers, and its back. */
const FAN = {
  ready: { t: -GUN.lead, at: [0.44, 0.12, 0.03], v: [-2.4, 0.9, 1.2], fingers: [0.1, 0.62, 0.78], back: [0.55, 0.62, -0.5] },
  touch: { t: 0, at: [0.004, 0.006, 0.002], v: [-5.5, -0.9, -1.6], fingers: [-0.9, -0.12, 0.42], back: [0.12, 0.86, 0.42] },
  past: { t: 0.03, at: [-0.095, -0.005, -0.045], v: [-0.8, 1.6, -0.3], fingers: [-0.8, -0.5, 0.2], back: [-0.34, 0.6, 0.68] },
  over: { t: 0.066, at: [0.06, 0.14, 0.04], v: [6.5, 0.8, 0.9], fingers: [-0.7, 0.42, 0.56], back: [0.35, 0.86, 0.1] },
  back: { t: GUN.interval - GUN.lead, at: [0.44, 0.12, 0.03], v: [1.2, -0.5, -0.8], fingers: [0.1, 0.62, 0.78], back: [0.55, 0.62, -0.5] },
};
/** Out for the balance: a duel. */
const DUEL_HAND = { at: [0.3, -0.2, 0.13], fingers: [0.1, -0.72, 0.68], back: [0.94, 0.3, 0.05] };
const PALM = new THREE.Vector3(0.062, -0.024, 0); // the skin of the palm, from the left wrist
const ARM = { upper: 0.15, fore: 0.16 }; // m
const POLE = { L: new THREE.Vector3(0.85, 0.1, 0.1), R: new THREE.Vector3(-0.72, -0.42, -0.55) }; // where the elbows go

/** Into the leather: the share of the way where the barrel is above its mouth, m it slides from there. */
const SLIDE = { from: 0.55, deep: 0.14 };

/** One movement of the gun. Columns: s, then the gun as above: x, y, z, pitch, yaw, roll (rad: up, left, left), turns
 * around the finger, share of the holster; then his head: down, left (rad). */
type Track = number[][];
const [X, Y, Z, PITCH, YAW, ROLL, SPIN, HOME, NOD, TURN] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], WIDTH = 10;
const REST = [-0.2, -0.085, 0.235, 0, 0, -0.12, 0, 0, 0, 0];
const TRACKS: Record<string, Track> = {
  quick: [
    [0, ...REST],
    [0.1, -0.2, -0.02, 0.23, 0.4, 0, 0, 0.45, 0, 0.05, 0],
    [0.2, -0.24, -0.03, 0.16, 0, 0, 0, 1, 0.45, 0.08, 0],
    [0.3, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0.1, 0],
    [0.42, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0, 0],
  ],
  classic: [ // out to his right, where the player sees it whirl
    [0, ...REST],
    [0.13, -0.25, -0.01, 0.23, 0.3, 0, 0, 0, 0, 0.1, -0.2],
    [0.47, -0.285, 0.01, 0.17, 0.12, 0, 0, 1, 0, 0.14, -0.3],
    [0.67, -0.27, -0.03, 0.15, 0.05, 0, 0, 2, 0.45, 0.12, -0.2], // the whirl ends above the leather
    [0.8, -0.22, -0.14, 0.06, 0, 0, 0, 2, 1, 0.12, -0.1],
    [0.95, -0.22, -0.14, 0.06, 0, 0, 0, 2, 1, 0, 0],
  ],
  double: [
    [0, ...REST],
    [0.14, -0.25, 0, 0.24, 0.3, 0, 0, 0, 0, 0.1, -0.2],
    [0.54, -0.29, 0.05, 0.17, 0.15, 0, 0, 2, 0, 0.06, -0.32],
    [0.64, -0.29, 0.04, 0.17, 0.3, 0, 0, 2, 0, 0.02, -0.32],
    [0.94, -0.28, -0.02, 0.17, 0.1, 0, 0, 1, 0.05, 0.12, -0.28],
    [1.07, -0.26, -0.03, 0.15, 0.05, 0, 0, 1, 0.45, 0.12, -0.2],
    [1.19, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0.1, -0.1],
    [1.35, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0, 0],
  ],
  clumsy: [ // beside the holster, twice, and nobody must have seen it
    [0, ...REST],
    [0.13, -0.15, -0.04, 0.28, 0.25, 0, 0, 0, 0, 0.1, 0],
    [0.4, -0.18, -0.06, 0.25, 0, 0, 0, 1, 0.1, 0, 0],
    [0.56, -0.26, -0.12, 0.12, -0.3, 0, 0, 1, 0.4, -0.1, 0.1],
    [0.66, -0.27, -0.08, 0.14, 0, 0, 0.1, 1, 0.3, 0.35, -0.35],
    [0.8, -0.26, -0.12, 0.12, -0.3, 0, 0, 1, 0.42, 0.5, -0.45],
    [0.92, -0.26, -0.05, 0.17, 0, 0, 0.1, 1, 0.25, 0.55, -0.5],
    [1.2, -0.25, -0.08, 0.12, -0.2, 0, 0, 1, 0.45, 0.55, -0.5],
    [1.45, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0.45, -0.45],
    [1.6, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, -0.05, 0.45],
    [1.75, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0, 0],
  ],
  blow: [ // the smoke off the barrel
    [0, ...REST],
    [0.34, -0.055, -0.055, 0.25, 1.3, 0, -0.05, 0, 0, 0.14, -0.05],
    [0.5, -0.05, -0.05, 0.25, 1.32, 0, -0.05, 0, 0, 0.1, -0.05],
    [0.62, -0.05, -0.05, 0.25, 1.32, 0, -0.05, 0, 0, 0.3, -0.05],
    [0.95, -0.05, -0.05, 0.25, 1.32, 0, -0.05, 0, 0, 0.24, -0.05],
    [1.2, -0.15, -0.04, 0.26, 0.3, 0, 0, 0, 0, 0.05, 0],
    [1.44, -0.18, -0.07, 0.2, 0.1, 0, 0, 0.9, 0.2, 0.08, -0.1],
    [1.62, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0.1, -0.1],
    [1.8, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0, 0],
  ],
  admire: [ // still as handsome
    [0, ...REST],
    [0.28, -0.235, 0.07, 0.21, 0.45, 0.7, 0.1, 0, 0, 0.06, -0.45],
    [0.62, -0.235, 0.085, 0.21, 0.55, 0.85, 0.5, 0, 0, 0.12, -0.55],
    [0.95, -0.235, 0.075, 0.21, 0.4, 0.7, -0.35, 0, 0, 0, -0.35],
    [1.15, -0.24, -0.01, 0.22, 0.2, 0.2, 0, 0, 0, 0.02, -0.1],
    [1.52, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0.1, -0.1],
    [1.7, -0.22, -0.14, 0.06, 0, 0, 0, 1, 1, 0, 0],
  ],
  reload: [ // beside his head: the player sees it over the shoulder
    [0, ...REST],
    [0.15, -0.175, 0.02, 0.2, 1.05, 0.12, 0.2, 0, 0, 0.2, -0.12],
    [0.36, -0.175, 0.015, 0.2, 1, 0.12, 0.24, 0, 0, 0.24, -0.16],
    [0.5, -0.17, -0.02, 0.21, 0.5, 0.2, 0.35, 0, 0, 0.26, -0.18],
    [0.76, -0.17, -0.01, 0.21, 0.6, 0.2, 0.3, 0, 0, 0.25, -0.18],
    [0.9, -0.21, 0, 0.23, 0.45, 0.05, 0, 0, 0, 0.1, -0.08],
    [1.17, -0.215, -0.06, 0.24, 0.08, 0, -0.1, 1, 0, 0.02, 0],
    [1.25, -0.2, -0.085, 0.235, 0, 0, -0.12, 1, 0, 0, 0],
  ],
};
/** The left hand of a reload. s, then m: from the cylinder, or (`belt`) from the chest. */
const LOADING: { t: number; at: number[]; fingers: number[]; back: number[]; belt?: boolean }[] = [
  { t: 0, at: DUEL_HAND.at, fingers: DUEL_HAND.fingers, back: DUEL_HAND.back, belt: true },
  { t: 0.15, at: [0.045, 0.005, 0], fingers: [-0.35, 0.6, 0.72], back: [0.9, 0.42, 0.1] }, // opens it
  { t: 0.3, at: [0.05, 0.03, 0.02], fingers: [-0.35, 0.7, 0.62], back: [0.9, 0.42, 0.1] }, // the empty ones fall
  { t: 0.47, at: [0.15, -0.24, 0.2], fingers: [-0.55, -0.75, 0.35], back: [0.45, 0.1, 0.89], belt: true }, // a handful from the belt
  { t: 0.62, at: [0.035, 0.03, 0.01], fingers: [-0.75, 0.1, 0.65], back: [0.6, 0.6, 0.5] },
  { t: 0.7, at: [0.018, 0.012, 0], fingers: [-0.75, 0, 0.65], back: [0.6, 0.6, 0.5] }, // in they go
  { t: 0.77, at: [0.03, 0.05, 0], fingers: [-0.6, 0.45, 0.65], back: [0.8, 0.5, 0.2] },
  { t: 0.84, at: [0.03, -0.07, 0.03], fingers: [-0.5, -0.4, 0.75], back: [0.85, 0.3, 0.4] }, // and it whirls
  { t: 1.02, at: [0.27, -0.06, 0.19], fingers: [-0.3, 0.3, 0.9], back: [0.75, 0.65, 0], belt: true },
  { t: 1.25, at: [0.27, -0.12, 0.17], fingers: [-0.2, -0.1, 0.95], back: [0.85, 0.5, 0.1], belt: true },
];

const V = THREE.Vector3, Q = THREE.Quaternion, { clamp, smoothstep, lerp } = THREE.MathUtils;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A hand, by its palm: where its fingers go, and its back. */
function facing(fingers: number[], back: number[], out = new Q()): THREE.Quaternion {
  const x = new V(...fingers).normalize(), y = new V(...back);
  y.addScaledVector(x, -x.dot(y)).normalize();
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new V().crossVectors(x, y)));
}
interface Beat { t: number; at: THREE.Vector3; v: THREE.Vector3; turn: THREE.Quaternion }
const BEATS: Beat[] = [FAN.ready, FAN.touch, FAN.past, FAN.over, FAN.back].map(({ t, at, v, fingers, back }) => ({ t, at: new V(...at), v: new V(...v), turn: facing(fingers, back) }));
const LOAD = LOADING.map(({ t, at, fingers, back, belt }) => ({ t, at: new V(...at), turn: facing(fingers, back), belt: !!belt }));
const DUEL_AT = new V(...DUEL_HAND.at), DUEL_TURN = facing(DUEL_HAND.fingers, DUEL_HAND.back);

/** Through every key, never beyond: it stops where the keys stop. */
function follow(track: Track, t: number, out: Float32Array): void {
  let k = 0;
  while (k < track.length - 2 && track[k + 1][0] <= t) k++;
  const a = track[k], b = track[k + 1], span = b[0] - a[0], s = clamp((t - a[0]) / span, 0, 1), s2 = s * s, s3 = s2 * s;
  const before = track[k - 1], after = track[k + 2];
  for (let i = 1; i <= WIDTH; i++) {
    const rise = (b[i] - a[i]) / span, come = before ? slope((a[i] - before[i]) / (a[0] - before[0]), rise) : 0, go = after ? slope(rise, (after[i] - b[i]) / (after[0] - b[0])) : 0;
    out[i - 1] = (2 * s3 - 3 * s2 + 1) * a[i] + (s3 - 2 * s2 + s) * span * come + (3 * s2 - 2 * s3) * b[i] + (s3 - s2) * span * go;
  }
}
const slope = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

/** What fades of the movement before, when another one starts from elsewhere. */
class Leftover {
  readonly at = new V();
  readonly turn = new Q();
  private readonly shown = new V();
  private readonly shownTurn = new Q();
  private known = false;

  /** `cut`: the wanted pose just changed for another. `keep`: share left since the last image. */
  apply(at: THREE.Vector3, turn: THREE.Quaternion, cut: boolean, keep: number): void {
    if (cut && this.known) {
      this.at.copy(this.shown).sub(at);
      this.turn.copy(turn).invert().premultiply(this.shownTurn);
    } else {
      this.at.multiplyScalar(keep);
      this.turn.slerp(NONE, 1 - keep);
    }
    this.shown.copy(at.add(this.at));
    this.shownTurn.copy(turn.premultiply(this.turn));
    this.known = true;
  }
  forget(): void { this.known = false; this.at.set(0, 0, 0); this.turn.identity(); }
}
const NONE = new Q();

/** What the pose has to know of this image. */
export interface Aiming {
  heading: number; // rad, of his legs
  yaw: number; // rad, of the gun
  pitch: number; // rad, up
  /** s since the last step of the physics. */
  ahead: number;
  /** m/s */
  speed: number;
  /** His hands are his: neither in a ball, nor under the cloth. */
  free: boolean;
  /** The button is down: more is coming. */
  eager: boolean;
}

/**
 * Adds the gun to the pose of the walk: chest, head and both arms. The legs are left to the walk. The time comes from the
 * rules of the gun: whatever the rate of the screen, the palm is on the hammer when the shot leaves.
 */
export class GunPose {
  /** Share of the arms taken from the walk, 0..1. */
  right = 0;
  left = 0;
  /** m between the palm and the hammer, for the tests. */
  gap = 1;
  /** m that the arms lacked: 0 when both hands are where they should be. */
  short = 0;

  private body = 0;
  private fanning = 0;
  private loading = 0;
  private act = '';
  private leftAct = '';
  private untilThen = 0;
  private out = false;
  private spun = 0;
  private drum = 0;
  private rounds: number = GUN.rounds;
  private readonly was = { right: new Leftover(), left: new Leftover() };
  private readonly key = new Float32Array(WIDTH);
  private readonly frame = new THREE.Matrix4();
  private readonly inverse = new THREE.Matrix4();
  private readonly chest = new THREE.Matrix4();
  private readonly chestTurn = new Q();
  private readonly at = new V();
  private readonly turn = new Q();
  private readonly hammer = new V();
  private readonly drumAt = new V();
  private readonly home = new V();
  private readonly homeTurn = new Q();
  private readonly palm = new V();
  private readonly palmTurn = new Q();
  private readonly wrist = new V();
  private readonly wristTurn = new Q();
  private readonly spareAt = new V();
  private readonly spareTurn = new Q();
  private readonly level = new Q();
  private readonly matrix = new THREE.Matrix4();
  private readonly ik = { aim: new V(), pole: new V(), elbow: new V(), u: new V(), v: new V(), y: new V(), z: new V(), basis: new THREE.Matrix4(), arm: new Q(), fore: new Q(), hand: new Q(), twist: new Q() };

  constructor(private readonly figure: Figure, private readonly weapon: WeaponModel, private readonly animator: Animator) {}

  /** Before the walk is drawn: what the legs have to know. */
  brace({ since, out, state }: Revolver, { free, speed }: Aiming, dt: number): void {
    const { guard } = this.animator, armed = free && out && state !== 'holstering';
    guard.stance += ((armed ? 1 - smoothstep(speed, 0.1, 0.8) : 0) - guard.stance) * (1 - Math.exp(-(armed ? 22 : 7) * dt));
    guard.crouch = armed ? DUEL.crouch.shot * Math.exp(-since / DUEL.crouch.fall) : 0;
    guard.busy = out;
  }

  /** After it. */
  apply(gun: Revolver, aiming: Aiming, dt: number): void {
    const { weapon, key, was } = this, { free, ahead } = aiming, { state } = gun;
    if (gun.inHand !== this.out) {
      this.out = gun.inHand;
      weapon.put(this.out);
      this.spun = 0;
    }
    const drawing = state === 'drawing' && !gun.warm, stowing = state === 'holstering', busy = free && gun.out;
    // The hand goes to the grip in a few images; it comes back without haste.
    const pull = !busy ? 0 : drawing ? Math.max(this.right, smoothstep(gun.age + ahead, 0, GUN.grab)) : 1;
    this.right += (pull - this.right) * (drawing ? 1 : 1 - Math.exp(-(busy ? 30 : free ? 9 : 26) * dt));
    this.body += ((busy ? (stowing ? 0.35 : 1) : 0) - this.body) * (1 - Math.exp(-(busy && !stowing ? 26 : 7) * dt));
    if (!busy && this.right < 0.004 && this.left < 0.004 && this.body < 0.004) {
      this.right = this.left = this.body = this.fanning = 0;
      was.right.forget();
      was.left.forget();
      this.act = this.leftAct = '';
      return;
    }

    const age = gun.age + ahead, since = gun.since + ahead, next = Math.max(0, gun.next - ahead);
    const working = state === 'fanning' || (gun.engaged && gun.fanned) || (aiming.eager && since < 0.4 && !drawing);
    this.fanning += (Number(working && busy) - this.fanning) * (1 - Math.exp(-(working ? 28 : 6) * dt));

    this.bend(gun, aiming, age, since, dt);
    this.settle(aiming.yaw);
    const cut = this.gunAt(gun, aiming, age, since, next), fade = Math.exp(-dt / DUEL.settle);
    was.right.apply(this.at, this.turn, cut, drawing ? 0 : fade);

    // The right hand holds the gun, wherever that is.
    this.matrix.compose(this.at, this.turn, ONE).multiply(weapon.hand).decompose(this.wrist, this.wristTurn, this.spareAt);
    this.short = this.reach('R', this.right);
    if (this.out) {
      const spin = key[SPIN] * Math.PI * 2;
      if (spin !== this.spun) weapon.settle(this.spun = spin);
      const whirl = Math.abs(key[SPIN] - Math.round(key[SPIN])) > 0.03;
      weapon.grip(!whirl);
    }
    this.barrel(gun, age, since, next);
    this.leftHand(gun, aiming, age, since, next, dt, fade);
  }

  /** Chest and head to the target; the shock of each shot goes through them. */
  private bend(gun: Revolver, { yaw, heading, pitch }: Aiming, age: number, since: number, dt: number): void {
    const { bones } = this.figure, { twist, recoil } = DUEL, { key, body } = this;
    if (gun.state === 'holstering') follow(TRACKS[gun.flourish], age, key);
    else if (gun.state === 'reloading') {
      const t = (age * GUN.reload) / gun.length;
      follow(TRACKS.reload, t, key);
      if (gun.proud) { // his chin up, and one more turn around the finger
        key[SPIN] *= 2;
        key[NOD] -= 0.42 * swell(t, 0.05, 0.3, 0.95, 1.25);
        key[Y] += 0.03 * swell(t, 0.86, 1, 1.05, 1.22);
      }
    }
    else key.fill(0);
    const kick = shock(since), off = wrap(yaw - heading), turned = clamp(off, -twist.most, twist.most);
    this.loading += (Number(gun.state === 'reloading' && (age * GUN.reload) / gun.length < 0.85) - this.loading) * (1 - Math.exp(-14 * dt));
    const blade = lerp(DUEL.aim.blade, DUEL.fan.blade, Math.max(this.fanning, 0.85 * this.loading)) - (gun.state === 'drawing' ? 0.22 * Math.exp(-((age - 0.045) ** 2) / 0.0016) : 0);
    // The left shoulder goes with the hand; the right one takes the shock.
    const total = turned + blade - 0.075 * kick * (1 + this.fanning) + 0.09 * this.fanning * Math.exp(-(((since - 0.02) / 0.05) ** 2));
    const { hips, spine, chest, head } = bones;
    hips.rotation.y += (total * twist.hips - 0.6 * hips.rotation.y) * body;
    spine.rotation.y += (total * twist.spine - 0.6 * spine.rotation.y) * body;
    chest.rotation.y += (total * twist.chest - 0.7 * chest.rotation.y) * body;
    spine.rotation.x += body * (0.05 + 0.04 * this.fanning - 0.12 * pitch);
    chest.rotation.x += body * (0.03 - 0.16 * pitch - recoil.back * 2.4 * kick);
    chest.rotation.z += body * (-0.035 * this.fanning + 0.05 * kick * (gun.rounds % 2 ? 1 : -1));
    // His eyes stay on it, whatever the shoulders do.
    const face = clamp(off - total, -1.15, 1.15) + key[TURN];
    head.rotation.y += body * (face - head.rotation.y);
    head.rotation.x += body * (-0.45 * pitch - 0.1 * kick - 0.35 * (spine.rotation.x + chest.rotation.x)) + Math.max(body, this.right) * key[NOD];
    head.rotation.z += body * (0.05 * this.fanning - 0.03 * kick);
  }

  /** The axes of the aim, at the joint of the chest. */
  private settle(yaw: number): void {
    const { figure: { bones: { chest } }, frame, inverse } = this;
    chest.updateWorldMatrix(true, false);
    this.at.setFromMatrixPosition(chest.matrixWorld);
    frame.makeRotationY(yaw).setPosition(this.at);
    // From these axes to those of the chest, where the arms hang.
    this.chest.copy(chest.matrixWorld).invert().multiply(frame);
    this.chestTurn.setFromRotationMatrix(this.chest);
    inverse.copy(frame).invert();
  }

  /** Where the gun is. True when it starts another movement. */
  private gunAt(gun: Revolver, { pitch }: Aiming, age: number, since: number, next: number): boolean {
    const { at, turn, key, home, homeTurn, weapon, figure } = this, { state } = gun, { aim, fan, recoil } = DUEL;
    this.matrix.multiplyMatrices(this.inverse, figure.bones.hips.matrixWorld).multiply(weapon.hung).decompose(home, homeTurn, this.spareAt);
    let hanging = 0, late = 0, lift = 0, rise = 0;
    const tracked = state === 'holstering' || state === 'reloading';
    if (tracked) {
      at.set(key[X], key[Y], key[Z]);
      turn.setFromEuler(EULER.set(-key[PITCH], key[YAW], key[ROLL], 'YXZ'));
      // The barrel points into the leather first, above its mouth, then it slides in.
      hanging = smoothstep(key[HOME], 0, SLIDE.from);
      late = smoothstep(key[HOME], 0, SLIDE.from * 0.9);
      home.addScaledVector(this.spareAt.set(0, 0, 1).applyQuaternion(homeTurn), -SLIDE.deep * (1 - smoothstep(key[HOME], SLIDE.from, 1)));
    } else {
      const f = this.fanning;
      at.set(lerp(aim.at[0], fan.at[0], f), lerp(aim.at[1], fan.at[1], f), lerp(aim.at[2], fan.at[2], f));
      if (state === 'drawing' && !gun.warm) {
        // Straight out of the leather first, then to the front, a little too high, and down on the target.
        const t = clamp((age - GUN.grab) / (GUN.first - GUN.grab), 0, 1);
        hanging = 1 - smoothstep(t, 0.1, 0.95);
        late = 1 - smoothstep(t, 0.24, 0.98);
        lift = 0.012 * Math.exp(-(((age - 0.16) / 0.03) ** 2));
        rise = Math.max(1e-6, (1 - t) ** 3);
      }
      at.y += 0.1 * Math.sin(pitch) + lift;
      at.z -= 0.03 * Math.abs(Math.sin(pitch));
      // Kept for the left hand: the hammer before the shock.
      turn.setFromEuler(EULER.set(-pitch, 0, lerp(aim.roll, fan.roll, f), 'YXZ'));
    }
    if (hanging > 0 || late > 0) {
      const high = lerp(at.y, home.y, rise);
      at.lerp(home, hanging);
      if (rise) at.y = high;
      turn.slerp(homeTurn, late);
    }
    this.hammer.copy(weapon.points.hammer).applyQuaternion(turn).add(at);
    this.drumAt.copy(weapon.points.cylinder).applyQuaternion(turn).add(at);
    if (!tracked) {
      const force = (gun.fanned ? recoil.fanned : recoil.single) * shock(since) * (state === 'drawing' ? 0 : 1);
      // Around the wrist: the muzzle jumps, the elbow gives way.
      turn.multiply(this.spareTurn.setFromAxisAngle(SIDE, -force));
      at.z -= recoil.back * force * 2.2;
      at.y += 0.02 * force;
    }
    const act = tracked ? state + gun.flourish : state === 'drawing' ? `${state}${gun.warm}` : 'aim', cut = act !== this.act;
    this.act = act;
    return cut && next >= 0;
  }

  /** The hammer rises under the hand, the cylinder turns with it, and it falls with the shot. */
  private barrel(gun: Revolver, age: number, since: number, next: number): void {
    const { weapon } = this;
    if (gun.rounds !== this.rounds) {
      this.drum += Math.max(0, this.rounds - gun.rounds);
      this.rounds = gun.rounds;
    }
    let cocked = 0, turned = this.drum;
    if (gun.engaged && next < 0.03 && gun.state !== 'drawing') {
      cocked = 1 - next / 0.03;
      turned += cocked;
    } else if (gun.state === 'drawing' && next < 0.05) { cocked = 1 - next / 0.05; turned += cocked; }
    if (gun.state === 'reloading') {
      const t = (age * GUN.reload) / gun.length;
      turned += 2 * smoothstep(t, 0.17, 0.34) + 1 * smoothstep(t, 0.62, 0.7);
      if (t > 0.78) turned += 9 * (1 - Math.exp(-(t - 0.78) / 0.14));
      cocked = 0.5 * swell(t, 0.1, 0.16, 0.8, 0.9);
    } else if (since < 0.02) cocked = 0;
    weapon.turn(turned);
    weapon.lift(cocked);
  }

  private leftHand(gun: Revolver, aiming: Aiming, age: number, since: number, next: number, dt: number, fade: number): void {
    const { palm, palmTurn, weapon, figure } = this, { state } = gun, { pitch, speed, free } = aiming, busy = free && gun.out;
    const working = this.fanning > 0.5 && state !== 'reloading' && state !== 'holstering' && state !== 'drawing';
    let act = 'duel', wanted = 0;
    this.level.setFromEuler(EULER.set(-pitch, 0, 0, 'YXZ'));
    if (state === 'reloading') {
      const t = (age * GUN.reload) / gun.length;
      let k = 0;
      while (k < LOAD.length - 2 && LOAD[k + 1].t <= t) k++;
      const a = LOAD[k], b = LOAD[k + 1], s = smoothstep(t, a.t, b.t);
      palm.copy(a.at); if (!a.belt) palm.add(this.drumAt);
      this.spareAt.copy(b.at); if (!b.belt) this.spareAt.add(this.drumAt);
      palm.lerp(this.spareAt, s);
      palm.z += 0.035 * Math.sin(Math.PI * s) * Number(a.belt !== b.belt);
      palmTurn.slerpQuaternions(a.turn, b.turn, s);
      act = 'load';
      wanted = 1;
    } else if (working || (gun.fanned && since < 0.35 && state !== 'holstering' && state !== 'drawing')) {
      this.beat(gun.engaged && gun.fanned ? -next : since);
      palm.applyQuaternion(this.level).add(this.hammer);
      palmTurn.premultiply(this.level);
      act = 'fan';
      wanted = 1;
    } else {
      palm.copy(DUEL_AT);
      palmTurn.copy(DUEL_TURN);
      if (state === 'drawing' || since < 0.12) palm.x += 0.03;
      // On the move this arm belongs to the walk again.
      wanted = state === 'holstering' ? 0 : 1 - 0.8 * smoothstep(speed, 0.5, 2.5);
    }
    this.left += ((busy ? wanted : 0) - this.left) * (1 - Math.exp(-(wanted === 1 && busy ? 34 : free ? 8 : 26) * dt));
    const cut = act !== this.leftAct;
    this.leftAct = act;
    // On its way to the hammer, nothing may be left of what it did before.
    const sure = gun.engaged && gun.fanned && this.untilThen > next ? (next / this.untilThen) ** 1.4 : fade;
    this.untilThen = gun.engaged ? next : 0;
    if (sure < 0.5 && act === 'fan' && next < 0.02) this.left = Math.max(this.left, 1 - next / 0.02);
    this.was.left.apply(palm, palmTurn, cut, Math.min(sure, fade));
    if (this.left < 0.004) return;
    this.wristTurn.copy(palmTurn);
    this.wrist.copy(PALM).applyQuaternion(palmTurn).negate().add(palm);
    this.short = Math.max(this.short, this.reach('L', this.left));
    figure.bones.hand_L.updateWorldMatrix(true, false);
    weapon.gun.updateWorldMatrix(true, false);
    this.gap = this.spareAt.copy(PALM).applyMatrix4(figure.bones.hand_L.matrixWorld).distanceTo(this.at.copy(weapon.points.hammer).applyMatrix4(weapon.gun.matrixWorld));
  }

  /** The hand around the hammer, `t` s from the shot. */
  private beat(t: number): void {
    let k = 0;
    while (k < BEATS.length - 2 && BEATS[k + 1].t <= t) k++;
    const a = BEATS[k], b = BEATS[k + 1], span = b.t - a.t, s = clamp((t - a.t) / span, 0, 1), s2 = s * s, s3 = s2 * s;
    this.palm.copy(a.at).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(a.v, (s3 - 2 * s2 + s) * span).addScaledVector(b.at, 3 * s2 - 2 * s3).addScaledVector(b.v, (s3 - s2) * span);
    // It speeds up to the hammer, and slows down after it.
    this.palmTurn.slerpQuaternions(a.turn, b.turn, k === 0 ? s2 : k === 1 ? 1 - (1 - s) ** 2 : s2 * (3 - 2 * s));
  }

  /** One arm, its hand where `wrist` and `wristTurn` say. Gives the m it lacks. */
  private reach(side: 'L' | 'R', share: number): number {
    const { figure: { bones, rest }, ik } = this, { aim, pole, elbow, u, v, y, z, basis } = ik, { upper, fore } = ARM, left = side === 'L';
    const names = left ? NAMES.L : NAMES.R, shoulder = rest[names[0]];
    aim.copy(this.wrist).applyMatrix4(this.chest).sub(shoulder);
    ik.hand.multiplyQuaternions(this.chestTurn, this.wristTurn);
    const wanted = aim.length(), d = clamp(wanted, 0.07, upper + fore - 0.004);
    aim.divideScalar(wanted || 1);
    pole.copy(POLE[side]).addScaledVector(aim, -POLE[side].dot(aim)).normalize();
    const c = clamp((upper ** 2 + d ** 2 - fore ** 2) / (2 * upper * d), -1, 1);
    elbow.copy(aim).multiplyScalar(c * upper).addScaledVector(pole, Math.sqrt(1 - c * c) * upper);
    u.copy(elbow).divideScalar(upper);
    v.copy(aim).multiplyScalar(d).sub(elbow).divideScalar(fore);
    const bend = Math.acos(clamp(u.dot(v), -1, 1));
    if (left) y.crossVectors(v, u); else y.crossVectors(u, v);
    y.normalize();
    if (!left) u.negate();
    ik.arm.setFromRotationMatrix(basis.makeBasis(u, y, z.crossVectors(u, y)));
    ik.fore.setFromAxisAngle(UP, left ? -bend : bend);
    // The forearm turns with the hand, as far as it can: a wrist does not.
    ik.twist.multiplyQuaternions(ik.arm, ik.fore).invert().multiply(ik.hand);
    const roll = 2 * Math.atan2(ik.twist.x, ik.twist.w);
    ik.fore.multiply(ik.twist.setFromAxisAngle(SIDE, 0.8 * wrap(roll)));
    ik.hand.premultiply(ik.twist.multiplyQuaternions(ik.arm, ik.fore).invert());
    const [arm, forearm, hand] = names;
    bones[arm].quaternion.slerp(ik.arm, share);
    bones[forearm].quaternion.slerp(ik.fore, share);
    bones[hand].quaternion.slerp(ik.hand, share);
    return Math.max(0, wanted - d);
  }

  /** Where the shot leaves, in the world. */
  muzzle(out: THREE.Vector3): THREE.Vector3 { return this.point('muzzle', out); }
  point(name: 'muzzle' | 'hammer' | 'cylinder' | 'grip', out: THREE.Vector3): THREE.Vector3 {
    const { gun, points } = this.weapon;
    gun.updateWorldMatrix(true, false);
    return out.copy(points[name]).applyMatrix4(gun.matrixWorld);
  }

  /** At his hip, at once, and nothing left of the pose. */
  forget(): void {
    this.right = this.left = this.body = this.fanning = 0;
    this.was.right.forget();
    this.was.left.forget();
    this.act = this.leftAct = '';
    const { guard } = this.animator;
    guard.stance = guard.crouch = 0;
    guard.busy = false;
    if (this.out) { this.out = false; this.weapon.put(false); }
  }
}
const NAMES: Record<'L' | 'R', [BoneName, BoneName, BoneName]> = { L: ['arm_L', 'forearm_L', 'hand_L'], R: ['arm_R', 'forearm_R', 'hand_R'] };
const UP = new V(0, 1, 0), SIDE = new V(1, 0, 0), ONE = new V(1, 1, 1), EULER = new THREE.Euler();
/** 0..1: how much of a shot is still in his arm. */
const shock = (since: number) => (1 - Math.exp(-since / DUEL.recoil.rise)) * Math.exp(-since / DUEL.recoil.fall) * 1.45;
const swell = (t: number, from: number, full: number, until: number, gone: number) => smoothstep(t, from, full) * (1 - smoothstep(t, until, gone));
