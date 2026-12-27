import type * as THREE from 'three';
import { render } from './benchmark';
import { SETTLED, SETTLED_GLSL } from './settled-sand';
import { linkSky } from './sky';

/**
 * The sand of the place, lying on whatever people left there: on what faces the sky, and up the first metre from the
 * ground. For the models that bring their own pictures (the plain ones of kit.ts wear theirs with their rust). One
 * noise per pixel, close by only: from afar the mean of it is enough.
 */
export function dusted(shader: THREE.WebGLProgramParametersWithUniforms): void {
  linkSky(shader);
  if (!render.dust) return;
  shader.uniforms.uSettled = { value: SETTLED.texture };
  shader.vertexShader = `varying vec4 vDusty;\nvarying vec3 vSettled;\n${SETTLED_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
    {
      vec3 upward = objectNormal;
      vec4 at = vec4(position, 1.0), foot = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        upward = mat3(instanceMatrix) * upward;
        at = instanceMatrix * at;
        foot = instanceMatrix * foot;
      #endif
      at = modelMatrix * at;
      foot = modelMatrix * foot;
      vSettled = settledAt(foot.xz);
      // (Metres from the foot of the thing: far from the origin, a place of the world has too few digits left for a grain.)
      vDusty = vec4(at.xyz - foot.xyz, normalize(mat3(modelMatrix) * upward).y);
    }`);
  shader.fragmentShader = `varying vec4 vDusty;\nvarying vec3 vSettled;
    float drift(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      vec4 n = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1.0, 0.0), vec2(12.99, 78.23)), dot(i + vec2(0.0, 1.0), vec2(12.99, 78.23)), dot(i + 1.0, vec2(12.99, 78.23)))) * 43758.5);
      return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
    }
    ${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float broad = 0.5;
        if (length(vViewPosition) < 140.0) broad = drift(vDusty.xz * 0.55 + vDusty.y * 0.31);
        float lying = 0.66 * smoothstep(0.3, 0.95, vDusty.w) * smoothstep(0.12, 0.85, broad);
        float splashed = 0.5 * smoothstep(1.3, 0.0, abs(vDusty.y)) * (0.45 + 0.8 * broad);
        diffuseColor.rgb = mix(diffuseColor.rgb, vSettled, min(0.7, max(lying, splashed)));
      }`);
}
