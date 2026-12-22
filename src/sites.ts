import * as THREE from 'three';
import type { Site } from './atlas';
import { groundColor } from './ground';
import { random, smoothstep } from './noise';
import { hasSiteModels, type Pack, siteExtras, siteModel } from './site-models';
import { linkSky, SKY } from './sky';

const concrete = 0xb6a595, rust = 0x94472d, iron = 0x493d37, tar = 0x514f50, glass = 0x29414a;
const plaster = 0xc9b79a;
const cream = 0xead8b2, red = 0xb94024, ochre = 0xe9a33a, blue = 0x437a80, green = 0x64684b;
const cube = new THREE.BoxGeometry();
const drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const wire = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, true).rotateX(Math.PI / 2); // along Z
const globe = new THREE.SphereGeometry(0.5, 12, 8);
const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
// Flaked paint and rust streaks use local metres, shared by every structure in the batch.
paint.onBeforeCompile = shader => {
  linkSky(shader);
  shader.vertexShader = 'varying vec3 vLocal;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vLocal = position;`);
  shader.fragmentShader = `varying vec3 vLocal;
    float fleck(vec3 v) {
      vec3 p = fract(floor(v) * vec3(0.1031, 0.11369, 0.13787));
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float nearSite = 1.0 - smoothstep(25.0, 115.0, length(vViewPosition));
      if (nearSite > 0.0) {
        float grit = mix(0.5, fleck(vLocal * 28.0), 1.0 - smoothstep(6.0, 27.0, length(vViewPosition)));
        float peel = fleck(vLocal * vec3(7.0, 0.71, 7.0)) * 0.62 + grit * 0.38;
        vec3 aged = mix(diffuseColor.rgb, vec3(0.2, 0.055, 0.018), smoothstep(0.67, 0.94, peel) * 0.64);
        float dust = 1.0 - smoothstep(0.0, 0.3 + peel, abs(vLocal.y));
        aged = mix(aged, vec3(0.41, 0.23, 0.11), dust * (0.25 + 0.28 * grit));
        diffuseColor.rgb = mix(diffuseColor.rgb, aged * (0.8 + 0.32 * grit), nearSite);
      }`);
};

const water = new THREE.MeshLambertMaterial({ color: 0x346763 });
water.onBeforeCompile = shader => {
  linkSky(shader);
  shader.uniforms.uTime = SKY.uTime;
  shader.fragmentShader = 'uniform float uTime;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
    #ifdef USE_FOG
      vec3 ray = normalize(vFogRay);
      vec2 q = cameraPosition.xz + vFogRay.xz;
      float ripple = sin(q.x * 4.8 + q.y * 1.8 + uTime) + 0.55 * sin(q.y * 8.3 + q.x * 2.2 - uTime);
      vec3 reflected = reflect(ray, normalize(vec3(0.04 * ripple, 1.0, 0.06 * ripple)));
      float gleam = pow(max(0.0, dot(reflected, uSun)), 140.0);
      float fresnel = 0.12 + 0.74 * pow(1.0 - abs(ray.y), 4.0);
      outgoingLight = mix(outgoingLight * (1.0 + 0.1 * ripple), horizon(reflected), fresnel) + uGlow * gleam;
    #endif
    #include <opaque_fragment>`);
};
/** Top of the hill above a road tunnel: a sheet between the two banks, 44 by 121 m. */
let hill: THREE.BufferGeometry | null = null;
function hillOver(): THREE.BufferGeometry {
  const sheet = new THREE.PlaneGeometry(44, 121, 8, 24).rotateX(-halfPi), at = sheet.attributes.position;
  for (let k = 0; k < at.count; k++) {
    const x = at.getX(k), z = at.getZ(k), rough = random(k, 0, 77) - 0.5;
    at.setY(k, Math.max(13.2, 19 * smoothstep(86, 46, Math.abs(z)) + (Math.abs(x) > 20 ? -0.4 : rough * 0.9 + 0.8)));
  }
  sheet.computeVertexNormals();
  return sheet;
}
const halfPi = Math.PI / 2;
/** Width, height and length of tower0, tower1… (printed by tools/build-sites.mjs). */
const TOWERS = [[16.3, 44.5, 21.2], [17.6, 48.1, 10.5], [14.3, 78.3, 14.3], [15.7, 31.6, 20.3], [17.1, 52.2, 17.1], [24.3, 54.8, 10.4]];
/** How often each pole of the pack is used, pole1 first. */
const POLE_SHARES = [0.16, 0.3, 0.14, 0.07, 0.1, 0.13, 0.1];
const GAUGE = 0.78; // m from the middle of the track to each rail
type Triple = [number, number, number];
/** Without the models: one post, and cables at the ends of its arm. */
const PLAIN_POLE = {
  posts: [[0, 0, 0, 0, 9, 0]],
  hooks: [[-1.27, 9, 0], [-0.52, 9, 0], [0.5, 9, 0], [1.26, 9, 0], [-1.27, 8.2, 0], [1.26, 8.2, 0]] as Triple[],
};

/** The pole of a site: which one, how it leans, where its cables are tied. */
function poleOf({ seed }: { seed: number }) {
  let share = random(1, 0, seed), kind = 0;
  while (kind < POLE_SHARES.length - 1 && (share -= POLE_SHARES[kind]) > 0) kind++;
  const base = `pole${kind + 1}`, extras = { ...PLAIN_POLE, ...siteExtras('poles', base) } as typeof PLAIN_POLE;
  const lean = (n: number) => (random(n, 0, seed) - 0.5) * 0.09;
  return { base, ...extras, frame: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean(2), 0, lean(3))) };
}

// Bake each level of detail once. Only structural pieces contribute triangles to Rapier.
const normalMatrix = new THREE.Matrix3(), tint = new THREE.Color();
function grow<T extends Float32Array | Uint32Array>(from: T, to: T): T {
  to.set(from);
  return to;
}

class Batch {
  positions = new Float32Array(3072);
  normals = new Float32Array(3072);
  colours = new Float32Array(3072);
  indices = new Uint32Array(2048);
  vertices = 0;
  count = 0;

  /** Room for `vertices` more vertices and `indices` more indices. */
  private reserve(vertices: number, indices: number): void {
    const wanted = (this.vertices + vertices) * 3;
    if (wanted > this.positions.length) {
      const size = Math.max(wanted, this.positions.length * 2);
      this.positions = grow(this.positions, new Float32Array(size));
      this.normals = grow(this.normals, new Float32Array(size));
      this.colours = grow(this.colours, new Float32Array(size));
    }
    if (this.count + indices > this.indices.length) {
      this.indices = grow(this.indices, new Uint32Array(Math.max(this.count + indices, this.indices.length * 2)));
    }
  }

  add(shape: THREE.BufferGeometry, matrix: THREE.Matrix4, colour?: number) {
    const index = shape.index!.array, from = shape.attributes.position.array, facing = shape.attributes.normal.array;
    const count = from.length / 3, base = this.vertices;
    this.reserve(count, index.length);
    for (let i = 0; i < index.length; i++) this.indices[this.count++] = base + index[i];
    const m = matrix.elements, n = normalMatrix.getNormalMatrix(matrix).elements;
    const { r, g, b } = tint.set(colour ?? 0);
    for (let i = 0; i < count; i++) {
      const k = i * 3, o = (base + i) * 3;
      const x = from[k], y = from[k + 1], z = from[k + 2];
      this.positions[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
      this.positions[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      this.positions[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = facing[k], ny = facing[k + 1], nz = facing[k + 2];
      const u = n[0] * nx + n[3] * ny + n[6] * nz, v = n[1] * nx + n[4] * ny + n[7] * nz, w = n[2] * nx + n[5] * ny + n[8] * nz;
      const scale = 1 / (Math.sqrt(u * u + v * v + w * w) || 1);
      this.normals[o] = u * scale;
      this.normals[o + 1] = v * scale;
      this.normals[o + 2] = w * scale;
      this.colours[o] = r;
      this.colours[o + 1] = g;
      this.colours[o + 2] = b;
    }
    this.vertices += count;
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    const size = this.vertices * 3;
    g.setIndex(new THREE.BufferAttribute(this.indices.slice(0, this.count), 1));
    g.setAttribute('position', new THREE.BufferAttribute(this.positions.slice(0, size), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.normals.slice(0, size), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.colours.slice(0, size), 3));
    const mesh = new THREE.Mesh(g, paint);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

const signs = new Map<string, THREE.MeshBasicMaterial>();
function lettering(text: string) {
  let material = signs.get(text);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#efe3bd';
    ctx.font = 'bold 102px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 101, 480);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    material = new THREE.MeshBasicMaterial({ map, alphaTest: 0.45 });
    material.onBeforeCompile = linkSky;
    signs.set(text, material);
  }
  return material;
}

export function buildSite(site: Site) {
  const root = new THREE.Group(), detail = new THREE.Group();
  root.position.set(site.x, site.y + (site.kind === 'observatory' ? 28 : 0), site.z);
  root.rotation.set(0, site.yaw, site.pitch ?? 0, 'YXZ');
  root.add(detail);
  const rotors: THREE.Mesh[] = [];
  // `trim` is dropped far away, `main` is kept up to the view distance.
  const main = new Batch(), trim = new Batch(), solid = new Batch();
  const matrix = new THREE.Matrix4(), angles = new THREE.Euler(), size = new THREE.Vector3();
  // A leaning building is drawn upright in its own frame, then tilted around its base.
  let frame: THREE.Matrix4 | null = null;
  // These pieces are only there for the collisions, or until the models are loaded.
  let replaced = false;
  const standIn = (draw: () => void) => {
    replaced = hasSiteModels();
    draw();
    replaced = false;
  };
  const model = (pack: Pack, base: string, x = 0, y = 0, z = 0, yaw = 0) => {
    if (!hasSiteModels()) return;
    const object = siteModel(pack, base);
    if (frame) object.applyMatrix4(frame);
    else {
      object.position.set(x, y, z);
      object.rotation.y = yaw;
    }
    root.add(object);
  };
  const piece = (batch: Batch, shape: THREE.BufferGeometry, c: number, x: number, y: number, z: number,
    w: number, h: number, l: number, rx = 0, rz = 0, ry = 0, collides = false) => {
    matrix.makeRotationFromEuler(angles.set(rx, ry, rz, 'YXZ')).scale(size.set(w, h, l)).setPosition(x, y, z);
    if (frame) matrix.premultiply(frame);
    if (!replaced) batch.add(shape, matrix, c);
    if (collides) solid.add(shape, matrix);
  };
  const block = (c: number, x: number, y: number, z: number, w: number, h: number, l: number, rx = 0, rz = 0, ry = 0) =>
    piece(main, cube, c, x, y, z, w, h, l, rx, rz, ry, true);
  const line = (c: number, x: number, y: number, z: number, w: number, h: number, l: number, rx = 0, rz = 0, ry = 0) =>
    piece(trim, cube, c, x, y, z, w, h, l, rx, rz, ry);
  const tank = (c: number, x: number, y: number, z: number, d: number, h: number, rx = 0, rz = 0) =>
    piece(main, drum, c, x, y, z, d, h, d, rx, rz, 0, true);
  let index = 0;
  const roll = () => random(++index, 0, site.seed);
  const accent = [red, blue, rust, ochre][site.seed % 4];
  const sign = (text: string, x: number, z: number, y: number, w: number, c: number) => {
    block(iron, x, y / 2 - 0.3, z, 0.32, y + 0.6, 0.32);
    block(c, x, y, z, w, w * 0.31, 0.38);
    for (const dir of [-1, 1]) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, w * 0.24), lettering(text));
      label.position.set(x, y, z + dir * 0.2);
      label.rotation.y = dir < 0 ? Math.PI : 0;
      detail.add(label);
      line(cream, x, y + dir * w * 0.14, z, w, 0.06, 0.42);
    }
  };
  const shed = (x: number, z: number, w = 9, l = 13, h = 4, c = concrete) => {
    block(c, x, h / 2 - 0.25, z, w, h + 0.5, l);
    block(iron, x, h, z, w + 0.7, 0.28, l + 0.7, 0.022);
    for (const dir of [-1, 1]) {
      line(accent, x + dir * w / 2, h - 0.55, z, 0.12, 0.42, l);
      for (let k = -l / 2 + 2; k < l / 2; k += 3.6) {
        const door = k < 2.1 - l / 2;
        line(door ? iron : glass, x + dir * w / 2, door ? 1.25 : 1.85, z + k, 0.15, door ? 2.5 : 1.36, 1.72);
        if (roll() < 0.42) line(rust, x + dir * (w / 2 + 0.1), 1.9, z + k, 0.1, 0.26, 2.15, 0.4);
      }
    }
    line(glass, x, h * 0.5, z, w * 0.7, h * 0.32, l + 0.08);
    if (roll() < 0.6) block(rust, x + w * 0.25, h + 0.5, z, 1.6, 1, 2);
  };
  const wreck = (x: number, z: number, base = 'wreck__rusty') => {
    model('wreck', base, x, 0, z);
    standIn(() => {
      block(iron, x, 0.49, z, 2.5, 0.57, 6.4, -0.07);
      block(rust, x, 1.51, z + 1.85, 2.54, 2.25, 2.28, -0.1);
      line(glass, x, 2, z + 1.87, 2.6, 0.78, 2.4, -0.1);
      block(accent, x, 1.23, z - 1.2, 2.5, 1.2, 3.8, -0.07);
      line(iron, x, 1.8, z - 1.2, 2.16, 0.32, 3.42, -0.07);
      for (const side of [-1, 1]) for (const axle of [-2, 2]) {
        piece(trim, drum, iron, x + side * 1.2, 0.39 + axle * 0.07, z + axle, 1.1, 0.46, 1.1, 0, halfPi);
        line(ochre, x + side * 0.82, 1.24, z + 3.1, 0.5, 0.28, 0.12);
      }
    });
  };
  const apron = (x: number, z: number, w: number, l: number) => {
    block(tar, x, -0.19, z, w, 0.45, l);
    for (let i = 0; i < l / 4; i++) line(cream, x, 0.046, z - l / 2 + i * 4, w * 0.56, 0.02, 0.12);
  };
  const tower = (x: number, z: number) => {
    block(concrete, x, 7, z, 4, 15, 4);
    block(iron, x, 14, z, 8, 1, 8);
    block(glass, x, 16, z, 7, 3, 7);
    block(cream, x, 17.7, z, 8.4, 0.5, 8.4);
    line(red, x, 20, z, 0.18, 5, 0.18);
  };
  // A gutted tower, turned and leaning, with slabs at its foot.
  const ruin = (x: number, z: number, lean: number, toward: number) => {
    const tower = Math.floor(roll() * TOWERS.length), [w, h, l] = TOWERS[tower];
    // Sink the base so the raised edge of a leaning building stays in the ground.
    const sink = Math.max(w, l) / 2 * Math.sin(lean) + 0.3;
    const yaw = Math.floor(roll() * 4) * halfPi + roll() * 0.24 - 0.12;
    frame = new THREE.Matrix4().makeRotationY(toward)
      .multiply(new THREE.Matrix4().makeRotationZ(lean))
      .multiply(new THREE.Matrix4().makeRotationY(yaw - toward))
      .setPosition(x, -sink, z);
    model('ruins', `tower${tower}`);
    standIn(() => block(concrete, 0, h / 2, 0, w * 0.96, h, l * 0.96));
    frame = null;
    // Mostly on the side it leans to (local -X once turned by `toward`).
    for (let k = 0, count = lean > 0.04 ? 6 : 3; k < count; k++) {
      const a = toward + Math.PI + roll() * 1.4 - 0.7, r = Math.max(w, l) / 2 + roll() * 5;
      block(roll() < 0.5 ? plaster : concrete, x + Math.cos(a) * r, 0.2, z - Math.sin(a) * r,
        1 + roll() * 2.4, 0.3 + roll() * 0.4, 1 + roll() * 2, roll() * 0.7 - 0.35, roll() * 0.7 - 0.35, roll() * 3);
    }
  };
  const kind = site.kind;
  switch (kind) {
    case 'fuel': {
      // The front faces -X. Boxes in the axes of the source file: [from, to] across, up, and towards the road.
      model('station', 'station');
      const box = (c: number, x: number[], y: number[], z: number[]) => block(c, -3 - (z[0] + z[1]) / 2, 0.05 + (y[0] + y[1]) / 2, (x[0] + x[1]) / 2,
        z[1] - z[0], y[1] - y[0], x[1] - x[0]);
      standIn(() => {
        box(tar, [-18, 18], [-0.4, 0], [-9.9, 15]);
        box(cream, [-9, 8.2], [-0.4, 4.6], [-13, -6]);
        box(rust, [-10, 3.6], [4.35, 5.2], [-1.7, 5.05]);
        for (const x of [-6.5, 0.1]) box(rust, [x - 0.25, x + 0.25], [0, 4.4], [1.35, 1.85]);
        box(concrete, [-9, 2.6], [-0.2, 0.19], [0.98, 2.22]);
        for (const x of [-7.95, -5.05, -1.3]) box(red, [x - 0.45, x + 0.45], [0, 2.1], [1.3, 1.9]);
        for (const [from, to] of [[-9.5, 4.4], [9.3, 15.4]]) box(concrete, [from, to], [-0.2, 0.15], [7.4, 9.3]);
        box(rust, [-7.7, -7.4], [0, 3.4], [8.1, 8.5]);
        box(rust, [-7.88, -7.24], [3.4, 6.3], [7.25, 9.2]);
        box(rust, [12, 12.35], [0, 8], [8.15, 8.5]);
        box(ochre, [-14.7, -12.5], [0, 1.28], [-9.8, -8.3]);
      });
      wreck(1.6, -13);
      break;
    }
    case 'motel':
    case 'rest':
    case 'checkpoint': {
      const motel = kind === 'motel';
      apron(-8, 0, 24, 36);
      shed(10, 0, 10, motel ? 41 : 23, motel ? 4.8 : 4, cream);
      sign(motel ? 'MOTEL' : kind === 'rest' ? 'PARK' : 'STOP', -21, -16, 8.5, 8, accent);
      if (kind === 'checkpoint') {
        block(cream, -9, 5.7, 0, 15, 0.68, 23);
        block(accent, -9, 6.12, 0, 15.1, 0.34, 23.1);
        for (const z of [-8, 0, 8]) block(iron, -9, 2.8, z, 0.45, 5.7, 0.45);
        tower(3, 19);
      } else {
        for (let k = 0; k < 4; k++) if (roll() < 0.69) wreck(-11, k * 8 - 12);
        tank(rust, 19, 5, 0, 3.5, 11);
      }
      wreck(0, -13);
      break;
    }
    case 'billboard': sign(roll() > 0.5 ? 'MIRAGE' : 'LAST GAS', 0, 0, 9, 13, accent); break;
    case 'sign': sign('80', 0, 0, 2.3, 2.1, red); break;
    case 'wreck': wreck(0, 0, 'wreck__crashed'); break;
    case 'power': {
      const pole = poleOf(site);
      frame = pole.frame;
      model('poles', pole.base);
      const along = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), scale = new THREE.Vector3();
      const from = new THREE.Vector3(), to = new THREE.Vector3(), middle = new THREE.Vector3();
      standIn(() => {
        for (const [x0, y0, z0, x1, y1, z1] of pole.posts) {
          const length = along.set(x1 - x0, y1 - y0, z1 - z0).length();
          turn.setFromUnitVectors(up, along.normalize());
          matrix.compose(middle.set(x0 + x1, y0 + y1, z0 + z1).multiplyScalar(0.5), turn, scale.set(0.27, length, 0.27)).premultiply(pole.frame);
          if (!replaced) main.add(cube, matrix, rust);
          solid.add(cube, matrix);
        }
      });
      frame = null;
      if (!site.next) break;
      const next = poleOf(site.next), { x, y, z, yaw } = site.next;
      const there = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z).multiply(next.frame)
        .premultiply(new THREE.Matrix4().makeRotationY(site.yaw).setPosition(site.x, site.y, site.z).invert());
      const forward = new THREE.Vector3(0, 0, 1), PIECES = 10;
      pole.hooks.forEach((hook, k) => {
        const slack = 1 + roll() * 0.7;
        if (roll() < 0.08) return; // fell long ago
        const a = new THREE.Vector3(...hook).applyMatrix4(pole.frame), b = new THREE.Vector3(...next.hooks[k]).applyMatrix4(there);
        const at = (t: number, v: THREE.Vector3) => v.lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t - 4 * slack * t * (1 - t));
        for (let i = 0; i < PIECES; i++) {
          at(i / PIECES, from);
          at((i + 1) / PIECES, to);
          const length = along.subVectors(to, from).length();
          turn.setFromUnitVectors(forward, along.normalize());
          trim.add(wire, matrix.compose(middle.addVectors(from, to).multiplyScalar(0.5), turn, scale.set(0.05, 0.05, length + 0.02)), 0x1b1917);
        }
      });
      break;
    }
    case 'barrier':
      block(concrete, 0, 0.39, 0, 0.75, 1.15, 6);
      for (const z of [-2, 0, 2]) line(ochre, 0, 0.6, z, 0.8, 0.58, 0.53, -0.38);
      break;
    case 'village':
    case 'base':
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
        if (!z || !x || roll() < 0.28) continue;
        shed(26 * x + roll() * 6, 26 * z, 9 + roll() * 8, 15, 4 + roll() * 3, kind === 'base' ? green : cream);
      }
      if (kind === 'base') for (const d of [-1, 1]) {
        tower(69 * d, 0);
        for (const side of [-1, 1]) block(green, d * 68, 1.4, side * 32, 1, 3, 48);
      }
      wreck(13, 14);
      break;
    case 'ruins':
      // Two crossing streets stay clear. The lean grows with the height, so tall ones look on the verge of falling.
      for (const x of [-58, -27, 27, 58]) for (const z of [-58, -27, 27, 58]) {
        if (Math.hypot(x, z) > 86 || roll() < 0.12) continue;
        const lean = roll() < 0.45 ? 0 : 0.03 + roll() * 0.12;
        ruin(x + roll() * 3 - 1.5, z + roll() * 3 - 1.5, lean, roll() * Math.PI * 2);
      }
      wreck(6, 33);
      wreck(-5, -40);
      break;
    case 'solar':
    case 'wind':
    case 'pump':
      for (const x of [-48, 0, 48]) for (const z of [-46, 0, 46]) {
        if (roll() < 0.16) continue;
        if (kind === 'solar') {
          for (let a = -1; a <= 1; a++) {
            block(iron, x, 1.4, z + a * 12, 1, 3, 1);
            block(glass, x, 3, z + a * 12, 32, 0.36, 8, 0.44);
            for (let i = -16; i <= 16; i += 4) line(concrete, x + i, 3.1, z + a * 12, 0.1, 0.51, 8, 0.44);
          }
        } else if (kind === 'pump') {
          block(iron, x, 3.5, z, 2, 8, 2);
          block(rust, x, 8, z, 13, 1, 1, 0, -0.29);
          block(ochre, x + 6, 6, z, 1.6, 4, 2);
          line(iron, x + 6, 2, z, 0.3, 5, 0.3);
          tank(rust, x - 8, 3, z, 4.5, 7);
        } else {
          tank(cream, x, 24, z, 2.3, 50);
          block(cream, x, 49, z, 3, 3, 7);
          const blades = new Batch();
          for (let i = 0; i < 3; i++) {
            const a = i * Math.PI * 2 / 3;
            piece(blades, cube, cream, -10 * Math.sin(a), 10 * Math.cos(a), 0, 1.25, 20, 0.5, 0, a);
            piece(blades, cube, red, -20 * Math.sin(a), 20 * Math.cos(a), 0, 1.1, 2, 0.5, 0, a);
          }
          const rotor = blades.mesh();
          rotor.position.set(x, 49, z + 4);
          rotor.rotation.z = roll() * 6;
          root.add(rotor);
          if (roll() < 0.6) rotors.push(rotor);
        }
      }
      break;
    case 'refinery':
      for (const x of [-48, -22, 22, 48]) {
        for (const z of [-38, 0, 38]) {
          const h = 7 + roll() * 22;
          tank(roll() > 0.4 ? concrete : rust, x, h * 0.5 - 0.25, z, 16, h + 0.5);
          piece(trim, drum, iron, x, h - 1, z, 16.3, 0.5, 16.3);
        }
        tank(iron, x, 22, 18, 3, 45);
        tank(red, x, 46, 18, 3.1, 4);
      }
      tank(rust, 0, 9, 18, 2, 104, 0, halfPi);
      break;
    case 'observatory':
      tank(concrete, 0, 9, 0, 28, 20);
      piece(main, globe, cream, 0, 19, 0, 28, 28, 28, 0, 0, 0, true);
      block(iron, 0, 25, 8, 4, 5, 24, 0.6);
      shed(30, 0);
      break;
    case 'airfield':
      tower(-49, 82);
      for (const z of [-124, -36, 52]) {
        for (const d of [-1, 1]) block(concrete, 49, 7, z + d * 27, 38, 15, 1);
        block(iron, 49, 15, z, 39, 1, 56);
        block(rust, 68, 7, z, 1, 15, 55);
      }
      for (let z = -300; z <= 300; z += 30) for (const d of [-1, 1]) line(ochre, d * 21, 0.4, z, 0.3, 1, 0.3);
      break;
    case 'boneyard':
      for (const x of [-50, 0, 50]) for (const z of [-29, 29]) {
        tank(concrete, x, 2, z, 6, 36, halfPi);
        block(accent, x, 7, z - 14, 1.1, 13, 5, -0.44);
        block(cream, x, 2, z, 39, 0.85, 6, 0, 0.13, 0.08);
        for (let i = -10; i < 15; i += 2) line(iron, x, 3, z + i, 5.9, 0.63, 0.94);
      }
      break;
    case 'port':
      for (const x of [-36, 36]) {
        block(rust, x, 2, 0, 14, 9, 47, -0.07, 0.26);
        block(cream, x - 2, 8, -11, 10, 6, 10, -0.07, 0.26);
        line(glass, x - 2, 9, -11, 10.2, 1, 10.2, -0.07, 0.26);
        block(iron, x - 4, 13, -11, 2, 13, 2, 0, 0.26);
        block(concrete, x / 2, 4, 0, 6, 1, 105);
        for (let z = -50; z <= 50; z += 10) block(iron, x / 2, 2, z, 1, 5, 1);
      }
      break;
    case 'oasis': {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(36, 36), water);
      pool.rotation.x = -halfPi;
      pool.position.y = -0.42;
      pool.receiveShadow = true;
      root.add(pool);
      for (let i = 0; i < 19; i++) {
        const a = roll() * 6.28, r = 32 + roll() * 20, h = 5 + roll() * 6;
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        tank(iron, x, h / 2 - 0.5, z, 0.57, h + 1);
        for (let j = 0; j < 9; j++) {
          const b = j * 2.4;
          const rise = j < 4 ? 1.2 : 0.38;
          piece(main, cube, j % 2 ? green : 0x839244, x + Math.sin(b), h + rise * 0.5, z + Math.cos(b), 0.85, 0.24, 2.32, -rise * 0.48, 0, b);
          piece(main, cube, j % 2 ? 0x778036 : 0x9ca354, x + Math.sin(b) * 2.7, h + rise - 0.63, z + Math.cos(b) * 2.7, 0.74, 0.19, 2.32, 0.66, 0, b);
        }
      }
      break;
    }
    case 'race':
      tower(59, -14);
      for (const x of [74, 105]) block(iron, x, 7, 0, 1, 15, 1);
      block(red, 89, 14, 0, 32, 2, 1);
      for (let i = 0; i < 16; i++) line(i % 2 ? cream : iron, 81 + i, 14, 0, 1, 1, 1.1);
      break;
    case 'mine':
      tower(0, 130);
      block(ochre, 0, -37, 0, 9, 11, 9);
      break;
    case 'jumps':
      for (const x of [-40, 40]) for (const z of [-35, 35]) block(red, x, 4, z, 0.44, 9, 0.44);
      break;
    case 'dam':
      for (const x of [-35, 35]) block(concrete, x, 17, 0, 56, 36, 15, 0.18);
      block(concrete, 0, 34, -3, 130, 4, 17);
      for (let x = -60; x <= 60; x += 12) if (x) block(iron, x, 16, 6, 4, 34, 5, 0.2);
      tower(28, -24);
      break;
    case 'canal':
      for (const z of [-40, 40]) {
        block(concrete, 0, 1, z, 64, 1.4, 10);
        for (const d of [-1, 1]) block(concrete, d * 15, -3, z, 2, 8, 8);
      }
      break;
    case 'bridge':
    case 'broken': {
      const broken = kind === 'broken';
      for (const d of [-1, 1]) {
        const end = broken ? 19 : 0, span = 42 - end;
        block(tar, 0, -0.6, d * (42 + end) / 2, 15, 1.28, span);
        if (broken) block(tar, 0, 0.44, d * 12, 15, 1.2, 14.2, d * 0.14);
        for (const side of [-1, 1]) {
          block(concrete, side * 7, 0.4, d * (42 + end) / 2, 0.48, 1, span);
          block(concrete, side * 5, -6.5, d * 22, 2, 13, 4);
          line(cream, side * 5.9, 0.05, d * (42 + end) / 2, 0.15, 0.02, span);
        }
        for (let n = end + 4; n < 40; n += 7) line(ochre, 0, 0.05, d * n, 0.16, 0.02, 3.2);
        if (broken) for (let n = -6; n <= 6; n += 2) {
          line(iron, n, 1.25, d * 4.7, 0.12, 0.17, 1.6 + roll(), 0.25 * d);
          line(ochre, n, 1.84, d * 6.7, 1.3, 0.12, 0.5, d * 0.14);
        }
        if (broken) sign('JUMP', 9, d * 53, 5, 6, red);
      }
      break;
    }
    case 'tunnel':
      block(concrete, 0, 10, 0, 19, 6, 121);
      // The hill closes over the gallery, level with the banks shaped by the atlas on both sides.
      hill ??= hillOver();
      piece(main, hill, new THREE.Color(...groundColor(0, 0, 0.45, 0.4) as Triple).getHex(), 0, 0, 0, 1, 1, 1, 0, 0, 0, true);
      for (const d of [-1, 1]) {
        block(iron, d * 9, 3.5, 0, 2, 8, 122);
        // Head wall, and wings that hold the banks back.
        block(concrete, 0, 10.6, d * 60.6, 25, 7.4, 1.4);
        for (const side of [-1, 1]) block(concrete, side * 11.5, 4.4, d * 60.6, 5, 10, 1.4);
        for (let z = -60; z <= 60; z += 10) {
          line(ochre, d * 7.9, 1, z, 0.28, 1, 0.44);
          line(cream, d * 6, 6.93, z, 0.6, 0.2, 3);
        }
      }
      break;
    case 'rail':
      for (const d of [-1, 1]) line(iron, 0, 0.08, d * GAUGE, 210, 0.18, 0.12);
      for (let x = -104; x < 105; x += 2) line(rust, x, 0, 0, 0.44, 0.1, 2.6);
      for (let x = 27; x < 100; x += 19.2) {
        model('train', 'tankcar', x, 0.17, 0, roll() < 0.5 ? 0 : Math.PI);
        standIn(() => {
          tank(rust, x, 2.6, 0, 3.4, 16.2, 0, halfPi);
          for (const d of [-1, 1]) block(iron, x + d * 6.4, 0.7, 0, 3.4, 1.1, 2.4);
          block(iron, x, 1.1, 0, 18.6, 0.4, 0.8);
        });
      }
      break;
    case 'track': {
      // One piece of an endless line, along local X, in step with the rails of the 'rail' crossing.
      const length = site.length ?? 64;
      for (const d of [-1, 1]) piece(main, cube, iron, 0, 0.08, d * GAUGE, length + 0.04, 0.18, 0.12);
      for (let x = -length / 2 + 1; x < length / 2; x += 2) line(rust, x, 0, 0, 0.44, 0.1, 2.6);
      break;
    }
    case 'portal': {
      // A gallery running into the hill along local +X, blocked by a rockfall further in.
      const shade = 0x120e0c;
      for (const d of [-1, 1]) {
        block(concrete, 17, 2.8, d * 3.6, 36, 7.6, 1);
        block(concrete, -1.5, 1.6, d * 5.6, 1.4, 5.2, 4);
      }
      block(concrete, 17, 6.7, 0, 36, 1, 8.2);
      block(concrete, -1.2, 7.4, 0, 1.2, 1.6, 9.4);
      block(shade, 20, 3, 0, 1, 7, 6.4);
      for (const d of [-1, 1]) line(shade, 9, 3, d * 3.06, 21, 6.4, 0.06);
      for (const d of [-1, 1]) piece(main, cube, iron, 9, 0.08, d * GAUGE, 22, 0.18, 0.12);
      break;
    }
    case 'pipeline': {
      // Same height and pipe as the 'pipe' crossing, on H-frames the truck can drive through.
      const length = site.length ?? 58, h = 7;
      tank(rust, 0, h + 1, 0, 2.3, length + 0.06, 0, halfPi);
      for (const x of [-length / 2, length / 2]) piece(main, drum, iron, x, h + 1, 0, 2.54, 0.47, 2.54, 0, halfPi);
      for (const x of [-length / 4, length / 4]) {
        for (const d of [-1, 1]) block(iron, x, (h - 0.6) / 2, d * 2.6, 0.45, h + 0.4, 0.45);
        block(iron, x, h - 0.05, 0, 0.5, 0.4, 5.8);
      }
      break;
    }
    case 'pipe':
    case 'aqueduct':
    case 'interchange': {
      const pipe = kind === 'pipe', road = kind === 'interchange';
      const h = pipe ? 7 : road ? 8 : 17;
      for (const d of [-1, 1]) for (const x of [17, 46, 75]) block(concrete, d * x, h / 2 - 0.6, 0, 3, h + 1, pipe ? 3 : 8);
      if (pipe) {
        tank(rust, 0, h + 1, 0, 2.3, 180, 0, halfPi);
        for (let x = -90; x <= 90; x += 15) piece(trim, drum, iron, x, h + 1, 0, 2.54, 0.47, 2.54, 0, halfPi);
      } else {
        block(road ? tar : concrete, 0, h, 0, 178, 2, road ? 14 : 9);
        if (!road) for (const d of [-1, 1]) block(concrete, 0, h + 2, d * 4, 178, 3, 1);
        else for (const d of [-1, 1]) block(tar, d * 124, 3.5, 0, 71, 2, 14, 0, -d * 0.128);
      }
      break;
    }
    default: kind satisfies never;
  }
  if (main.count) root.add(main.mesh());
  if (trim.count) detail.add(trim.mesh());
  const reach = kind === 'power' ? 260 : 320 + site.radius; // cables are thinner than a pixel further away
  return {
    root, vertices: solid.positions.slice(0, solid.vertices * 3), indices: solid.indices.slice(0, solid.count),
    update(distance: number, time: number) {
      detail.visible = distance < reach;
      for (let i = 0; i < rotors.length; i++) rotors[i].rotation.z = time * (0.25 + 0.04 * i) + i;
    },
    dispose() {
      root.removeFromParent();
      root.traverse(o => { if (o instanceof THREE.Mesh && !o.userData.shared) o.geometry.dispose(); });
    },
  };
}
