import * as THREE from 'three';
import type { WorldAudio, WorldSound } from '../../audio/world';
import type { Spray } from '../../spray';
import type { Terrain } from '../../terrain';
import type { Effects } from '../effects';
import type { Impact } from './targeting';

const FLASH = { life: 0.048, size: [0.3, 0.46], glow: 2.4 }; // s, m, times its size
const TRACE = { life: 0.06, width: 0.016 }; // s, m
const HEAT = { cools: 0.5, smokes: 1.6, every: 0.045 }; // 1/s, shots, s between two wisps

const { lerp } = THREE.MathUtils;
const between = (a: number, b: number) => a + (b - a) * Math.random();

/** The fire out of the barrel: one star that faces the eye, two tongues along the barrel, a glow. One draw. */
function fire(uniforms: Record<string, THREE.IUniform>): THREE.Mesh {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], position: number[] = [], index: number[] = [];
  // z tells which piece it is; the rest is placed by the shader.
  for (let piece = 0; piece < 4; piece++) {
    for (const [x, y] of corners) position.push(x, y, piece);
    const k = 4 * piece;
    index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    name: 'Flash du revolver', uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uSize, uSpin;
      varying vec2 vAt;
      varying float vPiece;
      void main() {
        vAt = position.xy;
        vPiece = position.z;
        vec4 at;
        if (vPiece < 0.5 || vPiece > 2.5) {
          float s = sin(uSpin), c = cos(uSpin), wide = vPiece > 2.5 ? ${FLASH.glow.toFixed(1)} : 0.62;
          at = modelViewMatrix * vec4(0.0, 0.0, vPiece > 2.5 ? 0.0 : 0.04, 1.0);
          at.xy += mat2(c, s, -s, c) * position.xy * uSize * wide;
          at.z += vPiece > 2.5 ? 0.0 : 0.05;
        } else {
          float a = uSpin + (vPiece - 1.0) * 1.5708;
          at = modelViewMatrix * vec4(vec2(cos(a), sin(a)) * position.y * uSize * 0.3, (position.x + 1.0) * uSize * 0.62, 1.0);
        }
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform float uForce, uPoints, uNight;
      varying vec2 vAt;
      varying float vPiece;
      void main() {
        float r = length(vAt), heat = 0.0;
        if (vPiece < 0.5) {
          float a = atan(vAt.y, vAt.x);
          float ray = pow(abs(cos(a * uPoints * 0.5)), 5.0) * (0.72 + 0.28 * sin(a * 3.0 + uPoints * 7.0));
          heat = smoothstep(0.34 + 0.66 * ray, 0.0, r) * 1.25;
        } else if (vPiece < 2.5) {
          float t = vAt.x * 0.5 + 0.5; // from the barrel to its tip
          heat = smoothstep(sin(pow(t, 0.55) * 3.1416) + 0.02, 0.0, abs(vAt.y)) * (1.0 - 0.55 * t);
        } else {
          heat = pow(max(0.0, 1.0 - r), 5.0) * (0.1 + 0.5 * uNight); // the screen brightens the faint end of it
        }
        heat *= uForce;
        if (heat < 0.0002) discard;
        // Orange at the edges, straw yellow inside: never a white hole in the picture.
        vec3 color = mix(vPiece > 2.5 ? vec3(1.0, 0.42, 0.1) : vec3(1.0, 0.24, 0.03), vec3(1.0, 0.74, 0.26), smoothstep(0.12, 0.85, heat));
        gl_FragColor = vec4(color * min(heat, 1.0) * 2.1, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

/** The way of the bullet, for a few hundredths of a second: from the barrel that is drawn to what was hit, never further. */
function trail(uniforms: Record<string, THREE.IUniform>): THREE.Mesh {
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    name: 'Trait de balle', uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec3 uFrom, uTo;
      uniform float uAge;
      varying vec2 vAt;
      void main() {
        // It runs: the tail leaves the barrel before the head is there.
        float s = mix(clamp(uAge * 1.7 - 0.7, 0.0, 1.0), clamp(uAge * 1.7 + 0.35, 0.0, 1.0), position.x);
        vAt = position.xy;
        vec4 a = viewMatrix * vec4(uFrom, 1.0), b = viewMatrix * vec4(uTo, 1.0), at = mix(a, b, s);
        vec3 side = normalize(cross(b.xyz - a.xyz, at.xyz) + vec3(1e-6));
        at.xyz += side * position.y * (${TRACE.width.toFixed(3)} + 0.0011 * -at.z);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform float uAge;
      varying vec2 vAt;
      void main() {
        float a = (1.0 - vAt.y * vAt.y) * (0.15 + 0.85 * vAt.x) * (1.0 - uAge);
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * a * 0.85, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

type Matter = 'sand' | 'stone' | 'metal' | 'wood' | 'soft';
const STRUCK: Record<string, Matter> = { crate: 'wood', tree: 'wood', bush: 'soft', barrel: 'metal', jerrycan: 'metal', tire: 'soft', rock: 'stone', metal: 'metal' };
const SPARK = new THREE.Color(5, 2.1, 0.5), BRASS = new THREE.Color(0.55, 0.36, 0.1);

/** What a shot shows. Two meshes that never change, and the puffs of everybody: nothing is made while he shoots. */
export class GunEffects {
  readonly flash: THREE.Mesh;
  readonly trace: THREE.Mesh;
  /** On him, from the flash: the place in view space, then the strength. Read by his own materials. */
  readonly glow: THREE.IUniform<THREE.Vector4>;
  night = 0;
  private readonly fire = { uSize: { value: 0.4 }, uSpin: { value: 0 }, uForce: { value: 1 }, uPoints: { value: 5 }, uNight: { value: 0 } };
  private readonly line = { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3(0, 0, 1) }, uAge: { value: 0 } };
  private burning = 9;
  private flying = 9;
  private force = 1;
  private heat = 0;
  private wisp = 0;
  private readonly wind = new THREE.Vector3();
  private readonly push = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor(private readonly spray: Spray, private readonly sound: WorldAudio, private readonly terrain: Terrain, private readonly around: Effects, glow: THREE.IUniform<THREE.Vector4>, private readonly weather: { gust: number; direction: THREE.Vector2; wet: number }) {
    this.flash = fire(this.fire);
    this.trace = trail(this.line);
    this.flash.visible = this.trace.visible = false;
    this.glow = glow;
  }

  /** Fire, smoke and trace. `direction`: of the barrel; `last`: a little more of everything. */
  shot(muzzle: THREE.Vector3, direction: THREE.Vector3, impact: THREE.Vector3, last: boolean): void {
    const { flash, fire: u, line, spray, push, color } = this;
    flash.position.copy(muzzle);
    flash.lookAt(this.at.copy(muzzle).add(direction));
    u.uSize.value = between(FLASH.size[0], FLASH.size[1]) * (last ? 1.25 : 1);
    u.uSpin.value = Math.random() * 6.28;
    u.uPoints.value = 4 + Math.floor(Math.random() * 3);
    u.uNight.value = this.night;
    this.force = last ? 1.15 : 1;
    this.burning = this.flying = 0;
    line.uFrom.value.copy(muzzle);
    line.uTo.value.copy(impact);
    this.blowing();
    this.gray(color, 0.62);
    for (let i = 0; i < (last ? 5 : 3); i++) {
      const out = between(0.5, 1.7);
      push.copy(direction).multiplyScalar(out).add(this.wind);
      push.x += between(-0.22, 0.22); push.y += between(0.05, 0.3); push.z += between(-0.22, 0.22);
      spray.puff(this.at.copy(muzzle).addScaledVector(direction, 0.05 + 0.12 * i), push, color, between(0.07, 0.13), between(0.3, last ? 0.9 : 0.6), 4, 0.26, 0);
    }
    this.heat = Math.min(6, this.heat + 1);
    this.wisp = 0.1;
  }

  /** Once per image. `muzzle`: where the barrel is, when it is out. */
  update(muzzle: THREE.Vector3 | null, camera: THREE.Camera, dt: number): void {
    const { flash, trace, fire: u, glow } = this;
    // At least one image, whatever its length.
    flash.visible = this.burning < FLASH.life;
    const force = flash.visible ? this.force * (1 - 0.65 * (this.burning / FLASH.life)) : 0;
    u.uForce.value = force;
    if (force) {
      this.at.copy(flash.position).applyMatrix4(camera.matrixWorldInverse);
      glow.value.set(this.at.x, this.at.y, this.at.z, force * lerp(0.9, 1.4, this.night));
    } else glow.value.w = 0;
    this.burning += dt;
    trace.visible = this.flying < TRACE.life;
    this.line.uAge.value = Math.min(1, this.flying / TRACE.life);
    this.flying += dt;

    if (this.heat <= 0) return;
    this.heat = Math.max(0, this.heat - HEAT.cools * dt * (1 + 0.25 * this.heat));
    if (!muzzle || this.heat < HEAT.smokes || (this.wisp -= dt) > 0) return;
    this.wisp = HEAT.every;
    this.blowing();
    this.spray.puff(muzzle, this.push.copy(this.wind).add(this.at.set(between(-0.05, 0.05), between(0.2, 0.34), between(-0.05, 0.05))), this.gray(this.color, 0.68), 0.035, between(0.6, 1), 3.2, 0.05 * this.heat, 0);
  }

  /** His breath takes the smoke away. */
  breath(muzzle: THREE.Vector3, direction: THREE.Vector3): void {
    this.gray(this.color, 0.72);
    for (let i = 0; i < 7; i++) {
      this.push.copy(direction).multiplyScalar(between(0.5, 1.5));
      this.push.y += between(0.05, 0.35);
      this.spray.puff(muzzle, this.push, this.color, between(0.04, 0.08), between(0.35, 0.8), 4, 0.24, 0);
    }
    this.heat = 0;
  }

  /** Six empty cases, out of the cylinder. */
  shells(from: THREE.Vector3, count: number): void {
    this.color.copy(BRASS).multiply(this.around.light).multiplyScalar(0.4 + 0.6 * this.around.sun);
    for (let i = 0; i < count; i++) this.spray.puff(from, this.push.set(between(-0.45, 0.45), between(-0.2, 0.7), between(-0.45, 0.45)), this.color, 0.045, between(0.4, 0.55), 1, 0.95, 1);
  }

  /** What the bullet does where it ends, seen and heard. Flesh is the business of those who own it. */
  impact({ kind, point, normal, body }: Impact, last: boolean): void {
    if (kind === 'nothing' || kind === 'foe') return;
    let matter: Matter = kind === 'thing' ? STRUCK[String(body?.userData)] ?? 'metal' : kind === 'trunk' ? 'wood' : kind === 'wall' ? 'stone' : 'sand';
    if (kind === 'ground') { const s = this.terrain.surface(point.x, point.z); if (Math.max(s.rock, s.asphalt) > 0.55) matter = 'stone'; }
    const { spray, push, color, at } = this, more = last ? 1.4 : 1;
    at.copy(point).addScaledVector(normal, 0.03);
    const throwOut = (out: number, wide: number) => push.set(normal.x * out + between(-wide, wide), normal.y * out + between(-0.3 * wide, wide), normal.z * out + between(-wide, wide));
    if (matter === 'metal') {
      for (let i = 0; i < 9 * more; i++) spray.puff(at, throwOut(between(1.5, 5), 2.2), SPARK, between(0.025, 0.055), between(0.12, 0.34), 0.6, 1, 1);
      spray.puff(at, throwOut(0.4, 0.15), this.gray(color, 0.5), 0.09, 0.4, 3.5, 0.3, 0);
      this.hear(Math.random() < 0.55 ? 'gun-metal-2' : Math.random() < 0.5 ? 'gun-metal-1' : 'gun-metal-3', point, 0.42, 26);
    } else if (matter === 'wood') {
      color.setRGB(0.36, 0.22, 0.1).multiply(this.around.light).multiplyScalar(0.35 + 0.65 * this.around.sun);
      for (let i = 0; i < 8 * more; i++) spray.puff(at, throwOut(between(1, 3.4), 1.3), color, between(0.03, 0.08), between(0.3, 0.6), 1, 0.95, 1);
      spray.puff(at, throwOut(0.5, 0.2), color.lerp(WHITE, 0.25), 0.14, 0.5, 3.5, 0.35, 0);
      this.hear('gun-wood', point, 0.5, 22);
    } else if (matter === 'soft') {
      this.gray(color, 0.22);
      for (let i = 0; i < 5; i++) spray.puff(at, throwOut(between(0.6, 2), 0.8), color, between(0.04, 0.1), between(0.25, 0.5), 1.6, 0.7, 1);
      this.hear('gun-sand-2', point, 0.45, 16, 1.2);
    } else {
      const stone = matter === 'stone';
      color.copy(this.around.color(point.x, point.z));
      if (stone) color.lerp(this.gray(TINT, 0.5), kind === 'wall' ? 0.45 : 0.3);
      const wet = !stone && this.weather.wet > 0.45 ? 0.5 : 1;
      for (let i = 0; i < (stone ? 6 : 10) * more; i++) spray.puff(at, throwOut(between(1, stone ? 2.8 : 3.6), stone ? 1.3 : 0.75), color, between(0.05, 0.12), between(0.3, 0.7), 2.2, 0.8, 1);
      for (let i = 0; i < 3; i++) spray.puff(at, throwOut(between(0.3, 1.1), 0.25).add(this.wind), color, between(0.16, 0.28), between(0.5, 1), 3.4, 0.42 * wet, 0);
      if (stone) for (let i = 0; i < 2; i++) spray.puff(at, throwOut(between(1.5, 4), 1.6), SPARK, 0.035, between(0.1, 0.2), 0.6, 0.9, 1);
      this.hear(stone ? 'gun-stone' : Math.random() < 0.5 ? 'gun-sand-1' : 'gun-sand-2', point, stone ? 0.4 : 0.5, stone ? 24 : 18);
    }
  }

  private hear(name: WorldSound, at: THREE.Vector3, level: number, half: number, rate = 1): void { this.sound.play(name, at, level, half, rate * between(0.92, 1.1)); }

  private gray(out: THREE.Color, level: number): THREE.Color {
    return out.setRGB(level, 0.97 * level, 0.93 * level).multiply(this.around.light).multiplyScalar(0.3 + 0.7 * this.around.sun);
  }
  private blowing(): void {
    const { gust, direction } = this.weather;
    this.wind.set(direction.x, 0, direction.y).multiplyScalar(0.3 * Math.min(8, gust));
  }

  forget(): void {
    this.burning = this.flying = 9;
    this.heat = 0;
    this.flash.visible = this.trace.visible = false;
    this.glow.value.w = 0;
  }
}
const WHITE = new THREE.Color(1, 1, 1), TINT = new THREE.Color();
