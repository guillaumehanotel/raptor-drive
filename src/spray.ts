import * as THREE from 'three';

const MAX = 1800;
const GRAVITY = 7;

/** Sand thrown by the tires: soft round puffs, simulated on the CPU and drawn in one call. */
export class Spray {
  private readonly position = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly look = new THREE.BufferAttribute(new Float32Array(MAX * 2), 2); // size (m), opacity
  private readonly color = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly velocity = new Float32Array(MAX * 3);
  private readonly age = new Float32Array(MAX).fill(1);
  private readonly life = new Float32Array(MAX).fill(1);
  private readonly size = new Float32Array(MAX);
  private readonly uniforms: Record<string, THREE.IUniform>;
  private next = 0;

  constructor(scene: THREE.Scene, private readonly fog: THREE.Fog) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.position.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('look', this.look.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('tint', this.color.setUsage(THREE.DynamicDrawUsage));
    this.uniforms = {
      uFogColor: { value: fog.color },
      uFogRange: { value: new THREE.Vector2(fog.near, fog.far) },
      uScale: { value: 1 },
    };
    const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec2 look;
        attribute vec3 tint;
        varying vec3 vTint;
        uniform float uScale;
        varying float vOpacity;
        varying float vDepth;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          vTint = tint;
          vOpacity = look.y * smoothstep(0.5, 2.5, vDepth);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = look.x * uScale / max(vDepth, 0.1);
        }`,
      fragmentShader: `
        varying vec3 vTint;
        uniform vec3 uFogColor;
        uniform vec2 uFogRange;
        varying float vOpacity;
        varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float alpha = vOpacity * smoothstep(1.0, 0.1, d);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(mix(vTint, uFogColor, smoothstep(uFogRange.x, uFogRange.y, vDepth)), alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    points.frustumCulled = false;
    scene.add(points);
  }

  /** Throw `count` puffs (a fraction becomes a chance) from a point, around a velocity. */
  emit(at: THREE.Vector3, velocity: THREE.Vector3, count: number, spread: number, color: THREE.Color): void {
    const whole = Math.floor(count) + (Math.random() < count % 1 ? 1 : 0);
    for (let n = 0; n < whole; n++) {
      const i = this.next;
      this.next = (this.next + 1) % MAX;
      const jitter = () => (Math.random() - 0.5) * 2 * spread;
      this.position.setXYZ(i, at.x + (Math.random() - 0.5) * 0.4, at.y + 0.08, at.z + (Math.random() - 0.5) * 0.4);
      this.velocity.set([velocity.x + jitter(), velocity.y * (0.5 + Math.random()), velocity.z + jitter()], i * 3);
      this.color.setXYZ(i, color.r, color.g, color.b);
      this.age[i] = 0;
      this.life[i] = 0.5 + Math.random() * 0.9;
      this.size[i] = 0.25 + Math.random() * 0.45;
    }
  }

  update(dt: number, camera: THREE.PerspectiveCamera, pixelHeight: number): void {
    this.uniforms.uFogRange.value.set(this.fog.near, this.fog.far);
    this.uniforms.uScale.value = pixelHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const drag = Math.exp(-1.8 * dt);
    for (let i = 0; i < MAX; i++) {
      if (this.age[i] >= this.life[i]) {
        this.look.setXY(i, 0, 0);
        continue;
      }
      this.age[i] += dt;
      const k = i * 3;
      this.velocity[k] *= drag;
      this.velocity[k + 1] = this.velocity[k + 1] * drag - GRAVITY * dt;
      this.velocity[k + 2] *= drag;
      this.position.setXYZ(
        i,
        this.position.getX(i) + this.velocity[k] * dt,
        this.position.getY(i) + this.velocity[k + 1] * dt,
        this.position.getZ(i) + this.velocity[k + 2] * dt,
      );
      const t = Math.min(this.age[i] / this.life[i], 1);
      this.look.setXY(i, this.size[i] * (1 + 3 * t), 0.5 * (1 - t) ** 1.5);
    }
    this.position.needsUpdate = this.color.needsUpdate = this.look.needsUpdate = true;
  }
}
