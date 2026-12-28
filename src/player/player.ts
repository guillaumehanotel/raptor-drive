import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { WorldAudio } from '../audio/world';
import type { Drivetrain } from '../audio/drivetrain';
import type { FollowCamera } from '../camera';
import type { Facts, Invitation } from '../control-hints';
import { cloudShade } from '../clouds';
import { type Controls, DOOR_HOLD, type DriveInput } from '../input';
import type { Props } from '../props';
import type { Spray } from '../spray';
import type { Terrain } from '../terrain';
import type { Tracks } from '../tracks';
import { GRAVITY, type Vehicle } from '../vehicle';
import { Animator, type Motion } from './animation';
import { Ball, ROLL } from './ball';
import type { Gilbert } from '../gilbert';
import type { Foe, Zombies } from '../zombies';
import { Combat } from './combat/combat';
import type { WeaponModel } from './combat/weapon-model';
import { type Followed, Handover, WalkCamera } from './camera';
import { BODY, Character, SEEN } from './character';
import { DOOR, Doors, ENTER, RECALL } from './doors';
import { Effects } from './effects';
import { type Figure, PIVOT } from './figure';
import { Flight, OPENING } from './glider';
import { type Intent, JUMP, Locomotion } from './locomotion';
import { Parked } from './parked';
import { Pointer } from './pointer';
import { Prompt } from './prompt';
import { isAfoot, isCrossing, type PlayerState } from './states';

/** Out of a vehicle that does not stop. */
export const EJECT = {
  hold: 0.4, // s the button is held: nobody jumps by mistake
  up: 7.6, lift: 1.4, keep: 0.9, // m/s, m/s along the roof, share of the speed of the vehicle
  drag: 0.006, brake: 26, control: 6, // 1/m, m/s² at most, m/s² in the hands of the player
  ghost: 0.6, // s without touching his own vehicle, then until they are apart
  tumble: { speed: 10, fall: 15, keep: 0.8 }, // m/s from which he lands rolling, share of the speed kept
};
/** Ctrl just before the ground: the ball bounces instead of stopping. */
export const LANDING = { window: 0.25, least: 4.5, keep: 1.05, bounce: 0.38, most: 6.5 }; // s, m/s, share, share, m/s
export const ROOTS = { still: 0.6, depth: 0.11, hidden: 1.2, lean: 0.72, hard: 0.75 }; // m/s, m, s, normal.y, share of rock or tarmac
const RUN_OUT = 7.4; // m/s of a landing on his feet
const NEAR_SLACK = 0.35; // m farther he has to go before the door is out of reach: on the edge, it would come and go
const MENACE = { range: 22, least: 0.3, every: 0.25 }; // m, share, s between two looks: one that runs after him is worth 0.3
const STICK_TURN = 2.8; // rad/s
const UP = new THREE.Vector3(0, 1, 0), WHOLE = new THREE.Quaternion();
const BRAKE: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: true, boost: false };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A tool that has him: it gives him his velocity, and he still meets the walls. */
export interface Hold {
  pose: 'hang' | 'climb';
  /** From his hands to what he hangs from, m. */
  readonly line: THREE.Vector3;
  /** 0..1, over a ledge. */
  readonly progress?: number;
  /** Carried by the air, his poncho open. */
  readonly sails?: boolean;
  step(intent: Intent, yaw: number, dt: number): void;
  /** Something else happened to him: a ball, a shock, the wheel. */
  dropped(): void;
}
/** What the trigger does when it is not that of the gun. */
export interface Hand { control(active: boolean, held: boolean, tapped: boolean): void }

export interface Setting {
  world: RAPIER.World;
  terrain: Terrain;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLElement;
  controls: Controls;
  follow: FollowCamera;
  props: Props;
  tracks: Tracks;
  spray: Spray;
  sound: WorldAudio;
  drivetrain: Drivetrain;
  weather: { wind: number; gust: number; direction: THREE.Vector2; wet: number };
  tint: THREE.Color;
  daylight: { night: number };
  zombies: Zombies;
  gilbert: Gilbert;
  /** Missing when its file did not come: he keeps his hands free. */
  weapon: WeaponModel | null;
  /** Escape, on foot. */
  onEscape: () => void;
}

/**
 * The player, at the wheel or on foot. The rest of the game asks where he is, and does not need to know which.
 * One state at a time; every change goes through one of the methods below, which leave nothing half done.
 */
export class Hero {
  state: PlayerState = 'driving';
  /** Drawn, like everything in this block: of Pete when he is out, of the vehicle otherwise. */
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  heading = 0; // rad, where he faces
  view = 0; // rad, where the camera looks
  /** 0..1, for the motors of the gamepad: taken by who reads it. */
  jolt = 0;
  /** s spent as a cactus. */
  rooted = 0;
  readonly character: Character;
  readonly ball: Ball;
  readonly flight = new Flight();
  readonly walk: Locomotion;
  readonly animator: Animator;
  readonly camera: WalkCamera;
  readonly doors: Doors;
  readonly parked: Parked;
  readonly effects: Effects;
  readonly combat: Combat | null;
  /** What the wind, the blasts and the shocks push. */
  readonly subject: { mass(): number; linvel(): { x: number; y: number; z: number }; applyImpulse(v: { x: number; y: number; z: number }, wake: boolean): void };

  /** A point straight ahead of the camera, for the menu, which takes the picture from there. */
  readonly aim = new THREE.Vector3();
  private readonly pointer: Pointer;
  private readonly handover = new Handover();
  private readonly prompt: Prompt;
  readonly intent: Intent = { x: 0, y: 0, sprint: false, slow: false, jump: false, held: false };
  private ability = false;
  private touched = false; // the line on the screen
  private invited: Invitation | null = null;
  private standing = true; // slow enough to step out
  private pace = 0; // m/s of the vehicle
  private tapped = false; // the door button went down while it rolled: held, he jumps
  private menaced = false;
  private watch = 0;
  private readonly foes: Foe[] = [];
  private leaving = 0; // s left to stop, then he gets out
  private stopped = 0; // s
  private ghost = 0;
  private aloft = 0; // s in this flight, whatever its name
  private pause = 0; // s before the poncho opens again
  private rolled = 0; // s in a ball
  private auto = false; // rolled up by a bad landing: he gets up by himself
  private landed = false; // the ball has touched the ground
  private recalled = 0;
  private near = false;
  private look = 0;
  private sunIn = 0;
  // A way through a door.
  private crossing = 0;
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private turnFrom = 0;
  private turnTo = 0;

  // The tools of the Adventure mode. Nothing of it moves without them.
  hold: Hold | null = null;
  /** Bends the velocity of his legs, before he moves: a rope that pulls, a crate in his arms. */
  tug: ((velocity: THREE.Vector3, dt: number) => void) | null = null;
  private trigger: Hand | null = null;
  /** Answers the whistle in the place of the usual recall: true when it did. */
  caller: (() => boolean) | null = null;
  private nimble = false; // in the air because he wanted it

  private readonly wind = new THREE.Vector2();
  private readonly drawn = new THREE.Vector3();
  private readonly slope = new THREE.Vector3(0, 1, 0);
  private readonly was = new THREE.Vector3();
  private readonly felt = new THREE.Vector3();
  private readonly spin = new THREE.Quaternion();
  private readonly turn = new THREE.Quaternion();
  private readonly spare = new THREE.Vector3();
  private readonly other = new THREE.Vector3();
  private readonly motion: Motion = { state: 'driving', speed: 0, up: 0, grounded: true, turning: 0, ahead: 0, left: 0, slope: 0, bank: 0, sprinting: false, sliding: false, about: false, air: 0, impact: 0, sinceLanding: 9, path: 0, roll: 0, crossing: 0, climbing: false, lookSide: 0, lookUp: 0, vehicle: null, wind: 0, drift: 0 };
  private readonly followed: Followed;
  private readonly stance = { at: new THREE.Vector3(), heading: 0, speed: 0 };

  constructor(private readonly set: Setting, public vehicle: Vehicle, readonly figure: Figure) {
    const { world, terrain, camera, canvas, sound, spray, tracks, drivetrain } = set;
    this.character = new Character(world, terrain);
    this.ball = new Ball(world, terrain);
    this.walk = new Locomotion(this.character, terrain);
    this.animator = new Animator(figure);
    this.camera = new WalkCamera(camera, world, (x, z) => terrain.height(x, z));
    this.doors = new Doors(world, terrain, this.character);
    this.parked = new Parked(terrain, () => drivetrain.shutDown());
    this.effects = new Effects(sound, spray, tracks, terrain, this.walk);
    this.combat = set.weapon && new Combat({ world, terrain, camera, spray, sound, weather: set.weather, zombies: set.zombies, gilbert: set.gilbert, props: set.props }, figure, set.weapon, this.animator, this.camera, this.effects);
    document.getElementById('touch-fire')!.hidden = !this.combat;
    this.pointer = new Pointer(canvas, set.onEscape);
    this.prompt = new Prompt(() => { this.touched = true; });
    this.followed = { state: 'walking', at: this.position, heading: 0, speed: 0, sprinting: false, aimed: null, armed: false, own: null };
    this.animator.onStep = (side) => {
      if (this.state === 'walking') this.effects.step(this.position, this.heading, this.motion.speed, side);
    };
    this.subject = {
      mass: () => 60,
      linvel: () => this.velocity,
      applyImpulse: (v) => this.shove(v.x / 60, v.y / 60, v.z / 60),
    };
  }

  /** Out of the vehicle, whatever he does there. */
  get out(): boolean { return this.state !== 'driving'; }
  get afoot(): boolean { return isAfoot(this.state); }
  get driving(): boolean { return this.state === 'driving'; }
  /** A cactus among others, for who has not seen him do it. */
  get hidden(): boolean { return this.state === 'rooted' && this.rooted > ROOTS.hidden; }

  // --- Once per image, before the physics -------------------------------------------------------------------------

  /** `active`: the game is in the hands of the player. */
  control(active: boolean, dt: number): void {
    const { controls } = this.set, { intent } = this;
    controls.afoot = this.out;
    this.pointer.want(active && this.out, controls.usesMouse);
    this.recalled -= dt;
    const touched = this.touched ? this.invited?.action.id ?? null : null;
    this.touched = false;
    if (!active) {
      Object.assign(intent, { x: 0, y: 0, sprint: false, slow: false, jump: false, held: false });
      this.ability = false;
      this.squeeze(false, false, false);
      this.tapped = false;
      return;
    }
    if (this.out) {
      const { walk, touch, look } = controls, mouse = this.pointer.take(), drag = touch.takeDrag();
      intent.x = walk.x; intent.y = walk.y; intent.sprint = walk.sprint; intent.slow = walk.slow; intent.held = walk.jump;
      // Kept until a step of the physics has seen them.
      intent.jump ||= walk.jumpTap;
      this.ability ||= walk.abilityTap;
      if (touched === 'glide') intent.jump = true;
      else if (touched === 'bounce') this.ability = true;
      else if (touched === 'whistle') this.whistle();
      this.squeeze(true, walk.fire || mouse.fire, walk.fireTap || mouse.fireTap);
      this.camera.turn(mouse.x + drag.x + look.x * STICK_TURN * dt, mouse.y + drag.y + 0.75 * look.y * STICK_TURN * dt);
      this.camera.zoom(mouse.zoom * touch.takePinch() * Math.exp(-1.2 * controls.pad.zoom * dt));
    } else this.set.controls.touch.takeDrag();
    this.openDoor(controls.door.tap || touched === 'enter' || touched === 'exit', dt);
  }

  private squeeze(active: boolean, held: boolean, tapped: boolean): void {
    if (this.trigger) this.trigger.control(active, held, tapped);
    else this.combat?.control(active, held, tapped, this.state === 'walking' || (this.state === 'ball' && this.auto));
  }

  /** Puts something else than the gun behind the trigger, or gives it back. */
  equip(hand: Hand | null): void {
    this.trigger = hand;
    document.getElementById('touch-fire')!.hidden = !hand && !this.combat;
  }

  /** What the door button does here. */
  private openDoor(pressed: boolean, dt: number): void {
    const { vehicle, prompt, set: { controls } } = this;
    if (this.state === 'driving') {
      const v = vehicle.chassis.linvel(), speed = this.pace = Math.hypot(v.x, v.y, v.z), standing = this.standing = speed < DOOR.stopped && !vehicle.airborne;
      this.stopped = speed < 0.5 ? this.stopped + dt : 0;
      if (this.leaving > 0) {
        this.leaving -= dt;
        if (controls.drive.throttle > 0.2) this.leaving = 0;
        else if (standing) this.dismount();
      } else if (pressed && standing) this.dismount();
      else if (controls.door.held >= EJECT.hold && !standing) { this.tapped = false; this.eject(); }
      else if (pressed) {
        if (speed < DOOR.braking && !vehicle.airborne) this.leaving = 1.8;
        else this.tapped = true;
      } else if (this.tapped && !controls.door.held) { // let go too soon: he meant it, and does not know
        this.tapped = false;
        prompt.say('Maintenir pour s’éjecter', 1.6);
      }
      return;
    }
    // Asked a few times per second: these are questions to the physics.
    if ((this.look -= dt) <= 0) {
      this.look = 0.12;
      this.near = (this.state === 'walking' || this.state === 'rooted' || this.state === 'ball') && this.doors.within(vehicle, this.position, this.near ? NEAR_SLACK : 0);
      document.body.classList.toggle('near-vehicle', this.near);
    }
    if (pressed && this.near) {
      if (this.fallen) { vehicle.reset(); this.parked.begin(true); this.effects.say('thud', vehicle.body.position, 0.4); this.look = 0.6; this.near = false; }
      else this.mount();
    }
  }

  /** The vehicle lies on its side, or on its roof. */
  private get fallen(): boolean { return this.spare.copy(UP).applyQuaternion(this.vehicle.body.quaternion).y < 0.35; }

  // --- What the player is told ------------------------------------------------------------------------------------

  /** One thing to do now, written beside him, or null. */
  invite(invitation: Invitation | null, dt: number): void {
    this.invited = invitation;
    this.prompt.offer(invitation, dt);
  }

  /** What he can do here, for the list of the commands: the same questions as when the keys are pressed. */
  inform(facts: Facts, dt: number): void {
    const { state, vehicle, character, set: { controls } } = this, { held } = controls.door, driving = state === 'driving', walking = state === 'walking';
    facts.doors = true;
    facts.state = state;
    facts.standing = this.standing;
    facts.pace = this.pace;
    facts.stopped = this.stopped;
    // Full once it is done, for as long as he holds: a slow computer may never draw the last steps.
    facts.ejecting = driving && !this.standing ? Math.min(1, held / EJECT.hold) : state === 'thrown' && held >= EJECT.hold ? 1 : 0;
    facts.leaving = controls.device !== 'pad' ? 0 : driving && this.standing ? Math.min(1, held / DOOR_HOLD) : state === 'exiting' && held >= DOOR_HOLD ? 1 : 0;
    if (driving) { facts.near = facts.falling = facts.glide = facts.bounce = facts.soil = facts.apart = facts.menaced = false; return; }
    facts.near = this.near;
    facts.fallen = this.near && this.fallen;
    facts.enter = ENTER[vehicle.car];
    facts.armed = !!this.combat;
    facts.apart = this.apart;
    facts.away = this.position.distanceTo(vehicle.body.position);
    facts.soil = walking && this.soil;
    facts.glide = (walking && this.mayGlide(this.walk.air)) || (state === 'thrown' && this.mayGlide(this.aloft));
    // Jumping out, he has to know at once: the poncho opens a moment later.
    const thrown = state === 'thrown' && this.aloft < OPENING.after && character.velocity.y > 4;
    facts.glide ||= thrown;
    facts.falling = thrown || (state === 'thrown' && (facts.glide || character.high)) || (walking && facts.glide && character.high) || (facts.falling && !character.grounded && (walking || state === 'thrown'));
    const flying = facts.falling || state === 'gliding';
    facts.impact = flying ? this.beforeGround() : Infinity;
    const fall = -character.velocity.y + (state === 'gliding' ? 0.8 * LANDING.window : facts.impact) * GRAVITY;
    facts.bounce = flying && fall > LANDING.least + 0.5;
    facts.window = 0.9 * LANDING.window;
    if ((this.watch -= dt) <= 0) {
      this.watch = MENACE.every;
      this.menaced = false;
      const { foes } = this, seen = this.set.zombies.around(this.position, MENACE.range, foes);
      for (let i = 0; i < seen && !this.menaced; i++) this.menaced = foes[i].menace >= MENACE.least;
    }
    facts.menaced = this.menaced;
  }

  /** s until his feet touch the ground where he is going, if he does nothing. */
  private beforeGround(): number {
    const { character: { at, velocity, clearance, high }, set: { terrain } } = this, fall = -velocity.y;
    const pull = this.state === 'gliding' ? 0 : this.state === 'walking' ? JUMP.fall : GRAVITY;
    let t = 0;
    for (let i = 0; i < 2; i++) { // under him, then under the place it leads to
      let up = Math.max(0, at.y - terrain.height(at.x + velocity.x * t, at.z + velocity.z * t));
      if (!high) up = Math.min(up, clearance); // a roof, a bridge
      t = Math.min(5, pull ? (Math.sqrt(Math.max(0, fall * fall + 2 * pull * up)) - fall) / pull : up / Math.max(0.1, fall));
    }
    return t;
  }

  /** Too far to be seen, or out of sight: whistling brings the vehicle back. Otherwise it is right there. */
  private get apart(): boolean {
    const { position, set: { camera } } = this, there = this.vehicle.body.position, distance = there.distanceTo(position);
    if (distance < RECALL.close) return false;
    if (distance >= 3 * RECALL.close) return true;
    const ahead = camera.getWorldDirection(this.spare);
    return (there.x - camera.position.x) * ahead.x + (there.z - camera.position.z) * ahead.z <= 0;
  }

  /** Still, on sand or earth: he can take root. */
  private get soil(): boolean {
    const { character, walk } = this, { velocity, support } = character;
    return character.grounded && Math.hypot(velocity.x, velocity.z) < ROOTS.still && character.normal.y > ROOTS.lean && walk.ground.hard < ROOTS.hard && !(support?.parent() && !support.parent()!.isFixed());
  }

  // --- Steps of the physics ---------------------------------------------------------------------------------------

  /** Before each one, the vehicle included. `input`: what the driver asks. */
  step(input: DriveInput, dt: number): void {
    const { vehicle, intent, walk, set: { weather } } = this;
    this.checkHold();
    if (this.state === 'driving') {
      vehicle.driven = true;
      vehicle.update(this.leaving > 0 ? BRAKE : input, dt);
      return;
    }
    const { x, z } = this.ball.enabled ? this.ball.at : this.character.enabled ? this.character.at : this.position;
    this.parked.step(vehicle, x, z, dt);
    walk.wet = weather.wet;
    this.wind.copy(weather.direction).multiplyScalar(weather.gust);
    walk.wind.copy(this.wind).multiplyScalar(Math.max(0, 1 - 1.6 / Math.max(0.1, weather.gust)));
    this.pause -= dt;
    if (isCrossing(this.state)) { this.cross(dt); this.forget(); return; }
    this.letGo(dt);
    if (this.state === 'walking') this.stepWalk(dt);
    else if (this.state === 'thrown') this.stepThrown(dt);
    else if (this.state === 'gliding') this.stepGlide(dt);
    else if (this.state === 'rooted') this.stepRooted(dt);
    else if (this.state === 'held') this.stepHeld(dt);
    else if (this.state === 'ball') {
      if (intent.jump || this.ability) this.unroll(intent.jump);
      else this.ball.step(intent, this.camera.yaw, dt);
    }
    if (this.character.struck && this.character.enabled) this.hit(this.character.struck);
    this.checkHold();
    this.forget();
  }

  private forget(): void { this.intent.jump = this.ability = false; }

  /** After each one. */
  after(dt: number): void {
    if (this.state !== 'ball') return;
    const { ball, walk } = this;
    ball.capture();
    if (this.set.props.block(this.spare.copy(ball.at).setY(ball.at.y - ROLL.radius), ROLL.radius)) ball.turnAway(this.spare);
    this.rolled += dt;
    if (ball.touching) {
      walk.sense(this.spare.copy(ball.at).setY(ball.at.y - ROLL.radius), null, dt);
      if (!this.landed) this.landBall();
      else if (ball.shock > 2.5) { this.effects.bounce(ball.at, ball.shock, false); this.jolt = Math.max(this.jolt, ball.shock / 22); }
    } else if (ball.shock > 4) { this.effects.bounce(ball.at, ball.shock, false); this.jolt = Math.max(this.jolt, ball.shock / 22); }
    this.effects.roll(ball.at, ball.velocity, ROLL.radius, ball.touching);
    // Knocked over, he gets up by himself, and at once when he is asked to shoot.
    if (this.auto && this.rolled > 0.5 && ball.touching && (ball.velocity.length() < ROLL.slow || this.combat?.wanted)) this.unroll(false);
  }

  private stepWalk(dt: number): void {
    const { character, walk, intent, effects } = this;
    if (intent.jump && this.mayGlide(walk.air)) { this.unfold(); return; }
    if (this.ability) {
      this.ability = false;
      if (this.soil) this.takeRoot(); else this.curl(false);
      return;
    }
    const { combat, stance } = this;
    if (combat) {
      stance.at.copy(character.at);
      stance.heading = walk.heading;
      stance.speed = Math.hypot(character.velocity.x, character.velocity.z);
      combat.step(stance, dt);
      walk.aimed = combat.facing;
    }
    walk.before(intent, this.camera.yaw, dt);
    this.tug?.(character.velocity, dt);
    character.step(dt);
    this.goRound();
    walk.after(dt);
    this.aloft = walk.air;
    if (walk.jumped) effects.jump(character.at);
    if (walk.landed) { effects.land(character.at, walk.impact); this.jolt = Math.max(this.jolt, Math.max(0, walk.impact - 4) / 18); }
    if (walk.sliding) effects.slide(character.at, character.velocity);
  }

  private stepThrown(dt: number): void {
    const { character, intent, walk } = this, { velocity } = character;
    this.combat?.hold();
    this.aloft += dt;
    if (intent.jump && this.mayGlide(this.aloft)) { this.unfold(); return; }
    if (this.ability) { this.curl(false); return; }
    const flat = Math.hypot(velocity.x, velocity.z);
    if (flat > 0.1) {
      const k = Math.max(0, 1 - (Math.min(EJECT.brake, EJECT.drag * flat * flat) * dt) / flat);
      velocity.x *= k;
      velocity.z *= k;
    }
    const sin = Math.sin(this.camera.yaw), cos = Math.cos(this.camera.yaw);
    velocity.x += (sin * intent.y - cos * intent.x) * EJECT.control * dt;
    velocity.z += (cos * intent.y + sin * intent.x) * EJECT.control * dt;
    velocity.y = Math.max(-45, velocity.y - GRAVITY * dt);
    if (flat > 2) walk.toward(Math.atan2(velocity.x, velocity.z), 5, dt);
    const falling = -velocity.y;
    character.step(dt, false);
    this.goRound();
    if (character.grounded) this.touchDown(falling);
  }

  private stepGlide(dt: number): void {
    const { character, flight, intent, walk } = this;
    this.aloft += dt;
    if (this.ability) { this.curl(false); return; }
    if (intent.jump) { this.fold(); return; }
    flight.step(intent, this.wind, dt);
    character.velocity.copy(flight.velocity);
    walk.heading = flight.heading;
    walk.turning = 0;
    const asked = Math.hypot(flight.velocity.x, flight.velocity.z), falling = -flight.velocity.y;
    character.step(dt, false);
    this.goRound();
    if (character.grounded) { this.pause = OPENING.pause; this.touchDown(falling); return; }
    if (asked > 4 && Math.hypot(character.real.x, character.real.z) < 0.45 * asked) { // into a wall
      character.velocity.set(-0.25 * flight.velocity.x, 1, -0.25 * flight.velocity.z);
      this.effects.say('thud', character.at, Math.min(0.6, 0.04 * asked));
      this.jolt = Math.min(1, asked / 18);
      this.pause = OPENING.pause;
      this.state = 'thrown';
    }
  }

  private stepRooted(dt: number): void {
    const { character, intent, walk } = this;
    this.rooted += dt;
    if (this.ability || intent.jump || Math.hypot(intent.x, intent.y) > 0.4) { this.pullUp(); return; }
    character.velocity.set(0, -2, 0);
    character.step(dt);
    walk.turning = 0;
    if (!character.grounded && character.clearance > 0.25) this.pullUp(); // in a hollow, one step without contact is no fall
  }

  private stepHeld(dt: number): void {
    const { character, intent, walk } = this;
    this.aloft += dt;
    if (this.ability) { this.curl(false); return; }
    walk.turning = 0;
    this.hold!.step(intent, this.camera.yaw, dt);
    if (this.state !== 'held') return; // it let him go
    character.step(dt, false);
    this.goRound();
  }

  /** Whatever took him elsewhere, the tool is told once. */
  private checkHold(): void {
    if (!this.hold || this.state === 'held') return;
    const { hold } = this;
    this.hold = null;
    hold.dropped();
  }

  /** The trunks have no body in the physics. */
  private goRound(): void {
    if (this.set.props.block(this.character.at, BODY.radius)) this.character.nudge();
  }

  private mayGlide(air: number): boolean {
    return !this.character.grounded && air > OPENING.after && this.pause <= 0 && this.character.clearance > OPENING.height;
  }

  /** Just out of his vehicle he goes through it, until they are apart. */
  private letGo(dt: number): void {
    if (!this.character.ignored) return;
    if ((this.ghost -= dt) > 0) return;
    const at = this.ball.enabled ? this.ball.at : this.spare.copy(this.character.at).setY(this.character.at.y + 0.6), near = this.vehicle.collider.projectPoint(at, true);
    if (near && Math.hypot(near.point.x - at.x, near.point.y - at.y, near.point.z - at.z) < 0.9) return;
    this.character.ignored = null;
    this.ball.through(false);
  }

  // --- From one state to the next ---------------------------------------------------------------------------------

  /** Gets out of a vehicle at rest. */
  private dismount(): void {
    this.leaving = 0;
    const { vehicle, doors, prompt, set } = this, spot = doors.exit(vehicle);
    if (!spot) { prompt.say('Pas de place pour descendre'); return; }
    this.leaveSeat(true);
    this.seatFeet(this.from);
    this.to.copy(spot);
    this.turnFrom = vehicle.drawnHeading;
    this.turnTo = Math.atan2(spot.x - this.from.x, spot.z - this.from.z);
    this.crossing = 0;
    this.state = 'exiting';
    this.position.copy(this.from);
    this.heading = this.turnFrom;
    this.animator.begin('seat');
    this.shiftCamera();
    this.effects.say('latch', this.from, 0.4);
    set.follow.enabled = false;
  }

  /** Jumps out of a vehicle that rolls, flies or tumbles. */
  private eject(): void {
    const { vehicle, doors, character, spare } = this, v = vehicle.chassis.linvel(), middle = vehicle.collider.translation();
    const seat = doors.seat(vehicle).applyQuaternion(vehicle.body.quaternion).add(this.spare.copy(vehicle.chassis.translation())), lift = new THREE.Vector3(0, 1, 0).applyQuaternion(vehicle.body.quaternion);
    doors.pose(vehicle);
    const feet = new THREE.Vector3(seat.x, middle.y + doors.support(vehicle, UP) + 0.1, seat.z), velocity = new THREE.Vector3(v.x, v.y, v.z).multiplyScalar(EJECT.keep);
    const free = (at: THREE.Vector3) => character.fits(at, vehicle.collider) && this.reachable(middle, at);
    if (free(feet)) velocity.y += EJECT.up;
    else {
      // Something above: by a side then.
      const left = spare.set(1, 0, 0).applyQuaternion(vehicle.body.quaternion).setY(0).normalize().clone();
      const side = [1, -1].find((s) => {
        feet.copy(left).multiplyScalar(s * (doors.support(vehicle, left) + 0.5)).add(middle).setY(middle.y - 0.3);
        return free(feet);
      });
      if (!side) { this.prompt.say('Pas de place pour sauter'); return; }
      velocity.addScaledVector(left, 4 * side).y += 2.5;
    }
    velocity.addScaledVector(lift, EJECT.lift);
    this.leaveSeat(false);
    this.prompt.hush();
    this.state = 'thrown';
    this.aloft = 0;
    this.heading = vehicle.drawnHeading;
    this.walk.begin(this.heading);
    character.enable(feet, velocity);
    character.ignored = vehicle.collider;
    this.ghost = EJECT.ghost;
    this.position.copy(feet);
    this.animator.begin('thrown');
    this.shiftCamera();
    this.set.follow.enabled = false;
    this.effects.say('whoosh', null, 0.5);
    this.effects.say('latch', feet, 0.3, 1.2);
    this.jolt = 0.5;
  }

  /** No bridge, no roof between two points: the vehicle does not count. */
  private reachable(from: { x: number; y: number; z: number }, feet: THREE.Vector3): boolean {
    const way = new THREE.Vector3(feet.x - from.x, feet.y + BODY.height - from.y, feet.z - from.z), length = way.length();
    const ray = new RAPIER.Ray(from, way.divideScalar(length));
    return !this.set.world.castRay(ray, length, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, SEEN, this.vehicle.collider);
  }

  private leaveSeat(brake: boolean): void {
    const { controls } = this.set;
    this.combat?.reset();
    this.leaving = this.stopped = 0;
    controls.afoot = true;
    controls.hush();
    this.forget();
    this.parked.begin(brake);
    this.walk.begin(this.vehicle.drawnHeading);
    this.look = 0.5;
    this.near = false;
    this.pause = 0;
    this.spin.identity();
    this.was.set(0, 0, 0);
    this.felt.set(0, 0, 0);
    this.effects.forget();
    this.figure.show(true);
    document.body.classList.add('on-foot');
    document.body.classList.remove('near-vehicle');
  }

  /** From the picture of the driver to that of the walker, and back: never through the vehicle. */
  private shiftCamera(): void {
    const { camera, follow } = this.set, ahead = camera.getWorldDirection(this.spare), inside = follow.inside;
    this.camera.begin(this.position, Math.hypot(ahead.x, ahead.z) > 0.1 ? Math.atan2(ahead.x, ahead.z) : this.vehicle.drawnHeading, inside);
    if (inside) this.handover.stop(); else this.handover.start(camera, this.position);
  }

  /** Feet of Pete when he is about to sit, or just got up. */
  private seatFeet(target: THREE.Vector3): void {
    const { vehicle, doors } = this;
    vehicle.body.updateMatrixWorld();
    target.copy(doors.seat(vehicle)).applyMatrix4(vehicle.body.matrixWorld);
    target.y -= 0.42;
  }

  /** Gets in. */
  private mount(): void {
    this.ball.disable();
    this.combat?.drop();
    const { vehicle } = this;
    this.from.copy(this.position);
    this.seatFeet(this.to);
    this.turnFrom = this.heading;
    this.turnTo = vehicle.drawnHeading;
    this.crossing = 0;
    this.rooted = 0;
    this.character.disable();
    this.velocity.set(0, 0, 0);
    this.state = 'entering';
    this.near = false;
    document.body.classList.remove('near-vehicle');
  }

  private cross(dt: number): void {
    const out = this.state === 'exiting';
    this.crossing += dt / (out ? DOOR.time.out : DOOR.time.in);
    if (this.crossing < 1) return;
    this.crossing = 1;
    if (!out) { this.embark(true); return; }
    this.state = 'walking';
    this.character.enable(this.to, undefined, true);
    this.walk.begin(this.turnTo);
    this.effects.land(this.to, 3);
  }

  /** At the wheel, at once: at the end of a way in, or because the world changes. `smooth`: the picture follows. */
  embark(smooth = false): void {
    if (this.state === 'driving') return;
    const { vehicle, set: { controls, follow, camera, drivetrain } } = this;
    this.state = 'driving';
    this.character.disable();
    this.ball.disable();
    this.combat?.reset();
    this.figure.show(false);
    this.figure.sail.open = 0;
    this.parked.end(vehicle);
    this.rooted = this.crossing = this.stopped = this.leaving = 0;
    controls.afoot = false;
    controls.hush();
    this.forget();
    document.body.classList.remove('on-foot', 'near-vehicle');
    follow.resume();
    this.position.copy(vehicle.body.position);
    if (smooth && !follow.inside) this.handover.start(camera, this.position); else this.handover.stop();
    if (smooth) {
      drivetrain.start();
      this.effects.say('latch', vehicle.body.position, 0.4, 0.92);
    }
    this.pointer.want(false, false);
  }

  /** Another vehicle takes the place of his in the garage: that one has to be awake. */
  release(): void {
    if (!this.out) return;
    this.parked.end(this.vehicle);
    this.character.ignored = null;
    this.ball.through(false);
  }

  /** The one he has now. On foot, it comes next to him. */
  adopt(vehicle: Vehicle): void {
    this.vehicle = vehicle;
    this.combat?.reset();
    if (!this.out) return;
    this.doors.recall(vehicle, this.position, this.view);
    this.parked.begin(true);
  }

  /** The cursor is needed elsewhere: the map, the help. */
  rest(): void { this.pointer.want(false, false); this.squeeze(false, false, false); }

  private takeRoot(): void {
    this.combat?.drop();
    this.state = 'rooted';
    this.rooted = 0;
    this.effects.say('roots', this.character.at, 0.4);
    this.effects.puff(this.character.at, 14, 0.7);
  }

  private pullUp(): void {
    this.state = 'walking';
    this.rooted = 0;
    this.walk.begin(this.heading);
    this.effects.say('roots', this.character.at, 0.3, 1.5);
    this.effects.puff(this.character.at, 10, 1);
  }

  /** Into a ball. `auto`: he did not ask for it. */
  private curl(auto: boolean, velocity = this.spare.copy(this.character.velocity).add(this.character.carry)): void {
    const { character, ball, walk } = this, grounded = character.grounded, flat = Math.hypot(velocity.x, velocity.z);
    if (grounded) {
      velocity.y = Math.max(0, velocity.y);
      if (!auto && flat > 0.3) { velocity.x *= 1 + ROLL.push / flat; velocity.z *= 1 + ROLL.push / flat; }
      else if (!auto) { velocity.x += Math.sin(walk.heading) * ROLL.push; velocity.z += Math.cos(walk.heading) * ROLL.push; }
    }
    this.combat?.drop(auto);
    this.heading = walk.heading;
    this.state = 'ball';
    this.rolled = 0;
    this.auto = auto;
    this.landed = grounded;
    ball.through(!!character.ignored);
    ball.enable(this.other.copy(character.at).setY(character.at.y + (grounded ? ROLL.radius + 0.03 : PIVOT)), velocity, walk.heading);
    const own = character.ignored;
    character.disable();
    character.ignored = own;
    this.effects.forget();
    this.effects.say('cloth', ball.at, 0.22, 0.9);
  }

  /** The first touch of a ball: nothing lost, and a bounce, for who curled up at the right time. */
  private landBall(): void {
    const { ball } = this, { last } = ball;
    this.landed = true;
    const fall = -last.y, perfect = !this.auto && this.rolled < LANDING.window && fall > LANDING.least;
    if (perfect) ball.throw(this.spare.set(last.x * LANDING.keep, Math.min(LANDING.most, fall * LANDING.bounce), last.z * LANDING.keep));
    this.effects.bounce(ball.at, Math.max(ball.shock, fall), perfect);
    this.jolt = Math.max(this.jolt, Math.min(0.8, Math.max(0, fall) / (perfect ? 40 : 18)));
  }

  /** Back on his feet, if there is room above. */
  private unroll(hop: boolean): void {
    const { ball, character, walk } = this, feet = new THREE.Vector3(ball.at.x, ball.at.y - ROLL.radius + 0.04, ball.at.z), own = character.ignored;
    if (!character.fits(feet, own, ball.collider) && !character.fits(feet.setY(feet.y + 0.25), own, ball.collider)) { this.auto = false; this.effects.say('thud', ball.at, 0.12, 1.6); return; }
    const v = this.spare.copy(ball.velocity), flat = Math.hypot(v.x, v.z), touching = ball.touching;
    if (touching && flat > RUN_OUT) { v.x *= RUN_OUT / flat; v.z *= RUN_OUT / flat; }
    const heading = flat > 1 ? Math.atan2(v.x, v.z) : this.heading;
    // The rest of the turn is drawn while he gets up.
    this.spin.setFromAxisAngle(UP, -heading).multiply(ball.turn);
    ball.disable();
    this.state = 'walking';
    walk.begin(heading);
    character.enable(feet, v);
    character.ignored = own;
    if (hop && touching) { character.leap(5.2); this.effects.jump(feet); } else if (!touching) walk.air = 0.3;
    this.heading = heading;
  }

  private unfold(): void {
    this.combat?.drop();
    this.flight.open(this.character.velocity, this.walk.heading);
    this.state = 'gliding';
    this.aloft = 0;
    this.effects.say('unfurl', null, 0.42);
  }

  private fold(): void {
    this.state = 'walking';
    this.pause = OPENING.pause;
    this.walk.begin(this.flight.heading);
    this.walk.air = OPENING.after;
    this.effects.say('cloth', null, 0.25);
  }

  /** The ground after a flight: running, or rolling when it is too fast for his legs. */
  private touchDown(falling: number): void {
    const { character, walk, effects } = this, { velocity } = character, flat = Math.hypot(velocity.x, velocity.z), { tumble } = EJECT;
    if (this.state === 'thrown' ? flat > tumble.speed || falling > tumble.fall : flat > 1.5 * tumble.speed || falling > tumble.fall) {
      effects.bounce(character.at, Math.max(falling, 6), false);
      this.jolt = Math.min(1, (flat + falling) / 30);
      this.curl(true, this.spare.set(velocity.x * tumble.keep, Math.min(4, 0.28 * falling), velocity.z * tumble.keep));
      return;
    }
    this.state = 'walking';
    const heading = flat > 1 ? Math.atan2(velocity.x, velocity.z) : walk.heading;
    walk.begin(heading);
    if (flat > RUN_OUT) { velocity.x *= RUN_OUT / flat; velocity.z *= RUN_OUT / flat; }
    velocity.y = -2;
    walk.impact = Math.max(0, falling);
    walk.sinceLanding = 0;
    effects.land(character.at, walk.impact);
    this.jolt = Math.max(this.jolt, Math.max(0, falling - 4) / 18);
  }

  /** Something that moves ran into him. */
  private hit(by: THREE.Vector3): void {
    if (this.state === 'thrown' && this.aloft < 0.4) return;
    const { character } = this;
    character.velocity.set(by.x * 0.9, Math.max(0, by.y) + 4.5, by.z * 0.9);
    character.leap(character.velocity.y);
    this.effects.say('thud', character.at, 0.5);
    this.jolt = 1;
    this.state = 'thrown';
    this.rooted = this.aloft = 0;
  }

  /** Into the hands of a tool. False when he cannot: at the wheel, or curled up where he has no room to stand. */
  seize(hold: Hold): boolean {
    if (this.state === 'ball') this.unroll(false);
    if (!this.afoot || this.ball.enabled) return false;
    const before = this.hold;
    this.hold = hold;
    if (before !== hold) before?.dropped();
    if (this.state === 'gliding') this.effects.say('cloth', null, 0.25);
    this.state = 'held';
    this.rooted = this.aloft = 0;
    return true;
  }

  /** Out of its hands, in the air with the speed he has: the poncho opens at once if he asks. `sails`: it was open already, and stays so. */
  fly(sails = false): void {
    if (this.state !== 'held') return;
    if (sails) { this.unfold(); return; }
    this.state = 'thrown';
    this.nimble = true;
    this.aloft = OPENING.after;
    this.pause = 0;
  }

  /** Knocked over by a landing, and not because he chose to roll. */
  get rolledByFall(): boolean { return this.state === 'ball' && this.auto; }

  /** Out of its hands, on his feet. */
  land(): void {
    if (this.state !== 'held') return;
    this.state = 'walking';
    this.walk.begin(this.walk.heading);
  }

  /** Pushed, m/s: a gust, a blast, a zombie. Roots hold against all but the strongest. */
  shove(x: number, y: number, z: number): void {
    const force = Math.hypot(x, y, z);
    if (this.state === 'ball') { this.ball.throw(this.spare.copy(this.ball.velocity).add(this.other.set(x, y, z))); return; }
    if (!this.character.enabled || (this.state === 'rooted' && force < 6)) return;
    const { velocity } = this.character;
    if (force > 3.5 || y > 2) {
      velocity.set(velocity.x + x, 0, velocity.z + z);
      this.character.leap(Math.max(2.5, y));
      this.state = 'thrown';
      this.rooted = this.aloft = 0;
      this.jolt = Math.max(this.jolt, Math.min(1, force / 10));
    } else { velocity.x += x; velocity.z += z; if (!this.character.grounded) velocity.y += y; }
  }

  /** Out of a hole, a crack, a wall: the last place where all was well. */
  rescue(): void {
    if (!this.afoot) return;
    if (this.ball.enabled) { const at = this.spare.copy(this.ball.at); this.ball.disable(); this.character.enable(at); }
    this.character.ignored = null;
    this.character.rescue();
    this.walk.begin(this.heading);
    this.state = 'walking';
    this.rooted = 0;
  }

  /** On his feet at a place at once, wherever he was: for the labs and the activities, never through a door. */
  stand(at: THREE.Vector3, heading: number): void {
    if (this.state === 'driving') this.leaveSeat(true);
    this.ball.disable();
    this.combat?.reset();
    this.figure.sail.open = 0;
    this.handover.stop();
    this.set.follow.enabled = false;
    this.character.ignored = null;
    this.character.enable(at, undefined, true);
    this.state = 'walking';
    this.rooted = this.crossing = this.aloft = this.pause = 0;
    this.heading = heading;
    this.walk.begin(heading);
    this.animator.begin();
    this.velocity.set(0, 0, 0);
    this.position.copy(at);
    this.camera.begin(this.position, heading, true);
  }

  /** Whistles: too far to be seen, or out of sight, the vehicle is brought back behind him. */
  whistle(): void {
    if (!this.afoot || this.recalled > 0) return;
    const { vehicle, position } = this;
    this.effects.say('whistle', null, 0.4);
    this.recalled = RECALL.pause;
    if (this.caller?.()) return;
    if (!this.apart) return; // it is right there
    this.parked.end(vehicle);
    const found = this.doors.recall(vehicle, position, this.view);
    this.parked.begin(true);
    this.prompt.say(found ? 'Votre véhicule est derrière vous' : 'Pas de place ici pour le véhicule', 2.4);
  }

  // --- Drawing ----------------------------------------------------------------------------------------------------

  /** Between two steps of the physics, after the vehicle. */
  sync(alpha: number, dt: number): void {
    const { vehicle, figure, position, velocity, character, ball, walk } = this;
    if (this.state === 'driving') {
      position.copy(vehicle.body.position);
      velocity.copy(vehicle.chassis.linvel());
      this.heading = vehicle.drawnHeading;
      this.view = vehicle.viewHeading;
      return;
    }
    const { drawn, turn } = this;
    let grounded = character.grounded;
    if (isCrossing(this.state)) {
      if (this.state === 'exiting') this.seatFeet(this.from); else this.seatFeet(this.to);
      const t = Math.min(1, this.crossing + (alpha / 60) / (this.state === 'exiting' ? DOOR.time.out : DOOR.time.in)), k = t * t * (3 - 2 * t);
      drawn.lerpVectors(this.from, this.to, k);
      drawn.y += Math.sin(Math.PI * t) * (this.state === 'exiting' ? DOOR.hop.out : DOOR.hop.in);
      this.heading = wrap(this.turnFrom + wrap(this.turnTo - this.turnFrom) * k);
      velocity.set(0, 0, 0);
      grounded = false;
    } else if (this.state === 'ball') {
      drawn.lerpVectors(ball.before, ball.at, alpha);
      turn.slerpQuaternions(ball.turnBefore, ball.turn, alpha);
      drawn.y -= ROLL.radius;
      velocity.copy(ball.velocity);
      const flat = Math.hypot(velocity.x, velocity.z);
      if (flat > 1.5) this.heading = Math.atan2(velocity.x, velocity.z);
      grounded = ball.touching;
    } else {
      drawn.lerpVectors(character.before, character.at, alpha);
      if (this.state === 'rooted') drawn.y -= ROOTS.depth * THREE.MathUtils.smoothstep(this.rooted, 0, 0.35);
      velocity.copy(character.velocity).add(character.carry);
      this.heading = walk.heading;
    }
    position.copy(drawn);
    this.view = this.camera.yaw;
    this.tell(grounded, dt);
    this.draw(alpha, dt);
  }

  /** What the animation has to know. */
  private tell(grounded: boolean, dt: number): void {
    const { motion: m, character, walk, velocity, felt, was, heading, position, vehicle, camera, state } = this;
    const sin = Math.sin(heading), cos = Math.cos(heading);
    if (dt > 0) {
      const ease = 1 - Math.exp(-12 * dt);
      felt.x += ((velocity.x - was.x) / dt - felt.x) * ease;
      felt.z += ((velocity.z - was.z) / dt - felt.z) * ease;
      was.copy(velocity);
    }
    if (state !== 'thrown') this.nimble = false;
    m.state = state === 'thrown' && this.nimble ? 'walking' : state === 'held' && this.hold?.sails ? 'gliding' : state;
    m.climbing = this.hold?.pose === 'climb';
    if (this.hold) { // the angles of the rope, ahead and to his left
      const { x, y, z } = this.hold.line, up = Math.max(0.2, y);
      m.path = Math.atan2(x * sin + z * cos, up);
      m.roll = Math.atan2(x * cos - z * sin, up);
    } else {
      m.path = this.flight.slope;
      m.roll = this.flight.roll;
    }
    m.speed = state === 'ball' ? Math.hypot(velocity.x, velocity.z) : Math.hypot(character.real.x, character.real.z);
    if (isCrossing(state)) m.speed = 0;
    m.up = grounded ? 0 : velocity.y;
    m.grounded = grounded;
    m.turning = walk.turning;
    m.ahead = THREE.MathUtils.clamp(felt.x * sin + felt.z * cos, -30, 30);
    m.left = THREE.MathUtils.clamp(felt.x * cos - felt.z * sin, -30, 30);
    this.slope.lerp(grounded ? character.normal : UP, 1 - Math.exp(-14 * dt)).normalize();
    const { x, y, z } = this.slope;
    m.slope = -(x * sin + z * cos) / Math.max(0.3, y);
    m.bank = -(x * cos - z * sin) / Math.max(0.3, y);
    m.sprinting = walk.sprinting;
    m.sliding = walk.sliding && state === 'walking';
    m.about = walk.about > 0;
    m.air = this.aloft;
    m.impact = walk.impact;
    m.sinceLanding = walk.sinceLanding;
    m.crossing = this.hold?.progress ?? this.crossing;
    // He may go one way and face another. Below a slow step it means nothing.
    const flat = Math.hypot(velocity.x, velocity.z), drift = state === 'walking' && !walk.sliding && flat > 0.5 ? wrap(Math.atan2(velocity.x, velocity.z) - heading) : 0;
    m.drift = wrap(m.drift + wrap(drift - m.drift) * (1 - Math.exp(-(walk.aimed === null ? 9 : 14) * dt)));
    if (walk.aimed === null && Math.abs(drift) < 1.6 && Math.abs(m.drift) < 0.02) m.drift = 0;
    const side = wrap(camera.yaw - heading), there = vehicle.body.position, dx = there.x - position.x, dz = there.z - position.z;
    m.lookSide = Math.abs(side) < 1.8 ? side : 0;
    m.lookUp = camera.pitch + 0.16;
    m.vehicle = Math.hypot(dx, dz) < 60 ? wrap(Math.atan2(dx, dz) - heading) : null;
    m.wind = Math.hypot(velocity.x - this.wind.x * 1.5, velocity.z - this.wind.y * 1.5);
  }

  private draw(alpha: number, dt: number): void {
    const { figure, animator, motion, position, heading, state, spin, set: { terrain, tint } } = this, { root, tilt, sail } = figure;
    figure.place(position.x, position.y, position.z, state === 'ball' ? 0 : heading);
    this.combat?.brace(heading, motion.speed, alpha, dt);
    animator.update(motion, dt);
    if (state === 'ball') {
      root.position.y += ROLL.radius - PIVOT;
      tilt.quaternion.copy(this.turn);
    } else if (spin.w ** 2 < 0.9999) {
      spin.slerp(WHOLE, 1 - Math.exp(-16 * dt));
      tilt.quaternion.multiply(spin);
    }
    if (this.combat) {
      this.combat.draw(this.set.daylight.night, dt);
      this.jolt = Math.max(this.jolt, this.combat.jolt);
      this.combat.jolt = 0;
    }
    sail.update(state === 'gliding' || (state === 'held' && !!this.hold?.sails), state === 'gliding' ? Math.min(1, 0.15 + this.flight.speed / 26 + (this.flight.stalled ? 0.4 : 0)) : 0.2, dt);
    sail.mesh.rotation.set(-0.8 * this.flight.slope - 0.12, 0, -this.flight.roll);
    figure.wear();
    // The ground right under him; on a roof or a bridge, what he stands on.
    const ground = motion.grounded || state === 'rooted' ? position.y : terrain.deck(position.x, position.z, position.y) ?? terrain.height(position.x, position.z);
    figure.shade(motion.grounded && state !== 'rooted' ? position.y : ground, motion.grounded ? this.slope : UP);
    const light = terrain.sunlight(position.x, position.z);
    figure.sunlight.value += (light * cloudShade(position.x, position.z) - figure.sunlight.value) * (1 - Math.exp(-10 * dt));
    if ((this.sunIn -= dt) <= 0) { this.sunIn = 0.25; this.effects.sun = light; this.effects.light.copy(tint); }
    this.effects.hum(state === 'ball' && motion.grounded ? motion.speed : 0, state === 'gliding' ? this.flight.speed : 0, state === 'ball' || motion.grounded ? 0 : -motion.up);
  }

  /** The picture. At the wheel it is that of the vehicle, already placed. */
  shoot(dt: number): void {
    const { camera, terrain } = this.set, { followed } = this;
    if (this.out) {
      followed.state = this.hold?.pose === 'climb' ? 'walking' : this.state;
      followed.heading = this.heading;
      followed.speed = Math.hypot(this.velocity.x, this.velocity.z);
      followed.sprinting = this.walk.sprinting && this.motion.speed > 5;
      followed.aimed = this.state === 'walking' ? this.combat?.facing ?? null : null;
      followed.armed = !!this.combat && this.combat.gun.out && this.combat.gun.state !== 'holstering';
      followed.own = isCrossing(this.state) ? this.vehicle.collider : this.character.ignored;
      this.camera.update(followed, dt);
    }
    this.handover.apply(camera, this.position, (x, z) => terrain.height(x, z), dt);
    // Against a wall, the camera ends up inside his hat.
    if (!this.out) return;
    this.figure.root.visible = this.camera.reach > 0.75 || camera.position.distanceTo(this.position) > 1.6;
    camera.getWorldDirection(this.aim).multiplyScalar(4).add(camera.position);
  }

  recenter(): void { this.camera.recenter(); }

  /** Share of the radio of the vehicle heard from here. */
  get radio(): number {
    if (this.state === 'driving') return 1;
    return 0.85 / (1 + (this.position.distanceTo(this.vehicle.body.position) / 7) ** 2);
  }

  takeJolt(): number {
    const { jolt } = this;
    this.jolt = 0;
    return Math.min(1, jolt);
  }
}
