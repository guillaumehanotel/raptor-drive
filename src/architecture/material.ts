import * as THREE from 'three';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import { linkSky } from '../sky';
import { BREEZE } from '../wind';
import { type Lamp } from './mesh';
import type { VolumeOrder } from './volume';

/** What a place is going through: shared by its walls, its plants and its lamps, and changed at any moment for nothing. */
export class Mood {
  readonly uniforms = {
    uVolume: { value: null as THREE.Data3DTexture | null },
    uBoxMin: { value: new THREE.Vector3() },
    uBoxSize: { value: new THREE.Vector3(1, 1, 1) },
    /** 0 = no volume. */
    uBaked: { value: 0 },
    /** Dust and stains on top of the wear of each piece, 0..1. */
    uGrime: { value: 0.35 },
    /** Sand lying on what faces the sky. */
    uSandy: { value: 0.4 },
    uSand: { value: new THREE.Color(0xc99a63) },
    /** Lamps and windows, 0..1. */
    uPower: { value: 0 },
    /** Plants: how much is out of the ground, how green. */
    uGrow: { value: 1 },
    uLife: { value: 1 },
    /** Where the water comes from, x and z, and over how many metres the growth is late. */
    uSpring: { value: new THREE.Vector3(0, 0, 1e6) },
    uClock: { value: 0 },
  };
  set(values: Partial<Record<'uGrime' | 'uSandy' | 'uPower' | 'uGrow' | 'uLife', number>>): this { for (const [key, value] of Object.entries(values)) (this.uniforms as unknown as Record<string, { value: number }>)[key].value = value!; return this; }

  /** Works the volume out on another thread. `ground`: height of the land, whose foot it darkens too. */
  async bake(position: ArrayLike<number>, index: ArrayLike<number>, lamps: Lamp[], ground?: (x: number, z: number) => number, wanted = 0.4): Promise<void> {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < position.length; k += 3) for (let c = 0; c < 3; c++) { const v = position[k + c]; if (v < min[c]) min[c] = v; if (v > max[c]) max[c] = v; }
    for (let c = 0; c < 3; c++) { min[c] -= 2.5; max[c] += 2.5; }
    // As fine as asked, as long as the texture stays small.
    const cell = Math.max(wanted, Math.cbrt(((max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2])) / 7e6), Math.max(max[0] - min[0], max[2] - min[2]) / 500);
    const size = min.map((low, c) => Math.max(4, Math.ceil((max[c] - low) / cell))) as [number, number, number], [nx, ny, nz] = size;
    let land: Float32Array | null = null;
    if (ground) { land = new Float32Array(nx * nz); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) land[k * nx + i] = ground(min[0] + (i + 0.5) * cell, min[2] + (k + 0.5) * cell); }
    const order: VolumeOrder = { min: min as [number, number, number], size, cell, position: Float32Array.from(position), index: Uint32Array.from(index), ground: land, lamps: Float32Array.from(lamps.flatMap(({ at, reach, level }) => [at.x, at.y, at.z, reach, level])) };
    const worker = new Worker(new URL('./volume.worker.ts', import.meta.url), { type: 'module' });
    const data = await new Promise<Uint8Array>((done, fail) => { worker.onmessage = (e) => done(e.data); worker.onerror = (e) => fail(new Error(e.message)); worker.postMessage(order, [order.position.buffer, order.index.buffer, order.lamps.buffer, ...(land ? [land.buffer] : [])]); }).finally(() => worker.terminate());
    // Rows run along x, then z, then y: the depth of the texture is the height.
    const texture = new THREE.Data3DTexture(data, nx, nz, ny);
    texture.format = THREE.RGBAFormat;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;
    const { uVolume, uBoxMin, uBoxSize, uBaked } = this.uniforms;
    uVolume.value?.dispose();
    uVolume.value = texture;
    uBoxMin.value.set(min[0], min[1], min[2]);
    uBoxSize.value.set(nx * cell, ny * cell, nz * cell);
    uBaked.value = cell;
  }
  dispose(): void { this.uniforms.uVolume.value?.dispose(); }
}

/** x: near walls, y: wide walls, z: open to the sky, w: lamps. Beside the box: a plain in full light. */
export const VOLUME_GLSL = `
  uniform highp sampler3D uVolume;
  uniform vec3 uBoxMin, uBoxSize;
  uniform float uBaked, uPower;
  vec4 volumeAt(vec3 at, vec3 facing) {
    if (uBaked <= 0.0) return vec4(0.0, 0.0, 1.0, 0.0);
    vec3 p = (at + facing * uBaked * 1.15 - uBoxMin) / uBoxSize;
    vec3 rim = min(p, 1.0 - p) * uBoxSize;
    float inside = smoothstep(0.0, 1.5, min(rim.x, rim.z)) * step(0.0, rim.y);
    vec4 v = texture(uVolume, p.xzy);
    v.w *= v.w;
    return mix(vec4(0.0, 0.0, 1.0, 0.0), v, inside);
  }`;
const LAMP = 'vec3(1.0, 0.44, 0.12)', LIT = 'moonlight = 1.0 - smoothstep(0.0, 0.12, around.w * uPower);';

/** For a ground under buildings: contact with the walls, shade of the roofs, pools of lamplight. Call after its own changes. */
export function receiveVolume(shader: THREE.WebGLProgramParametersWithUniforms, mood: Mood): void {
  Object.assign(shader.uniforms, mood.uniforms);
  shader.vertexShader = `varying vec3 vStreet;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vStreet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = `varying vec3 vStreet;\n${VOLUME_GLSL}\n${shader.fragmentShader}`.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    vec4 around = volumeAt(vStreet, vec3(0.0, 1.0, 0.0));
    reflectedLight.indirectDiffuse *= mix(0.22, 1.0, around.z) * (1.0 - 0.5 * smoothstep(0.3, 0.75, around.y));
    reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.4 * uPower;
        ${LIT}`);
}

let noise: THREE.DataTexture | null = null;
/** Four soft noises which repeat, 256 cells a side: far cheaper than working them out at every point. */
function noiseMap(): THREE.DataTexture {
  if (noise) return noise;
  const side = 256, data = new Uint8Array(side * side * 4), hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const value = (x: number, y: number, cells: number, s: number) => {
    const u = (x / side) * cells, v = (y / side) * cells, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (m: number, n: number) => hash(m % cells, n % cells, s);
    return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
  };
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const k = (y * side + x) * 4;
    data[k] = 255 * (0.5 * value(x, y, 8, 1) + 0.3 * value(x, y, 16, 2) + 0.2 * value(x, y, 32, 3)); // broad
    data[k + 1] = 255 * (0.45 * value(x, y, 32, 4) + 0.35 * value(x, y, 64, 5) + 0.2 * value(x, y, 128, 6)); // fine
    // Cracks: where two noises are equal.
    data[k + 2] = 255 * Math.min(1, 9 * Math.abs(value(x, y, 10, 7) * 0.7 + value(x, y, 40, 8) * 0.3 - 0.5));
    data[k + 3] = 255 * hash(x, y, 9);
  }
  noise = new THREE.DataTexture(data, side, side);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.magFilter = THREE.LinearFilter;
  noise.generateMipmaps = true;
  noise.anisotropy = 4;
  noise.needsUpdate = true;
  return noise;
}

const VARYINGS = 'varying vec4 vTint;\nvarying vec4 vTraits;\nvarying vec3 vPlace;\nvarying vec3 vFacing;\nvarying float vCloud;';

function link(shader: THREE.WebGLProgramParametersWithUniforms, mood: Mood): void {
  linkSky(shader);
  Object.assign(shader.uniforms, CLOUDS, mood.uniforms, { uNoise: { value: noiseMap() } });
}

/** Walls, metal, wood, glass, cloth: one material, so that a street is one drawing. */
export function wallMaterial(mood: Mood): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.defines!.LAMPLIT = 1;
  material.onBeforeCompile = (shader) => {
    link(shader, mood);
    shader.vertexShader = `attribute vec4 tint;\nattribute vec4 traits;\n${VARYINGS}\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vTint = tint;
      vTraits = traits;
      mat4 own = modelMatrix;
      #ifdef USE_INSTANCING
        own = modelMatrix * instanceMatrix;
      #endif
      vPlace = (own * vec4(transformed, 1.0)).xyz;
      vFacing = normalize(mat3(own) * objectNormal);
      vCloud = cloudShade(vPlace.xz);`);
    shader.fragmentShader = dimSun(`${VARYINGS}
      uniform sampler2D uNoise;
      uniform vec3 uSand;
      uniform float uGrime, uSandy, uClock;
      ${VOLUME_GLSL}
      ${shader.fragmentShader}`
      .replace('#include <color_fragment>', `
        vec3 facing = normalize(vFacing);
        float kind = floor(vTraits.x * 16.0 + 0.5), away = length(vViewPosition), edge = vTraits.z;
        vec3 paint = pow(vTint.rgb, vec3(2.2));
        float wear = clamp(vTint.a * 0.75 + uGrime * 0.55, 0.0, 1.0);
        vec3 seen = abs(facing);
        vec2 flatAt = seen.y > 0.6 ? vPlace.xz : seen.x > seen.z ? vPlace.zy : vPlace.xy;
        flatAt += vTraits.w * vec2(31.7, 11.3);
        vec4 broad = texture2D(uNoise, flatAt * 0.031), close = texture2D(uNoise, flatAt * 0.21);
        // Water runs down the walls: a noise pulled along y.
        float runs = texture2D(uNoise, vec2(flatAt.x * 0.16, flatAt.y * 0.013)).g;
        vec4 around = volumeAt(vPlace, facing);
        float rough = 0.92, metal = 0.0, upright = 1.0 - smoothstep(0.35, 0.7, seen.y);
        if (kind < 0.5 || abs(kind - 4.0) < 0.5) { // plaster, stone
          float patchy = smoothstep(0.42, 0.62, broad.r);
          paint *= 0.86 + 0.2 * broad.g + 0.12 * close.g;
          paint = mix(paint, paint * vec3(0.86, 0.72, 0.55), patchy * wear * 0.75);
          // The coat has fallen here and there, on the stone behind it.
          float bare = smoothstep(0.71 - 0.13 * wear, 0.735 - 0.13 * wear, broad.r * 0.72 + close.g * 0.3) * step(0.22, wear) * (1.0 - step(3.5, kind)) * upright;
          paint = mix(paint, vec3(0.32, 0.21, 0.14) * (0.7 + 0.6 * close.r), bare * 0.8);
          float drip = smoothstep(0.52, 0.78, runs) * upright * wear;
          paint *= mix(vec3(1.0), vec3(0.62, 0.42, 0.29), drip * 0.65);
          float crack = (1.0 - smoothstep(0.0, 0.2, texture2D(uNoise, flatAt * 0.085).b)) * smoothstep(0.35, 0.8, wear) * smoothstep(0.42, 0.55, broad.g) * (1.0 - smoothstep(30.0, 70.0, away));
          paint *= 1.0 - 0.55 * crack;
          paint = mix(paint, paint * 1.28 + 0.03, edge * (0.25 + 0.5 * close.g) * 0.7);
        } else if (kind < 1.5) { // painted metal
          float eaten = smoothstep(0.78 - 0.42 * wear, 0.86 - 0.42 * wear, broad.r * 0.5 + close.g * 0.36 + runs * 0.22 + edge * 0.13);
          vec3 rust = mix(vec3(0.11, 0.035, 0.014), vec3(0.42, 0.15, 0.045), close.r);
          paint *= 0.84 + 0.3 * close.r;
          paint = mix(paint, rust, eaten);
          paint = mix(paint, rust * 1.5, smoothstep(0.55, 0.8, runs) * upright * wear * 0.45);
          paint = mix(paint, paint * 1.5 + 0.05, edge * 0.35 * (1.0 - eaten));
          rough = mix(0.42, 0.95, max(eaten, wear * 0.5));
          metal = 0.25 * (1.0 - eaten);
        } else if (kind < 2.5) { // wood
          float grain = texture2D(uNoise, vec2(flatAt.x * 0.9, flatAt.y * 0.055) + vTraits.w).g;
          paint *= 0.66 + 0.6 * grain;
          paint = mix(paint, vec3(0.36, 0.29, 0.21) * (0.6 + 0.7 * grain), smoothstep(0.72 - 0.4 * wear, 0.9 - 0.4 * wear, close.g * 0.6 + broad.r * 0.5) * 0.85);
          rough = 0.86;
        } else if (kind < 3.5) { // glass
          rough = mix(0.09, 0.6, smoothstep(0.35, 0.75, broad.r + 0.3 * wear) * wear);
          paint = mix(paint, uSand * 0.5, 0.4 * wear * smoothstep(0.4, 0.8, broad.r));
        } else if (abs(kind - 5.0) < 0.5) { // cloth
          paint *= 0.82 + 0.3 * close.g;
          paint = mix(paint, vec3(dot(paint, vec3(0.33))) * vec3(1.25, 1.1, 0.9), wear * 0.38);
        } else if (abs(kind - 8.0) < 0.5) { // water
          float wave = texture2D(uNoise, vPlace.xz * 0.23 + vec2(uClock * 0.05, uClock * 0.021)).g - texture2D(uNoise, vPlace.xz * 0.31 - vec2(uClock * 0.034, 0.0)).g;
          facing = normalize(facing + vec3(wave, 0.0, wave * 0.7) * 0.55);
          rough = 0.05;
        }
        // Splashed at the foot of the walls, and what the wind leaves on top.
        if (kind < 6.5 && abs(kind - 3.0) > 0.5) {
          float lying = smoothstep(0.55, 0.95, facing.y) * smoothstep(0.72 - 0.7 * uSandy, 1.0 - 0.6 * uSandy, broad.r * 0.7 + close.g * 0.3 + 0.35 * around.y);
          paint = mix(paint, uSand * (0.8 + 0.35 * close.g), lying * 0.92);
          rough = mix(rough, 1.0, lying);
          metal *= 1.0 - lying;
        }
        diffuseColor.rgb = paint;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (abs(kind - 8.0) < 0.5) normal = normalize((viewMatrix * vec4(facing, 0.0)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float corner = 1.0 - 0.55 * smoothstep(0.34, 0.85, around.x) - 0.5 * smoothstep(0.22, 0.7, around.y);
        float open = mix(0.16, 1.0, around.z) * max(0.25, corner);
        reflectedLight.indirectDiffuse *= open;
        reflectedLight.indirectSpecular *= around.z * around.z;
        if (metal > 0.0 || abs(kind - 3.0) < 0.5 || abs(kind - 8.0) < 0.5) { // the sky, in what shines
          vec3 seenFrom = normalize(vPlace - cameraPosition), mirrored = reflect(seenFrom, facing);
          float glancing = pow(1.0 - clamp(dot(-seenFrom, facing), 0.0, 1.0), 4.0), much = kind < 1.5 ? metal * 0.45 : 0.16 + 0.84 * glancing;
          vec3 sky = mix(uSand * 0.55, vec3(0.42, 0.66, 0.9), smoothstep(-0.08, 0.22, mirrored.y + 0.05 * broad.r));
          reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * sky * much * (1.0 - 0.7 * rough) * around.z * 1.6;
        }
        // What the sunlit street sends back under the arches.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uSand * 0.16 * (1.0 - around.z) * smoothstep(0.4, -0.8, facing.y) * vCloud * (1.0 - uPower);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.4 * uPower;
        ${LIT}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lampGlow = vTraits.y * (abs(kind - 3.0) < 0.5 ? max(0.0, uPower - 0.22) * 1.28 : uPower);
        if (abs(kind - 3.0) < 0.5) totalEmissiveRadiance += ${LAMP} * lampGlow * (0.55 + 0.5 * broad.r) * 1.1;
        else totalEmissiveRadiance += (${LAMP} * 1.5 + diffuseColor.rgb * 0.25) * lampGlow;
        if (lampGlow > 0.05) moonlight = 0.0;`), 'vCloud');
  };
  material.customProgramCacheKey = () => 'jpl-wall';
  return material;
}

/** Leaves: they come out of the ground with `uGrow`, dry out without `uLife`, and follow the wind of the game. */
export function plantMaterial(mood: Mood): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.defines = { LAMPLIT: 1 };
  const move = (vertex: string) => vertex.replace('#include <begin_vertex>', `
      float late = 0.3 * traits.w + 0.5 * min(1.0, distance((modelMatrix * vec4(root.xyz, 1.0)).xz, uSpring.xy) / uSpring.z);
      float own = clamp((uGrow - late * (1.0 - uGrow)) * (1.0 + 0.2 * traits.w), 0.0, 1.0);
      own = own * own * (3.0 - 2.0 * own);
      vec3 transformed = root.xyz + (position - root.xyz) * own;
      float puff = sin(uClock * 1.7 + position.x * 0.6 + position.z * 0.8 + traits.w * 6.0) + 0.5 * sin(uClock * 4.1 + traits.w * 20.0);
      transformed.xz += uFlow.xy * puff * root.w * uFlow.z;`);
  material.onBeforeCompile = (shader) => {
    link(shader, mood);
    shader.uniforms.uFlow = BREEZE.uFlow;
    shader.vertexShader = move(`attribute vec4 tint;\nattribute vec4 traits;\nattribute vec4 root;\nuniform float uGrow, uClock;\nuniform vec3 uSpring;\nuniform vec4 uFlow;\n${VARYINGS}\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`).replace('#include <project_vertex>', `#include <project_vertex>
      vTint = tint;
      vTraits = traits;
      vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vFacing = normalize(mat3(modelMatrix) * objectNormal);
      vCloud = cloudShade(vPlace.xz);`);
    shader.fragmentShader = dimSun(`${VARYINGS}\nuniform float uLife;\n${VOLUME_GLSL}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `
        vec3 leaf = pow(vTint.rgb, vec3(2.2)) * (0.8 + 0.4 * vTraits.w);
        float grey = dot(leaf, vec3(0.35, 0.5, 0.15));
        leaf = mix(vec3(0.5, 0.34, 0.17) * (0.35 + 1.6 * grey), leaf, clamp(uLife * 1.5 - vTraits.w * 0.5, 0.0, 1.0));
        diffuseColor.rgb = leaf;
        vec4 around = volumeAt(vPlace, vec3(0.0, 0.3, 0.0));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= mix(0.25, 1.0, around.z);
        // The sun goes through a leaf.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.5, 0.55, 0.12) * 0.35 * around.z * vCloud * (1.0 - uPower) * uLife;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.0 * uPower;
        ${LIT}`), 'vCloud');
  };
  material.customProgramCacheKey = () => 'jpl-plant';
  return material;
}
