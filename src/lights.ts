import * as THREE from 'three';

const FADE = 0.06; // s
const LAMPS = {
  brake: { color: 0xff0500, halo: 0.75, glow: { Feux_red_chrome: 1.1, Feux_red_light: 0.9, Feux_red_glass: 0.12, Feux_stop: 1.6 } },
  reverse: { color: 0xfff2dc, halo: 0.6, glow: { Feux_blanc: 5 } },
};

interface Lamp {
  lit: boolean;
  level: number; // 0..1
  halo: THREE.SpriteMaterial;
  bulbs: { material: THREE.MeshStandardMaterial; glow: number }[];
}

/** The rear lamps of the model, which have their own materials: they only need to glow. */
export class Lights {
  readonly brake: Lamp;
  readonly reverse: Lamp;

  constructor(model: THREE.Object3D) {
    const materials = new Set<THREE.MeshStandardMaterial>();
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) materials.add(o.material);
    });
    const texture = haloTexture();
    const lamp = (color: number, size: number, glow: Record<string, number>): Lamp => {
      const bulbs = [...materials].filter((m) => m.name in glow).map((material) => ({ material, glow: glow[material.name] }));
      for (const { material } of bulbs) {
        material.emissive.setHex(color);
        material.emissiveIntensity = 0;
      }
      // A soft halo, without which a small lamp is lost in full daylight.
      const halo = new THREE.SpriteMaterial({ map: texture, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
      for (const at of haloPlaces(model, Object.keys(glow)[0])) {
        const sprite = new THREE.Sprite(halo);
        sprite.position.copy(at);
        sprite.scale.setScalar(size);
        model.add(sprite);
      }
      return { lit: false, level: 0, halo, bulbs };
    };
    this.brake = lamp(LAMPS.brake.color, LAMPS.brake.halo, LAMPS.brake.glow);
    this.reverse = lamp(LAMPS.reverse.color, LAMPS.reverse.halo, LAMPS.reverse.glow);
  }

  update(dt: number): void {
    for (const lamp of [this.brake, this.reverse]) {
      lamp.level = THREE.MathUtils.clamp(lamp.level + (lamp.lit ? dt : -dt) / FADE, 0, 1);
      lamp.halo.opacity = 0.55 * lamp.level;
      for (const { material, glow } of lamp.bulbs) material.emissiveIntensity = glow * lamp.level;
    }
  }
}

/** Just behind the left and right lamps made of this material. */
function haloPlaces(model: THREE.Object3D, name: string): THREE.Vector3[] {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const right = new THREE.Box3();
  const p = new THREE.Vector3();
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.material.name !== name) return;
    const points = o.geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      p.fromBufferAttribute(points, i).applyMatrix4(o.matrixWorld);
      (p.x > 0 ? box : right).expandByPoint(p);
    }
  });
  return [box, right].map((b) => b.getCenter(new THREE.Vector3()).setZ(b.min.z - 0.06));
}

function haloTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.3)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
