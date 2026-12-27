import * as THREE from 'three';
import { render } from './benchmark';
import { BIOMES } from './biomes';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import type { Weather } from './events/weather';
import { SUN_HOUR, SUNLIT_GLSL } from './ground';
import { random } from './noise';
import { linkSky, SKY } from './sky';
import { BEND_SCALE, LEVEL_BEND, MASK_STRIDE } from './surface-masks';
import { id, LEVELS, type Sheet } from './survey';
import { newProbe, type Terrain } from './terrain';
import { BREEZE, BREEZE_GLSL } from './wind';
import { CELLS, CHUNK, SIDE } from './worldgen';

/**
 * A moving window of 64 m squares. Each gives at most one source, at a real lip of sand, or low over
 * the floor of a basin. The field crosses the window, while the sources themselves stay in the world.
 * The worker has already done the expensive part: both topography and surface are on the same sheet.
 */
const STEP = CHUNK / 2, RADIUS = 6, SPAN = 2 * RADIUS + 1, COUNT = SPAN * SPAN;
const CHECKS = 13; // a full sweep in 13 frames, also when standing still and finer ground comes in
const FIELDS = 8;
const LITTER = 24; // extra strips in the same draw, up to five dry leaves or stems per nearby whirl
const CREST = LEVEL_BEND + Math.round(0.17 * BEND_SCALE);
const MIST = [0.52, 0.39, 0.62, 0.28, 0.85, 0.46]; // windblown dust or mist over flats, in biome order
const wrap = (n: number) => ((n % SPAN) + SPAN) % SPAN;

/** Best exposed lip in one square. Skip banks of roads, salt, stone, basalt and gravel. */
export function bestLip(sheet: Sheet, i: number, j: number): number {
  const { level, surface, routes, masks, heights } = sheet;
  if (!masks.length || sheet.most - sheet.least < 3) return -1;
  const width = STEP / LEVELS[level].cell, left = i * width - sheet.i * CELLS, top = j * width - sheet.j * CELLS;
  const stride = level === 0 ? 2 : 1;
  let best = -1, score = 0;
  for (let v = top + 1; v < top + width; v += stride) for (let u = left + 1; u < left + width; u += stride) {
    const k = v * SIDE + u, mask = masks[k * MASK_STRIDE];
    if (mask < CREST || surface[k * 4] > 45 || surface[k * 4 + 1] > 35 || surface[k * 4 + 2] > 95) continue;
    if (routes.length && (routes[k * 4] > 0.01 || Math.abs(routes[k * 4 + 3]) > 0.01)) continue;
    // At least one fall on each side along one of the two axes. A terrace halfway up a slope is a poor source.
    const d = Math.min(12 / LEVELS[level].cell, u, v, CELLS - u, CELLS - v), y = heights[k * 2];
    const below = Math.min(Math.max(heights[(k - d) * 2], heights[(k + d) * 2]),
      Math.max(heights[(k - d * SIDE) * 2], heights[(k + d * SIDE) * 2]));
    const lift = (y - below) * (mask - LEVEL_BEND);
    if (lift > score && y - below > 0.5) { score = lift; best = k; }
  }
  return best;
}

export class Plumes {
  private readonly ground = newProbe();
  private readonly held = new Float64Array(COUNT).fill(NaN);
  private readonly levels = new Uint8Array(COUNT);
  private readonly data = new Float32Array((COUNT + LITTER) * FIELDS);
  private readonly buffer = new THREE.InstancedInterleavedBuffer(this.data, FIELDS, 1).setUsage(THREE.DynamicDrawUsage);
  private readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly air = { value: new THREE.Vector4() };
  private readonly whirl = { value: 0 };
  private centre = NaN;
  private cursor = 0;
  private world: unknown;
  private sources = 0;

  constructor(scene: THREE.Scene, private readonly terrain: Terrain) {
    const strip = new THREE.PlaneGeometry(1, 1, 6, 1), geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', strip.getAttribute('position')).setAttribute('uv', strip.getAttribute('uv')).setIndex(strip.index);
    geometry.setAttribute('source', new THREE.InterleavedBufferAttribute(this.buffer, 4, 0));
    geometry.setAttribute('timing', new THREE.InterleavedBufferAttribute(this.buffer, 4, 4));
    // In the scene from the start. warmup.drawSlice draws one hidden ribbon before the first drive.
    geometry.instanceCount = 1;
    const material = new THREE.ShaderMaterial({
      name: 'Sable et brume des crêtes',
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...CLOUDS, ...BREEZE,
        uTurbulence: SKY.uTurbulence, uNight: SKY.uNight, uTime: SKY.uTime, uSunHour: SUN_HOUR, uAirborne: this.air, uWhirl: this.whirl,
      },
      fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
    });
    linkSky(material);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'Panaches';
    this.mesh.frustumCulled = this.mesh.visible = false;
    this.mesh.renderOrder = 8;
    scene.add(this.mesh);
  }

  /** Reuse the column's anchor, light and clock. No live particles to advance or sort. */
  private litter(cx: number, cz: number): number {
    const data = this.data;
    let count = COUNT;
    for (let k = 0; k < COUNT * FIELDS && count < COUNT + LITTER; k += FIELDS) {
      if (!data[k + 3] || data[k + 4] !== 2) continue;
      if (Math.abs(data[k] / STEP - cx - 0.5) > 3 || Math.abs(data[k + 2] / STEP - cz - 0.5) > 3) continue;
      const leaves = Math.round(8 * data[k + 3]) - 3;
      for (let n = 0; n < leaves && count < COUNT + LITTER; n++, count++) {
        data.copyWithin(count * FIELDS, k, k + FIELDS);
        data[count * FIELDS + 4] = 3 + n;
      }
    }
    return count;
  }

  update(eye: THREE.Vector3, weather: Weather): void {
    const { terrain, mesh, held, levels, data, ground } = this, world = terrain.generator;
    const sand = render.plumes && render.wind, mist = render.mist;
    if (world.gen < 5 || (!sand && !mist)) { mesh.visible = false; return; }
    let changed = false;
    if (this.world !== world) {
      held.fill(NaN);
      data.fill(0);
      this.sources = 0;
      this.world = world;
      changed = true;
    }
    const cx = Math.floor(eye.x / STEP), cz = Math.floor(eye.z / STEP);
    for (let n = 0; n < CHECKS; n++) {
      const slot = this.cursor;
      this.cursor = (slot + 37) % COUNT;
      // Each world square keeps the same slot, even while the window moves.
      const i = cx - RADIUS + wrap(slot % SPAN - cx + RADIUS), j = cz - RADIUS + wrap(Math.floor(slot / SPAN) - cz + RADIUS);
      const x = (i + 0.5) * STEP, z = (j + 0.5) * STEP, key = id(i, j);
      const level = terrain.probe(x, z, ground) ? ground.sheet!.level : 255;
      if (held[slot] === key && levels[slot] === level) continue;
      held[slot] = key;
      levels[slot] = level;
      const offset = slot * FIELDS;
      if (data[offset + 3]) { data[offset + 3] = 0; this.sources--; changed = true; }
      if (level > 1 || !ground.sheet?.masks.length) continue;
      const sheet = ground.sheet, roll = random(i, j, world.seed + 163);
      const biome = sheet.biomes.length ? world.climateAt(x, z) : sheet.climate;
      const dunes = biome === 0 || biome === 4;
      const k = dunes || roll < 0.18 ? bestLip(sheet, i, j) : -1;
      let strength = 0, kind = 0;
      if (k >= 0) {
        const cell = LEVELS[level].cell;
        const px = (sheet.i * CELLS + k % SIDE) * cell, pz = (sheet.j * CELLS + Math.floor(k / SIDE)) * cell;
        if (!terrain.probe(px, pz, ground)) continue;
        strength = (0.32 + 0.68 * ground.crest) * (0.6 + 0.4 * ground.exposure) * (dunes ? 1 : 0.52);
        data[offset] = px;
        data[offset + 2] = pz;
      } else {
        if (ground.route > 0.02 || ground.rock > 0.22 || ground.steep > 0.11) continue;
        // Dry, open flats occasionally spin up. Salt pans and hollows hold the dawn mist longer.
        // The same regional growth as the grass shader, thinned on contaminated ground.
        const growth = BIOMES[biome].growth[3] * (1 - 0.85 * ground.blight);
        const whirl = roll < 0.07 && ground.salt < 0.12 && growth > 0.05;
        if (!whirl && roll > 0.22 + 0.38 * ground.salt + 0.3 * ground.cavity) continue;
        kind = whirl ? 2 : 1;
        strength = whirl ? 0.35 + 0.65 * growth : Math.min(1, MIST[biome] + 0.4 * ground.salt + 0.3 * ground.cavity);
        data[offset] = x;
        data[offset + 2] = z;
      }
      data[offset + 1] = ground.height;
      data[offset + 3] = strength;
      data[offset + 4] = kind;
      data[offset + 5] = random(i, j, world.seed + 164);
      data[offset + 6] = ground.from;
      data[offset + 7] = ground.to;
      this.sources++;
      changed = true;
    }
    if (changed || this.centre !== id(cx, cz)) {
      this.centre = id(cx, cz);
      mesh.geometry.instanceCount = this.litter(cx, cz);
      this.buffer.needsUpdate = true;
    }
    mesh.visible = this.sources > 0;
    const { smoothstep } = THREE.MathUtils;
    this.whirl.value = sand ? (1 - smoothstep(Math.max(weather.rain, weather.wet), 0.02, 0.28))
      * (1 - smoothstep(weather.storm, 0.1, 0.5)) * smoothstep(BREEZE.uFlow.value.z, 0.3, 0.75) : 0;
    this.air.value.set(sand ? (1 - weather.wet) * (1 - weather.rain) : 0,
      mist ? 0.35 + 0.55 * SKY.uLow.value + 0.35 * SKY.uNight.value + 0.3 * weather.mist : 0,
      Math.min(1, weather.sand + weather.storm), 1 - 0.8 * weather.dark);
  }
}

const VERTEX = `
  #include <fog_pars_vertex>
  ${SUNLIT_GLSL}
  ${CLOUD_SHADE_GLSL}
  ${BREEZE_GLSL}
  attribute vec4 source, timing;
  uniform vec4 uAirborne;
  uniform float uNight, uTime, uWhirl;
  uniform vec3 uDust;
  varying vec4 vTone;
  varying vec4 vDrift;
  void main() {
    float dist = distance(source.xyz, cameraPosition);
    bool whirl = timing.x > 1.5, leaf = timing.x > 2.5;
    float gain = source.w;
    if (whirl) {
      float age = fract(0.029 * uTime + timing.y);
      gain *= uWhirl * smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.16, 0.24, age));
      gain *= smoothstep(8.0, 21.0, dist) * (1.0 - smoothstep(160.0, 235.0, dist));
      if (leaf) gain *= 1.0 - smoothstep(80.0, 148.0, dist);
    } else {
      gain *= smoothstep(44.0, 90.0, dist) * (1.0 - smoothstep(270.0, 380.0, dist));
      if ((timing.x < 0.5 && uAirborne.x == 0.0) || (timing.x > 0.5 && uAirborne.y == 0.0)) gain = 0.0;
    }
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    if (gain > 0.0) {
      vec3 p = source.xyz;
      vec3 right = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x);
      float u = uv.x, v = uv.y * 2.0 - 1.0, seed = timing.y;
      float pulse = gustAt(p.xz), force = min(2.4, uFlow.z * pulse);
      float roll = uFlow.w + seed * 6.283185;
      if (timing.x < 0.5) {
        // Peel off the lip and stretch downwind. The plume widens as its particles separate.
        float run = u * (15.0 + 19.0 * seed) * (0.8 + 0.55 * force);
        p.xz += uFlow.xy * run;
        p.y += sqrt(u) * (1.6 + 3.3 * force) + v * (0.8 + 4.1 * u) + u * sin(roll - 8.0 * u);
        p += right * (u * (seed - 0.5) * 7.0);
        gain *= uAirborne.x * (0.18 + 0.46 * smoothstep(0.14, 1.45, force));
      } else if (timing.x < 1.5) {
        p += right * (u - 0.5) * (50.0 + 30.0 * seed);
        p.xz += uFlow.xy * (6.0 * sin(roll));
        p.y += 1.2 + v * (3.0 + 3.0 * seed) + 0.8 * sin(5.0 * u + roll);
        gain *= uAirborne.y * (0.12 + 0.13 * pulse + 0.12 * uAirborne.z) * smoothstep(74.0, 145.0, dist);
      } else {
        // A brief, narrow column. Its foot remains planted while the tip is bent by the same gust.
        float rise = u;
        gain *= smoothstep(0.17, 0.65, force);
        if (leaf) {
          // A dry blade spirals up, twists in the gust and falls back. Its ends are narrower than its middle.
          float lap = fract(uTime * 0.31 + seed + timing.x * 0.618);
          rise = 2.5 * lap * (1.0 - lap);
          float spin = 2.0 * roll + timing.x * 2.4 + 5.0 * lap;
          p.xz += vec2(cos(spin), sin(spin)) * (0.65 + 2.35 * rise);
          vec3 up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
          float turn = spin * 2.0 + 1.3 * u;
          float width = mix(0.023, 0.11, mod(timing.x, 2.0)) * (1.0 - abs(u * 2.0 - 1.0));
          vec2 blade = vec2((u - 0.5) * 0.54, v * width);
          blade = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * blade;
          p += blade.x * right + blade.y * up;
          gain *= smoothstep(0.0, 0.07, lap) * (1.0 - smoothstep(0.88, 1.0, lap));
        } else {
          p += right * v * (0.95 + 2.8 * u);
          gain *= 0.38;
        }
        p.y += rise * (7.0 + 10.0 * seed);
        p.xz += uFlow.xy * (rise * rise * 3.0 * force);
        p += right * sin(9.0 * rise - roll * 2.0) * rise;
      }
      vec4 mvPosition = viewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      float light = sunlit(timing.zw) * cloudShade(source.xz);
      float back = max(0.0, dot(normalize(source.xyz - cameraPosition), uSun));
      vec3 tone = mix(uDust, uFar, 0.72 * uNight);
      tone *= (0.77 + 0.75 * light + (0.9 + uLow) * light * pow(back, 6.0)) * uAirborne.w;
      if (leaf) tone *= vec3(0.9, 0.54, 0.19) * (0.55 + 0.4 * sin(timing.x + roll * 3.0));
      vTone = vec4(tone, gain);
      vDrift = vec4(uv, seed, leaf ? -1.0 : roll * 0.15915494);
    }
  }`;

const FRAGMENT = `
  #include <fog_pars_fragment>
  uniform sampler2D uTurbulence;
  varying vec4 vTone;
  varying vec4 vDrift;
  void main() {
    vec2 p = vDrift.xy, q = p * 2.0 - 1.0;
    vec3 n = texture2D(uTurbulence, p * vec2(0.57, 0.34) + vec2(-vDrift.w, vDrift.z)).rgb;
    float wisps = dot(n, vec3(0.56, 0.31, 0.13));
    float alpha = vTone.a * (1.0 - q.y * q.y) * smoothstep(0.0, 0.12, p.x) * (1.0 - smoothstep(0.2, 1.0, p.x));
    gl_FragColor = vec4(vTone.rgb, alpha * smoothstep(0.17, 0.84, wisps));
    if (vDrift.w < 0.0) gl_FragColor.a = vTone.a;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
