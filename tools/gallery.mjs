// The before / after gallery of the graphic overhaul: a dozen reference scenes, as light WebP pictures, with a page
// that GitHub shows side by side.
//
//   node tools/gallery.mjs <before dir> <after dir> [--out docs/galerie-refonte] [--after "wip/refonte abc1234"]
//
// The two folders hold the pictures of tools/reference-scenes.mjs (<scene>.png). What is shown, in which order and
// with which words is in <out>/scenes.json: [{ name, title, state, note, before?, after? }], where `before` and
// `after` name another picture than <name>.png when the scene was renamed.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2), option = (name, otherwise) => { const k = args.indexOf(name); return k < 0 ? otherwise : args.splice(k, 2)[1]; };
const out = resolve(option('--out', 'docs/galerie-refonte')), label = option('--after', 'branche `wip/refonte`');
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
await writeFile(join(out, 'README.md'), page.join('\n'));
console.log(`${scenes.length} scenes, ${(weight / 1e6).toFixed(1)} MB of pictures, ${join(out, 'README.md')}`);
