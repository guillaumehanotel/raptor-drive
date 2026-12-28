import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Objective } from '../adventure/objective';
import type { Built } from '../architecture/clay/pack';
import { Talk } from '../adventure/talk';
import type { Belt, Hitch, Winch } from '../adventure/tools';
import { Mood, plantMaterial, wallMaterial } from '../architecture/material';
import { Builder } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { rotor } from '../architecture/parts';
import type { Arena, Part, Renewal } from '../labs/contract';
import { Memory, onCue, Teller, type PersonId } from '../lore';
import { smoothstep } from '../noise';
import * as draw from './draw';
import { Folk, type Materials } from './folk';
import { CANAL, DEEP, PLACE, RADIUS, ROOF, world, type Site } from './site';
import { Stream } from './water';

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
  /** Its walls, already drawn by another thread at the same place: a fifth of a second. */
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
  3: { sand: 0, uGrime: 0.14, uSandy: 0.04, uGrow: 1, uLife: 1, power: 1 },
};
const FLOW = 2.6, STEP = 1 / 16; // m/s of the first water, and how finely the drifts go down
/** Those are heard even late. */
const KEPT = new Set(['water_wait', 'water_hint', 'water_back', 'baker_wakes', 'baker_date', 'baker_starter', 'mender_awning', 'radio_news', 'baker_batch']);
/** What has been done, for those who live here. */
const DELIVERED: ReadonlySet<string> = new Set(['first-delivery']);
/** s without water before Dédé remembers something. */
const PATIENCE = 30;
const SAND = new THREE.Color(0xc99a63);

/** A model that comes and goes, around its own foot. */
interface Piece { model: Model; at: THREE.Vector3; show: number; wanted: number; wait: number; solid: boolean; hard: boolean }

/** Les Trois-Gouttes: dry, made safe, connected, alive. Its work is kept, its look follows. */
export class Relay implements Part {
  readonly mood = new Mood();
  work: Work;
  state: Renewal = 0;
  /** What the shade of the land asks for: 1 = all the sand. */
  sand = 1;
  readonly talk: Talk;
  readonly objective: Objective;
  /** Lamps, 0..1. */
  power = 0;
  private drawnSand = 1;
  private readonly materials: Materials;
  private readonly bones: Model;
  private readonly pieces = new Map<string, Piece>();
  private readonly gifts: Piece[] = [];
  private readonly stream: Stream;
  private readonly tank: RAPIER.RigidBody;
  private readonly tankModel: Model;
  private readonly tankHitch: Hitch;
  private readonly wheel: Model;
  private readonly jarModel: Model;
  private readonly rotor: THREE.Group;
  private readonly folk: Record<'baker' | 'mender' | 'bucket' | 'keeper', Folk>;
  private readonly spots: Record<'pump' | 'valve' | 'crates' | 'break' | 'sill' | 'hook' | 'tank' | 'spring', THREE.Vector3>;
  private readonly said = new Set<string>();
  readonly memory: Memory;
  private readonly spare = new THREE.Vector3();
  private flood = -1; // s since everything is connected
  private walkTo: { who: Folk; to: THREE.Vector3; then?: () => void } | null = null;
  private smoke = 0;
  private leads = true;
  readonly center: THREE.Vector3;
  private near = false;
  private tied = true;
  private turning = 0;
  private evening = false;

  constructor(private readonly arena: Arena, private readonly options: RelayOptions) {
    const { site, winch, belt } = options, { mood } = this, { at, heading } = site;
    this.center = at.clone().setY(at.y + 3);
    this.work = this.read();
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.talk = options.talk ?? new Talk(arena);
    this.memory = options.memory ?? new Memory(new Teller(this.talk), 'jpl-heard');
    this.objective = options.objective ?? new Objective(arena);
    const spot = (p: readonly number[], y = 0) => world(site, p, y);
    this.spots = { pump: spot([PLACE.pump[0], PLACE.pump[1] + 1.1], 0.9), valve: spot(PLACE.valve, ROOF + 1), crates: spot(PLACE.crates, 0.7), break: spot(PLACE.break, 0.5), sill: this.bakery(-0.9, 0.55, 0.6), hook: spot([PLACE.hook[0], PLACE.hook[1] + 0.25], ROOF + 1.22), tank: spot(PLACE.fallen, 1), spring: spot(CANAL[0], -0.3) };
    mood.uniforms.uSpring.value.set(this.spots.pump.x, this.spots.pump.z, 70);

    const whole = new Builder(false, 0.1);
    if (!options.walls) whole.at([at.x, at.y, at.z], heading, () => draw.bones(whole));
    this.bones = new Model(options.walls ?? whole, mood, this.materials);
    arena.scene.add(this.bones.group);
    this.bones.solidify(arena.world);

    const add = (name: string, p: readonly number[], y: number, turn: number, paint: (b: Builder) => void, solid = false) => { this.pieces.set(name, this.piece(p, y, turn, paint, solid)); };
    add('great roots', [0, 0], 0, 0, draw.greatRoots, true);
    add('burst', PLACE.break, 0, 0, draw.burst);
    add('ruins', [0, 0], 0, 0, draw.ruins);
    for (const left of [1, 2, 3]) add(`roots ${left}`, PLACE.pump, 0, 0, (b) => draw.pumpRoots(b, left));
    add('coupling', PLACE.break, 0.42, 0, draw.coupling);
    add('spare', PLACE.crates, 0.95, 0.5, (b) => b.at([0, 0, 0], 0, () => draw.coupling(b), 0, 0, 0.55));
    add('torn', PLACE.bakery, 0, -0.14, (b) => draw.bakeryAwning(b, true));
    add('awning', PLACE.bakery, 0, -0.14, (b) => draw.bakeryAwning(b, false));
    add('crates', PLACE.crates, 0, 0.4, (b) => { b.box(1.1, 0.7, 0.9, { color: 0x94623a, kind: 'wood' }); b.at([1.1, 0, 0.3], 0.3, () => b.box(0.8, 0.8, 0.8, { color: 0x7a5233, kind: 'wood' })); b.at([-0.9, 0, 0.5], -0.2, () => b.box(0.7, 0.5, 0.7, { color: 0x7a5233, kind: 'wood' })); }, true);
    draw.GIFTS.forEach((gift, k) => this.gifts.push({ ...this.piece([gift.at[0], gift.at[2]], gift.at[1], gift.turn ?? 0, gift.draw, !!gift.solid), wait: 0.6 + k * 0.55 }));

    const small = (paint: (b: Builder) => void) => { const b = new Builder(false, 0.1); paint(b); const model = new Model(b, mood, this.materials); arena.scene.add(model.group); return model; };
    this.wheel = small(draw.valveWheel);
    this.wheel.group.position.copy(this.spots.valve);
    this.jarModel = small(draw.jar);
    this.jarModel.group.position.copy(this.bakery(-0.9, 0.12, 0.62));
    this.rotor = new THREE.Group();
    const blades = small((b) => rotor(b, 2.1, 10));
    this.rotor.add(blades.group);
    this.rotor.position.copy(spot([3 + 0.25 * Math.sin(0.2), -33 + 0.3], 9));
    this.rotor.rotation.y = heading + 0.2;
    arena.scene.add(this.rotor);

    // The fallen tank: heavy, and it slides more than it rolls.
    this.tankModel = small(draw.fallenTank);
    const start = this.spots.tank, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading + Math.PI + 0.75), saved = this.work.tankAt;
    this.tank = arena.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, start.y + 0.25, start.z).setRotation(turn).setLinearDamping(0.5).setAngularDamping(3.5));
    if (saved) this.setTank(saved);
    this.tank.setEnabled(false);
    arena.world.createCollider(RAPIER.ColliderDesc.cylinder(1.25, 1.12).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))).setMass(720).setFriction(0.75), this.tank);
    this.tankHitch = winch.hitch({ kind: 'loose', at: start.clone(), body: this.tank, local: new THREE.Vector3(1.6, 0.3, 0), name: 'à la citerne', grasp: 2.6, pulled: () => { this.tell('tank_anchor'); } });
    belt.aim({ kind: 'anchor', at: this.spots.hook, perch: spot([PLACE.hook[0] + 1, PLACE.hook[1] - 1.7], ROOF + 0.1), reach: 22 });

    this.stream = new Stream(CANAL.map(([x, z], k) => { const p = spot([x, z], -DEEP + 0.02 - 0.0015 * k); return [p.x, p.y, p.z]; }), 1.2, 0.62, mood);
    arena.scene.add(this.stream.mesh);

    this.folk = { baker: new Folk('mushroom', mood, this.materials, 1.5), mender: new Folk('leek', mood, this.materials, 1.95), bucket: new Folk('bucket', mood, this.materials, 1.75), keeper: new Folk('onion', mood, this.materials, 1.3) };
    for (const one of Object.values(this.folk)) arena.scene.add(one.group);
    this.actions();
    this.settle();
    arena.add(this);
  }

  /** The light under the roofs, on another thread. */
  bake(): Promise<void> {
    const { builder } = this.bones, at = this.options.site.at;
    // Only what is near: the volume stays fine.
    const lamps = [...builder.lamps, ...this.gifts.flatMap(({ model }) => model.builder.lamps.map((one) => ({ ...one, at: one.at.clone().add(model.group.position) })))];
    return this.mood.bake(builder.solid.position, builder.solid.index, lamps, () => at.y, 0.34);
  }

  /** A point of the bakery, from its front. */
  private bakery(x: number, z: number, y = 0): THREE.Vector3 {
    const a = -0.14, [bx, bz] = PLACE.bakery;
    return world(this.options.site, [bx + x * Math.cos(a) + z * Math.sin(a), bz - x * Math.sin(a) + z * Math.cos(a)], y);
  }

  private piece(p: readonly number[], y: number, turn: number, paint: (b: Builder) => void, solid: boolean): Piece {
    const { site } = this.options, b = new Builder(false, 0.05), at = world(site, p, y);
    b.at([0, 0, 0], site.heading + turn, () => paint(b));
    const model = new Model(b, this.mood, this.materials);
    model.group.position.copy(at);
    model.group.visible = false;
    this.arena.scene.add(model.group);
    return { model, at, show: 0, wanted: 0, wait: 0, solid, hard: false };
  }

  private actions(): void {
    const { arena, spots } = this, { actions, sound, spray } = arena;
    actions.add({ at: spots.pump, reach: 2.6, label: 'Arracher la racine', hold: 0.9, ready: () => this.work.roots > 0, run: () => {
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
    actions.add({ at: spots.sill, reach: 2.5, label: 'Poser le bocal', ready: () => this.work.jar === 1, run: () => { this.work.jar = 2; sound.play('latch', spots.sill, 0.4, 20, 1.5); if (this.work.water) this.tell('baker_starter'); this.changed(); } });
    this.chat('fernand', this.folk.baker, 'Parler à Fernand', 2);
    this.chat('josette', this.folk.mender, 'Parler à Josette', 3, world(this.options.site, [-5.6, -3.4], 0.4)); // she is on her ladder
    if (this.options.jar !== false) actions.add({ at: arena.vehicle.body.position, reach: 3.4, weight: -0.5, label: 'Prendre le bocal de levain', ready: () => this.work.jar === 0, run: () => { this.work.jar = 1; this.changed(); } });
  }

  /** A moment of the first delivery, once: src/lore/relay.ts. */
  private tell(cue: string): void {
    if (this.said.has(cue)) return;
    this.said.add(cue);
    const word = onCue('three-drops', cue, { hour: this.arena.daylight.hour, state: this.state });
    if (word) this.memory.teller.tell(word, KEPT.has(cue));
  }
  /** Those who are awake answer when one speaks to them; when all was said, a wave. */
  private chat(who: PersonId, folk: Folk, label: string, from: Renewal, at = folk.group.position): void {
    this.arena.actions.add({
      at, reach: 2.3, weight: -0.4, label, ready: () => this.state >= from && folk.group.visible && !folk.asleep && !this.walkTo && !this.memory.teller.busy,
      run: () => { if (!this.memory.speak('three-drops', who, { hour: this.arena.daylight.hour, state: this.state, done: this.state === 3 ? DELIVERED : undefined })) folk.wave(); },
    });
  }

  // --- What is kept ----------------------------------------------------------------------------------------------

  private read(): Work { try { return { ...NOTHING, ...(this.options.key && JSON.parse(localStorage.getItem(this.options.key) ?? '{}')) }; } catch { return { ...NOTHING }; } }
  private keep(): void { if (this.options.key) try { localStorage.setItem(this.options.key, JSON.stringify(this.work)); } catch { /* private browsing */ } }

  /** 0 to 3, from the work done. */
  private reached(): Renewal { const { tank, roots, water, jar } = this.work; return water ? (jar === 2 ? 3 : 2) : tank && !roots ? 1 : 0; }

  private changed(): void {
    const { work } = this;
    if (work.tank && !work.roots && work.valve && work.part === 2 && !work.water && this.flood < 0) { this.flood = 0; this.tell('water_wait'); }
    this.keep();
    this.dress();
    const next = this.reached();
    if (next !== this.state && !(next === 3 && this.stream.front.value < this.stream.long * 0.5)) this.enter(next);
    this.guide();
  }

  private enter(state: Renewal): void {
    this.state = state;
    if (state === 3) { this.evening = true; this.tell('mender_awning'); this.tell('radio_news'); this.tell('baker_batch'); this.gifts.forEach((gift, k) => { gift.wait = 0.8 + k * 0.6; }); }
    this.dress();
    this.options.onChange?.(state);
  }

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
    this.flood = -1;
    this.evening = false;
    this.walkTo = null;
    this.stream.front.value = this.work.water ? this.stream.long + 60 : -1;
    this.dress();
    const look = LOOKS[this.state];
    this.sand = look.sand;
    this.power = look.power;
    this.mood.set({ uGrime: look.uGrime, uSandy: look.uSandy, uGrow: look.uGrow, uLife: look.uLife });
    for (const one of [...this.pieces.values(), ...this.gifts]) { one.show = one.wanted; one.wait = 0; this.pose(one); }
    this.wheel.group.rotation.y = this.work.valve ? 5 : 0;
    this.seat();
    this.drift(true);
    this.guide();
  }

  /** The people where they belong. */
  private seat(): void {
    const { baker, mender, bucket, keeper } = this.folk, { site } = this.options, alive = this.state === 3, h = site.heading;
    baker.asleep = !this.work.water;
    if (alive) baker.put(this.bakery(-0.2, 2.4), h - 0.3); else baker.put(this.bakery(0.3, -2.55, 0.05), h - 0.14);
    baker.reach = alive ? 0.85 : 0.75;
    mender.put(world(site, [-5.6, -4.05], 2.1), h + Math.PI + 0.4);
    mender.reach = 1.35; mender.busy = 0.5;
    keeper.put(world(site, [2.3, -6.4]), h + 0.15);
    bucket.reach = 0.25;
    bucket.group.visible = !this.work.water;
    mender.group.visible = keeper.group.visible = alive;
    bucket.put(world(site, [-0.6, 7.2]), h);
  }

  /** Which pieces are there. */
  private dress(): void {
    const { work, state, pieces } = this, alive = state === 3, set = (name: string, on: boolean) => { pieces.get(name)!.wanted = on ? 1 : 0; };
    set('great roots', true);
    set('burst', work.part < 2);
    set('coupling', work.part === 2);
    set('spare', work.part === 0);
    set('crates', true);
    set('ruins', state < 2);
    set('torn', !alive);
    set('awning', alive);
    for (const left of [1, 2, 3]) set(`roots ${left}`, work.roots === left);
    for (const gift of this.gifts) gift.wanted = alive ? 1 : 0;
    this.jarModel.group.visible = work.jar === 2;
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
    const { arena, work, spots, mood, stream, folk, options: { site } } = this, { focus, sound, spray } = arena, away = Math.hypot(focus.x - site.at.x, focus.z - site.at.z);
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
    if (this.evening) { // the picture is finished at dusk
      const { daylight } = arena, left = 19.35 - daylight.hour;
      if (left > 0 && daylight.hour > 6) daylight.hour += Math.min(left, dt * 0.16); else this.evening = false;
    }
    for (const one of this.pieces.values()) this.grow(one, dt);
    for (const one of this.gifts) this.grow(one, dt);

    const t = this.tank.translation(), r = this.tank.rotation();
    this.tankModel.group.position.set(t.x, t.y, t.z);
    this.tankModel.group.quaternion.set(r.x, r.y, r.z, r.w);
    if (this.turning > 0) { this.turning = Math.max(0, this.turning - dt * 0.7); this.wheel.group.rotation.y = 5 * smoothstep(1, 0, this.turning); }
    this.rotor.rotation.z += dt * (0.25 + 1.6 * this.power);

    // The water: three hiccups of mud, a silence, then the thread.
    if (this.flood >= 0) {
      const before = this.flood;
      this.flood += dt;
      for (const beat of [2.4, 3.3, 4.6]) if (before < beat && this.flood >= beat) {
        sound.play('puddle-1', spots.spring, 0.9, 30, 0.7 + beat * 0.05);
        for (let k = 0; k < 5; k++) spray.puff(this.spare.copy(spots.spring), new THREE.Vector3(Math.cos(site.heading) * (1.5 + k * 0.4), 1.2, -Math.sin(site.heading) * (1.5 + k * 0.4)), SAND, 0.3, 0.8, 1, 0.8, 4);
      }
      if (this.options.foot && before < PATIENCE && this.flood >= PATIENCE) { this.tell('water_hint'); this.guide(); }
      if (this.flood > 6 && (!this.options.foot || this.wading())) { this.flood = -1; work.water = true; stream.front.value = 0; this.memory.teller.hush(); this.tell('water_back'); this.keep(); this.guide(); sound.play('puddle-2', spots.spring, 1, 40, 0.8); }
    }
    if (stream.front.value >= 0 && stream.front.value < stream.long + 60) {
      const before = stream.front.value, now = stream.front.value = before + dt * FLOW * (before > stream.long ? 4 : 1), passed = (m: number) => before < m && now >= m;
      if (passed(9)) this.changed();
      if (passed(24)) { folk.baker.asleep = false; this.tell('baker_wakes'); this.tell('baker_date'); }
      if (passed(stream.long * 0.5) && work.jar === 2) this.changed();
    }
    stream.update(dt);
    if (stream.mesh.visible) sound.loop('relay water', 'water', this.closest(focus), 0.32, 9);

    this.live(dt);
    if (!this.options.memory) this.memory.teller.update(dt);
    if (away < RADIUS + 20 && !this.near) { this.near = true; if (!work.water) this.tell('relay_arrival'); }
    if (this.near && !work.water) {
      if (!work.tank && focus.distanceTo(spots.tank) < 13) this.tell('tank_found');
      if (work.roots && work.tank && focus.distanceTo(spots.pump) < 5) this.tell('roots_seen');
      if (!work.valve && work.tank && !work.roots && focus.distanceTo(spots.hook) < 16) this.tell('valve_seen');
      if (work.part === 0 && focus.distanceTo(spots.break) < 4 && work.valve) this.tell('part_missing');
      if (focus.distanceTo(spots.sill) < 5) this.tell('relay_baker');
      if (focus.distanceTo(folk.bucket.group.position) < 7 && arena.hero.out) this.tell('relay_bucket');
    }
  }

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
    const { folk: { baker, bucket, mender, keeper }, options: { site }, arena } = this, alive = this.state === 3;
    if (bucket.group.visible) {
      // To the tap, to the dead tree, and back, for eleven years.
      const clock = this.mood.uniforms.uClock.value, lap = (clock * 0.045) % 1, there = lap < 0.5 ? smoothstep(0.06, 0.46, lap) : 1 - smoothstep(0.56, 0.96, lap);
      const x = -0.6 + 6.3 * there, z = 7.2 - 15.4 * there, wave = Math.sin(there * Math.PI) * 1.2;
      world(site, [x + wave - 2, z], 0, this.probe);
      this.probe.y = arena.terrain.height(this.probe.x, this.probe.z);
      const heading = site.heading + (lap < 0.5 ? Math.PI - 0.4 : -0.4), turned = Math.atan2(Math.sin(heading - bucket.group.rotation.y), Math.cos(heading - bucket.group.rotation.y));
      bucket.group.position.copy(this.probe);
      bucket.group.rotation.y += turned * Math.min(1, dt * 3);
      if (this.work.water && this.stream.front.value > 16) { bucket.group.scale.multiplyScalar(Math.exp(-dt * 1.4)); if (bucket.group.scale.x < 0.12) bucket.group.visible = false; }
    }
    if (alive && !mender.group.visible) {
      mender.group.visible = keeper.group.visible = true;
      baker.put(this.bakery(3.1, 0.7), site.heading - 0.3);
      this.walkTo = { who: baker, to: this.bakery(-0.2, 2.4) };
    }
    if (this.walkTo) {
      const { who, to } = this.walkTo, gap = this.probe.subVectors(to, who.group.position), far = gap.length();
      if (far < 0.08) { this.walkTo = null; who.group.rotation.y = site.heading - 0.3; } else { who.group.position.addScaledVector(gap, Math.min(1, (0.9 * dt) / far)); who.group.rotation.y = Math.atan2(gap.x, gap.z); }
    }
    for (const one of Object.values(this.folk)) if (one.group.visible) one.update(dt);
    if (alive && (this.smoke -= dt) < 0) { // the oven draws
      this.smoke = 0.35;
      this.arena.spray.puff(this.bakery(-1.6, -4, 4.9), new THREE.Vector3(0.35, 1.1, 0.1), new THREE.Color(0.85, 0.82, 0.78), 0.35, 4.5, 1.6, 0.3, -0.05);
    }
  }

  private drift(now = false): void {
    if (!now && Math.abs(this.drawnSand - this.sand) < STEP && !(this.sand === LOOKS[this.state].sand && this.drawnSand !== this.sand)) return;
    this.drawnSand = this.sand;
    this.options.refresh(this.options.site.at.x, this.options.site.at.z, RADIUS * 0.72);
  }

  private grow(one: Piece, dt: number): void {
    if (one.show === one.wanted) return;
    if (one.wanted && one.wait > 0) { one.wait -= dt; return; }
    if (one.show === 0 && one.wanted) {
      const { spray, sound } = this.arena;
      sound.play('thud', one.at, 0.35, 25, 1.1 + Math.random() * 0.4);
      for (let k = 0; k < 5; k++) { const a = k * 1.26; spray.puff(this.spare.copy(one.at).setY(one.at.y + 0.2), new THREE.Vector3(Math.sin(a) * 1.6, 0.7, Math.cos(a) * 1.6), SAND, 0.4, 0.9, 1.4, 0.35, 0.3); }
    }
    one.show = THREE.MathUtils.clamp(one.show + (one.wanted ? dt : -dt) / 0.55, 0, 1);
    this.pose(one);
  }
  private pose(one: Piece): void {
    const { group } = one.model, t = one.show, bounce = t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 9) * Math.exp(-t * 4.6);
    group.visible = t > 0;
    if (t > 0) group.scale.setScalar(Math.max(0.01, bounce));
    if (!one.solid) return;
    if (t === 1 && !one.hard) { one.model.solidify(this.arena.world); one.hard = true; } else if (t === 0 && one.hard) { one.model.soften(this.arena.world); one.hard = false; }
  }

  dispose(): void {
    const { world: physics } = this.arena;
    this.bones.dispose(physics);
    for (const one of [...this.pieces.values(), ...this.gifts]) one.model.dispose(physics);
    for (const one of Object.values(this.folk)) one.dispose();
    for (const one of [this.wheel, this.jarModel, this.tankModel]) one.dispose();
    this.options.winch.unhitch(this.tankHitch);
    physics.removeRigidBody(this.tank);
    this.stream.dispose();
    this.rotor.removeFromParent();
    this.mood.dispose();
  }
}
