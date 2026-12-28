import * as THREE from 'three';
import { render } from './benchmark';
import { LAB, look, type Look } from './look';

/**
 * The last word on every colour: the curve that turns light into what the screen shows. It lives where three.js puts
 * its tone mapping, at the end of each material, so that it costs no extra pass: nothing is drawn twice.
 */

const ROOM = 16, LIVE = ROOM - 1;
/** In the lab, every material reads the grade from here, so that it changes while the game runs. */
export const GRADE = { uGrade: { value: new Float32Array(ROOM) } };

const numbers = ({ film, gain, contrast, saturation, keep, shadows, lights, dim, exposure, night }: Look['grade']): number[] => [film, gain, contrast, saturation, keep, ...shadows, ...lights, dim, exposure, night];

/** Call when the look has changed. Only the lab sees it: elsewhere the grade is written into the shaders once. */
export function refreshGrade(): void {
  GRADE.uGrade.value.set(numbers(look.grade));
  GRADE.uGrade.value[LIVE] = 1;
}

let installed = false;
/** Before any material is compiled. */
export function installGrade(renderer: THREE.WebGLRenderer): void {
  renderer.toneMapping = THREE.CustomToneMapping;
  if (installed) return;
  installed = true;
  const baked = numbers(look.grade);
  if (!render.grade) baked[0] = 0;
  // A material that has not been given the live values reads zeros: it keeps the ones written here.
  const read = (i: number) => LAB ? `(uGrade[${LIVE}] > 0.5 ? uGrade[${i}] : ${baked[i].toFixed(4)})` : baked[i].toFixed(4);
  const tint = (i: number) => `vec3(${read(i)}, ${read(i + 1)}, ${read(i + 2)})`;
  const moon = LAB || baked[11] < 0.999;
  const film = `
    #if defined(LAMPLIT) || defined(ROOMLIT) // a material that knows its lamps says where their colours hold: 0 = by lamplight
    float moonlight = 1.0;
    #else
    const float moonlight = 1.0;
    #endif
    vec3 gradeCurve(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 gradeFilm(vec3 color) {
      const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      vec3 c = color * (toneMappingExposure * ${read(1)});
      // Contrast and saturation on the light itself, before the curve: hues hold.
      float l = max(dot(c, luma), 0.00001);
      c *= pow(l / 0.18, ${read(2)} - 1.0);
      ${moon ? `
      // By night the exposure is raised (the eye gets used to the dark): that tells the night here, without one more
      // uniform in every material. Under a moon the eye sees neither red nor green: what is dark and is not blue goes
      // to a cold grey, the rock and the cactus alike. The blue of the sky stays, and so does whatever a lamp lights.
      float warmest = max(c.r, c.g);
      float moonlit = clamp((toneMappingExposure - ${read(12)}) / max(${read(13)} - ${read(12)}, 0.001), 0.0, 1.0)
        * (1.0 - smoothstep(0.12, 0.9, l)) * clamp(2.5 * (warmest - c.b) / max(warmest + c.b, 0.0001), 0.0, 1.0) * moonlight;
      c = max(mix(vec3(dot(c, luma)) * mix(vec3(1.0), vec3(0.9, 0.98, 1.14), moonlit), c, mix(${read(3)}, ${read(11)}, moonlit)), 0.0);`
      : `c = max(mix(vec3(dot(c, luma)), c, ${read(3)}), 0.0);`}
      // Channel by channel, bright colours wash out to white; scaled as a whole, they keep their hue.
      // (The curve of the brightest channel, divided by it: one division instead of two.)
      float most = max(max(c.r, c.g), c.b);
      vec3 graded = mix(gradeCurve(c), c * ((2.51 * most + 0.03) / (most * (2.43 * most + 0.59) + 0.14)), ${read(4)});
      graded *= mix(${tint(5)}, ${tint(8)}, smoothstep(0.0, 0.5, dot(graded, luma)));
      return clamp(graded, 0.0, 1.0);
    }`;
  const body = LAB ? `
      float film = ${read(0)};
      vec3 old = ACESFilmicToneMapping(color);
      if (film <= 0.0) return old;
      return mix(old, gradeFilm(color), film);`
    : baked[0] <= 0 ? 'return ACESFilmicToneMapping(color);'
    : baked[0] >= 1 ? 'return gradeFilm(color);'
    : `return mix(ACESFilmicToneMapping(color), gradeFilm(color), ${baked[0].toFixed(4)});`;
  const plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes(plain)) throw new Error('three.js changed its tone mapping: the grade has nowhere to go');
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(plain, `
    ${LAB ? `uniform float uGrade[${ROOM}];` : ''}
    ${film}
    vec3 CustomToneMapping(vec3 color) {${body}
    }`);
  if (!LAB) return;
  // Kept as it is, not copied, when a material takes the uniforms of its family: one array for all of them.
  for (const family of Object.values(THREE.ShaderLib)) (family.uniforms as Record<string, THREE.IUniform>).uGrade = GRADE.uGrade;
  refreshGrade();
}
