import * as THREE from 'three';
import { Dirt } from './dirt';
import { PENUMBRA } from './sun';
import { linkSky } from './sky';
import type { Surface } from './terrain';
import { TRACK_SIZE, type Tracks } from './tracks';
import { WIND } from './worldgen';

const PATTERN = 1024; // m, the fine patterns repeat after this: shader hashes lose precision far from the origin

// Linear colors: dark and light tones of each ground.
const PALETTE = {
  paleSand: [[0.56, 0.29, 0.115], [0.72, 0.43, 0.2]],
  redSand: [[0.5, 0.165, 0.052], [0.64, 0.25, 0.085]],
  gravel: [[0.27, 0.16, 0.085], [0.44, 0.29, 0.17]],
  salt: [[0.66, 0.6, 0.52], [0.86, 0.82, 0.75]],
};
const glsl = (c: number[]) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;
const tones = (name: keyof typeof PALETTE, t: string) => `mix(${glsl(PALETTE[name][0])}, ${glsl(PALETTE[name][1])}, ${t})`;

/** Average color of a ground, linear RGB, from the weights of the world generator. */
export function groundColor(rock: number, salt: number, gravel: number, heat: number): number[] {
  const { lerp } = THREE.MathUtils;
  return [0, 1, 2].map((i) => {
    const mean = (name: keyof typeof PALETTE) => (PALETTE[name][0][i] + PALETTE[name][1][i]) / 2;
    const loose = lerp(lerp(lerp(mean('paleSand'), mean('redSand'), heat), mean('gravel'), gravel), mean('salt'), salt);
    return lerp(loose, lerp([0.46, 0.25, 0.135][i], [0.43, 0.155, 0.07][i], heat), rock);
  });
}

/** Color of the dust thrown from a kind of ground. */
export function dustColor(s: Surface, target: THREE.Color): THREE.Color {
  const [r, g, b] = groundColor(0, s.salt, s.gravel * 0.5, s.heat);
  return target.setRGB(r, g, b).multiplyScalar(0.92);
}

/** Time of day for the baked shadows. */
export const SUN_HOUR: THREE.IUniform<number> = { value: 12 };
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

/** Let the truck darken when it drives into the shade of a dune or a cliff, and gather dust. */
export function shadeTruck(model: THREE.Object3D, sunlight: THREE.IUniform<number>, dirt: Dirt): void {
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const material of [o.material].flat() as THREE.Material[]) {
      material.onBeforeCompile = (shader) => {
        linkSky(shader);
        shader.uniforms.uSunlight = sunlight;
        shader.fragmentShader = `uniform float uSunlight;\n${dimSun(shader.fragmentShader, 'uSunlight')}`;
        dirt.apply(shader, material);
        // The roof hides most of the sky from the seats.
        if (isCabin(material)) {
          shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
            reflectedLight.indirectDiffuse *= 0.5;
            reflectedLight.indirectSpecular *= 0.15;`);
        }
      };
      material.customProgramCacheKey = () => `truck${Dirt.takes(material) ? '-dirt' : ''}${isCabin(material) ? '-cabin' : ''}`;
    }
  });
}

/** Sand, gravel, salt and rock, blended by the weights of the world generator, plus tire ruts. */
export function createGroundMaterial(tracks: Tracks): THREE.Material {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, {
      uSunHour: SUN_HOUR,
      uTracks: { value: tracks.target.texture },
      uTrackCenter: { value: tracks.center },
      uWind: { value: new THREE.Vector2(WIND.x, WIND.z) },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 light;
        attribute vec4 surface;
        varying vec3 vGroundPos;
        varying vec3 vGroundNormal;
        varying vec2 vLight;
        varying vec4 vSurface;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGroundPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vGroundNormal = normal;
        vLight = light;
        vSurface = surface;`);
    shader.fragmentShader = dimSun(shader.fragmentShader, 'sunlit(vLight)')
      .replace('#include <common>', `#include <common>
        ${SUNLIT_GLSL}
        uniform sampler2D uTracks;
        uniform vec2 uTrackCenter;
        uniform vec2 uWind;
        varying vec3 vGroundPos;
        varying vec3 vGroundNormal;
        varying vec2 vLight;
        varying vec4 vSurface; // rock, salt, gravel, heat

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
        // One size of relief, centered on 0. It fades out before its cells get smaller than a pixel.
        float relief(vec2 q, vec2 cells, float pixel) {
          float shown = 1.0 - smoothstep(0.35, 0.9, pixel * max(cells.x, cells.y) / ${PATTERN.toFixed(1)});
          return shown > 0.0 ? (noise(q, cells) - 0.5) * shown : 0.0;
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
          vec2 slope = vec2(0.0);
          if (pixel < 0.35) {
            float e = max(0.03, pixel);
            slope = vec2(sandstone(q + vec2(e, 0.0), pixel) - h, sandstone(q + vec2(0.0, e), pixel) - h) / e;
            slope *= 0.2 * (1.0 - smoothstep(0.15, 0.35, pixel));
          }
          return vec3(shade, slope);
        }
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
        vec2 rutAt(vec2 p) { return texture2D(uTracks, p / ${TRACK_SIZE.toFixed(1)}).rg; }
        float rutHeight(vec2 p) { vec2 r = rutAt(p); return r.g * 0.05 - r.r * 0.09; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = mod(vGroundPos.xz, ${PATTERN.toFixed(1)});
        float nearby = 1.0 - smoothstep(6.0, 40.0, vViewPosition.z);
        float large = noise(p, 46.0);
        float fine = noise(p, 410.0);
        float patches = large * 0.65 + fine * 0.35;
        // Noise on the borders, so that grounds interlock instead of fading evenly.
        float ragged = (noise(p, 300.0) + noise(p, 1400.0) * 0.5 - 0.75) * 0.7;
        // Sand cannot rest on a cliff: too steep means rock.
        float steep = 1.0 - smoothstep(0.62, 0.8, normalize(vGroundNormal).y + ragged * 0.22);
        float rock = max(steep, smoothstep(0.35, 0.65, vSurface.x + ragged * 0.5));
        float salt = smoothstep(0.3, 0.7, vSurface.y + ragged * 0.6) * (1.0 - rock);
        float gravel = smoothstep(0.25, 0.75, vSurface.z + ragged) * (1.0 - rock) * (1.0 - salt);
        float sandy = (1.0 - rock) * (1.0 - salt) * (1.0 - gravel);

        vec2 fromCenter = abs(vGroundPos.xz - uTrackCenter);
        float rutMask = 1.0 - smoothstep(${(TRACK_SIZE / 2 - 22).toFixed(1)}, ${(TRACK_SIZE / 2 - 11).toFixed(1)}, max(fromCenter.x, fromCenter.y));
        rutMask *= sandy + gravel * 0.5 + salt * 0.22;
        // Ruts belong to the ground, not to the arch above it.
        rutMask *= smoothstep(0.3, 0.6, vGroundNormal.y);
        vec2 rut = rutAt(vGroundPos.xz) * rutMask;

        float grain = hash(floor(p * 60.0)) * (1.0 - smoothstep(4.0, 16.0, vViewPosition.z));
        vec3 ground = mix(${tones('paleSand', 'patches')}, ${tones('redSand', 'patches')}, vSurface.w) * (0.93 + 0.14 * grain);

        float pebbles = smoothstep(0.58, 0.78, noise(p, 7000.0)) * nearby;
        ground = mix(ground, ${tones('gravel', 'patches')} * (0.85 + 0.6 * pebbles * noise(p, 3100.0)), gravel);

        float edge = 1.0;
        if (salt > 0.01) {
          edge = mix(1.0, smoothstep(0.0, 0.07, cellEdge(p + (fine - 0.5) * 0.8, 330.0)), 1.0 - smoothstep(30.0, 130.0, vViewPosition.z));
          ground = mix(ground, ${tones('salt', 'patches')} * (0.72 + 0.28 * edge), salt);
        }

        // Strata: each layer of rock has its own tint, and bends a little.
        float bed = vGroundPos.y + (large - 0.5) * 2.2;
        float layer = bed * 0.6 + 0.9 * sin(bed * 0.23) + 0.45 * sin(bed * 0.61); // thick and thin
        float tint = mix(hash(vec2(floor(layer), 3.7)), hash(vec2(floor(layer) + 1.0, 3.7)), smoothstep(0.55, 1.0, fract(layer)));
        vec3 rockSlope = vec3(0.0);
        if (rock > 0.01) {
          vec3 stone = mix(mix(vec3(0.33, 0.15, 0.075), vec3(0.3, 0.09, 0.04), vSurface.w),
                           mix(vec3(0.6, 0.36, 0.2), vec3(0.56, 0.22, 0.1), vSurface.w), tint);
          // Drawn on the two vertical planes, each where the cliff faces it.
          vec2 facing = pow(abs(normalize(vGroundNormal).xz) + 0.001, vec2(4.0));
          facing /= facing.x + facing.y;
          float wall = 1.0 - smoothstep(0.35, 0.6, normalize(vGroundNormal).y);
          float up = mod(vGroundPos.y, ${PATTERN.toFixed(1)});
          float pixel = length(fwidth(vGroundPos)) * 0.7;
          vec3 alongZ = facing.x > 0.02 ? cliffSide(vec2(p.y, up), pixel, wall) : vec3(1.0, 0.0, 0.0);
          vec3 alongX = facing.y > 0.02 ? cliffSide(vec2(p.x, up), pixel, wall) : vec3(1.0, 0.0, 0.0);
          stone *= alongZ.x * facing.x + alongX.x * facing.y;
          rockSlope = vec3(alongX.y * facing.y, alongZ.z * facing.x + alongX.z * facing.y, alongZ.y * facing.x);
          // Blown sand settles on the flat parts.
          float dusted = smoothstep(0.86, 0.97, vGroundNormal.y) * (0.35 + 0.5 * fine);
          ground = mix(ground, mix(stone, ground, dusted), rock);
        }
        ground *= 1.0 - 0.3 * rut.r + 0.06 * rut.g;
        diffuseColor.rgb = ground;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Wind ripples, faded out before they get smaller than a pixel.
          float bendy = noise(p, 225.0) * 9.0 + noise(p, 1126.0) * 1.6;
          float phase = dot(vGroundPos.xz, uWind) * 15.0 + bendy;
          float visible = 1.0 - smoothstep(0.5, 1.8, fwidth(phase));
          float patchy = 0.35 + 0.65 * noise(p, 92.0);
          vec2 slope = uWind * (cos(phase) + 0.35 * cos(phase * 2.0 + 0.8)) * 0.17 * visible * patchy * sandy;
          slope *= 1.0 - max(rut.r, rut.g);
          // Stones and rough rock.
          float d = 0.06;
          float rough = (gravel * 0.5 + rock * 0.7) * nearby;
          if (rough > 0.01) {
            float n0 = noise(p, 7000.0), n1 = noise(p, 2100.0);
            slope += vec2(noise(p + vec2(d, 0.0), 7000.0) - n0, noise(p + vec2(0.0, d), 7000.0) - n0) * rough * 0.9;
            slope += vec2(noise(p + vec2(d, 0.0), 2100.0) - n1, noise(p + vec2(0.0, d), 2100.0) - n1) * rough * 2.5;
          }
          const float e = 0.085;
          slope += vec2(rutHeight(vGroundPos.xz + vec2(e, 0.0)) - rutHeight(vGroundPos.xz - vec2(e, 0.0)),
                        rutHeight(vGroundPos.xz + vec2(0.0, e)) - rutHeight(vGroundPos.xz - vec2(0.0, e))) / (2.0 * e) * rutMask;
          vec3 worldNormal = normalize(vGroundNormal);
          // Cliffs: ledges catch the light, joints below them stay dark.
          float cliff = rock * (1.0 - smoothstep(0.55, 0.85, worldNormal.y));
          float level = fract(layer);
          float joint = smoothstep(1.0 - clamp(fwidth(layer) * 1.5, 0.08, 0.5), 1.0, level);
          worldNormal.y += cliff * mix(0.5 - level, 0.5, joint) * 0.55 * (1.0 - smoothstep(0.3, 1.0, fwidth(layer)));
          worldNormal = normalize(worldNormal - vec3(slope.x, 0.0, slope.y) * (1.0 - cliff) - rockSlope * cliff);
          normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
        }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        {
          // Looking at the low sun, its light comes through the edges of the dunes.
          vec3 toEye = (vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz;
          float edgeOn = pow(1.0 - max(dot(normalize(vViewPosition), normal), 0.0), 4.0);
          float against = pow(max(dot(-toEye, uSun), 0.0), 3.0);
          reflectedLight.directDiffuse += uGlow * diffuseColor.rgb * (1.3 * uLow * edgeOn * against * sunlit(vLight) * (1.0 - rock));
        }`);
  };
  return material;
}
