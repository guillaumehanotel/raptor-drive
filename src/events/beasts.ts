import * as THREE from 'three';
import { fetchModel } from '../loading';
import { linkSky } from '../sky';

export const FAUNA_FILE = 'fauna.bin';
export type Species = 'horse' | 'coyote' | 'jackal' | 'fennec' | 'dog' | 'oryx' | 'gazelle' | 'goat' | 'vicuna' | 'camel' | 'kangaroo' | 'meerkat';
export type Gait = 'walk' | 'run' | 'idle' | 'eat';
interface Sheet { vertices: number; frames: number; low: number[]; high: number[]; eye: number[]; near: number[]; far: number[]; color: number; poses: number }
interface Header { gaits: Record<Gait, number>; species: Record<Species, Sheet> }
interface Animal { sheet: Sheet; parts: { geometry: THREE.BufferGeometry; material: THREE.Material; depth: THREE.Material }[] }

const animals = new Map<Species, Animal>();
let gaits: Record<Gait, number> = { walk: 12, run: 12, idle: 4, eat: 4 };
const FIRST: Record<Gait, number> = { walk: 0, run: 0, idle: 0, eat: 0 };

/** Every pose was computed by tools/build-fauna.mjs: one texture per species, one row per pose. */
export async function loadBeasts(): Promise<void> {
  let bytes: ArrayBuffer;
  try { bytes = await fetchModel(FAUNA_FILE); } catch (error) { console.warn('No animals', error); return; }
  const length = new DataView(bytes).getUint32(0, true), header: Header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length))), start = 4 + length;
  gaits = header.gaits;
  let row = 0;
  for (const gait of Object.keys(gaits) as Gait[]) { FIRST[gait] = row; row += gaits[gait]; }
  for (const [name, sheet] of Object.entries(header.species) as [Species, Sheet][]) {
    const poses = new THREE.DataTexture(new Uint16Array(bytes, start + sheet.poses, sheet.vertices * sheet.frames * 4), sheet.vertices, sheet.frames, THREE.RGBAIntegerFormat, THREE.UnsignedShortType);
    poses.internalFormat = 'RGBA16UI';
    poses.needsUpdate = true;
    const uniforms = { uPoses: { value: poses }, uBeastLow: { value: new THREE.Vector3(...sheet.low) }, uBeastSpan: { value: new THREE.Vector3(...sheet.high.map((h, k) => h - sheet.low[k])) } };
    const place = new THREE.BufferAttribute(new Float32Array(sheet.vertices * 3), 3), color = new THREE.BufferAttribute(new Uint8Array(bytes, start + sheet.color, sheet.vertices * 4), 4, true);
    const posed = (material: THREE.Material, lit: boolean) => {
      material.onBeforeCompile = (shader) => {
        if (lit) linkSky(shader);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `${VERTEX}\n${shader.vertexShader}`
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = beastNormal();')
          .replace('#include <begin_vertex>', `vec3 transformed = beastPoint();${lit ? '\n vCoat = coat.rgb * coat.rgb * tint.rgb; vRest = transformed;' : ''}`);
        if (lit) shader.fragmentShader = `varying vec3 vCoat, vRest;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
          float fur = fract(sin(dot(floor(vRest.zy * vec2(26.0, 60.0)), vec2(12.99, 78.23))) * 43758.5);
          diffuseColor.rgb = vCoat * (0.86 + 0.22 * fur);`);
      };
      material.customProgramCacheKey = () => `beast-${lit}`;
      return material;
    };
    const material = posed(new THREE.MeshLambertMaterial(), true), depth = posed(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false);
    animals.set(name, { sheet, parts: [sheet.near, sheet.far].map(([at, count]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', place);
      geometry.setAttribute('coat', color);
      geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes, start + at, count), 1));
      return { geometry, material, depth };
    }) });
  }
}
const VERTEX = `
  uniform highp usampler2D uPoses;
  uniform vec3 uBeastLow, uBeastSpan;
  attribute vec4 coat, pose, tint;
  varying vec3 vCoat, vRest;
  vec3 beastPoint() {
    vec3 a = vec3(texelFetch(uPoses, ivec2(gl_VertexID, int(pose.x)), 0).xyz), b = vec3(texelFetch(uPoses, ivec2(gl_VertexID, int(pose.y)), 0).xyz);
    return uBeastLow + uBeastSpan * mix(a, b, pose.z) / 65535.0;
  }
  vec3 beastNormal() {
    uint packed_ = texelFetch(uPoses, ivec2(gl_VertexID, int(pose.x)), 0).w;
    vec2 e = vec2(float(packed_ >> 8), float(packed_ & 255u)) / 255.0 * 2.0 - 1.0;
    vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
    if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0);
    return normalize(n);
  }`;

export const beast = (name: Species): Animal | undefined => animals.get(name);
export const SPECIES = () => [...animals.keys()];
export const eyeOf = (name: Species): number[] => animals.get(name)?.sheet.eye ?? [0, 1, 0.5];

/** Rows of the texture for a moment of a gait: `turn` in cycles. */
export function poseOf(gait: Gait, turn: number, target: number[]): number[] {
  const n = gaits[gait], at = (((turn % 1) + 1) % 1) * n, a = Math.floor(at) % n;
  target[0] = FIRST[gait] + a; target[1] = FIRST[gait] + (a + 1) % n; target[2] = at - Math.floor(at); target[3] = 0;
  return target;
}
