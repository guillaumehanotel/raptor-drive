import * as THREE from 'three';
import { CLOUD_SHADE_GLSL } from '../clouds';
import { CONTACT, CONTACT_GLSL } from '../canton/contact';
import { dimSun } from '../ground';
import { link, noiseMap, receiveVolume, type Mood } from './material';
import { SKINS, SKIN_GLSL, loadSkins, skinSide } from './skins';

/** What lies on the floor at a place, 0..1 each: paving stones (0 = bare earth), water it has drunk, sand blown in, wheels that passed. */
export type Lay = [paving: number, damp: number, sand: number, ruts: number];
export interface Paving {
  /** Flagstones of every shape, or long slabs in rows across the street. */
  paving?: 'flags' | 'setts';
  /** m covered by the drawing: about 45 stones a side of 4. */
  size?: number;
  /** Mean colour of the stones, then of the earth where the ground has no colour of its own. */
  stone?: number;
  earth?: number;
  /** rad, the rows of slabs turned about y. */
  turn?: number;
  /** Three floors in one: large ochre slabs polished where one walks (`ruts`), small rough blocks along the houses and on the squares; here and there one that has sunk, cracked or been replaced by brick. */
  trodden?: boolean;
}

/**
 * The floor of a street or of a yard for a material of three.js, lit by its own lights. `lay`: GLSL of a vec4 as `Lay`;
 * `steep`: GLSL of a float, share of bare rock; `own`: the ground keeps the colour it had as that of its earth.
 */
export function layGround(shader: THREE.WebGLProgramParametersWithUniforms, mood: Mood, { lay, steep = '0.0', own = true, paving = 'flags', size = 3.4, stone = 0xa67d6c, earth = 0xb98a62, turn = 0, trodden = false }: Paving & { lay: string; steep?: string; own?: boolean }): void {
  void loadSkins();
  const { uSand, uMoss, uLife, uSandy } = mood.uniforms;
  Object.assign(shader.uniforms, SKINS, { uNoise: { value: noiseMap() }, uSand, uMoss, uLife, uSandy, uPavingTint: { value: new THREE.Color(stone) }, uEarthTint: { value: new THREE.Color(earth) }, uRows: { value: new THREE.Vector2(Math.cos(turn), Math.sin(turn)) } });
  shader.vertexShader = `varying vec3 vFloor;\nvarying vec3 vFloorWay;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vFloor = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vFloorWay = mat3(modelMatrix) * objectNormal;');
  shader.fragmentShader = `varying vec3 vFloor;\nvarying vec3 vFloorWay;\nuniform sampler2D uNoise;\nuniform vec3 uSand, uPavingTint, uEarthTint;\nuniform vec2 uRows;\nuniform float uMoss, uLife, uSandy;\n${SKIN_GLSL}\n${shader.fragmentShader}`
    .replace('#include <alphatest_fragment>', `
      vec3 floorLean = vec3(0.0), floorWay = normalize(vFloorWay);
      float floorRough = 0.95, floorHollow = 1.0, floorAway = length(vViewPosition), floorClose = 1.0 - smoothstep(${skinSide() < 1024 ? '26.0, 38.0' : '60.0, 85.0'}, floorAway);
      {
        vec4 lay = clamp(${lay}, 0.0, 1.0);
        float steep = ${steep};
        // Two slow noises: no two places of a street have the same colour.
        vec4 broad = texture2D(uNoise, vFloor.xz * 0.027), wide = texture2D(uNoise, vFloor.zx * 0.0071 + 0.3);
        vec3 ground = ${own ? 'diffuseColor.rgb' : 'uEarthTint'}, stones = uPavingTint;
        ground *= mix(vec3(0.9, 0.93, 1.0), vec3(1.09, 1.03, 0.94), broad.g) * (0.84 + 0.32 * wide.r);
        stones *= mix(vec3(0.93, 0.97, 1.1), vec3(1.08, 1.0, 0.9), smoothstep(0.3, 0.7, wide.g * 0.5 + broad.r * 0.5)) * (0.86 + 0.28 * broad.g);
        float paved = lay.x, damp = lay.y, grains = clamp(lay.z + 0.35 * (broad.r - 0.45) * step(0.01, lay.z), 0.0, 1.0);
        if (floorClose > 0.0) {
          spread(vFloor, floorWay, vec3(0.0, 1.0, 0.0));
          Skin dirt = skinAt(EARTH, vec2(2.7), vec2(0.0));
          float grit = texture2D(uNoise, vFloor.xz * 0.19).g;
          ground *= mix(1.0, dirt.tone.r * 2.0, 0.95 * floorClose) * mix(vec3(0.95, 1.0, 1.08), vec3(1.06, 1.0, 0.9), dirt.tone.g);
          floorLean = dirt.push * 0.75;
          floorHollow = mix(0.5, 1.0, smoothstep(0.1, 0.5, dirt.curve));
          float rise = 0.1 + dirt.tone.b * 0.45;
          if (steep > 0.05) {
            Skin cliff = skinAt(ROCK, vec2(6.0), vec2(0.0));
            float share = smoothstep(0.25, 0.6, steep + 0.4 * (cliff.tone.b - 0.5));
            ground = mix(ground, ${own ? 'diffuseColor.rgb' : 'uEarthTint'} * cliff.tone.r * 2.0 * mix(vec3(0.9, 0.95, 1.08), vec3(1.1, 1.0, 0.86), cliff.tone.g), share);
            floorLean = mix(floorLean, cliff.push * 1.1, share);
            floorHollow = mix(floorHollow, mix(0.45, 1.0, smoothstep(0.1, 0.5, cliff.curve)), share);
          }
          if (paved > 0.02) {
            vec2 at = vec2(vFloor.x * uRows.x - vFloor.z * uRows.y, -vFloor.x * uRows.y - vFloor.z * uRows.x) / ${size.toFixed(2)};
            vec2 dx = dFdx(at), dy = dFdy(at);
            // Lots laid in other years, by other hands: smaller stones, turned another way. A dark joint runs where two of them meet.
            float lot = texture2D(uNoise, vFloor.xz * 0.019 + 0.45).r + 0.05 * (grit - 0.5) - 0.56${trodden ? ' + 0.36 * smoothstep(0.3, 0.02, lay.w + 0.1 * (grit - 0.5)) - 0.2 * smoothstep(0.1, 0.4, lay.w)' : ''}, seam = ${paving === 'flags' ? '1.0 - smoothstep(0.004, 0.012, abs(lot))' : '0.0'};
            bool small = ${paving === 'flags' ? 'lot > 0.0' : 'false'};
            if (small) { at = vec2(at.x * 0.86 - at.y * 0.5, at.x * 0.5 + at.y * 0.86) * 1.75 + 0.37; dx = vec2(dx.x * 0.86 - dx.y * 0.5, dx.x * 0.5 + dx.y * 0.86) * 1.75; dy = vec2(dy.x * 0.86 - dy.y * 0.5, dy.x * 0.5 + dy.y * 0.86) * 1.75; }
            vec4 tone = textureGrad(uTone, vec3(at, ${paving === 'flags' ? 'FLAGS' : 'SETTS'}), dx, dy);
            vec3 form = textureGrad(uForm, vec3(at, ${paving === 'flags' ? 'FLAGS' : 'SETTS'}), dx, dy).rgb;
            vec2 way = form.xy * 2.0 - 1.004;
            if (small) way = vec2(way.x * 0.86 + way.y * 0.5, way.y * 0.86 - way.x * 0.5);
            float body = smoothstep(0.05, 0.22, tone.a) * (1.0 - seam), one = clamp((tone.a - 0.25) / 0.75, 0.0, 1.0);
            // The paving ends stone by stone: each one is there or not.
            float there = body * smoothstep(0.0, 0.07, paved * 1.7 - 0.85 + (one - 0.5) * 0.7 + (tone.b - 0.6) * 0.5 + 0.12 * (grit - 0.5));
            float ridge = max(0.0, form.z - 0.5) * 2.0;
            vec3 slab = stones * mix(1.0, tone.r * 2.0, 1.6) * mix(0.72, 1.22, one) * mix(vec3(0.88, 0.96, 1.16), vec3(1.13, 0.99, 0.82), clamp(0.5 + (tone.g - 0.5) * 1.6, 0.0, 1.0));
            slab = mix(slab, slab * 1.12 + vec3(0.016, 0.012, 0.008), clamp(ridge * 0.6, 0.0, 1.0));
            // Where the wheels pass, the stone is polished: paler, its hollows gone. Each lot of stones came from its own quarry.
            slab = mix(slab, stones * mix(1.0, tone.r * 2.0, 0.5) * vec3(1.24, 1.16, 1.06), 0.75 * smoothstep(0.1, 0.6, lay.w));
            slab *= mix(vec3(0.84, 0.86, 0.94), vec3(1.14, 1.06, 0.92), smoothstep(0.35, 0.65, texture2D(uNoise, vFloor.xz * 0.052 + 0.7).g));
            float vein = texture2D(uNoise, vFloor.zx * 0.021 + 0.13).r; // 4 to 8 m: rose here, ochre there, mauve further
            slab *= mix(mix(vec3(0.94, 0.86, 1.0), vec3(1.06, 0.95, 0.9), smoothstep(0.32, 0.46, vein)), vec3(1.17, 1.04, 0.74), smoothstep(0.5, 0.64, vein));
            ${trodden ? `{
              float walked = smoothstep(0.12, 0.42, lay.w), hue = fract(one * 7.31);
              // In the middle, ochre worn by the feet; at the edges, terracotta and grey violet.
              slab = mix(slab * mix(vec3(1.04, 0.86, 0.77), vec3(0.86, 0.85, 0.92), smoothstep(0.35, 0.65, hue)), mix(slab, vec3(0.45, 0.285, 0.155) * mix(1.0, tone.r * 2.0, 1.0) * mix(0.78, 1.2, one), 0.62), walked);
              if (one < 0.07) { slab *= 0.62; grains = max(grains, 0.42); } // sunk: the sand stays in it
              // Pits only where nobody walks; broad hollows under the feet.
              way *= mix(mix(0.85, 0.65, walked), 1.5, smoothstep(0.35, 0.1, tone.a));
              vec2 dip = texture2D(uNoise, vFloor.xz * 0.045 + 0.02).rg - texture2D(uNoise, vFloor.xz * 0.045).rg;
              way += dip.x * vec2(1.0, 0.7) * 0.9 * walked;
            }` : ''}
            // Joints: dark, then filled with the sand of the street, green near the water.
            float gap = smoothstep(0.35, 0.75, paved) * (1.0 - body);
            vec3 joint = mix(stones * vec3(0.3, 0.25, 0.25), ground * 0.7, smoothstep(0.35, 0.65, broad.r * 0.5 + grit * 0.3 + grains * 0.6));
            float green = clamp((uMoss * 1.6 + damp * 0.9) * uLife, 0.0, 1.0) * smoothstep(0.45, 0.62, broad.b * 0.4 + grit * 0.6);
            joint = mix(joint, vec3(0.12, 0.17, 0.035) * (0.5 + grit), green);
            slab = mix(slab, slab * vec3(0.72, 0.8, 0.5), green * smoothstep(0.5, 0.25, tone.b) * 0.7);
            vec3 floorLeanSlab = (vec3(uRows.x, 0.0, -uRows.y) * way.x + vec3(-uRows.y, 0.0, -uRows.x) * way.y);
            floorLean = mix(floorLean, floorLeanSlab * 1.6, max(there, gap));
            floorHollow = mix(floorHollow, mix(0.4, 1.0, smoothstep(0.12, 0.5, form.z)), max(there, gap));
            ground = mix(mix(ground, joint, gap), slab, there);
            rise = mix(rise, tone.b, max(there, gap));
            floorRough = mix(0.95, 0.74 - ${trodden ? '0.3' : '0.12'} * lay.w, there);
          }
          // Wheels press the earth smooth and dark, and leave it lighter on each side.
          float rut = lay.w * (1.0 - paved);
          ground *= 1.0 - 0.24 * smoothstep(0.45, 0.8, rut + 0.3 * (grit - 0.5)) + 0.08 * smoothstep(0.1, 0.35, rut) * (1.0 - smoothstep(0.35, 0.6, rut));
          floorLean *= 1.0 - 0.5 * rut;
          // Sand fills what is low first.
          if (grains > 0.01) {
            float cover = smoothstep(rise - 0.06, rise + 0.2, grains * 1.25 - 0.12 + 0.22 * (grit - 0.5));
            Skin dune = skinAt(SAND, vec2(2.6), vec2(0.0));
            ground = mix(ground, uSand * dune.tone.r * 2.0 * (0.9 + 0.2 * broad.g), cover * 0.94);
            floorLean = mix(floorLean, dune.push * 0.6 * smoothstep(0.35, 0.9, grains), cover);${trodden ? `
            {
              // The sand of the gate has been walked in: steps, gravel the wind has bared, two dark furrows with a pale edge.
              Skin coarse = skinAt(EARTH, vec2(1.15), vec2(0.37));
              float patchy = texture2D(uNoise, vFloor.zx * 0.11 + 0.6).r, bared = smoothstep(0.44, 0.54, patchy * 0.6 + grit * 0.4), pressed = smoothstep(0.2, 0.6, lay.w), much = cover * smoothstep(0.2, 0.45, grains);
              ground = mix(ground, ground * mix(1.0, coarse.tone.r * 2.0, 0.7 + 1.5 * bared) * mix(vec3(1.05, 1.01, 0.93), vec3(0.7, 0.54, 0.46), bared), much);
              ground *= 1.0 - much * (0.46 * pressed - 0.14 * smoothstep(0.04, 0.2, lay.w) * (1.0 - pressed));
              floorLean += much * (coarse.push * (0.8 + 1.5 * bared) + dune.push * 1.5);
            }` : ''}
            floorHollow = mix(floorHollow, 1.0, cover);
            floorRough = mix(floorRough, 1.0, cover);
          }
          if (damp > 0.01) {
            float soaked = smoothstep(0.15, 0.6, damp + 0.35 * (0.5 - rise) + 0.25 * (grit - 0.5)), pool = smoothstep(0.62, 0.74, damp + 0.4 * (0.5 - rise) + 0.2 * (broad.r - 0.5));
            ground *= mix(vec3(1.0), vec3(0.56, 0.5, 0.5), soaked) * mix(1.0, 0.55, pool);
            floorRough = mix(mix(floorRough, 0.42, soaked), 0.06, pool);
            floorLean *= 1.0 - pool;
          }
          floorLean *= floorClose;
          floorHollow = mix(1.0, floorHollow, floorClose);
        }
        vec3 plain = mix(ground, stones, smoothstep(0.3, 0.7, paved) * step(floorClose, 0.0));
        diffuseColor.rgb = floorClose > 0.0 ? mix(mix(${own ? 'diffuseColor.rgb' : 'uEarthTint'}, stones, paved), ground, floorClose) : mix(plain, uSand, smoothstep(0.4, 0.9, lay.z) * 0.8);
      }
      #include <alphatest_fragment>`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + (viewMatrix * vec4(floorLean * (1.0 - 0.65 * MOONISH), 0.0)).xyz);`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectDiffuse *= mix(vec3(0.42, 0.33, 0.3), vec3(1.0), floorHollow);
      reflectedLight.directDiffuse *= mix(0.72, 1.0, floorHollow);
      reflectedLight.directSpecular *= floorHollow;${trodden ? `
      // When the sun is high, the great leaves of the terraces lay their shadow on the slabs.
      float zenith = smoothstep(0.86, 0.95, dot(directionalLights[0].direction, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
      if (zenith > 0.0) {
        vec2 plot = vFloor.xz / 7.5, cell = floor(plot);
        vec4 dice = fract(sin(vec4(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(41.3, 289.1)), dot(cell, vec2(93.9, 67.3)))) * 4375.85);
        if (dice.x > 0.38) {
          vec2 from = (plot - cell - 0.5 - 0.24 * (dice.yz - 0.5)) * 7.5;
          float round = atan(from.y, from.x) + dice.w * 6.28, tips = pow(abs(cos(round * 3.5)), 0.55), reach = (1.5 + 0.8 * dice.w) * (0.42 + 0.58 * tips) * (0.8 + 0.2 * cos(round));
          reflectedLight.directDiffuse *= 1.0 - 0.85 * zenith * (1.0 - smoothstep(reach - 0.14, reach + 0.12, length(from)));
        }
      }
      // By night the windows shine in the middle of the slabs.
      reflectedLight.indirectSpecular += vec3(1.0, 0.44, 0.12) * around.w * max(0.0, uPower - 0.22) * smoothstep(0.8, 0.5, floorRough) * floorHollow * (0.1 + 0.9 * pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 2.0)) * 0.9;` : ''}`);
}

/** A floor of its own, for a mesh made by `floorGeometry`, or any mesh with an attribute `lay` (vec4) and, if `coloured`, `color`. */
export function floorMaterial(mood: Mood, options: Paving & { coloured?: boolean } = {}): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: !!options.coloured });
  material.defines!.LAMPLIT = 1;
  material.onBeforeCompile = (shader) => {
    link(shader, mood);
    shader.vertexShader = `attribute vec4 lay;\nvarying vec4 vLay;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLay = lay;\n vCloud = cloudShade((modelMatrix * vec4(position, 1.0)).xz);');
    shader.fragmentShader = dimSun(`varying vec4 vLay;\nvarying float vCloud;\n${shader.fragmentShader}`.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = floorRough;'), 'vCloud');
    layGround(shader, mood, { ...options, lay: 'vLay', own: !!options.coloured });
    // The tyres and the boots darken it as they do the land and the tar: nothing, where no canton follows them.
    Object.assign(shader.uniforms, CONTACT);
    shader.fragmentShader = `${CONTACT_GLSL}\n${shader.fragmentShader}`.replace('#include <alphatest_fragment>', 'if (floorAway < 40.0) diffuseColor.rgb *= contactAt(vFloor);\n      #include <alphatest_fragment>');
    receiveVolume(shader, mood);
  };
  const { paving = 'flags', size = 3.4, coloured = false, trodden = false } = options;
  material.customProgramCacheKey = () => `jpl-floor-${paving}-${size}-${coloured}${trodden ? '-trodden' : ''}`;
  return material;
}

/** A grid over a rectangle, x to the east, z to the south, following `height`. `lay` is asked at every point: a point each 0.5 m is enough. */
export function floorGeometry({ x0, x1, z0, z1, step = 0.5, height = () => 0, lay, inside }: {
  x0: number; x1: number; z0: number; z1: number; step?: number; height?(x: number, z: number): number; lay(x: number, z: number): Lay;
  /** Squares whose middle is outside are left out. */
  inside?(x: number, z: number): boolean;
}): THREE.BufferGeometry {
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, count = (nx + 1) * (nz + 1);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), on = new Uint8Array(count * 4), index: number[] = [], e = Math.min(0.25, step / 2);
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) {
    const n = k * (nx + 1) + i, x = x0 + i * dx, z = z0 + k * dz, a = (height(x - e, z) - height(x + e, z)) / (2 * e), b = (height(x, z - e) - height(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b);
    position.set([x, height(x, z), z], n * 3);
    normal.set([a / l, 1 / l, b / l], n * 3);
    lay(x, z).forEach((v, c) => { on[n * 4 + c] = Math.round(Math.min(1, Math.max(0, v)) * 255); });
    if (i < nx && k < nz && (!inside || inside(x + dx / 2, z + dz / 2))) index.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('lay', new THREE.BufferAttribute(on, 4, true));
  geometry.setIndex(index);
  return geometry;
}
