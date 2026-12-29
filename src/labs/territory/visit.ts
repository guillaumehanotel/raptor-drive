import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import './territory.css';
import { type BuiltRoad, type Place, ROADS, World, type WorldSpec, heightsOf, overlay, paintGround } from '../../world';
import { hourSlide, modeButtons } from '../common';
import type { Land } from '../ground';
import { type Mode, Stage } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';

/**
 * THE DRAWN WORLD ON FOOT AND AT THE WHEEL. The same sheet as the workshop, as land: Pete and his truck stand on it with
 * their real controls. Grey where nothing is built yet: what is judged here is the size of things, the slopes, the views
 * and the time it takes.
 */
const SIGHT = 15000;
const TINT: Record<string, number> = { main: 0x3b3b40, road: 0x4b4944, track: 0x9a7650, trail: 0xb08c64, rail: 0x5c5048 };
const BEACON: Record<string, number> = { capital: 0xe0503c, city: 0xe0503c, town: 0xf0e0b0, village: 0xf0e0b0, relay: 0xe8b23a, home: 0x3fb0a0, works: 0x5a9ad0, landmark: 0xf0e0b0, ruin: 0xa09888, wreck: 0xa09888, story: 0xe07a30, view: 0xffffff, secret: 0x9a6ad0 };

/** A town on the sheet: where the ground is asked finer, and, where it is cut in the rock, kept fine from afar. */
export interface Town { x: number; z: number; r: number; covers?(x: number, z: number, side: number): boolean }

/** The land of a sheet, as the labs want it. */
export function landOf(world: World, towns: Town[] = []): Land {
  return {
    height: world.height, surface: world.surface, biomesAt: world.biomesAt, cell: towns.length ? 1 : 2, levels: towns.length ? 10 : 9, sight: SIGHT, haze: 2400, fine: 2.6,
    ...(towns.length ? {
      finest: (x: number, z: number, side: number) => towns.some((t) => Math.abs(x - t.x) < t.r + side && Math.abs(z - t.z) < t.r + side),
      detail: (x: number, z: number, side: number) => (towns.some((t) => t.covers?.(x, z, side)) ? 1 : undefined),
    } : {}),
  };
}

/** The roads as bands laid on the ground, one mesh a kind, and their bridges as slabs one can stand and drive on. */
export function layRoads(stage: Stage, world: World): THREE.Group {
  const group = new THREE.Group(), slab = new THREE.MeshLambertMaterial({ color: 0x8c8880 }), spans: { points: number[][]; half: number; box: [number, number, number, number] }[] = [];
  const band = (roads: BuiltRoad[], half: (road: BuiltRoad) => number, color: number, lift: number) => {
    const at: number[] = [], faces: number[] = [];
    for (const road of roads) {
      const { line } = road, w = half(road), base = at.length / 3;
      for (let i = 0; i < line.length; i++) {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long, nz = (b[0] - a[0]) / long;
        at.push(line[i][0] + nx * w, line[i][2] + lift, line[i][1] + nz * w, line[i][0] - nx * w, line[i][2] + lift, line[i][1] - nz * w);
        if (i) { const k = base + 2 * i; faces.push(k - 2, k - 1, k, k, k - 1, k + 1); }
      }
    }
    if (!faces.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30 }));
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  for (const kind of Object.keys(ROADS) as (keyof typeof ROADS)[]) band(world.roads.filter((road) => road.spec.kind === kind), (road) => road.half, TINT[kind], 0.05);
  band(world.roads.filter((road) => road.spec.kind === 'main'), () => 0.14, 0xd8c88c, 0.08);
  // What is in the air: a slab, piers under it, something solid for Pete and a deck for the wheels.
  for (const road of world.roads) {
    const { line } = road;
    for (let i = 0; i + 1 < line.length; i++) {
      if (Math.round(line[i][3]) !== 1 || Math.round(line[i + 1][3]) !== 1) continue;
      const [ax, az, ay] = line[i], [bx, bz, by] = line[i + 1], long = Math.hypot(bx - ax, bz - az), y = (ay + by) / 2, w = road.half + 1.2, turn = Math.atan2(bx - ax, bz - az), tilt = Math.atan2(by - ay, long);
      // Its two ends go a few metres into the bank: a slab that stops at the edge of the rock leaves a step there.
      const before = i > 0 && Math.round(line[i - 1][3]) === 1 ? 0 : 5, after = i + 2 < line.length && Math.round(line[i + 2][3]) === 1 ? 0 : 5, shift = (after - before) / 2, full = long + before + after;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2 * w, 1.2, full + 0.3), slab);
      deck.position.set((ax + bx) / 2 + ((bx - ax) / long) * shift, y - 0.6, (az + bz) / 2 + ((bz - az) / long) * shift); deck.rotation.set(-tilt, turn, 0, 'YXZ'); deck.castShadow = deck.receiveShadow = true;
      group.add(deck);
      // Low enough to see the land from the deck.
      for (const side of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, long + 0.3), slab); rail.position.set(side * (w - 0.15), 0.9, -shift); deck.add(rail); }
      stage.world.createCollider(RAPIER.ColliderDesc.cuboid(w, 0.6, full / 2 + 0.15).setTranslation(deck.position.x, deck.position.y, deck.position.z).setRotation(deck.quaternion));
      if (i % 4 === 0) { const foot = world.height(ax, az), tall = ay - 1.2 - foot; if (tall > 3) { const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6 * w, tall, 2.4), slab); pier.position.set(ax, foot + tall / 2, az); pier.rotation.y = turn; pier.castShadow = true; group.add(pier); } }
      const last = spans[spans.length - 1];
      if (last && last.points[last.points.length - 1] === line[i]) { last.points.push(line[i + 1]); last.box = [Math.min(last.box[0], bx - w), Math.min(last.box[1], bz - w), Math.max(last.box[2], bx + w), Math.max(last.box[3], bz + w)]; } else spans.push({ points: [line[i], line[i + 1]], half: w, box: [Math.min(ax, bx) - w, Math.min(az, bz) - w, Math.max(ax, bx) + w, Math.max(az, bz) + w] });
    }
  }
  stage.ground.decks.push((x, z, y) => {
    for (const { points, half, box } of spans) {
      if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) continue;
      for (let k = 0; k + 1 < points.length; k++) { const a = points[k], b = points[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); if (t < 0 || t > 1 || Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.hypot(dx, dz) > half) continue; const level = a[2] + (b[2] - a[2]) * t; if (y > level - 2.5) return level; }
    }
  });
  return group;
}

/** A name that floats over a place, and a thin mast under it: seen from far, as a landmark will be. */
function beacons(spec: WorldSpec, world: World): THREE.Group {
  const group = new THREE.Group();
  for (const p of spec.places) {
    const color = BEACON[p.kind] ?? 0xffffff, y = world.height(p.x, p.z), tall = ['capital', 'city'].includes(p.kind) ? 160 : p.kind === 'town' ? 90 : 55;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, tall, 6), new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, opacity: 0.55 }));
    mast.position.set(p.x, y + tall / 2, p.z);
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!;
    ctx.font = '600 44px Barlow, sans-serif';
    canvas.width = Math.ceil(ctx.measureText(p.name).width) + 28; canvas.height = 64;
    ctx.font = '600 44px Barlow, sans-serif'; ctx.fillStyle = 'rgb(24 28 32 / 0.72)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`; ctx.textBaseline = 'middle'; ctx.fillText(p.name, 14, 34);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, sizeAttenuation: false, fog: false, transparent: true }));
    label.scale.set((canvas.width / 64) * 0.032, 0.032, 1); label.position.set(p.x, y + tall + 8, p.z); label.renderOrder = 10;
    // A town is named from across the sheet, a relay only from close by: a horizon of thirty names says nothing.
    const reach = ['capital', 'city'].includes(p.kind) ? 40000 : p.kind === 'home' ? 12000 : p.kind === 'town' ? 9000 : 3500;
    mast.userData.reach = label.userData.reach = reach;
    group.add(mast, label);
  }
  return group;
}

/** What stands at each kind of place before it is drawn: how many volumes, how far from its middle, how high, and the one that is seen from afar. */
const STAND: Record<string, { count: number; spread: number; low: number; high: number; mark: number; wide: number }> = {
  capital: { count: 0, spread: 0, low: 0, high: 0, mark: 64, wide: 22 }, city: { count: 0, spread: 0, low: 0, high: 0, mark: 40, wide: 14 },
  town: { count: 22, spread: 0.62, low: 5, high: 11, mark: 16, wide: 9 }, village: { count: 11, spread: 0.6, low: 4, high: 8, mark: 10, wide: 7 },
  relay: { count: 2, spread: 0.35, low: 4, high: 6, mark: 8, wide: 1.2 }, home: { count: 2, spread: 0.25, low: 4, high: 6, mark: 0, wide: 0 },
  works: { count: 3, spread: 0.3, low: 6, high: 12, mark: 45, wide: 16 }, landmark: { count: 0, spread: 0, low: 0, high: 0, mark: 30, wide: 7 },
  ruin: { count: 4, spread: 0.4, low: 4, high: 14, mark: 0, wide: 0 }, wreck: { count: 6, spread: 0, low: 3.5, high: 4.5, mark: 0, wide: 0 },
};

/**
 * Grey volumes where a place will be, of the size its kind will have: a road is judged by what it shows, and a name in the sky shows nothing.
 * They are solid, drawn in one call, and keep off the roads. A town that has its own plan stands for itself: only its highest roof is put here.
 */
function stands(spec: WorldSpec, world: World, stage: Stage, towns: Town[]): THREE.InstancedMesh {
  const boxes: number[][] = []; // x, z, width, height, depth, turn
  const clear = (x: number, z: number, room: number): boolean => { const near = world.roadNear(x, z, 60); return !near || near.gap > near.road.half + room; };
  for (const p of spec.places) {
    const how = STAND[p.kind];
    if (!how || (towns.length && (p.plan || towns.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < t.r)))) continue;
    let seed = (Math.abs(Math.round(p.x * 7 + p.z * 13)) % 9973) + 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, turn = rnd() * Math.PI;
    if (p.kind === 'wreck') { // hulls in a file, nose to tail
      for (let k = 0; k < how.count; k++) { const s = (k - (how.count - 1) / 2) * 26, x = p.x + Math.sin(turn) * s, z = p.z + Math.cos(turn) * s; if (clear(x, z, 14)) boxes.push([x, z, 5, how.low + rnd(), 22, turn]); }
      continue;
    }
    for (let k = 0; k < how.count; k++) {
      const a = rnd() * Math.PI * 2, r = (0.25 + 0.75 * Math.sqrt(rnd())) * p.radius * how.spread, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, w = 8 + rnd() * 7, h = how.low + rnd() * (how.high - how.low), d = 7 + rnd() * 5;
      if (clear(x, z, 11)) boxes.push([x, z, w, h, d, turn + (rnd() < 0.5 ? 0 : Math.PI / 2)]);
    }
    if (how.mark) for (let ring = 0; ring < 6; ring++) { // the one seen from afar, as near the middle as the roads leave room
      const a = turn + ring * 2.4, r = ring * 16, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (clear(x, z, how.wide / 2 + 4)) { boxes.push([x, z, how.wide, how.mark, how.wide, turn]); break; }
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x6f7a86 }), boxes.length);
  const at = new THREE.Vector3(), size = new THREE.Vector3(), spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), SUNK = 1.5;
  boxes.forEach(([x, z, w, h, d, turn], i) => {
    const y = world.height(x, z) - SUNK;
    mesh.setMatrixAt(i, m.compose(at.set(x, y, z), spin.setFromAxisAngle(up, turn), size.set(w, h + SUNK, d)));
    stage.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, (h + SUNK) / 2, d / 2).setTranslation(x, y + (h + SUNK) / 2, z).setRotation(spin));
  });
  mesh.frustumCulled = false; // one mesh for the whole sheet
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** What a lab adds to the visit: its own things in the land, then, if it answers a function, its own part of the panel. */
export type Extra = (stage: Stage, world: World) => Promise<void | More> | void | More;
export type More = (panel: Panel, tools: { jump(x: number, z: number, turn?: number, y?: number): Promise<void>; here(): THREE.Vector3 }) => void;

export async function open(spec: WorldSpec, at: { x: number; z: number; y?: number }, back: (x: number, z: number) => string, extra?: Extra, patches: ConstructorParameters<typeof World>[1] = [], towns: Town[] = [], far = true): Promise<Stage> {
  const world = new World(spec, patches), near = world.roadNear(at.x, at.z, 40), mode = asked('mode', 'drive') as Mode, hour = askedNumber('hour', 16.4);
  let heading = askedNumber('heading', NaN);
  if (Number.isNaN(heading)) { heading = 0; if (near) { const { line, at: along } = near.road; let i = 0; while (i < along.length - 2 && along[i + 1] < near.at) i++; heading = Math.atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); } }
  const stage = await Stage.open({ land: landOf(world, towns), lens: [0.3, 46000], hour, start: { x: at.x, z: at.z, heading }, mode, shade: 90 });
  stage.scene.add(layRoads(stage, world));
  const names = beacons(spec, world);
  stage.scene.add(names, stands(spec, world, stage, towns));
  const more = await extra?.(stage, world);

  const panel = new Panel(spec.name), veil = document.createElement('div');
  veil.style.cssText = 'position:fixed;inset:0;background:#1c1410;opacity:0;transition:opacity .2s;pointer-events:none;z-index:4';
  document.body.append(veil);
  /** Where one is: what is looked at from above, Pete or his truck otherwise. */
  const here = () => (stage.mode === 'orbit' ? stage.orbit.target : stage.focus);
  /** Somewhere else, at once: the ground comes first, then him. */
  const jump = async (x: number, z: number, turn = 0, level?: number) => {
    veil.style.opacity = '1';
    await new Promise((next) => setTimeout(next, 220));
    while (stage.ground.follow({ x, z }, 200) > 0) await new Promise((next) => setTimeout(next));
    const y = level ?? Math.max(world.height(x, z), stage.ground.deck(x, z, world.height(x, z) + 400) ?? -Infinity);
    if (stage.mode === 'walk') stage.putPete(x, z, turn, y + 0.1); else if (stage.mode === 'drive') stage.place(x, z, turn, y); else stage.orbit.look(x, z, 600, turn, 0.6);
    veil.style.opacity = '0';
  };
  panel.group('Regarder');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  // In a town, the names of the rest of the world are in the way: they stay off unless asked.
  panel.toggle('names', 'Noms des lieux', asked('names', far ? '1' : '0') !== '0', (on) => { names.visible = on; });
  names.visible = asked('names', far ? '1' : '0') !== '0';
  panel.button('Retour à la carte', () => { const p = here(); location.href = back(p.x, p.z); });
  panel.group('Aller à');
  const row = document.createElement('div');
  row.className = 'row';
  const gate = (p: Place) => { const road = world.roadNear(p.x, p.z, p.radius + 800); if (!road) return [p.x, p.z, 0]; const { line, at: along } = road.road; let i = 0; while (i < along.length - 2 && along[i + 1] < road.at) i++; const t = (road.at - along[i]) / (along[i + 1] - along[i] || 1); return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t, Math.atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])]; };
  for (const p of spec.places.filter((p) => ['capital', 'city', 'home', 'town'].includes(p.kind))) { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.addEventListener('click', () => { const [x, z, turn] = gate(p); void jump(x, z, turn); }); row.append(b); }
  panel.put(row);
  more?.(panel, { jump, here });
  panel.group('Ici');
  const facts = panel.facts();
  // The whole sheet in a corner, and where one is on it: a click goes back to the workshop.
  const mini = document.createElement('div'), picture = document.createElement('canvas'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), side = 230, { box } = world;
  mini.className = 'land-mini'; picture.width = picture.height = side;
  const pixels = new ImageData(side, side);
  paintGround(world, box, side, side, heightsOf(world, box, side, side), 'relief', pixels.data);
  picture.getContext('2d')!.putImageData(pixels, 0, 0);
  dot.setAttribute('viewBox', `${box.x0} ${box.z0} ${box.x1 - box.x0} ${box.z1 - box.z0}`);
  const u = (box.x1 - box.x0) / side, marks = overlay(world, new Set(['main', 'road', 'track', 'towns']), u);
  dot.innerHTML = `${marks}<path d="M0 ${-9 * u}L${5 * u} ${6 * u}L0 ${3 * u}L${-5 * u} ${6 * u}Z" fill="#3fd0ff" stroke="#181c20" stroke-width="${u}"/>`;
  const arrow = dot.lastElementChild!;
  mini.append(picture, dot);
  mini.addEventListener('click', () => { const p = here(); location.href = back(p.x, p.z); });
  document.body.append(mini);
  let tick = 0;
  stage.add({ update() {
    if (tick++ % 12) return;
    const p = here(), yaw = stage.mode === 'drive' ? stage.vehicle.body.rotation.y : stage.hero.heading ?? 0, speed = stage.mode === 'drive' ? Math.abs(stage.vehicle.speed ?? 0) * 3.6 : 0, place = spec.places.reduce((best, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z) ? q : best));
    facts.textContent = `${Math.round(p.x)}, ${Math.round(p.z)} · ${Math.round(p.y)} m${speed > 1 ? ` · ${Math.round(speed)} km/h` : ''}\n${world.regionAt(p.x, p.z)?.name ?? 'Hors région'}\n${place.name} à ${(Math.hypot(place.x - p.x, place.z - p.z) / 1000).toFixed(1).replace('.', ',')} km`;
    for (const one of names.children) one.visible = Math.hypot(one.position.x - p.x, one.position.z - p.z) < one.userData.reach;
    arrow.setAttribute('transform', `translate(${Math.round(p.x)} ${Math.round(p.z)}) rotate(${Math.round((-yaw * 180) / Math.PI + 180)})`);
    if (tick % 120 === 1) { keep('visit', `${Math.round(p.x)},${Math.round(p.z)}`); }
  } });
  stage.run();
  (window as unknown as { __lab: object }).__lab = { stage, world, jump };
  return stage;
}
