// The before / after gallery of the graphic overhaul: a dozen reference scenes, as light WebP pictures, with a page
// that GitHub shows side by side.
//
//   node tools/gallery.mjs <before dir> <after dir> [--out docs/galerie-refonte] [--after "wip/refonte abc1234"] [--roads <dir>] [--places <dir>]
//
// The two folders hold the pictures of tools/reference-scenes.mjs (<scene>.png). What is shown, in which order and
// with which words is in <out>/scenes.json: [{ name, title, state, note, before?, after? }], where `before` and
// `after` name another picture than <name>.png when the scene was renamed.
//
// --roads: the folder of a `reference-scenes.mjs --roads 30` run, places drawn at random along the roads and seen from
// the driving camera. Its whole sheet goes in, and the views named in <out>/routes.json: [{ name, title, state, note }].
// They have no « before »: the fifth generation moved the worlds, the same point is another place in the published game.
//
// --places: a folder of pictures of landscapes that only exist in the fifth generation (ridges, painted hills...), the
// ones named in <out>/lieux.json: [{ name, title, state, note }]. No « before » either.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2), option = (name, otherwise) => { const k = args.indexOf(name); return k < 0 ? otherwise : args.splice(k, 2)[1]; };
const out = resolve(option('--out', 'docs/galerie-refonte')), label = option('--after', 'branche `wip/refonte`'), roads = option('--roads', null), places = option('--places', null);
const [before, after] = args.map((path) => resolve(path));
if (!before || !after) throw new Error('usage: node tools/gallery.mjs <before dir> <after dir> [--out dir] [--after label]');

const WIDTH = 1600, QUALITY = 84;
const scenes = JSON.parse(await readFile(join(out, 'scenes.json'), 'utf8'));
const MARK = { 'réussie': '🟢', 'correcte': '🟡', 'à reprendre': '🔴' };

async function picture(from, name, side) {
  const to = join(out, side, `${name}.webp`);
  await mkdir(join(out, side), { recursive: true });
  await sharp(join(from, `${name}.png`)).resize({ width: WIDTH }).webp({ quality: QUALITY, effort: 6 }).toFile(to);
  return (await stat(to)).size;
}

let weight = 0;
const page = [
  '# Refonte graphique : avant / après',
  '',
  `Une douzaine de scènes de référence, les réussies comme celles qui restent à reprendre. Mise à jour du ${new Date().toLocaleDateString('fr-FR')}, ${label}.`,
  '',
  '- **Avant** : le jeu publié au début de la mission (génération 4 du monde, ancien style).',
  '- **Après** : la branche de travail, en génération 5 et dans le style contrasté (`?gen=5&look=contrast`).',
  '- Le relief de la génération 5 a déplacé les grandes formes de certains mondes : là où c\'est le cas, « après » montre',
  '  le lieu équivalent (la même butte fendue, le même volcan), pas le même point exact.',
  '- Cliquer sur une image l\'ouvre en grand. Aucune retouche : ce sont des captures du jeu, interface masquée.',
  '',
  `Légende : ${Object.entries(MARK).map(([state, mark]) => `${mark} ${state}`).join(' · ')}`,
  '',
];
for (const scene of scenes) {
  weight += await picture(before, scene.before ?? scene.name, 'avant') + await picture(after, scene.after ?? scene.name, 'apres');
  page.push(
    `## ${MARK[scene.state] ?? ''} ${scene.title}`,
    '',
    '| Avant | Après |',
    '|---|---|',
    `| ![avant](avant/${scene.before ?? scene.name}.webp) | ![après](apres/${scene.after ?? scene.name}.webp) |`,
    '',
    scene.note,
    '',
  );
}
let found = 0;
if (places) {
  const from = resolve(places), views = JSON.parse(await readFile(join(out, 'lieux.json'), 'utf8'));
  page.push(
    '# Paysages nés avec la génération 5',
    '',
    'Ces lieux n\'existent pas dans le jeu publié : ce sont les crêtes, les dômes, les collines peintes, les lits creusés,',
    'les volcans, les tours de sel et les arbres pétrifiés que le générateur pose désormais dans les plaines. Au même',
    'point, le jeu publié montre une plaine.',
    '',
  );
  for (const view of views) {
    weight += await picture(from, view.name, 'lieux');
    page.push(`## ${MARK[view.state] ?? ''} ${view.title}`, '', `![${view.name}](lieux/${view.name}.webp)`, '', view.note, '');
  }
  found = views.length;
}
let driven = 0;
if (roads) {
  const from = resolve(roads), views = JSON.parse(await readFile(join(out, 'routes.json'), 'utf8')), sheet = join(out, 'routes', 'planche.webp');
  await mkdir(join(out, 'routes'), { recursive: true });
  await sharp(join(from, 'sheet.jpg')).resize({ width: 2400 }).webp({ quality: 78, effort: 6 }).toFile(sheet);
  weight += (await stat(sheet)).size;
  page.push(
    '# Depuis la caméra de conduite : trente lieux tirés au hasard',
    '',
    'Cinq lieux de route goudronnée par désert, tirés au hasard (tirage fixe, monde 177), vus comme le joueur les voit en',
    'roulant. Rien n\'a été choisi : c\'est la qualité moyenne du monde, pas ses meilleurs endroits. Pas d\'« avant » ici :',
    'la génération 5 a déplacé les mondes, le même point est un autre lieu dans le jeu publié.',
    '',
    '![les trente lieux](routes/planche.webp)',
    '',
    'De gauche à droite et de haut en bas : Namib 1 à 5, Arizona 6 à 10, Sahara et Namib 11 à 15, Atacama 16 à 20,',
    'Outback 21 à 25 (le 22 tombe dans le Namib voisin), Mojave 26 à 30.',
    '',
  );
  for (const view of views) {
    weight += await picture(from, view.name, 'routes');
    page.push(`## ${MARK[view.state] ?? ''} ${view.title}`, '', `![${view.name}](routes/${view.name}.webp)`, '', view.note, '');
  }
  driven = views.length;
}
await writeFile(join(out, 'README.md'), page.join('\n'));
console.log(`${scenes.length} scenes, ${found} new places, ${driven} road views, ${(weight / 1e6).toFixed(1)} MB of pictures, ${join(out, 'README.md')}`);
