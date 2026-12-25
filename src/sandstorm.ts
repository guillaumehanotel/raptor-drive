import * as THREE from 'three';
import type { Daylight } from './daylight';

/** s. `hold`: at least this long blind, the light moves on to another hour meanwhile. */
interface Pace { rise: number; hold: number; fall: number }
const JOURNEY: Pace = { rise: 1.3, hold: 1, fall: 2 }; // to another world
export const HOP: Pace = { rise: 0.35, hold: 0, fall: 0.8 }; // elsewhere in this one
const SIGHT = { clear: 2000, thick: 100 }; // m, never under the near limit of the fog
const NATURAL = 0.46; // most of the cloud a natural storm puts before the eye: the haze does the rest
const CABIN = 2.1; // m around the driver's eye where the sand does not come in
const SAND = new THREE.Color(0xc08a52);

/** Hides a journey: the sand rises until nothing is seen, then settles on another place. */
export class Sandstorm {
  /** Nothing is visible outside: the world may be swapped, time stands still. */
  blind = false;
  /** On its way somewhere else, or settling there. */
  get blowing(): boolean { return this.phase !== 'calm'; }
  /** Sand of a natural storm, 0..1: one never stops seeing the road. */
  veil = 0;
  private thickness = 0; // 0 = clear air, 1 = blind
  private phase: 'calm' | 'rising' | 'blind' | 'falling' = 'calm';
  private hour = 0;
  private pace = JOURNEY;
  private held = 0; // s
  private ready = false;
  private swap: () => Promise<void> = async () => {};
  private lift: () => void = () => {};
  private readonly cloud: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(scene: THREE.Scene, private readonly fog: THREE.Fog, private readonly daylight: Daylight) {
    this.cloud = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uThickness: { value: 0 },
        uReach: { value: 0 },
        uColor: { value: new THREE.Color() },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    }));
    this.cloud.frustumCulled = false; // drawn straight onto the screen
    this.cloud.renderOrder = 1000;
    this.cloud.visible = false;
    scene.add(this.cloud);
  }

  /** `swap` runs once nothing is visible, `lift` when the view comes back. Ignored while a storm is on. */
  blow(hour: number, swap: () => Promise<void>, lift: () => void, pace = JOURNEY): void {
    if (this.phase !== 'calm') return;
    this.phase = 'rising';
    Object.assign(this, { hour, swap, lift, pace });
  }

  /** Before each drawing: the cabin keeps the sand out, seen from inside only. */
  aim(seated: boolean): void {
    this.cloud.material.uniforms.uReach.value = seated ? CABIN : 0;
  }

  /** Once per drawn frame, after the fog has been set for the ground already loaded. */
  update(dt: number): void {
    const veil = this.phase === 'calm' ? NATURAL * Math.min(1, this.veil) : 0;
    if (this.phase === 'calm' && veil < 0.01) { this.cloud.visible = false; return; }
    if (this.phase === 'rising' && (this.thickness += dt / this.pace.rise) >= 1) {
      this.thickness = 1;
      this.phase = 'blind';
      this.blind = true;
      this.held = 0;
      this.ready = false;
      this.swap().catch((err) => console.error('Travel failed', err)).finally(() => { this.ready = true; });
    } else if (this.phase === 'blind') {
      const left = this.pace.hold - this.held;
      if (left > 0) this.daylight.hurry(this.hour, Math.min(1, dt / left));
      this.held += dt;
      if (this.ready && this.held >= this.pace.hold) {
        this.phase = 'falling';
        this.blind = false;
        this.lift();
      }
    } else if (this.phase === 'falling' && (this.thickness -= dt / this.pace.fall) <= 0) {
      this.thickness = 0;
      this.phase = 'calm';
      this.cloud.visible = false;
      return;
    }
    this.cloud.visible = true;
    this.fog.far = Math.min(this.fog.far, SIGHT.clear * (SIGHT.thick / SIGHT.clear) ** Math.max(this.thickness, veil * 0.6));
    const { uTime, uThickness, uColor } = this.cloud.material.uniforms;
    uTime.value += dt;
    uThickness.value = Math.max(this.thickness, veil);
    uColor.value.copy(SAND).multiply(this.daylight.tint).lerp(this.fog.color, 0.45);
  }
}

const VERTEX = `
  varying vec2 vScreen;
  varying vec2 vRay;
  void main() {
    vRay = position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
    vScreen = vRay;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

// Billows: noise bent by noise, at several sizes, pushed by the wind. Nothing repeats.
const FRAGMENT = `
  uniform float uTime;
  uniform float uThickness;
  uniform float uReach;
  uniform vec3 uColor;
  uniform mat4 projectionMatrix;
  varying vec2 vScreen;
  varying vec2 vRay;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float billows(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += size * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
      size *= 0.5;
    }
    return sum / 0.97;
  }

  void main() {
    vec2 p = vScreen * vec2(1.5, 2.2) + vec2(uTime * 1.1 + 40.0, 40.0 - uTime * 0.12);
    vec2 bend = vec2(billows(p + vec2(0.0, uTime * 0.25)), billows(p + vec2(5.2, 1.3 - uTime * 0.2)));
    float body = billows(p + 1.7 * bend);
    float cover = smoothstep(0.0, 1.0, uThickness * 1.7 - body * 0.7);
    float depth = smoothstep(0.25, 0.75, body);
    vec3 color = uColor * mix(0.72, 1.18, depth) * mix(0.86, 1.06, smoothstep(-0.6, 0.6, vScreen.y));
    gl_FragColor = vec4(color, cover);
    float z = uReach / length(vec3(vRay, 1.0));
    gl_FragDepth = uReach > 0.0 ? 0.5 + 0.5 * (projectionMatrix[3][2] / z - projectionMatrix[2][2]) : 0.0;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
