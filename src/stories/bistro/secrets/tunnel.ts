import * as THREE from 'three';
import { save } from '../../../atlas/index';
import type { Kit, Near } from '../../../canton/sites';
import { HUNG, VAULT } from './plan';
import { Secret } from './secret';

const FISH = 150, DOTS = 760, STREAKS = 84, DARK = 11; // s before the lights come back by themselves
const VERTEX = `
  attribute vec4 aOwn; varying vec2 vAt; varying vec4 vOwn; varying vec3 vHue; varying float vFar;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vAt = position.xy * 2.0; vOwn = aOwn; vHue = instanceColor;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vFar = length(mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }`;
const FRAGMENT = `
  uniform float uDark, uClock; varying vec2 vAt; varying vec4 vOwn; varying vec3 vHue; varying float vFar;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  float fish(vec2 p, float beat) {
    p.y += 0.10 * sin(p.x * 3.0 - beat) * smoothstep(0.3, -0.9, p.x);
    float body = length((p - vec2(0.14, 0.0)) / vec2(0.62, 0.34 * (1.0 - 0.25 * p.x))) - 1.0;
    vec2 q = p - vec2(-0.48, 0.0); float tail = max(abs(q.y) - 0.10 + q.x * 0.85, max(q.x - 0.10, -q.x - 0.36 - 0.35 * abs(q.y)));
    vec2 f = p - vec2(0.06, 0.30); float fin = max(abs(f.x) - 0.24 + f.y * 0.8, -f.y - 0.05);
    return min(min(body * 0.3, tail), fin);
  }
  void main() {
    #include <logdepthbuf_fragment>
    float glow = 0.0;
    if (vOwn.x < 0.5) {
      float d = fish(vAt, uClock * 7.0 * vOwn.z + vOwn.y * 6.28), edge = max(fwidth(d), 0.004);
      float in1 = smoothstep(edge, -edge, d);
      // Painted with a brush: a line, scales, an eye.
      float line = smoothstep(0.045, 0.015, abs(d + 0.03)), scale = step(0.52, fract((vAt.x + abs(vAt.y) * 0.5) * 5.0)) * step(-0.3, vAt.x) * step(vAt.x, 0.36);
      float eye = smoothstep(0.075, 0.055, length(vAt - vec2(0.5, 0.07)));
      glow = in1 * (0.34 + 0.75 * line + 0.3 * scale) * (1.0 - eye) + 0.10 * smoothstep(0.22, 0.0, d);
    } else if (vOwn.x < 1.5) {
      float r = length(vAt); glow = (smoothstep(0.34, 0.2, r) + 0.28 * max(0.0, 1.0 - r) * max(0.0, 1.0 - r)) * (0.62 + 0.38 * sin(uClock * vOwn.z + vOwn.y * 6.28));
    } else {
      float d = abs(vAt.y + 0.42 * sin(vAt.x * 4.5 + vOwn.y * 6.28 - uClock * 1.1)); glow = 0.6 * smoothstep(0.14, 0.04, d) * smoothstep(1.0, 0.55, abs(vAt.x)) * (0.6 + 0.4 * sin(uClock * 0.9 + vOwn.y * 9.0 + vAt.x * 3.0));
    }
    // It comes on from where he stands to both ends.
    float lit = smoothstep(0.0, 1.0, uDark * 3.4 - vFar * 0.022 - vOwn.w * 0.5);
    glow *= lit; if (glow < 0.004) discard;
    gl_FragColor = vec4(vHue * glow, 1.0);
    #include <colorspace_fragment>
  }`;

/** « Éteignez vos phares une seconde. Une seule. Vous verrez. » */
class Tunnel extends Secret {
  private readonly road = this.kit.canton.country.land.roads.line('grande-route'); private readonly s0 = 15500;
  private river!: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private veil!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly swim: { s: number; a: number; size: number; pace: number; phase: number }[] = [];
  private readonly uniforms = { uDark: { value: 0 }, uClock: { value: 0 } };
  private off = 0; private dark = 0;
  private readonly m = new THREE.Matrix4(); private readonly along = new THREE.Vector3(); private readonly round = new THREE.Vector3(); private readonly inward = new THREE.Vector3(); private readonly at = new THREE.Vector3(); private readonly grown = new THREE.Vector3();
  static async raise(kit: Kit): Promise<Tunnel> { const one = new Tunnel(kit, 'fish'); try { await one.build(); } catch (error) { one.dispose(); throw error; } return one; }
  /** A mark on the vault: `a` 0 is the wall on the left, π the one on the right. */
  private lay(k: number, s: number, a: number, long: number, wide: number, tilt = 0): void {
    const { road, s0, m, along, round, inward, at, grown } = this, { r, spring, rise } = VAULT, x = Math.cos(a) * r, p = road.beside(s0 + s, -x), y = p.y + spring + Math.sin(a) * r * rise, c = Math.cos(p.heading), n = Math.sin(p.heading), slope = (road.at(s0 + s + 2).y - road.at(s0 + s - 2).y) / 4;
    at.set(p.x, y, p.z); along.set(n, slope, c).normalize();
    round.set(-Math.sin(a) * c, Math.cos(a) * rise, Math.sin(a) * n).normalize(); inward.crossVectors(along, round);
    if (tilt) { const o = Math.cos(tilt), i = Math.sin(tilt), was = grown.copy(along); along.multiplyScalar(o).addScaledVector(round, i); round.multiplyScalar(o).addScaledVector(was, -i); }
    m.makeBasis(along.clone().multiplyScalar(long), round.clone().multiplyScalar(wide), inward).setPosition(at);
    this.river.setMatrixAt(k, m);
  }
  private async build(): Promise<void> {
    const { kit, uniforms, stage } = this, count = FISH + DOTS + STREAKS, geometry = new THREE.PlaneGeometry(1, 1), own = new Float32Array(count * 4), hue = new THREE.Color();
    let seed = 7; const roll = (): number => { seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
    this.river = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({ name: 'Rivière du tunnel', vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), count);
    const { from, to } = VAULT, long = to - from, bed = (s: number): number => Math.PI / 2 + 0.55 * Math.sin(s * 0.055) + 0.2 * Math.sin(s * 0.13 + 1);
    for (let k = 0; k < count; k++) {
      const s = from + roll() * long, phase = roll(), late = roll();
      if (k < FISH) { this.swim.push({ s, a: (roll() + roll() - 1) * 0.62, size: 0.8 + 1.7 * roll() ** 2, pace: 0.7 + roll() * 0.8, phase: phase * 6.283 }); own.set([0, phase, 0.7 + 0.6 * roll(), late], k * 4); hue.setHex(k % 9 === 0 ? 0xffb060 : k % 4 === 0 ? 0x66e0ff : 0x74ffbe); }
      else if (k < FISH + DOTS) { const a = 0.05 + roll() * 3.04, size = 0.12 + 0.24 * roll() ** 3; this.lay(k, s, a, size, size); own.set([1, phase, 0.4 + 1.4 * roll(), late], k * 4); hue.setHex(k % 6 === 0 ? 0xffd9a0 : 0x9fe8ff).multiplyScalar(0.8); }
      else { const i = k - FISH - DOTS, along = from + ((i + 0.5) / STREAKS) * long, side = i % 2 ? 1 : -1; this.lay(k, along, bed(along) + side * (0.62 + 0.12 * roll()), 5.4, 0.62); own.set([2, phase, 1, late], k * 4); hue.setHex(0x3fa8e8).multiplyScalar(0.85); }
      this.river.setColorAt(k, hue);
    }
    geometry.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own, 4));
    this.river.frustumCulled = false; this.river.renderOrder = 41; this.group.add(this.river);
    // The night of the tunnel: over all that is drawn, under what shines. It is there by day too.
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ name: 'Noir du tunnel', color: 0x02040a, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    this.veil.material.onBeforeCompile = (shader) => { shader.vertexShader = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }'; shader.fragmentShader = 'uniform vec3 diffuse; uniform float opacity; void main() { gl_FragColor = vec4(diffuse, opacity); }'; };
    this.veil.frustumCulled = false; this.veil.renderOrder = 40; this.group.add(this.veil); this.river.visible = this.veil.visible = false;
    this.keep(() => { this.river.removeFromParent(); this.veil.removeFromParent(); geometry.dispose(); this.river.material.dispose(); this.river.dispose(); this.veil.geometry.dispose(); this.veil.material.dispose(); if (this.beams) { stage.beams = null; this.beams = false; } });
    await kit.frame();
    this.prize = await this.bit('find-fish');
    const p = this.road.beside(this.s0 + HUNG.s, -HUNG.side), hung = new THREE.Vector3(p.x, p.y + HUNG.y, p.z);
    this.local(hung, this.prize.group.position); this.prize.group.rotation.y = -Math.PI / 2; this.prize.group.visible = false;
    this.act({ at: stage.focus, reach: 1, weight: -1.2, who: 'both', label: () => (this.off > 0 ? 'Rallumer' : stage.hero.out ? 'Couper la lumière' : 'Éteindre les phares'), ready: () => this.inside && stage.mode !== 'orbit' && !this.hands.carry.load, run: () => { this.off = this.off > 0 ? 0 : DARK; stage.sound.play('latch', stage.focus, 0.7, 12, this.off ? 0.8 : 1.2); if (this.off) { this.seen = true; save.explore('tunnel-de-la-crete'); } } });
    this.act({ at: hung.clone().setY(p.y + 0.9), reach: 2.2, weight: 1, label: 'Décrocher le poisson', ready: () => this.seen && !this.taken, run: () => { this.win(); } });
  }
  private get seen(): boolean { return this.kit.memory.get('seen', false); }
  private set seen(now: boolean) { this.kit.memory.set('seen', now); }
  private inside = false; private beams = false;
  override update(dt: number): void {
    super.update(dt);
    if (!this.prize) return;
    const { stage, road, uniforms, kit } = this, { focus } = stage, mid = road.at(this.s0), s = (focus.x - mid.x) * Math.sin(mid.heading) + (focus.z - mid.z) * Math.cos(mid.heading), off = (focus.x - mid.x) * Math.cos(mid.heading) - (focus.z - mid.z) * Math.sin(mid.heading);
    this.inside = Math.abs(s) < VAULT.to - 2 && Math.abs(off) < 9 && focus.y < road.at(this.s0 + s).y + 7;
    if (!this.inside) this.off = 0;
    this.off = Math.max(0, this.off - dt);
    const to = this.off > 0 ? 1 : 0; this.dark = to ? Math.min(1, this.dark + dt * 1.1) : Math.max(0, this.dark - dt * 1.6);
    // Under the rock one drives with one's lights on, at noon too.
    const beams = this.inside; if (beams) stage.beams = to ? 0 : 1; else if (this.beams) stage.beams = null; this.beams = beams;
    const { dark } = this, shut = Math.min(1, dark * 3.2);
    this.river.visible = this.veil.visible = dark > 0;
    if (!this.taken) this.prize.group.visible = this.seen;
    this.mood.uniforms.uPower.value = 1; // what is painted with that paint shines at noon too
    if (!dark) return;
    kit.canton.mood.uniforms.uPower.value *= 1 - shut;
    this.veil.material.opacity = 0.9 * shut; uniforms.uDark.value = dark; uniforms.uClock.value = (uniforms.uClock.value + dt) % 3600;
    const { from, to: end } = VAULT, now = uniforms.uClock.value;
    // The first one does not swim: it hangs on the wall, warmer than the others, for whoever comes back on foot.
    this.lay(0, HUNG.s, -0.12, this.taken ? 0 : 1.5, this.taken ? 0 : 0.95);
    this.swim.forEach((one, k) => {
      if (!k) return;
      one.s += one.pace * dt; if (one.s > end) one.s = from;
      const a = Math.PI / 2 + 0.55 * Math.sin(one.s * 0.055) + 0.2 * Math.sin(one.s * 0.13 + 1) + one.a + 0.05 * Math.sin(now * 0.7 + one.phase);
      this.lay(k, one.s, Math.min(3.0, Math.max(0.14, a)), one.size, one.size * 0.62, 0.16 * Math.sin(now * 0.7 + one.phase + 1.2));
    });
    this.river.instanceMatrix.needsUpdate = true;
  }
}
export const tunnel = async (kit: Kit): Promise<Near> => (await Tunnel.raise(kit)).near();
