import * as THREE from 'three';
import type { Arena } from '../../labs/contract';

/** Warm air that comes out of the ground: the poncho climbs in it. */
export interface VentPlan {
  /** Where it comes out. */
  at: THREE.Vector3;
  radius?: number;
  /** m over `at` where nothing is left of it. */
  height?: number;
  /** m/s in the middle. */
  lift?: number;
}
export interface Vent extends Required<VentPlan> { on: boolean }

const WISPS = 22, EASE = 5; // for each vent; 1/s
const airs = new WeakMap<Arena, Air>();

/** All the vents of a place: one drawing, and the strongest one lifts. */
class Air {
  readonly vents: Vent[] = [];
  private mesh: THREE.InstancedMesh | null = null;
  private readonly clock = { value: 0 };

  constructor(private readonly arena: Arena) {
    arena.add({ step: (dt) => this.step(dt), update: (dt) => { this.clock.value += dt; }, dispose: () => { if (this.mesh) arena.scene.remove(this.mesh); arena.hero.flight.rise = 0; airs.delete(arena); } });
  }

  /** m/s at a place. */
  riseAt({ x, y, z }: THREE.Vector3): number {
    let most = 0;
    for (const { on, at, radius, height, lift } of this.vents) {
      if (!on || y < at.y - 1 || y > at.y + height) continue;
      const aside = Math.hypot(x - at.x, z - at.z) / radius;
      if (aside < 1) most = Math.max(most, lift * (1 - aside ** 4) * (1 - THREE.MathUtils.smoothstep((y - at.y) / height, 0.72, 1)));
    }
    return most;
  }

  private step(dt: number): void {
    const { hero, sound } = this.arena, { flight } = hero, wanted = hero.state === 'gliding' ? this.riseAt(hero.character.at) : 0;
    flight.rise += (wanted - flight.rise) * (1 - Math.exp(-EASE * dt));
    if (Math.abs(flight.rise) < 0.01) flight.rise = 0;
    if (flight.rise > 0.5) sound.loop('thermal', 'sail', null, 0.05 * flight.rise, 20, 0.6 + 0.04 * flight.rise);
  }

  /** Streaks of light that climb and turn: moved by the graphics card alone. */
  draw(): void {
    const { arena: { scene }, vents, clock } = this, turn = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), matrix = new THREE.Matrix4();
    if (this.mesh) { scene.remove(this.mesh); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
    const material = new THREE.MeshBasicMaterial({ name: 'Air chaud', color: '#fff0cf', transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.4 }), geometry = new THREE.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uAir = clock;
      shader.vertexShader = `uniform float uAir;\nattribute vec4 wisp;\nvarying vec2 vWisp;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
        float climb = fract(wisp.x + uAir * wisp.y), around = wisp.z + climb * 5.0 + uAir * 0.25;
        vec3 transformed = vec3(position.x * (0.05 + 0.07 * climb), position.y * 1.7, 0.0);
        float bend = around + position.y * 0.5;
        transformed.x += 0.0;
        transformed = vec3(cos(bend) * transformed.x, transformed.y + climb * wisp.w, sin(bend) * transformed.x) + vec3(cos(bend), 0.0, sin(bend)) * (0.25 + 0.6 * fract(wisp.x * 7.3)) * (0.75 + 0.35 * climb) * length(instanceMatrix[0].xyz);
        transformed.xz /= length(instanceMatrix[0].xyz);
        vWisp = vec2(position.y, climb);`);
      shader.fragmentShader = `varying vec2 vWisp;\n${shader.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= sin(3.14159 * clamp(vWisp.x, 0.0, 1.0)) * smoothstep(0.0, 0.15, vWisp.y) * (1.0 - smoothstep(0.55, 1.0, vWisp.y));');
    };
    const mesh = this.mesh = new THREE.InstancedMesh(geometry, material, vents.length * WISPS), wisps = new Float32Array(vents.length * WISPS * 4);
    vents.forEach((vent, v) => { for (let k = 0; k < WISPS; k++) {
      const i = v * WISPS + k, luck = (n: number) => { const s = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
      mesh.setMatrixAt(i, matrix.compose(at.copy(vent.at), turn, size.set(vent.radius, 1, vent.radius)));
      wisps.set([luck(1), (vent.lift / vent.height) * (0.5 + 0.4 * luck(2)), luck(3) * 6.28, vent.height * (0.7 + 0.25 * luck(4))], i * 4);
    } });
    geometry.setAttribute('wisp', new THREE.InstancedBufferAttribute(wisps, 4));
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
  }
}

/** A column of warm air. Under the poncho one climbs in it, up to `height`. */
export function vent(arena: Arena, plan: VentPlan): Vent {
  let air = airs.get(arena);
  if (!air) airs.set(arena, (air = new Air(arena)));
  const one: Vent = { radius: 3, height: 16, lift: 9, on: true, ...plan };
  air.vents.push(one);
  air.draw();
  return one;
}
