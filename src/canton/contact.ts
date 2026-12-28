import * as THREE from 'three';
import type { Stage } from '../labs/stage';
import { FAR_LIGHT } from '../skyline';
import { SUN } from '../sun';

/**
 * What touches the ground darkens it, sun or no sun: without it the truck floats as soon as a cloud passes. The ground and
 * the tar work it out themselves, from where the tyres and the boots are: nothing more to draw.
 */
export const CONTACT = {
  /** Each tyre: x, z, height of its foot, 0..1. */
  uTyres: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  /** The body: x, z, sine and cosine of its heading; then half its width, half its length, 0..1. */
  uBody: { value: new THREE.Vector4() }, uBelly: { value: new THREE.Vector3() },
  /** Each boot of Pete: x, z of its middle, 0..1 as it leaves the ground. */
  uBoots: { value: [new THREE.Vector3(), new THREE.Vector3()] },
};
export const CONTACT_GLSL = `
  uniform vec4 uTyres[4], uBody;
  uniform vec3 uBelly, uBoots[2];
  float contactAt(vec3 at) {
    float light = 1.0;
    vec2 d = at.xz - uBody.xy, left = at.xz - uBoots[0].xy, right = at.xz - uBoots[1].xy;
    if (uBelly.z > 0.0 && dot(d, d) < 20.0) {
      vec2 q = abs(vec2(d.x * uBody.w - d.y * uBody.z, d.x * uBody.z + d.y * uBody.w)) - uBelly.xy;
      light *= 1.0 - 0.62 * uBelly.z * smoothstep(0.3, -0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
      for (int k = 0; k < 4; k++) {
        vec2 w = at.xz - uTyres[k].xy, r = vec2(w.x * uBody.w - w.y * uBody.z, w.x * uBody.z + w.y * uBody.w) / vec2(0.24, 0.42);
        light *= 1.0 - 0.78 * uTyres[k].w * exp(-dot(r, r)) * smoothstep(0.6, 0.2, abs(at.y - uTyres[k].z));
      }
    }
    // Tight under each sole, and a breath of shade between them: one wide spot looked like a man in the air.
    if (dot(left, left) < 1.0) light *= (1.0 - 0.72 * uBoots[0].z * exp(-dot(left, left) / 0.018)) * (1.0 - 0.72 * uBoots[1].z * exp(-dot(right, right) / 0.018)) * (1.0 - 0.3 * max(uBoots[0].z, uBoots[1].z) * exp(-dot(left + right, left + right) / 0.4));
    return light;
  }`;

/** What the sun does to the shades drawn beyond the shadow map (`Herds`): away from it, m for each m of height, how dark. */
export const CAST = { uCast: { value: new THREE.Vector4() }, uFocus: { value: new THREE.Vector2() } };

const at = new THREE.Vector3(), LUMA = new THREE.Vector3(0.3, 0.59, 0.11);
const bright = ({ r, g, b }: THREE.Color) => r * LUMA.x + g * LUMA.y + b * LUMA.z;
/** Of the ankle of Pete over his sole, m. */
const ANKLE = 0.075;
/** Follows the truck and Pete, once per image. */
export class Contact {
  private readonly tyres: THREE.Object3D[];
  private readonly radius: number;
  private readonly feet: THREE.Object3D[];
  constructor(private readonly stage: Stage) {
    const { body } = stage.vehicle;
    this.tyres = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'].map((name) => body.getObjectByName(name)).filter((one) => !!one);
    const box = this.tyres.length === 4 ? new THREE.Box3().setFromObject(this.tyres[0]) : null;
    this.feet = ['foot_L', 'foot_R'].map((name) => stage.hero.figure.root.getObjectByName(name)).filter((one) => !!one);
    this.radius = box ? (box.max.y - box.min.y) / 2 : 0.4;
  }
  update(): void {
    const { stage: { vehicle, hero, ground, focus }, tyres, radius } = this, { uTyres, uBody, uBelly, uBoots } = CONTACT, floor = (x: number, z: number, y: number) => ground.deck(x, z, y) ?? ground.height(x, z);
    if (tyres.length === 4) {
      let x = 0, z = 0, most = 0;
      const heading = vehicle.drawnHeading;
      tyres.forEach((tyre, k) => {
        tyre.updateWorldMatrix(true, false);
        at.setFromMatrixPosition(tyre.matrixWorld);
        const foot = at.y - radius, share = THREE.MathUtils.clamp(1 - (foot - floor(at.x, at.z, at.y) - 0.05) / 0.35, 0, 1);
        uTyres.value[k].set(at.x, at.z, foot, share);
        x += at.x / 4; z += at.z / 4; most = Math.max(most, share);
      });
      uBody.value.set(x, z, Math.sin(heading), Math.cos(heading));
      uBelly.value.set(0.82, 1.95, most);
    } else uBelly.value.z = 0;
    const { heading, position: { x, y, z } } = hero;
    uBoots.value.forEach((boot, k) => {
      const foot = this.feet[k];
      if (foot) { foot.updateWorldMatrix(true, false); at.setFromMatrixPosition(foot.matrixWorld); } else at.set(x, y + ANKLE, z);
      // (The bone is the ankle: the sole goes on in front of it.)
      const u = at.x + 0.05 * Math.sin(heading), v = at.z + 0.05 * Math.cos(heading);
      boot.set(u, v, hero.out ? THREE.MathUtils.clamp(1 - (at.y - ANKLE - floor(u, v, y) - 0.05) / 0.35, 0, 1) : 0);
    });
    // How much darker the shade is than the sun, as the eye sees it.
    const { uFarSun, uFarShade } = FAR_LIGHT, sun = bright(uFarSun.value) * Math.max(0, SUN.y), sky = bright(uFarShade.value), flat = Math.hypot(SUN.x, SUN.z) || 1;
    CAST.uCast.value.set(-SUN.x / flat, -SUN.z / flat, Math.min(14, flat / Math.max(0.03, SUN.y)), SUN.y > 0.02 ? 1 - (sky / (sun + sky || 1)) ** 0.45 : 0);
    CAST.uFocus.value.set(focus.x, focus.z);
  }
}
