import * as THREE from 'three';

const MAX = 1800;
const GRAVITY = 7;

// The truck as two boxes, in its own axes: half width, bottom, top, rear, front (m). The bed stays open.
const BODY = [1.0, 0.4, 1.25, -2.85, 2.85];
const CAB = [0.9, 1.25, 1.95, -0.95, 1.35];
const inside = (x: number, y: number, z: number, [w, bottom, top, rear, front]: number[]): boolean =>
  Math.abs(x) < w && y > bottom && y < top && z > rear && z < front;
const boxDistance = (box: number[]): string => {
  const [w, bottom, top, rear, front] = box;
  const v = (...n: number[]) => `vec3(${n.map((m) => m.toFixed(3)).join(', ')})`;
  return `boxDistance(onTruck - ${v(0, (bottom + top) / 2, (rear + front) / 2)}, ${v(w, (top - bottom) / 2, (front - rear) / 2)})`;
};

/** What the wheels throw. `size` and `life` from the smallest to the largest, `grow` how many times wider at the end. */
export interface Matter { size: [number, number]; life: [number, number]; grow: number; opacity: number }
const SAND: Matter = { size: [0.25, 0.7], life: [0.5, 1.4], grow: 4, opacity: 0.5 };
export const MUD: Matter = { size: [0.05, 0.17], life: [0.5, 1.1], grow: 1.3, opacity: 0.95 };
export const WATER: Matter = { size: [0.16, 0.42], life: [0.35, 0.95], grow: 5, opacity: 0.17 };

/** Sand thrown by the tires: soft round puffs, simulated on the CPU and drawn in one call. */
export class Spray {
  private readonly position = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly look = new THREE.BufferAttribute(new Float32Array(MAX * 2), 2); // size (m), opacity
  private readonly color = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly velocity = new Float32Array(MAX * 3);
  private readonly age = new Float32Array(MAX).fill(1);
  private readonly life = new Float32Array(MAX).fill(1);
  private readonly size = new Float32Array(MAX);
  private readonly opacity = new Float32Array(MAX);
  private readonly grow = new Float32Array(MAX);
  private readonly weight = new Float32Array(MAX); // 1 = falls like sand, 0 = floats
  private readonly uniforms: Record<string, THREE.IUniform>;
  private readonly toTruck = new THREE.Matrix4();
  private readonly local = new THREE.Vector3();
  private next = 0;

  constructor(scene: THREE.Scene, private readonly fog: THREE.Fog, private readonly random = Math.random) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.position.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('look', this.look.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('tint', this.color.setUsage(THREE.DynamicDrawUsage));
    this.uniforms = {
      uFogColor: { value: fog.color },
      uFogRange: { value: new THREE.Vector2(fog.near, fog.far) },
      uScale: { value: 1 },
      uViewToTruck: { value: new THREE.Matrix4() },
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
        varying vec4 vCenter;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          vCenter = vec4(mv.xyz, look.x);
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
        varying vec4 vCenter; // in view space, then the width
        uniform mat4 uViewToTruck;
        float boxDistance(vec3 p, vec3 halfSize) {
          vec3 q = abs(p) - halfSize;
          return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
        }
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float alpha = vOpacity * smoothstep(1.0, 0.1, d);
          // A puff is a flat disc: cut the part that would show inside the cabin.
          vec2 offset = (gl_PointCoord - 0.5) * vec2(1.0, -1.0) * vCenter.w;
          vec3 onTruck = (uViewToTruck * vec4(vCenter.xy + offset, vCenter.z, 1.0)).xyz;
          alpha *= smoothstep(0.0, 0.2, min(${boxDistance(BODY)}, ${boxDistance(CAB)}));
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
  emit(at: THREE.Vector3, velocity: THREE.Vector3, count: number, spread: number, color: THREE.Color, matter = SAND): void {
    const whole = Math.floor(count) + (this.random() < count % 1 ? 1 : 0);
    for (let n = 0; n < whole; n++) {
      const i = this.next;
      this.next = (this.next + 1) % MAX;
      const jitter = () => (this.random() - 0.5) * 2 * spread;
      this.position.setXYZ(i, at.x + (this.random() - 0.5) * 0.4, at.y + 0.08, at.z + (this.random() - 0.5) * 0.4);
      this.velocity.set([velocity.x + jitter(), velocity.y * (0.5 + this.random()), velocity.z + jitter()], i * 3);
      this.color.setXYZ(i, color.r, color.g, color.b);
      this.age[i] = 0;
      this.life[i] = matter.life[0] + this.random() * (matter.life[1] - matter.life[0]);
      this.size[i] = matter.size[0] + this.random() * (matter.size[1] - matter.size[0]);
      this.opacity[i] = matter.opacity;
      this.grow[i] = matter.grow - 1;
      this.weight[i] = 1;
    }
  }

  /** One puff, exactly there: smoke out of a barrel, a spark. `weight`: 1 falls like sand, 0 floats. Sizes in m, `life` in s. */
  puff(at: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color, size: number, life: number, grow: number, opacity: number, weight: number): void {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    this.position.setXYZ(i, at.x, at.y, at.z);
    this.velocity[3 * i] = velocity.x;
    this.velocity[3 * i + 1] = velocity.y;
    this.velocity[3 * i + 2] = velocity.z;
    this.color.setXYZ(i, color.r, color.g, color.b);
    this.age[i] = 0;
    this.life[i] = life;
    this.size[i] = size;
    this.opacity[i] = opacity;
    this.grow[i] = grow - 1;
    this.weight[i] = weight;
  }

  clear(): void {
    this.age.set(this.life);
  }

  /** A wide, faint veil carried by the wind, close to the ground. */
  drift(at: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color): void {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    this.position.setXYZ(i, at.x, at.y + 0.3 + 0.4 * this.random(), at.z);
    this.velocity.set([velocity.x, velocity.y, velocity.z], i * 3);
    this.color.setXYZ(i, color.r, color.g, color.b);
    this.age[i] = 0;
    this.life[i] = 2 + this.random() * 2;
    this.size[i] = 0.7 + this.random() * 0.8;
    this.opacity[i] = 0.1;
    this.grow[i] = SAND.grow - 1;
    this.weight[i] = 0;
  }

  /** Before each drawing with another camera. */
  aim(camera: THREE.PerspectiveCamera, pixelHeight: number): void {
    camera.updateWorldMatrix(true, false);
    this.uniforms.uViewToTruck.value.multiplyMatrices(this.toTruck, camera.matrixWorld);
    this.uniforms.uScale.value = pixelHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }

  /** `truck` is solid: the sand goes around it or under it. */
  update(dt: number, camera: THREE.PerspectiveCamera, pixelHeight: number, truck: THREE.Object3D): void {
    truck.updateWorldMatrix(true, false);
    this.toTruck.copy(truck.matrixWorld).invert();
    this.uniforms.uFogRange.value.set(this.fog.near, this.fog.far);
    this.aim(camera, pixelHeight);
    for (let i = 0; i < MAX; i++) {
      if (this.age[i] >= this.life[i]) {
        this.look.setXY(i, 0, 0);
        continue;
      }
      this.age[i] += dt;
      const k = i * 3;
      const drag = Math.exp(-1.8 * this.weight[i] * dt);
      this.velocity[k] *= drag;
      this.velocity[k + 1] = this.velocity[k + 1] * drag - GRAVITY * this.weight[i] * dt;
      this.velocity[k + 2] *= drag;
      this.position.setXYZ(
        i,
        this.position.getX(i) + this.velocity[k] * dt,
        this.position.getY(i) + this.velocity[k + 1] * dt,
        this.position.getZ(i) + this.velocity[k + 2] * dt,
      );
      const { x, y, z } = this.local.fromBufferAttribute(this.position, i).applyMatrix4(this.toTruck);
      if (inside(x, y, z, BODY) || inside(x, y, z, CAB)) {
        this.age[i] = this.life[i]; // stopped by the truck
        this.look.setXY(i, 0, 0);
        continue;
      }
      const t = Math.min(this.age[i] / this.life[i], 1);
      this.look.setXY(i, this.size[i] * (1 + this.grow[i] * t), this.opacity[i] * (1 - t) ** 1.5 * (this.weight[i] || Math.min(1, 5 * t)));
    }
    this.position.needsUpdate = this.color.needsUpdate = this.look.needsUpdate = true;
  }
}
