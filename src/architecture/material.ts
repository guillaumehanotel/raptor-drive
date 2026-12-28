import * as THREE from 'three';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import { linkSky } from '../sky';
import { BREEZE } from '../wind';
import { type Lamp } from './mesh';
import { rows } from './pace';
import { SKINS, SKIN_GLSL, loadSkins, skinSide } from './skins';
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
    /** Green and damp at the foot of the walls and in the joints, 0..1: near the water. */
    uMoss: { value: 0.15 },
    /** What a town asks for itself, 0 everywhere else. Light of the night sky in its lanes; what its sunlit paving sends into the shade, 0..1; how much the air pales what is far, 0..1. */
    uNightFill: { value: new THREE.Vector3() },
    uBounce: { value: 0 },
    uAiry: { value: 0 },
    /** How far its lamps leave the walls between them in the dark, 0..1; how golden its low sun is, 0..1. */
    uDusk: { value: 0 },
    uGold: { value: 0 },
  };
  set(values: Partial<Record<'uGrime' | 'uSandy' | 'uPower' | 'uGrow' | 'uLife' | 'uMoss', number>>): this { for (const [key, value] of Object.entries(values)) (this.uniforms as unknown as Record<string, { value: number }>)[key].value = value!; return this; }

  /** Works the volume out on another thread. `ground`: height of the land, whose foot it darkens too. */
  async bake(position: ArrayLike<number>, index: ArrayLike<number>, lamps: Lamp[], ground?: (x: number, z: number) => number, wanted = 0.4): Promise<void> {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < position.length; k += 3) for (let c = 0; c < 3; c++) { const v = position[k + c]; if (v < min[c]) min[c] = v; if (v > max[c]) max[c] = v; }
    for (let c = 0; c < 3; c++) { min[c] -= 2.5; max[c] += 2.5; }
    // As fine as asked, as long as the texture stays small.
    const cell = Math.max(wanted, Math.cbrt(((max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2])) / 7e6), Math.max(max[0] - min[0], max[2] - min[2]) / 500);
    const size = min.map((low, c) => Math.max(4, Math.ceil((max[c] - low) / cell))) as [number, number, number], [nx, ny, nz] = size;
    let land: Float32Array | null = null;
    if (ground) { const own = land = new Float32Array(nx * nz); await rows(nz, (k) => { for (let i = 0; i < nx; i++) own[k * nx + i] = ground(min[0] + (i + 0.5) * cell, min[2] + (k + 0.5) * cell); }); }
    const order: VolumeOrder = { min: min as [number, number, number], size, cell, position: new Float32Array(position), index: new Uint32Array(index), ground: land, lamps: Float32Array.from(lamps.flatMap(({ at, reach, level }) => [at.x, at.y, at.z, reach, level])) };
    const worker = new Worker(new URL('./volume.worker.ts', import.meta.url), { type: 'module' });
    const data = await new Promise<Uint8Array>((done, fail) => { worker.onmessage = (e) => done(e.data); worker.onerror = (e) => fail(new Error(e.message)); worker.postMessage(order, [order.position.buffer, order.index.buffer, order.lamps.buffer, ...(land ? [land.buffer] : [])]); }).finally(() => worker.terminate());
    await loadSkins(); // whoever waits for the light also waits for the paint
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

/** 1 when the light of the scene is the moon. */
export const MOONISH = `
  #if NUM_DIR_LIGHTS > 0
  #define MOONISH smoothstep(1.0, 1.25, directionalLights[0].color.b / max(directionalLights[0].color.r, 1e-4))
  #else
  #define MOONISH 0.0
  #endif`;
/** x: near walls, y: wide walls, z: open to the sky, w: lamps. Beside the box: a plain in full light. */
export const VOLUME_GLSL = `
  ${MOONISH}
  uniform highp sampler3D uVolume;
  uniform vec3 uBoxMin, uBoxSize;
  uniform float uBaked, uPower, uBounce, uAiry, uDusk, uGold;
  uniform vec3 uNightFill;
  vec4 volumeAt(vec3 at, vec3 facing) {
    if (uBaked <= 0.0) return vec4(0.0, 0.0, 1.0, 0.0);
    vec3 p = (at + facing * uBaked * 1.15 - uBoxMin) / uBoxSize;
    vec3 rim = min(p, 1.0 - p) * uBoxSize;
    float inside = smoothstep(0.0, 1.5, min(rim.x, rim.z)) * step(0.0, rim.y);
    vec4 v = texture(uVolume, p.xzy);
    v.w *= v.w;
    return mix(vec4(0.0, 0.0, 1.0, 0.0), v, inside);
  }`;
const LAMP = 'vec3(1.0, 0.44, 0.12)';
/** Bright by the lamp, then quickly nothing: a wall is never brighter than what lights it. */
const FALL = 'mix(1.0, 0.1 + 0.52 * around.w, uDusk)';
/** The moon draws the relief of stones as a sharp black and white print: it is made softer than the sun, and blue. */
export const MOONLIT = `
        #if NUM_DIR_LIGHTS > 0
        if (uBounce > 0.0) reflectedLight.indirectDiffuse += diffuseColor.rgb * uBounce * vec3(0.32, 0.185, 0.095) * (1.0 - around.z) * (1.0 - MOONISH) * min(1.0, directionalLights[0].color.r * 0.4);
        { float moon = MOONISH; vec3 soft = mix(vec3(1.0), vec3(0.2, 0.28, 0.54), moon); reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.05, 1.2, 1.5), moon); reflectedLight.directDiffuse *= soft * mix(vec3(1.0), vec3(1.34, 1.04, 0.62), uGold); reflectedLight.directSpecular *= mix(vec3(1.0), soft * 0.25, moon); }
        #endif
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uNightFill * (0.4 + 0.6 * around.z);`;
/** The air of a street: from 45 m on, what one sees is paler, warmer and less coloured. Before the haze. */
export const AIRY = `
        #ifdef USE_FOG
        if (uAiry > 0.0) {
          float airy1 = uAiry * smoothstep(45.0, 180.0, length(vViewPosition));
          outgoingLight = mix(mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.55, 0.15))), 0.2 * airy1), uDust * 0.62, 0.12 * airy1);
        }
        #endif
        #include <opaque_fragment>`;
// The lower of the two: a pane that glows has already said that its colour holds, far from any lamp.
// Drawn into a texture, a material has no film (src/grade.ts), and no `moonlight` either.
const LIT = `
        #ifdef TONE_MAPPING
        moonlight = min(moonlight, 1.0 - smoothstep(0.0, 0.12, around.w * uPower));
        #endif`;

/** For a ground under buildings: contact with the walls, shade of the roofs, pools of lamplight. Call after its own changes. */
/** How much the lamps give: one kept on by day in the shops, all of them from the end of the afternoon. */
export function lampPower(hour: number, night: number): number {
  const ramp = (from: number, to: number) => Math.min(1, Math.max(0, (hour - from) / (to - from))), late = Math.max(ramp(17.7, 18.5), 1 - ramp(6, 6.8));
  return Math.min(1, 0.22 + Math.max(night * 0.95, late * 0.62));
}
export function receiveVolume(shader: THREE.WebGLProgramParametersWithUniforms, mood: Mood): void {
  Object.assign(shader.uniforms, mood.uniforms);
  shader.vertexShader = `varying vec3 vStreet;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vStreet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = `varying vec3 vStreet;\n${VOLUME_GLSL}\n${shader.fragmentShader}`.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    vec4 around = volumeAt(vStreet, vec3(0.0, 1.0, 0.0));
    reflectedLight.indirectDiffuse *= mix(0.22, 1.0, around.z) * (1.0 - 0.5 * smoothstep(0.3, 0.75, around.y));
    reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.4 * uPower * ${FALL};
        ${MOONLIT}
        ${LIT}`).replace('#include <opaque_fragment>', AIRY);
}

let noise: THREE.DataTexture | null = null;
/** Four soft noises which repeat, 256 cells a side: far cheaper than working them out at every point. */
export function noiseMap(): THREE.DataTexture {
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
const OWN = `varying float vCavity;\nvarying vec3 vOwn;\nvarying vec4 vGrain;
  #ifdef USE_INSTANCING
  varying mat3 vTurn;
  #endif`;

export function link(shader: THREE.WebGLProgramParametersWithUniforms, mood: Mood): void {
  linkSky(shader);
  void loadSkins();
  Object.assign(shader.uniforms, CLOUDS, SKINS, mood.uniforms, { uNoise: { value: noiseMap() } });
}

/**
 * What each kind is drawn with: layer, m covered by the drawing across and along, depth of its relief.
 * In the order of KIND (mesh.ts): plaster, metal, wood, glass, stone, cloth, lamp, plain, water, brick, paving, copper, terracotta, rock, sand, straw. (Fire has no drawing.)
 */
const DRAWN = `const vec4 DRAWN[16] = vec4[16](
    vec4(PLASTER, 2.5, 2.5, 0.5), vec4(METAL, 1.1, 1.1, 0.4), vec4(WOOD, 0.62, 1.7, 0.8), vec4(METAL, 2.0, 2.0, 0.12), vec4(STONE, 1.5, 1.5, 0.75), vec4(CLOTH, 0.42, 0.42, 0.6), vec4(PLASTER, 1.0, 1.0, 0.0), vec4(PLASTER, 0.9, 0.9, 0.35),
    vec4(METAL, 2.0, 2.0, 0.0), vec4(BRICK, 1.42, 1.36, 1.0), vec4(FLAGS, 3.4, 3.4, 1.0), vec4(METAL, 1.3, 1.3, 0.5), vec4(PLASTER, 1.6, 1.6, 0.4), vec4(ROCK, 5.0, 5.0, 1.15), vec4(SAND, 3.0, 3.0, 0.8), vec4(WOOD, 0.2, 0.7, 1.0));`;

/** Walls, metal, wood, glass, cloth: one material, so that a street is one drawing. */
export function wallMaterial(mood: Mood): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.defines!.LAMPLIT = 1;
  material.onBeforeCompile = (shader) => {
    link(shader, mood);
    shader.vertexShader = `attribute vec4 tint;\nattribute vec4 traits;\nattribute float cavity;\nattribute vec4 grain;\n${VARYINGS}\n${OWN}\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vTint = tint;
      vTraits = traits;
      vCavity = cavity;
      vOwn = transformed;
      vGrain = grain;
      mat4 own = modelMatrix;
      #ifdef USE_INSTANCING
        own = modelMatrix * instanceMatrix;
        vTurn = mat3(own);
      #endif
      vPlace = (own * vec4(transformed, 1.0)).xyz;
      vFacing = objectNormal;
      vCloud = cloudShade(vPlace.xz);`);
    shader.fragmentShader = dimSun(`${VARYINGS}\n${OWN}
      uniform sampler2D uNoise;
      uniform vec3 uSand;
      uniform mat4 modelMatrix;
      uniform float uGrime, uSandy, uClock, uMoss, uLife;
      ${VOLUME_GLSL}
      ${SKIN_GLSL}
      ${DRAWN}
      ${shader.fragmentShader}`
      .replace('#include <color_fragment>', `
        #ifdef USE_INSTANCING
          mat3 turned = vTurn;
        #else
          mat3 turned = mat3(modelMatrix);
        #endif
        int kind = int(vTraits.x * 16.0 + 0.5);
        vec3 flatWay = normalize(vFacing), facing = normalize(turned * flatWay);
        float away = length(vViewPosition), edge = vTraits.z, piece = floor(vTraits.w * 255.0 + 0.5) / 255.0;
        float close = 1.0 - smoothstep(${skinSide() < 1024 ? '22.0, 32.0' : '48.0, 62.0'}, away); // a small machine draws the relief less far
        vec3 paint = pow(vTint.rgb, vec3(2.2)), tone0 = paint;
        float wear = clamp(vTint.a * 0.75 + uGrime * 0.55, 0.0, 1.0);
        float upright = 1.0 - smoothstep(0.35, 0.7, abs(facing.y)), lum = dot(paint, vec3(0.25, 0.65, 0.1));
        vec4 around = volumeAt(vPlace, facing);
        float rough = 0.92, metal = 0.0, shine = 1.0, through = 0.0, clear = 0.0;
        // Large and slow: no wall is one colour. The whole street shares it.
        vec3 broadAt = abs(facing.y) > 0.6 ? vPlace.xzy : vec3(dot(vPlace.xz, vec2(0.8, 0.6) * sign(facing.x + 0.01) + vec2(0.01)), vPlace.y, 0.0);
        vec4 broad = texture2D(uNoise, broadAt.xy * 0.034);
        vec3 lean = vec3(0.0);
        float hollow = 1.0; // light left by the small shapes of the drawing
        vec3 flare = vec3(0.0);

        if (kind == 16) { // fire. In its paint: red, across; green, up; blue, its own dice. (The clock is never multiplied by a place.)
          vec2 at = vec2(vTint.r * 2.0 - 1.0, vTint.g);
          float own = vTint.b * 5.0, breath = 0.72 + 0.56 * texture2D(uNoise, vec2(uClock * 0.045, own)).g;
          if (edge < 0.25) { // tongues that rise, lean and part: nearly white where they are thick, red where they end
            float sway = (texture2D(uNoise, vec2(own + 0.3, at.y * 0.05 - uClock * 0.07)).r - 0.5) * at.y, x = at.x + sway * 1.3;
            float lick = texture2D(uNoise, vec2(x * 0.16 + own, at.y * 0.09 - uClock * 0.15)).r, fine = texture2D(uNoise, vec2(x * 0.3 + own, at.y * 0.15 - uClock * 0.24)).g;
            // How high the fire is there: nothing at both ends, so that it never shows the edge of its sheet.
            float rim = at.x * at.x, thick = (1.0 - rim * rim) * (0.24 + 0.74 * smoothstep(0.3, 0.7, 0.72 * lick + 0.28 * fine)) - at.y;
            diffuseColor.a = smoothstep(0.0, 0.12, thick);
            flare = mix(vec3(0.8, 0.07, 0.008), vec3(1.5, 0.33, 0.025), smoothstep(0.02, 0.26, thick));
            flare = mix(flare, vec3(1.9, 1.15, 0.32), smoothstep(0.28, 0.72, thick) * vTraits.y);
          } else if (edge < 0.75) { // the bricks behind, red with heat
            float haze = texture2D(uNoise, vec2(at.x * 0.09 + own, at.y * 0.07 - uClock * 0.05)).r - 0.5;
            flare = mix(vec3(0.85, 0.15, 0.02), vec3(0.16, 0.022, 0.006), smoothstep(0.05, 1.05, length(vec2(at.x, at.y * 1.1 - 0.15)) + haze * 0.8));
          } else { // embers: each cools and wakes in its turn
            vec2 bed = vec2(at.x, at.y * 2.0 - 1.0);
            float coal = texture2D(uNoise, bed * 0.17 + own).g, turn = texture2D(uNoise, vec2(bed.x * 0.1 + own, bed.y * 0.1 + uClock * 0.02)).r, hot = smoothstep(0.3, 0.66, coal + 0.8 * (turn - 0.5)) * smoothstep(1.05, 0.5, length(bed));
            flare = mix(mix(vec3(0.5, 0.06, 0.01), vec3(1.4, 0.26, 0.02), hot), vec3(2.2, 1.1, 0.26), smoothstep(0.65, 1.0, hot));
            diffuseColor.a = smoothstep(1.0, 0.86, length(bed));
          }
          if (diffuseColor.a < 0.02) discard;
          flare *= breath * vTraits.y * smoothstep(0.0, 0.1, uPower);
          #ifdef TONE_MAPPING
          flare /= toneMappingExposure; // the same by day and by night
          #endif
          paint = vec3(0.0); rough = 1.0;
        } else if (kind == 8) { // water
          float across = dot(vPlace.xz, vec2(0.83, 0.71));
          if (vTint.a > 0.95) {
            // Worn out: water that falls. Three to five strands, whole and white at the lip, torn on the way down, white again where they strike; turquoise only where they are
            // thick, and the wet stone between them. In its paint: red, the share fallen; green, how near its edge.
            float fallen = vTint.r, run = vPlace.y * 0.05 - 0.1 * fallen * abs(facing.y) + uClock * 0.34; // what varies along it never multiplies the clock nor a place: both are large, and strands turn into stripes
            if (vTint.b > 0.002) across = vTint.b * 4.0; // blue, when given: from one side to the other. Water thrown far forward would lean its strands otherwise
            float strand = texture2D(uNoise, vec2(across * 0.19 + 0.13, run * 0.1)).r, thread = texture2D(uNoise, vec2(across * 0.4, run * 0.8)).g, clot = texture2D(uNoise, vec2(across * 0.23 + 0.4, run * 0.55)).r;
            float strike = smoothstep(0.62, 1.0, fallen), lip = smoothstep(0.16, 0.0, fallen), thick = smoothstep(0.46, 0.62, strand) * (1.0 - strike) * (1.0 - lip);
            float white = clamp(0.3 + 0.75 * smoothstep(0.42, 0.62, thread) + 0.4 * strike + 0.3 * lip, 0.0, 1.0);
            paint = mix(vec3(0.13, 0.42, 0.46), vec3(0.84, 0.94, 0.94), white * (1.0 - 0.6 * thick));
            float whole = strand * 1.5 + 0.55 * (thread - 0.5) + 0.7 * (clot - 0.5) - 0.62 + 0.22 * lip - 0.1 * fallen - 0.55 * smoothstep(0.45, 1.0, vTint.g) * (0.45 + fallen);
            diffuseColor.a = smoothstep(0.0, 0.16, whole) * mix(0.62, 0.96, white);
            facing = normalize(turned * flatWay + vec3(0.0, 0.25, 0.0)); rough = 0.4;
            if (diffuseColor.a < 0.02) discard;
          } else {
            // Long ripples drawn out by the current, a metre and a hand wide: their slope bends the sky, the walls and the bed.
            float calm = 1.0 - smoothstep(35.0, 95.0, away), step1 = 0.0025;
            vec2 swim = vec2(vPlace.x * 0.062 + 0.01 * broad.g, vPlace.z * 0.0145 + uClock * 0.0052), other = vec2(vPlace.x * 0.081 - 0.21, vPlace.z * 0.021 + uClock * 0.0091);
            vec2 here = texture2D(uNoise, swim).rg + texture2D(uNoise, other).rg, right = texture2D(uNoise, swim + vec2(step1, 0.0)).rg + texture2D(uNoise, other + vec2(step1, 0.0)).rg, ahead = texture2D(uNoise, swim + vec2(0.0, step1)).rg + texture2D(uNoise, other + vec2(0.0, step1)).rg;
            float level = dot(here, vec2(0.36, 0.14));
            vec2 slope = vec2(dot(right - here, vec2(0.9, 0.5)), dot(ahead - here, vec2(0.5, 0.28))) * 2.3 * calm;
            facing = normalize(facing - vec3(slope.x, 0.0, slope.y));
            // The bed: stones one sees through a hand of water by the banks, less and less towards the middle.
            vec3 sight = normalize(vPlace - cameraPosition);
            float deepness = mix(0.95, 0.3, smoothstep(0.08, 0.42, around.x)), way = deepness / max(0.3, -sight.y);
            vec2 bedAt = vPlace.xz + sight.xz / max(0.4, -sight.y) * deepness * 0.7 - slope * 0.5;
            vec4 cobble = texture(uTone, vec3(bedAt / 2.3, FLAGS));
            vec3 bed = vec3(0.4, 0.29, 0.16) * cobble.r * 2.0 * mix(0.55, 1.15, cobble.a) * mix(vec3(0.75, 0.95, 0.6), vec3(1.0), smoothstep(0.35, 0.6, broad.r));
            // A little light gathered by the ripples dances on it.
            bed *= 1.0 + 1.1 * smoothstep(0.035, 0.0, abs(level - 0.5)) * around.z * calm;
            vec3 left = exp(-way * vec3(2.3, 0.85, 0.8)) * calm * (1.0 - 0.85 * smoothstep(0.24, 0.6, uPower)); // by night it has no bottom
            paint = mix(paint * vec3(0.42, 0.53, 0.52) * (0.88 + 0.4 * smoothstep(0.38, 0.62, level)), bed, left);
            rough = 0.05;
          }
        } else if (kind != 6) {
          vec4 how = DRAWN[kind];
          bool together = kind == 9 || kind == 10 || kind == 13 || kind == 14; // one drawing goes on from a piece to the next
          vec2 shift = together ? vec2(0.0) : fract(piece * vec2(37.0, 91.0) + piece);
          // A stain, a drip: what the water does under a sill, what the street throws at the foot of a wall.
          float eaves = 0.0, foot = 0.0, runs = 0.0;
          if (close > 0.0) {
            if (kind == 12) layWide = 0.5; // a jar has no sides
            spread(vOwn, flatWay, vGrain.w > 0.5 ? normalize(vGrain.xyz) : vec3(0.0, 1.0, 0.0));
            if (uBaked > 0.0 && upright > 0.0) {
              eaves = smoothstep(0.05, 0.3, volumeAt(vPlace + vec3(0.0, 0.75, 0.0), facing).x - around.x) * upright;
              foot = smoothstep(0.06, 0.5, volumeAt(vPlace - vec3(0.0, 0.5, 0.0), facing).x - around.x) * upright;
            }
            runs = texture2D(uNoise, vec2(layOne.at.x * 0.31 + piece, layOne.at.y * 0.024)).g;
          }
          Skin skin = Skin(vec4(0.5), 0.5, vec3(0.0)), coat = skin;
          if (close > 0.0) {
            skin = skinAt(how.x, how.yz, shift);
            if (kind != 3 && kind != 5 && kind != 7 && kind != 14 && kind != 15) coat = skinAt(COAT, vec2(kind == 1 || kind == 11 ? 1.6 : 3.4), shift.yx);
            skin.tone = mix(vec4(0.5), skin.tone, close);
            skin.curve = mix(0.5, skin.curve, close);
            lean = skin.push * how.w * (kind == 0 ? 1.45 : 1.2) * close;
          }
          // Two drawings of different lengths: a patch never comes back at the same place.
          vec4 other = texture2D(uNoise, (abs(facing.y) > 0.6 ? vOwn.xz : vec2(vOwn.x + vOwn.z, vOwn.y)) * 0.079 + piece * 5.0);
          float field = clamp(coat.tone.b * 0.5 + smoothstep(0.24, 0.72, other.r) * 0.62 - 0.06, 0.0, 1.0);
          float value = skin.tone.r * 2.0, warm = skin.tone.g - 0.5, rise = skin.tone.b, crack = 1.0 - coat.tone.g, ridge = max(0.0, skin.curve - 0.5) * 2.0;
          // Broad strokes, not pits, on lime and on dressed stone: the shade makes stains of them.
          hollow = mix(kind == 0 ? 0.74 : kind == 4 ? 0.62 : 0.45, 1.0, smoothstep(0.1, 0.5, skin.curve));
          float worn = clamp(edge * 1.1 + ridge * 0.5 - 0.1, 0.0, 1.0), deep = 1.0 - vCavity;
          vec3 drift = mix(vec3(0.95, 1.01, 1.1), vec3(1.05, 0.99, 0.88), clamp(0.5 + warm * 1.5 + (broad.r - 0.5) * 0.8, 0.0, 1.0));
          // Lime and earth are never as bright as a pot of paint.
          if (kind != 1 && kind != 5 && kind != 7) paint = mix(vec3(lum), paint, 0.92);

          if (kind == 0) { // lime on adobe
            // In the shade nothing but its own marks shows on a wall: dark ones would read as mould. There they are pale, and warm.
            float shaded = 1.0 - around.z;
            value = value < 1.0 ? mix(1.0, value, mix(0.45, 0.3, shaded)) : mix(1.0, value, 0.85);
            paint *= value * mix(drift, vec3(1.02, 1.0, 0.95), 0.45) * (0.9 + 0.2 * broad.g) * mix(0.94, 1.06, smoothstep(0.3, 0.68, other.g));
            // Bleached where the sky sees it, a repair here and there of a slightly other mix.
            paint = mix(paint, mix(vec3(dot(paint, vec3(0.33))), vec3(1.0, 0.93, 0.8), 0.35) * 1.12, 0.16 * around.z * smoothstep(0.35, 0.75, broad.r));
            float mend = smoothstep(0.62, 0.64, broad.b * 0.5 + 0.35 * coat.tone.r) * step(0.35, wear);
            paint *= mix(vec3(1.0), vec3(1.07, 1.03, 0.94), mend);
            // It holds least at the foot, on the corners and under the coping.
            float share = wear * (0.05 + 0.26 * foot * foot + 0.2 * edge * edge + 0.12 * eaves + 0.16 * wear * wear) * smoothstep(0.25, 0.6, broad.g + 0.25 * foot) * 1.7;
            float left = field + (rise - 0.5) * 0.06 - share, over = smoothstep(0.0, 0.007, left);
            float accent = 1.0 - smoothstep(0.16, 0.27, lum);
            // An older coat, of the colour somebody liked before.
            float older = (1.0 - smoothstep(0.0, 0.008, left - 0.05 * wear - 0.05 * coat.tone.r * wear)) * step(0.45, coat.tone.r) * step(0.2, wear) * over;
            vec3 before = piece < 0.35 ? vec3(0.32, 0.47, 0.4) : piece < 0.7 ? vec3(0.76, 0.42, 0.24) : vec3(0.72, 0.56, 0.36);
            paint = mix(paint, mix(before, tone0, 0.35) * value, older * 0.75);
            lean += coat.push * (0.5 * (1.0 - smoothstep(0.0, 0.03, left)) * over + 0.25 * older * (1.0 - smoothstep(0.0, 0.03, left - 0.08 * wear))) * close;
            // The broken edge shows how thick it is: a light lip above, a line of shade below.
            paint = mix(paint, mix(tone0, vec3(0.86, 0.74, 0.55), 0.6) * 1.06, over * (1.0 - smoothstep(0.004, 0.016, left)) * step(0.001, share) * 0.8);
            if (over < 1.0) {
              Skin brick = skinAt(BRICK, vec2(1.42, 1.36), vec2(0.0));
              float smear = max(accent * 0.75, smoothstep(0.35, 0.6, coat.tone.a + 0.2 * (brick.tone.b - 0.5)));
              vec3 under = mix(mix(vec3(0.55, 0.34, 0.2), vec3(0.47, 0.155, 0.075), smoothstep(0.3, 0.6, brick.tone.a)), vec3(0.5, 0.2, 0.105), smear * 0.65) * brick.tone.r * 2.0 * mix(vec3(0.96, 0.98, 1.05), vec3(1.06, 0.98, 0.86), brick.tone.g);
              under = mix(under, vec3(0.74, 0.57, 0.38) * value, accent);
              float shade = smoothstep(-0.035, 0.0, left) * 0.55;
              paint = mix(under * (1.0 - shade), paint, over);
              lean = mix(brick.push * mix(1.0, 0.4, max(smear, accent)), lean, over);
              hollow = mix(mix(0.5, 1.0, smoothstep(0.1, 0.5, brick.curve)), hollow, over);
            }
            paint *= 1.0 - 0.5 * crack * smoothstep(0.2, 0.7, wear) * over;
            paint = mix(paint, paint * 1.22 + 0.02, worn * 0.4 * over);
          } else if (kind == 1 || kind == 11) { // paint on cast iron; copper left to the rain
            bool copper = kind == 11;
            paint *= mix(1.0, value, 0.9) * mix(vec3(1.0), drift, 0.7) * (0.88 + 0.24 * broad.g);
            if (copper) paint = mix(paint, mix(paint * vec3(0.55, 0.62, 0.6), paint * vec3(1.25, 1.18, 1.12) + 0.02, smoothstep(0.15, 0.85, coat.tone.r)), 0.8);
            field = mix(coat.tone.a, field, 0.45) + (rise - 0.5) * 0.1;
            float share = wear * (0.13 + 0.25 * wear) + (0.12 + 0.55 * wear) * worn * worn + deep * (0.1 + 0.25 * wear) + 0.1 * eaves * wear;
            float left = field - share, over = smoothstep(0.0, 0.012, left);
            vec3 rust = copper ? mix(vec3(0.09, 0.035, 0.018), vec3(0.34, 0.14, 0.05), coat.tone.r) : mix(vec3(0.075, 0.03, 0.02), mix(vec3(0.27, 0.09, 0.035), vec3(0.15, 0.055, 0.032), coat.tone.r), smoothstep(0.1, 0.7, rise));
            rust *= value;
            // It bleeds down from every chip.
            float bleed = smoothstep(0.5, 0.78, runs) * upright * (0.15 + wear) * (1.0 - smoothstep(0.0, 0.35, left));
            paint = mix(paint, rust * 1.3, bleed * (copper ? 0.75 : 0.5));
            paint = mix(paint, paint * 1.3 + 0.03, over * (1.0 - smoothstep(0.01, 0.045, left)) * 0.6);
            paint = mix(paint, paint * 1.35 + 0.03, worn * 0.35 * over);
            paint = mix(rust * (1.0 - 0.4 * smoothstep(-0.05, 0.0, left)), paint, over);
            lean += coat.push * 0.3 * over * (1.0 - smoothstep(0.0, 0.05, left)) * close;
            rough = mix(0.95, copper ? 0.62 : 0.44, over) + 0.15 * wear + 0.12 * (0.5 - rise);
            metal = (copper ? 0.12 : 0.2) * over;
          } else if (kind == 2 || kind == 15) { // boards; straw
            bool board = kind == 2;
            float sat = 1.0 - min(paint.r, min(paint.g, paint.b)) / max(max(paint.r, paint.g), max(paint.b, 0.01));
            // Brown is the wood itself; any other colour is a coat on it, which leaves the raised grain first.
            float coated = board ? 1.0 - smoothstep(0.0, 0.1, paint.r - max(paint.g, paint.b) * 1.35) * smoothstep(0.14, 0.03, abs(paint.g - paint.r * 0.42)) : 0.0;
            coated = max(coated, board ? smoothstep(0.42, 0.6, paint.r) + smoothstep(0.32, 0.18, paint.g / max(paint.r, 0.01)) : 0.0);
            coated = clamp(coated, 0.0, 1.0);
            vec3 bare = vec3(0.3, 0.145, 0.065);
            float loss = smoothstep(-0.05, 0.1, wear * 0.62 + worn * 0.55 + 0.2 * foot - 0.2 - mix(coat.tone.a, 1.0 - rise, 0.35) * 0.75) * coated;
            float grain = mix(mix(0.72, 1.32, skin.tone.r) , mix(0.35, 1.75, skin.tone.r), max(1.0 - coated, loss));
            paint = mix(paint, bare * (0.8 + 0.5 * piece), loss);
            paint *= grain * (0.84 + 0.32 * fract(piece * 7.0)) * mix(vec3(0.93, 1.0, 1.08), vec3(1.07, 0.99, 0.88), clamp(0.5 + warm * 1.6 + fract(piece * 13.0) - 0.5, 0.0, 1.0));
            // Years of sun turn it to silver, from the top.
            float silver = clamp(wear * 0.75 + 0.3 * smoothstep(0.3, 0.9, facing.y), 0.0, 1.0) * around.z * smoothstep(0.25, 0.8, broad.r + 0.3 * rise) * max(1.0 - coated, loss);
            paint = mix(paint, vec3(0.4, 0.31, 0.22) * grain, silver * 0.6);
            paint = mix(paint, paint * 1.45 + vec3(0.05, 0.032, 0.016), worn * 0.6 * smoothstep(0.2, 0.7, rise));
            rough = 0.84;
          } else if (kind == 3) { // glass: a pane without light of its own is clear, and lets one see what is behind
            float dirt = smoothstep(0.35, 0.75, broad.r * 0.6 + 0.4 * runs + 0.3 * wear) * (0.25 + wear);
            rough = mix(0.09, 0.6, dirt);
            paint = mix(paint, uSand * 0.5, 0.5 * dirt);
            if (vTraits.y < 0.04) clear = 1.0 - 0.75 * dirt;
          } else if (kind == 5) { // cloth
            paint *= mix(1.0, value, 0.9) * mix(vec3(1.0), drift, 0.5) * (0.85 + 0.3 * broad.g);
            float faded = wear * (0.25 + 0.4 * around.z) * (0.5 + broad.r);
            paint = mix(paint, mix(vec3(dot(paint, vec3(0.33))), paint, 0.55) * vec3(1.22, 1.12, 0.98) + 0.02, faded);
            paint = mix(paint, paint * vec3(0.55, 0.45, 0.42), smoothstep(0.55, 0.8, runs) * wear * 0.4);
            hollow = mix(1.0, hollow, 0.6);
            through = 0.55;
          } else if (kind == 9 || kind == 10) { // courses of brick; flagstones
            float body = kind == 9 ? smoothstep(0.25, 0.6, skin.tone.a) : smoothstep(0.05, 0.22, skin.tone.a), own = kind == 9 ? 0.5 : skin.tone.a;
            vec3 stoneTone = paint * mix(1.0, value, kind == 9 ? 1.0 : 1.3) * mix(vec3(0.9, 0.98, 1.13), vec3(1.1, 0.99, 0.84), clamp(0.5 + warm * 1.35 + (broad.r - 0.5) * 0.6, 0.0, 1.0)) * (0.86 + 0.28 * broad.g);
            stoneTone = mix(stoneTone, stoneTone * 1.28 + vec3(0.035, 0.026, 0.016), clamp(worn * 1.1, 0.0, 1.0));
            // What fills the joints: sand of the street, and a little green where there is water.
            float filled = smoothstep(0.62, 0.38, broad.r * 0.6 + coat.tone.a * 0.4) * (0.12 + 0.88 * uSandy);
            vec3 joint = kind == 9 ? mix(vec3(0.5, 0.33, 0.21), paint, 0.2) * value : mix(paint * vec3(0.2, 0.17, 0.17), uSand * 0.62, filled);
            joint = mix(joint, vec3(0.13, 0.17, 0.04) * (0.6 + coat.tone.a), smoothstep(0.55, 0.75, coat.tone.a * 0.6 + broad.b * 0.4) * clamp(uMoss * (kind == 9 ? 0.8 : 2.0), 0.0, 1.0) * uLife);
            paint = mix(joint, stoneTone, body);
            hollow = mix(hollow, 1.0, 0.25);
            paint *= 1.0 - 0.35 * crack * wear;
            if (kind == 10) { rough = 0.82 - 0.14 * ridge; lean *= mix(1.0, 0.6, filled * (1.0 - body)); }
          } else if (kind == 13) { // cliffs
            // Farther than the drawing goes, the same one at the size of a cliff: only a town that asks for its own air has such a horizon.
            float horizon = step(0.001, uAiry) * smoothstep(48.0, 90.0, away);
            if (horizon > 0.0) {
              if (close <= 0.0) spread(vOwn, flatWay, vec3(0.0, 1.0, 0.0));
              Skin wall = skinAt(ROCK, vec2(120.0, 62.0), vec2(0.13, 0.41));
              value = mix(value, 1.0 + (wall.tone.r * 2.0 - 1.0) * 1.9, horizon); warm = mix(warm, (wall.tone.g - 0.5) * 1.2, horizon);
              hollow = mix(hollow, mix(0.45, 1.0, smoothstep(0.12, 0.5, wall.curve)), horizon);
              lean += wall.push * 1.4 * horizon;
            }
            paint *= mix(1.0, value, 1.05) * mix(vec3(0.88, 0.94, 1.1), vec3(1.1, 1.0, 0.86), clamp(0.5 + warm * 1.8 + (broad.r - 0.5) * 0.8, 0.0, 1.0));
            float bed = texture2D(uNoise, vec2(0.37, vOwn.y * 0.021 + broad.r * 0.03)).r;
            paint *= mix(vec3(0.8, 0.72, 0.7), vec3(1.16, 1.12, 1.05), smoothstep(0.35, 0.65, bed));
            paint = mix(paint, paint * 1.3 + 0.03, worn * 0.7);
          } else { // stone, terracotta, sand, and all that is small and smooth
            float much = kind == 7 ? 0.5 : kind == 14 ? 0.8 : 1.0;
            if (kind == 4 && value < 1.0) value = mix(1.0, value, 0.6);
            paint *= mix(1.0, value, much) * mix(vec3(1.0), drift, kind == 4 ? 0.6 : much) * mix(1.0, 0.86 + 0.28 * broad.g, much);
            if (kind == 4 || kind == 12) {
              paint *= 0.88 + 0.24 * fract(piece * 7.0);
              paint = mix(paint, paint * vec3(0.7, 0.6, 0.56), smoothstep(0.55, 0.85, coat.tone.r) * (0.06 + 0.3 * wear) * mix(0.4, 1.0, around.z));
              float share = (0.05 + 0.6 * wear) * edge * edge, left = coat.tone.a - share + 0.05 * (1.0 - edge), over = smoothstep(0.0, 0.03, left);
              paint = mix(mix(paint * 1.35, kind == 4 ? vec3(0.8, 0.62, 0.42) : vec3(0.62, 0.3, 0.17), 0.45) * value, paint, over);
              lean += coat.push * 0.35 * over * (1.0 - smoothstep(0.0, 0.08, left)) * close;
              paint = mix(paint, paint * 1.3 + 0.03, worn * 0.5 * over);
              paint *= 1.0 - 0.4 * crack * wear;
            }
          }

          if (kind != 3) {
            // Tears of rain under a sill and a coping.
            float drip = smoothstep(0.42, 0.75, runs) * eaves * (0.25 + 0.75 * wear);
            paint *= mix(vec3(1.0), vec3(0.6, 0.47, 0.38), drip * 0.7);
            // The street climbs the walls: dust, then moss where it is damp.
            float splash = foot * smoothstep(0.75, 0.25, broad.g * 0.35 + coat.tone.r * 0.4 + 0.25 * (1.0 - foot));
            paint = mix(paint, mix(uSand * vec3(0.78, 0.62, 0.5), paint * vec3(0.72, 0.6, 0.52), 0.45), splash * (0.3 + 0.5 * max(wear, uSandy)));
            float green = uMoss * uLife * (foot * 0.8 + deep * 0.7 + 0.25 * eaves) * smoothstep(0.35, 0.7, coat.tone.a * 0.6 + broad.b * 0.5);
            if (kind != 1 && kind != 5) paint = mix(paint, vec3(0.16, 0.19, 0.05) * value, clamp(green, 0.0, 0.8));
            // Dirt stays in the hollows, and the wind leaves its sand on top.
            paint = mix(paint, paint * vec3(0.55, 0.42, 0.36), deep * (0.35 + 0.35 * wear));
            float lying = smoothstep(0.55, 0.95, facing.y) * smoothstep(0.78 - 0.7 * uSandy, 1.06 - 0.6 * uSandy, broad.r * 0.55 + (1.0 - rise) * 0.4 + 0.35 * around.y + 0.2 * deep) * (kind == 7 || kind == 5 ? 0.4 : kind == 14 ? 0.0 : 0.92);
            paint = mix(paint, uSand * (0.8 + 0.3 * value * 0.5), lying);
            rough = mix(rough, 1.0, lying);
            metal *= 1.0 - lying;
            lean *= 1.0 - 0.7 * lying;
          }
        }
        // The glass of a lamp nobody has lit: dust over grey green.
        if (kind == 6 && paint.g > paint.r * 0.3) paint = mix(vec3(0.21, 0.23, 0.17) * (0.7 + 0.6 * broad.g), paint, smoothstep(0.24, 0.6, uPower));
        diffuseColor.rgb = paint;
        if (clear > 0.0) diffuseColor.a = 1.0 - clear * (0.8 - 0.7 * pow(1.0 - abs(dot(normalize(cameraPosition - vPlace), facing)), 3.0));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Under a light that grazes it, or in the shade, the hand of the mason must not turn into scratches.
        #if NUM_DIR_LIGHTS > 0
        if (kind == 0) lean *= mix(0.42, 1.0, smoothstep(0.08, 0.6, dot(facing, inverseTransformDirection(directionalLights[0].direction, viewMatrix))));
        #endif
        vec3 bumped = kind == 8 ? facing : normalize(facing + turned * lean * (1.0 - 0.6 * MOONISH));
        normal = normalize((viewMatrix * vec4(bumped, 0.0)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float corner = 1.0 - 0.55 * smoothstep(0.34, 0.85, around.x) - 0.5 * smoothstep(0.22, 0.7, around.y);
        float small = vCavity * mix(0.3, 1.0, vCavity) * hollow, open = kind == 8 ? mix(0.6, 1.0, around.z) : mix(0.16, 1.0, around.z) * max(0.25, corner);
        // Deep in a hollow the light has bounced on the wall itself: darker, and warmer.
        reflectedLight.indirectDiffuse *= open * mix(vec3(0.34, 0.24, 0.19), vec3(1.0), small);
        reflectedLight.directDiffuse *= mix(0.55, 1.0, smoothstep(0.0, 0.7, vCavity)) * mix(0.7, 1.0, hollow);
        reflectedLight.directSpecular *= small;
        reflectedLight.indirectSpecular *= around.z * around.z * small;
        if (kind == 0) { reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.15; }
        // Water keeps its own colour under a warm shade.
        vec3 airy = irradiance;
        #if defined(USE_ENVMAP) && defined(STANDARD)
        if (kind == 8) {
          airy = dot(irradiance + iblIrradiance, vec3(0.3, 0.5, 0.2)) * vec3(0.62, 1.02, 1.1);
          reflectedLight.indirectDiffuse = diffuseColor.rgb * RECIPROCAL_PI * airy * 0.62 * open;
          reflectedLight.indirectSpecular *= 0.3;
          #if NUM_DIR_LIGHTS > 0
          // Under a high sun it stays deep: a canal, not a swimming pool.
          float high = smoothstep(0.6, 0.98, dot(directionalLights[0].direction, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
          reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(0.72, 0.52, 0.58), high); reflectedLight.indirectDiffuse *= 1.0 - 0.3 * high;
          #endif
        }
        #endif
        if (metal > 0.0 || kind == 3 || kind == 8) { // the sky, in what shines
          vec3 seenFrom = normalize(vPlace - cameraPosition), mirrored = reflect(seenFrom, bumped);
          float glancing = pow(1.0 - clamp(dot(-seenFrom, bumped), 0.0, 1.0), 4.0), much = metal > 0.0 ? metal * 0.45 : 0.16 + 0.84 * glancing;
          vec3 sky = kind == 8 ? vec3(0.0) : mix(uSand * 0.55, vec3(0.42, 0.66, 0.9), smoothstep(-0.08, 0.22, mirrored.y + 0.05 * broad.r));
          reflectedLight.indirectSpecular += airy * RECIPROCAL_PI * sky * much * (1.0 - 0.7 * rough) * around.z * 1.6;
          #if defined(USE_ENVMAP) && defined(STANDARD)
          // Seen from low down it is a mirror: of the houses over it, then of the sky. By night their windows run down in it.
          if (kind == 8 && vTint.a <= 0.95) {
            float house = smoothstep(0.62, 0.3, mirrored.y) * 0.72, lit = 0.0, dark = smoothstep(0.24, 0.6, uPower) * uBaked;
            // The lamps themselves, met along the mirrored ray, broken by the ripples.
            if (dark > 0.0) for (float far = 1.5; far < 14.0; far *= 2.1) lit = max(lit, volumeAt(vPlace + mirrored * far, vec3(0.0)).w);
            lit = smoothstep(0.16, 0.8, lit);
            #ifdef TONE_MAPPING
            moonlight *= 1.0 - lit; // gold on blue would be sand: it takes its place
            #endif
            diffuseColor.rgb *= 1.0 - 0.85 * lit; reflectedLight.indirectDiffuse *= 1.0 - 0.85 * lit; reflectedLight.directDiffuse *= 1.0 - 0.85 * lit;
            vec3 wall = uSand * vec3(0.85, 0.62, 0.5) * dot(radiance, vec3(0.3, 0.5, 0.2)) * (1.0 - 0.8 * dark) + ${LAMP} * 2.2 * lit * dark; // a river far from any house has no window to show
            reflectedLight.indirectSpecular += mix(radiance * vec3(0.45, 0.72, 0.85) * mix(1.0, 0.22, MOONISH), wall, house) * (0.03 + 0.55 * glancing) * (0.35 + 0.65 * around.z) * mix(0.45, 1.0, uBaked);
          }
          #endif
        }
        #if NUM_DIR_LIGHTS > 0
        if (through > 0.0) { // the sun goes through a cloth
          float behind = max(0.0, -dot(normal, directionalLights[0].direction));
          reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * behind * through * around.z * vCloud;
        }
        #endif
        // What the sunlit street sends back: under the arches, and on the foot of the walls.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uSand * 0.16 * (1.0 - around.z) * smoothstep(0.4, -0.8, facing.y) * vCloud * (1.0 - uPower);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.4 * uPower * ${FALL} * mix(0.5, 1.0, small) * (kind == 8 ? 0.3 : 1.0);
        ${MOONLIT}
        ${LIT}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lampGlow = vTraits.y * (kind == 3 ? max(0.0, uPower - 0.22) * 1.28 : uPower);
        if (kind == 16) totalEmissiveRadiance += flare;
        // Behind a pane by night: never so bright that the amber goes white. A flame is seen by day too.
        else if (kind == 3) totalEmissiveRadiance += vec3(1.0, 0.36, 0.07) * lampGlow * (0.3 + 1.1 * broad.g * broad.g) * 0.75;
        // A fire burns at any hour; the glass of a lamp only wakes with the evening: nearly white at heart, orange towards its frame.
        else if (diffuseColor.g < diffuseColor.r * 0.3) totalEmissiveRadiance += (${LAMP} * 1.1 + diffuseColor.rgb * 0.6) * vTraits.y * smoothstep(0.0, 0.2, uPower);
        else {
          float heart = smoothstep(0.45, 1.0, abs(dot(normalize(cameraPosition - vPlace), facing)));
          vec3 glass = mix(vec3(0.6, 0.17, 0.03), vec3(1.7, 1.12, 0.5), heart);
          if (uDusk > 0.0) { // a town of oil lamps: amber, and more so from afar, where a whole lamp is three pixels
            vec3 amber = mix(vec3(0.95, 0.24, 0.02), mix(vec3(1.35, 0.6, 0.1), vec3(1.0, 0.34, 0.035), smoothstep(8.0, 45.0, away)), heart);
            #ifdef TONE_MAPPING
            amber /= max(1.0, toneMappingExposure);
            #endif
            glass = mix(glass, amber, uDusk);
            diffuseColor.rgb *= 1.0 - 0.9 * uDusk * smoothstep(0.24, 0.6, uPower) * step(0.05, vTraits.y); // its own light would whiten it
          }
          totalEmissiveRadiance += glass * vTraits.y * smoothstep(0.24, 0.6, uPower);
        }
        #ifdef TONE_MAPPING
        if (lampGlow > 0.05) moonlight = 0.0;
        #endif`)
      .replace('#include <opaque_fragment>', AIRY), 'vCloud');
  };
  material.alphaToCoverage = true; // clear panes, without sorting anything
  material.customProgramCacheKey = () => 'jpl-wall-4';
  return material;
}

let shadowOfWalls: THREE.MeshDepthMaterial | null = null;
/** The shadow of what `wallMaterial` paints: the sun goes through clear glass, and through fire. */
export function wallShadow(): THREE.MeshDepthMaterial {
  if (shadowOfWalls) return shadowOfWalls;
  const material = shadowOfWalls = new THREE.MeshDepthMaterial();
  material.onBeforeCompile = (shader) => { shader.vertexShader = `attribute vec4 traits;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n int kind = int(traits.x * 16.0 + 0.5);\n if (kind == 16 || (kind == 3 && traits.y < 0.04)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); };
  material.customProgramCacheKey = () => 'jpl-wall-shadow-2';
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
    shader.vertexShader = move(`attribute vec4 tint;\nattribute vec4 traits;\nattribute vec4 root;\nuniform float uGrow, uClock;\nuniform vec3 uSpring;\nuniform vec4 uFlow;\n${VARYINGS}\nvarying float vAlong;\nvarying vec3 vStem;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`).replace('#include <project_vertex>', `#include <project_vertex>
      vTint = tint;
      vTraits = traits;
      vStem = position - root.xyz;
      vAlong = length(vStem);
      vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vFacing = normalize(mat3(modelMatrix) * objectNormal);
      vCloud = cloudShade(vPlace.xz);`);
    shader.fragmentShader = dimSun(`${VARYINGS}\nvarying float vAlong;\nvarying vec3 vStem;\nuniform float uLife;\n${VOLUME_GLSL}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `
        vec3 leaf = pow(vTint.rgb, vec3(2.2)) * (0.78 + 0.44 * vTraits.w);
        float own = fract(vTraits.w * 7.0), across = vTraits.z, span = fwidth(across), detail = 1.0 - smoothstep(18.0, 34.0, length(vViewPosition));
        // Some green goes to yellow, some to blue; what is red or pink keeps its colour.
        float isGreen = smoothstep(0.0, 0.06, leaf.g - max(leaf.r * 0.8, leaf.b));
        leaf *= mix(vec3(1.0), mix(vec3(0.6, 0.84, 1.05), vec3(1.0, 0.92, 0.72), own), isGreen);
        if (span > 0.0) { // a leaf: \`across\` is 0 on its middle, 1 on its margins
          float rib = 1.0 - smoothstep(0.04, 0.1 + span, across), slant = vAlong * 46.0 - across * 2.6, vein = smoothstep(0.75, 1.0, sin(slant * 3.0)) * smoothstep(1.0, 0.7, across);
          leaf *= mix(0.72, 1.12, smoothstep(0.0, 0.35, vAlong)) * (1.0 + 0.2 * smoothstep(0.6, 1.0, across));
          leaf = mix(leaf, leaf * 1.3 + vec3(0.025, 0.03, 0.006), max(rib * 0.8, vein * 0.4) * detail);
          leaf *= 1.0 - 0.12 * detail * smoothstep(0.2, 0.9, sin(slant * 3.0 + 1.3)) ;
          // An old leaf dries by its margin.
          leaf = mix(leaf, vec3(0.42, 0.25, 0.08), step(0.82, own) * smoothstep(0.72, 1.0, across) * 0.7 * isGreen);
        } else { // a cactus has ribs; a fruit is too small to show them
          leaf *= mix(0.72, 1.14, smoothstep(-0.7, 0.8, vFacing.y));
          float ribs = cos(atan(vStem.x, vStem.z) * 9.0);
          leaf *= mix(1.0, 0.86 + 0.3 * smoothstep(-0.9, 0.6, ribs), isGreen * detail);
        }
        float grey = dot(leaf, vec3(0.35, 0.5, 0.15));
        leaf = mix(vec3(0.5, 0.34, 0.17) * (0.35 + 1.6 * grey), leaf, clamp(uLife * 1.5 - vTraits.w * 0.5, 0.0, 1.0));
        diffuseColor.rgb = leaf;
        vec4 around = volumeAt(vPlace, vec3(0.0, 0.3, 0.0));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= mix(0.22, 1.0, around.z) * mix(0.75, 1.1, clamp(vFacing.y * 0.5 + 0.5, 0.0, 1.0));
        #if NUM_DIR_LIGHTS > 0
        { // The sun goes through a leaf, and comes out yellow.
          float behind = max(0.0, 0.15 - dot(normal, directionalLights[0].direction));
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.0, 0.4) * directionalLights[0].color * RECIPROCAL_PI * behind * (span > 0.0 ? 0.75 : 0.12) * smoothstep(0.35, 0.95, around.z) * vCloud * uLife;
        }
        #endif
        reflectedLight.indirectDiffuse += diffuseColor.rgb * ${LAMP} * around.w * 3.0 * uPower * ${FALL};
        ${MOONLIT}
        ${LIT}`).replace('#include <opaque_fragment>', AIRY), 'vCloud');
  };
  material.customProgramCacheKey = () => 'jpl-plant-2';
  return material;
}
