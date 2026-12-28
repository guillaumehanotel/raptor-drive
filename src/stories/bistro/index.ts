import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Load } from '../../adventure/tools/carry';
import { RopeLine } from '../../adventure/tools/line';
import type { Hitch } from '../../adventure/tools/winch';
import { hearOf } from '../../atlas/data';
import { save } from '../../atlas/index';
import type { P3 } from '../../architecture/mesh';
import type { Kit, Near } from '../../canton/sites';
import type { Person } from '../../folk/crowd';
import { pick, PEOPLE, type PersonId } from '../../lore';
import type { Part as Living } from '../../labs/contract';
import type { Part } from '../../quarter/ensemble';
import { deeds, Tale } from '../tale';
import { Bit, Coil } from './bits';
import { Chairs, type Chair } from './chairs';
import { Guests, type CartId, type Guest } from './guests';
import { Lamps, Strings, type Glow } from './lamps';
import { BASIN, CHAIR, CHAIRS, COUNTER, GRIP, HANGS, HATCH, HOUSE, LIFT, PARK, PLACES, POSTS, POT, RING, SIGN, SPOUT, STRINGS, SWITCH, TABLES, TAIL, UNDER, VALVES, WINDLASS, lane } from './plan';
import { COIL } from './roots';
import { FIND_IDS, type FindId } from './secrets';
import { found, keep } from './secrets/secret';
import { Tune } from './tune';

const UP = new THREE.Vector3(0, 1, 0), FLOOR = 0.14; // m, the flags of the terrace over the foot
const EARTH = new THREE.Color(0xc99a63), BARK = new THREE.Color(0x8a5a44), DROP = new THREE.Color(0xbfe3e6), SOUP = new THREE.Color(0xd98a34), STEAM = new THREE.Color(0xf3ead8);
const EACH = 11, HOIST = 7.5, PULL = 1500; // bulbs on a string, s of the windlass, N on its rope for the pot to follow
const BOWL: P3 = [HATCH.x + 0.55, COUNTER.y + 0.07, COUNTER.z + 0.1], DUSK = 19.3;
/** « Le Cousin » in the middle of a sentence. */
const named = (who: PersonId): string => PEOPLE[who].name.replace(/^Le /, 'le ');
/** What was brought back from the places one hears of, under the lintel of the kitchen: [x, y, size], and its name with its article. */
const HOOKS: Record<FindId, readonly [x: number, y: number, size: number, name: string]> = { ladle: [-3.55, 1.7, 1.15, 'la louche'], valve: [-2.85, 1.85, 1.1, 'la valve'], fish: [0.2, 2.0, 1.35, 'le poisson'] };
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** How far inside the terrace: 1 on it, 0 a stride away from its edge. */
function inside({ site: { at, heading } }: Kit, x: number, z: number): number {
  const dx = x - at.x, dz = z - at.z, s = Math.sin(heading), c = Math.cos(heading), u = dx * c - dz * s, v = dx * s + dz * c;
  return v < HOUSE.front ? 0 : THREE.MathUtils.smoothstep(-(((u - 0.2) / 9.7) ** 2 + ((v - 1.6) / 8.6) ** 4), -1.32, -1);
}
/** What the guests walk on: the ground, then up onto the flags. */
function stands(kit: Kit, x: number, z: number): number { const earth = kit.canton.country.land.height(x, z), on = inside(kit, x, z); return on ? THREE.MathUtils.lerp(earth, Math.max(earth, kit.site.at.y + LIFT + FLOOR), on) : earth; }

/** The bistro of the crossroads: three things to put right, a light, then whoever passes. What is where: plan.ts. */
class Bistro extends Tale {
  private readonly frame = new THREE.Group();
  private pot!: { bit: Bit; body: RAPIER.RigidBody; lift: number; swing: number; before: number };
  private root!: { coil: Coil; body: RAPIER.RigidBody | null; hitch: Hitch; strain: number };
  private works!: { shutter: Bit; handle: Bit; house: Bit; share: Bit; drum: Bit };
  private wet!: { house: Part; root: Part };
  private chairs!: Chairs; private guests!: Guests; private lamps!: Lamps; private strings!: Strings; private tune!: Tune;
  private ropes: { line: RopeLine; from: THREE.Vector3; to: THREE.Vector3 }[] = [];
  private tail: Hitch | null = null;
  private soup!: { bit: Bit; body: RAPIER.RigidBody; load: Load; out: 'none' | 'counter' | 'loose'; idle: number };
  private readonly bowls: THREE.Object3D[] = [];
  private cook!: Person;
  private lit = -1; private house = 0; private share = 0; private green = 0; private open = 0; // s since the switch; 0..1 each
  private clock = 0; private click = 0; private haul = 0; private cooking = 2; private quiet = 0; private told = ''; private met = false; private hurt = 0;
  private seat: { place: number; for: number; moved: number } | null = null; private sat = 0;
  private press: { place: number; time: number; fresh: boolean } | null = null;
  private goal: THREE.Vector3 | null = null; private dusk = 0; private far = true;
  private readonly spare = new THREE.Vector3(); private readonly turned = new THREE.Quaternion();

  static async raise(kit: Kit): Promise<Bistro> { const one = new Bistro(kit, 'bistro', 'roots-bistro', (x, z) => stands(kit, x, z)); try { await one.build(); } catch (error) { one.dispose(); throw error; } return one; }
  /** Everything here stands `LIFT` over the foot. */
  override spot(x: number, y: number, z: number): THREE.Vector3 { return super.spot(x, y + LIFT, z); }

  // ---- What was done
  private get water(): boolean { return this.kit.memory.get('water', false); }
  private get shared(): boolean { return this.kit.memory.get('shared', false); }
  private get free(): boolean { return this.kit.memory.get('free', false); }
  private get hung(): boolean { return this.kit.memory.get('pot', false); }
  private get on(): boolean { return this.kit.memory.get('lit', false); }
  private get served(): number { return this.kit.memory.get('served', 0); }
  private get visits(): number { return this.kit.memory.get('visits', 0); }
  override get state(): 0 | 1 | 2 | 3 { return !this.done ? (this.on ? 1 : 0) : this.served >= 3 ? 3 : 2; }
  private get ready(): boolean { return this.water && this.hung && this.chairs.set >= CHAIR.wanted; }

  // ---- Building
  private async build(): Promise<void> {
    const { kit, site, frame, group, stage } = this, foot = this.spot(0, 0, 0), yaw = site.heading, level = (x: number, z: number): number => kit.canton.country.land.height(x, z);
    if (this.shared && !this.free) kit.memory.set('free', true); // left while the root was drinking
    this.house = this.water ? 1 : 0; this.share = this.shared ? 1 : 0; this.lit = this.on ? 99 : -1; this.open = this.on ? 1 : 0;
    this.green = this.water ? (this.shared ? 1 : 0.6) : 0; this.met = kit.memory.get('met', false);
    this.dress();
    frame.position.copy(foot); frame.rotation.y = yaw; group.add(frame); frame.updateMatrixWorld(true);
    for (const name of ['house', 'spout', 'terrace', 'roots', 'windlass', 'water', 'garden', 'grounds', 'lane']) { await this.part(`stories.bistro.${name}`, foot, yaw); await kit.frame(); }
    await this.part('stories.bistro.crown', foot, yaw, { solid: false }); await kit.frame();
    for (const [z, side] of POSTS) { const x = lane(z) + side * 3.7, at = this.spot(x, 0, z); at.y = level(at.x, at.z); await this.part('stories.bistro.post', at, this.turn(side > 0 ? Math.PI : 0)); }
    await kit.frame();
    const sign = this.spot(...SIGN); sign.y = level(sign.x, sign.z); await this.part('stories.bistro.sign', sign, this.turn(0)); await kit.frame();
    this.wet = { house: await this.part('stories.bistro.wet-house', foot, yaw, { sharp: false, lit: false, solid: false }), root: await this.part('stories.bistro.wet-root', foot, yaw, { sharp: false, lit: false, solid: false }) };
    this.wet.house.group.visible = this.water; this.wet.root.group.visible = this.shared; await kit.frame();
    await this.bake(level); await kit.frame();
    await this.mount(); await kit.frame();
    await this.furnish(); await kit.frame();
    await this.populate(level);
    this.act2();
    const own: Living = { step: (dt) => this.move(dt), update: (dt) => this.draw(dt) };
    stage.add(own); this.keep(() => stage.remove(own));
  }

  /** The pot, the root on the pipe, what one turns. */
  private async mount(): Promise<void> {
    const { frame, stage: { world, scene }, kit, hands } = this, load = async (name: string) => { const bit = await Bit.load(this, name); frame.add(bit.group); await kit.frame(); return bit; };
    const body = (desc: RAPIER.RigidBodyDesc): RAPIER.RigidBody => { const one = world.createRigidBody(desc); this.keep(() => world.removeRigidBody(one)); return one; };
    const pot = this.pot = { bit: await load('pot'), body: body(RAPIER.RigidBodyDesc.kinematicPositionBased()), lift: this.hung ? 1 : 0, swing: 0, before: 0 };
    world.createCollider(RAPIER.ColliderDesc.cylinder(POT.tall / 2 - 0.08, POT.r * 0.86).setTranslation(0, -POT.tall / 2, 0), pot.body);
    this.poise(true);
    const coil = new Coil(await load('coil'), COIL); coil.gone = this.free ? 1 : 0; coil.draw(0, 0);
    const holds = this.free ? null : world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...this.spot(...GRIP).toArray()).setRotation(this.turned.setFromAxisAngle(UP, this.site.heading)));
    if (holds) world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.9), holds);
    const hitch: Hitch = { kind: 'loose', at: this.spot(GRIP[0], GRIP[1] + 0.35, GRIP[2] - 0.7), name: 'à la racine', grasp: 2.4, ready: () => !this.free, pulled: (force) => this.tear(force) };
    this.root = { coil, body: holds, hitch, strain: 0 };
    if (!this.free) hands.winch.hitch(hitch);
    this.keep(() => { hands.winch.unhitch(hitch); if (this.root.body) world.removeRigidBody(this.root.body); });
    this.works = { shutter: await load('shutter'), handle: await load('handle'), house: await load('tap-house'), share: await load('tap-root'), drum: await load('drum') };
    const { shutter, handle, house, share, drum } = this.works;
    shutter.group.position.set(HATCH.x, HATCH.sill + HATCH.h + 0.02, HOUSE.front + 0.09);
    handle.group.position.set(...SWITCH);
    house.group.position.set(...VALVES.house); share.group.position.set(...VALVES.root);
    drum.group.position.set(WINDLASS[0], 1.32, WINDLASS[2]); drum.group.rotation.y = 0.5;
    // Its rope: from the pot over the pulley and through the ring, to the drum; the end that is left lies on the ground.
    const floor = (): number => this.site.at.y + 0.1, rope = (from: THREE.Vector3, to: THREE.Vector3): void => { const line = new RopeLine(scene, floor, 1.5); this.ropes.push({ line, from, to }); this.keep(() => { scene.remove(line.mesh); line.mesh.geometry.dispose(); line.mesh.material.dispose(); }); };
    const pulley = this.spot(...POT.pulley), ring = this.spot(...RING), low = this.spot(WINDLASS[0] + 0.1, 1.5, WINDLASS[2] - 0.1);
    rope(this.spot(0, 0, 0), pulley.clone().setY(pulley.y - 0.15)); rope(pulley.clone().add(new THREE.Vector3(0, 0.2, 0)), ring); rope(ring, low);
    if (!this.hung) {
      const at = this.spot(...TAIL), tail: Hitch = this.tail = { kind: 'loose', at, name: 'à la corde', grasp: 2.4, ready: () => !this.hung, pulled: (force, way) => { if (force < PULL || this.hung) return; this.haul = 0.25; at.x += Math.sign(way.x) * Math.abs(way.x) * 0.026; at.z += way.z * 0.026; } };
      hands.winch.hitch(tail); rope(low, at); this.keep(() => hands.winch.unhitch(tail));
    }
  }

  /** The chairs, the soup, the lamps. */
  private async furnish(): Promise<void> {
    const { frame, stage: { world, sound }, kit, hands: { carry, quills, winch, belt } } = this, bits: Bit[] = [];
    for (let k = 0; k < CHAIRS.length; k++) { bits.push(await Bit.load(this, `chair${k}`)); await kit.frame(); }
    this.chairs = new Chairs(this, frame, bits, kit.memory.get<number[]>('chairs', []), FLOOR, CHAIRS.map((_, k) => (k === UNDER ? this.pot.lift > 0.2 : k === HANGS ? kit.memory.get('dropped', false) : true)));
    this.chairs.onSet = () => { kit.memory.set('chairs', this.chairs.kept); };
    // The one that hangs: a spine, a bullet, the lasso, or the rope that passes by and shakes the root.
    const up = this.spot(CHAIRS[HANGS][0], CHAIRS[HANGS][1], CHAIRS[HANGS][2]), still = (): boolean => !kit.memory.get('dropped', false), mark = quills.mark({ at: up, radius: 0.5, reach: 16, ready: still, struck: () => this.drop() }), catchIt: Hitch = { kind: 'loose', at: up, name: 'à la chaise', ready: still, pulled: () => this.drop() };
    this.keep(() => belt.forget(mark));
    if (still()) { winch.hitch(catchIt); this.keep(() => winch.unhitch(catchIt)); }
    const bit = await Bit.load(this, 'soup'), body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setAngularDamping(3)), load: Load = { body, half: new THREE.Vector3(0.17, 0.07, 0.17), name: 'la soupe', onTake: () => { body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); this.soup.out = 'loose'; this.soup.idle = 0; } };
    world.createCollider(RAPIER.ColliderDesc.cylinder(0.06, 0.15).setMass(1.2).setFriction(1), body); body.setEnabled(false);
    frame.add(bit.group); bit.group.visible = false;
    this.soup = { bit, body, load, out: 'none', idle: 0 }; carry.add(load);
    this.keep(() => { carry.remove(load); world.removeRigidBody(body); });
    for (let k = 0; k < PLACES.length; k++) { const one = bit.group.clone(); one.visible = false; frame.add(one); this.bowls.push(one); }
    // The lamps. The strings first: their places follow the pot.
    const glows: Glow[] = STRINGS.flatMap((_, n) => Array.from({ length: EACH }, (_, k): Glow => ({ at: new THREE.Vector3(), turn: 0.35 + k * 0.13 + n * 0.05, size: 0.055, halo: 0.34, level: 0.42, color: (k + n) % 5 === 0 ? 0xff7a3a : 0xffb050 })));
    this.strings = new Strings(STRINGS.map(([x, y, z]) => this.spot(x, y, z)), EACH, glows, this.site.at.y + LIFT);
    this.group.add(this.strings.mesh);
    const more = (x: number, y: number, z: number, turn: number, rest: Partial<Glow> = {}): void => { glows.push({ at: this.spot(x, y, z), turn, size: 0.05, halo: 0.9, level: 0.6, ...rest }); };
    more(...POT.up, 0, { halo: 2.9, size: 0.09, pool: 9.5, level: 0.5, color: 0xff9030 }); this.core = glows.length - 1;
    more(4.46, 2.62, HOUSE.front + 0.36, 1.9, { pool: 2.4 }); more(-4.9, 3.04, HOUSE.front + 0.42, 1.7, { pool: 2.6 });
    more(HATCH.x, 1.9, HOUSE.front - 1.2, 1.5, { halo: 1.6, pool: 3.6, level: 0.3 });
    POSTS.forEach(([z, side], k) => { const x = lane(z) + side * 3.7, at = this.spot(x - side * 0.72, 0, z); at.y = kit.canton.country.land.height(at.x, at.z) + 2.7; glows.push({ at, turn: 2.6 + k * 0.6, size: 0.06, halo: 1.15, pool: 4.6, level: 0.75 }); });
    for (const s of [-1.55, 1.55]) { const at = this.spot(SIGN[0] + s, 0, SIGN[2]); at.y = kit.canton.country.land.height(at.x, at.z) + 3.3; glows.push({ at, turn: 7.2, size: 0.06, halo: 1.15, pool: 4.4, level: 0.75 }); }
    this.lamps = new Lamps(glows, (x, z) => Math.max(kit.canton.country.land.height(x, z), this.within(x, z) ? this.site.at.y + LIFT + FLOOR : -1e3));
    this.stage.scene.add(this.lamps.group);
    this.keep(() => { this.lamps.group.removeFromParent(); this.lamps.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); });
    for (const id of FIND_IDS) { const one = await Bit.load(this, `find-${id}`), [x, y, size] = HOOKS[id]; one.group.position.set(x, y, HOUSE.front + 0.2); one.group.scale.setScalar(size); one.group.visible = found()[id] === 2; frame.add(one.group); this.trophies[id] = one; await kit.frame(); }
    this.string();
    this.tune = new Tune(sound); this.keep(() => this.tune.dispose());
  }
  private readonly trophies = {} as Record<FindId, Bit>; private shown: { id: FindId; from: THREE.Vector3; time: number } | null = null;
  private get carried(): FindId | undefined { const have = found(); return FIND_IDS.find((id) => have[id] === 1); }
  /** Over the counter it goes, up to its hook. With the third, the whole evening is lit again. */
  private show(id: FindId): void {
    const { stage: { focus, sound } } = this;
    keep(id, 2); this.shown = { id, from: this.frame.worldToLocal(focus.clone().setY(focus.y + 1.7)), time: 0 };
    sound.play('cloth', focus, 0.6, 12, 1.2); this.cue(`show-${id}`); this.cook.suddenly('cheer', 2.4);
    if (Object.values(found()).filter((how) => how === 2).length === FIND_IDS.length) { this.lit = 0.5; sound.play('hum', this.spot(...POT.up), 0.5, 26, 1); for (const { person } of this.guests.there) person.suddenly('cheer', 3); }
  }
  private core = 0;
  private within(x: number, z: number): boolean { const { at, heading } = this.site, dx = x - at.x, dz = z - at.z, s = Math.sin(heading), c = Math.cos(heading), u = dx * c - dz * s, v = dx * s + dz * c; return ((u - 0.2) / 9.7) ** 2 + ((v - 1.6) / 8.6) ** 4 < 1 && v > HOUSE.front; }

  private async populate(level: (x: number, z: number) => number): Promise<void> {
    const day = (): boolean => this.lit < 0;
    this.person('zelie', { at: [0.55, HOUSE.front + 1.05, FLOOR], face: 0.25, act: 'sweep', holds: 'broom', present: day });
    this.cook = this.person('zelie', { at: [HATCH.x + 0.1, HOUSE.front - 0.62, 1.02], face: 0, act: 'serve', present: () => !day() });
    const carts = {} as Record<CartId, THREE.Object3D>;
    for (const id of Object.keys(PARK) as CartId[]) { const cart = new THREE.Group(); this.group.add(cart); carts[id] = cart; const bit = await Bit.load(this, `cart-${id}`); cart.add(bit.group); this.carts.push(bit); await this.kit.frame(); }
    this.guests = new Guests(this, carts, this.chairs, FLOOR, level);
    for (const guest of this.guests.list) this.act({ at: guest.person.at, reach: 2.3, weight: 1.2, label: `Servir ${named(guest.plan.who)}`, ready: () => this.hands.carry.load === this.soup.load && guest.mode === 'there' && !guest.fed, run: () => this.serve(guest) });
    for (const { person, plan: { who } } of this.guests.list) this.act({ at: person.at, reach: 2.4, weight: -0.4, label: `Parler ${`à ${named(who)}`.replace('à le ', 'au ')}`, ready: () => !this.memory.teller.busy && !this.seat && this.guests.list.some((one) => one.person === person && one.mode === 'there'), run: () => { const word = pick('bistro', who, { ...this.moment, heard: this.memory.known }); if (word) this.say(word); else person.suddenly('laugh', 1.2); } });
    if (this.on) this.guests.place(this.circle);
    if (!this.done) this.mind('zelie', { at: this.spot(0.55, 0.9, HOUSE.front + 1.05), within: 13, cone: 0.45 }, () => { if (this.lit < 0) this.memory.speak('bistro', 'zelie', this.moment); });
  }
  private readonly carts: Bit[] = [];
  private get moment() { return { hour: this.stage.daylight.hour, done: deeds(), state: this.state }; }
  private get circle() { return { deeds: deeds(), visits: this.visits, first: !this.done }; }

  /** What the hand of Pete can do. */
  private act2(): void {
    const { hands: { health, carry }, stage } = this, windlass = this.spot(WINDLASS[0] + 1.0, 0.6, WINDLASS[2] + 0.7);
    this.act({ at: windlass, reach: 2.1, label: 'Hisser la marmite', ready: () => !this.hung && !carry.load, run() {}, during: () => { this.haul = 0.12; } });
    this.act({ at: this.spot(VALVES.root[0], 0.4, VALVES.root[2]), reach: 2.2, label: 'Donner sa part à la racine', ready: () => !this.shared, run() {}, during: (dt) => { this.share = Math.min(1, this.share + dt / 1.8); if (this.share >= 1) this.give(); } });
    this.act({ at: this.spot(VALVES.house[0], 0.4, VALVES.house[2]), reach: 2.3, label: 'Ouvrir l’eau du bistrot', ready: () => !this.water && this.house < 1, run() {}, during: (dt) => { this.house = Math.min(1, this.house + dt / 1.8); if (this.house >= 1) this.tap(); } });
    this.act({ at: this.spot(SWITCH[0], 0.6, SWITCH[2] + 0.4), reach: 1.9, weight: 0.8, label: 'Allumer', ready: () => this.lit < 0 && this.ready, run: () => this.light() });
    this.act({ at: this.spot(HATCH.x - 1.3, 0.6, COUNTER.z + 0.5), reach: 1.5, label: 'Boire un verre d’eau', ready: () => this.lit > 3 && !carry.load && health.water < 6, run: () => { health.drink(3); stage.sound.play('water', this.spot(HATCH.x - 1.3, 1, COUNTER.z), 0.4, 14, 1.5); this.cook.suddenly('offer', 1.4); } });
    this.act({ at: this.spot(HATCH.x, 0.6, COUNTER.z + 0.5), reach: 2.3, weight: 1.4, label: () => `Montrer ${HOOKS[this.carried ?? 'ladle'][3]} à Zélie`, ready: () => this.lit > 3 && !carry.load && !this.seat && !this.memory.teller.busy && !!this.carried, run: () => { const id = this.carried; if (id) this.show(id); } });
    health.well({ at: this.spot(...SPOUT.at), radius: 1.35, rate: 0.8, ready: () => this.water && !this.closed });
    this.chairs.seats.forEach((at, place) => this.act({
      at, reach: 1.25, weight: 0.1, label: () => (this.lit < 0 ? 'Prendre la chaise' : 'S’asseoir (tenir : prendre la chaise)'),
      ready: () => { const chair = this.chairs.at(place); return !!chair && !chair.by && !this.seat && !carry.load && stage.hero.state === 'walking' && (!stage.hero.tug); },
      run() {}, during: () => { if (this.press?.place === place) this.press.fresh = true; else this.press = { place, time: 0, fresh: true }; },
    }));
    this.act({ at: stage.focus, reach: 1, weight: 2, hold: 0, label: () => (this.evening ? 'Attendre le matin' : 'Attendre le soir'), ready: () => !!this.seat && this.done, run() {}, during: (dt) => { const to = this.evening ? 7 : DUSK; stage.daylight.hurry(to, 1 - Math.exp(-dt * 0.9)); } });
  }
  private get evening(): boolean { const { hour } = this.stage.daylight; return hour > 19 || hour < 6.5; }

  // ---- What happens
  private puff(at: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color, size: number, life: number, grow: number, opacity: number, weight: number): void { this.stage.spray.puff(at, velocity, color, size, life, grow, opacity / Math.max(0.1, weight), weight); }
  private burst(at: THREE.Vector3, count: number, force: number, color: THREE.Color, size: number, opacity = 0.6): void { for (let n = 0; n < count; n++) this.puff(at, this.spare.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(force), color, size * (0.6 + Math.random()), 1.3, 1.8, opacity, 0.6); }

  /** The root has its water: it lets go of ours. */
  private give(): void {
    const { kit, stage: { sound } } = this;
    kit.memory.set('shared', true); this.wet.root.group.visible = true;
    sound.play('water', this.spot(...BASIN.at), 0.8, 26, 0.8); sound.play('latch', this.spot(...VALVES.root), 0.4, 18, 0.8);
    if (!this.free) this.thirst = 1.8;
  }
  private thirst = 0;
  private tear(force: number): void {
    if (this.free) return;
    this.hurt = Math.max(this.hurt, Math.min(1, force / 7000));
    if (force < 3000) return;
    this.root.strain += 1 / 60;
    if (this.root.strain > 1.1) { this.stage.sound.play('crack', this.root.hitch.at, 0.8, 34, 0.8); this.burst(this.root.hitch.at, 16, 5, BARK, 0.09, 0.9); this.release(); }
  }
  private release(): void {
    const { kit, root, hands: { winch }, stage: { world, sound } } = this;
    if (this.free) return;
    kit.memory.set('free', true); winch.unhitch(root.hitch);
    if (root.body) world.removeRigidBody(root.body);
    root.body = null;
    sound.play('slide', root.hitch.at, 0.7, 34, 0.9); sound.play('creak', root.hitch.at, 0.6, 30, 0.6);
    this.burst(this.spot(14.6, 0.5, 3.4), 14, 2.6, EARTH, 0.3, 0.4);
    if (this.house >= 1) this.flow(1.1);
  }
  /** The tap of the house is open: nothing comes while something squeezes the pipe. */
  private tap(): void {
    const { sound } = this.stage, at = this.spot(...VALVES.house);
    sound.play('latch', at, 0.5, 18, 0.7);
    if (this.free) this.flow(0.3); else { this.hurt = 1; this.knock = 1.4; this.stuck = 14; sound.play('rumble', this.spot(...GRIP), 0.6, 24, 1.5); }
  }
  private knock = 0; private coming = 0; private stuck = 0;
  private get pinched(): boolean { return !this.water && !this.free && this.house >= 1; }
  private flow(after: number): void { this.coming = after; }
  private pour(): void {
    const { kit, stage: { sound } } = this, at = this.spot(SPOUT.at[0], 1.4, SPOUT.at[2]);
    kit.memory.set('water', true); this.house = 1; this.wet.house.group.visible = true;
    sound.play('water', at, 0.9, 30, 0.8); this.burst(at, 22, 3.4, DROP, 0.06, 0.8);
  }
  /** The chair of the root comes down. */
  private drop(): void {
    const { kit, chairs } = this, one = chairs.list[HANGS];
    if (kit.memory.get('dropped', false)) return;
    kit.memory.set('dropped', true);
    const { heading } = this.site; chairs.free(one, new THREE.Vector3(Math.cos(heading) * 1.4 + Math.sin(heading) * 0.8, 1.2, -Math.sin(heading) * 1.4 + Math.cos(heading) * 0.8));
    this.stage.sound.play('crack', one.body.translation(), 0.5, 26, 1.4);
  }
  /** Where the pot is, for how much rope is in. */
  private poise(now = false): void {
    const { pot, spare } = this, { down, up, lean } = POT, t = pot.lift, high = t < 1 ? t : 1, over = smooth(Math.min(1, t / 0.3)), sway = pot.swing * Math.sin(this.clock * 1.55);
    spare.set(THREE.MathUtils.lerp(down[0], up[0], smooth(high)), THREE.MathUtils.lerp(down[1] + over * 1.35, up[1], high), THREE.MathUtils.lerp(down[2], up[2], smooth(high)));
    const tilt = lean * (1 - over) + sway * 0.12, { group } = pot.bit;
    group.position.copy(spare); group.position.x += sway * 0.3; group.rotation.set(tilt, 0.3 + 0.9 * t, sway * 0.1);
    const at = this.spot(group.position.x, group.position.y, group.position.z); this.turned.setFromAxisAngle(UP, this.site.heading).multiply(group.quaternion);
    if (now) { pot.body.setTranslation(at, true); pot.body.setRotation(this.turned, true); } else { pot.body.setNextKinematicTranslation(at); pot.body.setNextKinematicRotation(this.turned); }
  }
  /** m, from the rim up its own way. */
  private ear(high: number): THREE.Vector3 { const { group } = this.pot.bit; return this.frame.localToWorld(new THREE.Vector3(0, high, 0).applyQuaternion(group.quaternion).add(group.position)); }
  private string(): void {
    const { lift } = this.pot, top = this.ear(1.45);
    this.strings.draw(top, 0.55 + 1.3 * (1 - lift));
    this.lamps.glows[this.core].at.copy(this.ear(-0.7));
    this.lamps.move();
  }
  private hang(): void {
    const { kit, stage: { sound, hero } } = this;
    kit.memory.set('pot', true); this.pot.lift = 1; this.pot.swing = 1;
    if (this.tail) { this.hands.winch.unhitch(this.tail); this.ropes.splice(3).forEach(({ line }) => { line.mesh.visible = false; }); }
    sound.play('latch', this.spot(...WINDLASS), 0.8, 26, 0.6); sound.play('thud', this.spot(...POT.pulley), 0.6, 34, 0.6); sound.play('creak', this.spot(...POT.pulley), 0.6, 34, 0.7);
    if (this.stage.focus.distanceTo(this.spot(0, 0, 5)) < 16) hero.jolt = Math.max(hero.jolt, 0.2);
  }

  /** From the pot along the strings, to the lane, to the road. */
  private light(): void {
    const { kit, stage: { sound, daylight } } = this;
    kit.memory.set('lit', true); this.lit = 0; this.click = 1;
    sound.play('latch', this.spot(...SWITCH), 0.9, 20, 1.1); sound.play('hum', this.spot(...POT.up), 0.5, 26, 1);
    if (daylight.hour > 6 && daylight.hour < DUSK) this.dusk = 9;
    this.look(this.spot(lane(40), 0, 40), 0.1, 3.4);
    for (let k = 0; k < 3; k++) this.cook.suddenly('cheer', 3);
  }
  private serve(guest: Guest): void {
    const { kit, soup, hands: { carry }, stage: { sound } } = this;
    if (guest.fed) return;
    guest.fed = true;
    carry.remove(soup.load); carry.add(soup.load); soup.body.setEnabled(false); soup.bit.group.visible = false; soup.out = 'none'; this.cooking = 7;
    const seat = guest.chair?.place ?? -1;
    if (seat >= 0) { const [x, z, face] = PLACES[seat], bowl = this.bowls[seat]; bowl.visible = true; bowl.position.set(x + Math.sin(face) * 0.47, 0.68 + 0.21, z + Math.cos(face) * 0.47); }
    guest.person.suddenly('cheer', 1.4); const [stop] = guest.person.life.stops; if (stop) { stop.act = 'sip'; guest.person.act = 'sip'; }
    sound.play('thud', guest.person.at, 0.3, 14, 1.9);
    kit.memory.set('served', this.served + 1);
    if (!this.done) { this.finish(); this.quiet = 1.6; this.first = guest.plan.who; sound.play('whoosh', this.spot(...POT.up), 0.3, 30, 0.7); } else { const word = pick('bistro', guest.plan.who, { ...this.moment, heard: this.memory.known }); if (word && !this.memory.teller.busy) this.say(word); }
  }
  private first: PersonId | null = null;
  private say(word: NonNullable<ReturnType<typeof pick>>): void {
    this.memory.tell(word);
    if (word.hint) hearOf(save, word.hint);
    for (const { person, plan: { who } } of this.guests.there) person.suddenly(who === word.who ? 'tell' : 'hark', 3.4);
    const mouth = this.seat && (word.who === 'zelie' ? this.cook : this.somebody(word.who));
    if (mouth && this.seat) { this.look(mouth.at, -0.12, 2.6); const face = this.turn(PLACES[this.seat.place][2]), { gaze } = this; if (gaze) gaze.yaw = face + THREE.MathUtils.clamp(Math.atan2(Math.sin(gaze.yaw - face), Math.cos(gaze.yaw - face)), -1.05, 1.05); } // from further round, whoever sits across would be in front of the lens
    const beat = word.say.find((one) => typeof one === 'object' && 'act' in one);
    if (beat && typeof beat === 'object' && 'act' in beat && beat.act === 'cheer') this.somebody(word.who)?.suddenly('cheer', 2.5);
  }

  // ---- The view, turned for him: never against his hand
  private gaze: { yaw: number; pitch: number; left: number; last: number } | null = null;
  private look(at: THREE.Vector3, pitch: number, time = 1.8): void { const { stage: { hero, focus } } = this; if (hero.state === 'walking') this.gaze = { yaw: Math.atan2(at.x - focus.x, at.z - focus.z), pitch, left: time, last: hero.camera.yaw }; }
  private turnView(dt: number): void {
    const { gaze, stage: { hero } } = this, { camera } = hero;
    if (!gaze) return;
    if ((gaze.left -= dt) <= 0 || hero.state !== 'walking' || Math.abs(camera.yaw - gaze.last) > 1e-3) { this.gaze = null; return; } // he looks by himself: it is his
    const ease = 1 - Math.exp(-3.4 * dt), off = Math.atan2(Math.sin(gaze.yaw - camera.yaw), Math.cos(gaze.yaw - camera.yaw));
    const most = 2.6 * dt; camera.yaw += THREE.MathUtils.clamp(off * ease, -most, most); camera.pitch += (gaze.pitch - camera.pitch) * ease; gaze.last = camera.yaw;
  }

  // ---- Seated
  private sit(place: number): void {
    const { stage: { hero } } = this, chair = this.chairs.at(place);
    if (!chair || chair.by || hero.state !== 'walking') return;
    const [x, z, face] = PLACES[place];
    chair.by = 'pete'; chair.body.setEnabled(false);
    hero.stand(this.spot(x - Math.sin(face) * 0.02, FLOOR + 0.02, z - Math.cos(face) * 0.02), this.turn(face));
    hero.tug = this.hold; this.seat = { place, for: 0, moved: 0 }; this.quiet = 1.8;
    this.look(this.spot(TABLES[PLACES[place][3]][0] * 0.6, 0, TABLES[PLACES[place][3]][1] * 0.6), -0.12, 2.6);
  }
  private readonly hold = (velocity: THREE.Vector3): void => { if (this.seat) this.seat.moved = this.stage.hero.walk.wanted; velocity.x = velocity.z = 0; };
  private rise(): void {
    const { seat, stage: { hero } } = this;
    if (!seat) return;
    this.seat = null;
    const chair = this.chairs.at(seat.place), [x, z, face] = PLACES[seat.place];
    if (hero.tug === this.hold) hero.tug = null;
    if (hero.state === 'walking') hero.stand(this.spot(x - Math.sin(face) * 0.72, FLOOR + 0.03, z - Math.cos(face) * 0.72), hero.heading);
    if (chair) { chair.by = null; chair.body.setEnabled(true); }
  }
  /** Whoever is there talks: he only has to stay. */
  private listen(dt: number): void {
    const { memory } = this;
    if (memory.teller.busy) { this.quiet = 2.2; return; }
    if ((this.quiet -= dt) > 0) return;
    this.quiet = 2.2;
    const now = { ...this.moment, heard: memory.known }, voices: PersonId[] = [...this.guests.there.map(({ plan }) => plan.who), 'zelie'];
    this.voice = (this.voice + 1) % voices.length;
    for (let k = 0; k < voices.length; k++) { const word = pick('bistro', voices[(this.voice + k) % voices.length], now); if (word && word.say.some((one) => typeof one === 'string' || Array.isArray(one))) { this.voice = (this.voice + k) % voices.length; return this.say(word); } }
    this.quiet = 6;
  }
  private voice = 0;

  // ---- Each step
  private move(dt: number): void {
    const { pot, root, soup, stage: { sound, focus, hero } } = this;
    this.haul -= dt; this.hurt *= Math.exp(-2.6 * dt); this.knock -= dt; this.stuck -= dt;
    if (!this.hung) {
      const before = pot.lift;
      if (this.haul > 0) { pot.lift = Math.min(1, pot.lift + dt / HOIST); const beat = Math.floor(pot.lift * 34); if (beat !== Math.floor(before * 34)) { sound.play('latch', this.spot(...WINDLASS), 0.32, 18, 1.5); if (beat % 5 === 0) sound.play('creak', this.spot(...POT.pulley), 0.4, 30, 0.8 + 0.3 * pot.lift); } }
      else if (pot.lift < 0.06) pot.lift = Math.max(0, pot.lift - dt * 0.05);
      if (pot.lift !== before) { this.poise(); if (before <= 0.18 && pot.lift > 0.18) { this.chairs.free(this.chairs.list[UNDER]); this.burst(this.spot(POT.down[0], 0.2, POT.down[2]), 12, 2, EARTH, 0.3, 0.35); } if (before <= 0.42 && pot.lift > 0.42) this.drop(); }
      if (pot.lift >= 1) this.hang();
    } else if (pot.swing > 0.01) { pot.swing *= Math.exp(-0.35 * dt); this.poise(); }
    if (this.thirst > 0 && (this.thirst -= dt) <= 0) this.release();
    this.shrug(dt);
    if (this.coming > 0 && (this.coming -= dt) <= 0) this.pour();
    if (this.free && root.coil.gone < 1) root.coil.gone = Math.min(1, root.coil.gone + dt * (0.14 + 0.7 * root.coil.gone));
    this.chairs.step(dt);
    // A press sits down, a longer one takes the chair away.
    const { press } = this;
    if (press) {
      if (press.fresh) { press.fresh = false; press.time += dt; if (press.time > (this.lit < 0 ? 0 : 0.42)) { const chair = this.chairs.at(press.place); if (chair && !this.taken) { this.taken = true; this.chairs.take(chair); } } }
      else if ((this.lag += dt) > 0.07) { if (!this.taken && this.lit >= 0) this.sit(press.place); this.press = null; this.taken = false; this.lag = 0; }
      if (press.time && press.fresh) this.lag = 0;
    }
    if (this.seat) {
      this.seat.for += dt; hero.tug ??= this.hold;
      if (hero.state !== 'walking' || (this.seat.for > 0.5 && this.seat.moved > 0.6)) this.rise();
    }
    // The bowl: on the counter, carried, thrown to somebody who catches it, or on the ground.
    if (soup.out === 'loose' && !soup.load.held && soup.body.isEnabled()) {
      soup.idle += dt;
      const t = soup.body.translation(), hungry = this.guests.there.find(({ fed, person: { at } }) => !fed && Math.hypot(at.x - t.x, at.z - t.z) < 1.25 && Math.abs(at.y + 0.7 - t.y) < 1.1);
      if (hungry) this.serve(hungry);
      else if (soup.idle > 0.9 || t.y < this.site.at.y - 2) { this.burst(this.spare.set(t.x, t.y, t.z).clone(), 12, 2.4, SOUP, 0.07, 0.9); sound.play('water', t, 0.4, 14, 1.4); this.hands.carry.remove(soup.load); this.hands.carry.add(soup.load); soup.body.setEnabled(false); soup.bit.group.visible = false; soup.out = 'none'; this.cooking = 2.4; this.cook.suddenly('fret', 1.5); }
    }
    if (soup.out === 'none' && this.lit > 4 && focus.distanceTo(this.site.at) < 90 && this.guests.there.some(({ fed }) => !fed) && (this.cooking -= dt) <= 0) {
      soup.out = 'counter'; soup.bit.group.visible = true; soup.body.setBodyType(RAPIER.RigidBodyType.Fixed, true); soup.body.setTranslation(this.spot(BOWL[0], BOWL[1], BOWL[2]), true); soup.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); soup.body.setEnabled(true); // the counter is sculpted, not solid: the bowl stands by itself until it is taken
      sound.play('thud', soup.body.translation(), 0.35, 16, 1.8); this.cook.suddenly('offer', 1.6);
    }
  }
  /** A truck that climbed astride a pipe or a kerb has nothing under its wheels: once its driver has insisted, it is thrown off, towards the open yard. */
  private shrug(dt: number): void {
    const { stage: { hero, controls: { drive }, vehicle: { chassis }, sound }, site: { at, heading } } = this;
    if (!hero.driving) { this.astride = 0; return; }
    const t = chassis.translation(), v = chassis.linvel(), dx = t.x - at.x, dz = t.z - at.z, s = Math.sin(heading), c = Math.cos(heading), x = dx * c - dz * s, z = dx * s + dz * c;
    this.astride = Math.hypot(x, z - 4) < 22 && t.y - at.y > 0.32 && drive.throttle + drive.reverse > 0.3 && Math.hypot(v.x, v.y, v.z) < 0.6 ? this.astride + dt : 0;
    if (this.astride < 0.9) return;
    this.astride = 0;
    const tx = 3 - x, tz = 19 - z, far = Math.hypot(tx, tz) || 1, u = (tx / far) * 4.6, w = (tz / far) * 4.6;
    chassis.setLinvel({ x: u * c + w * s, y: 4.6, z: -u * s + w * c }, true);
    sound.play('rumble', t, 0.6, 24, 1.6); this.burst(this.spot(x, 0.6, z), 26, 5, x > 6 ? DROP : EARTH, 0.12, 0.8); if (x > 6) sound.play('water', t, 0.8, 24, 1.1); hero.jolt = Math.max(hero.jolt, 0.3);
  }
  private astride = 0;
  private taken = false; private lag = 0; private closed = false;

  // ---- Each image
  private dress(): void { const { green } = this; this.mood.set({ uGrow: 0.1 + 0.9 * green, uLife: 0.25 + 0.75 * green, uMoss: 0.03 + 0.35 * green, uSandy: 0.5 - 0.28 * green, uGrime: 0.42 - 0.12 * this.open }); }
  private draw(dt: number): void {
    const { works, pot, root, soup, chairs, stage: { sound, hero, camera, daylight }, spare } = this;
    this.lamps.group.visible = this.group.visible;
    for (const { line } of this.ropes) line.mesh.visible = this.group.visible;
    if (!this.group.visible) return;
    works.house.group.rotation.y = this.house * 9; works.share.group.rotation.y = this.share * 9;
    works.drum.group.rotation.x = -pot.lift * 26;
    this.click += ((this.lit >= 0 ? 1 : 0) - this.click) * Math.min(1, dt * 12); works.handle.group.rotation.x = this.click * 2.4;
    if (this.lit > 0.8) this.open = Math.min(1, this.open + dt / 1.6);
    works.shutter.group.scale.y = 1 - 0.93 * smooth(this.open); works.shutter.group.visible = this.open < 1;
    root.coil.draw(this.hurt, this.clock);
    if (!this.hung || pot.swing > 0.01) this.string();
    this.ropes[0]?.from.copy(this.ear(1.7));
    for (const { line, from, to } of this.ropes) line.draw(from, to, from.distanceTo(to) * 1.001, this.haul > 0 ? 0.25 : 0.05, dt);
    chairs.update(dt);
    for (const id of FIND_IDS) {
      const { group } = this.trophies[id], [x, y] = HOOKS[id], { shown } = this;
      group.rotation.set(0.05 * Math.sin(this.clock * 1.1 + x), 0.35 * Math.sin(this.clock * 0.37 + x * 3), 0.05 * Math.sin(this.clock * 0.9 + x * 2));
      if (shown?.id !== id) continue;
      group.visible = true; shown.time += dt; const t = smooth(Math.min(1, shown.time / 1.1)); group.position.lerpVectors(shown.from, spare.set(x, y, HOUSE.front + 0.2), t); group.position.y += 0.7 * Math.sin(t * Math.PI); group.rotation.y += (1 - t) * 9;
      if (shown.time >= 1.1) { this.shown = null; sound.play('latch', this.spot(x, y, HOUSE.front), 0.5, 16, 1.6); }
    }
    if (soup.bit.group.visible) { const t = soup.body.translation(), q = soup.body.rotation(); soup.bit.group.position.copy(this.frame.worldToLocal(spare.set(t.x, t.y, t.z))); soup.bit.group.quaternion.setFromAxisAngle(UP, -this.site.heading).multiply(this.turned.set(q.x, q.y, q.z, q.w)); }
    for (const [k, bowl] of this.bowls.entries()) if (bowl.visible && !this.guests.list.some(({ chair, fed }) => fed && chair?.place === k)) bowl.visible = false;
    if (this.water) { const to = this.shared ? 1 : 0.6; if (this.green < to) this.green = Math.min(to, this.green + dt / 8); }
    this.dress();
    this.lamps.update(this.lit, Math.min(1, Math.max(daylight.night * 1.05, daylight.hour > 18 || daylight.hour < 6.3 ? 0.5 : 0)));
    const seated = this.seat ? 1 : 0; this.sat += (seated - this.sat) * Math.min(1, dt * 9); if (this.sat > 0.002 || seated) hero.animator.guard.sit = this.sat; else if (hero.animator.guard.sit) hero.animator.guard.sit = 0;
    const away = camera.position.distanceTo(spare.copy(this.site.at));
    if (away < 70) {
      if (this.water) sound.loop('bistro spout', 'water', this.spot(SPOUT.at[0], 0.8, SPOUT.at[2]), 0.3, 9, 1.2);
      if (this.shared) sound.loop('bistro basin', 'water', this.spot(...BASIN.at), 0.3, 8, 0.9);
      if (this.lit > 1 && Math.random() < dt * 5) this.puff(this.spot(-3.2 + Math.random() * 0.3, 2.0, HOUSE.front - 2.8), spare.set(0.1, 0.5, 0.2), STEAM, 0.2, 2, 2.4, 0.18, 0.15);
      if (this.lit > 1 && Math.random() < dt * 4) this.puff(this.spot(-4.6, 6.6, HOUSE.front - 4.6), spare.set(0.3, 0.8, 0.1), STEAM, 0.35, 3.4, 2.8, 0.25, 0.1);
    }
    if (this.share > 0.05 && this.share < 1 && Math.random() < dt * 14) this.puff(this.spot(VALVES.root[0], 0.7, VALVES.root[2]), spare.set(Math.random() - 0.5, 0.8, Math.random() - 0.5), DROP, 0.05, 0.5, 1.4, 0.7, 1);
    if (this.knock > 0) this.hurt = Math.max(this.hurt, 0.7);
    // Open, and nothing comes: it spurts out between the fingers of the root.
    if (this.pinched && away < 70) {
      this.hurt = Math.max(this.hurt, 0.16 + 0.1 * Math.sin(this.clock * 2.3)); sound.loop('bistro leak', 'water', this.spot(...GRIP), 0.4, 11, 1.7);
      if (Math.random() < dt * 60) { const a = Math.random() * 6.283, z = GRIP[2] + 0.55 + Math.random() * 0.12, { heading } = this.site, out = 1 + Math.random() * 1.3; this.puff(this.spot(GRIP[0] + 0.2 * Math.cos(a), GRIP[1] + 0.2 * Math.abs(Math.sin(a)), z), spare.set(Math.cos(a) * out * Math.cos(heading) + 1.2 * Math.sin(heading), 1.6 + Math.random() * 1.6, -Math.cos(a) * out * Math.sin(heading) + 1.2 * Math.cos(heading)), DROP, 0.11, 0.9, 1.6, 0.9, 1); }
    }
  }

  override update(dt: number): void {
    super.update(dt);
    this.clock += dt; this.turnView(dt);
    if (this.lit >= 0) this.lit += dt;
    const { stage: { focus, mode, hero, daylight }, site, mood: { uniforms: { uPower } } } = this, away = Math.hypot(focus.x - site.at.x, focus.z - site.at.z);
    // Nothing burns before the switch.
    uPower.value *= this.lit < 0 ? 0.02 : Math.min(1, 0.02 + this.lit / 3);
    if (this.dusk > 0) { this.dusk -= dt; daylight.hurry(DUSK, 1 - Math.exp(-dt * 0.75)); }
    const evening = daylight.hour > 17 || daylight.hour < 3; this.tune.update(this.lit > 3 && evening && mode !== 'orbit' ? 0.3 / (1 + (away / 16) ** 2) * (this.memory.teller.busy ? 0.55 : 1) : 0, dt);
    // Gone for a while, it is another evening: the bowls are washed, others have come.
    if (away > 170) { if (!this.far) { this.far = true; if (this.done) this.kit.memory.set('visits', this.visits + 1); } if (this.on) this.guests.place(this.circle); }
    else if (away < 120) { this.far = false; if (this.lit > 5) this.guests.update(dt, this.circle); }
    if (!this.group.visible) return;
    if (mode !== 'orbit' && away < 34 && hero.out && !this.met) { this.met = true; this.kit.memory.set('met', true); this.take(); }
    if (this.seat) this.listen(dt);
    else if (this.first) { if (this.memory.teller.busy) this.quiet = 1; else if ((this.quiet -= dt) <= 0) { const word = pick('bistro', this.first, { ...this.moment, heard: this.memory.known }); this.first = null; if (word) this.say(word); } }
    this.guide(away);
  }
  /** What is to be done, and where: the nearest of what is left. */
  private guide(away: number): void {
    const { objective, chairs, goals } = this, set = (text: string, at: THREE.Vector3 | null): void => { this.told = text; objective.set(text, at); };
    if (this.done && away < 95 && this.carried && this.lit > 3) return set(`Montrer ${HOOKS[this.carried][3]} à Zélie`, this.goals.bowl);
    if (this.done || away > 95 || !this.met) { if (this.told) { objective.set(''); this.told = ''; } return; }
    if (this.lit >= 0) {
      if (this.lit < 8) return set('', null);
      const { soup } = this, who = this.guests.there.find(({ fed }) => !fed);
      if (soup.out === 'none' || !who) return set('Attendre le premier client', null);
      return this.hands.carry.load === soup.load ? set(`Servir ${named(who.plan.who)}`, who.person.at) : set('Prendre la soupe au comptoir', this.goals.bowl);
    }
    if (this.ready) return set('Allumer', goals.light);
    if (this.pinched && this.stuck > 0) return set('La racine serre le tuyau', goals.root);
    const left: { name: string; at: THREE.Vector3 }[] = [], { focus } = this.stage, lack = CHAIR.wanted - chairs.set;
    if (!this.water) left.push({ name: 'l’eau', at: !this.free && this.house >= 1 ? goals.root : !this.free ? goals.root : goals.house });
    if (!this.hung) left.push({ name: 'la marmite', at: goals.pot });
    if (lack > 0) { const held = this.hands.carry.load && chairs.list.some(({ load }) => load === this.hands.carry.load); const at = held ? chairs.seats.reduce((best, seat, n) => (!chairs.at(n) && seat.distanceTo(focus) < best.distanceTo(focus) ? seat : best), chairs.seats[chairs.seats.findIndex((_, n) => !chairs.at(n))]) : this.loose(); left.push({ name: `${lack} chaise${lack > 1 ? 's' : ''}`, at: at ?? goals.pot }); if (held) this.goal = at; }
    const near = left.reduce((best, one) => (one.at.distanceTo(focus) < best.at.distanceTo(focus) ? one : best)), kept = left.find(({ at }) => at === this.goal);
    this.goal = kept && kept.at.distanceTo(focus) < near.at.distanceTo(focus) + 4 ? kept.at : near.at;
    set(`Rouvrir : ${left.map(({ name }) => name).join(', ')}`, this.goal);
  }
  private readonly found = CHAIRS.map(() => new THREE.Vector3());
  private loose(): THREE.Vector3 | null { const { focus } = this.stage; let best: THREE.Vector3 | null = null; for (const { k, loose, body } of this.chairs.list) { if (!loose) continue; const t = body.translation(), at = this.found[k].set(t.x, t.y, t.z); if (!best || at.distanceTo(focus) < best.distanceTo(focus)) best = at; } return best; }
  private readonly goals = { root: this.spot(VALVES.root[0], 1.1, VALVES.root[2]), house: this.spot(VALVES.house[0], 1.1, VALVES.house[2]), pot: this.spot(WINDLASS[0], 1.6, WINDLASS[2]), light: this.spot(...SWITCH), bowl: this.spot(BOWL[0], BOWL[1] + 0.2, BOWL[2]) };

  override get triangles(): number { let sum = super.triangles; if (this.works) for (const one of [this.pot.bit, this.root.coil.bit, ...Object.values(this.works), ...this.carts.filter(({ group }) => group.parent?.visible)]) sum += one.triangles; return sum + 6 * 1340; }
  /** `seen`: what a player sees of it, for tools/play/bistro.mjs, which only reads. */
  override near(): Near & { seen: object } {
    const near = super.near(), own = this, local = ({ x, y, z }: { x: number; y: number; z: number }): number[] => own.frame.worldToLocal(new THREE.Vector3(x, y, z)).toArray().map((v) => +v.toFixed(2));
    return { ...near, get triangles() { return own.triangles; }, get seen() { return { pot: own.pot.lift, coil: own.root.coil.gone, water: own.water, shared: own.shared, chairs: own.chairs.list.map((one: Chair) => ({ at: local(one.body.translation()), place: one.place, loose: one.loose, by: one.by })), lit: own.lit, open: own.open, green: own.green, soup: { out: own.soup.out, at: local(own.soup.body.translation()) }, guests: own.guests.list.map(({ plan: { who }, mode, chair, fed, person }) => ({ who, mode, place: chair?.place ?? -1, fed, at: local(person.at) })), seated: !!own.seat, sit: own.sat, done: own.done, served: own.served, stage: own.state, visits: own.visits, tail: own.tail && !own.hung ? local(own.tail.at) : null }; } };
  }
  override dispose(): void { this.closed = true; if (this.seat) this.rise(); if (this.told) this.objective.set(''); super.dispose(); }
}

export async function STORY(kit: Kit): Promise<Near> { return (await Bistro.raise(kit)).near(); }
