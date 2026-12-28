import * as THREE from 'three';
import { Atlas, Guide, hearOf, JOBS, save, Scout } from '../../atlas/index';
import type { Objective } from '../../adventure/objective';
import type { Talk } from '../../adventure/talk';
import type { Canton } from '../../canton';
import { PLACES } from '../../canton/plan';
import { Memory as Kept, type Gear, type Near } from '../../canton/sites';
import type { Person } from '../../folk/crowd';
import type { Home } from '../../home/home';
import type { Action } from '../../labs/actions';
import type { Part } from '../../labs/contract';
import type { Stage } from '../../labs/stage';
import { onCue, WORDS, type Memory, type PersonId, type Place } from '../../lore';
import type { Ensemble } from '../../quarter/ensemble';
import type { Relay } from '../../relay';
import { smoothstep } from '../../noise';
import { isMapKey } from '../../world-map';
import { letters } from '../letters';
import { deeds, memoryOf } from '../tale';
import { Curtain } from './dede';
import { Gaze } from './gaze';
import { Jar } from './jar';
import { Phone } from './phone';
import { FLOWER, ROAD, SIGHTS, STARTS, STEPS, STOPS, type Step, type Stop } from './plan';
import { Scope } from './scope';
import { type Prop, Props } from './set';
import { Staging } from './staging';

const RELAY = 'jpl-canton-relay';
/** s without anything done at the relay before somebody says what is left to do. */
const LOST = 50;
/** s of ringing before the telephone is shown. */
const DEAF = 16;
/** s it takes the relay to come alive around him, and the first bread to be out. */
const WAKES = 11;
/** Rate of the hour: he leaves in the middle of the afternoon, and the water comes back with the evening. */
const PACE = 0.4;
/** The bread is brought round at nightfall, by lit windows, and not in the dark: the hour waits there for the last loaf. */
const DUSK = 19.3;
/** Left before the evening had come: it catches up. */
const HURRY = 14;
/** s of wheels that turn for nothing before somebody helps. */
const MIRED = 3;
/** m: the yard of the garage is behind; the relay is all around. */
const YARD = 46, COURT = 78;
/** The crate of bread in the bed of the pickup, and the loaves in it: in the frame of its body. */
const BED = new THREE.Vector3(0, 1.02, -1.55), ROWS = [-0.3, 0, 0.3];
/** What Pete holds, from the middle of his hands. */
const LOW = 0.26;
const UP = new THREE.Vector3(0, 1, 0);
/** Who rings or speaks once the bread is delivered: the slip of client number one first. s at the wheel. */
const CALLERS: readonly (readonly [Place, PersonId])[] = [['phone', 'mireille'], ['radio', 'vera'], ['phone', 'dede']], FIRST_CALL = 20, BETWEEN = 75;

/** Long straight lines: a voice now and then, on the way there, and each one only once. m along the road, from the booth. */
const ALONG: readonly (readonly [from: number, to: number, id: string])[] = [[-2300, -1500, 'radio.vera.gerard'], [-1050, -350, 'radio.vera.salt'], [1300, 2050, 'phone.dede.where']];

type Batch = 'none' | 'sill' | 'arms' | 'truck';
interface Start { step: Step; mode: 'walk' | 'drive'; x: number; z: number; heading: number; hour: number }

/** The first delivery: from a telephone that rings to the bread one brings round. It lives in the canton and holds nobody: every step can be left, and taken again. */
export class First implements Part {
  static readonly kept = new Kept('first');
  /** Where one is in it. */
  phase: Step = 'call';
  readonly jar: Jar;
  phone: Phone | null = null;
  scope!: Scope;
  curtain: Curtain | null = null;
  readonly atlas: Atlas;
  readonly staging: Staging;
  batch: Batch = 'none';
  /** The bread in his arms. */
  loaf = false;
  private readonly memory: Memory;
  private readonly gaze: Gaze;
  private home: Home | null = null;
  private relay: Relay | null = null;
  private readonly spare = new THREE.Vector3();
  private readonly other = new THREE.Vector3();
  private readonly actions: Action[] = [];
  private slow = 0;
  private quiet = 0;
  private idle = 0;
  private work = '';
  /** s since the relay lives again. */
  private woken = 0;
  private coughs = -1;
  /** Seen from the seat until he is out of the workshop. */
  private seated = false;
  private wasOut = true;
  /** s since he sat beside a jar, and looked at it; below 0 once that is done. */
  private beside = -1;
  private giving: { stop: Stop; left: number } | null = null;
  /** m along the road. */
  private boothAt = 0;
  private boothRings = 0;
  private boothWait = 0;
  private viewed = false;

  /** Which step one is at, and where that puts him. Read before the canton is opened. */
  static begin(asked: string | null, canton: { at(id: string): { x: number; z: number; heading: number }; road(near: { x: number; z: number }): { x: number; z: number; heading: number } }): Start {
    const { kept } = First, wanted = STEPS.find((one) => one === asked), step = wanted ?? kept.get<Step>('step', 'call'), garage = canton.at('garage');
    if (wanted) First.prepare(wanted);
    const front = { x: garage.x + Math.sin(garage.heading) * 15, z: garage.z + Math.cos(garage.heading) * 15, heading: garage.heading };
    const hour = wanted ? { call: 15.3, road: 15.5, relay: 16.6, after: 18.6, round: 18.8, free: 9 }[step] : kept.get('hour', 15.3);
    if (step === 'call') return { step, mode: 'walk', ...front, hour };
    const was = wanted ? null : kept.get<[number, number, number] | null>('truck', null);
    if (was) return { step, mode: 'drive', x: was[0], z: was[1], heading: was[2], hour };
    if (step === 'road') return { step, mode: 'drive', ...front, hour };
    return { step, mode: 'drive', ...canton.road(step === 'relay' ? STARTS.relay : STARTS.after), hour };
  }
  /** As if all that comes before `step` had been done, and nothing after. */
  private static prepare(step: Step): void {
    const { kept } = First, rank = STEPS.indexOf(step), done = rank >= STEPS.indexOf('after');
    for (const [key, value] of Object.entries({ step, truck: null, given: [], batch: done ? (step === 'after' ? 'sill' : 'truck') : 'none', met: false })) kept.set(key, value);
    new Kept('garage').set('state', done ? 1 : 0);
    new Kept('trois-gouttes').set('state', done ? 3 : 0);
    const work = done ? { tank: true, tankAt: null, roots: 0, valve: true, part: 2, water: true, jar: 2 } : null;
    if (work) localStorage.setItem(RELAY, JSON.stringify(work)); else localStorage.removeItem(RELAY);
    save.setJob('first-delivery', done ? 'done' : step === 'call' ? 'offered' : 'taken');
  }

  private constructor(private readonly stage: Stage, private readonly canton: Canton, private readonly objective: Objective, talk: Talk, private readonly props: Props, jar: Jar, private readonly things: { crate: Prop; loaves: Prop[]; held: Prop; booth: Prop; bell: Prop }) {
    this.memory = memoryOf(talk, stage);
    this.jar = jar;
    this.gaze = new Gaze(stage, () => !this.memory.teller.busy);
    this.staging = new Staging(stage, canton.sites.get('trois-gouttes')!);
    this.atlas = new Atlas({ pose: () => ({ x: stage.focus.x, z: stage.focus.z, heading: stage.hero.out ? stage.hero.heading : stage.vehicle.drawnHeading }), onToggle: (open) => { stage.paused = open; }, sound: stage.sound }, save);
  }

  static async open(stage: Stage, canton: Canton, gear: Gear, { step }: Start, fresh: boolean): Promise<First> {
    if (!gear.talk || !gear.objective) throw new Error('La première livraison a besoin de la voix et de l’objectif');
    const { talk, objective } = gear, props = new Props(stage), memory = memoryOf(talk, stage), rise = SIGHTS.view, road = canton.country.land.roads.line(ROAD);
    const [jar, crate, held, booth, bell, view, ...loaves] = await Promise.all([
      Jar.load(stage, props, (text) => { if (memory.teller.busy) return false; talk.say('Jean-Pierre', text); return true; }),
      props.load('batch', { parent: stage.vehicle.shell }), props.load('loaf'), props.load('booth', { far: true }), props.load('handset'), props.load('view', { far: true }), ...ROWS.map(() => props.load('loaf')),
    ]);
    const own = new First(stage, canton, objective, talk, props, jar, { crate, loaves, held, booth, bell });
    // What stands beside the road, on the ground as it is there.
    const { land } = canton.country, set = (prop: Prop, { x, z }: { x: number; z: number }, turn: number) => prop.put(x, land.height(x, z) - 0.02, z, turn);
    const b = SIGHTS.booth, bs = land.roads.nearest(b.x, b.z).s, beside = road.beside(bs, b.off), way = road.at(bs);
    set(booth, beside, Math.atan2(way.x - beside.x, way.z - beside.z));
    const v = road.beside(land.roads.nearest(rise.x, rise.z).s, rise.off);
    set(view, v, Math.atan2(FLOWER.x - v.x, FLOWER.z - v.z) + Math.PI);
    props.solidify(booth, view);
    own.boothAt = bs;
    own.scope = new Scope(stage, view, (x, z) => land.height(x, z));
    const site = canton.sites.get('pneu-creve');
    if (site) own.curtain = await Curtain.load(stage, props, site);
    // The letter the sunken post office kept for him: laid before the curtain, a hand comes for it.
    const { curtain } = own;
    if (curtain) stage.actions.add({ at: curtain.at, reach: 1.7, weight: 0.6, hold: 0.4, label: 'Poser la lettre', ready: () => !curtain.busy && !curtain.waits && letters.taken('letter-dede') && !letters.given('letter-dede'), run: () => { letters.give('letter-dede'); curtain.take(() => {}); } });
    if (fresh) for (const place of ['phone', 'three-drops', 'radio'] as Place[]) memory.forget(place);
    own.batch = First.kept.get<Batch>('batch', 'none');
    if (own.batch === 'arms') own.batch = 'truck';
    own.plan();
    own.phase = step;
    stage.add(own);
    stage.clock = PACE;
    new Guide(stage, save);
    new Scout(stage, (x, z) => land.relief(x, z), save, PLACES);
    void own.atlas.prepare();
    addEventListener('keydown', (e) => { if (isMapKey(e) && !e.repeat && !own.atlas.isOpen && !own.scope.open) void own.atlas.open(); });
    return own;
  }

  /** Once the canton is there: everybody at their place. */
  wake(): void {
    const { stage, phase: step } = this;
    this.find();
    if (step === 'call' && this.home) {
      const { at, heading } = this.home.spots.seat;
      this.home.park(stage.vehicle, true); // he went to bed with the door open and the bonnet to the road
      stage.putPete(at.x, at.z, heading, at.y);
    }
    this.jar.hush();
    this.enter(step);
  }

  // --- Where one is ------------------------------------------------------------------------------------------------

  private enter(step: Step): void {
    const { kept } = First, { objective, gaze, stage } = this;
    this.phase = step;
    kept.set('step', step);
    gaze.clear();
    this.idle = 0;
    if (step === 'call') { save.setJob('first-delivery', 'offered'); this.phone?.ring(true); objective.set('Décrocher'); }
    if (step === 'road') {
      save.setJob('first-delivery', 'taken');
      save.discover('trois-gouttes');
      save.follow('trois-gouttes');
      objective.set('Suivre les poteaux jusqu’aux Trois-Gouttes');
      gaze.add('poles', { at: () => this.pole(), within: 130, cone: 0.42, time: 0.7, on: () => !stage.hero.out && this.fromGarage > YARD }, () => this.cue('road_directions'));
    }
    if (step === 'relay') { save.follow(null); this.guide(false); }
    if (step === 'after') {
      save.setJob('first-delivery', 'done'); save.accomplish('trois-gouttes'); save.restore('trois-gouttes');
      save.follow(null);
      new Kept('garage').set('state', 1);
      if (this.batch === 'none') this.bake('sill');
      this.goals();
    }
    if (step === 'round') { save.follow(null); this.goals(); }
    if (step === 'free') { objective.set(''); this.bake('none'); }
  }
  private get fromGarage(): number { const { focus } = this.stage, at = this.canton.sites.get('garage')!.at; return Math.hypot(focus.x - at.x, focus.z - at.z); }

  /** The next pole of the line that is before him. */
  private pole(): THREE.Vector3 | null {
    const { stage: { focus, vehicle }, canton: { country: { land } } } = this, road = land.roads.line(ROAD), near = land.roads.nearest(focus.x, focus.z);
    if (near.road !== road || Math.hypot(near.x - focus.x, near.z - focus.z) > 40) return null;
    const down = Math.cos(vehicle.drawnHeading - near.heading) > 0 ? 1 : -1, p = road.beside(near.s + 45 * down, -19);
    return this.spare.set(p.x, land.height(p.x, p.z) + 4, p.z);
  }

  /** Says a line of the lore, if it has not been said. */
  private cue(name: string, place: Place = 'phone', stays = false): boolean {
    const { memory, stage } = this, word = onCue(place, name, { hour: stage.daylight.hour, state: this.relay?.state, done: deeds(), heard: memory.known });
    if (!word) return false;
    memory.tell(word, stays);
    if (word.hint) hearOf(save, word.hint);
    this.quiet = 0;
    return true;
  }
  private get talking(): boolean { return this.memory.teller.busy; }
  private get given(): Stop['id'][] { return First.kept.get<Stop['id'][]>('given', []); }
  private get pending(): Stop[] { const { given } = this; return STOPS.filter(({ id }) => !given.includes(id)); }

  /** What was built since, or taken down. */
  private find(): void {
    const { canton: { sites }, stage, props } = this, garage = sites.near('garage') as (Near & { home: Home }) | null, relay = (sites.near('trois-gouttes') as (Near & { relay: Relay }) | null)?.relay ?? null;
    if (garage && !this.home) {
      this.home = garage.home;
      props.roof = garage.home.mood;
      void Phone.load(stage, props, garage.home, () => !this.talking).then((phone) => { this.phone = phone; phone.onAnswer = () => this.answer(); if (this.phase === 'call' || this.owed) phone.ring(true); });
      void props.load('socks').then((socks) => { garage.home.lay(socks.group, [0, 0, 0]); socks.group.visible = STEPS.indexOf(this.phase) < STEPS.indexOf('after'); this.socks = socks; });
    }
    if (relay !== this.relay) { this.relay = relay; if (relay) relay.onMoment = (what) => this.staging.play(what); if (relay && this.phase === 'relay') this.guide(false); }
  }
  private socks: Prop | null = null;
  /** All the bread has gone; somebody has still to hear of it. */
  private get owed(): boolean { return this.phase === 'round' && !this.pending.length; }

  // --- The garage --------------------------------------------------------------------------------------------------

  private answer(): void {
    if (this.owed) { this.finish(); return; }
    this.cue('garage_call', 'phone', true);
    this.cue('garage_parcel', 'phone', true);
    this.objective.set('Prendre le volant', this.stage.vehicle.body.position);
  }
  private garage(dt: number): void {
    const { stage: { hero, vehicle }, phone, fromGarage } = this;
    // The sound is enough, unless there is none: then it is shown.
    if (hero.out) { if (phone?.ringing && (this.idle += dt) > DEAF) this.objective.set('Décrocher', phone.at); return; }
    // Nobody lifted it: it rings where he is.
    if (phone?.ringing && fromGarage > 24) { phone.ring(false); this.cue('garage_call', 'phone', true); this.cue('garage_parcel', 'phone', true); }
    if (!phone?.ringing) this.cue('garage_care', 'phone', true);
    if (fromGarage > YARD || (Math.abs(vehicle.speed) > 1 && fromGarage > 26)) this.enter('road');
  }
  /** The first start of the day: it says no three times, and goes. Nothing is taken from the wheel meanwhile. */
  private cough(dt: number): void {
    const { stage: { vehicle, sound, spray } } = this, before = this.coughs;
    if (before < 0) return;
    this.coughs += dt;
    for (const [beat, force] of [[0.15, 0.7], [0.75, 0.5], [1.15, 1]] as const) if (before < beat && this.coughs >= beat) {
      const back = this.spare.set(-0.45, 0.45, vehicle.extent.min.z).applyQuaternion(vehicle.body.quaternion).add(vehicle.body.position);
      sound.play(force === 1 ? 'bang' : 'thud', back, 0.5 + 0.3 * force, 22, 0.6 + 0.3 * force);
      for (let k = 0; k < 5; k++) spray.puff(back, this.other.set((k - 2) * 0.35, 0.5 + 0.2 * k, 0.3), SOOT, 0.3 + 0.1 * k, 1.6, 1.1, 0.55 * force, -0.1);
      vehicle.chassis.applyTorqueImpulse({ x: 0, y: 0, z: vehicle.chassis.mass() * 0.35 * force * (beat < 1 ? 1 : -1) }, true);
    }
    if (this.coughs > 2) this.coughs = -1;
  }

  /** His first look is for who sits beside him; then for the desert in the door. Whoever wants to leave looks ahead at once. */
  private notice(dt: number): void {
    const { stage: { follow, controls: { drive } } } = this;
    if (this.beside < 0) return;
    this.beside += drive.throttle || drive.reverse ? 5 * dt : dt;
    const t = this.beside, k = this.seated ? smoothstep(0.25, 0.85, t) * smoothstep(2.9, 2.1, t) : 0;
    follow.drawn.yaw = -1.8 * k; follow.drawn.pitch = -0.27 * k;
    if (t > 2.9 || !this.seated) this.beside = -1;
  }

  // --- The road ----------------------------------------------------------------------------------------------------

  private road(dt: number): void {
    const { stage: { vehicle, hero, focus, sound }, things: { booth, bell }, objective, canton: { country: { land }, sites } } = this;
    const relay = sites.get('trois-gouttes')!.at, away = Math.hypot(focus.x - relay.x, focus.z - relay.z);
    if (away < COURT) { this.enter('relay'); return; }
    const near = land.roads.nearest(focus.x, focus.z), lost = Math.hypot(near.x - focus.x, near.z - focus.z) > 140;
    objective.set('Suivre les poteaux jusqu’aux Trois-Gouttes', away < 900 || lost || hero.out ? this.mark.copy(relay).setY(relay.y + 5) : null);
    // Whoever stops by the booth is called there.
    const beside = focus.distanceTo(booth.group.position);
    if (hero.out && beside < 32 && this.boothRings === 0 && !this.memory.known.includes('phone.dede.road_batteries')) this.boothRings = 1;
    if (this.boothRings === 1) { if (beside > 90) this.boothRings = 0; else if ((this.boothWait -= dt) < 0) { this.boothWait = 3.4; sound.play('phoneBell', bell.group.position, 1, 24, 0.86); } }
    // Nothing to see, nothing said for a while, a straight line: he calls for batteries.
    const past = near.road === land.roads.line(ROAD) && near.s > this.boothAt + 420;
    if (!hero.out && past && this.quiet > 9 && Math.abs(vehicle.speed) > 12 && Math.abs(vehicle.chassis.angvel().y) < 0.12) this.cue('road_batteries');
    if (hero.out || near.road !== land.roads.line(ROAD) || this.quiet < 9 || Math.abs(vehicle.speed) < 12) return;
    const along = near.s - this.boothAt, next = ALONG.find(([from, to, id]) => along > from && along < to && !this.memory.known.includes(id)), word = next && WORDS.find(({ id }) => id === next[2]);
    if (word) { this.memory.tell(word, false); this.quiet = 0; }
  }
  private readonly mark = new THREE.Vector3();

  /** The flower is in the picture: only then. If one goes on looking, he goes on too. */
  private look(): void {
    const { scope, memory: { known } } = this;
    if (!scope.open) return;
    if (scope.seen > 0.3 && !this.talking) { if (!known.includes('phone.dede.city_seen')) { this.cue('city_seen', 'phone', true); scope.seen = 0.05; } else if (scope.seen > 3.2) this.cue('city_later', 'phone', true); }
  }

  // --- The relay ---------------------------------------------------------------------------------------------------

  /** Nobody is told what to do before having looked for himself for a while; and no longer than it takes. */
  private guide(told: boolean): void {
    const { relay } = this;
    if (relay) relay.guided = told;
    if (!told) this.objective.set('Rendre leur eau aux Trois-Gouttes');
  }
  private strayed = false;
  private court(dt: number): void {
    const { relay, objective, stage: { focus } } = this, { at } = this.canton.sites.get('trois-gouttes')!;
    // Gone for a ride: the way back stays on the screen.
    if (Math.hypot(focus.x - at.x, focus.z - at.z) > COURT * 1.7) { this.strayed = true; objective.set('Rendre leur eau aux Trois-Gouttes', this.mark.copy(at).setY(at.y + 5)); return; }
    if (!relay) return;
    if (this.strayed) { this.strayed = false; this.guide(false); }
    const { work } = relay, now = `${work.tank}${work.roots}${work.valve}${work.part}${work.water}${work.jar}`;
    if (now !== this.work) { const first = this.work === ''; this.work = now; if (!first) { this.idle = 0; if (relay.guided && !work.water) this.guide(false); } }
    this.idle += dt;
    // Once all is mended, or the water is there, there is one thing left: it is said at once.
    const last = work.water || (work.tank && !work.roots && work.valve && work.part === 2);
    if (!relay.guided && (last || this.idle > LOST)) this.guide(true);
    // The place wakes up around him first; nobody asks him anything meanwhile.
    if (relay.state !== 3 || work.jar !== 2) return;
    objective.set('');
    if ((this.woken += dt) > WAKES) this.enter('after');
  }

  // --- The bread ---------------------------------------------------------------------------------------------------

  private bake(where: Batch): void { this.batch = where; First.kept.set('batch', where === 'arms' ? 'sill' : where); }
  /** m, in the frame of the relay: before the window of the bakery, where one can reach it. */
  private readonly sill = new THREE.Vector3();
  private readonly tail = new THREE.Vector3();
  private readonly here = new THREE.Vector3();

  private plan(): void {
    const { stage } = this, add = (action: Action) => { this.actions.push(action); stage.actions.add(action); }, { booth, bell } = this.things;
    booth.group.updateMatrixWorld(true);
    bell.group.position.set(0.225, 1.34, -0.4).applyMatrix4(booth.group.matrixWorld);
    bell.group.rotation.copy(booth.group.rotation);
    const hook = bell.group.position.clone();
    add({ at: new THREE.Vector3(0, 0, 0.35).applyMatrix4(booth.group.matrixWorld), reach: 1.6, label: 'Décrocher', ready: () => !this.talking && this.lifted <= 0, run: () => {
      stage.sound.play('latch', hook, 0.5, 12, 1.4);
      this.lifted = 1.2;
      // Somebody at the other end, or eleven years of sand.
      if (this.boothRings === 1) { this.boothRings = 2; this.lifted = 6; this.cue('road_batteries', 'phone', true); } else { stage.sound.play('sand', hook, 0.5, 9, 1.4); for (let k = 0; k < 8; k++) stage.spray.puff(hook, this.other.set(0.1 * (k % 3), -0.4, 0.1), DUST, 0.05, 0.9, 0.3, 0.8, 5); }
    } });
    this.hook.copy(hook);
    // A wheel in the canal, the belly on a low wall: back on the closest road.
    add({ at: stage.vehicle.body.position, reach: 6, who: 'vehicle', weight: -0.3, label: 'Dégager le camion', ready: () => this.mired > MIRED && !this.relay?.roped, run: () => this.free() });
    add({ at: this.sill, reach: 2.6, weight: 0.3, label: 'Prendre la fournée', ready: () => this.batch === 'sill' && this.phase === 'after' && !!this.relay, run: () => { this.bake('arms'); stage.sound.play('thud', this.sill, 0.3, 14, 1.3); this.goals(); } });
    add({ at: this.tail, reach: 2.5, weight: 0.6, label: 'Charger la fournée', ready: () => this.batch === 'arms', run: () => this.load() });
    add({ at: this.tail, reach: 2.5, weight: 0.3, label: 'Prendre un pain', ready: () => this.phase === 'round' && this.batch === 'truck' && !this.loaf && !!this.stop, run: () => { this.loaf = true; stage.sound.play('cloth', this.tail, 0.4, 12, 1); } });
    add({ at: this.here, reach: 3, weight: 0.6, label: 'Donner le pain', ready: () => this.loaf && !this.giving && !!this.stop, run: () => this.give(this.stop!) });
  }
  private mired = 0;
  private free(): void {
    const { stage: { vehicle, focus, sound }, canton: { country: { land } } } = this, near = land.roads.nearest(focus.x, focus.z);
    this.mired = 0;
    this.jar.hush();
    if (Math.hypot(near.x - focus.x, near.z - focus.z) > 150 || !vehicle.deliver(near.x, near.z, near.heading, land.height(near.x, near.z))) vehicle.reset();
    sound.play('thud', vehicle.body.position, 0.6, 20, 0.8);
  }
  private lifted = 0;
  private readonly hook = new THREE.Vector3();
  private load(): void { const { stage } = this; this.bake('truck'); stage.sound.play('thud', this.tail, 0.5, 18, 0.9); stage.spray.puff(this.tail, UP, FLOUR, 0.3, 1, 0.9, 0.4, 0.2); this.goals(); }

  /** Whoever expects bread and is close by, and where he stands. */
  private stop: Stop | null = null;
  private receiver: Person | null = null;
  private who(stop: Stop, to: THREE.Vector3): Person | null {
    const { canton: { sites } } = this;
    if (stop.id === 'pneu-creve') { if (this.curtain) to.copy(this.curtain.at); return null; }
    const near = sites.near(stop.id) as (Near & { home?: Home; town?: Ensemble }) | null, town = near?.home ?? near?.town, one = town?.folk.find(({ life }) => (stop.id === 'garage' ? life.who === 'leek' : life.who === 'pumpkin' && (life.size ?? 1) > 1.6)) ?? null;
    if (one && town) to.copy(one.at).add(town.origin); else to.copy(sites.get(stop.id)!.at);
    return one;
  }
  /** He was out at the last image. */
  private wasRound = false;
  private round(): void {
    const { stage: { focus, hero }, curtain } = this;
    let best = Infinity;
    this.stop = null; this.receiver = null;
    for (const stop of this.pending) { const one = this.who(stop, this.spare), away = this.spare.distanceTo(focus); if (away < best) { best = away; this.stop = stop; this.receiver = one; this.here.copy(this.spare); } }
    const { stop } = this;
    if (curtain) curtain.waits = !!stop && stop.id === 'pneu-creve' && best < 40;
    if (!stop) return;
    // One loaf comes down with him, where somebody expects it; it goes back in the crate with him.
    if (hero.out && !this.wasRound && best < stop.reach) this.loaf = true;
    this.wasRound = hero.out;
    if (!hero.out) this.loaf = false;
    // Before somebody with empty hands: the bread is where it was left.
    if (hero.out && !this.loaf && best < 14) { this.objective.set('Prendre un pain dans la benne', this.tail); return; }
    this.mark.copy(this.here).y += 1.9;
    this.objective.set(stop.goal, this.mark);
  }
  private give(stop: Stop): void {
    const { stage: { sound }, receiver, curtain } = this;
    this.giving = { stop, left: 1.5 };
    if (stop.id === 'pneu-creve') { curtain!.take(() => {}); return; }
    receiver?.suddenly('take', 1.6);
    sound.play('cloth', this.here, 0.5, 12, 1.1);
  }
  private given1(stop: Stop): void {
    const { stage: { sound, daylight }, receiver, memory } = this;
    this.giving = null; this.loaf = false;
    First.kept.set('given', [...this.given, stop.id]);
    save.explore(stop.id);
    sound.play('cloth', this.here, 0.5, 12, 0.9);
    receiver?.suddenly('cheer', 2.6);
    if (stop.id === 'port-a-sec' && !this.cue('bread', 'dry-harbour', true)) memory.speak('dry-harbour', 'weigher', { hour: daylight.hour, state: 0, done: deeds() });
    this.stop = null;
    if (this.owed) { this.objective.set(''); this.phone?.ring(true); }
  }
  /** The telephone again. There are other addresses. */
  private finish(): void {
    this.cue('dede_bread', 'phone', true);
    this.enter('free');
    for (const { id, at } of JOBS) if (!save.job(id)) { save.discover(at); save.setJob(id, 'offered'); }
    this.unfold = 1.2;
  }
  /** The telephone and the radio of the truck, one after the other, as long as somebody has something left to say. */
  private calls(dt: number): void {
    if (this.stage.hero.out || this.talking || this.unfold > 0 || this.next === Infinity || (this.next -= dt) > 0) return;
    const now = { hour: this.stage.daylight.hour, done: deeds() };
    this.next = CALLERS.some(() => { const [place, who] = CALLERS[this.turn++ % CALLERS.length]; return this.memory.speak(place, who, now); }) ? BETWEEN : Infinity;
  }
  private next = FIRST_CALL;
  private turn = 0;
  /** s before the map opens, once nobody speaks. */
  private unfold = -1;

  private goals(): void {
    const { objective, phase: step, batch } = this;
    if (step === 'after') objective.set(batch === 'sill' ? 'Prendre la fournée de Fernand' : batch === 'arms' ? 'Charger la fournée dans la benne' : 'Reprendre le volant', batch === 'sill' ? this.sill : batch === 'arms' ? this.tail : this.stage.vehicle.body.position);
  }

  // --- At each step and image --------------------------------------------------------------------------------------

  after(dt: number): void { if (!this.stage.hero.out && this.where === 0) this.jar.shake(dt); else this.jar.hush(); }

  private jarWas: 0 | 1 | 2 = 0;
  /** Where Jean-Pierre is. The relay knows, when there is one. */
  private get where(): 0 | 1 | 2 { if (this.relay) this.jarWas = this.relay.jar; else if (this.jarWas === 1) this.jarWas = 0; return STEPS.indexOf(this.phase) >= STEPS.indexOf('after') ? 2 : this.jarWas; }

  update(dt: number): void {
    const { stage, props, phase: step } = this, { hero, vehicle } = stage;
    if ((this.slow -= dt) < 0) { this.slow = 0.5; this.find(); this.keep(); }
    this.quiet = this.talking ? 0 : this.quiet + dt;
    { const { hour } = stage.daylight, late = step === 'after' || step === 'round'; stage.clock = !late || hour >= DUSK + 1 || hour < 6 ? PACE : hour < DUSK ? HURRY : 0; }
    { const { drive } = stage.controls, speed = Math.abs(vehicle.speed); this.mired = hero.out || speed > 3 ? 0 : (drive.throttle || drive.reverse) && speed < 0.7 ? this.mired + dt : Math.max(0, this.mired - 0.2 * dt); }
    // He takes the wheel, he leaves it.
    if (hero.out !== this.wasOut) {
      this.wasOut = hero.out;
      if (!hero.out) {
        // From his seat as long as there is a wall behind him: the jar beside him, the desert in the door.
        if (step === 'call') { this.coughs = 0; if (this.home?.under(vehicle.body.position)) { stage.follow.inside = true; this.seated = true; this.beside = 0; } }
        if (this.relay?.jar === 1) this.relay.jar = 0;
        if (this.batch === 'arms') this.load();
      }
    }
    this.cough(dt);
    this.notice(dt);
    if (this.seated && (hero.out || this.fromGarage > 11)) { this.seated = false; stage.follow.inside = localStorage.getItem('raptor-drive:inside') === '1'; if (!hero.out) stage.follow.recenter(); }
    if (step === 'call') this.garage(dt);
    else if (step === 'road') this.road(dt);
    else if (step === 'relay') this.court(dt);
    else if (step === 'after') { if (!hero.out && this.batch === 'truck') { this.cue('dede_after', 'phone', true); this.cue('dede_next', 'phone', true); this.enter('round'); } else this.goals(); }
    else if (step === 'free') this.calls(dt);
    else if (step === 'round') { if (!this.giving) this.round(); if (this.owed && !this.talking && this.fromGarage > 60 && !hero.out) this.finish(); }
    this.gaze.update(dt);
    this.jar.update(dt, this.where);
    this.phone?.update(dt);
    this.curtain?.update(dt);
    this.scope.update(dt);
    this.look();
    this.carry(dt);
    this.staging.shot.update(dt);
    props.update(dt);
    if (this.home) { const { home } = this, wanted = new Kept('garage').get<0 | 1 | 2>('state', 1); if (home.state !== wanted && this.fromGarage > 700) home.state = wanted; if (this.socks) this.socks.group.visible = home.state === 0; }
    if (this.unfold > 0 && !this.talking && (this.unfold -= dt) <= 0) void this.atlas.open();
    const view = !!navigator.getGamepads?.().some((pad) => pad?.buttons[8]?.pressed);
    if (view && !this.viewed && !this.atlas.isOpen) void this.atlas.open();
    this.viewed = view;
  }

  /** The bread, wherever it is. */
  private carry(dt: number): void {
    const { stage: { hero, vehicle, sound }, things: { crate, loaves, held, bell }, batch, relay, phase: step } = this, { group } = crate;
    { const { at, heading } = this.canton.sites.get('trois-gouttes')!, s = Math.sin(heading), c = Math.cos(heading), [x, y, z] = SILL; this.sill.set(at.x + x * c + z * s, at.y + y, at.z - x * s + z * c); this.sillTurn = heading - 0.14; }
    this.tail.set(0, 0.4, vehicle.extent.min.z - 0.5).applyQuaternion(vehicle.body.quaternion).add(vehicle.body.position);
    group.visible = batch === 'truck' || batch === 'arms' || (batch === 'sill' && !!relay && step === 'after');
    if (group.visible) {
      const parent = batch === 'truck' ? vehicle.shell : this.stage.scene;
      if (group.parent !== parent) parent.add(group);
      if (batch === 'truck') { group.position.copy(BED); group.rotation.set(0, 0, 0); }
      else if (batch === 'sill') { group.position.copy(this.sill); group.rotation.set(0, this.sillTurn, 0); }
      else { this.arms(group, 0.3); group.position.x += Math.sin(hero.heading) * 0.16; group.position.z += Math.cos(hero.heading) * 0.16; }
    }
    const left = group.visible ? STOPS.length - this.given.length - (this.loaf ? 1 : 0) : 0;
    loaves.forEach((one, k) => { one.group.visible = k < left; if (one.group.parent !== group) group.add(one.group); one.group.position.set(ROWS[k], 0.17, 0); one.group.rotation.set(0, Math.PI / 2, 0); });
    // Too close to him, the picture leaves him out: what he holds goes with him.
    const shown = hero.figure.root.visible;
    if (batch === 'arms') group.visible = shown;
    held.group.visible = this.loaf && shown;
    if (this.loaf) {
      const { giving, curtain, receiver } = this;
      this.arms(held.group, LOW, true);
      if (giving) {
        giving.left -= dt;
        const k = Math.min(1, (1.5 - giving.left) / 0.5);
        if (giving.stop.id === 'pneu-creve' && curtain) { this.other.copy(curtain.palm); held.group.position.lerp(this.other, k); if (!curtain.busy) this.given1(giving.stop); }
        else { if (receiver) { this.other.copy(this.here).y += 0.62; this.other.x += Math.sin(receiver.heading) * 0.34; this.other.z += Math.cos(receiver.heading) * 0.34; held.group.position.lerp(this.other, k); } if (giving.left <= 0) this.given1(giving.stop); }
      }
    }
    // The handset of the booth: on its hook, at his ear for a moment.
    this.lifted = Math.max(0, this.lifted - dt);
    if (this.lifted > 0 && hero.out && this.hook.distanceTo(hero.position) < 3.4) { if (this.talking) this.lifted = Math.max(this.lifted, 0.6); hero.figure.bones.head.getWorldPosition(this.other); const side = hero.heading - Math.PI / 2; bell.group.position.set(this.other.x + Math.sin(side) * 0.24, this.other.y + 0.06, this.other.z + Math.cos(side) * 0.24); bell.group.rotation.y = hero.heading + Math.PI; if (this.lifted < 0.05) sound.play('latch', this.hook, 0.4, 12, 1.1); }
    else { bell.group.position.copy(this.hook); bell.group.rotation.copy(this.things.booth.group.rotation); }
  }
  private sillTurn = 0;
  private arms(object: THREE.Object3D, low: number, small = false): void {
    const { hero } = this.stage, { hand_L: a, hand_R: b } = hero.figure.bones;
    hero.animator.guard.carry = 1; hero.animator.guard.small = small ? 1 : 0;
    a.getWorldPosition(this.spare); b.getWorldPosition(this.other);
    object.position.copy(this.spare).add(this.other).multiplyScalar(0.5).y -= low;
    object.rotation.set(0, hero.heading, 0);
  }

  private keep(): void {
    const { stage: { vehicle, hero, daylight }, phase: step } = this, { kept } = First, t = vehicle.chassis.translation();
    if (step !== 'call' && !hero.parked.asleep && Math.abs(vehicle.speed) < 45) kept.set('truck', [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, Math.round(vehicle.drawnHeading * 100) / 100]);
    kept.set('hour', Math.round(daylight.hour * 100) / 100);
  }
}
/** In the frame of the relay: a crate at the foot of the window, on the bench of the bakery. */
const SILL: readonly [number, number, number] = [22.3, 0.02, -2.9];
const SOOT = new THREE.Color(0x4a4038), DUST = new THREE.Color(0xd2a878), FLOUR = new THREE.Color(0xf4ead6);
