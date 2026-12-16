import * as THREE from 'three';
import { SKY } from './sky';
import { SUN } from './sun';

const DISTANCE = 100; // m, only its size on screen matters
const SIZE = { core: 34, wide: 120 }; // m at that distance
const STRENGTH = { core: 0.06, wide: 0.1 };
const FAR = 1800; // m, nothing taller beyond
const STEPS = 36;
const EDGE = { hidden: -0.012, clear: 0.014 }; // rad between the sun and the relief
const TRUCK = new THREE.Box3(new THREE.Vector3(-1, 0.4, -2.85), new THREE.Vector3(1, 1.95, 2.85));

/** The low sun dazzles: its light spills over whatever stands next to it, until something hides it. */
export class Glare {
  private readonly sprites = new THREE.Group();
  private readonly core: THREE.SpriteMaterial;
  private readonly wide: THREE.SpriteMaterial;
  private readonly ray = new THREE.Ray();
  private readonly toTruck = new THREE.Matrix4();
  private level = 0;

  constructor(scene: THREE.Scene, private readonly groundHeight: (x: number, z: number) => number) {
    const map = softDisc();
    const layer = (size: number) => {
      const material = new THREE.SpriteMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false });
      const sprite = new THREE.Sprite(material);
      sprite.scale.setScalar(size);
      sprite.renderOrder = 10;
      this.sprites.add(sprite);
      return material;
    };
    this.core = layer(SIZE.core);
    this.wide = layer(SIZE.wide);
    scene.add(this.sprites);
  }

  /** Placed for the eye of the player: the mirrors do without. */
  set hidden(hidden: boolean) {
    this.sprites.visible = !hidden && this.level > 0.005;
  }

  update(camera: THREE.PerspectiveCamera, truck: THREE.Object3D, inside: boolean, dt: number): void {
    const low = SKY.uLow.value;
    const wanted = low > 0 && SUN.y > -0.03 ? low * this.visible(camera.position, truck, inside) : 0;
    this.level += (wanted - this.level) * (1 - Math.exp(-9 * dt));
    this.sprites.visible = this.level > 0.005;
    if (!this.sprites.visible) return;
    this.sprites.position.copy(camera.position).addScaledVector(SUN as THREE.Vector3, DISTANCE);
    for (const [material, strength] of [[this.core, STRENGTH.core], [this.wide, STRENGTH.wide]] as const) {
      material.color.copy(SKY.uGlow.value).multiplyScalar(this.level * strength);
    }
  }

  /** 0..1 */
  private visible(eye: THREE.Vector3, truck: THREE.Object3D, inside: boolean): number {
    let clear = SUN.y + 0.02;
    for (let i = 1; i <= STEPS; i++) {
      const d = FAR * (i / STEPS) ** 2.5;
      const rise = (eye.y + SUN.y * d - this.groundHeight(eye.x + SUN.x * d, eye.z + SUN.z * d)) / d;
      clear = Math.min(clear, rise);
    }
    const open = THREE.MathUtils.smoothstep(clear, EDGE.hidden, EDGE.clear);
    if (inside || !open) return open;
    this.toTruck.copy(truck.matrixWorld).invert();
    this.ray.origin.copy(eye);
    this.ray.direction.copy(SUN as THREE.Vector3);
    return this.ray.applyMatrix4(this.toTruck).intersectsBox(TRUCK) ? open * 0.25 : open;
  }
}

function softDisc(): THREE.Texture {
  const size = 128;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.min(1, Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2));
    const v = 255 * (1 - r) ** 3;
    data.set([v, v, v], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
