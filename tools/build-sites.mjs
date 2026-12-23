// Scenery from four Sketchfab packs (CC BY, assets/sketchfab/CREDITS.md): gas station, utility poles, ruined towers, tank car.
// The two largest sources are not in git, fetch them again with: node tools/sketchfab.mjs get <uid>
//   723841490e264be39b2e3ca8e0a1df87 (gas station), 920706502b7b4bdf8641c02d453d9fb1 (tank car)
//
//   node tools/build-sites.mjs [station|poles|ruins|train|pyramid…]
//
// One file per pack in public/models/sites/, with nodes `<name>__near`, `<name>__mid` and `<name>__far`.
import sharp from 'sharp';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { pieces } from './pieces.mjs';
import { blank, byMaterial, compact, filter, merge, painted, photograph, pictured, read, reduce, simplify, visible, weld, write } from './site-mesh.mjs';

/** The packs look towards +Z, the sites of the game open on -X. */
const TURN = new Matrix4().makeRotationY(-Math.PI / 2);

/**
 * Far away a tower is a box with a picture of itself on each side, holes included: fewer triangles only tear the storeys.
 * The pictures of all towers share one image.
 */
async function facades(towers) {
  const [W, H, COLUMNS] = [128, 256, 8], width = W * COLUMNS, height = H * Math.ceil(towers.length * 4 / COLUMNS);
  const source = await sharp(towers[0].material.getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const canvas = blank(width, height), { pixels } = canvas;
  const boxes = towers.map((p, tower) => {
    const half = [0, 1, 2].map((k) => { let m = 0; for (let i = k; i < p.position.length; i += 3) m = Math.max(m, Math.abs(p.position[i])); return m; });
    const box = { material: null, position: [], normal: [], uv: [], index: [] };
    for (let side = 0; side < 4; side++) {
      const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side]; // the side looks towards (s, c) in XZ, its right is (c, -s)
      const across = side % 2 ? half[2] : half[0], out = side % 2 ? half[0] : half[2], cell = tower * 4 + side;
      const [x0, y0] = [cell % COLUMNS * W, Math.floor(cell / COLUMNS) * H];
      const flat = Array.from({ length: p.position.length / 3 }, (_, i) => {
        const [x, y, z] = p.position.subarray(i * 3, i * 3 + 3);
        return [((x * c - z * s) / across / 2 + 0.5) * W, (1 - y / half[1]) * H, x * s + z * c];
      });
      photograph(canvas, p, flat, { x: x0, y: y0, w: W, h: H }, source, (near) => 1 - 0.5 * Math.min(1, Math.max(0, (out - near - 1.2) / 5))); // rooms are dark
      const base = box.position.length / 3;
      for (const [r, up] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        box.position.push(r * across * c + out * s, up * half[1], -r * across * s + out * c);
        box.normal.push(s, 0, c);
        box.uv.push((x0 + 0.5 + (r + 1) / 2 * (W - 1)) / width, (y0 + 0.5 + (1 - up) * (H - 1)) / height);
      }
      box.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return { position: new Float32Array(box.position), normal: new Float32Array(box.normal), uv: new Float32Array(box.uv), index: new Uint32Array(box.index) };
  });
  // Empty pixels take the average colour, or their black would show around the holes.
  const mean = [0, 1, 2].map((k) => { let sum = 0, n = 0; for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3]) { sum += pixels[i + k]; n++; } return sum / n; });
  for (let i = 0; i < pixels.length; i += 4) if (!pixels[i + 3]) mean.forEach((c, k) => { pixels[i + k] = c; });
  const material = await pictured('Facades', canvas, 'MASK');
  return boxes.map((box) => ({ ...box, material }));
}

const BUILDS = {
  /** Its front faces -X, on the apron where the access tracks arrive. */
  async station() {
    const parts = (await read('abandoned-gas-station-723841', new Matrix4().makeTranslation(-3, 0.05, 0).multiply(TURN)))
      .filter((p) => !/^Ground_Dirt/.test(p.name)); // the desert is the ground
    // No second road: its paint fills slots of the asphalt, so it becomes asphalt.
    const asphalt = parts.find((p) => p.material.getName() === 'GS_Asphalt').material;
    for (const p of parts.filter((p) => /^Ground_Asphalt/.test(p.name) && /Line/.test(p.material.getName()))) {
      parts.push({ ...filter(p, (c) => c.x <= -13), material: asphalt, uv: Float32Array.from({ length: p.uv.length }, (_, i) => p.position[(i >> 1) * 3 + i % 2 * 2] / 4) });
      p.index = filter(p, (c) => c.x > -13).index;
    }
    const near = byMaterial(parts).map((p) => simplify(p, p.index.length / 3 * 0.45, 0.006));
    const all = weld(merge(await Promise.all(parts.map(painted))));
    await write('station', { station: { levels: [near, [reduce(all, 12000, 0.12)], [reduce(all, 1500, 0.6)]] } }, {
      normals: ['GS_Asphalt', 'GS_Concrete', 'GS_Wall', 'GS_Corrugated', 'GS_Rust', 'GS_PaintRW', 'GS_RollDoor', 'GS_Roof'],
      ceilings: [0.5, 0.58, 0.7],
      big: ['GS_Asphalt', 'GS_Concrete', 'GS_Wall', 'GS_Store', 'GS_PriceSign', 'GS_PumpPanel', 'GS_Brand', 'GS_RollDoor'],
    });
  },

  /** The line runs along Z. `posts` (collisions) and `hooks` (cables) are in the axes of the model. */
  async poles() {
    const SCALE = 1.35, models = {};
    // Middle of each pole in the pack: along the line, across it.
    const PLACES = { 1: [-18.95, 0.89], 2: [24.07, 0.89], 3: [8.45, 0.89], 4: [-4.385, 0.89], 5: [24.14, -12.34], 6: [8.45, -12.36], 7: [-4.97, -12.33] };
    for (const [id, [x, z]] of Object.entries(PLACES)) {
      const base = TURN.clone().scale(new Vector3(SCALE, SCALE, SCALE)).multiply(new Matrix4().makeTranslation(-x, 0, -z));
      const [pole] = (await read('abandoned-street-lights-pack-c853ec', base)).filter((p) => p.name.startsWith(`pillar_0${id}`));
      const points = Array.from({ length: pole.position.length / 3 }, (_, i) => new Vector3().fromArray(pole.position, i * 3));
      const posts = [], insulators = [];
      const round = (v) => v.toArray().map((c) => Math.round(c * 100) / 100);
      for (const triangles of pieces(points, pole.index, 3)) {
        const own = triangles.flat().map((i) => points[i]).sort((a, b) => a.y - b.y);
        const height = own.at(-1).y - own[0].y;
        const middle = (list) => list.reduce((s, v) => s.add(v), new Vector3()).divideScalar(list.length);
        if (height > 5) posts.push([...round(middle(own.slice(0, 24))), ...round(middle(own.slice(-24)))]);
        else if (triangles.length === 44 && height < 0.2 * SCALE && own.every((v) => v.distanceTo(own[0]) < 0.3)) insulators.push(middle(own));
      }
      // Four wires on the top arm and two on the next one, from left to right.
      insulators.sort((a, b) => b.y - a.y);
      const row = (y) => insulators.filter((v) => Math.abs(v.y - y) < 0.15 && v.z < insulators[0].z + 0.2 && v.z > insulators[0].z - 0.2).sort((a, b) => a.x - b.x);
      const top = row(insulators[0].y), next = row(insulators.find((v) => v.y < insulators[0].y - 0.3)?.y ?? NaN);
      const at = (list, shares) => shares.map((s) => round(list[Math.round(s * (list.length - 1))]));
      const hooks = [...at(top, [0, 0.29, 0.71, 1]), ...(next.length ? at(next, [0, 1]) : at(top, [0.14, 0.86]))];
      const lite = weld(await painted(pole));
      models[`pole${id}`] = { extras: { posts, hooks }, levels: [[pole], [reduce(weld(pole), 300, 0.06)], [reduce(lite, 150, 0.12)]] };
    }
    await write('poles', models, { normals: ['pillars'], big: ['pillars'] });
  },

  async ruins() {
    const SCALE = 5.6, models = {}; // storeys of about 2.8 m
    const parts = await read('ruined-buildings-pack-free-download-690edb', new Matrix4().makeScale(SCALE, SCALE, SCALE));
    for (const p of parts) {
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      p.position.forEach((c, k) => { low[k % 3] = Math.min(low[k % 3], c); high[k % 3] = Math.max(high[k % 3], c); });
      const middle = low.map((c, k) => k === 1 ? c : (c + high[k]) / 2);
      p.position = p.position.map((c, k) => c - middle[k % 3]);
      p.size = low.map((c, k) => Math.round((high[k] - c) * 10) / 10);
    }
    const boxes = await facades(parts);
    parts.forEach((p, i) => {
      console.log(`tower${i}`, p.size.join(' × ')); // TOWERS in src/sites.ts
      models[`tower${i}`] = { levels: [[simplify(visible(p), 1000, 0.04)], null, [boxes[i]]] };
    });
    await write('ruins', models, { big: ['Facades'], tint: [1.12, 1, 0.86], ceilings: [0.2, 0.24, 0.3] });
  },

  /** A raw scan of 2.5 million triangles, with the ground around it. Lies along X, wheels on y = 0. */
  async train() {
    const raw = await read('abandoned-train-car-free-raw-scan-920706');
    const base = new Matrix4().makeRotationY(Math.PI / 2 - TRAIN.yaw).multiply(new Matrix4().makeTranslation(-TRAIN.x, -TRAIN.rail, -TRAIN.z)).premultiply(new Matrix4().makeScale(TRAIN.scale, TRAIN.scale, TRAIN.scale));
    let car = weld(merge(raw), 1e-4);
    car = simplify(car, 300000, 0.004);
    const v = new Vector3();
    for (let i = 0; i < car.position.length; i += 3) {
      v.fromArray(car.position, i).applyMatrix4(base).toArray(car.position, i);
      v.fromArray(car.normal, i).transformDirection(base).toArray(car.normal, i);
    }
    const texture = car.material.getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const colorAt = (i) => {
      const x = Math.min(info.width - 1, Math.max(0, Math.floor(car.uv[i * 2] * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(car.uv[i * 2 + 1] * info.height)));
      return data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3);
    };
    // The ground goes, and what the scan made out of the sky above the tank.
    car = filter(car, (c, t) => {
      if (c.y < 0.03 || Math.abs(c.z) > 2 || (c.y < 0.5 && (Math.abs(c.z) > 1.25 || Math.abs(c.x) < 5.2))) return false;
      if (c.y < TRAIN.top) return true;
      if (c.y > TRAIN.top + 0.7) return false;
      const [r, g, b] = colorAt(car.index[t]);
      return b < r * 0.86 && r < 225;
    });
    // On the upper half of the tank, patches of sky and holes become rust again.
    const patch = new Uint8Array(info.width * info.height);
    for (let t = 0; t < car.index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => car.index[t + k]);
      if (Math.min(car.position[a * 3 + 1], car.position[b * 3 + 1], car.position[c * 3 + 1]) < TRAIN.axis + 0.2) continue;
      const [p, q, r] = [a, b, c].map((i) => [car.uv[i * 2] * info.width, car.uv[i * 2 + 1] * info.height]);
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      for (let y = Math.floor(Math.min(p[1], q[1], r[1])) - 1; y <= Math.max(p[1], q[1], r[1]) + 1; y++) for (let x = Math.floor(Math.min(p[0], q[0], r[0])) - 1; x <= Math.max(p[0], q[0], r[0]) + 1; x++) {
        const u = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / area, w = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / area;
        if (u > -0.3 && w > -0.3 && u + w < 1.3 && x >= 0 && y >= 0 && x < info.width && y < info.height) patch[y * info.width + x] = 1;
      }
    }
    for (let i = 0; i < patch.length; i++) {
      if (!patch[i]) continue;
      const [r, g, b] = data.subarray(i * 3, i * 3 + 3), light = (r + g + b) / 3;
      const sky = Math.min(1, Math.max(0, (b / Math.max(1, r) - 0.9) / 0.1)), hole = Math.min(1, Math.max(0, (40 - light) / 15)), wrong = Math.max(sky, hole);
      const grain = 0.86 + 0.28 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.5 + 0.14 * Math.sin((i % info.width) * 0.21) * Math.sin(Math.floor(i / info.width) * 0.13);
      [150, 86, 58].forEach((c, k) => { data[i * 3 + k] = Math.round(data[i * 3 + k] * (1 - wrong) + c * grain * wrong); });
    }
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const i of car.index) for (let k = 0; k < 3; k++) { const c = car.position[i * 3 + k]; low[k] = Math.min(low[k], c); high[k] = Math.max(high[k], c); }
    console.log('wagon', low.map((c) => c.toFixed(2)).join(' '), '→', high.map((c) => c.toFixed(2)).join(' '));
    // The scan comes with its image in thousands of crumbs, which no simplified mesh can use: take new pictures from five sides.
    const solid = compact(car), PIXELS = 49, [L, T, D] = low.map((c, k) => Math.ceil((high[k] - c) * PIXELS) + 2);
    const VIEWS = [ // towards the viewer, then right and up in the picture
      { cell: { x: 0, y: 0, w: L, h: T }, out: [2, 1], right: [0, 1], up: [1, 1] },
      { cell: { x: 0, y: T, w: L, h: T }, out: [2, -1], right: [0, -1], up: [1, 1] },
      { cell: { x: 0, y: 2 * T, w: L, h: D }, out: [1, 1], right: [0, 1], up: [2, -1] },
      { cell: { x: 0, y: 2 * T + D, w: D, h: T }, out: [0, 1], right: [2, -1], up: [1, 1] },
      { cell: { x: D, y: 2 * T + D, w: D, h: T }, out: [0, -1], right: [2, 1], up: [1, 1] },
    ];
    const canvas = blank(1024, Math.max(1024, 3 * T + D)), { pixels } = canvas;
    const along = (p, i, [axis, sign]) => 1 + PIXELS * (sign > 0 ? p.position[i * 3 + axis] - low[axis] : high[axis] - p.position[i * 3 + axis]);
    for (const { cell, out: towards, right, up } of VIEWS) {
      const flat = Array.from({ length: solid.position.length / 3 }, (_, i) => [along(solid, i, right), cell.h - along(solid, i, up), along(solid, i, towards)]);
      photograph(canvas, solid, flat, cell, { data, info }, () => 1);
    }
    for (let pass = 0; pass < 12; pass++) { // colours spread into the empty pixels
      const before = Buffer.from(pixels);
      for (let i = 0; i < pixels.length; i += 4) {
        if (before[i + 3]) continue;
        const near = [i - 4, i + 4, i - canvas.width * 4, i + canvas.width * 4].filter((j) => before[j + 3]);
        if (!near.length) continue;
        for (let k = 0; k < 3; k++) pixels[i + k] = near.reduce((n, j) => n + before[j + k], 0) / near.length;
        pixels[i + 3] = 255;
      }
    }
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
    const material = await pictured('Wagon', canvas, 'OPAQUE');
    const plain = weld({ ...solid, color: new Float32Array(solid.position.length).fill(0.5) }, 0.002);
    const levels = [simplify(plain, 22000, 0.03, ['Prune'], 0.5), reduce(plain, 5000, 0.2), reduce(plain, 700, 0.6)].map((p) => {
      // Each triangle uses the picture it faces.
      const ids = new Map(), out = { material, position: [], normal: [], uv: [], index: [] };
      const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
      for (let t = 0; t < p.index.length; t += 3) {
        [a, b, c].forEach((v, k) => v.fromArray(p.position, p.index[t + k] * 3));
        const n = b.sub(a).cross(c.sub(a)).normalize().toArray();
        const score = VIEWS.map(({ out: [axis, sign] }, i) => n[axis] * sign * (i > 2 ? 0.8 : 1)), view = score.indexOf(Math.max(...score)), { cell, right, up } = VIEWS[view];
        for (let k = 0; k < 3; k++) {
          const i = p.index[t + k], key = `${i},${view}`;
          if (!ids.has(key)) {
            ids.set(key, ids.size);
            out.position.push(...p.position.subarray(i * 3, i * 3 + 3));
            out.normal.push(...p.normal.subarray(i * 3, i * 3 + 3));
            out.uv.push((cell.x + along(p, i, right)) / canvas.width, (cell.y + cell.h - along(p, i, up)) / canvas.height);
          }
          out.index.push(ids.get(key));
        }
      }
      return [{ material, position: new Float32Array(out.position), normal: new Float32Array(out.normal), uv: new Float32Array(out.uv), index: new Uint32Array(out.index) }];
    });
    await write('train', { tankcar: { levels } }, { big: ['Wagon'] });
  },

  /** A drone scan, lit from one side, with sky on its edges. Stands on y = 0, its sides face the axes. */
  async pyramid() {
    const { apex, up, ground, scale, slope } = PYRAMID;
    const base = new Matrix4().makeScale(scale, scale, scale).multiply(new Matrix4().makeTranslation(0, apex[1] - ground, 0))
      .multiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(...up).normalize(), new Vector3(0, 1, 0))))
      .multiply(new Matrix4().makeTranslation(-apex[0], -apex[1], -apex[2]));
    const raw = merge(await read('pyramid-of-menkaure-giza-pyramid-complex-egypt-b03835', base));
    const top = (apex[1] - ground) * scale, [c, s] = [Math.cos(slope), Math.sin(slope)], half = top * c / s;
    // The four sides, each with the way out, then right and up in its picture.
    const SIDE = 1024, long = top / s, wide = (half + 2) * 2, pixels = SIDE / wide;
    const sides = [0, 1, 2, 3].map((k) => {
      const turn = k * Math.PI / 2, x = Math.sin(turn), z = Math.cos(turn);
      return { x0: k % 2 * SIDE, y0: (k >> 1) * SIDE, out: new Vector3(x * s, c, z * s), right: new Vector3(z, 0, -x), up: new Vector3(-x * c, s, -z * c) };
    });
    const place = (side, v) => [(v.dot(side.right) + wide / 2) * pixels, SIDE - 24 - (v.dot(side.up) + half * c) * pixels, v.dot(side.out)];
    const beyond = (v) => Math.max(...sides.map((side) => v.dot(side.out))) - top * c;
    // Without the rubble and the plateau around it.
    const solid = compact(filter(raw, (at) => at.y > -1.5 && beyond(at) < 1.6));
    const source = await sharp(raw.material.getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const canvas = blank(SIDE * 2, SIDE * 2), points = Array.from({ length: solid.position.length / 3 }, (_, i) => new Vector3().fromArray(solid.position, i * 3));
    for (const side of sides) photograph(canvas, solid, points.map((v) => place(side, v)), { x: side.x0, y: side.y0, w: SIDE, h: SIDE }, source, () => 1);
    await cleanStone(canvas, sides, SIDE, long * pixels, half * pixels);
    const material = await pictured('Limestone', canvas, 'OPAQUE');
    // Behind the lowest courses, closes the gaps left by the rubble.
    const inner = half - 1.2, high = 9;
    const plain = weld({ ...solid, color: new Float32Array(solid.position.length).fill(0.5) }, 0.004);
    const levels = [simplify(plain, 34000, 0.35, ['Prune'], 0.6), reduce(plain, 6000, 0.7), reduce(plain, 500, 2.5)].map((p, level) => {
      const ids = new Map(), out = { material, position: [], normal: [], uv: [], index: [] }, [d, e, f] = [new Vector3(), new Vector3(), new Vector3()];
      const push = (key, v, n, side) => {
        if (!ids.has(key)) {
          ids.set(key, ids.size);
          const [x, y] = place(side, v);
          out.position.push(...v.toArray()); out.normal.push(...n);
          out.uv.push((side.x0 + Math.min(SIDE - 2, Math.max(2, x))) / canvas.width, (side.y0 + Math.min(SIDE - 2, Math.max(2, y))) / canvas.height);
        }
        out.index.push(ids.get(key));
      };
      for (let t = 0; t < p.index.length; t += 3) {
        const corners = [d, e, f].map((v, k) => v.fromArray(p.position, p.index[t + k] * 3)), middle = d.clone().add(e).add(f);
        const k = sides.reduce((best, side, n) => middle.dot(side.out) > middle.dot(sides[best].out) ? n : best, 0);
        corners.forEach((v, n) => { const i = p.index[t + n]; // Few triangles cannot carry the relief of the blocks: far away the side is plain, the picture does the rest.
          push(`${i},${k}`, v, new Vector3().fromArray(p.normal, i * 3).lerp(sides[k].out, level / 2).normalize().toArray(), sides[k]); });
      }
      sides.forEach((side, k) => {
        const at = (across, y, reach) => side.right.clone().multiplyScalar(across * reach).add(new Vector3(side.out.x / s * reach, y, side.out.z / s * reach));
        const lower = inner + 2 * c / s, upper = inner - high * c / s;
        const quad = [at(-1, -2, lower), at(1, -2, lower), at(1, high, upper), at(-1, high, upper)];
        for (const n of [0, 1, 2, 0, 2, 3]) push(`foot${k},${n}`, quad[n], side.out.toArray(), side);
      });
      return [{ material, position: new Float32Array(out.position), normal: new Float32Array(out.normal), uv: new Float32Array(out.uv), index: new Uint32Array(out.index) }];
    });
    console.log('pyramid', half.toFixed(2), 'm from the middle to a side,', top.toFixed(2), 'm high'); // PYRAMID in src/sites.ts
    await write('pyramid', { pyramid: { levels } }, { size: SIDE * 2 });
  },
};
/** Each picture of a side: stone instead of the sky along the edges, and the same light on the four of them. */
async function cleanStone({ pixels, width }, sides, size, long, half) {
  const TARGET = [178, 146, 108];
  for (const { x0, y0 } of sides) {
    const at = (x, y) => ((y0 + y) * width + x0 + x) * 4, foot = size - 24, good = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = at(x, y), reach = half * (1 - (foot - y) / long) - 5; // the last blocks before the edge mix with the sky
      good[y * size + x] = Number(pixels[i + 3] > 0 && pixels[i + 2] < pixels[i] * 0.93 && Math.abs(x - size / 2) < reach);
    }
    // Under the lowest courses, the ones above again.
    const full = (y) => { let n = 0; for (let x = 60; x < size - 60; x++) n += good[y * size + x]; return n > (size - 120) * 0.9; };
    let last = foot;
    while (last > size / 2 && !full(last)) last--;
    for (let y = last + 1; y < size; y++) for (let x = 0; x < size; x++) {
      const from = 2 * last - y;
      if (good[y * size + x] && y < foot) continue;
      for (let k = 0; k < 3; k++) pixels[at(x, y) + k] = pixels[at(x, from) + k];
      good[y * size + x] = good[from * size + x];
    }
    // The missing blocks are those of the same course, further in; above the last one, of the course below.
    for (let y = size - 1; y >= 0; y--) for (let x = 0; x < size; x++) {
      if (good[y * size + x]) continue;
      const way = x < size / 2 ? 1 : -1;
      let n = 1;
      while (n < size / 2 && !good[y * size + x + way * n]) n++;
      let from = n < size / 2 ? x + way * Math.min(2 * n, Math.abs(size / 2 - x)) : -1;
      if (from >= 0 && !good[y * size + from]) from = x + way * n;
      const j = from >= 0 ? at(from, y) : y < size - 1 ? at(x, y + 1) : at(size >> 1, size - 60);
      for (let k = 0; k < 3; k++) pixels[at(x, y) + k] = pixels[j + k];
    }
    // Only what is small is the stone: the rest is the light of that day.
    const copy = Buffer.alloc(size * size * 3);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let k = 0; k < 3; k++) copy[(y * size + x) * 3 + k] = pixels[at(x, y) + k];
    const light = await sharp(copy, { raw: { width: size, height: size, channels: 3 } }).blur(38).raw().toBuffer();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let k = 0; k < 3; k++) {
      const j = (y * size + x) * 3 + k, detail = copy[j] / Math.max(8, light[j]);
      pixels[at(x, y) + k] = Math.min(255, Math.round(TARGET[k] * detail ** 0.85));
    }
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
}
/** In the axes of the scan: its top, its vertical, the height of the plateau. Then metres per unit and the slope of the sides. */
const PYRAMID = { apex: [-26.85, 58.3, 6.0], up: [0.00718, 0.99995, 0.0075], ground: 11.4, scale: 1.34, slope: 51.57 * Math.PI / 180 };
/** In the axes of the scan: middle, turn that lays it along the track, top of the rails. Then in metres: axis and top of the tank. */
const TRAIN = { x: -0.17, z: 3.6, yaw: 0.0467, rail: -3.57, scale: 0.9, axis: 2.7, top: 4.5 };

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(BUILDS)) await BUILDS[name]();
