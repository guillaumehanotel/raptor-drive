import * as THREE from 'three';
import { VOLUME_GLSL, type Mood } from '../architecture/material';
import type { P2, P3 } from '../architecture/mesh';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import { linkSky } from '../sky';

/** Water that arrives: a ribbon along a path, seen as far as `front` metres from its spring. Drawn once, moved by its shader. */
export class Stream {
  readonly mesh: THREE.Mesh;
  readonly front = { value: -1 };
  private readonly clock = { value: 0 };
  readonly long: number;

  /** `path` in the world, at the level of the bed. `half`: m, of its width. `depth`: m of water once it is full. */
  constructor(path: P3[], half: number, depth: number, mood: Mood) {
    const position: number[] = [], run: number[] = [], index: number[] = [], sides = 6;
    let long = 0;
    path.forEach(([x, y, z], k) => {
      const [ax, , az] = path[Math.max(0, k - 1)], [bx, , bz] = path[Math.min(path.length - 1, k + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
      if (k) long += Math.hypot(x - path[k - 1][0], z - path[k - 1][2]);
      for (let s = 0; s <= sides; s++) { const o = (s / sides) * 2 - 1; position.push(x + nx * o * half, y, z + nz * o * half); run.push(long, o); }
      if (k) for (let s = 0; s < sides; s++) { const a = (k - 1) * (sides + 1) + s, b = a + sides + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    });
    this.long = long;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    geometry.setAttribute('run', new THREE.Float32BufferAttribute(run, 2));
    geometry.setIndex(index);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, side: THREE.DoubleSide });
    material.onBeforeCompile = (shader) => {
      linkSky(shader);
      Object.assign(shader.uniforms, CLOUDS, mood.uniforms, { uFront: this.front, uClock: this.clock, uDepth: { value: depth }, uLong: { value: long } });
      shader.vertexShader = `attribute vec2 run;\nuniform float uFront, uDepth;\nvarying vec2 vRun;\nvarying vec3 vPlace;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`
        .replace('#include <begin_vertex>', 'vec3 transformed = position;\n transformed.y += uDepth * (1.0 - exp(-max(0.0, uFront - run.x) * 0.16));')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vRun = run;\n vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vCloud = cloudShade(vPlace.xz);');
      shader.fragmentShader = dimSun(`varying vec2 vRun;\nvarying vec3 vPlace;\nvarying float vCloud;\nuniform float uFront, uClock;\nuniform vec3 uSand;\n${VOLUME_GLSL}
        float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        ${shader.fragmentShader}`
        .replace('#include <color_fragment>', `
          float wander = soft(vec2(vRun.y * 3.0, 7.0)) * 0.9 - 1.3 * vRun.y * vRun.y;
          float behind = uFront + wander - vRun.x;
          if (behind < 0.0) discard;
          float fresh = exp(-behind * 0.5);
          vec2 q = vec2(vRun.x * 0.9 - uClock * 1.5, vRun.y * 3.2);
          float ripple = 0.6 * (soft(q * 1.6) - soft(q * 2.9 + 9.0)) + 0.4 * (soft(q * 4.3 + 3.0) - 0.5), streak = soft(vec2(vRun.x * 0.45 - uClock * 1.1, vRun.y * 7.0));
          float bank = smoothstep(0.72, 1.0, abs(vRun.y) + 0.14 * ripple);
          diffuseColor.rgb = mix(vec3(0.012, 0.085, 0.09), vec3(0.045, 0.25, 0.235), 0.3 + 0.5 * streak + 0.35 * bank);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSand * 0.6, fresh * 0.75); // the first water is mud
          float foam = max(smoothstep(0.74, 0.9, streak) * 0.16, max(bank * 0.75 * smoothstep(0.35, 0.6, soft(vec2(vRun.x * 3.0 - uClock * 1.2, vRun.y * 2.0))), smoothstep(0.5, 0.95, fresh + 0.3 * ripple)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.88), foam);
          diffuseColor.a = mix(0.86, 1.0, foam);
          vec3 facing = normalize(vec3(ripple * 0.2, 1.0, (streak - 0.5) * 0.13));
          vec4 around = volumeAt(vPlace, vec3(0.0, 1.0, 0.0));`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(facing, 0.0)).xyz);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          vec3 seenFrom = normalize(vPlace - cameraPosition), mirrored = reflect(seenFrom, facing);
          float glancing = 0.05 + 0.95 * pow(1.0 - clamp(dot(-seenFrom, facing), 0.0, 1.0), 4.0);
          vec3 sky = mix(vec3(0.95, 0.78, 0.58), vec3(0.4, 0.66, 0.92), smoothstep(0.0, 0.4, mirrored.y));
          reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * sky * glancing * (1.0 - foam) * (0.3 + 0.7 * around.z) * 2.4;
          reflectedLight.indirectDiffuse += (0.25 + diffuseColor.rgb) * vec3(1.0, 0.4, 0.08) * around.w * (0.6 + 1.6 * max(0.0, ripple)) * uPower;`), 'vCloud');
    };
    material.customProgramCacheKey = () => 'jpl-stream';
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }
  update(dt: number): void { this.clock.value = (this.clock.value + dt) % 1000; this.mesh.visible = this.front.value > -0.5; }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export const flat = (path: P2[], y: number): P3[] => path.map(([x, z]) => [x, y, z]);
