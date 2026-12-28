import * as THREE from 'three';
import type { Stand } from './stand';

const PAPER = [239, 230, 210], INK = [31, 27, 26];
const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });

/** The front of a building in black on white, `scale` pixels to a metre. Pete beside it: 1.39 m. */
export function silhouette(renderer: THREE.WebGLRenderer, { model, size }: Stand, scale: number): HTMLCanvasElement {
  const wide = size.max.x - size.min.x + 3.4, high = size.max.y + 0.7, w = Math.ceil(wide * scale), h = Math.ceil(high * scale), paper = document.createElement('canvas'), ink = paper.getContext('2d')!;
  paper.width = w; paper.height = h;
  const target = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), scene = new THREE.Scene(), left = size.min.x - 2.6, eye = new THREE.OrthographicCamera(left, left + wide, high - 0.35, -0.35, 0.1, 200), pixels = new Uint8Array(w * h * 4);
  scene.background = new THREE.Color(0xffffff);
  for (const mesh of model!.group.children as THREE.Mesh[]) scene.add(new THREE.Mesh(mesh.geometry, black));
  eye.position.z = 80;
  const before = renderer.getRenderTarget(), { autoUpdate } = renderer.shadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(target);
  renderer.render(scene, eye);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
  renderer.setRenderTarget(before);
  renderer.shadowMap.autoUpdate = autoUpdate;
  target.dispose();
  const image = ink.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = pixels[((h - 1 - y) * w + x) * 4] / 255, to = (y * w + x) * 4; for (let c = 0; c < 3; c++) image.data[to + c] = INK[c] + (PAPER[c] - INK[c]) * t; image.data[to + 3] = 255; }
  ink.putImageData(image, 0, 0);
  // The ground, and who lives there.
  ink.fillStyle = `rgb(${INK.join()})`;
  const foot = (high - 0.35) * scale, x = (size.min.x - 1.5 - left) * scale, m = scale;
  ink.fillRect(0, foot, w, Math.max(1, 0.04 * m));
  ink.beginPath(); ink.roundRect(x - 0.17 * m, foot - 1.2 * m, 0.34 * m, 1.2 * m, 0.15 * m); ink.fill();
  ink.beginPath(); ink.ellipse(x, foot - 1.17 * m, 0.33 * m, 0.055 * m, 0, 0, 7); ink.fill();
  ink.beginPath(); ink.roundRect(x - 0.14 * m, foot - 1.39 * m, 0.28 * m, 0.24 * m, 0.08 * m); ink.fill();
  return paper;
}
