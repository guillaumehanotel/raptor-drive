import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vehicle } from '../vehicle';

/** What Pete has before him at the wheel of his truck, too fine for the painted model: two dials that work, a postcard, a gourd that nods. */
const BIG = { x: 0.37, y: 1.325, r: 0.068 }, SMALL = { x: 0.085, y: 1.322, r: 0.045 }, FACE = 0.458; // m, in the frame of the truck
const SWEEP = 2.3, FASTEST = 160; // rad on each side of straight up, km/h
/** The eye, a little behind the model's wheel: the dials show between its spokes. */
export const EYE = new THREE.Vector3(0.37, 1.56, -0.08);
const INK = '#3a2a22', CREAM = '#efe3c4', RED = '#b5402c';

function drawn(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
/** 512 px across. `marks`: how many long ones, `label`: what is written by each. */
const dialFace = (marks: number, label: (k: number) => string, word: string, danger: number) => drawn(512, 512, (c) => {
  c.fillStyle = CREAM; c.fillRect(0, 0, 512, 512);
  const shade = c.createRadialGradient(256, 256, 120, 256, 256, 256);
  shade.addColorStop(0, 'rgba(120,80,40,0)'); shade.addColorStop(1, 'rgba(120,80,40,0.45)');
  c.fillStyle = shade; c.fillRect(0, 0, 512, 512);
  c.translate(256, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = RED; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 214, -Math.PI / 2 + SWEEP * (2 * danger - 1), -Math.PI / 2 + SWEEP); c.stroke();
  c.strokeStyle = c.fillStyle = INK; c.font = 'bold 50px Georgia, serif';
  for (let k = 0; k <= (marks - 1) * 4; k++) {
    const a = SWEEP * (k / ((marks - 1) * 2) - 1), long = k % 4 === 0;
    c.save(); c.rotate(a); c.fillRect(long ? -5 : -2, -226, long ? 10 : 4, long ? 40 : 22); c.restore();
    if (long) c.fillText(label(k / 4), Math.sin(a) * 152, -Math.cos(a) * 152);
  }
  c.font = 'italic 38px Georgia, serif'; c.fillText(word, 0, 110);
});
/** The great collector of La Corolle, as printed for those who left. */
const postcard = () => drawn(384, 256, (c) => {
  c.fillStyle = '#f3ead2'; c.fillRect(0, 0, 384, 256);
  const sky = c.createLinearGradient(0, 16, 0, 190); sky.addColorStop(0, '#6fa9b5'); sky.addColorStop(1, '#f2c48d');
  c.fillStyle = sky; c.fillRect(16, 16, 352, 224);
  c.fillStyle = '#b9583a'; c.beginPath(); c.moveTo(16, 170); c.lineTo(60, 128); c.lineTo(130, 126); c.lineTo(160, 172); c.lineTo(250, 170); c.lineTo(290, 140); c.lineTo(350, 138); c.lineTo(368, 168); c.lineTo(368, 240); c.lineTo(16, 240); c.fill();
  c.strokeStyle = '#f6efe0'; c.lineCap = 'round';
  for (const [x, y, w] of [[0, 62, 20], [-62, 88, 11], [64, 84, 11], [-34, 56, 9], [36, 54, 9]]) { c.lineWidth = w; c.beginPath(); c.moveTo(196, 206); c.quadraticCurveTo(196, 130, 196 + x, y); c.stroke(); }
  c.fillStyle = '#3f8076'; for (const [x, y, r] of [[0, 56, 46], [-66, 84, 32], [68, 80, 32], [-36, 52, 26], [40, 48, 26]]) { c.beginPath(); c.ellipse(196 + x, y, r, r * 0.26, 0, 0, 7); c.fill(); }
  const roofs = ['#d9a45c', '#c96f4a', '#e6cf9f', '#4d8d86']; for (let k = 0; k < 26; k++) { c.fillStyle = roofs[(k * 7) % 4]; const h = 14 + ((k * 13) % 17); c.fillRect(18 + k * 13.4, 226 - h, 15, h + 14); }
  c.fillStyle = '#7a2f22'; c.font = 'italic bold 34px Georgia, serif'; c.fillText('La Corolle', 34, 54);
});

const BOARD = { half: 0.695, low: 1.23, high: 1.443, z: 0.464 }; // m
let seed = 7;
const chance = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Sheet metal that hands and sun have worn: marbled, scratched to the primer, rust where it was knocked. */
function worn(c: CanvasRenderingContext2D, w: number, h: number, paint: string, much: number): void {
  c.fillStyle = paint; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 90; k++) {
    const x = chance() * w, y = chance() * h, r = (0.1 + 0.5 * chance()) * h, soft = c.createRadialGradient(x, y, 0, x, y, r), tone = chance() < 0.5 ? '255,240,205' : '40,26,20';
    soft.addColorStop(0, `rgba(${tone},0.085)`); soft.addColorStop(1, `rgba(${tone},0)`);
    c.fillStyle = soft; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  c.lineCap = 'round';
  for (let k = 0; k < 46 * much; k++) { const x = chance() * w, y = chance() * h, long = 8 + 60 * chance(), a = (chance() - 0.5) * 0.7; c.strokeStyle = chance() < 0.6 ? 'rgba(255,244,215,0.32)' : 'rgba(60,34,24,0.35)'; c.lineWidth = 1 + chance(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke(); }
  for (let k = 0; k < 26 * much; k++) chip(c, chance() * w, chance() < 0.5 ? chance() * h * 0.07 : h * (0.93 + 0.07 * chance()), (4 + 9 * chance()) * Math.min(1, h / 300));
}
/** Paint gone: a pale lip, rust inside. */
function chip(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const round = (size: number, color: string) => { c.fillStyle = color; c.beginPath(); for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2, d = size * (0.7 + 0.5 * chance()); c.lineTo(x + Math.cos(a) * d * 1.7, y + Math.sin(a) * d); } c.fill(); };
  round(r * 1.18, '#e9dcbc'); round(r, '#7d3f26'); round(r * 0.55, '#4c2619');
}
/** Seen from the seat: a cream strip, a zigzag as on a poncho, and the glove box of someone who owns one glove. */
const boardFace = () => drawn(2048, 314, (c) => {
  worn(c, 2048, 314, '#4f8a94', 1.3);
  c.save(); c.beginPath(); c.rect(0, 206, 2048, 62); c.clip(); c.translate(0, 206); worn(c, 2048, 62, '#eadcb8', 0.5);
  c.strokeStyle = RED; c.lineWidth = 11; c.lineJoin = 'miter'; c.beginPath(); for (let x = -20, k = 0; x < 2090; x += 32, k++) c.lineTo(x, k % 2 ? 14 : 48); c.stroke(); c.restore();
  c.strokeStyle = 'rgba(40,24,18,0.5)'; c.lineWidth = 3; for (const y of [204, 270]) { c.beginPath(); c.moveTo(0, y); c.lineTo(2048, y); c.stroke(); }
  c.fillStyle = 'rgba(30,18,14,0.16)'; c.fillRect(1476, 34, 420, 158); c.strokeStyle = 'rgba(24,18,16,0.85)'; c.lineWidth = 6; c.beginPath(); c.roundRect(1470, 28, 420, 158, 20); c.stroke(); c.strokeStyle = 'rgba(255,240,205,0.4)'; c.lineWidth = 3; c.beginPath(); c.roundRect(1475, 33, 412, 150, 17); c.stroke();
  c.fillStyle = '#f2e6c8'; c.save(); c.translate(1680, 116); c.rotate(-0.03); c.fillRect(-84, -27, 168, 54); c.fillStyle = INK; c.font = 'italic bold 38px Georgia, serif'; c.textAlign = 'center'; c.fillText('un gant', 0, 12); c.restore();
  for (const x of [40, 520, 1000, 1420, 1940, 2008]) for (const y of [24, 290]) { c.fillStyle = 'rgba(20,12,10,0.5)'; c.beginPath(); c.arc(x + 2, y + 3, 9, 0, 7); c.fill(); c.fillStyle = '#c9a868'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
});

/** The model's posts, baked for whoever stands outside, fill a quarter of the windscreen and blur: from the seat, slim ones. */
class Posts {
  private readonly swaps: { mesh: THREE.Mesh; cut: THREE.Mesh }[] = [];
  readonly slim: THREE.Mesh;

  constructor(shell: THREE.Object3D) {
    shell.updateWorldMatrix(true, true);
    const home = shell.matrixWorld.clone().invert(), toShell = new THREE.Matrix4(), corner = new THREE.Vector3();
    shell.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh) || !(mesh.material as THREE.Material).name?.startsWith('Carrosserie') || !mesh.geometry.index) return;
      toShell.multiplyMatrices(home, mesh.matrixWorld);
      const { index } = mesh.geometry, at = mesh.geometry.getAttribute('position'), kept: number[] = [];
      for (let k = 0; k < index.count; k += 3) {
        let x = 0, y = 0, z = 0;
        for (let n = 0; n < 3; n++) { corner.fromBufferAttribute(at, index.getX(k + n)).applyMatrix4(toShell); x += Math.abs(corner.x) / 3; y += corner.y / 3; z += corner.z / 3; }
        if (!(x > 0.52 && y > 1.385 && y < 1.86 && z > 0.12 && z < 0.68)) kept.push(index.getX(k), index.getX(k + 1), index.getX(k + 2));
      }
      if (kept.length === index.count) return;
      // A second mesh of the same points: the list of the first belongs to its levels of detail.
      const geometry = new THREE.BufferGeometry(), cut = new THREE.Mesh(geometry, mesh.material);
      Object.assign(geometry.attributes, mesh.geometry.attributes); geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(kept), 1));
      cut.castShadow = mesh.castShadow; cut.receiveShadow = mesh.receiveShadow; cut.visible = false;
      this.swaps.push({ mesh, cut });
    });
    for (const { mesh, cut } of this.swaps) mesh.add(cut);
    const outline = new THREE.Shape().absarc(0, 0, 0.021, 0, Math.PI * 2), sides = [1, -1].map((s) => new THREE.ExtrudeGeometry(outline, { steps: 14, curveSegments: 9, bevelEnabled: false, extrudePath: new THREE.CatmullRomCurve3([[0.735, 1.42, 0.55], [0.71, 1.56, 0.485], [0.675, 1.72, 0.39], [0.615, 1.9, 0.25]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))) }));
    // What is left of the old foot ends in splinters: a boot of rubber over it.
    for (const s of [1, -1]) sides.push(new THREE.ExtrudeGeometry(new THREE.Shape().absellipse(0, 0, 0.05, 0.036, 0, Math.PI * 2), { depth: 0.05, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 12 }).rotateX(-Math.PI / 2).rotateY(s * 0.5).translate(s * 0.728, 1.385, 0.548) as THREE.ExtrudeGeometry);
    const map = drawn(256, 256, (c) => worn(c, 256, 256, '#e2d3ae', 0.6)); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 4);
    this.slim = new THREE.Mesh(mergeGeometries(sides), new THREE.MeshStandardMaterial({ map, roughness: 0.75 }));
  }
  show(slim: boolean): void { for (const { mesh, cut } of this.swaps) { cut.visible = slim; if (slim) mesh.layers.disableAll(); else mesh.layers.set(0); } }
}

/** Ivory rim, oxblood leather where the hands go, no spoke before the dials. `axis`: from its centre to the driver. */
function helm(axis: THREE.Vector3): THREE.BufferGeometry {
  const IVORY = 0xe4d3ab, LEATHER = 0x6e2a22, BRASS = 0xb0822f, R = 0.182, parts: THREE.BufferGeometry[] = [], add = (geometry: THREE.BufferGeometry, color: number) => { const g = geometry.index ? geometry.toNonIndexed() : geometry, tint = new THREE.Color(color), n = g.getAttribute('position').count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => tint.toArray()[k % 3]), 3)); parts.push(g); };
  add(new THREE.TorusGeometry(R, 0.0105, 12, 72), IVORY);
  for (const middle of [0.62, 2.52]) { add(new THREE.TorusGeometry(R, 0.0135, 12, 22, 0.8).rotateZ(middle - 0.4), LEATHER); for (let k = 0; k <= 9; k++) { const a = middle - 0.4 + (k / 9) * 0.8; add(new THREE.TorusGeometry(0.0138, 0.0013, 5, 12).rotateX(Math.PI / 2).translate(R, 0, 0).rotateZ(a), 0xd8b98a); } }
  for (const a of [-0.12, Math.PI + 0.12, -Math.PI / 2]) for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.0042, 0.0052, R - 0.03, 8).rotateZ(-Math.PI / 2).translate(0.03 + (R - 0.03) / 2, s * 0.011, -0.012).rotateZ(a), BRASS);
  add(new THREE.LatheGeometry([[0, 0.012], [0.02, 0.011], [0.034, 0.004], [0.041, -0.008], [0.041, -0.03], [0.02, -0.12]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 28).rotateX(Math.PI / 2), 0x3a2a22);
  add(new THREE.TorusGeometry(0.034, 0.003, 8, 28).translate(0, 0, 0.004), BRASS);
  add(new THREE.SphereGeometry(0.017, 18, 10).scale(1, 1, 0.35).translate(0, -0.003, 0.012), 0x3f8f92);
  add(new THREE.ConeGeometry(0.0125, 0.024, 16).scale(1, 1, 0.4).translate(0, 0.0155, 0.0112), 0x3f8f92);
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize();
  return mergeGeometries(parts).applyMatrix4(new THREE.Matrix4().makeBasis(up.clone().cross(axis), up, axis));
}

export class Dashboard {
  readonly group = new THREE.Group();
  private readonly needles: THREE.Object3D[] = [];
  private readonly gourd = new THREE.Group();
  private readonly shown = [0, 0];
  private readonly faces: THREE.MeshStandardMaterial[] = [];
  private sway = 0; private pace = 0; private nod = 0; private rate = 0;
  private speed = 0; private heading = 0;
  private readonly posts: Posts;
  private seated = false;

  constructor(private readonly vehicle: Vehicle) {
    const { group } = this, brass = new THREE.MeshStandardMaterial({ color: 0xa9782f, roughness: 0.45, metalness: 0.35 }), ink = new THREE.MeshStandardMaterial({ color: 0xa8321f, roughness: 0.6 });
    for (const [at, map] of [[BIG, dialFace(9, (k) => String(k * 20), 'km/h', 0.8)], [SMALL, dialFace(3, (k) => ['0', '½', '1'][k], 'élan', 0.75)]] as const) {
      // They face the driver, who looks along +z.
      const dial = new THREE.Group(); dial.position.set(at.x, at.y, FACE); dial.rotation.set(-0.05, Math.PI, 0, 'YXZ');
      const face = new THREE.Mesh(new THREE.CircleGeometry(at.r, 40), new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0xff8628, emissiveMap: map, emissiveIntensity: 0 })); this.faces.push(face.material);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(at.r, at.r * 0.1, 10, 40), brass), needle = new THREE.Group(), hand = new THREE.Mesh(new THREE.BoxGeometry(at.r * 0.05, at.r * 0.92, 0.002), ink), cap = new THREE.Mesh(new THREE.CylinderGeometry(at.r * 0.11, at.r * 0.13, 0.006, 16).rotateX(Math.PI / 2), brass);
      hand.position.y = at.r * 0.3; needle.add(hand, cap); needle.position.z = 0.005;
      dial.add(face, ring, needle); group.add(dial); this.needles.push(needle);
    }
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.107), new THREE.MeshStandardMaterial({ map: postcard(), roughness: 0.9, side: THREE.DoubleSide }));
    card.position.set(-0.2, 1.499, 0.5); card.rotation.set(0.3, Math.PI + 0.22, 0.05, 'YXZ'); group.add(card);
    // The gourd: a body on a spring, its hat, what is left of its smile.
    const skin = new THREE.MeshStandardMaterial({ color: 0xd98a2e, roughness: 0.7 }), straw = new THREE.MeshStandardMaterial({ color: 0xdcb765, roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: 0x2e1c14, roughness: 0.8 }), put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => { const one = new THREE.Mesh(geometry, material); one.position.set(x, y, z); return one; };
    const spring = put(new THREE.CylinderGeometry(0.012, 0.018, 0.014, 14), brass, 0, 0.007, 0), { gourd } = this;
    const outline = [[0, 0], [0.018, 0.002], [0.025, 0.014], [0.022, 0.028], [0.013, 0.037], [0.016, 0.047], [0.014, 0.057], [0, 0.063]].map(([x, y]) => new THREE.Vector2(x, y));
    gourd.add(put(new THREE.LatheGeometry(outline, 22), skin, 0, 0, 0), put(new THREE.CylinderGeometry(0.03, 0.031, 0.003, 24), straw, 0, 0.056, 0), put(new THREE.CylinderGeometry(0.011, 0.015, 0.014, 18), straw, 0, 0.064, 0), ...[-1, 1].map((s) => put(new THREE.SphereGeometry(0.0022, 8, 6), dark, s * 0.006, 0.05, -0.0145)), put(new THREE.TorusGeometry(0.007, 0.0016, 6, 14, Math.PI).rotateZ(Math.PI), dark, 0, 0.025, -0.0235));
    gourd.position.y = 0.012;
    const stand = new THREE.Group(); stand.position.set(0.0, 1.447, 0.482); stand.rotation.y = -0.35; stand.scale.setScalar(1.2); stand.add(spring, gourd); group.add(stand);
    // The board over the model's own, and what one pulls and forgets to push back.
    const shape = new THREE.Shape(), { half, low, high, z } = BOARD, tall = (high - low) / 2, r = 0.04;
    shape.moveTo(-half + r, -tall).lineTo(half - r, -tall).quadraticCurveTo(half, -tall, half, -tall + r).lineTo(half, tall - r).quadraticCurveTo(half, tall, half - r, tall).lineTo(-half + r, tall).quadraticCurveTo(-half, tall, -half, tall - r).lineTo(-half, -tall + r).quadraticCurveTo(-half, -tall, -half + r, -tall);
    const paint = boardFace(); paint.repeat.set(1 / (2 * half), 1 / (2 * tall)); paint.offset.set(0.5, 0.5); paint.wrapS = paint.wrapT = THREE.ClampToEdgeWrapping;
    const board = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 8 }), new THREE.MeshStandardMaterial({ map: paint, roughness: 0.72 }));
    board.position.set(0, (low + high) / 2, z + 0.036); board.rotation.y = Math.PI; group.add(board);
    const knob = new THREE.LatheGeometry([[0, 0.026], [0.009, 0.0245], [0.0125, 0.019], [0.0095, 0.012], [0.004, 0.009], [0.004, -0.004]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 20).rotateX(-Math.PI / 2);
    [[0.018, 0xe4d3ab], [-0.028, 0xe4d3ab], [-0.074, 0xa8321f]].forEach(([x, color], k) => group.add(put(knob, new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), x, 1.354, z - 0.002 - 0.006 * (k % 2))));
    group.add(put(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 18).rotateX(Math.PI / 2), brass, -0.575, 1.38, z));
    this.posts = new Posts(vehicle.shell); group.add(this.posts.slim);
    const wheel = vehicle.shell.getObjectByName('handwheel');
    if (wheel instanceof THREE.Mesh) {
      const own = new THREE.Mesh(helm(new THREE.Vector3(...wheel.userData.axis as [number, number, number])), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
      own.scale.setScalar(1 / wheel.scale.x); wheel.layers.disableAll(); wheel.add(own);
    }
    vehicle.shell.add(group);
  }

  /** Only while the driver's eyes are ours. */
  update(dt: number, inside: boolean, night: number): void {
    this.group.visible = inside;
    if (inside !== this.seated) this.posts.show(this.seated = inside);
    if (!inside) return;
    for (const face of this.faces) face.emissiveIntensity = 1.15 * night; // a bulb behind each
    if (!dt) return;
    const { speed, drawnHeading, boostLevel } = this.vehicle;
    [Math.min(1, (Math.abs(speed) * 3.6) / FASTEST), Math.min(1, boostLevel)].forEach((share, k) => { this.shown[k] += (share - this.shown[k]) * (1 - Math.exp(-7 * dt)); this.needles[k].rotation.z = -SWEEP * (2 * this.shown[k] - 1); });
    // It leans against what the truck does: a spring, hardly damped.
    const turn = Math.atan2(Math.sin(drawnHeading - this.heading), Math.cos(drawnHeading - this.heading)) / dt, side = THREE.MathUtils.clamp(turn * speed * 0.05, -0.5, 0.5), back = THREE.MathUtils.clamp(((speed - this.speed) / dt) * 0.035, -0.5, 0.5), step = Math.min(dt, 1 / 30);
    this.speed = speed; this.heading = drawnHeading;
    this.pace += (130 * (side - this.sway) - 3.2 * this.pace) * step; this.sway += this.pace * step;
    this.rate += (130 * (-back - this.nod) - 3.2 * this.rate) * step; this.nod += this.rate * step;
    this.gourd.rotation.set(this.nod, 0, this.sway);
  }
}
