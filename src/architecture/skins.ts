import * as THREE from 'three';
import type { SkinOrder } from './skins.worker';

/** The painted surfaces of the towns, in the order of the arrays. Made by tools/build-skins.mjs. */
export const LAYERS = ['coat', 'plaster', 'brick', 'stone', 'flags', 'setts', 'wood', 'metal', 'cloth', 'rock', 'earth', 'sand'] as const;
export type Layer = typeof LAYERS[number];
const CHANNELS = 7, FULL = 1024;

const blank = (level: number) => {
  const texture = new THREE.DataArrayTexture(new Uint8Array(LAYERS.length * 4).fill(level), 1, 1, LAYERS.length);
  texture.needsUpdate = true;
  return texture;
};
/** tone: value, hue, height, mask. form: normal x and y, curvature. All of them say nothing at 0.5: walls are plain until the pictures are there. */
export const SKINS = { uTone: { value: blank(128) }, uForm: { value: blank(128) } };

/** px a side of a layer: a quarter of the memory (34 MB instead of 134) on a tablet or a machine with little of it. `?skins=512` to try. */
export function skinSide(): number {
  const asked = Number(new URLSearchParams(location.search).get('skins'));
  if (asked) return Math.min(FULL, Math.max(128, asked));
  const { deviceMemory = 8 } = navigator as { deviceMemory?: number };
  return deviceMemory <= 4 || matchMedia('(pointer: coarse)').matches ? FULL / 2 : FULL;
}

let coming: Promise<void> | null = null;
/** Once for the whole page. A failure leaves plain walls, not an empty town. */
export function loadSkins(side = skinSide()): Promise<void> {
  return coming ??= (async () => {
    const worker = new Worker(new URL('./skins.worker.ts', import.meta.url), { type: 'module' });
    try {
      const order: SkinOrder = { files: LAYERS.map((name) => new URL(`${import.meta.env.BASE_URL}textures/architecture/${name}.webp`, location.href).href), side, channels: CHANNELS };
      const { tone, form } = await new Promise<{ tone: Uint8Array<ArrayBuffer>; form: Uint8Array<ArrayBuffer> }>((done, fail) => { worker.onmessage = (e) => done(e.data); worker.onerror = (e) => fail(new Error(e.message)); worker.postMessage(order); setTimeout(() => fail(new Error('too long')), 30000); });
      for (const [uniform, data] of [[SKINS.uTone, tone], [SKINS.uForm, form]] as const) {
        const texture = new THREE.DataArrayTexture(data, side, side, LAYERS.length);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = 6;
        texture.needsUpdate = true;
        // Sent once: the copy in memory goes.
        texture.onUpdate = () => { (texture.image as { data: Uint8Array | null }).data = null; texture.onUpdate = null; };
        uniform.value.dispose();
        uniform.value = texture;
      }
    } catch (error) { console.warn('Matières', error); } finally { worker.terminate(); }
  })();
}

/**
 * Drawings laid on any shape without coordinates of its own. The surface is seen from one of ten sides: eight around an
 * axis (straight up for a wall, along the grain for a beam) and the two ends. Between two sides, a short blend.
 * `spread` first, then `skinAt` as often as needed. Everything is in the frame of the object: what moves keeps its paint.
 */
export const SKIN_GLSL = `
  uniform highp sampler2DArray uTone, uForm;
  const float COAT = 0.0, PLASTER = 1.0, BRICK = 2.0, STONE = 3.0, FLAGS = 4.0, SETTS = 5.0, WOOD = 6.0, METAL = 7.0, CLOTH = 8.0, ROCK = 9.0, EARTH = 10.0, SAND = 11.0;
  struct Lay { vec2 at, dx, dy; vec3 t, b; };
  struct Skin { vec4 tone; float curve; vec3 push; }; // push: how the normal leans, in the frame of the object
  Lay layOne, layTwo;
  float laySeam;
  float layWide = 0.06; // how much of a side blends into the next: narrow on a wall, half of it on what is round
  Lay layOn(vec3 p, vec3 dx, vec3 dy, vec3 t, vec3 b) { return Lay(vec2(dot(p, t), dot(p, b)), vec2(dot(dx, t), dot(dx, b)), vec2(dot(dy, t), dot(dy, b)), t, b); }
  void spread(vec3 p, vec3 n, vec3 axis) {
    vec3 dx = dFdx(p), dy = dFdy(p), first = abs(axis.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 e1 = normalize(first - axis * dot(first, axis)), e2 = cross(axis, e1);
    float lean = abs(dot(n, axis)), turn = atan(dot(n, e2), dot(n, e1)) * 1.2732395, side = floor(turn + 0.5), past = turn - side;
    float a = side * 0.7853982, c = (side + (past < 0.0 ? -1.0 : 1.0)) * 0.7853982, rim = smoothstep(0.05, 0.0, abs(lean - 0.81)), corner = smoothstep(layWide, 0.0, 0.5 - abs(past));
    Lay flank = layOn(p, dx, dy, e2 * cos(a) - e1 * sin(a), axis), end = layOn(p, dx, dy, e1, e2);
    bool top = lean > 0.81;
    layOne = flank;
    layTwo = end;
    laySeam = 0.5 * rim;
    if (top) { layOne = end; layTwo = flank; }
    else if (corner > rim) { layTwo = layOn(p, dx, dy, e2 * cos(c) - e1 * sin(c), axis); laySeam = 0.5 * corner; }
  }
  Skin skinOn(Lay lay, float layer, vec2 size, vec2 shift) {
    vec3 at = vec3(lay.at / size + shift, layer);
    vec2 dx = lay.dx / size, dy = lay.dy / size;
    vec4 form = textureGrad(uForm, at, dx, dy);
    vec2 way = form.xy * 2.0 - 1.004;
    return Skin(textureGrad(uTone, at, dx, dy), form.z, lay.t * way.x + lay.b * way.y);
  }
  /** size: m covered by the drawing. */
  Skin skinAt(float layer, vec2 size, vec2 shift) {
    Skin skin = skinOn(layOne, layer, size, shift);
    if (laySeam > 0.01) {
      Skin other = skinOn(layTwo, layer, size, shift);
      skin.tone = mix(skin.tone, other.tone, laySeam);
      skin.curve = mix(skin.curve, other.curve, laySeam);
      skin.push = mix(skin.push, other.push, laySeam);
    }
    return skin;
  }`;

/**
 * The long way of each piece of wood or straw, for its grain: xyz, and w = 1 where there is one. Straight up without it.
 * `marks`: where each piece starts in `index`, as the builder keeps them.
 */
export function grainOf(position: ArrayLike<number>, traits: ArrayLike<number>, index: ArrayLike<number>, marks: ArrayLike<number>, kinds: readonly number[]): Int8Array<ArrayBuffer> {
  const grain = new Int8Array((position.length / 3) * 4);
  for (let m = 0; m < marks.length; m++) {
    const start = marks[m], end = m + 1 < marks.length ? marks[m + 1] : index.length;
    if (start >= end || !kinds.includes(Math.round(traits[index[start] * 4] * 16))) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (let k = start; k < end; k++) { const v = index[k] * 3; x += position[v]; y += position[v + 1]; z += position[v + 2]; n++; }
    x /= n; y /= n; z /= n;
    let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
    for (let k = start; k < end; k++) { const v = index[k] * 3, a = position[v] - x, b = position[v + 1] - y, c = position[v + 2] - z; xx += a * a; yy += b * b; zz += c * c; xy += a * b; xz += a * c; yz += b * c; }
    // The strongest direction, by turning a first guess a few times. Upright wins when two of them are alike.
    let a = xx * 0.3 + 1e-6, b = yy + 1e-5, c = zz * 0.3 + 1e-6;
    for (let turn = 0; turn < 14; turn++) { const p = xx * a + xy * b + xz * c, q = xy * a + yy * b + yz * c, r = xz * a + yz * b + zz * c, l = Math.hypot(p, q, r) || 1; a = p / l; b = q / l; c = r / l; }
    if (!(Math.hypot(a, b, c) > 0.5)) [a, b, c] = [0, 1, 0];
    for (let k = start; k < end; k++) { const v = index[k] * 4; grain[v] = Math.round(a * 127); grain[v + 1] = Math.round(b * 127); grain[v + 2] = Math.round(c * 127); grain[v + 3] = 127; }
  }
  return grain;
}
