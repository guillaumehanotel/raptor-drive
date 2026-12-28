import { archway, buttress, boulder, bridge, chimney, cliff, coping, flags, flue, fountain, kerb, oven, piercedWall, plinth, rect, round, rubble, stairs, STONE, vigas, voussoirs, wall, adobe } from '../../architecture/clay/masonry';
import { Path } from '../../architecture/clay/sdf';
import { Mood } from '../../architecture/material';
import { arch, Builder, type Look, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import * as parts from '../../architecture/parts';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber } from '../ui';

const P = parts.PAINT;
const LIME: Look = { color: 0xd9cf8e, wear: 0.1 }, CREAM: Look = { color: 0xecd2a0, wear: 0.05 }, RED: Look = { color: 0xb25a45, wear: 0.12 };

/** A corner of a house as in the bakery's picture: two bodies, an arch, a door, windows, a parapet. */
function house(b: Builder): void {
  const door = archway(1.15, 2.25), window = rect(0.95, 1.2, 0, 0.6, 0.06);
  adobe(b, {
    look: LIME, foot: { h: 0.72, look: RED, out: 0.035 }, reveal: CREAM, soft: 0.055, trim: CREAM, chips: 6,
    bodies: [
      { w: 9, h: 6.4, d: 7, at: [0, 0, -3.5], parapet: [0.75, 0.42], worn: 1, batter: 0.16 },
      { w: 3.6, h: 4.1, d: 3, at: [5.4, 0, -2.6], parapet: [0.5, 0.36], batter: 0.14, round: 0.3 },
    ],
    holes: [
      { flat: archway(2.7, 2.9), at: [-2.1, 0, 0], deep: 1.6, flare: 0.1 },
      { flat: door, at: [1.6, 0.02, 0], deep: 0.55, frame: [0.26, 0.1] },
      { flat: window, at: [-3, 3.9, 0], deep: 0.36, frame: [0.17, 0.08] }, { flat: window, at: [-0.4, 3.9, 0], deep: 0.36, frame: [0.17, 0.08] }, { flat: round(0.5, 0, 0.6), at: [2.4, 3.85, 0], deep: 0.36, frame: [0.2, 0.09] },
      { flat: rect(0.8, 1, 0, 0.5, 0.06), at: [5.5, 1.35, -1.1], deep: 0.34, flare: 0.35 },
    ],
    more: [buttress(0.8, 3.1, 0.75).at(3.55, 0, -0.1)],
    scars: [{ at: [-4.1, 1.7, 0], size: 1.0, tall: 0.9 }, { at: [0.55, 3.2, 0], size: 0.75, tall: 0.6 }, { at: [3.6, 5.3, 0], size: 0.95, tall: 0.8 }, { at: [6.6, 2.7, -1.1], size: 0.7 }],
  });
  b.at([-2.1, 0, 0], 0, () => voussoirs(b, 2.7, 1.55, { tall: 0.36, deep: 0.34, out: 0.07, key: { color: P.red, kind: 'terracotta' } }));
  b.at([1.6, 0.02, -0.5], 0, () => b.slab(arch(1.2, 2.3), 0.08, { color: P.turquoise, kind: 'wood', bevel: 0.02, soft: true }));
  for (const [x, y] of [[-3, 3.9], [-0.4, 3.9]]) { b.at([x, y, -0.28], 0, () => parts.glazing(b, [[-0.5, 0], [0.5, 0], [0.5, 1.22], [-0.5, 1.22]], { bars: [2, 2], lit: 0 })); b.at([x, y - 0.14, 0], 0, () => plinthSill(b)); }
  b.at([2.4, 4.45, -0.28], 0, () => parts.glazing(b, Array.from({ length: 20 }, (_, k) => [Math.cos((k / 10) * Math.PI) * 0.53, Math.sin((k / 10) * Math.PI) * 0.53] as [number, number]), { bars: [2, 2], lit: 1 }));
  b.at([5.5, 1.35, -1.36], 0, () => parts.glazing(b, [[-0.42, 0], [0.42, 0], [0.42, 1.02], [-0.42, 1.02]], { bars: [2, 2], lit: 0 }));
  b.at([0, 5.35, 0], 0, () => vigas(b, 8.6, 9));
  b.at([-2.6, 6.2, -4], 0, () => chimney(b, 1.6, 0.85));
  b.at([2.2, 6.1, -4.4], 0, () => flue(b));
  b.at([-2.1, 0, -1.3], 0, () => { b.clay(oven(0.95), { color: 0xb98a63 }, { cell: 0.06, floor: 0 }); b.lamp([0, 0.6, 0.3], 4, 1.2); });
}
function plinthSill(b: Builder): void { b.at([0, 0, 0.06], 0, () => coping(b, 1.35, 0.34, 0.14, STONE, 1.35)); }

/** Everything in one small place, as the picture of the bakery is made: one comes over the bridge, the house on the left, the rock behind. */
function scene(b: Builder): void {
  b.at([-6.6, 0, -4.2], 0.62, () => b.apart(() => house(b)));
  b.at([0.2, 0, 6.2], Math.PI / 2 + 0.1, () => bridge(b, 8, 2.7, { turn: -0.35, rise: 0.5 }));
  b.at([7.2, 0, -7.6], -0.5, () => { pierced(b); });
  b.at([11.2, 0, -3.4], -1.15, () => stairs(b, 11, 1.5, { wall: 2, foot: { h: 0.4, look: RED } }));
  b.at([3.4, 0, -6.4], 0, () => fountain(b));
  b.at([1, 0, -28], 0, () => cliff(b, 60, 16, { lean: (t, x) => 2.4 * Math.sin(x * 0.17) + 2.4 * Math.max(0, t - 0.55) }));
  b.at([1.4, 0.045, -4.6], 0, () => flags(b, 19, 14, { inside: (x, z) => Math.hypot(x / 9.4, z / 6.8) < 1 && z < 6.6 }));
  kerb(b, new Path(Array.from({ length: 40 }, (_, k) => { const a = 0.32 - (k / 39) * 3.4; return [1.4 + Math.cos(a) * 9.7, 0, -4.6 + Math.sin(a) * 7.1] as P3; })));
  for (const [x, z, r] of [[-11.5, 3.6, 0.8], [7.5, 5.5, 1], [8.9, 6.4, 0.55], [-9, 6, 1.2], [5.2, 8.2, 0.7]]) b.at([x, 0, z], b.random() * 6, () => boulder(b, r));
  b.at([6.2, 0, 6.6], 0, () => rubble(b, 1.6, 14, 0.26));
  b.at([-5.4, 0, 5], 0, () => rubble(b, 1.6, 14, 0.24));
}
function pierced(b: Builder): void {
  piercedWall(b, 5.4, 2.9, 0.42, CREAM, { w: 2.7, h: 1.7, y: 0.75 }, { foot: { h: 0.5, look: RED, out: 0.03 }, reveal: RED });
  b.at([0, 2.86, -0.21], 0, () => coping(b, 5.5, 0.56));
}
const PIECES: Record<string, { name: string; draw(b: Builder): void; eye: P3; to: P3 }> = {
  scene: { name: 'Une place', draw: scene, eye: [0.9, 2.05, 9.6], to: [-1.1, 1.75, -4] },
  house: { name: 'Maison d’adobe', draw: house, eye: [4.6, 1.75, 8.2], to: [0.1, 2.7, -1] },
  near: { name: 'De près', draw: house, eye: [0.9, 1.75, 4.2], to: [-1.6, 1.9, -0.5] },
  bridge: { name: 'Pont', draw: (b) => bridge(b, 8.5, 2.6, { turn: 0.5, rise: 0.55 }), eye: [5.6, 1.9, 5.2], to: [-0.4, 0.5, 0.2] },
  claustra: { name: 'Claustra', draw: pierced, eye: [1.9, 1.7, 5], to: [0, 1.5, 0] },
  stairs: { name: 'Escalier', draw: (b) => stairs(b, 11, 1.6, { wall: 1, foot: { h: 0.4, look: RED } }), eye: [4.6, 1.8, 4.2], to: [0.2, 1.1, -1.6] },
  fountain: { name: 'Fontaine', draw: (b) => void fountain(b), eye: [2.4, 1.8, 3.2], to: [0, 0.75, 0] },
  arch: { name: 'Mur et arc', draw: (b) => { wall(b, 6, 3.8, 0.6, CREAM, [{ flat: archway(2.4, 2.8), frame: [0, 0] }], { foot: { h: 0.6, look: RED, out: 0.03 } }); voussoirs(b, 2.4, 1.6, { deep: 0.62, jambs: 1.6, key: { color: P.red, kind: 'terracotta' } }); b.at([4.2, 0, 0], 0, () => { plinth(b, 2, 0.7); b.clay(buttress(0.8, 3, 0.8).at(0, 0, 0), CREAM); }); }, eye: [4, 1.75, 6.4], to: [1.2, 1.7, 0] },
  cliff: { name: 'Falaise', draw: (b) => { cliff(b, 30, 13, { lean: (t, x) => 1.2 * Math.sin(x * 0.25) + 2 * Math.max(0, t - 0.55) }); b.at([-6, 0, 5], 0, () => boulder(b, 1.4)); b.at([4, 0, 4.4], 0, () => rubble(b, 2.2, 16, 0.4)); }, eye: [5.5, 1.75, 15], to: [-1, 4.8, 0] },
};

export async function open(): Promise<void> {
  const mode = asked('mode', 'orbit') as Mode, stage = await Stage.open({ land: { height: () => 0, surface: () => ({ gravel: 0.4, heat: 0.4 }), biome: 5, sight: 700 }, hour: askedNumber('hour', 15.75), start: { x: 14, z: 14, heading: Math.PI }, mode, shade: 42 });
  stage.vehicle.body.visible = mode === 'drive';
  const mood = new Mood().set({ uGrime: askedNumber('wear', 0.25), uSandy: askedNumber('sand', 0.15) });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  let id = asked('piece', 'scene') in PIECES ? asked('piece', 'scene') : 'scene', model: Model | null = null;
  const panel = new Panel('Volumes sculptés');
  // The eye stands where it is told until somebody takes it.
  let still = mode === 'orbit';
  const frame = () => { const { eye: [x, y, z], to: [a, , c] } = PIECES[id]; stage.orbit.look(a, c, Math.hypot(x - a, z - c), Math.atan2(x - a, z - c), Math.max(0.03, Math.atan2(y - 1.5, Math.hypot(x - a, z - c)))); still = mode === 'orbit'; };
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { still = false; }, { passive: true });
  stage.add({ update() { if (still && stage.mode === 'orbit') { stage.camera.position.set(...PIECES[id].eye); stage.camera.lookAt(...PIECES[id].to); } } });
  const build = async () => {
    const builder = new Builder(asked('far', '0') === '1', 0.1), start = performance.now();
    PIECES[id].draw(builder.reseed(askedNumber('seed', 1)));
    const drawn = performance.now() - start, next = new Model(builder, mood);
    model?.dispose(stage.world);
    model = next;
    stage.scene.add(next.group);
    next.solidify(stage.world);
    await next.bake(() => 0, 0.3);
    facts.textContent = `${next.triangles.toLocaleString('fr-FR')} triangles, ${(builder.hull.index.length / 3).toLocaleString('fr-FR')} pour les chocs, ${Math.round(drawn)} ms à construire`;
  };
  panel.choice({ key: 'piece', label: 'Pièce', value: id, options: Object.entries(PIECES).map(([key, { name }]) => [key, name]), change: (next) => { id = next; void build().then(frame); } });
  panel.toggle('far', 'Modèle lointain', asked('far', '0') === '1', () => void build());
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, askedNumber('hour', 15.75));
  const facts = panel.facts();
  await build();
  if (mode === 'orbit') frame(); else if (mode === 'walk') stage.putPete(0.5, 7.4, Math.PI, 0.6);
  Object.assign(window, { __lab: { stage, facts, model: () => model, PIECES, frame, show: async (next: string) => { id = next; await build(); frame(); } } });
  stage.run();
}
