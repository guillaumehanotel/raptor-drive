import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { P3 } from '../architecture/mesh';

/** What moves in the air of the gorge: one drawing for the birds, one for the smoke of all chimneys. All of it is worked out by the card. */
export class Air {
  readonly group = new THREE.Group();
  private readonly tone = { value: new THREE.Color(1, 1, 1) };
  constructor(mood: Mood, chimneys: readonly { at: P3; size: number }[], flocks: readonly { at: P3; r: number; n: number }[]) {
    const { uClock, uLife } = mood.uniforms, uniforms = { uClock, uLife, uTone: this.tone };
    this.group.add(this.birds(flocks, uniforms), this.smoke(chimneys, uniforms));
  }
  /** Colour of the light of the hour. */
  shine(day: number, low: number): void { this.tone.value.setRGB(0.05 + 0.95 * day, 0.06 + (0.9 - 0.12 * low) * day, 0.11 + (0.85 - 0.25 * low) * day); }
  private birds(flocks: readonly { at: P3; r: number; n: number }[], uniforms: Record<string, THREE.IUniform>): THREE.Mesh {
    // Two bent wings and a body; `position.x` carries the beat.
    const g = new THREE.InstancedBufferGeometry(), turn: number[] = [], way: number[] = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.34, 0, 0, -0.42, 0.5, 0, 0.1, 0.46, 0, -0.16, 1.15, 0, -0.2, -0.5, 0, 0.1, -0.46, 0, -0.16, -1.15, 0, -0.2], 3));
    g.setIndex([0, 2, 1, 2, 3, 1, 2, 4, 3, 0, 1, 5, 5, 1, 6, 5, 6, 7]);
    for (const { at: [x, y, z], r, n } of flocks) for (let k = 0; k < n; k++) { turn.push(x, y + 2.2 * Math.sin(k * 2.7), z, r * (0.72 + 0.09 * k)); way.push(k * 0.42 + x, 0.075 + 0.008 * Math.sin(k * 5.1), 0.85 + 0.25 * Math.sin(k * 3.3), k * 1.9); }
    g.setAttribute('turn', new THREE.InstancedBufferAttribute(new Float32Array(turn), 4)); g.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(way), 4));
    g.instanceCount = turn.length / 4;
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 turn, way; uniform float uClock;
        void main() {
          float a = way.x + uClock * way.y, glide = smoothstep(-0.2, 0.5, sin(uClock * 0.31 + way.w)), beat = sin(uClock * 7.0 + way.w) * glide * 0.55 + 0.16;
          vec3 p = position * way.z; p.y += abs(p.x) * beat - 0.12 * step(0.9, abs(position.x)) * beat;
          float bank = 0.35; p = vec3(p.x * cos(bank) - p.y * sin(bank), p.x * sin(bank) + p.y * cos(bank), p.z);
          float c = cos(a), s = sin(a);
          vec3 at = turn.xyz + vec3(c * turn.w, 2.0 * sin(a * 2.0 + way.w), s * turn.w * 0.7) + vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: 'uniform vec3 uTone; void main() { gl_FragColor = vec4(vec3(0.075, 0.04, 0.055) + 0.05 * uTone, 1.0); }',
    }));
    mesh.frustumCulled = false;
    return mesh;
  }
  private smoke(chimneys: readonly { at: P3; size: number }[], uniforms: Record<string, THREE.IUniform>): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(), from: number[] = [], own: number[] = [], PUFFS = 9;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    chimneys.forEach(({ at, size }, c) => { for (let k = 0; k < PUFFS; k++) { from.push(...at); own.push(k / PUFFS, size, (c * 0.37 + k * 0.61) % 1); } });
    g.setAttribute('origin', new THREE.InstancedBufferAttribute(new Float32Array(from), 3)); g.setAttribute('own', new THREE.InstancedBufferAttribute(new Float32Array(own), 3));
    g.instanceCount = own.length / 3;
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 origin, own; uniform float uClock; varying vec2 vAt; varying float vAge, vSeed;
        void main() {
          float t = fract(own.x + uClock * 0.085); vAt = position.xy; vAge = t; vSeed = own.z;
          vec3 at = origin + own.y * vec3(3.2 * t * t + 0.35 * sin(t * 7.0 + own.z * 6.0), 5.5 * t, 0.8 * t * t);
          vec4 view = modelViewMatrix * vec4(at, 1.0); view.xy += position.xy * own.y * (0.22 + 1.25 * t);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `uniform vec3 uTone; uniform float uLife; varying vec2 vAt; varying float vAge, vSeed;
        void main() {
          float r = length(vAt), a = atan(vAt.y, vAt.x) + vSeed * 6.0, edge = r + 0.10 * sin(a * 3.0 + vSeed * 9.0) + 0.06 * sin(a * 7.0);
          float body = smoothstep(0.92, 0.3, edge) * smoothstep(0.0, 0.1, vAge) * pow(1.0 - vAge, 1.4) * 0.62 * uLife;
          if (body < 0.01) discard;
          gl_FragColor = vec4(uTone * mix(vec3(0.62, 0.50, 0.52), vec3(1.0, 0.93, 0.86), clamp(0.5 + 0.5 * vAt.y - 0.3 * vAt.x, 0.0, 1.0)), body);
        }`,
    }));
    mesh.frustumCulled = false; mesh.renderOrder = 4;
    return mesh;
  }
}
