import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { loadModel } from './loading';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GameAudio } from './audio';
import { render, ride } from './benchmark';
import type { Dirt } from './dirt';
import type { Terrain } from './terrain';
import { Vehicle } from './vehicle';
import { Blood, floorAt } from './blood';
import { Patches } from './patches';
import { CHARGE, clipOf, HAZMAT, RUN, URUKS, type Breed, type Family, type Mode } from './breeds';
import type { Motion } from './chiendent/anatomy';
import { discard, draft, type Blueprint } from './chiendent/blueprint';
import { Body } from './chiendent/body';
import { breedOf } from './chiendent/breed';
import { Carcass, limbs } from './chiendent/carcass';
import { bake, Herd } from './chiendent/herd';
import { roster } from './chiendent/roster';
import { CHARACTERS } from './bestiary/characters';
import { breedOf as breedOfCreature, creature } from './bestiary/creature';
import { Crowd, Mass } from './crowd';
import { ImpactRig } from './impact';
import { anatomy, Ragdoll, type Strike } from './ragdoll';

/** `both`: the Chiendent and those drawn in Bestiarium, in the same groups; `classic` brings back those they replaced. Alone, `chiendent` and `bestiary` are for the tools. */
const KEY = 'raptor-drive:zombies';
export type Kind = 'both' | 'chiendent' | 'classic' | 'bestiary';
const KINDS: readonly Kind[] = ['both', 'chiendent', 'classic', 'bestiary'];
/** Who is asked for: the common ones, then each band of the fierce ones, and how often each band shows up. */
interface Cast { plain: Breed[]; bands: Breed[][]; odds?: number[]; kin?: Family[] }
/** The family of the Chiendent each band of the bestiary runs with: the heavy ones together, the nervous ones together. */
const KIN: Record<'nervous' | 'heavy', Family> = { nervous: 'spider', heavy: 'beet' };
/** One of each in turn, so that a small group already shows both. */
const braid = <T>(a: readonly T[], b: readonly T[]): T[] => Array.from({ length: Math.max(a.length, b.length) }, (_, k) => [a[k], b[k]]).flat().filter((one) => one !== undefined);
const FAMILIES: Family[] = ['zombie', 'uruk', 'wilted', 'beet', 'spider', 'thistle', 'bestiary'];
/** Which band of fierce ones a family of the Chiendent runs in. */
const BANDS: Partial<Record<Family, number>> = { beet: 0, spider: 1, thistle: 2 };
/** How much of its width the stain under it takes: not the whole span of long legs, nor of thorns. */
const UNDER: Partial<Record<Family, number>> = { spider: 0.52, thistle: 0.8 };
const FADE = 0.2; // s from one thing they do to the next
const IN_GAME = 1.5; // ms of an image that growing creatures may take once the game runs
const KILLS_KEY = 'raptor-drive:kills';
const V = THREE.Vector3;
const MAX = 60;
const MAX_URUKS = 24; // of them
const MAX_BODIES = 12;
const MAX_PIECES = 120; // rigid bodies of all those that lie around, together
// Of those the image shows from close: how many get everything (fine mesh, shadow, feet on the slope), and how many
// their own bones at all. Past that they are pictures among their kind, as those far away.
const FULL = 10, LIVE = 26;
const SPARE = 12; // of each kind kept ready when they leave
const SHADE = 4; // m past the edge of the image from where a shadow still falls into it
const nearest = (a: Walker, b: Walker) => a.order - b.order;
const REACH = 1.25;  // m between the bodywork and an Uruk who strikes at it
const STILL = 3;     // m/s, a vehicle faster than that is run after, not struck at
const ROARS = 0.5;   // share of a band that stops to roar before it charges
const FLAT = new THREE.Vector2();
const FLANK = { near: 7, span: 16 };  // m: within `near` of its prey nothing runs aside any more, `span` further it does fully
const FLOCK = { close: 4, far: 32 };  // m: a fellow nearer than `close` is close enough, one further than `far` is not looked for
const TAU = Math.PI * 2;
const rand = THREE.MathUtils.randFloat;
const obstacle = new RAPIER.Capsule(0.47, 0.3);
const identity = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

// Build the alternate index once before cloning, so skeletons share both geometries.
const distant = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const matte = new WeakMap<THREE.Material, THREE.Material>();
/** Even simpler, for the hordes: the vertices close to each other become one. */
const masses = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function coarse(from: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const at = from.attributes.position, index = from.index!, kept = new Map<string, number>(), triangles: number[] = [], p = new THREE.Vector3();
  const keep = (v: number) => {
    p.fromBufferAttribute(at, v);
    const key = `${Math.round(p.x / cell)},${Math.round(p.y / cell)},${Math.round(p.z / cell)}`;
    if (!kept.has(key)) kept.set(key, v);
    return kept.get(key)!;
  };
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [keep(index.getX(i)), keep(index.getX(i + 1)), keep(index.getX(i + 2))];
    if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
  }
  const geometry = new THREE.BufferGeometry();
  for (const name of Object.keys(from.attributes)) geometry.setAttribute(name, from.getAttribute(name));
  return geometry.setIndex(triangles);
}

function prepareLod(model: GLTF) {
  model.scene.traverse(mesh => {
    if (!(mesh instanceof THREE.SkinnedMesh) || !mesh.userData.distant) return;
    const geometry = new THREE.BufferGeometry();
    for (const name of Object.keys(mesh.geometry.attributes)) geometry.setAttribute(name, mesh.geometry.getAttribute(name));
    geometry.setIndex(mesh.userData.distant);
    delete mesh.userData.distant;
    distant.set(mesh.geometry, geometry);
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    masses.set(mesh.geometry, coarse(geometry, Math.max(max.x - min.x, max.y - min.y, max.z - min.z) / 15));
    matte.set(mesh.material, new THREE.MeshLambertMaterial({ map: mesh.material.map, color: mesh.material.color }));
  });
}

const TOUCH = 0.95;   // m between a walker and Pete, when it bumps into him
const BLOW = { push: 5.4, up: 2.8 }; // m/s
const SHOVE = { push: 3.9, up: 2.2 }; // m/s
const STUBBORN = 7;   // m: this close, they saw him take root
const DOUBT = 10;     // s before they give up on a cactus

/** The player on foot, whom they come for. */
export interface Prey {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly heading: number;
  readonly view: number;
  /** A cactus among others. */
  readonly hidden: boolean;
  /** All spines out: whoever touches it regrets it. */
  readonly state: string;
  shove(x: number, y: number, z: number): void;
}

/**
 * One of them, told to who aims at it. `id` is the number of its life: the next one drawn with the same body has another,
 * so that an old `id` never designates someone else.
 */
export interface Foe {
  id: number;
  /** Its feet. */
  readonly at: THREE.Vector3;
  tall: number; // m
  wide: number; // m, half
  /** 0..1: how soon it can hurt. */
  menace: number;
  /** Bullets it still takes. */
  hits: number;
  uruk: boolean;
}
export const nobody = (): Foe => ({ id: 0, at: new THREE.Vector3(), tall: 0, wide: 0, menace: 0, hits: 0, uruk: false });

const FLINCH = { time: 0.42, back: 1.5, tilt: 0.34 }; // s, m/s, rad: hit and still standing
const BULLET = { speed: 8.5, last: 11, lift: 0.8 }; // m/s of a body thrown by a shot
let lives = 0;

/** Lets a long preparation breathe: a few ms of it, then whatever else waits. */
const breathe = (): Promise<void> => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(0);
});
async function sliced<T>(steps: Generator<void, T, void>, budget = 4): Promise<T> {
  let since = performance.now();
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (performance.now() - since > budget) { await breathe(); since = performance.now(); }
  }
}

abstract class Walker {
  readonly root = new THREE.Group();
  readonly at = this.root.position;
  yaw = 0;
  timer = 0;
  pause = false;
  chase = false;
  elapsed = 0;
  cooldown = 0;
  checkIn = 0;
  speed = 0;
  charge = 0;
  /** Something done on the spot, until it ends. */
  act?: 'roar' | 'attack';
  protected actLeft = 0;
  restIn = 0;
  /** Time left going around whatever is in the way of a charge, on which side, or waiting for its turn. */
  detour = 0;
  wait = 0;
  side = 1;
  /** Last place known to be clear. */
  readonly safe = new V();
  /** Called by an event: time left running after the vehicle from any distance, and where it goes otherwise. */
  hunt = 0;
  goal: { x: number; z: number } | null = null;
  /** s left before its blow lands, and before it forgets a cactus. */
  blow = 0;
  doubt = 0;
  /** The number of this life, 0 for a body that waits for its turn. */
  life = 0;
  hits = 1;
  /** s left of a jolt, and where it goes. */
  flinch = 0;
  readonly push = new THREE.Vector2();
  /** How much the ground rises under it, in m per m along x and z, and s left before it is read again. */
  readonly rise = new THREE.Vector2();
  riseIn = 0;
  /** For what rolls: m the ground rises per m it goes, as it has felt it lately. */
  grade = 0;
  /** In the image being drawn: m from the camera, whether it shows, and its turn among those that ask for their bones. */
  far = 0;
  inSight = false;
  order = 0;
  /** Within reach of the vehicle, or on its way. */
  near = false;
  /** How it was drawn last: 0 with everything, 1 with its own bones, 2 as a picture among its kind. */
  tier = 1;

  constructor(readonly breed: Breed) {
    this.root.rotation.order = 'YXZ'; // it leans in its own axes
  }

  spawn(at: THREE.Vector3) {
    this.at.copy(at);
    this.safe.copy(at);
    this.act = undefined;
    this.hunt = this.blow = this.doubt = 0;
    this.goal = null;
    this.life = ++lives;
    this.tier = 1;
    this.hits = this.breed.hits;
    this.flinch = this.root.rotation.x = this.root.rotation.z = 0;
    this.restIn = this.detour = this.wait = 0;
    this.side = Math.random() < 0.5 ? 1 : -1;
    this.elapsed = this.cooldown = 0;
    this.checkIn = rand(0, 0.2);
    this.speed = rand(...this.breed.wander);
    this.charge = rand(...this.breed.chase);
    this.timer = rand(1, 5);
    this.root.rotation.y = this.yaw = Math.random() * TAU;
    this.pause = Math.random() < 0.25;
    this.chase = false;
    this.root.visible = true;
    this.begin();
  }

  /** Its body, as a new life starts. */
  protected abstract begin(): void;
  /** s that something done on the spot takes, as it starts. */
  protected abstract lasts(act: 'roar' | 'attack'): number;

  protected get mode(): Mode {
    return this.act ?? (this.pause ? 'idle' : this.chase ? 'chase' : 'walk');
  }

  /** m/s */
  get pace(): number {
    // Stepping back after a blow: the grown ones at their own pace, the others as they always did.
    const pace = this.cooldown > 0 ? (this.breed.blueprint ? Math.max(2.8, this.breed.wander[1]) : 2.8) : this.chase ? this.charge : this.speed;
    // What rolls gathers speed down a slope and labours up one.
    return this.breed.slope ? pace * THREE.MathUtils.clamp(1 - this.breed.slope * this.grade, 0.6, 1.5) : pace;
  }

  perform(act: 'roar' | 'attack') {
    this.act = act;
    this.actLeft = this.lasts(act);
  }

  /** Hit by a bullet, and still standing: whatever it was doing, it stops. */
  recoil(x: number, z: number) {
    this.act = undefined;
    this.blow = 0;
    this.flinch = FLINCH.time;
    this.push.set(x, z);
    this.wait = FLINCH.time;
    this.pause = true;
  }

  /** Whether the walker is still busy on the spot. */
  busy(dt: number): boolean {
    if (this.act && (this.actLeft -= dt) <= 0) this.act = undefined;
    return !!this.act;
  }

  /** How much of it is drawn, by how far it is seen from. `spare`: one too many to get the best of it. */
  abstract detail(distance: number, spare?: boolean): void;
  /** Far away: only a place and a moment, among the others of its kind. */
  abstract batch(dt: number): void;
  /** With its own bones. */
  abstract animate(dt: number, distance: number, spare?: boolean): void;
  dispose(): void {}
}

/** One of those read from a file: its clips move it. */
class Puppet extends Walker {
  readonly mixer: THREE.AnimationMixer;
  private readonly meshes: { mesh: THREE.SkinnedMesh; full: THREE.BufferGeometry; material: THREE.Material }[] = [];
  private readonly actions = new Map<Mode, THREE.AnimationAction>();
  action?: THREE.AnimationAction;
  /** Its bones are those of this moment. */
  private fresh = false;

  constructor(breed: Breed, model: GLTF, private readonly crowd?: Crowd) {
    super(breed);
    const skin = clone(model.scene);
    this.root.add(skin);
    this.mixer = new THREE.AnimationMixer(skin);
    for (const [mode, clip] of Object.entries(breed.clips)) this.actions.set(mode as Mode, this.mixer.clipAction(clipOf(model, clip)));
    skin.traverse(o => {
      if (o instanceof THREE.SkinnedMesh) {
        o.frustumCulled = false;
        o.boundingSphere = new THREE.Sphere(); // its feet will do to sort it: three.js would look for it with every vertex and every bone
        o.receiveShadow = true;
        this.meshes.push({ mesh: o, full: o.geometry, material: o.material });
      }
    });
  }

  protected begin() {
    this.mixer.stopAllAction();
    this.action = this.actions.get(this.mode)!;
    this.action.reset().play();
    this.mixer.update(rand(0, 3));
  }

  protected lasts(act: 'roar' | 'attack'): number {
    const action = this.actions.get(act)!;
    action.time = 0;
    return action.getClip().duration;
  }

  detail(distance: number, spare = false) {
    for (const { mesh, full, material } of this.meshes) {
      // Each threshold has two sides, a metre apart: one that walks along it does not flicker.
      const close = !spare && distance < (mesh.material === material ? 20 : 18);
      mesh.castShadow = !spare && distance < (mesh.castShadow ? 26 : 24);
      mesh.geometry = close ? full : distant.get(full) ?? full;
      mesh.material = close ? material : matte.get(material) ?? material;
    }
  }

  batch(dt: number) {
    const { mode } = this, action = this.actions.get(mode)!;
    const rate = this.breed.clips[mode]!.rate(this.pace);
    action.time = (action.time + (dt + this.elapsed) * rate) % action.getClip().duration;
    this.elapsed = 0;
    this.fresh = false;
    this.crowd!.add(this.root, action);
  }

  animate(dt: number, distance: number, spare = false) {
    this.detail(distance, spare);
    const { mode } = this, next = this.actions.get(mode)!;
    if (this.action !== next) {
      this.action?.fadeOut(0.18);
      this.action = next.reset().fadeIn(0.18).play();
      if (this.act) next.time = Math.max(0, next.getClip().duration - this.actLeft); // it may have started far away
    }
    next.timeScale = this.breed.clips[mode]!.rate(this.pace);
    this.elapsed += dt;
    // Back from being a picture, its bones are those of long ago: not shown before they are set.
    if (!this.fresh || distance < 24 || this.elapsed >= (distance > 65 ? 0.16 : 0.06)) {
      this.mixer.update(this.elapsed);
      this.elapsed = 0;
      this.fresh = true;
    }
  }
}

/** One of the Chiendent: grown from a genome, it moves by itself, each step where the ground is. */
class Sprout extends Walker {
  readonly body: Body;
  private phase = 0;
  private shown: Mode = 'idle';
  private fade = 0;
  /** Its bones are those of this moment. */
  private fresh = false;
  private readonly motion: Motion = { mode: 'idle', phase: 0, pace: 0, drift: 0 };

  constructor(breed: Breed, private readonly blueprint: Blueprint, private readonly herd?: Herd, private readonly terrain?: Terrain) {
    super(breed);
    this.body = new Body(blueprint);
    this.root.add(this.body.root);
    for (const mesh of [this.body.near, this.body.mid]) {
      mesh.frustumCulled = false; // `draw` decides
      mesh.receiveShadow = true;
    }
    // For whatever hits it: its pieces as they are at this very moment.
    this.root.userData.limbs = () => {
      this.pose(0);
      return limbs(this.root, blueprint.design, this.body.skeleton.bones);
    };
  }

  protected begin() {
    this.phase = Math.random();
    this.shown = this.mode;
    this.fade = 0;
    this.fresh = false;
    this.root.scale.setScalar(rand(0.93, 1.08));
  }

  protected lasts(act: 'roar' | 'attack'): number {
    return this.blueprint.design.acts[act];
  }

  /** Moves on in what it does. */
  private advance(dt: number): Mode {
    const { mode } = this, { stride, acts } = this.blueprint.design;
    if (mode !== this.shown) {
      this.shown = mode;
      this.fade = this.fresh ? FADE : 0;
      if (this.fresh) this.body.hold();
    } else this.fade = Math.max(0, this.fade - dt);
    if (mode === 'walk' || mode === 'chase') this.phase += (this.pace * dt) / (stride[mode] * this.root.scale.x);
    else if (mode === 'idle') this.phase += dt / acts.idle;
    else this.phase = Math.min(0.999, Math.max(0, 1 - this.actLeft / acts[mode]));
    this.phase -= Math.floor(this.phase);
    return mode;
  }

  /** How much higher the ground is at a point of its own frame: +x to its left, +z ahead. */
  private readonly ground = (x: number, z: number): number => {
    const { root, at } = this, size = root.scale.x, sin = Math.sin(root.rotation.y), cos = Math.cos(root.rotation.y);
    const rise = floorAt(this.terrain!, at.x + (x * cos + z * sin) * size, at.z + (z * cos - x * sin) * size, at.y + 0.4) - at.y;
    return THREE.MathUtils.clamp(rise / size, -0.3, 0.3);
  };

  private pose(distance: number): void {
    const motion = this.motion, turn = this.yaw - this.root.rotation.y;
    motion.mode = this.shown;
    motion.phase = this.phase;
    motion.pace = this.pace;
    motion.drift = Math.atan2(Math.sin(turn), Math.cos(turn));
    motion.ground = (distance <= 0 || this.body.near.visible) && this.terrain ? this.ground : undefined;
    const left = this.fade / FADE;
    this.body.pose(motion, left * left * (3 - 2 * left));
    this.fresh = true;
  }

  detail(distance: number, spare = false) {
    // Each threshold has two sides, a metre apart: one that walks along it does not flicker.
    const { near, mid } = this.body, close = !spare && distance < (near.visible ? 20 : 18);
    near.visible = close;
    mid.visible = !close;
    near.castShadow = mid.castShadow = !spare && distance < (near.castShadow ? 26 : 24);
  }

  batch(dt: number) {
    const mode = this.advance(dt + this.elapsed);
    this.elapsed = 0;
    this.fresh = false;
    this.root.updateMatrix();
    this.herd!.put(this.root.matrix, mode, this.phase);
  }

  animate(dt: number, distance: number, spare = false) {
    this.detail(distance, spare);
    this.advance(dt);
    this.elapsed += dt;
    // Back from being a picture, its bones are those of long ago: not shown before they are set.
    if (!this.fresh || distance < 24 || this.elapsed >= 0.05) {
      this.pose(distance);
      this.elapsed = 0;
    }
  }

  dispose(): void { this.body.dispose(); }
}

// A fixed step may cross an entire bike at boost speed. Sweep the relative motion
// against the vehicle's oriented box expanded by the standing zombie's radius.
export function sweptHit(from: THREE.Vector3, to: THREE.Vector3, half: THREE.Vector3): number | null {
  let lo = 0, hi = 1;
  for (const axis of ['x', 'y', 'z'] as const) {
    const delta = to[axis] - from[axis], extent = half[axis];
    if (Math.abs(delta) < 1e-7) {
      if (Math.abs(from[axis]) > extent) return null;
      continue;
    }
    const a = (-extent - from[axis]) / delta, b = (extent - from[axis]) / delta;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
    if (lo > hi) return null;
  }
  return lo;
}

export class Zombies {
  readonly group = new THREE.Group();
  private readonly walkers: Walker[] = [];
  private readonly pools = new Map<Breed, Walker[]>();
  private readonly fallen: { actor: Walker; doll: Ragdoll | Carcass }[] = [];
  private readonly herds = new Map<Breed, Herd>();
  private readonly casts: Partial<Record<Kind, Cast>> = {};
  /**
   * The Chiendent of each desert of this world, grown the first time the vehicle comes near it: `casts.chiendent` is the
   * first one grown. A desert shows nobody until its own have grown: never those of another.
   */
  private readonly tribes: (Cast | undefined)[] = [];
  private readonly sprouting = new Set<number>();
  /** Deserts whose creatures could not be grown: not tried again in this world. */
  private readonly barren = new Set<number>();
  /** Kinds whose materials the graphics card has already met. */
  private readonly met = new Set<Kind>();
  private growth: Promise<unknown> = Promise.resolve();
  /** The world they were grown for. */
  private grownFor = NaN;
  private scout = 0;
  /** The desert around the player, looked up now and then. */
  private here = 0;
  /** Which ones walk this desert. */
  kind: Kind = 'both';
  /** Some of them grow from the desert they walk. */
  private get rooted(): boolean { return this.kind === 'both' || this.kind === 'chiendent'; }
  private readonly start = new V();
  private readonly startRotation = new THREE.Quaternion();
  private readonly models = new Map<Breed, GLTF>();
  private readonly crowds = new Map<Breed, Crowd>();
  private readonly old = new V();
  private readonly projection = new THREE.Matrix4();
  private readonly loading = new Set<Kind>();
  private blood?: Blood;
  private patches?: Patches;
  /** Where the camera stood at the last image, for what is asked for between two of them. */
  private readonly eye = new V();
  private spawnIn = 0;
  /** Before the next voice of each family. */
  private readonly quiet: Record<Family, number> = { zombie: 0, uruk: 0, wilted: 0, beet: 0, spider: 0, thistle: 0, bestiary: 0 };
  private readonly view = new THREE.Frustum();
  private readonly bounds = new THREE.Sphere();
  /** The field above is the one of the image being made, and mirrors show what is behind the camera too. */
  private looked = false;
  private rear = false;
  /** Those that ask for their own bones in this image, the first served first. */
  private readonly ranked: Walker[] = [];
  /** How the vehicle moved at the last step. */
  private readonly velocity = new V();
  enabled = false;
  /** Run over since the first game on this browser. */
  kills = 0;
  private saving = 0;
  private counted = false; // not in a benchmark
  /** Called when the model arrives, also when zombies are only switched on later. */
  onLoad?: () => void;
  /** Settles once the model is loaded, or has failed to load. */
  ready: Promise<void> = Promise.resolve();

  private get cast(): Cast | undefined { return this.casts[this.kind]; }
  get loaded(): boolean { return !!this.cast; }

  /** A walker near and at mid distance, to prepare their materials before the first group appears. */
  samples(): THREE.Object3D {
    const root = new THREE.Group();
    for (const [breed, model] of this.models) {
      root.add(new Puppet(breed, model).root);
      const far = new Puppet(breed, model).root;
      far.traverse(o => { if (o instanceof THREE.SkinnedMesh) o.material = matte.get(o.material as THREE.Material) ?? o.material; });
      root.add(far);
    }
    // The Chiendent shares its two materials between all its families.
    for (const grown of [this.casts.chiendent?.plain[0], this.casts.bestiary?.plain[0]]) if (grown) for (const distance of [0, 20]) {
      const sample = new Sprout(grown, grown.blueprint!);
      sample.detail(distance);
      root.add(sample.root);
    }
    root.traverse(o => { if (o instanceof THREE.SkinnedMesh) o.castShadow = true; }); // only within 25 m in the game
    return root;
  }

  constructor(scene: THREE.Scene, private world: RAPIER.World, private terrain: Terrain, private audio: GameAudio,
    private washGarage: () => void) {
    scene.add(this.group);
    this.group.name = 'Zombies';
  }

  /** The setting, readable before the world exists. */
  static wanted(benchmark: boolean): boolean {
    if (ride || !render.zombies) return render.zombies;
    const query = new URLSearchParams(location.search);
    const asked = !!Zombies.shown(query) || KINDS.some((kind) => query.get('hostiles') === kind);
    return benchmark ? query.has('zombies') : asked || localStorage.getItem(KEY) !== 'off';
  }

  /** `?chiendent`, `?bestiary`: which ones come to meet the vehicle as the game starts, instead of waiting for a group to show up. */
  private static shown(query: URLSearchParams): 'chiendent' | 'bestiary' | null {
    return query.has('bestiary') ? 'bestiary' : query.has('chiendent') ? 'chiendent' : null;
  }

  /** Which ones: `?hostiles=classic` for one visit, else what the player chose. */
  static kind(): Kind {
    const query = new URLSearchParams(location.search), asked = query.get('hostiles');
    return KINDS.find((kind) => kind === asked) ?? (!Zombies.shown(query) && localStorage.getItem(KEY) === 'classic' ? 'classic' : 'both');
  }

  /** One more. A horde brings dozens per second: the total is written once per second. */
  count(): void {
    this.kills++;
    if (this.counted) this.saving ||= window.setTimeout(() => this.save(), 1000);
  }

  private save(): void {
    if (!this.saving) return;
    clearTimeout(this.saving);
    this.saving = 0;
    localStorage.setItem(KILLS_KEY, String(this.kills));
  }

  /** `at`: where the game starts, which decides who is grown first. */
  init(benchmark: boolean, at?: { x: number; z: number }) {
    if (at) this.center.set(at.x, 0, at.z);
    this.counted = !benchmark;
    if (!benchmark) {
      this.kills = Number.parseInt(localStorage.getItem(KILLS_KEY) ?? '', 10) || 0;
      window.addEventListener('pagehide', () => this.save());
    }
    const options = document.querySelectorAll<HTMLInputElement>('input[name="zombies"]');
    const on = Zombies.wanted(benchmark), kind = Zombies.kind(), chosen = !on ? 'off' : kind === 'classic' ? kind : 'on';
    for (const radio of Array.from(options)) {
      radio.checked = radio.value === chosen;
      radio.onchange = () => {
        if (!radio.checked) return;
        localStorage.setItem(KEY, radio.value);
        this.choose(radio.value === 'off' ? null : radio.value === 'classic' ? 'classic' : 'both');
      };
    }
    this.kind = kind;
    this.demo = !benchmark && kind !== 'classic' ? Zombies.shown(new URLSearchParams(location.search)) : null;
    this.choose(on ? kind : null);
  }

  private demo: 'chiendent' | 'bestiary' | null = null;
  private showcase(center: THREE.Vector3, heading: number): void {
    // Those of the Chiendent are four families of many looks; those of the bestiary, one of each.
    const cast = this.from(), drawn = this.demo === 'bestiary';
    if (!cast) return; // still growing: asked again
    this.demo = null;
    const lists = [cast.plain, ...cast.bands].map((band, k) => band.map((breed, who) => ({ breed, uruk: k - 1, who })).filter(({ breed }) => (breed.family === 'bestiary') === drawn)).filter((list) => list.length);
    const called = drawn ? lists.flat() : [0, 1, 2].flatMap((turn) => lists.map((list) => list[turn % list.length]));
    for (const [k, who] of called.entries()) {
      const angle = heading + (k - (called.length - 1) / 2) * 0.14, far = 19 + 4 * (k % 3), x = center.x + Math.sin(angle) * far, z = center.z + Math.cos(angle) * far;
      this.summon(new V(x, floorAt(this.terrain, x, z, center.y), z), { uruk: who.uruk, who: who.who, yaw: angle + Math.PI, still: true });
    }
  }

  /** Who walks the desert from now on, or nobody. `budget`: ms of an image their growth may take, less once the game runs. */
  private choose(kind: Kind | null, budget?: number) {
    if (kind && kind !== this.kind) {
      this.clear(); // the others leave
      this.kind = kind;
    }
    this.enabled = this.group.visible = !!kind;
    if (!kind) { this.clear(); return; }
    if (this.casts[kind] || this.loading.has(kind)) return;
    this.loading.add(kind);
    const seed = this.terrain.generator.seed, home = this.here = this.climateAt(this.center.x, this.center.z);
    let stale = false;
    const grown = kind === 'both' || kind === 'chiendent';
    this.ready = (kind === 'classic' ? this.classic() : kind === 'bestiary' ? this.drawn(budget) : this.grow(home, budget)).then(async (cast) => {
      // Without the files of the others, the Chiendent walks alone.
      if (kind === 'both') this.casts.bestiary ??= await this.drawn(budget).catch((error) => { console.error('bestiary', error); return undefined; });
      this.blood ??= new Blood(this.group, this.terrain);
      this.patches ??= new Patches(this.group);
      if (grown) {
        // The world was left while they grew: these belong to nobody, those of the new one are grown instead.
        if (seed !== this.terrain.generator.seed) { this.forget(cast); stale = true; return; }
        this.tribes[home] = this.casts.chiendent = cast;
        this.grownFor = seed;
      }
      this.casts[kind] = cast;
    }).catch(error => {
      console.error(kind, error);
      if (this.kind !== kind) return;
      this.enabled = false;
      document.querySelector<HTMLInputElement>('input[name="zombies"][value="off"]')!.checked = true;
    }).finally(() => {
      this.loading.delete(kind);
      if (stale && this.enabled && this.kind === kind) this.choose(kind, budget);
      // Their materials are new to the graphics card the first time only: those of another world are made of the same.
      if (this.casts[kind] && !this.met.has(kind)) { this.met.add(kind); this.onLoad?.(); }
    });
  }

  /** Without their file, the Uruk-hai stay away and the zombies take their place. */
  private async classic(): Promise<Cast> {
    const bands = URUKS.map(breed => this.load(breed, MAX_URUKS).then(() => [breed], (error): Breed[] => { console.error(breed.file, error); return []; }));
    await this.load(HAZMAT, MAX);
    return { plain: [HAZMAT], bands: (await Promise.all(bands)).filter(band => band.length) };
  }

  /** Those drawn in Bestiarium: the same everywhere. One whose file is missing stays away. `budget` as for `grow`. */
  private async drawn(budget?: number): Promise<Cast> {
    const bands = { common: [] as Breed[], nervous: [] as Breed[], heavy: [] as Breed[] };
    const files = CHARACTERS.map(({ id }) => loadModel(`bestiary/${id}.glb`).catch((error) => { console.error(id, error); return undefined; }));
    for (const [k, character] of CHARACTERS.entries()) {
      const model = await files[k];
      if (!model) continue;
      const blueprint = creature(model, character), breed = breedOfCreature(blueprint, character);
      const poses = await sliced(bake(blueprint, blueprint.far), budget);
      this.herds.set(breed, new Herd(this.group, blueprint.far, poses, breed.fierce ? MAX_URUKS + 150 : MAX + 280, blueprint.look, blueprint.frames));
      bands[character.band].push(breed);
    }
    if (!bands.common.length) throw new Error('No creature could be read');
    const fierce = [bands.nervous, bands.heavy];
    const there = <T>(list: T[]) => list.filter((_, k) => fierce[k].length);
    return { plain: bands.common, bands: there(fierce), odds: there([6, 4]), kin: there([KIN.nervous, KIN.heavy]) };
  }

  /** The Chiendent of a desert and those of the bestiary, in the same groups and the same hordes. */
  private readonly mixes = new WeakMap<Cast, Cast>();
  private mix(tribe: Cast): Cast {
    const guests = this.casts.bestiary;
    if (!guests) return tribe;
    let mixed = this.mixes.get(tribe);
    if (!mixed) {
      const bands = [...tribe.bands], odds = [...tribe.odds ?? tribe.bands.map(() => 1)];
      guests.bands.forEach((band, k) => {
        const kin = tribe.bands.findIndex(([first]) => first.family === guests.kin?.[k]);
        if (kin >= 0) bands[kin] = braid(tribe.bands[kin], band);
        else { bands.push(band); odds.push(guests.odds?.[k] ?? 1); }
      });
      this.mixes.set(tribe, mixed = { plain: braid(tribe.plain, guests.plain), bands, odds });
    }
    return mixed;
  }

  /** Which of the six deserts this is. */
  climateAt(x: number, z: number): number { return this.terrain.generator.climateAt(x, z); }

  /**
   * The Chiendent of one desert of this world: a few genomes of each family, grown here, a little at a time. `budget`: ms
   * of an image it may take, less once the game runs.
   */
  private async grow(climate: number, budget?: number): Promise<Cast> {
    const seed = this.terrain.generator.seed, tribe = roster(seed, climate);
    const cast: Cast = { plain: [], bands: [[], [], []], odds: tribe.bands };
    try {
      for (const genome of tribe.genomes) {
        // The world was left meanwhile: no more is grown for it. Who asked sees that too, and lets go of these.
        if (seed !== this.terrain.generator.seed) return cast;
        const blueprint = await sliced(draft(genome), budget), breed = breedOf(blueprint);
        (genome.plan === 'wilted' ? cast.plain : cast.bands[BANDS[genome.plan] ?? 0]).push(breed);
        const poses = await sliced(bake(blueprint, blueprint.far), budget);
        this.herds.set(breed, new Herd(this.group, blueprint.far, poses, breed.fierce ? MAX_URUKS + 150 : MAX + 280));
      }
      if (!cast.plain.length) throw new Error('No creature could be grown');
    } catch (error) {
      this.forget(cast);
      throw error;
    }
    cast.odds = cast.odds!.filter((_, k) => cast.bands[k].length);
    cast.bands = cast.bands.filter(band => band.length);
    return cast;
  }

  /** Those of the desert `climate`, or nothing yet: they start growing, one desert at a time. */
  private tribe(climate: number): Cast | undefined {
    const known = this.tribes[climate];
    if (known || this.sprouting.has(climate) || this.barren.has(climate) || !this.casts.chiendent) return known;
    const seed = this.terrain.generator.seed;
    this.sprouting.add(climate);
    this.growth = this.growth.then(() => (seed === this.grownFor ? this.grow(climate, IN_GAME) : undefined)).then((cast) => {
      if (cast && seed === this.grownFor) this.tribes[climate] = cast; else if (cast) this.forget(cast);
    }, (error) => { console.warn(error); if (seed === this.grownFor) this.barren.add(climate); }).finally(() => this.sprouting.delete(climate));
    return undefined;
  }

  /**
   * Who walks here: those of the desert around the player, or of the desert `home` for a horde that was born elsewhere and
   * keeps its looks when it walks out of it. Nobody while they grow. The classic ones are the same everywhere.
   */
  private from(home = this.here): Cast | undefined {
    const { cast } = this;
    if (!cast || !this.rooted) return cast;
    const tribe = this.tribe(home);
    return tribe && this.kind === 'both' ? this.mix(tribe) : tribe;
  }

  /** Lets go of what was grown for a desert. */
  private forget(cast: Cast): void {
    for (const breed of [...cast.plain, ...cast.bands.flat()]) {
      this.herds.get(breed)?.dispose();
      this.herds.delete(breed);
      for (const actor of this.pools.get(breed) ?? []) actor.dispose();
      this.pools.delete(breed);
      if (breed.blueprint) discard(breed.blueprint);
    }
  }

  /** Another world, entered at `at`: its deserts have their own creatures, and those of the place of arrival grow first. */
  private uproot(at: { x: number; z: number }): void {
    this.clear();
    this.center.set(at.x, this.center.y, at.z);
    for (const cast of this.tribes) if (cast) this.forget(cast);
    this.tribes.length = 0;
    this.barren.clear();
    delete this.casts.chiendent;
    delete this.casts.both;
    this.grownFor = NaN;
    this.scout = 0;
    this.choose(this.kind, IN_GAME);
  }

  private async load(breed: Breed, capacity: number) {
    if (this.models.has(breed)) return;
    const model = await loadModel(breed.file);
    prepareLod(model);
    const clips = new Set(Object.values(breed.clips).map(clip => clipOf(model, clip)));
    this.crowds.set(breed, new Crowd(this.group, model, distant, capacity, [...clips]));
    this.masses.set(breed, new Mass(this.group, model, masses, breed === HAZMAT ? 520 : 140, [...clips]));
    this.models.set(breed, model);
  }

  private pool(breed: Breed): Walker[] {
    let pool = this.pools.get(breed);
    if (!pool) this.pools.set(breed, pool = []);
    return pool;
  }

  private recycle(actor: Walker) {
    actor.life = 0;
    actor.root.removeFromParent();
    // A few of each wait for their turn; a whole horde that came once is not kept for ever.
    const pool = this.pool(actor.breed);
    if (pool.length < SPARE) pool.push(actor); else actor.dispose();
  }

  private removeBody(i: number) {
    const [{ actor, doll }] = this.fallen.splice(i, 1);
    doll.dispose();
    this.recycle(actor);
  }

  clear() {
    this.rig?.clear();
    this.rig = undefined;
    while (this.fallen.length) this.removeBody(0);
    for (const w of this.walkers) this.recycle(w);
    this.walkers.length = 0;
    for (const crowd of this.crowds.values()) crowd.flush();
    for (const mass of this.masses.values()) mass.flush();
    for (const herd of this.herds.values()) herd.flush();
    this.spawnIn = 0;
    for (const family of FAMILIES) this.quiet[family] = 0;
    this.blood?.clear();
    this.audio.stopZombieSounds();
    this.washGarage();
  }

  wash() { this.blood?.wash(); }

  private free(at: THREE.Vector3) {
    if (this.terrain.blocked(at.x, at.z) || this.terrain.normal(at.x, at.z).y < 0.80 && this.terrain.deck(at.x, at.z, at.y) === undefined) return false;
    return !this.world.intersectionWithShape({ x: at.x, y: at.y + 0.98, z: at.z }, identity, obstacle,
      RAPIER.QueryFilterFlags.ONLY_FIXED);
  }

  private spawn(at: THREE.Vector3, breed: Breed = this.cast!.plain[0]) {
    const actor = this.pool(breed).pop() ?? (breed.blueprint
      ? new Sprout(breed, breed.blueprint, this.herds.get(breed), this.terrain)
      : new Puppet(breed, this.models.get(breed)!, this.crowds.get(breed)));
    actor.spawn(at);
    this.walkers.push(actor);
    this.group.add(actor.root);
    return actor;
  }

  /**
   * Which one answers a call: `uruk` is the band of the fierce ones, -1 for the common ones; `who` tells one of a horde from
   * the next, so that it keeps its looks when it stops being a picture.
   */
  private pick(uruk: number, who = Math.floor(Math.random() * 4096), cast: Cast | undefined): Breed | undefined {
    if (!cast) return undefined; // nobody yet: no default here, it would bring those of another desert
    const list = uruk >= 0 && cast.bands.length ? cast.bands[uruk % cast.bands.length] : cast.plain;
    return list[Math.abs(Math.floor(who)) % list.length];
  }

  /** For the events: one more of them somewhere, if there is room. `hunt`: s during which it comes for the vehicle. */
  summon(at: THREE.Vector3, { hunt = 0, goal = null, uruk = -1, yaw = 0, still = false, who, home }: { hunt?: number; goal?: { x: number; z: number } | null; uruk?: number; yaw?: number; still?: boolean; who?: number; home?: number } = {}): boolean {
    const breed = this.pick(uruk, who, this.from(home));
    if (!this.enabled || !breed || !this.free(at)) return false;
    const full = this.walkers.length >= MAX, crowded = breed.fierce && this.walkers.filter((w) => w.breed.fierce).length >= MAX_URUKS;
    if ((full || crowded) && !this.makeRoom(at, crowded)) return false;
    const actor = this.spawn(at, breed);
    actor.hunt = hunt;
    actor.goal = goal;
    actor.root.rotation.y = actor.yaw = yaw;
    actor.pause = still;
    return true;
  }
  /** The one farthest from the vehicle gives its place, if it is well beyond the newcomer. */
  private makeRoom(at: THREE.Vector3, uruks: boolean): boolean {
    let last = -1, most = Math.max(70, this.center.distanceTo(at) + 25);
    for (const [k, w] of this.walkers.entries()) {
      const d = this.center.distanceTo(w.at);
      if (d > most && w.hunt <= 0 && (!uruks || w.breed.fierce)) { most = d; last = k; }
    }
    if (last < 0) return false;
    this.recycle(this.walkers[last]);
    this.walkers.splice(last, 1);
    return true;
  }
  private readonly center = new V();
  /** Room left for `summon`. */
  get room(): number { return this.enabled && this.loaded ? MAX - this.walkers.length : 0; }

  /**
   * A figure of a horde far away: only a picture, asked again at each image. `mode` as for the walkers, `t`: s of its clip;
   * `who` and `pace` (m/s) as the horde knows them; `home`: the desert it comes from, when it is not the one it stands in.
   */
  figure(uruk: number, matrix: THREE.Matrix4, mode: Mode, t: number, who = 0, pace = 0, home?: number): void {
    const breed = this.enabled ? this.pick(uruk, who, this.from(home)) : undefined;
    if (!breed) return;
    // Out of the image, nothing of it is sent to the graphics card. Mirrors show what is behind: then all are kept.
    if (this.looked && !this.rear) {
      const e = matrix.elements;
      this.bounds.center.set(e[12], e[13] + 0.9, e[14]);
      this.bounds.radius = breed.height + 1;
      if (!this.view.intersectsSphere(this.bounds)) return;
    }
    if (!breed.blueprint) { this.masses.get(breed)?.stand(matrix, breed.clips[mode] ?? breed.clips.walk, t); return; }
    const herd = this.herds.get(breed)!, { stride, acts } = breed.blueprint.design;
    // A picture close enough to be looked at stands on its patch too, flat: there are too many to read the slope under each.
    // Those that live come after them in an image, and must find room.
    const e = matrix.elements, away = Math.hypot(e[12] - this.eye.x, e[13] - this.eye.y, e[14] - this.eye.z);
    if (this.patches && away < Patches.far && this.patches.used < 96) {
      const body = UNDER[breed.family] ?? 1.2;
      this.patches.add(e[12], e[13], e[14], Math.max(0.4, body * breed.wide), Math.max(0.4, body * breed.long), Math.atan2(e[8], e[10]), FLAT, away);
    }
    if (mode === 'walk' || mode === 'chase') {
      // `t` counts the seconds of the clips of those they replace: back to the metres covered, then to their own strides.
      const metres = t * (uruk >= 0 ? (mode === 'walk' ? RUN : CHARGE) : mode === 'walk' ? 1 / 1.8 : 0.65);
      const gait = mode === 'chase' || (pace || (uruk >= 0 ? 3 : 0.7)) > (breed.wander[1] + breed.chase[0]) / 2 ? 'chase' : 'walk';
      herd.put(matrix, gait, metres / stride[gait]);
    } else herd.put(matrix, breed.clips[mode] ? mode : 'idle', t / acts[breed.clips[mode] ? mode : 'idle']);
  }
  private readonly masses = new Map<Breed, Mass>();

  /** One band of the fierce ones, the families that do well here more often than the others. */
  private band({ bands, odds }: Cast): Breed[] {
    let draw = Math.random() * (odds?.reduce((sum, one) => sum + one, 0) ?? 0);
    if (odds) for (const [k, one] of odds.entries()) if ((draw -= one) < 0) return bands[k];
    return bands[Math.floor(Math.random() * bands.length)];
  }

  /** Whose turn it is, and how many may still come. Each family keeps its share of the population. */
  private next(cast: Cast): { breeds: Breed[]; room: number } {
    const { plain, bands } = cast;
    const fierce = this.walkers.filter(w => w.breed.fierce).length, common = this.walkers.length - fierce;
    const share = bands.length ? MAX_URUKS : 0;
    // The Uruk-hai mix in one band. The others go band by band, each with its own manners.
    return fierce / share < common / (MAX - share) && share - fierce >= 3
      ? { breeds: this.kind === 'classic' ? bands.flat() : this.band(cast), room: share - fierce }
      : { breeds: plain, room: MAX - share - common };
  }

  private populate(center: THREE.Vector3, heading: number) {
    const cast = this.from();
    if (!cast) return; // those of this desert are still growing
    const { breeds, room } = this.next(cast);
    if (room < 3) return;
    const first = !this.walkers.length;
    const [least, most] = breeds[0].pack, apart = Math.max(1.5, Math.max(...breeds.map(({ space }) => space)) * 1.3) ** 2, shift = Math.floor(Math.random() * breeds.length);
    const n = Math.min(room, THREE.MathUtils.randInt(least, most));
    const sites = this.terrain.generator.atlas;
    let best = -Infinity, anchor = new V();
    for (let i = 0; i < 16; i++) {
      const angle = heading + (i === 0 ? 0 : rand(-Math.PI, Math.PI));
      const d = first && i === 0 ? 72 : rand(67, 142);
      const x = center.x + Math.sin(angle) * d, z = center.z + Math.cos(angle) * d;
      const y = floorAt(this.terrain, x, z, center.y);
      const p = new V(x, y, z);
      if (this.walkers.some(w => w.at.distanceToSquared(p) < 18 ** 2) || !this.free(p)) continue;
      const s = this.terrain.surface(x, z, y);
      const score = (first && !i ? 10 : 0) + Math.max(s.asphalt, s.dirt) * 3 + (sites.nearby(x,z) ? 2 : 0) + Math.cos(angle - heading) + Math.random();
      if (score > best) { anchor = p; best = score; }
    }
    if (!Number.isFinite(best)) return;
    const group = [anchor];
    for (let i = 0; i < 24 && group.length < n; i++) {
      const x = anchor.x + rand(-5,5), z = anchor.z + rand(-5,5);
      const p = new V(x, floorAt(this.terrain, x, z, anchor.y), z);
      if (group.every(q => q.distanceToSquared(p) > apart) && this.free(p)) group.push(p);
    }
    if (group.length >= least) group.forEach((p, i) => this.spawn(p, breeds[(i + shift) % breeds.length]));
  }

  private rig?: ImpactRig;

  before(vehicle: Vehicle) {
    if (this.rig?.vehicle !== vehicle) {
      this.rig?.clear();
      this.rig = new ImpactRig(vehicle,this.world);
    }
    this.start.copy(vehicle.chassis.translation());
    let nearby = false;
    for (const { doll } of this.fallen) if (doll.before(this.start)) nearby = true;
    this.rig.before(nearby);
    this.startRotation.copy(vehicle.chassis.rotation()).invert();
  }

  step(vehicle: Vehicle, dirt: Dirt, dt: number, prey: Prey | null = null) {
    if (this.enabled && this.rooted && this.cast && this.grownFor !== this.terrain.generator.seed) this.uproot(Vehicle.ARRIVAL);
    if (!this.enabled || !this.blood || !this.cast) return;
    const center = new V().copy(vehicle.chassis.translation()), target = prey?.position ?? center;
    this.center.copy(target);
    const rot = new THREE.Quaternion().copy(vehicle.chassis.rotation());
    const inv = rot.clone().invert();
    const half = new V().copy(vehicle.collider.halfExtents()!);
    const offset = new V().copy(vehicle.collider.translationWrtParent()!);
    const v = new V().copy(vehicle.chassis.linvel());
    const speed = v.length();
    this.velocity.copy(v);
    const box = new V(), torso = new V();
    if (this.demo) this.showcase(target, prey?.heading ?? vehicle.drawnHeading);
    // Now and then: the desert a few seconds ahead grows its own before the vehicle gets there.
    if (this.rooted && (this.scout -= dt) <= 0) {
      this.scout = 1;
      this.tribe(this.climateAt(center.x + v.x * 8, center.z + v.z * 8));
    }
    if ((this.spawnIn -= dt) <= 0) {
      if (this.rooted) this.here = this.climateAt(target.x, target.z); // which desert this is
      this.populate(target, prey?.heading ?? vehicle.drawnHeading);
      this.spawnIn = 0.6;
    }
    for (const family of FAMILIES) this.quiet[family] -= dt;
    this.blood.step(dt, vehicle);
    for (let i = this.fallen.length - 1; i >= 0; i--) {
      const { doll } = this.fallen[i];
      doll.age += dt;
      const p = new V().copy(doll.position());
      if (doll.age >= 20 || p.distanceToSquared(target) > 92 ** 2) { this.removeBody(i); continue; }
      doll.contacts(dt,this.blood);
    }
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i], at = w.at;
      const distance = target.distanceTo(at);
      if (distance > 172) {
        this.walkers.splice(i, 1);
        this.recycle(w);
        continue;
      }
      w.cooldown -= dt;
      const { breed } = w, chasing = w.chase;
      const beside = at.clone().sub(target); // in the vehicle's frame, or in the one of the picture
      if (prey) beside.applyAxisAngle(UP, -prey.view); else beside.applyQuaternion(inv);
      w.hunt -= dt;
      if (prey?.hidden) w.doubt = chasing && distance < STUBBORN ? w.doubt - dt : 0;
      else w.doubt = DOUBT;
      w.chase = w.doubt > 0 && (distance < breed.sight + (chasing ? breed.grip : 0) || w.hunt > 0);
      if (breed.clips.roar && w.chase && !chasing && distance > 14 && Math.random() < (breed.roars ?? ROARS)) {
        w.perform('roar');
        if (breed.voices.roar && this.quiet[breed.family] <= 2) {
          this.audio.creature(breed.voices.roar, beside, 0.4);
          this.quiet[breed.family] = 2.4;
        }
      }
      if (w.chase && this.quiet[breed.family] <= 0 && distance < 23) {
        this.audio.creature(breed.voices.growl, beside);
        this.quiet[breed.family] = rand(2.2, 5);
      }
      if ((w.timer -= dt) <= 0) {
        w.timer = rand(1, 5);
        w.pause = Math.random() < 0.32;
        w.yaw = Math.random() * TAU;
        if (breed.flock && !w.goal && Math.random() < breed.flock) {
          // Towards the nearest of its own that has strayed: a group that wanders stays a group.
          let near = FLOCK.far ** 2, x = 0, z = 0;
          for (const other of this.walkers) {
            if (other === w || other.breed.family !== breed.family) continue;
            const far = at.distanceToSquared(other.at);
            if (far < near && far > FLOCK.close ** 2) { near = far; x = other.at.x - at.x; z = other.at.z - at.z; }
          }
          if (x || z) { w.yaw = Math.atan2(x, z) + rand(-0.4, 0.4); w.pause = false; }
        }
        if (w.goal) {
          // Going somewhere, more or less straight. Once there, it stays around.
          const x = w.goal.x - at.x, z = w.goal.z - at.z, far = Math.hypot(x, z);
          if (far > 7) { w.yaw = Math.atan2(x, z) + rand(-0.35, 0.35); w.pause = Math.random() < 0.08; }
          else w.pause = Math.random() < 0.75;
        }
      }
      w.detour -= dt;
      w.wait -= dt;
      if (w.chase && w.cooldown <= 0 && w.detour <= 0) {
        w.yaw = Math.atan2(target.x - at.x, target.z - at.z);
        // From the side while it is far, straight in once it is close.
        if (breed.flank) w.yaw += w.side * breed.flank * Math.min(1, Math.max(0, (distance - FLANK.near) / FLANK.span));
        w.pause = false;
      }
      if (w.busy(dt) || w.wait > 0) w.pause = true;
      if (prey) this.reach(w, prey, distance, beside, dt);
      else if (breed.clips.attack && distance < 8 && w.cooldown <= 0) {
        beside.sub(offset);
        const gap = Math.hypot(Math.max(0, Math.abs(beside.x) - half.x), Math.max(0, Math.abs(beside.z) - half.z));
        if (speed > STILL) {
          if (w.act === 'attack') w.act = undefined;
        } else if (gap < REACH + breed.strike - 1.7) {
          w.pause = true;
          if (!w.act && (w.restIn -= dt) <= 0) {
            w.perform('attack');
            w.restIn = rand(0.2, 1.1);
            if (breed.voices.attack && Math.random() < 0.6) this.audio.creature(breed.voices.attack, beside, 0.25);
          }
        }
      }
      const yaw = w.root.rotation.y;
      w.root.rotation.y += Math.atan2(Math.sin(w.yaw - yaw), Math.cos(w.yaw - yaw)) * (1 - Math.exp(-breed.agile * dt));
      const old = this.old.copy(at);
      if (w.flinch > 0) {
        w.flinch = Math.max(0, w.flinch - dt);
        const k = w.flinch / FLINCH.time, turned = w.root.rotation.y, lean = FLINCH.tilt * k * k;
        const x = at.x + w.push.x * FLINCH.back * k * dt, z = at.z + w.push.y * FLINCH.back * k * dt, y = floorAt(this.terrain, x, z, at.y);
        if (Math.abs(y - at.y) < 0.2 && !this.terrain.blocked(x, z)) at.set(x, y, z);
        w.root.rotation.x = lean * (w.push.x * Math.sin(turned) + w.push.y * Math.cos(turned));
        w.root.rotation.z = -lean * (w.push.x * Math.cos(turned) - w.push.y * Math.sin(turned));
      }
      if (!w.pause) {
        const d = w.pace * dt;
        at.x += Math.sin(w.root.rotation.y) * d;
        at.z += Math.cos(w.root.rotation.y) * d;
        at.y = floorAt(this.terrain, at.x, at.z, old.y);
        if (breed.slope && d > 1e-4) w.grade += (THREE.MathUtils.clamp((at.y - old.y) / d, -0.6, 0.6) - w.grade) * Math.min(1, 4 * dt);
        w.checkIn -= dt;
        const blocked = w.checkIn <= 0 && !this.free(at);
        if (w.checkIn <= 0) {
          w.checkIn = blocked ? 0 : Math.min(0.12, 0.3 / w.pace); // the faster, the more often
          if (!blocked) w.safe.copy(at);
        }
        if (Math.abs(at.y - old.y) > 0.26 || blocked) {
          at.copy(blocked ? w.safe : old);
          w.yaw += Math.PI * 0.7;
          w.timer = 1;
          if (breed.fierce) w.detour = rand(0.4, 0.8);
        }
      }
      // Space out the walkers as they converge on a stopped vehicle.
      if (w.chase && w.cooldown <= 0) {
        for (const other of this.walkers) {
          if (other !== w && at.distanceToSquared(other.at) < ((breed.space + other.breed.space) / 2) ** 2 && at.distanceToSquared(other.at) < old.distanceToSquared(other.at)) {
            at.copy(old);
            w.pause = true;
            if (breed.fierce) {
              // Surround the vehicle rather than queue behind the first ones. Turning aside takes a moment.
              if (w.detour <= 0) {
                if (Math.random() < 0.75) {
                  w.detour = rand(0.6, 1.2);
                  w.yaw = Math.atan2(target.x - at.x, target.z - at.z) + w.side * rand(1.2, 1.7);
                } else {
                  w.wait = rand(0.2, 0.7);
                  if (Math.random() < 0.3) w.side = -w.side;
                }
              }
            }
            break;
          }
        }
      }
      if ((prey ? center.distanceTo(at) : distance) > 8 + (breed.blueprint ? breed.long : 0) || w.cooldown > 0) continue;
      box.set(half.x + breed.girth, half.y + 1.52, half.z + breed.girth);
      torso.set(0, breed.torso, 0);
      const a = old.clone().add(torso).sub(this.start).applyQuaternion(this.startRotation).sub(offset);
      const b = at.clone().add(torso).sub(center).applyQuaternion(inv).sub(offset);
      const t = sweptHit(a, b, box);
      if (t === null) continue;
      // Its own arms and blades touch the bodywork: nothing to work out while it strikes at a vehicle that stands.
      if (w.act === 'attack' && speed < 0.5 && speed < breed.sturdy) continue;
      const contact = this.rig!.strike(w.root,old,this.start,this.startRotation);
      if (!contact) continue;
      if (speed < breed.sturdy) {
        w.act = undefined;
        w.yaw = w.root.rotation.y = Math.atan2(at.x - center.x, at.z - center.z);
        w.pause = false;
        w.cooldown = 0.7;
        continue;
      }
      const {local,point,normal} = contact;
      const strength = Math.min(1, speed / 30);
      dirt.splatter(local, ((vehicle.rider ? 0.78 : 1.4) + strength) * rand(0.46, 0.66), breed.sap);
      this.blood.burst(point, v.clone().addScaledVector(normal, speed * 0.33), strength, false, breed.sap);
      this.audio.creatureHit(breed.voices.cry, local, strength);
      // What is heavy is felt in the wheel: the vehicle gives it some of its speed.
      if (breed.heavy > 0.5 && breed.blueprint) vehicle.chassis.applyImpulse(v.clone().multiplyScalar(-Math.min(0.06 * vehicle.chassis.mass(), 0.45 * breed.heavy * breed.blueprint.design.mass)), true);
      this.fell(i, contact, v);
    }
  }

  /** Rigid bodies of those that lie around. */
  private pieces(): number {
    let n = 0;
    for (const { doll } of this.fallen) n += doll.bodies;
    return n;
  }

  /** Which of those that lie around goes first: the oldest that nobody sees, or the oldest. Never the one just fallen. */
  private oldest(): number {
    for (let i = 0; i < this.fallen.length - 1; i++) if (!this.fallen[i].actor.root.visible) return i;
    return 0;
  }

  /** Down for good, whatever did it: one body, one more on the counter. */
  private fell(i: number, contact: Strike, velocity: THREE.Vector3): void {
    const [w] = this.walkers.splice(i, 1);
    w.life = 0;
    // The oldest one that nobody sees, or the oldest.
    if (this.fallen.length >= MAX_BODIES) this.removeBody(this.oldest());
    if (!w.root.parent) this.group.add(w.root);
    const { blueprint, heavy, sap, bounce } = w.breed;
    const doll = blueprint ? new Carcass(this.world, w.root, blueprint.design, contact, velocity, { heavy, sap, bounce }) : new Ragdoll(this.world, w.root, contact, velocity);
    this.fallen.push({ actor: w, doll });
    // Their pieces count as well: a dozen of the large ones are many more rigid bodies than a dozen of the small.
    while (this.fallen.length > 1 && this.pieces() > MAX_PIECES) this.removeBody(this.oldest());
    this.count();
  }

  // --- For who aims at them. The walkers themselves stay here. --------------------------------------------------------

  /** Half its width as seen along a direction on the ground: a long body is wider from the side. */
  private across(w: Walker, x: number, z: number): number {
    const { wide, long } = w.breed, size = w.root.scale.x;
    if (long <= wide) return wide * size;
    const yaw = w.root.rotation.y, along = Math.min(1, Math.abs(x * Math.sin(yaw) + z * Math.cos(yaw)) / (Math.hypot(x, z) || 1));
    return (wide * along + long * Math.sqrt(1 - along * along)) * size;
  }

  private tell(w: Walker, from: THREE.Vector3, out: Foe): Foe {
    const { breed } = w, d = from.distanceTo(w.at), striking = w.blow > 0 || w.act === 'attack';
    out.id = w.life;
    out.at.copy(w.at);
    out.tall = breed.tall * w.root.scale.x;
    out.wide = this.across(w, w.at.x - from.x, w.at.z - from.z);
    out.hits = w.hits;
    out.uruk = breed.fierce;
    out.menace = striking && d < 4 ? 1 : (w.chase ? 0.3 : 0) + 0.55 * Math.max(0, 1 - d / (out.uruk ? 14 : 8));
    return out;
  }

  /** Fills `out` with those within `range` m of a point, and gives how many. The entries are reused. */
  around(from: THREE.Vector3, range: number, out: Foe[]): number {
    let n = 0;
    if (!this.enabled || !this.blood || !this.cast) return 0;
    for (const w of this.walkers) if (w.at.distanceToSquared(from) < range * range) this.tell(w, from, out[n++] ??= nobody());
    return n;
  }

  /** The one of that number, as it is now. False when it is down, gone, or already someone else. */
  find(id: number, from: THREE.Vector3, out: Foe): boolean {
    if (!id || !this.enabled) return false;
    for (const w of this.walkers) if (w.life === id) { this.tell(w, from, out); return true; }
    return false;
  }

  /** The first one on the way of a bullet: a capsule each. `direction` of length 1; `out.at` is told as above. */
  trace(from: THREE.Vector3, direction: THREE.Vector3, range: number, out: Foe): number {
    let best = Infinity, found: Walker | null = null;
    if (!this.enabled || !this.blood) return best;
    const flat = Math.hypot(direction.x, direction.z) || 1e-6;
    for (const w of this.walkers) {
      const x = w.at.x - from.x, z = w.at.z - from.z, wide = this.across(w, direction.x, direction.z), tall = w.breed.tall * w.root.scale.x;
      const along = (x * direction.x + z * direction.z) / flat, aside = Math.abs(x * direction.z - z * direction.x) / flat;
      if (along < 0 || aside > wide) continue;
      const t = Math.max(0, (along - Math.sqrt(wide * wide - aside * aside)) / flat), y = from.y + direction.y * t - w.at.y;
      if (t < best && t < range && y > -0.1 && y < tall + 0.05) { best = t; found = w; }
    }
    if (found) this.tell(found, from, out);
    return best;
  }

  /**
   * A bullet in the one of that number, at `point`, from `direction` (length 1). It has nothing to do with any vehicle.
   * `loud`: 0..1, how near it is heard; `last`: the end of a cylinder, a little harder.
   */
  shoot(id: number, point: THREE.Vector3, direction: THREE.Vector3, view: number, loud: number, last = false): 'down' | 'hurt' | null {
    const i = this.walkers.findIndex((w) => w.life === id);
    if (i < 0 || !id || !this.blood) return null;
    const w = this.walkers[i], { cry } = w.breed.voices, { sap } = w.breed, flat = Math.hypot(direction.x, direction.z) || 1;
    const beside = w.at.clone().sub(this.center).applyAxisAngle(UP, -view);
    w.hits--;
    if (w.hits > 0) {
      w.recoil(direction.x / flat, direction.z / flat);
      w.chase = true; // now it knows
      w.hunt = Math.max(w.hunt, 6);
      this.blood.burst(point, direction.clone().multiplyScalar(5), 0.05, true, sap);
      this.audio.creatureHit(cry, beside, 0.1, 0.55 * loud);
      return 'hurt';
    }
    if (!w.root.parent) { this.group.add(w.root); w.animate(0, 12); } // from afar its bones were not up to date
    const limbs = anatomy(w.root), speed = last ? BULLET.last : BULLET.speed;
    let index = 1, near = Infinity;
    for (const [k, { center }] of limbs.entries()) {
      const d = center.distanceToSquared(point);
      if (d < near) { near = d; index = k; }
    }
    const thrown = direction.clone().multiplyScalar(speed);
    thrown.y = Math.max(thrown.y, 0) + BULLET.lift;
    this.blood.burst(point, thrown, 0.16, false, sap);
    this.audio.creatureHit(cry, beside, 0.3, 0.8 * loud);
    w.root.rotation.x = 0;
    this.fell(i, { limbs, index, local: point.clone().sub(w.at), point: point.clone(), normal: direction.clone(), carry: new V(), wheel: false }, thrown);
    return 'down';
  }

  /** Someone on foot has no bodywork around him: they hit, he is thrown back. */
  private reach(w: Walker, prey: Prey, distance: number, beside: THREE.Vector3, dt: number): void {
    const { at, breed } = w, { position } = prey, x = position.x - at.x, z = position.z - at.z, flat = Math.max(0.01, Math.hypot(x, z));
    if (distance > 4 || w.cooldown > 0 || Math.abs(position.y - at.y) > 1.6) { w.blow = 0; return; }
    const touch = breed.blueprint ? TOUCH + breed.long - 0.3 : TOUCH; // a long body touches from further
    if (flat < touch && prey.state === 'ball') { // spines
      w.act = undefined;
      w.yaw = w.root.rotation.y = Math.atan2(-x, -z);
      w.pause = false;
      w.cooldown = 1.6;
      this.audio.creature(breed.voices.growl, beside);
      return;
    }
    if (!w.chase) return;
    if (w.blow > 0) {
      if ((w.blow -= dt) > 0 || flat > breed.strike) return;
      prey.shove((x / flat) * BLOW.push, BLOW.up, (z / flat) * BLOW.push);
      w.wait = rand(0.5, 1.1);
    } else if (breed.clips.attack) {
      if (flat > 0.8 * breed.strike) return;
      w.pause = true;
      if (w.act || (w.restIn -= dt) > 0) return;
      w.perform('attack');
      w.blow = breed.blow;
      w.restIn = rand(0.3, 1.2);
      if (breed.voices.attack && Math.random() < 0.6) this.audio.creature(breed.voices.attack, beside, 0.25);
    } else if (flat < touch) {
      prey.shove((x / flat) * SHOVE.push, SHOVE.up, (z / flat) * SHOVE.push);
      w.wait = rand(0.9, 1.6);
    }
  }

  /** The dark patch under one of them: it lies on the slope, read a few times a second and never all on the same image. */
  private shade(w: Walker, distance: number, dt: number): void {
    if ((w.riseIn -= dt) <= 0) {
      const { x, y, z } = w.at, e = 0.7, terrain = this.terrain;
      // The ground as it is drawn there: from afar that is all there is to read without computing the world again.
      const floor = (px: number, pz: number) => { const deck = terrain.deck(px, pz, y); return deck !== undefined && deck <= y + 0.55 ? deck : terrain.drawn(px, pz); };
      w.riseIn = (distance < 40 ? 0.25 : 0.7) * (1 + 0.6 * Math.random());
      w.rise.set(
        THREE.MathUtils.clamp((floor(x + e, z) - floor(x - e, z)) / (2 * e), -0.6, 0.6),
        THREE.MathUtils.clamp((floor(x, z + e) - floor(x, z - e)) / (2 * e), -0.6, 0.6),
      );
    }
    // Under the body, not under the whole span of long legs.
    const { breed } = w, body = UNDER[breed.family] ?? 1.2, size = w.root.scale.x;
    this.patches!.add(w.at.x, w.at.y, w.at.z, Math.max(0.4, body * (breed.wide ?? 0.36)) * size, Math.max(0.4, body * (breed.long ?? 0.36)) * size, w.root.rotation.y, w.rise, distance);
  }

  /**
   * Where the image is seen from. Asked before the hordes hand in their pictures, so that those out of it are left out;
   * `draw` asks by itself otherwise. `rear`: mirrors show what is behind the camera too.
   */
  look(camera: THREE.Camera, rear = false): void {
    camera.updateMatrixWorld();
    this.eye.copy(camera.position);
    this.view.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.rear = rear;
    this.looked = true;
  }

  draw(camera: THREE.Camera, dt: number) {
    if (!this.enabled || !this.blood || !this.cast) return;
    if (!this.looked) this.look(camera, this.rear);
    this.looked = false;
    const { ranked, velocity, start } = this, speed = Math.hypot(velocity.x, velocity.z);
    ranked.length = 0;
    for (const w of this.walkers) {
      this.bounds.center.copy(w.at).y += 0.9;
      this.bounds.radius = w.breed.height;
      const d = w.far = w.at.distanceTo(this.eye), seen = this.view.intersectsSphere(this.bounds);
      // Just out of the image, its shadow may still fall into it; and mirrors show those behind.
      let visible = seen;
      if (!seen && d < 26) {
        this.bounds.radius += SHADE;
        visible = (this.rear && d < 22) || this.view.intersectsSphere(this.bounds);
      }
      w.inSight = visible;
      if (visible && d < Patches.far) this.shade(w, d, dt);
      // Keep a live skeleton in striking range even with the chase camera zoomed out, and on the way of a fast vehicle:
      // at 300 km/h, what is 26 m ahead is hit a third of a second later.
      const dx = w.at.x - start.x, dz = w.at.z - start.z, apart = dx * dx + dz * dz, along = speed > 8 ? (dx * velocity.x + dz * velocity.z) / speed : 0;
      const due = speed > 8 && along > -2 && along < 12 + speed * 0.8 && apart - along * along < (3.5 + 0.05 * along) ** 2;
      w.near = apart < 14 ** 2;
      if (due || w.near || d < (w.root.parent ? 27 : 25)) {
        w.order = due ? along - 1e6 : seen ? d : d + 30;
        ranked.push(w);
      } else {
        if (w.root.parent) w.root.removeFromParent();
        w.tier = 2;
        if (visible) w.batch(dt);
      }
    }
    // Their turn: those the vehicle is about to hit, then the nearest of the image, then those just out of it. One that
    // had its bones keeps them a few turns longer than one that asks for them: at the limit, nobody flickers.
    ranked.sort(nearest);
    for (let turn = 0; turn < ranked.length; turn++) {
      const w = ranked[turn], full = turn < FULL || (w.tier === 0 && turn < FULL + 3);
      const live = full || turn < LIVE || (w.tier === 1 && turn < LIVE + 4);
      w.tier = full ? 0 : live ? 1 : 2;
      if (!live) {
        if (w.root.parent) w.root.removeFromParent();
        if (w.inSight) w.batch(dt);
        continue;
      }
      if (!w.root.parent) this.group.add(w.root);
      w.root.visible = w.inSight;
      if (w.inSight || w.near || w.order < 0) w.animate(dt, w.near ? Math.min(23, w.far) : w.far, !full);
    }
    for (const crowd of this.crowds.values()) crowd.flush();
    for (const mass of this.masses.values()) mass.flush();
    for (const herd of this.herds.values()) herd.flush();
    this.patches?.flush();
    for (const { doll, actor } of this.fallen) {
      this.bounds.center.copy(doll.position());
      this.bounds.radius = actor.breed.height;
      actor.root.visible = this.view.intersectsSphere(this.bounds);
      if (actor.root.visible) {
        actor.detail(this.bounds.center.distanceTo(camera.position));
        doll.pose();
      }
    }
    this.blood.draw(dt, camera.position);
  }
}
