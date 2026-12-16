import * as THREE from 'three';

export const HAZE = new THREE.Color(0xe6cda6);

/** Clear desert sky: blue overhead, warm haze on the horizon (same color as the fog), soft sun. */
export function createSky(sunDirection: THREE.Vector3): THREE.Mesh {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uSun: { value: sunDirection.clone().normalize() },
        uHaze: { value: HAZE },
        uZenith: { value: new THREE.Color(0x2f6fb8) },
        uMiddle: { value: new THREE.Color(0x8fbbe0) },
      },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          // Rotation only: the sky stays centered on whatever camera renders it.
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uSun, uHaze, uZenith, uMiddle;
        varying vec3 vDirection;
        void main() {
          vec3 d = normalize(vDirection);
          float h = max(d.y, 0.0);
          vec3 color = mix(uMiddle, uZenith, smoothstep(0.12, 0.75, h));
          color = mix(uHaze, color, smoothstep(0.0, 0.2, h));
          float s = max(dot(d, uSun), 0.0);
          color += vec3(1.0, 0.82, 0.55) * (pow(s, 8.0) * 0.18 + pow(s, 900.0) * 6.0);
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

/** Reflections on the paint: that same sky above, lit sand below. */
export function createEnvironment(renderer: THREE.WebGLRenderer, sunDirection: THREE.Vector3): THREE.Texture {
  const scene = new THREE.Scene();
  scene.add(createSky(sunDirection));
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(50, 48),
    new THREE.MeshBasicMaterial({ color: 0xb98450 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1;
  scene.add(ground);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(scene, 0.02, 0.1, 100);
  pmrem.dispose();
  return texture;
}
