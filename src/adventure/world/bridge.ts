import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Builder } from '../../architecture/mesh';
import { PAINT } from '../../architecture/parts';
import type { Arena } from '../../labs/contract';
import { moving } from './skin';

export interface BridgePlan {
  /** Middle of the way, at both ends, at the height one drives on. */
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** m. 6 lets any of the vehicles by. */
  wide?: number;
  /** s to unfold. */
  time?: number;
  onOpen?(): void;
}

/** A bridge folded like a bellows against its bank: it stretches out over the void, piece after piece, and carries a vehicle once it has locked. */
export class FoldingBridge {
  /** 0 folded, 1 across. */
  open = 0;
  wanted = 0;
  private readonly pieces: THREE.Object3D[] = [];
  private readonly count: number;
  private readonly long: number;
  private readonly heading: number;
  private readonly time: number;
  private readonly slope: number;
  private collider: RAPIER.Collider | null = null;
  private readonly rails: RAPIER.Collider[] = [];
  /** m: over a canyon the edge holds the wheels; that of a footbridge holds the feet, but at both ends, where one may come from the side. */
  private readonly rail: number;
  private locked = 0;
  private readonly wide: number;

  constructor(private readonly arena: Arena, readonly plan: BridgePlan) {
    const { from, to, wide = 6, time = 3.4 } = plan, whole = from.distanceTo(to);
    this.wide = wide;
    this.rail = wide > 4 ? 0.5 : 0.32;
    this.time = time;
    this.count = 2 * Math.max(2, Math.round(whole / 6.4));
    this.long = whole / this.count;
    this.heading = Math.atan2(to.x - from.x, to.z - from.z);
    this.slope = Math.asin((to.y - from.y) / whole);
    const drawn = this.draw();
    for (let i = 0; i < this.count; i++) { const piece = i ? drawn.clone() : drawn; this.pieces.push(piece); arena.scene.add(piece); }
    this.lay();
    arena.add({ step: (dt) => this.step(dt), dispose: () => { for (const piece of this.pieces) piece.removeFromParent(); this.lock(false); } });
  }
  get across(): boolean { return this.open >= 1; }

  unfold(): void { this.wanted = 1; this.arena.sound.play('horn', this.plan.from, 0.35, 90, 0.7); }
  fold(): void { this.wanted = 0; this.lock(false); }
  /** At once, for who begins further on. */
  set(open: 0 | 1): void { this.open = this.wanted = open; this.locked = open * this.count; this.lay(); this.lock(open === 1); }

  /** For `LabGround.decks` and the like: the wheels otherwise take the ground below for theirs. */
  readonly deck = (x: number, z: number, y: number): number | undefined => {
    if (!this.collider) return;
    const { from, to } = this.plan, sin = Math.sin(this.heading), cos = Math.cos(this.heading), dx = x - from.x, dz = z - from.z, along = dx * sin + dz * cos, flat = Math.hypot(to.x - from.x, to.z - from.z);
    if (along < 0 || along > flat || Math.abs(dx * cos - dz * sin) > this.wide / 2) return;
    const level = from.y + ((to.y - from.y) * along) / flat;
    return y > level - 1.5 ? level : undefined;
  };

  private step(dt: number): void {
    if (this.open === this.wanted) return;
    const { arena: { sound, spray, hero, daylight }, plan: { from, to } } = this, before = this.open;
    this.open = THREE.MathUtils.clamp(this.open + (Math.sign(this.wanted - this.open) * dt) / this.time, 0, 1);
    this.lay();
    // Each joint knocks as it comes flat.
    const knocks = Math.floor(this.open * this.count);
    const tip = AT.lerpVectors(from, to, this.open);
    if (knocks !== this.locked) { this.locked = knocks; sound.play('gun-metal-1', tip, 0.7, 60, 0.45 + 0.03 * knocks); }
    sound.loop('bridge', 'creak', tip, 0.4, 60, 0.6);
    if (this.open >= 1 && before < 1) {
      sound.play('thud', to, 1, 90, 0.5); sound.play('bang', to, 0.6, 90, 0.5);
      for (let i = 0; i < 14; i++) spray.emit(AT.copy(to).addScaledVector(SIDE.set(Math.cos(this.heading), 0, -Math.sin(this.heading)), (i / 13 - 0.5) * this.wide), WAY.set((Math.random() - 0.5) * 4, 1.6, (Math.random() - 0.5) * 4), 2, 0.8, DUST.clone().multiply(daylight.tint));
      hero.jolt = Math.max(hero.jolt, 0.3);
      this.lock(true);
      this.plan.onOpen?.();
    }
  }

  private lay(): void {
    const { from } = this.plan, sin = Math.sin(this.heading), cos = Math.cos(this.heading), flat = Math.cos(this.slope), rise = Math.sin(this.slope);
    let along = 0, up = 0;
    for (let i = 0; i < this.count; i++) {
      // The far pieces open first, a wave that comes back to the bank.
      const own = THREE.MathUtils.smoothstep(this.open * 1.5 - 0.5 * (1 - i / this.count), 0, 1), angle = 1.43 * (1 - own) * (i % 2 ? -1 : 1), piece = this.pieces[i], a = along, u = up;
      along += this.long * Math.cos(angle); up += this.long * Math.sin(angle);
      const s = a * flat - u * rise, y = a * rise + u * flat;
      piece.position.set(from.x + sin * s, from.y + y, from.z + cos * s);
      piece.rotation.set(-(this.slope + angle), this.heading, 0, 'YXZ');
    }
  }

  /** One slab for the whole length: a joint under a wheel is a bump, twelve of them a nightmare. */
  private lock(yes: boolean): void {
    const { world } = this.arena, { from, to } = this.plan;
    if (this.collider) { world.removeCollider(this.collider, true); this.collider = null; }
    for (const rail of this.rails.splice(0)) world.removeCollider(rail, true);
    if (!yes) return;
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.slope, this.heading, 0, 'YXZ')), middle = new THREE.Vector3().lerpVectors(from, to, 0.5).add(new THREE.Vector3(0, -0.2, 0).applyQuaternion(turn));
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(this.wide / 2, 0.2, from.distanceTo(to) / 2 + 0.6).setTranslation(middle.x, middle.y, middle.z).setRotation(turn).setFriction(0.95));
    const foot = this.wide <= 4, high = foot ? 0.55 : this.rail, half = from.distanceTo(to) / 2 - (foot ? 1.1 : 0);
    for (const s of [-1, 1]) {
      const { x, y, z } = AT.set(s * (this.wide / 2 - 0.09), 0.2 + high / 2, 0).applyQuaternion(turn).add(middle);
      this.rails.push(world.createCollider(RAPIER.ColliderDesc.cuboid(0.09, high / 2, half).setTranslation(x, y, z).setRotation(turn).setFriction(0.1)));
    }
  }

  /** One piece, from its hinge along +z: planks on two irons, chevrons on the edge, a low rail. */
  private draw(): THREE.Object3D {
    const b = new Builder(false, 0.35).reseed(9), { long, wide } = this, planks = Math.max(4, Math.round(long / 0.42));
    for (let k = 0; k < planks; k++) b.at([b.between(-0.03, 0.03), -0.1, (k + 0.5) * (long / planks)], b.between(-0.008, 0.008), () => b.box(wide * b.between(0.97, 1), 0.1, long / planks - 0.035, { color: b.pick([PAINT.wood, PAINT.plank, 0xa87448]), kind: 'wood', bevel: 0.02, wear: b.between(-0.1, 0.4) }));
    for (const s of [-1, 1]) {
      b.at([s * wide * 0.36, -0.36, long / 2], 0, () => b.box(0.2, 0.26, long * 0.98, { color: PAINT.turquoise, kind: 'metal', bevel: 0.03 }));
      b.at([s * (wide / 2 - 0.09), 0, long / 2], 0, () => b.box(0.18, this.rail, long * 0.96, { color: PAINT.gold, kind: 'metal', bevel: 0.03 }));
      const marks = Math.max(2, Math.round(long / 0.8));
      for (let k = 0; k < marks; k++) b.at([s * (wide / 2 - 0.09), this.rail + 0.003, (k + 0.5) * (long / marks)], 0, () => b.box(0.19, 0.012, 0.3, { color: PAINT.red, kind: 'plain', bevel: 0, ghost: true }));
      b.at([s * wide * 0.36, -0.23, 0], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0, -0.16], [0.15, -0.16], [0.15, 0.16], [0, 0.16]], 12, { color: PAINT.iron, kind: 'metal' }), 0, Math.PI / 2));
    }
    return moving(b);
  }
}
const AT = new THREE.Vector3(), WAY = new THREE.Vector3(), SIDE = new THREE.Vector3(), DUST = new THREE.Color('#c79a63');
