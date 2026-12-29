// The papers of the V19 that are drawn from the data: the pictures, the sheet of each town, the atlas of the world.
//   node tools/v19/docs.mjs images     bench-results/…png → docs/aventure/v19/img/….webp (what is missing is told, not fatal)
//   node tools/v19/docs.mjs cities     docs/aventure/v19/villes/<id>.md, from the plan and what the check says of it
//   node tools/v19/docs.mjs atlas      docs/aventure/v19/atlas.md, from the canonical world
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'docs/aventure/v19', IMG = `${OUT}/img`, BENCH = 'bench-results', LABS = 'https://guillaumehanotel.github.io/raptor-drive/labs.html';
const [command] = process.argv.slice(2);
const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2).replace('.', ',')} km`);
const fr = (n, digits = 0) => n.toFixed(digits).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** [from under bench-results, name under img/, width]. */
const PICTURES = [
  ['v19-audit/balcons-a.png', 'v18-balcons-a', 1500], ['v19-audit/balcons-b.png', 'v18-balcons-b', 1500], ['v19-audit/corolle-sheet.png', 'v18-corolle', 1500], ['v19-audit/port-sheet.png', 'v18-port', 1500],
  ['v19-maps/la-grande-rigole.png', 'carte-la-grande-rigole', 1800], ['v19-maps/la-roue.png', 'carte-la-roue', 1400], ['v19-maps/le-bassin.png', 'carte-le-bassin', 1400],
  ['v19-workshop/01-sheet.png', 'atelier-carte', 1600], ['v19-workshop/02-balcons-slopes.png', 'atelier-pentes', 1600], ['v19-workshop/03-trip.png', 'atelier-trajet', 1600], ['v19-workshop/04-road-chosen.png', 'atelier-route', 1600],
  ['v19-visit/sheet-a.png', 'territoire-a', 1800], ['v19-visit/sheet-b.png', 'territoire-b', 1800],
  ['v19-city/balcons-plan.png', 'balcons-plan', 1800], ['v19-city/balcons-centre.png', 'balcons-centre', 1800], ['v19-city/balcons-access.png', 'balcons-acces', 1600], ['v19-city/balcons-ways.png', 'balcons-circulations', 1600],
  ['v19-city/balcons-coupe-pont.png', 'balcons-coupe-pont', 1500], ['v19-city/balcons-coupe-330.png', 'balcons-coupe-330', 1500], ['v19-city/balcons-coupe-carriere.png', 'balcons-coupe-carriere', 1500],
  ['v19-town/sheet-eyes-a.png', 'balcons-vues-a', 1800], ['v19-town/sheet-eyes-b.png', 'balcons-vues-b', 1800], ['v19-town/sheet-walk-a.png', 'balcons-a-pied-a', 1800], ['v19-town/sheet-walk-b.png', 'balcons-a-pied-b', 1800],
  ['v19-city/corolle-plan.png', 'corolle-plan', 1800], ['v19-city/corolle-centre.png', 'corolle-centre', 1800], ['v19-city/corolle-access.png', 'corolle-acces', 1600], ['v19-city/corolle-ways.png', 'corolle-circulations', 1600], ['v19-city/corolle-coupe.png', 'corolle-coupe', 1500],
  ['v19-town/corolle/sheet-eyes-a.png', 'corolle-vues-a', 1800], ['v19-town/corolle/sheet-eyes-b.png', 'corolle-vues-b', 1800],
  ['v19-city/port-plan.png', 'port-plan', 1800], ['v19-city/port-ria.png', 'port-ria', 1800], ['v19-city/port-access.png', 'port-acces', 1600], ['v19-city/port-ways.png', 'port-circulations', 1600], ['v19-city/port-coupe-100.png', 'port-coupe', 1500],
  ['v19-town/port/sheet-a.png', 'port-vues-a', 1800], ['v19-town/port/sheet-b.png', 'port-vues-b', 1800], ['v19-town/port/sheet-c.png', 'port-vues-c', 1800], ['v19-town/port-links/sheet.png', 'port-labo', 1800],
  ['v19-roads/grande-route-ouest.png', 'route-grande-route-ouest', 1800], ['v19-roads/route-de-l-aqueduc.png', 'route-de-l-aqueduc', 1800], ['v19-roads/grande-route-est.png', 'route-grande-route-est', 1800], ['v19-roads/sheet-stands.png', 'territoire-lieux', 1800],
  ['v19-roads/sheet-ouest.png', 'route-ouest-vues', 1800], ['v19-maps/ouest.png', 'carte-grande-route-ouest', 1800],
];

if (command === 'images') {
  mkdirSync(IMG, { recursive: true });
  for (const [from, name, width] of PICTURES) {
    const file = `${BENCH}/${from}`;
    if (!existsSync(file)) { console.log(`  (absent) ${file}`); continue; }
    const info = await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toFile(`${IMG}/${name}.webp`);
    console.log(`${IMG}/${name}.webp : ${info.width} × ${info.height}, ${Math.round(info.size / 1024)} ko`);
  }
} else if (command === 'cities') {
  const { open } = await import('./city.mjs');
  const { cities } = open();
  mkdirSync(`${OUT}/villes`, { recursive: true });
  const KIND = { road: 'routes carrossables', street: 'rues', lane: 'ruelles et venelles', ramp: 'rampes', stair: 'escaliers', bridge: 'ponts', footbridge: 'passerelles', gallery: 'galeries', tunnel: 'tranchées couvertes', catwalk: 'coursives de service', ladder: 'échelles', grapple: 'traits de grappin', glide: 'descentes au poncho', climb: 'prises', jump: 'sauts', lift: 'ascenseurs', incline: 'plans inclinés', spiral: 'escaliers en vis', hoist: 'palans' };
  const LIFT = { lift: 'Ascenseur', incline: 'Plan incliné ou funiculaire', spiral: 'Escalier en vis', hoist: 'Palan' }, WHO = { car: 'en voiture', foot: 'à pied', staff: 'service seulement', pete: 'Pete seul' };
  const SHOTS = {
    balcons: [['balcons-plan', 'Le plan'], ['balcons-centre', 'Le cœur de la ville, autour du Pont'], ['balcons-circulations', 'Qui passe où'], ['balcons-acces', 'Qui atteint chaque porte'], ['balcons-coupe-pont', 'Coupe au Pont'], ['balcons-coupe-330', 'Coupe au Grand Escalier'], ['balcons-coupe-carriere', 'Coupe à la Carrière'], ['balcons-a-pied-a', 'Debout, avec Pete'], ['balcons-a-pied-b', ''], ['balcons-vues-a', 'À hauteur d’œil'], ['balcons-vues-b', '']],
    corolle: [['corolle-plan', 'Le plan'], ['corolle-centre', 'Le Bassin et les huit pétales'], ['corolle-circulations', 'Qui passe où'], ['corolle-acces', 'Qui atteint chaque porte'], ['corolle-coupe', 'Coupe par le Collecteur'], ['corolle-vues-a', 'À hauteur d’œil'], ['corolle-vues-b', 'Les vues ingrates']],
    port: [['port-plan', 'Le plan : la ria et les quais perdus'], ['port-ria', 'La ria'], ['port-circulations', 'Qui passe où'], ['port-acces', 'Qui atteint chaque porte'], ['port-coupe', 'Coupe en travers de la ria, à hauteur du Monte-Charge'], ['port-labo', 'Dans le laboratoire'], ['port-vues-a', 'À hauteur d’œil'], ['port-vues-b', ''], ['port-vues-c', 'Les vues ingrates']],
  };
  for (const city of cities) {
    const { plan } = city, r = city.report(), id = plan.id, out = [];
    const walkedFile = `${BENCH}/v19-town/walked-${id}.json`, walked = existsSync(walkedFile) ? JSON.parse(readFileSync(walkedFile, 'utf8')) : null;
    const picture = (name, caption) => (existsSync(`${IMG}/${name}.webp`) ? `${caption ? `**${caption}**\n\n` : ''}![${caption || name}](../img/${name}.webp)\n` : '');
    out.push(`# ${plan.name}`, '', `> Fiche tirée du plan \`public/world/cities/${id}.json\` par \`node tools/v19/docs.mjs cities\`. Ne pas la corriger à la main : corriger le plan (\`tools/v19/draft-${id}.mjs\`), puis la régénérer.`, '', plan.about, '');
    out.push(picture(SHOTS[id][0][0], ''));
    out.push('## En chiffres', '', '| | |', '|---|---|');
    out.push(`| Emprise | un disque de ${fr(plan.radius)} m de rayon, centré en ${fr(plan.x)}, ${fr(plan.z)} |`);
    out.push(`| Sols taillés | ${plan.pads.length} |`, `| Chemins dessinés | ${plan.ways.length}, soit ${r.nodes} carrefours, ${r.edges} tronçons et ${r.loops} boucles |`);
    out.push(`| Longueurs | ${Object.entries(r.lengths).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${KIND[kind] ?? kind} ${km(m)}`).join(' · ')} |`);
    out.push(`| Bâtiments | ${fr(r.buildings)}, dont ${fr(r.lived)} habités |`);
    out.push(`| Portes atteintes | en voiture ${fr(r.reach.car)} · à pied ${fr(r.reach.foot)} · par le service ${r.reach.staff} · par Pete seul ${r.reach.pete} · par personne ${r.reach.none} (condamnés ou en ruine, chacun avec sa raison) |`);
    out.push(`| De la porte la plus lointaine à une entrée de ville | ${km(r.farthest)} (médiane ${km(r.median)}) |`, `| D’une porte à la montée la plus proche | ${km(r.climbMax)} au pire, ${km(r.climbMedian)} en médiane |`);
    out.push(`| Fautes relevées par le contrôle | ${r.faults.length ? r.faults.length : 'aucune'} |`);
    if (walked) out.push(`| Sonde à pied dans le moteur | ${fr(walked.walks)} parcours, ${fr(walked.metres / 1000, 2)} km, ${walked.failed.length} arrêt${walked.failed.length > 1 ? 's' : ''}, ${walked.stops.filter((s) => !s.ok).length} palier perdu sur ${walked.stops.length} |`);
    out.push('', '## Niveaux', '', '| Altitude | Niveau | Portes | Montées ou descentes |', '|---:|---|---:|---:|');
    for (const level of [...r.levels].sort((a, b) => b.y - a.y)) out.push(`| ${level.y} m | ${level.name} | ${level.doors} | ${level.ups} |`);
    out.push('', '## Quartiers', '');
    const by = {};
    for (const b of city.buildings) { const d = by[b.district ?? ''] ??= { all: 0, lived: 0 }; d.all++; if (b.state === 'lived') d.lived++; }
    for (const d of plan.districts) {
      const n = by[d.id] ?? { all: 0, lived: 0 };
      out.push(`### ${d.name}`, '', `${d.role} — ${n.all} bâtiments, dont ${n.lived} habités.`, '', '| | |', '|---|---|');
      for (const [key, label] of [['story', 'Histoire'], ['shape', 'Forme'], ['density', 'Densité'], ['people', 'Habitants'], ['built', 'Bâti'], ['works', 'Activités'], ['access', 'Accès'], ['finds', 'À trouver'], ['soul', 'Ce qui le distingue']]) if (d[key]) out.push(`| ${label} | ${String(d[key]).replace(/\|/g, '/')} |`);
      out.push('');
    }
    out.push('## Circulations verticales', '');
    if (plan.lifts.length) { out.push('| Machine | Genre | Pour qui | Arrêts |', '|---|---|---|---|'); for (const lift of plan.lifts) out.push(`| ${lift.name} | ${LIFT[lift.kind]} | ${WHO[lift.who]} | ${lift.stops.map(([, , y, name]) => `${name ?? '—'} (${Math.round(y)} m)`).join(' → ')} |`); out.push(''); }
    const stairs = plan.ways.filter((w) => w.kind === 'stair'), ramps = plan.ways.filter((w) => w.kind === 'ramp'), named = (list) => [...new Set(list.map((w) => w.name).filter(Boolean))];
    out.push(`- **Escaliers** : ${stairs.length} dessinés, ${km(r.lengths.stair ?? 0)} en tout${named(stairs).length ? ` — ${named(stairs).slice(0, 14).join(', ')}${named(stairs).length > 14 ? '…' : ''}` : ''}.`);
    if (ramps.length) out.push(`- **Rampes** : ${named(ramps).join(', ') || ramps.length} (${km(r.lengths.ramp ?? 0)}).`);
    const pete = plan.ways.filter((w) => w.who === 'pete');
    if (pete.length) out.push(`- **Raccourcis de Pete** (grappin, poncho, prises) : ${named(pete).join(', ') || pete.length}. Aucune porte habitée n’en dépend.`);
    out.push('', '## Entrées', '', '| Porte | Par où |', '|---|---|');
    for (const gate of plan.gates) out.push(`| ${gate.name} | ${gate.about ?? gate.road ?? ''} |`);
    out.push('', '## Repères et secrets', '', '| Lieu | Genre | |', '|---|---|---|');
    const SIGHT = { landmark: 'repère', view: 'point de vue', secret: 'secret', sealed: 'condamné', works: 'ouvrage', square: 'place' };
    for (const sight of plan.sights) out.push(`| ${sight.name} | ${SIGHT[sight.kind] ?? sight.kind} | ${sight.about ?? ''} |`);
    out.push('', '## Plans, coupes et vues', '');
    for (const [name, caption] of SHOTS[id].slice(1)) out.push(picture(name, caption));
    out.push('## Dans le laboratoire', '', `- Le plan : ${LABS}?town-lab&city=${id}`, `- Qui atteint chaque porte : ${LABS}?town-lab&city=${id}&view=access`, `- Debout, vue libre : ${LABS}?town-lab&city=${id}&visit=${Math.round(plan.x)},${Math.round(plan.z)}&mode=orbit`, '', 'Dans la ville debout, le panneau « Parcours » relance la sonde : elle marche chaque rue, chaque escalier et chaque passerelle dans les deux sens, avec la capsule et les réglages de Pete, et marque en rouge ce qui l’arrête.', '');
    writeFileSync(`${OUT}/villes/${id}.md`, out.join('\n'));
    console.log(`${OUT}/villes/${id}.md : ${out.length} lignes`);
  }
} else if (command === 'atlas') {
  const { bundle } = await import('../realm-bundle.mjs');
  const { parseWorld, World, Routes, spell, EASY } = await import(await bundle('src/world/index.ts'));
  const spec = parseWorld(readFileSync('public/world/la-grande-rigole.json', 'utf8')), world = new World(spec), routes = new Routes(world), out = [];
  const KIND = { capital: 'Capitale', city: 'Ville', home: 'Chez Pete', town: 'Bourg', village: 'Village', relay: 'Relais', works: 'Ouvrage', landmark: 'Repère', ruin: 'Ruine', wreck: 'Épave', view: 'Point de vue', secret: 'Secret' };
  const ROAD = { main: 'Grande route', road: 'Route', track: 'Piste', trail: 'Sentier', rail: 'Voie ferrée' }, STATE = { kept: 'entretenue', worn: 'usée', buried: 'ensablée' };
  out.push(`# Atlas de ${spec.name}`, '', '> Tiré de `public/world/la-grande-rigole.json` par `node tools/v19/docs.mjs atlas`. La carte se corrige dans l’Atelier du monde ou dans `tools/v19/draft-worlds.mjs`, puis on régénère cette page.', '', spec.about, '', '![La Grande Rigole](img/carte-la-grande-rigole.webp)', '');
  out.push('## Dimensions', '', `- Feuille : ${spec.size.width / 1000} × ${spec.size.height / 1000} km, soit ${fr((spec.size.width * spec.size.height) / 1e6)} km².`);
  const total = {}; for (const road of world.roads) total[road.spec.kind] = (total[road.spec.kind] ?? 0) + road.length;
  out.push(`- Réseau : ${Object.entries(total).map(([kind, m]) => `${ROAD[kind].toLowerCase()}s ${fr(m / 1000)} km`).join(', ')} ; ${fr(world.roads.reduce((s, r) => s + r.length, 0) / 1000)} km en tout.`, `- ${spec.places.length} lieux, ${spec.roads.length} routes, ${spec.regions.length} régions.`, '');
  out.push('## Régions', '', '| Région | Désert de référence | |', '|---|---|---|');
  for (const region of spec.regions) out.push(`| ${region.name} | ${region.desert} | ${region.about} |`);
  out.push('', '## Temps de trajet', '', 'Par la route la plus rapide, au volant du Raptor : « à fond » avec les vitesses mesurées du jeu, « tranquille » en roulant 35 % plus lentement.', '', '| De | À | À vol d’oiseau | Par la route | À fond | Tranquille |', '|---|---|---:|---:|---:|---:|');
  const main = spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind)), capital = spec.places.find((p) => p.kind === 'capital');
  const row = (a, b) => { const trip = routes.trip(a, b); out.push(`| ${a.name} | ${b.name} | ${fr(Math.hypot(a.x - b.x, a.z - b.z) / 1000, 1)} km | ${trip ? `${fr(trip.length / 1000, 1)} km` : '—'} | ${trip ? spell(trip.time) : '—'} | ${trip ? spell(trip.time * EASY) : '—'} |`); };
  for (let i = 0; i < main.length; i++) for (let j = i + 1; j < main.length; j++) row(main[i], main[j]);
  for (const p of spec.places.filter((p) => ['town', 'village', 'relay'].includes(p.kind))) row(capital, p);
  out.push('', '## Lieux', '', '| Lieu | Genre | Position (x, z) | Région | Rôle | |', '|---|---|---|---|---|---|');
  for (const p of spec.places) out.push(`| ${p.name} | ${KIND[p.kind] ?? p.kind} | ${fr(p.x)}, ${fr(p.z)} | ${world.regionAt(p.x, p.z)?.name ?? '—'} | ${p.role ?? ''} | ${p.about ?? ''}${p.plan ? ` — [plan](villes/${p.plan}.md)` : ''} |`);
  out.push('', '## Routes', '', '| Route | Genre | État | Longueur | Pente la plus forte | |', '|---|---|---|---:|---:|---|');
  for (const road of world.roads) {
    let steep = 0; const { line } = road;
    for (let i = 1; i < line.length; i++) { const run = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (run > 0.5) steep = Math.max(steep, Math.abs(line[i][2] - line[i - 1][2]) / run); }
    out.push(`| ${road.spec.name ?? road.spec.id} | ${ROAD[road.spec.kind]}${road.spec.held ? ' (rue de ville)' : ''} | ${STATE[road.spec.state] ?? ''} | ${fr(road.length / 1000, 1)} km | ${fr(steep * 100, 1)} % | ${road.spec.about ?? ''} |`);
  }
  out.push('', '## L’eau', '', '| | État | |', '|---|---|---|');
  const WATER = { trickle: 'un filet', dry: 'à sec', broken: 'rompue', flowing: 'coule' };
  for (const river of spec.water.rivers) out.push(`| ${river.name} (rivière) | ${WATER[river.state] ?? river.state} | ${river.about ?? ''} |`);
  for (const spring of spec.water.springs) out.push(`| ${spring.name} (source) | ${WATER[spring.state] ?? spring.state} | ${spring.about ?? ''} |`);
  for (const aquifer of spec.water.aquifers) out.push(`| ${aquifer.name} (nappe) | | ${aquifer.about ?? ''} |`);
  for (const conduit of spec.network.conduits) out.push(`| ${conduit.name} (${{ aqueduct: 'aqueduc', root: 'racine du Porte-Greffe', canal: 'canal' }[conduit.kind] ?? conduit.kind}) | ${WATER[conduit.state] ?? conduit.state} | ${conduit.about ?? ''} |`);
  out.push('', '## Les ouvrages de la Compagnie', '', '| Ouvrage | |', '|---|---|');
  for (const work of spec.network.works) out.push(`| ${work.name} | ${work.about ?? ''} |`);
  out.push('', '## Le mal', '', '| Foyer | Force | |', '|---|---:|---|');
  for (const blight of spec.blight) out.push(`| ${blight.name} | ${fr(blight.strength * 100)} % | ${blight.about ?? ''} |`);
  out.push('', '## Les bords du monde', '', '| Limite | |', '|---|---|');
  for (const limit of spec.limits) out.push(`| ${limit.name} | ${limit.about ?? ''} |`);
  out.push('', '## Dans le laboratoire', '', `- La carte, ses calques et ses outils : ${LABS}?territory-lab&world=la-grande-rigole`, `- Les pentes : ${LABS}?territory-lab&world=la-grande-rigole&ground=slopes`, `- Sur la Grande Route, au volant : ${LABS}?territory-lab&world=la-grande-rigole&visit=-3000,-900&mode=drive`, '');
  writeFileSync(`${OUT}/atlas.md`, out.join('\n'));
  console.log(`${OUT}/atlas.md : ${out.length} lignes`);
} else console.log('node tools/v19/docs.mjs images | cities | atlas');
