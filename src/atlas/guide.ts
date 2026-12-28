import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Arena, Part } from '../labs/contract';
import type { Stage } from '../labs/stage';
import { spotOf } from './data';
import { target } from './ink';
import { sketch } from './letters';
import { save as theirs, type Save } from './save';
import './atlas.css';

/** `spine`: a needle of cactus in the brim of the hat, or in the front of the roof, which leans to where one goes. `stroke`: a line of chalk on the edge of the picture, only while one looks elsewhere. `auto`: the needle, and the line from inside a vehicle, where no needle shows. */
export type GuideKind = 'auto' | 'spine' | 'stroke' | 'none';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);

/** Shows the way to what is followed on the map, as little as possible. One mesh and one element; nothing at all while nothing is followed. */
export class Guide implements Part {
  kind: GuideKind = 'auto';
  /** The top of the cab, in the frame of the body: NaN while it is not found, and no needle then. */
  private roof: { of: unknown; y: number; tries: number } = { of: null, y: NaN, tries: 0 };
  private readonly box = document.createElement('div');
  private readonly spine: THREE.Group;
  /** What holds it on the metal of the roof. */
  private readonly tape = tape();
  private aim: { x: number; z: number; reach: number } | null = null;
  private readonly off: () => void;
  private swing = 0;
  private speed = 0;
  private calm = 0;
  private shown = 0;
  private styled = '';
  private readonly look = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly lean = new THREE.Quaternion();

  constructor(private readonly arena: Arena & { mode?: Stage['mode'] }, private readonly save: Save = theirs) {
    this.box.id = 'atlas-guide';
    this.box.hidden = true;
    this.box.ariaHidden = 'true';
    const stroke = sketch('M-58 6C-34 -4 -14 -7 0 -7C16 -7 36 -3 58 5', 5, 0.7), more = sketch('M-40 10C-18 2 14 0 44 8', 8, 0.8), tick = sketch('M0 -4L1 -16', 3, 0.5);
    this.box.innerHTML = `<svg viewBox="-70 -14 140 96"><g transform="scale(1 -1) translate(0 -12)">${[['#2a1b12', 7.5, 0.34], ['#f6e7c4', 3.2, 0.96]].map(([color, wide, soft]) => `<path d="${stroke}${more}${tick}" stroke="${color}" stroke-width="${wide}" opacity="${soft}"/>`).join('')}</g></svg>`;
    document.body.append(this.box);
    this.spine = spine();
    this.spine.visible = false;
    this.tape.visible = false;
    arena.scene.add(this.spine, this.tape);
    this.off = save.on(({ kind }) => { if (kind === 'follow' || kind === 'marks' || kind === 'all') this.read(); });
    this.read();
    arena.add(this);
  }
  private read(): void { const to = target(this.save); this.aim = to ? { x: to.x, z: to.z, reach: spotOf(to.id)?.id === 'corolle' ? 1250 : 60 } : null; this.calm = 0; }

  update(dt: number): void {
    const { aim, arena, box, spine: needle } = this, above = arena.mode === 'orbit', far = aim ? Math.hypot(aim.x - arena.focus.x, aim.z - arena.focus.z) : 0;
    // There: nothing left to show.
    if (!aim || above || far < aim.reach) { needle.visible = this.tape.visible = false; if (!box.hidden) box.hidden = true; return; }
    const bearing = Math.atan2(aim.x - arena.focus.x, aim.z - arena.focus.z);
    // The needle is a needle: it swings past, and comes back.
    const pull = wrap(bearing - this.swing);
    this.speed += (pull * 46 - this.speed * 5.2) * dt;
    this.swing = wrap(this.swing + this.speed * dt);
    const { hero, vehicle, camera } = arena, inside = !hero.out && camera.position.distanceToSquared(vehicle.body.position) < 4, spined = !inside && (this.kind === 'spine' || this.kind === 'auto');
    needle.visible = spined;
    this.tape.visible = false;
    if (spined) {
      this.turn.setFromAxisAngle(UP, this.swing);
      if (hero.out) {
        const { hat } = hero.figure.bones;
        hat.getWorldPosition(this.at);
        hat.getWorldQuaternion(this.lean);
        // In the plane of the brim, whichever way the hat leans.
        this.tip.copy(AHEAD).applyQuaternion(this.turn);
        needle.position.copy(this.at).addScaledVector(this.tip, BRIM.out);
        needle.position.y += BRIM.up;
        needle.quaternion.copy(this.turn);
        needle.scale.setScalar(1);
      } else {
        if (this.roof.of !== vehicle || (Number.isNaN(this.roof.y) && this.roof.tries < 40)) this.climb();
        if (Number.isNaN(this.roof.y)) needle.visible = false;
        else {
          // On the metal, which leans and dives with the springs; the needle turns flat on it.
          const { body, shell } = vehicle;
          this.lean.copy(body.quaternion).multiply(shell.quaternion);
          this.at.set(0, this.roof.y, ROOF).applyQuaternion(shell.quaternion).add(shell.position).applyQuaternion(body.quaternion).add(body.position);
          needle.position.copy(this.at);
          needle.quaternion.copy(this.lean).multiply(this.turn.setFromAxisAngle(UP, this.swing - vehicle.drawnHeading));
          needle.scale.setScalar(BIG);
          this.tape.visible = true;
          this.tape.position.copy(this.at);
          this.tape.quaternion.copy(this.lean);
        }
      }
    }
    if (this.kind === 'spine' || this.kind === 'none' || (this.kind === 'auto' && !inside)) { if (!box.hidden) box.hidden = true; return; }
    camera.getWorldDirection(this.look);
    const side = wrap(Math.atan2(this.look.x, this.look.z) - bearing), turned = Math.abs(side);
    // Ahead: it is of no use. It comes back when one drives away from it for a moment.
    this.calm = turned < 0.2 ? this.calm + dt : 0;
    const want = this.calm > 0.8 ? 0 : THREE.MathUtils.smoothstep(turned, 0.1, 0.5) * 0.86 + 0.1;
    this.shown += (want - this.shown) * (1 - Math.exp(-dt * 4));
    if (this.shown < 0.02) { if (!box.hidden) box.hidden = true; return; }
    if (box.hidden) box.hidden = false;
    // Around the edge of the picture: top is ahead, the sides are the sides, the bottom is behind.
    const w = innerWidth / 2, h = innerHeight / 2, sx = Math.sin(side), sy = Math.cos(side), k = Math.min((w - 16) / Math.max(1e-3, Math.abs(sx)), (h - 14) / Math.max(1e-3, Math.abs(sy))), x = w + sx * k, y = h - sy * k;
    const tangent = Math.abs(sx) * (h - 14) > Math.abs(sy) * (w - 16) ? (sx > 0 ? 90 : -90) : sy > 0 ? 0 : 180;
    const style = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${tangent}deg)`;
    if (style !== this.styled) { this.styled = style; box.style.transform = style; }
    box.style.opacity = this.shown.toFixed(2);
  }
  /** Where the roof is, once for each vehicle. Nine falls: an aerial or a lamp stops one of them, not the most. */
  private climb(): void {
    const { arena: { vehicle } } = this, { body, extent } = vehicle, { roof } = this, found: number[] = [];
    roof.tries = roof.of === vehicle ? roof.tries + 1 : 0;
    roof.of = vehicle;
    roof.y = NaN;
    // The ray reads the matrices: those of a vehicle that was just put down are still those of the origin.
    body.updateWorldMatrix(true, true);
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0).transformDirection(vehicle.shell.matrixWorld), high = extent.max.y + 1;
    ray.camera = this.arena.camera; // its sprites ask for one
    for (let k = 0; k < 9; k++) {
      ray.set(new THREE.Vector3(((k % 3) - 1) * 0.16, high, ROOF + (Math.floor(k / 3) - 1) * 0.12).applyMatrix4(vehicle.shell.matrixWorld), down);
      const hit = ray.intersectObject(vehicle.shell, true).find(({ object }) => object instanceof THREE.Mesh && object.visible);
      if (hit) found.push(high - hit.distance);
    }
    if (found.length < 5) return;
    found.sort((a, b) => a - b);
    roof.y = found[found.length >> 1];
  }
  dispose(): void { this.off(); this.box.remove(); this.spine.removeFromParent(); this.tape.removeFromParent(); for (const one of [this.spine, this.tape]) one.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
const BRIM = { out: 0.2, up: 0.03 }, ROOF = 0.2, BIG = 2.6; // m

/** A long spine of cactus with a scrap of red wool at its foot. */
function spine(): THREE.Group {
  const group = new THREE.Group(), horn = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), wool = new THREE.MeshStandardMaterial({ color: 0xc4392a, roughness: 1 });
  // Dark at the tip, as they are: pale all over, it was lost on a pale roof and on the sand.
  const cone = new THREE.ConeGeometry(0.024, 0.36, 7, 6).translate(0, 0.18, 0), { position } = cone.attributes, tint = new Float32Array(position.count * 3), foot = new THREE.Color(0xe9b84e), tip = new THREE.Color(0x3d1a12), mix = new THREE.Color();
  for (let k = 0; k < position.count; k++) mix.lerpColors(foot, tip, THREE.MathUtils.smoothstep(position.getY(k), 0.08, 0.27)).toArray(tint, k * 3);
  cone.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const thorn = new THREE.Mesh(cone.rotateX(Math.PI / 2 - 0.26), horn), knot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 1).scale(1, 0.8, 1.2), wool);
  thorn.castShadow = knot.castShadow = true;
  group.add(thorn, knot);
  group.name = 'guide';
  return group;
}
/** Two crossed strips of tape, a hair over the metal. */
function tape(): THREE.Mesh {
  const strip = (turn: number, y: number) => new THREE.BoxGeometry(0.42, 0.004, 0.075).rotateY(turn).translate(0, y, 0), geometry = mergeGeometries([strip(0.5, 0.004), strip(-0.85, 0.008)])!;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xc99343, roughness: 0.5 }));
  mesh.receiveShadow = true;
  mesh.name = 'guide-tape';
  return mesh;
}
