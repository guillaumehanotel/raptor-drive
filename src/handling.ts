import * as THREE from 'three';

/** How the truck moves. `default` keeps it near its wheels, `free` lets it flip and puts it back on its wheels. */
export type Handling = 'default' | 'free';

const STORAGE_KEY = 'raptor-drive:handling';

export const storedHandling = (): Handling => (localStorage.getItem(STORAGE_KEY) === 'default' ? 'default' : 'free');
export const storeHandling = (handling: Handling): void => localStorage.setItem(STORAGE_KEY, handling);

/** Everything specific to the free handling. The rest is shared: see TUNING in profiles.ts. */
export const FREE = {
  centerOfMass: 0.62,       // m above the ground (default: wheel radius, about 0.47)
  bodyFriction: 0.08,       // the roof and the sides slide on the sand instead of stopping the truck (default: 0.4)

  flipRate: 2,              // rad/s at most, somersault with the pedals
  rollRate: 2,              // rad/s at most, barrel roll with the steering
  spinRate: 1.7,            // rad/s at most, flat spin with handbrake + steering
  spinUpTap: 0.8,           // rad/s², when a key has just been pressed: a tap only tilts the truck
  spinUpHeld: 2.6,          // rad/s², once it has been held for...
  spinUpTime: 1.1,          // ...s: that launches a whole turn
  spinDown: 1.2,            // 1/s, how fast the spin dies once the keys are released
  holdDelay: 0.25,          // s in the air before the keys already pressed on the ramp are looked at: the brake counts...
  wholeTurn: 3.3,           // ...and the others only if the flight lasts that long, s, enough for a whole turn

  assistAngle: 75 * THREE.MathUtils.DEG2RAD, // keys released and closer than this to the slope below: the truck lines up by itself
  assistStiffness: 5,
  assistDamping: 3.5,

  tippedUp: 0.55,           // cosine of the angle with the ground past which a truck that touches it has fallen over
  rightingDelay: 0.3,       // s lying there before it gets up
  rightingTime: 0.4,        // s, plus
  rightingTimePerRad: 0.28, // s for each radian to turn
  rightingHop: 0.22,        // share of that time gravity takes to bring the hop back down
  turnAroundSpeed: 5,       // m/s: above, it also ends up facing the way it travels
};

/** The turn that brings a fallen truck back on its wheels: a roll around its length, with a half spin if it slides backward. */
export class Righting {
  readonly duration: number;
  private time = 0;
  private readonly level: THREE.Quaternion; // ground slope
  private readonly rest: THREE.Quaternion;  // what is neither heading nor roll

  constructor(from: THREE.Quaternion, normal: THREE.Vector3, private readonly heading: number, private readonly turn: number) {
    this.level = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    const flat = this.frame(heading).invert().multiply(from);
    const up = UP.clone().applyQuaternion(flat);
    this.roll = Math.atan2(-up.x, up.y);
    this.rest = new THREE.Quaternion().setFromAxisAngle(FORWARD, -this.roll).multiply(flat);
    if (this.rest.w < 0) this.rest.set(-this.rest.x, -this.rest.y, -this.rest.z, -this.rest.w);
    const angle = Math.max(Math.abs(this.roll), Math.abs(turn), 2 * Math.acos(Math.min(1, this.rest.w)));
    this.duration = FREE.rightingTime + FREE.rightingTimePerRad * angle;
  }

  private readonly roll: number;

  get done(): boolean {
    return this.time >= this.duration;
  }

  /** Where the truck should point after one more step. */
  next(dt: number): THREE.Quaternion {
    this.time += dt;
    const share = THREE.MathUtils.smoothstep(this.time / this.duration, 0, 1);
    return this.frame(this.heading + this.turn * share)
      .multiply(new THREE.Quaternion().setFromAxisAngle(FORWARD, this.roll * (1 - share)))
      .multiply(this.rest.clone().slerp(new THREE.Quaternion(), share));
  }

  private frame(heading: number): THREE.Quaternion {
    return this.level.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, heading));
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
