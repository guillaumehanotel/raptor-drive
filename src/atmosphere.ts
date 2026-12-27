import * as THREE from 'three';
import { bake } from './bake';

/**
 * One tile of turbulence for the blown sand, the dust lanes in the Milky Way and the lunar seas.
 * The three scales stay separate: a ribbon of sand and a band of stars need different proportions.
 */
export function turbulence(renderer: THREE.WebGLRenderer): THREE.Texture {
  return bake(renderer, 256, `
    float grain(vec2 p) {
      vec3 q = fract(p.xyx * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    float tile(vec2 at, float cells) {
      vec2 p = at * cells, a = floor(p), b = mod(a + 1.0, cells), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(grain(a), grain(vec2(b.x, a.y)), f.x), mix(grain(vec2(a.x, b.y)), grain(b), f.x), f.y);
    }
    void main() {
      gl_FragColor = vec4(tile(UV, 7.0), tile(UV, 23.0), tile(UV, 67.0), grain(gl_FragCoord.xy));
    }`, THREE.RGBAFormat);
}

/** Once in a while a bright point trails down the sky. A fixed clock gives repeatable shots. */
export function meteor(time: number, out: THREE.Vector4): void {
  const lap = Math.floor(time / 53), age = time - 53 * lap - 27 - 12 * Math.sin(lap * 13.1);
  out.w = 0;
  if (age < 0 || age > 1) return;
  const angle = lap * 2.4 + age * 0.47, altitude = 0.78 - age * 0.31, radius = Math.cos(altitude);
  out.set(radius * Math.sin(angle), Math.sin(altitude), radius * Math.cos(angle), Math.sin(age * Math.PI));
}

export const STARS_GLSL = `
  uniform sampler2D uTurbulence;
  uniform vec4 uStreak;
  // A great circle tilted across the sky, with the brightest regions broken by two dark lanes.
  vec3 galaxy(vec3 d) {
    float across = dot(d, vec3(0.36, 0.48, 0.8));
    vec3 dust = vec3(0.0);
    if (abs(across) < 0.35) {
      float along = atan(dot(d, vec3(0.48, 0.64, -0.6)), dot(d, vec3(0.8, -0.6, 0.0))) * 0.15915494;
      vec4 field = textureLod(uTurbulence, vec2(4.0 * along, across + 0.5), 0.0);
      float lane = across + dot(field.rgb - 0.5, vec3(0.12, 0.045, 0.02));
      float mass = dot(field.rgb, vec3(0.48, 0.34, 0.18));
      float core = 1.0 - smoothstep(0.0, 0.18, abs(lane));
      float band = (1.0 - smoothstep(0.0, 0.35, abs(across))) * (0.25 + 0.75 * core);
      float clouds = mix(0.25, 1.0, smoothstep(0.0, 0.035, abs(lane))) * (0.2 + 0.8 * mass);
      dust = mix(vec3(0.035, 0.062, 0.12), vec3(0.135, 0.075, 0.14), field.r) * band * clouds;
      dust += vec3(0.34, 0.38, 0.45) * band * mass * smoothstep(0.97, 1.0, field.a);
    }
    if (uStreak.w > 0.0) {
      vec3 side = normalize(vec3(uStreak.z, 0.0, -uStreak.x));
      vec3 axis = normalize(side - 0.8 * cross(uStreak.xyz, side));
      float back = max(0.0, dot(uStreak.xyz - d, axis));
      float width = length(normalize(uStreak.xyz - axis * back) - d);
      dust += vec3(1.0, 0.88, 0.68) * uStreak.w * (1.0 - smoothstep(0.0003, 0.0026, width)) * (1.0 - smoothstep(0.0, 0.13, back));
    }
    return dust;
  }
  // Tied to the moon itself: the markings do not swim over the face as it rises.
  float moonFace(vec3 d, vec3 moon) {
    vec3 right = normalize(vec3(moon.z, 0.0, -moon.x));
    vec2 uv = vec2(dot(d, right), dot(d, cross(moon, right))) * 40.0;
    vec3 basins = textureLod(uTurbulence, uv * 0.32 + 0.53, 0.0).rgb;
    float sea = smoothstep(0.44, 0.59, dot(basins, vec3(0.54, 0.36, 0.1)));
    return (0.94 - 0.58 * sea) * (1.0 - 0.42 * smoothstep(0.45, 1.0, dot(uv, uv)));
  }`;
