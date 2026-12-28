import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Load } from '../../adventure/tools/carry';
import type { Hitch } from '../../adventure/tools/winch';
import { Model } from '../../architecture/model';
import type { Lamp } from '../../architecture/mesh';
import type { CantonGround } from '../../canton/ground';
import type { Kit, Near } from '../../canton/sites';
import { warm } from '../../canton/warm';
import type { Line } from '../../canton/roads';
import type { Person } from '../../folk/crowd';
import { WORDS } from '../../lore';
import { HEALTH } from '../../adventure/health';
import { fetchModel } from '../../quarter/ensemble';
import { Shot } from '../post/shot';
import { Tale } from '../tale';
import { Car, Thing } from './rolling';
import { puffAt, CAR, ARM, BAGS, BEAM, CARS, CORD, CRATE, ENGINE, FALL, FILL, HEEL, LEAN, PLUME, RINGS, ROCKS, RUN, TABLE, TENDER, TOWER } from './plan';

/** How many moulds walk out of the crate. */
const MOULDS = 8;
const SIDE = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), EARTH = new THREE.Color(0xc99a63), STEAM = new THREE.Color(0xf4efe6), SOOT = new THREE.Color(0x6a625c), WATER = new THREE.Color(0xbfe3e6);
type Fallen = [number, number, number, number, number, number, number];

const PUFF = new THREE.Matrix4(), TWIST = new THREE.Quaternion(), BIG = new THREE.Vector3();
/** The train that stopped for lunch. What is where, and what holds it back: plan.ts. */
class LastTrain extends Tale {
  private rail!: Line;
  /** m along the rail, of the middle of the train when it is not gone. */
  private s0 = 0;
  private readonly cars: Car[] = [];
  private readonly rocks: { thing: Thing; hitch: Hitch; reach: number; home: Fallen }[] = [];
  private readonly bags: { thing: Thing; load: Load; box: boolean }[] = [];
  private readonly riders: { person: Person; car: number; at: THREE.Vector3; face: number }[] = [];
  private tower!: { arm: Thing; hitch: Hitch; chain: THREE.Vector3; pivot: THREE.Vector3; yaw: number };
  private cord!: Model; private readonly cordAt = new THREE.Vector3();
  // What moves by itself: rad and rad/s of car five and of the arm of the tower, m and m/s of the train.
  private lean = 0; private rest = LEAN.most as number; private heave = 0; private pulled = 0; private grip = 0;
  private swing = 0; private turning = 0; private twist = 0;
  private run = 0; private speed = 0; private jerk = 0; private phase: 'still' | 'run' | 'parked' = 'still';
  private pour = 0; private spill = 0; private full = 0; private groan = 0; private clock = 0; private wait = 0; private puffed = 0; private beat = 0; private tugged = 0;
  private readonly shot = new Shot(this.stage);
  private barred = true; private told = ''; private aim = '';
  private readonly spare = new THREE.Vector3(); private readonly other = new THREE.Vector3(); private readonly spun = new THREE.Quaternion();

  static async raise(kit: Kit): Promise<LastTrain> { const train = new LastTrain(kit, 'train', 'last-train'); try { await train.build(); } catch (error) { train.dispose(); throw error; } return train; }

  // ---- What was done
  private get left(): boolean { return this.kit.memory.get('gone', false); }
  private get clear(): boolean { return this.kit.memory.get('clear', false); }
  private get upright(): boolean { return this.kit.memory.get('upright', false); }
  private get steam(): boolean { return this.kit.memory.get('steam', false); }
  private get turned(): boolean { return this.kit.memory.get('arm', false); }

  // ---- Building
  private async build(): Promise<void> {
    const { kit, stage, group } = this, { land } = kit.canton.country, { at } = this.site;
    group.visible = false; // until the card holds it all: seven cars given in one image hold it for a tenth of a second
    this.rail = land.roads.line('voie-du-midi');
    this.s0 = [...Array(Math.floor(this.rail.long / 4)).keys()].reduce((best, k) => { const gap = (s: number) => { const p = this.rail.at(s); return Math.hypot(p.x - at.x, p.z - at.z); }; return gap(k * 4) < gap(best) ? k * 4 : best; }, 0);
    if (this.left) { this.run = RUN.long; this.phase = 'parked'; }
    this.lean = this.upright || this.left ? 0 : LEAN.most;
    this.swing = this.turned || this.left ? 0 : ARM.stuck;
    this.full = this.steam ? FILL : 0; this.barred = !this.clear;
    this.weather();
    const [wheel, driver] = [await fetchModel('stories.train.wheel'), await fetchModel('stories.train.driver')];
    for (let k = 0; k < CARS.count; k++) {
      const [near, far] = await Promise.all([fetchModel(`stories.train.car${k}`), fetchModel(`stories.train.car${k}.far`)]);
      await kit.frame();
      const car = new Car(k, stage.world, new Model(near, this.mood, this.materials), new Model(far, this.mood, this.materials), new Model(k ? wheel : driver, this.mood, this.materials));
      this.cars.push(car); group.add(car.group); this.keep(() => car.dispose());
      this.pose(car); car.settle(); car.draw(1);
      await kit.frame();
    }
    const five = this.cars[CARS.five];
    for (const { at: local, name } of RINGS) {
      const spot = new THREE.Vector3(), hitch: Hitch = { kind: 'loose', at: spot, body: five.body, local: new THREE.Vector3(...local), name, grasp: local[1] > 2 ? 4.9 : 2.2, ready: () => !this.upright, pulled: (force, way) => this.heel(force, way, local) };
      if (!this.upright && !this.left) { this.hands.winch.hitch(hitch); this.keep(() => this.hands.winch.unhitch(hitch)); }
    }
    await this.fall(); await kit.frame();
    await this.pack(); await kit.frame();
    await this.water(); await kit.frame();
    this.cord = new Model(await fetchModel('stories.train.cord'), this.mood, this.materials);
    this.cars[0].group.add(this.cord.group); this.cord.group.position.set(...CORD);
    await this.dress();
    this.populate();
    await this.light();
    await this.crowd.prepare();
    await warm(stage, group, () => kit.frame(), () => false);
    group.visible = true;
    this.act({ at: this.cordAt, reach: 2.1, weight: 0.5, label: 'Tirer le sifflet', ready: () => this.steam && this.tugged <= 0, run: () => this.whistle() });
    const honk = (event: KeyboardEvent) => { if (event.code === 'KeyG' && !event.repeat) this.loud(); };
    window.addEventListener('keydown', honk); this.keep(() => window.removeEventListener('keydown', honk));
    this.keep(() => this.shot.dispose());
    this.keep(() => { if (this.stage.hero.tug === this.guided) this.stage.hero.tug = null; });
    this.live({ step: (dt) => this.move(dt), update: (dt, alpha) => this.draw(dt, alpha) });
  }
  /** What moves on the engine, what lies beside the fall, and what the crate holds. */
  private async dress(): Promise<void> {
    const { rail, kit, cars: [engine] } = this, model = async (name: string) => new Model(await fetchModel(`stories.train.${name}`), this.mood, this.materials);
    for (const s of [-1, 1]) { const own = await model('rod'); engine.group.add(own.group); own.group.rotation.y = s > 0 ? 0 : Math.PI; this.rods.push(own.group); }
    if (!kit.memory.get('whistled', false) && !this.left) { this.nest = (await model('nest')).group; engine.group.add(this.nest); this.nest.position.set(0, ENGINE.stack[1] - 0.2, ENGINE.stack[2]); }
    for (const mesh of (await model('puff')).group.children as THREE.Mesh[]) { const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, PLUME.count); own.frustumCulled = false; own.receiveShadow = true; this.plume.push(own); engine.group.add(own); this.keep(() => own.dispose()); }
    this.cook();
    const five = this.bags[BAGS.length].thing, open = await model('crate-open');
    this.lids = { shut: [...five.group.children], open: open.group }; five.group.add(open.group); this.lid();
    await kit.frame();
    for (const mesh of (await model('mould')).group.children as THREE.Mesh[]) { const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, MOULDS); own.customDepthMaterial = mesh.customDepthMaterial; own.frustumCulled = false; own.castShadow = own.receiveShadow = true; own.visible = false; this.moulds.push(own); this.cars[CARS.five].group.add(own); this.keep(() => own.dispose()); }
    if (kit.memory.get('moulds', false)) this.strewn = 99;
    this.strew();
    // In the shade of a train that did not move, things grew.
    const turf = new THREE.Matrix4(), lie = new THREE.Quaternion(), full = new THREE.Vector3();
    for (const mesh of (await model('shade')).group.children as THREE.Mesh[]) {
      const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, 42);
      for (let n = 0; n < own.count; n++) { const w = Math.sin(n * 91.7) * 43758.5453, die = w - Math.floor(w), p = rail.beside(this.s0 - 43 + (n + die * 0.6) * 2.15, (die - 0.5) * 0.3); own.setMatrixAt(n, turf.compose(new THREE.Vector3(p.x, p.y + 0.02, p.z), lie.setFromAxisAngle(UP, p.heading + (n % 2) * Math.PI), full.setScalar(0.7 + 0.5 * die))); }
      own.customDepthMaterial = mesh.customDepthMaterial; own.receiveShadow = true; own.computeBoundingSphere();
      this.group.add(own); this.keep(() => own.dispose());
    }
    await kit.frame();
    // The way they came down: what broke off on the slope, smaller and smaller.
    const land = kit.canton.country.land, dice = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, at = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    for (const k of [0, 1, 2]) {
      const { group } = this.rocks[k].thing;
      for (const mesh of group.children as THREE.Mesh[]) {
        const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, 16);
        for (let n = 0; n < own.count; n++) {
          const id = n * 3 + k, far = dice(id) ** 0.8, p = rail.beside(2541.4 + (dice(id + 60) - 0.5) * (5 + 12 * far), 3.2 + 15 * far), scale = (0.1 + 0.3 * dice(id + 120) ** 2) * (1 + 0.5 * far);
          own.setMatrixAt(n, at.compose(new THREE.Vector3(p.x, land.height(p.x, p.z) + 0.25 * scale, p.z), turn.setFromEuler(new THREE.Euler((dice(id + 180) - 0.5) * 0.8, dice(id + 240) * 6.3, (dice(id + 300) - 0.5) * 0.8)), size.setScalar(scale)));
        }
        own.customDepthMaterial = mesh.customDepthMaterial; own.castShadow = own.receiveShadow = true; own.computeBoundingSphere();
        this.group.add(own); this.keep(() => own.dispose());
      }
    }
  }
  /** What he cooks is seen from the other end of the canyon. */
  private readonly plume: THREE.InstancedMesh[] = [];
  private cook(): void {
    const { plume, clock } = this, shown = this.phase !== 'run', whole = Math.floor(clock * PLUME.pace), part = clock * PLUME.pace - whole;
    for (const mesh of plume) {
      mesh.visible = shown;
      if (!shown) continue;
      for (let n = 0; n < PLUME.count; n++) { const [x, y, z, size, turn] = puffAt((n + part) / PLUME.count, n - whole); mesh.setMatrixAt(n, PUFF.compose(this.other.set(x, y, z), TWIST.setFromAxisAngle(UP, turn), BIG.setScalar(size))); }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  private readonly rods: THREE.Object3D[] = []; private nest: THREE.Object3D | null = null; private blown = 0; private lids!: { shut: THREE.Object3D[]; open: THREE.Object3D };
  /** They come out of the crate one after the other, left, right, left, and stop in line toward the engine. */
  private readonly moulds: THREE.InstancedMesh[] = []; private strewn = 0; private landed = 0;
  private strew(): void {
    const [mesh] = this.moulds, five = this.cars[CARS.five];
    if (!mesh || (mesh.visible && this.landed >= MOULDS)) return;
    const from = five.local(this.crateAt, this.other), inside = Math.abs(from.x) < 1.6 && Math.abs(from.z) < 5, [fx, fz] = [from.x, from.z];
    for (const own of this.moulds) own.visible = this.strewn > 0 && inside;
    if (!mesh.visible) return;
    for (let n = 0; n < MOULDS; n++) {
      const t = THREE.MathUtils.clamp((this.strewn - 0.15 - n * 0.24) / 0.5, 0, 1), side = n % 2 ? -1 : 1;
      if (t === 1 && n >= this.landed) { this.landed = n + 1; if (this.strewn < 90) this.stage.sound.play('thud', this.crateAt, 0.22, 16, 1.9 + 0.15 * side); }
      PUFF.compose(this.spare.set(fx + (side * 0.2 - fx) * t, CAR.floor + 0.45 * (1 - t) + 2.6 * t * (1 - t) + 0.005, fz + (-0.3 + n * 0.5 - fz) * t), TWIST.setFromAxisAngle(SIDE, (1 - t) * 6.28).multiply(this.spun.setFromAxisAngle(UP, side * 0.16)), BIG.setScalar(t > 0 ? 1 : 0.001));
      for (const own of this.moulds) own.setMatrixAt(n, PUFF);
    }
    for (const own of this.moulds) own.instanceMatrix.needsUpdate = true;
  }
  private lid(): void { const open = this.kit.memory.get('moulds', false); this.lids.open.visible = open; for (const one of this.lids.shut) one.visible = !open; }
  /** How the place feels: it was thirsty, it is not any more. */
  private weather(): void { const wet = this.full / FILL; this.mood.set({ uGrow: 0.25 + 0.75 * wet, uLife: 0.3 + 0.7 * wet, uMoss: 0.05 + 0.3 * wet, uSandy: 0.5 - 0.25 * wet, uGrime: 0.4 - 0.12 * wet }); }
  /** The light under the roofs: of the cars where they stand, and of the tower. */
  private async light(): Promise<void> {
    const list: { from: ArrayLike<number>; index: ArrayLike<number>; at: THREE.Matrix4 }[] = [], lamps: Lamp[] = [];
    for (const car of this.cars) { car.group.updateMatrixWorld(true); const { solid } = car.far.builder, { lamps: own } = car.near.builder; list.push({ from: solid.position, index: solid.index, at: car.group.matrixWorld }); for (const one of own) lamps.push({ ...one, at: one.at.clone().applyMatrix4(car.group.matrixWorld) }); }
    if (this.phase !== 'parked') for (const { far, group } of this.parts) list.push({ from: far.builder.solid.position, index: far.builder.solid.index, at: group.matrixWorld });
    const position = new Float32Array(list.reduce((sum, { from }) => sum + from.length, 0)), index = new Uint32Array(list.reduce((sum, one) => sum + one.index.length, 0)), v = new THREE.Vector3();
    let point = 0, face = 0;
    for (const { from, index: own, at } of list) {
      const first = point / 3;
      for (let k = 0; k < from.length; k += 3) { v.set(from[k], from[k + 1], from[k + 2]).applyMatrix4(at); position[point++] = v.x; position[point++] = v.y; position[point++] = v.z; }
      for (let k = 0; k < own.length; k++) index[face++] = first + own[k];
      await this.kit.frame();
    }
    await this.mood.bake(position, index, lamps, (x, z) => this.kit.canton.country.land.height(x, z), 0.3);
  }

  /** Where a car is, from its two bogies, and how car five leans. */
  private pose(car: Car): void {
    const s = this.s0 + this.run + this.jerk - (car.k - CARS.count / 2) * CARS.pitch, reach = car.k ? 3.9 : 2.6, a = this.rail.at(s + reach), c = this.rail.at(s - reach), yaw = Math.atan2(a.x - c.x, a.z - c.z), pitch = -Math.atan2(a.y - c.y, 2 * reach);
    car.stand((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, yaw, pitch, car.k === CARS.five ? this.lean : 0);
  }

  /** The beam, and the rocks it holds. */
  private async fall(): Promise<void> {
    const { kit, rail, stage: { world }, hands: { winch } } = this, kept = kit.memory.get<Fallen[] | null>('fallen', null);
    for (const [k, one] of [...ROCKS, BEAM].entries()) {
      const rock = 'r' in one, model = new Model(await fetchModel(rock ? `stories.train.rock${k}` : 'stories.train.beam'), this.mood, this.materials), p = rail.beside(one.s, one.off), turn = this.spun.setFromAxisAngle(UP, p.heading + (rock ? 0 : one.turn)), at: Fallen = [p.x, p.y + (rock ? one.r * 0.78 + 0.34 : 0.56), p.z, turn.x, turn.y, turn.z, turn.w];
      const thing = new Thing(world, model, rock ? null : BEAM.half, one.mass, 0.6);
      this.group.add(thing.group); this.keep(() => thing.dispose());
      thing.put(kept?.[k] ?? at); thing.body.setEnabled(false);
      const hitch: Hitch = { kind: 'loose', at: new THREE.Vector3(), body: thing.body, local: new THREE.Vector3(rock ? 0 : BEAM.half[0] - 0.4, 0.1, 0), collider: thing.collider, name: rock ? 'au rocher' : 'à la poutre', grasp: rock ? one.r + 1.5 : 2.2 };
      winch.hitch(hitch); this.keep(() => winch.unhitch(hitch));
      this.rocks.push({ thing, hitch, reach: rock ? one.r : 0.3, home: at });
    }
  }
  /** What car five carries on the wrong side. */
  private async pack(): Promise<void> {
    const { kit, stage: { world }, hands: { carry } } = this, five = this.cars[CARS.five], kept = kit.memory.get<Fallen[] | null>('bags', null), turn = five.body.rotation();
    for (const [k, one] of [...BAGS, { ...CRATE, name: 'la caisse' }].entries()) {
      const box = k === BAGS.length, thing = new Thing(world, new Model(await fetchModel(box ? 'stories.train.crate' : `stories.train.bag${k}`), this.mood, this.materials), one.half, box ? 34 : 16, 1.1), p = five.spot(one.at[0], one.at[1] + 1.16, one.at[2], new THREE.Vector3());
      this.group.add(thing.group);
      thing.put(this.left ? [p.x, p.y, p.z, turn.x, turn.y, turn.z, turn.w] : kept?.[k] ?? [p.x, p.y, p.z, turn.x, turn.y, turn.z, turn.w]);
      const load: Load = { body: thing.body, half: new THREE.Vector3(...one.half), name: one.name };
      this.bags.push({ thing, load, box });
      if (!this.left) carry.add(load);
      this.keep(() => { carry.remove(load); thing.dispose(); });
    }
    if (this.left) this.stow();
    const { load: { body } } = this.bags[BAGS.length], at = new THREE.Vector3();
    this.crateAt = at; at.copy(body.translation() as THREE.Vector3);
    const upright = () => this.upright; // the suitcases first for as long as they serve, the crate after
    this.act({ at, reach: 1.7, get weight() { return upright() ? 0.6 : 0.12; }, hold: 0.6, label: 'Ouvrir la caisse', ready: () => !kit.memory.get('moulds', false) && !carry.load && this.phase !== 'run', run: () => this.open() });
  }
  private crateAt!: THREE.Vector3;
  /** All of it back where luggage goes, now that the train moves. */
  private stow(): void {
    const five = this.cars[CARS.five], { carry } = this.hands;
    for (const [k, { thing, load, box }] of this.bags.entries()) {
      carry.remove(load);
      thing.body.setEnabled(false);
      thing.group.removeFromParent(); five.group.add(thing.group);
      thing.group.quaternion.identity();
      if (box) thing.group.position.set(-1.0, 1.15 + CRATE.half[1], -1.2); else thing.group.position.set(1.12, 1.15 + 2.02 + BAGS[k].half[1], BAGS[k].at[2]);
      thing.held = true;
    }
  }

  private async water(): Promise<void> {
    const p = this.rail.beside(TOWER.s, TOWER.off), at = new THREE.Vector3(p.x, p.y, p.z);
    await this.part('stories.train.tower', at, p.heading);
    const arm = new Thing(null, new Model(await fetchModel('stories.train.arm'), this.mood, this.materials)), pivot = new THREE.Vector3(-ARM.out, ARM.y, 0).applyAxisAngle(UP, p.heading).add(at);
    this.group.add(arm.group); arm.group.position.copy(pivot); this.keep(() => arm.dispose());
    const hitch: Hitch = { kind: 'loose', at: new THREE.Vector3(), name: 'au bras', grasp: 3.6, ready: () => !this.turned, pulled: (force, way) => { this.other.copy(way).multiplyScalar(force); this.spare.copy(hitch.at).sub(this.tower.pivot); this.twist = this.spare.z * this.other.x - this.spare.x * this.other.z; } };
    this.tower = { arm, hitch, chain: new THREE.Vector3(), pivot, yaw: p.heading };
    this.point();
    if (!this.turned && !this.left) { this.hands.winch.hitch(hitch); this.keep(() => this.hands.winch.unhitch(hitch)); }
    for (const name of ['fall', 'splash', 'pool'] as const) { const own = new Model(await fetchModel(`stories.train.${name}`), this.mood, this.materials).group; this.flow[name] = own; own.visible = false; if (name === 'pool') { this.cars[1].group.add(own); own.position.set(...TENDER.hatch as unknown as [number, number, number]); } else this.group.add(own); }
    this.act({ at: this.tower.chain, reach: 2.6, label: 'Tirer la chaîne', ready: () => !this.left && !this.steam && this.pour <= 0 && this.spill <= 0, run: () => { this.stage.sound.play('latch', this.tower.chain, 0.6, 24, 0.7); if (this.turned) { this.pour = 0.01; this.shower(); } else this.spill = 3.5; } });
  }
  private readonly flow: Record<string, THREE.Object3D> = {};
  private point(): void {
    const { arm, hitch, chain, pivot, yaw } = this.tower;
    arm.group.rotation.y = yaw + this.swing;
    hitch.at.set(-ARM.long, 0, 0).applyAxisAngle(UP, yaw + this.swing).add(pivot);
    chain.copy(hitch.at).setY(hitch.at.y - 1.6);
  }

  private populate(): void {
    const seat = (person: Person, car: number, x: number, y: number, z: number, face: number) => { this.riders.push({ person, car, at: new THREE.Vector3(x, y, z), face }); return person; };
    const life = { at: [0, 0, 0] as [number, number, number] };
    seat(this.person('hector', { ...life, act: 'watch', holds: 'lantern' }), 5, -0.95, 1.15, 5.65, 1.2);
    seat(this.person('celestin', { ...life, act: 'sleep', present: () => !this.steam }, false), 0, TABLE[0], TABLE[1], TABLE[2], Math.PI);
    seat(this.person('celestin', { ...life, act: 'wrench', present: () => this.steam }), 0, 1.02, ENGINE.floor, -3.3, 0.5);
    seat(this.somebodyNew('pear', 'sit'), 6, 0.95, 1.6, 1.0, -Math.PI / 2);
    this.board();
    if (this.left) return;
    this.mind('rocks', { at: () => this.rocks[0].thing.group.position, within: 34, cone: 0.35, time: 0.6 }, () => { if (this.clear) return; this.kit.memory.set('met', true); this.take(); });
    this.mind('cab', { at: () => this.cars[0].spot(0, 2.6, -4.1, this.sight), within: 24, cone: 0.3, time: 0.6 }, () => { if (!this.steam) this.cue('cab'); });
  }
  private readonly sight = new THREE.Vector3();
  private somebodyNew(who: string, act: Person['life']['stops'][number]['act']): Person { const one = this.crowd.add({ who: who as Person['life']['who'], stops: [{ at: [0, 0, 0], act }], level: true }); this.folk.push(one); return one; }
  /** They stay where they are in their car, wherever it is. */
  private board(): void {
    for (const { person, car, at, face } of this.riders) {
      const own = this.cars[car], p = own.spot(at.x, at.y, at.z, this.spare), [stop] = person.life.stops;
      stop.at[0] = p.x; stop.at[1] = p.z; stop.at[2] = p.y; stop.face = own.yaw + face;
      person.at.copy(p); person.heading = own.yaw + face;
    }
  }

  // ---- What happens
  /** Something pulls car five by `local`: what it is worth depends on where, and from which side. */
  private heel(force: number, way: THREE.Vector3, local: readonly number[]): void {
    const five = this.cars[CARS.five], side = way.x * Math.cos(five.yaw) - way.z * Math.sin(five.yaw), x = local[0] - LEAN.pivot, c = Math.cos(this.lean), s = Math.sin(this.lean), rx = x * c + local[1] * s, ry = -x * s + local[1] * c;
    this.pulled += (rx * way.y - ry * side) * force;
    if (force > 1200) { this.grip = 0.4; if (!this.kit.memory.get('hooked', false)) { this.kit.memory.set('hooked', true); this.cue('car-five'); } }
  }
  /** N·m toward the road: the car, and each thing in it according to where it lies. */
  private get weight(): number {
    const five = this.cars[CARS.five];
    let sum = HEEL.own;
    for (const { thing, load, box } of this.bags) { const p = five.local(thing.body.translation(), this.other); if (load.held || Math.abs(p.x) > 1.6 || Math.abs(p.z) > 5 || p.y < 0.9 || p.y > 4) continue; sum += HEEL.bag * (box ? 2 : 1) * THREE.MathUtils.clamp(p.x, -1.1, 1.1); }
    return sum;
  }
  private swayFive(dt: number): void {
    if (this.upright) return;
    const { stage: { sound, spray, hero } } = this, five = this.cars[CARS.five], before = this.lean, weight = this.weight, due = LEAN.most * (LEAN.light + (1 - LEAN.light) * THREE.MathUtils.clamp(weight / HEEL.full, 0, 1)), rest = this.rest += THREE.MathUtils.clamp(due - this.rest, -LEAN.ease * dt, LEAN.ease * dt), down = this.lean > LEAN.most * 0.42 ? weight : -Math.max(9000, 16000 - weight);
    let turn = down - this.pulled - HEEL.damp * this.heave;
    if (this.lean > rest) turn -= (this.lean - rest) * 4e5; // each suitcase moved is seen: it rises a little
    this.pulled = 0; this.grip -= dt; this.groan -= dt;
    this.heave += (turn / HEEL.turn) * dt;
    this.lean += this.heave * dt;
    if (this.lean > rest && this.heave > 0 && this.grip <= 0) { this.lean = rest; this.heave = 0; }
    this.lean = Math.min(this.lean, LEAN.over);
    const at = five.spot(0, 1.5, 0, this.spare);
    if (this.groan <= 0 && (Math.abs(this.lean - before) > 0.0004 || this.grip > 0)) { this.groan = 0.5; sound.play('creak', at, 0.6, 36, 0.55 + Math.random() * 0.2); }
    if (this.lean > 0) return;
    // It falls back on its wheels.
    this.lean = 0; this.heave = 0;
    this.kit.memory.set('upright', true);
    this.freeRings();
    sound.play('thud', at, 1, 60, 0.45); sound.play('rumble', at, 0.7, 50, 0.9); sound.play('creak', at, 0.6, 40, 0.8);
    for (let n = 0; n < 34; n++) { const p = five.spot(Math.random() > 0.5 ? 1.5 : -1.5, 0, (Math.random() - 0.5) * 11, new THREE.Vector3()); spray.puff(p, this.other.set(Math.random() - 0.5, 0.6 * Math.random(), Math.random() - 0.5).multiplyScalar(3), EARTH, 0.5, 2, 2.4, 0.5, 0.3); }
    if (at.distanceTo(hero.position) < 25) hero.jolt = Math.max(hero.jolt, 0.4);
    this.save();
  }
  private freeRings(): void { const { winch } = this.hands; for (const tie of [...winch.ties]) for (const { hitch } of [tie.a, tie.b]) if (hitch?.body === this.cars[CARS.five].body) { winch.untie(tie); break; } }

  private turnArm(dt: number): void {
    if (this.turned || this.left) return;
    const { sound } = this.stage, before = this.swing, twist = this.twist;
    this.twist = 0;
    const slip = Math.abs(this.turning) > 0.01 ? ARM.rust * 0.6 * Math.sign(this.turning) : THREE.MathUtils.clamp(twist, -ARM.rust, ARM.rust);
    this.turning += ((twist - slip) / ARM.turn - this.turning * 0.9) * dt;
    if (!twist && Math.abs(this.turning) < 0.03) this.turning = 0;
    this.swing = THREE.MathUtils.clamp(this.swing + this.turning * dt, -0.3, ARM.stuck + 0.1);
    if (this.swing !== before && (this.groan -= dt) <= 0) { this.groan = 0.45; sound.play('creak', this.tower.hitch.at, 0.5, 30, 1.1 + Math.random() * 0.3); }
    if (Math.abs(this.swing) < 0.07) { this.swing = this.turning = 0; this.kit.memory.set('arm', true); sound.play('latch', this.tower.hitch.at, 0.8, 34, 0.6); const { winch } = this.hands; for (const tie of [...winch.ties]) if (tie.a.hitch === this.tower.hitch || tie.b.hitch === this.tower.hitch) winch.untie(tie); }
    if (this.swing !== before) this.point();
  }

  /** Off the rail, all of it? */
  private look(): void {
    const { rail, rocks, stage } = this, ground = stage.ground as CantonGround;
    for (const { thing, home } of rocks) {
      const { body } = thing, t = body.translation(), here = Math.hypot(t.x - stage.focus.x, t.z - stage.focus.z) < 150 && ground.bears(t.x, t.z);
      if (body.isEnabled() !== here) body.setEnabled(here);
      if (here && t.y < ground.height(t.x, t.z) - 4) thing.put(home);
    }
    if (this.clear) return;
    const near = (x: number, z: number): number => { let best = Infinity, off = 9; for (let s = this.s0 + 48; s < FALL.to + 60; s += 1) { const p = rail.at(s), dx = x - p.x, dz = z - p.z, gap = dx * dx + dz * dz; if (gap < best) { best = gap; off = Math.abs(-dx * Math.cos(p.heading) + dz * Math.sin(p.heading)); if (gap > 3600) off = 99; } } return off; };
    this.bars = rocks.map(({ thing, reach }) => { const ends = thing.half ? [-thing.half[0], 0, thing.half[0]] : [0]; return ends.some((x) => { const p = thing.spot(x, 0, 0, this.other); return near(p.x, p.z) < 1.75 + reach; }); });
    const barred = this.bars.includes(true);
    const quiet = rocks.every(({ thing: { body } }) => !body.isEnabled() || body.isSleeping() || Math.hypot(body.linvel().x, body.linvel().z) < 0.6);
    this.barred = barred;
    if (barred || !quiet || !rocks.some(({ thing }) => thing.body.isEnabled())) return;
    this.kit.memory.set('clear', true); this.save();
    stage.sound.play('latch', rocks[0].thing.body.translation(), 0.5, 40, 1.3);
    this.cue('clear');
  }
  private save(): void {
    const { memory } = this.kit, of = ({ body }: Thing): Fallen => { const t = body.translation(), q = body.rotation(); return [t.x, t.y, t.z, q.x, q.y, q.z, q.w]; };
    if (this.rocks.length) memory.set('fallen', this.rocks.map(({ thing }) => of(thing)));
    if (this.bags.length && !this.left) memory.set('bags', this.bags.map(({ thing }) => of(thing)));
  }
  private open(): void {
    this.kit.memory.set('moulds', true); this.lid(); this.strewn = 0.001;
    const five = this.cars[CARS.five], from = five.local(this.crateAt, this.other), eye = (x: number, y: number, z: number) => five.spot(x, y, z, new THREE.Vector3());
    if (Math.abs(from.x) < 1.6 && Math.abs(from.z) < 5 && this.stage.mode === 'walk') this.shot.play({ from: eye(-0.45, CAR.floor + 1.75, 4.6), to: eye(-0.25, CAR.floor + 1.5, 4.0), at: eye(0.05, CAR.floor + 0.05, 1.3), long: 4.4, fov: 58 });
    this.stage.sound.play('crack', this.crateAt, 0.5, 24, 1.2); this.stage.sound.play('latch', this.crateAt, 0.4, 20, 0.8);
    this.cue('moulds');
  }

  /** Someone makes noise while he eats. */
  private loud(): void { if (this.phase === 'still' && !this.steam && this.clock > 4 && this.cars[0].spot(0, 2, 0, this.other).distanceTo(this.stage.focus) < 70) this.cue('horn'); }

  /** The cord. It leaves if nothing holds it, or it tries. */
  private whistle(): void {
    const { stage: { sound, hero } } = this, at = this.cars[0].spot(0, 4.4, 0.6, new THREE.Vector3());
    this.tugged = 1;
    if (this.phase === 'still' && this.clear && this.upright && !this.shy) {
      // The first time, one dares not.
      this.shy = true; this.jolt = 0.5; this.coax = 0.7; this.memory.teller.hush();
      sound.play('train-horn', at, 0.35, 60, 1.7);
      for (let n = 0; n < 3; n++) this.stage.spray.puff(at, this.other.set(0, 2, 0), STEAM, 0.2, 1, 2, 0.5, 0);
      return;
    }
    this.kit.memory.set('whistled', true);
    if (this.nest && !this.blown) this.blown = 0.001;
    sound.play('train-horn', at, 1, 160, 1.25);
    for (let n = 0; n < 16; n++) this.stage.spray.puff(at, this.other.set(Math.random() - 0.5, 4 + 3 * Math.random(), Math.random() - 0.5), STEAM, 0.35, 1.6, 3.2, 0.6, 0);
    if (this.phase !== 'still') return;
    if (this.clear && this.upright) { this.leave(); return; }
    this.jolt = 1; hero.jolt = Math.max(hero.jolt, 0.35);
    sound.play('creak', this.cars[CARS.five].spot(0, 1, 0, new THREE.Vector3()), 0.8, 60, 0.6);
    this.aim = this.upright ? 'rocks' : 'five';
  }
  private jolt = 0; private shy = false; private coax = 0; private proud = 0; private heed = 0;
  /** A word of the place told in its pauses: before the cord is pulled, then after. */
  private portion(id: string, part: number): void { const word = WORDS.find((one) => one.id === id), [say] = word?.say ?? []; if (word && typeof say === 'string') { const text = say.split(' … ')[part]; if (text) this.memory.tell({ ...word, say: [text] }); } }
  /** What is said without being asked. */
  private chat(dt: number): void {
    const { phase, memory: { teller }, stage: { hero, mode } } = this, here = mode === 'walk' && hero.out;
    if (this.coax > 0 && (this.coax -= dt) <= 0 && phase === 'still') this.portion('train.celestin.pull', 1);
    if (this.proud > 0 && (this.proud -= dt) <= 0) { const word = WORDS.find(({ id }) => id === 'train.hector.proud'); if (word) this.memory.tell(word); }
    if (phase !== 'still' || !here || teller.busy) return;
    if (this.steam && !this.asked && this.clear && this.upright && this.cars[0].spot(0, 1.4, -4, this.other).distanceTo(hero.position) < 2.6) { this.asked = true; this.portion('train.celestin.pull', 0); }
    // Inside the car that leans, Hector says why, before anybody touches anything.
    if (this.upright || this.kit.memory.get('hooked', false)) return;
    const p = this.cars[CARS.five].local(hero.position, this.other);
    if (Math.abs(p.x) > 1.5 || Math.abs(p.z) > 4.8 || p.y < 0.9 || p.y > 3.6) { this.heed = 0; return; }
    if ((this.heed += dt) > 1.2) { this.kit.memory.set('hooked', true); this.cue('car-five'); }
  }
  private asked = false;
  private leave(): void {
    const { kit } = this;
    this.hands.carry.release(false);
    this.save();
    kit.memory.set('gone', true);
    this.stow();
    this.phase = 'run';
    this.mood.uniforms.uBaked.value = 0; // what was worked out where it stood
    kit.canton.sites.repose('train');
    this.finish();
    this.stage.sound.play('rumble', this.cars[0].spot(0, 1, 0, this.other), 0.8, 90, 0.7);
    this.memory.teller.hush(); this.proud = 5;
    // Seen from the ground, it is a train that leaves.
    const s = this.s0 + (CARS.count / 2) * CARS.pitch, eye = (along: number, off: number, up: number) => { const p = this.rail.beside(s + along, off); return new THREE.Vector3(p.x, this.kit.canton.country.land.height(p.x, p.z) + up, p.z); };
    this.shot.play({ from: eye(17, -6.5, 1.5), to: eye(20, -7.5, 2.4), at: eye(3, 0.5, 4.2), long: 6, fov: 52 });
  }
  /** Something on the rail before the engine: m from its nose. */
  private ahead(): number {
    const { stage: { vehicle, hero, mode }, cars } = this, seen = (x: number, y: number, z: number, wide: number) => { const p = cars[0].local({ x, y, z }, this.other); return Math.abs(p.x) < wide && p.z > ENGINE.nose - 3 && Math.abs(p.y) < 4 ? p.z - ENGINE.nose : Infinity; };
    const t = vehicle.chassis.translation(), truck = seen(t.x, t.y, t.z, 3) - 2.4;
    return Math.min(truck, mode === 'walk' && hero.out ? seen(hero.position.x, hero.position.y, hero.position.z, 1.7) : Infinity);
  }
  private drive(dt: number): void {
    const left = RUN.long - this.run, gap = this.ahead(), top = Math.min(RUN.speed, Math.sqrt(Math.max(0, 2 * RUN.stop * (left - 0.05))), gap < 40 ? Math.sqrt(Math.max(0, 2 * 3 * (gap - 2.5))) : Infinity);
    this.speed += THREE.MathUtils.clamp(top - this.speed, -4 * dt, RUN.start * dt);
    if (gap < 12 && this.speed < 0.4 && (this.wait -= dt) <= 0) { this.wait = 3.5; this.stage.sound.play('train-horn', this.cars[0].spot(0, 4, 0, this.other), 0.9, 120, 1.25); }
    this.run += this.speed * dt;
    if (left > 0.12) return;
    this.run = RUN.long; this.speed = 0; this.phase = 'parked';
    this.stage.sound.play('slide', this.cars[0].spot(0, 1, 0, this.other), 0.6, 60, 0.6);
    void this.light();
  }

  /** The way along a car that brings him before its steps, and whether he pushes beside them. */
  private readonly aside = new THREE.Vector3();
  private readonly guided = (velocity: THREE.Vector3): void => { velocity.x += this.aside.x; velocity.z += this.aside.z; };
  /** Against the end of a car but a step aside of the opening, his body does not pass between the wall and the rail: he slides to it. */
  private slip(): void {
    const { hero, mode } = this.stage;
    if (hero.tug === this.guided) hero.tug = null;
    if (mode !== 'walk' || !hero.out || hero.tug || hero.state !== 'walking' || hero.walk.wanted < 1) return;
    for (const car of this.cars) {
      if (car.k < 2) continue;
      const { x, y, z } = car.local(hero.character.at, this.other), side = Math.sign(x), end = Math.sign(z), [low, high] = CAR.stairs, mid = (low + high) / 2, off = Math.abs(z) - mid;
      if (Math.abs(x) < 1.6 || Math.abs(x) > 2.2 || Math.abs(y) > 0.6 || Math.abs(off) > 0.9 || Math.abs(off) < 0.22) continue;
      const o = car.spot(0, 0, 0, this.other), ox = o.x, oz = o.z, across = car.spot(1, 0, 0, this.other), inward = -side * (Math.sin(hero.walk.heading) * (across.x - ox) + Math.cos(hero.walk.heading) * (across.z - oz));
      if (inward < 0.6) return;
      const along = car.spot(0, 0, 1, this.other), pace = -1.5 * Math.sign(off) * end;
      this.aside.set((along.x - ox) * pace, 0, (along.z - oz) * pace);
      hero.tug = this.guided;
      return;
    }
    this.cross();
  }
  /** Before a door, or the opening from one platform to the next (car five leaning, the two do not face each other): he is brought to the middle of the one he goes to, not held by its post. */
  private cross(): void {
    const { hero } = this.stage, { at } = hero.character, sin = Math.sin(hero.walk.heading), cos = Math.cos(hero.walk.heading);
    let closest = 1.1, x = 0, one: Car | null = null;
    for (const car of this.cars) {
      if (car.k < 2) continue;
      const p = car.local(this.sight.set(at.x, at.y + 0.6, at.z), this.other), end = Math.sign(p.z), ahead = end * (sin * Math.sin(car.yaw) + cos * Math.cos(car.yaw));
      if (p.y < 1.2 || p.y > 3 || Math.abs(p.x) > 1 || Math.abs(ahead) < 0.6) continue;
      for (const plane of [CAR.end - 0.06, CAR.half]) {
        const left = (plane - Math.abs(p.z)) * Math.sign(ahead); // m to go before it, less than none once it is behind him
        if (left > -0.25 && left < closest) { closest = left; x = p.x; one = car; }
      }
    }
    if (!one || Math.abs(x) < 0.14) return;
    const pace = -Math.sign(x) * Math.min(1.6, 5 * Math.abs(x));
    this.aside.set(Math.cos(one.yaw) * pace, 0, -Math.sin(one.yaw) * pace);
    hero.tug = this.guided;
  }

  // ---- Each step
  private move(dt: number): void {
    this.slip();
    if (this.phase !== 'parked') { this.swayFive(dt); this.turnArm(dt); }
    if (this.jolt > 0) { this.jolt = Math.max(0, this.jolt - dt / 1.6); this.jerk = 0.22 * Math.sin((1 - this.jolt) * Math.PI) ** 2; } else this.jerk = 0;
    if (this.phase === 'run') this.drive(dt);
    for (const car of this.cars) { car.before(); this.pose(car); car.go(); }
    for (const { thing } of this.rocks) thing.before();
    for (const { thing } of this.bags) if (!thing.held) thing.before();
    if (this.phase === 'still') for (const [k, { thing, load }] of this.bags.entries()) {
      // What is lost comes back on its seat.
      const t = thing.body.translation(), { focus } = this.stage, here = load.held || Math.hypot(t.x - focus.x, t.z - focus.z) < 120;
      if (!load.held && thing.body.isEnabled() !== here) thing.body.setEnabled(here);
      if (here && !load.held && t.y < this.stage.ground.height(t.x, t.z) - 3) { const one = k < BAGS.length ? BAGS[k] : CRATE, p = this.cars[CARS.five].spot(one.at[0], one.at[1] + 1.3, one.at[2], this.spare); thing.put([p.x, p.y, p.z, 0, 0, 0, 1]); }
    }
  }

  // ---- Each image
  private draw(dt: number, alpha: number): void {
    const { stage: { camera, sound, spray }, cars, spare } = this;
    if (!this.group.visible) return;
    for (const car of cars) { car.draw(alpha, this.run + this.jerk, camera.position); }
    const turn = (this.run + this.jerk) / 0.78;
    for (const [k, one] of this.rods.entries()) { const a = turn + k * Math.PI / 2; one.position.set(k ? 0.93 : -0.93, 0.78 + 0.3 * Math.cos(a), -0.1 + 0.3 * Math.sin(a)); }
    // Eleven years of straw go up with the first steam.
    if (this.nest && this.blown) { const t = (this.blown += dt); this.nest.position.set(1.4 * t, ENGINE.stack[1] - 0.2 + 9 * t - 4.6 * t * t, ENGINE.stack[2] + 1.8 * t); this.nest.rotation.set(2.1 * t, 3 * t, 1.3 * t); if (t > 3) { this.nest.removeFromParent(); this.nest = null; } }
    if (this.phase === 'run') this.board();
    for (const { thing } of this.rocks) thing.draw(alpha);
    for (const { thing } of this.bags) if (!thing.held) thing.draw(alpha);
    if (this.phase !== 'parked' && this.bags.length) this.crateAt.copy(this.bags[BAGS.length].thing.group.getWorldPosition(spare)); else this.bags[BAGS.length]?.thing.group.getWorldPosition(this.crateAt);
    cars[0].spot(...CORD, this.cordAt); this.cordAt.y -= 1.2;
    this.tugged = Math.max(0, this.tugged - dt * 1.6);
    this.cord.group.position.y = CORD[1] - 0.22 * Math.sin(this.tugged * Math.PI);
    // Water.
    const tip = this.tower.hitch.at;
    if (this.pour > 0 || this.spill > 0) {
      sound.loop('train water', 'water', tip, 0.8, 26, 0.9);
      this.gush(dt, tip);
    } else if (this.flow.fall.visible) { this.flow.fall.visible = this.flow.splash.visible = false; this.fallen = 0; }
    const { pool } = this.flow; pool.visible = this.full > 0.4; pool.position.y = TENDER.hatch[1] + 0.03 + 0.2 * (this.full / FILL);
    if (this.strewn && this.strewn < 90) { this.strewn += dt; this.strew(); }
    if (this.spill > 0) this.spill -= dt;
    if (this.pour > 0) { this.pour += dt; this.full = Math.min(FILL, this.full + dt); this.weather(); if (this.full >= FILL) { this.pour = 0; this.kit.memory.set('steam', true); this.wake(); } }
    if (this.steam) this.breathe(dt);
  }
  private fallen = 0;
  /** What he pulls falls behind him, or on him: seen from the side of the cliff. */
  private shower(): void {
    const eye = (z: number, up: number, off: number) => this.cars[1].spot(off, up, z, new THREE.Vector3());
    this.shot.play({ from: eye(0.9, 4.3, -4.6), to: eye(0.1, 3.9, -3.9), at: eye(TENDER.hatch[2], 3.7, 0), long: 4.6, fov: 50 });
  }
  /** From the sleeve down to the mouth of the tender, to the ground, or to the hat of whoever stands under it, who drinks. */
  private gush(dt: number, tip: THREE.Vector3): void {
    const { flow: { fall, splash }, stage: { hero, spray, mode, ground }, hands: { health }, spare, other } = this, { at } = hero.character, top = tip.y - 1.42;
    const under = mode === 'walk' && hero.out && Math.hypot(at.x - tip.x, at.z - tip.z) < 0.62 && at.y < top;
    // Over him if he is there, and down all the same: the hatch, or the ground.
    const low = this.pour > 0 ? this.cars[1].spot(0, TENDER.hatch[1] + 0.06 + 0.2 * (this.full / FILL), TENDER.hatch[2], other).y : ground.height(tip.x, tip.z);
    this.fallen = Math.min(top - low, this.fallen + 9 * dt);
    fall.visible = true; fall.position.set(tip.x, top, tip.z); fall.rotation.y = -this.clock * 9; fall.scale.set(under ? 1.7 : 1, Math.max(0.05, this.fallen), under ? 1.7 : 1);
    splash.visible = this.fallen >= top - low - 0.01; splash.position.set(tip.x, low, tip.z); splash.rotation.y = this.clock * 5; splash.scale.set(1, 0.8 + 0.35 * Math.sin(this.clock * 31), 1).multiplyScalar(under ? 1.35 : 1);
    if (!splash.visible) return;
    if (under) for (let n = 0; n < 3; n++) { const a = Math.random() * 6.28; spray.puff(spare.set(at.x + Math.sin(a) * 0.35, Math.min(top, at.y + 1.75), at.z + Math.cos(a) * 0.35), other.set(Math.sin(a) * 1.5, 0.8, Math.cos(a) * 1.5), WATER, 0.09, 0.5, 1.9, 0.7, 1); }
    if (under) health.water = Math.max(health.water, Math.min(HEALTH.chambers, health.water + 1.6 * dt));
    // Full, it runs over.
    const over = this.pour > 0 && this.full > FILL * 0.72;
    for (let n = 0; n < (over ? 5 : 2); n++) { const a = Math.random() * 6.28, r = over ? 0.45 : 0.15; spray.puff(spare.set(tip.x + Math.sin(a) * r, low + (over ? 0.02 : 0.12), tip.z + Math.cos(a) * r), other.set(Math.sin(a) * 1.7, over ? 0.9 : 1.5, Math.cos(a) * 1.7), WATER, 0.11, 0.6, 1.9, 0.7, 1); }
  }
  private wake(): void { const { sound } = this.stage, at = this.cars[0].spot(0, 3, 2, this.spare); sound.play('rumble', at, 0.6, 50, 1.2); sound.play('latch', at, 0.5, 40, 0.6); this.cue('wakes'); }
  /** Smoke by beats, faster as it goes. */
  private breathe(dt: number): void {
    const { stage: { spray, sound, daylight }, cars, speed } = this, run = this.phase === 'run', stack = cars[0].spot(...ENGINE.stack as unknown as [number, number, number], this.spare);
    if (stack.distanceTo(this.stage.focus) > 700) return;
    this.beat += dt * (run ? 0.9 + speed * 0.42 : 0.5);
    if (this.beat >= 1) {
      this.beat -= 1; this.puffed++;
      sound.play('thud', stack, run ? 0.5 : 0.16, 45, run ? 1.5 : 0.9);
      const yaw = cars[0].yaw, count = run ? 9 : 3, tint = (this.puffed % 2 ? STEAM : SOOT).clone().multiply(daylight.tint);
      for (let n = 0; n < count; n++) spray.puff(stack, this.other.set(Math.sin(yaw) * speed * 0.55 + (Math.random() - 0.5) * 0.9, 2.2 + 2.4 * Math.random() * (run ? 1.5 : 0.7), Math.cos(yaw) * speed * 0.55 + (Math.random() - 0.5) * 0.9), tint, run ? 0.6 : 0.4, 3.4, 4.2, run ? 0.6 : 0.4, 0);
      if (run && this.puffed % 2) for (const s of [-1, 1]) spray.puff(cars[0].spot(s * 1.4, 0.7, 4.6, this.sight), this.other.set(Math.cos(yaw) * s * 3, 0.4, -Math.sin(yaw) * s * 3), STEAM, 0.3, 1.1, 3, 0.5, 0.05);
    }
    if (run) sound.loop('train rolls', 'rumble', cars[3].spot(0, 0.5, 0, this.sight), 0.12 + 0.05 * speed, 34, 0.7 + speed * 0.06);
  }

  override update(dt: number): void {
    super.update(dt);
    this.clock += dt;
    this.cook();
    const { uPower, uBounce } = this.mood.uniforms;
    uBounce.value = 1.15; // the red walls send the sun back in by the windows
    if (this.steam) uPower.value = Math.max(uPower.value, 0.5); else uPower.value *= 0.35;
    if ((this.look3 -= dt) <= 0) { this.look3 = 0.4; if (this.rocks.length) this.look(); }
    if ((this.kept -= dt) <= 0) { this.kept = 6; if (this.phase === 'still' && this.clock > 3) this.save(); }
    const { stage: { focus, mode, hero } } = this, { memory } = this.kit;
    if (!memory.get('greeted', false) && !this.left && mode === 'walk' && hero.out && this.beside(focus) < 7) { memory.set('greeted', true); memory.set('met', true); this.take(); this.cue('arrive'); }
    this.chat(dt);
    this.guide(focus);
    this.shot.update(dt);
  }
  /** Which of them still lie on the rail. */
  private bars: boolean[] = [];
  private look3 = 0; private kept = 6;
  /** m from the side of the train. */
  private beside(focus: THREE.Vector3): number { return Math.min(...this.cars.map((car) => { const p = car.local(focus, this.other); return Math.hypot(Math.max(0, Math.abs(p.x) - 1.5), Math.max(0, Math.abs(p.z) - 6.7), Math.max(0, p.y - 5)); })); }

  /** What still holds it back, the closest first; what the engine strained against before all. */
  private guide(focus: THREE.Vector3): void {
    const { objective, goals, cars } = this, away = Math.min(cars[3].group.position.distanceTo(focus), this.rocks[0]?.thing.group.position.distanceTo(focus) ?? Infinity);
    if (this.phase !== 'still' || !this.kit.memory.get('met', false) || away > 190) { if (this.told) { objective.set(''); this.told = ''; } return; }
    cars[CARS.five].spot(-1.6, 3.7, 0, goals.five.at); goals.cord.at.copy(this.cordAt).setY(this.cordAt.y + 1);
    if (!this.turned) goals.water.at.copy(this.tower.hitch.at); else { goals.water.at.copy(this.tower.chain); goals.water.text = 'Remplir la chaudière'; }
    const rock = this.rocks[Math.max(0, this.bars.lastIndexOf(true))];
    goals.rocks.at.copy(rock.thing.group.position).y += 1.4;
    goals.crate.at.copy(this.crateAt).y += 0.9;
    const left = [...(this.upright && !this.kit.memory.get('moulds', false) && this.crateAt.distanceTo(focus) < 19 ? ['crate'] : []), ...(this.clear ? [] : ['rocks']), ...(this.upright ? [] : ['five']), ...(this.steam ? [] : ['water'])] as (keyof typeof goals)[];
    let next: keyof typeof goals = 'cord';
    if (left.length) { const gap = (name: keyof typeof goals) => goals[name].at.distanceTo(focus) - (name === this.aim ? 25 : 0); next = left.reduce((best, one) => (gap(one) < gap(best) ? one : best)); }
    this.aim = next;
    this.told = goals[next].text;
    objective.set(goals[next].text, goals[next].at);
  }
  private readonly goals = { rocks: { text: 'Dégager la voie', at: new THREE.Vector3() }, five: { text: 'Redresser la voiture cinq', at: new THREE.Vector3() }, water: { text: 'Donner à boire à la chaudière', at: new THREE.Vector3() }, crate: { text: 'Ouvrir la caisse', at: new THREE.Vector3() }, cord: { text: 'Tirer le sifflet', at: new THREE.Vector3() } };

  override get triangles(): number { let sum = super.triangles; for (const car of this.cars) sum += car.triangles; for (const { thing } of [...this.rocks, ...this.bags]) sum += thing.triangles; return sum; }
  /** `seen`: what a player sees of it, for tools/play/train.mjs, which only reads. */
  override near(): Near & { seen: object } {
    const near = super.near(), own = this;
    return { ...near, get triangles() { return own.triangles; }, get seen() {
      const at = (v: THREE.Vector3) => [v.x, v.y, v.z];
      return { tied: [...own.hands.winch.ties].map((tie) => [tie.held ? 'hand' : 'both', own.rocks.findIndex(({ hitch }) => hitch === tie.b.hitch), Math.round(tie.tension), +tie.strain.toFixed(2)]), lean: own.lean, swing: own.swing, full: own.full, gone: own.run, speed: own.speed, phase: own.phase, clear: own.clear, upright: own.upright, steam: own.steam, arm: own.turned, moulds: own.kit.memory.get('moulds', false), shot: own.shot.on, shy: own.shy, done: own.done, weight: own.bags.length ? own.weight : 0, barred: own.barred, bars: own.bars, goal: own.told,
        rocks: own.rocks.map(({ hitch }) => at(hitch.at)), bags: own.bags.map(({ thing }) => at(thing.group.getWorldPosition(new THREE.Vector3()))), rings: RINGS.map(({ at: p }) => at(own.cars[CARS.five].spot(...p, new THREE.Vector3()))), tip: at(own.tower.hitch.at), chain: at(own.tower.chain), cord: at(own.cordAt),
        /** A place of a car, in the world. */ spot: (car: number, x: number, y: number, z: number) => at(own.cars[car].spot(x, y, z, new THREE.Vector3())), rail: (s: number, off: number) => { const p = own.rail.beside(s, off); return [p.x, p.y, p.z, p.heading]; } };
    } };
  }
  override dispose(): void { if (this.told) this.objective.set(''); if (this.phase === 'run') this.run = RUN.long; if (this.rocks.length === ROCKS.length + 1 && this.clock > 3) this.save(); super.dispose(); }
}

export async function STORY(kit: Kit): Promise<Near> { return (await LastTrain.raise(kit)).near(); }
