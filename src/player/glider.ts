import * as THREE from 'three';
import { GRAVITY } from '../vehicle';
import type { Intent } from './locomotion';

const DEG = Math.PI / 180;
/** The flight under the poncho. Height is a reserve of speed, and the other way round: it never climbs for ever. */
export const FLIGHT = {
  glide: -10 * DEG, dive: -36 * DEG, climb: 20 * DEG, stall: -30 * DEG, // slope of the path
  lift: 7, // m/s, under which the nose cannot be held up
  drag: 0.0201, // 1/m: 11 m/s on a straight glide, 20 in a dive
  brake: 14, // m/s² at most, when it opens at the speed of a vehicle
  pitch: 2.6, // 1/s, how fast the path follows the stick
  turn: 1.7, roll: 0.75, bleed: 0.9, // rad/s, rad, m/s² lost in a tight turn
  wind: 1.1, // m/s for a usual breeze
  least: 4, // m/s, when it opens
};
export const OPENING = { after: 0.22, height: 1.2, pause: 0.55 }; // s in the air, m above the ground, s before it opens again

export class Flight {
  speed = 0;
  slope = 0; // rad, up
  heading = 0;
  roll = 0; // rad, positive = to the left
  stalled = false;
  /** m/s, of the air that rises where he is. 0 in the desert: nothing changes. */
  rise = 0;
  readonly velocity = new THREE.Vector3();

  open(velocity: THREE.Vector3, heading: number): void {
    const flat = Math.hypot(velocity.x, velocity.z);
    this.heading = flat > 1.5 ? Math.atan2(velocity.x, velocity.z) : heading;
    // A fall is turned into speed, not lost.
    this.speed = Math.max(FLIGHT.least, Math.hypot(flat, 0.7 * Math.min(0, velocity.y)));
    this.slope = Math.max(-1.1, Math.atan2(velocity.y, Math.max(flat, 1)));
    this.roll = 0;
    this.stalled = false;
  }

  /** `wind`: m/s on the ground plan. Forward on the stick dives, backward climbs, sideways turns. */
  step(intent: Intent, wind: THREE.Vector2, dt: number): void {
    const { lerp, clamp } = THREE.MathUtils;
    if (this.speed < FLIGHT.lift * 0.75) this.stalled = true;
    else if (this.speed > FLIGHT.lift) this.stalled = false;
    let aim = intent.y > 0 ? lerp(FLIGHT.glide, FLIGHT.dive, intent.y) : lerp(FLIGHT.glide, FLIGHT.climb, -intent.y);
    if (this.stalled) aim = Math.min(aim, FLIGHT.stall);
    else if (aim > FLIGHT.glide) aim = lerp(FLIGHT.glide, aim, clamp((this.speed - FLIGHT.lift) / 4, 0, 1));
    this.slope += (aim - this.slope) * (1 - Math.exp(-FLIGHT.pitch * dt));
    this.roll += (-intent.x * FLIGHT.roll - this.roll) * (1 - Math.exp(-4 * dt));
    this.heading += (this.roll / FLIGHT.roll) * FLIGHT.turn * clamp(this.speed / 9, 0.5, 1) * dt;
    const drag = Math.min(FLIGHT.brake, FLIGHT.drag * this.speed ** 2);
    this.speed = Math.max(2.5, this.speed + (GRAVITY * Math.sin(-this.slope) - drag - FLIGHT.bleed * (this.roll / FLIGHT.roll) ** 2) * dt);
    const flat = Math.cos(this.slope) * this.speed;
    this.velocity.set(Math.sin(this.heading) * flat + wind.x * FLIGHT.wind, Math.sin(this.slope) * this.speed, Math.cos(this.heading) * flat + wind.y * FLIGHT.wind);
    // Without speed a poncho is only a parachute.
    if (this.stalled) this.velocity.y = Math.min(this.velocity.y, -4.2);
    this.velocity.y += this.rise;
  }
}

const ACROSS = 17, ALONG = 7;
const SAIL = { span: 2.15, chord: 1.02, arch: 0.32, belly: 0.16 }; // m

/** Terracotta, with the yellow zigzags of the poncho he wears. */
function cloth(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#a8452b';
  g.fillRect(0, 0, 512, 256);
  const zigzag = (y: number, height: number, width: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for (let i = 0; i <= 32; i++) g.lineTo(i * 16, y + (i % 2 ? height : 0));
    g.stroke();
  };
  for (const [y, h, color] of [[18, 10, '#7c2d1d'], [70, 12, '#8a3420'], [168, 12, '#8a3420']] as const) { g.fillStyle = color; g.fillRect(0, y, 512, h); }
  zigzag(42, 18, 9, '#e9b949');
  zigzag(112, 34, 13, '#e9b949');
  zigzag(118, 34, 5, '#2f6e63');
  zigzag(196, 18, 9, '#e9b949');
  g.fillStyle = '#e8d6ae';
  for (let x = 2; x < 512; x += 10) g.fillRect(x, 236, 4, 20); // fringe
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The poncho as a wing: a net of cloth held by the two hands, moved point by point. */
export class Sail {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly position: THREE.BufferAttribute;
  private readonly normal: THREE.BufferAttribute;
  /** 0 = worn, 1 = open. */
  open = 0;
  private time = 0;

  constructor(prepare: (material: THREE.Material) => void) {
    const geometry = new THREE.BufferGeometry(), count = ACROSS * ALONG, uv = new Float32Array(count * 2), index: number[] = [];
    this.position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.normal = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) {
      uv[(j * ACROSS + i) * 2] = i / (ACROSS - 1);
      uv[(j * ACROSS + i) * 2 + 1] = 1 - j / (ALONG - 1);
      if (i && j) { const d = j * ACROSS + i; index.push(d - ACROSS - 1, d - ACROSS, d - 1, d - ACROSS, d, d - 1); }
    }
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('normal', this.normal);
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    const material = new THREE.MeshStandardMaterial({ name: 'Voile', map: cloth(), roughness: 0.92, side: THREE.DoubleSide });
    prepare(material);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.visible = false;
    this.shape(0, 0);
  }

  /** `flutter`: 0..1. In the axes of Pete, the hands at ±half of the span. */
  update(wanted: boolean, flutter: number, dt: number): void {
    this.open += ((wanted ? 1 : 0) - this.open) * (1 - Math.exp(-(wanted ? 13 : 20) * dt));
    this.mesh.visible = this.open > 0.03;
    if (!this.mesh.visible) return;
    this.time += dt * (9 + 12 * flutter);
    this.shape(this.open, flutter);
  }

  private shape(open: number, flutter: number): void {
    const p = this.position.array as Float32Array, n = this.normal.array as Float32Array;
    const wide = 0.3 + 0.7 * open, long = 0.55 + 0.45 * open;
    for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) {
      const u = (i / (ACROSS - 1)) * 2 - 1, v = j / (ALONG - 1), k = (j * ACROSS + i) * 3, side = Math.abs(u);
      // Pointed at the hands, long in the middle; the back of the cloth lives more than its front edge, which is held.
      const chord = SAIL.chord * long * (1 - 0.62 * side ** 1.7), wave = Math.sin(this.time + 5 * u + 4 * v) * (0.012 + 0.05 * flutter) * v;
      p[k] = u * SAIL.span * 0.5 * wide;
      p[k + 1] = SAIL.arch * open * (1 - u * u) + SAIL.belly * open * Math.sin(Math.PI * Math.min(1, v * 1.1)) * (1 - side ** 3) - (1 - open) * (0.5 * side + 0.45 * v) + wave;
      p[k + 2] = 0.32 - 0.2 * side * side - v * chord;
    }
    for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) {
      const at = (x: number, y: number) => (Math.min(ALONG - 1, Math.max(0, y)) * ACROSS + Math.min(ACROSS - 1, Math.max(0, x))) * 3;
      const l = at(i - 1, j), r = at(i + 1, j), f = at(i, j - 1), b = at(i, j + 1), k = (j * ACROSS + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[f] - p[b], by = p[f + 1] - p[b + 1], bz = p[f + 2] - p[b + 2];
      // Forward × left = up.
      const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, size = Math.hypot(x, y, z) || 1;
      n[k] = x / size; n[k + 1] = y / size; n[k + 2] = z / size;
    }
    this.position.needsUpdate = this.normal.needsUpdate = true;
  }
}
