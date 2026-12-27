import * as THREE from 'three';
import { bake } from './bake';
import { render } from './benchmark';
import { BREEZE } from './wind';

/**
 * Fair-weather clouds: heaps with a flat base that drift with the wind, and their shadows on the ground. One field of
 * density, drawn once on the graphics card: the sky reads it to draw the clouds, the ground to know which of them
 * hides its sun, and the game to know whether the truck is in the shade. A cloud and its shadow are the same thing.
 */

const TILE = 9000; // m, the field repeats after this
const SIZE = 512;
const BASE = 1400; // m above the eye
const THICK = 400; // m from the base to the top, unless the desert has its own kind of clouds
const LAYERS = 4; // slices between the two: the base hides the top from below, the top shows from the side
const DOME = 60000; // m, radius of the round sky they lie on: at the horizon they are 13 km away, not at infinity
const SPEED = 9; // m/s
const TAPER = 0.04; // how much each slice is narrower than the one below
const LOWEST = 0.12; // sine of the elevation of the sun under which the shadows stop running away
const BLURS = 6; // levels of blur of the field the sky may read
const LUMPS = 0.1; // how much the small heaps dent the outline of the large ones
const SIDE = 0.011; // tiles: how far apart the two densities that tell which side of a heap faces the sun
const SLOPE = 1.1; // what the difference of density across that distance is multiplied by, to fit in a byte

const summit = (thick: number): number => 2 * DOME * (BASE + thick) + (BASE + thick) ** 2;

export const CLOUDS = {
  uCloudMap: { value: null as THREE.Texture | null },
  /** x: density above which there is a cloud, y: how soft its edge is, z: share of the sun a cloud takes from the ground, w: 1 = there are clouds. */
  uCumulus: { value: new THREE.Vector4(2, 0.09, 0, 0) },
  /** Where the eye is in the field, in tiles. */
  uCloudEye: { value: new THREE.Vector2() },
  /** From a point of the ground to the cloud that stands between it and the sun, in tiles. */
  uCloudCast: { value: new THREE.Vector2() },
  /** Overhead ice clouds, in their own repeating map. */
  uCirrusDrift: { value: new THREE.Vector2() },
  /** Per level of blur: density above which there is a cloud, and share of the contrast the blur has left. */
  uCloudLevels: { value: Array.from({ length: BLURS }, () => new THREE.Vector2(2, 1)) },
  /** What the distance to the tops of the clouds is made of: see `CUMULUS_GLSL`. */
  uCloudTop: { value: summit(THICK) },
  uCloudLit: { value: new THREE.Color(1, 1, 1) },
  uCloudDark: { value: new THREE.Color(0.5, 0.55, 0.65) },
};

/** For the ground and what stands on it: share of the sun the clouds leave at a point (world x and z). */
export const CLOUD_SHADE_GLSL = `
  uniform sampler2D uCloudMap;
  uniform vec4 uCumulus;
  uniform vec2 uCloudCast;
  float cloudShade(vec2 at) {
    float left = 1.0;
    if (uCumulus.z > 0.0) left -= uCumulus.z * smoothstep(uCumulus.x - 0.02, uCumulus.x + 0.1, textureLod(uCloudMap, at / ${TILE.toFixed(1)} + uCloudCast, 0.0).r);
    return left;
  }`;

/** For the sky: `cumulus(d)` gives their colour and how much of the sky they hide along a direction. Needs `uSun`, `uGlow`, `uLow` and `horizon`. */
export const CUMULUS_GLSL = `
  uniform sampler2D uCloudMap;
  uniform vec4 uCumulus;
  uniform vec2 uCloudEye;
  uniform vec2 uCloudLevels[${BLURS}];
  uniform vec3 uCloudLit, uCloudDark;
  uniform float uCloudTop;
  vec4 cumulus(vec3 d) {
    vec4 seen = vec4(0.0);
    if (uCumulus.w > 0.0 && d.y > 0.004) {
      const float r = ${DOME.toFixed(1)};
      vec2 toSun = normalize(uSun.xz + 0.0001);
      if (uStarlight > 0.0 && uSun.y < -0.07) toSun = -toSun;
      float facing = 0.0, under = r * r * d.y * d.y;
      vec2 base = d.xz * ((sqrt(under + ${(2 * DOME * BASE + BASE * BASE).toFixed(1)}) - r * d.y) / ${TILE.toFixed(1)});
      vec2 top = d.xz * ((sqrt(under + uCloudTop) - r * d.y) / ${TILE.toFixed(1)});
      // Seen from the side, a slice is far aside of the one below: each is blurred by as much, and they melt into one flank
      // instead of showing as a pile of plates. Right above, nothing is blurred.
      float blur = clamp(log2(max(1.0, length(top - base) * ${(SIZE / (LAYERS - 1)).toFixed(1)})), 0.0, ${(BLURS - 1).toFixed(1)});
      // A blurred field has lower heaps: the same share of the sky stays covered, whatever the blur.
      int below = int(blur);
      vec2 level = mix(uCloudLevels[below], uCloudLevels[min(below + 1, ${BLURS - 1})], blur - float(below));
      // Small heaps on the large ones. The same for every slice of this point of the sky: they add no step.
      float lumps = ${LUMPS.toFixed(2)} * (textureLod(uCloudMap, (uCloudEye + base) * 4.0 + 0.37, max(0.0, -1.06 - 2.0 * log2(d.y))).r - 0.5);
      float thick = 0.0;
      for (int k = ${LAYERS - 1}; k >= 0; k--) {
        float height = float(k) / ${(LAYERS - 1).toFixed(1)};
        vec2 p = uCloudEye + mix(base, top, height);
        vec3 read = textureLod(uCloudMap, p, blur).rgb;
        float n = read.r, edge = level.x + ${TAPER.toFixed(3)} * level.y * float(k), soft = uCumulus.y * level.y;
        // The side that faces the sun is where the cloud gets thinner toward it: the map holds its slope too.
        if (k == 0) facing = clamp(-dot(read.gb - 0.5, toSun) * ${(7 / SLOPE).toFixed(3)} / level.y, -1.0, 1.0);
        n += lumps;
        float a = smoothstep(edge, edge + soft, n);
        // Thick in the middle, seen from below: the heart of the base is the darkest.
        float heart = smoothstep(edge, edge + 0.16 * level.y, n);
        vec3 c = mix(uCloudDark, uCloudLit, clamp(0.3 + 0.7 * height - 0.42 * heart * (1.0 - height), 0.0, 1.0));
        // Inside the cloud a slice melts into the one behind it; its outline stays sharp.
        if (k == ${LAYERS - 1}) seen.rgb = c;
        else seen.rgb = mix(seen.rgb, c, smoothstep(edge - soft, edge + 2.5 * soft, n));
        seen.a += a * (1.0 - seen.a);
        thick = max(thick, heart);
      }
      seen.rgb = mix(seen.rgb, facing > 0.0 ? uCloudLit : uCloudDark, 0.45 * abs(facing));
      // Between the eye and the sun, a cloud is dark at heart and its thin edges burn.
      float away = length(d - uSun);
      seen.rgb = mix(seen.rgb, uCloudDark * 0.85, 0.55 * thick * exp(-away * 2.5));
      seen.rgb += uGlow * mix(0.8, 0.45, uLow) * exp(-away * 5.0) * (1.0 - thick);
      // A silver lining follows the moon around the upper edge, never through an opaque bank.
      if (uStarlight > 0.0) {
        float toward = max(0.0, -dot(d, uSun));
        seen.rgb += uStarlight * vec3(0.065, 0.105, 0.19) * pow(toward, 14.0) * (1.0 - thick);
      }
      // Far away they take the colour of the air, and melt into the horizon.
      float low = 1.0 - smoothstep(0.0, 0.3, d.y);
      seen.rgb = mix(seen.rgb, horizon(d), 0.6 * low * low);
      seen.a *= smoothstep(0.004, 0.05, d.y);
    }
    return seen;
  }`;

let field: Uint8Array | null = null;
const SHARES = 256;
/** Per level of blur: density above which a given share of the sky is covered (index = share in 1/256). */
const edges = Array.from({ length: BLURS }, () => new Float32Array(SHARES + 1).fill(2));
/** Per level of blur: share of the contrast of the sharp field that is left. */
const contrast = new Float32Array(BLURS).fill(1);

/** Reads a field of densities (0..1): what covers each share of it, and how much it varies. Returns the same, half as fine. */
function measure(values: Float32Array, size: number, level: number): Float32Array {
  const BINS = 1024, counts = new Uint32Array(BINS + 1);
  let sum = 0, squares = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    counts[Math.min(BINS, Math.floor(v * BINS))]++;
    sum += v;
    squares += v * v;
  }
  // From the densest down: how dense a point must be to belong to the `share` most covered of the sky.
  for (let bin = BINS, above = 0, share = 0; bin >= 0; bin--) {
    above += counts[bin];
    while (share <= SHARES && share / SHARES <= above / values.length) edges[level][share++] = bin / BINS;
  }
  const mean = sum / values.length;
  contrast[level] = Math.sqrt(Math.max(0, squares / values.length - mean * mean));
  // The next level, as the graphics card makes it: each point the mean of four.
  const half = size >> 1, next = new Float32Array(half * half);
  for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) {
    const at = 2 * y * size + 2 * x;
    next[y * half + x] = 0.25 * (values[at] + values[at + 1] + values[at + size] + values[at + size + 1]);
  }
  return next;
}

/** Draws the field. Once, while loading. */
export function makeClouds(renderer: THREE.WebGLRenderer): void {
  if (CLOUDS.uCloudMap.value) return;
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  CLOUDS.uCloudMap.value = bake(renderer, SIZE, `
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    // Whole numbers of cells in the tile: no seam.
    float value(vec2 p, float cells) {
      p *= cells;
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      vec2 a = mod(i, cells), b = mod(i + 1.0, cells);
      return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
    }
    // Distance to the nearest of the points scattered one per cell: round heaps that press against each other.
    float heaps(vec2 p, float cells) {
      p *= cells;
      vec2 i = floor(p), f = fract(p);
      float nearest = 4.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(x, y), c = mod(i + o, cells), r = o + 0.15 + 0.7 * vec2(hash(c + 7.3), hash(c + 51.9)) - f;
        nearest = min(nearest, dot(r, r));
      }
      // Round on top, not pointed.
      return 1.0 - min(1.0, 2.2 * nearest);
    }
    float dense(vec2 p) {
      // Fields of clouds with clear sky between. Inside, heaps of three sizes: fewer clouds means whole heaps gone, not all of them smaller.
      float gathered = smoothstep(0.3, 0.7, 0.62 * value(p, 4.0) + 0.38 * value(p + 0.37, 9.0));
      return 0.42 * gathered + 0.58 * (0.58 * heaps(p, 7.0) + 0.28 * heaps(p + 0.13, 17.0) + 0.14 * heaps(p + 0.71, 41.0));
    }
    void main() {
      // Red: the density. Green and blue: how much it rises toward x and toward z, across the width of a flank.
      const float e = ${(SIDE / 2).toFixed(5)};
      vec2 slope = vec2(dense(UV + vec2(e, 0.0)) - dense(UV - vec2(e, 0.0)), dense(UV + vec2(0.0, e)) - dense(UV - vec2(0.0, e)));
      gl_FragColor = vec4(dense(UV), 0.5 + ${SLOPE.toFixed(2)} * slope, 1.0);
    }`, THREE.RGBAFormat, true, pixels);
  field = new Uint8Array(SIZE * SIZE);
  let values: Float32Array = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < field.length; i++) values[i] = (field[i] = pixels[i * 4]) / 255;
  for (let level = 0, size = SIZE; level < BLURS; level++, size >>= 1) values = measure(values, size, level);
  for (let level = BLURS - 1; level >= 0; level--) contrast[level] /= contrast[0] || 1;
}

/** The same as `cloudShade` in the shaders, for what the game itself needs to know. */
export function cloudShade(x: number, z: number): number {
  const { x: edge, z: strength } = CLOUDS.uCumulus.value, cast = CLOUDS.uCloudCast.value;
  if (!field || strength <= 0) return 1;
  const u = (x / TILE + cast.x) * SIZE - 0.5, v = (z / TILE + cast.y) * SIZE - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const at = (i: number, j: number) => field![(((j % SIZE) + SIZE) % SIZE) * SIZE + (((i % SIZE) + SIZE) % SIZE)] / 255;
  const n = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  return 1 - strength * THREE.MathUtils.smoothstep(n, edge - 0.02, edge + 0.1);
}

const drift = new THREE.Vector2();
/**
 * Once per image. `cover`: share of the sky under clouds, 0..1. `shade`: share of the sun they take from the ground.
 * `sun`: unit vector toward it. `thick`: m from their base to their top.
 */
export function moveClouds(dt: number, eye: { x: number; z: number }, sun: { x: number; y: number; z: number }, cover: number, shade: number, thick = THICK): void {
  CLOUDS.uCloudTop.value = summit(thick);
  const wind = BREEZE.uFlow.value, run = dt * SPEED * Math.min(wind.z, 2.4), ice = CLOUDS.uCirrusDrift.value;
  drift.x = (drift.x + run * wind.x) % TILE;
  drift.y = (drift.y + run * wind.y) % TILE;
  ice.x = (ice.x + run * wind.x / 1800) % 20;
  ice.y = (ice.y + run * wind.y / 1800) % 20;
  const { uCumulus, uCloudEye, uCloudCast, uCloudLevels } = CLOUDS, on = cover > 0.004 && !!field, share = Math.round(THREE.MathUtils.clamp(cover, 0, 1) * SHARES);
  uCumulus.value.set(on ? edges[0][share] : 2, 0.09, on && render.cloudShade ? shade : 0, on && render.cumulus ? 1 : 0);
  for (let level = 0; level < BLURS; level++) uCloudLevels.value[level].set(on ? edges[level][share] : 2, contrast[level]);
  uCloudEye.value.set((eye.x - drift.x) / TILE, (eye.z - drift.y) / TILE);
  // Under a low sun the shadows would run kilometres away: they stop there, and fade with the light.
  const reach = BASE / Math.max(sun.y, LOWEST);
  uCloudCast.value.set((sun.x * reach - drift.x) / TILE, (sun.z * reach - drift.y) / TILE);
}
