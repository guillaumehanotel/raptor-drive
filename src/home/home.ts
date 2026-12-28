import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { P3 } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Person } from '../folk/crowd';
import type { Thing, Who } from '../folk/species';
import { Ensemble, fetchModel, type Part } from '../quarter/ensemble';
import type { Vehicle } from '../vehicle';
import { BAY, floorAt, HALL, homeLand, type State } from './plan';

export { floorAt, homeLand, homeSoil, RADIUS, ruts, type State } from './plan';
export interface HomeOptions {
  /** The middle of the truck door, on the ground. */
  at?: { x: number; y: number; z: number };
  /** Rad: where the door looks. */
  heading?: number;
  /** Height of the land in the world, where it is not `homeLand`. */
  ground?: (x: number, z: number) => number;
  state?: State;
  /** Its own rock behind it: false where the country has one. */
  rocks?: boolean;
}
export interface Place { at: THREE.Vector3; heading: number }

/** What the walls and the air are like, per state: dust, sand, how much grows, how much moves, strength of the lamps. */
const AIR: Record<State, { uGrime: number; uSandy: number; uGrow: number; uLife: number; power: number; day: number }> = {
  0: { uGrime: 0.62, uSandy: 0.7, uGrow: 0.3, uLife: 0.3, power: 0.62, day: 0.22 }, 1: { uGrime: 0.32, uSandy: 0.3, uGrow: 0.85, uLife: 0.8, power: 0.88, day: 0.5 }, 2: { uGrime: 0.16, uSandy: 0.16, uGrow: 1, uLife: 1, power: 1, day: 0.6 },
};
const F = HALL.floor;
/** Where Pete stands for each thing, in the frame of the house, and the way he looks. */
const SPOTS: Record<string, [x: number, y: number, z: number, heading: number]> = {
  door: [0.2, 0, 2.2, Math.PI], bay: [0.15, F, -4.1, Math.PI], bench: [2.1, F, -2.3, Math.PI / 2], map: [-0.35, F, -7.7, Math.PI], phone: [-2.55, F, -7.6, Math.PI], rack: [-2.2, F, -2.1, -Math.PI / 2], paints: [-2.55, F, -1.75, 0], charms: [2.35, F, -1.5, 0],
  bed: [-4.6, F + 0.02, -5.6, Math.PI], seat: [-4.7, 0, 2.6, Math.PI + 0.2], pump: [5.6, 0, 6.6, Math.PI - 0.5], boat: [4.9, 0, -4.2, 1.2], parcels: [2.2, F, -7.7, Math.PI],
};
type Stops = [x: number, z: number, y: number, face: number, act?: Act, time?: number, holds?: Thing][];
/** Who is there. Nobody at first; then who had something to send; then those who only pass by. */
const PEOPLE: { who: Who; from: State; stops: Stops; size?: number; pace?: number; hours?: [number, number] }[] = [
  { who: 'leek', from: 1, stops: [[-1.75, 3.35, 0, 2.3, 'talk', 14], [-3.3, 3.2, 0, -2.6, 'stand', 8, 'parcel']], pace: 0.7, hours: [6.5, 22.5] },
  { who: 'potato', from: 1, stops: [[6.9, 6.7, 0, -2.7, 'stand', 12, 'bucket'], [4.9, 1.9, 0, 2.9, 'water', 8, 'watering']], pace: 0.6, hours: [6, 21.5] },
  { who: 'aubergine', from: 2, stops: [[-10.5, 11.1, 0, 0.55, 'serve', 0]] }, { who: 'tomato', from: 2, stops: [[-9.6, 12.75, 0, 0.55 + Math.PI, 'talk', 0, 'cup']] },
  { who: 'pumpkin', from: 2, stops: [[8.35, 6.65, 0, 1.0, 'sit', 0, 'cup']] }, { who: 'onion', from: 2, stops: [[9.85, 7.75, 0, -2.0, 'talk', 0]] },
  { who: 'carrot', from: 2, stops: [[2.4, 5.4, 0, -2.6, 'carry', 0, 'crate'], [2.0, 1.4, 0, Math.PI, 'stand', 4, 'crate'], [3.4, 9.4, 0, 0.6, 'wave', 6]], pace: 0.8, hours: [7, 20.5] },
  { who: 'pear', from: 2, stops: [[-4.85, 1.35, 0.1, 0.22, 'sit', 0]], hours: [15, 23] }, { who: 'mushroom', from: 2, stops: [[-1.15, -7.35, F, -2.85, 'watch', 16], [0.9, -7.5, F, 2.6, 'stand', 7, 'letters']], pace: 0.5 },
  { who: 'garlic', from: 2, stops: [[11.3, -3.4, 0, 2.4, 'wrench', 0, 'wrench']] },
];

/** Pete's garage, which is also his home. `open`, add `group` to the scene, `light()`, then `watch(camera)`, `live(dt)` and `crowd.update` at each image. `state` can be set at any time. */
export class Home extends Ensemble {
  /** Parts of each state; -1: always there. */
  private readonly own: { part: Part; states: readonly State[] }[] = [];
  private readonly turn: THREE.Quaternion;
  private readonly cos: number;
  private readonly sin: number;
  private current: State;
  private lit: Promise<void> = Promise.resolve();
  readonly spots: Record<string, Place> = {};
  private constructor(mood: Mood, world: RAPIER.World, readonly at: THREE.Vector3, readonly heading: number, private readonly options: HomeOptions) {
    const cos = Math.cos(heading), sin = Math.sin(heading), into = (x: number, z: number): [number, number] => [(x - at.x) * cos - (z - at.z) * sin, (x - at.x) * sin + (z - at.z) * cos];
    super(mood, world, (x, z, y) => { const [u, v] = into(x, z), floor = floorAt(u, v); return floor !== undefined && y > at.y + floor - 1 ? at.y + floor : options.ground?.(x, z) ?? at.y + homeLand(u, v); });
    this.cos = cos; this.sin = sin; this.turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); this.current = options.state ?? 1;
    for (const [name, [x, y, z, look]] of Object.entries(SPOTS)) this.spots[name] = { at: this.out(x, y, z), heading: heading + look };
  }

  static async open(mood: Mood, world: RAPIER.World, options: HomeOptions = {}): Promise<Home> {
    const at = new THREE.Vector3(options.at?.x ?? 0, options.at?.y ?? 0, options.at?.z ?? 0), self = new Home(mood, world, at, options.heading ?? 0, options);
    const set = async (name: string, states?: readonly State[], more = {}) => { const part = await self.part(`home.${name}`, at, self.heading, more).catch((error) => { console.warn(name, error); return null; }); if (part && states) self.own.push({ part, states }); };
    await Promise.all([
      ...['walls', 'hat', 'caravan', 'shed', 'shop', 'room', 'yard'].map((name) => set(name)), set('gate', undefined, { lit: false }), ...(options.rocks === false ? [] : [set('rock', undefined, { lit: false })]),
      ...([0, 1, 2] as const).map((state) => set(`lids-${state}`, [state], { lit: false, solid: false })),
      set('sleep-out', [0]), set('sleep-in', [0]), set('wake-out', [1, 2]), set('wake-in', [1, 2]), set('known-out', [2]), set('known-in', [2]),
    ]);
    self.populate();
    self.dress(); self.settleAir(1);
    return self;
  }
  /** From the frame of the house to the world, and back. */
  out(x: number, y: number, z: number, target = new THREE.Vector3()): THREE.Vector3 { return target.set(this.at.x + x * this.cos + z * this.sin, this.at.y + y, this.at.z - x * this.sin + z * this.cos); }
  into(p: { x: number; y: number; z: number }, target = new THREE.Vector3()): THREE.Vector3 { const x = p.x - this.at.x, z = p.z - this.at.z; return target.set(x * this.cos - z * this.sin, p.y - this.at.y, x * this.sin + z * this.cos); }
  /** Height of its floor at a point of the world, if there is one: for the decks of a ground. */
  readonly deck = (x: number, z: number, y: number): number | undefined => { const u = (x - this.at.x) * this.cos - (z - this.at.z) * this.sin, v = (x - this.at.x) * this.sin + (z - this.at.z) * this.cos, floor = floorAt(u, v); return floor !== undefined && y > this.at.y + floor - 1 ? this.at.y + floor : undefined; };
  /** Is this point under the hat? */
  under(p: THREE.Vector3): boolean { const u = (p.x - this.at.x) * this.cos - (p.z - this.at.z) * this.sin, v = (p.x - this.at.x) * this.sin + (p.z - this.at.z) * this.cos; return floorAt(u, v) !== undefined && p.y < this.at.y + 5; }

  /** How well he is known: 0 forgotten, 1 customers come back, 2 the whole region. */
  get state(): State { return this.current; }
  set state(next: State) { if (next === this.current) return; this.current = next; this.dress(); void this.light(); }
  /** Strength of the lamps, from that of a street at this hour: he works all day under his, and they are weaker when nobody comes. */
  lamps(street: number): number { const { power, day } = AIR[this.current]; return Math.max(day, street * power); }

  private dress(): void {
    for (const { part, states } of this.own) {
      const on = states.includes(this.current);
      if (part.group.visible === on && part.group.userData.dressed) continue;
      part.group.visible = on; part.group.userData.dressed = true;
      if (on) part.far.solidify(this.world); else part.far.soften(this.world);
    }
  }
  /** What nobody sees is not fetched. */
  watch(camera: THREE.Camera): void {
    for (const { part } of this.own) if (part.sharp && !part.done) part.asked = !part.group.visible || part.group.userData.asked === true;
    super.watch(camera);
    for (const { part } of this.own) if (part.sharp && part.group.visible && part.asked) part.group.userData.asked = true;
  }
  get waiting(): boolean { return this.parts.some(({ asked, done, group }) => group.visible && asked && !done); }
  get triangles(): number { let sum = 0; for (const { slices, group } of this.parts) if (group.visible) for (const { far, near, close } of slices.values()) for (const mesh of close ? near : far) sum += mesh.geometry.index!.count / 3; return sum; }

  /** Worked out again at each state: the lamps are not the same, nor what stands in their way. The last one asked wins. */
  light(): Promise<void> {
    return this.lit = this.lit.then(async () => {
      const position: number[] = [], index: number[] = [], lamps: { at: THREE.Vector3; reach: number; level: number }[] = [], v = new THREE.Vector3(), hidden = new Set(this.own.filter(({ part }) => !part.group.visible).map(({ part }) => part));
      for (const part of this.parts) {
        if (hidden.has(part) || /rock|gate|lids/.test(part.name)) continue;
        const { solid, lamps: own } = part.far.builder, first = position.length / 3, p = solid.position;
        for (let k = 0; k < p.length; k += 3) { this.out(p[k], p[k + 1], p[k + 2], v); position.push(v.x, v.y, v.z); }
        for (let k = 0; k < solid.index.length; k++) index.push(first + solid.index[k]);
        for (const { at, reach, level } of own) lamps.push({ at: this.out(at.x, at.y, at.z), reach, level });
      }
      await this.mood.bake(position, index, lamps, (x, z) => this.deck(x, z, this.at.y) ?? this.options.ground?.(x, z) ?? this.at.y + homeLand((x - this.at.x) * this.cos - (z - this.at.z) * this.sin, (x - this.at.x) * this.sin + (z - this.at.z) * this.cos), 0.26);
    });
  }
  /** Dust goes and leaves come back in a few seconds after a change of state. */
  live(dt: number): void { this.settleAir(1 - Math.exp(-dt * 0.8)); }
  private settleAir(share: number): void { const { uniforms } = this.mood, air = AIR[this.current]; uniforms.uGrime.value += (air.uGrime - uniforms.uGrime.value) * share; uniforms.uSandy.value += (air.uSandy - uniforms.uSandy.value) * share; uniforms.uGrow.value += (air.uGrow - uniforms.uGrow.value) * share; uniforms.uLife.value += (air.uLife - uniforms.uLife.value) * share; }

  private populate(): void {
    const p = new THREE.Vector3();
    for (const { who, from, stops, size, pace, hours } of PEOPLE) {
      const person: Person = this.crowd.add({ who, size, pace, hours, present: () => this.current >= from, stops: stops.map(([x, z, y, face, act, time, holds]) => { this.out(x, y, z, p); return { at: [p.x, p.z, p.y] as [number, number, number], face: this.heading + face, act, time, holds }; }) });
      this.folk.push(person);
    }
  }
  /** The truck in its place for the night, its nose to the map. `ready`: the bonnet to the road. */
  park(vehicle: Vehicle, ready = false): void {
    const { chassis } = vehicle, still = { x: 0, y: 0, z: 0 }, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.heading + (ready ? 0 : Math.PI));
    chassis.setTranslation(this.out(BAY.x, F + 0.12, BAY.z), true); chassis.setRotation(turn, true); chassis.setLinvel(still, true); chassis.setAngvel(still, true);
    vehicle.capture(); vehicle.capture(); vehicle.sync(1);
  }
  /** Something of the garage on its own: what is set on the truck. */
  async piece(name: string): Promise<THREE.Group> { const { Model } = await import('../architecture/model'); return new Model(await fetchModel(`home.kit-${name}`), this.mood, this.materials).group; }
  /** Puts an object of the frame of the house in the world. */
  lay(object: THREE.Object3D, [x, y, z]: P3, yaw = 0, pitch = 0, roll = 0): void { this.out(x, y, z, object.position); object.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).premultiply(this.turn); }
}
