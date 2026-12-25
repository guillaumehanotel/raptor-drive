import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Material } from '../audio/impacts';
import { kitExtras, kitParts, type Part } from '../kit';

const AWAKE = 75; // m from the vehicle: further away the ground has no collisions
const LOUD = 60; // pieces that can be heard: the others only make a crowd
const MANY = 45; // of a kind, from which their light copies are enough
const CROWD = 70; // from this many pieces on, what has fallen no longer pushes the rest
const WHOLE = 150; // a work of up to this many pieces is let go at once, a larger one little by little
const HOLDS = 2.3; // m, what a piece can hold around it
const CLOSE = 0.35; // m
const DEEP = 4; // m, let go around the vehicle in a large work: what is held behind the first row would stop it dead
const SOON = 0.1; // s
const TUMBLE = 0.9; // s a piece of a crowd still pushes the others once it moves
/** Only the ground and what still stands hold it: hundreds of crates all pushing each other would stop the game. */
const SCATTERED = 0x00040010;
const MOVED = 0.35; // m
const TILTED = 0.85; // cosine

type Body = 'box' | 'can' | 'ball' | 'wheel';
interface Look { parts: Part[]; body: Body; /** Its own size, before `size`, around its middle. */ size: THREE.Vector3; middle: THREE.Vector3 }

const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.05 });
let cards: THREE.MeshStandardMaterial | null = null;

type Rgb = [number, number, number];
/** Paints a whole geometry, or each point from its height. */
function dyed(geometry: THREE.BufferGeometry, color: Rgb | ((y: number) => Rgb)): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry, { position } = flat.attributes, colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) colors.set(typeof color === 'function' ? color(position.getY(i)) : color, i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return flat;
}
const WHITE: Rgb = [1, 1, 1];
const lathe = (points: [number, number][], color: Rgb | ((y: number) => Rgb) = WHITE) => dyed(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y - 0.5)), 16), color);

const SHAPES: Record<string, () => { geometry: THREE.BufferGeometry; material: THREE.Material; body: Body }> = {
  box: () => ({ geometry: dyed(new THREE.BoxGeometry(1, 1, 1), WHITE), material: paint, body: 'box' }),
  can: () => ({ geometry: dyed(new THREE.CylinderGeometry(0.5, 0.5, 1, 20), WHITE), material: paint, body: 'can' }),
  cone: () => ({ geometry: dyed(new THREE.ConeGeometry(0.5, 1, 20), WHITE), material: paint, body: 'can' }),
  ball: () => ({ geometry: dyed(new THREE.SphereGeometry(0.5, 14, 10), WHITE), material: paint, body: 'ball' }),
  pin: () => ({ geometry: lathe([[0, 0], [0.09, 0], [0.13, 0.06], [0.19, 0.3], [0.17, 0.46], [0.085, 0.66], [0.075, 0.74], [0.11, 0.87], [0.09, 0.97], [0, 1]], (y) => (Math.abs(y - 0.19) < 0.035 || Math.abs(y - 0.27) < 0.02 ? [0.75, 0.03, 0.03] : [0.95, 0.94, 0.9])), material: gloss, body: 'can' }),
  bottle: () => ({ geometry: lathe([[0, 0], [0.13, 0], [0.145, 0.04], [0.145, 0.55], [0.11, 0.68], [0.05, 0.78], [0.045, 0.95], [0.06, 0.96], [0.06, 1], [0, 1]]), material: gloss, body: 'can' }),
  vase: () => ({ geometry: lathe([[0, 0], [0.14, 0], [0.13, 0.05], [0.26, 0.35], [0.29, 0.52], [0.2, 0.74], [0.1, 0.84], [0.12, 0.96], [0.17, 1], [0.13, 1], [0.08, 0.86]], (y) => (Math.abs(y) < 0.05 || Math.abs(y + 0.22) < 0.02 ? [0.25, 0.25, 0.3] : WHITE)), material: gloss, body: 'can' }),
  duck: () => ({
    geometry: mergeGeometries([
      dyed(new THREE.SphereGeometry(0.36, 12, 8).scale(1, 0.78, 1.25).translate(0, -0.1, 0), [1, 0.72, 0.04]), dyed(new THREE.SphereGeometry(0.23, 12, 8).translate(0, 0.27, 0.22), [1, 0.72, 0.04]),
      dyed(new THREE.ConeGeometry(0.1, 0.2, 8).rotateX(Math.PI / 2).scale(1.3, 0.6, 1).translate(0, 0.24, 0.5), [1, 0.25, 0.02]),
      ...[-1, 1].map((d) => dyed(new THREE.SphereGeometry(0.035, 6, 5).translate(d * 0.11, 0.34, 0.41), [0.01, 0.01, 0.01])),
    ])!, material: gloss, body: 'ball',
  }),
  cabin: () => ({ // a building-site toilet, one unit tall
    geometry: mergeGeometries([
      dyed(new THREE.BoxGeometry(0.5, 0.9, 0.5).translate(0, -0.03, 0), [0.04, 0.2, 0.55]), dyed(new THREE.BoxGeometry(0.54, 0.07, 0.54).translate(0, 0.455, 0), [0.85, 0.87, 0.88]),
      dyed(new THREE.BoxGeometry(0.4, 0.78, 0.02).translate(0, -0.04, -0.255), [0.06, 0.28, 0.7]), dyed(new THREE.BoxGeometry(0.06, 0.05, 0.02).translate(0.14, 0, -0.27), [0.75, 0.03, 0.03]),
      dyed(new THREE.BoxGeometry(0.2, 0.05, 0.02).translate(0, 0.27, -0.267), [0.85, 0.87, 0.88]), dyed(new THREE.BoxGeometry(0.56, 0.05, 0.56).translate(0, -0.475, 0), [0.1, 0.1, 0.1]),
    ])!, material: paint, body: 'box',
  }),
  barrier: () => ({ // 1.8 m of building-site fence
    geometry: mergeGeometries([
      ...[-1, 1].flatMap((d) => [dyed(new THREE.BoxGeometry(0.07, 1.1, 0.07).translate(d * 0.7, 0, 0), [0.3, 0.3, 0.32]), dyed(new THREE.BoxGeometry(0.1, 0.06, 0.6).translate(d * 0.7, -0.52, 0), [0.3, 0.3, 0.32])]),
      ...[0.38, 0].flatMap((y) => [0, 1, 2, 3, 4, 5].map((k) => dyed(new THREE.BoxGeometry(0.3, 0.2, 0.04).translate((k - 2.5) * 0.3, y, -0.05), k % 2 ? [0.9, 0.88, 0.82] : [0.8, 0.1, 0.03]))),
    ])!, material: paint, body: 'box',
  }),
  mixer: () => ({
    geometry: mergeGeometries([
      dyed(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 16).rotateX(-0.6).translate(0, 0.25, 0), [0.85, 0.3, 0.03]), dyed(new THREE.CylinderGeometry(0.24, 0.42, 0.4, 16).rotateX(-0.6).translate(0, 0.62, -0.25), [0.85, 0.3, 0.03]),
      dyed(new THREE.BoxGeometry(0.08, 0.9, 0.08).translate(-0.48, -0.2, 0), [0.15, 0.16, 0.18]), dyed(new THREE.BoxGeometry(0.08, 0.9, 0.08).translate(0.48, -0.2, 0), [0.15, 0.16, 0.18]), dyed(new THREE.BoxGeometry(1.05, 0.08, 1), [0.15, 0.16, 0.18]).translate(0, -0.6, 0),
      ...[-1, 1].map((d) => dyed(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14).rotateZ(Math.PI / 2).translate(d * 0.58, -0.55, 0.3), [0.03, 0.03, 0.03])),
    ])!, material: paint, body: 'box',
  }),
  chair: () => ({
    geometry: mergeGeometries([
      dyed(new THREE.BoxGeometry(0.5, 0.05, 0.5), WHITE), dyed(new THREE.BoxGeometry(0.5, 0.5, 0.05).rotateX(0.18).translate(0, 0.27, 0.27), WHITE),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => dyed(new THREE.BoxGeometry(0.05, 0.45, 0.05).translate(a * 0.21, -0.24, b * 0.21), WHITE))),
    ])!, material: paint, body: 'box',
  }),
  table: () => ({
    geometry: mergeGeometries([dyed(new THREE.BoxGeometry(1, 0.06, 1).translate(0, 0.47, 0), WHITE), dyed(new THREE.BoxGeometry(0.98, 0.94, 0.98).translate(0, -0.03, 0), [0.86, 0.85, 0.82])])!, material: paint, body: 'box',
  }),
  lamp: () => ({
    geometry: mergeGeometries([
      dyed(new THREE.BoxGeometry(0.05, 0.9, 0.05).translate(0, -0.05, 0), [0.12, 0.12, 0.13]), dyed(new THREE.BoxGeometry(0.5, 0.03, 0.5).translate(0, -0.485, 0), [0.12, 0.12, 0.13]),
      dyed(new THREE.BoxGeometry(0.3, 0.16, 0.1).translate(0, 0.42, 0), [0.12, 0.12, 0.13]), dyed(new THREE.BoxGeometry(0.26, 0.12, 0.02).translate(0, 0.42, 0.06), [3, 2.8, 2.2]),
    ])!, material: paint, body: 'box',
  }),
  card: () => ({ geometry: dyed(new THREE.BoxGeometry(1, 1, 1), WHITE), material: (cards ??= cardMaterial()), body: 'box' }),
};

/** The back on one side, the ace of spades on the other. */
function cardMaterial(): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!;
  canvas.width = canvas.height = 256;
  pen.fillStyle = '#f4f0e6'; pen.fillRect(0, 0, 256, 256);
  pen.fillStyle = '#a91d22'; pen.fillRect(14, 14, 228, 228);
  pen.strokeStyle = '#f4f0e6'; pen.lineWidth = 5;
  for (let k = -256; k < 512; k += 28) { pen.beginPath(); pen.moveTo(k, 14); pen.lineTo(k + 228, 242); pen.moveTo(k + 228, 14); pen.lineTo(k, 242); pen.stroke(); }
  pen.strokeStyle = '#f4f0e6'; pen.lineWidth = 14; pen.strokeRect(7, 7, 242, 242);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6 });
}

const looks = new Map<string, Look>();
/** The loose things of props.glb, given by props.ts: crate, tire, barrel, jerrycan. */
export function lend(name: string, parts: Part[]): void { looks.set(name, look(parts, name === 'barrel' ? 'can' : name.startsWith('tire') ? 'wheel' : 'box'));
  if (name !== 'crate') return;
  const cast = parts.map(({ geometry, material }) => ({ geometry, material: new THREE.MeshStandardMaterial({ color: 0xffb52e, normalMap: (material as THREE.MeshStandardMaterial).normalMap, metalness: 0.82, roughness: 0.3, emissive: 0x3a2000 }) }));
  looks.set('goldcrate', look(cast, 'box'));
}
function look(parts: Part[], body: Body): Look {
  const box = new THREE.Box3();
  for (const { geometry } of parts) { geometry.computeBoundingBox(); box.union(geometry.boundingBox!); }
  return { parts, body, size: box.getSize(new THREE.Vector3()), middle: box.getCenter(new THREE.Vector3()) };
}
export function lookOf(name: string): Look {
  let known = looks.get(name);
  if (!known) {
    if (name.startsWith('kit:')) {
      known = look(kitParts(name.slice(4)), 'box');
      const [x0, y0, z0, x1, y1, z1] = kitExtras(name.slice(4)).box;
      known.size.set(x1 - x0, y1 - y0, z1 - z0); known.middle.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    } else { const { geometry, material, body } = SHAPES[name](); known = look([{ geometry, material }], body); }
    looks.set(name, known);
  }
  return known;
}

export interface Piece {
  look: string;
  /** Its middle, in the world. */
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  scale: THREE.Vector3;
  color: THREE.Color;
  /** kg/m³ */
  density: number;
  sound: Material;
  bounce: number;
  /** What it does by itself: nothing but be there until something hits it. */
  body: RAPIER.RigidBody | null;
  home: THREE.Vector3;
  moved: boolean;
  /** s it has been moving. */
  since: number;
  gone: boolean;
  from: { p: THREE.Vector3; q: THREE.Quaternion };
  slot: number;
  mark: number;
  /** m from its middle to its farthest corner, flat. */
  reach: number;
  /** Let go: until something comes, it is held where it stands. */
  loose: boolean;
  /** Only a picture, or no longer in the way of the others. */
  free: boolean;
}
export type Given = { look?: string; scale: THREE.Vector3; at: THREE.Vector3; turn?: THREE.Quaternion; color?: THREE.ColorRepresentation; density?: number; sound?: Material; bounce?: number; mark?: number; bare?: boolean };

/** A tire is modelled standing, its axle along z. */
export const LAID = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), offset = new THREE.Vector3(), STILL = { x: 0, y: 0, z: 0 }, GONE = new THREE.Matrix4().makeScale(0, 0, 0), UP = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3();

/** Many loose pieces, one draw for each kind of them, asleep until something touches them. */
export class Pile {
  readonly pieces: Piece[] = [];
  private readonly meshes = new Map<string, THREE.InstancedMesh[]>();
  private stirring = 0;
  private down = 0;

  constructor(private readonly scene: THREE.Scene, private readonly world: RAPIER.World) {}

  /** How many have left their place, of all or of those that carry a mark. */
  fallen(mark?: number): number { return mark === undefined ? this.down : this.pieces.reduce((n, piece) => n + (piece.moved && piece.mark === mark ? 1 : 0), 0); }

  add(given: Given): Piece {
    const piece: Piece = {
      look: given.look ?? 'box', at: given.at.clone(), turn: given.turn?.clone() ?? new THREE.Quaternion(), scale: given.scale.clone(), color: new THREE.Color(given.color ?? 0xffffff), density: given.density ?? 60, sound: given.sound ?? 'crate',
      bounce: given.bounce ?? 0, body: null, home: given.at.clone(), moved: false, since: 0, gone: false, from: { p: given.at.clone(), q: given.turn?.clone() ?? new THREE.Quaternion() }, slot: 0, mark: given.mark ?? 0, reach: 0, loose: false, free: given.bare ?? false,
    };
    this.pieces.push(piece);
    return piece;
  }

  /** Bodies and draws, once everything has been said. */
  build(): void {
    const kinds = new Map<string, Piece[]>();
    for (const [k, piece] of this.pieces.entries()) {
      kinds.set(piece.look, [...kinds.get(piece.look) ?? [], piece]);
      if (!piece.free) { this.embody(piece, k % Math.ceil(this.pieces.length / LOUD) === 0); this.held++; }
    }
    for (const [name, all] of kinds) {
      const meshes = (all.length > MANY && looks.get(`${name}_light`) || lookOf(name)).parts.map(({ geometry, material }) => {
        const mesh = new THREE.InstancedMesh(geometry, material, all.length);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        return mesh;
      });
      this.meshes.set(name, meshes);
      for (const [slot, piece] of all.entries()) {
        piece.slot = slot;
        this.write(piece, piece.at, piece.turn);
        for (const mesh of meshes) mesh.setColorAt(slot, piece.color);
      }
    }
  }

  private embody(piece: Piece, loud: boolean): void {
    const { body: shape, size } = lookOf(piece.look), half = { x: (size.x * piece.scale.x) / 2, y: (size.y * piece.scale.y) / 2, z: (size.z * piece.scale.z) / 2 };
    const body = this.world.createRigidBody((piece.loose ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed()).setTranslation(piece.at.x, piece.at.y, piece.at.z).setRotation(piece.turn).setAngularDamping(0.5).setLinearDamping(0.05));
    body.userData = piece.sound;
    const collider = shape === 'can' ? RAPIER.ColliderDesc.cylinder(half.y, Math.max(half.x, half.z)) : shape === 'wheel' ? RAPIER.ColliderDesc.cylinder(half.z, half.x).setRotation(LAID) : shape === 'ball' ? RAPIER.ColliderDesc.ball(half.y) : RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z);
    collider.setFriction(0.8).setDensity(piece.density).setRestitution(piece.bounce);
    if (loud) collider.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(2500);
    this.world.createCollider(collider, body);
    piece.reach = Math.min(Math.hypot(half.x, half.z), shape === 'box' ? Infinity : Math.max(half.x, half.z));
    piece.body = body;
  }

  private write(piece: Piece, at: THREE.Vector3, q: THREE.Quaternion): void {
    const { middle } = lookOf(piece.look);
    matrix.compose(offset.copy(middle).multiply(piece.scale).negate().applyQuaternion(q).add(at), q, piece.scale);
    for (const mesh of this.meshes.get(piece.look) ?? []) { mesh.setMatrixAt(piece.slot, piece.gone ? GONE : matrix); mesh.instanceMatrix.needsUpdate = true; }
  }

  /** After each step of the physics. */
  capture(x: number, z: number, dt: number): void {
    let stirring = 0;
    const { news } = this;
    news.length = 0;
    for (const piece of this.pieces) {
      const { body } = piece;
      if (!body || piece.gone || !piece.loose) continue;
      const near = Math.hypot(piece.at.x - x, piece.at.z - z) < AWAKE;
      if (near !== body.isEnabled()) body.setEnabled(near);
      if (!near) continue;
      if (body.isSleeping()) { if (!piece.from.p.equals(piece.at)) { piece.from.p.copy(piece.at); piece.from.q.copy(piece.turn); stirring++; } continue; }
      stirring++;
      piece.from.p.copy(piece.at); piece.from.q.copy(piece.turn);
      piece.at.copy(body.translation()); piece.turn.copy(body.rotation());
      if (!piece.moved && (piece.at.distanceToSquared(piece.home) > MOVED * MOVED || up.copy(UP).applyQuaternion(piece.turn).dot(UP) < TILTED && piece.since > 0.25 && piece.at.distanceToSquared(piece.home) > 0.02)) { piece.moved = true; this.down++; news.push(piece); }
      if (piece.moved && (piece.since += dt) > TUMBLE && this.pieces.length > CROWD && !piece.free) {
        piece.free = true;
        body.collider(0).setCollisionGroups(SCATTERED);
      } else if (!piece.moved) piece.since += dt;
    }
    this.stirring = stirring;
    // What stood on a piece that left, or leaned on it, has nothing to hold it any more.
    if (this.held) for (const { home } of news) for (const piece of this.pieces) if (!piece.loose && piece.home.distanceToSquared(home) < HOLDS * HOLDS) this.free(piece);
  }
  private readonly news: Piece[] = [];

  /** Nothing moves before something comes: until then the pieces are part of the ground. `truck`: just before it touches them. */
  await(truck: { at: THREE.Vector3; speed: THREE.Vector3; half: THREE.Vector3 }, heading: number): void {
    if (!this.held) return;
    const { at, speed, half } = truck, sin = Math.sin(heading), cos = Math.cos(heading), whole = this.pieces.length <= WHOLE, rush = (speed.x * sin + speed.z * cos) * SOON, slip = Math.abs(speed.x * cos - speed.z * sin) * SOON;
    for (const piece of this.pieces) {
      if (piece.loose || !piece.body) continue;
      const dx = piece.at.x - at.x, dz = piece.at.z - at.z, side = Math.abs(dx * cos - dz * sin), ahead = dx * sin + dz * cos, r = piece.reach + (whole ? CLOSE : DEEP);
      if (side > half.x + r + slip || ahead > half.z + r + Math.max(0, rush) || ahead < -half.z - r + Math.min(0, rush) || Math.abs(piece.at.y - at.y) > half.y + r + 1) continue;
      if (whole) { this.loosen(); return; }
      this.free(piece);
    }
  }

  /** All of it, at once. */
  loosen(): void { for (const piece of this.pieces) if (!piece.loose && piece.body) this.free(piece); }
  free(piece: Piece): void {
    if (piece.loose || !piece.body) return;
    piece.loose = true;
    this.held--;
    piece.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  }
  private held = 0;

  /**
   * A bullet found the piece with this body: it is let go, with those that touch it and what stands on it. The rest holds.
   * Gives how many weigh on it, as long as it is in its place.
   */
  struck(body: RAPIER.RigidBody): number {
    const hit = this.pieces.find((one) => one.body?.handle === body.handle);
    if (!hit) return 0;
    let load = 0;
    for (const piece of this.pieces) {
      const aside = Math.hypot(piece.at.x - hit.at.x, piece.at.z - hit.at.z) - hit.reach - piece.reach, above = piece.at.y - hit.at.y;
      if (piece === hit || (aside < 0.1 && above > -0.6 && (above < 1.2 || aside < -0.4 * hit.reach))) this.free(piece);
      if (above > 0.2 && aside < -0.4 * hit.reach) load++;
    }
    return hit.moved ? 0 : load;
  }

  /** Between two steps, for the eye. */
  sync(alpha: number): void {
    if (!this.stirring) return;
    for (const piece of this.pieces) {
      if (!piece.body || piece.gone || piece.from.p.equals(piece.at) && piece.from.q.equals(piece.turn)) continue;
      this.write(piece, place.lerpVectors(piece.from.p, piece.at, alpha), turn.slerpQuaternions(piece.from.q, piece.turn, alpha));
    }
  }

  /** Moves a piece that has no body, or no longer. */
  put(piece: Piece, at: THREE.Vector3, q: THREE.Quaternion, scale?: THREE.Vector3): void {
    piece.at.copy(at); piece.turn.copy(q); piece.from.p.copy(at); piece.from.q.copy(q);
    if (scale) piece.scale.copy(scale);
    this.write(piece, at, q);
  }

  /** From now on it is only a picture, moved by its owner. */
  detach(piece: Piece): void {
    if (piece.body) { this.world.removeRigidBody(piece.body); if (!piece.loose) this.held--; }
    piece.body = null;
  }

  vanish(piece: Piece): void {
    if (piece.gone) return;
    if (!piece.moved) { piece.moved = true; this.down++; }
    piece.gone = true;
    this.detach(piece);
    this.write(piece, piece.at, piece.turn);
  }

  /** A piece kept aside comes to life. */
  release(piece: Piece, at: THREE.Vector3, velocity: THREE.Vector3): void {
    piece.gone = false;
    piece.loose = true;
    piece.at.copy(at); piece.home.copy(at); piece.from.p.copy(at); piece.moved = true;
    this.embody(piece, piece.slot % 12 === 0);
    piece.body!.wakeUp();
    piece.body!.setLinvel(velocity, true);
    piece.body!.setAngvel({ x: velocity.z, y: 0, z: -velocity.x }, true);
    this.write(piece, piece.at, piece.turn);
  }

  /** Not shown until `release`. */
  hold(piece: Piece): void { piece.gone = true; this.write(piece, piece.at, piece.turn); }

  show(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    for (const mesh of [...this.meshes.values()].flat()) mesh.visible = visible;
  }
  private visible = true;

  clear(): void {
    this.visible = true;
    for (const piece of this.pieces) this.detach(piece);
    for (const mesh of [...this.meshes.values()].flat()) { this.scene.remove(mesh); mesh.dispose(); }
    this.pieces.length = this.down = this.stirring = this.held = this.news.length = 0;
    this.meshes.clear();
  }
}

/** One of each material, for the graphics card to know them all before the first image. */
export function pileSamples(): THREE.Object3D {
  const root = new THREE.Group();
  for (const name of ['box', 'goldcrate', 'pin', 'card', 'crate', 'crate_light', 'tire', 'tire_light', 'barrel', 'jerrycan', 'kit:cone', 'kit:pallet']) for (const { geometry, material } of lookOf(name).parts) {
    const mesh = new THREE.InstancedMesh(geometry, material, 1);
    mesh.setMatrixAt(0, new THREE.Matrix4());
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
