import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import { Home, homeLand, homeSoil, ruts, type State } from '../../home/home';
import { Rig, underLamps, type CharmId, type PaintId, type PieceId } from '../../home/rig';
import { fbm, smoothstep } from '../../noise';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

type Spot = [x: number, y: number, z: number];
/** Places to look from: the eye, over the ground there, and the point it looks at. `truck`: where it stands in that picture. */
export const VIEWS: Record<string, { name: string; at: Spot; to: Spot; truck?: Spot }> = {
  road: { name: 'Depuis la route', at: [2.9, 1.15, 17.0], to: [-0.95, 2.65, -1], truck: [-3.4, 0, 6.2] },
  post: { name: 'La boîte aux lettres', at: [-6.15, 1.3, 15.7], to: [0.5, 2.5, -1], truck: [3.4, 0, 8.2] },
  back: { name: 'Derrière', at: [-6.2, 1.6, -17.5], to: [0.9, 2.2, -9], truck: [4.7, 0, 7.4] },
  face: { name: 'De face', at: [0.9, 1.25, 12.4], to: [0.1, 3.45, 0], truck: [-5, 0, 6.2] },
  dusk: { name: 'La cour', at: [6.2, 1.2, 13.6], to: [-0.7, 3.2, -1.5], truck: [-3.4, 0, 6.2] },
  far: { name: 'De loin', at: [-20, 2.6, 25], to: [0, 4.0, -3], truck: [4.7, 0, 7.4] },
  side: { name: 'La caravane', at: [-12.2, 1.6, -1.2], to: [-3.6, 2.0, -5], truck: [4.7, 0, 7.4] },
  shed: { name: 'L’appentis', at: [8.6, 1.5, -0.9], to: [5.2, 1.15, -6] },
  hall: { name: 'L’atelier', at: [-1.6, 1.62, -0.95], to: [1.4, 1.55, -8.4], truck: [4.7, 0, 7.4] },
  bench: { name: 'L’établi', at: [-0.9, 1.6, -5.2], to: [3.4, 1.4, -1.9], truck: [4.7, 0, 7.4] },
  map: { name: 'La carte', at: [0.7, 1.55, -4.9], to: [-0.9, 1.5, -9], truck: [4.7, 0, 7.4] },
  room: { name: 'La caravane, dedans', at: [-2.5, 1.55, -4.3], to: [-5.5, 1.0, -6.9], truck: [4.7, 0, 7.4] },
  rack: { name: 'Les préparations', at: [0.9, 1.6, -3.4], to: [-3.3, 1.2, -1.3], truck: [4.7, 0, 7.4] },
  out: { name: 'Depuis le fond', at: [0.5, 1.6, -8.2], to: [-0.1, 1.7, 2], truck: [2.6, 0, 9.4] },
  bay: { name: 'Camion rentré', at: [-0.9, 1.7, 5.4], to: [0.2, 1.9, -3], truck: [0.15, 0.06, -3.5] },
};
/** Beyond the yard, only here: long dunes, then the mesas of the Confins. */
function height(x: number, z: number): number {
  const far = Math.hypot(x, z), mesa = smoothstep(0.18, 0.27, fbm(x * 0.0022 + 5, z * 0.0022 + 1, 4, 41)) * smoothstep(300, 560, far);
  return homeLand(x, z) + mesa * (52 + 40 * fbm(x * 0.005, z * 0.005, 3, 5));
}
export async function open(): Promise<void> {
  const hour = askedNumber('hour', 17), mode = asked('mode', 'walk') as Mode, first = VIEWS[asked('view', 'road')] ?? VIEWS.road, state = Math.min(2, Math.max(0, Math.round(askedNumber('state', 1)))) as State;
  const tint = (x: number, z: number): [number, number, number, number] => { const [r, g, b, a] = homeSoil(x, z), red = Math.hypot(x, z) > 280 ? smoothstep(6, 22, height(x, z)) : 0; return [r + (0.4 - r) * red, g + (0.15 - g) * red, b + (0.08 - b) * red, a]; };
  const stage = await Stage.open({
    land: { height, tint, surface: (x, z) => { const worn = Math.abs(z) < 40 ? ruts(x, z) : 0; return { heat: 0.2, dirt: worn * 0.95, gravel: 0.12 + 0.3 * worn }; }, biome: 1, sight: 2200, haze: 420, cell: 0.25, levels: 7 },
    hour, start: { x: 4.7, z: 7.4, heading: Math.PI + 0.7 }, mode, shade: 46,
  });
  const mood = new Mood();
  shadeGround(stage.ground, mood);
  const home = await Home.open(mood, stage.world, { state }), rig = await Rig.open(home, stage.vehicle);
  underLamps(mood, stage.vehicle.body, stage.hero.figure.root);
  stage.scene.add(home.group);
  stage.ground.decks.push(home.deck);
  stage.add(liveMood(stage, mood)); stage.add({ update() { const { uPower } = mood.uniforms; uPower.value = home.lamps(uPower.value); } });
  await home.light();
  rig.actions((one) => stage.actions.add(one), (line) => stage.say(line));

  const panel = new Panel('Le garage de Pete');
  const level = (x: number, z: number) => home.deck(x, z, 1) ?? height(x, z);
  /** It is delivered from a metre up: on its wheels at once, or a picture taken early shows it in the air. */
  const rest = (vehicle: Stage['vehicle']) => { const t = vehicle.chassis.translation(); vehicle.chassis.setTranslation({ x: t.x, y: height(t.x, t.z) + 0.03, z: t.z }, true); vehicle.capture(); vehicle.capture(); vehicle.sync(1); };
  const park = ([x, y, z]: Spot) => {
    const { vehicle } = stage, yaw = y > 0 ? Math.PI : x < 0 ? Math.PI - 0.55 : Math.PI + 0.75;
    if (y > 0) home.park(vehicle); else if (!vehicle.deliver(x, z, yaw, height(x, z))) console.warn('Pas la place pour le camion', x, z); else rest(vehicle);
  };
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const look = (at: Spot, to: Spot, truck?: Spot) => { if (truck) park(truck); eye = { at: new THREE.Vector3(at[0], level(at[0], at[2]) + at[1], at[2]), to: new THREE.Vector3(...to) }; };
  const visit = (id: string) => { const { at, to, truck } = VIEWS[id]; if (stage.mode === 'orbit') look(at, to, truck); else { if (stage.mode === 'drive') stage.setMode('walk'); stage.putPete(at[0], at[2], Math.atan2(to[0] - at[0], to[2] - at[2]), level(at[0], at[2]) + 0.02); } };
  panel.choice({ key: 'state', label: 'Le garage', value: String(state), options: [['0', 'Oublié'], ['1', 'Les clients reviennent'], ['2', 'Connu de toute la région']], change: (value) => { home.state = Number(value) as State; } });
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  panel.choice({ key: 'view', label: 'Aller voir', value: asked('view', 'road'), options: Object.entries(VIEWS).map(([id, { name }]) => [id, name]), change: visit });
  const facts = panel.facts(), tell = () => { facts.textContent = `Le camion porte ${rig.capacity} colis${rig.winch ? ', treuil monté' : ''}`; };
  rig.onChange = tell; tell();
  panel.button('Remettre le camion comme avant', () => rig.strip());

  // At the wheel, one comes in from the road: the whole sign on the left, the face of the house over the bonnet.
  if (mode === 'drive' && first === VIEWS.road) { stage.place(-3.2, 11.5, Math.PI - 0.12); rest(stage.vehicle); stage.follow.recenter(); } else park(first.truck ?? [4.7, 0, 7.4]);
  if (mode === 'walk') { const { at, heading } = first === VIEWS.road ? { at: new THREE.Vector3(1.6, 0, 9.8), heading: Math.PI + 0.12 } : { at: new THREE.Vector3(first.at[0], level(first.at[0], first.at[2]), first.at[2]), heading: Math.atan2(first.to[0] - first.at[0], first.to[2] - first.at[2]) }; stage.putPete(at.x, at.z, heading, at.y + 0.02); }
  if (mode === 'orbit') look(first.at, first.to);
  const passer = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false }, beam = stage.vehicle.body.getObjectByProperty('isSpotLight', true) as THREE.SpotLight | undefined;
  stage.add({ update(dt) {
    if (eye && stage.mode === 'orbit') { stage.camera.position.copy(eye.at); stage.camera.lookAt(eye.to); stage.camera.updateMatrixWorld(); }
    if (beam && stage.mode !== 'drive') beam.intensity = 0; // parked: the evening belongs to the lamps
    home.watch(stage.camera); home.live(dt); rig.live(dt);
    passer.at.copy(stage.focus); passer.driving = stage.mode === 'drive';
    home.crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer);
  } });
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { eye = null; }, { passive: true });
  photoMode(panel, stage, 'garage');
  const wear = ({ paint, pieces, charm }: { paint?: PaintId; pieces?: PieceId[]; charm?: CharmId | null }) => { rig.strip(); if (paint) rig.paint(paint); for (const id of pieces ?? []) rig.toggle(id); if (charm) rig.charm(charm); };
  Object.assign(window, { __lab: { stage, mood, home, rig, look, visit, park, wear, views: VIEWS, ready: () => !home.waiting } });
  stage.run();
}
