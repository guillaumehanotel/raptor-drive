import * as THREE from 'three';

/** Shared by every sky, set by the daylight. */
export const SKY = {
  uSun: { value: new THREE.Vector3(0, 1, 0) },
  uZenith: { value: new THREE.Color() },
  uMiddle: { value: new THREE.Color() },
  uHaze: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uNight: { value: 0 },
};

/** Clear desert sky: haze on the horizon (same color as the fog), soft sun, then the moon and the stars. */
export function createSky(): THREE.Mesh {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: SKY,
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          // Rotation only: the sky stays centered on whatever camera renders it.
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uSun, uHaze, uZenith, uMiddle, uGlow;
        uniform float uNight;
        varying vec3 vDirection;
        vec3 hash3(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.xxy + p.yxx) * p.zyx);
        }
        void main() {
          vec3 d = normalize(vDirection);
          float h = max(d.y, 0.0);
          vec3 color = mix(uMiddle, uZenith, smoothstep(0.12, 0.75, h));
          color = mix(uHaze, color, smoothstep(0.0, 0.2, h));
          float s = max(dot(d, uSun), 0.0);
          color += uGlow * (pow(s, 8.0) * 0.18 + pow(s, 900.0) * 6.0 * smoothstep(-0.02, 0.01, d.y));
          if (uNight > 0.01) {
            vec3 cell = floor(d * 110.0);
            vec3 star = hash3(cell + 200.0);
            float spot = 1.0 - smoothstep(0.0, 0.16, length(fract(d * 110.0) - 0.25 - 0.5 * star));
            float moon = dot(d, -uSun);
            float disc = smoothstep(0.99966, 0.99974, moon);
            float seas = 0.75 + 0.25 * smoothstep(-0.3, 0.5, sin(d.x * 160.0 + 1.0) * sin(d.y * 210.0) + 0.5 * sin(d.z * 330.0));
            color += uNight * smoothstep(0.03, 0.25, h) * (1.0 - disc) * spot * step(0.93, star.z) * (0.3 + star.x) * vec3(0.85, 0.92, 1.0);
            color += uNight * vec3(0.75, 0.85, 1.0) * (disc * 1.6 * seas + pow(max(moon, 0.0), 220.0) * 0.07) * smoothstep(-0.01, 0.02, d.y);
          }
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

/** Reflections on the paint and soft light in the shade: that same sky above, lit sand below. */
export class EnvironmentMaker {
  private readonly scene = new THREE.Scene();
  private readonly ground = new THREE.MeshBasicMaterial();
  private readonly generator: THREE.PMREMGenerator;
  private target: THREE.WebGLRenderTarget | null = null;

  constructor(renderer: THREE.WebGLRenderer) {
    this.generator = new THREE.PMREMGenerator(renderer);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 48), this.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1;
    this.scene.add(createSky(), ground);
  }

  draw(brightness: number): THREE.Texture {
    this.ground.color.setHex(0xb98450).multiplyScalar(brightness);
    const old = this.target;
    this.target = this.generator.fromScene(this.scene, 0.02, 0.1, 100);
    old?.dispose();
    return this.target.texture;
  }
}
