import type { Car } from './vehicle';
import * as THREE from 'three';

/** Exhaust tips, in the axes of the truck (m). */
const TIPS = [new THREE.Vector3(0.62, 0.43, -2.5), new THREE.Vector3(-0.62, 0.43, -2.5)];
const LENGTH = 1.45; // m
const RADIUS = 0.15; // m
const FLARE = { size: 0.9, fade: 0.25 }; // longer at ignition, s
const GLOW = { color: 0xff8a3c, intensity: 5, reach: 10, decay: 1.2 };

/**
 * The glow of the turbo, off. Vehicles without flames carry it too: three.js builds every material for an
 * exact number of lights, so a vehicle with one more would recompile the whole world.
 */
export const unlitGlow = () => new THREE.PointLight(GLOW.color, 0, GLOW.reach, GLOW.decay);

/** Boost flames: hollow shells, brighter in the middle of their outline, so they look full from any side. */
export class Flames {
  private readonly uniforms = { uTime: { value: 0 }, uLevel: { value: 0 } };
  private readonly group = new THREE.Group();
  private readonly light = unlitGlow();
  private flare = 0;
  private before = 0;

  constructor(truck: THREE.Object3D, car: Car) {
    const bike = car === 'sv650';
    const peugeot = car === 'peugeot';
    const tips = car === 'tuktuk' ? [new THREE.Vector3(-0.4, 0.27, -1.37)]
      : car === 'vw' ? [new THREE.Vector3(0.56, 0.31, -2.22)]
      : car === 'sandshark' ? [new THREE.Vector3(0.151, 0.99, -1.42), new THREE.Vector3(-0.151, 0.99, -1.42)]
      : car === 'hopper' ? [new THREE.Vector3(0.37, 1.18, -2.42), new THREE.Vector3(-0.37, 1.18, -2.42)]
      : car === 'multipla' ? [new THREE.Vector3(0.29, 0.27, -1.9)]
      : car === 'barbie' ? [new THREE.Vector3(0.215, 0.318, -2.09), new THREE.Vector3(-0.215, 0.318, -2.09)]
      : car === 'impala' ? [new THREE.Vector3(0.6, 0.27, -2.95), new THREE.Vector3(-0.6, 0.27, -2.95)]
      : car === 'delorean' ? [new THREE.Vector3(0.36, 0.98, -2.2), new THREE.Vector3(-0.36, 0.98, -2.2)]
      : car === 'citroen' ? [new THREE.Vector3(0.52, 0.31, -1.8)]
      : car === 'gti' ? [new THREE.Vector3(0.475, 0.25, -1.8)]
      : car === 'nissan' ? [new THREE.Vector3(0.535, 0.315, -2.15), new THREE.Vector3(0.463, 0.315, -2.15)]
      : car === 'landcruiser' ? [new THREE.Vector3(-0.52, 0.455, -2.85)]
      : car === 'oldtimer' ? [new THREE.Vector3(-0.5, 0.42, -2.15)]
      : car === 'forklift' ? [new THREE.Vector3(0, 0.6, -1.2)]
      : car === 'boomlift' ? [new THREE.Vector3(0.45, 1.15, -1.3)]
      : car === 'sv650' ? [new THREE.Vector3(-0.22, 0.59, -0.83)]
      : peugeot ? [new THREE.Vector3(0.64, 0.28, -2.12), new THREE.Vector3(-0.64, 0.28, -2.12)] : TIPS;
    // `uv.y` runs from the tip of the pipe (0) to the end of the flame (1).
    const profile = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return new THREE.Vector2(RADIUS * (0.55 + 1.5 * t) * (1 - t) ** 0.8 + 1e-4, t * LENGTH);
    });
    const geometry = new THREE.LatheGeometry(profile, 14).rotateX(-Math.PI / 2); // along -Z, backward
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // glows, but also covers: light alone would be lost on bright sand
      vertexShader: `
        uniform float uTime;
        varying float vAlong;
        varying vec3 vNormal;
        varying vec3 vToEye;
        void main() {
          vAlong = uv.y;
          vec3 p = position;
          float phase = position.z * 9.0 + uTime * 47.0;
          p.xy *= 1.0 + 0.16 * vAlong * sin(phase);
          p.x += 0.035 * vAlong * sin(uTime * 31.0 + position.z * 5.0);
          p.y += 0.035 * vAlong * sin(uTime * 39.0 + position.z * 4.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNormal = normalMatrix * normal;
          // Only across the flame: seen from right behind, it would vanish otherwise.
          vec3 axis = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
          vToEye = -mv.xyz;
          vToEye -= axis * dot(vToEye, axis);
          vNormal -= axis * dot(vNormal, axis);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uLevel;
        varying float vAlong;
        varying vec3 vNormal;
        varying vec3 vToEye;
        void main() {
          float facing = abs(dot(normalize(vNormal), normalize(vToEye)));
          vec3 color = mix(vec3(0.08, 0.28, 1.7), vec3(1.7, 0.36, 0.03), smoothstep(0.12, 0.5, vAlong));
          color += vec3(0.9, 1.1, 1.4) * pow(facing, 6.0) * smoothstep(0.3, 0.0, vAlong);
          #ifdef TONE_MAPPING
            color /= toneMappingExposure; // the same fire by day and by night
          #endif
          float alpha = uLevel * pow(facing, 1.6) * pow(1.0 - vAlong, 0.8);
          gl_FragColor = vec4(color, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb *= alpha;
          gl_FragColor.a *= 0.55;
        }`,
    });
    for (const at of tips) {
      const flame = new THREE.Mesh(geometry, material);
      if (bike) flame.scale.setScalar(0.65);
      flame.position.copy(at);
      this.group.add(flame);
    }
    this.group.visible = false;
    // Always in the scene, even unlit: adding a light would recompile every material.
    this.light.position.set(0, 0.55, tips[0].z - 0.7);
    truck.add(this.group, this.light);
  }

  /** `level`: 0..1. `night`: 0..1, the glow on the ground only shows in the dark. */
  update(level: number, night: number, dt: number): void {
    if (level > 0.15 && this.before <= 0.15) this.flare = 1;
    this.before = level;
    this.flare *= Math.exp(-dt / FLARE.fade);
    const time = (this.uniforms.uTime.value = (this.uniforms.uTime.value + dt) % 1000);
    this.uniforms.uLevel.value = Math.min(1, level * 1.2);
    this.group.visible = level > 0.02;
    const flicker = 1 + 0.13 * Math.sin(time * 61) + 0.09 * Math.sin(time * 37 + 1);
    for (const flame of this.group.children) {
      flame.scale.set(0.7 + 0.3 * level, 0.7 + 0.3 * level, Math.max(0.01, level * flicker * (1 + FLARE.size * this.flare)));
    }
    this.light.intensity = level > 0.02 ? GLOW.intensity * level * flicker * (0.15 + 0.85 * night) : 0;
  }
}
