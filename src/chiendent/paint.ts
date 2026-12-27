import * as THREE from 'three';
import { characterLight } from '../character-light';
import { Rng } from './rng';
import { TILES, type Tile } from './sculpt';

const SIZE = 256;

/**
 * The painted sheet shared by every creature: eight squares of strokes, veins and stains in shades of grey. The colours come
 * from the vertices; the sheet only darkens them, the way Pete's textures carry dark lines and spots on a plain colour.
 */
function sheet(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE * 4;
  canvas.height = SIZE * 2;
  const g = canvas.getContext('2d')!, rng = new Rng(20261225);
  const tile = (name: Tile, base: string, draw: () => void) => {
    const k = TILES.indexOf(name);
    g.save();
    // Row 0 is the lower half of the picture: the texture is read from the bottom.
    g.translate((k % 4) * SIZE, (1 - (k >> 2)) * SIZE);
    g.beginPath(); g.rect(0, 0, SIZE, SIZE); g.clip();
    g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE);
    draw();
    g.restore();
  };
  const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
  const stains = (n: number, least: number, most: number, dark: number, alpha: number) => {
    for (let i = 0; i < n; i++) {
      const x = rng.range(0, SIZE), y = rng.range(0, SIZE), r = rng.range(least, most), fade = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      fade.addColorStop(0, grey(dark, alpha)); fade.addColorStop(1, grey(dark, 0));
      g.fillStyle = fade; g.beginPath(); g.ellipse(x, y, r, r * rng.range(0.5, 1), rng.range(0, 3), 0, 7); g.fill();
    }
  };
  const specks = (n: number, dark: number, alpha: number, most = 2.2) => {
    g.fillStyle = grey(dark, alpha);
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(rng.range(0, SIZE), rng.range(0, SIZE), rng.range(0.6, most), 0, 7); g.fill(); }
  };
  /** A line that wanders from one edge to the other: `across` true for a line that goes around a limb. */
  const stroke = (at: number, width: number, colour: string, wander: number, across = false, from = 0, to = SIZE) => {
    g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.beginPath();
    let offset = 0;
    for (let s = from; s <= to; s += 8) {
      offset += rng.range(-wander, wander);
      offset *= 0.9;
      const a = at + offset;
      if (s === from) g.moveTo(across ? s : a, across ? a : s); else g.lineTo(across ? s : a, across ? a : s);
    }
    g.stroke();
  };

  tile('skin', grey(238), () => {
    stains(14, 22, 60, 150, 0.2);
    for (let i = 0; i < 9; i++) stroke((i + 0.5) * (SIZE / 9) + rng.range(-5, 5), rng.range(2.2, 3.6), grey(96, 0.75), 2.4);
    for (let i = 0; i < 16; i++) stroke(rng.range(0, SIZE), 1, grey(120, 0.35), 2, false, rng.range(0, 120), rng.range(130, SIZE));
    specks(110, 105, 0.55);
    specks(40, 255, 0.5, 1.6);
  });
  tile('bark', grey(226), () => {
    stains(10, 18, 50, 120, 0.25);
    for (let i = 0; i < 22; i++) { const from = rng.range(-20, 200); stroke(rng.range(0, SIZE), rng.range(1.2, 3), grey(rng.int(84, 136), rng.range(0.3, 0.6)), 3.4, false, from, from + rng.range(50, 170)); }
    for (let i = 0; i < 5; i++) {
      const x = rng.range(20, SIZE - 20), y = rng.range(20, SIZE - 20), r = rng.range(5, 11);
      g.strokeStyle = grey(70, 0.8); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 0.7, r, 0, 0, 7); g.stroke();
      g.fillStyle = grey(60, 0.65); g.beginPath(); g.ellipse(x, y, r * 0.3, r * 0.5, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 5; i++) stroke(rng.range(0, SIZE), rng.range(1.5, 3), grey(250, 0.3), 3, false, rng.range(0, 100), rng.range(120, SIZE));
    specks(50, 96, 0.45);
  });
  tile('leaf', grey(232), () => {
    stains(8, 20, 46, 130, 0.22);
    g.strokeStyle = grey(255, 0.9); g.lineWidth = 6; g.beginPath(); g.moveTo(SIZE / 2, 0); g.lineTo(SIZE / 2, SIZE); g.stroke();
    g.lineWidth = 2;
    for (let y = 10; y < SIZE; y += 26) for (const side of [-1, 1]) {
      g.strokeStyle = grey(255, 0.55); g.beginPath(); g.moveTo(SIZE / 2, y);
      g.quadraticCurveTo(SIZE / 2 + side * 50, y + 22, SIZE / 2 + side * 118, y + 30 + rng.range(-6, 6)); g.stroke();
      g.strokeStyle = grey(110, 0.4); g.beginPath(); g.moveTo(SIZE / 2, y + 4);
      g.quadraticCurveTo(SIZE / 2 + side * 50, y + 26, SIZE / 2 + side * 118, y + 34); g.stroke();
    }
    for (const x of [0, SIZE]) { const edge = g.createLinearGradient(x, 0, x ? SIZE - 34 : 34, 0); edge.addColorStop(0, grey(90, 0.6)); edge.addColorStop(1, grey(90, 0)); g.fillStyle = edge; g.fillRect(0, 0, SIZE, SIZE); }
    specks(26, 80, 0.7, 4.5);
  });
  tile('husk', grey(240), () => {
    stains(10, 18, 44, 160, 0.22);
    for (let i = 0; i < 70; i++) { const from = rng.range(-30, 220); stroke(rng.range(0, SIZE), rng.range(0.5, 1.4), grey(rng.int(110, 160), rng.range(0.3, 0.6)), 0.7, false, from, from + rng.range(60, 230)); }
    for (let i = 0; i < 9; i++) stroke(rng.range(0, SIZE), rng.range(1, 2.4), grey(86, 0.55), 5, true, rng.range(0, 90), rng.range(110, SIZE));
  });
  tile('plain', grey(236), () => {
    stains(16, 16, 56, 140, 0.2);
    specks(70, 120, 0.4);
    for (let i = 0; i < 10; i++) { const from = rng.range(0, 190); stroke(rng.range(0, SIZE), 1, grey(255, 0.5), 3, rng.chance(0.5), from, from + rng.range(20, 70)); }
  });
  tile('hollow', grey(26), () => {
    const fade = g.createRadialGradient(SIZE / 2, SIZE / 2, 10, SIZE / 2, SIZE / 2, SIZE * 0.62);
    fade.addColorStop(0, grey(8)); fade.addColorStop(0.7, grey(40)); fade.addColorStop(1, grey(120));
    g.fillStyle = fade; g.fillRect(0, 0, SIZE, SIZE);
  });
  tile('rust', grey(214), () => {
    stains(34, 10, 44, 96, 0.34);
    stains(12, 8, 26, 250, 0.3);
    specks(160, 70, 0.5);
    for (let i = 0; i < 14; i++) { const from = rng.range(0, 190); stroke(rng.range(0, SIZE), rng.range(0.8, 1.8), grey(250, 0.6), 2, rng.chance(0.5), from, from + rng.range(20, 90)); }
    for (let x = 22; x < SIZE; x += 53) for (const y of [16, SIZE - 16]) { g.fillStyle = grey(70, 0.8); g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); g.fillStyle = grey(245, 0.7); g.beginPath(); g.arc(x - 1, y - 1, 1.8, 0, 7); g.fill(); }
  });
  tile('stripes', grey(244), () => {
    g.fillStyle = grey(52);
    for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32 + SIZE, SIZE); g.lineTo(i * 64 + SIZE, SIZE); g.fill(); }
    stains(12, 14, 40, 130, 0.25);
    specks(60, 110, 0.4);
  });
  return canvas;
}

/** What a creature is drawn with: from close, then further, both over the same picture. */
export interface Look { near: THREE.MeshStandardMaterial; far: THREE.MeshLambertMaterial; map: THREE.Texture }

/** Two matters over a picture, in the light of the game: one program each, whatever the picture. */
export function look(name: string, map: THREE.Texture, side: THREE.Side = THREE.FrontSide): Look {
  const near = new THREE.MeshStandardMaterial({ name, map, vertexColors: true, roughness: 0.88, metalness: 0 });
  const far = new THREE.MeshLambertMaterial({ name: `${name} au loin`, map, vertexColors: true, side });
  for (const material of [near, far]) {
    material.onBeforeCompile = shader => characterLight(shader);
    material.customProgramCacheKey = () => 'chiendent-skin';
  }
  return { near, far, map };
}

let shared: Look | undefined;

/** One matter for every creature of the Chiendent, close and far, whatever the species. */
export function materials(): Look {
  if (shared) return shared;
  const map = new THREE.CanvasTexture(sheet());
  map.colorSpace = THREE.SRGBColorSpace;
  return (shared = look('Chiendent', map));
}
