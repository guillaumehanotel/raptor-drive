import * as THREE from 'three';

const ORBIT = (2 * Math.PI) / 170; // rad/s
const SHOT = { distance: 10, height: 1.5, fov: 38, target: 1.05 };
const FRAME = { radius: 3.3, small: 0.6, height: 0.53 }; // m around the pick-up; smaller ones still look smaller; share of the height looked at
const SWING = { angle: 0.6, rate: 4.5 }; // rad when another vehicle is chosen, 1/s
const NARROW = 0.83; // width / height of a window under which the view steps back, to keep the whole vehicle
const SIDE = 0.32; // the truck stands this far right of the center, 1 = the edge of the screen
/** Way to the driver's seat, in truck axes: around the front left corner, then through the door window. */
const ENTRY = [new THREE.Vector3(5.5, 2.3, 6), new THREE.Vector3(3.8, 1.75, 0.2)];
const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** Turns slowly around the parked truck, then flies to the driving view. */
export class MenuCamera {
  /** Share of the screen height taken by the menu at the bottom, less what it takes at the top. */
  covered = 0;
  private readonly frame = { scale: 1, target: SHOT.target };
  private readonly wanted = { scale: 1, target: SHOT.target };
  private swing = 0; // rad left to turn
  /** Around the truck, in world axes. Starts on a random three-quarter front view. */
  private angle: number;
  private readonly distance = SHOT.distance * (0.9 + 0.25 * Math.random());
  private readonly height = SHOT.height * (0.7 + 0.8 * Math.random());

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly groundHeight: (x: number, z: number) => number,
    heading: number,
  ) {
    this.angle = heading + (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random());
  }

  /** Fit the view to a vehicle. */
  fit(extent: THREE.Box3): void {
    const size = extent.getSize(new THREE.Vector3());
    size.z = 2 * Math.max(-extent.min.z, extent.max.z); // the view turns around the origin, which forks or a boom leave far behind
    const share = size.length() / 2 / FRAME.radius;
    this.wanted.scale = share < 1 ? share ** FRAME.small : share;
    this.wanted.target = extent.max.y * FRAME.height;
  }

  /** At once, for the first vehicle. */
  settle(): void {
    Object.assign(this.frame, this.wanted);
  }

  turn(direction: number): void {
    this.swing = THREE.MathUtils.clamp(this.swing + direction * SWING.angle, -Math.PI, Math.PI);
  }

  /** The same trip when the player drives from the seat. */
  enter(truck: THREE.Object3D, home: THREE.Vector3, progress: number, dt: number): void {
    const { camera } = this;
    const [seat, facing, fov] = [camera.position.clone(), camera.quaternion.clone(), camera.fov];
    this.update(home, home, 0, progress > 0 ? 0 : dt);
    const t = smooth(progress);
    const path = new THREE.CubicBezierCurve3(camera.position.clone(), truck.localToWorld(ENTRY[0].clone()), truck.localToWorld(ENTRY[1].clone()), seat);
    path.getPoint(t, camera.position);
    camera.position.y = Math.max(camera.position.y, this.groundHeight(camera.position.x, camera.position.z) + 0.6);
    camera.quaternion.slerp(facing, t * t);
    this.lens(THREE.MathUtils.lerp(SHOT.fov, fov, t), fov);
  }

  /** Call after the driving camera: at `progress` 1 the view is exactly the one it left. */
  update(truck: THREE.Vector3, look: THREE.Vector3, progress: number, dt: number): void {
    const { camera } = this;
    const t = smooth(progress);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.swing = 0;
      this.settle();
    } else {
      const ease = 1 - Math.exp(-SWING.rate * dt);
      this.angle += ORBIT * (1 - t) * dt + this.swing * ease;
      this.swing -= this.swing * ease;
      this.frame.scale += (this.wanted.scale - this.frame.scale) * ease;
      this.frame.target += (this.wanted.target - this.frame.target) * ease;
    }
    // Around the truck, never through it: angle, distance and height travel separately.
    const end = camera.position.clone().sub(truck);
    const turn = Math.atan2(end.x, end.z) - this.angle;
    const angle = this.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
    const distance = THREE.MathUtils.lerp(this.distance * this.frame.scale * Math.max(1, NARROW / camera.aspect), Math.hypot(end.x, end.z), t);
    const [x, z] = [truck.x + Math.sin(angle) * distance, truck.z + Math.cos(angle) * distance];
    const y = THREE.MathUtils.lerp(truck.y + this.height, camera.position.y, t);
    camera.position.set(x, Math.max(y, this.groundHeight(x, z) + 0.6), z);
    const fov = THREE.MathUtils.lerp(SHOT.fov, camera.fov, t);
    camera.lookAt(truck.clone().setY(truck.y + this.frame.target).lerp(look, t));
    // The words are on the left. A narrow window has no room for both.
    const room = THREE.MathUtils.clamp(camera.aspect - 0.8, 0, 1);
    camera.rotateY(Math.atan(SIDE * room * camera.aspect * Math.tan(THREE.MathUtils.degToRad(fov / 2))) * (1 - t));
    camera.rotateX(-Math.atan(this.covered * Math.tan(THREE.MathUtils.degToRad(fov / 2))) * (1 - t));
    this.lens(fov, camera.fov);
  }

  /** Draws with `fov`, but leaves `own` for the driving camera, which eases its own. */
  private lens(fov: number, own: number): void {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.fov = own;
  }
}
