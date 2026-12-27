import * as THREE from 'three';

/**
 * The weather turns the wind. The long ridges are still aligned to the prevailing wind of worldgen.
 * The two fronts below travel in world space. Only their phases move, so a change of heading never
 * spins a kilometre of scenery around the origin. Both the CPU and the shaders sample this field.
 */
const A = [0.043, 0.057], B = [-0.081, 0.122]; // radians per metre
const TURN = 2 * Math.PI, SPEED = 8; // m/s under the usual breeze

export const BREEZE = {
  uFlow: { value: new THREE.Vector4(0, 1, 1, 0) }, // direction, strength, phase of flutter
  uFronts: { value: new THREE.Vector2() },
  uCreepSlip: { value: 0 }, // m across the wind, for the ground pattern
  uDriveSpeed: { value: 0 }, // m/s
};
/** What the truck pushes aside while passing a plant: x, z, reach in m, strength. */
export const DRAUGHT = { value: new THREE.Vector4(0, 0, 1, 0) };

export function advanceWind(dt: number, direction: THREE.Vector2, strength: number, speed: number): void {
  const { uFlow, uFronts, uDriveSpeed } = BREEZE, wind = uFlow.value, phase = uFronts.value;
  const run = dt * SPEED * strength;
  wind.set(direction.x, direction.y, strength, (wind.w + run * 0.21) % TURN);
  phase.x = (phase.x + run * (A[0] * direction.x + A[1] * direction.y)) % TURN;
  phase.y = (phase.y + run * (B[0] * direction.x + B[1] * direction.y)) % TURN;
  uDriveSpeed.value = Math.abs(speed);
}

/** When the sand streaks turn, leave their pattern fixed at the eye, even far from the origin. */
export function driftSand(dt: number, x: number, z: number, direction: THREE.Vector2, strength: number,
  previous: THREE.Vector2, metres: number, repeat: readonly [number, number]): number {
  const dx = direction.x - previous.x, dz = direction.y - previous.y;
  const slip = BREEZE.uCreepSlip;
  slip.value = (slip.value - x * dz + z * dx) % repeat[1];
  return (metres + dt * SPEED * strength + x * dx + z * dz) % repeat[0];
}

/** Local share of the weather's wind, 0.25 to 1.15. */
export function gustAt(x: number, z: number): number {
  const phase = BREEZE.uFronts.value, wave = Math.sin(x * A[0] + z * A[1] - phase.x);
  return 0.7 + 0.31 * wave + 0.14 * Math.sin(x * B[0] + z * B[1] - phase.y + 0.9 * wave);
}

export const BREEZE_GLSL = `
  uniform vec4 uFlow;
  uniform vec2 uFronts;
  uniform float uCreepSlip, uDriveSpeed;
  float gustAt(vec2 at) {
    float wave = sin(dot(at, vec2(${A.join(', ')})) - uFronts.x);
    return 0.7 + 0.31 * wave + 0.14 * sin(dot(at, vec2(${B.join(', ')})) - uFronts.y + 0.9 * wave);
  }`;

/** Wind in the direction of the world, even when each stem has its own rotation. */
export const SWAY_GLSL = `
  ${BREEZE_GLSL}
  vec2 sway(mat4 stem, float bend) {
    vec2 at = stem[3].xz;
    float phase = uFlow.w - dot(at, vec2(0.05, 0.11));
    vec2 push = uFlow.xy * (0.75 + 0.55 * sin(phase)) + vec2(-uFlow.y, uFlow.x) * (0.28 * sin(phase * 3.0));
    vec2 local = vec2(dot(push, stem[0].xz), dot(push, stem[2].xz));
    return local * (bend * min(uFlow.z, 3.0) * gustAt(at) * inversesqrt(max(0.001, dot(stem[0].xyz, stem[0].xyz))));
  }`;
