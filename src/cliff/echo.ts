import * as THREE from 'three';
import { SUN } from '../sun';

const TINT = new THREE.Color();
/**
 * The light of a gorge. The red rock in the sun lights the shade across, and that shade leans to violet; the air thickens
 * with the depth; the rock keeps its beds as far as one sees it. Uniforms for the whole town, no light of the scene.
 */
export class Echo {
  readonly uniforms = {
    uEcho: { value: new THREE.Color(0) }, uEchoWay: { value: new THREE.Vector3(1, 0, 0) }, /** What the sky gives to the shade. */ uFill: { value: new THREE.Color(0) }, /** 0..1: day. */ uDay: { value: 1 },
    uAir: { value: new THREE.Color() }, uAirHigh: { value: new THREE.Color() }, uAirSun: { value: new THREE.Color() }, uSunWay: { value: new THREE.Vector3(0, 1, 0) },
    /** y of the corniche. */ uAirBase: { value: 0 }, /** 0..1: how much of that air there is, for who looks from outside. */ uAirShare: { value: 1 },
  };
  private hour = -9;
  /** `rock`: the material paints cliffs. */
  wear(material: THREE.Material): void {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      const swap = (from: string, to: string) => { shader.fragmentShader = shader.fragmentShader.split(from).join(to); };
      shader.fragmentShader = `uniform float uAirBase, uAirShare, uDay;\nuniform vec3 uEcho, uEchoWay, uFill, uAir, uAirHigh, uAirSun, uSunWay;\n${shader.fragmentShader}`;
      // Lamps: a pool of honey, not a furnace.
      swap('around.w * 3.4 * uPower', 'around.w * 1.9 * max(uPower, 0.62 * uDay * smoothstep(0.75, 0.3, around.z))');
      // (By day too under the roofs, where no sky comes in: what the ground of the road sends into a shop.) swap('vec3(1.0, 0.44, 0.12)', 'vec3(1.0, 0.5, 0.2)');
      // The rock of the gorge is drawn larger than that of the hills. Farther than that drawing goes, the same one takes over at the size of a wall: the beds are seen from the other bank.
      swap('vec4(ROCK, 5.0, 5.0, 1.15)', 'vec4(ROCK, 9.5, 7.0, 0.7)');
      swap('paint *= mix(1.0, value, 1.05) *', `
            float afar = smoothstep(24.0, 60.0, away);
            if (afar > 0.0) {
              if (close <= 0.0) spread(vOwn, flatWay, vec3(0.0, 1.0, 0.0));
              Skin wall = skinAt(ROCK, vec2(44.0, 27.0), vec2(0.13, 0.41));
              value = mix(value, 1.0 + (wall.tone.r * 2.0 - 1.0) * 1.7, afar); warm = mix(warm, (wall.tone.g - 0.5) * 1.5, afar);
              hollow = mix(hollow, mix(0.5, 1.0, smoothstep(0.12, 0.5, wall.curve)), afar);
              lean += wall.push * 1.5 * afar * (1.0 - smoothstep(240.0, 420.0, away));
              // Drawn that large alone it is a blur from the other bank: its ledges and its joints, three times smaller, over it.
              float across = afar * (1.0 - smoothstep(130.0, 260.0, away));
              if (across > 0.0) {
                Skin ledge = skinAt(ROCK, vec2(13.0, 8.5), vec2(0.71, 0.08));
                value *= mix(1.0, 0.42 + 1.16 * ledge.tone.r, across);
                hollow *= mix(1.0, mix(0.55, 1.0, smoothstep(0.15, 0.5, ledge.curve)), across);
                lean += ledge.push * 1.1 * across;
              }
            }
            // Thin beds, pale or dark, that go on from one side to the other.
            float level = vPlace.y - uAirBase + 0.035 * vPlace.x + 2.6 * (broad.r - 0.5), sheet = texture2D(uNoise, vec2(level * 0.019, 0.31 + 0.0006 * vPlace.x)).g, line = texture2D(uNoise, vec2(level * 0.043 + 0.37, 0.77 + 0.0009 * vPlace.z)).b;
            paint *= mix(vec3(1.0), mix(vec3(0.76, 0.72, 0.78), vec3(1.24, 1.2, 1.12), smoothstep(0.32, 0.68, sheet)), upright) * (1.0 - 0.3 * upright * (1.0 - smoothstep(0.0, 0.35, line)));
            // Within reach of the hand the drawing of a cliff is only a blur: the same strokes again, a fifth as large, then the slabs its top has split into.
            nigh = 1.0 - smoothstep(12.0, 26.0, away);
            if (nigh > 0.0) {
              Skin grit = skinAt(ROCK, vec2(2.3, 1.7), vec2(0.57, 0.23));
              float flank = 1.0 - smoothstep(0.42, 0.72, facing.y);
              value = mix(value, value * (0.3 + 1.4 * grit.tone.r), nigh);
              hollow *= mix(1.0, mix(0.6, 1.0, smoothstep(0.15, 0.5, grit.curve)), nigh);
              lean = mix(lean, lean * 0.6 + grit.push * 0.85, nigh);
              if (flank < 1.0) {
                // The strokes of a wall mean nothing once it lies flat: they look like a picture pulled by its corner. There, a pavement
                // split by the sun, large plates then small ones, its broken crumbs, and sand in all that is low.
                float lies = (1.0 - flank) * nigh;
                Skin slab = skinAt(FLAGS, vec2(7.3, 6.1), vec2(0.21, 0.64)), chip = skinAt(FLAGS, vec2(2.3, 2.6), vec2(0.43, 0.11)), crumb = skinAt(EARTH, vec2(1.7, 1.7), vec2(0.0));
                float split = smoothstep(0.05, 0.2, slab.tone.a), small = smoothstep(0.42, 0.66, broad.b + 0.5 * (slab.tone.b - 0.5)), joint = mix(1.0, smoothstep(0.03, 0.2, chip.tone.a), small);
                float level = 0.6 * slab.tone.b + 0.4 * chip.tone.b;
                value = mix(value, (0.78 + 0.44 * slab.tone.r) * mix(1.0, 0.7 + 0.6 * chip.tone.r, 0.4 + 0.6 * small) * (0.82 + 0.36 * crumb.tone.r) * mix(0.5, 1.0, split) * mix(0.62, 1.0, joint) * (0.72 + 0.56 * broad.g), lies);
                warm = mix(warm, 0.6 * (chip.tone.g - 0.5) + 0.5 * (slab.tone.g - 0.5), lies);
                hollow = mix(hollow, mix(0.6, 1.0, smoothstep(0.2, 0.5, slab.curve)), lies);
                lean = mix(lean, slab.push * 1.1 + chip.push * (0.35 + 0.55 * small) + crumb.push * 0.45, lies);
                drifted = lies * smoothstep(0.62, 0.3, level + 0.9 * (broad.r - 0.42)) * (0.55 + 0.45 * crumb.tone.b);
              }
            }
            paint *= mix(1.0, value, 0.6 + 0.35 * nigh) *`);
      swap('float hollow = 1.0;', 'float hollow = 1.0, nigh = 0.0, drifted = 0.0;');
      // Sand lies in what the stone leaves it, not over all of it.
      swap('float lying = smoothstep(0.55, 0.95, facing.y) *', 'float lying = (1.0 - 0.72 * nigh) * smoothstep(0.55, 0.95, facing.y) *');
      swap('paint = mix(paint, uSand * (0.8 + 0.3 * value * 0.5), lying);', 'lying = max(lying, drifted);\n            paint = mix(paint, uSand * (0.8 + 0.3 * value * 0.5), lying);');
      // The light under the roofs is worked out up to a height: above it the sky comes back slowly, not at a line.
      swap('* step(0.0, rim.y);', '* step(0.0, p.y) * smoothstep(0.0, 9.0, (1.0 - p.y) * uBoxSize.y);');
      const lamps = shader.fragmentShader.includes('vec4 around') ? 'around.w * uPower' : '0.0';
      swap('#include <opaque_fragment>', `
        // In the shade the red goes quiet and leans to violet: gold and violet share the picture. What a lamp lights stays warm.
        float sunny = dot(reflectedLight.directDiffuse, vec3(0.3, 0.6, 0.1)), seen = max(1e-4, dot(outgoingLight, vec3(0.3, 0.6, 0.1)));
        float shady = uDay * (1.0 - smoothstep(0.05, 0.6, sunny / seen)) * (1.0 - smoothstep(0.02, 0.2, ${lamps}));
        outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.3, 0.52, 0.18)) * vec3(1.2, 1.0, 1.2), 0.16 * shady * smoothstep(0.6, 0.86, (diffuseColor.r - diffuseColor.b) / max(1e-3, diffuseColor.r)));
        // The air of the gorge: violet at the bottom, rose above, gold toward the sun. It thickens with the distance and the depth.
        vec3 airWay = (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
        float airFar = length(airWay), airDepth = clamp(-(cameraPosition.y - uAirBase + 0.5 * airWay.y) / 60.0, -0.8, 1.0);
        float air = 1.0 - exp(-max(0.0, airFar - 24.0) * (0.0046 + 0.0026 * airDepth));
        // What lies at the very bottom lies under a sheet of it, from wherever one looks.
        air = max(air, 0.62 * smoothstep(26.0, 60.0, uAirBase - cameraPosition.y - airWay.y) * smoothstep(20.0, 75.0, airFar));
        float airSun = pow(max(0.0, dot(airWay / airFar, uSunWay)), 5.0);
        vec3 airTone = mix(mix(uAirHigh, uAir, clamp(0.5 + 0.8 * airDepth, 0.0, 1.0)), uAirSun, airSun * 0.8);
        outgoingLight = mix(outgoingLight, airTone, uAirShare * min(0.9, air * (1.0 + 0.25 * airSun)));
        #include <opaque_fragment>`);
      swap('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 echoSide = inverseTransformDirection(normal, viewMatrix);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (uEcho * (0.45 + 0.55 * clamp(0.5 + 0.5 * dot(echoSide, uEchoWay), 0.0, 1.0)) * (1.0 - 0.35 * max(0.0, echoSide.y)) + uFill * (0.6 + 0.4 * echoSide.y));`);
    };
    material.customProgramCacheKey = () => `${key}-echo7`;
  }
  /** Once per image, no more than a comparison when nothing has moved. */
  turn(): boolean {
    if (Math.abs(SUN.y - this.hour) < 0.002) return false;
    this.hour = SUN.y;
    const day = THREE.MathUtils.smoothstep(SUN.y, -0.02, 0.16), low = 1 - THREE.MathUtils.smoothstep(SUN.y, 0.25, 0.8), { uEcho, uEchoWay, uFill, uDay, uAir, uAirHigh, uAirSun, uSunWay } = this.uniforms;
    uDay.value = day;
    uEcho.value.setRGB(1.06, 0.76, 0.56).multiplyScalar(day * (0.3 + 0.62 * low));
    uFill.value.setRGB(0.3, 0.33, 0.52).multiplyScalar(day * (0.2 + 0.1 * low));
    const lit = day, dark = 1 - day;
    uAir.value.setHex(0x46408a).lerp(TINT.setHex(0x6a5c92), 1 - low).multiplyScalar(lit).add(TINT.setHex(0x1a2250).multiplyScalar(dark * 0.6));
    uAirHigh.value.setHex(0x8f78ae).lerp(TINT.setHex(0xd8c6c4), 1 - low).multiplyScalar(lit).add(TINT.setHex(0x2a2f68).multiplyScalar(dark * 0.6));
    uAirSun.value.setHex(0xe89f68).multiplyScalar(lit * (0.45 + 0.4 * low));
    uSunWay.value.set(SUN.x, SUN.y, SUN.z);
    // It comes from the side away from the sun, where the lit wall is.
    uEchoWay.value.set(-SUN.x, -0.25, -SUN.z).normalize();
    return true;
  }
}
