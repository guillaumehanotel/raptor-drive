import * as THREE from 'three';
import { Objective } from '../../adventure/objective';
import { Talk } from '../../adventure/talk';
import { Belt, Climb, Grapple, Winch } from '../../adventure/tools';
import { Mood } from '../../architecture/material';
import { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { buildGarage, underLamps } from '../../garage';
import { Roadside } from '../../pilot/roadside';
import { read, STEPS, Story, type Step } from '../../pilot/story';
import { drive, layOut, onRoad, yard } from '../../pilot/way';
import { createRealm, defaultConfig, loadRealm, type Realm } from '../../realm';
import { moss, paving, RADIUS, Relay, shape } from '../../relay';
import { skyline } from '../../relay/draw';
import { shadeGround } from '../common';
import { Stage } from '../stage';
import { Panel, asked } from '../ui';
import { Ways } from '../world/scenery';

const SIGHT = 2600, NAMES: Record<Step, string> = { call: 'Le garage', road: 'La route', relay: 'Le relais', after: 'Le départ', round: 'La fournée' };

export async function open(): Promise<void> {
  const realm = await loadRealm().catch(() => createRealm(defaultConfig(7))), way = layOut(realm), { center, relay: site } = way, land = realm.landAt(center, SIGHT);
  let relay: Relay | null = null;
  // The relief under the relay is asked for again each time the sand goes down: kept, every half metre.
  const WIDE = RADIUS * 4 + 9, gx = Math.round(site.at.x * 2 - WIDE / 2), gz = Math.round(site.at.z * 2 - WIDE / 2), kept = new Float32Array(WIDE * WIDE).fill(NaN), faces: (ReturnType<NonNullable<typeof land.surface>> | undefined)[] = [];
  const slot = (x: number, z: number) => { const a = x * 2 - gx, b = z * 2 - gz; return Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a < WIDE && b < WIDE ? b * WIDE + a : -1; };
  const relief = (x: number, z: number) => { const k = slot(x, z); if (k < 0) return land.height(x, z); return Number.isNaN(kept[k]) ? (kept[k] = land.height(x, z)) : kept[k]; };
  const face = (x: number, z: number) => { const k = slot(x, z); return k < 0 ? land.surface!(x, z) : (faces[k] ??= land.surface!(x, z)); };
  const height = (x: number, z: number) => {
    const base = relief(x, z), away = Math.hypot(x - site.at.x, z - site.at.z);
    if (away < RADIUS) { const own = shape(site, x, z, base, relay?.sand ?? 1); return own + (base - own) * onRoad(way, x, z); }
    return yard(way, x, z, base);
  };
  const near = (x: number, z: number, reach: number) => Math.hypot(x - site.at.x, z - site.at.z) < reach;
  const stage = await Stage.open({
    land: {
      ...land, height, cell: 0.5, levels: 7, fine: 3.4, finest: (x, z, side) => near(x, z, 52 + side * 0.7),
      surface: (x, z) => {
        const base = face(x, z);
        if (near(x, z, 160)) { const { dirt } = paving(site, x, z); return { ...base, dirt: Math.max(base.dirt ?? 0, dirt * (1 - (base.asphalt ?? 0))) }; }
        return { ...base, dirt: Math.max(base.dirt ?? 0, 0.8 * drive(way, x, z)) };
      },
      tint: (x, z) => moss(site, x, z, relay?.sand ?? 1) ?? land.tint?.(x, z) ?? null,
    },
    hour: 15.6, start: { x: way.garage.at.x, z: way.garage.at.z, heading: way.garage.heading }, mode: 'walk', shade: 52, clock: true,
  });
  const belt = new Belt(stage), winch = new Winch(belt), { vehicle } = stage, { min, max } = vehicle.extent, talk = new Talk(stage), objective = new Objective(stage);
  new Grapple(belt);
  new Climb(stage);
  winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body: vehicle.chassis, local: new THREE.Vector3(0, min.y + 0.62, max.z + 0.02), collider: vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
  const bare = new Set(stage.scene.children);
  relay = new Relay(stage, { site, belt, winch, talk, objective, key: 'jpl-pilot-relay', foot: true, refresh: (x, z, r) => stage.ground.refresh(x, z, r) });
  shadeGround(stage.ground, relay.mood);
  const relayOnly = stage.scene.children.filter((one) => !bare.has(one));
  const garage = buildGarage(stage, { at: way.garage.at, heading: way.garage.heading, realm, open: true });

  const garageOnly = stage.scene.children.filter((one) => !bare.has(one) && !relayOnly.includes(one));
  farAway(stage, [[relayOnly, site.at], [garageOnly, new THREE.Vector3(way.garage.at.x, way.garage.at.y, way.garage.at.z)]]);

  // Pete and his vehicle are lit by the place they are closest to.
  const worn = new Mood(), wear = ({ uniforms }: Mood) => { const own = worn.uniforms as Record<string, { value: unknown }>; for (const [name, one] of Object.entries(uniforms)) own[name].value = one.value; };
  underLamps(worn, vehicle.body, stage.hero.figure.root);
  wear(garage.mood);
  stage.add({ update() { wear(near(stage.focus.x, stage.focus.z, 300) ? relay!.mood : garage.mood); } });

  // The roads take the height of what was levelled.
  const levelled = Object.create(realm, { height: { value: (x: number, z: number) => height(x - center.x, z - center.z) } }) as Realm, ways = new Ways(stage, levelled, center, SIGHT - 400);
  ways.fill();
  stage.add(ways);
  // Nothing on any road, nor just beside it: those that cross count too.
  const paved = (x: number, z: number) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => { const { asphalt = 0, dirt = 0 } = land.surface!(x + a, z + b); return asphalt > 0.05 || dirt > 0.2; });
  new Roadside(stage, way, height, (x, z) => paved(x, z) || near(x, z, RADIUS) || Math.hypot(x - way.garage.at.x, z - way.garage.at.z) < 34 || drive(way, x, z) > 0);

  // The capital, smaller and closer than it is: nobody goes there today.
  const far = new Builder(true, 0.1), cx = site.at.x + 1500 * Math.sin(way.city), cz = site.at.z + 1500 * Math.cos(way.city);
  far.at([cx, height(cx, cz) - 6, cz], way.city + Math.PI, () => skyline(far));
  const town = new Model(far, new Mood().set({ uGrime: 0.2, uSandy: 0.2 }));
  town.group.children.forEach((one) => { one.castShadow = false; });
  stage.scene.add(town.group);
  await Promise.all([relay.bake(), garage.ready]);

  const story = new Story(stage, way, garage, relay, objective), panel = new Panel('La première livraison'), wanted = asked('step', '') as Step;
  panel.root.classList.add('folded');
  const go = (step: Step) => { if (step === 'call' || step === 'road') relay!.reset(); if (step === 'after') relay!.jump(3); if (step === 'relay' && relay!.state === 3) relay!.reset(); talk.hush(); story.resume(step); return settle(); };
  /** The land where one wakes up, before one sees it. */
  const settle = async () => {
    const curtain = document.getElementById('lab-loading')!, { x, z } = stage.mode === 'drive' ? vehicle.chassis.translation() : stage.hero.position, eye = { x, z };
    curtain.hidden = false;
    stage.paused = true;
    do await new Promise((next) => setTimeout(next)); while (stage.ground.follow(eye, 60) > 0);
    stage.paused = false;
    curtain.hidden = true;
  };
  panel.group('Reprendre à');
  for (const step of STEPS.slice(0, 4)) panel.button(NAMES[step], () => void go(step));
  panel.group('Partie');
  panel.button('Tout recommencer', () => { localStorage.removeItem('jpl-pilot'); void go('call'); });
  panel.group('Commandes', false);
  panel.keys([['E', 'Agir, attacher'], ['J', 'Lasso, grappin'], ['F', 'Monter, descendre'], ['Maj', 'Boost']]);
  if (STEPS.includes(wanted)) await go(wanted); else { story.resume(read()); await settle(); }
  Object.assign(window, { __lab: { stage, realm, way, relay, garage, story, winch, belt } });
  stage.run();
}

/** What is too far to be told from the sand is not drawn. By the layers: `visible` belongs to who built it. */
function farAway(stage: Stage, places: [THREE.Object3D[], THREE.Vector3][]): void {
  const shown = places.map(() => true);
  let wait = 0;
  stage.add({ update(dt) {
    if ((wait -= dt) > 0) return;
    wait = 0.4;
    places.forEach(([all, at], k) => {
      const on = at.distanceTo(stage.camera.position) < (shown[k] ? 1150 : 1100);
      if (on === shown[k]) return;
      shown[k] = on;
      for (const one of all) one.traverse((o) => (on ? o.layers.enable(0) : o.layers.disable(0)));
    });
  } });
}
