import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Terrain } from '../terrain';
import type { Character } from './character';

/** What the player asks, in the axes of the view. Kept from one image to the next steps. */
export interface Intent {
  x: number; // -1..1, positive = right
  y: number; // -1..1, positive = away from the camera
  sprint: boolean;
  slow: boolean;
  jump: boolean; // pressed since the last step
  held: boolean; // and still down
}

/** Everything that decides how Pete feels underfoot. */
export const PACE = {
  walk: 1.8, run: 4.2, sprint: 7, // m/s
  speedUp: 30, slowDown: 34, air: 9, // m/s²
  turn: 12, sprintTurn: 7.5, spin: 18, // 1/s, how fast he faces where he goes
  about: { angle: 2.2, speed: 3, time: 0.2 }, // rad, m/s, s: a half turn on one foot
  climb: 0.55, descent: 0.15, // share of the speed lost going up, won going down
  sand: 0.92, mud: 0.84, // of the speed
  slick: 0.4, // of the grip, on wet rock and roads
};
export const JUMP = {
  speed: 6.6, rise: 16, fall: 22, limit: 38, // m/s, m/s², m/s² and m/s: about 1.35 m high
  short: 0.5, // of the speed left when the button is let go
  late: 0.1, early: 0.12, // s: after the edge, before the ground
};
const SLIDE = { from: 0.64, grip: 0.35, control: 4, limit: 16 }; // normal.y under which he slips, m/s², m/s
const STICK = { walk: 0.5 }; // share of the stick that only walks
/** While he aims, his legs follow the gun: rad of play at rest, rad from the gun at most, then the angle of a step from which he walks backwards, and back. */
const DUEL = { slack: 0.35, most: 0.95, back: [2.4, 2.1], turn: 16, sprint: 1.2 };
const FEEL_EVERY = 0.15; // s between two looks at what the ground is made of
const HARD = { from: 9, most: 0.55 }; // m/s of a landing that stops him, s

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Turns the intent into a velocity. It knows nothing of the drawing, of the camera, nor of the vehicle. */
export class Locomotion {
  /** Where he faces, rad. */
  heading = 0;
  /** Where the gun points while he shoots, rad: then his legs go one way and his chest another. */
  aimed: number | null = null;
  /** rad/s, for the lean of the body. */
  turning = 0;
  /** Asked speed, m/s. */
  wanted = 0;
  sprinting = false;
  sliding = false;
  /** s left of a half turn. */
  about = 0;
  /** s since the ground was left. */
  air = 0;
  /** Speed of the last landing, m/s, and since when. */
  impact = 0;
  sinceLanding = 9;
  jumped = false; // during the last step
  landed = false;
  /** What is underfoot, 0..1. */
  readonly ground = { sand: 1, hard: 0, wet: 0, metal: 0, asphalt: 0, rock: 0, gravel: 0 };
  /** Rain on the ground, 0..1, and wind, m/s: told by the weather. */
  wet = 0;
  readonly wind = new THREE.Vector2();

  private readonly wish = new THREE.Vector2();
  private feel = 0;
  private late = 0;
  private early = 0;
  private rising = false;
  private falling = 0;
  private stunned = 0;
  private backing = false;
  private shifting = false;

  constructor(private readonly character: Character, private readonly terrain: Terrain) {}

  begin(heading: number): void {
    this.heading = heading;
    this.turning = this.wanted = this.about = this.air = this.impact = this.late = this.early = this.falling = this.stunned = 0;
    this.sprinting = this.sliding = this.jumped = this.landed = this.rising = this.backing = this.shifting = false;
    this.aimed = null;
    this.sinceLanding = 9;
    this.feel = 0;
  }

  /** Before the character moves. `yaw`: where the camera looks. */
  before(intent: Intent, yaw: number, dt: number): void {
    const { character, wish, ground } = this, { velocity, normal, grounded } = character;
    this.jumped = this.landed = false;
    this.sinceLanding += dt;
    this.stunned = Math.max(0, this.stunned - dt);
    if (grounded) this.sense(character.at, character.support, dt);

    const sin = Math.sin(yaw), cos = Math.cos(yaw), size = Math.min(1, Math.hypot(intent.x, intent.y));
    wish.set(sin * intent.y - cos * intent.x, cos * intent.y + sin * intent.x);
    if (size > 0.01) wish.normalize();
    // Nobody sprints sideways.
    const astray = this.aimed === null || size < 0.01 ? 0 : Math.abs(wrap(Math.atan2(wish.x, wish.y) - this.aimed));
    this.sprinting = intent.sprint && size > 0.4 && !this.sliding && astray < DUEL.sprint;
    let speed = size < 0.01 ? 0 : size <= STICK.walk ? PACE.walk * (0.35 + 0.65 * size / STICK.walk) : THREE.MathUtils.lerp(PACE.walk, PACE.run, (size - STICK.walk) / (1 - STICK.walk));
    if (this.sprinting) speed = PACE.sprint;
    if (intent.slow) speed = Math.min(speed, PACE.walk);
    if (grounded) {
      const rise = -(normal.x * wish.x + normal.z * wish.y) / Math.max(0.2, normal.y);
      speed *= rise > 0 ? 1 - Math.min(PACE.climb, 0.75 * rise) : 1 + Math.min(PACE.descent, -0.35 * rise);
      speed *= 1 - (1 - PACE.sand) * ground.sand - (1 - PACE.mud) * ground.wet * (1 - ground.hard);
      speed *= 1 - 0.85 * Math.min(1, this.stunned / 0.25);
    }
    this.wanted = speed;

    this.sliding = grounded && normal.y < SLIDE.from && !character.support;
    if (this.sliding) this.slip(dt);
    else this.steer(speed, grounded, dt);
    this.face(size > 0.01 ? speed : 0, dt);
    this.leap(intent, dt);

    if (character.grounded) {
      // Along the ground, up or down. Pressed onto it, he would not climb: the physics takes from his speed what pushes into a slope.
      const along = -(normal.x * velocity.x + normal.z * velocity.z) / Math.max(0.3, normal.y);
      velocity.y = this.sliding ? along - 2 : along - 0.1;
      this.falling = 0;
    } else {
      velocity.y = Math.max(-JUMP.limit, velocity.y - (velocity.y > 0 ? JUMP.rise : JUMP.fall) * dt);
      this.falling = Math.max(this.falling, -velocity.y);
    }
  }

  /** After it moved. */
  after(dt: number): void {
    const { character } = this;
    if (character.grounded) {
      if (this.air > 0.08 || this.falling > 3) {
        this.impact = this.falling;
        this.sinceLanding = 0;
        this.landed = true;
        this.feel = 0;
        if (this.impact > HARD.from) this.stunned = Math.min(HARD.most, (this.impact - HARD.from) * 0.05);
      }
      this.air = 0;
      this.late = JUMP.late;
      this.falling = 0;
      this.rising = false;
      this.heading += character.spin * dt;
    } else {
      this.air += dt;
      this.late -= dt;
    }
  }

  private steer(speed: number, grounded: boolean, dt: number): void {
    const { velocity } = this.character, { wish, ground } = this;
    const grip = grounded ? 1 - (1 - PACE.slick) * ground.wet * ground.hard : 1;
    const flat = Math.hypot(velocity.x, velocity.z);
    if (grounded && this.aimed === null && this.about <= 0 && speed > 0 && flat > PACE.about.speed && Math.abs(wrap(Math.atan2(wish.x, wish.y) - Math.atan2(velocity.x, velocity.z))) > PACE.about.angle) this.about = PACE.about.time;
    this.about = Math.max(0, this.about - dt);
    // The breeze is nothing, a storm leans on him.
    const wx = this.wind.x * (grounded ? 0.25 : 0.6), wz = this.wind.y * (grounded ? 0.25 : 0.6);
    const tx = (speed ? wish.x * speed : 0) + (grounded && !speed ? 0 : wx), tz = (speed ? wish.y * speed : 0) + (grounded && !speed ? 0 : wz);
    const dx = tx - velocity.x, dz = tz - velocity.z, gap = Math.hypot(dx, dz);
    // In the air nothing slows him down but the opposite wish: the run-up is kept.
    const rate = !grounded ? (speed ? PACE.air : 1) : (speed > flat - 0.3 && this.about <= 0 ? PACE.speedUp : PACE.slowDown) * grip;
    const most = rate * dt;
    if (!grounded && flat > speed && speed > 0 && velocity.x * wish.x + velocity.z * wish.y > 0.8 * flat) return;
    const k = gap > most ? most / gap : 1;
    velocity.x += dx * k;
    velocity.z += dz * k;
  }

  /** Too steep to stand: down, with a little say in the direction. */
  private slip(dt: number): void {
    const { velocity, normal } = this.character, { wish } = this, flat = Math.hypot(normal.x, normal.z) || 1;
    const pull = 14 * flat * normal.y * dt, speed = Math.hypot(velocity.x, velocity.z);
    velocity.x += (normal.x / flat) * pull + (this.wanted ? wish.x * SLIDE.control * dt : 0) - velocity.x * SLIDE.grip * dt;
    velocity.z += (normal.z / flat) * pull + (this.wanted ? wish.y * SLIDE.control * dt : 0) - velocity.z * SLIDE.grip * dt;
    if (speed > SLIDE.limit) { velocity.x *= SLIDE.limit / speed; velocity.z *= SLIDE.limit / speed; }
  }

  private face(speed: number, dt: number): void {
    const { velocity, grounded } = this.character, flat = Math.hypot(velocity.x, velocity.z);
    const was = this.heading;
    if (this.sliding && flat > 1) this.toward(Math.atan2(velocity.x, velocity.z), 6, dt);
    else if (this.aimed !== null) this.square(speed > 0, this.aimed, dt);
    else if (speed) this.toward(Math.atan2(this.wish.x, this.wish.y), !grounded ? 5 : this.about > 0 ? PACE.spin : this.sprinting ? PACE.sprintTurn : PACE.turn, dt);
    const rate = wrap(this.heading - was) / dt;
    this.turning += (rate - this.turning) * (1 - Math.exp(-14 * dt));
  }

  /** His legs under a chest that aims: the way he goes is kept, forwards, sideways or backwards. */
  private square(moving: boolean, aimed: number, dt: number): void {
    if (!moving) {
      const away = Math.abs(wrap(aimed - this.heading));
      this.shifting = away > (this.shifting ? 0.08 : DUEL.slack);
      if (this.shifting) this.toward(aimed, DUEL.turn, dt);
      this.backing = false;
      return;
    }
    const way = Math.atan2(this.wish.x, this.wish.y);
    this.backing = Math.abs(wrap(way - aimed)) > DUEL.back[this.backing ? 1 : 0];
    this.toward(aimed + THREE.MathUtils.clamp(wrap(way + (this.backing ? Math.PI : 0) - aimed), -DUEL.most, DUEL.most), DUEL.turn, dt);
  }

  /** Turns to face `heading`, at `rate` per second. */
  toward(heading: number, rate: number, dt: number): void {
    this.heading = wrap(this.heading + wrap(heading - this.heading) * (1 - Math.exp(-rate * dt)));
  }

  private leap(intent: Intent, dt: number): void {
    const { character } = this;
    this.early = intent.jump ? JUMP.early : this.early - dt;
    if (this.early > 0 && this.late > 0 && !this.rising && this.stunned < 0.3) {
      character.leap(JUMP.speed);
      // Off a slope too steep to stand on, away from it.
      if (this.sliding) { character.velocity.x += character.normal.x * 3; character.velocity.z += character.normal.z * 3; }
      this.jumped = this.rising = true;
      this.early = this.late = 0;
      this.sliding = false;
      this.falling = 0;
    }
    if (this.rising && !intent.held) {
      if (character.velocity.y > 1.5) character.velocity.y *= JUMP.short;
      this.rising = false;
    }
  }

  /** What is underfoot. The answer is made of objects: not at each step. */
  sense(at: { x: number; y: number; z: number }, support: RAPIER.Collider | null, dt: number): void {
    if ((this.feel -= dt) > 0) return;
    this.feel = FEEL_EVERY;
    const { ground } = this, body = support?.parent();
    if (body && !body.isFixed()) {
      Object.assign(ground, { sand: 0, hard: 1, metal: 1, asphalt: 0, rock: 0, gravel: 0, wet: this.wet });
      return;
    }
    const s = this.terrain.surface(at.x, at.z, at.y), built = at.y > this.terrain.height(at.x, at.z) + 0.3 && s.asphalt < 0.5;
    const hard = built ? 1 : Math.max(s.rock, s.salt, s.asphalt, 0.5 * s.gravel) * (1 - s.mud);
    Object.assign(ground, { sand: built ? 0 : Math.max(0, 1 - hard - s.mud - 0.5 * s.dirt), hard, metal: 0, asphalt: s.asphalt, rock: built ? 1 : s.rock, gravel: s.gravel, wet: Math.max(s.mud, this.wet) });
  }
}
