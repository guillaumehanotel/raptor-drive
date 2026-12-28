import * as THREE from 'three';
import { noiseMap, type Mood } from '../architecture/material';
import type { P3 } from '../architecture/mesh';
import { BED, BRIDGE, CHANNEL, ease, onBridge, riverHalf, riverZ } from './plan';

/** A fall: where it leaves, to which height, how wide its lip is and the way that lip lies (rad, 0: along x). */
export interface Fall { from: P3; to: number; wide: number; lip?: number; /** m/s when it leaves, away from the lip. */ push?: number; strands?: number; /** m, the cloud at its foot. */ mist?: number }

/** What falls, in one drawing: a few strands of uneven width that turn to the eye, thick at the lip, open lower, and the mist where they land. */
export function falls(mood: Mood, list: readonly Fall[]): THREE.Mesh {
  const position: number[] = [], across: number[] = [], fall: number[] = [], index: number[] = [], ROWS = 18, G = 9.8;
  for (const [f, { from: [x, y, z], to, wide, lip = 0, push = 1.4, strands = 4, mist = wide * 1.6 }] of list.entries()) {
    const tall = y - to, shares = Array.from({ length: strands }, (_, k) => 0.55 + 0.9 * Math.abs(Math.sin(k * 2.3 + f * 1.7 + 0.6))), sum = shares.reduce((a, c) => a + c, 0), ox = -Math.sin(lip), oz = Math.cos(lip);
    let at = -0.5;
    for (let k = 0; k < strands; k++) {
      const share = shares[k] / sum, u = (at + share / 2) * wide, own = share * wide, short = k % 3 === 2 ? 0.8 : 1; at += share;
      const first = position.length / 3;
      for (let r = 0; r <= ROWS; r++) {
        const t = r / ROWS, down = tall * short * t * t * (0.35 + 0.65 * t) + tall * short * t * (1 - t) * 0.25, time = Math.sqrt((2 * down) / G), out = push * time * (1 / (1 + 0.2 * time)), sway = 0.05 * wide * Math.sin(k * 2.1 + t * 5) * t;
        const px = x + Math.cos(lip) * (u + sway) + ox * out, pz = z + Math.sin(lip) * (u + sway) + oz * out;
        // Narrower as it gathers speed, then open again when the air takes it.
        const half = own * 0.5 * (1.25 - 0.55 * ease(0, 0.25, t) + 0.7 * ease(0.4, 1, t));
        for (const side of [-1, 1]) { position.push(px, y - down, pz); across.push(side * half, side); fall.push(down, down / tall, (k * 0.37 + f * 0.61 + 0.13) % 1, 0); }
      }
      for (let r = 0; r < ROWS; r++) { const a = first + r * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    if (mist > 0) for (let k = 0; k < 3; k++) {
      const first = position.length / 3, time = Math.sqrt((2 * tall) / G), out = push * time * (1 / (1 + 0.2 * time)), size = mist * (0.8 + 0.35 * k), cx = x + ox * out + Math.cos(lip) * (k - 1) * mist * 0.45, cz = z + oz * out + Math.sin(lip) * (k - 1) * mist * 0.45;
      for (const [sx, sy] of [[-1, -0.35], [1, -0.35], [-1, 1.1], [1, 1.1]]) { position.push(cx, to + sy * size, cz); across.push(sx * size, sx); fall.push(sy, 0, (k * 0.31 + f * 0.17) % 1, 1); }
      index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('across', new THREE.Float32BufferAttribute(across, 2)); g.setAttribute('fall', new THREE.Float32BufferAttribute(fall, 4));
  g.setIndex(index); g.computeBoundingSphere(); g.boundingSphere!.radius += 6;
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uLife: mood.uniforms.uLife });
    shader.vertexShader = `attribute vec2 across; attribute vec4 fall;\nvarying vec4 vFall; varying float vSide;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFall = fall; vSide = across.y;
        vec3 seen = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position;
        vec2 flatSeen = normalize(seen.xz + vec2(1e-4)); transformed.xz += vec2(flatSeen.y, -flatSeen.x) * across.x;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    shader.fragmentShader = `varying vec4 vFall; varying float vSide;\nuniform sampler2D uNoise;\nuniform float uClock, uLife;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      if (vFall.w > 0.5) {
        float puff = texture2D(uNoise, vec2(vSide * 0.11 + vFall.z, vFall.x * 0.12 - uClock * 0.035)).r, r = length(vec2(vSide, (vFall.x - 0.25) * 1.15));
        diffuseColor = vec4(vec3(0.86, 0.93, 0.95), uLife * 0.5 * smoothstep(1.0, 0.15, r + (puff - 0.5) * 0.9));
      } else {
        // What falls goes faster and faster: the drawing is stretched the same way.
        float t = vFall.y, run = sqrt(vFall.x + 0.6) * 0.62 - uClock * 0.95;
        float fine = texture2D(uNoise, vec2(vSide * 0.09 + vFall.z, run * 0.33)).g, broad = texture2D(uNoise, vec2(vSide * 0.035 + vFall.z * 1.7, run * 0.12)).r, thread = texture2D(uNoise, vec2(vSide * 0.3 + vFall.z * 3.1, run * 0.06)).b;
        float body = 1.0 - smoothstep(0.4, 1.0, abs(vSide) + (fine - 0.5) * 1.1);
        float whole = smoothstep(mix(-0.2, 0.36, sqrt(t)), mix(0.08, 0.62, sqrt(t)), fine * 0.45 + broad * 0.4 + thread * 0.25);
        diffuseColor.a = uLife * body * whole * mix(0.97, 0.6, t) * smoothstep(1.0, 0.9, t);
        // Thick and turquoise at the break, white where it tears.
        diffuseColor.rgb = mix(vec3(0.16, 0.5, 0.56), vec3(0.8, 0.9, 0.92), clamp(smoothstep(0.42, 0.68, fine * 0.6 + thread * 0.45) * 0.9 + 0.6 * t, 0.0, 1.0));
      }
      // By night it is only what the moon gives it.
      diffuseColor.rgb *= mix(vec3(0.5, 0.42, 0.4), vec3(1.0), uDay);
      if (diffuseColor.a < 0.012) discard;`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 3;
  return mesh;
}

/** Water that runs, all of it in one drawing: the river, the channel of the bridge. One surface each, without a joint. */
export function runs(mood: Mood): THREE.Mesh {
  const position: number[] = [], run: number[] = [], index: number[] = [], COLS = 6;
  /** `half`: m; `speed`: m/s; `damp`: share of the width that is only wet ground. */
  const strip = (rows: number, at: (k: number) => { middle: P3; out: [x: number, z: number]; half: number; along: number }, speed: number, damp: number): void => {
    const first = position.length / 3;
    for (let k = 0; k <= rows; k++) { const { middle: [x, y, z], out: [ox, oz], half, along } = at(k); for (let c = 0; c <= COLS; c++) { const u = (c / COLS) * 2 - 1; position.push(x + ox * half * u, y, z + oz * half * u); run.push(u * half, along, speed, half * (1 - damp)); } }
    for (let k = 0; k < rows; k++) for (let c = 0; c < COLS; c++) { const a = first + k * (COLS + 1) + c, n = COLS + 1; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  };
  const X0 = 320, X1 = -640, rows = 320;
  strip(rows, (k) => { const x = X0 + ((X1 - X0) * k) / rows, s = riverZ(x + 0.5) - riverZ(x - 0.5), l = Math.hypot(1, s); return { middle: [x, BED + 1.5, riverZ(x)], out: [-s / l, 1 / l], half: riverHalf(x) * 1.5, along: X0 - x }; }, 1.6, 0.18);
  for (const [a, c] of [[-8, 82], [86.6, 118]]) strip(12, (k) => { const x = a + ((c - a) * k) / 12; return { middle: onBridge(x, 0.34, CHANNEL.z), out: [Math.sin(BRIDGE.yaw), Math.cos(BRIDGE.yaw)], half: CHANNEL.half, along: a < 80 ? x : -x }; }, 0.7, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('run', new THREE.Float32BufferAttribute(run, 4)); g.setIndex(index); g.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uLife: mood.uniforms.uLife });
    shader.vertexShader = `attribute vec4 run;\nvarying vec4 vRun;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRun = run;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    // vRun: m from the middle, m along, m/s, half the width of the water itself. uDay comes from the air of the town.
    shader.fragmentShader = `varying vec4 vRun;\nuniform sampler2D uNoise;\nuniform float uClock, uLife;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float flow = vRun.y - uClock * vRun.z, small = min(1.0, vRun.w * 0.4);
      vec4 slow = texture2D(uNoise, vec2(vRun.x * 0.05, flow * 0.017)), quick = texture2D(uNoise, vec2(vRun.x * 0.21 + slow.r * 0.12, flow * 0.05));
      float shore = vRun.w - abs(vRun.x) + (texture2D(uNoise, vec2(vRun.y * 0.009, vRun.x > 0.0 ? 0.2 : 0.7)).r - 0.5) * 2.6 * small, deep = smoothstep(0.0, 2.6 * small + 0.12, shore);
      // Beyond the water, a wet fringe.
      float fringe = 0.62 * smoothstep(-1.5, -0.15, shore) * step(shore, 0.0);
      diffuseColor.rgb = mix(mix(vec3(0.03, 0.12, 0.13), vec3(0.09, 0.19, 0.19), small), mix(vec3(0.06, 0.27, 0.3), vec3(0.028, 0.15, 0.18), small), deep);
      float foam = smoothstep(0.6, 0.76, quick.g * 0.7 + slow.b * 0.42) * smoothstep(0.8, 0.0, deep) * smoothstep(0.3, 1.0, small) + 0.3 * smoothstep(0.7, 0.82, quick.g * 0.65 + slow.g * 0.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.9, 0.9), foam);
      diffuseColor.a = mix(fringe, mix(0.8, 0.97, deep), step(0.0, shore)) * uLife;
      if (shore < 0.0) diffuseColor.rgb = vec3(0.09, 0.05, 0.04);
      if (diffuseColor.a < 0.02) discard;`).replace('#include <opaque_fragment>', `
      // The sky in it, in long slow patches.
      vec3 toEye = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
      float lean = pow(1.0 - clamp(toEye.y, 0.0, 1.0), 3.0), patchy = smoothstep(0.36, 0.66, slow.r * 0.55 + quick.r * 0.45);
      outgoingLight += step(0.0, shore) * mix(vec3(0.02, 0.03, 0.07), vec3(0.42, 0.46, 0.62), uDay) * (mix(0.12, 0.05, small) + 0.62 * lean) * (0.2 + 0.8 * patchy);
      #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 1;
  return mesh;
}
