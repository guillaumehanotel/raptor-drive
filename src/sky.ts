import { bake } from './bake';
import { STARS_GLSL } from './atmosphere';
import { render } from './benchmark';
import { CLOUDS, CUMULUS_GLSL } from './clouds';
import { GRADE } from './grade';
import { LAB, type Tint } from './look';
import * as THREE from 'three';

const color = () => ({ value: new THREE.Color() });

/** Shared by the sky, the haze and the sand, set by the daylight. */
export const SKY = {
  uSun: { value: new THREE.Vector3(0, 1, 0) },
  uZenith: color(),
  uMiddle: color(),
  uHaze: color(), // horizon, to the sides
  uNear: color(), // horizon, below the sun
  uFar: color(), // horizon, opposite the sun
  uEmber: color(), // a little higher, on the side of the sun
  uBelt: color(), // a little higher, on the other side
  uCloudNear: color(),
  uCloudFar: color(),
  uGlow: color(),
  uNight: { value: 0 },
  uEclipse: { value: new THREE.Vector2(9, 0) }, // where the moon is in front of the sun, in radii, and how total it is
  uLow: { value: 0 }, // 1 = the sun is on the horizon
  uTime: { value: 0 }, // s
  uStarlight: { value: 0 }, // under clear night skies
  uStreak: { value: new THREE.Vector4(0, 0, 1, 0) },
  uTurbulence: { value: null as THREE.Texture | null },
  uScorch: { value: 0 }, // rising heat over the far ranges
  uCirrus: { value: 1 }, // strength of the high clouds
  uRanges: { value: new THREE.Vector4() }, // the far ranges on the horizon. x: how high they stand, y: how level their tops are, z: how strong
  uRangeStone: { value: new THREE.Vector3(1, 1, 1) },
  uGrade: GRADE.uGrade, // read in the lab only
  ...CLOUDS,
};

/** What the haze is made of, set by the daylight. x: how much clearer the middle distance is, y: share of the dust of the place nearby, z: share of the sight where it has given way to the sky, w: how much the far relief takes the colour of the sky above. */
export const HAZE = {
  uHazeLook: { value: new THREE.Vector4(0, 0, 0.5, 0) },
  uDust: color(), // the lit dust of the place
  uAerial: color(), // the sky above, which the far relief takes
};

/** How sand takes the light, set by the daylight: see `sand.relief` of the look. */
export const SAND_LOOK = { uSandRelief: { value: 1 } };

/** The haze lies on the ground. x: share of its own color that a high place keeps, y: m where the haze starts to thin out, z: m to be out of it, w: m where nothing shows any more. */
export const LAYER_OF_HAZE = { value: new THREE.Vector4(0, 0, 46, 6000) };

/** Color of the sky right above the horizon, the same for the sky and for the haze in front of it. */
export const HORIZON_GLSL = `
  uniform vec3 uSun, uHaze, uNear, uFar, uGlow;
  uniform float uLow;
  // 0 = opposite the sun, 1 = on its side.
  float sunside(vec3 d) {
    vec2 a = d.xz, b = uSun.xz;
    return 0.5 + 0.5 * dot(a, b) / max(length(a) * length(b), 0.0001);
  }
  vec3 sides(vec3 far, vec3 middle, vec3 near, float side) {
    return side < 0.5 ? mix(far, middle, smoothstep(0.0, 0.5, side)) : mix(middle, near, smoothstep(0.5, 1.0, side));
  }
  vec3 wideGlow(vec3 d) { return uGlow * 0.16 * pow(max(dot(d, uSun), 0.0), 8.0); }
  vec3 horizon(vec3 d) { return sides(uFar, uHaze, uNear, sunside(d)) + wideGlow(d); }`;

// The haze takes the color of the sky behind it instead of a single one. A material takes part once `linkSky` has run on it.
// That colour changes slowly with the direction: it is worked out at the vertices, and the pixels only blend it in.
THREE.ShaderChunk.fog_pars_vertex += `
#ifdef USE_FOG
  varying vec3 vFogRay;
  varying vec4 vHaze; // the sky behind, and how much the low sun in front thickens the haze
  uniform float uSkyLinked;
  ${HORIZON_GLSL}
#endif`;
THREE.ShaderChunk.fog_vertex += `
#ifdef USE_FOG
  vFogRay = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
  vHaze = vec4(0.0);
  if (uSkyLinked > 0.5) {
    vec3 hazeRay = vFogRay / max(length(vFogRay), 0.001);
    vHaze = vec4(horizon(hazeRay), 0.6 * uLow * pow(sunside(hazeRay), 4.0));
  }
#endif`;
THREE.ShaderChunk.fog_pars_fragment += `
#ifdef USE_FOG
  varying vec3 vFogRay;
  varying vec4 vHaze;
  uniform float uSkyLinked;
  uniform vec4 uHazeLook;
  uniform vec3 uDust;
  #if defined(ABOVE_HAZE) || defined(FAR_GROUND)
    uniform vec4 uLayer;
    uniform vec3 uAerial;
  #endif
  ${HORIZON_GLSL}
#endif`;
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
  vec3 haze = fogColor;
  if (uSkyLinked > 0.5 && fogFactor > 0.0) {
    haze = vHaze.rgb;
    // Nearby, the haze is the dust of the place in the sun; further, the sky behind it.
    if (uHazeLook.y > 0.0) haze = mix(haze, uDust, uHazeLook.y * (1.0 - smoothstep(0.0, uHazeLook.z, fogFactor)));
    #if defined(ABOVE_HAZE) || defined(FAR_GROUND)
      float high = smoothstep(0.0, uLayer.z, cameraPosition.y + vFogRay.y - uLayer.y);
      // What stands above the haze is seen through clear air, which is blue.
      haze = mix(haze, uAerial, uHazeLook.w * high);
    #endif
    #ifdef TONE_MAPPING
      haze = toneMapping(haze);
    #endif
    haze = linearToOutputTexel(vec4(haze, 1.0)).rgb;
    // The middle distance stays clear, the end of the sight is as closed as ever.
    fogFactor *= mix(1.0, fogFactor, uHazeLook.x);
    // Backlit dust shows more.
    fogFactor = mix(fogFactor, sqrt(fogFactor), vHaze.a);
    #if defined(ABOVE_HAZE) || defined(FAR_GROUND)
      fogFactor = min(fogFactor, 1.0 - uLayer.x * high * (1.0 - smoothstep(0.3 * uLayer.w, uLayer.w, length(vFogRay))));
    #endif
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, fogFactor);`);

/** Call from `onBeforeCompile`. */
export function linkSky(shader: { uniforms: Record<string, THREE.IUniform> }): void {
  const { uSun, uHaze, uNear, uFar, uGlow, uLow } = SKY;
  Object.assign(shader.uniforms, { uSun, uHaze, uNear, uFar, uGlow, uLow, uSkyLinked: { value: 1 }, uLayer: LAYER_OF_HAZE }, HAZE, LAB ? GRADE : null);
}

const CLOUD_GLSL = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, share = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += share * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.0;
    share *= 0.5;
  }
  return sum;
}
// Ice clouds, very high: combed by the wind into long curved streaks, in banks with open sky between them.
float density(vec2 p) {
  vec2 q = vec2(0.91 * p.x - 0.414 * p.y, 0.414 * p.x + 0.91 * p.y); // across and along the wind
  vec2 bend = vec2(fbm(q * 0.7 + 3.0), fbm(q * 0.7 + 41.0)) - 0.47;
  float streaks = fbm(vec2(q.x * 2.6, q.y * 0.75) + bend * 3.2);
  float banks = smoothstep(0.4, 0.66, fbm(q * vec2(0.55, 0.34) + bend + 70.0));
  return smoothstep(0.3, 0.78, streaks) * banks;
}
`;

/** Wind is pure translation in cloud space. Blend opposite edges outside the visible
 * hemisphere (|p| < 8.7) so even a long drive never crosses a hard seam. */
export function cloudMask(renderer: THREE.WebGLRenderer): THREE.Texture | null {
  if (!render.clouds || !render.cloudCache) return null;
  return bake(renderer, 2048, `${CLOUD_GLSL}
    float row(vec2 p) {
      float a = density(p);
      if (p.x > 9.0) a = mix(a, density(p - vec2(20.0, 0.0)), smoothstep(9.0, 10.0, p.x));
      return a;
    }
    void main() {
      vec2 p = (UV - 0.5) * 20.0;
      float a = row(p);
      if (p.y > 9.0) a = mix(a, row(p - vec2(0.0, 20.0)), smoothstep(9.0, 10.0, p.y));
      gl_FragColor = vec4(a);
    }`, THREE.RedFormat);
}

/** Desert sky: bands of color which depend on where the sun is, high thin clouds, then the moon and the stars. */
export function createSky(mask: THREE.Texture | null, uniforms: typeof SKY = SKY): THREE.Mesh {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      // Drawn after the ground, on the far plane: hidden pixels are skipped before the costly clouds.
      depthTest: true,
      uniforms: { ...uniforms, uCloudMask: { value: mask } },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          // Rotation only: the sky stays centered on whatever camera renders it.
          gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
        }`,
      fragmentShader: `
        ${HORIZON_GLSL}
        uniform vec3 uZenith, uMiddle, uEmber, uBelt, uCloudNear, uCloudFar;
        uniform float uNight, uTime, uCirrus, uStarlight, uScorch;
        uniform vec2 uEclipse, uCirrusDrift;
        varying vec3 vDirection;
        vec3 hash3(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.xxy + p.yxx) * p.zyx);
        }
        ${mask ? 'uniform sampler2D uCloudMask;' : CLOUD_GLSL}
        ${STARS_GLSL}
        ${render.clouds ? CUMULUS_GLSL : ''}
        uniform vec4 uRanges;
        uniform vec3 uRangeStone;
        // The far ranges, too far to ever be reached: a line of crests around the horizon, the same after a full turn.
        float notch(float cell, float cells, float seed) { return fract(sin(mod(cell, cells) * 12.9898 + seed) * 43758.5453); }
        float around(float turn, float cells, float seed) {
          float at = turn * cells, cell = floor(at), f = at - cell;
          f = f * f * (3.0 - 2.0 * f);
          return mix(notch(cell, cells, seed), notch(cell + 1.0, cells, seed), f);
        }
        // How high a range stands in that direction, 0..1.
        float range(float turn, float seed) {
          float mass = 0.22 + 0.78 * smoothstep(0.25, 0.65, around(turn, 7.0, seed)); // high here, a low line there
          float body = around(turn, 31.0, seed + 3.0);
          float peaks = body * (0.5 + 0.5 * (1.0 - abs(2.0 * around(turn, 97.0, seed + 7.0) - 1.0))) + 0.07 * around(turn, 293.0, seed + 11.0);
          // Tablelands: the same masses cut level, a step below the top.
          float tables = 0.5 * smoothstep(0.4, 0.46, body) + 0.3 * smoothstep(0.6, 0.64, body) + 0.03 * around(turn, 293.0, seed + 11.0);
          return mass * mix(peaks, tables, uRanges.y);
        }
        float cirrus(vec3 d) {
          vec2 p = d.xz / (max(d.y, 0.0) + 0.1) - uCirrusDrift;
          float cloud = ${mask ? 'texture2D(uCloudMask, p / 20.0 + 0.5).r' : 'density(p)'};
          return cloud * smoothstep(0.015, 0.12, d.y);
        }
        void main() {
          vec3 d = normalize(vDirection);
          float h = max(d.y, 0.0);
          float side = sunside(d);
          vec3 color = mix(horizon(d), mix(uBelt, uEmber, smoothstep(0.1, 0.9, side)) + wideGlow(d), smoothstep(0.0, 0.11, h));
          color = mix(color, uMiddle + wideGlow(d), smoothstep(0.08, 0.34, h));
          color = mix(color, uZenith + wideGlow(d), smoothstep(0.22, 0.85, h));

          // The sun: a small dazzling spot by day; low, a large red disc flattened by the air, darker at its foot.
          vec3 offset = d - uSun;
          offset.y *= 1.0 + 0.22 * uLow;
          float away = length(offset);
          float radius = mix(0.012, 0.024, uLow);
          float disc = (1.0 - smoothstep(radius * 0.92, radius * 1.04, away)) * smoothstep(-0.004, 0.002, d.y);
          vec3 face = uGlow * mix(vec3(6.0), mix(vec3(2.2, 0.75, 0.2), vec3(5.0, 3.4, 1.7), smoothstep(-radius, radius, offset.y)), uLow);
          color += uGlow * (mix(0.35, 0.1, uLow) * exp(-away * 8.0) + mix(2.2, 0.12, uLow) * exp(-away * 45.0)) * smoothstep(-0.03, 0.01, d.y);

          // The far ranges: two of them, one behind the other, paler as they are further, and lost in the haze at their foot.
          float ranged = 0.0, grain = 1.5 * fwidth(d.y) + 0.0002;
          if (uRanges.z > 0.0 && d.y < uRanges.x && d.y > -0.004) {
            float turn = atan(d.z, d.x) * 0.15915494 + 0.5;
            float foot = smoothstep(-0.001, 0.003 + 0.12 * uRanges.x, d.y) * uRanges.z;
            vec3 air = horizon(d), stone = mix(uMiddle, uZenith, 0.25) * (0.86 - 0.3 * uLow) * uRangeStone;
            // Heat rising above hot flats. Confined to a strip over the horizon, never across the road.
            float line = d.y;
            if (uScorch > 0.0 && d.y < 0.035) {
              vec2 airUV = vec2(38.0 * turn + uTime * 0.04, d.y * 19.0 - uTime * 0.35);
              vec2 eddy = textureLod(uTurbulence, airUV, 0.0).rg - 0.5;
              line += uScorch * (1.0 - smoothstep(0.005, 0.035, d.y)) * dot(eddy, vec2(0.0028, 0.0012));
            }
            float behind = (1.0 - smoothstep(-grain, 0.0, line - uRanges.x * 0.6 * range(turn + 0.43, 17.0))) * foot;
            float front = (1.0 - smoothstep(-grain, 0.0, line - uRanges.x * range(turn, 41.0))) * foot;
            color = mix(color, mix(air, stone, 0.3), behind);
            color = mix(color, mix(air, stone, 0.52), front);
            ranged = max(behind, front);
          }

          float cloud = ${render.clouds ? 'cirrus(d)' : '0.0'};
          vec3 lit = mix(uCloudFar, uCloudNear, smoothstep(0.15, 0.95, side));
          lit += uGlow * mix(0.9, 0.35, uLow) * exp(-away * 5.0); // thin ice glows around the sun
          if (uStarlight > 0.0) lit += uStarlight * vec3(0.14, 0.24, 0.42) * pow(max(0.0, -dot(d, uSun)), 12.0);
          color = mix(color, lit, min(1.0, cloud * uCirrus * mix(0.5, 0.85, uLow)) * (1.0 - 0.6 * uNight));
          vec4 heaps = ${render.clouds ? 'cumulus(d)' : 'vec4(0.0)'};
          color = mix(color, heaps.rgb, heaps.a);
          cloud = max(cloud, heaps.a);
          color = mix(color, face, disc * (1.0 - 0.35 * cloud) * (1.0 - heaps.a) * (1.0 - ranged));
          if (uEclipse.x < 3.0) {
            vec3 aside = normalize(vec3(uSun.z, 0.35, -uSun.x));
            float moonAway = length(d - normalize(uSun + aside * uEclipse.x * 0.0128)), ring = max(0.0, away - radius);
            float black = 1.0 - smoothstep(0.0122, 0.0128, moonAway);
            color *= 1.0 - 0.72 * uEclipse.y;
            float rays = 0.6 + 0.4 * sin(atan(offset.y, dot(offset, aside)) * 7.0 + 1.0) * sin(atan(offset.y, dot(offset, aside)) * 3.0);
            color += uEclipse.y * vec3(1.5, 1.45, 1.7) * (exp(-ring * 60.0) * rays + 0.9 * exp(-ring * 260.0));
            color = mix(color, vec3(0.004, 0.005, 0.01), black * uEclipse.y);
          }
          if (uNight > 0.01) {
            vec3 cell = floor(d * 110.0);
            vec3 star = hash3(cell + 200.0);
            float spot = 1.0 - smoothstep(0.0, 0.16, length(fract(d * 110.0) - 0.25 - 0.5 * star));
            float moon = dot(d, -uSun);
            float moonDisc = smoothstep(0.99966, 0.99974, moon);
            float seas = 0.75 + 0.25 * smoothstep(-0.3, 0.5, sin(d.x * 160.0 + 1.0) * sin(d.y * 210.0) + 0.5 * sin(d.z * 330.0));
            float clearSky = (1.0 - max(ranged, heaps.a)) * (1.0 - min(1.0, cloud * uCirrus));
            float shine = smoothstep(0.03, 0.25, h) * clearSky * (1.0 - moonDisc);
            float twinkle = 1.0;
            if (uStarlight > 0.0) {
              twinkle += 0.12 * sin(uTime * 2.0 + 74.0 * star.y);
              color += galaxy(d) * uStarlight * shine;
              if (moonDisc > 0.0) seas = moonFace(d, -uSun);
              color += uStarlight * clearSky * vec3(0.05, 0.115, 0.23) * pow(max(0.0, moon), 22.0);
            }
            color += uNight * shine * spot * step(0.93, star.z) * (0.3 + star.x) * twinkle * vec3(0.85, 0.92, 1.0);
            color += uNight * clearSky * vec3(0.75, 0.85, 1.0) * (moonDisc * 1.6 * seas + pow(max(moon, 0.0), 220.0) * 0.07) * smoothstep(-0.01, 0.02, d.y);
          }
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1000; // after every other opaque thing
  return sky;
}

/** Reflections on the paint and soft light in the shade: that same sky above, lit sand below. */
export class EnvironmentMaker {
  private readonly scene = new THREE.Scene();
  private readonly sky = THREE.UniformsUtils.clone(SKY) as typeof SKY;
  private readonly ground = new THREE.MeshBasicMaterial();
  private readonly generator: THREE.PMREMGenerator;
  private target: THREE.WebGLCubeRenderTarget | null = null;
  private readonly capture = render.smallReflections ? new THREE.CubeCamera(0.1, 100,
    new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType })) : null;

  constructor(private readonly renderer: THREE.WebGLRenderer, mask: THREE.Texture | null) {
    this.generator = new THREE.PMREMGenerator(renderer);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 48), this.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    this.scene.add(createSky(mask, this.sky), ground);
  }

  /** `tint`: on the light of the sky, what the shade is made of. `ground`: what the sand sends back. */
  draw(brightness: number, tint: Tint, ground: THREE.Color): THREE.Texture {
    // The ground faces the whole sky, mostly blue: with the true share of red, red sand would turn to blood at dusk.
    const { uZenith, uMiddle } = SKY;
    const cool = uZenith.value.clone().lerp(uMiddle.value, 0.5);
    for (const key of Object.keys(SKY) as (keyof typeof SKY)[]) {
      const [from, to] = [SKY[key].value, this.sky[key]];
      if (from instanceof THREE.Color) {
        (to.value as THREE.Color).copy(from).lerp(cool, ['uZenith', 'uMiddle', 'uBelt', 'uFar'].includes(key) ? 0 : 0.6 * SKY.uLow.value);
        if (key !== 'uGlow') { const c = to.value as THREE.Color; c.setRGB(c.r * tint[0], c.g * tint[1], c.b * tint[2]); }
      } else if (from instanceof THREE.Vector3) (to.value as THREE.Vector3).copy(from);
      else to.value = from;
    }
    this.ground.color.copy(ground).multiplyScalar(brightness).lerp(cool, 0.45 * SKY.uLow.value);
    // PMREM itself is at least 256 px. A separate capture can be smaller and
    // fromCubemap accepts an existing output, unlike fromScene.
    if (this.capture) {
      this.capture.update(this.renderer, this.scene);
      this.target = this.generator.fromCubemap(this.capture.renderTarget.texture, this.target);
      return this.target.texture;
    }
    const old = this.target;
    this.target = this.generator.fromScene(this.scene, 0.02, 0.1, 100);
    old?.dispose();
    return this.target.texture;
  }
}
