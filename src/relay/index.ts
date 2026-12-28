import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Objective } from '../adventure/objective';
import type { Built } from '../architecture/clay/pack';
import { Talk } from '../adventure/talk';
import type { Belt, Hitch, Winch } from '../adventure/tools';
import { Mood, plantMaterial, wallMaterial } from '../architecture/material';
import type { Person } from '../folk/crowd';
import type { Arena, Part, Renewal } from '../labs/contract';
import { Memory, onCue, Teller, type PersonId } from '../lore';
import { smoothstep } from '../noise';
import { Wilted } from './wilted';
import { CANAL, DEEP, PLACE, RADIUS, ROOF, world, type Site } from './site';
import { Village, WAKING } from './village';
import { Stream } from './water';
import { NOTICE } from './yard';
import { letters } from '../stories/letters';

export { moss, paving, RADIUS, shape, type Site } from './site';

export interface RelayOptions {
  site: Site;
  /** Told that the drifts have moved: draws the ground again. */
  refresh(x: number, z: number, radius: number): void;
  winch: Winch;
  belt: Belt;
  objective?: Objective;
  talk?: Talk;
  /** What was heard in this game, and who plays it: the one of the whole game, updated by its owner. */
  memory?: Memory;
  /** The water waits for somebody to stand in its canal: « pas d’eau sans quelqu’un au bout ». Without it, it comes by itself. */
  foot?: boolean;
  /** Where it is kept in localStorage. Nothing is kept without it. */
  key?: string;
  /** The starter is in the vehicle from the beginning. */
  jar?: boolean;
  onChange?(state: Renewal): void;
  /** z of the middle of the real road, at x, in the frame of the relay. */
  lane?(x: number): number;
  /** No longer of use: its walls are sculpted beforehand (src/relay/models.ts). */
  walls?: Built;
}
/** What has been done. All of it in any order. */
interface Work { tank: boolean; tankAt: number[] | null; roots: number; valve: boolean; part: 0 | 1 | 2; water: boolean; jar: 0 | 1 | 2 }
const NOTHING: Work = { tank: false, tankAt: null, roots: 3, valve: false, part: 0, water: false, jar: 0 };
/** How the place looks in each state. */
const LOOKS: Record<Renewal, { sand: number; uGrime: number; uSandy: number; uGrow: number; uLife: number; power: number }> = {
  0: { sand: 1, uGrime: 0.8, uSandy: 0.5, uGrow: 0, uLife: 0, power: 0 },
  1: { sand: 0.8, uGrime: 0.72, uSandy: 0.45, uGrow: 0, uLife: 0, power: 0 },
  2: { sand: 0.45, uGrime: 0.55, uSandy: 0.35, uGrow: 0.5, uLife: 0.75, power: 0.45 },
  3: { sand: 0, uGrime: 0.05, uSandy: 0.04, uGrow: 1, uLife: 1, power: 1 },
};
const FLOW = 2.6, STEP = 1 / 16; // m/s of the first water, and how finely the drifts go down
/** m from the middle: from there one may recognise it, if one looks. */
const VIEW = 260;
/** Those are heard even late. */
const KEPT = new Set(['water_wait', 'water_hint', 'water_back', 'baker_wakes', 'baker_date', 'baker_starter', 'mender_awning', 'radio_news', 'baker_batch']);
/** What has been done, for those who live here. */
const DELIVERED: ReadonlySet<string> = new Set(['first-delivery']);
/** s without water before Dédé remembers something. */
const PATIENCE = 14;
/** Size of the one with the bucket. */
const TALL = 0.88;
/** s after the last repair: what is heard in the pipe, from the pump to the canal. */
const KNOCKS = [0.8, 1.5, 2.1, 2.6, 3.0];
const SAND = new THREE.Color(0xc99a63), SMOKE = new THREE.Color(0.85, 0.82, 0.78);

/** Something Pete talks about once the player has really looked at it. `far`: m; `on`: what looks at it is worth a word now. */
interface Sight { cue: string; at: THREE.Vector3; far: number; on: () => boolean; seen: number }
/** Rad round the middle of the picture, and s: a look, not a glance. */
const CONE = Math.cos(0.36), LOOK = 0.55;

/** Les Trois-Gouttes: dry, made safe, connected, alive. Its work is kept, its look follows. */
export class Relay implements Part {
  readonly mood = new Mood();
  work: Work;
  state: Renewal = 0;
  /** What the shade of the land asks for: 1 = all the sand. */
  sand = 1;
  readonly talk: Talk;
  readonly objective: Objective;
  /** Told when something happens here that is worth being looked at: the water at the mouth of the pipe, Fernand who opens his eyes, his jar under his hand, the whole place alive. */
  onMoment: ((what: 'water' | 'baker' | 'starter' | 'alive') => void) | null = null;
  /** Lamps, 0..1. */
  power = 0;
  private drawnSand = 1;
  private readonly materials: { wall: THREE.Material; plant: THREE.Material };
  /** Everything sculpted, and those who live there. */
  readonly village: Village;
  private readonly sights: Sight[] = [];
  private readonly stream: Stream;
  private readonly tank: RAPIER.RigidBody;
  private readonly tankHitch: Hitch;
  /** Rad, of the wheel on the roof. */
  private turned = 0;
  private readonly bucket: Wilted;
  private readonly spots: Record<'pump' | 'valve' | 'crates' | 'break' | 'sill' | 'hook' | 'tank' | 'spring', THREE.Vector3>;
  private readonly said = new Set<string>();
  readonly memory: Memory;
  private readonly spare = new THREE.Vector3();
  private flood = -1; // s since everything is connected
  private smoke = 0;
  private leads = true;
  readonly center: THREE.Vector3;
  private tied = true;
  private turning = 0;
  private evening = false;
  /** s before the evening comes: Fernand first has a look at his jar. */
  private pause = 0;

  constructor(private readonly arena: Arena, private readonly options: RelayOptions) {
    const { site, winch, belt } = options, { mood } = this, { at, heading } = site;
    this.center = at.clone().setY(at.y + 3);
    this.work = this.read();
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.talk = options.talk ?? new Talk(arena);
    this.memory = options.memory ?? new Memory(new Teller(this.talk), 'jpl-heard');
    this.objective = options.objective ?? new Objective(arena);
    const spot = (p: readonly number[], y = 0) => world(site, p, y);
    this.spots = { pump: spot([PLACE.pump[0], PLACE.pump[1] + 1.1], 0.9), valve: spot(PLACE.valve, ROOF + 1), crates: spot(PLACE.crates, 0.7), break: spot(PLACE.break, 0.5), sill: this.bakery(-0.9, 0.55, 0.6), hook: spot([PLACE.hook[0], PLACE.hook[1] + 0.25], ROOF + 1.57), tank: spot(PLACE.fallen, 1), spring: spot(CANAL[0], -0.3) };
    mood.uniforms.uSpring.value.set(this.spots.spring.x, this.spots.spring.z, 55);

    this.village = new Village(mood, arena.world, site, (x, z) => arena.terrain.height(x, z), options.lane);
    arena.scene.add(this.village.group);

    // The fallen tank: heavy, and it slides more than it rolls.
    const start = this.spots.tank, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading + Math.PI + 0.75), saved = this.work.tankAt;
    this.tank = arena.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, start.y + 0.25, start.z).setRotation(turn).setLinearDamping(0.5).setAngularDamping(3.5));
    if (saved) this.setTank(saved);
    this.tank.setEnabled(false);
    arena.world.createCollider(RAPIER.ColliderDesc.cylinder(1.25, 1.12).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))).setMass(720).setFriction(0.75), this.tank);
    this.tankHitch = winch.hitch({ kind: 'loose', at: start.clone(), body: this.tank, local: new THREE.Vector3(1.6, 0.3, 0), name: 'à la citerne', grasp: 2.6, pulled: () => { this.tell('tank_anchor'); } });
    belt.aim({ kind: 'anchor', at: this.spots.hook, perch: spot([PLACE.hook[0] + 1, PLACE.hook[1] - 1.7], ROOF + 0.1), reach: 22 });

    this.stream = new Stream(CANAL.map(([x, z], k) => { const p = spot([x, z], -DEEP + 0.02 - 0.0015 * k); return [p.x, p.y, p.z]; }), 1.2, 0.62, mood);
    arena.scene.add(this.stream.mesh);

    this.jarAt.copy(this.bakery(-0.9, 0.24, 1.1));
    this.bucket = new Wilted(mood, this.materials);
    arena.scene.add(this.bucket.group);
    if (this.work.tank && !saved) this.setTank(this.away());
    const { spots } = this, dry = () => !this.work.water, look = (cue: string, at: THREE.Vector3, far: number, on = dry) => { this.sights.push({ cue, at, far, on, seen: 0 }); };
    look('relay_arrival', this.center, VIEW);
    look('tank_found', spot([PLACE.fallen[0], PLACE.fallen[1]], 0.9), 17, () => dry() && !this.work.tank);
    look('roots_seen', spots.pump, 8, () => dry() && this.work.roots > 0 && this.work.tank);
    look('valve_seen', spots.hook, 20, () => dry() && !this.work.valve && this.work.tank && !this.work.roots);
    look('part_missing', spots.break, 6.5, () => dry() && this.work.part === 0 && this.work.tank);
    look('relay_baker', this.bakery(-0.8, -0.4, 1.4), 7.5);
    look('relay_bucket', this.bucket.group.position, 10, () => dry() && arena.hero.out);
    look('relay_notice', spot(NOTICE.at, 1.5), 6);
    look('gilbert_form', spots.break, 9, () => this.state === 3 && this.work.part === 2 && this.flood < 0);
    this.actions();
    this.settle();
    arena.add(this);
  }

  /** Fetches the place, then works out the light under its roofs, on another thread. */
  async bake(): Promise<void> {
    await Promise.all([this.village.load(), this.bucket.load()]);
    if (!this.village.loaded) return;
    const { renderer, camera, scene } = this.arena;
    this.village.warm(renderer, camera, scene); renderer.compile(this.stream.mesh, camera, scene);
    this.dress(true);
    await this.village.light();
  }

  /** A point of the bakery, from its front. */
  private bakery(x: number, z: number, y = 0): THREE.Vector3 {
    const a = -0.14, [bx, bz] = PLACE.bakery;
    return world(this.options.site, [bx + x * Math.cos(a) + z * Math.sin(a), bz - x * Math.sin(a) + z * Math.cos(a)], y);
  }

  private actions(): void {
    const { arena, spots } = this, { actions, sound, spray } = arena;
    actions.add({ at: spots.pump, reach: 3.5, label: 'Arracher la racine', hold: 0.9, ready: () => this.work.roots > 0, run: () => {
      this.work.roots--;
      sound.play('cloth', spots.pump, 0.8, 25, 0.6);
      sound.play('thud', spots.pump, 0.7, 25, 0.8);
      for (let k = 0; k < 6; k++) spray.puff(this.spare.copy(spots.pump).add(new THREE.Vector3((k % 3) - 1, 0.2, 0)), new THREE.Vector3((k % 3) - 1, 1, 0.3), SAND, 0.5, 1.2, 1.4, 0.5, 0.5);
      if (!this.work.roots) this.tell('roots_done');
      this.changed();
    } });
    actions.add({ at: spots.valve, reach: 1.9, label: 'Tourner la vanne', hold: 1.6, ready: () => !this.work.valve, run: () => { this.work.valve = true; this.turning = 1; sound.play('latch', spots.valve, 0.8, 25, 0.6); this.changed(); } });
    actions.add({ at: spots.crates, reach: 2.4, label: 'Prendre le raccord', ready: () => this.work.part === 0, run: () => { this.work.part = 1; sound.play('latch', spots.crates, 0.6, 20, 1.2); this.tell('part_found'); this.changed(); } });
    actions.add({ at: spots.break, reach: 2.4, label: 'Poser le raccord', hold: 1.1, ready: () => this.work.part === 1, run: () => { this.work.part = 2; sound.play('latch', spots.break, 0.9, 25, 0.75); sound.play('thud', spots.break, 0.5, 25, 1.3); this.changed(); } });
    actions.add({ at: spots.sill, reach: 2.5, label: 'Poser le bocal', ready: () => this.work.jar === 1, run: () => { this.work.jar = 2; sound.play('latch', spots.sill, 0.4, 20, 1.5); if (this.work.water) { this.greet(); } this.changed(); } });
    this.chat('fernand', 'baker', 'Parler à Fernand', 2, this.bakery(-0.8, 0.5, 1));
    this.chat('josette', 'mender', 'Parler à Josette', 3, world(this.options.site, [-5.6, 0.1], 0.6)); // she is on her ladder
    // Asked for, it goes before the cable of the bumper.
    const asked = () => this.work.water;
    if (this.options.jar !== false) actions.add({ at: arena.vehicle.body.position, reach: 3.4, get weight() { return asked() ? 0.8 : -0.5; }, label: 'Prendre le bocal de levain', ready: () => this.work.jar === 0, run: () => { this.work.jar = 1; this.changed(); } });
  }

  /** A moment of the first delivery, once: src/lore/relay.ts. */
  private tell(cue: string): void {
    if (this.said.has(cue)) return;
    this.said.add(cue);
    const word = onCue('three-drops', cue, { hour: this.arena.daylight.hour, state: this.state, heard: this.options.memory && this.memory.known });
    if (!word) return;
    if (this.options.memory) this.memory.tell(word, KEPT.has(cue)); else this.memory.teller.tell(word, KEPT.has(cue));
  }
  private greet(): void { this.tell('baker_starter'); this.village.people.baker?.[0]?.suddenly('cheer', 1.9); this.onMoment?.('starter'); }
  /** Those who are awake answer when one speaks to them; when all was said, a wave. */
  private chat(who: PersonId, name: 'baker' | 'mender' | 'keeper', label: string, from: Renewal, at: THREE.Vector3): void {
    const there = (): Person | undefined => this.village.people[name]?.find((one) => one.life.present?.() !== false);
    this.arena.actions.add({
      at, reach: 2.6, weight: -0.4, label, ready: () => this.state >= from && !!there() && there()!.act !== 'sleep' && !this.memory.teller.busy,
      run: () => { if (!this.memory.speak('three-drops', who, { hour: this.arena.daylight.hour, state: this.state, done: this.state === 3 ? DELIVERED : undefined })) this.wave(there()!); },
    });
    // The letter that the sunken post office kept for him.
    this.arena.actions.add({ at, reach: 2.6, weight: 0.5, hold: 0.4, label: 'Donner la lettre', ready: () => this.state >= from && !!letters.for(who) && !!there() && there()!.act !== 'sleep' && !this.memory.teller.busy, run: () => { const id = letters.for(who); if (id) { this.tell('gives-letter'); letters.give(id); } } });
  }
  /** When all was said, a wave. */
  private wave(one: Person): void { const before = one.act; one.act = 'wave'; this.waved = { one, before, left: 2.2 }; }
  private readonly jarAt = new THREE.Vector3();
  private waved: { one: Person; before: Person['act']; left: number } | null = null;

  // --- What is kept ----------------------------------------------------------------------------------------------

  private read(): Work { try { return { ...NOTHING, ...(this.options.key && JSON.parse(localStorage.getItem(this.options.key) ?? '{}')) }; } catch { return { ...NOTHING }; } }
  private keep(): void { if (this.options.key) try { localStorage.setItem(this.options.key, JSON.stringify(this.work)); } catch { /* private browsing */ } }

  /** 0 to 3, from the work done. */
  private reached(): Renewal { const { tank, roots, water, jar } = this.work; return water ? (jar === 2 ? 3 : 2) : tank && !roots ? 1 : 0; }

  /** Everything is joined again; the water has still to come. */
  private get mended(): boolean { const { tank, roots, valve, part, water } = this.work; return tank && !roots && valve && part === 2 && !water; }
  private changed(): void {
    const { work } = this;
    if (this.mended && this.flood < 0) { this.flood = 0; this.tell('water_wait'); }
    this.keep();
    this.dress();
    const next = this.reached();
    if (next !== this.state && !(next === 3 && this.stream.front.value < this.stream.long * 0.5)) this.enter(next);
    this.guide();
  }

  private enter(state: Renewal): void {
    this.state = state;
    if (state === 3) { this.evening = true; this.pause = 4.6; this.tell('mender_awning'); this.tell('radio_news'); this.tell('baker_batch'); void this.village.light(); this.onMoment?.('alive'); }
    this.dress();
    this.options.onChange?.(state);
  }

  /** A rope is tied to something. */
  get roped(): boolean { return this.options.winch.ties.size > 0; }
  /** Where the starter is: 0 in the vehicle, 1 in the arms of Pete, 2 under the hand of Fernand. */
  get jar(): 0 | 1 | 2 { return this.work.jar; }
  set jar(where: 0 | 1 | 2) { if (this.work.jar === where) return; this.work.jar = where; this.changed(); }

  /** At once in a state, as if all the work had been done. */
  jump(state: Renewal): void {
    this.talk.hush();
    this.memory.teller.hush();
    this.work = { ...NOTHING, ...(state > 0 && { tank: true, roots: 0 }), ...(state > 1 && { valve: true, part: 2 as const, water: true }), ...(state > 2 && { jar: 2 as const }) };
    this.setTank(null);
    if (state) this.setTank(this.away());
    this.keep();
    this.settle();
    this.options.onChange?.(state);
  }
  /** Back to work done earlier, as it was left. */
  resume(work: Work): void {
    this.work = work;
    this.setTank(work.tankAt ?? (work.tank ? this.away() : null));
    this.keep();
    this.settle();
    this.options.onChange?.(this.state);
  }
  reset(): void { this.said.clear(); this.memory.forget('three-drops'); this.jump(0); }

  /** Where the tank ends when nobody pulled it. */
  private away(): number[] { const { x, y, z } = world(this.options.site, [-27.5, 10.5], 1.2), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.options.site.heading + 2.3); return this.work.tankAt = [x, y, z, q.x, q.y, q.z, q.w]; }
  private setTank(to: number[] | null): void {
    const { tank, spots, options } = this, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), options.site.heading + Math.PI + 0.75);
    const [x, y, z, a, b, c, d] = to ?? [spots.tank.x, spots.tank.y + 0.25, spots.tank.z, q.x, q.y, q.z, q.w];
    tank.setTranslation({ x, y, z }, true); tank.setRotation({ x: a, y: b, z: c, w: d }, true);
    tank.setLinvel({ x: 0, y: 0, z: 0 }, true); tank.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** Everything where the work says it is, without waiting. */
  private settle(): void {
    this.state = this.reached();
    this.flood = this.mended ? 0 : -1; // left while it was coming: it comes again
    this.evening = false;
    this.stream.front.value = this.work.water ? this.stream.long + 60 : -1;
    this.dress(true);
    const look = LOOKS[this.state];
    this.sand = look.sand;
    this.power = look.power;
    this.mood.set({ uGrime: look.uGrime, uSandy: look.uSandy, uGrow: look.uGrow, uLife: look.uLife });
    this.turned = this.work.valve ? 5 : 0;
    this.seat();
    this.drift(true);
    this.guide();
    if (this.village.loaded) void this.village.light();
  }

  /** The one with the bucket starts again from the tap. */
  private seat(): void { const { bucket } = this, { site } = this.options; bucket.group.visible = !this.work.water; bucket.group.scale.setScalar(TALL); bucket.put(world(site, [-2.6, 5.8]), site.heading); }

  /** Which parts are there. */
  private dress(now = false): void {
    const { work, state } = this;
    this.village.dress({ state, roots: work.roots, part: work.part, jar: work.jar === 2, front: this.stream.front.value }, now);
    // Free of the inlet, it is let go: the cable goes back on its drum.
    if (this.work.tank === this.tied) { this.tied = !this.work.tank; if (this.tied) this.options.winch.hitch(this.tankHitch); else this.options.winch.unhitch(this.tankHitch); }
  }

  /** False: somebody else says what is to be done. */
  get guided(): boolean { return this.leads; }
  set guided(on: boolean) { this.leads = on; this.guide(); }

  /** The next thing to do, the closest first. */
  private guide(): void {
    if (!this.guided) return;
    const { work, spots, objective, arena } = this;
    if (this.flood >= 0) { if (this.flood > PATIENCE) objective.set('Descendre dans le canal', spots.spring); else objective.set('Écouter'); return; }
    if (work.water) { if (work.jar === 2) objective.set(''); else objective.set(work.jar ? 'Poser le bocal devant Fernand' : 'Apporter le bocal de levain à Fernand', work.jar ? spots.sill : arena.vehicle.body.position); return; }
    if (!work.tank) objective.set('Dégager la citerne avec le treuil', spots.tank);
    else if (work.roots) objective.set('Libérer la pompe de ses racines', spots.pump);
    else if (!work.valve) objective.set('Ouvrir la vanne du toit avec le grappin', spots.valve);
    else if (work.part === 0) objective.set('Trouver le raccord rouge dans les caisses', spots.crates);
    else objective.set('Réparer la conduite', spots.break);
  }

  /** The ground is only solid around the player: elsewhere the tank waits, or it would fall through the world. */
  private bear(): void {
    const { tank, arena, down, options: { site } } = this, t = tank.translation(), level = arena.terrain.height(t.x, t.z);
    if (t.y < level - 1.5) { this.setTank(this.work.tank ? this.away() : null); return; }
    down.origin.x = t.x; down.origin.y = Math.max(t.y, site.at.y) + 0.5; down.origin.z = t.z;
    const borne = Math.hypot(arena.focus.x - t.x, arena.focus.z - t.z) < 70 && !!arena.world.castRay(down, 8, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    if (borne !== tank.isEnabled()) tank.setEnabled(borne);
  }
  private unsure = 0;
  private readonly down = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

  // --- At each step and image ------------------------------------------------------------------------------------

  after(dt: number): void {
    const { tank, work, spots } = this, t = tank.translation();
    if ((this.unsure -= dt) < 0) { this.unsure = 0.25; this.bear(); }
    if (!tank.isEnabled()) return;
    if (!work.tank) {
      if (Math.hypot(t.x - spots.tank.x, t.z - spots.tank.z) > 3.8) {
        work.tank = true;
        const r = tank.rotation();
        work.tankAt = [t.x, t.y, t.z, r.x, r.y, r.z, r.w];
        this.tell('tank_done');
        this.changed();
      }
    }
  }

  update(dt: number): void {
    const { arena, work, spots, mood, stream, village, options: { site } } = this, { focus, sound, spray } = arena, away = Math.hypot(focus.x - site.at.x, focus.z - site.at.z);
    const look = LOOKS[this.state], ease = (value: number, to: number, time: number) => value + THREE.MathUtils.clamp(to - value, -dt / time, dt / time), u = mood.uniforms;
    u.uClock.value = (u.uClock.value + dt) % 3600;
    u.uGrime.value = ease(u.uGrime.value, look.uGrime, 14);
    u.uSandy.value = ease(u.uSandy.value, look.uSandy, 12);
    u.uGrow.value = ease(u.uGrow.value, look.uGrow, 16);
    u.uLife.value = ease(u.uLife.value, look.uLife, 8);
    this.power = ease(this.power, look.power, 5);
    u.uPower.value = Math.min(1, 0.22 + arena.daylight.night * 0.95) * this.power;
    this.sand = ease(this.sand, look.sand, 14);
    this.drift();
    if (this.evening && (this.pause -= dt) < 0) { // the picture is finished at dusk
      const { daylight } = arena, left = 19.35 - daylight.hour;
      if (left > 0 && daylight.hour > 6) daylight.hour += Math.min(left, dt * 0.16); else this.evening = false;
    }

    const t = this.tank.translation(), r = this.tank.rotation();
    if (this.turning > 0) { this.turning = Math.max(0, this.turning - dt * 0.7); this.turned = 5 * smoothstep(1, 0, this.turning); }
    this.village.move({ tank: { at: t, turn: r }, wheel: { at: spots.valve, turn: this.turned }, jar: work.jar === 2 ? this.jarAt : null });

    // The water: knocks that run along the pipe from the pump to the canal, two hiccups of mud, a silence, then the thread. It waits for whoever stands at the end of it.
    if (this.flood >= 0) {
      const before = this.flood;
      this.flood += dt;
      const now = (beat: number) => before < beat && this.flood >= beat;
      KNOCKS.forEach((beat, k) => {
        if (!now(beat)) return;
        this.spare.lerpVectors(spots.pump, spots.spring, k / (KNOCKS.length - 1)); this.spare.y = site.at.y + 0.7;
        sound.play('thud', this.spare, 0.65 + 0.1 * k, 30, 1.5 - 0.14 * k);
        for (let n = 0; n < 4; n++) spray.puff(this.spare, this.push.set((n - 1.5) * 0.5, 0.7, (n % 2) - 0.5), SAND, 0.16, 0.6, 0.7, 0.55, 3);
      });
      for (const beat of [3.5, 4.2]) if (now(beat)) {
        sound.play('puddle-1', spots.spring, 0.9, 30, 0.6 + beat * 0.06);
        for (let k = 0; k < 5; k++) spray.puff(this.spare.copy(spots.spring), this.push.set(Math.cos(site.heading) * (1.5 + k * 0.4), 1.2, -Math.sin(site.heading) * (1.5 + k * 0.4)), SAND, 0.3, 0.8, 1, 0.8, 4);
      }
      if (this.options.foot && now(PATIENCE)) { this.tell('water_hint'); this.guide(); }
      this.stood = !this.options.foot || this.wading() ? this.stood + dt : 0;
      if (this.flood > 5.6 && this.stood > 1.1) { this.flood = -1; this.stood = 0; work.water = true; stream.front.value = 0; this.memory.teller.hush(); this.tell('water_back'); this.keep(); this.guide(); this.onMoment?.('water'); sound.play('puddle-2', spots.spring, 1, 40, 0.8); }
    }
    if (stream.front.value >= 0 && stream.front.value < stream.long + 60) {
      const before = stream.front.value, now = stream.front.value = before + dt * FLOW * (before > stream.long ? 4 : 1), passed = (m: number) => before < m && now >= m;
      if (passed(9)) this.changed();
      if (passed(WAKING)) { this.tell('baker_wakes'); this.tell('baker_date'); if (work.jar === 2) this.tell('baker_starter'); this.onMoment?.('baker'); }
      if (passed(stream.long * 0.5) && work.jar === 2) this.changed();
    }
    stream.update(dt);
    if (stream.mesh.visible) sound.loop('relay water', 'water', this.closest(focus), 0.32, 9);

    this.live(dt);
    village.front(stream.front.value);
    village.live(dt, { sand: this.drawnSand, power: Math.min(1, 0.5 + arena.daylight.night * 0.65) });
    if (away < 170) { village.watch(arena.camera); village.crowd.update(dt, arena.camera, arena.daylight.hour, this.passer()); }
    if (!this.options.memory) this.memory.teller.update(dt);
    if (away < VIEW && !this.memory.teller.busy) this.stare(dt);
  }

  private readonly who = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false };
  private passer(): { at: THREE.Vector3; velocity: THREE.Vector3; driving: boolean } { const { who, arena: { focus, hero, vehicle } } = this, v = vehicle.chassis.linvel(); who.at.copy(focus); who.driving = !hero.out; who.velocity.set(who.driving ? v.x : 0, 0, who.driving ? v.z : 0); return who; }
  /** Pete says what he thinks of a thing when the player has stopped his eyes on it. */
  private stare(dt: number): void {
    const { arena: { camera, focus } } = this, ahead = camera.getWorldDirection(this.found2);
    for (const one of this.sights) {
      if (this.said.has(one.cue) || !one.on() || focus.distanceTo(one.at) > one.far) { one.seen = 0; continue; }
      const way = this.spare.subVectors(one.at, camera.position);
      one.seen = way.normalize().dot(ahead) > CONE ? one.seen + dt : 0;
      if (one.seen > LOOK) { this.tell(one.cue); return; }
    }
  }
  private readonly found2 = new THREE.Vector3();

  /** Pete stands at the bottom of the canal, on his own feet. */
  private wading(): boolean {
    const { focus, hero } = this.arena, { site } = this.options, probe = this.probe;
    if (!hero.out) return false;
    for (const point of CANAL) { world(site, point, 0, probe); if ((probe.x - focus.x) ** 2 + (probe.z - focus.z) ** 2 < 1.1) return focus.y < site.at.y - DEEP * 0.4; }
    return false;
  }
  private closest(to: THREE.Vector3): THREE.Vector3 {
    let best = Infinity;
    const { site } = this.options, reach = Math.min(CANAL.length - 1, (this.stream.front.value / this.stream.long) * CANAL.length), found = this.found, probe = this.probe;
    for (let k = 0; k <= reach; k += 6) { world(site, CANAL[k], -0.5, probe); const d = probe.distanceToSquared(to); if (d < best) { best = d; found.copy(probe); } }
    return found;
  }
  private readonly found = new THREE.Vector3();
  private readonly probe = new THREE.Vector3();

  private live(dt: number): void {
    const { bucket, options: { site }, arena } = this;
    if (bucket.group.visible) {
      // To the tap, to the dead tree, and back, for eleven years.
      const clock = this.mood.uniforms.uClock.value, lap = (clock * 0.03) % 1, there = lap < 0.5 ? smoothstep(0.06, 0.46, lap) : 1 - smoothstep(0.56, 0.96, lap);
      const x = -0.6 + 6.3 * there, z = 5.8 - 14 * there, wave = Math.sin(there * Math.PI) * 1.2;
      world(site, [x + wave - 2, z], 0, this.probe);
      this.probe.y = arena.terrain.height(this.probe.x, this.probe.z);
      const heading = site.heading + (lap < 0.5 ? Math.PI - 0.4 : -0.4), turned = Math.atan2(Math.sin(heading - bucket.group.rotation.y), Math.cos(heading - bucket.group.rotation.y));
      bucket.group.position.copy(this.probe);
      bucket.group.rotation.y += turned * Math.min(1, dt * 3);
      // It sits down in the grass, and is grass.
      if (this.work.water && this.stream.front.value > 16) { const { scale } = bucket.group; scale.y *= Math.exp(-dt * 0.9); scale.x = scale.z = TALL * (1 + 0.25 * (1 - scale.y / TALL)); if (scale.y < 0.1) bucket.group.visible = false; }
    }
    if (bucket.group.visible) bucket.update(dt);
    if (this.waved && (this.waved.left -= dt) < 0) { this.waved.one.act = this.waved.before; this.waved = null; }
    if (this.state === 3 && (this.smoke -= dt) < 0) { // the oven draws
      this.smoke = 0.35;
      arena.spray.puff(this.bakery(-2.3, -4.2, 5.9), this.up.set(0.35, 1.1, 0.1), SMOKE, 0.35, 4.5, 1.6, 0.3, -0.05);
    }
  }
  private readonly up = new THREE.Vector3();
  private readonly push = new THREE.Vector3();
  /** s that somebody has been standing in the dry canal. */
  private stood = 0;

  private drift(now = false): void {
    if (!now && Math.abs(this.drawnSand - this.sand) < STEP && !(this.sand === LOOKS[this.state].sand && this.drawnSand !== this.sand)) return;
    this.drawnSand = this.sand;
    this.options.refresh(this.options.site.at.x, this.options.site.at.z, RADIUS * 0.72);
  }

  dispose(): void {
    const { world: physics } = this.arena;
    this.bucket.dispose();
    this.options.winch.unhitch(this.tankHitch);
    physics.removeRigidBody(this.tank);
    this.stream.dispose();
    this.village.dispose(); // and its mood
  }
}
