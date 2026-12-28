import * as THREE from 'three';
import { lampPower, Mood } from '../architecture/material';
import type { Talk } from '../adventure/talk';
import type { Objective } from '../adventure/objective';
import type { Kit as Hands } from '../adventure/kit';
import { hearOf } from '../atlas/data';
import { JOBS, save } from '../atlas/index';
import type { Kit, Near, Site } from '../canton/sites';
import type { Person } from '../folk/crowd';
import { Teller, Memory, onCue, PEOPLE, type Deed, type PersonId, type Place } from '../lore';
import type { Action } from '../labs/actions';
import type { Part } from '../labs/contract';
import type { Stage } from '../labs/stage';
import { Ensemble } from '../quarter/ensemble';
import { letters } from './letters';

/** All that was done, under the names of src/lore/types.ts. */
export const deeds = (): Set<string> => { const done = new Set(JOBS.filter(({ id }) => save.job(id) === 'done').map(({ id }) => id)); if (letters.given('letter-dede')) done.add('letter-to-dede'); return done; };

let words: { talk: Talk; memory: Memory } | null = null;
/** One memory of what was said for the whole game, whatever the place, and one voice: it speaks by itself, whoever asked for it first. */
export function memoryOf(talk: Talk, stage: Stage): Memory {
  if (words?.talk !== talk) { const memory = new Memory(new Teller(talk), 'jpl-heard'); words = { talk, memory }; stage.add({ update: (dt) => memory.teller.update(dt) }); }
  return words.memory;
}

/** What the player must be looking at, for a word to be said about it. */
export interface Sight { at: THREE.Vector3 | (() => THREE.Vector3); /** m. */ within: number; /** Rad on each side of the middle of the picture. */ cone?: number; /** s it must last. */ time?: number }

const to = new THREE.Vector3(), ahead = new THREE.Vector3();

/**
 * A situation of the canton: its place, its people, what is said there and what is kept of it. It lives in the frame of the
 * world; `spot` and `turn` go there from the frame of its site. Everything given to `keep`, `act` or `mind` is taken back by `dispose`.
 */
export class Tale extends Ensemble {
  readonly stage: Stage;
  readonly site: Site;
  readonly memory: Memory;
  readonly hands: Hands;
  readonly objective: Objective;
  private readonly asleep: (() => void)[] = [];
  private readonly sights = new Map<string, { sight: Sight; seen: number; run: () => void }>();
  private readonly passer: { at: THREE.Vector3; velocity: THREE.Vector3; driving: boolean };
  private readonly people = new Map<PersonId, Person>();

  constructor(protected readonly kit: Kit, readonly place: Place, readonly job: Deed, level?: (x: number, z: number, y: number) => number) {
    super(new Mood().set({ uGrime: 0.35, uSandy: 0.3, uMoss: 0.1, uGrow: 1, uLife: 1 }), kit.stage.world, level ?? ((x, z) => kit.canton.country.land.height(x, z)));
    const { gear } = kit;
    this.stage = kit.stage; this.site = kit.site;
    if (!gear?.talk || !gear.objective || !gear.hands) throw new Error('Une histoire a besoin de tout ce que Pete porte');
    this.hands = gear.hands; this.objective = gear.objective; this.memory = memoryOf(gear.talk, kit.stage);
    this.passer = { at: kit.stage.focus.clone(), velocity: new THREE.Vector3(), driving: false };
    kit.stage.scene.add(this.group);
  }

  // ---- Where
  /** From the frame of the site (x to its left, z out of its front, y over its foot) to the world. */
  spot(x: number, y: number, z: number): THREE.Vector3 { const { at, heading } = this.site, s = Math.sin(heading), c = Math.cos(heading); return new THREE.Vector3(at.x + x * c + z * s, at.y + y, at.z - x * s + z * c); }
  turn(heading: number): number { return this.site.heading + heading; }

  // ---- What is taken back at the end
  keep(undo: () => void): void { this.asleep.push(undo); }
  /** Something of its own that moves. */
  live(part: Part): void { this.stage.add(part); this.keep(() => { this.stage.remove(part); part.dispose?.(); }); }
  act(action: Action): Action { this.stage.actions.add(action); this.keep(() => this.stage.actions.remove(action)); return action; }

  // ---- What is said
  private get now() { return { hour: this.stage.daylight.hour, done: deeds(), state: this.state }; }
  /** 0 to 3, for the words that depend on it. */
  get state(): 0 | 1 | 2 | 3 { return this.done ? 3 : 0; }
  /** Somebody of src/lore/people.ts, in the frame of the site: `at` [x, z, y]. He answers when he is spoken to. */
  person(who: PersonId, life: { at: [number, number, number?]; face?: number; act?: Person['life']['stops'][number]['act']; holds?: Person['life']['stops'][number]['holds']; hours?: [number, number]; present?: () => boolean; size?: number }, speaks = true): Person {
    const { kind, name } = PEOPLE[who];
    if (!kind) throw new Error(`Personne n’a encore de corps : ${who}`);
    const { at: [x, z, y = 0], face = 0, act, holds, ...rest } = life, p = this.spot(x, y, z), one = this.crowd.add({ who: kind, ...rest, stops: [{ at: [p.x, p.z, p.y], face: this.turn(face), act, holds }] });
    this.people.set(who, one); this.folk.push(one);
    if (speaks) this.act({ at: one.at, reach: 2.4, weight: -0.4, label: `Parler à ${name}`, ready: () => !this.memory.teller.busy && (!life.present || life.present()), run: () => { this.memory.speak(this.place, who, this.now); } });
    // Whoever is waiting for one of the letters of the sunken post office. The dam hands its own over itself.
    if (this.place !== 'dam') this.act({ at: one.at, reach: 2.4, weight: 0.5, hold: 0.4, label: 'Donner la lettre', ready: () => !!letters.for(who) && act !== 'sleep' && !this.memory.teller.busy && (!life.present || life.present()), run: () => { const id = letters.for(who); if (id) { this.cue('gives-letter'); letters.give(id); } } });
    return one;
  }
  somebody(who: PersonId): Person | undefined { return this.people.get(who); }
  /** A moment of the story: whoever has something to say about it says it. False when nobody had. `place`: 'phone' for a call. */
  cue(name: string, place: Place = this.place): boolean {
    const word = onCue(place, name, { ...this.now, heard: this.memory.known });
    if (!word) return false;
    this.memory.tell(word);
    if (word.hint) hearOf(save, word.hint);
    return true;
  }
  /** `run` once the player has really looked at it, from near enough. Each name once per visit. */
  mind(name: string, sight: Sight, run: () => void = () => { this.cue(name); }): void { this.sights.set(name, { sight, seen: 0, run }); }

  // ---- What is kept
  get done(): boolean { return save.job(this.job) === 'done'; }
  take(): void { if (!save.job(this.job) || save.job(this.job) === 'offered') save.setJob(this.job, 'taken'); save.explore(this.site.id); }
  finish(): void { save.setJob(this.job, 'done'); save.accomplish(this.site.id); save.restore(this.site.id); }

  /** Called by the canton at each image. Whoever extends it calls it first. */
  update(dt: number): void {
    const { stage, passer, mood: { uniforms: { uClock, uPower } } } = this, { camera, focus, daylight } = stage;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = lampPower(daylight.hour, daylight.night);
    this.watch(camera);
    passer.velocity.copy(focus).sub(passer.at).divideScalar(Math.max(dt, 1e-3));
    passer.at.copy(focus);
    passer.driving = stage.mode === 'drive';
    this.crowd.update(dt, camera, daylight.hour, stage.mode === 'orbit' ? null : passer);
    if (stage.mode === 'orbit' || !this.sights.size) return;
    camera.getWorldDirection(ahead);
    for (const [name, one] of this.sights) {
      const { sight: { at, within, cone = 0.38, time = 0.5 } } = one, p = typeof at === 'function' ? at() : at, looked = p.distanceTo(focus) < within && to.copy(p).sub(camera.position).normalize().dot(ahead) > Math.cos(cone);
      one.seen = looked ? one.seen + dt : 0;
      if (one.seen < time || this.memory.teller.busy) continue;
      this.sights.delete(name);
      one.run();
    }
  }
  /** What the canton holds of it: to be returned by the STORY of the place. */
  near(): Near { const own = this; return { get triangles() { return own.triangles; }, update: (dt) => own.update(dt), show: (on) => { own.group.visible = on; }, settle: () => own.watch(own.stage.camera), dispose: () => own.dispose() }; }
  override dispose(): void {
    for (const undo of this.asleep.splice(0).reverse()) undo();
    this.sights.clear();
    super.dispose();
  }
}
