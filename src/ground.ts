import { bake } from './bake';
import { render } from './benchmark';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import * as THREE from 'three';
import { BIOMES, LAGOON } from './biomes';
import { Dirt } from './dirt';
import { SURFACE_GLSL } from './ground-detail';
import { LAB } from './look';
import { PENUMBRA } from './sun';
import { linkSky, SAND_LOOK, SKY } from './sky';
import { BEND_SCALE, LEVEL_BEND } from './surface-masks';
import type { Surface } from './terrain';
import { groundColor, type Tone, TONES } from './tones';
import { TRACK_LEVELS, TRACK_SIZE, TRACK_TEXELS, type Tracks } from './tracks';
import { BREEZE, BREEZE_GLSL } from './wind';
import { WIND } from './worldgen';

const PATTERN = 1024; // m, the fine patterns repeat after this: shader hashes lose precision far from the origin

/** Dark and light tone of each ground, one after the other, desert by desert. */
const COLORS = BIOMES.map(({ palette }) => TONES.flatMap((name) => palette[name].map((tone) => new THREE.Vector3(...tone))));
const PER_BIOME = TONES.length * 2;
/** Where several deserts meet. Everywhere else, nearly always, a mesh lies in only one of them, given by its rank. */
export const MIXED = BIOMES.length;
/** In the shader, a color of the place, from its dark tone to its light one. */
const tones = (name: Tone, t: string) => `toned(${TONES.indexOf(name) * 2}, ${t})`;
/** Color of the dust thrown from a kind of ground. */
export function dustColor(s: Surface, target: THREE.Color): THREE.Color {
  const [r, g, b] = groundColor(0, s.salt, s.gravel * 0.5, s.heat, s.biomes);
  return target.setRGB(r, g, b).multiplyScalar(0.92 - 0.62 * s.mud);
}

/** In the environment lab: what the ground shader knows of each point, shown instead of the image. 0 = the image. */
export const LAB_VIEW = { uView: { value: 0 } };

/** Time of day for the baked shadows. */
export const SUN_HOUR: THREE.IUniform<number> = { value: 12 };
/** What the weather does to the ground: wet 0..1, (free), hot air 0..1, time in s. The shadows of the clouds are in clouds.ts. */
export const AIR = {
  uAir: { value: new THREE.Vector4(0, 0, 0, 0) },
  uShower: { value: new THREE.Vector4(0, 0, 1, 0) }, // x, z, radius in m, strength: rain on one place only
  uLake: { value: new THREE.Vector4(0, 0, 1, 0) }, // x, z, radius in m, strength: a hand of water on the salt
  uRain: { value: 0 }, // falling now, 0..1: rings in the puddles
  /** Sand the wind drives along the ground: how far it has run (m, within its pattern), then how much of it there is, 0..1. */
  uCreep: { value: new THREE.Vector2(0, 0) },
  uCreepWay: { value: new THREE.Vector2(WIND.x, WIND.z) }, // where the wind blows to
};
/** m, how wide the buttresses of a wall of massive rock are, then the blocks they are made of. Both divide the pattern. */
const BLOCKS = [16, 4] as const;
/** m, what the veil of driven sand repeats after, along the wind then across. */
export const CREEP = [PATTERN * 0.22, PATTERN * 0.03] as const;
/** Where the water stays once it has rained: above PUDDLE. The same in the shader, so that what splashes is what one sees. */
export const PUDDLE = 0.83;
export const puddle = (x: number, z: number): number => 0.5 + 0.25 * Math.sin(x * 0.31 + 2 * Math.sin(z * 0.17)) + 0.25 * Math.sin(z * 0.27 + 1.7 * Math.sin(x * 0.13));
const PUDDLE_GLSL = `
  float puddle(vec2 at) { return 0.5 + 0.25 * sin(at.x * 0.31 + 2.0 * sin(at.y * 0.17)) + 0.25 * sin(at.y * 0.27 + 1.7 * sin(at.x * 0.13)); }
  // One drop per cell, again and again: the height of its ring.
  float ring(vec2 at, float time) {
    vec2 cell = floor(at);
    float chance = fract(sin(dot(cell, vec2(41.3, 289.1))) * 43758.5453), t = fract(time + chance);
    float d = length(fract(at) - 0.5 - 0.3 * (vec2(chance, fract(chance * 17.0)) - 0.5)) - 0.5 * t;
    return sin(d * 55.0) * smoothstep(0.11, 0.0, abs(d)) * (1.0 - t);
  }`;
const AIR_GLSL = `
  uniform vec4 uAir, uShower, uLake;
  uniform vec2 uCreep, uCreepWay;
  uniform float uRain;${PUDDLE_GLSL}`;
/** Same as `sunlit` in sun.ts. */
export const SUNLIT_GLSL = `
  uniform float uSunHour;
  float sunlit(vec2 hours) {
    const float p = ${PENUMBRA.toFixed(3)};
    return smoothstep(hours.x - p, hours.x + p, uSunHour) * (1.0 - smoothstep(hours.y - p, hours.y + p, uSunHour));
  }`;

/** Cut the sun (and only the sun) with a factor: the shadows baked into the terrain. */
export function dimSun(fragmentShader: string, factor: string): string {
  const call = 'getDirectionalLightInfo( directionalLight, directLight );';
  return fragmentShader.replace(
    '#include <lights_fragment_begin>',
    THREE.ShaderChunk.lights_fragment_begin.replace(call, `${call}\n directLight.color *= ${factor};`),
  );
}

const isCabin = (material: THREE.Material): boolean => material.name.startsWith('Interieur');

/** The light of the place, for a material of a vehicle. */
export function sunTruck(shader: THREE.WebGLProgramParametersWithUniforms, sunlight: THREE.IUniform<number>): void {
  linkSky(shader);
  shader.uniforms.uSunlight = sunlight;
  shader.fragmentShader = `uniform float uSunlight;\n${dimSun(shader.fragmentShader, 'uSunlight')}`;
}

/** Let the truck darken when it drives into the shade of a dune or a cliff, and gather dust. */
export function shadeTruck(model: THREE.Object3D, sunlight: THREE.IUniform<number>, dirt: Dirt): void {
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    // Nothing stands before it: drawn first, it spares the ground it hides.
    if (!o.material.transparent) o.renderOrder = -1;
    for (const material of [o.material].flat() as THREE.Material[]) {
      material.onBeforeCompile = (shader) => {
        sunTruck(shader, sunlight);
        dirt.apply(shader, material);
        // The roof hides most of the sky from the seats.
        if (isCabin(material)) {
          shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
            reflectedLight.indirectDiffuse *= 0.5;
            reflectedLight.indirectSpecular *= 0.15;`);
        }
      };
      material.customProgramCacheKey = () => `truck${Dirt.takes(material) ? '-dirt' : ''}${isCabin(material) ? '-cabin' : ''}${material.name === 'Vitres' ? '-glass' : ''}`;
    }
  });
}

const NOISE = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// "cells" noise cells per pattern: a whole number, so it repeats without a seam.
float noise(vec2 p, vec2 cells) {
  p *= cells / ${PATTERN.toFixed(1)};
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, cells), b = mod(i + 1.0, cells);
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x),
             mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}
float noise(vec2 p, float cells) { return noise(p, vec2(cells)); }
`;

/** Noise cells per pattern: on the borders between grounds, along the ripples of the sand. */
const BORDERS = 1400, BENDS = 1126;
/** m, the width over which the map of the tufts repeats: its discs are tufts of 0.8 to 1.5 m. */
const TUFTS = 400;

// The broad map keeps the original 1 km period. Only sub-metre relief repeats
// over 32 m, with integral cell counts so that filtering can cross the edges.
function groundMaps(renderer: THREE.WebGLRenderer) {
  // The random values of the two noises which every point of the ground needs: one look instead of four calculations, for the same result.
  const values = (cells: number) => bake(renderer, cells, `${NOISE} void main() { gl_FragColor = vec4(hash(floor(gl_FragCoord.xy))); }`, THREE.RedFormat, false);
  const broad = bake(renderer, 1024, `${NOISE}
    void main() {
      vec2 p = UV * ${PATTERN.toFixed(1)};
      gl_FragColor = vec4(noise(p, 46.0), noise(p, 410.0), noise(p, 300.0), noise(p, 225.0));
    }`, THREE.RGBAFormat);
  const stones = bake(renderer, 1024, `${NOISE}
    // Loose stones, a few centimetres to a hand wide: height, rank (the ground decides which ranks it shows) and shade.
    vec3 stonesAt(vec2 p, float cells, float share) {
      vec2 q = p * cells / ${PATTERN.toFixed(1)}, i = floor(q);
      vec3 found = vec3(0.0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 c = mod(i + vec2(x, y), cells), at = i + vec2(x, y) + 0.25 + 0.5 * vec2(hash(c + 3.1), hash(c + 47.3));
        if (hash(c + 11.9) > share) continue;
        float turn = hash(c + 5.7) * 6.28, size = 0.22 + 0.22 * hash(c + 23.5);
        vec2 d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (q - at) * vec2(1.0, 1.0 + 0.7 * hash(c + 61.0));
        float dome = 1.0 - dot(d, d) / (size * size);
        if (dome > 0.0 && dome * size > found.x) found = vec3(dome * size, (0.4 + 0.6 * hash(c + 31.7)) * min(1.0, 0.35 + dome * 1.6), hash(c + 83.1));
      }
      return found;
    }
    vec3 loose(vec2 p) {
      // (The large ones are real stones, see cover.ts: painted, they would be flat.)
      vec3 a = stonesAt(p, 230.0, 0.6), b = stonesAt(p, 97.0, 0.05);
      return b.x * 2.4 > a.x ? vec3(b.x * 2.4, b.yz) : a;
    }
    float heightAt(vec2 p) { return noise(p, 219.0) * 0.6 + noise(p, 66.0) * 2.5 + loose(p).x * 2.2; }
    void main() {
      vec2 p = UV * ${PATTERN.toFixed(1)};
      float d = 0.06 * 32.0;
      vec2 slope = vec2(heightAt(p + vec2(d, 0.0)), heightAt(p + vec2(0.0, d))) - heightAt(p);
      vec3 top = loose(p);
      gl_FragColor = vec4(slope * 0.5 + 0.5, top.yz);
    }`, THREE.RGBAFormat);
  return { broad, stones, borders: values(BORDERS), bends: values(BENDS) };
}

// Shader cutoffs must agree with the ends of the fades below. Only switch
// once every fragment in a mesh has lost the corresponding detail.
const SALT_END = 130;
const RELIEF_END = 300;
/** `bare`: near, without the stones, the cracks and the quartz. The tire marks stay. */
type Tier = 'near' | 'bare' | 'middle' | 'far';
/** What the card is given once the game is on screen: the shaders without the rare things, then those without the small ones. */
export type Spare = 'lean' | 'bare';

/** The six shares, as two attributes over the same bytes. */
export type BiomeAttributes = [THREE.InterleavedBufferAttribute, THREE.InterleavedBufferAttribute];

/** A sheet of ground or a rock. Never moves once in place. */
export class GroundMesh extends THREE.Mesh {
  readonly bounds = new THREE.Box3();

  /** `plain`: no water, no lava and no weed anywhere on it. */
  constructor(geometry: THREE.BufferGeometry, materials: GroundMaterials, readonly desert: number, readonly plain: boolean) { super(geometry, materials.of(desert)[0]); }

  /** Puts a rock where it stands. */
  place(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.geometry.computeBoundingSphere();
    this.geometry.computeBoundingBox();
    this.bounds.copy(this.geometry.boundingBox!).translate(this.position);
    this.matrixAutoUpdate = false;
    this.updateMatrix();
    this.updateMatrixWorld();
  }

  override intersectsFrustum(frustum: THREE.Frustum | THREE.FrustumArray): boolean {
    // The sphere around a flat sheet is far taller than it. Reject those false positives too.
    return super.intersectsFrustum(frustum) && (!render.tightBounds || frustum.intersectsBox(this.bounds));
  }
}

/** The colors where deserts meet, each for its share. Never through a flat varying: under Direct3D, it costs as much as all the rest. */
const each = (f: (share: string, n: number) => string) => BIOMES.map((_, n) => f(`vBiome${n < 4 ? 'A' : 'B'}.${'xyzw'[n % 4]}`, n)).join(' ');
const MIXING = `
        uniform float uStrata[${BIOMES.length}], uRipples[${BIOMES.length}], uMinerals[${BIOMES.length}], uCracks[${BIOMES.length}];
        uniform vec4 uGrowth[${BIOMES.length}];
        uniform vec3 uTones[${BIOMES.length * PER_BIOME}];
        varying vec4 vBiomeA;
        varying vec2 vBiomeB;
        float total() { return dot(vBiomeA, vec4(1.0)) + vBiomeB.x + vBiomeB.y; } // bytes: not quite 1
        vec3 toned(int k, float t) {
          vec3 sum = vec3(0.0);
          ${each((share, n) => `if (${share} > 0.001) sum += ${share} * mix(uTones[${n * PER_BIOME} + k], uTones[${n * PER_BIOME} + k + 1], t);`)}
          return sum / total();
        }
        float stratified() {
          float sum = 0.0;
          ${each((share, n) => `sum += ${share} * uStrata[${n}];`)}
          return sum / total();
        }
        float rippling() {
          float sum = 0.0;
          ${each((share, n) => `sum += ${share} * uRipples[${n}];`)}
          return sum / total();
        }
        float minerals() {
          float sum = 0.0;
          ${each((share, n) => `sum += ${share} * uMinerals[${n}];`)}
          return sum / total();
        }
        float cracked() {
          float sum = 0.0;
          ${each((share, n) => `sum += ${share} * uCracks[${n}];`)}
          return sum / total();
        }
        vec4 growing() {
          vec4 sum = vec4(0.0);
          ${each((share, n) => `sum += ${share} * uGrowth[${n}];`)}
          return sum / total();
        }`;

/** Where the truck is, and how far from it each level of ground has become the next one: the shader follows it point by point. */
export const FADE = { uFocus: { value: new THREE.Vector2() }, uReach: { value: new THREE.Vector3(1, 1, 1) } };
export const FADING = 0.17; // share of the reach over which it happens: a level is still whole where the finer one ends

type Tiers = [near: THREE.Material, middle: THREE.Material, far: THREE.Material];

const DESERTS = [...BIOMES.keys(), MIXED];

export class GroundMaterials {
  /** By desert, then where they meet. One shader for all those of a single desert: mixing colors costs a lot, even when there is nothing to mix. */
  private readonly sets: Tiers[];
  /** The same without what most of the ground never shows, see `LEAN_GROUND`. Empty until the card has them: the others draw everything. */
  private lean: Tiers[] | null = null;
  private readonly leaner: Tiers[] | null;
  /** In place of the near one when the card is late, by desert: whole, then lean. */
  private bare: THREE.Material[][] | null = null;
  private readonly barer: THREE.Material[][];
  private clear = false; // a dry day, high sun

  constructor(private readonly tracks: Tracks, renderer: THREE.WebGLRenderer) {
    const maps = render.groundCache && render.details ? groundMaps(renderer) : null;
    // three.js draws materials in the order they were made. From the closest tier to the furthest, whatever the shader:
    // a slope drawn after what it hides is paid twice, 1 ms on a small card. (A material costs nothing before it is drawn.)
    const leans = render.leanGround && !LAB ? [false, true] : [false];
    const make = (tier: Tier) => leans.map((lean) => DESERTS.map((desert) => createGroundMaterial(tracks, maps, tier, desert, lean)));
    const near = make('near'), variants = render.terrainVariants;
    this.barer = variants ? make('bare') : [];
    const middle = variants ? make('middle') : near, far = variants ? make('far') : near;
    const tiers = (n: number) => DESERTS.map((_, desert): Tiers => [near[n][desert], middle[n][desert], far[n][desert]]);
    this.sets = tiers(0);
    this.leaner = leans[1] ? tiers(1) : null;
  }

  /** What is left to prepare once the game is on screen, then `adopt` them. */
  spares(kind: Spare): THREE.Material[] {
    return [...new Set((kind === 'lean' ? this.leaner : this.barer)?.flat())];
  }

  adopt(kind: Spare): void {
    if (kind === 'lean') this.lean = this.leaner;
    else this.bare = this.barer;
  }

  /** Once per image, before the choices: both draw the same picture as long as this holds. */
  look(): void {
    const { uAir, uShower, uLake } = AIR;
    this.clear = SKY.uNight.value === 0 && SKY.uLow.value === 0 && uAir.value.x === 0 && uShower.value.w === 0 && uLake.value.w === 0;
  }

  of(desert: number): Tiers { return this.sets[desert]; }
  /** One material for each shader. */
  samples(): THREE.Material[] { return [...new Set([...this.sets[0], ...this.sets[MIXED]])]; }

  /** Chunks and landmarks have translation only. The shader fades by view
   * depth, so radial distance would cut details at the edges of a wide view. */
  select(mesh: GroundMesh, view: THREE.Matrix4): void {
    const { min, max } = mesh.bounds;
    const m = view.elements;
    // The corner with maximum camera-space Z is the closest one along the view axis.
    const depth = -(m[2] * (m[2] > 0 ? max.x : min.x) + m[6] * (m[6] > 0 ? max.y : min.y)
      + m[10] * (m[10] > 0 ? max.z : min.z) + m[14]);
    // The camera can pan away from the truck. Its depth alone cannot exclude tire marks.
    const { x, y: z } = this.tracks.center;
    const r = TRACK_SIZE / 2;
    const tracks = render.tracks && min.x <= x + r && max.x >= x - r && min.z <= z + r && max.z >= z - r;
    const light = this.lean !== null && this.clear && mesh.plain, near = tracks || depth <= SALT_END;
    const bare = near && !render.stones ? this.bare?.[Number(light)]?.[mesh.desert] : undefined;
    mesh.material = bare ?? (light ? this.lean! : this.sets)[mesh.desert][near ? 0 : depth <= RELIEF_END ? 1 : 2];
  }
}

function createGroundMaterial(tracks: Tracks, maps: ReturnType<typeof groundMaps> | null, tier: Tier, desert: number, lean: boolean): THREE.Material {
  const mixed = desert === MIXED;
  const material = render.diffuse ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  material.customProgramCacheKey = () => `ground-${tier}${mixed ? '-mixed' : ''}${lean ? '-lean' : ''}`;
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    shader.uniforms.uNight = SKY.uNight;
    shader.uniforms.uSandRelief = SAND_LOOK.uSandRelief;
    shader.defines = { ...shader.defines };
    if (maps) shader.defines.BAKED_GROUND = 1;
    if (maps && render.sandTones) shader.defines.SAND_TONES = 1;
    if (render.surface && render.details) shader.defines.SCULPT_GROUND = 1;
    if (render.lod) shader.defines.GROUND_LOD = 1;
    if (!render.details) shader.defines.FLAT_GROUND = 1;
    // By day, in dry weather, on ground without water, lava or weed: the branches for the rest are never taken, but the
    // registers they hold slow down every pixel.
    if (lean) shader.defines.LEAN_GROUND = 1;
    if (tier === 'near') shader.defines.NEAR_GROUND = 1;
    if (tier === 'far') shader.defines.FAR_GROUND = 1;
    if ((tier === 'near' || tier === 'bare') && render.tracks) shader.defines.TIRE_MARKS = 1;
    if (render.compactTracks) shader.defines.LOCAL_MARKS = 1;
    if (LAB) { shader.defines.LAB_VIEW = 1; Object.assign(shader.uniforms, LAB_VIEW); }
    Object.assign(shader.uniforms, {
      uSunHour: SUN_HOUR,
      uTones: { value: mixed ? COLORS.flat() : COLORS[desert] },
      uStrata: { value: mixed ? BIOMES.map(({ strata }) => strata) : BIOMES[desert].strata },
      uRipples: { value: mixed ? BIOMES.map(({ ripples }) => ripples) : BIOMES[desert].ripples },
      uMinerals: { value: mixed ? BIOMES.map(({ minerals }) => minerals) : BIOMES[desert].minerals },
      uCracks: { value: mixed ? BIOMES.map(({ cracks }) => cracks) : BIOMES[desert].cracks },
      uGrowth: { value: mixed ? BIOMES.map(({ growth }) => new THREE.Vector4(...growth)) : new THREE.Vector4(...BIOMES[desert].growth) },
      uGroundMap: { value: maps?.broad },
      uStoneMap: { value: maps?.stones },
      uBorders: { value: maps?.borders },
      uBends: { value: maps?.bends },
      uTracks: { value: tracks.target.texture },
      uTrackCenter: { value: tracks.center },
      uWind: { value: new THREE.Vector2(WIND.x, WIND.z) },
      uSurfaceTime: SKY.uTime,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 piece; // level, hangs below the edge (m), is a rock
        attribute vec2 heights; // here, and in the level above
        attribute vec4 slopes, light; // the same, two by two
        attribute vec4 surface;
        attribute vec4 route;
        #if defined(SCULPT_GROUND) || defined(LAB_VIEW)
        attribute vec3 masks;
        varying vec3 vSculpt;
        uniform vec2 uWind;
        #endif
        ${mixed ? 'attribute vec4 biomeA, biomeB;' : ''}
        uniform vec2 uFocus;
        uniform vec3 uReach;
        varying vec3 vGroundPos;
        varying vec3 vGroundNormal;
        varying vec2 vLight;
        varying float vClouded; // share of the sun the clouds leave: their shadows are wide and soft, a vertex is fine enough
        varying vec4 vRoute;
        varying vec4 vSurface;
        ${CLOUD_SHADE_GLSL}
        ${mixed ? 'varying vec4 vBiomeA; varying vec2 vBiomeB;' : ''}`)
      .replace('#include <beginnormal_vertex>', `
        bool isRock = piece.z > 0.5;
        float reach = uReach[int(piece.x)];
        // The ground takes the shape of the level above before giving way to it: nothing jumps, and the edges meet.
        float faded = clamp((distance((modelMatrix * vec4(position, 1.0)).xz, uFocus) - reach * ${(1 - FADING).toFixed(2)}) / (reach * ${FADING.toFixed(2)}), 0.0, 1.0);
        vec2 lean = mix(slopes.xy, slopes.zw, faded);
        vec3 objectNormal = isRock ? normal : vec3(lean.x, sqrt(max(0.0, 1.0 - dot(lean, lean))), lean.y);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (!isRock) transformed.y = mix(heights.x, heights.y, faded) - piece.y;
        vGroundPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vGroundNormal = objectNormal;
        vLight = isRock ? vec2(0.0, 24.0) : 24.0 * mix(light.xy, light.zw, faded);
        vClouded = cloudShade(vGroundPos.xz);
        vRoute = isRock ? vec4(0.0) : route;
        vSurface = surface;
        #if defined(SCULPT_GROUND) || defined(LAB_VIEW)
        // A whole byte of zero means no mask on this mesh. On the other sheets the bend fades with the silhouette.
        float bend = 0.0, blight = 0.0;
        if (!isRock && masks.x > 0.0) {
          bend = (mix(masks.x, masks.y, faded) - ${LEVEL_BEND.toFixed(1)}) / ${BEND_SCALE.toFixed(1)};
          blight = masks.z / 255.0;
        }
        vSculpt = vec3(bend, clamp(0.5 - 0.95 * dot(objectNormal.xz, uWind) + 0.4 * bend, 0.0, 1.0), blight);
        #endif
${mixed ? 'vBiomeA = biomeA; vBiomeB = biomeB.xy;' : ''}`);
    Object.assign(shader.uniforms, AIR, FADE, CLOUDS, BREEZE);
    shader.fragmentShader = dimSun(shader.fragmentShader, 'sunlit(vLight) * vClouded')
      .replace('#include <common>', `#include <common>
        ${SUNLIT_GLSL}
        ${AIR_GLSL}
        ${BREEZE_GLSL}
        #if defined(SCULPT_GROUND) || defined(LAB_VIEW)
        varying vec3 vSculpt; // signed bend, exposure to the prevailing wind, spread of the weed
        #endif
        float damp;
        #ifdef LAB_VIEW
        uniform float uView;
        #endif
        uniform sampler2D uTracks;
        uniform vec2 uTrackCenter;
        uniform vec2 uWind;
        varying vec3 vGroundPos;
        varying vec3 vGroundNormal;
        varying vec2 vLight;
        varying float vClouded;
        varying vec4 vRoute;
        varying vec4 vSurface; // rock, salt, gravel, heat
        ${mixed ? MIXING : `
        uniform float uStrata, uRipples, uMinerals, uCracks;
        uniform vec3 uTones[${PER_BIOME}];
        vec3 toned(int k, float t) { return mix(uTones[k], uTones[k + 1], t); }
        uniform vec4 uGrowth;
        float stratified() { return uStrata; }
        float rippling() { return uRipples; }
        float minerals() { return uMinerals; }
        float cracked() { return uCracks; }
        vec4 growing() { return uGrowth; }`}

        ${NOISE}
        #ifdef SCULPT_GROUND
        ${SURFACE_GLSL}
        #endif
        // The salts of the earth, one for each seam: sulphur, rust, verdigris, ash, and a violet one.
        vec3 mineral(float pick) {
          if (pick < 0.28) return vec3(0.5, 0.36, 0.13);
          if (pick < 0.56) return vec3(0.42, 0.11, 0.05);
          if (pick < 0.7) return vec3(0.21, 0.26, 0.19);
          if (pick < 0.86) return vec3(0.52, 0.47, 0.4);
          return vec3(0.26, 0.13, 0.13);
        }
        uniform sampler2D uGroundMap, uStoneMap, uBorders, uBends;
        uniform float uSandRelief;
        #ifdef LEAN_GROUND
        const float uNight = 0.0;
        #else
        uniform float uNight;
        #endif
        #ifdef BAKED_GROUND
        // Same as "noise", its random values read from a map as wide as there are cells.
        float noise(sampler2D values, vec2 p, float cells) {
          p *= cells / ${PATTERN.toFixed(1)};
          vec2 i = floor(p), f = p - i;
          return textureLod(values, (i + f * f * (3.0 - 2.0 * f) + 0.5) / cells, 0.0).r;
        }
        #endif
        #ifndef FAR_GROUND
        // One size of relief, centered on 0. It fades out before its cells get smaller than a pixel.
        float relief(vec2 q, vec2 cells, float pixel) {
          float shown = 1.0 - smoothstep(0.35, 0.9, pixel * max(cells.x, cells.y) / ${PATTERN.toFixed(1)});
          float bump = 0.0;
          if (shown > 0.0) bump = (noise(q, cells) - 0.5) * shown; // never "?:" before a costly call: Direct3D computes both sides
          return bump;
        }
        // Sandstone seen from the front, q = meters along and up the cliff: bulges, thin beds, then grain.
        float sandstone(vec2 q, float pixel) {
          vec2 turned = vec2(q.x + 2.0 * q.y, 2.0 * q.x - q.y); // whole factors: the pattern still repeats without a seam
          return relief(q, vec2(150.0, 330.0), pixel)
            + 0.55 * relief(turned, vec2(260.0), pixel * 2.2)
            + 0.5 * relief(q, vec2(70.0, 4100.0), pixel)
            + 0.35 * relief(q, vec2(1300.0, 2700.0), pixel)
            + 0.22 * relief(turned, vec2(2300.0), pixel * 2.2)
            + 0.13 * relief(q, vec2(11000.0), pixel);
        }
        // Shade of one side of a cliff, and the slope of its relief along and up.
        vec3 cliffSide(vec2 q, float pixel, float wall) {
          float h = sandstone(q, pixel);
          float varnish = smoothstep(0.5, 0.85, noise(q, vec2(560.0, 24.0))) * smoothstep(0.35, 0.7, noise(q, vec2(60.0, 50.0)));
          float crack = 1.0 - smoothstep(0.0, 0.03 + pixel * 0.35, abs(noise(q, vec2(300.0, 34.0)) - 0.5));
          crack *= smoothstep(0.45, 0.7, noise(q, vec2(110.0, 90.0))) * (1.0 - smoothstep(0.1, 0.5, pixel));
          float shade = (1.0 + 0.55 * h) * (1.0 - 0.32 * varnish * wall) * (1.0 - 0.4 * crack * wall);
          #ifdef SCULPT_GROUND
          // A dark streak reaches down only from some ledges. The broken tip exposes the pale bed behind it.
          float flow = smoothstep(0.21, 0.64, varnish + crack * 0.3) * smoothstep(0.35, 0.8, 0.5 + 0.5 * sin(q.y * 0.3 + h));
          shade *= 1.0 - wall * (0.32 * flow + 0.12 * max(-vSculpt.x, 0.0));
          #endif
          vec2 slope = vec2(0.0);
          if (pixel < 0.35) {
            float e = max(0.03, pixel);
            slope = vec2(sandstone(q + vec2(e, 0.0), pixel) - h, sandstone(q + vec2(0.0, e), pixel) - h) / e;
            slope *= 0.2 * (1.0 - smoothstep(0.15, 0.35, pixel));
          }
          return vec3(shade, slope);
        }
        #endif
        // A wall of massive rock, seen from the front: upright joints cut it into buttresses, and those into columns.
        // x: how far the face here is turned aside, y: how dark the joint is, z: the shade of the column.
        vec3 blocks(float along, float up, float pixel, float band) {
          // The joints lean and wander with the height, each bed of rock has its own, and no two columns are as wide.
          float lean = 0.3 * sin(up * 0.19 + band * 2.3) + 0.14 * sin(up * 0.53 + band);
          float bent = along + 2.4 * sin(along * ${(60 * 2 * Math.PI / PATTERN).toFixed(5)} + band * 1.7) + 0.9 * sin(along * ${(184 * 2 * Math.PI / PATTERN).toFixed(5)} + band * 4.1);
          vec2 size = vec2(${BLOCKS[0].toFixed(1)}, ${BLOCKS[1].toFixed(1)});
          vec2 at = (bent + lean * vec2(1.6, 0.7)) / size + band * vec2(0.37, 0.61);
          vec2 cell = floor(at), u = at - cell, turns = vec2(${(PATTERN / BLOCKS[0]).toFixed(1)}, ${(PATTERN / BLOCKS[1]).toFixed(1)});
          // No two are as wide: a joint stands somewhere inside its cell, never on its edge. A block goes from the joint
          // of its cell to that of the next one, on the side where the point is.
          vec2 mine = 0.2 + 0.6 * vec2(hash(vec2(mod(cell.x, turns.x), band + 3.0)), hash(vec2(mod(cell.y, turns.y), band + 37.0)));
          vec2 after = step(mine, u), next = cell + after * 2.0 - 1.0;
          vec2 theirs = 0.2 + 0.6 * vec2(hash(vec2(mod(next.x, turns.x), band + 3.0)), hash(vec2(mod(next.y, turns.y), band + 37.0)));
          vec2 from = mix(theirs - 1.0, mine, after), width = mix(mine, theirs + 1.0, after) - from, v = (u - from) / width;
          vec2 block = cell + after - 1.0, crack = block + step(0.5, v); // the block, and the closest of its two joints
          vec2 own = vec2(hash(vec2(mod(block.x, turns.x), band)), hash(vec2(mod(block.y, turns.y), band + 31.0)));
          vec2 deep = vec2(hash(vec2(mod(crack.x, turns.x), band + 53.0)), hash(vec2(mod(crack.y, turns.y), band + 71.0)));
          // A joint is a hand wide: drawn wider and paler where a pixel is wider than it, it never flickers.
          vec2 wide = vec2(0.3, 0.12) + pixel * 0.9;
          vec2 joint = (1.0 - smoothstep(vec2(0.0), wide, min(v, 1.0 - v) * width * size)) * min(vec2(1.0), vec2(0.9, 0.5) / wide);
          // Some hardly show, and none runs the whole height of the wall: a row of even bars would read as a fence.
          joint *= (0.3 + 0.7 * deep) * (0.4 + 0.6 * smoothstep(-0.3, 0.4, sin(up * vec2(0.37, 0.9) + deep * 40.0)));
          float small = 1.0 - smoothstep(0.9, 2.4, pixel); // the columns melt into their buttress with the distance
          // A buttress bulges, and each column on it: lit on one side, in the shade on the other.
          return vec3((v.x - 0.5) * 0.6 + ((v.y - 0.5) * 0.45 + (own.y - 0.5) * 0.15) * small, max(joint.x, joint.y * small), 0.97 + 0.06 * own.x + (0.05 * own.y - 0.025) * small);
        }
        #ifdef NEAR_GROUND
        // Worley noise: distance to the edge of a cell, for the polygons of dry salt.
        float cellEdge(vec2 p, float cells) {
          p *= cells / ${PATTERN.toFixed(1)};
          vec2 i = floor(p), f = fract(p);
          float first = 9.0, second = 9.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 o = vec2(x, y), c = mod(i + o, cells);
            float d = length(o + vec2(hash(c), hash(c + 71.7)) - f);
            if (d < first) { second = first; first = d; } else if (d < second) second = d;
          }
          return second - first;
        }
        #endif
        #ifdef TIRE_MARKS
        // Explicit gradients remain valid inside the branch that skips distant marks.
        vec2 trackDx, trackDy;
        vec2 rutAt(vec2 p) { return textureGrad(uTracks, p / ${TRACK_SIZE.toFixed(1)}, trackDx, trackDy).rg; }
        // One coarse look around, as wide as all that the fine ones would read: nearly all the ground has never seen a tire.
        bool marked(vec2 p, float pixel) {
          float level = max(3.0, ceil(log2((pixel * 0.72 + 0.17) * ${(2 * TRACK_TEXELS / TRACK_SIZE).toFixed(1)})));
          if (level > ${TRACK_LEVELS.toFixed(1)}) return true;
          vec2 painted = textureLod(uTracks, p / ${TRACK_SIZE.toFixed(1)}, level).rg;
          return painted.r + painted.g > 0.0;
        }
        float rutHeight(vec2 p) { vec2 r = rutAt(p); return r.g * 0.05 - r.r * 0.09; }
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 upright = normalize(vGroundNormal);
        vec2 p = mod(vGroundPos.xz, ${PATTERN.toFixed(1)});
        float nearby = 1.0 - smoothstep(6.0, 40.0, vViewPosition.z);
        #ifdef BAKED_GROUND
        vec4 field = texture2D(uGroundMap, vGroundPos.xz / ${PATTERN.toFixed(1)});
        float large = field.x, fine = field.y;
        float ragged = (field.z + noise(uBorders, p, ${BORDERS.toFixed(1)}) * 0.5 - 0.75) * 0.7;
        #elif defined(FLAT_GROUND)
        float large = 0.5, fine = 0.5, ragged = 0.0;
        #else
        float large = noise(p, 46.0);
        float fine = noise(p, 410.0);
        // Noise on the borders, so that grounds interlock instead of fading evenly.
        float ragged = (noise(p, 300.0) + noise(p, ${BORDERS.toFixed(1)}) * 0.5 - 0.75) * 0.7;
        #endif
        // A noise whose grains get smaller than a pixel still shows, as blotches the size of what the card averages:
        // on a far slope that faces the eye, it fades to its mean before.
        float pixel = length(fwidth(vGroundPos)) * 0.7;
        fine = mix(0.5, fine, 1.0 - smoothstep(0.35, 0.9, pixel * ${(410 / PATTERN).toFixed(4)}));
        large = mix(0.5, large, 1.0 - smoothstep(0.35, 0.9, pixel * ${(46 / PATTERN).toFixed(4)}));
        float patches = large * 0.65 + fine * 0.35;
        // Sand cannot rest on a cliff: too steep means rock. But where there is nothing but sand, far from any stone, it
        // takes a real wall: the slip face of a dune stands at the very angle where sand stops sliding.
        float soft = 0.14 * (1.0 - smoothstep(0.0, 0.25, vSurface.x)) * (1.0 - smoothstep(0.0, 0.3, vSurface.z));
        float steep = 1.0 - smoothstep(0.62 - soft, 0.8 - soft, upright.y + ragged * (0.22 - soft));
        #ifdef SCULPT_GROUND
        // The soft material fills hollows first. Vary the level along the shore, not across the whole salt pan.
        float crest = max(vSculpt.x, 0.0), hollow = max(-vSculpt.x, 0.0);
        float broken = (large - 0.5) * 0.23 + ragged * 0.49;
        float rock = max(steep, smoothstep(0.29, 0.71, vSurface.x + broken + 0.15 * vSculpt.x));
        float salt = smoothstep(0.19, 0.76, vSurface.y + broken + 0.14 * hollow - 0.17 * crest) * (1.0 - rock);
        float gravel = smoothstep(0.22, 0.78, vSurface.z + ragged * 0.65 + 0.18 * hollow) * (1.0 - rock) * (1.0 - salt);
        #else
        float rock = max(steep, smoothstep(0.35, 0.65, vSurface.x + ragged * 0.5));
        float salt = smoothstep(0.3, 0.7, vSurface.y + ragged * 0.6) * (1.0 - rock);
        float gravel = smoothstep(0.25, 0.75, vSurface.z + ragged) * (1.0 - rock) * (1.0 - salt);
        #endif
        float sandy = (1.0 - rock) * (1.0 - salt) * (1.0 - gravel);

        float coverage = smoothstep(0.08, 0.91, vRoute.x + ragged * min(0.6, 3.0 * vRoute.x));
        #ifdef SCULPT_GROUND
        // Show the tar through the dust inside each lane. Respect a missing span, the median and genuine gaps.
        if (vRoute.z > 0.0) {
          float inside = smoothstep(0.1, 1.8, vRoute.z - abs(vRoute.y));
          coverage = max(coverage, smoothstep(0.025, 0.55, vRoute.x) * inside * (0.88 + 0.12 * salt));
        }
        #endif
        // The strip of ground between the two ways of a wide road.
        float strip = 1.35 * smoothstep(10.0, 10.8, vRoute.z);
        if (strip > 0.0) coverage *= smoothstep(strip - 0.35, strip, abs(vRoute.y) + 0.5 * ragged * strip);
        float asphalt = vRoute.z > 0.0 ? coverage : 0.0;
        sandy *= 1.0 - asphalt;
        vec2 rut = vec2(0.0);
        #ifdef TIRE_MARKS
        trackDx = dFdx(vGroundPos.xz) / ${TRACK_SIZE.toFixed(1)};
        trackDy = dFdy(vGroundPos.xz) / ${TRACK_SIZE.toFixed(1)};
        vec2 fromCenter = abs(vGroundPos.xz - uTrackCenter);
        float rutMask = 1.0 - smoothstep(${(TRACK_SIZE / 2 - 22).toFixed(1)}, ${(TRACK_SIZE / 2 - 11).toFixed(1)}, max(fromCenter.x, fromCenter.y));
        rutMask *= sandy + gravel * 0.5 + salt * 0.22 + asphalt * 0.44;
        // Ruts belong to the ground, not to the arch above it.
        rutMask *= smoothstep(0.3, 0.6, vGroundNormal.y);
        #ifdef LOCAL_MARKS
        if (rutMask > 0.0 && !marked(vGroundPos.xz, pixel)) rutMask = 0.0;
        if (rutMask > 0.0)
        #endif
          rut = rutAt(vGroundPos.xz) * rutMask;
        #endif

        #if !defined(NEAR_GROUND)
        float grain = 0.0;
        #elif defined(FLAT_GROUND)
        float grain = 0.5;
        #else
        float grain = hash(floor(p * 60.0)) * (1.0 - smoothstep(4.0, 16.0, vViewPosition.z));
        #endif
        #ifdef FLAT_GROUND
        float detail = 0.0;
        #elif defined(GROUND_LOD)
        float detail = 1.0 - smoothstep(160.0, ${RELIEF_END.toFixed(1)}, vViewPosition.z);
        #else
        float detail = 1.0;
        #endif
        // No ground is one colour: wide stretches lighter or darker, and on sand long drifts laid by the wind.
        #ifdef SAND_TONES
        vec4 stretch = texture2D(uGroundMap, vGroundPos.xz / ${(PATTERN * 12).toFixed(1)} + 0.37);
        float drifts = texture2D(uGroundMap, vec2(dot(vGroundPos.xz, uWind), dot(vGroundPos.xz, vec2(-uWind.y, uWind.x))) / vec2(${(PATTERN * 4).toFixed(1)}, ${(PATTERN * 0.35).toFixed(1)})).x;
        #else
        vec4 stretch = vec4(0.5);
        float drifts = 0.5;
        #endif
        float tone = clamp(patches + 1.1 * (stretch.x - 0.5) + 0.5 * (stretch.w - 0.5) + 0.6 * (drifts - 0.5), 0.0, 1.0);
        float lee = dot(upright.xz, uWind); // above 0, the slope looks downwind: sand slides there, smooth and pale
        // Wind ripples: how much of them a pixel still shows, and where it stands on one.
        float rippled = 0.0, phase = 0.0, train = 0.0, swell = 0.0;
        #ifndef FAR_GROUND
        {
          #ifdef BAKED_GROUND
          float bendy = field.w * 9.0;
          if (detail > 0.0) bendy += noise(uBends, p, ${BENDS.toFixed(1)}) * 1.6;
          #else
          float bendy = noise(p, 225.0) * 9.0 + noise(p, ${BENDS.toFixed(1)}) * 1.6;
          #endif
          phase = dot(vGroundPos.xz, uWind) * 15.0 + bendy;
          // They come and go with the drifts, and none holds on the side where the sand slides. Only a sea of dunes is
          // rippled all over: elsewhere the wind leaves them in sheets, with bare ground between. (Everywhere, at the
          // same strength, a low sun turns the desert into a ploughed field.)
          float cover = rippling(), sheets = smoothstep(0.85 - cover, 1.15 - cover, 0.55 * stretch.x + 0.45 * stretch.w + 0.35 * (drifts - 0.5));
          // (And where they are few they are low: packed, coarse sand does not hold the ripples a sea of dunes does.)
          rippled = (1.0 - smoothstep(0.5, 1.8, fwidth(phase))) * sandy * detail * sheets * (0.3 + 0.7 * smoothstep(0.3, 0.7, drifts)) * (1.0 - smoothstep(0.3, 0.55, lee)) * (0.5 + 0.5 * cover);
          #ifdef SCULPT_GROUND
          // Four metres between the long ribs. Keep them on exposed flanks when speed has blurred the finer ripples.
          train = dot(vGroundPos.xz, uWind) * 1.570796 + 2.4 * large + 1.6 * drifts + 0.18 * vGroundPos.y;
          float clearRoad = 1.0 - max(rut.r, rut.g);
          float swept = smoothstep(0.12, 0.61, vSculpt.y) * (1.0 - smoothstep(0.30, 0.54, lee));
          swell = (1.0 - smoothstep(0.6, 2.1, fwidth(train))) * detail * sandy * cover * swept * clearRoad;
          rippled *= (1.0 - 0.88 * smoothstep(12.0, 55.0, uDriveSpeed)) * (0.38 + 0.62 * swept);
          #endif
        }
        #endif
        vec3 warmSand = ${tones('warmSand', 'tone')}, pale = ${tones('gravel', 'patches')};
        vec3 ground = mix(${tones('sand', 'tone')}, warmSand, clamp(vSurface.w + 0.7 * (stretch.z - 0.5), 0.0, 1.0)) * (0.93 + 0.14 * grain);
        // Seen from above too, at noon: crests pale, hollows dark.
        ground *= 1.0 + 0.1 * rippled * sin(phase) + 0.1 * smoothstep(0.12, 0.45, lee) - 0.07 * smoothstep(0.05, 0.3, -lee);
        #ifdef SCULPT_GROUND
        ground *= 1.0 + sandy * (0.28 * crest - 0.19 * hollow + 0.09 * smoothstep(0.36, 0.55, lee));
        #ifndef FAR_GROUND
        ground *= 1.0 + swell * (0.085 * sin(train) - 0.025 * sin(train * 2.0));
        #endif
        #endif

        #ifndef NEAR_GROUND
        ground = mix(ground, pale * 0.85, gravel);
        #elif defined(BAKED_GROUND)
        vec2 stoneUV = vGroundPos.xz / 32.0;
        vec2 stoneDx = dFdx(stoneUV), stoneDy = dFdy(stoneUV);
        vec4 stones = vec4(0.5);
        if (nearby > 0.0)
          stones = textureGrad(uStoneMap, stoneUV, stoneDx, stoneDy);
        // Gravel shows many of the stones, sand only a few of them, and both in patches.
        float least = mix(mix(1.0, 0.72, smoothstep(0.4, 0.75, fine)), mix(0.3, 0.8, smoothstep(0.3, 0.7, patches)), gravel);
        float pebbles = smoothstep(least, least + 0.14, stones.z) * nearby * (1.0 - rock) * (1.0 - salt);
        ground = mix(ground, pale * 0.92, gravel);
        // A stone is paler than its ground, where the dust settles and the sun bleaches it: darker, it would read as a hole.
        if (pebbles > 0.0) {
          // (It takes the tint of the gravel of the place, never its darkness: where that gravel is dark, only the shade
          // of each stone would show, and the ground would look pitted.)
          vec3 stone = mix(ground, ${tones('gravel', 'stones.w')}, 0.3);
          stone *= dot(ground, vec3(0.3, 0.59, 0.11)) / max(dot(stone, vec3(0.3, 0.59, 0.11)), 0.001);
          ground = mix(ground, stone * (1.05 + 0.22 * stones.w), pebbles * 0.7);
        }
        #if NUM_DIR_LIGHTS > 0
        {
          // It stands on the ground and throws a shade away from the light. Seen from where the light comes, a stone hides its own shade.
          vec3 lightWay = (vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz;
          float thrown = nearby * (1.0 - rock) * (1.0 - salt) * (1.0 - pebbles) * clamp(0.5 - 1.5 * dot(lightWay.xz, (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xz), 0.0, 1.0);
          if (thrown > 0.0) {
            float behind = textureGrad(uStoneMap, stoneUV + lightWay.xz * (${(0.045 / 32).toFixed(6)} / max(lightWay.y, 0.3)), stoneDx, stoneDy).z;
            // (Not under the moon, which is low: every stone would throw a long black shade in a night without shadows.)
            ground *= 1.0 - 0.4 * thrown * smoothstep(least, least + 0.14, behind) * sunlit(vLight) * vClouded * (1.0 - smoothstep(0.0, 0.25, uNight));
          }
        }
        #endif
        #elif defined(FLAT_GROUND)
        ground = mix(ground, pale, gravel);
        #else
        float pebbles = smoothstep(0.58, 0.78, noise(p, 7000.0)) * nearby;
        ground = mix(ground, pale * (0.85 + 0.6 * pebbles * noise(p, 3100.0)), gravel);
        #endif
        #ifdef BAKED_GROUND
        {
          // What grows, seen from afar, is paint: a round tuft each, as long as the eye can tell them apart, and further
          // on the tint of a field of them. Whole districts are thick with it, others bare. The real tufts stand among them.
          vec4 growth = growing();
          if (growth.a > 0.0 && upright.y > 0.93) {
            float fields = smoothstep(0.3, 0.72, 0.7 * stretch.x + 0.3 * stretch.w + 0.25 * (large - 0.5)) * smoothstep(0.93, 0.985, upright.y) * (1.0 - rock) * (1.0 - asphalt) * (1.0 - salt);
            if (fields > 0.0) {
              // (The map of the loose stones, read forty times larger: discs of a metre, each with its rank and its shade.)
              // (Read one level sharper than the card would: a tuft stays a tuft half as far again.)
              #if defined(FAR_GROUND) && defined(SCULPT_GROUND)
              // Beyond the last visible tuft only the field colour remains. No stone-map lookup in this program.
              vec4 tuft = vec4(0.5);
              float told = 0.0;
              #else
              vec4 tuft = texture2D(uStoneMap, vGroundPos.xz / ${TUFTS.toFixed(1)}, -1.0);
              float told = 1.0 - smoothstep(1.0, 3.2, pixel * ${(1024 / TUFTS / 0.7).toFixed(3)});
              #ifdef SCULPT_GROUND
              told *= detail;
              tuft.w = mix(0.5, tuft.w, detail);
              #endif
              #endif
              float least = 1.0 - 0.56 * growth.a * fields;
              float grown = mix(0.17 * growth.a * fields, smoothstep(least - 0.1, least + 0.12, tuft.z), told) * smoothstep(18.0, 70.0, vViewPosition.z); // (close by, a disc of paint is seen flat: the real tufts stand there)
              // A tuft is a dome: its side toward the light is bright, the other one dark. Flat, it would be a stain.
              float lit = 1.0;
              #if NUM_DIR_LIGHTS > 0
              lit += told * clamp(-5.0 * dot(tuft.xy - 0.5, (vec4(directionalLights[0].direction, 0.0) * viewMatrix).xz), -0.5, 0.45);
              #endif
              ground = mix(ground, growth.rgb * (0.62 + 0.7 * tuft.w) * lit, min(grown, 0.92));
            }
          }
        }
        #endif
        float edge = 1.0;
        if (salt > 0.01) {
          #if defined(NEAR_GROUND) && !defined(FLAT_GROUND)
          if (vViewPosition.z < ${SALT_END.toFixed(1)}) {
            edge = mix(1.0, smoothstep(0.0, 0.07, cellEdge(p + (fine - 0.5) * 0.8, 330.0)), 1.0 - smoothstep(30.0, ${SALT_END.toFixed(1)}, vViewPosition.z));
            // Clay split again as it dried: small plates inside the large ones, with thin joints. Salt did not.
            float clay = cracked() * (1.0 - smoothstep(16.0, 55.0, vViewPosition.z));
            if (clay > 0.01) edge *= mix(1.0, 0.4 + 0.6 * smoothstep(0.0, 0.1, cellEdge(p + (fine - 0.5) * 0.25 + 17.0, 1180.0)), clay);
          }
          #endif
          // (A pan is not one white: wide stains of rose and of grey, where other salts came up.)
          ground = mix(ground, ${tones('salt', 'patches')} * (0.64 + 0.36 * edge) * mix(vec3(1.0), mix(vec3(1.07, 0.9, 0.86), vec3(0.88, 0.95, 1.04), smoothstep(0.35, 0.65, stretch.w)), smoothstep(0.25, 0.75, abs(stretch.z - 0.5) * 2.0 + 0.3 * (large - 0.5))), salt);
        }

        // Strata: each layer of rock has its own tint, and bends a little. The beds are not level either: they were
        // folded, and dip one way here, the other way half a kilometre on.
        float bed = vGroundPos.y + (large - 0.5) * 2.2
          + 11.0 * sin(dot(vGroundPos.xz, vec2(0.0071, 0.0043)) + 2.0 * sin(dot(vGroundPos.xz, vec2(-0.0019, 0.0031))))
          + 7.0 * sin(dot(vGroundPos.xz, vec2(-0.0037, 0.0083)));
        float layer = 0.0, thin = fwidth(bed); // and how many layers in a pixel
        vec3 rockSlope = vec3(0.0);
        float massive = 0.0, turned = 0.0; // how much of a wall of blocks this is, and how far the block here is turned aside
        if (rock > 0.01) {
          layer = bed * 0.6 + 0.9 * sin(bed * 0.23) + 0.45 * sin(bed * 0.61); // thick and thin
          thin *= abs(0.6 + 0.207 * cos(bed * 0.23) + 0.2745 * cos(bed * 0.61));
          #ifdef FLAT_GROUND
          float tint = 0.5, formation = 0.0, wall = 0.0, jointed = 1.0;
          vec2 facing = vec2(0.5);
          #else
          float tint = mix(hash(vec2(floor(layer), 3.7)), hash(vec2(floor(layer) + 1.0, 3.7)), smoothstep(0.55, 1.0, fract(layer)));
          // Beds come in formations, a few of them that share a tone: wide bands first, thin lines inside them.
          float formation = layer / 6.0 + 0.35 * sin(layer * 0.21);
          float banded = mix(hash(vec2(floor(formation), 9.1)), hash(vec2(floor(formation) + 1.0, 9.1)), smoothstep(0.8, 1.0, fract(formation)));
          // What stands upright is drawn on the two vertical planes, each where the cliff faces it.
          float wall = 1.0 - smoothstep(0.35, 0.6, upright.y), jointed = 1.0;
          vec2 facing = vec2(0.5);
          #if !defined(FAR_GROUND) || !defined(SCULPT_GROUND)
          if (wall > 0.0 || detail > 0.0) {
            facing = pow(abs(upright.xz) + 0.001, vec2(4.0));
            facing /= facing.x + facing.y;
          }
          #endif
          if (wall > 0.0) {
            // Hard beds stand as walls of massive rock, soft ones weather into slopes of thin beds: most are hard.
            float band = mod(floor(formation), 64.0);
            massive = smoothstep(0.28, 0.4, hash(vec2(band, 7.7))) * wall * stratified();
            #if !defined(FAR_GROUND) || !defined(SCULPT_GROUND)
            if (massive > 0.0) {
              vec3 onZ = vec3(0.0, 0.0, 1.0), onX = onZ;
              if (facing.x > 0.02) onZ = blocks(p.y, bed, pixel, band);
              if (facing.y > 0.02) onX = blocks(p.x, bed, pixel, band);
              // (A bulge turns the face towards the side it is on: which way that is depends on where the wall looks.)
              vec3 block = onZ * facing.x * vec3(sign(upright.x), 1.0, 1.0) + onX * facing.y * vec3(-sign(upright.z), 1.0, 1.0);
              // The bed a wall stands on shows as a dark line under it.
              float foot = (1.0 - smoothstep(0.0, 0.05 + thin * 0.25, fract(formation))) * (1.0 - smoothstep(0.5, 2.0, thin));
              turned = block.x * massive;
              jointed = (1.0 - 0.5 * massive * max(block.y, 0.7 * foot)) * mix(1.0, block.z, massive);
              #ifdef SCULPT_GROUND
              // Keep the great beds from afar. Dissolve the little joints before the lighter shader takes over.
              turned *= detail;
              jointed = mix(1.0, jointed, detail);
              #endif
            }
            #endif
          }
          // Thin beds hardly show in massive rock.
          tint = mix(banded, tint, 0.3 * (1.0 - 0.75 * massive));
          // Chains of old rock have hardly any beds: wide stretches of one tone, a little rougher from near.
          tint = mix(0.2 + 0.45 * stretch.x + 0.15 * stretch.w + 0.14 * (patches - 0.5) * (1.0 - smoothstep(1.0, 4.0, pixel)), tint, stratified());
          #endif
          vec3 stone = mix(${tones('rock', 'tint')}, ${tones('warmRock', 'tint')}, clamp(vSurface.w + 0.8 * stratified() * (hash(vec2(floor(formation), 5.3)) - 0.5), 0.0, 1.0));
          stone *= jointed;
          #ifdef SCULPT_GROUND
          stone *= 1.0 + 0.16 * crest - 0.28 * hollow;
          #endif
          float ore = minerals();
          if (ore > 0.0) {
            // Mineral country: every few beds a seam of another salt, some thick with it and some hardly touched.
            float seam = formation * 0.9 + 0.5, mixed = smoothstep(0.8, 1.0, fract(seam));
            vec3 hue = mix(mineral(hash(vec2(floor(seam), 2.9))), mineral(hash(vec2(floor(seam) + 1.0, 2.9))), mixed);
            float much = mix(hash(vec2(floor(seam), 6.1)), hash(vec2(floor(seam) + 1.0, 6.1)), mixed);
            stone = mix(stone, hue * (0.55 + 0.9 * tint) * jointed, 0.85 * ore * smoothstep(0.3, 0.6, much));
          }
          #ifndef FAR_GROUND
          if (detail > 0.0) {
            float up = mod(vGroundPos.y, ${PATTERN.toFixed(1)});
            vec3 alongZ = vec3(1.0, 0.0, 0.0), alongX = alongZ;
            if (facing.x > 0.02) alongZ = cliffSide(vec2(p.y, up), pixel, wall);
            if (facing.y > 0.02) alongX = cliffSide(vec2(p.x, up), pixel, wall);
            stone *= mix(1.0, alongZ.x * facing.x + alongX.x * facing.y, detail);
            rockSlope = detail * vec3(alongX.y * facing.y, alongZ.z * facing.x + alongX.z * facing.y, alongZ.y * facing.x);
          }
          #endif
          // Blown sand settles on the flat parts, mixed with what falls from the rock: it takes some of its colour.
          // (Pure sand up there is much paler than the wall under it, and reads as snow, by night above all.)
          float dusted = smoothstep(0.86, 0.97, vGroundNormal.y) * (0.35 + 0.5 * fine);
          ground = mix(ground, mix(stone, mix(ground, stone, 0.4), dusted), rock);
        }
        #ifdef SCULPT_GROUND
        #ifndef LEAN_GROUND
        if (vRoute.w < 0.0) {
          // Basalt keeps a cold black core between the copper seams. Leave the caps white.
          float lava = min(1.0, -vRoute.w * (1.45 + 0.45 * vRoute.w)) * (1.0 - salt);
          vec3 crust = basaltTone * (0.6 + 0.65 * fine + 0.45 * large) * (1.0 - 0.34 * hollow);
          crust += vec3(0.085, 0.022, 0.009) * smoothstep(0.62, 0.85, patches) * smoothstep(0.3, 0.84, stretch.z);
          ground = mix(ground, crust, lava);
        }
        #endif
        float sap = 0.0;
        #ifndef LEAN_GROUND
        if (vSculpt.z > 0.0) sap = weedVein(ground, vSculpt.z * (1.0 - coverage), hollow, large, fine, pixel);
        #endif
        #elif !defined(LEAN_GROUND)
        ground = mix(ground, vec3(0.05, 0.043, 0.042) * (0.7 + 0.8 * fine), max(-vRoute.w, 0.0));
        #endif
        float brine = 0.0;
        #ifndef LEAN_GROUND
        float wet = max(vRoute.w, 0.0);
        if (wet > 0.0) {
          // Standing water. Around an oasis it is mud. On a pan it is brine, clear over white salt: turquoise where it
          // is a hand deep, darker further in, and a rim of fresh crust where it dries.
          float pan = smoothstep(0.4, 0.75, vSurface.y) * (1.0 - asphalt);
          ground = mix(ground, vec3(0.15, 0.084, 0.044) * (0.72 + fine), wet * (1.0 - pan));
          if (pan > 0.0) {
            float deep = wet * ${(1 / LAGOON).toFixed(3)} + 0.1 * ragged;
            brine = pan * smoothstep(0.1, 0.15, deep);
            ground = mix(ground, ${tones('salt', '1.0')} * 1.12, 0.75 * pan * smoothstep(0.0, 0.1, deep) * (1.0 - brine));
            // (A hand of water: the crust shows through it near the shore, and goes dark further in.)
            ground = mix(ground, mix(vec3(0.16, 0.44, 0.4), vec3(0.012, 0.16, 0.24), smoothstep(0.15, 0.8, deep)), brine * (0.5 + 0.5 * smoothstep(0.15, 0.6, deep)));
          }
        }
        #endif
        if (coverage > 0.0) {
          float across = abs(vRoute.y);
          float width = abs(vRoute.z);
          if (vRoute.z < 0.0) {
            float track = 1.0 - smoothstep(0.24, 0.62 + pixel, abs(across - 1.0));
            // Packed earth: lighter than the gravel, darker than the sand of the same desert.
            vec3 earth = mix(pale, warmSand, 0.5);
            ground = mix(ground, earth * (0.8 + fine * 0.5 - 0.36 * track), coverage);
          } else {
            vec3 tar = vec3(0.105, 0.102, 0.1) * (0.64 + 0.48 * fine + 0.27 * large + 0.31 * grain);
            #if defined(NEAR_GROUND) && !defined(FLAT_GROUND)
            if (nearby > 0.0) {
              float crack = abs(noise(p + (ragged + grain * 0.08) * 0.41, 320.0) - 0.5);
              crack += 0.18 * max(0.0, 0.58 - fine);
              tar *= 1.0 - 0.58 * (1.0 - smoothstep(0.0, 0.016 + pixel * 0.1, crack)) * nearby;
            }
            #endif
            float runway = step(18.0, width);
            float divided = step(11.0, width) * (1.0 - runway);
            float aa = min(0.6, pixel * 0.6);
            float lineWidth = 0.09 + 0.25 * runway;
            float shoulder = 1.0 - smoothstep(0.04, 0.17 + aa, abs(across - width + 1.0));
            float centre = 1.0 - smoothstep(0.03, lineWidth + aa, abs(across - 6.5 * divided));
            float along = vGroundPos.z + 0.67 * vGroundPos.x;
            float dash = step(0.45, fract(along / (10.0 + 14.0 * runway)));
            vec3 paint = mix(vec3(0.88, 0.59, 0.17), vec3(0.86, 0.83, 0.76), max(runway, shoulder));
            float wear = smoothstep(0.23, 0.63, fine + ragged + grain * 0.3);
            float marks = max(shoulder, centre * dash) * wear * 0.83 / (1.0 + aa * 6.0);
            ground = mix(ground, mix(tar, paint, marks), coverage);
          }
        }
        #if defined(BAKED_GROUND) && !defined(FAR_GROUND)
        // (Only where a veil can show: on flat ground that is not rock, down the lanes where the drifts lie.)
        if (uCreep.y > 0.0 && detail > 0.0 && drifts > 0.3 && rock < 1.0 && upright.y > 0.8) {
          // Sand the wind drives along the ground, across the road too: thin wisps that run down the lanes where the drifts lie.
          vec2 run = vec2(dot(vGroundPos.xz, uCreepWay), dot(vGroundPos.xz, vec2(-uCreepWay.y, uCreepWay.x)));
          float veil = textureLod(uGroundMap, (run - vec2(uCreep.x, uCreepSlip)) / vec2(${CREEP[0].toFixed(2)}, ${CREEP[1].toFixed(2)}), log2(max(1.0, pixel * ${(1024 / CREEP[1]).toFixed(1)}))).x * drifts;
          // (On the tar only the thickest of them show, and thinly: the road stays a road.)
          veil = smoothstep(0.3 + 0.14 * asphalt, 0.52 + 0.14 * asphalt, veil) * uCreep.y * detail * (1.0 - rock) * smoothstep(0.8, 0.96, upright.y);
          veil *= gustAt(vGroundPos.xz) * (1.0 - brine);
          #ifdef SCULPT_GROUND
          veil *= 0.45 + vSculpt.y;
          #endif
          ground = mix(ground, ${tones('sand', '1.0')} * 1.06, veil * (0.3 + 0.15 * asphalt));
        }
        #endif
        ground *= 1.0 - (0.3 + 0.6 * asphalt) * rut.r + 0.06 * rut.g;
        float lake = 0.0;
        damp = 0.0;
        #ifndef LEAN_GROUND
        damp = uAir.x;
        if (uShower.w > 0.0) damp = max(damp, uShower.w * smoothstep(uShower.z, uShower.z * 0.6, distance(vGroundPos.xz, uShower.xy)));
        if (uLake.w > 0.0) {
          vec2 off = vGroundPos.xz - uLake.xy;
          float turn = atan(off.x, off.y), shore = uLake.z * (0.82 + 0.18 * sin(turn * 3.0 + 1.0) * sin(turn * 5.0));
          lake = uLake.w * smoothstep(shore, shore * 0.86, length(off));
          damp = max(damp, lake * 0.9);
        }
        lake = max(lake, brine);
        #endif
        ground *= 1.0 - damp * (0.44 + 0.12 * asphalt - 0.16 * rock); // sand drinks and goes dull, a road turns black
        // By night a wall is a dark mass against the sky: the moon is low, it would take its light full on and be the
        // brightest thing in sight.
        if (uNight > 0.0) ground *= 1.0 - 0.6 * uNight * smoothstep(0.95, 0.6, upright.y);
        diffuseColor.rgb = ground;`)
      .replace('#include <opaque_fragment>', `
        float far = length(vViewPosition);
        #ifdef SCULPT_GROUND
        if (sap > 0.0) {
          float pulse = 0.84 + 0.16 * sin(1.45 * uSurfaceTime + 4.0 * large);
          outgoingLight += vec3(0.18, 0.009, 0.085) * sap * pulse * smoothstep(0.0, 0.6, uNight);
        }
        #ifdef NEAR_GROUND
        if (far < 18.0 && uDriveSpeed < 24.0 && pixel < 0.045 && uNight < 0.3) {
          float visible = (1.0 - smoothstep(6.0, 18.0, far)) * (1.0 - smoothstep(0.012, 0.045, pixel)) * (1.0 - smoothstep(5.0, 24.0, uDriveSpeed));
          // Direct light already includes the local shadow, the clouds and the shade of the relief.
          float bright = min(0.65, dot(reflectedLight.directDiffuse, vec3(0.45, 0.46, 0.09)));
          float dust = min(1.0, sandy + 0.4 * gravel + salt) * (1.0 - coverage) * (1.0 - damp) * (1.0 - lake);
          vec3 toEye = (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz;
          outgoingLight += vec3(1.0, 0.88, 0.65) * bright * visible * dust * quartz(p, toEye, uSun, pixel) * (1.0 - smoothstep(0.0, 0.3, uNight));
        }
        #endif
        #endif
        bool hot = uAir.z > 0.0 && far > 70.0;
        if (hot || damp > 0.2 || lake > 0.0) {
          // Hot air bends the sky onto the flat ground far away, and puddles hold it when it has rained.
          vec3 away = (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz;
          float level = smoothstep(0.9965, 0.9995, upright.y);
          float mirror = 0.0;
          vec3 seen = -away;
          if (hot) {
            #ifdef SCULPT_GROUND
            float heat = uAir.z * max(0.8 * asphalt, max(0.75 * salt, 0.58 * sandy * rippling())) * vClouded * sunlit(vLight);
            mirror = hotAir(vGroundPos.xz, seen, away.y, far, heat, level);
            #else
            float shimmer = 0.006 * sin(vGroundPos.x * 0.21 + uAir.w * 5.0) + 0.004 * sin(vGroundPos.z * 0.33 - uAir.w * 7.0);
            mirror = uAir.z * smoothstep(0.034, 0.016, away.y + shimmer) * smoothstep(70.0, 210.0, far) * level * max(vRoute.z > 0.0 ? vRoute.x : 0.0, 0.75 * vSurface.y);
            #endif
          }
          if (damp > 0.2) {
            float grazing = 1.0 - max(away.y, 0.0);
            // A wet road is a film of water: nothing from above, the whole sky from the side.
            mirror = max(mirror, smoothstep(0.2, 0.7, damp) * asphalt * (0.05 + 0.5 * pow(grazing, 7.0)) * smoothstep(0.9, 0.98, upright.y));
            float pool = smoothstep(0.35, 0.8, damp) * level * smoothstep(${(PUDDLE - 0.03).toFixed(2)}, ${(PUDDLE + 0.03).toFixed(2)}, puddle(vGroundPos.xz) + 0.07 * (puddle(vGroundPos.zx * 6.3) - 0.5) * smoothstep(120.0, 40.0, far)) * smoothstep(170.0, 50.0, far);
            if (pool > 0.0) {
              if (uRain > 0.02 && far < 34.0) {
                float rings = uRain * smoothstep(34.0, 12.0, far) * (ring(vGroundPos.xz * 2.6, uAir.w * 1.5) + ring(vGroundPos.xz * 3.7 + 9.0, uAir.w * 1.9));
                seen.y += 0.28 * rings;
                outgoingLight *= 1.0 + 0.35 * pool * rings;
              }
              outgoingLight *= 1.0 - 0.45 * pool;
              mirror = max(mirror, pool * (0.12 + 0.62 * pow(grazing, 5.0)));
            }
          }
          if (lake > 0.0) { // a hand of water: its own colour from above, the sky broken by ripples from the side
            #ifdef SCULPT_GROUND
            vec3 wave = waterSlope(vGroundPos.xz, pixel, far);
            vec3 reflected = reflect(-away, wave);
            float ripple = (reflected.y - away.y) * 4.0;
            vec3 up = normalize(reflected + vec3(0.0, mix(0.16, 0.36, brine), 0.0));
            #else
            vec2 w = vGroundPos.xz * 5.3;
            float ripple = sin(w.x + uAir.w * 1.9 + sin(w.y * 0.7)) * sin(w.y * 1.3 - uAir.w * 1.4 + sin(w.x * 0.6)) * smoothstep(70.0, 6.0, far) * (1.0 - 0.7 * brine);
            // (Brine is milky with salts: it keeps its colour from the side, and what it mirrors is the blue higher up.)
            vec3 up = normalize(vec3(-away.x, abs(away.y) + mix(0.16, 0.44, brine) + 0.12 * ripple, -away.z));
            #endif
            vec3 sky = horizon(up) * mix(vec3(1.0), vec3(0.3, 0.55, 0.86), smoothstep(0.1, 0.42, up.y));
            // (Brine is clear: what shows from above is the pale floor under it, not the dark of deep water.)
            vec3 body = mix(vec3(0.05, 0.13, 0.15) * (0.35 + dot(outgoingLight, vec3(0.6))), outgoingLight, brine);
            vec3 water = mix(body, sky, mix(0.42, 0.08, brine) + mix(0.45, 0.4, brine) * pow(1.0 - max(away.y, 0.0), 4.0) + 0.1 * ripple);
            #ifdef SCULPT_GROUND
            float sunPath = smoothstep(0.985, 0.9998, dot(reflected, uSun)) * sunlit(vLight) * vClouded;
            water += uGlow * sunPath * (1.0 - uNight) * 0.66;
            #endif
            outgoingLight = mix(outgoingLight, water, smoothstep(0.0, 0.7, lake) * 0.94);
          }
          if (mirror > 0.0) outgoingLight = mix(outgoingLight, horizon(normalize(seen)), mirror * (1.0 - lake));
        }
        #include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        #ifdef LAB_VIEW
        if (uView > 0.5) {
          vec3 shown = diffuseColor.rgb;
          if (uView > 1.5) shown = (vec4(normal, 0.0) * viewMatrix).xyz * 0.5 + 0.5;
          if (uView > 2.5) shown = vec3(sunlit(vLight) * vClouded);
          if (uView > 3.5) shown = vec3(rock, salt, gravel);
          #ifdef USE_FOG
          if (uView > 4.5) shown = vec3(fogFactor);
          #endif
          if (uView > 5.5) shown = vec3(max(vSculpt.x, 0.0), 0.19 * vSculpt.y, max(-vSculpt.x, 0.0));
          if (uView > 6.5) shown = vec3(vSculpt.z, 0.0, 0.42 * vSculpt.z);
          gl_FragColor = vec4(pow(shown, vec3(0.4545)), 1.0);
        }
        #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 slope = vec2(0.0);
          #ifndef FAR_GROUND
          // Wind ripples, faded out before they get smaller than a pixel.
          // (As deep whatever the look makes of the slopes of the sand, see below.)
          if (rippled > 0.0) slope = uWind * (cos(phase) + 0.35 * cos(phase * 2.0 + 0.8)) * 0.2 * rippled * uSandRelief * (1.0 - max(rut.r, rut.g));
          #ifdef SCULPT_GROUND
          if (swell > 0.0) slope += uWind * (cos(train) - 0.48 * cos(train * 2.0)) * 0.094 * swell * uSandRelief;
          #endif
          #endif
          #ifdef NEAR_GROUND
          // Stones and rough rock.
          float rough = (gravel * 0.5 + rock * 0.7) * nearby;
          #ifdef BAKED_GROUND
          // (Under the moon, which is low, each of them would have a side as dark as a hole.)
          slope += (stones.xy * 2.0 - 1.0) * max(rough * 0.5, pebbles * 0.25 * (1.0 - asphalt)) * (1.0 - 0.5 * uLow) * (1.0 - 0.75 * smoothstep(0.0, 0.25, uNight));
          // A stone drawn flat would show the side a real one hides behind itself, and read as a pit when the light comes
          // from behind the eye: what is seen of a stone is the side that faces the eye.
          if (pebbles > 0.0) slope -= (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xz * (pebbles * 0.3 * (1.0 - asphalt) * (1.0 - 0.45 * uLow) * (1.0 - 0.8 * smoothstep(0.0, 0.25, uNight)));
          #elif !defined(FLAT_GROUND)
          if (rough > 0.01) {
            float d = 0.06;
            float n0 = noise(p, 7000.0), n1 = noise(p, 2100.0);
            slope += vec2(noise(p + vec2(d, 0.0), 7000.0) - n0, noise(p + vec2(0.0, d), 7000.0) - n0) * rough * 0.9;
            slope += vec2(noise(p + vec2(d, 0.0), 2100.0) - n1, noise(p + vec2(0.0, d), 2100.0) - n1) * rough * 2.5;
          }
          #endif
          #endif
          #ifdef TIRE_MARKS
          const float e = 0.085;
          #ifdef LOCAL_MARKS
          if (rutMask > 0.0)
          #endif
            slope += vec2(rutHeight(vGroundPos.xz + vec2(e, 0.0)) - rutHeight(vGroundPos.xz - vec2(e, 0.0)),
                          rutHeight(vGroundPos.xz + vec2(0.0, e)) - rutHeight(vGroundPos.xz - vec2(0.0, e))) / (2.0 * e) * rutMask * (1.0 - asphalt);
          #endif
          vec3 worldNormal = upright;
          float cliff = rock * (1.0 - smoothstep(0.55, 0.85, worldNormal.y));
          // Sand tells its slopes apart more than the light alone would: the upright part of what the light sees is cut down.
          // (A dune climbs at ten degrees: lit as it stands, its two sides hardly differ, and it reads as a swell.)
          worldNormal.y *= mix(1.0, uSandRelief, sandy);
          if (cliff > 0.0) { // ledges catch the light, joints below them stay dark
            float level = fract(layer), joint = smoothstep(1.0 - clamp(thin * 1.5, 0.08, 0.5), 1.0, level);
            worldNormal.y += cliff * mix(0.5 - level, 0.5, joint) * 0.55 * (1.0 - smoothstep(0.3, 1.0, thin)) * (1.0 - 0.6 * massive);
            // Each block of a massive wall faces its own way: turned about the upright.
            worldNormal.xz += turned * cliff * vec2(-worldNormal.z, worldNormal.x);
          }
          worldNormal = normalize(worldNormal - vec3(slope.x, 0.0, slope.y) * (1.0 - cliff) - rockSlope * cliff);
          normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
        }`)
      .replace('#include <lights_fragment_maps>', render.diffuse ? '#include <lights_fragment_maps>' : `
        #ifdef USE_ENVMAP
        // As rough as can be: it mirrors the sky from the same place, as blurred, as the light it gets from it.
        vec3 around = getIBLIrradiance(geometryNormal);
        // Grey tar would take the pure blue of the sky in the shade, and a shadow on the road would read as paint.
        if (asphalt > 0.0) around = mix(around, vec3(dot(around, vec3(0.3, 0.59, 0.11))), 0.55 * asphalt);
        // Pale sand too: a whole valley in the shade of a hill would read as snow. Red sand turns violet, and stays so.
        float snowy = (1.0 - rock) * (1.0 - salt) * (1.0 - asphalt) * smoothstep(0.25, 0.45, diffuseColor.b / max(diffuseColor.r, 0.001));
        if (snowy > 0.0) around = mix(around, dot(around, vec3(0.3, 0.59, 0.11)) * vec3(1.18, 0.92, 1.02), 0.6 * snowy);
        // And salt: the shade of a post on a white pan would be a stroke of blue paint.
        if (salt > 0.0) around = mix(around, dot(around, vec3(0.3, 0.59, 0.11)) * vec3(1.06, 0.96, 1.06), 0.6 * salt);
        iblIrradiance += around;
        radiance += around * RECIPROCAL_PI;
        #endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        #ifndef LEAN_GROUND
        if (uLow > 0.0) {
          // Looking at the low sun, its light comes through the edges of the dunes.
          vec3 toEye = (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz;
          float edgeOn = pow(1.0 - max(dot(normalize(vViewPosition), normal), 0.0), 4.0);
          float against = pow(max(dot(-toEye, uSun), 0.0), 3.0);
          reflectedLight.directDiffuse += uGlow * diffuseColor.rgb * (1.3 * uLow * edgeOn * against * sunlit(vLight) * (1.0 - rock));
        }
        #endif`);
  };
  return material;
}
