import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { geometry } from '../../architecture/geometry';
import { Builder } from '../../architecture/mesh';
import { vent, type Vent } from '../../adventure/world/vent';
import { save } from '../../atlas/save';
import type { Kit, Near } from '../../canton/sites';
import type { Arena, Part as Living } from '../../labs/contract';
import type { Place } from '../../lore';
import type { Hold } from '../../player/player';
import type { Part } from '../../quarter/ensemble';
import type { Person } from '../../folk/crowd';
import { LETTER_IDS, letters, type LetterId } from '../letters';
import { Tale } from '../tale';
import { Air } from './air';
import { Prop } from './pieces';
import { BELL, BOOTH, CELLAR, CRANK, DUNE, inPit, LANTERN, LEONIE, LETTERS, LEVER, LIFT, LOFT, POLE, POLES, roofAt, SKYLIGHT, SLUICE, TOWER, TRAP, WHEEL } from './plan';
import { Shot } from './shot';
import { Basin, cellarBed, EMPTY, FULL, hallBed, HEAPED, JAMMED, sortingBed, SWEPT } from './sand';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), GRIT = new THREE.Color(0xc99a63);
const STOPPED = 4 + 5 / 60; // h, when the last mail left
const RISE = { speed: 9.5, out: 19.5, throw: 8.5, away: 5.5 }; // m/s in the column, m where it lets go, m/s up and out
const AJAR = 2.8; // rad: folded back along the booth, out of the picture of whoever stands at the counter
const LOW = CELLAR + 0.1; // the floor of the lift at the bottom
const approach = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by));

/** The post office under the dune. What is where: plan.ts. */
class Post extends Tale {
  private readonly frame = new THREE.Group(); private readonly inside = new THREE.Group();
  private readonly rooms: Part[] = [];
  private readonly air = new Air();
  private hall!: Basin; private sorting!: Basin; private cellar!: Basin;
  private props!: Record<'cap' | 'wheel' | 'crank' | 'lever' | 'gate' | 'jam' | 'door' | 'lid' | 'receiver' | 'cage' | 'sprout' | 'garden' | 'flying' | 'flag', Prop>;
  private readonly needles: { hour: THREE.Object3D[]; minute: THREE.Object3D[] } = { hour: [], minute: [] };
  private readonly mail = new Map<LetterId, { prop: Prop; from: THREE.Vector3; fallen: number }>();
  private readonly swarm: THREE.Object3D[] = [];
  private lift!: { body: RAPIER.RigidBody; y: number; before: number; to: number; speed: number; shake: number };
  private gateBody!: RAPIER.RigidBody; private flap!: RAPIER.RigidBody; private pli: RAPIER.Collider | null = null; private pane!: RAPIER.Collider;
  private draught!: Vent;
  private turned = 0; private tugged = 0; private raised = 0; private pulled = 0; private opened = 0; private sunk = 0; // 0..1: the wheel, the bag, the gate, the lever, the booth, the lid
  private clock = 0; private ring = 0; private told = ''; private flying = false; private flown = false; private green = 0; private lost = false; private bloom = 0; private burst = 0; private strokes = 0; private rung = 0; private stamping = 0;
  private readonly shot = new Shot(this.stage); private sleeper!: Person; private breath!: THREE.Object3D;
  private readonly pending: [string, Place?][] = [];
  private readonly spare = new THREE.Vector3(); private readonly other = new THREE.Vector3(); private readonly spun = new THREE.Quaternion();

  static async raise(kit: Kit): Promise<Post> { const post = new Post(kit, 'post', 'sunken-post'); try { await post.build(); } catch (error) { post.dispose(); throw error; } return post; }

  // ---- What was done
  private is(what: 'trap' | 'bag' | 'gate' | 'lift' | 'blown' | 'booth'): boolean { return this.kit.memory.get(what, false); }
  private mark(what: 'trap' | 'bag' | 'gate' | 'lift' | 'blown' | 'booth'): void { this.kit.memory.set(what, true); }
  private taken(id: LetterId): boolean { return letters.taken(id); }
  private get hallTo(): number { return !this.is('trap') ? FULL : this.is('bag') ? EMPTY : JAMMED; }
  private get heapTo(): number { return this.is('blown') ? -1.5 : this.is('bag') ? 2.7 : this.is('trap') ? 1.5 : -0.6; }
  private get awake(): boolean { return save.job('dam-root') === 'done'; }
  private get out(): boolean { const { hour } = this.stage.daylight; return save.job('roots-bistro') === 'done' && (hour >= 15 || hour < 1); }
  /** The floor of the hall can be seen. */
  private get clear(): boolean { return this.hall.level < -3.2; }

  // ---- Building
  private async build(): Promise<void> {
    const { kit, site, frame, inside, group, stage, air } = this, foot = this.spot(0, 0, 0), yaw = site.heading;
    this.green = this.bloom = this.done ? 1 : 0;
    this.tint();
    frame.position.copy(foot); frame.rotation.y = yaw; frame.add(inside, air.group); group.add(frame); frame.updateMatrixWorld(true);
    for (const name of ['walls', 'roof', 'lantern', 'tower', 'yard']) { await this.part(`stories.post.${name}`, foot, yaw); await kit.frame(); }
    await this.part('stories.post.collar', foot, yaw, { sharp: false }); await kit.frame();
    await this.telegraph();
    for (const name of ['hall', 'booth', 'sorting', 'loft', 'cellar']) { this.rooms.push(await this.part(`stories.post.${name}`, foot, yaw, { sharp: false })); await kit.frame(); }
    await this.bake((x, z) => kit.canton.country.land.height(x, z)); await kit.frame();
    this.hall = new Basin(this, hallBed, this.hallTo); await kit.frame();
    this.sorting = new Basin(this, sortingBed, this.is('gate') ? SWEPT : HEAPED); await kit.frame();
    this.cellar = new Basin(this, cellarBed, this.heapTo); await kit.frame();
    inside.add(this.hall.mesh, this.sorting.mesh, this.cellar.mesh);
    await this.mount(); await kit.frame();
    this.furnish();
    // Asleep on her stool until the water of the dam is shared; then at work, but for the evenings when the bistro is open.
    const seat: [number, number, number] = [LEONIE[0], LEONIE[2], LEONIE[1]], face = this.spot(LEONIE[0], 1.6, LEONIE[2]), nowhere = new THREE.Vector3(0, 1e6, 0);
    this.sleeper = this.person('leonie', { at: seat, act: 'sleep', holds: 'stamp', present: () => this.clear && !this.awake }, false); this.sleeper.life.fixed = this.sleeper.life.shut = true;
    this.person('leonie', { at: seat, act: 'serve', holds: 'stamp', present: () => this.clear && this.awake && !this.out }).life.fixed = true;
    this.mind('leonie', { at: () => (this.clear && this.awake && !this.out ? face : nowhere), within: 9, cone: 0.5, time: 0.6 }, () => this.say('wakes'));
    if (!this.done) this.mind('roof', { at: this.spot(0, LANTERN.sill, LANTERN.z), within: 16, cone: 0.7, time: 0.6 }, () => { if (!this.is('trap')) this.say('post', 'phone'); });
    const own: Living = { step: (dt) => this.move(dt), update: (dt) => this.draw(dt) };
    stage.add(own); this.keep(() => stage.remove(own)); this.keep(() => air.dispose()); this.keep(() => this.shot.dispose());
  }

  /** Poles that lean each its own way, and the wires that still hold them. */
  private async telegraph(): Promise<void> {
    const { kit, frame } = this, b = new Builder(true), ends: THREE.Vector3[][] = [], turn = new THREE.Quaternion(), at = new THREE.Vector3(), euler = new THREE.Euler();
    ends.push([-0.95, -0.44, 0.44, 0.95].map((x) => new THREE.Vector3(6.9, 8.6 - 0.1 * Math.abs(x), 1.6 + x * 0.6)));
    for (const [k, [x, z]] of POLES.entries()) {
      const p = this.spot(x, 0, z), y = kit.canton.country.land.height(p.x, p.z) - this.site.at.y, yaw = Math.atan2(12, 15), pitch = [0.1, -0.05, 0.07, -0.03][k], roll = [-0.13, 0.06, -0.05, 0.09][k];
      euler.set(pitch, yaw, roll, 'YXZ'); turn.setFromEuler(euler);
      const part = await this.part('stories.post.pole', this.spot(x, y, z), this.site.heading + yaw, { lit: false }); part.group.quaternion.setFromAxisAngle(UP, this.site.heading).multiply(turn); part.group.updateMatrixWorld(true);
      ends.push([-0.95, -0.44, 0.44, 0.95].map((q) => at.set(q, POLE + 0.28, 0.12).applyQuaternion(turn).add(this.other.set(x, y, z)).clone()));
      await kit.frame();
    }
    for (let k = 0; k + 1 < ends.length; k++) for (let n = 0; n < 4; n++) { if (k === 1 && n === 2) continue; const a = ends[k][n], c = ends[k + 1][n], sag = 0.045 * a.distanceTo(c) * (1 + 0.25 * n); b.tube(Array.from({ length: 11 }, (_, q) => { const t = q / 10; return [a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (c.z - a.z) * t]; }), 0.017, 3, { color: 0x3a302a, kind: 'metal', ghost: true }, false); }
    const wires = new THREE.Mesh(geometry(b.solid), this.materials.wall); wires.castShadow = false; frame.add(wires);
  }
  private async mount(): Promise<void> {
    const { frame, inside, kit, stage: { world } } = this, load = async (name: string, to: THREE.Object3D = inside) => { const prop = await Prop.load(this, name); to.add(prop.group); await kit.frame(); return prop; };
    this.props = { cap: await load('cap', frame), wheel: await load('wheel'), crank: await load('crank'), lever: await load('lever'), gate: await load('gate'), jam: await load('jam'), door: await load('door'), lid: await load('lid'), receiver: await load('receiver'), cage: await load('cage'), sprout: await load('sprout'), garden: await load('garden', frame), flying: await load('flying', frame), flag: await load('flag', frame) };
    const { cap, wheel, crank, lever, gate, jam, door, lid, receiver, cage, sprout, garden, flying, flag } = this.props;
    cap.group.position.set(LANTERN.x, LANTERN.top + 0.16, LANTERN.z);
    wheel.group.position.set(...WHEEL); crank.group.position.set(...CRANK); lever.group.position.set(LEVER[0], LEVER[1] + 0.3, LEVER[2]);
    gate.group.position.set(SLUICE.x, 0, -4.3); jam.group.position.set(TRAP.x, 0.1, TRAP.z); lid.group.position.set(TRAP.x, -0.5, TRAP.z - TRAP.half); lid.group.rotation.x = 0;
    door.group.position.set(BOOTH.x - BOOTH.half, 0, BOOTH.z - BOOTH.half); receiver.group.position.set(BOOTH.x + BOOTH.half - 0.27, 1.62, BOOTH.z + 0.24);
    cage.group.position.set(LIFT.x, LOW, LIFT.z); sprout.group.position.set(...LETTERS['letter-soil'].at).setY(CELLAR); flying.group.visible = false;
    garden.group.visible = this.done;
    // The hands, in the frame of the tower, which leans.
    const leaning = new THREE.Group(); leaning.position.set(TOWER.x, 6, TOWER.z); leaning.rotation.set(TOWER.lean * 0.5, 0, TOWER.lean, 'YXZ'); frame.add(leaning);
    const hour = await Prop.load(this, 'hour'), minute = await Prop.load(this, 'minute');
    for (let k = 0; k < 4; k++) { const face = new THREE.Group(); face.rotation.y = (k * Math.PI) / 2; leaning.add(face); for (const [prop, list] of [[hour, this.needles.hour], [minute, this.needles.minute]] as const) { const own = k ? prop.twin() : prop.group; own.position.set(0, TOWER.dial - 6, TOWER.w / 2 + 0.07); face.add(own); list.push(own); } }
    flag.group.position.set(TOWER.w / 2 - 0.2, TOWER.top - 6 - 0.3, TOWER.w / 2 - 0.2); leaning.add(flag.group); flag.group.visible = this.done;
    for (let k = 0; k < 16; k++) { const one = flying.twin(); one.visible = false; frame.add(one); this.swarm.push(one); }
    this.breath = flying.twin(); this.breath.scale.setScalar(0.42); this.breath.visible = false; inside.add(this.breath);
    for (const id of LETTER_IDS) {
      const { at, from, turn } = LETTERS[id], prop = await load(id);
      prop.group.position.set(...at); prop.group.rotation.set(turn[1], turn[0], turn[2], 'YXZ'); prop.group.visible = !this.taken(id);
      this.mail.set(id, { prop, from: this.spot(...from), fallen: 0 });
    }
    // Bodies: the lift, the gate, the door of the booth, the great envelope.
    const facing = new THREE.Quaternion().setFromAxisAngle(UP, this.site.heading), moving = (x: number, y: number, z: number) => { const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...this.spot(x, y, z).toArray()).setRotation(facing)); this.keep(() => world.removeRigidBody(body)); return body; };
    const y = this.is('lift') ? this.kit.memory.get('floor', LOFT) : LOW;
    this.lift = { body: moving(LIFT.x, y, LIFT.z), y, before: y, to: y, speed: 2.6, shake: 0 };
    const g = LIFT.half - 0.06, wall = (w: number, h: number, d: number, x: number, up: number, z: number) => world.createCollider(RAPIER.ColliderDesc.cuboid(w, h, d).setTranslation(x, up, z).setFriction(0.9), this.lift.body);
    wall(g, 0.05, g, 0, -0.05, 0); wall(g, 0.05, g, 0, 2.27, 0); wall(0.03, 1.1, g, g, 1.1, 0); wall(g, 1.1, 0.03, 0, 1.1, g); wall(g, 1.1, 0.03, 0, 1.1, -g);
    this.raised = this.is('gate') ? 1 : 0; this.pulled = this.is('blown') ? 1 : 0; this.opened = this.is('booth') ? 1 : 0; this.sunk = this.is('trap') ? 1 : 0; this.lost = this.is('bag');
    this.gateBody = moving(SLUICE.x, this.raised * 2.4, -4.3); world.createCollider(RAPIER.ColliderDesc.cuboid(SLUICE.w / 2 + 0.08, SLUICE.h / 2, 0.06).setTranslation(0, SLUICE.h / 2, 0), this.gateBody);
    this.flap = moving(BOOTH.x - BOOTH.half, 0, BOOTH.z - BOOTH.half); this.pane = world.createCollider(RAPIER.ColliderDesc.cuboid(0.03, 1, BOOTH.half - 0.04).setTranslation(0, 1.1, BOOTH.half), this.flap); this.pane.setEnabled(!this.is('booth')) /* open, it would only be in the way */
    if (!this.taken('letter-sea')) { const [x, , z] = LETTERS['letter-sea'].at, still = moving(x, 0, z); this.pli = world.createCollider(RAPIER.ColliderDesc.cuboid(0.05, 0.9, 1.05).setTranslation(0, 0.9, 0), still); }
  }

  /** What the hand of Pete can do. */
  private furnish(): void {
    const { stage } = this, { sound } = stage;
    this.act({ at: this.spot(WHEEL[0], LOFT, WHEEL[2] + 0.6), reach: 1.9, label: 'Ouvrir la trappe', ready: () => !this.is('trap') && this.own(stage.hero.character.at).y > LOFT - 0.25 && stage.hero.state === 'walking' /* not from the wrong side of the rail */, run() {}, during: (dt) => {
      if (Math.floor(this.turned * 5) !== Math.floor((this.turned + dt / 1.8) * 5)) sound.play('creak', this.spot(...WHEEL), 0.5, 20, 0.8);
      this.turned = Math.min(1, this.turned + dt / 1.8); if (this.turned >= 1 && !this.is('trap')) this.openTrap();
    } });
    this.act({ at: this.spot(TRAP.x, -0.3, TRAP.z), reach: 2.5, label: 'Dégager le sac', ready: () => this.is('trap') && !this.is('bag') && this.hall.level < JAMMED + 0.1, run() {}, during: (dt) => {
      if (Math.floor(this.tugged * 4) !== Math.floor((this.tugged + dt / 1.3) * 4)) sound.play('cloth', this.spot(TRAP.x, 0, TRAP.z), 0.6, 16, 0.7);
      this.tugged = Math.min(1, this.tugged + dt / 1.3); if (this.tugged >= 1 && !this.is('bag')) this.freeBag();
    } });
    this.act({ at: this.spot(CRANK[0], 0, CRANK[2] + 0.7), reach: 1.7, label: 'Lever la porte', ready: () => this.clear && !this.is('gate'), run() {}, during: (dt) => {
      if (Math.floor(this.raised * 7) !== Math.floor((this.raised + dt / 2) * 7)) sound.play('rattle', this.spot(...CRANK), 0.4, 18, 0.8);
      this.raised = Math.min(1, this.raised + dt / 2); if (this.raised >= 1) { this.mark('gate'); sound.play('latch', this.spot(...CRANK), 0.6, 20, 0.8); }
    } });
    this.act({ at: this.spot(BOOTH.x - BOOTH.half - 0.5, 0, BOOTH.z), reach: 1.6, label: 'Ouvrir la cabine', ready: () => this.clear && !this.is('booth'), run: () => { this.mark('booth'); this.pane.setEnabled(false); sound.play('creak', this.spot(BOOTH.x, 1, BOOTH.z), 0.4, 16, 1.2); } });
    for (const [id, one] of this.mail) {
      const { reach = 1.7 } = LETTERS[id];
      this.act({ at: one.from, reach, weight: 0.3, label: id === 'letter-sea' ? 'Prendre le pli' : 'Prendre la lettre', ready: () => !this.taken(id) && this.within(id), run: () => this.pick(id) });
    }
    this.act({ at: this.spot(BELL[0], 0, BELL[2] + 0.75), reach: 1.15, weight: 0.2, label: 'Sonner', ready: () => this.clear && !this.awake && this.stamping <= 0, run: () => this.knock() });
    // The lift: called from each floor, ridden from inside.
    const cabin = this.act({ at: new THREE.Vector3(), reach: 1.2, weight: 0.2, label: () => (this.lift.to > LOFT - 0.1 || this.lift.to > -0.1 ? 'Descendre' : 'Monter'), ready: () => this.is('lift') && this.lift.y === this.lift.to && this.aboard(), run: () => this.send(this.lift.to > LOFT - 0.1 ? 0 : this.lift.to > -0.1 ? LOW : LOFT) });
    this.cabin = cabin.at;
    for (const y of [LOW, 0, LOFT]) this.act({ at: this.spot(LIFT.x - 1.5, y, LIFT.z), reach: 1.5, label: 'Appeler le monte-charge', ready: () => Math.abs(this.lift.to - y) > 0.2 && this.lift.y === this.lift.to && !this.aboard() && (y !== 0 || (this.taken('letter-sea') && this.is('gate'))), run: () => {
      if (this.is('lift')) return this.send(y);
      this.lift.shake = 1; sound.play('creak', this.spot(LIFT.x, 0, LIFT.z), 0.8, 24, 0.55); sound.play('thud', this.spot(LIFT.x, CELLAR, LIFT.z), 0.5, 26, 0.7);
    } });
    this.act({ at: this.spot(LEVER[0], CELLAR, LEVER[2] + 0.5), reach: 1.8, label: 'Lancer la Soufflante', ready: () => !this.is('blown'), run() {}, during: (dt) => { this.pulled = Math.min(1, this.pulled + dt / 0.9); if (this.pulled >= 1 && !this.is('blown')) this.start(); } });
    for (const y of [CELLAR + 0.45, 0]) this.act({ at: this.spot(TRAP.x, y, TRAP.z), reach: 2.3, weight: 0.1, label: 'Ouvrir le poncho', ready: () => this.open, run: () => this.ride() });
    // Over the lantern the air still climbs, for whoever spreads his poncho.
    const mine: Pick<Arena, 'scene' | 'hero' | 'sound' | 'add'> = { scene: stage.scene, hero: stage.hero, sound, add: (part) => { stage.add(part); this.keep(() => stage.remove(part)); } };
    this.draught = vent(mine as Arena, { at: this.spot(LANTERN.x, LANTERN.top + 1, LANTERN.z), radius: 5, height: 17, lift: 6.5 });
    this.draught.on = this.is('blown');
  }
  private cabin!: THREE.Vector3;

  // ---- What happens
  /** Said as soon as nobody speaks any more. */
  private say(name: string, place?: Place): void { this.pending.push([name, place]); }
  /** In the frame of the site. */
  private own(p: { x: number; y: number; z: number }, to = this.other): THREE.Vector3 { const { at, heading } = this.site, dx = p.x - at.x, dz = p.z - at.z, s = Math.sin(heading), c = Math.cos(heading); return to.set(dx * c - dz * s, p.y - at.y, dx * s + dz * c); }
  private aboard(): boolean { const { x, y, z } = this.own(this.stage.hero.character.at); return Math.abs(x - LIFT.x) < 0.8 && Math.abs(z - LIFT.z) < 0.8 && Math.abs(y - this.lift.y) < 0.6; }
  /** Nothing lies over it any more. */
  private within(id: LetterId): boolean {
    if (id === 'letter-baker') return this.hall.level < -0.9;
    if (id === 'letter-dede') return this.is('booth');
    if (id === 'letter-train') return this.is('gate') && this.sorting.level < -1.6;
    if (id === 'letter-sea') return this.is('gate') && this.sorting.level < -2;
    return true;
  }
  private openTrap(): void {
    const { sound } = this.stage; this.mark('trap');
    sound.play('bang', this.spot(TRAP.x, 0, TRAP.z), 0.6, 30, 0.6); sound.play('slide', this.spot(TRAP.x, 2, TRAP.z), 0.9, 34, 0.7); sound.play('rumble', this.spot(TRAP.x, 0, TRAP.z), 0.8, 34, 0.9);
    // From the other corner, over the sand that goes: he is at his wheel, beyond.
    this.shot.play({ from: this.spot(-4.9, 6.9, 4.1), to: this.spot(-3.9, 5.6, 3.5), at: this.spot(0.7, 1.6, -0.3), long: 5.6, fov: 64 });
  }
  /** The bell of the counter. She does her work, and sleeps on. */
  private knock(): void {
    const { stage: { sound }, sleeper } = this, times = Math.min(3, ++this.rung);
    sound.play('phoneBell', this.spot(...BELL), 0.35, 18, 2.6);
    this.stamping = 0.5 + 1.15 * times; sleeper.time = -(sleeper.whim + 0.5 * 0.55) / 0.55; this.strokes = 0; // the first blow half a second after the bell
    sleeper.suddenly('serve', this.stamping);
    // Over his shoulder: from where he stands, his own hat hides her.
    if (this.rung <= 3) this.shot.play({ from: this.spot(1.55, 1.95, 0), to: this.spot(1.6, 1.8, -0.55), at: this.spot(LEONIE[0], 1.62, LEONIE[2]), long: 1.3 + this.stamping, fov: 46 });
  }
  private freeBag(): void {
    const { sound } = this.stage; this.mark('bag');
    sound.play('thud', this.spot(TRAP.x, 0, TRAP.z), 0.7, 26, 0.7); sound.play('slide', this.spot(TRAP.x, 0, TRAP.z), 0.9, 34, 0.8);
  }
  private pick(id: LetterId): void {
    const { stage: { sound, world, hero } } = this, one = this.mail.get(id)!;
    letters.take(id); this.take(); one.prop.group.visible = false;
    sound.play('cloth', hero.position, 0.7, 14, 1.5); sound.play('latch', hero.position, 0.25, 14, 1.8);
    this.say(id);
    if (id === 'letter-dede') this.say('letter-found', 'phone');
    if (id === 'letter-sea' && this.pli) { world.removeCollider(this.pli, false); this.pli = null; }
    if (id === 'letter-dam' && !this.is('lift')) { this.mark('lift'); sound.play('whoosh', this.spot(LIFT.x, 0, LIFT.z), 0.8, 26, 0.8); sound.play('rattle', this.spot(LIFT.x, 0, LIFT.z), 0.7, 26, 1.2); this.send(LOFT, 6.4); }
  }
  private send(y: number, speed = 2.6): void { this.lift.to = y; this.lift.speed = speed; this.kit.memory.set('floor', y); this.stage.sound.play('latch', this.spot(LIFT.x, this.lift.y + 1, LIFT.z), 0.6, 20, 0.9); }
  private start(): void {
    const { sound, hero } = this.stage; this.mark('blown');
    // The trap was shut, or its bag still in it: the wind does the work.
    if (!this.is('trap')) this.mark('trap');
    if (!this.is('bag')) { this.mark('bag'); sound.play('bang', this.spot(TRAP.x, 0, TRAP.z), 0.9, 40, 0.7); }
    sound.play('horn', this.spot(-3, CELLAR + 1.7, -6.6), 0.5, 30, 0.5); sound.play('rumble', this.spot(TRAP.x, CELLAR, TRAP.z), 0.9, 40, 0.8);
    hero.jolt = Math.max(hero.jolt, 0.3); this.draught.on = true;
  }
  /** The column goes all the way up. */
  private get open(): boolean { return this.is('blown') && this.hall.level < -4 && this.cellar.level < 0 && !this.flying; }

  /** Up through the house, turning among the letters, and out by the lantern. */
  private ride(): void {
    const { stage: { hero, sound } } = this, { character } = hero, start = this.own(character.at, new THREE.Vector3()), line = new THREE.Vector3(0, 1, 0);
    let time = 0, angle = Math.atan2(start.x - TRAP.x, start.z - TRAP.z), wide = Math.hypot(start.x - TRAP.x, start.z - TRAP.z);
    const post = this, hold: Hold = { pose: 'hang', line, sails: true, step(_intent, _yaw, dt) {
      const here = post.own(character.at, post.spare); time += dt; angle += dt * 2.6; wide += ((here.y > 14 ? 0.7 : 0.3) - wide) * Math.min(1, dt * 5);
      const x = TRAP.x + Math.sin(angle) * wide, z = TRAP.z + Math.cos(angle) * wide, up = Math.min(RISE.speed, 1.5 + time * 6), over = here.y < 0.4 && Math.hypot(here.x - TRAP.x, here.z - TRAP.z) > 0.72;
      const s = Math.sin(post.site.heading), c = Math.cos(post.site.heading), vx = THREE.MathUtils.clamp((x - here.x) * 7, -6, 6), vz = THREE.MathUtils.clamp((z - here.z) * 7, -6, 6);
      character.velocity.set(vx * c + vz * s, over ? 0.8 : up, -vx * s + vz * c);
      hero.heading = angle + post.site.heading + Math.PI / 2;
      if (here.y > RISE.out || time > 9) { character.velocity.set(RISE.away * s, RISE.throw, RISE.away * c); post.flying = false; hero.walk.begin(post.site.heading); hero.fly(true); if (here.y > LANTERN.top) { if (!post.done && letters.count) post.seal(); else post.flown = true; } sound.play('whoosh', character.at, 0.8, 40, 0.8); }
    }, dropped() { post.flying = false; } };
    if (!hero.seize(hold)) return;
    this.flying = true; character.leap(2);
    sound.play('unfurl', character.at, 0.8, 24, 1); sound.play('gust', character.at, 0.8, 30, 1);
  }
  private seal(): void {
    this.finish(); this.bloom = 0; this.props.garden.group.visible = this.props.flag.group.visible = true;
    // The whole house at once, and he comes out of it towards us. The rest of the flight is his.
    this.burst = 1;
    this.shot.play({ from: this.spot(9.5, 8.4, 22), to: this.spot(13, 9.6, 27.5), at: this.spot(-2.2, 13.4, 0), long: 6.2, fov: 62 });
  }

  // ---- Each step
  private move(dt: number): void {
    const { hall, sorting, cellar, lift, stage: { hero } } = this;
    // The trap lets go what the wind had left; the bag sinks, then goes with the rest.
    if (this.is('trap')) this.sunk = Math.min(1, this.sunk + dt * 2.4);
    const fast = hall.level > 1.4 ? 1.1 : hall.level > JAMMED ? 0.75 : 1.25;
    hall.level = approach(hall.level, this.hallTo, dt * fast);
    if (this.is('gate')) sorting.level = approach(sorting.level, SWEPT, dt * 1.7);
    cellar.level = approach(cellar.level, this.heapTo, dt * (this.is('blown') ? 1.6 : 0.5));
    if (hall.step(dt) && this.is('trap')) this.air.crater(hall.level, FULL, (x, z) => hall.height(x, z));
    sorting.step(dt); cellar.step(dt);
    if (hero.character.enabled && (hero.state === 'walking' || hero.state === 'thrown')) this.buoy(cellar);
    // It asks him to jump in: whoever does is taken, without a key. From the cellar, on his feet, he still chooses.
    if (this.open && letters.count && !this.done && !hero.character.grounded && hero.character.velocity.y < -1) { const { x, y, z } = this.own(hero.character.at); if (y < 3 && y > CELLAR + 1 && Math.hypot(x - TRAP.x, z - TRAP.z) < 1) this.ride(); }
    // The lift.
    lift.before = lift.y;
    lift.y = approach(lift.y, lift.to, lift.speed * dt);
    if (lift.before !== lift.y && lift.y === lift.to) this.stage.sound.play('phoneBell', this.spot(LIFT.x, lift.y + 1.5, LIFT.z), 0.22, 16, 1.9);
    lift.shake = Math.max(0, lift.shake - dt * 1.4);
    lift.body.setNextKinematicTranslation(this.spot(LIFT.x, lift.y, LIFT.z));
    this.cabin.copy(this.spot(LIFT.x, lift.y, LIFT.z));
    this.gateBody.setNextKinematicTranslation(this.spot(SLUICE.x, this.raised * 2.4, -4.3));
    if (this.stamping > 0) this.strike(dt);
    if (this.is('booth')) this.opened = Math.min(1, this.opened + dt * 1.6);
    this.flap.setNextKinematicRotation(this.spun.setFromAxisAngle(UP, this.site.heading - this.opened * AJAR));
  }
  /** Each time the stamp comes down: see `serve` with a stamp, src/folk/acts.ts. */
  private strike(dt: number): void {
    this.stamping -= dt;
    const { sleeper, stage: { sound } } = this, k = (sleeper.time * 0.55 + sleeper.whim) * 3.2, blow = Math.floor(k - 0.28) + 1;
    if (k > 0.28 && blow > this.strokes) { this.strokes = blow; const [x, , z] = LEONIE; sound.play('thud', this.spot(x, 1.1, z + 0.5), 0.55, 18, 1.5); this.puff(x - 0.2, 1.2, z + 0.5, 0.3); }
  }
  /** A heap that grows under him takes him up with it. */
  private buoy(basin: Basin): void {
    const { character } = this.stage.hero, { x, y, z } = this.own(character.at);
    if (!basin.holds(x, z)) return;
    const top = basin.height(x, z);
    if (y < top - 0.05 && y > top - 1.6 && y > CELLAR - 0.4) { character.at.y += top + 0.02 - y; character.nudge(); }
  }

  // ---- Each image
  /** The first moments of a house that breathes again: the clock makes up its lost time, flowers come out of the sand, the flag goes up. */
  private after(dt: number): void {
    const { props: { garden, flag }, stage: { sound } } = this, k = this.bloom, up = (from: number, long: number) => { const t = Math.min(1, Math.max(0, (k - from) / long)); return t * t * (3 - 2 * t); };
    if (!this.done) return;
    this.bloom = Math.min(1, k + dt / 4.5); this.burst = Math.max(0, this.burst - dt / 16);
    garden.group.position.y = -0.75 * (1 - up(0.1, 0.8)); flag.group.scale.setScalar(Math.max(0.01, up(0.45, 0.4)));
    if (k < 1 && Math.floor(k * 4.5) !== Math.floor(this.bloom * 4.5)) sound.play('phoneBell', this.spot(TOWER.x, TOWER.dial, TOWER.z), 0.5, 90, 0.55);
  }
  private tint(): void { const { green } = this; this.mood.set({ uGrow: 0.75 + 0.25 * green, uLife: 0.7 + 0.3 * green, uMoss: 0.04 + 0.2 * green, uSandy: 0.62 - 0.24 * green, uGrime: 0.34 }); }
  private draw(dt: number): void {
    if (!this.group.visible) return this.shot.update(dt);
    const { props, hall, sorting, cellar, lift, air, clock, stage: { sound, camera, daylight, hero, focus }, spare } = this, eye = this.own(camera.position), near = Math.hypot(eye.x, eye.z) < 48;
    this.shot.update(dt);
    this.inside.visible = air.indoors.visible = near; for (const { group } of this.rooms) group.visible = near;
    const falling = (hall.level > this.hallTo + 0.02 && this.is('trap')) || (this.is('bag') && hall.level > -4.6), blown = this.is('blown') && hall.level < -3.6, day = 1 - daylight.night, settled = this.done && this.burst < 0.55 /* at first it blows for good */;
    air.falling += ((falling ? 1 : 0) - air.falling) * Math.min(1, dt * 4);
    air.pouring += ((this.raised > 0.1 && sorting.level > SWEPT + 0.6 ? 1 : 0) - air.pouring) * Math.min(1, dt * 4);
    air.blowing += ((blown ? (settled && !this.flying ? 0.55 : 1) : 0) - air.blowing) * Math.min(1, dt * 1.3);
    air.reach += ((settled && !this.flying ? 0.72 : 1) - air.reach) * Math.min(1, dt * 1.1);
    air.update(dt, day);
    this.snore(near);
    // Wheels, lever, doors.
    props.wheel.group.rotation.z = -this.turned * 7; props.crank.group.rotation.z = -this.raised * 14; props.lever.group.rotation.x = 0.55 - 1.1 * this.pulled;
    if (!this.is('blown') && this.pulled > 0 && this.pulled < 1) this.pulled = Math.max(0, this.pulled - dt * 0.4);
    props.gate.group.position.y = this.raised * 2.4; props.door.group.rotation.y = -this.opened * AJAR;
    props.lid.group.rotation.x = 1.75 * this.sunk; // its far edge goes down
    // The bag comes down with the sand, shows, and goes.
    const { jam } = props, stuck = this.is('trap') && !this.is('bag');
    if (this.is('bag') && !this.lost) { jam.group.position.y -= dt * 5; if (jam.group.position.y < CELLAR - 2) this.lost = true; }
    jam.group.visible = (stuck && hall.level < 2.2) || (this.is('bag') && !this.lost);
    if (stuck) { jam.group.position.set(TRAP.x, 0.35 + Math.max(0, hall.level - JAMMED) * 0.9, TRAP.z); jam.group.rotation.set(0.12 * Math.sin(this.tugged * 22), 0.5, 0.1 * Math.sin(this.tugged * 31)); }
    // Letters: the one of the wall comes down with its sand, that of the lift goes up with it.
    for (const [id, one] of this.mail) {
      if (!one.prop.group.visible) continue;
      const { at, turn, from } = LETTERS[id];
      if (id === 'letter-rosa' && hall.level < 1.2) { one.fallen = Math.min(1, one.fallen + dt * 1.1); const low = Math.max(0.03, hall.height(from[0], from[2])) + 0.05, t = one.fallen; one.prop.group.position.set(from[0] + 0.3 * Math.sin(t * 7) * (1 - t), at[1] + (low - at[1]) * t, at[2] + (from[2] - at[2]) * t); one.prop.group.rotation.set(-1.45 * t, turn[0] + 0.7 * t, turn[2], 'YXZ'); one.from.copy(this.spot(from[0], low, from[2])); }
      if (id === 'letter-dam') one.prop.group.position.y = at[1] - LOW + lift.y;
    }
    props.cage.group.position.set(LIFT.x + 0.02 * lift.shake * Math.sin(clock * 50), lift.y, LIFT.z);
    // The cap on its fountain, and the letters that turn in it.
    const { cap } = props, lofty = air.blowing * (settled && !this.flying ? 0.55 : 1), rider = this.flying ? this.own(hero.position, spare).y : -99, aside = rider > 6 ? Math.min(1, (rider - 6) / 5) : 0;
    cap.group.position.set(LANTERN.x - 3.4 * aside + 0.12 * Math.sin(clock * 3.1) * lofty, LANTERN.top + 0.16 + 4.2 * lofty + 0.35 * Math.sin(clock * 5.3) * lofty, LANTERN.z - 1.2 * aside + 0.12 * Math.cos(clock * 2.7) * lofty);
    cap.group.rotation.set(0.1 * Math.sin(clock * 4.1) * lofty, clock * 1.2 * Number(lofty > 0.02), 0.12 * Math.cos(clock * 3.7) * lofty - 0.7 * aside);
    for (const [k, one] of this.swarm.entries()) {
      one.visible = air.blowing > 0.4; if (!one.visible) continue;
      const t = (clock * (0.09 + 0.012 * (k % 5)) + k / this.swarm.length) % 1, y = CELLAR + 1 + t * (22 * air.reach - CELLAR); let out = y > 12 ? 1 + (y - 12) * 0.34 : 0.62 + 0.14 * Math.sin(k * 2.1); const a = clock * (1.5 + 0.2 * (k % 3)) + k * 2.4;
      if (this.burst > 0 && y > 12) { out += (y - 12) * 1.5 * this.burst; }
      one.position.set(TRAP.x + Math.sin(a) * out, y, TRAP.z + Math.cos(a) * out); one.rotation.set(0.5 * Math.sin(a * 1.3), a, 0.4 * Math.cos(a)); one.scale.setScalar(Math.min(1, t * 8, (1 - t) * 8) * (y > 12 ? 1 + 2.2 * this.burst * Math.min(1, (y - 12) / 4) : 1));
    }
    // The clock: stopped, then right.
    const late = ((daylight.hour - STOPPED) % 12 + 12) % 12 + 12, spin = this.bloom * this.bloom * (3 - 2 * this.bloom), time = !this.done ? STOPPED : this.bloom < 1 ? STOPPED + late * spin : daylight.hour; for (const one of this.needles.hour) one.rotation.z = -((time % 12) / 12) * TAU; for (const one of this.needles.minute) one.rotation.z = -(time % 1) * TAU;
    if (this.done && this.green < 1) { this.green = Math.min(1, this.green + dt / 7); this.tint(); }
    this.after(dt);
    // Sounds and dust.
    const here = focus.distanceTo(this.site.at) < 90;
    if (falling && here) { sound.loop('post sand', 'sand', this.spot(TRAP.x, 1, TRAP.z), 0.6 * air.falling, 16, 0.8); if (Math.random() < dt * 26) this.puff(TRAP.x + Math.random() * 2 - 1, Math.max(0, hall.level) + 0.3, TRAP.z + Math.random() * 2 - 1, 0.5); if (Math.random() < dt * 20) this.puff(Math.random() * 3 - 1.5, cellar.height(0, 0.6) + 0.3, Math.random() * 3 - 1, 0.7); }
    if (air.pouring > 0.1) { sound.loop('post pour', 'sand', this.spot(SLUICE.x, 0.5, -4), 0.5 * air.pouring, 12, 1); if (Math.random() < dt * 22) this.puff(SLUICE.x + Math.random() * 1.6 - 0.8, 0.4, -3.3, 0.6); }
    if (air.blowing > 0.05 && here) { sound.loop('post blower', 'hum', this.spot(-3.1, CELLAR + 1.7, -6.6), 0.5 * air.blowing, 9, 0.7); sound.loop('post column', 'wind', this.spot(TRAP.x, Math.min(16, Math.max(CELLAR, eye.y)), TRAP.z), 0.55 * air.blowing, 12, 1.2); if (Math.random() < dt * 30 * air.reach) this.puff(LANTERN.x + (Math.random() - 0.5) * 3, 14 + Math.random() * 7 * air.reach, LANTERN.z + (Math.random() - 0.5) * 3, 1.1); }
    if (lift.y !== lift.to) sound.loop('post lift', 'whirr', this.spot(LIFT.x, lift.y, LIFT.z), 0.4, 12, 0.7);
    // Somebody calls, in a booth where nobody could answer.
    if (this.clear && !this.taken('letter-dede') && (this.ring -= dt) <= 0) { this.ring = 3.6; if (here) sound.play('phoneBell', this.spot(BOOTH.x, 1.6, BOOTH.z), 0.7, 12); }
    props.receiver.group.rotation.z = !this.taken('letter-dede') && this.clear && this.ring > 1.8 ? 0.05 * Math.sin(clock * 70) : 0;
  }
  /** Léonie, tampon raised: a letter goes up and down on her breath. */
  private snore(near: boolean): void {
    const { sleeper, breath, stage: { sound, focus } } = this, here = this.clear && !this.awake && near;
    breath.visible = here;
    if (!here) return;
    const t = sleeper.time * 0.9, out = 0.5 + 0.5 * Math.sin(t);
    breath.position.set(LEONIE[0] + 0.08 + 0.05 * Math.sin(t * 0.43), LEONIE[1] + 0.86 + 0.32 * out, LEONIE[2] + 0.46); breath.rotation.set(0.12 * Math.sin(t * 0.7), t * 0.35, 0.14 * Math.cos(t * 0.6));
  }
  private puff(x: number, y: number, z: number, size: number): void { this.stage.spray.puff(this.spot(x, y, z), this.spare.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5), GRIT, 0.4 * size, 1.4, 2.4, 0.34, 0.15); }

  override update(dt: number): void {
    super.update(dt);
    this.clock += dt;
    const { uPower } = this.mood.uniforms; uPower.value = this.done ? Math.max(uPower.value, 0.75) : 0.3 + 0.25 * uPower.value + (this.is('blown') ? 0.3 : 0);
    const { stage: { mode, hero, focus }, memory, pending } = this;
    if (pending.length && !memory.teller.busy) { const [name, place] = pending.shift()!; this.cue(name, place); }
    this.lamps(dt);
    if (!this.group.visible || mode === 'orbit') return;
    const { x, y, z } = this.own(focus), away = Math.hypot(x, z);
    if (away < 46 && !this.kit.memory.get('met', false)) { this.kit.memory.set('met', true); this.take(); }
    if (this.flown && hero.character.grounded) this.flown = false;
    this.guide(x, y, z, away);
  }
  /** The lamps of the house on Pete, at night: the walls have their own drawing of them, he has only the sky. */
  private lamps(dt: number): void {
    const { hero, daylight } = this.stage, { x, y, z } = this.own(hero.position), here = this.group.visible && inPit(x, z) && y < roofAt(z) - 0.6;
    this.lamp += ((here ? daylight.night : 0) - this.lamp) * Math.min(1, dt * 5);
    if (this.lamp > 0.004) hero.figure.lamps.value.setRGB(0.42, 0.27, 0.14).multiplyScalar(this.lamp); else if (this.lamp) { this.lamp = 0; hero.figure.lamps.value.setRGB(0, 0, 0); }
  }
  private lamp = 0;
  /** What is to be done, and where. */
  private guide(x: number, y: number, z: number, away: number): void {
    const { objective, goals } = this, set = (text: string, at: THREE.Vector3 | null = null) => { this.told = text; objective.set(text, at); };
    if (this.done || away > 95 || !this.kit.memory.get('met', false)) { if (this.told) { objective.set(''); this.told = ''; } return; }
    const within = inPit(x, z) && y < roofAt(z) - 1.2, tally = `Lettres ${letters.count} / ${LETTER_IDS.length}`;
    if (this.flying || this.flown) return set('');
    if (!within) return set('Trouver une entrée', goals.entry);
    // By the shaft of the lift one is in the cellar before anything was opened.
    if (y < -1 && !this.is('blown')) return set(letters.count ? `${tally}. Lancer la Soufflante` : tally, letters.count ? goals.lever : null);
    if (!this.is('trap')) return set('Ouvrir la trappe', goals.wheel);
    if (!this.is('bag')) return this.hall.level < JAMMED + 0.1 ? set('Dégager le sac', goals.bag) : set('');
    if (this.is('blown')) return set(letters.count === LETTER_IDS.length ? 'Sauter dans la colonne' : letters.count ? `${tally}. Sauter dans la colonne` : 'Prendre une lettre', letters.count ? (y < -1 ? goals.horn : goals.bag) : null);
    if (!this.is('gate')) return set(`${tally}. Lever la porte`, this.clear ? goals.crank : null);
    set(`${tally}. Descendre à la cave`, goals.bag);
  }
  private readonly goals = { entry: this.spot(SKYLIGHT.x, roofAt(SKYLIGHT.z) + 0.3, SKYLIGHT.z), wheel: this.spot(...WHEEL), bag: this.spot(TRAP.x, 0.4, TRAP.z), crank: this.spot(...CRANK), lever: this.spot(LEVER[0], CELLAR + 1.3, LEVER[2]), horn: this.spot(TRAP.x, CELLAR + 1, TRAP.z) };

  override get triangles(): number { let sum = super.triangles; if (this.props) for (const one of Object.values(this.props)) sum += one.triangles; return sum + 14000; }
  /** `seen`: what a player sees of it, for tools/play/post.mjs, which only reads. */
  override near(): Near & { seen: object } {
    const near = super.near(), own = this;
    return { ...near, get triangles() { return own.triangles; }, get seen() { return { hall: own.hall.level, sorting: own.sorting.level, heap: own.cellar.level, gate: own.raised, blown: own.is('blown'), clear: own.clear, lift: own.lift.y, moving: own.lift.y !== own.lift.to, open: own.open, flying: own.flying, letters: letters.count, done: own.done, blowing: own.air.blowing }; } };
  }
  override dispose(): void { if (this.lamp) this.stage.hero.figure.lamps.value.setRGB(0, 0, 0); if (this.told) this.objective.set(''); super.dispose(); }
}

export async function STORY(kit: Kit): Promise<Near> { return (await Post.raise(kit)).near(); }
