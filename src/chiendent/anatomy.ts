import * as THREE from 'three';
import type { Genome, Plan, Schema } from './genome';
import type { Sculpt } from './sculpt';

/** What the creatures do, as the game names it. */
export type Mode = 'idle' | 'walk' | 'chase' | 'roar' | 'attack';

/** A bone at rest, in the frame of the creature: feet on y = 0, facing +z, +x to its left. Every bone rests unturned. */
export interface BoneSpec { name: string; parent: number; at: THREE.Vector3 }

/** A limb that takes steps: two bones solved together so that its end stays where the ground is. */
export interface LegSpec {
  upper: number;
  lower: number;
  /** The bone at its end, kept level, or -1 when the limb ends in a point. */
  foot: number;
  /** Where the limb ends at rest. */
  end: THREE.Vector3;
  /** Which way the middle joint points. */
  pole: THREE.Vector3;
  /** 1 on its left, -1 on its right. */
  side: number;
  /** 0..1: when it steps, within one stride. */
  beat: number;
}

/** One rigid piece of the body once it is hit: the visible bones and the physical ones come from the same list. */
export interface PartSpec {
  name: string;
  bone: number;
  /** Where the piece ends at rest. */
  tip: THREE.Vector3;
  radius: number;
  parent: number;
  mass: number;
  role: 'core' | 'trunk' | 'arm' | 'leg' | 'tail';
  side: number;
  /** How it holds to its parent: a ball joint that swings within `cone` and turns within `twist` (rad), or a hinge that bends up to `most`. */
  joint?: { kind: 'ball'; cone: number; twist: number } | { kind: 'hinge'; most: number };
  /** What it does once hit: where a ball joint wants to point (creature frame, for the left side), how far a hinge bends, how much it beats. */
  reflex?: { want?: THREE.Vector3; bend?: number; wave?: number };
  /** A ball: once hit it bounces and rolls where the others flop, and what hangs inside it is left to swing. */
  rolls?: boolean;
}

/**
 * For what rolls where the others take steps: the bone that turns about its x, and what makes that turning match the
 * ground. A whole stride is one whole turn, and its centre stands as high as its shape asks at each angle.
 */
export interface RollSpec {
  bone: number;
  /** m: the distance of one whole turn, over 2π. */
  radius: number;
  /** m: how high its centre stands at each of `lift.length` angles of a whole turn. */
  lift: number[];
  /** m: how far it has rolled at each of those angles; one value more, the last is a whole turn. */
  far: number[];
  /** rad: how far it has turned at each share of that distance; one value more, the last is 2π. */
  turn: number[];
}

/**
 * Something picked up that a hard enough hit takes off: it has a bone of its own, and once loose it is a short cylinder
 * that falls and rolls by itself.
 */
/** What the Chiendent picks up and wears, whatever the family and wherever it puts it. */
export type Thing = 'hardhat' | 'bucket' | 'pot' | 'tire' | 'cone' | 'glasses' | 'goggles' | 'vest' | 'sack' | 'carton' | 'sign' | 'can' | 'sheet' | 'boot' | 'drum';

export interface LooseSpec {
  name: string;
  bone: number;
  /** Its middle and its axis at rest, in the frame of the creature. */
  at: THREE.Vector3;
  axis: THREE.Vector3;
  /** m: half its length along its axis, and its radius. */
  half: number;
  radius: number;
  /** kg */
  mass: number;
  /** m/s: a hit slower than this leaves it on. */
  hold: number;
}

/** Everything that follows from a genome before any triangle: bones, steps, physical pieces, sizes. */
export interface Design {
  /** `bestiary`: drawn elsewhere, read from a file. */
  plan: Plan | 'bestiary';
  bones: BoneSpec[];
  legs: LegSpec[];
  parts: PartSpec[];
  /** m: standing height, half width, half length. */
  tall: number;
  wide: number;
  long: number;
  /** The middle of the body: what a bullet is aimed at, what a bumper meets first. */
  heart: THREE.Vector3;
  mass: number;
  /** Bones by name. */
  at: Record<string, number>;
  /** What it wears that can come off. */
  loose?: LooseSpec[];
  /** m travelled during one whole stride, walking then running. */
  stride: { walk: number; chase: number };
  /** m the body stands higher when it runs than when it rests, for those that run up on their legs. */
  rise?: number;
  /** For the ones that roll: they have no legs. */
  roll?: RollSpec;
  /** s of the things done on the spot. */
  acts: { idle: number; roar: number; attack: number; blow: number };
}

export interface Motion {
  mode: Mode;
  /** 0..1 within one stride, or within what is done on the spot. */
  phase: number;
  /** m/s */
  pace: number;
  /** rad: where it goes, counted from where it faces. */
  drift: number;
  /** For the ones seen from close: how much higher the ground is at a point given in its own frame. */
  ground?: (x: number, z: number) => number;
}

/** The pose being computed: each bone turned in the frame of its parent, and where that puts it in the frame of the creature. */
const LACK = new THREE.Vector2();

export class Poser {
  readonly q: THREE.Quaternion[] = [];
  readonly p: THREE.Vector3[] = [];
  readonly wq: THREE.Quaternion[] = [];
  readonly wp: THREE.Vector3[] = [];
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly d = new THREE.Vector3();
  private readonly e = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  constructor(readonly design: Design) {
    for (const bone of design.bones) {
      this.q.push(new THREE.Quaternion());
      this.p.push(bone.parent < 0 ? bone.at.clone() : bone.at.clone().sub(design.bones[bone.parent].at));
      this.wq.push(new THREE.Quaternion());
      this.wp.push(bone.at.clone());
    }
  }

  /** Back to the resting pose. */
  rest(): void {
    const { bones } = this.design;
    for (let i = 0; i < bones.length; i++) {
      this.q[i].identity();
      if (bones[i].parent < 0) this.p[i].copy(bones[i].at); else this.p[i].subVectors(bones[i].at, bones[bones[i].parent].at);
    }
  }

  /** Where every bone ends up. Parents come first in the list. */
  settle(from = 0): void {
    const { bones } = this.design;
    for (let i = from; i < bones.length; i++) {
      const parent = bones[i].parent;
      if (parent < 0) { this.wq[i].copy(this.q[i]); this.wp[i].copy(this.p[i]); continue; }
      this.wq[i].multiplyQuaternions(this.wq[parent], this.q[i]);
      this.wp[i].copy(this.p[i]).applyQuaternion(this.wq[parent]).add(this.wp[parent]);
    }
  }

  /** One bone only, once its parent is known. */
  place(i: number): void {
    const parent = this.design.bones[i].parent;
    this.wq[i].multiplyQuaternions(this.wq[parent], this.q[i]);
    this.wp[i].copy(this.p[i]).applyQuaternion(this.wq[parent]).add(this.wp[parent]);
  }

  /**
   * Bends a limb so that its end reaches `target` (frame of the creature). The parent of `leg.upper` must be placed. Gives
   * how far the target was beyond its reach, in m: 0 when it gets there.
   */
  reach(leg: LegSpec, target: THREE.Vector3): number {
    const { bones } = this.design, { upper, lower } = leg, parent = bones[upper].parent;
    const u = this.a.subVectors(bones[lower].at, bones[upper].at), l = this.b.subVectors(leg.end, bones[lower].at);
    const first = u.length(), second = l.length();
    // Into the frame of the parent, from the hip.
    const back = this.turn.copy(this.wq[parent]).invert();
    const hip = this.c.copy(this.p[upper]).applyQuaternion(this.wq[parent]).add(this.wp[parent]);
    const to = this.d.subVectors(target, hip).applyQuaternion(back), pole = this.e.copy(leg.pole).applyQuaternion(back);
    const far = to.length(), most = (first + second) * 0.995, least = Math.abs(first - second) * 1.02 + 1e-4;
    const d = Math.min(most, Math.max(least, far));
    to.multiplyScalar(1 / (far || 1));
    const ahead = (first * first - second * second + d * d) / (2 * d), out = Math.sqrt(Math.max(0, first * first - ahead * ahead));
    pole.addScaledVector(to, -pole.dot(to));
    if (pole.lengthSq() < 1e-8) pole.set(to.y, to.z, to.x).addScaledVector(to, -(to.y * to.x + to.z * to.y + to.x * to.z));
    pole.normalize();
    // The knee, then the end, seen from the hip.
    const knee = pole.multiplyScalar(out).addScaledVector(to, ahead), end = to.multiplyScalar(d);
    this.q[upper].setFromUnitVectors(u.multiplyScalar(1 / first), hip.copy(knee).multiplyScalar(1 / first));
    this.place(upper);
    end.sub(knee).multiplyScalar(1 / second).applyQuaternion(this.turn.copy(this.q[upper]).invert());
    this.q[lower].setFromUnitVectors(l.multiplyScalar(1 / second), end);
    this.place(lower);
    if (leg.foot >= 0) {
      // The foot stays as the body is, whatever the leg does.
      this.q[leg.foot].copy(this.wq[lower]).invert().multiply(this.wq[parent]);
      this.place(leg.foot);
    }
    return Math.max(0, far - most);
  }

  /**
   * How far the hip of a limb stands above the height from which its end could still be at `target`, using `share` of its
   * length: m, 0 when it gets there. What the body must come down by. The parent of `leg.upper` must be placed.
   */
  excess(leg: LegSpec, target: THREE.Vector3, share = 0.97): number {
    return this.lack(leg, target, share, LACK).y;
  }

  /**
   * The same, for a body that can also shift: `out.y` is how far the hip must come down (m, 0 or more), `out.x` how far
   * it must first move ahead (m, signed, along z) when the end is so far from under it that no height would do.
   */
  lack(leg: LegSpec, target: THREE.Vector3, share: number, out: THREE.Vector2): THREE.Vector2 {
    const { bones } = this.design, { upper, lower } = leg, parent = bones[upper].parent;
    const most = (bones[lower].at.distanceTo(bones[upper].at) + leg.end.distanceTo(bones[lower].at)) * share;
    const hip = this.c.copy(this.p[upper]).applyQuaternion(this.wq[parent]).add(this.wp[parent]);
    const dx = target.x - hip.x, dz = target.z - hip.z, far = most * 0.93;
    let flat = Math.hypot(dx, dz);
    out.set(0, 0);
    if (flat > far) {
      // Sideways it cannot help: what is left is taken along the way it faces.
      const along = Math.sqrt(Math.max(0, far * far - dx * dx));
      out.x = Math.sign(dz) * Math.max(0, Math.abs(dz) - along);
      flat = far;
    }
    out.y = Math.max(0, hip.y - target.y - Math.sqrt(most * most - flat * flat));
    return out;
  }

  /**
   * Brings `target` back within reach of a limb in the air, `share` of its length from its hip: a foot that swings is not
   * worth pulling the body down for. The parent of `leg.upper` must be placed.
   */
  within(leg: LegSpec, target: THREE.Vector3, share = 0.97): THREE.Vector3 {
    const { bones } = this.design, { upper, lower } = leg, parent = bones[upper].parent;
    const most = (bones[lower].at.distanceTo(bones[upper].at) + leg.end.distanceTo(bones[lower].at)) * share;
    const hip = this.c.copy(this.p[upper]).applyQuaternion(this.wq[parent]).add(this.wp[parent]), far = hip.distanceTo(target);
    if (far > most) target.sub(hip).multiplyScalar(most / far).add(hip);
    return target;
  }

  /** Onto the bones of one creature. */
  apply(bones: THREE.Object3D[]): void {
    for (let i = 0; i < bones.length; i++) {
      bones[i].quaternion.copy(this.q[i]);
      bones[i].position.copy(this.p[i]);
    }
  }
}

/** One anatomical family: what its genes are, what they build, how it moves. */
export interface Species {
  plan: Plan;
  /** Its name in the game. */
  name: string;
  schema: Schema;
  /** How often a newborn wears something in each slot of the section `gear`. */
  habits?: Record<string, { odds: number; rare?: Record<number, number> }>;
  /** What each value of each slot of `gear` is, from 1 up (0 is nothing): the deserts know things, not numbers. */
  things?: Record<string, Thing[]>;
  /** Ties between genes that a random draw would break: a heavier body on thicker legs, longer legs for a longer stride. */
  /** What tends to go together, for genes freshly drawn. */
  tend(genome: Genome): void;
  /** What must always hold: applied a second time, it changes nothing. */
  correlate(genome: Genome): void;
  design(genome: Genome): Design;
  /**
   * Models the whole creature. `detail`: 1 close, 0.5 at mid distance, 0.25 in a horde far away. `thrift`: 0..1, how much
   * to save on round shapes (see `quality`). It pauses between its pieces.
   */
  grow(genome: Genome, design: Design, sculpt: Sculpt, detail: number, thrift?: number): Generator<void, void, void>;
  pose(poser: Poser, genome: Genome, motion: Motion): void;
  /** What cannot work, in plain words; nothing when the creature is sound. */
  flaws(genome: Genome, design: Design): string[];
}
