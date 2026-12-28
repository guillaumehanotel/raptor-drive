import * as THREE from 'three';
import { Belt, Climb, Grapple, Winch } from '../../adventure/tools';
import { underLamps } from '../../garage';
import { moss, paving, Relay, shape, type Site } from '../../relay';
import { corolle, glow } from '../../relay/horizon';
import { STRATA_GLSL } from '../../canton/ground';
import { butte } from '../../features';
import { perlin, smoothstep } from '../../noise';
import { lane, local, world } from '../../relay/site';
import { hourSlide, modeButtons, shadeGround } from '../common';
import type { Renewal } from '../contract';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';
import { compare } from './compare';

const STATES: [string, string][] = [['0', 'À sec'], ['1', 'Sécurisé'], ['2', 'Raccordé'], ['3', 'Réhabilité']];
/** Of the illustration: local x, y, z of the eye, then of what it looks at. */
const VIEWS = { picture: [3.4, 3.7, 19.4, 3.2, 2.7, -4], bakery: [13.2, 1.9, 7.5, 20.5, 1.9, -5], canal: [6.6, 1.5, 11.8, 13.5, 0.4, -4], pumps: [2.8, 1.9, 9.5, -7, 2.4, -4], above: [-6, 34, 44, 2, 0, -6],
  far: [220, 3.2, 60, 0, 5, -4], road: [66, 2.2, 25.5, 4, 3, 0], stop: [-27, 1.8, 17, 1, 2.2, -3], counter: [19.3, 1.6, -1.7, 20, 1.35, -5.2], round: [9.4, 1.7, -1.6, -2, 1.6, -6] } as const;
type View = keyof typeof VIEWS;
/** The way to La Corolle, local x, z. */
const CITY = [148, -760] as const;
/** Hills of red rock, where the canton has its own: the walls, the rubble and the beds of the Grande Route. Local x, z, m from the middle to the foot, height, seed. */
const BUTTES = [[-152, -236, 84, 52, 11], [178, -222, 88, 66, 4], [330, -84, 84, 60, 23], [-300, -70, 90, 56, 37], [262, 150, 74, 50, 8], [-250, 170, 70, 46, 15]] as const;
/** m of rock over the land there, and how much of it is bare. */
function hills(u: number, v: number): { rise: number; rock: number } {
  for (const [x, z, wide, high, seed] of BUTTES) {
    const far = Math.hypot(u - x, (v - z) * 1.18); if (far > wide * 1.2) continue;
    const { rise, rock } = butte(wide * (1 + 0.16 * perlin((u + seed * 40) / 46, v / 46, seed)) + 7 * perlin((u + seed * 13) / 17, v / 17, seed + 1) - far, high, u + seed * 90, v, seed);
    if (rise <= 0) continue;
    // Hard beds stand out, soft ones are eaten: as on the walls of the canton (src/canton/land.ts).
    const y = rise * high, bed = 5.6 + 1.4 * perlin(u / 210, v / 210, 7), at = y / bed + 0.7 * perlin(u / 64, v / 64, 8), t = at - Math.floor(at);
    return { rise: Math.max(0, y + rock * (bed * 0.5 * (smoothstep(0.12, 0.62, t) - t) + 1.1 * perlin(u / 8, v / 8, 9))), rock };
  }
  return { rise: 0, rock: 0 };
}
/** The beds of the canton on what is bare rock. */
function bedded(material: THREE.Material): void {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${STRATA_GLSL}\nvoid main() {`).replace('if (vKind.x > 0.02) {', 'if (vKind.x > 0.02) {\n        diffuseColor.rgb = mix(diffuseColor.rgb, strata(vec3(0.37, 0.115, 0.05), vAt), vKind.x * smoothstep(6.0, 11.0, vAt.y));');
  };
  material.customProgramCacheKey = () => 'relay-land';
}

export async function open(): Promise<void> {
  const site: Site = { at: new THREE.Vector3(0, 0, 0), heading: Math.PI }, base = (x: number, z: number) => {
    // Dunes on both sides of the road, higher as one looks further; a gap in them, through which the city shows.
    const [u, v] = local(site, x, z), gap = Math.abs(u * CITY[1] - v * CITY[0]) / Math.hypot(...CITY), open = v < 0 ? smoothstep(30, 110, gap) : 1;
    const away = smoothstep(16, 90, Math.abs(v - lane(u))) * smoothstep(60, 190, Math.hypot(u, v)) * open, crest = (t: number) => 1 - Math.abs(Math.sin(t)) ** 0.8;
    return (2.6 * Math.sin(x * 0.011 + 1) * Math.sin(z * 0.013) + 0.7 * Math.sin(x * 0.05) * Math.sin(z * 0.043 + 2)) * (0.3 + 0.7 * open) + away * (15 * crest(x * 0.0095 + 0.5 * Math.sin(z * 0.012) + 0.7) + 6 * crest(x * 0.02 - z * 0.013)) + hills(u, v).rise;
  };
  let relay: Relay | null = null;
  const start = world(site, [-33, 21]), mode = asked('mode', 'drive') as Mode;
  const stage = await Stage.open({
    land: {
      cell: 0.5, levels: 6, fine: 3.6, sight: 1500, biome: 1, height: (x, z) => shape(site, x, z, base(x, z), relay?.sand ?? 1),
      surface: (x, z) => ({ gravel: 0.3, heat: 0.4, rock: hills(...local(site, x, z)).rock, ...paving(site, x, z) }), tint: (x, z) => {
        const green = moss(site, x, z, relay?.sand ?? 1); if (green) return green;
        const [u, v] = local(site, x, z), { rise } = hills(u, v); return rise > 0 ? [0.47, 0.22, 0.11, smoothstep(0, 14, rise)] : null;
      },
    },
    hour: askedNumber('hour', 16.4), start: { x: start.x, z: start.z, heading: site.heading + Math.PI / 2 + 0.2 }, mode: mode === 'orbit' ? 'drive' : mode, shade: 48,
  });
  // A camera that stands still, for the pictures and the comparison. Before the relay: what is far from it is not drawn with everything.
  let still: readonly number[] | null = null;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3();
  stage.add({ update() {
    if (!still || stage.mode !== 'orbit') return;
    const [a, b, c, d, e, f] = still;
    stage.camera.position.copy(world(site, [a, c], b, eye));
    stage.camera.lookAt(world(site, [d, f], e, aim));
    stage.camera.updateMatrixWorld();
  } });
  const belt = new Belt(stage), winch = new Winch(belt), { vehicle } = stage, { min, max } = vehicle.extent;
  new Grapple(belt);
  new Climb(stage);
  winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body: vehicle.chassis, local: new THREE.Vector3(0, min.y + 0.62, max.z + 0.02), collider: vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
  const panel = new Panel('Le relais à réhabiliter');
  if (!['state', 'view'].some((key) => new URLSearchParams(location.search).has(key))) panel.root.classList.add('folded');
  let states: { set(value: string): void } | null = null;
  relay = new Relay(stage, { site, belt, winch, key: 'jpl-relay', refresh: (x, z, r) => stage.ground.refresh(x, z, r), onChange: (state) => states?.set(String(state)) });
  bedded(stage.ground.material);
  shadeGround(stage.ground, relay.mood);
  underLamps(relay.mood, vehicle.body, stage.hero.figure.root);
  await relay.bake();

  // The town behind, too far to go there.
  const town = await corolle(world(site, CITY), site.at, 1150);
  town.position.y = -1;
  stage.scene.add(town);
  stage.add({ update() { glow(town, stage.daylight.night); } });

  const look = (view: View | null, own: readonly number[] | null = null) => { still = view ? VIEWS[view] : own; keep('view', view); if (still) stage.setMode('orbit'); };
  stage.renderer.domElement.addEventListener('pointerdown', () => { if (still && stage.mode === 'orbit') { const [, , , d, e, f] = still, at = world(site, [d, f], e, aim); stage.orbit.look(at.x, at.z, 26, site.heading, 0.12); look(null); } });

  panel.group('Le chantier');
  states = panel.choice({ key: 'state', label: 'État', value: asked('state', String(relay.state)), options: STATES, change: (state) => { relay!.jump(Number(state) as Renewal); } });
  panel.button('Avant / après', () => { void compare(stage, relay!, () => { if (!still) look('picture'); }); });
  panel.button('Tout recommencer', () => { relay!.reset(); states!.set('0'); stage.place(start.x, start.z, site.heading + Math.PI / 2 + 0.2); stage.setMode('drive'); look(null); modes.set('drive'); });
  panel.group('Vue');
  const modes = modeButtons(panel, stage, mode);
  panel.choice({ key: 'view', label: 'Point de vue', value: asked('view', ''), options: [['picture', 'L’illustration'], ['pumps', 'Les pompes'], ['canal', 'Le canal'], ['bakery', 'Le fournil'], ['above', 'D’en haut'], ['far', 'La route, de loin'], ['road', 'La route, de près'], ['stop', 'L’arrêt'], ['counter', 'Le comptoir'], ['round', 'La place']], change: (view) => { look(view as View); modes.set('orbit'); } });
  hourSlide(panel, stage, askedNumber('hour', 16.4));
  panel.group('Commandes', false);
  panel.keys([['E', 'Agir, attacher'], ['J', 'Lasso, grappin'], ['F', 'Monter, descendre']]);
  photoMode(panel, stage);

  if (new URLSearchParams(location.search).has('state')) relay.jump(askedNumber('state', 0) as Renewal);
  const view = asked('view', '');
  if (view in VIEWS) look(view as View); else if (mode === 'orbit') { stage.setMode('orbit'); stage.orbit.look(0, 0, 40, site.heading, 0.3); }
  Object.assign(window, { __lab: { stage, relay, winch, belt, look, site } });
  stage.run();
}
