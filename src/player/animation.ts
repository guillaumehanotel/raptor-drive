import * as THREE from 'three';
import type { BoneName, Figure } from './figure';
import type { PlayerState } from './states';

/** What happens to him, told by the simulation. Everything else is deduced here. */
export interface Motion {
  state: PlayerState;
  speed: number; // m/s on the ground plan, really covered
  up: number; // m/s
  grounded: boolean;
  turning: number; // rad/s
  /** Acceleration in his own axes, m/s². */
  ahead: number;
  left: number;
  /** Rise of the ground, per m forward and per m to his left. */
  slope: number;
  bank: number;
  sprinting: boolean;
  sliding: boolean;
  about: boolean; // a half turn on one foot
  air: number; // s off the ground
  impact: number; // m/s of the last landing
  sinceLanding: number; // s
  /** Angle of the path and roll of the flight, rad. */
  path: number;
  roll: number;
  /** Way through a door, 0..1. */
  crossing: number;
  /** Held by a ledge, not by a rope. */
  climbing?: boolean;
  /** What the eyes look for, rad from where he faces: to his left, and up. */
  lookSide: number;
  lookUp: number;
  /** Direction of his vehicle, rad from where he faces, or null when he drives it or lost it from sight. */
  vehicle: number | null;
  wind: number; // m/s, felt
  /** Where he goes, rad from where he faces, to his left: he may walk sideways or backwards. */
  drift: number;
}

/** What the gun asks of the rest of the body. */
export interface Guard {
  /** 0..1: feet apart, one ahead, knees soft. */
  stance: number;
  /** m, deeper for a moment. */
  crouch: number;
  /** His hands are taken: no gesture of his own. */
  busy: boolean;
  /** 0..1: arms around a crate, or flat against one. */
  carry?: number;
  /** 0..1: what he carries is small, his hands meet around it. Forgotten once his arms are empty. */
  small?: number;
  push?: number;
  /** 0..1: no water left. At 1 he lies folded on the ground. */
  wilt?: number;
  /** 0..1: seated on a chair, his feet off the ground. */
  sit?: number;
}

/** Everything that gives him his way of moving. */
export const STYLE = {
  stride: { least: 0.45, more: 0.25 }, // m for two steps at rest, then per m/s
  duty: { walk: 0.6, run: 0.33, sprint: 0.24 }, // share of the cycle a foot stays down
  lift: { walk: 0.07, run: 0.17, sprint: 0.24 }, // m
  bob: 0.028, crouch: 0.17, // m
  lean: { speed: 0.032, push: 0.013, turn: 0.034 }, // rad per m/s, per m/s², per m/s²
  idle: { first: 5, least: 6, more: 9 }, // s
};

// The channels of a pose. Arms and feet: the left side, the right one is its mirror.
const [HY, HYAW, HROLL, RX, RZ, SX, SY, SZ, CX, CY, CZ, NX, NY, NZ, ALX, ALY, ALZ, EL, WL, ARX, ARY, ARZ, ER, WR, FLX, FLY, FLZ, FLP, FRX, FRY, FRZ, FRP, BROW, TX, TZ, HAT, COUNT] = Array.from({ length: 37 }, (_, i) => i);
type Pose = Float32Array;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const PI = Math.PI;
/** 0 → 1 → 0 along a gesture. */
const swell = (t: number, inside: number, outside: number) => smoothstep(t, 0, inside) * (1 - smoothstep(t, 1 - outside, 1));

const arms = (p: Pose, x: number, z: number, flex: number, y = 0) => { p[ALX] = p[ARX] = x; p[ALZ] = p[ARZ] = z; p[EL] = p[ER] = flex; p[ALY] = p[ARY] = y; };

interface Gesture { time: number; pose(t: number, p: Pose, motion: Motion): void }
const toward = (from: number, to: number, k: number) => from + (to - from) * k;
const arm = (p: Pose, right: boolean, k: number, x: number, z: number, flex: number, y = 0) => {
  const at = right ? ARX : ALX;
  p[at] = toward(p[at], x, k); p[at + 1] = toward(p[at + 1], y, k); p[at + 2] = toward(p[at + 2], z, k); p[at + 3] = toward(p[at + 3], flex, k);
};

/** What he does when nothing is asked of him. Short, rare, and dropped at the first step. */
const GESTURES: Gesture[] = [
  { time: 2.6, pose(t, p) { // sets his hat straight
    const k = swell(t, 0.22, 0.25), wiggle = Math.sin(t * 26) * smoothstep(t, 0.3, 0.4) * (1 - smoothstep(t, 0.62, 0.7));
    arm(p, true, k, -0.9, 0.55, 1.15, 0.2);
    p[NZ] += k * 0.12; p[NX] += k * 0.1; p[HAT] += wiggle * 0.1; p[CZ] -= k * 0.05;
  } },
  { time: 4.4, pose(t, p) { // looks around
    const k = swell(t, 0.12, 0.15), side = Math.sin(smoothstep(t, 0.05, 0.95) * 2 * PI);
    p[NY] += k * 0.85 * side; p[CY] += k * 0.3 * side; p[NX] -= k * 0.06; p[BROW] += k * 0.4;
  } },
  { time: 2.8, pose(t, p) { // beats the dust out of the poncho
    const k = swell(t, 0.18, 0.2), beat = Math.sin(t * 34);
    arm(p, true, k, -0.75 + 0.35 * beat, -1.15, 1.25, 0.5); arm(p, false, k, -0.75 - 0.35 * beat, -1.15, 1.25, 0.5);
    p[NX] += k * 0.42; p[SX] += k * 0.1;
  } },
  { time: 3.8, pose(t, p) { // a spine that itches
    const k = swell(t, 0.16, 0.16), pluck = smoothstep(t, 0.58, 0.63) * (1 - smoothstep(t, 0.68, 0.78));
    arm(p, false, k, -1.35, -0.95, 1.2); arm(p, true, k * smoothstep(t, 0.25, 0.42), -1.2, -0.9, 1.5 - 0.5 * pluck, 0.75);
    p[NX] += k * 0.3; p[NY] += k * 0.42; p[NZ] += k * 0.12; p[BROW] += pluck * 1.4 - k * 0.3; p[NX] -= pluck * 0.35;
  } },
  { time: 3.2, pose(t, p, { vehicle }) { // checks on his vehicle
    const k = swell(t, 0.2, 0.22), side = clamp(vehicle ?? 0.8, -1.5, 1.5);
    p[NY] += k * 0.62 * side; p[CY] += k * 0.28 * side; p[SY] += k * 0.12 * side;
    p[NX] += k * 0.12 * Math.sin(t * 16) * smoothstep(t, 0.4, 0.5) * (1 - smoothstep(t, 0.65, 0.75));
  } },
  { time: 3.4, pose(t, p) { // stretches
    const k = swell(t, 0.35, 0.22);
    arm(p, true, k, -0.15, 1.2, 0.15); arm(p, false, k, -0.15, 1.2, 0.15);
    p[HY] += k * 0.015; p[SX] -= k * 0.14; p[CX] -= k * 0.14; p[NX] -= k * 0.28; p[BROW] += k * 0.6; p[CZ] += k * 0.1 * Math.sin(t * 9);
  } },
  { time: 3.8, pose(t, p) { // the sun in his eyes
    const k = swell(t, 0.16, 0.18);
    arm(p, true, k, -1.75, -0.75, 1.75, 0.35);
    p[NY] += k * 0.35 * Math.sin(t * 7); p[NX] -= k * 0.1; p[BROW] -= k * 0.7; p[SX] += k * 0.06;
  } },
  { time: 4.6, pose(t, p) { // plays the cactus
    const k = swell(t, 0.12, 0.08);
    saguaro(SCRATCH, 1);
    for (let i = 0; i < COUNT; i++) p[i] = toward(p[i], SCRATCH[i], k);
  } },
];
const SCRATCH: Pose = new Float32Array(COUNT);

function saguaro(p: Pose, still: number): void {
  p.fill(0);
  p[ALX] = p[ARX] = -PI / 2; p[ALZ] = 0.05; p[ARZ] = -0.2; p[EL] = 1.5; p[ER] = 1.42;
  p[FLX] = p[FRX] = -0.045;
  p[BROW] = 0.25 * still;
}

/** Two damped springs per axis would be more; one is enough for a hat. */
class Spring {
  at = 0;
  private rate = 0;
  constructor(private readonly hz: number, private readonly damping: number) {}
  follow(to: number, dt: number): number {
    const w = 2 * PI * this.hz;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.rate += (w * w * (to - this.at) - 2 * this.damping * w * this.rate) * h;
      this.at += this.rate * h;
    }
    return this.at;
  }
  kick(rate: number): void { this.rate += rate; }
}

const LAYERS = ['stand', 'move', 'air', 'thrown', 'slide', 'glide', 'ball', 'rooted', 'seat', 'hang', 'climb'] as const;
type Layer = typeof LAYERS[number];
const PACES: Record<Layer, number> = { stand: 14, move: 14, air: 16, thrown: 14, slide: 10, glide: 11, ball: 16, rooted: 9, seat: 18, hang: 14, climb: 22 }; // 1/s

/**
 * The walk is not a film played faster: each foot goes down, holds the ground while the body passes over it, pushes, and comes
 * back through the air. The length of the step comes from the speed, so that a foot on the ground does not slide.
 */
export class Animator {
  /** A foot touches the ground: 1 = left, -1 = right. */
  onStep: (side: 1 | -1) => void = () => {};
  /** Drops what he was doing. */
  gesture = -1;
  readonly guard: Guard = { stance: 0, crouch: 0, busy: false };

  private readonly pose: Pose = new Float32Array(COUNT);
  private readonly part: Pose = new Float32Array(COUNT);
  private readonly weights = Object.fromEntries(LAYERS.map((name) => [name, 0])) as Record<Layer, number>;
  private phase = 0;
  private pace = 0; // m/s, eased
  private clock = 0;
  private quiet = 0; // s without anything asked
  private next = STYLE.idle.first;
  private played = 0; // s into the gesture
  private shown = 0; // its weight
  private last = -1;
  private readonly hat = new Spring(3.2, 0.32);
  private readonly hatSide = new Spring(2.9, 0.32);
  private readonly hatUp = new Spring(3.6, 0.5);
  private readonly front = new Spring(2.2, 0.45);
  private readonly back = new Spring(1.9, 0.4);
  private readonly swing = new Spring(2, 0.4);
  private readonly moustache = new Spring(5, 0.25);
  private readonly drag = new Spring(2.6, 0.5); // the arms arrive after the body
  private readonly euler = new THREE.Euler();

  constructor(private readonly figure: Figure) {}

  /** At once in a pose: he appears. */
  begin(layer: Layer = 'stand'): void {
    for (const name of LAYERS) this.weights[name] = name === layer ? 1 : 0;
    this.quiet = this.played = this.shown = this.pace = 0;
    this.gesture = -1;
    this.next = STYLE.idle.first;
  }

  /** A gun goes off in his hand: the hat, the moustache and the cloth feel it. */
  jerk(force: number): void {
    this.hat.kick(-2.6 * force);
    this.hatUp.kick(0.42 * force);
    this.moustache.kick(-9 * force);
    this.front.kick(-3.4 * force);
    this.back.kick(2.2 * force);
    this.swing.kick((Math.random() - 0.5) * 1.6 * force);
  }

  /** Plays one of his gestures now, if nothing else is asked. */
  play(gesture: number): void { this.gesture = this.last = gesture; this.played = this.shown = 0; }

  update(motion: Motion, dt: number): void {
    const { pose, part, weights } = this;
    this.clock += dt;
    this.pace += (Math.max(motion.speed, motion.grounded ? 0.09 * Math.abs(motion.turning) : 0) - this.pace) * (1 - Math.exp(-13 * dt));
    this.choose(motion, dt);
    let total = 0;
    for (const name of LAYERS) total += weights[name];
    pose.fill(0);
    for (const name of LAYERS) {
      const share = weights[name] / (total || 1);
      if (share < 0.004) continue;
      part.fill(0);
      this[name](part, motion, dt);
      for (let i = 0; i < COUNT; i++) pose[i] += part[i] * share;
    }
    this.land(pose, motion);
    this.burden(pose);
    this.settle(pose);
    this.droop(pose);
    this.look(pose, motion);
    this.write(pose, motion, dt);
  }

  private choose(m: Motion, dt: number): void {
    const { weights } = this, moving = smoothstep(this.pace, 0.12, 0.8);
    const main: Layer = m.state === 'exiting' || m.state === 'entering' ? 'seat' : m.state === 'thrown' ? 'thrown' : m.state === 'gliding' ? 'glide' : m.state === 'ball' ? 'ball' : m.state === 'rooted' ? 'rooted' : m.state === 'held' ? (m.climbing ? 'climb' : 'hang')
      : m.sliding ? 'slide' : !m.grounded && (m.air > 0.09 || m.up > 1) ? 'air' : 'stand';
    for (const name of LAYERS) {
      const wanted = main !== 'stand' ? Number(name === main) : name === 'stand' ? 1 - moving : name === 'move' ? moving : 0;
      weights[name] += (wanted - weights[name]) * (1 - Math.exp(-PACES[main] * dt));
    }
  }

  // The poses. Each writes its own, from nothing.

  private stand(p: Pose, m: Motion, dt: number): void {
    const breath = Math.sin(this.clock * 1.9), shift = Math.sin(this.clock * 0.43);
    arms(p, 0.06 + 0.03 * breath, -1.12 + 0.02 * breath, 0.32, 0.1);
    p[ARZ] += 0.14; // his right hand hangs beside the holster, not over it
    p[HY] = -0.004 + 0.003 * breath;
    p[HROLL] = 0.018 * shift; p[CZ] = -0.022 * shift;
    p[CX] = 0.012 * breath; p[NX] = -0.015 * breath;
    p[FLX] = p[FRX] = 0.012;
    // A duel: feet apart, the left one ahead, the weight low.
    const { stance, crouch } = this.guard;
    p[HY] -= 0.03 * stance + crouch;
    p[FLX] += 0.045 * stance; p[FRX] += 0.045 * stance; p[FLZ] += 0.07 * stance; p[FRZ] -= 0.055 * stance;
    this.idle(p, m, dt);
  }

  private idle(p: Pose, m: Motion, dt: number): void {
    const calm = m.state === 'walking' && m.grounded && this.pace < 0.1 && m.sinceLanding > 1 && !this.guard.busy;
    this.quiet = calm ? this.quiet + dt : 0;
    if (this.gesture < 0 && calm && this.quiet > this.next) {
      do this.gesture = Math.floor(Math.random() * GESTURES.length); while (this.gesture === this.last || (GESTURES[this.gesture] === GESTURES[4] && m.vehicle === null));
      this.last = this.gesture;
      this.played = 0;
    }
    if (this.gesture < 0) return;
    const { time, pose } = GESTURES[this.gesture];
    this.played += dt;
    this.shown += ((calm ? 1 : 0) - this.shown) * (1 - Math.exp(-12 * dt));
    if (this.played >= time || (!calm && this.shown < 0.03)) {
      this.gesture = -1;
      this.shown = 0;
      this.quiet = 0;
      this.next = STYLE.idle.least + STYLE.idle.more * Math.random();
      return;
    }
    DRAFT.set(p);
    pose(this.played / time, DRAFT, m);
    for (let i = 0; i < COUNT; i++) p[i] += (DRAFT[i] - p[i]) * this.shown;
  }

  private move(p: Pose, m: Motion, dt: number): void {
    const v = this.pace, run = smoothstep(v, 2, 4), dash = smoothstep(v, 4.4, 6.8);
    const { stride, duty, lift } = STYLE, length = stride.least + stride.more * v;
    const down = v < 4.2 ? lerp(duty.walk, duty.run, (v / 4.2) ** 2) : lerp(duty.run, duty.sprint, Math.min(1, (v - 4.2) / 2.8));
    const height = lerp(lerp(lift.walk, lift.run, run), lift.sprint, dash) * smoothstep(v, 0.05, 1);
    const before = this.phase;
    this.phase = (this.phase + (v * dt) / length) % 1;
    const wrapped = (offset: number) => (before + offset) % 1 > (this.phase + offset) % 1;
    if (this.weights.move > 0.35 && m.grounded) {
      if (wrapped(0)) this.onStep(1);
      if (wrapped(0.5)) this.onStep(-1);
    }
    // Backwards or sideways, the feet go where he goes, not where he looks.
    const reach = length * down * 0.5, forth = Math.cos(m.drift), aside = Math.sin(m.drift);
    this.foot(p, FLX, 1, this.phase, down, reach, height, run, forth, aside);
    this.foot(p, FRX, -1, (this.phase + 0.5) % 1, down, reach, height, run, forth, aside);
    // Lowest in the middle of a stance when he runs, highest there when he walks.
    const beat = Math.cos((this.phase - down / 2) * 4 * PI);
    p[HY] = STYLE.bob * (lerp(0.45, -1, run) * beat) - 0.018 - 0.026 * run - 0.018 * dash;
    const swing = Math.sin((this.phase - down / 2 + 0.25) * 2 * PI); // 1: the left leg is ahead
    p[HYAW] = -0.1 * swing * (0.6 + 0.4 * run); p[HROLL] = 0.05 * Math.cos((this.phase - down / 2) * 2 * PI);
    p[SY] = 0.07 * swing; p[CY] = (0.13 + 0.12 * run) * swing; p[NY] = -0.1 * swing;
    const eager = Math.max(-0.35, forth);
    p[SX] = 0.03 + (0.1 * run + 0.13 * dash) * eager; p[CX] = 0.03 + (0.05 * run + 0.07 * dash) * eager; p[NX] = -0.05 - (0.12 * run + 0.14 * dash) * eager;
    // Opposite to the legs, elbows more and more bent.
    const wide = 0.32 + 0.38 * run + 0.35 * dash, flex = 0.35 + 0.85 * run + 0.25 * dash, open = -1.12 + 0.14 * run;
    p[ALX] = 0.08 + wide * swing; p[ARX] = 0.08 - wide * swing;
    p[ALZ] = p[ARZ] = open; p[EL] = flex - 0.22 * swing * run; p[ER] = flex + 0.22 * swing * run;
    p[ALY] = p[ARY] = 0.15 + 0.2 * run;
    p[BROW] = -0.5 * dash;
    p[HY] -= 0.6 * this.guard.crouch;
    if (m.about) { p[SX] -= 0.16; p[HY] -= 0.05; p[ALZ] = p[ARZ] = -0.6; }
  }

  private foot(p: Pose, at: number, side: 1 | -1, t: number, down: number, reach: number, height: number, run: number, forth: number, aside: number): void {
    let along: number, toes: number;
    if (t < down) { // on the ground, the body passes over it
      const s = t / down;
      along = reach * (1 - 2 * s);
      // The heel first, then flat, then only the toes.
      toes = -0.32 * (1 - run * 0.6) * (1 - smoothstep(s, 0, 0.22)) + (0.55 + 0.25 * run) * smoothstep(s, 0.62, 1);
      p[at + 1] = 0.06 * smoothstep(s, 0.62, 1);
    } else {
      const s = (t - down) / (1 - down), go = s * s * (3 - 2 * s);
      along = lerp(-reach, reach, go) - 0.05 * run * Math.sin(PI * s) * Math.max(0, forth);
      p[at + 1] = 0.06 * (1 - smoothstep(s, 0, 0.3)) + height * Math.sin(PI * s ** 0.8) * (0.7 + 0.3 * Math.max(0, forth));
      toes = lerp(0.55 + 0.35 * run, -0.32, smoothstep(s, 0.05, 0.8));
    }
    p[at + 2] = along * forth;
    p[at + 3] = toes * (forth > 0 ? forth : 0.45 * forth);
    // The feet do not go through each other.
    p[at] = Math.max(-0.075, -0.02 - 0.02 * run + side * along * aside) + 0.03 * Math.abs(aside);
  }

  private air(p: Pose, m: Motion): void {
    const rise = smoothstep(m.up, -2, 4), fall = smoothstep(-m.up, 2, 14), wave = Math.sin(this.clock * 17) * fall, fast = Math.min(1, m.speed / 6);
    // One knee up, the other leg behind: the leap. Then both feet look for the ground.
    p[FLZ] = lerp(0.07, 0.16, rise) * (0.4 + 0.6 * fast); p[FLY] = lerp(0.05, 0.17, rise); p[FLP] = lerp(-0.1, 0.35, rise);
    p[FRZ] = lerp(0.04, -0.19, rise) * (0.4 + 0.6 * fast); p[FRY] = lerp(0.03, 0.05, rise); p[FRP] = lerp(-0.1, 0.8, rise);
    arms(p, lerp(-0.2, 0.25, rise), lerp(0.15, -0.55, rise) + 0.35 * fall, lerp(0.35, 0.7, rise));
    p[ALZ] += 0.32 * wave; p[ARZ] -= 0.32 * wave;
    p[ALX] -= 0.5 * rise * fast; p[ARX] += 0.35 * rise * fast;
    p[SX] = lerp(0.16, 0.06, rise); p[NX] = lerp(0.22, -0.18, rise);
    p[HY] = 0.015; p[BROW] = 0.5 + 0.7 * fall;
  }

  private thrown(p: Pose, m: Motion): void {
    const t = this.clock * 13;
    arms(p, -0.3, 0.55, 0.4);
    p[ALX] += 0.7 * Math.sin(t); p[ARX] += 0.7 * Math.sin(t + 2.4); p[ALZ] += 0.3 * Math.cos(t); p[ARZ] += 0.3 * Math.cos(t + 2.4);
    p[FLZ] = 0.14 * Math.sin(t * 0.9); p[FRZ] = -0.14 * Math.sin(t * 0.9); p[FLY] = p[FRY] = 0.09; p[FLP] = p[FRP] = 0.3;
    p[NX] = -0.2; p[BROW] = 1.6; p[HY] = 0.01;
    // Carried by the speed: on his back while he goes up, then face to the ground.
    p[TX] = clamp(-m.up * 0.045, -0.35, 0.55) * smoothstep(m.speed, 2, 9);
  }

  private slide(p: Pose): void {
    const wobble = Math.sin(this.clock * 9);
    p[RX] = -0.3; p[SX] = 0.12; p[NX] = 0.12; p[HY] = -0.08;
    p[FLZ] = 0.17; p[FRZ] = 0.07; p[FLY] = 0.03; p[FRY] = 0.01; p[FLP] = -0.25; p[FRP] = -0.15; p[FLX] = p[FRX] = 0.05;
    arms(p, -0.1, -0.25, 0.35);
    p[ALZ] += 0.2 * wobble; p[ARZ] -= 0.2 * wobble; p[RZ] = 0.05 * wobble; p[BROW] = 1;
  }

  private glide(p: Pose, m: Motion): void {
    const kick = Math.sin(this.clock * 5.2);
    // Lying under the cloth, more upright when he brakes.
    p[TX] = clamp(1.02 - 0.85 * (m.path + 0.17), 0.25, 1.5);
    p[TZ] = -0.75 * m.roll;
    arms(p, 0.05, 0.5, 0.12);
    p[ALZ] += 0.22 * m.roll; p[ARZ] -= 0.22 * m.roll;
    p[FLZ] = -0.07 + 0.05 * kick; p[FRZ] = -0.07 - 0.05 * kick; p[FLY] = p[FRY] = 0.02; p[FLP] = p[FRP] = 1.05;
    p[SX] = -0.1; p[CX] = -0.12; p[NX] = -0.55; p[NY] = 0.3 * m.roll; p[BROW] = 0.45;
  }

  private ball(p: Pose): void {
    p[HY] = 0.06; p[SX] = 0.5; p[CX] = 0.5; p[NX] = 0.5;
    p[FLY] = p[FRY] = 0.36; p[FLZ] = p[FRZ] = 0.17; p[FLP] = p[FRP] = 0.5; p[FLX] = p[FRX] = -0.03;
    arms(p, -1.05, -0.85, 1.7, 0.55);
    p[BROW] = -0.6;
  }

  private rooted(p: Pose): void { saguaro(p, 1); }

  /** Both hands on the rope, the body along it, the legs late behind. */
  private hang(p: Pose, m: Motion): void {
    const sway = Math.sin(this.clock * 3.1), late = clamp(-m.ahead * 0.012, -0.25, 0.25);
    p[TX] = clamp(0.75 * m.path, -0.9, 0.9); p[TZ] = clamp(-m.roll, -1.1, 1.1);
    arms(p, -0.35, 1.25, 0.12);
    p[ALX] = -0.7; p[ALZ] = 0.95; p[EL] = 0.6;
    p[FLZ] = 0.06 + late + 0.02 * sway; p[FRZ] = -0.05 + late - 0.02 * sway; p[FLY] = 0.05; p[FRY] = 0.015; p[FLP] = 0.5; p[FRP] = 0.7;
    p[NX] = -0.3 - 0.4 * clamp(m.path, -0.5, 0.8); p[SX] = -0.05; p[BROW] = 0.7;
  }

  /** Over a ledge: the hands push it down, a knee comes up. */
  private climb(p: Pose, m: Motion): void {
    const up = Math.sin(PI * clamp(m.crossing, 0, 1));
    arms(p, -1.25 + 0.9 * m.crossing, 0.35 - 1.1 * m.crossing, 0.5);
    p[SX] = 0.25 + 0.2 * up; p[NX] = -0.3; p[FLY] = 0.2 * up + 0.03; p[FLZ] = 0.16; p[FRY] = 0.06; p[FRZ] = -0.1; p[FRP] = 0.7; p[BROW] = -0.6;
  }

  /** Through a door: feet off the ground, one arm on the frame. */
  private seat(p: Pose, m: Motion): void {
    const up = Math.sin(PI * clamp(m.crossing, 0, 1));
    p[FLY] = 0.1 + 0.12 * up; p[FRY] = 0.05 + 0.16 * up; p[FLZ] = 0.15; p[FRZ] = 0.05; p[FLP] = p[FRP] = 0.15;
    p[SX] = 0.2; p[NX] = -0.1; p[HY] = 0.01;
    arms(p, -0.75, -0.7, 0.7);
    p[ARZ] = 0.1; p[ARX] = -0.3;
  }

  /** The legs take the shock: deeper and longer when he falls from higher. */
  private land(p: Pose, m: Motion): void {
    if (!m.grounded || m.sinceLanding > 0.9 || (m.state !== 'walking')) return;
    const hard = clamp((m.impact - 2) / 14, 0, 1);
    if (!hard) return;
    const time = 0.2 + 0.42 * hard, t = m.sinceLanding / time;
    const k = t >= 1 ? 0 : Math.sin(PI * Math.min(1, t ** 0.45)) * (0.35 + 0.65 * hard) * (1 - 0.45 * Math.min(1, m.speed / 6));
    p[HY] -= STYLE.crouch * k; p[SX] += 0.42 * k; p[CX] += 0.16 * k; p[NX] -= 0.22 * k;
    p[ALZ] += 0.65 * k; p[ARZ] += 0.65 * k; p[ALX] += 0.3 * k; p[ARX] += 0.3 * k; p[BROW] -= k;
  }

  private burden(p: Pose): void {
    const { carry = 0, push = 0 } = this.guard, k = Math.max(carry, push);
    if (k < 0.01) { this.guard.small = 0; return; }
    if (this.guard.small && push <= carry) for (const right of [true, false]) arm(p, right, k, -0.8, -0.2, 0.4, -1.2);
    else for (const right of [true, false]) arm(p, right, k, push > carry ? -1.3 : -0.8, push > carry ? -0.3 : 0.02, push > carry ? 0.3 : 0.55, 0.05);
    p[SX] += 0.3 * push - 0.1 * carry; p[CX] += 0.12 * push; p[NX] -= 0.25 * push;
  }

  private settle(p: Pose): void {
    const { sit: k = 0 } = this.guard;
    if (k < 0.01) return;
    const swing = Math.sin(this.clock * 1.7) * 0.03;
    p[HY] += 0.015 * k; p[SX] -= 0.1 * k; p[CX] += 0.06 * k; p[NX] += 0.04 * k;
    for (const [y, z, side] of [[FLY, FLZ, 1], [FRY, FRZ, -1]] as const) { p[y] += (0.21 + 0.5 * Math.abs(swing)) * k; p[z] += (0.235 + side * swing) * k; }
    arm(p, true, k, -0.62, 0.12, 0.5, 0.05); arm(p, false, k, -0.62, 0.12, 0.5, 0.05);
  }

  private droop(p: Pose): void {
    const { wilt: k = 0 } = this.guard;
    if (k < 0.01) return;
    const slow = Math.sin(this.clock * 1.3), flat = smoothstep(k, 0.75, 1);
    p[SX] += 0.34 * k + 0.5 * flat; p[CX] += 0.26 * k + 0.25 * flat; p[NX] += 0.5 * k + 0.03 * slow * k; p[NZ] += 0.2 * k; p[HAT] += 0.2 * k;
    p[HY] -= 0.05 * k + 0.2 * flat; p[ALX] += 0.2 * k; p[ARX] += 0.2 * k; p[BROW] -= 0.6 * k;
    p[RX] += 0.25 * flat;
  }

  private look(p: Pose, m: Motion): void {
    const free = 1 - 0.7 * this.shown, k = free * (this.weights.stand + 0.6 * this.weights.move + 0.4 * this.weights.air);
    p[NY] += k * clamp(m.lookSide, -0.95, 0.95) * 0.75; p[CY] += k * clamp(m.lookSide, -0.95, 0.95) * 0.16;
    p[NX] -= k * clamp(m.lookUp, -0.5, 0.6) * 0.6;
  }

  private write(p: Pose, m: Motion, dt: number): void {
    const { bones, rest, tilt, measures, sail } = this.figure, { lean } = STYLE, walks = this.weights.stand + this.weights.move;
    // The whole body leans into what it does.
    const turn = clamp(m.turning * Math.max(m.speed, 1.2) * lean.turn, -0.34, 0.34);
    const ahead = clamp(this.pace * lean.speed * 0.6 * Math.cos(m.drift) + m.ahead * lean.push, -0.3, 0.4);
    const pitch = p[RX] + walks * (ahead + 0.22 * clamp(m.slope, -0.8, 0.8)), roll = p[RZ] - walks * (turn + clamp(this.pace * lean.speed * 0.5 * Math.sin(m.drift), -0.12, 0.12));
    bones.root.rotation.set(pitch, 0, roll);
    tilt.rotation.set(p[TX], 0, p[TZ]);
    bones.hips.position.y = rest.hips.y + p[HY] - 0.05 * walks * Math.abs(m.bank);
    bones.hips.rotation.set(0, p[HYAW], p[HROLL]);
    bones.spine.rotation.set(p[SX], p[SY], p[SZ]);
    bones.chest.rotation.set(p[CX], p[CY], p[CZ] + 0.35 * walks * turn);
    const nod = this.moustache.follow(clamp(-m.up * 0.02 - m.ahead * 0.006, -0.35, 0.35), dt);
    bones.head.rotation.set(p[NX] - 0.5 * walks * ahead, p[NY], p[NZ] + 0.4 * walks * turn);
    bones.moustache.rotation.x = nod;
    const brow = p[BROW];
    for (const [name, side] of BROWS) {
      const bone = bones[name];
      bone.position.y = rest[name].y + 0.02 * clamp(brow, -1, 1.6);
      bone.rotation.z = -side * 0.16 * clamp(brow, -1.4, 1);
    }

    const late = this.drag.follow(clamp(m.ahead * 0.02, -0.5, 0.5), dt) * walks;
    bones.arm_L.rotation.set(p[ALX] + late, p[ALY], p[ALZ]);
    bones.arm_R.rotation.set(p[ARX] + late, -p[ARY], -p[ARZ]);
    bones.forearm_L.rotation.set(0, -p[EL], p[WL]);
    bones.forearm_R.rotation.set(0, p[ER], -p[WR]);
    bones.hand_L.rotation.set(0, -0.15 * p[EL], 0);
    bones.hand_R.rotation.set(0, 0.15 * p[ER], 0);

    const drop = bones.hips.position.y - rest.hips.y;
    this.leg(p, FLX, 1, drop, walks, m, measures);
    this.leg(p, FRX, -1, drop, walks, m, measures);

    // What only follows: the hat, the cloth.
    const { hat, front, back } = bones, blow = Math.min(1, m.wind / 14), flap = Math.sin(this.clock * (8 + 5 * blow)) * (0.02 + 0.1 * blow), fall = clamp(-m.up / 14, -0.5, 1);
    hat.rotation.set(clamp(this.hat.follow(p[HAT] - m.ahead * 0.012 - 0.018 * this.pace - 0.05 * fall, dt), -0.3, 0.3), 0, clamp(this.hatSide.follow(m.left * 0.012, dt), -0.25, 0.25));
    hat.position.y = rest.hat.y + clamp(this.hatUp.follow(0.09 * Math.max(0, fall), dt), -0.004, 0.11);
    if (sail.open < 0.25) {
      const run = Math.min(1, this.pace / 7), knee = Math.max(0, p[FLZ], p[FRZ]) * walks;
      const behind = this.back.follow(0.08 + 0.75 * run * Math.max(0, Math.cos(m.drift)) + 0.9 * Math.max(0, fall) - 0.25 * Math.max(0, -fall) + flap, dt);
      const before = this.front.follow(-0.06 - 1.1 * knee + 0.12 * run - 0.8 * Math.max(0, fall) + 0.6 * flap, dt);
      const side = clamp(this.swing.follow(-m.left * 0.018, dt), -0.3, 0.3);
      back.rotation.set(clamp(behind, -0.1, 1.5), 0, side);
      front.rotation.set(clamp(before, -1.3, 0.12), 0, side);
      bones.back_low.rotation.x = clamp(0.35 * (behind - 0.1) + flap, -0.3, 0.7);
      bones.front_low.rotation.x = clamp(0.3 * before - flap, -0.6, 0.25);
    }
  }

  /** Two bones between the hip and the place where the foot must be. */
  private leg(p: Pose, at: number, side: 1 | -1, drop: number, walks: number, m: Motion, { thigh, shin, hip, ankle }: { thigh: number; shin: number; hip: number; ankle: number }): void {
    const { bones } = this.figure, x = side * (0.089 + p[at]), z = p[at + 2];
    // The ground is not flat: the foot goes where it is, and lies on it.
    const ground = walks * clamp(m.slope * z + m.bank * x, -0.16, 0.16), low = ankle - hip - drop + p[at + 1] + ground;
    const far = Math.hypot(z, low), d = clamp(far, 0.09, thigh + shin - 0.002);
    const line = Math.atan2(z, -low), bend = Math.acos(clamp((thigh ** 2 + d ** 2 - shin ** 2) / (2 * thigh * d), -1, 1)), knee = Math.acos(clamp((thigh ** 2 + shin ** 2 - d ** 2) / (2 * thigh * shin), -1, 1));
    const out = side * p[at] / 0.45, upper = -(line + bend), lower = PI - knee, body = bones.root.rotation.x;
    const [t, s, f] = side > 0 ? LEFT : RIGHT;
    bones[t].rotation.set(upper - 0.8 * body * walks, 0, out);
    bones[s].rotation.set(lower, 0, 0);
    this.euler.set(p[at + 3] - upper - lower - 0.2 * body * walks - walks * Math.atan(m.slope) * (1 - smoothstep(p[at + 1], 0.02, 0.1)), 0, -out);
    bones[f].rotation.copy(this.euler);
  }
}
const DRAFT: Pose = new Float32Array(COUNT);
const BROWS: [BoneName, number][] = [['brow_L', 1], ['brow_R', -1]];
const LEFT: [BoneName, BoneName, BoneName] = ['thigh_L', 'shin_L', 'foot_L'], RIGHT: [BoneName, BoneName, BoneName] = ['thigh_R', 'shin_R', 'foot_R'];
