import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { cactusModels } from '../../cactus';
import { valueNoise3 } from '../../noise';
import { linkSky } from '../../sky';
import type { Part } from '../contract';
import type { Stage } from '../stage';
import { along, BRIDGE, GREAT_ARCH, height, KICKERS, LAKE_LEVEL, LEAP, offRoad, offTrack, ROADS, STOPS, TRACKS, type Sample, type StopId } from './land';
import { paint, Pile, rock, stone } from './shapes';

const WOOD = 0x8a6a4a, DARKWOOD = 0x5b4331, CREAM = 0xe8dcc2, TEAL = 0x3f8f86, RUST = 0xa4532f, AMBER = 0xe9a34b, RED = 0xc9452f, IRON = 0x4a4d50, WHITE = 0xf1ece0;
const LOOK: Record<StopId, { wall: number; roof: number; awning: number }> = {
  depot: { wall: 0xd9b27c, roof: 0x7d3b2a, awning: AMBER }, lookout: { wall: 0xc9d2bd, roof: 0x3f6f68, awning: RED }, farm: { wall: 0xe4c98f, roof: 0x8d4630, awning: TEAL }, well: { wall: 0xcfa27a, roof: 0x5b4331, awning: TEAL },
  halt: { wall: 0xdfd3b6, roof: 0x9b5b34, awning: RED }, hut: { wall: 0x7fb0a6, roof: 0xb4572f, awning: WHITE }, mill: { wall: 0xe8dcc2, roof: 0x4f6d8a, awning: AMBER }, camp: { wall: 0xc98f5f, roof: 0x6b5138, awning: RED },
  saltworks: { wall: 0xdfe3df, roof: 0x55808c, awning: TEAL }, mast: { wall: 0xc9452f, roof: 0xf1ece0, awning: WHITE }, pier: { wall: 0x9fc0c4, roof: 0x5c5148, awning: AMBER },
};

/** The painted boards, all in one picture. */
class Boards {
  private readonly canvas = document.createElement('canvas');
  private readonly parts: { x: number; y: number; z: number; heading: number; w: number; h: number; cell: number }[] = [];
  private readonly texts: { lines: string[]; ink: string; ground: string }[] = [];
  static readonly W = 512;
  static readonly H = 160;

  add(lines: string[], x: number, y: number, z: number, heading: number, w: number, ink = '#f2efe6', ground = '#23484a'): void {
    const key = lines.join('|') + ground;
    let cell = this.texts.findIndex((t) => t.lines.join('|') + t.ground === key);
    if (cell < 0) cell = this.texts.push({ lines, ink, ground }) - 1;
    this.parts.push({ x, y, z, heading, w, h: (w * Boards.H) / Boards.W, cell });
  }

  async mesh(): Promise<THREE.Mesh> {
    await document.fonts.load('700 60px "Barlow Condensed"');
    const { canvas, texts, parts } = this, { W, H } = Boards, columns = 4, rows = Math.ceil(texts.length / columns), c = canvas.getContext('2d')!;
    canvas.width = W * columns;
    canvas.height = H * rows;
    texts.forEach(({ lines, ink, ground }, k) => {
      const x = (k % columns) * W, y = Math.floor(k / columns) * H;
      c.fillStyle = ground;
      c.fillRect(x, y, W, H);
      c.fillStyle = c.strokeStyle = ink;
      if (lines[0] === '>>>') {
        c.save();
        if (lines[1] === 'left') { c.translate(2 * x + W, 0); c.scale(-1, 1); }
        for (let i = 0; i < 4; i++) { c.beginPath(); const u = x + 20 + i * 124; c.moveTo(u, y + 10); c.lineTo(u + 50, y + 10); c.lineTo(u + 110, y + H / 2); c.lineTo(u + 50, y + H - 10); c.lineTo(u, y + H - 10); c.lineTo(u + 60, y + H / 2); c.fill(); }
        c.restore();
      } else {
        c.lineWidth = 5;
        c.strokeRect(x + 9, y + 9, W - 18, H - 18);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        lines.forEach((line, i) => {
          let size = lines.length > 1 ? 60 : 92;
          do c.font = `700 ${size}px "Barlow Condensed", sans-serif`; while (c.measureText(line).width > W - 50 && (size -= 3) > 20);
          c.fillText(line, x + W / 2, y + H / 2 + 4 + (i - (lines.length - 1) / 2) * 62);
        });
      }
      // Weathered: scratches and faded corners.
      c.globalAlpha = 0.16;
      c.fillStyle = '#d9b48a';
      for (let i = 0; i < 70; i++) { const u = Math.abs(Math.sin(i * 78.2 + k)) * W, v = Math.abs(Math.sin(i * 39.4 + k * 3)) * H; c.fillRect(x + u, y + v, 2 + 26 * Math.abs(Math.sin(i)), 2); }
      c.globalAlpha = 1;
    });
    const map = new THREE.CanvasTexture(canvas), material = new THREE.MeshLambertMaterial({ map }), geometry = new THREE.BufferGeometry(), position: number[] = [], uv: number[] = [], normal: number[] = [];
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    material.onBeforeCompile = linkSky;
    for (const { x, y, z, heading, w, h, cell } of parts) for (const side of [1, -1]) {
      // Seen from in front of `heading`, right side up on both faces.
      const nx = Math.sin(heading) * side, nz = Math.cos(heading) * side, rx = nz, rz = -nx, u0 = (cell % columns) / columns, v0 = 1 - (Math.floor(cell / columns) + 1) / rows;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        position.push(x + rx * (a - 0.5) * w + nx * 0.07, y + b * h, z + rz * (a - 0.5) * w + nz * 0.07);
        normal.push(nx, 0, nz);
        uv.push(u0 + (a * 0.998 + 0.001) / columns, v0 + (b * 0.998 + 0.001) / rows);
      }
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return new THREE.Mesh(geometry, material);
  }
}

export interface Hoop { x: number; z: number; heading: number; rest: number }
const HOOP = { half: 6.3, top: 6.4, rest: 12 }; // m, m, s before it gives again

/** Everything that stands on the land of the driving lab, and what the arches do. */
export class Scenery implements Part {
  readonly hoops: Hoop[] = [];
  onHoop: (() => void) | null = null;
  private readonly boards = new Boards();
  private glow!: THREE.InstancedMesh;
  private rotor: THREE.Object3D | null = null;
  private readonly before = new THREE.Vector3(NaN);
  private readonly at = new THREE.Vector3();
  private readonly tone = new THREE.Color();

  private constructor(private readonly stage: Stage) {}

  static async build(stage: Stage): Promise<Scenery> {
    const self = new Scenery(stage);
    self.roads();
    self.crossings();
    self.bridge();
    self.poles();
    for (const id of Object.keys(STOPS) as StopId[]) self.stop(id);
    self.landmarks();
    self.signs();
    self.ramps();
    self.arches();
    self.greatArch();
    stage.scene.add(await self.boards.mesh());
    return self;
  }

  private solid(w: number, h: number, d: number, x: number, y: number, z: number, heading = 0): void {
    this.stage.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y + h / 2, z).setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }));
  }
  private post(r: number, h: number, x: number, y: number, z: number): void { this.stage.world.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z)); }

  private roads(): void {
    const material = new THREE.MeshLambertMaterial({ map: asphalt(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), HALF = 4.7;
    material.onBeforeCompile = linkSky;
    let rank = 0;
    for (const line of Object.values(ROADS)) {
      const lift = 0.05 + 0.012 * rank++; // where two of them meet, one is on top
      for (let first = 0; first + 1 < line.length; first += 44) {
        const part = line.slice(first, first + 45), position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
        part.forEach((p, i) => {
          const a = line[Math.max(0, first + i - 1)], b = line[Math.min(line.length - 1, first + i + 1)], long = Math.hypot(b.x - a.x, b.z - a.z), nx = (b.z - a.z) / long, nz = -(b.x - a.x) / long, up = -(b.y - a.y) / long;
          for (const side of [-1, 0, 1]) { position.push(p.x + nx * HALF * side, p.y + lift + (side ? 0 : 0.03), p.z + nz * HALF * side); normal.push((b.x - a.x) / long * up, 1, (b.z - a.z) / long * up); uv.push((side + 1) / 2, p.s / 18); }
          if (i) { const k = i * 3; for (const c of [0, 1]) index.push(k - 3 + c, k + c, k - 2 + c, k - 2 + c, k + c, k + 1 + c); }
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        // Upward faces, whichever way the road turns.
        geometry.setIndex(index);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;
        this.stage.scene.add(mesh);
      }
    }
  }

  /** Where several roads meet: one slab, instead of their edges over each other. */
  private crossings(): void {
    const material = new THREE.MeshLambertMaterial({ color: 0x4b4645, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), rim = new THREE.MeshLambertMaterial({ color: 0xc9b58f, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 });
    material.onBeforeCompile = rim.onBeforeCompile = linkSky;
    for (const [x, z, r] of [[0, 0, 17], [60, 1100, 10], [1480, 690, 10]]) {
      const y = height(x, z) + 0.13, slab = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), material);
      slab.position.set(x, y, z);
      slab.receiveShadow = true;
      this.stage.scene.add(slab);
      if (r < 15) continue;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 4.2, r - 3.9, 64).rotateX(-Math.PI / 2), rim);
      ring.position.set(x, y + 0.01, z);
      ring.receiveShadow = true;
      this.stage.scene.add(ring);
    }
  }

  private bridge(): void {
    const { x, from, to, y, half } = BRIDGE, pile = new Pile(), long = to - from, middle = (from + to) / 2, deck = y + 0.02;
    pile.box(half * 2, 0.7, long + 5, DARKWOOD, x, deck - 0.72, middle);
    for (const side of [-1, 1]) {
      pile.box(0.7, 1.3, long + 4, RUST, x + side * (half - 0.35), deck - 2, middle).box(0.22, 0.24, long + 3, CREAM, x + side * (half - 0.1), deck + 1.02, middle).box(0.16, 0.16, long + 3, CREAM, x + side * (half - 0.1), deck + 0.5, middle);
      for (let z = from; z <= to; z += 4.05) pile.box(0.26, 1.25, 0.26, RUST, x + side * (half - 0.1), deck, z);
      this.solid(0.3, 1.2, long + 3, x + side * (half - 0.1), deck, middle);
    }
    // Two steel arches spring from the walls and carry the deck.
    const spring = 34, reach = long * 0.36, arc = (t: number): [number, number] => [deck - 2 - spring * (2 * t - 1) ** 2, middle + (2 * t - 1) * reach];
    for (const side of [-1, 1]) {
      const u = x + side * (half - 1.2), foot = x + side * (half + 1.6), over = (t: number) => u + (foot - u) * (2 * t - 1) ** 2;
      for (let k = 0; k < 18; k++) { const [y0, z0] = arc(k / 18), [y1, z1] = arc((k + 1) / 18); pile.bar([over(k / 18), y0, z0], [over((k + 1) / 18), y1, z1], 1.15, RUST); }
      for (let k = 1; k < 18; k++) { const [y0, z0] = arc(k / 18); if (deck - 2 - y0 > 1) pile.bar([over(k / 18), y0, z0], [u, deck - 1.5, z0], 0.42, RUST); }
    }
    for (let k = 0; k <= 18; k += 2) { const [y0, z0] = arc(k / 18), wide = half - 1.2 + 2.8 * (k / 9 - 1) ** 2; pile.bar([x - wide, y0, z0], [x + wide, y0, z0], 0.4, RUST); }
    this.stage.scene.add(pile.mesh());
    this.solid(half * 2, 0.7, long + 6, x, deck - 0.7, middle);
    this.stage.ground.decks.push((px, pz, py) => (Math.abs(px - x) < half && pz > from - 3 && pz < to + 3 && py > y - 3 ? deck : undefined));
    for (const [z, heading] of [[from - 16, Math.PI], [to + 16, 0]] as const) this.board(['LE PONT'], x + 8, z, heading, 3.4);
  }

  private poles(): void {
    const pile = new Pile().tube(0.15, 0.1, 7.6, DARKWOOD, 0, -0.4, 0, 7).box(2.1, 0.14, 0.14, DARKWOOD, 0, 6.6, 0);
    for (const x of [-0.95, 0, 0.95]) pile.tube(0.05, 0.07, 0.2, 0x7fc1b5, x, 6.74, 0, 6);
    const places: THREE.Matrix4[] = [], wires: number[] = [], cables = [-0.95, 0.95];
    for (const id of ['north', 'east', 'west', 'hills', 'salt'] as const) {
      const line = ROADS[id];
      let last: { x: number; y: number; z: number; rx: number; rz: number } | null = null, wanted = 34;
      for (const [i, p] of line.entries()) {
        if (p.s < wanted || !i || i === line.length - 1) continue;
        wanted = p.s + 46;
        const a = line[i - 1], b = line[i + 1], long = Math.hypot(b.x - a.x, b.z - a.z), rx = (b.z - a.z) / long, rz = -(b.x - a.x) / long, x = p.x + rx * 9.2, z = p.z + rz * 9.2;
        if (offRoad(x, z) < 7.5 || offTrack(x, z) < 6 || Object.values(STOPS).some((s) => Math.hypot(s.x - x, s.z - z) < 24)) { last = null; continue; }
        const y = height(x, z), here = { x, y, z, rx, rz };
        places.push(new THREE.Matrix4().makeRotationY(Math.atan2(-rz, rx)).setPosition(x, y, z));
        this.post(0.16, 7, x, y, z);
        if (last && Math.hypot(last.x - x, last.z - z) < 75) for (const c of cables) for (let k = 0; k < 6; k++) for (const t of [k / 6, (k + 1) / 6]) {
          wires.push(last.x + last.rx * c + (x + rx * c - last.x - last.rx * c) * t, last.y + 6.9 + (y - last.y) * t - 3.6 * t * (1 - t), last.z + last.rz * c + (z + rz * c - last.z - last.rz * c) * t);
        }
        last = here;
      }
    }
    const poles = new THREE.InstancedMesh(pile.geometry(), paint, places.length);
    places.forEach((m, i) => poles.setMatrixAt(i, m));
    poles.castShadow = true;
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: 0x2a2622, transparent: true, opacity: 0.55 }));
    this.stage.scene.add(poles, lines);
  }

  /** On two posts beside the way, read by who comes from where `heading` looks. */
  private board(lines: string[], x: number, z: number, heading: number, w: number, ink?: string, ground?: string): void {
    const y = height(x, z), tall = 1.5, pile = new Pile().stand(x, y, z, heading), h = w * 160 / 512;
    for (const side of [-1, 1]) pile.box(0.14, tall + h + 0.15, 0.14, DARKWOOD, side * w * 0.36, -0.3);
    pile.box(w, h, 0.09, WOOD, 0, tall);
    this.stage.scene.add(pile.mesh());
    this.boards.add(lines, x, y + tall, z, heading, w, ink, ground);
    this.solid(w * 0.8, 1.6, 0.2, x, y, z, heading);
  }

  /** A house beside the stop, its sign, its awning and what lies around. */
  private stop(id: StopId): void {
    const { x, z, name } = STOPS[id], { wall, roof, awning } = LOOK[id], big = id === 'depot', w = big ? 15 : 6.4, d = big ? 10 : 4.8, h = big ? 5.2 : 3.1;
    // Where neither road nor track goes, turned to who delivers.
    let best = 0, room = -Infinity;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, reach = 12 + d / 2, px = x + Math.sin(a) * reach, pz = z + Math.cos(a) * reach, free = Math.min(offRoad(px, pz), offTrack(px, pz), 16) - 2 * Math.abs(height(px, pz) - height(x, z));
      if (free > room) [best, room] = [a, free];
    }
    const reach = 12 + d / 2, hx = x + Math.sin(best) * reach, hz = z + Math.cos(best) * reach, y = Math.min(height(hx, hz), height(x, z)) + 0.15, facing = best + Math.PI, pile = new Pile().stand(hx, y, hz, facing);
    pile.box(w + 0.8, 1.6, d + 0.8, 0x9a8069, 0, -1.3).box(w, h, d, wall, 0, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pile.box(0.32, h + 0.1, 0.32, DARKWOOD, sx * w / 2, 0.3, sz * d / 2);
    // A roof of corrugated iron, in one slope, wide eaves.
    const tilt = 0.17;
    for (let k = 0; k < Math.round(w / 0.7) + 2; k++) pile.box(0.62, 0.12, d + 2.4, k % 2 ? roof : new THREE.Color(roof).multiplyScalar(0.84).getHex(), -w / 2 - 0.35 + k * 0.7, h + 0.62, 0, 0, -tilt);
    pile.box(1.15, 2.2, 0.12, DARKWOOD, -w * 0.24, 0.3, d / 2 + 0.03).box(1.5, 1.05, 0.1, 0x2f4348, w * 0.2, 1.35, d / 2 + 0.03).box(1.75, 0.12, 0.3, CREAM, w * 0.2, 1.23, d / 2 + 0.1).box(1.75, 0.12, 0.2, CREAM, w * 0.2, 2.42, d / 2 + 0.05);
    const strips = 8, wide = big ? 5 : 2.9;
    for (let k = 0; k < strips; k++) pile.box(wide / strips, 0.07, 1.7, k % 2 ? CREAM : awning, w * 0.2 + (k - (strips - 1) / 2) * wide / strips, 2.62, d / 2 + 0.78, 0, 0.36);
    for (const side of [-1, 1]) pile.bar([w * 0.2 + side * wide / 2, 0, d / 2 + 1.45], [w * 0.2 + side * wide / 2, 2.4, d / 2 + 1.45], 0.09, IRON);
    // Crates, a barrel, a letter box as high as a man.
    for (const [cx, cy, cz, s] of [[-w / 2 - 1, 0, d / 2 - 0.6, 0.9], [-w / 2 - 1.1, 0.9, d / 2 - 0.5, 0.62], [-w / 2 - 1.2, 0, d / 2 - 1.7, 0.75]]) pile.box(s, s, s, 0xb98a56, cx, cy, cz, cx);
    pile.tube(0.36, 0.36, 1, TEAL, w / 2 + 0.8, 0, d / 2 - 0.4, 12).tube(0.38, 0.38, 0.07, IRON, w / 2 + 0.8, 0.45, d / 2 - 0.4, 12);
    pile.box(0.16, 1.1, 0.16, DARKWOOD, -w / 2 - 0.4, 0, d / 2 + 2.6).box(0.7, 0.62, 0.95, RED, -w / 2 - 0.4, 1.05, d / 2 + 2.6).box(0.06, 0.55, 0.2, CREAM, -w / 2 - 0.02, 1.4, d / 2 + 2.4);
    // The pennant one looks for from afar.
    pile.tube(0.1, 0.06, h + 7, CREAM, w / 2 - 0.4, 0.3, -d / 2 + 0.4, 8);
    pile.add(new THREE.ConeGeometry(0.62, 2.6, 4, 1).rotateZ(-Math.PI / 2).scale(1, 1, 0.08), awning === WHITE ? RED : awning, w / 2 + 1, h + 6.5, -d / 2 + 0.4);
    this.stage.scene.add(pile.mesh());
    this.solid(w, h + 1, d, hx, y, hz, facing);
    const sign = big ? 6.6 : 4.2, sx = Math.sin(facing), sz = Math.cos(facing);
    this.boards.add([name.toUpperCase()], hx + sx * (d / 2 + 1.05), y + h + 1.1, hz + sz * (d / 2 + 1.05), facing, sign);
    const back = new Pile().stand(hx + sx * (d / 2 + 1.05), y + h + 1.1, hz + sz * (d / 2 + 1.05), facing).box(sign + 0.2, sign * 160 / 512 + 0.2, 0.1, DARKWOOD, 0, -0.1);
    this.stage.scene.add(back.mesh());
  }

  private landmarks(): void {
    const pile = new Pile(), { scene } = this.stage, near = (id: StopId, dx: number, dz: number) => { const { x, z } = STOPS[id], px = x + dx, pz = z + dz; return { x: px, y: height(px, pz), z: pz }; };
    // Depot: a water tower on four legs.
    {
      const { x, y, z } = near('depot', 34, 30);
      pile.stand(x, y, z, 0.4);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { pile.bar([sx * 4.2, -0.5, sz * 4.2], [sx * 2.8, 16, sz * 2.8], 0.5, DARKWOOD); }
      this.solid(8.8, 8, 8.8, x, y, z); // whole: a small car gets caught between legs
      for (const h of [5, 10.5]) { const w = 4.2 - 1.4 * h / 16; for (const s of [-1, 1]) pile.bar([-w, h, s * w], [w, h, s * w], 0.26, DARKWOOD).bar([s * w, h, -w], [s * w, h, w], 0.26, DARKWOOD).bar([-w, h, s * w], [w * 0.86, h + 5, s * w * 0.9], 0.16, IRON); }
      pile.tube(4.6, 4.4, 7.5, 0xc7a071, 0, 16, 0, 18).tube(5.1, 0.2, 2.8, 0x7d3b2a, 0, 23.5, 0, 18);
      for (const h of [17, 19.6, 22.2]) pile.tube(4.66, 4.66, 0.22, IRON, 0, h, 0, 18);
    }
    // The lookout: a ladder tower over the plateau.
    {
      const { x, y, z } = near('lookout', -26, 22);
      pile.stand(x, y, z, 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { pile.bar([sx * 3.4, -0.5, sz * 3.4], [sx * 1.9, 24, sz * 1.9], 0.42, RUST); }
      this.solid(7.2, 8, 7.2, x, y, z); // whole: a small car gets caught between legs
      for (let h = 0; h < 24; h += 6) { const w = 3.4 - h / 16, v = 3.4 - (h + 6) / 16; for (const s of [-1, 1]) pile.bar([-w, h, s * w], [v, h + 6, s * v], 0.18, RUST).bar([w, h, s * w], [-v, h + 6, s * v], 0.18, RUST).bar([s * w, h, -w], [s * v, h + 6, v], 0.18, RUST).bar([s * w, h, w], [s * v, h + 6, -v], 0.18, RUST); }
      pile.box(6.4, 0.3, 6.4, DARKWOOD, 0, 24).box(4, 3, 4, 0xc9d2bd, 0, 24.3).tube(4, 0.2, 2.2, 0x3f6f68, 0, 27.3, 0, 4);
    }
    // The farm: two silos.
    for (const [dx, dz, r, h] of [[26, 24, 4, 17], [35, 20, 3.2, 13]]) {
      const { x, y, z } = near('farm', dx, dz);
      pile.stand(x, y, z).tube(r, r, h, 0xd8d2c0, 0, -1, 0, 20).add(new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), TEAL, 0, h - 1, 0).box(r * 1.3, h * 0.22, 0.2, RED, 0, h * 0.5, r);
      for (let k = 2; k < h - 1; k += 2.4) pile.tube(r + 0.06, r + 0.06, 0.14, 0xb5ae9b, 0, k, 0, 20);
      this.post(r, h, x, y, z);
    }
    // The mill: a wind pump, whose wheel turns.
    {
      const { x, y, z } = near('mill', 26, -34);
      pile.stand(x, y, z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { pile.bar([sx * 3, -0.5, sz * 3], [sx * 0.5, 22, sz * 0.5], 0.34, WHITE); }
      this.solid(6.2, 8, 6.2, x, y, z); // whole: a small car gets caught between legs
      for (let h = 0; h < 20; h += 5) { const w = 3 - h * 0.114, v = 3 - (h + 5) * 0.114; for (const s of [-1, 1]) pile.bar([-w, h, s * w], [v, h + 5, s * v], 0.13, IRON).bar([s * w, h, w], [s * v, h + 5, -v], 0.13, IRON); }
      pile.tube(4, 4, 2.2, 0xa9a294, 7, -0.4, 0, 20).tube(3.7, 3.7, 0.1, 0x3d7f86, 7, 1.75, 0, 20);
      this.post(4, 2, x + 7, y, z);
      const wheel = new Pile();
      for (let k = 0; k < 16; k++) wheel.add(new THREE.BoxGeometry(1.25, 3.9, 0.07).rotateY(0.5).translate(0, 3.6, 0), k % 4 ? WHITE : RED, 0, 0, 0, 0, 0, (k / 16) * Math.PI * 2);
      wheel.add(new THREE.TorusGeometry(3.7, 0.09, 5, 40), IRON).add(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 10).rotateX(Math.PI / 2), IRON);
      const vane = new Pile().bar([0, 0, 0], [0, 0, -5.5], 0.16, IRON).box(0.08, 2.4, 2.8, RED, 0, -1.2, -5.6), head = new THREE.Group();
      this.rotor = wheel.mesh();
      this.rotor.position.z = 1.1;
      head.add(this.rotor, vane.mesh());
      head.position.set(x, y + 23, z);
      head.rotation.y = 0.7;
      scene.add(head);
    }
    // The mast: seventy metres of red and white over the salt.
    {
      const { x, y, z } = near('mast', 26, -26), H = 72;
      pile.stand(x, y, z);
      for (let k = 0; k < 9; k++) for (const [sx, sz] of [[-0.8, -0.5], [0.8, -0.5], [0, 0.9]]) pile.tube(0.16, 0.16, 8, k % 2 ? WHITE : RED, sx, k * 8, sz, 6);
      for (let h = 0; h < H; h += 2) pile.bar([-0.8, h, -0.5], [0.8, h + 2, -0.5], 0.1, (h / 8 | 0) % 2 ? WHITE : RED).bar([0.8, h, -0.5], [0, h + 2, 0.9], 0.1, (h / 8 | 0) % 2 ? WHITE : RED).bar([0, h, 0.9], [-0.8, h + 2, -0.5], 0.1, (h / 8 | 0) % 2 ? WHITE : RED);
      for (let k = 0; k < 3; k++) for (const h of [34, 64]) { const a = k * 2.094 + 0.5; pile.bar([0, h, 0], [Math.sin(a) * h * 0.42, 0, Math.cos(a) * h * 0.42], 0.06, IRON); }
      this.post(1.1, 20, x, y, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3b22, fog: false }));
      lamp.position.set(x, y + H + 0.6, z);
      scene.add(lamp);
    }
    // The saltworks: heaps in rows.
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const { x, y, z } = near('saltworks', -30 - 13 * i, 34 + 15 * j), r = 4 + 1.4 * Math.sin(i * 5 + j); pile.stand(x, y, z, i).add(new THREE.ConeGeometry(r, r * 0.85, 9).translate(0, r * 0.4, 0), WHITE); this.post(r * 0.7, 2, x, y, z); }
    // The pier, and the boat the lake left there.
    {
      const { x, y, z } = near('pier', -24, 14);
      pile.stand(x, y, z, 1.2);
      for (let k = 0; k < 16; k++) { pile.box(3.4, 0.16, 1.5, k % 3 ? WOOD : 0x9c7d5b, 0, 2.2, k * 1.62); if (k % 3 === 0) for (const s of [-1, 1]) pile.tube(0.17, 0.17, 3.8, DARKWOOD, s * 1.6, -0.6, k * 1.62, 7); }
      this.solid(3.4, 2.4, 26, x + Math.sin(1.2) * 12, y, z + Math.cos(1.2) * 12, 1.2);
      const bx = x + 2, bz = z + 26, hull = new THREE.BufferGeometry(), ring: number[] = [], sides = 9;
      for (let k = 0; k <= sides; k++) { const t = k / sides, wide = 2.5 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.92)) ** 0.7, along = (t - 0.42) * 13, rise = 2.3 + 1.6 * (2 * t - 0.75) ** 2; ring.push(-wide, rise, along, wide, rise, along, 0, 0.25 + 1.1 * t ** 5, along * 0.93); }
      const index: number[] = [];
      for (let k = 0; k < sides; k++) { const a = k * 3, b = a + 3; index.push(a, a + 2, b, b, a + 2, b + 2, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2, a, b, a + 1, b, b + 1, a + 1); }
      index.push(0, 1, 2);
      hull.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3)).setIndex(index);
      const flat = hull.toNonIndexed();
      flat.computeVertexNormals();
      pile.stand(bx, height(bx, bz) - 0.35, bz, 2.3).add(flat, 0x3c7f93, 0, 0, 0, 0, 0, 0.26);
      pile.box(2.5, 2, 2.8, WHITE, -0.75, 2.4, -1.4, 0, 0, 0.26).box(2.9, 0.18, 3.2, RED, -1.25, 4.3, -1.4, 0, 0, 0.26).tube(0.11, 0.08, 7, WOOD, -0.6, 2.6, 1.6, 7, 0, 0.26);
      this.solid(4.4, 3.4, 12, bx, height(bx, bz), bz, 2.3);
    }
    // The camp: tents around a fire.
    for (let k = 0; k < 5; k++) {
      const a = 2.2 + k * 0.62, { x, y, z } = near('camp', Math.sin(a) * 34, Math.cos(a) * 34 - 6), r = 3.4 + 0.5 * Math.sin(k * 9);
      pile.stand(x, y, z, k).tube(r, 0.25, 4.6, [0xd8a066, 0xc9563a, 0xe2d3ae, 0x4f8f86, 0xd9913f][k], 0, -0.2, 0, 7).tube(r * 1.01, r * 0.8, 0.7, CREAM, 0, 0.2, 0, 7).box(1, 1.9, 0.12, DARKWOOD, 0, 0, r * 0.83, 0, -0.55);
      for (let p = 0; p < 4; p++) pile.bar([0, 4, 0], [Math.sin(p * 1.6) * 0.8, 5.6, Math.cos(p * 1.6) * 0.8], 0.09, DARKWOOD);
      this.post(r * 0.7, 3, x, y, z);
    }
    // The well, at the bottom of the canyon.
    {
      const { x, y, z } = near('well', 6, STOPS.well.z > 0 ? -13 : 13);
      pile.stand(x, y, z).tube(1.7, 1.6, 1.3, 0xb98a68, 0, -0.2, 0, 14).tube(1.35, 1.35, 0.06, 0x2d6f78, 0, 1.08, 0, 14);
      for (const s of [-1, 1]) pile.box(0.2, 3.4, 0.2, DARKWOOD, s * 1.6, 0);
      pile.bar([-1.7, 2.7, 0], [1.7, 2.7, 0], 0.2, WOOD).box(4.2, 0.12, 1.7, TEAL, 0, 3.4, 0.65, 0, 0.6).box(4.2, 0.12, 1.7, TEAL, 0, 3.4, -0.65, 0, -0.6);
      this.post(1.7, 2, x, y, z);
    }
    scene.add(pile.mesh());

    // Giants among the cacti, one beside the hut and one for the halt.
    const giant = (cactusModels().find((o) => o.name === 'saguaro_c_near') as THREE.Mesh).geometry;
    for (const [id, dx, dz, size] of [['hut', -30, -26, 11], ['halt', -28, 30, 9]] as const) {
      const { x, y, z } = near(id, dx, dz), mesh = new THREE.Mesh(giant, paint);
      mesh.position.set(x, y - 0.5, z);
      mesh.scale.setScalar(size);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      this.post(0.13 * size, 20, x, y, z);
    }
    this.hoodoos();
  }

  /** Stone needles with a hat, on both sides of the mouths of the canyon and along the way up. */
  private hoodoos(): void {
    const places = [[1840, 1440, 1], [1905, 1250, 0.7], [1800, 1660, 0.8], [-1800, 1500, 1.1], [-1850, 1260, 0.75], [-1700, 1560, 0.6], [-110, 690, 0.8], [40, 700, 0.55], [1010, 640, 0.9], [1540, 860, 1], [1620, 800, 0.6], [560, 1080, 0.6], [-620, 1180, 0.7], [-300, 1800, 0.9], [2680, 480, 1.1], [2760, 380, 0.7]] as const;
    const pillar = new THREE.CylinderGeometry(1, 1, 1, 11, 16).toNonIndexed(), p = pillar.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, r = (2.9 - 1.5 * y + 0.5 * Math.sin(y * 21) + 0.35 * Math.sin(y * 47)) * (0.85 + 0.35 * valueNoise3(p.getX(i) * 1.4 + 9, y * 5, p.getZ(i) * 1.4 + 9, 3)); p.setXYZ(i, p.getX(i) * r, y * 21 - 1, p.getZ(i) * r); }
    const hat = rock(4, 0.62, 2).scale(3.6, 3.6, 3.6).translate(0.4, 21, 0), spire = new Pile().add(stone(pillar, 0.5), RED).add(hat, RED).geometry();
    const many = new THREE.InstancedMesh(spire, paint, places.length), matrix = new THREE.Matrix4();
    places.forEach(([x, z, size], i) => { const y = height(x, z); many.setMatrixAt(i, matrix.makeRotationY(i * 2.3).scale(new THREE.Vector3(size, size, size)).setPosition(x, y, z)); this.post(2.6 * size, 20 * size, x, y, z); });
    many.castShadow = many.receiveShadow = true;
    this.stage.scene.add(many);
  }

  /** `s`: m along the way, seen by who follows it; on the right. */
  private beside(id: string, s: number, lines: string[], w = 4.4, backward = false, ink?: string, ground?: string): void {
    const line = ROADS[id] ?? TRACKS[id], i = Math.max(1, line.findIndex((p) => p.s >= s)), a = line[i - 1], b = line[i], way = Math.atan2(b.x - a.x, b.z - a.z) + (backward ? Math.PI : 0), off = ROADS[id] ? 9.5 : 8;
    this.board(lines, b.x - Math.cos(way) * off, b.z + Math.sin(way) * off, way + Math.PI, w, ink, ground);
  }

  private signs(): void {
    const long = (id: string) => ROADS[id].at(-1)!.s, fork = ROADS.north.reduce((best, p) => (Math.hypot(p.x - 60, p.z - 1100) < Math.hypot(best.x - 60, best.z - 1100) ? p : best)).s;
    this.beside('north', fork - 70, ['LE PONT ▶', '◀ LA VIGIE']);
    this.beside('leap', 60, ['LE SAUT', '180 KM/H'], 4.4, false, '#f2efe6', '#a63a28');
    this.beside('leap', TRACKS.leap.at(-1)!.s - 60, ['LA FERME DU HAUT']);
    this.beside('east', long('east') - 60, ['LA CABANE 1,2 KM', 'LE CANYON 2,4 KM'], 4.4, true);
    this.beside('east', 1390, ['LE CANYON ▶']);
    this.beside('canyon', 60, ['LE PUITS 2,1 KM']);
    this.beside('salt', 60, ['LA SALINE 1 KM']);
    this.beside('crests', 90, ['PAR LES CRÊTES', 'LE MOULIN 1,4 KM'], 4.4, false, '#f2efe6', '#a63a28');
    this.beside('brine', 120, ['PAR LA SAUMURE', 'LE MÂT 1,6 KM'], 4.4, false, '#f2efe6', '#a63a28');
    this.beside('rush', 60, ['LA GRANDE ARCHE', '666 KM/H'], 4.4, false, '#f2efe6', '#a63a28');
    this.beside('hills', 60, ['LE DÉPÔT 2,7 KM']);
    // Bends of the winding road and of the causeway: the arrows are on the outside.
    for (const id of ['hills', 'dunes', 'salt', 'north']) for (let i = 6, quiet = 0; i + 6 < ROADS[id].length; i++) {
      const line = ROADS[id], a = line[i - 6], b = line[i], c = line[i + 6], one = Math.atan2(b.x - a.x, b.z - a.z), two = Math.atan2(c.x - b.x, c.z - b.z), bend = Math.atan2(Math.sin(two - one), Math.cos(two - one));
      if (Math.abs(bend) < 0.5 || b.s < quiet) continue;
      quiet = b.s + 90;
      const side = Math.sign(bend), way = (one + two) / 2, x = b.x - Math.cos(way) * 9.5 * side, z = b.z + Math.sin(way) * 9.5 * side;
      if (offRoad(x, z) < 8 || offTrack(x, z) < 6) continue;
      // (Drawn pointing right: turned over for a bend to the left.)
      this.board(side > 0 ? ['>>>', 'left'] : ['>>>'], x, z, way + Math.PI + side * 0.35, 3.4, '#f2efe6', '#a63a28');
    }
  }

  private ramps(): void {
    for (const { x, z, heading, half } of KICKERS) for (const side of [-1, 1]) {
      const px = x + Math.cos(heading) * side * (half + 2.6) - Math.sin(heading) * 4, pz = z - Math.sin(heading) * side * (half + 2.6) - Math.cos(heading) * 4, y = height(px, pz), pile = new Pile().stand(px, y, pz, heading);
      pile.tube(0.09, 0.07, 4.6, CREAM, 0, -0.3, 0, 7).box(0.05, 1, 1.7, AMBER, 0, 3.2, -0.9);
      this.stage.scene.add(pile.mesh());
    }
    // The gap itself: a line of posts along the edge, where one must not go.
    const pile = new Pile();
    for (let k = -6; k <= 6; k++) if (Math.abs(k) > 1) { const x = LEAP.x + k * 7, z = LEAP.lip - 13 - Math.abs(k), y = height(x, z); pile.stand(x, y, z).box(0.22, 1.3, 0.22, k % 2 ? RED : WHITE, 0, -0.2); }
    this.stage.scene.add(pile.mesh());
  }

  private arches(): void {
    const on = (id: string, x: number, z: number) => {
      const line = ROADS[id] ?? TRACKS[id];
      let best = 1;
      line.forEach((p, i) => { if (i && Math.hypot(p.x - x, p.z - z) < Math.hypot(line[best].x - x, line[best].z - z)) best = i; });
      const a = line[best - 1], b = line[best];
      this.hoops.push({ x: b.x, z: b.z, heading: Math.atan2(b.x - a.x, b.z - a.z), rest: 0 });
    };
    for (const [id, x, z] of [
      ['north', -60, 590], ['leap', 585, 1290], ['bridge', -250, 1700], ['east', 1680, 930], ['canyon', 1180, 0], ['canyon', 420, 0], ['canyon', -760, 0], ['canyon', -1380, 0],
      ['east', 820, 240], ['dunes', 2360, 540], ['crests', 1610, 48], ['crests', 1990, -240], ['dunes', 2520, -1000], ['slip', 1620, -1150], ['hills', 700, -600], ['scrub', 900, -650],
      ['salt', -620, 50], ['salt', -1500, -700], ['brine', -1700, -240], ['flats', -2800, -190], ['salt', -3200, -400],
    ] as const) {
      const line = ROADS[id] ?? TRACKS[id];
      on(id, x, id === 'canyon' ? line.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best)).z : z);
    }
    const { half, top } = HOOP, frame = new Pile(), lamp = new Pile();
    for (const s of [-1, 1]) frame.box(0.75, top - 1.4, 0.75, RUST, s * half, -0.6).box(1.3, 0.9, 1.3, 0x9a8069, s * half, -0.6).bar([s * half, top - 2, 0], [s * (half - 2.2), top, 0], 0.62, RUST);
    frame.box((half - 2) * 2, 0.62, 0.62, RUST, 0, top - 0.3).box(4.4, 1.1, 0.3, 0x2b3034, 0, top + 0.35);
    // The strip of light, on both faces, and a bolt on the crest.
    for (const z of [-0.4, 0.4]) { for (const s of [-1, 1]) lamp.box(0.26, top - 2.5, 0.1, WHITE, s * half, 0.4, z).bar([s * half, top - 2, z], [s * (half - 2.2), top, z], 0.22, WHITE); lamp.box((half - 2) * 2, 0.22, 0.1, WHITE, 0, top - 0.1, z); }
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) lamp.box(0.7, 0.24, 0.08, WHITE, k * 1.15 - 0.17, top + 0.62, s * 0.2, 0, 0, s * 0.7).box(0.7, 0.24, 0.08, WHITE, k * 1.15 - 0.17, top + 1.02, s * 0.2, 0, 0, -s * 0.7);
    const { length } = this.hoops, frames = new THREE.InstancedMesh(frame.geometry(), paint, length), matrix = new THREE.Matrix4();
    this.glow = new THREE.InstancedMesh(lamp.geometry(), new THREE.MeshBasicMaterial({ color: 0xffffff }), length);
    this.hoops.forEach(({ x, z, heading }, i) => {
      const y = height(x, z);
      matrix.makeRotationY(heading).setPosition(x, y, z);
      frames.setMatrixAt(i, matrix);
      this.glow.setMatrixAt(i, matrix);
      this.glow.setColorAt(i, LIT);
      for (const s of [-1, 1]) this.solid(0.9, 5, 0.9, x + Math.cos(heading) * half * s, y, z - Math.sin(heading) * half * s, heading);
    });
    frames.castShadow = frames.receiveShadow = true;
    this.stage.scene.add(frames, this.glow);
  }

  /** The natural arch over the salt, as those of the desert: whoever goes under it leaves at 666 km/h. */
  private greatArch(): void {
    const { x, z, heading } = GREAT_ARCH, R = 17, shape = new THREE.TorusGeometry(R, 3.6, 26, 110, Math.PI).toNonIndexed(), p = shape.attributes.position, v = new THREE.Vector3(), core = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const angle = Math.atan2(v.y, v.x), foot = 1 - Math.sin(angle);
      core.set(Math.cos(angle) * R, Math.sin(angle) * R, 0);
      const rough = 0.72 + 0.62 * valueNoise3(v.x * 0.24 + 20, v.y * 0.3, v.z * 0.24 + 20, 9) + 0.8 * foot * foot + 0.26 * valueNoise3(v.x * 0.8, v.y * 2.4, v.z * 0.8, 4) + 0.07 * Math.sin(v.y * 3.1);
      v.sub(core).multiplyScalar(rough).add(core.multiply(new THREE.Vector3(1 + 0.12 * foot, 1.12, 1)));
      p.setXYZ(i, v.x, v.y - 1.2, v.z);
    }
    const pile = new Pile().stand(x, LAKE_LEVEL, z, heading).add(stone(shape, 0.5), RED);
    for (const [dx, dz, r, h] of [[-21, 5, 4, 0.8], [-24, -3, 2.6, 1], [21, -5, 3.6, 0.9], [25, 3, 2.2, 0.8], [18, 7, 1.7, 0.7]]) pile.add(rock(Math.abs(dx), h, 2).scale(r, r, r), RED, dx, 0, dz);
    this.stage.scene.add(pile.mesh());
    for (const s of [-1, 1]) this.solid(9, 14, 8, x + Math.cos(heading) * 19.5 * s, LAKE_LEVEL, z - Math.sin(heading) * 19.5 * s, heading);
    const sin = Math.sin(heading), cos = Math.cos(heading), { ground } = this.stage;
    ground.throughArch = (...points: unknown[]) => {
      const [a, b] = points as [THREE.Vector3, THREE.Vector3], from = (a.x - x) * sin + (a.z - z) * cos, to = (b.x - x) * sin + (b.z - z) * cos;
      return from * to <= 0 && from !== to && Math.abs((b.x - x) * cos - (b.z - z) * sin) < GREAT_ARCH.half && b.y < LAKE_LEVEL + 17;
    };
  }

  /** All of them full again. */
  relight(): void { this.hoops.forEach((hoop, i) => { hoop.rest = 0; this.glow.setColorAt(i, LIT); }); this.glow.instanceColor!.needsUpdate = true; this.before.set(NaN, 0, 0); }

  after(dt: number): void {
    const { vehicle } = this.stage, { hoops, before, at } = this;
    at.copy(vehicle.chassis.translation() as THREE.Vector3);
    const moved = Math.hypot(at.x - before.x, at.z - before.z) < 12;
    for (let i = 0; i < hoops.length; i++) {
      const hoop = hoops[i];
      if (hoop.rest) { if (!(hoop.rest = Math.max(0, hoop.rest - dt))) this.shine(i, LIT); continue; }
      const dx = at.x - hoop.x, dz = at.z - hoop.z;
      if (!moved || Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
      const sin = Math.sin(hoop.heading), cos = Math.cos(hoop.heading), now = dx * sin + dz * cos, then = (before.x - hoop.x) * sin + (before.z - hoop.z) * cos;
      if (now * then > 0 || now === then || Math.abs(dx * cos - dz * sin) > HOOP.half) continue;
      hoop.rest = HOOP.rest;
      this.shine(i, SPENT);
      this.stage.sound.play('whoosh', null, 0.8, 1, 1.2);
      this.onHoop?.();
    }
    before.copy(at);
  }
  private shine(i: number, color: THREE.Color): void { this.glow.setColorAt(i, this.tone.copy(color)); this.glow.instanceColor!.needsUpdate = true; }

  update(dt: number): void { if (this.rotor) this.rotor.rotation.z -= dt * 1.7; }
}
const LIT = new THREE.Color(1.5, 0.82, 0.24), SPENT = new THREE.Color(0.13, 0.11, 0.1);

/** Old asphalt, 9 m wide and 18 m long, eaten by the sand on both sides. */
function asphalt(): THREE.Texture {
  const W = 256, H = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = W; canvas.height = H;
  const image = c.createImageData(W, H), { data } = image;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4, u = x / W, v = y / H, a = v * Math.PI * 2, X = Math.cos(a) * 1.6 + 5, Z = Math.sin(a) * 1.6 + 5; // round and round: the ends meet
    const broad = valueNoise3(X * 1.4, u * 5, Z * 1.4, 2), fine = valueNoise3(X * 34, u * 90, Z * 34, 3), edge = Math.min(u, 1 - u) + 0.05 * (valueNoise3(X * 9, u * 3, Z * 9, 4) - 0.75);
    const wheel = Math.exp(-(((Math.abs(u - 0.5) - 0.19) / 0.07) ** 2)), crack = Math.abs(valueNoise3(X * 4, u * 9, Z * 4, 6) - 0.5) < 0.012 ? 0.6 : 1, tone = (52 + 22 * broad + 18 * fine - 9 * wheel) * crack, sand = Math.max(0, 1 - Math.max(0, edge - 0.02) / 0.09) * (0.2 + 0.6 * broad);
    const line = (Math.abs(u - 0.5) < 0.011 && v % 0.5 < 0.27) || Math.abs(Math.abs(u - 0.5) - 0.405) < 0.007 ? (0.35 + 0.65 * broad) * (fine > 0.24 ? 0.9 : 0.35) : 0;
    const yellow = Math.abs(u - 0.5) < 0.05;
    const mix = (base: number, dust: number, mark: number) => { const s = base + (dust - base) * Math.min(1, sand); return s + (mark - s) * line; };
    data[k] = mix(tone * 1.04, 168, yellow ? 222 : 214); data[k + 1] = mix(tone, 110, yellow ? 168 : 206); data[k + 2] = mix(tone * 0.97, 82, yellow ? 78 : 190);
    data[k + 3] = edge < 0.04 ? 0 : 255;
  }
  c.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
