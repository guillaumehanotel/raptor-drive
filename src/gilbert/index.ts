import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { WorldAudio } from '../audio/world';
import type { HitKind } from '../audio/synth';
import type { Site } from '../atlas';
import { bench, ride } from '../benchmark';
import type { Debris, Loose } from '../debris';
import { dustColor } from '../ground';
import { kitExtras, kitObject } from '../kit';
import { release } from '../kit-debris';
import { random } from '../noise';
import type { Matter, Spray } from '../spray';
import type { Terrain } from '../terrain';
import type { Walker } from '../events/field';
import type { Vehicle } from '../vehicle';
import { CHUNK } from '../worldgen';
import { Board, type BoardStyle } from './board';
import { draw, type Drawn, DRIVES_AT, FRESH, left, noteFor, recall, type SetId, SETS, verdict, wrecked, wordsOf } from './catalogue';
import { Pile } from './pile';
import { type Play, reinforced, type Show, work, type Work } from './sets';

const KEY = 'raptor-drive:gilbert';
const SHOWN = 700; // m
const EDGE = 3.5; // m between the road and the work
const ASIDE = 2.5; // m further for each metre on the right: from the start, it has to stand in the picture
const ALONE = 3; // m/s of a vehicle left by its driver
const PETE = new THREE.Vector3(0.32, 0.7, 0.32); // m, half of him
const DRIVEN = 8; // s on the road before a work left standing counts as spared

/** The works of Gilbert beside the start: built, watched, wrecked and counted. */
export class Gilbert implements Show {
  readonly pile: Pile;
  readonly truck = { at: new THREE.Vector3(), speed: new THREE.Vector3(), half: new THREE.Vector3(1, 0.8, 2.6) };
  readonly sand = new THREE.Color();
  time = 0;
  wrecked = -1;
  honked = 99;
  main: Board | null = null;
  id: SetId = 'crates';
  private drawn: Drawn = { id: 'crates' };
  private memory = recall(bench || ride ? null : localStorage.getItem(KEY));
  private readonly boards: Board[] = [];
  private play: Play = {};
  private told = false;
  private readonly middle = new THREE.Vector3();
  private slope = { x: 0, z: 0 };
  private seed = 1;
  private count = 0;
  private wheel: Loose | null = null;
  private crashed = false;
  private readonly forced = new URLSearchParams(location.search).get('gilbert') as SetId | null;

  constructor(
    scene: THREE.Scene, world: RAPIER.World, private readonly terrain: Terrain, private readonly debris: Debris, private readonly spray: Spray,
    private readonly audio: WorldAudio, private readonly knock: (kind: HitKind, strength: number, at: THREE.Vector3) => void, readonly say: (lines: string[]) => void, private readonly push: (speed: number) => void,
    private readonly clearing: (places: { x: number; z: number; r: number }[]) => void,
  ) { this.pile = new Pile(scene, world); }

  /** A bullet in something of his: it comes loose. Gives how many others weigh on it. */
  struck(body: RAPIER.RigidBody): number {
    for (const board of this.boards) board.struck(body);
    return this.pile.struck(body);
  }

  get destroyed(): number { return this.memory.destroyed; }
  get lines(): string[] { return verdict(this.drawn, this.pile.fallen(this.play.mark), this.record); }

  /** Another start: another work. The same link gives the same desert, never the same Gilbert. */
  begin(): void {
    if (this.time > DRIVEN && this.wrecked < 0) this.memory = left(this.memory);
    const next = draw(this.memory, Math.random);
    if (this.forced && SETS.includes(this.forced)) this.show({ id: this.forced });
    else if (bench || ride) this.show({ id: 'crates' });
    else {
      this.memory = next.memory;
      this.save();
      this.show(next.drawn);
    }
  }

  private save(): void { if (!bench && !ride) localStorage.setItem(KEY, JSON.stringify(this.memory)); }

  show(drawn: Drawn): void {
    this.clear();
    this.drawn = drawn;
    this.id = drawn.id;
    this.seed = bench || ride ? 7 : Math.floor(Math.random() * 1e6);
    this.count = 0;
    const plan = work(drawn.id);
    this.settle(plan);
    dustColor(this.terrain.surface(this.middle.x, this.middle.z), this.sand);
    if (plan.sign) { const [right, ahead, width, height, style] = plan.sign; this.main = this.board(wordsOf(drawn), right + width * 0.15, ahead, width * 1.3, height * 1.3, style); }
    this.play = (drawn.reinforced ? reinforced(this, drawn.reinforced === 'concrete') : plan.build(this)) ?? {};
    if (drawn.id !== 'sick' && drawn.id !== 'pleading') {
      const [across, along] = plan.room, words = noteFor(this.memory.destroyed);
      this.board(folded(words), -across / 2 + 1.2, -along / 2 - 0.9, 3, 1.5, { hand: true, lift: 0.6 });
    }
    if (this.memory.destroyed === DRIVES_AT && !this.forced) this.takeTheWheel(plan);
    this.pile.build();
    // Room for the work, its boards, and the way that leads there; what goes on along the road needs its own.
    const { x, z } = this.middle, [across, along] = plan.room, places = [{ x, z, r: Math.hypot(across, along) / 2 + 1.5 }, { x: x * 0.75, z: z - along / 2 - 7, r: 7 }];
    const far = [...this.boards.map((board) => board.at), ...this.pile.pieces.filter(({ home }, k) => k % 6 === 0 && home.y > this.middle.y - 3).map(({ home }) => home)];
    for (const at of far) if (places.every((p) => Math.hypot(at.x - p.x, at.z - p.z) > p.r - 1.5)) places.push({ x: at.x, z: at.z, r: 6 });
    this.clearing(places);
  }

  /** The flattest spot on the right of the road, near enough to be read from the start. */
  private settle({ room: [across, along], far = 0 }: Work): void {
    const ahead = Math.max(far, 13 + along / 2, (EDGE + 5 + across / 2) * ASIDE);
    // What stands beside the road (poles, signs, wrecks) stays there: the work goes between two of them.
    const { atlas } = this.terrain.generator, base = this.edge(ahead, EDGE), standing: Site[] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) standing.push(...atlas.sites(Math.floor(base.x / CHUNK) + i, Math.floor(base.z / CHUNK) + j));
    let least = Infinity;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
      const spot = this.edge(ahead + j * 4, EDGE + across / 2 + i * 2.5), heights: [number, number, number][] = [];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const [r, f] = [(a * across) / 4, (b * along) / 4]; heights.push([r, f, this.terrain.height(spot.x - r, spot.z + f)]); }
      // The plane that fits best: what is left is what one would see hanging in the air.
      const sum = (f: (h: [number, number, number]) => number) => heights.reduce((s, h) => s + f(h), 0), mean = sum((h) => h[2]) / 25, x = sum((h) => h[0] * h[2]) / sum((h) => h[0] ** 2), z = sum((h) => h[1] * h[2]) / sum((h) => h[1] ** 2);
      const rough = Math.max(...heights.map(([r, f, y]) => Math.abs(y - mean - x * r - z * f))), site = atlas.nearby(spot.x, spot.z) ? 3 : 0;
      const taken = standing.reduce((most, s) => {
        const dx = Math.abs(s.x - spot.x), dz = spot.z - s.z, thick = Math.min(s.radius, 6) / 3;
        if (dx < across / 2 + 2 + thick && Math.abs(dz) < along / 2 + 3 + thick) return 4;
        // Nothing in the way either, straight ahead or from the start.
        const t = THREE.MathUtils.clamp((s.x * spot.x + s.z * spot.z) / (spot.x ** 2 + spot.z ** 2), 0.15, 1);
        return (dx < 1.8 + thick && dz > 0 && dz < along / 2 + 20) || Math.hypot(s.x - spot.x * t, s.z - spot.z * t) < 1.8 + thick ? Math.max(most, 2) : most;
      }, 0);
      const cost = rough * 3 + Math.hypot(x, z) * 9 + i * 0.09 + j * 0.05 + site + taken;
      if (cost >= least) continue;
      least = cost;
      this.middle.set(spot.x, mean - rough * 0.25, spot.z);
      this.slope = { x, z };
    }
  }

  /** A point on the right of the road, some metres after the start. */
  private edge(ahead: number, right: number): { x: number; z: number } {
    const { atlas } = this.terrain.generator, from = atlas.nearest(0, 0, 60);
    const way = from && Math.cos(from.lane.yaw) < 0 ? -1 : 1, lane = from && atlas.follow(from.kind, from.index, from.at + ahead * from.lane.stride * way);
    if (!lane) return { x: -right - 4, z: ahead };
    const heading = lane.yaw + (way < 0 ? Math.PI : 0), out = right + lane.width;
    return { x: lane.x - Math.cos(heading) * out, z: lane.z + Math.sin(heading) * out };
  }

  // ------------------------------------------------------------- what a work may use

  readonly roll = (): number => random(this.count++, 5, this.seed);
  at(right: number, up: number, ahead: number): THREE.Vector3 {
    return new THREE.Vector3(this.middle.x - right, this.middle.y + this.slope.x * right + this.slope.z * ahead + up, this.middle.z + ahead);
  }
  ground(right: number, ahead: number): number { return this.terrain.height(this.middle.x - right, this.middle.z + ahead) - this.at(right, 0, ahead).y; }
  beside(ahead: number, right: number): { right: number; ahead: number } {
    const { x, z } = this.edge(ahead, right);
    return { right: this.middle.x - x, ahead: z - this.middle.z };
  }
  board(lines: string[], right: number, ahead: number, width: number, height: number, style?: BoardStyle): Board {
    const one = new Board(this.debris, this.at(right, this.ground(right, ahead), ahead), width, height, lines, style);
    this.boards.push(one);
    return one;
  }
  burst(at: THREE.Vector3, count: number, spread: number, rise: number, color: THREE.Color, matter?: Matter): void { this.spray.emit(at, UPWARD.set(0, rise, 0), count, spread, color, matter); }
  sound(name: 'blast' | 'steam' | 'horn' | 'slide' | 'whirr' | 'bang' | 'crack', at: THREE.Vector3, level: number, half: number, rate?: number): void { this.audio.play(name, at, level, half, rate); }
  shatter(at: THREE.Vector3): void { this.knock('metal', 0.95, at); this.knock('jerrycan', 0.7, at); } // a hard blow on metal also breaks glass
  toss(speed: number): void { this.push(speed); }

  // ------------------------------------------------------------- the fiftieth day

  /** A pickup hidden behind the crates, which will not let anybody else do it. */
  private takeTheWheel({ room: [, along] }: Work): void {
    const at = this.at(0, 0, along / 2 + 42), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    at.y = this.terrain.height(at.x, at.z);
    const car = release(this.debris, 'pickup70', new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, 1, 1))), { wheels = [], box: [, y0, , , y1] } = kitExtras('pickup70');
    for (const [x, y, z, radius] of wheels) {
      if (radius < 0.2) continue;
      const wheel = kitObject('pickup70_wheel');
      wheel.position.set(x, y - (y0 + y1) / 2, z);
      wheel.rotation.y = x < 0 ? Math.PI : 0;
      car.mesh.add(wheel);
    }
    car.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    this.wheel = car;
    this.crashed = false;
  }

  private drive(dt: number): void {
    const { wheel } = this;
    if (!wheel || this.crashed || !wheel.body.isEnabled()) return;
    if (this.time < 1.2) return;
    const speed = Math.min(21, (this.time - 1.2) * 14), p = wheel.body.translation(), z = p.z - speed * dt, half = wheel.to.p.y - this.terrain.height(wheel.to.p.x, wheel.to.p.z);
    if (z - this.middle.z < 6.5) {
      wheel.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      wheel.body.setLinvel({ x: 0, y: 0.6, z: -speed }, true);
      this.crashed = true;
      this.pile.loosen();
      this.sound('horn', this.at(0, 1, 6), 1, 50, 0.9);
      return;
    }
    wheel.body.setNextKinematicTranslation({ x: p.x, y: this.terrain.height(p.x, z) + half, z });
    this.audio.loop('gilbert drives', 'engine', p, 0.8, 30, 0.7 + speed / 30);
  }

  // ------------------------------------------------------------- the game goes on

  /** After each step of the physics. `driving`: not in the menu. */
  step(vehicle: Vehicle, honked: number, driving: boolean, dt: number, walker: Walker | null = null): void {
    const { truck, pile, play } = this, { x, y, z } = vehicle.chassis.translation(), v = vehicle.chassis.linvel(), feet = walker?.position;
    pile.capture(feet?.x ?? x, feet?.z ?? z, dt);
    if (!driving || Math.hypot((feet?.x ?? x) - this.middle.x, (feet?.z ?? z) - this.middle.z) > SHOWN) return;
    // On foot it is Pete they wait for, unless his vehicle goes on without him.
    const alone = walker && Math.hypot(v.x, v.z) > ALONE;
    if (walker && !alone) {
      truck.at.copy(walker.position).y += PETE.y;
      truck.speed.copy(walker.velocity);
      truck.half.copy(PETE);
    } else {
      truck.at.set(x, y, z);
      truck.speed.set(v.x, v.y, v.z);
      truck.half.copy(vehicle.collider.halfExtents()!);
    }
    this.time += dt;
    this.honked = honked;
    pile.await(truck, walker && !alone ? walker.heading : vehicle.drawnHeading);
    for (const board of this.boards) board.await(truck.at, truck.speed.length(), truck.half.z);
    this.drive(dt);
    const done = play.step?.(this, dt), counted = pile.fallen(play.mark);
    if (this.wrecked >= 0) {
      this.wrecked += dt;
      if (this.told || this.wrecked < (play.wait ?? 1.6)) return;
      this.told = true;
      this.say(this.lines);
      return;
    }
    const all = play.mark === undefined ? pile.pieces.length : pile.pieces.reduce((n, { mark }) => n + (mark === play.mark ? 1 : 0), 0);
    if (!done && (!all || counted < (play.need ?? Math.max(1, Math.ceil(all * 0.1))))) return;
    this.wrecked = 0;
    this.record = this.time < 15;
    this.memory = wrecked(this.memory);
    this.save();
    play.wreck?.(this);
  }
  /** Wrecked before the end of the countdown. */
  private record = false;

  sync(alpha: number): void { this.pile.sync(alpha); }

  /** Once per image: nothing is drawn of what nobody can see. */
  update(eye: THREE.Vector3): void { this.pile.show(Math.hypot(eye.x - this.middle.x, eye.z - this.middle.z) < SHOWN); }

  clear(): void {
    this.pile.clear();
    for (const board of this.boards) board.remove();
    this.boards.length = 0;
    if (this.wheel) this.debris.remove(this.wheel);
    this.wheel = this.main = null;
    this.play = {};
    this.time = 0;
    this.wrecked = -1;
    this.told = false;
    this.honked = 99;
  }

  /** For the checks: as if the browser remembered nothing. */
  forget(): void { this.memory = { ...FRESH, seen: [] }; }
  remember(destroyed: number, row = 0): void { this.memory = { ...FRESH, seen: [], destroyed, row }; }
}
const UPWARD = new THREE.Vector3();

/** On two lines of about the same length. */
function folded(text: string): string[] {
  const words = text.split(' '), long = (part: string[]) => part.join(' ').length;
  let best = [text], least = Infinity;
  for (let k = 1; k < words.length; k++) {
    if (/^[?!]$/.test(words[k])) continue;
    const gap = Math.abs(long(words.slice(0, k)) - long(words.slice(k)));
    if (gap < least) [least, best] = [gap, [words.slice(0, k).join(' '), words.slice(k).join(' ')]];
  }
  return best;
}
