// The kit: vehicles, trains, aircraft, buildings and small things from CC0 catalogues (docs/assets-evenements.md).
// Their sources are not in git: assets/cc0/sources.json has the address and the SHA-256 of each one.
//
//   node tools/build-kit.mjs [places|props|vehicles|sky…]
//
// The catalogues have clean and pastel models. Here they lose their textures, keep one colour per panel, and get a wear value:
// src/kit.ts then draws all of them with a single material, which adds the rust and the dust.
// A few scans keep their pictures close by.
import { Euler, Matrix4, Vector3 } from 'three';
import sharp from 'sharp';
import { byMaterial, compact, merge, painted, read, reduce, simplify, weld, write } from './site-mesh.mjs';

const luma = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const hex = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const srgb = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

/** What a material is made of, from its name: colour (null keeps its own) and wear. */
const STUFF = [
  [/glass|window|windshield/i, 0x1b2528, 0.02],
  [/tire|tyre|rubber/i, 0x1c1a18, 0.12],
  [/chrome|alloy|hubcap|rim|metal/i, 0x6d675e, 0.55],
  [/charcoal|dark|gunmetal|black/i, 0x24211f, 0.35],
];

const images = new Map();
async function pixelsOf(material) {
  const image = material?.getBaseColorTexture()?.getImage();
  if (!image) return null;
  if (!images.has(image)) images.set(image, await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  return images.get(image);
}

/** One colour for each triangle, sampled in the middle of it, then aged. `coat` changes the paint: ([r, g, b], name) => [r, g, b]. */
async function coated(part, { coat, skip, fade = 0.5, dark = 0.72, wear = 0.75 }) {
  const { material } = part, name = `${part.name} ${material?.getName() ?? ''}`;
  const stuff = STUFF.find(([pattern]) => pattern.test(material?.getName() ?? ''));
  const factor = material?.getBaseColorFactor() ?? [1, 1, 1, 1], pixels = stuff ? null : await pixelsOf(material);
  const count = part.index.length, out = { material, position: new Float32Array(count * 3), normal: new Float32Array(count * 3), uv: new Float32Array(count * 2), color: new Float32Array(count * 3), wear: new Float32Array(count), index: Uint32Array.from({ length: count }, (_, i) => i) };
  for (let t = 0; t < count; t += 3) {
    let c = factor.slice(0, 3);
    if (stuff) c = hex(stuff[1]);
    else if (pixels) {
      const { data, info } = pixels, sum = [0, 0, 0];
      for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]) {
        const uv = [0, 1].map((k) => w.reduce((n, f, j) => n + f * part.uv[part.index[t + j] * 2 + k], 0));
        const at = (Math.min(info.height - 1, Math.floor((uv[1] - Math.floor(uv[1])) * info.height)) * info.width + Math.min(info.width - 1, Math.floor((uv[0] - Math.floor(uv[0])) * info.width))) * info.channels;
        for (let k = 0; k < 3; k++) sum[k] += srgb(data[at + k] / 255) / 4;
      }
      c = c.map((f, k) => f * sum[k]);
    }
    if (skip?.(c, Math.max(...[0, 1, 2].map((j) => part.position[part.index[t + j] * 3 + 1])))) continue;
    if (!stuff) {
      if (coat) c = coat(c, name);
      const grey = luma(c);
      c = c.map((v, k) => (v + (grey * [1.06, 1, 0.88][k] - v) * fade) * dark);
    }
    for (let j = 0; j < 3; j++) {
      const i = part.index[t + j], to = t + j;
      out.position.set(part.position.subarray(i * 3, i * 3 + 3), to * 3);
      out.normal.set(part.normal.subarray(i * 3, i * 3 + 3), to * 3);
      out.color.set(c.map((v) => Math.round(v * 90) / 90), to * 3); // close shades become one, which the simplifier needs
      out.wear[to] = stuff ? stuff[2] : wear;
    }
  }
  // What was skipped left triangles without a size.
  if (skip) out.index = out.index.filter((i) => { const t = i - i % 3; return out.normal[t * 3] || out.normal[t * 3 + 1] || out.normal[t * 3 + 2]; });
  return out;
}

/** One vertex for each place, side and colour: hard edges stay hard. */
function join(p) {
  const ids = new Map(), first = [], map = new Uint32Array(p.position.length / 3);
  for (let i = 0; i < map.length; i++) {
    const key = [0, 1, 2].map((k) => `${Math.round(p.position[i * 3 + k] * 1000)},${Math.round(p.normal[i * 3 + k] * 5)},${Math.round(p.color[i * 3 + k] * 90)}`).join();
    if (!ids.has(key)) { ids.set(key, first.length); first.push(i); }
    map[i] = ids.get(key);
  }
  const out = { material: p.material, index: p.index.map((i) => map[i]) };
  for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['wear', 1]]) {
    out[key] = Float32Array.from({ length: first.length * width }, (_, k) => p[key][first[Math.floor(k / width)] * width + k % width]);
  }
  return out;
}

export function bounds(parts) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const p of [parts].flat()) for (const i of p.index) for (let k = 0; k < 3; k++) { const c = p.position[i * 3 + k]; low[k] = Math.min(low[k], c); high[k] = Math.max(high[k], c); }
  return { low, high };
}
const round = (v) => Math.round(v * 100) / 100;
const move = (p, x, y, z) => ({ ...p, position: p.position.map((c, i) => c + [x, y, z][i % 3]) });

const sources = (name) => `assets/cc0/${name}.glb`;
/** Reads, turns, scales, then puts the middle of the footprint at the origin with the lowest point on the ground. */
async function load(file, { scale = 1, turn = 0, tilt = null, only = null, without = null, ground = true, centre = true, pick = null } = {}) {
  const matrix = new Matrix4().makeRotationY(turn).scale(new Vector3(scale, scale, scale));
  if (tilt) matrix.premultiply(new Matrix4().makeRotationFromEuler(tilt));
  let parts = await read(sources(file), matrix);
  if (only) parts = parts.filter((p) => only.test(p.name));
  if (without) parts = parts.filter((p) => !without.test(p.name) && !without.test(p.material?.getName() ?? ''));
  if (pick) parts = parts.flatMap(pick);
  const { low, high } = bounds(parts);
  return parts.map((p) => move(p, centre ? -(low[0] + high[0]) / 2 : 0, ground ? -low[1] : 0, centre ? -(low[2] + high[2]) / 2 : 0));
}

/** Levels of detail of a model made of plain colours. */
async function plain(parts, look, [near, mid, far]) {
  const all = join(merge(await Promise.all(parts.map((p) => coated(p, look)))));
  const size = bounds(all), length = Math.hypot(...size.high.map((h, k) => h - size.low[k]));
  const loose = weld(all, 1e-3);
  const levels = [
    all.index.length / 3 > near ? simplify(all, near, length * 0.004, ['Prune'], 0.6) : compact(all),
    reduce(loose, mid, length * 0.02), reduce(loose, far, length * 0.06),
  ];
  return levels.map((p, i) => [p.index.length >= 12 || !i ? p : levels.slice(0, i).findLast((q) => q.index.length >= 12) ?? levels[0]]);
}
/** The same, with the pictures of the source close by. */
async function photo(parts, look, [near, mid, far]) {
  const [, middle, distant] = await plain(parts, look, [near, mid, far]);
  const share = near / parts.reduce((n, p) => n + p.index.length / 3, 0);
  const size = bounds(parts), length = Math.hypot(...size.high.map((h, k) => h - size.low[k]));
  return [byMaterial(parts).map((p) => simplify(p, p.index.length / 3 * share, length * 0.01, ['Prune'], 0.5)), middle, distant];
}
const boxOf = (parts) => { const { low, high } = bounds(parts); return [...low, ...high].map(round); };

/** A vehicle: the wheels are apart, so that they turn. Several of the same size share one model. */
async function rolling(name, file, options, look, counts, wheels = /wheel/i, others = {}) {
  const all = await load(file, options), models = {}, groups = Map.groupBy(all.filter((p) => wheels.test(p.name)), (p) => p.name.replace(/\/.*$/, ''));
  const spots = [...groups].map(([key, parts]) => { const { low, high } = bounds(parts); return { key, parts, at: low.map((c, k) => (c + high[k]) / 2), r: (high[1] - low[1]) / 2 }; });
  const body = all.filter((p) => !wheels.test(p.name));
  models[name] = { levels: await plain(body, look, counts), extras: { box: boxOf(all), wheels: spots.map(({ at, r }) => [...at, r].map(round)) } };
  if (spots.length) {
    const left = spots.reduce((a, b) => b.at[0] > a.at[0] ? b : a);
    models[`${name}_wheel`] = { levels: await plain(left.parts.map((p) => move(p, ...left.at.map((c) => -c))), { ...look, coat: null }, [420, 120, 40]), extras: { box: boxOf(left.parts) } };
  }
  for (const [part, { pattern }] of Object.entries(others)) void [part, pattern];
  return models;
}
/** Parts that move, each around its own axis: `{ rotor: /rotor/ }` gives the model `<name>_rotor` and its place in the extras. */
async function jointed(name, file, options, look, counts, joints) {
  const all = await load(file, options), models = {}, extras = { box: boxOf(all) };
  const moving = (p) => Object.values(joints).some((pattern) => pattern.test(p.name));
  models[name] = { levels: await plain(all.filter((p) => !moving(p)), look, counts), extras };
  for (const [joint, pattern] of Object.entries(joints)) {
    const parts = all.filter((p) => pattern.test(p.name)), { low, high } = bounds(parts), at = low.map((c, k) => (c + high[k]) / 2);
    extras[joint] = at.map(round);
    models[`${name}_${joint}`] = { levels: await plain(parts.map((p) => move(p, ...at.map((c) => -c))), look, [900, 300, 80]), extras: { box: boxOf(parts) } };
  }
  return models;
}
const still = async (name, parts, look, counts, extras = {}) => ({ [name]: { levels: await plain(await parts, look, counts), extras: { box: boxOf(await parts), ...extras } } });
/** These scans count on the reflections of bare metal, which the game does not draw: without them they are black. */
const lifted = new Map();
async function lift(part) {
  const { material } = part, texture = material.getBaseColorTexture();
  if (!texture) return part;
  if (!lifted.has(material)) lifted.set(material, (async () => {
    const { data, info } = await sharp(texture.getImage()).removeAlpha().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
    // Some parts were left black in the picture: they borrow the rust from elsewhere.
    const dark = (i) => Math.max(data[i], data[i + 1], data[i + 2]) < 14, size = info.width * info.height, holes = [];
    for (let i = 0; i < size; i++) if (dark(i * 3)) holes.push(i);
    if (holes.length < size * 0.95) for (const i of holes) {
      let from = i;
      for (let n = 1; n < 40 && dark(from * 3); n++) from = (i + n * 7919 * 13 + (n % 7) * info.width * 61) % size;
      data.copyWithin(i * 3, from * 3, from * 3 + 3);
    }
    const image = await sharp(data, { raw: info }).modulate({ saturation: 0.72 }).linear([1.12, 1.1, 1.08], [32, 26, 22]).png().toBuffer();
    return { getName: () => material.getName(), getBaseColorFactor: () => [1, 1, 1, 1], getBaseColorTexture: () => ({ getImage: () => image, getMimeType: () => 'image/png' }), getNormalTexture: () => null, getAlphaMode: () => material.getAlphaMode(), getDoubleSided: () => material.getDoubleSided() };
  })());
  return { ...part, material: await lifted.get(material) };
}
const bright = async (parts) => Promise.all((await parts).map(lift));
const pictured = async (name, parts, counts, look = {}) => ({ [name]: { levels: await photo(await parts, { fade: 0, dark: 1, wear: 0.15, ...look }, counts), extras: { box: boxOf(await parts) } } });

/** The same picture in another paint. */
const repainted = async (parts, change) => Promise.all((await parts).map(async (part) => {
  const { material } = part, texture = material.getBaseColorTexture();
  if (!texture) return part;
  const image = await sharp(texture.getImage()).removeAlpha().modulate(change).png().toBuffer();
  return { ...part, material: { getName: () => material.getName(), getBaseColorFactor: () => material.getBaseColorFactor(), getBaseColorTexture: () => ({ getImage: () => image, getMimeType: () => 'image/png' }), getNormalTexture: () => null, getAlphaMode: () => material.getAlphaMode(), getDoubleSided: () => material.getDoubleSided() } };
}));

/** Repaints everything that has a colour of its own; greys and whites stay. */
const repaint = (to, least = 0.12) => { const c = hex(to), l = luma(c); return (from) => { const spread = Math.max(...from) - Math.min(...from); return spread < least ? from : c.map((v) => v * (0.55 + 0.45 * Math.min(2, luma(from) / Math.max(l, 0.05)))); }; };
const OLD = { fade: 0.35, dark: 0.7, wear: 0.8 };

const all = async (...jobs) => Object.assign({}, ...(await Promise.all(jobs)));
const PHOTO = { size: 512 };

const BUILDS = {
  async props() {
    await write('kit_props', await all(
      pictured('drum', bright(load('chg_oil-drum-heavily-dented')), [900, 160, 40]),
      pictured('drum_red', load('ph_Barrel_01'), [700, 160, 40]),
      pictured('stove', load('ph_barrel_stove'), [900, 160, 40]),
      pictured('barrel', bright(load('chg_plastic-barrel-060dia-092-dented')), [800, 160, 40]),
      pictured('sheet', bright(load('chg_corrugated-metal-sheet-140x200-bent')), [500, 60, 12]),
      pictured('sheet_torn', bright(load('chg_corrugated-metal-sheet-100x205-distressed')), [600, 60, 12]),
      pictured('pallet', bright(load('chg_pallet')), [900, 120, 12]),
      pictured('sewer', load('chg_concrete-sewer-straight-200-distressed'), [900, 220, 48]),
      pictured('rubble', load('chg_concrete-sewer-pipes-spread-pieces'), [900, 200, 40]),
      pictured('silo', bright(load('chg_silo-500-200-dented', { scale: 1.7 })), [2600, 500, 90]),
      pictured('silo_torn', bright(load('chg_silo-ripped-and-teared', { scale: 1.2 })), [2200, 600, 120]),
      pictured('tarp', bright(load('chg_tarps-cover-large')), [1400, 300, 40]),
      pictured('cone', bright(load('chg_traffic-cone-small', { scale: 1.3 })), [300, 60, 16]),
      pictured('trashbag', bright(load('chg_trashbag-large-1')), [500, 90, 20]),
      pictured('cistern', bright(load('chg_water-tank')), [1200, 200, 30]),
      pictured('tire_big', bright(load('chg_worker-vehicle-tire-large-dia200')), [1600, 300, 50]),
      pictured('tire', load('ph_old_tyre', { tilt: new Euler(Math.PI / 2, 0, 0), scale: 1.25 }), [700, 140, 30]),
      pictured('blockade', load('ph_concrete_road_barrier_02', { scale: 1.25 }), [500, 120, 12]),
      pictured('covered_car', load('ph_covered_car'), [2200, 500, 90]),
      pictured('generator', load('ph_portable_generator', { scale: 1.3 }), [1800, 240, 30]),
      pictured('compressor', load('ph_old_military_compressor'), [2600, 400, 50]),
      pictured('container', load('g3_shipping-container-proz'), [1400, 200, 12], { wear: 0.5 }),
      pictured('container_red', repainted(load('g3_shipping-container-proz'), { hue: 155, saturation: 0.8 }), [1400, 200, 12], { wear: 0.6 }),
      pictured('container_grey', repainted(load('g3_shipping-container-proz'), { hue: 190, saturation: 0.35, brightness: 1.25 }), [1400, 200, 12], { wear: 0.6 }),
      pictured('gas', load('ph_small_lpg_tank'), [600, 120, 24]),
      pictured('log', load('ph_dead_tree_trunk_02'), [1400, 260, 40]),
      pictured('stones', load('ph_namaqualand_boulder_02'), [1600, 360, 70]),
      pictured('slab', load('ph_namaqualand_boulder_03'), [1400, 300, 60]),
    ), PHOTO);
  },
  async places() {
    await write('kit_places', await all(
      jointed('pumpjack', 'g3_oil-pump-jack', { scale: 1.9 }, { ...OLD, coat: repaint(0x8a4b25) }, [5000, 1400, 260], { beam: /beam/, crank: /crank/, pitman: /pitman/ }),
      jointed('turbine', 'turbine', { scale: 1.25 }, { fade: 0.3, dark: 0.8, wear: 0.35 }, [1200, 800, 260], { rotor: /^rotor/ }),
      still('watertower', load('g3_water-tower'), { ...OLD, coat: repaint(0x9a8264) }, [5200, 1500, 260]),
      still('radiotower', load('g3_radio-tower', { without: /ground|warning/ }), { ...OLD, fade: 0.2 }, [7000, 2200, 420]),
      still('pylon', load('g3_power-line-tower', { scale: 1.3 }), { ...OLD, coat: repaint(0x6c6a60) }, [6000, 2400, 500]),
      still('guardtower', load('guardtower', { scale: 1.15 }), { fade: 0.2, dark: 0.55, wear: 0.4 }, [900, 500, 140]),
      still('tent', load('squadtent', { scale: 1.2 }), { fade: 0.1, dark: 0.5, wear: 0.2, coat: () => hex(0x8a8460) }, [500, 200, 40]),
      still('tent_big', load('commandtent', { scale: 1.25 }), { fade: 0.1, dark: 0.5, wear: 0.2, coat: () => hex(0x7d7a58) }, [500, 200, 40]),
      still('dish', load('dish', { scale: 2.4 }), { fade: 0.4, dark: 0.75, wear: 0.4 }, [1100, 700, 200]),
      still('hangar', load('hangarbay', { scale: 1.7 }), OLD, [3600, 900, 120]),
      still('controltower', (async () => { const base = await load('towerbase', { scale: 1.6 }), top = bounds(base).high[1]; return [...base, ...(await load('towercab', { scale: 1.5 })).map((p) => move(p, 0, top - 0.1, 0))]; })(), { ...OLD, wear: 0.5 }, [5200, 1300, 260]),
      still('silohead', load('silohead', { scale: 1.3 }), { fade: 0.3, dark: 0.6, wear: 0.5 }, [1300, 600, 120]),
      still('silodoor', load('silodoor', { scale: 1.3 }), { fade: 0.3, dark: 0.6, wear: 0.6 }, [1700, 600, 90]),
      still('siloexhaust', load('siloexhaust', { scale: 1.3 }), { fade: 0.3, dark: 0.6, wear: 0.6 }, [1300, 600, 120]),
      still('plant', load('oreplant', { without: /panel/ }), { ...OLD, fade: 0.3 }, [36000, 9000, 1800]),
      still('ribs', load('ribcage', { scale: 11 }), { fade: 0, dark: 0.78, wear: 0.12 }, [5700, 2200, 500]),
      still('hulk', load('g3_shipwreck', { scale: 2.3 }), { fade: 0.4, dark: 0.55, wear: 0.4, skip: (c, y) => y < 1.6 && luma(c) > 0.2 }, [9000, 2600, 420]),
      still('canopy', load('dieselpump', { scale: 1.15 }), OLD, [1000, 400, 60]),
      still('crossing', load('levelcrossing'), { ...OLD, wear: 0.5 }, [2500, 700, 100]),
    ));
  },
  async vehicles() {
    const car = [5200, 1300, 260], truck = [6500, 1600, 320];
    await write('kit_vehicles', await all(
      rolling('pickup50', 'g3_1950s-pickup-truck', {}, { ...OLD, coat: repaint(0x5d7466) }, car),
      rolling('pickup70', 'g3_1970s-pickup-truck', {}, { ...OLD, coat: repaint(0xa05a34) }, car),
      rolling('pickup90', 'g3_1990s-pickup-truck', {}, { ...OLD, coat: repaint(0x8c8778) }, car),
      rolling('armored', 'g3_armored-truck', { scale: 1.1 }, { ...OLD, coat: repaint(0x59604a) }, car),
      rolling('bus', 'g3_school-bus', {}, { ...OLD, fade: 0.2 }, truck),
      rolling('tanker', 'g3_tanker-truck', { scale: 1.05 }, { ...OLD, coat: repaint(0x7d5136) }, truck),
      rolling('trailer', 'g3_truck-trailer', {}, { ...OLD, coat: repaint(0x8d7f66) }, truck),
      rolling('hauler', 'recovery', {}, { ...OLD, coat: repaint(0x6a5d3c, 0.03) }, truck),
      rolling('tipper', 'tipper', {}, { ...OLD, coat: repaint(0x6d4a30, 0.03) }, truck),
      rolling('erector', 'erector', {}, { ...OLD, fade: 0.2 }, truck),
      still('tank', load('mbt'), { fade: 0.1, dark: 0.45, wear: 0.6 }, [2100, 900, 200]),
      still('tank_light', load('lighttank'), { fade: 0.1, dark: 0.5, wear: 0.6 }, [1500, 700, 160]),
      still('loco', load('loco'), { ...OLD, fade: 0.2 }, [7000, 1800, 300]),
      still('flatwagon', load('flatwagon'), { ...OLD, fade: 0.2 }, [3000, 800, 120]),
      still('boxwagon', load('containerwagon'), { ...OLD, fade: 0.3 }, [4000, 1100, 160]),
      still('wellwagon', load('wellwagon'), { ...OLD, fade: 0.3 }, [4200, 1100, 160]),
      still('goodswagon', load('g3_train-wagon', { scale: 1.12, only: /body|door|wheel/ }), { ...OLD, coat: repaint(0x7b3f2a) }, [6000, 1500, 200]),
    ));
  },
  async sky() {
    const look = { fade: 0.35, dark: 0.75, wear: 0.4 };
    const split = (name, pattern) => load('g3_passenger-airplane', { pick: (p) => cut(p, pattern) }).then((parts) => still(name, parts, { ...OLD, wear: 0.7 }, [5000, 1500, 260]));
    await write('kit_sky', await all(
      still('airliner', load('g3_passenger-airplane'), look, [9000, 2600, 500]),
      still('freighter', load('freighter'), look, [9000, 2600, 500]),
      still('bushplane', load('bushplane'), { ...look, coat: repaint(0x9a7b45) }, [6000, 1500, 260]),
      still('warbird', load('warbird'), { ...look, dark: 0.55 }, [6000, 1500, 260]),
      still('bizjet', load('bizjet'), look, [4500, 1400, 260]),
      jointed('helicopter', 'g3_helicopter', { scale: 1.15 }, { ...OLD, coat: repaint(0x565d45) }, [6000, 1600, 300], { rotor: /main_rotor/, tail: /tail_rotor/ }),
      jointed('chinook', 'chinook', { scale: 1.25 }, { ...OLD, coat: repaint(0x4d5542, 0.02) }, [5500, 1500, 300], { front: /^rotor-2/, back: /^rotor--3/ }),
      // The airliner in pieces, for the crash sites.
      split('wreck_nose', (c) => c.z > 5.5 && Math.abs(c.x) < 4),
      split('wreck_middle', (c) => c.z <= 5.5 && c.z > -7 && Math.abs(c.x) < 3.4),
      split('wreck_tail', (c) => c.z <= -7 && Math.abs(c.x) < 9),
      split('wreck_wing', (c) => c.x >= 3.4 && c.z <= 6 && c.z > -8),
    ));
  },
};
function cut(p, passes) {
  const kept = [], c = new Vector3(), v = new Vector3();
  for (let t = 0; t < p.index.length; t += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromArray(p.position, p.index[t + k] * 3));
    if (passes(c.divideScalar(3))) kept.push(p.index[t], p.index[t + 1], p.index[t + 2]);
  }
  return kept.length ? [{ ...p, index: new Uint32Array(kept) }] : [];
}

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(BUILDS)) await BUILDS[name]();
