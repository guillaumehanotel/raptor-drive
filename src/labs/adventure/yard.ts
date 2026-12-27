import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { fbm, smoothstep } from '../../noise';
import type { Belt, Target } from '../../adventure/tools';
import type { Arena, Part } from '../contract';
import type { Land } from '../ground';
import { Build, PAINT, type Paint } from './build';

/** The gorge across the way, m. */
export const GORGE = { z: 52, half: 11, deep: 14 };
/** Where the water of the tank ends up. `wet`: 0..1, once the valve is open. */
export const BASIN = { x: -24, z: -2, radius: 4.2, deep: 0.5, wet: 0 };

const gorgeAt = (x: number) => GORGE.z + 2.2 * Math.sin(x * 0.07 + 0.5) - 1.1;
const gorge = (x: number, z: number) => (1 - smoothstep(GORGE.half - 1.4, GORGE.half + 1.2, Math.abs(z - gorgeAt(x)) + 0.9 * fbm(x * 0.12, z * 0.12, 2, 4))) * (1 - smoothstep(24, 62, Math.abs(x)));
/** 0..1, how wet the ground is. */
export const dampAt = (x: number, z: number) => damp(x, z) * BASIN.wet;
const damp = (x: number, z: number) => 1 - smoothstep(0.85, 1.55, Math.hypot(x - BASIN.x, z - BASIN.z) / BASIN.radius);
const basin = (x: number, z: number) => 1 - smoothstep(0.55, 1, Math.hypot(x - BASIN.x, z - BASIN.z) / BASIN.radius);

export const LAND: Land = {
  biome: 5, cell: 1.5, sight: 1300,
  height(x, z) {
    const away = Math.hypot(x, z - 40), far = smoothstep(70, 190, away);
    const dunes = far * (7 + 16 * fbm(x * 0.008, z * 0.008, 3, 11) + 26 * smoothstep(0.15, 0.5, fbm(x * 0.0042, z * 0.0042, 2, 5)) * smoothstep(160, 420, away));
    return dunes + 0.1 * (1 - far) * fbm(x * 0.09, z * 0.09, 2, 2) - GORGE.deep * gorge(x, z) - BASIN.deep * basin(x, z);
  },
  surface(x, z) {
    const g = gorge(x, z), b = damp(x, z);
    return { rock: 0.75 * smoothstep(0.02, 0.4, g) * (1 - 0.8 * smoothstep(0.9, 1, g)), gravel: 0.3, heat: 0.6, mud: b * BASIN.wet };
  },
  tint(x, z) { const b = damp(x, z) * BASIN.wet; return b > 0.02 ? [0.09, 0.055, 0.03, 0.7 * b] : null; },
};

/** Where Pete goes, in order. */
export interface Stop { x: number; y: number; z: number; radius: number }

interface Mobile { mesh: THREE.Object3D; body: RAPIER.RigidBody; before: THREE.Vector3; at: THREE.Vector3; turnBefore: THREE.Quaternion; turn: THREE.Quaternion }

/** The place where the tools are tried: a way to run, a yard to pull things, a range to shoot. */
export class Yard implements Part {
  readonly stops: Stop[] = [];
  /** rad/s of the crane. */
  spin = 0.34;
  private angle = 0.6;
  private readonly crane: Mobile;
  private readonly rings: { target: Target; local: THREE.Vector3 }[] = [];
  private readonly mobiles: Mobile[] = [];

  constructor(readonly arena: Arena, readonly belt: Belt) {
    const still = new Build();
    this.course(still);
    this.crane = this.mobile(this.arm(), RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(CRANE.x, CRANE.top, CRANE.z));
    for (const side of [1, -1]) this.rings.push({ local: new THREE.Vector3(side * CRANE.arm, CRANE.drop, 0), target: belt.aim({ kind: 'anchor', at: new THREE.Vector3(), reach: 26 }) });
    still.settle(arena.scene, arena.world);
    arena.add(this);
  }

  /** Something the physics moves, drawn between two steps. */
  mobile(build: Build, desc: RAPIER.RigidBodyDesc, mass?: number): Mobile {
    const { scene, world } = this.arena, mesh = build.mesh(), body = world.createRigidBody(desc);
    for (const one of build.colliders) world.createCollider(mass ? one.setMass(mass / build.colliders.length) : one, body);
    scene.add(mesh);
    const one: Mobile = { mesh, body, before: new THREE.Vector3(), at: new THREE.Vector3(), turnBefore: new THREE.Quaternion(), turn: new THREE.Quaternion() };
    this.capture(one);
    this.capture(one);
    this.mobiles.push(one);
    return one;
  }
  private capture(one: Mobile): void {
    one.before.copy(one.at);
    one.turnBefore.copy(one.turn);
    one.at.copy(one.body.translation() as THREE.Vector3);
    const r = one.body.rotation();
    one.turn.set(r.x, r.y, r.z, r.w);
  }

  /** A ring one can hang from, on whatever holds it. */
  private ring(build: Build, x: number, y: number, z: number, yaw = 0, perch?: THREE.Vector3, reach?: number): Target {
    build.ring(PAINT.ring, 0.27, 0.055, { x, y, z, yaw });
    return this.belt.aim({ kind: 'anchor', at: new THREE.Vector3(x, y, z), perch, reach });
  }

  private arrow(build: Build, x: number, y: number, z: number, yaw: number): void {
    build.pole(PAINT.timber, 0.05, 1.5, { x, y, z }, 0.045, 6);
    const shape = new THREE.Shape([[-0.6, -0.16], [0.25, -0.16], [0.25, -0.34], [0.72, 0], [0.25, 0.34], [0.25, 0.16], [-0.6, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)));
    build.shape(PAINT.yellow, new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }).translate(0, 1.35, 0.05), { x, y, z, yaw: yaw - Math.PI / 2 });
  }

  /** A house of plaster under a flat roof: ledge, door, beams that stick out. */
  private house(build: Build, x: number, z: number, w: number, h: number, d: number, paint: Paint, door: 1 | -1 | 0 = -1): void {
    build.box(paint, w, h + 0.5, d, { x, y: -0.5, z }).box(PAINT.cream, w + 0.24, 0.16, d + 0.24, { x, y: h - 0.16, z });
    for (let i = 0; i < Math.floor(w / 1.3); i++) build.pole(PAINT.timber, 0.075, d + 0.9, { x: x - w / 2 + 0.75 + i * 1.3, y: h - 0.42, z: z - d / 2 - 0.45, pitch: Math.PI / 2, ghost: true }, 0.07, 6);
    if (!door) return;
    const face = z + (door * d) / 2;
    build.box(PAINT.cobalt, 1.1, 2, 0.1, { x: x - w * 0.22, y: 0, z: face, ghost: true }).box(PAINT.timber, 1.4, 0.16, 0.2, { x: x - w * 0.22, y: 2, z: face, ghost: true });
    build.box(PAINT.cobalt, 0.95, 0.9, 0.08, { x: x + w * 0.24, y: 1.2, z: face, ghost: true }).box(PAINT.timber, 1.2, 0.1, 0.24, { x: x + w * 0.24, y: 1.1, z: face, ghost: true });
  }

  /** A mast in the gorge with an arm over the way. */
  private gallows(build: Build, x: number, z: number, top: number, ring: number): void {
    const foot = LAND.height(x, z) - 0.5, arm = Math.abs(x) + 0.7, side = Math.sign(x);
    build.pole(PAINT.timber, 0.3, top - foot + 0.6, { x, y: foot, z }, 0.2, 9);
    build.box(PAINT.timber, arm, 0.24, 0.24, { x: x - (side * arm) / 2, y: top, z });
    build.box(PAINT.timber, 0.16, 2.6, 0.16, { x: x - side * 1.75, y: top - 1.75, z, roll: side * -0.78, ghost: true });
    for (const h of [0.2, 0.45, 0.7]) build.pole(PAINT.warning, 0.31, 0.35, { x, y: foot + (top - foot) * h, z, ghost: true }, 0.3, 9);
    build.pole(PAINT.iron, 0.025, top - ring - 0.25, { x: 0, y: ring + 0.25, z, ghost: true }, 0.025, 5);
    this.ring(build, 0, ring, z, Math.PI / 2);
  }

  private course(b: Build): void {
    // Low walls: over them without thinking, then with the hands.
    for (const [z, h, paint] of [[7, 0.6, PAINT.ochre], [12, 1.05, PAINT.rose], [17, 1.6, PAINT.ochre]] as const) b.box(paint, 7, h + 0.4, 0.7, { y: -0.4, z }).box(PAINT.cream, 7.2, 0.1, 0.9, { y: h, z });
    for (const s of [1, -1]) { b.pole(PAINT.red, 0.11, 3.4, { x: s * 3.1, z: 2.2 }); b.box(PAINT.warning, 0.5, 0.5, 0.5, { x: s * 3.1, y: 0, z: 2.2 }); }
    b.box(PAINT.red, 7, 0.55, 0.12, { y: 3, z: 2.2 });
    this.arrow(b, 4.6, 0, 9.5, 0); this.arrow(b, -4.6, 0, 20, 0);

    // Up to the first roof.
    this.house(b, 0, 33, 10, 5.4, 11, PAINT.ochre);
    b.box(PAINT.iron, 0.12, 0.12, 0.5, { y: 5.36, z: 27.3, ghost: true });
    this.ring(b, 0, 5.12, 27.08, 0, new THREE.Vector3(0, 5.42, 29));
    this.arrow(b, 2.8, 5.5, 35.5, 0);
    b.box(PAINT.tin, 3.6, 0.08, 3.2, { x: -2.9, y: 7.3, z: 31.4, pitch: 0.12 });
    for (const [x, z] of [[-4.5, 30], [-1.4, 30], [-4.5, 32.8], [-1.4, 32.8]]) b.pole(PAINT.timber, 0.06, 2, { x, y: 5.4, z }, 0.06, 6);

    // Over the gorge.
    this.gallows(b, 7.5, 47.5, 12.4, 11.4);
    this.gallows(b, -7.5, 59.5, 13.2, 12.2);
    // The deck on the other side, on stilts.
    b.box(PAINT.green, 8, 0.24, 9, { y: 3.2, z: 69 });
    for (const x of [-3.6, 3.6]) for (const z of [65, 69, 73]) b.pole(PAINT.timber, 0.14, 4.2, { x, y: -0.6, z }, 0.13, 7);
    for (const x of [-3.9, 3.9]) b.box(PAINT.timber, 0.1, 0.1, 8.6, { x, y: 4.2, z: 69 }).box(PAINT.timber, 0.1, 1, 0.1, { x, y: 3.4, z: 64.8 }).box(PAINT.timber, 0.1, 1, 0.1, { x, y: 3.4, z: 69 }).box(PAINT.timber, 0.1, 1, 0.1, { x, y: 3.4, z: 73.2 });
    b.box(PAINT.green, 2.4, 0.16, 8.4, { x: 5.4, y: 1.55, z: 69, pitch: 0.4 }); // the way up again
    this.arrow(b, 2.6, 3.44, 71.5, 0.3);

    // The crane, then the tower it passes by.
    b.pole(PAINT.iron, 0.34, CRANE.top, { x: CRANE.x, z: CRANE.z }, 0.26, 10).box(PAINT.ochre, 2.6, 1.4, 2.6, { x: CRANE.x, y: -0.4, z: CRANE.z });
    for (let y = 2; y < CRANE.top - 1; y += 2.5) b.pole(PAINT.warning, 0.37, 0.5, { x: CRANE.x, y, z: CRANE.z, ghost: true }, 0.36, 10);
    const { x, z, top } = TOWER;
    b.box(PAINT.rose, 6.5, top + 0.5, 6.5, { x, y: -0.5, z }).box(PAINT.cream, 6.9, 0.2, 6.9, { x, y: top - 0.2, z }).box(PAINT.cream, 6.7, 0.18, 6.7, { x, y: 6, z });
    for (const y of [2.4, 7.6]) for (const dx of [-1.5, 1.5]) b.box(PAINT.cobalt, 1, 1.5, 0.1, { x: x + dx, y, z: z - 3.27, ghost: true }).box(PAINT.cream, 1.25, 0.12, 0.25, { x: x + dx, y: y - 0.12, z: z - 3.3, ghost: true });
    b.pole(PAINT.pipe, 0.11, top + 0.8, { x: x + 3.4, z: z - 2.6, ghost: true });
    // Only from the crane: too high for whoever stands below.
    b.box(PAINT.iron, 0.5, 0.12, 0.12, { x: x + 3.45, y: top - 0.24, z: z - 0.8, ghost: true });
    this.ring(b, x + 3.68, top - 0.5, z - 0.8, Math.PI / 2, new THREE.Vector3(x + 1.6, top + 0.05, z - 0.8), 11);
    this.arrow(b, x - 1.8, top, z - 2.2, Math.PI);
    b.pole(PAINT.timber, 0.05, 3, { x: x + 2.6, y: top, z: z + 2.6 }, 0.04, 6).box(PAINT.canvas, 0.03, 0.7, 1.3, { x: x + 2.6, y: top + 2.2, z: z + 1.95, ghost: true });

    // Down again under the poncho: through the hoops, to the disc.
    for (const [hx, hy, hz] of HOOPS) {
      b.ring(PAINT.canvas, 2.4, 0.09, { x: hx, y: hy, z: hz });
      for (const s of [1, -1]) b.pole(PAINT.timber, 0.09, hy - LAND.height(hx + s * 2.4, hz) + 0.4, { x: hx + s * 2.4, y: LAND.height(hx + s * 2.4, hz) - 0.4, z: hz, ghost: true }, 0.07, 6);
    }
    b.shape(PAINT.canvas, new THREE.CylinderGeometry(3.4, 3.4, 0.05, 40), { x: DISC.x, y: 0.05, z: DISC.z });
    b.shape(PAINT.cream, new THREE.CylinderGeometry(2.2, 2.2, 0.06, 36), { x: DISC.x, y: 0.075, z: DISC.z });
    b.shape(PAINT.canvas, new THREE.CylinderGeometry(1, 1, 0.07, 28), { x: DISC.x, y: 0.1, z: DISC.z });

    this.stops.push(
      { x: 0, y: 0, z: 2.2, radius: 3.4 }, { x: 0, y: 0, z: 19.5, radius: 3.4 }, { x: 0, y: 5.4, z: 36, radius: 3.6 }, { x: 0, y: 3.4, z: 69, radius: 4 },
      { x, y: top, z, radius: 3.6 }, ...HOOPS.map(([hx, hy, hz]) => ({ x: hx, y: hy - 1, z: hz, radius: 2.9 })), { x: DISC.x, y: 0, z: DISC.z, radius: 4 },
    );
  }

  private arm(): Build {
    const b = new Build(), long = CRANE.arm;
    b.box(PAINT.yellow, long * 2 + 0.6, 0.26, 0.3, { y: 0.1 }).pole(PAINT.iron, 0.42, 0.7, { y: -0.2 }, 0.42, 12).pole(PAINT.iron, 0.09, 2.2, { y: 0.3 }, 0.05, 6);
    for (const s of [1, -1]) {
      const chain = -CRANE.drop - 0.27;
      b.pole(PAINT.iron, 0.03, chain, { x: s * long, y: -chain }, 0.03, 5).ring(PAINT.ring, 0.3, 0.06, { x: s * long, y: CRANE.drop });
      const cable = Math.hypot(long, 2.1);
      b.pole(PAINT.iron, 0.02, cable, { x: 0, y: 2.4, roll: s * (Math.PI / 2 + Math.atan2(2.1, long)) * -1, ghost: true }, 0.02, 4);
      // Sails of cloth: a mill as much as a crane.
      b.box(PAINT.canvas, long * 0.5, 0.9, 0.03, { x: s * long * 0.52, y: 0.36, ghost: true });
    }
    return b;
  }

  step(dt: number): void {
    this.angle += this.spin * dt;
    const { body } = this.crane;
    body.setNextKinematicRotation(TURN.setFromAxisAngle(UP, this.angle));
    for (const { target, local } of this.rings) target.at.copy(local).applyQuaternion(TURN).add(PIVOT);
  }

  after(): void { for (const one of this.mobiles) if (!one.body.isSleeping()) this.capture(one); }

  update(dt: number, alpha: number): void {
    for (const { mesh, before, at, turnBefore, turn } of this.mobiles) { mesh.position.lerpVectors(before, at, alpha); mesh.quaternion.slerpQuaternions(turnBefore, turn, alpha); }
  }
}
const UP = new THREE.Vector3(0, 1, 0), TURN = new THREE.Quaternion();
export const CRANE = { x: 0, z: 87, top: 19.5, arm: 8.5, drop: -1.6 };
const PIVOT = new THREE.Vector3(CRANE.x, CRANE.top, CRANE.z);
export const TOWER = { x: -15.5, z: 87, top: 13 };
export const HOOPS = [[-16.5, 11.6, 71], [-18.5, 8.6, 52], [-20.5, 5.4, 34]] as const;
export const DISC = { x: -22, z: 17 };
