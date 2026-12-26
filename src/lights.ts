import * as THREE from 'three';

const FADE = 0.06; // s
const LAMPS = {
  brake: { color: 0xff0500, halo: 0.75, glow: { Feux_red_light: 1.6, Feux_stop: 1.6 } },
  reverse: { color: 0xfff2dc, halo: 0.6, glow: { Feux_blanc: 5 } },
  head: { color: 0xfff0d2, halo: 1.1, glow: { Phare_blanc: 5, Phare_optique: 1.5 } },
};
const GAUGES = { materials: ['Interieur_speed', 'Interieur_consol'], day: 0.85, night: 0.6 };
const TAIL = 0.35; // brake lamps at night, when nobody brakes
const RISING = 0.55; // s, for pop-up headlights
const BEAM = { intensity: 95, reach: 190, angle: 0.46, decay: 0.8 };

// A lamp that is out stays in the scene, as removing it would recompile every material. What it does not reach passes over it.
for (const kind of ['point', 'spot']) {
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
    new RegExp(`(${kind}Light = ${kind}Lights\\[ i \\];)([\\s\\S]*?)(RE_Direct\\([^;]*;)`),
    (_, light, reach, shine) => `${light}\nif ( ${kind}Light.color != vec3( 0.0 ) ) {${reach}if ( directLight.visible ) ${shine}\n}`);
}

interface Lamp {
  lit: boolean;
  level: number; // 0..1
  halo: THREE.SpriteMaterial;
  bulbs: { material: THREE.MeshStandardMaterial; glow: number }[];
}

/** The lamps of the model, which have their own materials: they only need to glow. At night the headlights light the way. */
export class Lights {
  readonly brake: Lamp;
  readonly reverse: Lamp;
  /** 0 = day, 1 = night: the headlights come on at dusk. */
  night = 0;
  private readonly head: Lamp;
  /** Pop-up headlights: the model has them raised, and says how far they turn to lie flat. */
  private readonly popups?: THREE.Object3D;
  private raised = 0; // 0..1
  private readonly gauges: THREE.MeshStandardMaterial[];
  private readonly beam = new THREE.SpotLight(LAMPS.head.color, 0, BEAM.reach, BEAM.angle, 0.8, BEAM.decay);

  constructor(model: THREE.Object3D, bike = false) {
    const materials = new Set<THREE.MeshStandardMaterial>();
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) materials.add(o.material);
    });
    const texture = haloTexture();
    this.gauges = [...materials].filter((m) => GAUGES.materials.includes(m.name));
    for (const material of this.gauges) {
      material.emissiveMap = material.map;
      material.emissive.setHex(0xffffff);
    }
    const lamp = (color: number, size: number, glow: Record<string, number>, front = false): Lamp => {
      const bulbs = [...materials].filter((m) => m.name in glow).map((material) => ({ material, glow: glow[material.name] }));
      for (const { material } of bulbs) {
        material.emissive.setHex(color);
        material.emissiveIntensity = 0;
      }
      // A soft halo, without which a small lamp is lost in full daylight.
      const halo = new THREE.SpriteMaterial({ map: texture, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
      for (const at of haloPlaces(model, Object.keys(glow)[0], front)) {
        const sprite = new THREE.Sprite(halo);
        sprite.position.copy(at);
        sprite.scale.setScalar(size);
        model.add(sprite);
      }
      return { lit: false, level: 0, halo, bulbs };
    };
    this.brake = lamp(LAMPS.brake.color, LAMPS.brake.halo, LAMPS.brake.glow);
    this.reverse = lamp(LAMPS.reverse.color, LAMPS.reverse.halo, LAMPS.reverse.glow);
    this.head = lamp(LAMPS.head.color, LAMPS.head.halo, LAMPS.head.glow, true);
    this.popups = model.getObjectByName('popups');
    this.popups?.rotation.set(this.popups.userData.folded, 0, 0); // after the halos took their place
    // Always in the scene, even by day: adding a light would recompile every material.
    // (Higher than the lamps: from their height the light would graze the ground and die ten metres ahead.)
    this.beam.position.set(0, bike ? 1.9 : 2.9, bike ? 0.7 : 1.6);
    this.beam.target.position.set(0, -2, 42);
    model.add(this.beam, this.beam.target);
  }

  update(dt: number): void {
    this.head.lit = this.night > 0.15;
    if (this.popups) {
      const raised = THREE.MathUtils.clamp(this.raised + (this.head.lit ? dt : -dt) / RISING, 0, 1);
      if (raised !== this.raised) this.popups.rotation.x = this.popups.userData.folded * (1 - THREE.MathUtils.smoothstep(raised, 0, 1));
      this.raised = raised;
      this.head.lit &&= raised === 1;
    }
    for (const lamp of [this.brake, this.reverse, this.head]) {
      lamp.level = THREE.MathUtils.clamp(lamp.level + (lamp.lit ? dt : -dt) / FADE, 0, 1);
      const level = lamp === this.brake ? Math.max(lamp.level, TAIL * this.head.level) : lamp.level;
      lamp.halo.opacity = 0.55 * level;
      for (const { material, glow } of lamp.bulbs) material.emissiveIntensity = glow * level;
    }
    for (const material of this.gauges) material.emissiveIntensity = THREE.MathUtils.lerp(GAUGES.day, GAUGES.night, this.head.level);
    this.beam.intensity = BEAM.intensity * this.head.level;
  }
}

/** Just outside the left and right lamps made of this material. */
function haloPlaces(model: THREE.Object3D, name: string, front: boolean): THREE.Vector3[] {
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
  return [box, right].filter(b => !b.isEmpty()).map((b) => b.getCenter(new THREE.Vector3()).setZ(front ? b.max.z + 0.06 : b.min.z - 0.06));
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
