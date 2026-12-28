import * as THREE from 'three';
import { link, receiveVolume, type Mood } from '../architecture/material';
import { CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import type { Packs } from '../architecture/clay/pack';
import { smoothstep } from '../noise';

/** What the lamps of the harbour throw on a surface: amber, never orange. The town's own floors, the shine of its stones, the halo of its lamps. */
const AMBER = 'vec3(1.0, 0.55, 0.235)';
/** Shared by every material of the harbour: what the salt sends back under the hulls at nightfall. */
const BOUNCE = 'vec3(0.225, 0.175, 0.33)';
export const GLINTS = 8;
/** The nearest lamps: where, and how strong. */
export const shine = { uGlints: { value: Array.from({ length: GLINTS }, () => new THREE.Vector4()) } };
/** The great ship in the world: where its stem is (x, z), the way it goes (cos, sin); then the height of its keel. */
const keel = { uShip: { value: new THREE.Vector4(0, 0, 1, 0) }, uKeel: { value: 1e6 } };
export function berth(x: number, y: number, z: number, yaw: number): void { keel.uShip.value.set(x, z, Math.cos(yaw), Math.sin(yaw)); keel.uKeel.value = y; }

/** The whole market shines up on the belly of the ship, and the salt sends the evening back to it: it is never a black hole over the town. */
const WASH = `{ vec2 off = vPlace.xz - uShip.xy; float along = off.x * uShip.z - off.y * uShip.w, beside = off.x * uShip.w + off.y * uShip.z, up = vPlace.y - uKeel;
        float skin = smoothstep(-1.5, 0.0, up) * (1.0 - smoothstep(11.3, 12.6, abs(beside))) * smoothstep(-4.0, 0.0, along) * (1.0 - smoothstep(122.0, 126.0, along)) * smoothstep(0.02, 0.3, dot(facing.xz, uShip.wz) * sign(beside) - facing.y * 0.6), lamps = max(0.0, uPower - 0.22);
        float market = exp(-pow((along - 17.0) / 19.0, 2.0)) + 0.8 * exp(-pow((along - 60.0) / 15.0, 2.0)) + 0.35;
        float low = 1.0 - smoothstep(1.0, 17.0, up), pool = 0.82 + 0.5 * (broad.g - 0.5);
        outgoingLight += diffuseColor.rgb * skin * (lamps * (vec3(1.0, 0.6, 0.34) * market * pool * (0.22 + 0.62 * low) * step(0.0, beside) + vec3(0.3, 0.24, 0.42) * (0.4 + 0.4 * low))
#if NUM_DIR_LIGHTS > 0
 + directionalLights[0].color * vec3(1.0, 0.88, 0.78) * (1.0 - MOONISH) * max(0.0, inverseTransformDirection(directionalLights[0].direction, viewMatrix).y) * (0.05 + 0.08 * low)
#endif
); }`;

/** The paint of the towns, with the light of this one: softer lamps, a violet shade that is never black, a finer weave. */
export function tame(material: THREE.Material, name: string): void {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, keel);
    shader.fragmentShader = `uniform vec4 uShip; uniform float uKeel;\n${shader.fragmentShader}`.replaceAll('vec3(1.0, 0.44, 0.12)', AMBER)
      .replace('vec4(CLOTH, 0.42, 0.42, 0.6)', 'vec4(CLOTH, 0.15, 0.15, 0.3)').replace('vec4(METAL, 1.1, 1.1, 0.4)', 'vec4(METAL, 2.3, 2.3, 0.3)').replace('paint *= mix(1.0, value, 0.9) * mix(vec3(1.0), drift, 0.7)', 'paint *= mix(1.0, value, 0.55) * mix(vec3(1.0), drift, 0.6)')
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${BOUNCE} * max(0.0, uPower - 0.22) * (1.0 - around.z) * (1.0 - 0.6 * min(1.0, around.w * around.w * 2.0));
      ${name === 'wall' ? WASH : ''}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `jpl-${name}-harbour`;
}

/** What stands on the floor and what hangs over it, drawn once from above: red, the shade at the foot of things; green, the pools of light under the lamps. `uTouchAt`: its corner in the world, its sizes. */
const underfoot = { uTouch: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) as THREE.Texture }, uTouchAt: { value: new THREE.Vector4(0, 0, 1, 1) } };
underfoot.uTouch.value.needsUpdate = true;
const TOUCH = 0.09;
/** `x`, `z`, `wide`, `long`: the square, in the frame of the town. `level`: its floor. */
export function touchdown({ x, z, wide, long }: { x: number; z: number; wide: number; long: number }, meshes: readonly THREE.Mesh[], frame: THREE.Matrix4, lamps: readonly Flame[], level: (x: number, z: number) => number, origin: THREE.Vector3): void {
  const w = Math.round(wide / TOUCH), h = Math.round(long / TOUCH), hard = new Float32Array(w * h), pools = new Float32Array(w * h), floors = new Map<number, number>(), v = new THREE.Vector3(), to = new THREE.Matrix4();
  const floor = (px: number, pz: number): number => { const i = Math.round(px / 0.4), j = Math.round(pz / 0.4), name = i * 4096 + j; let y = floors.get(name); if (y === undefined) floors.set(name, y = level(i * 0.4, j * 0.4)); return y; };
  for (const mesh of meshes) {
    const { attributes: { position, traits }, index } = mesh.geometry, low = new Uint8Array(position.count), at = new Float32Array(position.count * 2); to.multiplyMatrices(frame, mesh.matrixWorld);
    // Sand lies on the floor, it does not stand on it.
    for (let k = 0; k < position.count; k++) { v.fromBufferAttribute(position, k).applyMatrix4(to); at[k * 2] = (v.x - x) / TOUCH; at[k * 2 + 1] = (v.z - z) / TOUCH; const up = v.y - floor(v.x, v.z); low[k] = +(up > -0.25 && up < 0.24 && !(traits && Math.round(traits.getX(k) * 16) === 14)); }
    if (index) for (let k = 0; k < index.count; k++) {
      const a = index.getX(k), c = index.getX(k % 3 === 2 ? k - 2 : k + 1); if (!low[a] || !low[c]) continue;
      const dx = at[c * 2] - at[a * 2], dz = at[c * 2 + 1] - at[a * 2 + 1], n = Math.min(60, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)))) + 1;
      for (let q = 0; q <= n; q++) { const i = Math.floor(at[a * 2] + (dx * q) / n), j = Math.floor(at[a * 2 + 1] + (dz * q) / n); if (i > 1 && j > 1 && i < w - 2 && j < h - 2) hard[j * w + i] = 1; }
    }
  }
  const soft = (from: Float32Array, r: number): Float32Array => { let one = from; for (const [step, count, line, lines] of [[1, w, w, h], [w, h, 1, w], [1, w, w, h], [w, h, 1, w]]) { const next = new Float32Array(one.length); for (let l = 0; l < lines; l++) { let sum = 0; const own = l * line; for (let k = -r; k < count; k++) { if (k + r < count) sum += one[own + (k + r) * step]; if (k - r - 1 >= 0) sum -= one[own + (k - r - 1) * step]; if (k >= 0) next[own + k * step] = sum / (2 * r + 1); } } one = next; } return one; };
  const near = soft(hard, 1), wideShade = soft(hard, 7);
  for (const { x: lx, y, z: lz } of lamps) {
    const up = y - floor(lx, lz); if (up < 0.4 || up > 5.5) continue;
    const r = 0.4 + 0.3 * up, power = 1 / (1 + 0.2 * up * up), ci = (lx - x) / TOUCH, cj = (lz - z) / TOUCH, reach = (2.2 * r) / TOUCH;
    for (let j = Math.max(1, Math.floor(cj - reach)); j < Math.min(h - 1, cj + reach); j++) for (let i = Math.max(1, Math.floor(ci - reach)); i < Math.min(w - 1, ci + reach); i++) pools[j * w + i] += power * Math.exp(-(((i - ci) ** 2 + (j - cj) ** 2) * TOUCH * TOUCH) / (r * r));
  }
  const data = new Uint8Array(w * h * 2); for (let k = 0; k < w * h; k++) { data[k * 2] = 255 * Math.min(1, 0.5 * near[k] + 3.6 * wideShade[k]); data[k * 2 + 1] = 255 * (1 - Math.exp(-0.7 * pools[k])); }
  // Nothing is said beyond its edges.
  for (let i = 0; i < w; i++) for (const j of [0, h - 1]) data.fill(0, (j * w + i) * 2, (j * w + i) * 2 + 2); for (let j = 0; j < h; j++) for (const i of [0, w - 1]) data.fill(0, (j * w + i) * 2, (j * w + i) * 2 + 2);
  const map = new THREE.DataTexture(data, w, h, THREE.RGFormat); map.minFilter = map.magFilter = THREE.LinearFilter; map.unpackAlignment = 1; map.needsUpdate = true;
  underfoot.uTouch.value.dispose(); underfoot.uTouch.value = map; underfoot.uTouchAt.value.set(x + origin.x, z + origin.z, wide, long);
}

const pictures = new Map<string, THREE.Texture>();
/** One of the pictures of tools/art/harbour-grounds.mjs. It says nothing until it is there. */
function picture(name: string): THREE.IUniform<THREE.Texture> {
  let one = pictures.get(name);
  if (!one) {
    one = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/harbour/${name}.webp`);
    one.wrapS = one.wrapT = THREE.RepeatWrapping; one.anisotropy = 8; one.colorSpace = THREE.NoColorSpace;
    pictures.set(name, one);
  }
  return { value: one };
}

/** A floor whose colour, normal and shine are worked out in `paint` (GLSL: sets `paint`, `lean`, `rough`, `shut`, `gloss`). */
function floor(mood: Mood, name: string, pictured: string, head: string, paint: string): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.defines!.LAMPLIT = 1;
  material.onBeforeCompile = (shader) => {
    link(shader, mood);
    Object.assign(shader.uniforms, shine, underfoot, { uForm: picture(`${pictured}.form`), uTone: picture(`${pictured}.tone`) });
    shader.vertexShader = `attribute vec4 lay;\nattribute vec4 set;\nvarying vec4 vLay;\nvarying vec4 vSet;\nvarying vec3 vFloor;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLay = lay; vSet = set;\n vFloor = (modelMatrix * vec4(position, 1.0)).xyz;\n vCloud = cloudShade(vFloor.xz);');
    shader.fragmentShader = dimSun(`varying vec4 vLay;\nvarying vec4 vSet;\nvarying vec3 vFloor;\nvarying float vCloud;\nuniform sampler2D uNoise, uForm, uTone;\nuniform vec4 uGlints[${GLINTS}];\nuniform vec3 uSand;\nuniform sampler2D uTouch;\nuniform vec4 uTouchAt;\n${head}\n${shader.fragmentShader}`
      .replace('#include <alphatest_fragment>', `
        vec3 paint = vec3(0.5), lean = vec3(0.0); float rough = 0.95, shut = 1.0, gloss = 0.0;
        vec4 broad = texture2D(uNoise, vFloor.xz * 0.027), fine = texture2D(uNoise, vFloor.xz * 0.21), wide = texture2D(uNoise, vFloor.zx * 0.0071 + 0.3);
        float floorAway = length(vViewPosition);
        vec2 touch = texture2D(uTouch, clamp((vFloor.xz - uTouchAt.xy) / uTouchAt.zw, 0.0, 1.0)).rg;
        ${paint}
        paint *= mix(vec3(1.0), vec3(0.24, 0.17, 0.2), touch.r);
        diffuseColor.rgb = paint;
        #include <alphatest_fragment>`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.12, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 floorUp = inverseTransformDirection(normal, viewMatrix);\n floorUp = normalize(floorUp + lean * (1.0 - 0.45 * MOONISH));\n normal = normalize((viewMatrix * vec4(floorUp, 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= mix(vec3(0.5, 0.42, 0.42), vec3(1.0), shut);
        reflectedLight.directDiffuse *= mix(0.6, 1.0, shut);`), 'vCloud');
    receiveVolume(shader, mood);
    shader.fragmentShader = shader.fragmentShader.replaceAll('vec3(1.0, 0.44, 0.12)', AMBER).replace('#include <opaque_fragment>', `
      outgoingLight += diffuseColor.rgb * ${BOUNCE} * max(0.0, uPower - 0.22) * (1.0 - around.z) * 0.8;
      outgoingLight += diffuseColor.rgb * ${AMBER} * touch.g * 0.95 * max(0.0, uPower - 0.22);
      if (gloss > 0.01) {
        vec3 seen = normalize(cameraPosition - vFloor); float glance = pow(1.0 - clamp(dot(seen, floorUp), 0.0, 1.0), 5.0);
        // The sky lies on what is polished, and each lamp leaves a long streak there.
        outgoingLight += irradiance * RECIPROCAL_PI * around.z * gloss * (0.04 + 0.36 * glance) * (1.0 - rough);
        float a2 = rough * rough * rough * rough; vec3 streak = vec3(0.0);
        for (int k = 0; k < ${GLINTS}; k++) {
          vec3 to = uGlints[k].xyz - vFloor; float d2 = dot(to, to); to *= inversesqrt(d2);
          vec3 between = normalize(to + seen); float nh = clamp(dot(floorUp, between), 0.0, 1.0), q = nh * nh * (a2 - 1.0) + 1.0;
          streak += vec3(1.0, 0.42, 0.1) * uGlints[k].w * a2 / (q * q) * (0.04 + 0.96 * pow(1.0 - clamp(dot(seen, between), 0.0, 1.0), 5.0)) * max(0.0, dot(floorUp, to)) / (1.0 + 0.045 * d2);
        }
        outgoingLight += 1.7 * streak * gloss * max(0.0, uPower - 0.22) / (1.0 + 1.35 * streak.r * gloss);
      }
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `jpl-harbour-${name}`;
  return material;
}

/**
 * The road: thin flat stones, polished where one walks. `set`: place along and across the road in tiles of 8 m, then the way of the road (x, z).
 * `lay`: salt that laps over them, polish, damp, wheels.
 */
export const pavingMaterial = (mood: Mood) => floor(mood, 'paving', 'flags', '', `
  vec2 dx = dFdx(vSet.xy), dy = dFdy(vSet.xy), at = vSet.xy;
  vec3 form = textureGrad(uForm, at, dx, dy).rgb, tone = textureGrad(uTone, at, dx, dy).rgb;
  vec2 slope = form.xy * 2.0 - 1.004; float body = 1.0 - tone.b;
  vec3 along = vec3(vSet.z, 0.0, vSet.w), across = vec3(vSet.w, 0.0, -vSet.z);
  lean = (along * slope.x + across * slope.y) * 0.32;
  // Three quarries: mauve, brown, grey.
  vec3 stones = tone.g < 0.42 ? vec3(0.285, 0.203, 0.16) : tone.g < 0.78 ? vec3(0.335, 0.237, 0.165) : vec3(0.25, 0.202, 0.182);
  stones *= mix(1.0, tone.r * 2.0, 1.5) * (0.82 + 0.36 * broad.g) * mix(vec3(0.95, 0.98, 1.06), vec3(1.07, 1.0, 0.92), wide.g);
  float polish = clamp(vLay.y + 0.3 * (broad.r - 0.5), 0.0, 1.0);
  stones = mix(stones, stones * 1.14 + 0.012, polish * 0.6);
  float filled = smoothstep(0.34, 0.6, 0.5 * broad.r + 0.3 * fine.g + 0.32 * vLay.x + 0.16);
  vec3 joint = mix(vec3(0.075, 0.05, 0.047), uSand * vec3(0.5, 0.45, 0.46), filled);
  paint = mix(joint, stones, body);
  shut = mix(mix(0.35, 0.8, filled), 1.0, body);
  gloss = body * (0.35 + 0.9 * polish);
  rough = mix(0.95, mix(0.56, 0.3, polish) + 0.16 * (fine.g - 0.5) + 0.12 * (tone.g - 0.5), body);
  // Salt comes over the edges and settles in what is low.
  float cover = smoothstep(form.z - 0.1, form.z + 0.16, vLay.x * 1.5 - 0.28 + 0.4 * (fine.g - 0.5) + 0.25 * (broad.r - 0.5));
  paint = mix(paint, uSand * (0.78 + 0.32 * fine.g) * (1.0 + 0.5 * (texture2D(uNoise, vFloor.xz * 0.83).g - 0.5) * (1.0 - smoothstep(16.0, 34.0, floorAway))) * mix(vec3(0.97, 0.92, 0.91), vec3(1.0), broad.g), cover);
  lean *= 1.0 - 0.75 * cover; gloss *= 1.0 - cover; rough = mix(rough, 1.0, cover); shut = mix(shut, 1.0, cover);
  paint *= 1.0 - 0.35 * vLay.w * (1.0 - cover);
`);

/** Soles in the salt, in pairs, mostly along the street: how deep, 0 to 1. `much`: how many have gone by. */
const SOLES = `float soles(vec2 at, float much) {
  float deep = 0.0;
  for (int lot = 0; lot < 2; lot++) {
    vec2 q = at * 1.45 + float(lot) * vec2(17.3, 9.1), id = floor(q), dice = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453);
    if (dice.x > much) continue;
    float turn = (dice.y - 0.5) * 2.4 + float(lot) * 3.0, c = cos(turn), s = sin(turn);
    vec2 p = ((fract(q) - 0.5 - 0.3 * (dice - 0.5)) / 1.45) * mat2(c, -s, s, c); p.y -= 0.13 * sign(p.x); p.x = abs(p.x) - 0.08;
    float sole = length(vec2(p.x / 0.05, (p.y - 0.025) / 0.075)), heel = length(vec2(p.x / 0.04, (p.y + 0.085) / 0.04));
    deep = max(deep, smoothstep(1.15, 0.7, min(sole, heel)));
  }
  return deep;
}`;
/** The bed of the sea. `lay`: plates of dry salt, damp, trodden earth, ruts of wheels. `set`: x how much it is there at all, y fresh salt blown in, z and w the way of the ruts. */
export const saltMaterial = (mood: Mood) => floor(mood, 'salt', 'salt', SOLES, `
  if (vSet.x < 0.5 + 0.5 * (fine.g - 0.5)) discard;
  // Two lots of plates, larger and smaller, that meet along a line.
  float lot = texture2D(uNoise, vFloor.xz * 0.011 + 0.45).r - 0.5; bool small = lot > 0.0;
  mat2 turn = small ? mat2(0.86, 0.5, -0.5, 0.86) : mat2(1.0, 0.0, 0.0, 1.0);
  float size = small ? 0.152 : 0.083;
  vec2 dx = dFdx(vFloor.xz), dy = dFdy(vFloor.xz), at = turn * vFloor.xz * size;
  vec3 form = textureGrad(uForm, at, turn * dx * size, turn * dy * size).rgb, tone = textureGrad(uTone, at, turn * dx * size, turn * dy * size).rgb;
  vec2 slope = (form.xy * 2.0 - 1.004) * turn;
  float plates = clamp(vLay.x, 0.0, 1.0), damp = smoothstep(0.35, 0.65, vLay.y + 0.35 * (broad.r - 0.5) + 0.2 * (fine.g - 0.5)), trod = smoothstep(0.25, 0.7, vLay.z + 0.3 * (fine.g - 0.5) + 0.25 * (broad.g - 0.5)), rut = vLay.w, blown = smoothstep(0.35, 0.7, vSet.y + 0.3 * (fine.g - 0.5));
  plates *= (1.0 - 0.7 * trod) * (1.0 - 0.52 * blown) * (1.0 - rut);
  float grain = texture2D(uNoise, vFloor.xz * 0.83).g, crumb = texture2D(uNoise, vFloor.zx * 0.47 + 0.13).g, seen = 1.0 - smoothstep(16.0, 34.0, floorAway);
  float open = tone.b * smoothstep(0.12, 0.5, plates), curl = max(0.0, form.z - 0.56) * 2.4 * plates;
  vec3 dry = mix(vec3(0.74, 0.655, 0.6), vec3(0.86, 0.8, 0.75), tone.g) * (0.72 + 0.56 * tone.r) * (0.86 + 0.28 * broad.g);
  vec3 wet = vec3(0.36, 0.28, 0.285) * (0.66 + 0.7 * tone.r) * (0.85 + 0.3 * broad.g), earth = mix(vec3(0.5, 0.33, 0.21), vec3(0.62, 0.45, 0.32), fine.g) * (0.8 + 0.4 * broad.r);
  paint = mix(dry, wet, damp * 0.88);
  // The rims have dried first: white, over damp or dry.
  paint = mix(paint, vec3(0.9, 0.85, 0.81), clamp(curl * 1.5, 0.0, 0.8));
  paint = mix(paint, earth, trod * 0.78);
  paint = mix(paint, mix(vec3(0.2, 0.13, 0.115), vec3(0.33, 0.24, 0.23), broad.r), open * (0.85 - 0.45 * blown));
  paint = mix(paint, uSand * (0.78 + 0.32 * fine.g) * mix(vec3(0.95, 0.9, 0.9), vec3(1.03, 1.01, 0.99), broad.g), blown * (1.0 - 0.55 * open));
  // It is never a sheet: coarse grains, crumbs of crust, what soles have packed.
  float rubble = smoothstep(0.6, 0.72, crumb) * seen, step1 = soles(vFloor.xz, vSet.y > 0.15 ? 0.75 * smoothstep(0.08, 0.4, vLay.z) : 0.0) * (1.0 - smoothstep(9.0, 18.0, floorAway));
  paint *= 1.0 + 0.55 * (grain - 0.5) * seen; paint = mix(paint, paint * 1.12 + 0.02, rubble); paint *= 1.0 - 0.27 * step1;
  paint *= 1.0 - 0.34 * smoothstep(0.3, 0.8, rut) + 0.12 * smoothstep(0.05, 0.25, rut) * (1.0 - smoothstep(0.25, 0.5, rut));
  float ripple = sin(dot(vFloor.xz, vec2(4.1, 7.3)) + 5.0 * broad.r + 2.0 * fine.r), tread = sin(dot(vFloor.xz, vSet.zw) * 34.0) * smoothstep(0.45, 0.8, rut);
  lean = vec3(slope.x, 0.0, slope.y) * (1.25 * max(plates, 0.12)) + vec3(0.49, 0.0, 0.87) * ripple * 0.1 * blown * (1.0 - smoothstep(14.0, 30.0, floorAway)) + vec3(vSet.z, 0.0, vSet.w) * tread * 0.22 * (1.0 - smoothstep(9.0, 20.0, floorAway));
  lean += vec3(broad.g - 0.5, 0.0, texture2D(uNoise, vFloor.zx * 0.19 + 0.2).g - 0.5) * 0.24;
  lean += vec3(grain - 0.5, 0.0, texture2D(uNoise, vFloor.zx * 0.83 + 0.4).g - 0.5) * 0.55 * seen;
  shut = 1.0 - 0.6 * open; gloss = damp * 0.75 * (1.0 - trod) * (1.0 - blown) * (1.0 - open) * (1.0 - clamp(curl, 0.0, 1.0));
  rough = mix(0.96, 0.4 + 0.2 * fine.g, gloss);
`);

/** The heart of each lamp of a part: what is painted as a flame, wherever it hangs. */
export interface Flame { x: number; y: number; z: number; r: number }
/** Adds to `to` the lamps drawn in a mesh. `seen`: pieces of one model share their points. */
export function flames(from: THREE.BufferGeometry | Packs, place: THREE.Matrix4, to: Flame[], seen?: Set<ArrayLike<number>>): void {
  const [raw, at] = 'attributes' in from ? [from.attributes.traits?.array as ArrayLike<number> | undefined, from.attributes.position.array] : [from.traits, from.position];
  if (!raw || seen?.has(at)) return;
  seen?.add(at);
  const v = new THREE.Vector3(), found = new Map<number, Flame & { n: number; low: number; high: number }>();
  for (let k = 0; k < raw.length / 4; k++) {
    if (raw[k * 4] < 92 || raw[k * 4] > 100 || raw[k * 4 + 1] < 128) continue; // KIND.lamp
    v.set(at[k * 3], at[k * 3 + 1], at[k * 3 + 2]).applyMatrix4(place);
    const i = Math.round(v.x / 0.5), j = Math.round(v.y / 0.7), l = Math.round(v.z / 0.5); let one;
    for (let q = 0; q < 27 && !one; q++) { const near = found.get(key(i + (q % 3) - 1, j + (Math.floor(q / 3) % 3) - 1, l + Math.floor(q / 9) - 1)); if (near && Math.hypot(near.x / near.n - v.x, near.y / near.n - v.y, near.z / near.n - v.z) < 0.42) one = near; }
    if (!one) found.set(key(i, j, l), one = { x: 0, y: 0, z: 0, r: 0, n: 0, low: Infinity, high: -Infinity });
    one.x += v.x; one.y += v.y; one.z += v.z; one.n++; one.low = Math.min(one.low, v.y); one.high = Math.max(one.high, v.y);
  }
  for (const { x, y, z, n, low, high } of found.values()) to.push({ x: x / n, y: y / n, z: z / n, r: Math.min(0.4, (high - low) / 2) });
}
const key = (i: number, j: number, l: number) => ((i + 1024) * 2048 + j + 1024) * 2048 + l + 1024;

/** A soft glow around each lamp: one drawing for all of them. */
export function halos(list: readonly Flame[], mood: Mood): THREE.Points {
  const g = new THREE.BufferGeometry(), at = new Float32Array(list.length * 3), size = new Float32Array(list.length);
  list.forEach(({ x, y, z, r }, k) => { at.set([x, y, z], k * 3); size[k] = 0.55 + r * 7.5; });
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPower: mood.uniforms.uPower, uTall: { value: 900 } },
    vertexShader: `attribute float size; uniform float uPower, uTall; varying float vFade;
      void main() { vec4 eye = modelViewMatrix * vec4(position, 1.0); float away = -eye.z; eye.xyz *= 1.0 - min(0.5, 0.35 / max(away, 0.1)); gl_Position = projectionMatrix * eye;
        gl_PointSize = min(420.0, size * uTall * projectionMatrix[1][1] * 0.5 / max(0.1, away)); vFade = max(0.0, uPower - 0.3) * smoothstep(0.6, 2.5, away) * smoothstep(230.0, 25.0, away); if (vFade <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying float vFade; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, v = max(0.0, 1.0 - d); gl_FragColor = vec4(vec3(1.0, 0.52, 0.18) * (v * v * v * 0.3 + pow(v, 9.0) * 0.4) * vFade, 1.0);\n#include <colorspace_fragment>\n }` });
  const points = new THREE.Points(g, material); points.frustumCulled = false; points.renderOrder = 6;
  points.onBeforeRender = (renderer) => { material.uniforms.uTall.value = renderer.domElement.height; };
  return points;
}
/** The lamps that shine on the stones: those nearest to the eye. Looks again only when it has moved. */
export class Glints {
  private readonly from = new THREE.Vector3(1e9, 0, 0);
  private readonly far = new Float32Array(GLINTS + 1);
  private readonly best = new Int32Array(GLINTS + 1);
  constructor(private readonly list: readonly Flame[]) {}
  update({ x, y, z }: THREE.Vector3): void {
    const { from, far, best, list } = this;
    if ((x - from.x) ** 2 + (y - from.y) ** 2 + (z - from.z) ** 2 < 0.09) return;
    from.set(x, y, z); far.fill(1e9); best.fill(-1);
    for (let k = 0; k < list.length; k++) {
      const one = list[k]; if (one.r < 0.09) continue;
      let d = Math.hypot(one.x - x, one.z - z), n = GLINTS; if (d >= far[n]) continue;
      while (n > 0 && far[n - 1] > d) { far[n] = far[n - 1]; best[n] = best[n - 1]; n--; }
      far[n] = d; best[n] = k;
    }
    // The ninth sets where the light of the eighth has died: none of them pops.
    const last = Math.min(70, far[GLINTS]);
    for (let k = 0; k < GLINTS; k++) { const one = best[k] < 0 ? null : list[best[k]], to = shine.uGlints.value[k]; if (one) to.set(one.x, one.y, one.z, 3.2 * Math.min(1.6, one.r / 0.14) * smoothstep(last, last * 0.6, far[k])); else to.set(0, -100, 0, 0); }
  }
}
