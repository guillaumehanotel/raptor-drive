import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { type Flourish, GUN } from '../../src/player/combat/revolver';
import { SIGHT, Targeting } from '../../src/player/combat/targeting';
import type { Props } from '../../src/props';
import { type Foe, nobody, type Zombies } from '../../src/zombies';
import type { lab as Lab } from './revolver';

/**
 * The same bench, by hand: slow the gun down, stop it, walk through the cycle of a shot, turn around him, see its points,
 * and whom he would shoot at and why. Open /tools/lab/revolver.html while Vite runs.
 */
export async function bench(lab: typeof Lab): Promise<void> {
  const { renderer, scene, camera, gun, pose, aiming, motion, marks, rest, weapon } = lab;
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 0.75, 0);
  camera.position.set(-1.6, 1.1, 2.6);
  scene.add(new THREE.GridHelper(80, 80, 0x7a6a52, 0x9b8a6e));

  const panel = document.body.appendChild(document.createElement('div'));
  panel.style.cssText = 'position:fixed;left:12px;top:12px;width:270px;padding:12px;background:#181c20e6;color:#f2efe6;font:13px/1.5 system-ui;border-radius:4px';
  const row = (label: string, input: HTMLElement) => { const l = panel.appendChild(document.createElement('label')); l.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:center'; l.append(label, input); return input; };
  const slide = (label: string, from: number, to: number, value: number, change: (v: number) => void) => {
    const input = row(label, document.createElement('input')) as HTMLInputElement;
    Object.assign(input, { type: 'range', min: String(from), max: String(to), step: '0.01', value: String(value) });
    input.oninput = () => change(+input.value);
    return input;
  };
  const tick = (label: string, change: (on: boolean) => void) => { const input = row(label, document.createElement('input')) as HTMLInputElement; input.type = 'checkbox'; input.onchange = () => change(input.checked); return input; };
  const button = (label: string, act: () => void) => { const b = panel.appendChild(document.createElement('button')); b.textContent = label; b.style.cssText = 'margin:3px 4px 3px 0'; b.onclick = act; };

  let rate = 1, frozen = false, held = false, tapped = false, cycle = -1, clock = 0, owed = 0;
  slide('Vitesse du temps', 0.02, 1, 1, (v) => (rate = v));
  const freeze = tick('Figer', (on) => { frozen = on; cycle = -1; });
  button('Image suivante', () => { freeze.checked = frozen = true; play(1 / 60); });
  slide('Cycle du fanning', 0, 1, 0, (v) => { cycle = v; freeze.checked = frozen = true; });
  button('Un tir', () => (tapped = true));
  tick('Maintenir', (on) => (held = on));
  const how = row('Rangement', document.createElement('select')) as HTMLSelectElement;
  for (const name of ['classic', 'quick', 'double', 'clumsy', 'blow', 'admire'] as Flourish[]) how.add(new Option(name, name));
  gun.choose = () => how.value as Flourish;
  button('Ranger', () => { gun.rounds = GUN.rounds; gun.since = GUN.rest + 1; gun.age = GUN.rest; if (gun.out) gun.state = 'ready'; });
  slide('Vitesse de marche', 0, 6.5, 0, (v) => (motion.speed = v));
  slide('Direction de marche', -3.14, 3.14, 0, (v) => (motion.drift = v));
  slide('Viser à gauche, à droite', -1.3, 1.3, 0, (v) => (aiming.yaw = -v));
  slide('Viser en bas, en haut', -0.95, 0.95, 0, (v) => (aiming.pitch = v));
  tick('Points de l’arme', (on) => { marks.visible = rest.visible = on; });

  // --- Whom he would shoot at -------------------------------------------------------------------------------------
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), foes: Foe[] = [], crowd = new THREE.Group(), lines = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x8d5a3a }));
  wall.position.set(-5, 1.1, 9);
  world.createCollider(RAPIER.ColliderDesc.cuboid(2, 1.1, 0.15).setTranslation(-5, 1.1, 9).setCollisionGroups(0x0001ffff));
  world.step();
  const body = new THREE.CapsuleGeometry(0.3, 1.2, 4, 10);
  for (const [i, [x, z]] of [[0, 9], [3, 7], [-5, 13], [6, 3], [-9, 6], [1, 25], [0.8, -3.5], [-4, -12]].entries()) {
    const foe = Object.assign(nobody(), { id: i + 1, tall: 1.8, wide: 0.35, hits: 1 });
    foe.at.set(x, 0, z);
    foes.push(foe);
    const mesh = new THREE.Mesh(body, new THREE.MeshStandardMaterial());
    mesh.position.set(x, 0.9, z);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.72, 0), new THREE.Vector3(x, 1.1, z)]), new THREE.LineBasicMaterial());
    crowd.add(mesh);
    lines.add(line);
  }
  crowd.add(wall, lines);
  crowd.visible = false;
  scene.add(crowd);
  const stand = {
    around(from: THREE.Vector3, range: number, out: Foe[]) { let n = 0; for (const foe of foes) if (foe.at.distanceTo(from) < range) { foe.menace = 0.3 + 0.55 * Math.max(0, 1 - foe.at.distanceTo(from) / 8); out[n++] = foe; } return n; },
    find: (id: number) => foes.some((foe) => foe.id === id),
  } as unknown as Zombies;
  const targeting = new Targeting(world, stand, { trunk: () => Infinity } as unknown as Props), eye = new THREE.Vector3(0, 0.72, 0);
  let view = 0;
  tick('Cibles', (on) => { crowd.visible = on; table.hidden = !on; });
  slide('Regard du joueur', -3.14, 3.14, 0, (v) => (view = -v));
  const table = panel.appendChild(document.createElement('pre'));
  table.style.cssText = 'margin:6px 0 0;font:11px/1.4 ui-monospace,monospace';
  table.hidden = true;
  const state = panel.appendChild(document.createElement('pre'));
  state.style.cssText = 'margin:6px 0 0;font:11px/1.4 ui-monospace,monospace';
  const aim = () => {
    targeting.choose(eye, view, aiming.yaw);
    const seen = targeting.candidates.slice(0, targeting.count);
    table.textContent = ['n°  m   écart score vue', ...foes.map((foe) => {
      const one = seen.find((c) => c.foe.id === foe.id), chosen = targeting.foe.id === foe.id, material = (lines.children[foe.id - 1] as THREE.Line).material as THREE.LineBasicMaterial;
      material.color.set(chosen ? 0x33dd55 : !one ? 0x777777 : one.seen === false ? 0xdd3322 : 0xe9a34b);
      ((crowd.children[foe.id - 1] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.copy(material.color);
      return `${foe.id}${chosen ? '←' : ' '} ${foe.at.length().toFixed(0).padStart(3)}  ${one ? `${one.angle.toFixed(2)}  ${one.score.toFixed(2)}  ${one.seen === null ? 'non testé' : one.seen ? 'libre' : 'masqué'}` : `hors du cône (${SIGHT.range} m)`}`;
    })].join('\n');
  };

  /** One image, `dt` s of the gun. */
  function play(dt: number): void {
    for (owed += dt; owed >= lab.STEP - 1e-9; owed -= lab.STEP) {
      clock += lab.STEP;
      if (gun.step(lab.STEP, { held, tapped, aligned: true, hurried: false })) lab.animator.jerk(0.6);
      tapped = false;
    }
    if (cycle >= 0) { // the shot falls at both ends of it
      const t = cycle * GUN.interval;
      Object.assign(gun, { state: 'fanning', fanned: true, age: t, since: t, next: GUN.interval - t <= GUN.lead ? GUN.interval - t : Infinity });
      weapon.put(true);
      dt = 0.02;
    }
    motion.path += motion.speed * dt;
    aiming.ahead = cycle >= 0 ? 0 : owed;
    aiming.speed = motion.speed;
    aiming.eager = held;
    pose.brace(gun, aiming, dt);
    lab.animator.update(motion, dt);
    pose.apply(gun, aiming, dt);
  }
  let last = performance.now();
  renderer.setScissorTest(false);
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!frozen || cycle >= 0) play(cycle >= 0 ? 0 : dt * rate);
    if (crowd.visible) aim();
    state.textContent = `${gun.state}  ${gun.age.toFixed(2)} s  ${gun.rounds}/6\npaume–chien ${(100 * pose.gap).toFixed(1)} cm`;
    orbit.update();
    renderer.setSize(innerWidth, innerHeight);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
}
