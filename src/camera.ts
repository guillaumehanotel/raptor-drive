import * as THREE from 'three';

const DEFAULTS = { yaw: Math.PI, pitch: 0.21, distance: 9.2 };
const DEFAULT_PAN = new THREE.Vector3(0, 1.5, 1);
const ORBIT_SPEED = 0.006; // rad per pixel
const FOLLOW_RATE = 5; // 1/s, how fast the view catches up with the truck heading
const FOV = { still: 60, fast: 80, speed: 60 }; // degrees, widest at that speed (m/s)
const GLANCE = { yaw: 2.4, pitch: 0.6 }; // rad at full stick
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Follow camera with Blender's viewport mouse controls: middle drag orbits,
 * Shift + middle drag pans, the wheel zooms. The view is relative to the truck
 * heading, so the chosen angle is kept while driving.
 */
export class FollowCamera {
  private yaw = DEFAULTS.yaw;
  private pitch = DEFAULTS.pitch;
  private distance = DEFAULTS.distance;
  private readonly pan = DEFAULT_PAN.clone();
  private heading: number | null = null;
  private lift = 0;
  private glance = { x: 0, y: 0 };

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    element: HTMLElement,
    private readonly groundHeight: (x: number, z: number) => number,
  ) {
    // Without this, Windows browsers start auto-scroll on middle click.
    element.addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault();
    });

    let dragging = false;
    element.addEventListener('pointerdown', (e) => {
      if (e.button !== 1) return;
      dragging = true;
      element.setPointerCapture(e.pointerId);
    });
    element.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (e.shiftKey) this.panBy(e.movementX, e.movementY, element.clientHeight);
      else this.orbitBy(e.movementX, e.movementY);
    });
    const stop = () => { dragging = false; };
    element.addEventListener('pointerup', (e) => { if (e.button === 1) stop(); });
    element.addEventListener('pointercancel', stop);
    element.addEventListener('lostpointercapture', stop);

    element.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.001);
      this.distance = THREE.MathUtils.clamp(this.distance * factor, 3, 60);
    }, { passive: false });
  }

  recenter(): void {
    Object.assign(this, DEFAULTS);
    this.pan.copy(DEFAULT_PAN);
  }

  /** Gamepad: the stick turns the view while it is held, then the view comes back. `zoom` is -1..1. */
  steer(look: { x: number; y: number }, zoom: number, dt: number): void {
    const ease = 1 - Math.exp(-7 * dt);
    this.glance.x += (look.x - this.glance.x) * ease;
    this.glance.y += (look.y - this.glance.y) * ease;
    this.distance = THREE.MathUtils.clamp(this.distance * Math.exp(-1.2 * zoom * dt), 3, 60);
  }

  /** The target is locked to the truck; only the heading is eased, so the truck never shakes on screen. */
  update(target: THREE.Object3D, heading: number, speed: number, dt: number): void {
    // A wider view makes the ground rush by: without it 200 km/h looks like 100.
    const rush = THREE.MathUtils.smoothstep(Math.abs(speed), 12, FOV.speed);
    this.camera.fov += (FOV.still + (FOV.fast - FOV.still) * rush - this.camera.fov) * (1 - Math.exp(-3 * dt));
    this.camera.updateProjectionMatrix();
    if (this.heading === null) this.heading = heading;
    const delta = Math.atan2(Math.sin(heading - this.heading), Math.cos(heading - this.heading));
    this.heading += delta * (1 - Math.exp(-FOLLOW_RATE * dt));

    const look = this.pan.clone().applyAxisAngle(UP, this.heading).add(target.position);
    const angle = this.heading + this.yaw - this.glance.x * GLANCE.yaw;
    const pitch = THREE.MathUtils.clamp(this.pitch + this.glance.y * GLANCE.pitch, -0.1, 1.54);
    const flat = Math.cos(pitch) * this.distance;
    const [x, z] = [look.x + Math.sin(angle) * flat, look.z + Math.cos(angle) * flat];
    const wanted = look.y + Math.sin(pitch) * this.distance;
    // Rise above the dunes; ease the correction so the view does not jolt over a crest.
    const lift = Math.max(0, this.groundHeight(x, z) + 1 - wanted);
    this.lift += (lift - this.lift) * (1 - Math.exp(-8 * dt));
    this.camera.position.set(x, Math.max(wanted + this.lift, this.groundHeight(x, z) + 0.35), z);
    this.camera.lookAt(look);
  }

  private orbitBy(dx: number, dy: number): void {
    this.yaw -= dx * ORBIT_SPEED;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * ORBIT_SPEED, -0.1, 1.54);
  }

  private panBy(dx: number, dy: number, viewHeight: number): void {
    // World units per pixel at the target distance: the scene sticks to the cursor.
    const scale = (2 * this.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / viewHeight;
    const move = new THREE.Vector3(-dx * scale, dy * scale, 0)
      .applyQuaternion(this.camera.quaternion)
      .applyAxisAngle(UP, -(this.heading ?? 0));
    this.pan.add(move).clampLength(0, 30);
  }
}
