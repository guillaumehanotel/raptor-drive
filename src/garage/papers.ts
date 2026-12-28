import * as THREE from 'three';
import type { Spot } from '../architecture/garage-parts';
import { receiveVolume, type Mood } from '../architecture/material';
import { type Desert, REGION_NAMES } from '../realm/config';
import { linkSky } from '../sky';

const SIDE = 1024, FACE = '"Barlow Condensed", sans-serif', INK = '#4b2f26', CREAM = '#f1e2c0';
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

const card = (c: CanvasRenderingContext2D, w: number, h: number, tint = CREAM) => { c.fillStyle = tint; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgb(75 47 38 / 0.35)'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2); };
const words = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, tint = INK, align: CanvasTextAlign = 'center') => { c.font = `700 ${size}px ${FACE}`; c.textAlign = align; c.fillStyle = tint; c.fillText(text, x, y); };
/** Pete, in four strokes. */
export function portrait(c: CanvasRenderingContext2D, x: number, y: number, s: number, mood = 0): void {
  const oval = (dx: number, dy: number, rx: number, ry: number, tint: string) => { c.fillStyle = tint; c.beginPath(); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, 7); c.fill(); };
  c.fillStyle = '#6f9440'; c.beginPath(); c.roundRect(x - 0.36 * s, y - 0.4 * s, 0.72 * s, 1.15 * s, 0.34 * s); c.fill();
  c.strokeStyle = '#557630'; c.lineWidth = 0.03 * s; for (const dx of [-0.18, 0, 0.18]) { c.beginPath(); c.moveTo(x + dx * s, y - 0.3 * s); c.lineTo(x + dx * s, y + 0.72 * s); c.stroke(); }
  oval(0, -0.4, 0.95, 0.2, '#dcb264'); oval(0, -0.6, 0.4, 0.32, '#dcb264'); c.fillStyle = '#a63c29'; c.fillRect(x - 0.41 * s, y - 0.56 * s, 0.82 * s, 0.09 * s);
  for (let k = 0; k < 6; k++) oval(0.42 + Math.cos(k * 1.05) * 0.1, -0.68 + Math.sin(k * 1.05) * 0.1, 0.08, 0.08, '#e2557f'); oval(0.42, -0.68, 0.06, 0.06, '#e0a03a');
  for (const e of [-1, 1]) { oval(e * 0.15, -0.09, 0.055, mood === 1 ? 0.012 : 0.06, '#2a1c15'); c.fillStyle = '#3b2a21'; c.beginPath(); c.moveTo(x, y + 0.1 * s); c.quadraticCurveTo(x + e * 0.3 * s, y + 0.02 * s, x + e * 0.46 * s, y + (mood === 2 ? 0.26 : 0.04) * s); c.quadraticCurveTo(x + e * 0.3 * s, y + 0.3 * s, x, y + 0.2 * s); c.fill(); }
  c.fillStyle = '#a63c29'; c.beginPath(); c.moveTo(x - 0.4 * s, y + 0.42 * s); c.lineTo(x + 0.4 * s, y + 0.42 * s); c.lineTo(x + 0.62 * s, y + 0.95 * s); c.lineTo(x - 0.62 * s, y + 0.95 * s); c.fill();
  c.strokeStyle = CREAM; c.lineWidth = 0.05 * s; c.beginPath(); for (let k = 0; k <= 10; k++) c.lineTo(x + (k / 10 - 0.5) * s, y + (0.68 + (k % 2) * 0.08) * s); c.stroke();
}
const month = (name: string, mood: number): Draw => (c, w, h) => { card(c, w, h, ['#d8c69a', '#cfd3b0', '#e2bfa0'][mood]); portrait(c, w / 2, h * 0.47, h * 0.42, mood); c.fillStyle = '#4b2f26'; c.fillRect(0, h * 0.82, w, h * 0.18); words(c, name, w / 2, h * 0.95, h * 0.13, CREAM); };
const VIEWS: Record<Desert, Draw> = {
  sahara: view('#8ec3d8', '#e6bd55', (c, w, h) => { c.fillStyle = '#c98f35'; for (const [x, s] of [[0.35, 0.3], [0.62, 0.2]]) { c.beginPath(); c.moveTo(w * (x - s / 2), h * 0.72); c.lineTo(w * x, h * (0.72 - s * 1.2)); c.lineTo(w * (x + s / 2), h * 0.72); c.fill(); } }),
  mojave: view('#f0c27c', '#c98a5e', (c, w, h) => { c.fillStyle = '#49a696'; c.beginPath(); c.moveTo(w * 0.28, h * 0.42); c.lineTo(w * 0.8, h * 0.3); c.lineTo(w * 0.72, h * 0.44); c.fill(); c.fillStyle = '#a63c29'; c.fillRect(w * 0.42, h * 0.42, w * 0.03, h * 0.32); c.fillRect(w * 0.56, h * 0.55, w * 0.06, h * 0.19); }),
  outback: view('#e7a06a', '#a34a2c', (c, w, h) => { c.fillStyle = '#6f3a24'; c.beginPath(); c.ellipse(w * 0.55, h * 0.62, w * 0.3, h * 0.2, 0, Math.PI, 0); c.fill(); c.strokeStyle = '#3b2a21'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, h * 0.86); c.lineTo(w, h * 0.74); c.moveTo(0, h * 0.94); c.lineTo(w, h * 0.78); c.stroke(); }),
  atacama: view('#a9c9d6', '#f0e6de', (c, w, h) => { c.fillStyle = '#6f3a24'; c.beginPath(); c.moveTo(w * 0.2, h * 0.55); c.lineTo(w * 0.8, h * 0.6); c.lineTo(w * 0.7, h * 0.76); c.lineTo(w * 0.28, h * 0.74); c.fill(); c.fillRect(w * 0.48, h * 0.24, w * 0.02, h * 0.36); c.fillStyle = '#a63c29'; c.fillRect(w * 0.5, h * 0.25, w * 0.13, h * 0.09); }),
  namib: view('#e9c9a0', '#c0573a', (c, w, h) => { c.strokeStyle = '#3b2a21'; c.lineCap = 'round'; for (const [x, s] of [[0.3, 0.42], [0.68, 0.3]]) { c.lineWidth = 6 * s * 2; c.beginPath(); c.moveTo(w * x, h * 0.78); c.lineTo(w * x, h * (0.78 - s)); c.moveTo(w * x, h * (0.78 - s * 0.5)); c.lineTo(w * (x + 0.1), h * (0.78 - s)); c.moveTo(w * x, h * (0.78 - s * 0.65)); c.lineTo(w * (x - 0.08), h * (0.72 - s)); c.stroke(); } }),
  arizona: view('#86b8d6', '#c4764d', (c, w, h) => { c.fillStyle = '#a4502f'; for (const [x, a, s] of [[0.1, 0.26, 0.4], [0.5, 0.14, 0.3], [0.74, 0.22, 0.46]]) c.fillRect(w * x, h * (0.74 - s), w * a, h * s); c.fillStyle = '#c4764d'; for (const [x, a, s] of [[0.1, 0.26, 0.4], [0.74, 0.22, 0.46]]) c.fillRect(w * x, h * (0.8 - s), w * a, h * 0.05); }),
};
function view(sky: string, land: string, what: Draw): Draw {
  return (c, w, h) => { card(c, w, h, '#f6eedc'); c.save(); c.beginPath(); c.rect(8, 8, w - 16, h - 16); c.clip(); c.fillStyle = sky; c.fillRect(0, 0, w, h); c.fillStyle = '#f6eedc'; c.beginPath(); c.arc(w * 0.8, h * 0.22, h * 0.09, 0, 7); c.fill(); c.fillStyle = land; c.beginPath(); c.moveTo(0, h * 0.7); c.quadraticCurveTo(w * 0.4, h * 0.58, w, h * 0.72); c.lineTo(w, h); c.lineTo(0, h); c.fill(); what(c, w, h); c.restore(); };
}
const letter = (lines: number, tint: string, seal: boolean): Draw => (c, w, h) => { card(c, w, h, tint); c.strokeStyle = 'rgb(75 47 38 / 0.7)'; c.lineWidth = 2.5; for (let k = 0; k < lines; k++) { c.beginPath(); for (let n = 0; n <= 24; n++) c.lineTo(w * 0.12 + (n / 24) * w * (k === lines - 1 ? 0.4 : 0.74), h * (0.16 + (k * 0.68) / lines) + Math.sin(n * 2.3 + k * 5) * 3 + Math.sin(n * 5.1 + k) * 2); c.stroke(); } if (seal) { c.fillStyle = '#a63c29'; c.beginPath(); c.arc(w * 0.78, h * 0.84, h * 0.07, 0, 7); c.fill(); } };

/** Every small paper of the garage: one drawing, one image. Names of what may hang, with their place on the sheet. */
const ATLAS = {
  sign: [0, 0, 640, 160, (c, w, h) => { c.fillStyle = '#6f3a24'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0a03a'; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24); words(c, 'CHEZ PETE', w / 2, h * 0.68, 104, '#f3e6c8'); for (const x of [58, w - 58]) { c.fillStyle = '#e2557f'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.05) * 15, h / 2 + Math.sin(k * 1.05) * 15, 11, 0, 7); c.fill(); } c.fillStyle = '#e0a03a'; c.beginPath(); c.arc(x, h / 2, 9, 0, 7); c.fill(); } }],
  hours: [640, 0, 192, 160, (c, w, h) => { card(c, w, h); words(c, 'EN TOURNÉE', w / 2, h * 0.4, 40, '#a63c29'); words(c, 'retour : ce soir', w / 2, h * 0.68, 29); }],
  plate: [832, 0, 192, 80, (c, w, h) => { card(c, w, h, '#e0a03a'); words(c, 'JPL 0147', w / 2, h * 0.72, 56); }],
  plate2: [832, 80, 192, 80, (c, w, h) => { card(c, w, h, '#49a696'); words(c, 'SEL 8 02', w / 2, h * 0.72, 56, '#f6eedc'); }],
  ...Object.fromEntries(['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN'].map((name, k) => [`month${k}`, [k * 170, 160, 170, 220, month(name, [0, 0, 1, 0, 2, 0][k])]])),
  best: [0, 380, 640, 80, (c, w, h) => { c.fillStyle = '#6f3a24'; c.fillRect(0, 0, w, h); words(c, 'LIVREUR DU MOIS', w / 2, h * 0.76, 64, '#e0a03a'); }],
  slip: [640, 380, 192, 256, (c, w, h) => { card(c, w, h); words(c, 'TOURNÉE', w / 2, 44, 40, '#a63c29'); for (let k = 0; k < 6; k++) { c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(20, 66 + k * 30, 18, 18); c.beginPath(); c.moveTo(52, 82 + k * 30); c.lineTo(170 - (k * 37) % 50, 82 + k * 30); c.stroke(); if (k < 4) { c.strokeStyle = '#a63c29'; c.lineWidth = 5; c.beginPath(); c.moveTo(21, 74 + k * 30); c.lineTo(28, 82 + k * 30); c.lineTo(42, 62 + k * 30); c.stroke(); } } }],
  letter0: [0, 460, 200, 260, letter(9, '#f1e2c0', true)], letter1: [200, 460, 200, 260, letter(6, '#e6d3b0', false)], letter2: [400, 460, 200, 260, letter(11, '#f6eedc', true)],
  ...Object.fromEntries(Object.entries(VIEWS).map(([name, draw], k) => [name, [k * 170, 724, 170, 118, draw]])),
  ...Object.fromEntries(Object.keys(VIEWS).map((name, k) => [`tag-${name}`, [k * 170, 846, 170, 34, ((c, w, h) => { card(c, w, h); words(c, REGION_NAMES[name as Desert], w / 2, h * 0.76, 25); }) as Draw]])),
  fragile: [832, 380, 192, 100, (c, w, h) => { card(c, w, h, '#a63c29'); words(c, 'FRAGILE', w / 2, h * 0.7, 62, '#f6eedc'); }],
} as Record<string, [x: number, y: number, w: number, h: number, draw: Draw]>;

/** Flat things with a drawing, lit like the walls they hang on. */
function sheetMaterial(map: THREE.Texture, mood: Mood): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ map });
  material.defines = { LAMPLIT: '' }; // keeps its colours by lamplight, see src/grade.ts
  material.onBeforeCompile = (shader) => { linkSky(shader); receiveVolume(shader, mood); };
  material.customProgramCacheKey = () => 'jpl-paper';
  return material;
}
function textureOf(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const drop = (mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>) => { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map!.dispose(); mesh.material.dispose(); };

export class Papers {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  constructor(mood: Mood, hung: [name: string, spot: Spot][]) {
    const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const [name, { at, w, h, yaw, pitch = 0 }] of hung) {
      const [x, y, pw, ph] = ATLAS[name], first = position.length / 3;
      m.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(pitch, yaw, 0, 'YXZ')), one);
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { position.push(...v.set((a - 0.5) * w, (b - 0.5) * h, 0).applyMatrix4(m).toArray()); normal.push(...v.set(0, 0, 1).applyQuaternion(q).toArray()); uv.push((x + a * pw) / SIDE, 1 - (y + (1 - b) * ph) / SIDE); }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const geometry = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, sheetMaterial(textureOf(canvas), mood));
    this.mesh.receiveShadow = true;
    void document.fonts.load(`700 30px ${FACE}`).then(() => {
      const c = canvas.getContext('2d')!;
      for (const [x, y, w, h, draw] of Object.values(ATLAS)) { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore(); }
      this.mesh.material.map!.needsUpdate = true;
    });
  }
  dispose(): void { drop(this.mesh); }
}

export class Poster {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  constructor(mood: Mood, readonly canvas: HTMLCanvasElement, { at, w, h, yaw }: Spot) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sheetMaterial(textureOf(canvas), mood));
    this.mesh.position.set(...at);
    this.mesh.rotation.y = yaw;
    this.mesh.receiveShadow = true;
  }
  refresh(): void { this.mesh.material.map!.needsUpdate = true; }
  dispose(): void { drop(this.mesh); }
}
