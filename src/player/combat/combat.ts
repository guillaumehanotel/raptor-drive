import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { WorldAudio, WorldSound } from '../../audio/world';
import type { Gilbert } from '../../gilbert';
import type { Props } from '../../props';
import type { Spray } from '../../spray';
import type { Terrain } from '../../terrain';
import type { Zombies } from '../../zombies';
import type { Animator } from '../animation';
import { VIEW, type WalkCamera } from '../camera';
import type { Effects } from '../effects';
import type { Figure } from '../figure';
import { CombatHud } from './combat-hud';
import { type Aiming, DUEL, GunPose } from './gun-animation';
import { GunEffects } from './gun-effects';
import { type Flourish, GUN, Revolver, type Shot, type Trigger, type WeaponState } from './revolver';
import { type Impact, LIGHT, Targeting } from './targeting';
import type { WeaponModel } from './weapon-model';

/** How the gun finds its way by itself. */
export const AIM = {
  eye: 0.72, aside: 0.2, // m above his feet, m to his right: where the barrel is
  rate: 23, most: 17, // 1/s, rad/s: from one of them to the next, well within the time of a shot
  aligned: 0.16, // rad: closer than this, it goes off
  reach: DUEL.twist.most + 0.35, // rad between his legs and the gun: beyond, he has to turn first
  intent: 0.75, // s after a shot during which his chest stays on it
  hurry: 2.6, // m/s: he puts it away running
  highest: 0.95, // rad
};
const BLOW = { speed: 3.2, most: 140, load: 0.9 }; // m/s and N·s given to what would fall, and the share more for each one that weighs on it
const KICK = { fanned: 0.006, single: 0.009, last: 0.014 }; // rad, the picture
const JOLT = { fanned: 0.3, single: 0.36, last: 0.75 }; // the motors of the gamepad
const RARE = 40; // s between two of his little ways
const SHOTS = ['gun-shot-1', 'gun-shot-2', 'gun-shot-3', 'gun-shot-4'] as const;

/** When each thing is heard: s, sound, level, rate. On the clock of the gun, never on another one. */
type Cue = [number, WorldSound, number, number?];
const RELOAD: Cue[] = [[0.11, 'gun-open', 0.4], [0.19, 'gun-shells', 0.5], [0.61, 'gun-load', 0.42], [0.69, 'gun-load', 0.34, 1.15], [0.78, 'gun-spin', 0.42], [0.92, 'gun-close', 0.5]];
const TIDY: Cue[] = [RELOAD[0], [0.62, 'gun-load', 0.36, 1.1], RELOAD[4], RELOAD[5]];
const STOW: Record<Flourish, Cue[]> = {
  quick: [[0.14, 'gun-holster', 0.55, 1.1]],
  classic: [[0.12, 'gun-twirl', 0.5, 0.85], [0.62, 'gun-holster', 0.6]],
  double: [[0.12, 'gun-twirl', 0.5, 0.95], [0.32, 'gun-twirl', 0.45, 1.05], [0.62, 'gun-twirl', 0.5, 0.95], [1.02, 'gun-holster', 0.6]],
  clumsy: [[0.14, 'gun-twirl', 0.45, 0.9], [0.55, 'gun-open', 0.3, 0.7], [0.79, 'gun-open', 0.34, 0.62], [1.29, 'gun-holster', 0.6, 0.9]],
  blow: [[0.52, 'gun-blow', 0.6], [1.12, 'gun-twirl', 0.4], [1.46, 'gun-holster', 0.6]],
  admire: [[0.34, 'gun-spin', 0.22, 0.7], [0.72, 'gun-spin', 0.16, 0.6], [1.2, 'gun-twirl', 0.4], [1.36, 'gun-holster', 0.6]],
};
const NONE: Cue[] = [];

export interface Range {
  world: RAPIER.World;
  terrain: Terrain;
  camera: THREE.PerspectiveCamera;
  spray: Spray;
  sound: WorldAudio;
  weather: { gust: number; direction: THREE.Vector2; wet: number };
  zombies: Zombies;
  gilbert: Gilbert;
  props: Props;
}
/** What the legs say, at each step of the physics. */
export interface Stance { at: THREE.Vector3; heading: number; speed: number }

const { clamp } = THREE.MathUtils;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** One shot, from the step that decided it to the image that shows it. */
interface Told { shot: Shot; impact: Impact; direction: THREE.Vector3 }

/**
 * Pete's gun, whole: the button, the choice of the enemy, the shot and what it does. A shot is decided once, in a step of
 * the physics; its fire, its noise, its kick and its smoke are shown by the image that follows, from the barrel as drawn.
 */
export class Combat {
  readonly gun = new Revolver();
  readonly targeting: Targeting;
  readonly pose: GunPose;
  readonly effects: GunEffects;
  readonly hud = new CombatHud();
  /** Where the gun points, rad. */
  yaw = 0;
  pitch = 0;
  /** Shots, hits and victims since the start, for the checks. */
  readonly tally = { shots: 0, hits: 0, victims: 0, six: 0 };
  /** 0..1, for the motors: taken by who reads it. */
  jolt = 0;

  private held = false;
  private tapped = false;
  private live = false;
  private wasYaw = 0;
  private wasPitch = 0;
  private cue = 0;
  private cocked = false;
  private breath = false;
  private cases = 0;
  private row = 0; // victims of this cylinder, one per round
  private victims = 0; // since he drew
  private clean = false; // the last cylinder was perfect
  private clock = RARE;
  private free = false; // his hands are his
  private blocked = true; // the button was already down before he could shoot: it must come up first
  private readonly told: Told[] = [];
  private readonly spareTold: Told[] = [];
  private readonly eye = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly muzzle = new THREE.Vector3();
  private readonly goal = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly push = new THREE.Vector3();
  private readonly trigger: Trigger = { held: false, tapped: false, aligned: false, hurried: false };
  private readonly aiming: Aiming = { heading: 0, yaw: 0, pitch: 0, ahead: 0, speed: 0, free: false, eager: false };

  constructor(private readonly range: Range, private readonly figure: Figure, private readonly weapon: WeaponModel, private readonly animator: Animator, private readonly view: WalkCamera, private readonly around: Effects) {
    this.targeting = new Targeting(range.world, range.zombies, range.props);
    this.pose = new GunPose(figure, weapon, animator);
    this.effects = new GunEffects(range.spray, range.sound, range.terrain, around, figure.flash, range.weather);
    this.gun.choose = (hurried) => this.flourish(hurried);
    this.gun.onState = (state, before) => this.turned(state, before);
  }

  /** To be known by the graphics card before the first shot. */
  get samples(): THREE.Object3D[] { return [this.effects.flash, this.effects.trace]; }

  /** He is shooting, or about to: his chest belongs to the gun. */
  get intent(): boolean {
    const { gun } = this;
    return gun.out && gun.state !== 'holstering' && (this.held || gun.engaged || gun.since < AIM.intent);
  }
  /** Where his chest must be turned, or null when his legs are free. */
  get facing(): number | null { return this.intent ? this.yaw : null; }

  // --- Asked by the player ----------------------------------------------------------------------------------------

  /** The button is down, or was, and he has not answered yet. */
  get wanted(): boolean { return this.held || this.tapped; }

  /** Once per image, before the physics. `able`: he can answer; a tap that he cannot answer now is not kept for later. */
  control(active: boolean, fire: boolean, tap: boolean, able = true): void {
    if (!active) {
      if (this.live) this.gun.hush();
      this.live = this.held = this.tapped = false;
      this.blocked = true;
      return;
    }
    this.live = true;
    if (!fire) this.blocked = false;
    this.held = fire && !this.blocked;
    this.tapped = able && (this.tapped || (tap && !this.blocked));
  }

  /** One step, on his feet. */
  step(stance: Stance, dt: number): void {
    const { gun, targeting, trigger, eye } = this;
    this.clock += dt;
    this.wasYaw = this.yaw;
    this.wasPitch = this.pitch;
    this.free = true;
    if (!gun.out) {
      this.yaw = this.wasYaw = stance.heading;
      this.pitch = this.wasPitch = 0;
      if (!this.held && !this.tapped) { gun.step(dt, IDLE); return; }
    }
    eye.copy(stance.at).y += AIM.eye;
    if (gun.state !== 'holstering' || this.held || this.tapped) targeting.step(eye, this.view.yaw, this.yaw, dt);
    trigger.aligned = this.turn(stance, dt);
    trigger.held = this.held;
    trigger.tapped = this.tapped;
    trigger.hurried = stance.speed > AIM.hurry;
    if (this.held || this.tapped) gun.resume(); // `control` has seen the button come up
    this.tapped = false;
    const shot = gun.step(dt, trigger);
    if (shot) this.fire(shot);
    this.listen();
  }

  /** The gun goes to its target. True when it is there. */
  private turn({ heading }: Stance, dt: number): boolean {
    const { targeting, eye, goal, way } = this, { most, rate, reach } = AIM;
    let yaw = heading, pitch = 0, free = false;
    if (targeting.has) goal.copy(targeting.point);
    else if (this.intent || this.held || this.tapped) {
      // Nobody: where the player looks. The camera is a little above and looks a little down: that is straight on for him.
      const { view, look, from, range: { camera } } = this, toward = (out: THREE.Vector3, up: number) => out.set(Math.sin(view.yaw) * Math.cos(up), Math.sin(up), Math.cos(view.yaw) * Math.cos(up));
      toward(look, view.pitch);
      from.copy(camera.position).addScaledVector(look, Math.hypot(camera.position.x - eye.x, camera.position.z - eye.z) + 0.5);
      goal.copy(targeting.scene(eye, toward(way, view.pitch - VIEW.pitch), from, look));
    } else free = true;
    if (!free) {
      way.subVectors(goal, eye);
      const flat = Math.hypot(way.x, way.z);
      yaw = Math.atan2(way.x, way.z);
      pitch = clamp(Math.atan2(way.y, flat), -AIM.highest, AIM.highest);
      // Nothing to do but keep an eye on it: his legs go where they want.
      if (!this.intent && !this.held && Math.abs(wrap(yaw - heading)) > DUEL.twist.most) { yaw = heading; pitch = 0; }
      else yaw += Math.min(0.24, AIM.aside / Math.max(0.6, flat));
    }
    const ease = 1 - Math.exp(-rate * dt), step = most * dt;
    this.yaw = wrap(this.yaw + clamp(wrap(yaw - this.yaw) * ease, -step, step));
    this.pitch += clamp((pitch - this.pitch) * ease, -step, step);
    return Math.abs(wrap(yaw - this.yaw)) < AIM.aligned && Math.abs(pitch - this.pitch) < 1.4 * AIM.aligned && Math.abs(wrap(this.yaw - heading)) < reach;
  }

  /** The bullet: decided here, once, whatever the screen does. */
  private fire(shot: Shot): void {
    const { targeting, eye, way, tally, range: { zombies, gilbert } } = this;
    // The one he aimed at may have fallen, or hidden, since the last look.
    if (targeting.has) targeting.confirm(eye, this.view.yaw, this.yaw);
    way.subVectors(targeting.has ? targeting.point : this.goal, eye).normalize();
    const impact = targeting.follow(eye, way), { body, point } = impact;
    if (shot.number === 1) { this.row = 0; this.clean = false; }
    tally.shots++;
    if (impact.kind === 'foe') {
      const { x, y, z } = this.range.camera.position, away = Math.hypot(point.x - x, point.y - y, point.z - z);
      const done = zombies.shoot(impact.foe, point, way, this.view.yaw, 1 / (1 + (away / 26) ** 1.6), shot.last);
      if (done) { tally.hits++; this.hud.hit(); }
      if (done === 'down') { tally.victims++; this.victims++; this.row++; }
    } else if (body) {
      const mass = body.mass();
      if (mass < LIGHT && !body.isKinematic()) {
        const force = (1 + BLOW.load * Math.min(4, gilbert.struck(body))) * (shot.last ? 1.3 : 1);
        if (body.isDynamic()) body.applyImpulseAtPoint(this.push.copy(way).setY(way.y + 0.18).multiplyScalar(Math.min(mass * BLOW.speed, BLOW.most) * force), point, true);
      }
    }
    if (shot.last && this.row === GUN.rounds) { this.clean = true; tally.six++; }
    // Kept for the image: at most two may wait, on a very slow screen.
    const told = this.spareTold.pop() ?? { shot, impact: { ...impact, point: new THREE.Vector3(), normal: new THREE.Vector3() }, direction: new THREE.Vector3() };
    told.shot = shot;
    const { kind, distance, foe, collider } = impact;
    Object.assign(told.impact, { kind, distance, foe, body, collider });
    told.impact.point.copy(point);
    told.impact.normal.copy(impact.normal);
    told.direction.copy(way);
    this.told.push(told);
    this.gun.proud = this.clean;
    this.cocked = false;
  }

  // --- What he makes heard ----------------------------------------------------------------------------------------

  private turned(state: WeaponState, before: WeaponState): void {
    this.cue = 0;
    if (state === 'drawing') {
      this.victims = this.gun.warm ? this.victims : 0;
      if (!this.gun.warm) { this.say('gun-draw', 0.7); this.animator.jerk(0.5); }
    }
    if (state === 'holstered' && before === 'holstering' && this.victims > 1 && Math.random() < 0.15) this.animator.play(0); // his hat, after all that
  }

  private listen(): void {
    const { gun } = this;
    if (gun.engaged && gun.fanned && gun.next < 0.035 && !this.cocked) { this.cocked = true; this.say('gun-cock', 0.3, 0.95 + 0.12 * Math.random()); }
    const loading = gun.state === 'reloading', cues = loading ? (gun.tidy ? TIDY : RELOAD) : gun.state === 'holstering' ? STOW[gun.flourish] : NONE, t = loading ? (gun.age * GUN.reload) / gun.length : gun.age;
    while (this.cue < cues.length && cues[this.cue][0] <= t) {
      const [, name, level, rate = 1] = cues[this.cue++];
      this.say(name, level, rate * (0.96 + 0.08 * Math.random()));
      if (name === 'gun-blow') this.breath = true;
      if (name === 'gun-shells') this.cases = GUN.rounds;
    }
  }

  private say(name: WorldSound, level: number, rate = 1, delay = 0): void { this.range.sound.play(name, this.eye, level, 16, rate, delay); }

  /** How he puts it away: what he has just done, and in what mood. */
  private flourish(hurried: boolean): Flourish {
    if (hurried) return 'quick';
    if (this.clean) { this.clean = this.gun.proud = false; return 'double'; }
    const luck = Math.random();
    if (this.clock > RARE) {
      const rare: Flourish | null = this.victims >= 3 && luck < 0.3 ? 'blow' : luck > 0.96 ? 'clumsy' : luck > 0.84 ? 'admire' : null;
      if (rare) { this.clock = 0; return rare; }
    }
    return this.victims >= 4 && luck < 0.6 ? 'double' : 'classic';
  }

  // --- Drawing ----------------------------------------------------------------------------------------------------

  /** Before the pose of the walk. `ahead`: share of a step since the last one. */
  brace(heading: number, speed: number, ahead: number, dt: number): void {
    const { aiming } = this;
    aiming.heading = heading;
    aiming.yaw = this.wasYaw + wrap(this.yaw - this.wasYaw) * ahead;
    aiming.pitch = this.wasPitch + (this.pitch - this.wasPitch) * ahead;
    aiming.ahead = this.free ? ahead / 60 : 0;
    aiming.speed = speed;
    aiming.free = this.free;
    aiming.eager = this.held && this.free;
    this.pose.brace(this.gun, aiming, dt);
  }

  /** After it: the gun, then what it did since the last image. */
  draw(night: number, dt: number): void {
    const { gun, pose, effects, hud, muzzle, range: { camera, zombies } } = this;
    pose.apply(gun, this.aiming, dt);
    effects.night = night;
    for (const { shot, impact, direction } of this.told) {
      pose.muzzle(muzzle);
      effects.shot(muzzle, direction, impact.point, shot.last);
      effects.impact(impact, shot.last);
      const { last, fanned } = shot;
      this.range.sound.play(last ? 'gun-shot-last' : SHOTS[(shot.number + Math.floor(Math.random() * 2)) % 4], muzzle, last ? 0.95 : 0.8, 70, 0.96 + 0.08 * Math.random());
      this.view.kick(last ? KICK.last : fanned ? KICK.fanned : KICK.single);
      this.jolt = Math.max(this.jolt, last ? JOLT.last : fanned ? JOLT.fanned : JOLT.single);
      this.animator.jerk(last ? 0.8 : fanned ? 0.35 : 0.5);
      hud.shot();
      if (last && this.clean) { hud.six(); this.say('gun-proud', 0.55, 1, 0.3); }
    }
    for (const one of this.told) this.spareTold.push(one);
    this.told.length = 0;
    if (gun.out) {
      pose.muzzle(muzzle);
      if (this.breath) effects.breath(muzzle, this.way.set(Math.sin(this.yaw), 0.35, Math.cos(this.yaw)));
      if (this.cases) effects.shells(pose.point('cylinder', this.way), this.cases);
    }
    this.breath = false;
    this.cases = 0;
    effects.update(gun.out ? muzzle : null, camera, dt);
    hud.update(gun, zombies.enabled && this.free ? this.targeting : null, camera, dt);
  }

  // --- Interrupted ------------------------------------------------------------------------------------------------

  /** Thrown in the air: his arms are busy, the gun stays in his hand. */
  hold(): void {
    this.gun.hold();
    this.tapped = this.free = false;
    this.targeting.drop();
  }
  /** Into a ball, under his poncho, behind the wheel: at his hip at once. `fallen`: he did not ask for it, a button still down counts again. */
  drop(fallen = false): void {
    this.gun.drop();
    if (!fallen) this.blocked = true;
    this.tapped = this.held = this.free = this.breath = false;
    this.cases = 0;
    this.targeting.drop();
  }
  /** Nothing left of it: another desert, another vehicle. */
  reset(): void {
    this.drop();
    this.gun.reset();
    this.clean = this.gun.proud = false;
    this.row = this.victims = 0;
    this.spareTold.push(...this.told);
    this.told.length = 0;
    this.pose.forget();
    this.effects.forget();
    this.hud.forget();
  }
}
const IDLE: Trigger = { held: false, tapped: false, aligned: false, hurried: false };
