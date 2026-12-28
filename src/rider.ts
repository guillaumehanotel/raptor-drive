import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Prickly Pete's upper body (tools/build-pete.mjs), seat contact at the origin, shoulder sockets from the file. */
export interface Pete { model: THREE.Object3D; shoulders: [number, number, number][]; width: number }

/** The cars' wheels turn about this axis (vehicle.ts STEERING), the same in all three cabins. */
const WHEEL_AXIS = point(0, 0.409, -0.9125).normalize();
const WHEEL_UP = point(1, 0, 0).cross(WHEEL_AXIS); // up along the rim, at twelve o'clock

interface SeatSpec {
  /** Moves the whole rider, drawn on a plain motorbike, onto this seat. */
  offset: THREE.Vector3;
  /** Smaller, under a low roof. */
  scale?: number;
  /** Right grip in the vehicle's frame, mirrored for the left (two-wheelers, tuk-tuk and boom lift). */
  hand?: THREE.Vector3;
  /** Steering wheel centre in the vehicle's frame (cars): hands at ten to two on the rim. */
  wheel?: THREE.Vector3;
  /** Where the hands hold it: radius (m) and angle from twelve o'clock (rad). A rim, unless told otherwise. */
  grip?: { radius: number; angle: number };
  /** Knee and foot in the rider's frame, when the legs do not straddle a tank. */
  knee?: THREE.Vector3;
  foot?: THREE.Vector3;
}

/** Where the rider sits on each vehicle. Cars: from the driver's eye in main.ts, on the left-hand side. */
const SEATS = {
  sv650: { offset: point(0, 0.11, 0.02), hand: point(0.31, 1.11, 0.29), knee: point(0.215, 0.7, 0.08), foot: point(0.235, 0.265, -0.13) },
  verona: { offset: point(0, 0.245, 0.045), hand: point(0.26, 1.15, 0.22) },
  // The tuk-tuk's driver sits on the bench in front of the passengers, feet on the floor.
  tuktuk: { offset: point(0, -0.07, 0.47), hand: point(0.22, 1.06, 0.63), knee: point(0.17, 0.83, 0.02), foot: point(0.17, 0.47, 0.14) },
  ranger: { offset: point(0.36, 0.08, 0.38), wheel: point(0.398, 1.188, 0.67), knee: point(0.16, 0.86, 0.12), foot: point(0.16, 0.4, 0.33) },
  peugeot: { offset: point(0.36, -0.27, 0.22), wheel: point(0.36, 0.81, 0.513), knee: point(0.16, 0.86, 0.12), foot: point(0.16, 0.4, 0.33) },
  vw: { offset: point(0.39, 0.1, 1.58), wheel: point(0.39, 1.14, 1.83), knee: point(0.16, 0.86, 0.1), foot: point(0.16, 0.42, 0.26) },
  // Right-hand drive.
  multipla: { offset: point(-0.405, -0.13, 0.32), wheel: point(-0.405, 0.955, 0.64), grip: { radius: 0.2, angle: 1.05 }, knee: point(0.16, 0.86, 0.12), foot: point(0.16, 0.42, 0.33) },
  barbie: { offset: point(0.36, -0.03, -0.15), scale: 0.74, wheel: point(0.36, 0.8, 0.235), grip: { radius: 0.15, angle: 1.05 }, knee: point(0.15, 0.86, 0.12), foot: point(0.13, 0.54, 0.42) },
  impala: { offset: point(0.488, -0.146, 0.178), scale: 0.88, wheel: point(0.488, 0.943, 0.272), grip: { radius: 0.15, angle: 1.05 }, knee: point(0.16, 0.86, 0.12), foot: point(0.16, 0.54, 0.4) },
  delorean: { offset: point(0.462, -0.125, 0.003), scale: 0.75, wheel: point(0.462, 0.69, 0.265), grip: { radius: 0.15, angle: 1.05 }, knee: point(0.16, 0.84, 0.12), foot: point(0.14, 0.58, 0.42) },
  citroen: { offset: point(0.255, 0.073, 0.147), scale: 0.85, wheel: point(0.255, 0.992, 0.308), knee: point(0.15, 0.86, 0.12), foot: point(0.13, 0.5, 0.42) },
  gti: { offset: point(0.351, -0.015, 0.19), scale: 0.8, wheel: point(0.351, 0.873, 0.398), knee: point(0.15, 0.86, 0.12), foot: point(0.13, 0.5, 0.42) },
  nissan: { offset: point(0.357, -0.15, 0.02), scale: 0.78, wheel: point(0.357, 0.733, 0.235), knee: point(0.15, 0.86, 0.12), foot: point(0.13, 0.54, 0.42) },
  landcruiser: { offset: point(0.41, 0.36, 0.05), scale: 0.92, wheel: point(0.41, 1.361, 0.329), knee: point(0.16, 0.86, 0.12), foot: point(0.15, 0.42, 0.33) },
  oldtimer: { offset: point(0.37, 0.27, 0.02), scale: 0.95, wheel: point(0.37, 1.29, 0.34), knee: point(0.16, 0.86, 0.12), foot: point(0.15, 0.42, 0.33) },
  forklift: { offset: point(0.09, 0.45, 0.02), scale: 0.78, wheel: point(0.09, 1.335, 0.302), grip: { radius: 0.14, angle: 1.2 }, knee: point(0.16, 0.86, 0.12), foot: point(0.15, 0.42, 0.3) },
  // Standing in the basket, hands on the front rail.
  boomlift: { offset: point(-0.27, 2.2, 3.35), hand: point(0.24, 3.12, 3.68), knee: point(0.115, 0.45, -0.24), foot: point(0.125, 0.08, -0.24) },
  sandshark: { offset: point(0.215, 0.08, 0.236), scale: 0.8, wheel: point(0.227, 0.867, 0.14), grip: { radius: 0.085, angle: 1.35 }, knee: point(0.13, 0.87, 0.1), foot: point(0.11, 0.58, 0.42) },
  hopper: { offset: point(0.247, -0.06, -0.07), wheel: point(0.242, 0.978, 0.136), knee: point(0.15, 0.88, 0.13), foot: point(0.13, 0.52, 0.42) },
} satisfies Record<string, SeatSpec>;
export type Seat = keyof typeof SEATS;
const HIPS = point(0, 0.7, -0.27); // where the rider's body rests, in his own frame

/** Where the driver sits, in the vehicle's frame, or null when the vehicle has a pilot of its own. */
export function seatOf(car: string): THREE.Vector3 | null {
  const spec: SeatSpec | undefined = (SEATS as Record<string, SeatSpec>)[car];
  return spec ? HIPS.clone().multiplyScalar(spec.scale ?? 1).add(spec.offset) : null;
}

/** A seated rider in the vehicle's local coordinates. The hands follow the grips. */
export class Rider extends THREE.Group {
  /** Set once before the vehicles are prepared. Without it the rider is the plain biker. */
  static pete: Pete | null = null;

  private readonly arms: ((fork: THREE.Object3D | null, turn: number) => void)[] = [];

  private readonly legs: ((angle: number) => void)[] = [];

  constructor(seat: Seat = 'sv650') {
    super();
    const spec: SeatSpec = SEATS[seat];
    const cyclist = seat === 'verona';
    this.position.copy(spec.offset);
    const scale = spec.scale ?? 1;
    this.scale.setScalar(scale);
    const pete = Rider.pete;
    // Pete wears brown trousers and gloves, and his arms are green stems.
    const leather = new THREE.MeshStandardMaterial({ color: pete ? 0x5f7a32 : 0x242126, roughness: 0.62 });
    const boots = new THREE.MeshStandardMaterial({ color: pete ? 0x5a321d : 0x151619 });
    const denim = new THREE.MeshStandardMaterial({ color: pete ? 0x47321f : 0x293345 });
    const paint = new THREE.MeshStandardMaterial({ color: 0xd3541e, roughness: 0.32 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x172230, metalness: 0.45, roughness: 0.16 });
    const sphere: THREE.BufferGeometry = new THREE.SphereGeometry(1, 24, 16);
    const tube = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
    const ball = new THREE.SphereGeometry(1, 16, 10);
    const shape = (material: THREE.Material, at: THREE.Vector3, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(sphere, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.copy(at);
      mesh.scale.set(x, y, z);
      this.add(mesh);
      return mesh;
    };
    // A tube with a ball at its start: round whatever its length, and the ball of the next limb fills the joint.
    const limb = (material: THREE.Material, radius: number, joint = radius) => {
      const mesh = shape(material, point(0, 0, 0), radius, 1, radius);
      mesh.geometry = tube;
      const end = shape(material, point(0, 0, 0), joint, joint, joint);
      end.geometry = ball;
      return (a: THREE.Vector3, b: THREE.Vector3) => {
        end.position.copy(a);
        mesh.position.lerpVectors(a, b, 0.5);
        mesh.scale.y = a.distanceTo(b);
        mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      };
    };
    if (pete) {
      const body = pete.model.clone();
      body.position.copy(HIPS);
      body.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
      this.add(body);
      shape(denim, point(0, 0.79, -0.29), 0.16, 0.1, 0.14);
    } else {
      shape(denim, point(0, 0.808, -0.29), 0.168, 0.12, 0.15);
      shape(leather, point(0, 1.058, -0.215), 0.196, 0.325, 0.139).rotation.x = 0.31;
      shape(leather, point(0, 1.244, -0.155), 0.234, 0.126, 0.142);
      shape(boots, point(0, 1.355, -0.125), 0.085, 0.135, 0.09);
      shape(paint, point(0, 1.5, -0.093), 0.143, 0.17, 0.164);
      shape(glass, point(0, 1.51, -0.02), 0.141, 0.08, 0.122);
      shape(boots, point(0, 1.392, -0.056), 0.123, 0.057, 0.15);
    }
    for (const s of [-1, 1]) {
      const knee = spec.knee ? point(s * spec.knee.x, spec.knee.y, spec.knee.z) : point(s * 0.188, 0.675, 0.075);
      const hip = point(s * 0.094, 0.83, -0.302);
      const thigh = limb(denim, 0.089);
      const shin = limb(denim, 0.067, 0.089);
      const foot = shape(boots, spec.foot ? point(s * spec.foot.x, spec.foot.y, spec.foot.z) : point(s * 0.218, 0.276, 0.073), 0.063, 0.075, 0.155);
      if (cyclist) this.legs.push(angle => {
        foot.position.set(s * 0.13, 0.365 + s * 0.17 * Math.sin(angle), -0.096 - s * 0.17 * Math.cos(angle)).sub(this.position);
        const ankle = foot.position.clone().add(point(0, 0.035, -0.055));
        const axis = ankle.clone().sub(hip);
        const bend = Math.sqrt(Math.max(0, 0.445 ** 2 - axis.lengthSq() / 4));
        knee.lerpVectors(hip, ankle, 0.5).addScaledVector(point(s * 0.12, axis.z, -axis.y).normalize(), bend);
        thigh(hip, knee);
        shin(knee, ankle);
      });
      else {
        thigh(hip, knee);
        shin(knee, foot.position.clone().add(point(0, 0.035, -0.064)));
      }
      const socket = pete?.shoulders.find(p => Math.sign(p[0]) === s);
      const shoulder = socket ? point(socket[0], socket[1] + 0.7, socket[2] - 0.27) : point(s * 0.184, 1.25, -0.16);
      const upper = limb(leather, pete ? 0.036 : 0.069);
      const lower = limb(leather, pete ? 0.032 : 0.058, pete ? 0.036 : 0.069);
      const glove = shape(boots, shoulder, 0.066, 0.055, 0.074);
      this.arms.push((fork, turn) => {
        let hand: THREE.Vector3;
        if (spec.wheel) {
          const { radius, angle } = spec.grip ?? { radius: 0.17, angle: 1.05 };
          // The hands go round with the rim up to about 45°, then the wheel slides through them.
          const a = THREE.MathUtils.clamp(turn, -Math.PI / 4, Math.PI / 4) + s * angle;
          // Angle from twelve o'clock; the driver faces +Z, so his left (+X) is where the rim goes when turning left.
          hand = spec.wheel.clone().addScaledVector(WHEEL_UP, radius * Math.cos(a)).add(point(radius * Math.sin(a), 0, 0)).sub(this.position).divideScalar(scale);
        } else {
          const grip = spec.hand!;
          hand = point(this.position.x + s * grip.x, grip.y, grip.z);
          if (fork) hand.sub(fork.position).applyQuaternion(fork.quaternion).add(fork.position);
          hand.sub(this.position);
        }
        // Pete's sleeves open on his sides, under the poncho: the elbow goes out past the poncho before
        // the forearm turns to the grip, otherwise the arm crosses the cloth and comes out of his chest.
        const elbow = pete
          ? point(s * (pete.width / 2 + 0.07), shoulder.y - 0.1, THREE.MathUtils.lerp(shoulder.z, hand.z, 0.3))
          : shoulder.clone().lerp(hand, 0.44).add(point(0.09 * s, -0.15, -0.033));
        upper(shoulder, elbow);
        lower(elbow, hand);
        glove.position.copy(hand);
      });
    }
  }

  /** `fork` turns the grips of two-wheelers and the tuk-tuk; `turn` (rad, left positive) the cars' wheel. */
  steer(fork: THREE.Object3D | null, angle: number, turn = 0): void {
    for (const pose of this.legs) pose(angle);
    for (const pose of this.arms) pose(fork, turn);
  }
}
