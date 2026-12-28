import * as THREE from 'three';
import type { Objective } from '../adventure/objective';
import type { Kit as Hands } from '../adventure/kit';
import type { Talk } from '../adventure/talk';
import type { Belt, Winch } from '../adventure/tools';
import type { Renewal } from '../labs/contract';
import type { Stage } from '../labs/stage';
import type { Canton } from './index';
import { Prefab } from './cast';
import { ESTATES } from './estates';
import { Skyline } from './skyline';
import type { Mason } from './mason';
import { OUTSKIRTS, PLACES } from './plan';
import type { Poses } from './places';
import { TRAIN } from './places/stories';
import { STORIES } from '../stories';
import { SECRETS } from '../stories/bistro/secrets';
import { RUN, TOWER } from '../stories/train/plan';

/** What the player carries, for the places that need it. */
export interface Gear { belt: Belt; winch: Winch; talk?: Talk; objective?: Objective; /** All that Pete can do on foot. */ hands?: Hands }
/** What a place is built with. */
export interface Kit {
  stage: Stage; canton: Canton; mason: Mason; gear: Gear | null; site: Site; memory: Memory;
  /** The next image: between two pieces of work longer than 2 ms. */
  frame(): Promise<void>;
}
/** A place while the player is in it or close. */
export interface Near {
  readonly triangles?: number;
  update?(dt: number): void;
  show?(on: boolean): void;
  /** All that comes little by little, at once: after a jump. */
  settle?(): void;
  dispose(): void;
}
/**
 * One place of the canton. Three ways to show it, never two at once: its silhouette from as far as the haze lets it be
 * seen, a light model on the way there, and the place itself, which `load` builds without ever holding an image back.
 */
export interface Site {
  id: string; name: string;
  /** Its foot, on the ground. */
  at: THREE.Vector3;
  /** m, what belongs to it. */
  radius: number;
  heading: number;
  /** Names of DRAWINGS (places/index.ts): the light model of `silhouette`, then all of `body`, which is solid. */
  silhouette?: string;
  body?: string;
  /** A file of public/models/canton, in place of `silhouette`: a finished town seen from afar. */
  skyline?: string;
  /** m from its edge: where `body` replaces the silhouette, where `load` is called. It leaves a third further. */
  reach: { body: number; near: number; /** Where what was loaded is shown at last, when it needs a head start. */ show?: number };
  /** What only exists when one is close: people, doors, works, a whole town. It takes the place of `body`, or adds to it with `beside`. */
  load?(kit: Kit): Promise<Near>;
  beside?: boolean;
  poses?: Poses;
}

/** What a place remembers from one evening to the next. */
export class Memory {
  private static readonly KEY = 'jpl-canton';
  private static all: Record<string, Record<string, unknown>> | null = null;
  constructor(private readonly id: string) {}
  private static read(): Record<string, Record<string, unknown>> { if (!Memory.all) { try { Memory.all = JSON.parse(localStorage.getItem(Memory.KEY) ?? '{}') ?? {}; } catch { Memory.all = {}; } } return Memory.all!; }
  get<T>(key: string, missing: T): T { return (Memory.read()[this.id]?.[key] as T | undefined) ?? missing; }
  set(key: string, value: unknown): void { const all = Memory.read(); (all[this.id] ??= {})[key] = value; try { localStorage.setItem(Memory.KEY, JSON.stringify(all)); } catch { /* a full or closed store: it is only forgotten */ } }
  static forget(): void { Memory.all = {}; try { localStorage.removeItem(Memory.KEY); } catch { /* same */ } }
}

type Own = Pick<Site, 'silhouette' | 'body' | 'skyline' | 'load' | 'beside'> & { reach?: Partial<Site['reach']>; poses?: (canton: Canton) => Poses };
/** What each place of plan.ts is made of. A new place: a line there, a line here. */
const OWN: Record<string, Own> = {
  garage: { skyline: 'garage', reach: { near: 330, show: 170 }, load: (kit) => import('./towns').then(({ garage }) => garage(kit)) },
  'trois-gouttes': { silhouette: 'relay', reach: { near: 420 }, load: (kit) => import('./homes').then(({ threeDrops }) => threeDrops(kit)) },
  corolle: { skyline: 'corolle', reach: { near: 1300, show: 600 }, load: (kit) => import('./towns').then(({ corolle }) => corolle(kit)) },
  balcons: { skyline: 'balcons', reach: { near: 1000, show: 260 }, load: (kit) => import('./towns').then(({ balcons }) => balcons(kit)) },
  'port-a-sec': { skyline: 'port-a-sec', reach: { near: 1000, show: 300 }, load: (kit) => import('./towns').then(({ port }) => port(kit)) },
  'arrose-toi': { silhouette: 'village', body: 'village', reach: { body: 420 } },
  'pneu-creve': { silhouette: 'flat-tyre', body: 'flat-tyre' },
  'ombre-payante': { silhouette: 'shade', body: 'shade' },
  bistrot: { silhouette: 'bistro', body: 'bistro' },
  moulin: { silhouette: 'mill', body: 'mill' },
  'poste-engloutie': { silhouette: 'post', body: 'post' },
  train: { silhouette: 'train', body: 'train', poses: (canton) => alongRail(canton) },
};
/** The cars follow the rail: x and z in the frame of the site, whose heading the sites below do not turn. Once it has left (src/stories/train), they are `RUN.long` further on; the last pose is the one of the water tower, which stays. */
function alongRail({ country: { land } }: Canton): Poses {
  const place = PLACES.find(({ id }) => id === 'train')!, rail = land.roads.line('voie-du-midi'), all = Array.from({ length: Math.floor(rail.long / 4) }, (_, k) => k * 4), s0 = all.reduce((best, s) => { const gap = (k: number) => { const p = rail.at(k); return Math.hypot(p.x - place.x, p.z - place.z); }; return gap(s) < gap(best) ? s : best; }, 0);
  const gone = new Memory('train').get('gone', false) ? RUN.long : 0, tower = rail.beside(TOWER.s, TOWER.off);
  return [...Array.from({ length: TRAIN.cars }, (_, k) => { const p = rail.at(s0 + gone - (k - TRAIN.cars / 2) * TRAIN.long); return [p.x - place.x, p.y, p.z - place.z, p.heading]; }), [tower.x - place.x, tower.y, tower.z - place.z, tower.heading]];
}

interface Standing { site: Site; far: Prefab | Skyline | null; body: Prefab | null; near: Near | null; coming: Set<'far' | 'body' | 'near'>; gap: number; /** It could not be built: its light model stays. */ lost?: true; /** Nor could that one. */ blank?: true }

/** All the places at once: decides from the distance which form of each is drawn, and has it made in time. */
export class Sites {
  readonly group = new THREE.Group();
  readonly list: readonly Site[];
  private readonly standing = new Map<string, Standing>();
  /** One heavy arrival at a time. */
  private loading = 0;
  private readonly frames: (() => void)[] = [];

  constructor(private readonly canton: Canton, private readonly mason: Mason, private readonly paints: { wall: THREE.Material; plant: THREE.Material }, private readonly gear: Gear | null) {
    const { country: { land } } = canton;
    // The faubourg goes round the town: one site for each side of it, so that only the nearest one is drawn whole.
    const sides = new Map<number, number[]>();
    OUTSKIRTS.forEach(({ x, z }, k) => { const side = Math.round(Math.atan2(x, -z) / 0.7); sides.set(side, [...(sides.get(side) ?? []), k]); });
    const faubourg = [...sides.values()].map((lots, n): Site => {
      const poses = lots.map((k) => { const { x, z, turn } = OUTSKIRTS[k]; return [x, land.height(x, z), z, turn, k]; }), mean = (c: number) => poses.reduce((sum, p) => sum + p[c], 0) / poses.length, at = new THREE.Vector3(mean(0), 0, mean(2));
      for (const p of poses) { p[0] -= at.x; p[2] -= at.z; }
      return { id: `faubourg-${n}`, name: 'Le faubourg', at, radius: Math.max(...poses.map(([x, , z]) => Math.hypot(x, z))) + 20, heading: 0, silhouette: 'outskirts', body: 'outskirts', poses, reach: { body: 190, near: 0 } };
    });
    this.list = [...faubourg, ...PLACES.flatMap((plan) => {
      const story = STORIES[plan.id], drawn = OWN[plan.id], own: Own | undefined = story ? { ...drawn, load: story.load, beside: story.beside, reach: { ...drawn?.reach, ...story.reach } } : drawn;
      if (!own) return [];
      const flat = plan.id === 'train', estate = ESTATES.find((one) => one.id === plan.id), { x, z, radius, heading, id, name } = plan;
      return [{ id, name, radius, at: new THREE.Vector3(x, estate ? estate.y : flat ? 0 : id === 'trois-gouttes' ? land.court.at.y : land.height(x, z), z), heading: flat || plan.kind === 'town' ? 0 : heading, silhouette: own.silhouette, skyline: own.skyline, body: own.body, load: own.load, beside: own.beside, poses: own.poses?.(canton), reach: { body: own.reach?.body ?? 260, near: own.reach?.near ?? 200, show: own.reach?.show } }];
    }), ...SECRETS.map(({ id, name, road, s, radius, near, load }): Site => { const { x, y, z, heading } = land.roads.line(road).at(s); return { id, name, radius, at: new THREE.Vector3(x, y, z), heading, load, reach: { body: 0, near } }; })];
    for (const site of this.list) this.standing.set(site.id, { site, far: null, body: null, near: null, coming: new Set(), gap: Infinity });
    this.group.name = 'sites';
    canton.stage.scene.add(this.group);
  }

  get(id: string): Site | undefined { return this.standing.get(id)?.site; }
  /** What it is made of from afar has gone elsewhere: drawn again there when it is next needed. */
  repose(id: string): void {
    const one = this.standing.get(id), poses = OWN[id]?.poses?.(this.canton);
    if (!one || !poses) return;
    one.site.poses = poses;
    one.far?.dispose(); one.body?.dispose();
    one.far = one.body = null;
  }
  /** What is built of a place now, if one is close enough. */
  near(id: string): Near | null { return this.standing.get(id)?.near ?? null; }
  get triangles(): number { let sum = 0; for (const { far, body } of this.standing.values()) for (const one of [far, body]) if (one?.group.visible) sum += one.triangles; return sum; }
  /** Nothing is awaited where the eye is. */
  get whole(): boolean { return !this.loading; }

  /** Nothing is drawn before the player is somewhere: the first `settle` says so. */
  private awake = false;
  update(dt: number): void {
    if (!this.awake) return;
    for (const next of this.frames.splice(0)) next();
    const { stage } = this.canton, { focus } = stage, eye = stage.camera.position;
    let solid = true;
    for (const one of this.standing.values()) {
      const { site, coming } = one, { reach } = site, seen = Math.hypot(eye.x - site.at.x, eye.z - site.at.z) - site.radius, gap = one.gap = Math.min(seen, Math.hypot(focus.x - site.at.x, focus.z - site.at.z) - site.radius);
      const wanted = (what: 'body' | 'near', there: boolean) => gap < reach[what] * (there ? 1.35 : 1);
      if (site.skyline) { if (!one.far && !one.blank && !coming.has('far')) void this.raise(one, site.skyline); } else if (site.silhouette && !one.far && !coming.has('far')) this.make(one, 'far', site.silhouette, true);
      if (site.body) {
        if (gap < Sites.AHEAD && one.far) void this.mason.draw(site.body, false, site.poses);
        if (wanted('body', !!one.body) && !(one.near && !site.beside && gap < (reach.show ?? Infinity))) { if (!one.body && !coming.has('body')) this.make(one, 'body', site.body, false); } else if (one.body) { one.body.dispose(); one.body = null; }
      }
      if (site.load) {
        if (wanted('near', !!one.near)) { if (!one.near && !one.lost && !coming.has('near') && !this.loading) void this.load(one); } else if (one.near) { one.near.dispose(); one.near = null; }
      }
      const full = !!one.near && !site.beside && gap < (reach.show ?? Infinity);
      one.near?.show?.(full || !!site.beside);
      if (one.body) { one.body.group.visible = !full; if (solid) solid = one.body.touch(focus); }
      if (one.far) one.far.group.visible = !full && !one.body && seen < 9500;
      one.near?.update?.(dt);
    }
  }
  /** m from the place: far enough for a village to be drawn before a car at full speed is there. */
  private static readonly AHEAD = 1500;
  private make(one: Standing, form: 'far' | 'body', name: string, light: boolean): void {
    const { site, coming } = one;
    coming.add(form);
    void this.mason.draw(name, light, site.poses).then(async (cast) => {
      await this.frame();
      coming.delete(form);
      if (form === 'body' && one.gap > site.reach.body * 1.35) return;
      const prefab = new Prefab(cast, this.paints, site.at, site.heading, form === 'body');
      if (form === 'body') prefab.solidify(this.canton.stage.world);
      this.group.add(prefab.group);
      one[form] = prefab;
    });
  }
  private async raise(one: Standing, name: string): Promise<void> {
    const { site, coming } = one;
    coming.add('far');
    try { const far = await Skyline.fetch(name, this.paints.wall, site.at, site.heading); this.group.add(far.group); one.far = far; } catch (error) { one.blank = true; console.warn(String(error)); } finally { coming.delete('far'); }
  }
  private async load(one: Standing): Promise<void> {
    const { site, coming } = one;
    coming.add('near');
    this.loading++;
    try {
      const near = await site.load!({ stage: this.canton.stage, canton: this.canton, mason: this.mason, gear: this.gear, site, memory: new Memory(site.id), frame: () => this.frame() });
      if (one.gap > site.reach.near * 1.35) near.dispose(); else one.near = near;
    } catch (error) { one.lost = true; console.error(`Canton, ${site.name}`, error); } finally { coming.delete('near'); this.loading--; }
  }
  private frame(): Promise<void> { return new Promise((next) => this.frames.push(next)); }

  /** Whether all that should be seen from here is there. Called until it is, behind a dark screen. */
  settle(): boolean {
    this.awake = true;
    this.update(0);
    let whole = !this.loading;
    for (const { site, far, body, near, coming, gap, lost } of this.standing.values()) {
      // Drawn whole, it has no body: `update` takes it away. Waiting for it kept the screen dark until the last turn.
      if (coming.size || (site.silhouette && !site.skyline && !far) || (site.body && gap < site.reach.body && !body && !(near && !site.beside && gap < (site.reach.show ?? Infinity))) || (site.load && gap < site.reach.near && !near && !lost)) whole = false;
      body?.touch(this.canton.stage.focus, true);
      near?.settle?.();
    }
    return whole;
  }
  /** What is still awaited, for who asks why. */
  get missing(): string { return [...this.standing.values()].flatMap(({ site: { id }, coming }) => [...coming].map((what) => `${id} ${what}`)).join(', '); }
  /** For who shows a list, or a map. */
  state(id: string): Renewal { return new Memory(id).get<Renewal>('state', 0); }
  dispose(): void { for (const { far, body, near } of this.standing.values()) { far?.dispose(); body?.dispose(); near?.dispose(); } this.group.removeFromParent(); }
}
