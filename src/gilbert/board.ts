import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Debris, Loose } from '../debris';

const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 });
const LINE = 1.12; // of the size of the letters

export interface BoardStyle { yellow?: boolean; hand?: boolean; /** m between the ground and the plate. */ lift?: number; yaw?: number; /** Few points, for what is written again and again. */ light?: boolean; /** kg */ weight?: number }

/** Black letters on a plate nailed to two posts. Light: one drives through it. */
export class Board {
  private readonly pen: CanvasRenderingContext2D;
  private readonly texture: THREE.CanvasTexture;
  private readonly loose: Loose;
  private readonly home: THREE.Vector3;
  private readonly material: THREE.MeshStandardMaterial;
  private shown = '';

  /** `foot`: the ground between its two posts. It is read from the start, looking along the road. */
  constructor(private readonly debris: Debris, foot: THREE.Vector3, width: number, height: number, lines: string[], private readonly style: BoardStyle = {}) {
    const canvas = document.createElement('canvas'), lift = style.lift ?? 0.7, tall = lift + height;
    canvas.width = style.light ? 512 : 1024;
    canvas.height = Math.round((canvas.width * height) / width);
    this.pen = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.material = new THREE.MeshStandardMaterial({ map: this.texture, roughness: 0.75 });
    const group = new THREE.Group(), plate = new THREE.Mesh(new THREE.PlaneGeometry(width, height).rotateY(Math.PI), this.material), back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.05), wood);
    plate.position.set(0, (tall - height) / 2, -0.035);
    back.position.set(0, (tall - height) / 2, 0);
    group.add(plate, back);
    if (lift > 0.05) for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, tall, 0.08), wood);
      post.position.set(side * width * 0.36, 0, 0.065);
      group.add(post);
    }
    for (const part of group.children) part.castShadow = part.receiveShadow = true;
    this.write(lines);
    const at = foot.clone();
    at.y += tall / 2;
    const shape = RAPIER.ColliderDesc.cuboid(width / 2, tall / 2, 0.07).setDensity((style.weight ?? 26) / (width * tall * 0.14));
    this.loose = debris.add(group, shape, at, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), style.yaw ?? 0), 'crate');
    // Held up like the works, until something comes.
    this.loose.body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    this.home = at;
    this.reach = width / 2;
  }
  private readonly reach: number;
  private held = true;

  /** Something is about to hit it. */
  await(at: THREE.Vector3, speed: number, half: number): void {
    if (!this.held || Math.hypot(at.x - this.home.x, at.z - this.home.z) > this.reach + half + 0.5 + speed * 0.1) return;
    this.held = false;
    this.loose.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  }

  /** A bullet found it. */
  struck(body: RAPIER.RigidBody): void {
    if (!this.held || body.handle !== this.loose.body.handle) return;
    this.held = false;
    body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  }

  get at(): THREE.Vector3 { return this.home; }
  get down(): boolean { return this.loose.to.p.distanceToSquared(this.home) > 0.16; }

  /** Letters as large as the plate allows. The first line is the title when there are others in small letters. */
  write(lines: string[]): void {
    const text = lines.join('\n');
    if (text === this.shown) return;
    this.shown = text;
    const { pen, style } = this, { width, height } = pen.canvas, face = style.hand ? `'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive` : getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif';
    const titled = lines.length > 1 && lines[0] === lines[0].toUpperCase() && lines[1] !== lines[1].toUpperCase();
    pen.fillStyle = style.yellow ? '#f1b52c' : '#f2eee2';
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = '#16130e'; pen.lineWidth = width / 73;
    pen.strokeRect(width / 60, width / 60, width - width / 30, height - width / 30);
    pen.fillStyle = '#16130e'; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
    const share = lines.map((_, k) => (titled && k ? 0.52 : 1)), total = share.reduce((a, b) => a + b, 0) * LINE;
    let size = (height - width / 11) / total;
    lines.forEach((line, k) => { pen.font = `700 100px ${face}`; size = Math.min(size, (100 * (width - width / 9)) / pen.measureText(line).width / share[k]); });
    let y = (height - total * size) / 2;
    lines.forEach((line, k) => { const letters = size * share[k]; y += letters * LINE; pen.font = `700 ${letters}px ${face}`; pen.fillText(line, width / 2, y - letters * 0.26); });
    this.texture.needsUpdate = true;
  }

  remove(): void {
    this.debris.remove(this.loose);
    this.texture.dispose();
    this.material.dispose();
    this.loose.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
}
