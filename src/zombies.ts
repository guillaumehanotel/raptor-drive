import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { loadModel } from './loading';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GameAudio } from './audio';
import { render, ride } from './benchmark';
import type { Dirt } from './dirt';
import type { Terrain } from './terrain';
import type { Vehicle } from './vehicle';
import { Blood, floorAt } from './blood';
import { BREEDS, clipOf, HAZMAT, URUKS, type Breed, type Family, type Mode } from './breeds';
import { Crowd, Mass } from './crowd';
import { ImpactRig } from './impact';
import { anatomy, Ragdoll, type Strike } from './ragdoll';

const KEY = 'raptor-drive:zombies';
const KILLS_KEY = 'raptor-drive:kills';
const V = THREE.Vector3;
const MAX = 60;
const MAX_URUKS = 24; // of them
const MAX_BODIES = 12;
const REACH = 1.25;  // m between the bodywork and an Uruk who strikes at it
const STILL = 3;     // m/s, a vehicle faster than that is run after, not struck at
const ROARS = 0.5;   // share of a band that stops to roar before it charges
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
const BLOW = { at: 0.45, reach: 1.7, push: 5.4, up: 2.8 }; // s into the clip, m, m/s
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

class Walker {
  readonly root = new THREE.Group();
  readonly mixer: THREE.AnimationMixer;
  private readonly meshes: { mesh: THREE.SkinnedMesh; full: THREE.BufferGeometry; material: THREE.Material }[] = [];
  private readonly actions = new Map<Mode, THREE.AnimationAction>();
  action?: THREE.AnimationAction;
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
  /** Something done on the spot, until its clip ends. */
  act?: 'roar' | 'attack';
  private actLeft = 0;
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

  constructor(readonly breed: Breed, model: GLTF) {
    const skin = clone(model.scene);
    this.root.rotation.order = 'YXZ'; // it leans in its own axes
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

  spawn(at: THREE.Vector3) {
    this.mixer.stopAllAction();
    this.at.copy(at);
    this.safe.copy(at);
    this.act = undefined;
    this.hunt = this.blow = this.doubt = 0;
    this.goal = null;
    this.life = ++lives;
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
    this.action = this.actions.get(this.mode)!;
    this.action.reset().play();
    this.mixer.update(rand(0, 3));
  }

  private get mode(): Mode {
    return this.act ?? (this.pause ? 'idle' : this.chase ? 'chase' : 'walk');
  }

  /** m/s */
  get pace(): number {
    return this.cooldown > 0 ? 2.8 : this.chase ? this.charge : this.speed;
  }

  perform(act: 'roar' | 'attack') {
    this.act = act;
    const action = this.actions.get(act)!;
    this.actLeft = action.getClip().duration;
    action.time = 0;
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

  detail(distance: number) {
    for (const { mesh, full, material } of this.meshes) {
      mesh.castShadow = distance < 25;
      mesh.geometry = distance < 19 ? full : distant.get(full) ?? full;
      mesh.material = distance < 19 ? material : matte.get(material) ?? material;
    }
  }

  batch(crowd: Crowd, dt: number) {
    const { mode } = this, action = this.actions.get(mode)!;
    const rate = this.breed.clips[mode]!.rate(this.pace);
    action.time = (action.time + (dt + this.elapsed) * rate) % action.getClip().duration;
    this.elapsed = 0;
    crowd.add(this.root,action);
  }

  animate(dt: number, distance: number) {
    this.detail(distance);
    const { mode } = this, next = this.actions.get(mode)!;
    if (this.action !== next) {
      this.action?.fadeOut(0.18);
      this.action = next.reset().fadeIn(0.18).play();
      if (this.act) next.time = Math.max(0, next.getClip().duration - this.actLeft); // it may have started far away
    }
    next.timeScale = this.breed.clips[mode]!.rate(this.pace);
    this.elapsed += dt;
    if (distance < 24 || this.elapsed >= (distance > 65 ? 0.16 : 0.06)) {
      this.mixer.update(this.elapsed);
      this.elapsed = 0;
    }
  }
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
  private readonly pools = new Map<Breed, Walker[]>(BREEDS.map(breed => [breed, []]));
  private readonly fallen: { actor: Walker; doll: Ragdoll }[] = [];
  private readonly start = new V();
  private readonly startRotation = new THREE.Quaternion();
  private readonly models = new Map<Breed, GLTF>();
  private readonly crowds = new Map<Breed, Crowd>();
  private readonly old = new V();
  private readonly projection = new THREE.Matrix4();
  private loading = false;
  private blood?: Blood;
  private spawnIn = 0;
  /** Before the next voice of each family. */
  private readonly quiet: Record<Family, number> = { zombie: 0, uruk: 0 };
  private readonly view = new THREE.Frustum();
  private readonly bounds = new THREE.Sphere();
  enabled = false;
  /** Run over since the first game on this browser. */
  kills = 0;
  private saving = 0;
  private counted = false; // not in a benchmark
  /** Called when the model arrives, also when zombies are only switched on later. */
  onLoad?: () => void;
  /** Settles once the model is loaded, or has failed to load. */
  ready: Promise<void> = Promise.resolve();

  get loaded(): boolean { return this.models.has(HAZMAT); }

  /** A walker near and at mid distance, to prepare their materials before the first group appears. */
  samples(): THREE.Object3D {
    const root = new THREE.Group();
    for (const [breed, model] of this.models) {
      root.add(new Walker(breed, model).root);
      const far = new Walker(breed, model).root;
      far.traverse(o => { if (o instanceof THREE.SkinnedMesh) o.material = matte.get(o.material as THREE.Material) ?? o.material; });
      root.add(far);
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
    return benchmark ? new URLSearchParams(location.search).has('zombies') : localStorage.getItem(KEY) !== 'off';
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

  init(benchmark: boolean) {
    this.counted = !benchmark;
    if (!benchmark) {
      this.kills = Number.parseInt(localStorage.getItem(KILLS_KEY) ?? '', 10) || 0;
      window.addEventListener('pagehide', () => this.save());
    }
    const options = document.querySelectorAll<HTMLInputElement>('input[name="zombies"]');
    const on = Zombies.wanted(benchmark);
    for (const radio of Array.from(options)) {
      radio.checked = (radio.value === 'on') === on;
      radio.onchange = () => {
        if (!radio.checked) return;
        localStorage.setItem(KEY, radio.value);
        this.setEnabled(radio.value === 'on');
      };
    }
    this.setEnabled(on);
  }

  private setEnabled(on: boolean) {
    this.enabled = this.group.visible = on;
    if (!on) { this.clear(); return; }
    if (this.loaded || this.loading) return;
    this.loading = true;
    // Without their file, the Uruk-hai stay away and the zombies take their place.
    const bands = URUKS.map(breed => this.load(breed, MAX_URUKS).catch(error => console.error(breed.file, error)));
    this.ready = Promise.all([this.load(HAZMAT, MAX), ...bands]).then(() => {
      this.blood = new Blood(this.group, this.terrain);
    }).catch(error => {
      console.error('Hazmat', error);
      this.enabled = false;
      document.querySelector<HTMLInputElement>('input[name="zombies"][value="off"]')!.checked = true;
    }).finally(() => { this.loading = false; this.onLoad?.(); });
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

  private recycle(actor: Walker) {
    actor.life = 0;
    actor.root.removeFromParent();
    this.pools.get(actor.breed)!.push(actor);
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
    this.spawnIn = this.quiet.zombie = this.quiet.uruk = 0;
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

  private spawn(at: THREE.Vector3, breed = HAZMAT) {
    const actor = this.pools.get(breed)!.pop() ?? new Walker(breed, this.models.get(breed)!);
    actor.spawn(at);
    this.walkers.push(actor);
    this.group.add(actor.root);
    return actor;
  }

  /** For the events: one more of them somewhere, if there is room. `hunt`: s during which it comes for the vehicle. */
  summon(at: THREE.Vector3, { hunt = 0, goal = null, uruk = -1, yaw = 0, still = false }: { hunt?: number; goal?: { x: number; z: number } | null; uruk?: number; yaw?: number; still?: boolean } = {}): boolean {
    const band = URUKS.filter((breed) => this.models.has(breed)), breed = uruk >= 0 && band.length ? band[uruk % band.length] : HAZMAT;
    if (!this.enabled || !this.models.has(breed) || !this.free(at)) return false;
    const full = this.walkers.length >= MAX, crowded = breed !== HAZMAT && this.walkers.filter((w) => w.breed.family === 'uruk').length >= MAX_URUKS;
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
      if (d > most && w.hunt <= 0 && (!uruks || w.breed.family === 'uruk')) { most = d; last = k; }
    }
    if (last < 0) return false;
    this.recycle(this.walkers[last]);
    this.walkers.splice(last, 1);
    return true;
  }
  private readonly center = new V();
  /** Room left for `summon`. */
  get room(): number { return this.enabled && this.loaded ? MAX - this.walkers.length : 0; }

  /** A figure of a horde far away: only a picture, asked again at each image. `mode` as for the walkers, `t`: s of its clip. */
  figure(uruk: number, matrix: THREE.Matrix4, mode: Mode, t: number): void {
    const band = URUKS.filter((breed) => this.masses.has(breed)), breed = uruk >= 0 && band.length ? band[uruk % band.length] : HAZMAT;
    if (this.enabled) this.masses.get(breed)?.stand(matrix, breed.clips[mode] ?? breed.clips.walk, t);
  }
  private readonly masses = new Map<Breed, Mass>();

  /** Whose turn it is, and how many may still come. Each family keeps its share of the population. */
  private next(): { breeds: Breed[]; room: number } {
    const band = URUKS.filter(breed => this.models.has(breed));
    const uruks = this.walkers.filter(w => w.breed.family === 'uruk').length, zombies = this.walkers.length - uruks;
    const share = band.length ? MAX_URUKS : 0;
    return uruks / share < zombies / (MAX - share) && share - uruks >= 3
      ? { breeds: band, room: share - uruks }
      : { breeds: [HAZMAT], room: MAX - share - zombies };
  }

  private populate(center: THREE.Vector3, heading: number) {
    const { breeds, room } = this.next();
    if (room < 3) return;
    const first = !this.walkers.length;
    const n = Math.min(room, THREE.MathUtils.randInt(3, 7));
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
      if (group.every(q => q.distanceToSquared(p) > 2.25) && this.free(p)) group.push(p);
    }
    if (group.length >= 3) group.forEach((p, i) => this.spawn(p, breeds[i % breeds.length]));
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
    if (!this.enabled || !this.blood) return;
    const center = new V().copy(vehicle.chassis.translation()), target = prey?.position ?? center;
    this.center.copy(target);
    const rot = new THREE.Quaternion().copy(vehicle.chassis.rotation());
    const inv = rot.clone().invert();
    const half = new V().copy(vehicle.collider.halfExtents()!);
    const offset = new V().copy(vehicle.collider.translationWrtParent()!);
    const v = new V().copy(vehicle.chassis.linvel());
    const speed = v.length();
    const box = half.clone().add(new V(0.94, 1.52, 0.94));
    const torso = new V(0, 0.81, 0);
    if ((this.spawnIn -= dt) <= 0) {
      this.populate(target, prey?.heading ?? vehicle.drawnHeading);
      this.spawnIn = 0.6;
    }
    this.quiet.zombie -= dt;
    this.quiet.uruk -= dt;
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
      if (breed.clips.roar && w.chase && !chasing && distance > 14 && Math.random() < ROARS) {
        w.perform('roar');
        if (this.quiet.uruk <= 2) {
          this.audio.creature('uruk-roar', beside, 0.4);
          this.quiet.uruk = 2.4;
        }
      }
      if (w.chase && this.quiet[breed.family] <= 0 && distance < 23) {
        this.audio.creature(breed.family === 'uruk' ? 'uruk-growl' : 'groan', beside);
        this.quiet[breed.family] = rand(2.2, 5);
      }
      if ((w.timer -= dt) <= 0) {
        w.timer = rand(1, 5);
        w.pause = Math.random() < 0.32;
        w.yaw = Math.random() * TAU;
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
        w.pause = false;
      }
      if (w.busy(dt) || w.wait > 0) w.pause = true;
      if (prey) this.reach(w, prey, distance, beside, dt);
      else if (breed.clips.attack && distance < 8 && w.cooldown <= 0) {
        beside.sub(offset);
        const gap = Math.hypot(Math.max(0, Math.abs(beside.x) - half.x), Math.max(0, Math.abs(beside.z) - half.z));
        if (speed > STILL) {
          if (w.act === 'attack') w.act = undefined;
        } else if (gap < REACH) {
          w.pause = true;
          if (!w.act && (w.restIn -= dt) <= 0) {
            w.perform('attack');
            w.restIn = rand(0.2, 1.1);
            if (Math.random() < 0.6) this.audio.creature('uruk-attack', beside, 0.25);
          }
        }
      }
      const yaw = w.root.rotation.y;
      w.root.rotation.y += Math.atan2(Math.sin(w.yaw - yaw), Math.cos(w.yaw - yaw)) * (1 - Math.exp(-5 * dt));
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
          if (breed.family === 'uruk') w.detour = rand(0.4, 0.8);
        }
      }
      // Space out the walkers as they converge on a stopped vehicle.
      if (w.chase && w.cooldown <= 0) {
        for (const other of this.walkers) {
          if (other !== w && at.distanceToSquared(other.at) < ((breed.space + other.breed.space) / 2) ** 2 && at.distanceToSquared(other.at) < old.distanceToSquared(other.at)) {
            at.copy(old);
            w.pause = true;
            if (breed.family === 'uruk') {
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
      if ((prey ? center.distanceTo(at) : distance) > 8 || w.cooldown > 0) continue;
      const a = old.clone().add(torso).sub(this.start).applyQuaternion(this.startRotation).sub(offset);
      const b = at.clone().add(torso).sub(center).applyQuaternion(inv).sub(offset);
      const t = sweptHit(a, b, box);
      if (t === null) continue;
      const contact = this.rig!.strike(w.root,old,this.start,this.startRotation);
      if (!contact) continue;
      if (speed < 10 / 3.6) {
        if (w.act === 'attack' && speed < 0.5) continue; // its own arms and blades touch the bodywork
        w.act = undefined;
        w.yaw = w.root.rotation.y = Math.atan2(at.x - center.x, at.z - center.z);
        w.pause = false;
        w.cooldown = 0.7;
        continue;
      }
      const {local,point,normal} = contact;
      const strength = Math.min(1, speed / 30);
      dirt.splatter(local, ((vehicle.rider ? 0.78 : 1.4) + strength) * rand(0.46, 0.66));
      this.blood.burst(point,v.clone().addScaledVector(normal,speed*0.33),strength);
      this.audio.creatureHit(breed.family === 'uruk' ? 'uruk-pain' : 'pain', local, strength);
      this.fell(i, contact, v);
    }
  }

  /** Down for good, whatever did it: one body, one more on the counter. */
  private fell(i: number, contact: Strike, velocity: THREE.Vector3): void {
    const [w] = this.walkers.splice(i, 1);
    w.life = 0;
    // The oldest one that nobody sees, or the oldest.
    if (this.fallen.length >= MAX_BODIES) this.removeBody(Math.max(0, this.fallen.findIndex(({ actor }) => !actor.root.visible)));
    if (!w.root.parent) this.group.add(w.root);
    const doll = new Ragdoll(this.world, w.root, contact, velocity);
    this.fallen.push({ actor: w, doll });
    this.count();
  }

  // --- For who aims at them. The walkers themselves stay here. --------------------------------------------------------

  private tell(w: Walker, from: THREE.Vector3, out: Foe): Foe {
    const { breed } = w, d = from.distanceTo(w.at), striking = w.blow > 0 || w.act === 'attack';
    out.id = w.life;
    out.at.copy(w.at);
    out.tall = breed.tall;
    out.wide = breed.wide;
    out.hits = w.hits;
    out.uruk = breed.family === 'uruk';
    out.menace = striking && d < 4 ? 1 : (w.chase ? 0.3 : 0) + 0.55 * Math.max(0, 1 - d / (out.uruk ? 14 : 8));
    return out;
  }

  /** Fills `out` with those within `range` m of a point, and gives how many. The entries are reused. */
  around(from: THREE.Vector3, range: number, out: Foe[]): number {
    let n = 0;
    if (!this.enabled || !this.blood) return 0;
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
      const x = w.at.x - from.x, z = w.at.z - from.z, { wide, tall } = w.breed;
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
    const w = this.walkers[i], cry = w.breed.family === 'uruk' ? 'uruk-pain' : 'pain', flat = Math.hypot(direction.x, direction.z) || 1;
    const beside = w.at.clone().sub(this.center).applyAxisAngle(UP, -view);
    w.hits--;
    if (w.hits > 0) {
      w.recoil(direction.x / flat, direction.z / flat);
      w.chase = true; // now it knows
      w.hunt = Math.max(w.hunt, 6);
      this.blood.burst(point, direction.clone().multiplyScalar(5), 0.05, true);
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
    this.blood.burst(point, thrown, 0.16);
    this.audio.creatureHit(cry, beside, 0.3, 0.8 * loud);
    w.root.rotation.x = 0;
    this.fell(i, { limbs, index, local: point.clone().sub(w.at), point: point.clone(), normal: direction.clone(), carry: new V(), wheel: false }, thrown);
    return 'down';
  }

  /** Someone on foot has no bodywork around him: they hit, he is thrown back. */
  private reach(w: Walker, prey: Prey, distance: number, beside: THREE.Vector3, dt: number): void {
    const { at, breed } = w, { position } = prey, x = position.x - at.x, z = position.z - at.z, flat = Math.max(0.01, Math.hypot(x, z));
    if (distance > 4 || w.cooldown > 0 || Math.abs(position.y - at.y) > 1.6) { w.blow = 0; return; }
    if (flat < TOUCH && prey.state === 'ball') { // spines
      w.act = undefined;
      w.yaw = w.root.rotation.y = Math.atan2(-x, -z);
      w.pause = false;
      w.cooldown = 1.6;
      this.audio.creature(breed.family === 'uruk' ? 'uruk-growl' : 'groan', beside);
      return;
    }
    if (!w.chase) return;
    if (w.blow > 0) {
      if ((w.blow -= dt) > 0 || flat > BLOW.reach) return;
      prey.shove((x / flat) * BLOW.push, BLOW.up, (z / flat) * BLOW.push);
      w.wait = rand(0.5, 1.1);
    } else if (breed.clips.attack) {
      if (flat > 0.8 * BLOW.reach) return;
      w.pause = true;
      if (w.act || (w.restIn -= dt) > 0) return;
      w.perform('attack');
      w.blow = BLOW.at;
      w.restIn = rand(0.3, 1.2);
      if (Math.random() < 0.6) this.audio.creature('uruk-attack', beside, 0.25);
    } else if (flat < TOUCH) {
      prey.shove((x / flat) * SHOVE.push, SHOVE.up, (z / flat) * SHOVE.push);
      w.wait = rand(0.9, 1.6);
    }
  }

  draw(camera: THREE.Camera, dt: number) {
    if (!this.enabled || !this.blood) return;
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const w of this.walkers) {
      this.bounds.center.copy(w.at).y += 0.9;
      this.bounds.radius = w.breed.height;
      const d = w.at.distanceTo(camera.position);
      const visible = d < 22 || this.view.intersectsSphere(this.bounds);
      // Keep a live skeleton in striking range even with the chase camera zoomed out.
      const close = w.at.distanceToSquared(this.start) < 14 ** 2;
      if (d >= 26 && !close) {
        if (w.root.parent) w.root.removeFromParent();
        if (visible) w.batch(this.crowds.get(w.breed)!, dt);
      } else {
        if (!w.root.parent) this.group.add(w.root);
        w.root.visible = visible;
        if (visible || close) w.animate(dt, close ? Math.min(23,d) : d);
      }
    }
    for (const crowd of this.crowds.values()) crowd.flush();
    for (const mass of this.masses.values()) mass.flush();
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
