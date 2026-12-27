/** Colours in linear light. Both levels of the ground take their lava from the same rock. */
export const BASALT = [0.026, 0.021, 0.029] as const;
export const lava = (basalt: number, salt: number): number =>
  Math.min(1, basalt * (1.45 - 0.45 * basalt)) * (1 - salt);

/** Wind and water work at different scales. No map of screen pixels, so everything stays put as the eye moves. */
export const SURFACE_GLSL = `
  uniform float uSurfaceTime;
  const vec3 basaltTone = vec3(${BASALT.join(', ')});

  // A thin vein of sap at the edge of a branching dark seam. Strongest in hollows where the roots break through.
  float weedVein(inout vec3 soil, float spread, float hollow, float broad, float small, float pixel) {
    float spreadHere = smoothstep(0.0, 0.2, spread) * smoothstep(0.06, 0.85, spread + 0.28 * (broad - 0.5) + 0.1 * (small - 0.5));
    float seam = abs(broad + 0.24 * (small - 0.5) - 0.5);
    float width = 0.018 + 0.024 * hollow;
    float sap = (1.0 - smoothstep(0.0, width + 0.09 * pixel, seam)) * (1.0 - smoothstep(0.12, 0.8, pixel));
    vec3 husk = mix(vec3(0.076, 0.037, 0.08), vec3(0.19, 0.085, 0.065), small);
    husk *= mix(0.52, 1.0, smoothstep(0.01, 0.12, seam));
    soil = mix(soil, mix(husk, vec3(0.36, 0.055, 0.17), sap), spreadHere * 0.89);
    return spreadHere * sap;
  }

  #ifdef NEAR_GROUND
  // A few of the quartz grains turn their polished face towards the eye. Fade before sub-pixel glints can crawl.
  float quartz(vec2 p, vec3 eye, vec3 sun, float pixel) {
    vec2 grid = p * 8.0, cell = floor(grid);
    float rank = hash(cell);
    vec2 jitter = fract(rank * vec2(171.0, 213.0)) - 0.5;
    vec2 off = grid - cell - 0.5 - jitter * 0.6;
    float area = 1.0 - smoothstep(0.03, 0.14 + 2.0 * pixel, length(off));
    vec2 angle = eye.xz + sun.xz + jitter * 0.82;
    return area * smoothstep(0.93, 0.97, rank) * (1.0 - smoothstep(0.018, 0.12, dot(angle, angle)));
  }
  #endif

  // The trade wind lays down long combs. A second, oblique train breaks them into moving patches of light.
  vec3 waterSlope(vec2 p, float pixel, float far) {
    vec2 at = vec2(dot(p, uWind), dot(p, vec2(-uWind.y, uWind.x)));
    float band = sin(0.68 * at.y + 0.38 * at.x - 0.72 * uSurfaceTime);
    float wave = cos(at.x * 2.3 - uSurfaceTime * 1.75 + 1.6 * band);
    float crossWave = sin(at.y * 3.9 - at.x * 1.4 - uSurfaceTime * 2.1);
    float visible = 1.0 - smoothstep(0.25, 1.4, pixel);
    float flutter = 0.0;
    #ifdef NEAR_GROUND
    flutter = sin(at.x * 11.0 + crossWave - uSurfaceTime * 3.3) *
      (1.0 - smoothstep(0.07, 0.26, pixel)) * (1.0 - smoothstep(24.0, 72.0, far));
    #endif
    vec2 slope = uWind * (0.057 * wave + 0.019 * flutter) + vec2(-uWind.y, uWind.x) * (0.027 * crossWave);
    return normalize(vec3(slope.x, 1.0, slope.y) * vec3(visible, 1.0, visible));
  }

  // Heat lifts horizontal ribbons of sky from hot salt, tar and bare dunes. Never displace the vehicle or the camera.
  float hotAir(vec2 p, inout vec3 seen, float grazing, float far, float hot, float level) {
    float curl = sin(dot(p, vec2(0.15, 0.27)) - 2.1 * uSurfaceTime);
    float wave = 0.008 * curl + 0.006 * sin(dot(p, vec2(-0.49, 0.33)) + 3.4 * uSurfaceTime + curl);
    seen.y = abs(grazing + wave) + 0.18 * (1.0 + curl);
    seen.xz += wave * vec2(-seen.z, seen.x);
    return hot * (1.0 - smoothstep(0.009, 0.044, grazing + wave)) * smoothstep(90.0, 240.0, far) * level;
  }`;
