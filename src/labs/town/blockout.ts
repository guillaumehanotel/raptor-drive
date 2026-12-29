import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { type City, Lines, WHO_TINT, type World, carried } from '../../world';
import type { Stage } from '../stage';

/**
 * A TOWN IN GREY. The plan of a town stood up at its true size: its houses as boxes with a door, its bridges and
 * footbridges as slabs one walks on, its parapets, its lifts that carry Pete from a stop to the next. Nothing here is
 * meant to be looked at for itself: what is judged is whether one finds one's way, how far a stair is, what one sees
 * from a street — with the real Pete and the real truck.
 */
const STATE: Record<string, number> = { lived: 0xe9d7ac, empty: 0xa89a86, ruin: 0x6f6258, sealed: 0x70403a, works: 0xcf9a55 };
const WAY: Record<string, number> = { road: 0x4b4944, street: 0xc9bca4, lane: 0xd6c9b0, ramp: 0x6f695f, gallery: 0xc9bca4, tunnel: 0x6f695f };
/** Hung from something: no foot going down into the ground. */
const HANGING = new Set(['bridge-house', 'nest']);
/** What is not a house keeps its own colour, whoever lives in it: a hull is rust, a crane is steel. */
const KIND: Record<string, number> = { ship: 0x8f4f37, 'ship-castle': 0xd8d0bd, crane: 0x4f5a63, lighthouse: 0xf2ede2, boat: 0x7d6a55, wagon: 0x6e4234 };
const FOOT = 2.5;
const UP = new THREE.Vector3(0, 1, 0);

export interface Blockout {
  group: THREE.Group;
  /** The houses by what they are, or by who can reach their door. */
  tint(access: boolean): void;
  /** The ways as lines over everything, by who may take them. */
  graph: THREE.Object3D;
  names: THREE.Group;
  /** Places to show: where a walk failed. */
  mark(at: { x: number; y: number; z: number }[]): void;
  /** How a lift takes Pete somewhere: given by the visit once it is open. */
  travel: (x: number, z: number, turn: number, y: number) => Promise<void>;
}

/** A name over a place, read from `reach` metres. */
function sign(text: string, color: string, x: number, y: number, z: number, reach: number): THREE.Sprite {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!;
  ctx.font = '600 40px Barlow, sans-serif';
  canvas.width = Math.ceil(ctx.measureText(text).width) + 26; canvas.height = 58;
  ctx.font = '600 40px Barlow, sans-serif'; ctx.fillStyle = 'rgb(24 28 32 / 0.74)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 13, 31);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, sizeAttenuation: false, fog: false, transparent: true }));
  label.scale.set((canvas.width / 58) * 0.026, 0.026, 1); label.position.set(x, y, z); label.renderOrder = 10; label.userData.reach = reach;
  return label;
}

/** Walls with rows of windows, so that a box is read as three floors and not as a rock. */
export function wallMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vWallAt;\nvarying vec3 vWallOut;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vWallAt = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
      vWallOut = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);`);
    shader.fragmentShader = `varying vec3 vWallAt;\nvarying vec3 vWallOut;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vWallOut.y) < 0.5) {
        vec2 cell = vec2(fract(dot(vWallAt.xz, vec2(-vWallOut.z, vWallOut.x)) / 2.6), fract(vWallAt.y / 3.1));
        float pane = step(0.3, cell.x) * step(cell.x, 0.7) * step(0.36, cell.y) * step(cell.y, 0.8) * (1.0 - smoothstep(160.0, 420.0, length(vViewPosition)));
        diffuseColor.rgb *= 1.0 - 0.45 * pane;
      } else diffuseColor.rgb *= 0.82;`);
  };
  return material;
}

/** Another way of standing the houses up than a box each: what a town that draws its buildings by their use gives. */
export type Houses = (group: THREE.Group, solid: (desc: RAPIER.ColliderDesc) => void) => (access: boolean) => void;

export function raise(stage: Stage, world: World, city: City, houses?: Houses): Blockout {
  const { plan, buildings } = city, group = new THREE.Group(), names = new THREE.Group(), solid = (desc: RAPIER.ColliderDesc) => stage.world.createCollider(desc);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), color = new THREE.Color();

  // ── The houses: a box each, a foot that goes down into the ground so that none floats over a slope, a dark door ──
  const boxed = houses ? [] : buildings;
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallMaterial(), boxed.length), doors = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 2.2, 0.36), new THREE.MeshLambertMaterial(), boxed.length);
  boxed.forEach((b, i) => {
    const foot = HANGING.has(b.kind) ? 0 : FOOT, tall = b.h + foot;
    q.setFromAxisAngle(UP, b.turn); at.set(b.x, b.y - foot + tall / 2, b.z); size.set(b.w, tall, b.d);
    walls.setMatrixAt(i, m.compose(at, q, size));
    solid(RAPIER.ColliderDesc.cuboid(b.w / 2, tall / 2, b.d / 2).setTranslation(at.x, at.y, at.z).setRotation(q));
    at.set(b.doorAt[0], b.doorAt[2] + 1.1, b.doorAt[1]);
    doors.setMatrixAt(i, m.compose(at, q, size.set(1, 1, 1)));
    doors.setColorAt(i, color.setHex(b.state === 'sealed' ? 0xb8281c : 0x33251c));
  });
  const shaped = houses?.(group, solid);
  const tint = shaped ?? ((access: boolean) => { buildings.forEach((b, i) => walls.setColorAt(i, access ? color.set(WHO_TINT[b.reach]) : color.setHex(KIND[b.kind] ?? STATE[b.state] ?? STATE.empty))); if (walls.instanceColor) walls.instanceColor.needsUpdate = true; });
  tint(false);
  if (!houses) for (const mesh of [walls, doors]) { mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh); }

  // ── The ways on the ground: a band a kind, striped where it is a stair ──
  const bands = new Map<string, { at: number[]; uv: number[]; faces: number[] }>();
  for (const edge of city.edges) {
    if (edge.lift || !(edge.kind in WAY || edge.kind === 'stair')) continue;
    const half = edge.way?.half ?? 1.6, lift = edge.kind === 'stair' ? 0.1 : 0.07, { line } = edge;
    let band = bands.get(edge.kind);
    if (!band) bands.set(edge.kind, band = { at: [], uv: [], faces: [] });
    const base = band.at.length / 3;
    let run = 0;
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long, nz = (b[0] - a[0]) / long;
      if (i) run += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      band.at.push(line[i][0] + nx * half, line[i][2] + lift, line[i][1] + nz * half, line[i][0] - nx * half, line[i][2] + lift, line[i][1] - nz * half);
      band.uv.push(0, run / 0.7, 1, run / 0.7);
      if (i) { const k = base + 2 * i; band.faces.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    }
  }
  const steps = document.createElement('canvas');
  steps.width = 4; steps.height = 8;
  const paint = steps.getContext('2d')!;
  paint.fillStyle = '#dccdb2'; paint.fillRect(0, 0, 4, 8); paint.fillStyle = '#806c56'; paint.fillRect(0, 0, 4, 3);
  const stripes = new THREE.CanvasTexture(steps);
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.colorSpace = THREE.SRGBColorSpace; stripes.anisotropy = 4;
  for (const [kind, band] of bands) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(band.at, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(band.uv, 2));
    geometry.setIndex(band.faces);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ ...(kind === 'stair' ? { map: stripes } : { color: WAY[kind] }), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -40 }));
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ── What is built in the air: a slab, its rails, its piers; solid for Pete, a deck for the wheels ──
  const stone = new THREE.MeshLambertMaterial({ color: 0x8c8880 }), wood = new THREE.MeshLambertMaterial({ color: 0x86705a }), rock = new THREE.MeshLambertMaterial({ color: 0x9a6a4a });
  const slabs: { a: number[]; b: number[]; half: number }[] = [];
  for (const span of plan.spans) {
    const thick = span.thick ?? 1, material = span.kind === 'rock' ? rock : span.kind === 'footbridge' || span.kind === 'platform' ? wood : stone;
    for (let k = 0; k + 1 < span.points.length; k++) {
      const a = span.points[k], b = span.points[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], flat = Math.hypot(dx, dz), long = Math.hypot(flat, b[2] - a[2]), turn = Math.atan2(dx, dz), tilt = Math.atan2(b[2] - a[2], flat);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2 * span.half, thick, long + 0.2), material);
      slab.position.set((a[0] + b[0]) / 2, (a[2] + b[2]) / 2 + 0.05 - thick / 2, (a[1] + b[1]) / 2); slab.rotation.set(-tilt, turn, 0, 'YXZ'); slab.castShadow = slab.receiveShadow = true;
      group.add(slab);
      // A box hundreds of metres long stops the capsule in the middle of nowhere (the solver loses its footing on it): the slab is solid by lengths of 30 m at most.
      const lengths = Math.max(1, Math.ceil(long / 30)), ux = dx / long, uy = (b[2] - a[2]) / long, uz = dz / long;
      const boxes = (hx: number, hy: number, cx: number, cy: number, cz: number) => { for (let n = 0; n < lengths; n++) { const s = ((n + 0.5) / lengths - 0.5) * long; solid(RAPIER.ColliderDesc.cuboid(hx, hy, long / (2 * lengths) + 0.1).setTranslation(cx + ux * s, cy + uy * s, cz + uz * s).setRotation(slab.quaternion)); } };
      boxes(span.half, thick / 2, slab.position.x, slab.position.y, slab.position.z);
      if (span.rails) for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, long + 0.2), material);
        rail.position.set(side * (span.half - 0.07), thick / 2 + 0.35, 0);
        slab.add(rail);
        slab.updateMatrixWorld(true);
        rail.getWorldPosition(at);
        boxes(0.07, 0.35, at.x, at.y, at.z);
      }
      if (span.piers) for (let s = span.piers / 2; s < flat; s += span.piers) {
        const x = a[0] + (dx * s) / flat, z = a[1] + (dz * s) / flat, top = a[2] + ((b[2] - a[2]) * s) / flat - thick, foot = span.stand !== undefined ? top - span.stand : world.height(x, z), tall = top - foot;
        if (tall < 1) continue;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.5 * span.half, 3.2), tall, 1.3), material);
        pier.position.set(x, foot + tall / 2, z); pier.rotation.y = turn; pier.castShadow = true;
        group.add(pier);
      }
      slabs.push({ a, b, half: span.half });
    }
  }
  stage.ground.decks.push((x, z, y) => {
    for (const { a, b, half } of slabs) {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz);
      if (t < 0 || t > 1 || Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.hypot(dx, dz) > half) continue;
      const level = a[2] + (b[2] - a[2]) * t + 0.05;
      if (y > level - 2.5) return level;
    }
  });

  // ── Parapets on the side of the void, open where a stair or a footbridge comes through ──
  const crossing = new Lines(16), halves: number[] = [];
  for (const edge of city.edges) if (!edge.lift && edge.line.length > 1) { crossing.add(edge.line, (edge.way?.half ?? 1.6) + 1.4); halves.push(edge.way?.half ?? 1.6); }
  const wall = new THREE.MeshLambertMaterial({ color: 0xb9ad98 }), runs: THREE.Matrix4[] = [];
  for (const pad of plan.pads) {
    if (!pad.open || !['terrace', 'ledge', 'quay', 'yard', 'ramp'].includes(pad.kind)) continue;
    for (let k = 0; k + 1 < pad.points.length; k++) {
      const a = pad.points[k], b = pad.points[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], flat = Math.hypot(dx, dz), ox = (-dz / flat) * pad.open * (pad.half - 0.2), oz = (dx / flat) * pad.open * (pad.half - 0.2), n = Math.max(1, Math.round(flat / 3));
      let from = -1;
      const close = (to: number) => {
        if (from < 0) return;
        const s0 = from / n, s1 = to / n, x = a[0] + dx * (s0 + s1) / 2 + ox, z = a[1] + dz * (s0 + s1) / 2 + oz, y = a[2] + (b[2] - a[2]) * (s0 + s1) / 2, long = Math.hypot(flat, b[2] - a[2]) * (s1 - s0);
        q.setFromEuler(new THREE.Euler(-Math.atan2(b[2] - a[2], flat), Math.atan2(dx, dz), 0, 'YXZ'));
        runs.push(new THREE.Matrix4().compose(at.set(x, y + 0.3, z), q, size.set(0.3, 0.6, long)));
        solid(RAPIER.ColliderDesc.cuboid(0.15, 0.3, long / 2).setTranslation(x, y + 0.3, z).setRotation(q));
        from = -1;
      };
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) / n, x = a[0] + dx * s + ox, z = a[1] + dz * s + oz, y = a[2] + (b[2] - a[2]) * s;
        const through = crossing.near(x, z).some((near) => Math.abs(near.gap) < halves[near.line] + 1 && Math.abs(carried(crossing.lines[near.line], near.k, 2) - y) < 3);
        if (through) close(i); else if (from < 0) from = i;
      }
      close(n);
    }
  }
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wall, runs.length);
  runs.forEach((run, i) => rails.setMatrixAt(i, run));
  rails.castShadow = rails.receiveShadow = true; rails.computeBoundingSphere();
  group.add(rails);

  // ── What carries people up and down: a shaft or a rail, a plate at each stop, and the key that takes Pete to the next ──
  const out: Blockout = { group, tint, graph: new THREE.Group(), names, mark: () => {}, travel: async () => {} };
  const shaft = new THREE.MeshLambertMaterial({ color: 0xd87aa6, transparent: true, opacity: 0.32, depthWrite: false }), track = new THREE.MeshLambertMaterial({ color: 0xb85c88 }), plate = new THREE.MeshLambertMaterial({ color: 0xff7ab8 });
  const goUp = new THREE.MeshLambertMaterial({ color: 0x3fb06a }), goDown = new THREE.MeshLambertMaterial({ color: 0xd08a3a }), dead = new THREE.MeshLambertMaterial({ color: 0x6a6460 });
  let busy = false;
  for (const lift of plan.lifts) {
    const { stops } = lift, works = lift.who !== 'staff', cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), works ? track : dead);
    const first = stops[0], last = stops[stops.length - 1], across = Math.hypot(last[0] - first[0], last[1] - first[1]), px = across > 1 ? -(last[1] - first[1]) / across : 1, pz = across > 1 ? (last[0] - first[0]) / across : 0;
    for (let k = 0; k + 1 < stops.length; k++) {
      const a = stops[k], b = stops[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], flat = Math.hypot(dx, dz), long = Math.hypot(flat, b[2] - a[2]);
      const part = flat < 1 ? new THREE.Mesh(new THREE.BoxGeometry(3, long, 3), shaft) : new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, long), works ? track : dead);
      part.position.set((a[0] + b[0]) / 2, (a[2] + b[2]) / 2 + (flat < 1 ? 0 : 0.5), (a[1] + b[1]) / 2);
      if (flat >= 1) part.rotation.set(-Math.atan2(b[2] - a[2], flat), Math.atan2(dx, dz), 0, 'YXZ');
      group.add(part);
    }
    cabin.position.set(first[0] - px * 2.6, first[2] + 1.35, first[1] - pz * 2.6);
    group.add(cabin);
    const ride = async (to: number) => {
      if (busy) return;
      busy = true;
      const [x, z, y] = stops[to];
      await out.travel(x, z, stage.hero.heading ?? 0, y + 0.12);
      cabin.position.set(x - px * 2.6, y + 1.35, z - pz * 2.6);
      busy = false;
    };
    stops.forEach(([x, z, y, name], i) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 20), works ? plate : dead);
      base.position.set(x, y + 0.09, z);
      group.add(base);
      names.add(sign(works ? `${lift.name} · ${name ?? ''}` : `${lift.name} · à l’arrêt`, '#ff9ccb', x, y + 4.2, z, 26));
      if (!works) return;
      for (const [to, side, material, verb] of [[i + 1, 1, goUp, 'Monter'], [i - 1, -1, goDown, 'Descendre']] as const) {
        if (to < 0 || to >= stops.length) continue;
        const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.7), material);
        arrow.position.set(x + px * side * 1.05, y + 0.16, z + pz * side * 1.05);
        group.add(arrow);
        stage.actions.add({ at: new THREE.Vector3(arrow.position.x, y + 0.9, arrow.position.z), reach: 2.4, label: `${verb} · ${stops[to][3] ?? lift.name}`, run: () => { void ride(to); } });
      }
    });
  }

  // ── Names: the gates, what there is to see, the districts ──
  for (const gate of plan.gates) names.add(sign(gate.name, '#ff9a86', gate.x, world.height(gate.x, gate.z) + 9, gate.z, 420));
  for (const sight of plan.sights) names.add(sign(sight.name, sight.kind === 'sealed' ? '#ff6a5c' : sight.kind === 'secret' ? '#c9a4ff' : '#ffe27a', sight.x, (sight.y ?? world.height(sight.x, sight.z)) + 6, sight.z, 260));
  for (const b of buildings) if (b.name) names.add(sign(b.name, '#f2efe6', b.x, b.y + b.h + 3, b.z, 200));
  group.add(names);

  // ── The ways as lines over everything: who may take what ──
  const points: number[] = [], tints: number[] = [];
  for (const edge of city.edges) {
    color.set(WHO_TINT[edge.who]);
    for (let i = 0; i + 1 < edge.line.length; i++) { const a = edge.line[i], b = edge.line[i + 1]; points.push(a[0], a[2] + 1, a[1], b[0], b[2] + 1, b[1]); tints.push(color.r, color.g, color.b, color.r, color.g, color.b); }
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  lines.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  const graph = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.95, fog: false }));
  graph.renderOrder = 6; graph.visible = false;
  out.graph = graph;
  group.add(graph);

  const marks = new THREE.Group(), post = new THREE.MeshBasicMaterial({ color: 0xff3b30, depthTest: false, fog: false });
  group.add(marks);
  out.mark = (places) => {
    marks.clear();
    for (const p of places) { const one = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 14, 6), post); one.position.set(p.x, p.y + 7, p.z); one.renderOrder = 7; marks.add(one); }
  };

  stage.scene.add(group);
  // A name is read from close by: a town of a hundred names says nothing from its bridge.
  let tick = 0;
  stage.add({ update() {
    if (tick++ % 20 || !names.visible) return;
    const eye = stage.mode === 'orbit' ? stage.orbit.target : stage.focus;
    for (const one of names.children) one.visible = Math.hypot(one.position.x - eye.x, one.position.y - eye.y, one.position.z - eye.z) < one.userData.reach;
  } });
  return out;
}
