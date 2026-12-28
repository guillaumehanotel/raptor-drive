import * as THREE from 'three';
import { Belt, Climb, Grapple, Winch } from '../../adventure/tools';
import { Mood } from '../../architecture/material';
import { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { underLamps } from '../../garage';
import { moss, paving, Relay, shape, type Site } from '../../relay';
import { skyline } from '../../relay/draw';
import { world } from '../../relay/site';
import { hourSlide, modeButtons, shadeGround } from '../common';
import type { Renewal } from '../contract';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';
import { compare } from './compare';

const STATES: [string, string][] = [['0', 'À sec'], ['1', 'Sécurisé'], ['2', 'Raccordé'], ['3', 'Réhabilité']];
/** Of the illustration: local x, y, z of the eye, then of what it looks at. */
const VIEWS = { picture: [3.4, 3.7, 19.4, 3.2, 2.7, -4], bakery: [13.2, 1.9, 7.5, 20.5, 1.9, -5], canal: [6.6, 1.5, 11.8, 13.5, 0.4, -4], pumps: [2.8, 1.9, 9.5, -7, 2.4, -4], above: [-6, 34, 44, 2, 0, -6] } as const;
type View = keyof typeof VIEWS;

export async function open(): Promise<void> {
  const site: Site = { at: new THREE.Vector3(0, 0, 0), heading: Math.PI }, base = (x: number, z: number) => 2.6 * Math.sin(x * 0.011 + 1) * Math.sin(z * 0.013) + 0.7 * Math.sin(x * 0.05) * Math.sin(z * 0.043 + 2);
  let relay: Relay | null = null;
  const start = world(site, [-33, 21]), mode = asked('mode', 'drive') as Mode;
  const stage = await Stage.open({
    land: {
      cell: 0.5, levels: 6, fine: 3.6, sight: 1500, biome: 1, height: (x, z) => shape(site, x, z, base(x, z), relay?.sand ?? 1),
      surface: (x, z) => ({ gravel: 0.3, heat: 0.4, ...paving(site, x, z) }), tint: (x, z) => moss(site, x, z, relay?.sand ?? 1),
    },
    hour: askedNumber('hour', 16.4), start: { x: start.x, z: start.z, heading: site.heading + Math.PI / 2 + 0.2 }, mode: mode === 'orbit' ? 'drive' : mode, shade: 48,
  });
  const belt = new Belt(stage), winch = new Winch(belt), { vehicle } = stage, { min, max } = vehicle.extent;
  new Grapple(belt);
  new Climb(stage);
  winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body: vehicle.chassis, local: new THREE.Vector3(0, min.y + 0.62, max.z + 0.02), collider: vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
  const panel = new Panel('Le relais à réhabiliter');
  if (!['state', 'view'].some((key) => new URLSearchParams(location.search).has(key))) panel.root.classList.add('folded');
  let states: { set(value: string): void } | null = null;
  relay = new Relay(stage, { site, belt, winch, key: 'jpl-relay', refresh: (x, z, r) => stage.ground.refresh(x, z, r), onChange: (state) => states?.set(String(state)) });
  shadeGround(stage.ground, relay.mood);
  underLamps(relay.mood, vehicle.body, stage.hero.figure.root);
  await relay.bake();

  // The town behind, too far to go there.
  const far = new Builder(true, 0.1), city = world(site, [40, -760], -12);
  far.at([city.x, city.y, city.z], site.heading, () => skyline(far));
  const town = new Model(far, new Mood().set({ uGrime: 0.2, uSandy: 0.2 }));
  town.group.children.forEach((one) => { one.castShadow = false; });
  stage.scene.add(town.group);

  // A camera that stands still, for the pictures and the comparison.
  let still: View | null = null;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3();
  stage.add({ update() {
    if (!still || stage.mode !== 'orbit') return;
    const [a, b, c, d, e, f] = VIEWS[still];
    stage.camera.position.copy(world(site, [a, c], b, eye));
    stage.camera.lookAt(world(site, [d, f], e, aim));
  } });
  const look = (view: View | null) => { still = view; keep('view', view); if (view) stage.setMode('orbit'); };
  stage.renderer.domElement.addEventListener('pointerdown', () => { if (still && stage.mode === 'orbit') { const [, , , d, e, f] = VIEWS[still], at = world(site, [d, f], e, aim); stage.orbit.look(at.x, at.z, 26, site.heading, 0.12); look(null); } });

  panel.group('Le chantier');
  states = panel.choice({ key: 'state', label: 'État', value: asked('state', String(relay.state)), options: STATES, change: (state) => { relay!.jump(Number(state) as Renewal); } });
  panel.button('Avant / après', () => { void compare(stage, relay!, () => look(still ?? 'picture')); });
  panel.button('Tout recommencer', () => { relay!.reset(); states!.set('0'); stage.place(start.x, start.z, site.heading + Math.PI / 2 + 0.2); stage.setMode('drive'); look(null); modes.set('drive'); });
  panel.group('Vue');
  const modes = modeButtons(panel, stage, mode);
  panel.choice({ key: 'view', label: 'Point de vue', value: asked('view', ''), options: [['picture', 'L’illustration'], ['pumps', 'Les pompes'], ['canal', 'Le canal'], ['bakery', 'Le fournil'], ['above', 'D’en haut']], change: (view) => { look(view as View); modes.set('orbit'); } });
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
