import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import * as parts from '../architecture/garage-parts';
import { BAY, BED, CROWN, DESK, FLOWER, GATE, HALL, HAT, HATCH, MAP, SIGN, type Souvenir, SOUVENIRS, type Spot, SWITCH, WING } from '../architecture/garage-parts';
import { Mood, receiveVolume } from '../architecture/material';
import { Builder } from '../architecture/mesh';
import { Model } from '../architecture/model';
import type { Action } from '../labs/actions';
import type { Arena, Part } from '../labs/contract';
import type { Realm } from '../realm';
import { Frame, mover, moving } from './frame';
import { Gate, RAIL, railAt } from './gate';
import { Lift } from './lift';
import { Papers, Poster } from './papers';
import { Wireless } from './radio';
import { type MapNotes, wallMap } from './wall-map';

export { wallMap, type MapNotes } from './wall-map';
export type { Souvenir } from '../architecture/garage-parts';

export interface GarageOptions {
  /** The middle of the big door, on the ground. y is taken from `ground` if given. */
  at: { x: number; y?: number; z: number };
  /** Where the door looks. */
  heading: number;
  /** Height of the land. Expected to be flat around: 15 m to the left, 9 m to the right, 15 m behind, 6 m before. */
  ground?(x: number, z: number): number;
  /** Given by who wants to shade its ground with it. */
  mood?: Mood;
  /** Drawn on the wall as soon as it is there. */
  realm?: Realm | null | Promise<Realm | null>;
  map?: MapNotes;
  /** What Pete brought back: everything if missing. */
  souvenirs?: readonly Souvenir[];
  /** Closed if missing. */
  open?: boolean;
}
export interface Place { at: THREE.Vector3; heading: number }
type View = 'map' | 'bed';

const NIGHT = { from: 19, to: 5.5, morning: 7, evening: 20.5 }, SLEEP = 6.5; // h, s
const LIE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
const FAR = 140; // m, beyond which nothing moves
const quarter = (yaw: number) => yaw * (Math.PI / 2);

/** The garage of Pete, at a place of any arena: its walls, its door, its lift, its lamps, and all that can be done there. */
export class Garage implements Part {
  readonly mood: Mood;
  readonly frame: Frame;
  readonly gate: Gate;
  readonly lift: Lift;
  /** Where things are, in the world: for a story, a marker, a camera. Feet on the floor. */
  readonly spots: Record<'bay' | 'gateIn' | 'gateOut' | 'hatchIn' | 'hatchOut' | 'bed' | 'desk' | 'phone' | 'radio' | 'map' | 'parcels' | 'souvenirs' | 'bench', Place>;
  /** Light worked out, map drawn. */
  readonly ready: Promise<void>;
  /** False: nothing is offered under the key, a scene is playing. */
  offers = true;
  /** A night went by. */
  onSleep: ((hours: number) => void) | null = null;
  private readonly model: Model;
  private readonly group = new THREE.Group();
  private readonly papers: Papers;
  private readonly poster: Poster;
  private readonly wireless: Wireless;
  private readonly glass: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly rotor: THREE.Mesh;
  private readonly hatch: { mesh: THREE.Mesh; body: RAPIER.RigidBody; open: boolean; angle: number };
  private readonly actions: Action[] = [];
  private lamps = true;
  private forced = false; // lit by hand in full daylight
  private view: View | null = null;
  private viewed = 0; // 0..1
  private readonly stood = new THREE.Vector3();
  private night: { time: number; from: number; hours: number } | null = null;
  private readonly spare = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly eye = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly aim = new THREE.Matrix4();
  private readonly feeler = new RAPIER.Ball(0.3);
  private back = Infinity; // m between the vehicle and its camera, inside
  private readonly deck: ((x: number, z: number, y: number) => number | undefined) | null;
  private gone = false;

  constructor(private readonly arena: Arena, private readonly options: GarageOptions) {
    const { at, heading, ground } = options, { scene, world } = arena, level = at.y ?? ground?.(at.x, at.z) ?? arena.terrain.height(at.x, at.z);
    const frame = this.frame = new Frame(new THREE.Vector3(at.x, level, at.z), heading), mood = this.mood = options.mood ?? new Mood().set({ uGrime: 0.3, uSandy: 0.25 });
    // The light of the walls is looked up with the place in the world: the building is drawn there at once.
    const b = new Builder(false, 0.12), owned = options.souvenirs ?? (Object.keys(SOUVENIRS) as Souvenir[]);
    b.at([at.x, level, at.z], heading, () => {
      parts.building(b); parts.workshop(b); parts.storage(b); parts.souvenirs(b, owned); parts.quarters(b);
      parts.gateRails(b, railAt, RAIL);
    });
    this.model = new Model(b, mood);
    this.model.solidify(world);
    const [wall] = this.model.materials;
    this.gate = new Gate(arena, frame, mood, wall, options.open ?? false);
    this.lift = new Lift(arena, frame, mood, wall);
    this.papers = new Papers(mood, papersOf(owned));
    this.poster = new Poster(mood, document.createElement('canvas'), MAP);
    const own = new THREE.Group(); // drawn in the frame of the garage
    own.position.copy(frame.at);
    own.quaternion.copy(frame.turn);
    own.add(this.papers.mesh, this.poster.mesh);

    this.glass = new THREE.Mesh(new THREE.LatheGeometry(CROWN.map(([r, y]) => new THREE.Vector2(r - 0.05, y)), 32), new THREE.MeshStandardMaterial({ color: 0xbfe0dc, roughness: 0.12, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffa13d, emissiveIntensity: 0 }));
    const hat = new THREE.Group();
    hat.position.set(...HAT.at);
    hat.rotation.set(HAT.pitch, 0, HAT.roll, 'YXZ');
    hat.add(this.glass);
    this.rotor = moving(mood, wall, parts.flower);
    const stalk = new THREE.Group();
    stalk.position.set(...FLOWER);
    stalk.rotation.set(-0.35, 0.62, 0, 'YXZ');
    stalk.add(this.rotor);
    own.add(hat, stalk);
    const door = moving(mood, wall, parts.hatchDoor), body = mover(world, [HATCH.w / 2, HATCH.h / 2, 0.04], [HATCH.w / 2, HATCH.h / 2, 0]);
    this.hatch = { mesh: door, body, open: false, angle: 0 };
    this.swing(0);
    body.setTranslation(door.position, true);
    body.setRotation(door.quaternion, true);
    this.group.add(this.model.group, this.gate.group, this.lift.group, own, door);
    scene.add(this.group);

    const place = (x: number, z: number, facing: number, y: number = HALL.floor): Place => ({ at: frame.out(x, y, z), heading: heading + facing });
    this.spots = {
      bay: place(0, BAY.z, Math.PI), gateIn: place(GATE.w / 2 + 0.42, -1.3, 0), gateOut: place(GATE.w / 2 + 0.5, 1.1, Math.PI, 0), hatchIn: place(HATCH.x, WING.front - 1.4, 0), hatchOut: place(HATCH.x, WING.front + 1, Math.PI, 0),
      bed: place(BED[0] + 0.5, BED[2] + 1.0, Math.PI), desk: place(DESK[0] - 0.1, DESK[2] - 1.35, 0), phone: place(DESK[0] + 0.75, DESK[2] - 1.0, 0), radio: place(DESK[0] - 0.65, DESK[2] - 1.0, 0),
      map: place(0, MAP.at[2] + 1.7, Math.PI), parcels: place(-3.75, -11.2, Math.PI), souvenirs: place(3.8, -11.4, Math.PI), bench: place(3.6, -6.2, quarter(1)),
    };
    this.wireless = new Wireless(arena.sound, frame.out(DESK[0] - 0.62, 1, DESK[2] + 0.12));
    this.offer();

    const { decks } = arena.terrain as unknown as { decks?: ((x: number, z: number, y: number) => number | undefined)[] }, p = new THREE.Vector3();
    this.deck = decks ? (x, z, y) => {
      frame.into(p.set(x, y, z), p);
      const hall = Math.abs(p.x) < HALL.w / 2 && p.z < -0.05 && p.z > -HALL.d, wing = p.x > WING.from && p.x < WING.to && p.z < WING.front && p.z > WING.back;
      return (hall || wing) && p.y > -0.7 && p.y < 5 ? level + HALL.floor : undefined;
    } : null;
    if (this.deck) decks!.push(this.deck);
    this.ready = Promise.all([this.model.bake(ground ?? (() => level), 0.16), this.drawMap()]).then(() => {});
    arena.add(this);
  }

  // --- For who tells a story ---------------------------------------------------------------------------------------

  openDoor(): void { this.gate.set(true); }
  closeDoor(): boolean { return this.gate.set(false); }
  openHatch(open = true): void { if (open !== this.hatch.open) this.arena.sound.play('creak', this.spots.hatchIn.at, 0.6, 7); this.hatch.open = open; }
  raise(up = true): boolean { return this.lift.set(up); }
  light(on: boolean): void { this.lamps = on; this.forced = on; }
  get lit(): boolean { return this.lamps; }
  playRadio(on: boolean): void { this.wireless.on = on; }
  get radio(): boolean { return this.wireless.on; }
  get asleep(): boolean { return !!this.night; }
  /** The vehicle in its bay, at rest, nose to the wall. The sky is hidden here: `vehicle.deliver` would refuse. */
  park(): void {
    const { vehicle } = this.arena, { chassis } = vehicle, still = { x: 0, y: 0, z: 0 };
    if (this.lift.up) return;
    chassis.setTranslation(this.frame.out(0, HALL.floor + 0.12, BAY.z, this.spare), true);
    chassis.setRotation(this.turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, this.spots.bay.heading), true);
    chassis.setLinvel(still, true);
    chassis.setAngvel(still, true);
    vehicle.capture();
    vehicle.capture();
    vehicle.sync(1);
  }
  /** Within its walls, or under its hat. */
  covers(at: { x: number; y: number; z: number }): boolean { const p = this.frame.into(at, this.spare); return p.y < 6 && p.y > -1 && ((Math.abs(p.x) < HALL.w / 2 && p.z < 0 && p.z > -HALL.d) || (p.x > WING.from && p.x < WING.to && p.z < WING.front && p.z > WING.back)); }
  /** Draws the map again: another realm, places found since. */
  async drawMap(realm = this.options.realm, notes = this.options.map): Promise<void> {
    await wallMap((await realm) ?? null, notes, this.poster.canvas, () => { if (!this.gone) this.poster.refresh(); }, () => this.gone);
  }

  sleep(): void {
    if (this.night || !this.arena.hero.out) return;
    const { hour } = this.arena.daylight, late = hour > NIGHT.from || hour < NIGHT.to, until = late ? NIGHT.morning : NIGHT.evening;
    this.night = { time: 0, from: hour, hours: (until - hour + 24) % 24 };
    this.arena.controls.enabled = false;
    this.show('bed');
    this.arena.sound.play('cloth', this.spots.bed.at, 0.7, 6);
  }

  // --- What Pete is offered ----------------------------------------------------------------------------------------

  private offer(): void {
    const { frame, spots } = this, { hero } = this.arena;
    const add = (at: THREE.Vector3, reach: number, label: Action['label'], run: () => void, more: Partial<Action> = {}) => this.actions.push(this.arena.actions.add({ at, reach, label, run, ...more, ready: () => this.offers && !this.night && (!this.view || label === mapLabel) && (more.ready?.() ?? true) }));
    const mapLabel = () => (this.view ? 'Reculer' : 'Regarder la carte');
    const gate = () => (this.gate.open ? 'Fermer la porte' : 'Ouvrir la porte'), turn = () => { this.gate.set(!this.gate.open); };
    for (const z of [0.35, -HALL.wall - 0.35]) add(frame.out(GATE.w / 2 + 0.42, 0.5, z), 1.35, gate, turn);
    add(frame.out(0, 0.6, GATE.z), 22, gate, turn, { who: 'vehicle', ready: () => { const p = frame.into(hero.position, this.spare); return Math.abs(p.x) < 4.5 && p.z > -12 && Math.abs(this.arena.vehicle.speed) < 12; } });
    add(frame.out(BAY.post + 0.5, 0.5, BAY.z), 1.5, () => (this.lift.up ? 'Descendre le pont' : 'Monter le pont'), () => { this.lift.set(!this.lift.up); }, { ready: () => this.lift.up || this.lift.ready() });
    add(frame.out(SWITCH[0], 0.6, SWITCH[2]), 1.35, () => (this.lamps ? 'Éteindre les lampes' : 'Allumer les lampes'), () => { this.light(!this.lamps); this.arena.sound.play('latch', frame.out(...SWITCH, this.spare), 0.5, 5, 1.7); });
    add(spots.radio.at, 1.0, () => (this.radio ? 'Éteindre la radio' : 'Allumer la radio'), () => { this.playRadio(!this.radio); this.arena.sound.play('latch', spots.radio.at, 0.4, 4, 1.9); });
    add(frame.out(0, 0.6, MAP.at[2] + 1.1), 2, mapLabel, () => this.show(this.view ? null : 'map'));
    add(frame.out(BED[0], 0.5, BED[2] + 0.6), 1.6, () => { const { hour } = this.arena.daylight; return hour > NIGHT.from || hour < NIGHT.to ? 'Dormir jusqu’au matin' : 'Dormir jusqu’au soir'; }, () => this.sleep(), { hold: 0.8 });
    add(frame.out(HATCH.x, 0.5, HATCH.z), 1.45, () => (this.hatch.open ? 'Fermer' : 'Ouvrir'), () => this.openHatch(!this.hatch.open));
  }
  private show(view: View | null): void { if (view) this.view = view; else this.view = null; this.stood.copy(this.arena.hero.position); if (view) this.viewed = 0; }

  // --- Life --------------------------------------------------------------------------------------------------------

  step(dt: number): void {
    this.gate.step(dt);
    this.lift.step(dt);
    const { hatch } = this, goal = hatch.open ? 1.75 : 0;
    if (hatch.angle === goal) return;
    const next = hatch.angle + Math.sign(goal - hatch.angle) * Math.min(Math.abs(goal - hatch.angle), dt * 2.6);
    // Somebody in the way: it waits.
    const p = this.frame.into(this.arena.hero.position, this.spare).setY(0), x = p.x - (HATCH.x - HATCH.w / 2), z = p.z - HATCH.z, away = Math.hypot(x, z);
    if (this.arena.hero.out && away < HATCH.w + 0.25) { const off = Math.atan2(-z, x) - next; if (Math.abs(off) * away < 0.42) return; }
    this.swing(next);
    hatch.body.setNextKinematicTranslation(hatch.mesh.position);
    hatch.body.setNextKinematicRotation(hatch.mesh.quaternion);
  }
  private swing(angle: number): void {
    const { mesh } = this.hatch;
    this.hatch.angle = angle;
    this.frame.out(HATCH.x - HATCH.w / 2, HALL.floor, HATCH.z, mesh.position);
    mesh.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, this.frame.heading + angle);
  }

  update(dt: number, alpha: number): void {
    const { arena, mood } = this, { uClock, uPower } = mood.uniforms, { night } = arena.daylight;
    const auto = Math.min(1, 0.38 + night * 0.7), wanted = !this.lamps ? 0 : this.forced ? Math.max(0.8, auto) : auto;
    uPower.value += (wanted - uPower.value) * (1 - Math.exp(-7 * dt));
    this.glass.material.emissiveIntensity = Math.max(0, uPower.value - 0.22) * night * 0.55;
    if (arena.focus.distanceToSquared(this.frame.at) > FAR ** 2) { this.wireless.update(arena.camera.position); return; }
    uClock.value = (uClock.value + dt) % 3600;
    this.rotor.rotation.z = (this.rotor.rotation.z + dt * 0.7) % (Math.PI * 2);
    this.gate.draw(alpha);
    this.lift.draw(alpha);
    this.wireless.update(arena.camera.position);
    if (this.night) this.dream(dt);
    if (this.view) this.frameView(dt);
    else if (!arena.hero.out && arena.controls.enabled && !arena.sound.inside) this.closeIn(dt);
    else this.back = Infinity;
  }

  /** The hours go by while he lies there. */
  private dream(dt: number): void {
    const own = this.night!, { hero, daylight, controls } = this.arena, { root } = hero.figure;
    own.time += dt;
    const t = Math.min(1, Math.max(0, (own.time - 0.9) / (SLEEP - 1.8))), k = t * t * (3 - 2 * t);
    daylight.hurry((own.from + own.hours * k) % 24, 1);
    this.frame.out(BED[0] + 0.62, 0.93 + 0.012 * Math.sin(own.time * 1.9), BED[2] + 0.05 * Math.sin(own.time * 1.1), root.position);
    root.quaternion.copy(this.frame.turn).multiply(LIE);
    hero.figure.shadow.visible = false;
    if (own.time < SLEEP) return;
    this.night = null;
    root.rotation.set(0, 0, 0);
    controls.enabled = true;
    hero.stand(this.spots.bed.at, this.spots.bed.heading);
    this.show(null);
    this.onSleep?.(own.hours);
  }

  /** The camera leaves his shoulder for the map, or for the hammock. */
  private frameView(dt: number): void {
    const { camera, hero } = this.arena, { frame, eye, look } = this;
    if (this.view === 'map' && (hero.position.distanceToSquared(this.stood) > 0.12 || !hero.out)) { this.view = null; hero.figure.show(true); return; }
    this.viewed = Math.min(1, this.viewed + dt / 0.7);
    const k = this.viewed * this.viewed * (3 - 2 * this.viewed);
    if (this.view === 'map') {
      // Far enough for its whole width.
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), away = Math.max((MAP.h * 0.54) / half, (MAP.w * 0.53) / (half * camera.aspect));
      frame.out(MAP.at[0], MAP.at[1], MAP.at[2] + away, eye);
      frame.out(...MAP.at, look);
      hero.figure.show(k < 0.5); // he would stand in front of it
    } else { frame.out(BED[0] + 1.75, 2.15, BED[2] + 3.1, eye); frame.out(BED[0] - 0.25, 1.15, BED[2], look); }
    this.turn.setFromRotationMatrix(this.aim.lookAt(eye, look, THREE.Object3D.DEFAULT_UP));
    camera.position.lerp(eye, k);
    camera.quaternion.slerp(this.turn, k);
  }

  /** Walls between the vehicle and its camera: it comes closer. */
  private closeIn(dt: number): void {
    const { camera, vehicle, world, hero } = this.arena, p = this.frame.into(vehicle.body.position, this.spare);
    if (p.x < -14 || p.x > 9 || p.z < -16 || p.z > 11) { this.back = Infinity; return; }
    const from = this.look.copy(vehicle.body.position).setY(vehicle.body.position.y + 1.75), way = this.eye.copy(camera.position).sub(from), long = way.length();
    const hit = world.castShape(from, NO_TURN, way.divideScalar(long), this.feeler, 0, long, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, hero.character.collider, vehicle.chassis);
    const free = hit ? Math.max(1.2, hit.time_of_impact) : long;
    this.back = Math.min(this.back, long);
    this.back = free < this.back ? free : this.back + (free - this.back) * (1 - Math.exp(-3 * dt));
    camera.position.copy(from).addScaledVector(way, this.back);
  }

  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    const { arena } = this, { character } = arena.hero;
    character.support = character.struck = null; // he may have stood on what goes away
    for (const action of this.actions) arena.actions.remove(action);
    if (this.night) { arena.controls.enabled = true; arena.hero.figure.root.rotation.set(0, 0, 0); }
    if (this.view === 'map') arena.hero.figure.show(true);
    if (this.deck) { const { decks } = arena.terrain as unknown as { decks: unknown[] }; decks.splice(decks.indexOf(this.deck), 1); }
    this.gate.dispose();
    this.lift.dispose();
    this.wireless.dispose();
    this.papers.dispose();
    this.poster.dispose();
    arena.world.removeRigidBody(this.hatch.body);
    for (const { geometry } of [this.hatch.mesh, this.rotor, this.glass]) geometry.dispose();
    this.glass.material.dispose();
    this.model.dispose(arena.world);
    if (!this.options.mood) this.mood.dispose();
    this.group.removeFromParent();
    arena.remove(this);
  }
}
const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };

/** Pete and his vehicle take the shade of the roofs and the light of the lamps too. Once, before the first image: their materials follow this mood alone. */
export function underLamps(mood: Mood, ...roots: THREE.Object3D[]): void {
  const done = new Set<THREE.Material>();
  for (const root of roots) root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const material of [o.material].flat() as THREE.Material[]) {
      if (done.has(material) || !(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) continue;
      done.add(material);
      const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
      material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); receiveVolume(shader, mood); };
      material.customProgramCacheKey = () => `${key}-lamps`;
      material.defines = { ...material.defines, LAMPLIT: 1 };
      material.needsUpdate = true;
    }
  });
}

export const buildGarage = (arena: Arena, options: GarageOptions): Garage => new Garage(arena, options);

function papersOf(owned: readonly Souvenir[]): [string, Spot][] {
  const right = HALL.w / 2 - HALL.wall - 0.04, left = -right, board = WING.from + 0.415, F = HALL.floor;
  return [
    ['sign', { at: SIGN, w: 2.6, h: 0.65, yaw: 0 }],
    ['hours', { at: [-6.05, 1.55, WING.front + 0.03], w: 0.42, h: 0.35, yaw: 0 }],
    // Six months out of six: he is the only one who delivers.
    ['best', { at: [left, 2.98, -9.6], w: 1.7, h: 0.21, yaw: quarter(1) }],
    ...Array.from({ length: 6 }, (_, k): [string, Spot] => [`month${k}`, { at: [left, k < 3 ? 2.5 : 1.8, -9.02 - (k % 3) * 0.58], w: 0.48, h: 0.62, yaw: quarter(1) }]),
    ['plate', { at: [right, 2.98, -5.6], w: 0.6, h: 0.25, yaw: quarter(-1) }], ['plate2', { at: [right, 2.98, -6.5], w: 0.6, h: 0.25, yaw: quarter(-1) }],
    ...Object.keys(SOUVENIRS).filter((name) => owned.includes(name as Souvenir)).flatMap((name, k): [string, Spot][] => [
      [name, { at: [board, k < 3 ? 2.12 : 1.72, -4.72 - (k % 3) * 0.44], w: 0.38, h: 0.264, yaw: quarter(1) }],
      [`tag-${name}`, { at: [3.8 + ((k % 3) - 1) * 0.78, k < 3 ? F + 0.93 : F + 1.742, -12.6 + (k < 3 ? 0.335 : 0.455)], w: 0.34, h: 0.068, yaw: 0 }],
    ]),
    ['slip', { at: [DESK[0] + 0.52, F + 0.829, DESK[2] - 0.12], w: 0.2, h: 0.27, yaw: Math.PI + 0.2, pitch: -Math.PI / 2 }],
    ['letter0', { at: [DESK[0] + 0.12, F + 0.828, DESK[2] - 0.02], w: 0.2, h: 0.26, yaw: Math.PI - 0.25, pitch: -Math.PI / 2 }], ['letter1', { at: [DESK[0] - 0.32, F + 0.828, DESK[2] - 0.2], w: 0.19, h: 0.25, yaw: Math.PI + 0.4, pitch: -Math.PI / 2 }],
  ];
}
