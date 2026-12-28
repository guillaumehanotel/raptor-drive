import * as THREE from 'three';
import type { Head } from './head';

const DEFAULTS = { yaw: Math.PI, pitch: 0.21, distance: 9.2 };
const DEFAULT_PAN = new THREE.Vector3(0, 1.5, 1);
const ORBIT_SPEED = 0.006; // rad per pixel
const FOLLOW_RATE = 5; // 1/s, how fast the view catches up with the truck heading
const FOV = { still: 60, fast: 80, speed: 60 }; // degrees, widest at that speed (m/s)
const BOOST = { fov: 12, seatFov: 6, back: 1.5, shake: 0.0022 }; // degrees, degrees, m, rad
const GLANCE = { yaw: 2.4, pitch: 0.6 }; // rad at full stick
/** The driver: eye in the axes of the truck, and a head that turns by itself toward where a slide goes. */
// A little higher and further forward than a real driver, as racing games do: the desert comes first, the cabin frames it.
const SEAT = { eye: new THREE.Vector3(0.36, 1.475, 0.22), pitch: -0.07, fov: 60, fast: 67, maxYaw: 2.5 };
const NEAR = { outside: 0.2, inside: 0.08 }; // m
const STORAGE_KEY = 'raptor-drive:inside';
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
  /** The point looked at from outside. */
  readonly look = new THREE.Vector3();
  private glance = { x: 0, y: 0 };
  private head = { yaw: 0, pitch: 0 };
  /** Something beside the driver draws his eyes, rad: added to where the head is turned. */
  readonly drawn = { yaw: 0, pitch: 0 };
  private drift = 0;
  private time = 0;
  /** Seen by the driver. */
  bike = false;
  pod = false;
  readonly eye = SEAT.eye.clone();
  inside = localStorage.getItem(STORAGE_KEY) === '1';
  /** Off while Pete walks: he has his own (player/camera.ts). */
  enabled = true;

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
      if (e.button !== 1 || !this.enabled) return;
      dragging = true;
      element.setPointerCapture(e.pointerId);
    });
    element.addEventListener('pointermove', (e) => {
      if (!dragging || !this.enabled) return;
      if (this.inside) this.turnHead(e.movementX, e.movementY);
      else if (e.shiftKey) this.panBy(e.movementX, e.movementY, element.clientHeight);
      else this.orbitBy(e.movementX, e.movementY);
    });
    const stop = () => { dragging = false; };
    element.addEventListener('pointerup', (e) => { if (e.button === 1) stop(); });
    element.addEventListener('pointercancel', stop);
    element.addEventListener('lostpointercapture', stop);

    element.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.enabled) this.zoom(Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.001));
    }, { passive: false });
  }

  /** Times the distance to the vehicle. */
  zoom(factor: number): void {
    this.distance = THREE.MathUtils.clamp(this.distance * factor, 3, 60);
  }

  /** Back from a walk: right behind the vehicle, wherever it was before. */
  resume(): void {
    this.enabled = true;
    this.heading = null;
    this.lift = this.drift = 0;
    this.glance.x = this.glance.y = 0;
  }

  recenter(): void {
    Object.assign(this, DEFAULTS);
    this.head = { yaw: 0, pitch: 0 };
    this.pan.copy(DEFAULT_PAN);
  }

  toggle(): void {
    this.inside = !this.inside;
    localStorage.setItem(STORAGE_KEY, this.inside ? '1' : '0');
  }

  /** Gamepad or finger: turns the view while it is held, then the view comes back. `zoom` is -1..1. */
  steer(look: { x: number; y: number }, zoom: number, dt: number): void {
    const ease = 1 - Math.exp(-7 * dt);
    this.glance.x += (look.x - this.glance.x) * ease;
    this.glance.y += (look.y - this.glance.y) * ease;
    this.zoom(Math.exp(-1.2 * zoom * dt));
  }

  /** From the driver's seat: the view is bolted to the cabin, so every lean and landing is felt. */
  ride(cabin: THREE.Object3D, head: Head, towardTravel: number, speed: number, boost: number, dt: number): void {
    const rush = THREE.MathUtils.smoothstep(Math.abs(speed), 12, FOV.speed);
    this.lens((this.bike ? 78 : SEAT.fov) + (SEAT.fast - SEAT.fov) * rush + BOOST.seatFov * boost, NEAR.inside, 1);
    this.drift += (towardTravel - this.drift) * (1 - Math.exp(-4 * dt));
    const yaw = THREE.MathUtils.clamp(this.head.yaw + this.drawn.yaw - this.glance.x * GLANCE.yaw + this.drift, -SEAT.maxYaw, SEAT.maxYaw);
    const pitch = THREE.MathUtils.clamp((this.bike ? -0.19 : SEAT.pitch) + this.head.pitch + this.drawn.pitch + head.nod - this.glance.y * GLANCE.pitch, -1.1, 0.9);
    cabin.updateWorldMatrix(true, false);
    this.camera.position.copy(this.eye).add(head.offset).applyMatrix4(cabin.matrixWorld);
    // Cameras look along -Z, the truck along +Z.
    cabin.getWorldQuaternion(this.camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw + Math.PI, 0, 'YXZ')));
    this.heading = null; // back outside, start right behind the truck
  }

  private lens(fov: number, near: number, share: number): void {
    this.camera.near = near;
    this.camera.fov += (fov - this.camera.fov) * share;
    this.camera.updateProjectionMatrix();
  }

  private turnHead(dx: number, dy: number): void {
    this.head.yaw = THREE.MathUtils.clamp(this.head.yaw - dx * ORBIT_SPEED, -SEAT.maxYaw, SEAT.maxYaw);
    this.head.pitch = THREE.MathUtils.clamp(this.head.pitch - dy * ORBIT_SPEED, -0.9, 0.9);
  }

  /** The target is locked to the truck; only the heading is eased, so the truck never shakes on screen. */
  update(target: THREE.Object3D, heading: number, speed: number, boost: number, dt: number): void {
    // A wider view makes the ground rush by: without it 200 km/h looks like 100.
    const rush = THREE.MathUtils.smoothstep(Math.abs(speed), 12, FOV.speed);
    this.lens(FOV.still + (FOV.fast - FOV.still) * rush + BOOST.fov * boost, NEAR.outside, this.heading === null ? 1 : 1 - Math.exp(-3 * dt));
    if (this.heading === null) this.heading = heading;
    const delta = Math.atan2(Math.sin(heading - this.heading), Math.cos(heading - this.heading));
    this.heading += delta * (1 - Math.exp(-FOLLOW_RATE * dt));

    const look = this.look.copy(this.pan).applyAxisAngle(UP, this.heading).add(target.position);
    if (this.pod) look.y += 0.85;
    if (this.bike) look.y -= 0.5;
    const angle = this.heading + this.yaw - this.glance.x * GLANCE.yaw;
    const pitch = THREE.MathUtils.clamp(this.pitch + this.glance.y * GLANCE.pitch, -0.1, 1.54);
    const distance = this.distance * (this.bike ? 0.65 : this.pod ? 1.27 : 1) + BOOST.back * boost; // left behind for a moment, the chosen distance is kept
    const flat = Math.cos(pitch) * distance;
    const [x, z] = [look.x + Math.sin(angle) * flat, look.z + Math.cos(angle) * flat];
    const wanted = look.y + Math.sin(pitch) * distance;
    // Rise above the dunes; ease the correction so the view does not jolt over a crest.
    const lift = Math.max(0, this.groundHeight(x, z) + 1 - wanted);
    this.lift += (lift - this.lift) * (1 - Math.exp(-8 * dt));
    this.camera.position.set(x, Math.max(wanted + this.lift, this.groundHeight(x, z) + 0.35), z);
    this.camera.lookAt(look);
    this.time += dt;
    if (boost > 0.01 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const shake = BOOST.shake * boost * (0.4 + 0.6 * rush);
      this.camera.rotateX(shake * (Math.sin(this.time * 73) + 0.6 * Math.sin(this.time * 47 + 1)));
      this.camera.rotateZ(shake * Math.sin(this.time * 59 + 2));
    }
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
