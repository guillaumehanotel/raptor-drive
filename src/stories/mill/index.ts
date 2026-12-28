import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { awning } from '../../adventure/world/awning';
import type { Mark, Target } from '../../adventure/tools/belt';
import type { Hitch, Tie } from '../../adventure/tools/winch';
import type { Kit, Near } from '../../canton/sites';
import type { Person } from '../../folk/crowd';
import type { Arena, Part as Living } from '../../labs/contract';
import type { Part } from '../../quarter/ensemble';
import { Tale } from '../tale';
import { Piece, Tendril } from './pieces';
import { AXLE, BOARD, CELLAR, CLOTH, KNOTS, LEVER, LOWER, RAMP, SACK, SAILS, SHAFT, SKYLIGHT, STONES, TIP, TROUGH, UPPER, VALVE, VAT, WHEEL, around, inner, lean, outer, vault } from './plan';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);
const PULL = { least: 4200, crack: 1 }; // N on the root for it to suffer, s of it for each knot
const EARTH = new THREE.Color(0xc99a63), BARK = new THREE.Color(0x8a5a44), FLOUR = new THREE.Color(0xf6efdf), WATER = new THREE.Color(0xbfe3e6);

/** The mill Philibert built with the plan upside down. What is where: plan.ts. */
class Mill extends Tale {
  private readonly frame = new THREE.Group();
  private root!: { upper: Tendril; lower: Tendril; body: RAPIER.RigidBody | null; knots: { spot: THREE.Object3D; mark: Mark; at: THREE.Vector3; whole: boolean }[]; tip: Hitch };
  private rotor!: { piece: Piece; body: RAPIER.RigidBody; angle: number; before: number; speed: number; jolt: number };
  private boards: { group: THREE.Object3D; body: RAPIER.RigidBody; plank: RAPIER.Collider; ring: Target; at: THREE.Vector3; before: THREE.Vector3 }[] = [];
  private works!: { shaft: Piece; brake: Piece; tap: Piece; level: Piece; sack: Piece; stream: Piece; stump: Piece; pour: Piece };
  private wet!: Part; private flour!: Part;
  private stump: { body: RAPIER.RigidBody; hitch: Hitch } | null = null;
  private strain = 0; private groan = 0; private hurt = 0; // s of pull on this knot, s before the next groan, how much it shivers
  private open = 0; private lever = 0; private green = 0; private full = 0; // 0..1: the valve, the brake, the garden, the sack
  private clock = 0; private crossed = 0; private shoved = 0; private told = ''; private inside = false; private running = 0;
  private outdoors!: Person; private readonly lap: Person['life']['stops'] = [];
  private readonly spare = new THREE.Vector3(); private readonly spun = new THREE.Quaternion(); private readonly faced = new THREE.Quaternion();

  static async raise(kit: Kit): Promise<Mill> { const mill = new Mill(kit, 'mill', 'upside-down-mill'); try { await mill.build(); } catch (error) { mill.dispose(); throw error; } return mill; }

  // ---- What was done
  private get free(): boolean { return this.kit.memory.get('root', false); }
  private get loose(): boolean { return this.kit.memory.get('brake', false); }
  private get water(): boolean { return this.kit.memory.get('water', false); }
  private get day(): boolean { const { hour } = this.stage.daylight; return hour >= 7 && hour < 20; }
  private get turning(): boolean { return this.free && this.loose; }

  // ---- Building
  private async build(): Promise<void> {
    const { kit, site, frame, group, stage } = this, foot = this.spot(0, 0, 0), yaw = site.heading;
    this.mood.set({ uGrow: this.water ? 1 : 0.16, uLife: this.water ? 1 : 0.35, uMoss: this.water ? 0.4 : 0.04, uSandy: this.water ? 0.28 : 0.55, uGrime: 0.35 });
    this.green = this.water ? 1 : 0; this.full = this.done ? 1 : this.water ? 0.3 : 0; this.open = this.water ? 1 : 0; this.lever = this.loose ? 1 : 0;
    frame.position.copy(foot); frame.rotation.y = yaw; group.add(frame); frame.updateMatrixWorld(true);
    for (const name of ['tower', 'gallery', 'attic', 'stones', 'cellar', 'root', 'yard']) { await this.part(`stories.mill.${name}`, foot, yaw); await kit.frame(); }
    await this.part('stories.mill.sand', foot, yaw, { sharp: false }); await kit.frame();
    this.wet = await this.part('stories.mill.wet', foot, yaw, { sharp: false, lit: false, solid: false }); await kit.frame();
    this.flour = await this.part('stories.mill.flour', foot, yaw, { sharp: false, lit: false, solid: false }); await kit.frame();
    this.wet.group.visible = this.water; this.flour.group.visible = this.done;
    await this.bake((x, z) => kit.canton.country.land.height(x, z)); await kit.frame();
    await this.mount(); await kit.frame();
    await this.plantRoot(); await kit.frame();
    this.furnish();
    this.populate();
    const own: Living = { step: (dt) => this.move(dt), update: (dt, alpha) => this.draw(dt, alpha) };
    stage.add(own); this.keep(() => stage.remove(own));
  }

  /** The sails, what they turn, and what one works by hand. */
  private async mount(): Promise<void> {
    const { frame, stage: { world }, kit } = this, load = async (name: string, away = false) => { const piece = await Piece.load(this, name, away); frame.add(piece.group); await kit.frame(); return piece; };
    const sails = await load('sails', true), angle = this.kit.memory.get('angle', SAILS.stuck), body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...this.spot(0, AXLE, 0).toArray()));
    this.keep(() => world.removeRigidBody(body));
    this.rotor = { piece: sails, body, angle, before: angle, speed: this.turning ? SAILS.speed : 0, jolt: 0 };
    sails.group.position.set(0, AXLE, 0);
    // He is pushed by them, a vehicle is not: src/vehicle.ts would be thrown over the hill. `shove` does that with manners.
    const solid = (shape: RAPIER.ColliderDesc, to = body) => world.createCollider(shape.setFriction(0.9).setSolverGroups(0), to);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, r = SAILS.long / 2; solid(RAPIER.ColliderDesc.cuboid(r, 0.16, 0.14).setTranslation(Math.cos(a) * r, Math.sin(a) * r, SAILS.z).setRotation(new THREE.Quaternion().setFromAxisAngle(AHEAD, a))); }
    solid(RAPIER.ColliderDesc.cylinder(0.16, WHEEL.r).setTranslation(0, 0, WHEEL.z).setRotation(new THREE.Quaternion().setFromUnitVectors(UP, AHEAD)));
    solid(RAPIER.ColliderDesc.cylinder(5, 0.31).setTranslation(0, 0, 3.6).setRotation(new THREE.Quaternion().setFromUnitVectors(UP, AHEAD)));
    const board = await load('board');
    for (let k = 0; k < 4; k++) {
      const own = k ? board.twin() : board.group, plate = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), plank = /* round: he stays stuck against a sharp edge */ solid(RAPIER.ColliderDesc.roundCuboid(BOARD.w / 2 - 0.03, 0.03, BOARD.d / 2 - 0.03, 0.03).setTranslation(0, -SAILS.hang - 0.06, 0), plate);
      if (k) frame.add(own);
      this.keep(() => world.removeRigidBody(plate));
      const ring: Target = this.hands.belt.aim({ kind: 'anchor', at: new THREE.Vector3(), reach: 17, body: undefined, perch: new THREE.Vector3(), drift: new THREE.Vector3(), collider: plank, ready: () => this.rotor.speed > 0.1 && this.height(k) > 2.4 && this.height(k) < 9.5 });
      this.keep(() => this.hands.belt.forget(ring));
      this.boards.push({ group: own, body: plate, plank, ring, at: this.pin(k), before: this.pin(k) });
    }
    this.works = { shaft: await load('shaft'), brake: await load('brake'), tap: await load('tap'), level: await load('level'), sack: await load('sack'), stream: await load('stream'), stump: await load('stump'), pour: await load('pour') };
    const { shaft, brake, tap, level, sack, stream, stump, pour } = this.works;
    pour.group.position.set(SACK[0], STONES - 0.85, SACK[2]); pour.group.visible = false;
    shaft.group.position.set(SHAFT.x, AXLE + 0.35, SHAFT.z);
    brake.group.position.set(LEVER[0], LEVER[1] + 0.82, LEVER[2]);
    tap.group.position.set(...VALVE);
    level.group.position.set(VAT.x, CELLAR + 1.72, VAT.z);
    sack.group.position.set(SACK[0], vault(Math.hypot(SACK[0], SACK[2])) - 0.02, SACK[2]);
    stream.group.position.set(TROUGH[0], 1.45, TROUGH[2] - 0.9);
    stump.group.visible = false;
    const shaftBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...this.spot(SHAFT.x, 0, SHAFT.z).toArray()));
    world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, 0.17).setTranslation(0, AXLE + 1.8, 0), shaftBody);
    world.createCollider(RAPIER.ColliderDesc.cylinder(0.22, 1.1).setTranslation(0, STONES + 0.68, 0), shaftBody);
    world.createCollider(RAPIER.ColliderDesc.cylinder(0.35, 0.36).setTranslation(...this.spot(SACK[0], 0.8, SACK[2]).sub(this.spot(SHAFT.x, 0, SHAFT.z)).toArray()), shaftBody);
    this.keep(() => world.removeRigidBody(shaftBody));
    this.settleBodies();
  }

  /** The root: what it does to the axle, and the two ways of having it out. */
  private async plantRoot(): Promise<void> {
    const { frame, kit, stage: { world }, hands } = this, [up, low, knot] = [await Piece.load(this, 'upper'), await Piece.load(this, 'lower'), await Piece.load(this, 'knot')];
    frame.add(up.group, low.group, knot.group);
    await kit.frame();
    const upper = new Tendril(up, UPPER, -1), lower = new Tendril(low, LOWER, 1);
    await kit.frame();
    const known = kit.memory.get('knots', 0), body = this.free ? null : world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...this.spot(0, 0, 0).toArray()).setRotation(this.faced.setFromAxisAngle(UP, this.site.heading)));
    if (body) { for (const shape of upper.solids(0.34)) world.createCollider(shape, body); for (const shape of lower.solids(0.17)) world.createCollider(shape, body); }
    upper.gone = lower.gone = this.free ? 1 : 0;
    const knots = KNOTS.map((p, k) => {
      const spot = k ? knot.twin() : knot.group, at = this.spot(...p), whole = !this.free && !(known & (1 << k));
      if (k) frame.add(spot);
      spot.position.set(...p); spot.rotation.set(k, k * 2, 0); spot.scale.setScalar([1, 1.05, 1.35][k]); spot.visible = whole;
      const mark = hands.quills.mark({ at, radius: 0.55, reach: 13, ready: () => this.root.knots[k].whole, struck: () => this.crack(k) });
      this.keep(() => hands.belt.forget(mark));
      return { spot, at, whole, mark };
    });
    const tip: Hitch = { kind: 'loose', at: this.spot(...TIP), name: 'à la racine', grasp: 2.7, ready: () => !this.free, pulled: (force) => this.pull(force) };
    this.root = { upper, lower, body, knots, tip };
    if (!this.free) hands.winch.hitch(tip);
    this.keep(() => { hands.winch.unhitch(tip); if (this.root.body) world.removeRigidBody(this.root.body); });
    upper.draw(); lower.draw();
  }

  /** What the hand of Pete can do, and what sends him up. */
  private furnish(): void {
    const { stage } = this;
    this.act({ at: this.spot(LEVER[0], STONES, LEVER[2]), reach: 2, hold: 0.7, label: 'Relâcher le frein', ready: () => !this.loose, run: () => this.release() });
    this.act({ at: this.spot(VALVE[0], CELLAR, VALVE[2] + 0.5), reach: 1.9, label: 'Ouvrir l’eau', ready: () => !this.water && this.open < 1, run() {}, during: (dt) => { this.open = Math.min(1, this.open + dt / 2.2); if (this.open >= 1) this.pour(); } });
    const mine: Pick<Arena, 'scene' | 'world' | 'hero' | 'sound' | 'add'> = { scene: stage.scene, world: stage.world, hero: stage.hero, sound: stage.sound, add: (part) => { stage.add(part); this.keep(() => stage.remove(part)); } };
    const cloth = awning(mine as Arena, { at: this.spot(...CLOTH), w: 1.85, d: 1.6, heading: this.site.heading, tilt: 0, bare: true, power: 0.94 });
    cloth.collider.setShape(new RAPIER.RoundCuboid(0.895, 0.01, 0.77, 0.03)); // as the boards: against the sharp edge of a box he stays stuck
    // A ring over the foot of the stairs, for who would rather be pulled.
    const a = RAMP.from + 0.3, ring = this.hands.belt.aim({ kind: 'anchor', at: this.spot(...around(a, 4.0, 6.3)), reach: 9.5, perch: this.spot(...around(a + 0.12, 4.05, 3.62)) });
    this.keep(() => this.hands.belt.forget(ring));
  }

  private populate(): void {
    const [bx, , bz] = [2.55, 0, 1.55], door = around(SKYLIGHT.a - 0.62, 9.3, 0);
    this.outdoors = this.person('philibert', { at: [door[0], door[2]], face: 0.9, act: 'tell', hours: [7, 20], present: () => !this.water && this.day });
    this.miller = this.person('philibert', { at: [-3.05, 0.55, vault(3.1)], face: 1.9, act: 'hark', hours: [7, 20], present: () => this.water && this.day });
    this.person('philibert', { at: [bx, bz, vault(3) + 0.28], face: 1.0 + Math.PI, act: 'sleep', hours: [20, 7], present: () => !this.day });
    this.lap.push(...this.outdoors.life.stops);
    if (!this.done) {
      this.mind('phone', { at: this.spot(0, 8, 0), within: 260, cone: 0.3, time: 0.8 }, () => { this.cue('mill', 'phone'); });
      this.mind('plan', { at: this.spot(...around(1.12, outer(2) + 0.8, 2)), within: 6, cone: 0.3 });
      if (!this.free) { this.mind('root', { at: this.spot(-1.9, 12.1, 6.9), within: 34, cone: 0.24, time: 0.7 }); this.mind('jam', { at: this.spot(0, AXLE, 2.8), within: 9, cone: 0.4 }, () => { this.inside = true; }); this.mind('tail', { at: this.root.tip.at, within: 11, cone: 0.35 }, () => { this.inside = true; }); }
      if (!this.water) this.mind('tank', { at: this.spot(VAT.x, CELLAR + 1.2, VAT.z), within: 6.5 });
      if (!this.water) this.mind('ride', { at: () => this.nearest(), within: 15, cone: 0.4, time: 0.3 }, () => { if (this.water) return; if (this.rotor.speed > 0.1) this.cue('ride'); else this.later = true; });
      this.lookOut();
    }
  }
  /** Is he in the attic? A look goes through walls. */
  private get below(): boolean { const { stage: { focus }, site: { at } } = this, high = focus.y - at.y; return high < STONES && Math.hypot(focus.x - at.x, focus.z - at.z) < inner(1.5); }
  private lookOut(): void { this.mind('flour', { at: this.spot(SACK[0], vault(1.8) + 1.4, SACK[2]), within: 7.5, cone: 0.5, time: 0.4 }, () => { if (this.below && this.water && this.turning) this.seen = true; else this.lookOut(); }); }
  private later = false; private seen = false; private miller!: Person; private glad = 0;

  // ---- What happens
  /** Dust, flour, drops. src/spray.ts shows the light ones less: given back here, so that `opacity` is what one sees. */
  private puff(at: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color, size: number, life: number, grow: number, opacity: number, weight: number): void { this.stage.spray.puff(at, velocity, color, size, life, grow, opacity / Math.max(0.1, weight), weight); }
  /** Where the pin of a board is, in the world. */
  private pin(k: number, angle = this.rotor.angle): THREE.Vector3 { const a = angle + (k / 4) * TAU; return this.spot(Math.cos(a) * SAILS.r, AXLE + Math.sin(a) * SAILS.r, SAILS.boards); }
  /** m over the yard, of that pin. */
  private height(k: number): number { return AXLE + Math.sin(this.rotor.angle + (k / 4) * TAU) * SAILS.r; }
  private nearest(): THREE.Vector3 { const { focus } = this.stage; return this.boards.reduce((best, one) => (one.at.distanceToSquared(focus) < best.distanceToSquared(focus) ? one.at : best), this.boards[0].at); }

  /** s that he has pulled with his own arms; whether that was enough to know. */
  private weak = 0; private tried = false;
  /** The root is at the end of his lasso, not of the cable of the truck. */
  private get tugged(): boolean { const { hands: { winch: { holding } }, root: { tip } } = this; return !!holding && (holding.a.hitch === tip || holding.b.hitch === tip); }
  private pull(force: number): void {
    if (this.free) return;
    const { stage: { sound } } = this, { tip } = this.root;
    this.hurt = Math.max(this.hurt, Math.min(1, force / 9000));
    if (this.groan <= 0) { this.groan = 0.55; sound.play('creak', tip.at, 0.35 + 0.4 * this.hurt, 30, 0.6 + 0.3 * this.hurt); }
    // By hand: it shivers, the sails with it, and that is all. What is missing is a truck.
    if (this.tugged) { this.hurt = Math.max(this.hurt, 0.6); this.rotor.jolt = Math.max(this.rotor.jolt, 1.2); if (force > 60 && (this.weak += 1 / 60) > 0.8 && !this.tried) { this.tried = true; for (let n = 0; n < 12; n++) this.puff(this.spot(-5.4 + Math.random(), 3.6, -1.6 + Math.random()), this.spare.set(Math.random() - 0.5, 0.2, Math.random() - 0.5).multiplyScalar(2), EARTH, 0.3, 1.6, 2, 0.5, 0.4); } return; }
    if (force < PULL.least) return;
    this.strain += 1 / 60;
    if (this.strain < PULL.crack) return;
    this.strain = 0;
    const next = this.root.knots.findIndex(({ whole }) => whole);
    if (next >= 0) this.crack(next, true);
  }
  /** A knot goes. With the last one, the whole root. */
  private crack(k: number, towed = false): void {
    const { stage: { sound, hero }, root: { knots } } = this, one = knots[k];
    if (!one.whole) return;
    one.whole = one.spot.visible = false;
    this.hurt = 1;
    this.kit.memory.set('knots', knots.reduce((sum, { whole }, n) => sum + (whole ? 0 : 1 << n), 0));
    sound.play('crack', one.at, 0.7, 34, 0.85 + 0.12 * k); sound.play('thud', one.at, 0.4, 30, 0.7);
    for (let n = 0; n < 16; n++) this.puff(one.at, this.spare.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(5), BARK, 0.07 + 0.08 * Math.random(), 0.9, 0.6, 0.9, 1);
    this.rotor.jolt = 1;
    if (one.at.distanceTo(hero.position) < 8) hero.jolt = Math.max(hero.jolt, 0.3);
    if (knots.every(({ whole }) => !whole)) this.unroot(towed);
  }
  private unroot(towed: boolean): void {
    const { kit, root, hands: { winch }, stage: { world, sound, hero } } = this;
    const drum = [...winch.ties].find(({ a, b }) => (a.hitch === root.tip || b.hitch === root.tip) && a.hitch?.drum)?.a.hitch ?? null;
    kit.memory.set('root', true);
    winch.unhitch(root.tip);
    if (root.body) world.removeRigidBody(root.body);
    root.body = null;
    sound.play('rumble', this.spot(0, AXLE, 2), 0.8, 45, 0.9); sound.play('slide', root.tip.at, 0.7, 40, 0.8);
    if (towed && drum) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...root.tip.at.toArray()).setLinearDamping(0.3).setAngularDamping(1.2)), solid = world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.22).setRotation(new THREE.Quaternion().setFromAxisAngle(AHEAD, Math.PI / 2)).setMass(140).setFriction(0.9), body);
      const hitch: Hitch = { kind: 'loose', at: root.tip.at.clone(), body, local: new THREE.Vector3(-0.5, 0.05, 0), collider: solid, name: 'à la souche' };
      winch.hitch(hitch); winch.tie(drum, hitch, 26000, 0.3);
      this.stump = { body, hitch }; this.works.stump.group.visible = true;
      body.setLinvel(this.spare.copy(drum.at).sub(root.tip.at).normalize().multiplyScalar(5).setY(1.5), true);
      this.keep(() => { winch.unhitch(hitch); world.removeRigidBody(body); });
    }
    for (let n = 0; n < 26; n++) this.puff(this.spot(-5.6, 3.2 + Math.random(), -1.1 + Math.random()), this.spare.set(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5).multiplyScalar(4), EARTH, 0.3, 1.8, 2.2, 0.5, 0.25);
    hero.jolt = Math.max(hero.jolt, 0.35);
    this.leaving = true;
    this.cue('axle');
    if (this.loose) this.begin();
  }
  private leaving = false;

  private release(): void {
    const { kit, stage: { sound } } = this, at = this.spot(...LEVER);
    kit.memory.set('brake', true);
    sound.play('latch', at, 0.7, 24, 0.7); sound.play('creak', this.spot(0, AXLE, WHEEL.z), 0.7, 30, 0.7);
    if (this.free) this.begin();
    else { this.rotor.jolt = 1.6; this.hurt = 1; sound.play('thud', this.spot(0, AXLE, 2), 0.7, 30, 0.6); } // it pulls on its root, and stays
  }
  /** They come out of the sand. */
  private begin(): void {
    const { stage: { sound } } = this;
    this.running = 1e-3;
    sound.play('rumble', this.spot(0, 0, SAILS.z), 0.9, 60, 0.7); sound.play('wind', this.spot(0, AXLE, SAILS.z), 0.5, 50, 1);
    for (const x of [-5.5, -2, 2, 5.5]) for (let n = 0; n < 8; n++) this.puff(this.spot(x + Math.random(), 0.3, SAILS.z), this.spare.set(Math.random() - 0.3, 0.6 + Math.random(), Math.random() - 0.5).multiplyScalar(3), EARTH, 0.5, 2.2, 2.4, 0.55, 0.35);
    this.cue('turns');
    // Round the mill, the wrong way.
    const { stops } = this.outdoors.life, start = Math.atan2(around(SKYLIGHT.a - 0.62, 9.3, 0)[0], around(SKYLIGHT.a - 0.62, 9.3, 0)[2]);
    stops.length = 0;
    for (let k = 1; k <= 24; k++) { const a = start + (k % 12) * (TAU / 12), p = this.spot(Math.sin(a) * 13, 0, Math.cos(a) * 13); stops.push({ at: [p.x, p.z], gait: 'run', act: 'cheer' }); }
    stops.push(...this.lap);
    this.outdoors.life.pace = 2.6;
    this.laps = 34;
  }
  private laps = 0;

  private pour(): void {
    const { kit, stage: { sound } } = this;
    kit.memory.set('water', true);
    sound.play('water', this.spot(...VALVE), 0.8, 30, 0.8); sound.play('latch', this.spot(...VALVE), 0.5, 20, 0.7);
    this.wet.group.visible = true;
  }

  /** The first sack is full: it goes over, and the room turns white. */
  private celebrate(): void {
    const { stage: { sound, hero } } = this, at = this.spot(SACK[0], vault(1.8) + 1, SACK[2]);
    this.flour.group.visible = true;
    this.glad = 14;
    this.cue('flour');
    sound.play('thud', at, 0.5, 20, 0.7); sound.play('sand', at, 0.6, 20, 1.2); sound.play('latch', at, 0.4, 20, 1.4);
    hero.jolt = Math.max(hero.jolt, 0.2);
    for (let n = 0; n < 46; n++) { const a = Math.random() * TAU, out = 1.2 + 2.6 * Math.random(); this.puff(at, this.spare.set(Math.sin(a) * out, 0.6 + 2.2 * Math.random(), Math.cos(a) * out), FLOUR, 0.3, 2.4, 3, 0.42, 0.25); }
  }

  // ---- Each step
  private settleBodies(): void {
    const { rotor, boards } = this, yaw = this.faced.setFromAxisAngle(UP, this.site.heading);
    rotor.body.setNextKinematicRotation(this.spun.copy(yaw).multiply(new THREE.Quaternion().setFromAxisAngle(AHEAD, rotor.angle)));
    for (const [k, one] of boards.entries()) {
      one.before.copy(one.at); one.at.copy(this.pin(k));
      one.body.setNextKinematicTranslation(one.at); one.body.setNextKinematicRotation(yaw);
      const top = this.height(k) - SAILS.hang, zipped = this.hands.grapple.target === one.ring && this.stage.hero.character.at.y < one.at.y - SAILS.hang + 0.02;
      const there = top > 0.05 && !zipped;
      if (one.plank.isEnabled() !== there) one.plank.setEnabled(there);
      const a = rotor.angle + (k / 4) * TAU, r = SAILS.r, [c, s] = [Math.cos(a), Math.sin(a)];
      one.ring.at.copy(this.spot(c * r - s * 0.2, AXLE + s * r + c * 0.2, SAILS.z - 0.62));
      one.ring.perch!.copy(one.at); one.ring.perch!.y -= SAILS.hang - 0.03;
      one.ring.drift!.copy(one.at).sub(one.before).multiplyScalar(60);
    }
  }
  private move(dt: number): void {
    const { rotor, stage } = this;
    this.groan -= dt; this.shoved -= dt; this.hurt *= Math.exp(-3 * dt);
    rotor.before = rotor.angle;
    if (this.turning) {
      // Three times it catches, then it goes.
      if (this.running && this.running < 5) this.running += dt;
      const go = this.running && this.running < 5 ? 0.25 + 0.75 * Math.max(0, Math.sin(this.running * 2.6)) * Math.min(1, this.running / 3) + 0.2 * Math.min(1, this.running / 5) : 1;
      rotor.speed += (SAILS.speed * Math.min(1, go) * (this.shoved > 0.6 ? 0.12 : 1) - rotor.speed) * Math.min(1, dt * 2.2);
      rotor.angle += rotor.speed * dt;
      const beat = Math.floor(rotor.angle / (TAU / 4));
      if (beat !== this.crossed) { this.crossed = beat; if (this.clock > 1) this.plough(); }
      this.shove(stage);
    } else if (rotor.jolt > 0.01) { rotor.jolt *= Math.exp(-2.2 * dt); rotor.angle += rotor.jolt * 0.02 * Math.cos(this.clock * 17) * dt * 17; }
    this.settleBodies();
  }
  /** A sail comes back into the sand: it is heard, and thrown. */
  private plough(): void {
    const { stage: { sound, focus } } = this, at = this.spot(-6.3, 0.2, SAILS.z);
    if (at.distanceTo(focus) > 90) return;
    sound.play('sand', at, 0.5, 26, 0.8); sound.play('creak', this.spot(0, AXLE, SAILS.z - 2), 0.3, 26, 0.7);
    for (let n = 0; n < 14; n++) this.puff(this.spot(-6.3 + Math.random() * 1.6, 0.25, SAILS.z + Math.random() - 0.5), this.spare.set(Math.random() - 0.5, 0.5 + Math.random(), Math.random() - 0.5).multiplyScalar(2.6), EARTH, 0.35, 1.6, 2.2, 0.5, 0.5);
  }
  /** Parked in the furrow: a sail asks it to leave, politely, on the side of the road. */
  private shove({ vehicle: { chassis }, sound }: Kit['stage']): void {
    if (this.shoved > 0 || !chassis.isEnabled()) return;
    const t = chassis.translation(), { at, heading } = this.site, dx = t.x - at.x, dz = t.z - at.z, s = Math.sin(heading), c = Math.cos(heading), x = dx * c - dz * s, z = dx * s + dz * c;
    if (Math.abs(z - SAILS.z) > 2.6 || Math.abs(x) > SAILS.long + 1 || t.y - at.y > 3.5) return;
    for (let k = 0; k < 4; k++) {
      const a = this.rotor.angle + (k / 4) * TAU, low = AXLE + Math.sin(a) * SAILS.long;
      if (low > 2 || Math.abs(Math.cos(a) * Math.min(SAILS.long, (AXLE - 0.8) / Math.max(0.1, -Math.sin(a))) - x) > 2.7) continue;
      this.shoved = 1.5;
      const m = chassis.mass(), way = z < SAILS.z - 1.2 ? 0.4 : 1;
      chassis.applyImpulse({ x: m * (s * 3.1 * way + c * 0.7), y: m * 1.5, z: m * (c * 3.1 * way - s * 0.7) }, true);
      sound.play('thud', t, 0.8, 40, 0.7); sound.play('horn', t, 0.5, 40, 1.1); sound.play('creak', t, 0.6, 30, 0.8);
      for (let n = 0; n < 12; n++) this.puff(this.spare.set(t.x, t.y - 0.5, t.z).clone(), new THREE.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(3), EARTH, 0.4, 1.5, 2, 0.5, 0.4);
      return;
    }
  }

  // ---- Each image
  private draw(dt: number, alpha: number): void {
    const { rotor, boards, works, root, stage: { camera, sound }, spare } = this, angle = rotor.before + (rotor.angle - rotor.before) * alpha;
    if (!this.group.visible) return;
    rotor.piece.group.rotation.z = angle;
    rotor.piece.look(spare.copy(this.spot(0, 6, SAILS.z)).distanceTo(camera.position) - 6);
    for (const [k, { group }] of boards.entries()) { const a = angle + (k / 4) * TAU; group.position.set(Math.cos(a) * SAILS.r, AXLE + Math.sin(a) * SAILS.r, SAILS.boards); }
    works.shaft.group.rotation.y = angle * 3.2;
    this.lever += ((this.loose ? 1 : 0) - this.lever) * Math.min(1, dt * 5);
    works.brake.group.rotation.x = 0.55 - 1.15 * this.lever;
    works.tap.group.rotation.z = -this.open * 9;
    if (this.leaving) { for (const [one, slow] of [[root.lower, 0.55], [root.upper, 0.45]] as const) one.gone = Math.min(1, one.gone + dt * slow * (0.25 + 1.5 * one.gone)); /* it holds, then it goes */ if (root.upper.gone >= 1) this.leaving = false; }
    if (!this.free || this.leaving) { const shiver = 0.035 * this.hurt; root.lower.draw(shiver, this.clock); root.upper.draw(shiver, this.clock); }
    if (this.stump) { const t = this.stump.body.translation(), q = this.stump.body.rotation(); works.stump.group.position.copy(this.frame.worldToLocal(spare.copy(t as THREE.Vector3))); works.stump.group.quaternion.setFromAxisAngle(UP, -this.site.heading).multiply(this.spun.set(q.x, q.y, q.z, q.w)); }
    // Water, then flour, then what grows.
    if (this.water) { this.green = Math.min(1, this.green + dt / 9); if (this.turning && (this.full < 0.3 || this.seen || this.done)) this.full = Math.min(1, this.full + dt / 5.5); } // the end of it is kept for whoever comes to see
    const { green, full } = this, wet = this.open > 0.1;
    works.level.group.position.y = CELLAR + 1.72 - 0.85 * green;
    works.stream.group.visible = wet;
    const falls = this.water && this.turning, mouth = vault(1.8) + 0.32 + 0.62 * full;
    works.pour.group.visible = falls;
    if (falls) {
      works.pour.group.rotation.y = -this.clock * 11; // wound the way it turns, it comes down
      works.pour.group.scale.y = (works.pour.group.position.y - mouth) / 5.1;
      // It smokes where it lands, and over the hole it comes from.
      if (spare.copy(this.spot(SACK[0], 2, SACK[2])).distanceTo(camera.position) < 16) {
        if (Math.random() < dt * (full < 1 ? 22 : 9)) { const a = Math.random() * TAU; this.puff(this.spot(SACK[0] + 0.2 * Math.sin(a), mouth + 0.05, SACK[2] + 0.2 * Math.cos(a)), spare.set(0.5 * Math.sin(a), 0.35 + 0.3 * Math.random(), 0.5 * Math.cos(a)), FLOUR, 0.22, 1.5, 2.6, 0.34, 0.12); }
        sound.loop('mill flour', 'sand', this.spot(SACK[0], mouth, SACK[2]), 0.22, 8, 1.5);
      }
    }
    works.sack.group.scale.set(0.72 + 0.28 * full, 0.22 + 0.78 * full, 0.72 + 0.28 * full);
    this.mood.set({ uGrow: 0.16 + 0.84 * green, uLife: 0.35 + 0.65 * green, uMoss: 0.04 + 0.36 * green, uSandy: 0.55 - 0.27 * green });
    const { speed } = rotor, share = speed / SAILS.speed;
    if (share > 0.05) {
      sound.loop('mill sails', 'sail', this.spot(0, AXLE, SAILS.z), 0.32 * share, 26, 0.55 + 0.2 * share);
      sound.loop('mill stones', 'rumble', this.spot(0, STONES + 1, 0.7), 0.3 * share, 9, 1.3);
      if (Math.random() < dt * 9) { const x = -5.8 + Math.random() * 11.6; this.puff(this.spot(x, 0.25, SAILS.z + 0.6 * (Math.random() - 0.5)), spare.set(0.8 * Math.cos(this.site.heading), 0.9, -0.8 * Math.sin(this.site.heading)), EARTH, 0.35, 1.5, 2.2, 0.4 * share, 0.5); }
    }
    if (wet) sound.loop('mill water', 'water', this.spot(...TROUGH), 0.4, 13, 1.1);
    if (this.open > 0.05 && this.open < 1 && Math.random() < dt * 16) this.puff(this.spot(VALVE[0], VALVE[1] - 0.5, VALVE[2]), spare.set(Math.random() - 0.5, 0.8, Math.random() - 0.5), WATER, 0.06, 0.6, 1.4, 0.7, 1);
  }

  override update(dt: number): void {
    super.update(dt);
    this.clock += dt;
    // No window to speak of: his lamps burn by day too, better once the wheel turns, and never so much that the lime burns out.
    const { uPower } = this.mood.uniforms; uPower.value = Math.min(0.72, Math.max(uPower.value, 0.5 + 0.22 * this.rotor.speed / SAILS.speed));
    if (!this.group.visible) return;
    const { stage: { focus, mode, hero }, site } = this, away = Math.hypot(focus.x - site.at.x, focus.z - site.at.z), high = focus.y - site.at.y;
    if ((this.laps -= dt) <= 0 && this.outdoors.life.stops.length > 1) { const [home] = this.lap; this.outdoors.life.stops.fill(home); }
    if (mode !== 'orbit' && away < 27 && hero.out) { if (!this.kit.memory.get('met', false)) { this.kit.memory.set('met', true); this.take(); this.cue('arrive'); } }
    if (this.later && !this.water && this.rotor.speed > 0.1) { this.later = false; this.mind('ride', { at: () => this.nearest(), within: 15, cone: 0.4, time: 0.3 }); }
    if (this.seen && this.full >= 1 && !this.done) { this.finish(); this.celebrate(); }
    this.glad -= dt;
    if (this.water && this.turning && (!this.done || this.glad > 0)) this.miller.suddenly('cheer', 0.5);
    this.guide(away, high);
  }
  /** What is to be done, and where. */
  private guide(away: number, high: number): void {
    const { objective, root } = this;
    if (this.done || away > 95 || !this.kit.memory.get('met', false)) { if (this.told) { objective.set(''); this.told = ''; } return; }
    const within = away < inner(Math.max(0, high)) + 0.4, set = (text: string, at: THREE.Vector3 | null) => { this.told = text; objective.set(text, at); };
    if (!this.free) {
      const cable = this.cable;
      if (cable && !within) return set('Dégager l’axe', cable.b.hitch === root.tip ? this.hook() : root.tip.at);
      if (this.tried && !within) return set('Tirer plus fort', this.hook());
      if (!this.inside) return set('Faire tourner le moulin', within ? null : this.goals.entry);
      return set('Dégager l’axe', within ? root.knots.find(({ whole }) => whole)?.at ?? null : root.tip.at);
    }
    if (!this.loose) return set('Relâcher le frein', this.goals.brake);
    if (!this.water) return high > CELLAR - 0.6 && within ? set('Ouvrir l’eau', this.goals.valve) : set('Atteindre la cave', this.goals.door);
    set('Voir la farine', this.goals.sack);
  }
  /** A cable of the truck is out, in his hand or on the root. */
  private get cable(): Tie | null { for (const tie of this.hands.winch.ties) if (tie.a.hitch?.drum) return tie; return null; }
  private readonly bumper = new THREE.Vector3();
  private hook(): THREE.Vector3 { const { vehicle: { chassis, drawnHeading: a } } = this.stage, { x, y, z } = chassis.translation(); return this.bumper.set(x + 2.3 * Math.sin(a), y + 0.7, z + 2.3 * Math.cos(a)); }
  private readonly goals = { entry: this.spot(...around(SKYLIGHT.a, outer(2), 1.9)), brake: this.spot(LEVER[0], STONES + 1.6, LEVER[2]), door: this.spot(lean(CELLAR), CELLAR + 1.2, 6.2), valve: this.spot(...VALVE), sack: this.spot(SACK[0], 1.7, SACK[2]) };

  override get triangles(): number { let sum = super.triangles; if (this.works) for (const one of [this.rotor.piece, ...Object.values(this.works) as Piece[]]) sum += one.triangles; return sum + 4 * 408; }
  /** `seen`: what a player sees of it, for tools/play/mill.mjs, which only reads. */
  override near(): Near & { seen: object } {
    const near = super.near(), own = this;
    return { ...near, get triangles() { return own.triangles; }, get seen() { return { rotor: own.rotor.speed, boards: own.boards.map((_, k) => { const a = own.rotor.angle + (k / 4) * TAU; return [Math.cos(a) * SAILS.r, AXLE + Math.sin(a) * SAILS.r - SAILS.hang, SAILS.boards]; }), knots: own.root.knots.map(({ whole }) => whole), root: own.root.lower.gone, sack: own.full, water: own.open, done: own.done }; } };
  }
  override dispose(): void { if (this.told) this.objective.set(''); if (this.rotor) this.kit.memory.set('angle', this.rotor.angle % TAU); super.dispose(); }
}

export async function STORY(kit: Kit): Promise<Near> { return (await Mill.raise(kit)).near(); }
