import type * as THREE from 'three';
import { render } from './benchmark';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import { AIR, dimSun, sunTruck } from './ground';
import { linkSky } from './sky';
import { FAR_LIGHT } from './skyline';

/**
 * Same daylight on a skinned character, an accessory or a whole herd. Pete already knows whether
 * the relief and clouds shade him. The others read the cloud map at their feet, once per vertex.
 * The creature lab has its own lights and no landscape fog, so keeps its original materials.
 */
export function characterLight(shader: THREE.WebGLProgramParametersWithUniforms,
  pete?: { sunlight: THREE.IUniform<number>; root: THREE.Object3D }): void {
  if (pete) sunTruck(shader, pete.sunlight);
  if (!render.characterLight) return;
  if (!pete) {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS);
    shader.fragmentShader = dimSun(shader.fragmentShader, 'vCharacter.x');
  } else shader.uniforms.uFeet = { value: pete.root.position };
  Object.assign(shader.uniforms, {
    uKeyColor: FAR_LIGHT.uFarSun, uKeyDirection: FAR_LIGHT.uFarToward, uWeather: AIR.uAir,
    ...(pete ? { uTownNight: FAR_LIGHT.uTownNight } : { uDuskFill: FAR_LIGHT.uDuskFill }),
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      varying vec2 vCharacter;
      ${pete ? 'uniform vec3 uFeet;' : CLOUD_SHADE_GLSL}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
      vCharacter = vec2(1.0, 0.0);
      #ifdef USE_FOG
        ${pete ? `
          // A holster, the glider and the boots have different local origins.
          vCharacter.y = (modelMatrix * vec4(transformed, 1.0)).y - uFeet.y;
        ` : `
          #ifdef USE_INSTANCING
            vec3 foot = (modelMatrix * instanceMatrix[3]).xyz;
          #else
            vec3 foot = modelMatrix[3].xyz;
          #endif
          vCharacter = vec2(cloudShade(foot.xz), transformed.y);
        `}
      #endif`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec2 vCharacter;
      uniform vec3 uKeyColor, uKeyDirection;
      uniform vec4 uWeather;${pete ? '\n      uniform vec3 uTownNight;' : '\n      uniform vec3 uDuskFill;'}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef USE_FOG
        // A hem of local dust, washed away by rain. Keep the dark marks in the painted skin.
        float powder = (1.0 - smoothstep(0.025, 0.33, vCharacter.y)) * (1.0 - uWeather.x);
        vec3 pigment = uDust / max(0.12, max(uDust.r, max(uDust.g, uDust.b)));
        diffuseColor.rgb = mix(diffuseColor.rgb, pigment * (0.18 + 0.5 * diffuseColor.rgb), 0.26 * powder);
      #endif`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #ifdef USE_FOG
        // Below the hat and branches the sand bounces light back. A thin rim faces the sun or moon.
        float sunShare = ${pete ? 'uSunlight' : 'vCharacter.x'};
        vec3 keyDir = mat3(viewMatrix) * uKeyDirection;
        float underside = 1.0 - smoothstep(-0.9, 0.35, dot(normal, viewMatrix[1].xyz));
        float rim = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
        float against = smoothstep(0.05, 0.9, -dot(geometryViewDir, keyDir));
        float edge = rim * rim * rim * against * smoothstep(-0.25, 0.35, dot(normal, keyDir));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uDust * (0.08 + 0.32 * underside) * (0.45 + 0.55 * sunShare);
        reflectedLight.directDiffuse += uKeyColor * (0.17 + 0.28 * diffuseColor.rgb) * edge * sunShare;
        ${pete ? `// In the streets of a town by night: the light of its walls, and a cool hem on his hat and his shoulders.
        float upward = 0.5 + 0.5 * dot(normal, viewMatrix[1].xyz);
        reflectedLight.indirectDiffuse += uTownNight * (diffuseColor.rgb * (0.55 + 0.6 * upward) + (0.1 + 0.5 * diffuseColor.rgb) * rim * rim * smoothstep(0.35, 0.9, upward) * 2.6);` : `// Aubergine and black radish give back next to nothing: from dusk to dawn they were holes in the picture. The sky
        // draws their volume from above and their outline, in their own hue; pale skins hardly change.
        float pale = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        vec3 hue = diffuseColor.rgb / max(pale, 0.02);
        float open = 0.35 + 0.65 * smoothstep(-0.6, 0.9, dot(normal, viewMatrix[1].xyz));
        reflectedLight.indirectDiffuse += uDuskFill * mix(vec3(1.0), hue, 0.7) * (0.11 * open + 0.16 * rim * rim) * (1.0 - smoothstep(0.05, 0.4, pale));`}
        // Compress the brightest diffuse colours as a whole, before Pete's muzzle flash and specular glints.
        vec3 litSkin = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse;
        float peak = max(litSkin.r, max(litSkin.g, litSkin.b));
        float excess = max(0.0, peak - 0.44);
        float keep = min(1.0, (0.44 + excess / (1.0 + 1.65 * excess)) / max(peak, 0.001));
        reflectedLight.indirectDiffuse *= keep;
        reflectedLight.directDiffuse *= keep;
      #endif`);
}
