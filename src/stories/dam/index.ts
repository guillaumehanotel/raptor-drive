import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Load } from '../../adventure/tools/carry';
import type { Hitch } from '../../adventure/tools/winch';
import { Builder, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import type { Kit, Near } from '../../canton/sites';
import { fetchModel } from '../../quarter/ensemble';
import { pool } from '../../quarter/parts-e';
import { letters } from '../letters';
import { Tale } from '../tale';
import { type Afar, falling, running } from './afar';
import { ARM, BARREL, BASIN, BAYS, BOAT, crest, DESK, EDGE, FIST, FLOOR, type Frame, GATE, GUTTER, LIFT, pave, PIPE, PORTAL, RINGS, ROOM, SEAT, SLIDE, slide, TANK, TAP, TOWERS, WHEEL } from './plan';
import { Root } from './root';
import { Surge } from './surge';

const DUST = new THREE.Color(0xd9b98a), FOAM = new THREE.Color(0xe4f5f2), EARTH = new THREE.Color(0xb98a5c), UP = new THREE.Vector3(0, 1, 0);
const ease = (t: number): number => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, near = (v: number, to: number, by: number): number => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/** One end of a root somebody pulls: what it gives, what it takes back. */
interface Tug { root: Root; hitch: Hitch; collar: THREE.Object3D; /** N and where to, during the last step. */ force: number; way: THREE.Vector3; dir: THREE.Vector3; /** m/s. */ speed: number; /** s it holds its breath. */ breath: number; /** m it came. */ out: number; /** N, without the jolts. */ felt: number; /** s it has been strained. */ strained: number; phase: 'calm' | 'swell' | 'yank' | 'tired'; left: number; heave: number; /** m. */ goals: readonly number[]; /** N under which nothing moves. */ hold: number; wet: () => boolean }

/** The dam that was thirsty. What is where, and the three times it is asked to let go: plan.ts. */
class Dam extends Tale {
  private frame!: Frame; private afar!: Afar;
  private arm!: Root; private tap!: Root; private fist!: Root;
  private readonly tugs: { arm?: Tug; tap?: Tug } = {};
  private readonly solid: { arm?: RAPIER.RigidBody; tap?: RAPIER.RigidBody; fist?: RAPIER.RigidBody } = {};
  private readonly blooms: { root: Root; t: number; group: THREE.Object3D; size: number; open: number }[] = [];
  private gate!: THREE.Object3D; private gateBody!: RAPIER.RigidBody; private leaf!: THREE.Object3D; private wheel!: THREE.Object3D; private vane!: THREE.Object3D; private tapWheel!: THREE.Object3D; private box!: THREE.Object3D; private boat!: THREE.Object3D; private surge!: Surge;
  private readonly wet: Record<'trough' | 'start' | 'drain' | 'root' | 'cup' | 'spill' | 'basin' | 'spout' | 'bucket', THREE.Object3D> = {} as never;
  private cage!: { group: THREE.Object3D; body: RAPIER.RigidBody; at: THREE.Vector3; before: THREE.Vector3; s: number; to: number };
  private bucket!: { group: THREE.Object3D; load: Load; full: boolean; fallen: number };
  private readonly clouds: { at: THREE.Vector3; left: number }[] = [];
  // What goes on by itself. s since it started, or -1.
  private drunk = -1; private poured = -1; private rush = -1; private freed = -1; private shared = -1;
  private falls = 0; private open = 0; private turning = 0; private flows = false; private aside = 0; private vaneAt = 0; private filled = 0; private clock = 0; private told = '';
  private readonly view = new THREE.Vector3(); private readonly me = new THREE.Vector3(); private readonly spare = new THREE.Vector3(); private readonly other = new THREE.Vector3();

  static async raise(kit: Kit): Promise<Dam> { const dam = new Dam(kit, 'dam', 'dam-root'); try { await dam.build(); } catch (error) { dam.dispose(); throw error; } return dam; }

  // ---- What was done
  private is(what: 'met' | 'watered' | 'crest' | 'fist' | 'valve' | 'freed'): boolean { return this.done || this.kit.memory.get(what, false); }
  private mark(what: 'met' | 'watered' | 'crest' | 'fist' | 'valve' | 'freed'): void { this.kit.memory.set(what, true); }
  override get state(): 0 | 1 | 2 | 3 { return this.done ? 3 : this.is('valve') ? 2 : this.is('crest') ? 1 : 0; }
  private at(x: number, y: number, z: number): THREE.Vector3 { return this.frame.out(x, y, z); }
  private ground(x: number, z: number): number { const p = this.at(x, 0, z); return this.kit.canton.country.land.height(p.x, p.z) - this.frame.at.y; }

  // ---- Building
  private async build(): Promise<void> {
    const { kit, group, stage: { world } } = this;
    this.afar = kit.canton.works.barrage!; this.frame = this.afar.frame;
    this.weather();
    const { frame: { at, heading, quaternion } } = this, holder = this.holder;
    holder.position.copy(at); holder.quaternion.copy(quaternion); group.add(holder); group.visible = false;
    // A bay sharpens as a whole: cut by lengths, a close one beside a coarse one leaves the sky between the two.
    for (const name of [...BAYS.filter((k) => k !== 0 && k !== 1 && k !== 3).map((k) => `bay${k}`), 'breach', 'lodge', 'weir', 'gourds', 'gallery', 'rails', 'mouths']) { await this.part(`stories.dam.${name}`, at, heading, { lit: name !== 'gourds', cell: /^bay|breach|lodge/.test(name) ? Infinity : undefined }); await kit.frame(); }
    await this.part('stories.dam.flume', at, heading, { solid: false }); await this.part('stories.dam.brim', at, heading, { sharp: false }); await this.part('stories.dam.pipe', at, heading); await this.part('stories.dam.barrel', at, heading, { sharp: false });
    await kit.frame();
    for (const z of TOWERS) { const c = crest(z); await this.part('stories.dam.tower', this.at(c.x - 9, c.y, z), heading + c.yaw); }
    await this.part('stories.dam.portal', this.at(PORTAL.x, PORTAL.y, 0), heading); await this.part('stories.dam.trough', this.at(...ARM.trough), heading, { sharp: false });
    await this.part('stories.dam.basin', this.at(BASIN.at[0], this.ground(BASIN.at[0], BASIN.at[2]) - 0.1, BASIN.at[2]), heading);
    await this.part('stories.dam.desk', this.at(DESK.at[0], pave(DESK.at[1]), DESK.at[1]), heading + DESK.face);
    await kit.frame();
    this.floors();
    await this.roots(); await kit.frame();
    await this.things(); await kit.frame();
    this.water();
    this.folks();
    this.steps();
    this.keep(() => { this.afar.hide(false); });
    await this.bake((x, z) => kit.canton.country.land.height(x, z), 0.6);
    this.resume(); void this.afar.sow();
    const mine = this.wheels; this.stage.ground.decks.push(mine); this.keep(() => { const { decks } = this.stage.ground, k = decks.indexOf(mine); if (k >= 0) decks.splice(k, 1); });
    this.live({ step: (dt) => this.move(dt), update: (dt, alpha) => this.draw(dt, alpha) });
    void world;
    group.visible = true; this.afar.hide(true);
  }
  /** Everything that moves lies in the frame of the dam. */
  private readonly holder = new THREE.Group();
  /** How the place feels: dust, then sap. */
  private weather(): void { const t = this.done || this.is('freed') ? 1 : this.is('valve') ? 0.35 : this.is('crest') ? 0.15 : 0; this.mood.set({ uGrow: 0.35 + 0.65 * t, uLife: 0.25 + 0.75 * t, uMoss: 0.05 + 0.5 * t, uSandy: 0.4 - 0.22 * t, uGrime: 0.24 - 0.06 * t }); }
  private readonly wheels = (x: number, z: number, y: number): number | undefined => {
    const p = this.frame.in(this.other.set(x, y, z), this.other);
    if (Math.abs(p.z - SLIDE.z) < SLIDE.half + 0.6 && p.x > EDGE - 0.4 && p.x < SLIDE.to) { const level = slide(p.x); return p.y > level - 2 ? level + this.frame.at.y : undefined; }
    if (p.x > 5.4 && p.x < EDGE && p.z > -190 && p.z < 123 && p.y > -2.5) return crest(p.z).y + FLOOR + this.frame.at.y;
    return undefined;
  };
  private fixed(...shapes: RAPIER.ColliderDesc[]): RAPIER.RigidBody { const { stage: { world }, frame: { at, quaternion } } = this, body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z).setRotation(quaternion)); for (const one of shapes) world.createCollider(one, body); this.keep(() => { if (world.getRigidBody(body.handle)) world.removeRigidBody(body); }); return body; }
  private moving(x: number, y: number, z: number): RAPIER.RigidBody { const { stage: { world }, frame: { quaternion } } = this, p = this.at(x, y, z), body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z).setRotation(quaternion)); this.keep(() => world.removeRigidBody(body)); return body; }
  /** What one drives and walks on, smooth: the promenade, the spillway and its walls, the floor of the room. */
  private floors(): void {
    const strip = (rows: P3[][]): RAPIER.ColliderDesc => { const points = rows.flat(2), index: number[] = []; for (let k = 1; k < rows.length; k++) { const v = k * 2; index.push(v - 2, v - 1, v, v - 1, v + 1, v, v - 2, v, v - 1, v - 1, v, v + 1); } return RAPIER.ColliderDesc.trimesh(new Float32Array(points), new Uint32Array(index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9); };
    const promenade: P3[][] = [], run: P3[][] = [], z0 = SLIDE.z;
    for (let z = -190; z <= 124; z += 8) { const { x, y } = crest(z); promenade.push([[x + 5.6, y + FLOOR, z], [x + EDGE + 0.3, y + FLOOR, z]]); }
    for (let x = EDGE - 0.3; x <= SLIDE.to; x += 1.5) run.push([[x, slide(x), z0 - SLIDE.half - 0.1], [x, slide(x), z0 + SLIDE.half + 0.1]]);
    // They lean out a little, without a joint: a truck slides along them.
    const walls = [-1, 1].map((side) => { const rows: P3[][] = []; for (let x = EDGE + 1; x <= SLIDE.to; x += 1.5) { const low: P3 = [x, slide(x) - 0.4, z0 + side * (SLIDE.half - 0.1)], high: P3 = [x, slide(x) + 2.1, z0 + side * (SLIDE.half + 0.25)]; rows.push(side < 0 ? [high, low] : [low, high]); } return strip(rows).setFriction(0.04).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min); });
    for (const [x, half] of [[18, 3], [31.5, 1.6], [46.6, 2.4], [62.5, 2.7], [78.3, 2.4], [96, 7]]) { const top = slide(x + half) - 1.5; walls.push(RAPIER.ColliderDesc.cuboid(half, (top + 70) / 2, SLIDE.half + 0.8).setTranslation(x, (top - 70) / 2, z0)); }
    const { x: [x0, x1], y, z: [a, c] } = ROOM;
    // From the promenade into the cage without a gap for a boot; there only while the cage is.
    const sill = (x0: number, y0: number, x1: number, y1: number) => strip([-1.05, 1.05].map((z): P3[] => [[x0, y0, LIFT.z + z], [x1, y1, LIFT.z + z]])), brink = crest(LIFT.z).y + FLOOR, [first] = LIFT.stops;
    this.sill = this.fixed(sill(EDGE - 0.35, brink + 0.004, first[0] - LIFT.half + 0.03, first[1] + 0.012));
    this.fixed(strip(promenade), strip(run), ...walls, RAPIER.ColliderDesc.cuboid((14.6 - x0) / 2 + 0.2, 0.5, (c - a) / 2 + 0.2).setTranslation((14.6 + x0) / 2, y - 0.5, (a + c) / 2).setFriction(0.9), RAPIER.ColliderDesc.cuboid(1.1, 0.5, 1.4).setTranslation(13.4, y - 0.5, 20.6)); void x1;
  }

  private async piece(name: string, x: number, y: number, z: number, yaw = 0, to: THREE.Object3D = this.holder): Promise<THREE.Object3D> { const one = new Model(await fetchModel(`stories.dam.${name}`), this.mood, this.materials); this.others.push(one); to.add(one.group); one.group.position.set(x, y, z); one.group.rotation.y = yaw; return one.group; }
  private async roots(): Promise<void> {
    const { kit, mood, materials, holder } = this, model = async (name: string) => { const one = new Model(await fetchModel(`stories.dam.${name}`), mood, materials); this.others.push(one); return one; };
    const make = async (name: string, line: readonly P3[], grip: number, away = true) => { const [a, c] = [await model(name), away ? await model(`${name}.far`) : null]; await kit.frame(); const root = new Root(a, c, line, grip); holder.add(root.group); await kit.frame(); return root; };
    this.arm = await make('arm', ARM.line, ARM.grip); this.tap = await make('tap', TAP.line, TAP.grip); this.fist = await make('fist', FIST.line, 0.5, false);
    this.tap.bell = 0.17; this.arm.bell = 0.2;
    for (const [root, list] of [[this.arm, [[0.3, 0.9], [0.52, 1.2], [0.72, 1.0], [0.98, 1.3]]], [this.tap, [[0.16, 2.6], [0.27, 2.1], [0.4, 2.3], [0.5, 1.7], [0.62, 1.4], [0.99, 2.4]]], [this.fist, [[0.3, 0.45], [0.99, 0.6]]]] as const) for (const [t, size] of list) { const own = await this.piece('bloom', 0, 0, 0, t * 40); own.visible = false; this.blooms.push({ root, t, group: own, size, open: 0 }); }
    for (const root of [this.arm, this.tap, this.fist]) root.draw(0, this.view);
    // The rings the cable takes.
    const tug = (root: Root, collar: THREE.Object3D, goals: readonly number[], hold: number, grasp: number, wet: () => boolean): Tug => {
      const one = {} as Tug, hitch: Hitch = { kind: 'loose', at: new THREE.Vector3(), name: 'à la racine', grasp, supple: true, pulled: (force, way) => { if (force <= one.force) return; one.force = force; const { s, c } = { s: Math.sin(this.frame.heading), c: Math.cos(this.frame.heading) }; one.way.set(way.x * c - way.z * s, way.y, way.x * s + way.z * c); } };
      return Object.assign(one, { root, hitch, collar, force: 0, way: new THREE.Vector3(), dir: new THREE.Vector3(goals.length > 1 ? 1 : 0, 0, goals.length > 1 ? -0.4 : -1).normalize(), speed: 0, breath: 1, out: 0, felt: 0, strained: 0, phase: 'calm' as const, left: 0, heave: 0, goals, hold, wet });
    };
    if (!this.is('crest')) this.tugs.arm = tug(this.arm, await this.piece('collar-arm', 0, 0, 0), [ARM.reach], 700, 4.8, () => this.is('watered') && this.drunk < 0);
    if (!this.is('freed')) this.tugs.tap = tug(this.tap, await this.piece('collar-tap', 0, 0, 0), TAP.heaves, 2600, 3.8, () => this.is('valve') && this.rush < 0);
    for (const one of [this.tugs.arm, this.tugs.tap]) if (one) { this.ring(one); this.hands.winch.hitch(one.hitch); this.keep(() => this.hands.winch.unhitch(one.hitch)); }
    if (!this.is('crest')) this.solid.arm = this.fixed(...this.arm.solids((t) => 0.95 - 0.6 * t));
    if (!this.is('fist')) this.solid.fist = this.fixed(...this.fist.solids((t) => 0.3 - 0.12 * t));
    this.solid.tap = this.fixed(...this.tap.solids((t) => 2.1 - 1.75 * t ** 0.8, this.is('freed') ? 0.42 : 1));    // The piece of root that wears the ring does not hide it from the lasso.
    for (const [one, solid] of [[this.tugs.arm, this.solid.arm], [this.tugs.tap, this.solid.tap]] as const) if (one && solid) {
      let near = Infinity;
      for (let i = 0; i < solid.numColliders(); i++) { const piece = solid.collider(i), far = this.spare.copy(piece.translation() as THREE.Vector3).distanceTo(one.hitch.at); if (far < near) [near, one.hitch.collider] = [far, piece]; }
    }
  }
  private ring({ root, hitch, collar }: Tug): void { const p = root.at(root.grip, this.spare); collar.position.copy(p); collar.quaternion.setFromUnitVectors(this.other.set(1, 0, 0), root.way(root.grip)); const own = root.line[Math.round(root.grip * (root.line.length - 1))]; this.frame.out(own.x + root.push.x, own.y + root.push.y + 0.4, own.z + root.push.z, hitch.at); } // without its shiver: a cable is stiff

  private async things(): Promise<void> {
    const { stage: { world }, hands: { carry, belt } } = this, floor = this.ground(BASIN.at[0], BASIN.at[2]) - 0.1;
    this.gate = await this.piece('gate', EDGE + 0.1, slide(SLIDE.from) - 0.03, GATE.z);
    this.gateBody = this.moving(EDGE + 0.1, slide(SLIDE.from) - 0.03, GATE.z); world.createCollider(RAPIER.ColliderDesc.cuboid(0.12, GATE.tall / 2, GATE.wide / 2 - 0.1).setTranslation(0, GATE.tall / 2, 0), this.gateBody);
    this.leaf = await this.piece('leaf', PORTAL.x + 0.2, PORTAL.y, 0);
    this.wheel = await this.piece('wheel', WHEEL.at[0] - 0.3, WHEEL.at[1], WHEEL.at[2], Math.PI / 2); this.vane = await this.piece('vane', GUTTER.fork[0], GUTTER.y + 0.02, GUTTER.fork[2]);
    const spout = this.spout; this.tapWheel = await this.piece('tap-wheel', spout[0], spout[1] + 0.24, spout[2], 2.4);
    this.box = await this.piece('letterbox', TAP.line[11][0], floor + 0.22, TAP.line[11][2], 1.2);
    this.boat = await this.piece('boat', 0, 0, 0); this.moor(this.is('freed') ? 1 : 0); this.surge = new Surge((x, z) => this.ground(x, z), this.mood, this.materials); this.others.push(this.surge.model); this.holder.add(this.surge.model.group);
    const rider = await this.piece('cage', 0, 0, 0), at = new THREE.Vector3(...this.rail(0)), body = this.moving(at.x, at.y, at.z), h = LIFT.half;
    for (const [hx, hy, hz, x, y, z] of [[h, 0.14, h, 0, -0.14, 0], [h, 0.5, 0.04, 0, 0.5, h - 0.05], [0.04, 0.5, h, h - 0.05, 0.5, 0], [h, 0.05, h, 0, 2.6, 0]]) world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(1), body);
    // Shut on its two open sides while it moves: nobody is caught under the edge of a floor.
    this.doors = ([[0.04, 1.3, h, -h - 0.08, 1.3, 0], [h, 1.3, 0.04, 0, 1.3, -h - 0.08]] as const).map(([hx, hy, hz, x, y, z]) => { const door = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0), body); door.setEnabled(false); return door; });
    this.cage = { group: rider, body, at, before: at.clone(), s: 0, to: 0 };
    // The bucket of Léonie: it is hers from the start, he only borrows it.
    const pail = await this.piece('bucket', 0, 0, 0), water = await this.piece('bucket-water', 0, 0, 0, 0, pail), p = this.at(BARREL[0] + 1.5, FLOOR + 0.25, BARREL[2] + 0.5), own = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setLinearDamping(0.4).setAngularDamping(2));
    world.createCollider(RAPIER.ColliderDesc.cylinder(0.2, 0.23).setMass(6).setFriction(0.9), own);
    this.wet.bucket = water; water.visible = false;
    const load: Load = { body: own, half: new THREE.Vector3(0.24, 0.2, 0.24), name: 'le seau' };
    this.bucket = { group: pail, load, full: false, fallen: 0 };
    if (!this.is('freed')) carry.add(load);
    this.keep(() => { carry.remove(load); world.removeRigidBody(own); });
    for (const [x, y, z] of RINGS) { const spot = this.at(x, y, z), aim = { kind: 'anchor' as const, at: spot, reach: 26 }; belt.aim(aim); this.keep(() => belt.forget(aim)); }
    this.rings();
  }
  /** What the hook takes: rings of brass on the wall. */
  private rings(): void {
    const b = new Builder();
    for (const [x, y, z] of RINGS) b.at([x, y, z], 0, () => { b.tube(Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return [0, Math.sin(a) * 0.26, Math.cos(a) * 0.26] as P3; }), 0.055, 7, { color: 0xf0b81e, kind: 'metal', wear: 0.05, ghost: true }); b.tube([[-1.1, 0.26, 0], [0, 0.26, 0]], 0.07, 6, { color: 0x4a3530, kind: 'metal', wear: 0.2, ghost: true }); });
    const one = new Model(b, this.mood, this.materials); this.others.push(one); this.holder.add(one.group);
  }
  /** Lying in the sand on its side, or up on the river: `f` of the way. It pulls at its rope and nods. */
  private moor(f: number): void {
    const { boat, clock } = this, [x, z] = BOAT.at, dry = this.bedOf ??= this.ground(x, z), wet = this.afar.level(x, z) - 0.24, nod = f * Math.sin(clock * 1.1);
    boat.position.set(x + 0.12 * nod, dry - 0.3 + (wet - dry + 0.3) * f + 0.035 * f * Math.sin(clock * 1.7), z);
    boat.rotation.set(0.02 * f * Math.sin(clock * 1.35) - 0.05 * (1 - f), BOAT.yaw + 0.55 * (1 - f) + 0.05 * f * Math.sin(clock * 0.43), 0.42 * (1 - f) + 0.045 * nod, 'YXZ');
    const on = f > 0 && f < 1 ? -1 : f; // nobody leans on it while it goes up
    if (on !== this.moored) { this.moored = on; if (this.hull) this.stage.world.removeRigidBody(this.hull); this.hull = undefined; if (on >= 0) { boat.updateMatrix(); this.hull = this.fixed(RAPIER.ColliderDesc.cuboid(0.8, 0.36, 2.2).setTranslation(x, boat.position.y + 0.4, z).setRotation(boat.quaternion)); } }
  }
  private bedOf?: number; private moored = -2; private hull?: RAPIER.RigidBody;
  private get spout(): P3 { const [x, , z] = GUTTER.start; return [x - 0.55, ROOM.y + 1.15, z + 0.5]; }

  /** Everything wet, dry for now. */
  private water(): void {
    const own = (draw: (b: Builder) => void): THREE.Object3D => { const b = new Builder(); draw(b.reseed(6)); const one = new Model(b, this.mood, this.materials); this.others.push(one); this.holder.add(one.group); for (const mesh of one.group.children) mesh.castShadow = false; one.group.visible = false; return one.group; };
    const flat: { color: number; kind: 'water'; ghost: true } = { color: 0x3fb8bd, kind: 'water', ghost: true }, trickle = ([x0, , z0]: readonly number[], [x1, , z1]: readonly number[]) => (b: Builder) => { const l = Math.hypot(x1 - x0, z1 - z0); b.at([x0, GUTTER.y + 0.15, z0], Math.atan2(x1 - x0, z1 - z0), () => { b.sheet((u, v) => [(0.5 - u) * 0.4, 0.014 * Math.sin(v * 19), v * (l + 0.12)], 3, 12, 0.02, flat); for (let k = 0; k * 0.9 < l; k++) running(b, (u, v) => [(0.5 - u) * 0.4, 0.02 + 0.05 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI), Math.min(l + 0.12, k * 0.9 + v * 1.05)], 4, 4, 0.2, 0.75);
      // It leaks at every joint, on both sides: one sees where it goes without looking into it.
      for (let k = 0; k < 5; k++) for (const side of [-1, 1]) { const at = l * (0.1 + 0.19 * k) + 0.09 * side; falling(b, [[side * 0.27, 0.0, at], [side * 0.31, -0.04, at], [side * 0.33, ROOM.y - GUTTER.y - 0.14, at]], (t) => 0.07 + 0.09 * ((k * 3 + side + 5) % 4) / 3 + 0.05 * t); } }); };
    const [sx, sy, sz] = this.spout, floor = this.ground(BASIN.at[0], BASIN.at[2]) - 0.1, [ex, ey, ez] = PIPE[PIPE.length - 1], { drain, trough, start, fork } = GUTTER;
    this.wet.trough = own((b) => b.at([ARM.trough[0], ARM.trough[1] + 0.02, ARM.trough[2]], 0, () => b.sheet((u, v) => [(0.5 - u) * 1.0, 0, (v - 0.5) * 2.0], 4, 6, 0.02, flat)));
    this.wet.start = own((b) => { trickle(start, fork)(b); falling(b, [[sx + 0.02, sy, sz], [sx + 0.2, sy - 0.06, sz - 0.15], [sx + 0.36, GUTTER.y + 0.08, sz - 0.3]], () => 0.16, [0.7, 0, 0.7]); });
    this.wet.drain = own((b) => { trickle(fork, drain)(b); falling(b, [[drain[0] + 0.02, GUTTER.y + 0.1, drain[2]], [drain[0] + 0.24, GUTTER.y - 0.05, drain[2] + 0.24], [drain[0] + 0.3, ROOM.y, drain[2] + 0.32]], (t) => 0.3 + 0.2 * t, [0.7, 0, -0.7]); });
    this.wet.root = own((b) => { trickle(fork, trough)(b); falling(b, [[trough[0], GUTTER.y + 0.1, trough[2]], [trough[0] - 0.2, GUTTER.y - 0.05, trough[2] - 0.2], [trough[0] - 0.24, ROOM.y + 0.5, trough[2] - 0.24]], () => 0.3, [0.7, 0, -0.7]); });
    this.wet.cup = own((b) => b.at([-1.15, ROOM.y + 0.5, 26.75], 0, () => pool(b, 0, 0.54)));
    this.wet.spill = own(() => {}); this.wet.basin = own((b) => b.at([BASIN.at[0], 0, BASIN.at[2]], 0, () => pool(b, 0, BASIN.r - 0.1))); this.wet.basin.position.y = floor + 0.25;
    this.wet.spout = own((b) => falling(b, [[ex, ey, ez], [ex, ey - 0.8, ez - 0.05], [ex, floor + 0.9, ez - 0.1]], (t) => 0.7 + 0.5 * t));
  }

  // ---- Who is there
  private folks(): void {
    const { kit } = this, seated = (p: P3): [number, number, number] => { const q = this.at(...p), { at } = this.site; return [q.x - at.x, q.z - at.z, q.y - at.y]; }, face = (yaw: number) => this.frame.heading + yaw - this.site.heading, own = (x: number, z: number): P3 => { const { at, face: a } = { at: DESK.at, face: DESK.face }; return [at[0] + x * Math.cos(a) + z * Math.sin(a), pave(at[1]), at[1] - x * Math.sin(a) + z * Math.cos(a)]; };
    this.person('ambroise', { at: seated(own(0.1, -1.0)), face: face(DESK.face), act: 'serve', present: () => (!this.is('crest') || this.done) && !this.lingers });
    this.person('ambroise', { at: seated([5.2, ROOM.y, 25.4]), face: face(-1.9), act: 'watch', holds: 'lantern', present: () => this.is('crest') && !this.is('freed') });
    const end = this.ground(SEAT.end[0], SEAT.end[2]);
    this.person('ambroise', { at: seated([SEAT.end[0], end, SEAT.end[2]]), face: face(-0.9), act: 'water', present: () => this.is('freed') && this.lingers });
    if (this.done) return;
    this.mind('wall', { at: this.at(12, -18, 0), within: 460, cone: 0.42, time: 0.8 }, () => { if (!this.is('met')) this.cue('dam', 'phone'); });
    void kit;
  }

  // ---- What can be done
  private steps(): void {
    const { hands: { carry, health }, stage: { sound } } = this, floor = this.ground(BASIN.at[0], BASIN.at[2]);
    // Crest: the barrel, the bucket, the trough.
    this.act({ at: this.at(BARREL[0] + 1.0, FLOOR, BARREL[2]), reach: 2.2, weight: 1.3, hold: 0.7, label: 'Remplir le seau', ready: () => carry.load === this.bucket.load && !this.bucket.full, run: () => { this.bucket.full = true; this.wet.bucket.visible = true; sound.play('water', this.at(...BARREL), 0.7, 20, 1.2); } });
    this.act({ at: this.at(ARM.trough[0], FLOOR, ARM.trough[2]), reach: 2.7, weight: 1.2, hold: 0.8, label: () => (this.carrying ? 'Verser le seau' : 'Verser de son eau'), ready: () => !this.is('watered') && this.is('met') && (carry.load ? this.carrying : health.water > 1), run: () => { this.give(); this.mark('watered'); this.drunk = 0; this.weather(); } });
    // The cage.
    // Half way it goes both ways: where his truck waits as soon as he steps in, the other way from the far rail.
    const far = () => this.cage.to === 1 && this.me.z > LIFT.z + 0.35, says = (to: number) => (to > this.cage.to ? 'Descendre' : 'Remonter'), next = () => (this.cage.to === 1 ? (!this.is('crest') || (this.is('valve') && this.frame.in(this.stage.vehicle.chassis.translation(), this.spare).y > -20) ? 0 : 2) : this.cage.to && !(this.is('crest') && !this.is('valve')) ? 0 : 1);
    this.lever = this.act({ at: new THREE.Vector3(), reach: 2.1, weight: 0.3, label: () => says(next()), ready: () => this.rests && this.aboard && !far(), run: () => { if (!this.is('crest') && !this.cage.to) return this.refuse(); this.send(next()); } }).at;
    this.handle = this.act({ at: new THREE.Vector3(), reach: 2.1, weight: 0.3, label: () => says(2 - next()), ready: () => this.rests && this.aboard && far(), run: () => this.send(2 - next()) }).at;
    // Whoever fell off the wall goes back up by it, whatever was done above.
    for (const [n, [x, y]] of LIFT.stops.entries()) this.act({ at: this.at(n === 2 ? x + 2.6 : n ? x + 0.3 : x - 3, y, n === 1 ? LIFT.z - 2.2 : LIFT.z - (n ? 1.6 : 1)), reach: n === 2 ? 3.6 : 1.9, label: 'Appeler la nacelle', ready: () => (n > 0 || this.is('crest')) && this.rests && !this.aboard && this.cage.to !== n, run: () => this.send(n) });
    // The room.
    const tap = new THREE.Vector3(...this.spout), fork = GUTTER.fork;
    this.act({ at: this.at(tap.x + 0.5, ROOM.y, tap.z - 0.2), reach: 1.7, weight: 0.3, label: () => (this.flows ? 'Fermer le robinet' : 'Ouvrir le robinet'), ready: () => !this.is('fist'), run: () => { this.flows = !this.flows; sound.play('latch', this.at(tap.x, tap.y, tap.z), 0.5, 20, 1.2); } });
    this.act({ at: this.at(fork[0] + 0.3, ROOM.y, fork[2]), reach: 1.6, weight: 0.35, label: 'Tourner l’aiguille', ready: () => !this.is('fist'), run: () => { this.aside = 1 - this.aside; sound.play('creak', this.at(fork[0], ROOM.y + 1, fork[2]), 0.6, 20, 1.3); } });
    this.act({ at: this.at(WHEEL.at[0] + 0.9, ROOM.y + 0.4, WHEEL.at[2] + 0.3), reach: 2.7, weight: 0.45, label: 'Tourner la vanne', ready: () => !this.is('valve') && this.poured < 0, run() {}, during: (dt) => {
      if (!this.is('fist')) { if (this.fist.shiver <= 0) { sound.play('creak', this.at(...WHEEL.at), 0.7, 24, 0.7); this.stage.hero.jolt = Math.max(this.stage.hero.jolt, 0.2); } this.fist.shiver = 0.05; this.squeeze = 0.5; return; }
      if (!this.open) this.cue('gate');
      this.turning = 0.15; this.open = Math.min(1, this.open + dt / 1.6);
      if (this.open >= 1) { this.mark('valve'); this.rush = 0; this.weather(); sound.play('rumble', this.at(...WHEEL.at), 0.9, 60, 0.7); sound.play('latch', this.at(...WHEEL.at), 0.8, 30, 0.5); }
    } });
    // The end: his bucket, hers, half and half.
    const spot = this.at(SEAT.bucket[0], this.ground(SEAT.bucket[0], SEAT.bucket[2]), SEAT.bucket[2]);
    this.act({ at: spot, reach: 2.6, weight: 0.6, hold: 0.8, label: 'Partager le seau', ready: () => this.is('freed') && !this.done && this.freed < 0 && this.shared < 0 && !this.memory.teller.busy, run: () => { this.shared = 0; this.regard(); this.cue('share'); sound.play('water', spot, 0.7, 24, 1.2); } });
    for (const place of [() => this.is('crest') ? this.somebody('ambroise')!.at : this.at(DESK.at[0], pave(DESK.at[1]), DESK.at[1])]) this.act({ at: this.post, reach: 3, weight: 0.8, hold: 0.4, label: 'Donner la lettre', ready: () => { this.post.copy(place()); return letters.for('ambroise') === 'letter-dam' && !this.memory.teller.busy; }, run: () => { if (this.cue('gives-letter')) letters.give('letter-dam'); } });
    // It comes when he whistles, by the way it is the only one to like.
    const road: THREE.Vector3[] = [this.at(-1, 0, 10), this.at(-1, 0, 62), this.at(1.5, 0, 76), this.at(7, 0.1, 82.4)];
    for (let x = 12; x < SLIDE.to; x += 9) road.push(this.at(x, slide(x), SLIDE.z));
    for (const [x, z] of [[118, 80], [122, 58], [104, 36], [86, 23], [68, 21], [50, 23], [33, 34]]) road.push(this.at(x, this.ground(x, z), z));
    let here = true; this.keep(() => { here = false; });
    this.hands.recall.road({ points: road, open: () => here && this.is('crest') });
    void floor;
  }
  private readonly post = new THREE.Vector3(); private lever = new THREE.Vector3(); private handle = new THREE.Vector3(); private squeeze = 0;
  /** The two of them and the bucket in the picture, as long as he does not look elsewhere by himself. */
  private regard(): void {
    const { hero, focus } = this.stage; if (hero.state !== 'walking') return;
    const him = this.at(SEAT.end[0], 0, SEAT.end[2]), a = Math.atan2(him.x - focus.x, him.z - focus.z), wall = Math.atan2(this.at(0, 0, 0).x - him.x, this.at(0, 0, 0).z - him.z);
    // The wall and its water behind them, neither hiding the other: never from over the basin.
    const [yaw] = [wall - 0.55, wall, wall + 0.55].sort((m, n) => Math.abs(Math.sin(n - a)) - Math.abs(Math.sin(m - a)));
    this.gaze = { yaw, last: hero.camera.yaw, left: 3 };
  }
  private follow(dt: number): void {
    const { gaze } = this, { hero } = this.stage, { camera } = hero;
    if (!gaze) return;
    if ((gaze.left -= dt) <= 0 || hero.state !== 'walking' || Math.abs(camera.yaw - gaze.last) > 1e-3) { this.gaze = null; return; }
    const ease = 1 - Math.exp(-2.6 * dt), off = Math.atan2(Math.sin(gaze.yaw - camera.yaw), Math.cos(gaze.yaw - camera.yaw)), most = 1.8 * dt;
    camera.yaw += THREE.MathUtils.clamp(off * ease, -most, most); camera.pitch += (-0.2 - camera.pitch) * ease; gaze.last = camera.yaw;
  }
  private gaze: { yaw: number; last: number; left: number } | null = null;
  private get carrying(): boolean { return this.hands.carry.load === this.bucket.load && this.bucket.full; }
  /** What he pours: the bucket, or his own water. */
  private give(): void {
    const { hands: { health }, stage: { sound } } = this;
    if (this.carrying) { this.bucket.full = false; this.wet.bucket.visible = false; } else health.water = Math.max(1, health.water - 1);
    sound.play('water', null, 0.8, 24, 1.1);
  }
  private get rests(): boolean { return this.cage.s === this.cage.to; }
  private get aboard(): boolean { const p = this.me, { at } = this.cage; return Math.abs(p.x - at.x) < 0.9 && Math.abs(p.z - at.z) < 0.9 && Math.abs(p.y - at.y) < 0.9; }
  private refuse(): void { const { at } = this.cage; this.stage.sound.play('creak', this.at(at.x, at.y + 2, at.z), 0.8, 24, 0.6); this.stage.hero.jolt = 0.3; this.arm.shiver = 0.05; }
  private send(to: number): void { this.cage.to = to; const { at } = this.cage; this.stage.sound.play('latch', this.at(at.x, at.y + 1, at.z), 0.7, 24, 0.8); }
  private doors: RAPIER.Collider[] = []; private sill!: RAPIER.RigidBody;
  /** Where the cage is, `s` stops from the top. */
  private rail(s: number): P3 { const { stops, z } = LIFT, k = Math.min(stops.length - 2, Math.floor(s)), t = s - k; return [stops[k][0] + (stops[k + 1][0] - stops[k][0]) * t, stops[k][1] + (stops[k + 1][1] - stops[k][1]) * t, z]; }

  /** As it was left. */
  private resume(): void {
    const { arm, tap, fist } = this;
    if (this.is('watered')) { arm.fresh = 1; arm.plump = 0.12; this.wet.trough.visible = true; this.wet.trough.position.y = 0.3; }
    if (this.is('crest')) { this.falls = 1; arm.gone = 0.45; }
    if (this.is('fist')) { fist.fresh = 1; fist.gone = 0.72; this.wet.cup.visible = true; this.aside = this.vaneAt = 1; }
    if (this.is('valve')) { this.open = 1; this.filled = 1; tap.fresh = 0.55; tap.plump = 0.08; }
    if (this.is('freed')) { tap.fresh = 1; tap.plump = 0.14; tap.gone = 0.56; this.leaf.rotation.z = -1.5; this.afar.flood(1); void this.afar.sow().then(() => { if (!this.over) this.trunks(); }); this.box.position.set(66, this.ground(66, 15) - 0.16, 15); this.box.rotation.set(-0.22, 1.7, 0.16); }
    for (const one of this.blooms) one.open = one.root.fresh >= 1 ? 1 : 0;
    if (this.is('freed')) this.settleBucket();
    this.lingers = this.is('freed') && !this.done;
  }
  private settleBucket(): void { const { load, group } = this.bucket; this.hands.carry.remove(load); load.body.setEnabled(false); this.bucket.full = true; this.wet.bucket.visible = true; const [x, , z] = this.done && !this.lingers ? [DESK.at[0] - 1.2, 0, DESK.at[1] + 2.3] : SEAT.bucket; group.position.set(x, this.done && !this.lingers ? pave(z) : this.ground(x, z), z); group.rotation.set(0, 0.4, 0); group.visible = true; this.bucket.fallen = -1; }

  // ---- What happens
  /** Something pulls a root, or nothing does. */
  private haul(one: Tug, dt: number, tap: boolean): void {
    const { root, way, goals, dir } = one, { sound, hero } = this.stage, f = (one.felt += (one.force - one.felt) * Math.min(1, dt * 14)), wet = one.wet(), at = one.hitch.at;
    const goal = goals[Math.min(one.heave, goals.length - 1)], back = one.heave ? goals[one.heave - 1] : 0, floor = Math.max(-1.2, back - 1.5 - 0.7 * one.heave - (wet ? 0 : 1.2));
    one.force = 0;
    if (f > 500) { dir.lerp(way, Math.min(1, dt * 4)); dir.y = Math.max(-0.05, dir.y); dir.normalize(); }
    if (!tap && f > 900 && !this.kit.memory.get('hooked', false)) { this.kit.memory.set('hooked', true); this.cue('root'); }
    let aim = 0, soon = 6; // m/s it wants to go, and how fast it gets there
    if (one.phase === 'swell') { // it holds its breath: one sees it come
      root.drink = 0.2 + 0.8 * (1 - one.left / one.breath); root.gulp = 0.55; root.shiver = 0.04;
      if ((one.left -= dt) <= 0) { one.phase = 'yank'; one.left = 0.6; root.drink = -1; root.shiver = 0; sound.play('rumble', at, 1, 90, 1.1); sound.play('crack', at, 0.8, 70, 0.6); hero.jolt = Math.max(hero.jolt, 0.55); this.cloud(at, 26, 2.2); }
    } else if (one.phase === 'yank') {
      aim = one.out > floor ? -(wet ? 7 + 2 * one.heave : 6.5) : 0; soon = 12;
      if ((one.left -= dt) <= 0) { one.phase = 'tired'; one.left = wet ? 3.2 : 0.8; }
    } else {
      if (one.phase === 'tired' && (one.left -= dt) <= 0) one.phase = 'calm';
      if (!wet) {
        aim = ((f > 500 ? Math.min(0.55, f / 12000) : 0) - one.out) * 3;
        one.strained = f > 900 ? one.strained + dt : Math.max(0, one.strained - dt);
        if (one.strained > 1.15) { one.strained = 0; one.phase = 'swell'; one.left = one.breath = 0.5; sound.play('creak', at, 1, 60, 0.55); }
      } else if (f > one.hold) {
        aim = THREE.MathUtils.clamp((f - one.hold) / (tap ? 6500 : 2600), 0.25, 1) * (one.phase === 'tired' ? 2.1 : 1.35);
        root.shiver = 0.012; sound.loop('root strains', 'creak', at, 0.5, 60, 0.5 + 0.12 * (one.out / goal));
        if (one.out >= goal) {
          one.heave++;
          if (one.heave >= goals.length) return tap ? this.free() : this.yield();
          one.phase = 'swell'; one.left = one.breath = 0.85; sound.play('crack', at, 1, 80, 0.8); this.cloud(at, 18, 1.6);
        }
      } else { root.shiver = 0; aim = one.out > Math.max(0, back - 0.8) ? -0.35 : 0; }
    }
    one.speed += (aim - one.speed) * Math.min(1, dt * soon);
    one.out = THREE.MathUtils.clamp(one.out + one.speed * dt, -1.4, goal + 0.3);
    root.push.copy(dir).multiplyScalar(one.out);
  }
  private cloud(at: THREE.Vector3, count: number, wide: number): void { const { spray } = this.stage; for (let n = 0; n < count; n++) spray.puff(this.spare.set(at.x + (Math.random() - 0.5) * wide * 2, at.y + (Math.random() - 0.5) * wide, at.z + (Math.random() - 0.5) * wide * 2), this.other.set((Math.random() - 0.5) * 3, Math.random() * 2.4, (Math.random() - 0.5) * 3), n % 3 ? DUST : EARTH, 0.5, 2.2, 3.2, 0.5, 0.25); }
  private drop(what: 'arm' | 'tap' | 'fist'): void { const body = this.solid[what]; if (body) this.stage.world.removeRigidBody(body); this.solid[what] = undefined; }
  /** The arm lets the gate go. */
  private yield(): void {
    const { hitch, collar } = this.tugs.arm!;
    this.hands.winch.unhitch(hitch); this.tugs.arm = undefined; collar.visible = false; this.drop('arm');
    this.mark('crest'); this.weather();
    this.stage.sound.play('crack', this.at(9, 1, 84), 1, 80, 0.7); this.stage.sound.play('whoosh', this.at(4, 5, 74), 1, 70, 0.6); this.cloud(this.at(9, 1.5, 83), 26, 3);
  }
  /** And the great one lets the wall go. */
  private free(): void {
    const { hitch, collar } = this.tugs.tap!, { sound, hero } = this.stage;
    this.hands.winch.unhitch(hitch); this.tugs.tap = undefined; collar.visible = false; this.drop('tap');
    this.solid.tap = this.fixed(...this.tap.solids((t) => 2.1 - 1.75 * t ** 0.8, 0.42));
    this.mark('freed'); this.freed = 0; this.lingers = true; hero.jolt = 1;
    sound.play('crack', this.at(28, -56, 0), 1, 200, 0.5); sound.play('rumble', this.at(28, -56, 0), 1, 260, 0.6); sound.play('bang', this.at(28, -56, 0), 0.6, 160, 0.5);
    this.cloud(this.at(27, -57, 0), 60, 6);
    this.settleBucket();
  }
  /** A mouthful goes up from the end of a root to its foot, once each `every` s. */
  private swallow(root: Root, t: number, every: number, gulp: number): void { const p = (t % every) / every; root.gulp = gulp; root.drink = p < 0.75 ? 1 - p / 0.75 : -1; }

  private move(dt: number): void {
    const { cage, tugs, gateBody, stage: { sound, vehicle } } = this;
    this.clock += dt;
    if (tugs.arm) this.haul(tugs.arm, dt, false);
    if (tugs.tap) this.haul(tugs.tap, dt, true);
    // The cage.
    cage.before.copy(cage.at);
    if (cage.s !== cage.to) {
      const top = this.aboard ? LIFT.speed : LIFT.speed * 1.7; // empty, it does not keep him waiting
      const k = Math.min(1, Math.floor(Math.min(cage.s, cage.to) + (cage.s > cage.to ? 1e-6 : 0))), leg = LIFT.stops, long = Math.hypot(leg[k + 1][0] - leg[k][0], leg[k + 1][1] - leg[k][1]), left = Math.abs(cage.to - cage.s) * long, from = this.pace = near(this.pace, Math.min(top, 0.5 + left * 1.1), dt * 3);
      cage.s = near(cage.s, cage.to, (from * dt) / long);
      if (cage.s === cage.to) { this.pace = 0; sound.play('thud', this.at(cage.at.x, cage.at.y, cage.at.z), 0.5, 24, 1.1); } else sound.loop('dam cage', 'whirr', this.at(cage.at.x, cage.at.y + 2, cage.at.z), 0.35, 26, 0.7);
    }
    const rides = cage.s !== cage.to, docked = !rides && cage.s === 0;
    if (this.doors[0].isEnabled() !== rides) for (const door of this.doors) door.setEnabled(rides);
    if (this.sill.isEnabled() !== docked) this.sill.setEnabled(docked);
    cage.at.set(...this.rail(cage.s)); cage.body.setNextKinematicTranslation(this.frame.out(cage.at.x, cage.at.y, cage.at.z, this.spare));
    // Going up, he sinks into the floor by as much as it gains on him: it would strike him from below, and its edge hold him when he walks out.
    const { hero } = this.stage;
    if (hero.state === 'walking' && this.aboard && hero.character.grounded) { const low = this.spare.y + 0.012 - hero.character.at.y; if (low > 0.012 && low < 0.4) { hero.character.at.y += low; hero.character.nudge(); } }
    // The gate of the spillway falls outward, and is a ramp.
    if (this.is('crest') && this.falls < 1) { const before = this.falls; this.spin += dt * 3.4; this.falls = Math.min(1, this.falls + this.spin * dt); if (before < 1 && this.falls === 1) { sound.play('bang', this.at(EDGE + 1.5, 0, GATE.z), 0.8, 80, 0.6); this.cloud(this.at(EDGE + 1.6, 0.2, GATE.z), 24, 3); } }
    this.turned.setFromAxisAngle(this.other.set(0, 0, 1), -this.lies * this.falls); gateBody.setNextKinematicRotation(this.spun.copy(this.frame.quaternion).multiply(this.turned));
    if (this.falls === 1 && gateBody.isEnabled()) gateBody.setEnabled(false);
    // The first wave takes the truck along.
    if (this.freed > 0.7 && this.freed < 4) { const p = this.frame.in(vehicle.chassis.translation(), this.other), front = 26 + (this.freed - 0.7) * 26; if (p.y < -50 && p.x > 22 && p.x < front && p.x > front - 34 && Math.abs(p.z - 6) < 26) { const push = vehicle.chassis.mass() * 5.5 * dt; this.frame.out(1, 0, 0.25, this.spare).sub(this.frame.at); vehicle.chassis.applyImpulse({ x: this.spare.x * push, y: push * 0.12, z: this.spare.z * push }, true); } }
    // A bucket at the bottom of the canyon is of no use to anybody.
    const { bucket } = this;
    if (bucket.fallen >= 0 && !bucket.load.held) { const p = bucket.load.body.translation(), q = this.frame.in(p, this.other); bucket.fallen = q.y < -3 || Math.abs(q.x) > 14 ? bucket.fallen + dt : 0; if (bucket.fallen > 2.5) { const home = this.at(BARREL[0] + 1.5, FLOOR + 0.3, BARREL[2] + 0.5); bucket.load.body.setTranslation(home, true); bucket.load.body.setLinvel({ x: 0, y: 0, z: 0 }, true); bucket.load.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); bucket.fallen = 0; } }
  }
  private pace = 0; private spin = 0; private readonly lies = Math.PI / 2 + 0.12; private readonly turned = new THREE.Quaternion(); private readonly spun = new THREE.Quaternion();

  private draw(dt: number, alpha: number): void {
    const { stage: { camera, focus, sound, spray }, wet, arm, tap, fist, cage, bucket } = this;
    this.frame.in(camera.position, this.view); this.frame.in(focus, this.me);
    cage.group.position.lerpVectors(cage.before, cage.at, alpha); this.frame.out(cage.at.x + 0.9, cage.at.y, cage.at.z + 0.3, this.lever); this.handle.copy(this.lever);
    // The arm drinks, and turns green from its end.
    if (this.drunk >= 0) {
      this.drunk += dt; wet.trough.visible = true; wet.trough.position.y = 0.62 - 0.32 * ease(this.drunk / 2.6);
      this.swallow(arm, this.drunk, 0.85, 0.5); arm.fresh = ease(this.drunk / 2.4); arm.plump = 0.12 * arm.fresh;
      sound.loop('root drinks', 'water', this.at(...ARM.trough), 0.4, 26, 1.5);
      if (this.drunk > 2.6) { this.drunk = -1; arm.drink = -1; sound.play('creak', this.at(6, 6, 75), 0.6, 40, 1.5); }
    }
    if (this.is('crest')) { arm.push.multiplyScalar(Math.exp(-3 * dt)); arm.gone = near(arm.gone, 0.45, dt * 0.36 * (0.2 + arm.gone * 3)); arm.shiver = 0; } else if (arm.shiver > 0 && !this.tugs.arm?.force) arm.shiver = Math.max(0, arm.shiver - dt * 0.1);
    this.gate.rotation.z = -this.lies * this.falls;
    // The room.
    const run = this.flows && !this.is('fist'); this.vaneAt = near(this.vaneAt, this.aside, dt * 3);
    this.vane.rotation.y = THREE.MathUtils.lerp(-2.45, 0.95, ease(this.vaneAt)); this.tapWheel.rotation.z = near(this.tapWheel.rotation.z, this.flows ? 5 : 0, dt * 8);
    wet.start.visible = run; wet.drain.visible = run && this.vaneAt < 0.5; wet.root.visible = run && this.vaneAt >= 0.5;
    if (run) sound.loop('dam gutter', 'water', this.at(GUTTER.fork[0], ROOM.y + 1, GUTTER.fork[2]), 0.45, 20, 1.3);
    if (wet.root.visible && this.poured < 0) { this.poured = 0; wet.cup.visible = true; }
    if (this.poured >= 0) {
      this.poured += dt; this.swallow(fist, this.poured, 0.6, 0.6); fist.fresh = ease(this.poured / 1.8);
      if (this.poured > 1.9) { fist.gone = near(fist.gone, 0.72, dt * 0.7); if (!this.kit.memory.get('fist', false)) { this.mark('fist'); this.drop('fist'); sound.play('creak', this.at(...WHEEL.at), 0.9, 30, 1.4); sound.play('cloth', this.at(...WHEEL.at), 0.6, 24, 0.7); } if (fist.gone >= 0.72) { this.poured = -1; fist.drink = -1; } }
    }
    if (!this.is('fist')) { this.squeeze = Math.max(0, this.squeeze - dt); if (this.squeeze <= 0) fist.shiver = 0; } else fist.shiver = 0;
    if (!this.is('valve') && (this.turning -= dt) <= 0) this.open = near(this.open, 0, dt * 0.5);
    this.wheel.rotation.z = -this.open * Math.PI / 2;
    // What it opened goes down the pipe, spits at each joint, and fills the bowl.
    if (this.rush >= 0) {
      this.rush += dt;
      const s = Math.min(1, this.rush / 3.4), k = Math.min(PIPE.length - 2, Math.floor(s * (PIPE.length - 1))), f = s * (PIPE.length - 1) - k, a = PIPE[k], c = PIPE[k + 1], p = this.at(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f);
      if (s < 1) { sound.loop('dam pipe', 'rumble', p, 0.8, 90, 1.5); for (let n = 0; n < 4; n++) spray.puff(p, this.other.set((Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7), FOAM, 0.35, 0.9, 1.8, 0.8, 0.9); } else { this.filled = Math.min(1, (this.rush - 3.4) / 4.2); this.swallow(tap, this.rush - 3.4, 1.15, 0.42); tap.fresh = 0.55 * ease((this.rush - 4.6) / 4); tap.plump = 0.08 * ease((this.rush - 4.6) / 4); }
      if (this.rush > 8.8) { this.rush = -1; tap.drink = -1; }
    }
    wet.spout.visible = wet.basin.visible = this.filled > 0; wet.basin.position.y = this.bowl + 0.2 + 0.72 * this.filled;
    if (this.filled > 0 && this.me.distanceTo(this.spare.set(...BASIN.at)) < 90) sound.loop('dam basin', 'water', this.at(...BASIN.at), 0.5, 40, 1);
    if (this.freed >= 0) this.burst(dt);
    if (this.me.distanceTo(this.spare.set(BOAT.at[0], PORTAL.y, BOAT.at[1])) < 260) this.moor(this.freed >= 0 ? ease((this.freed - 2.2) / 2.6) : this.is('freed') ? 1 : 0);
    if (this.is('freed')) { sound.loop('dam river', 'water', this.at(PORTAL.x + 6, PORTAL.y, 0), 1, 150, 0.6); if (this.view.y < 30 && this.view.distanceTo(this.spare.set(PORTAL.x + 6, PORTAL.y, 0)) < 130) for (let n = 0; n < 2; n++) spray.puff(this.at(PORTAL.x + 5 + Math.random() * 3, PORTAL.y + 0.4, (Math.random() - 0.5) * 6), this.other.set((Math.random() - 0.3) * 2, 1.6 * Math.random(), (Math.random() - 0.5) * 2), FOAM, 0.9, 1.3, 2.4, 0.4, 0.1); }
    this.wade(dt);
    if (this.shared >= 0 && (this.shared += dt) > 7 && !this.memory.teller.busy) { this.shared = -1; if (this.tugs.arm) this.yield(); this.finish(); this.weather(); }
    // He stays by the water with his bucket as long as somebody is there to stay with; then he goes back up to his post.
    if (this.lingers && this.done && this.me.distanceTo(this.spare.set(SEAT.end[0], PORTAL.y, SEAT.end[2])) > 55) { this.lingers = false; this.settleBucket(); }
    // Half and half.
    if (this.shared > 0.6 || (this.done && this.bucket.fallen < 0)) { const { bucket: own } = wet; own.position.y = near(own.position.y, -0.05, dt * 0.05); own.scale.x = own.scale.z = 1 + own.position.y * 0.5; }
    for (const root of [arm, tap, fist]) root.draw(dt, this.view);
    for (const one of [this.tugs.arm, this.tugs.tap]) if (one) this.ring(one);
    // What opens on them.
    for (const one of this.blooms) {
      const { root, t, group, size } = one, left = t * (1 - root.gone) , lives = root.fresh >= 0.98 ? 1 : 0;
      one.open = near(one.open, lives, dt * 0.6);
      group.visible = one.open > 0.01;
      if (!group.visible) continue;
      root.at(left, group.position); group.position.addScaledVector(root.frames[0][1], 0); group.scale.setScalar(size * (0.15 + 0.85 * ease(one.open)));
    }
    if (bucket.fallen >= 0) { const { body } = bucket.load, p = body.translation(); this.frame.in(p, bucket.group.position); bucket.group.quaternion.copy(this.spun.copy(this.frame.quaternion).invert()).multiply(this.turned.copy(body.rotation() as THREE.Quaternion)); bucket.group.position.add(this.other.set(0, -0.2, 0).applyQuaternion(bucket.group.quaternion)); }
  }
  /** The trees of the banks stop a truck, once they are there. */
  private trunks(): void { const { trunks } = this.afar; if (trunks.length) this.fixed(...trunks.map(({ x, y, z }) => RAPIER.ColliderDesc.cylinder(2.5, 0.28).setTranslation(x, y + 2, z))); }
  private over = false; private lingers = false;
  /** Wheels and boots in the river. */
  private wade(dt: number): void {
    const { stage: { hero, vehicle, spray, sound } } = this, v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, fast = Math.hypot(v.x, v.z);
    if (!this.is('freed') || fast < 1.5) return;
    const p = this.frame.in(hero.driving ? vehicle.chassis.translation() : hero.character.at, this.other), level = this.afar.over(p.x, p.y, p.z);
    if (!level) return;
    const wide = hero.driving ? 1.3 : 0.25, { x, y, z } = p, much = Math.min(5, (hero.driving ? 0.5 : 0.25) * fast * dt * 60 * 0.4);
    for (let n = Math.random(); n < much; n++) spray.puff(this.at(x + (Math.random() - 0.5) * wide * 2, level.y + 0.1, z + (Math.random() - 0.5) * wide * 2), this.spare.set(v.x * 0.35 + (Math.random() - 0.5) * 3, 1 + Math.random() * 0.22 * fast, v.z * 0.35 + (Math.random() - 0.5) * 3), FOAM, hero.driving ? 0.3 : 0.12, 0.7, 1.4, 0.7, 0.9);
    sound.loop('dam wade', 'water', this.at(x, y, z), Math.min(0.8, 0.12 * fast), 30, 1.2);
  }
  private get bowl(): number { return this.floor0 ??= this.ground(BASIN.at[0], BASIN.at[2]) - 0.1; }
  private floor0?: number;
  /** The great gate falls, and what was behind it goes. */
  private burst(dt: number): void {
    const { tap, stage: { spray, sound } } = this, t = (this.freed += dt);
    tap.push.multiplyScalar(Math.exp(-2.5 * dt)); tap.gone = near(tap.gone, 0.56, dt * (0.05 + 0.5 * Math.min(1, t))); tap.fresh = Math.max(tap.fresh, 0.55 + 0.45 * ease((t - 1.4) / 3)); tap.plump = 0.14; tap.shiver = Math.max(0, 0.05 - t * 0.03);
    this.leaf.rotation.z = -Math.min(1.5, 1.9 * Math.max(0, t - 0.45) ** 2);
    if (t < 3) { const p = this.spare; for (let n = 0; n < 9; n++) { this.frame.out(PORTAL.x + 2 + Math.random() * (4 + t * 26), PORTAL.y + 1 + Math.random() * 4 * Math.exp(-t * 0.6), (Math.random() - 0.5) * (7 + t * 5) + t * 5, p); spray.puff(p, this.other.set((Math.random() - 0.3) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9), n % 4 ? FOAM : EARTH, 0.9, 1.6, 3.4, 0.7, 0.8); } }
    this.surge.set(t);
    // Its foam, all along what it takes.
    const { edge } = this.surge; if (edge.length) for (let n = 0; n < 12; n++) { const [x, y, z] = edge[Math.floor(Math.random() * edge.length)]; spray.puff(this.at(x + (Math.random() - 0.5) * 1.6, y + 0.2 + 0.5 * Math.random(), z + (Math.random() - 0.5) * 1.6), this.other.set((Math.random() - 0.5) * 4, 1.2 + Math.random() * 3.6, (Math.random() - 0.5) * 4), n % 5 ? FOAM : EARTH, 0.28 + 0.3 * Math.random(), 0.6, 2.0, 0.85, 0.9); }
    if (t > 0.6) this.afar.flood(Math.min(1, 0.03 + ((t - 0.6) / 13) ** 1.15));
    // Its front: earth and foam as high as a truck, all the way down.
    const { banks } = this.afar, risen = Math.min(1, 0.03 + (Math.max(0, t - 0.6) / 13) ** 1.15), front = banks[Math.min(banks.length - 1, Math.floor(risen * banks.length))];
    if (t > 0.6 && risen < 0.98) {
      const next = banks[Math.min(banks.length - 1, Math.floor(risen * banks.length) + 2)].at, on = this.view.distanceTo(front.at) < 160 ? 7 : 3;
      for (let n = 0; n < on; n++) { const s = (Math.random() - 0.5) * 2 * front.wide; this.frame.out(front.at.x + front.side.x * s, front.at.y + 0.3 + Math.random(), front.at.z + front.side.z * s, this.spare); spray.puff(this.spare, this.other.set((Math.random() - 0.5) * 5, 2 + Math.random() * 5, (Math.random() - 0.5) * 5), n % 3 ? FOAM : EARTH, 0.9, 1.1, 2.8, 0.8, 0.7); }
      sound.loop('dam wave', 'rumble', this.at(next.x, next.y, next.z), 0.7, 160, 0.9);
    }
    if (t > 0.5 && t - dt <= 0.5) sound.play('rumble', this.at(PORTAL.x, PORTAL.y, 0), 1, 300, 0.5);
    if (t > 0.9) { this.box.position.lerp(this.spare.set(66, this.ground(66, 15) - 0.16, 15), 1 - Math.exp(-2.4 * dt)); this.box.rotation.set(-0.22, 1.7 + 3 * Math.exp(-t), 0.16); }
    this.mood.uniforms.uGrow.value = Math.max(this.mood.uniforms.uGrow.value, 0.4 + 0.6 * ease(t / 9)); this.mood.uniforms.uLife.value = Math.max(this.mood.uniforms.uLife.value, 0.4 + 0.6 * ease(t / 9));
    if (t > 14) { this.freed = -1; this.surge.set(-1); this.afar.flood(1); this.weather(); this.trunks(); }
  }

  override update(dt: number): void {
    super.update(dt);
    const { me } = this, { mode, hero } = this.stage;
    if (!this.is('met') && Math.abs(me.x) < 11 && me.y > -3 && ((mode === 'walk' && hero.out && Math.hypot(me.x - DESK.at[0], me.z - DESK.at[1]) < 30) || Math.hypot(me.x - DESK.at[0], me.z - DESK.at[1]) < 16)) { this.mark('met'); this.take(); this.cue('arrive'); }
    // In the wall his lanterns are lit at any hour.
    const { uPower } = this.mood.uniforms, inside = 1 - THREE.MathUtils.smoothstep(this.view.distanceTo(this.spare.set(3, ROOM.y + 2, 30)), 9, 17);
    uPower.value = Math.max(uPower.value, (this.is('valve') ? 1 : 0.85) * inside);
    this.follow(dt);
    this.guide();
  }
  private guide(): void {
    const { objective, me } = this;
    let text = '', at: THREE.Vector3 | null = null;
    if (this.is('met') && !this.done && Math.hypot(me.x, me.z) < 260) {
      if (!this.is('crest')) { const wet = this.is('watered'), felt = this.kit.memory.get('hooked', false); if (me.y < -18) { text = 'Remonter par la nacelle'; at = this.goal.copy(this.landing()); } else { text = wet ? 'Tirer la racine' : felt ? 'Donner à boire à la racine' : 'Dégager le déversoir'; at = this.goal.copy(wet || !felt ? this.tugs.arm!.hitch.at : this.out(ARM.trough, 1)); } }
      else if (!this.is('fist')) { text = 'Descendre dans le mur'; at = this.goal.copy(me.y < -18 && me.y > -26 ? this.out(GUTTER.fork, 0, ROOM.y + 1.2) : this.out([this.cage.at.x, this.cage.at.y, this.cage.at.z], 1.2)); if (me.y < -18 && me.y > -26 && me.x < 9) text = 'Donner sa part à la racine'; else if (me.y < -26) { text = 'Remonter dans le mur'; at = this.goal.copy(this.landing()); } }
      else if (!this.is('valve')) { text = 'Ouvrir la vanne'; at = this.goal.copy(this.out(WHEEL.at, 0)); }
      else if (!this.is('freed')) { text = this.rush >= 0 ? '' : 'Arracher la grande racine'; at = text ? this.goal.copy(this.tugs.tap!.hitch.at) : null; }
      else if (this.freed < 0 && this.shared < 0) { text = 'Rejoindre Ambroise'; at = this.goal.copy(this.out(SEAT.bucket, 0, this.ground(SEAT.bucket[0], SEAT.bucket[2]) + 1)); }
    }
    if (text || this.told) objective.set(text, at);
    this.told = text;
  }
  private readonly goal = new THREE.Vector3();
  /** Where the cage is waited for: the gallery or the foot, by where he is. */
  private landing(): THREE.Vector3 { const n = this.me.y > -26 && this.me.x < 16 ? 1 : 2, [x, y] = LIFT.stops[n], here = this.cage.s === n; return this.frame.out(here ? x : x + (n === 2 ? 2.6 : 0.3), y + 1.2, here ? LIFT.z : LIFT.z - (n === 2 ? 1.6 : 2.2), this.spare); }
  private out([x, y, z]: readonly number[], up: number, level = y): THREE.Vector3 { return this.frame.out(x, level + up, z, this.spare); }

  override get triangles(): number { let sum = super.triangles + this.arm.triangles + this.tap.triangles + this.fist.triangles; for (const { group } of this.blooms) if (group.visible) sum += 5172; return sum; }
  /** `seen`: what a player sees of it, for tools/play/dam.mjs, which only reads. */
  override near(): Near & { seen: object } {
    const near = super.near(), own = this;
    return { ...near, get triangles() { return own.triangles; }, get seen() {
      const at = (v: THREE.Vector3) => [v.x, v.y, v.z], tug = (one?: Tug) => one && { at: at(one.hitch.at), out: +one.out.toFixed(2), heave: one.heave, phase: one.phase };
      return { step: ['met', 'watered', 'crest', 'fist', 'valve', 'freed'].filter((name) => own.is(name as 'met')), done: own.done, arm: tug(own.tugs.arm), tap: tug(own.tugs.tap), cage: { s: own.cage.s, to: own.cage.to, at: at(own.at(...own.cage.at.toArray() as P3)) }, carrying: own.carrying, falls: own.falls, busy: { drunk: own.drunk, poured: own.poured, rush: own.rush, freed: own.freed, shared: own.shared }, told: own.told, me: at(own.me),
        bucket: at(own.at(...own.bucket.group.position.toArray() as P3)), tied: [...own.hands.winch.ties].map((tie) => [tie.held ? 'hand' : 'both', Math.round(tie.tension), +tie.strain.toFixed(2)]), water: own.hands.health.water,
        /** A place of the dam, in the world; the ground of the canyon there without `y`. */ spot: (x: number, y: number | null, z: number) => at(own.at(x, y ?? own.ground(x, z), z)) };
    } };
  }
  override dispose(): void { this.over = true; if (this.told) this.objective.set(''); if (this.freed >= 0) this.afar.flood(1); super.dispose(); }
}
void UP; void TANK;

export async function STORY(kit: Kit): Promise<Near> { return (await Dam.raise(kit)).near(); }
