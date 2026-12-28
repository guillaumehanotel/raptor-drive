import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import type { Stage } from '../../labs/stage';
import { smoothstep } from '../../noise';
import { CURTAIN } from './plan';
import type { Prop, Props } from './set';

/** m: from there somebody hears him come, and puts the lamp out; so close, with bread, it can only be him. */
const HEARD = 58, KNOWN = 8;

/**
 * Behind a curtain, at Pneu-Crevé, somebody who only telephones: a lamp that goes out when one comes, and on again for bread, two boots
 * under the hem, the shadow of a telephone, and one hand, once. Nobody is ever shown.
 */
export class Curtain {
  /** Where one stands to hold something out. */
  readonly at = new THREE.Vector3();
  /** Where the bread changes hands. */
  readonly palm = new THREE.Vector3();
  /** Somebody expects bread: he has come close to the curtain. */
  waits = false;
  private dark = 0;
  private out = 0;
  private taking = -1;
  private shy = 0;
  private clock = 0;
  private readonly rest = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private done: (() => void) | null = null;

  private constructor(private readonly stage: Stage, private readonly heading: number, private readonly foot: THREE.Vector3, private readonly glow: Mood, private readonly parts: { curtain: Prop; counter: Prop; boots: Prop; hand: Prop; lamp: Prop }) {
    const { curtain, counter, boots, hand, lamp } = parts, { x, z, h } = CURTAIN;
    this.spot(x, 0, z, curtain.group.position); curtain.group.rotation.y = heading;
    this.spot(x + 1.25, 0, z + 0.62, counter.group.position); counter.group.rotation.y = heading + 0.12;
    this.spot(x + 0.1, 0.02, z - 0.13, boots.group.position); boots.group.rotation.y = heading;
    this.spot(x + 0.62, h - 0.32, z + 0.32, lamp.group.position); lamp.group.rotation.y = heading;
    this.spot(x + 0.02, 0.74, z - 0.4, this.rest);
    this.spot(x + 0.05, 0, z + 1.35, this.at);
    hand.group.rotation.y = heading;
    hand.group.visible = false;
    const { w } = CURTAIN, own = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
    this.cloth = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.45), own(painted(256, 256, behind)));
    this.spot(x, 0.42 + (h - 0.45) / 2, z + 0.17, this.cloth.position); this.cloth.rotation.y = heading;
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5), own(painted(128, 128, pool)));
    this.spot(x + 0.3, 0.05, z + 1.9, this.pool.position); this.pool.rotation.set(-Math.PI / 2, heading, 0, 'YXZ');
    for (const one of [this.cloth, this.pool]) { one.visible = false; stage.scene.add(one); }
  }
  /** What the lamp behind makes of the cloth, and of the ground before it. */
  private readonly cloth: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  static async load(stage: Stage, props: Props, site: { at: THREE.Vector3; heading: number }): Promise<Curtain> {
    const glow = new Mood().set({ uGrime: 0.3, uSandy: 0.3, uPower: 1 }), [curtain, counter, boots, hand, lamp] = await Promise.all([props.load('curtain'), props.load('counter'), props.load('boots'), props.load('hand'), props.load('lamp', { mood: glow })]);
    const own = new Curtain(stage, site.heading, site.at, glow, { curtain, counter, boots, hand, lamp });
    props.solidify(curtain, counter);
    return own;
  }
  private spot(x: number, y: number, z: number, to: THREE.Vector3): THREE.Vector3 { const s = Math.sin(this.heading), c = Math.cos(this.heading); return to.set(this.foot.x + x * c + z * s, this.foot.y + y, this.foot.z - x * s + z * c); }

  /** The hand comes, takes, and goes. */
  take(done: () => void): void { this.taking = 0; this.done = done; }
  get busy(): boolean { return this.taking >= 0; }

  update(dt: number): void {
    const { parts: { curtain, boots, hand, lamp }, stage: { focus, camera, sound }, glow, rest, way } = this, away = focus.distanceTo(curtain.group.position), near = camera.position.distanceTo(curtain.group.position) < 420;
    for (const one of Object.values(this.parts)) if (one !== hand) one.group.visible = near;
    if (!near) { this.dark = 0; hand.group.visible = this.cloth.visible = this.pool.visible = false; return; }
    this.clock += dt;
    const before = this.dark;
    this.dark = THREE.MathUtils.clamp(this.dark + (away < HEARD && !(this.waits && away < KNOWN) && this.taking < 0 ? dt * 5 : -dt * (away < KNOWN ? 1.4 : 0.4)), 0, 1);
    if (before === 0 && this.dark > 0 && away < HEARD) sound.play('latch', lamp.group.position, 0.4, 24, 1.8);
    // A bad contact: it hesitates before it stays.
    const lit = (1 - this.dark) * (this.dark > 0.05 && Math.sin(this.clock * 47) > 0.55 ? 0.35 : 1), night = 0.12 + 0.88 * this.stage.daylight.night;
    glow.uniforms.uPower.value = lit;
    this.cloth.visible = this.pool.visible = lit > 0.01;
    this.cloth.material.opacity = 0.85 * lit * night; this.pool.material.opacity = 0.34 * lit * night;
    // Looked at for too long, the boots turn a little to the side, as if they were only boots.
    const looked = away < 9 && way.subVectors(boots.group.position, camera.position).normalize().dot(camera.getWorldDirection(spare)) > 0.93;
    this.shy = THREE.MathUtils.clamp(this.shy + (looked && !this.waits ? dt * 0.7 : -dt * 0.5), 0, 1);
    boots.group.rotation.y = this.heading + 0.75 * smoothstep(0.55, 1, this.shy);
    this.spot(CURTAIN.x + 0.1, 0.02 + (this.taking >= 0 ? 0.02 * Math.abs(Math.sin(this.clock * 9)) : 0), CURTAIN.z - (this.waits ? 0.02 : 0.16), boots.group.position);
    // An open hand, as soon as somebody stands there with bread.
    const wanted = this.taking >= 0 ? (this.taking < 1.1 ? 1 : 0) : this.waits && away < 3.4 ? 0.62 : 0;
    this.out += THREE.MathUtils.clamp(wanted - this.out, -dt * 1.5, dt * 1.3);
    hand.group.visible = this.out > 0.02;
    const reach = 1.12 * smoothstep(0, 1, this.out), s = Math.sin(this.heading), c = Math.cos(this.heading);
    hand.group.position.set(rest.x + s * reach, rest.y + 0.012 * Math.sin(this.clock * 3.1), rest.z + c * reach);
    this.palm.copy(hand.group.position).y += 0.07;
    if (this.taking < 0) return;
    this.taking += dt;
    if (this.taking > 1.1 && this.out < 0.04) { this.taking = -1; sound.play('cloth', rest, 0.7, 12, 1.2); this.done?.(); this.done = null; }
  }
}
const spare = new THREE.Vector3();

function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
function halo(c: CanvasRenderingContext2D, x: number, y: number, r: number, stops: [number, string][], w: number, h: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
const pool = (c: CanvasRenderingContext2D, w: number, h: number): void => halo(c, w / 2, h * 0.3, w * 0.5, [[0, '#ffb861'], [0.35, '#a8642a'], [0.7, '#3a1f0c'], [1, '#000']], w, h);
/** The lamp behind the cloth, and what stands before it: a small table, a telephone, its cord. */
function behind(c: CanvasRenderingContext2D, w: number, h: number): void {
  halo(c, w * 0.6, h * 0.42, w * 0.72, [[0, '#ffae48'], [0.3, '#c45a18'], [0.65, '#5e200a'], [1, '#160602']], w, h);
  c.filter = 'blur(2.2px)';
  c.fillStyle = c.strokeStyle = 'rgba(22,7,2,.92)';
  c.lineCap = c.lineJoin = 'round';
  c.fillRect(20, 176, 92, 7); c.fillRect(28, 180, 6, 80); c.fillRect(98, 180, 6, 80); // the table
  c.beginPath(); c.moveTo(40, 176); c.lineTo(50, 146); c.lineTo(84, 146); c.lineTo(94, 176); c.fill();
  c.fillRect(52, 136, 5, 12); c.fillRect(77, 136, 5, 12);
  c.lineWidth = 9; c.beginPath(); c.moveTo(42, 137); c.quadraticCurveTo(67, 122, 92, 137); c.stroke();
  c.beginPath(); c.arc(41, 140, 8, 0, 7); c.arc(93, 140, 8, 0, 7); c.fill();
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(42, 148); for (let k = 0; k < 34; k++) c.lineTo(34 + 5 * Math.sin(k * 1.5) - k * 0.1, 148 + k * 0.9); c.stroke();
}
