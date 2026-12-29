// A town of the drawn world, standing: what Pete sees from its streets, and every street walked by the probe.
// node tools/lab-shots.mjs bench-results/v19-town tools/v19/shots-town.mjs
//   CITY=balcons   SPOTS='{"name":[u,v,y|null,"down|up|matin|soir"|rad,hour?]}' in the frame of the town   PROBE=1 walks every street   ONLY=name,…
import { readFileSync, writeFileSync } from 'node:fs';

const id = process.env.CITY ?? 'balcons', plan = JSON.parse(readFileSync(`public/world/cities/${id}.json`, 'utf8')), f = plan.frame;
const at = (u, v) => [f.origin[0] + u * f.along[0] + v * f.across[0], f.origin[1] + u * f.along[1] + v * f.across[1]];
const facing = { down: Math.atan2(f.along[0], f.along[1]), up: Math.atan2(-f.along[0], -f.along[1]), matin: Math.atan2(f.across[0], f.across[1]), soir: Math.atan2(-f.across[0], -f.across[1]) };
const TOUR = {
  balcons: {
    '01-pont-vers-aval': [2, 0, 383, 'down'], '02-pont-vers-amont': [-2, 40, 383, 'up'], '03-belvedere': [330, 262, null, 'soir'], '04-rue-du-milieu': [300, 164, 289.2, 'down'], '05-place-de-la-roue': [170, 30, null, 'matin'],
    '06-rue-de-l-ombre': [300, -109.5, 256.2, 'up'], '07-les-nids': [13, -20, 330.3, 'down'], '08-pied-du-grand-escalier': [318, 72, null, 'matin'], '09-quai-des-basses': [200, 88, 234.2, 'down'], '10-fond-sous-le-pont': [-70, 0, null, 'down'],
    '11-carriere-haut': [-80, -232, null, 'up'], '12-remises': [100, -262, null, 'down'], '13-ville-haute': [200, 318, null, 'down'], '14-porte-d-aval': [900, 0, null, 'up'], '15-abri': [600, -118, 256.2, 'soir'], '16-rue-haute-vue': [250, 260, 363.2, 'up'],
  },
  corolle: {
    '01-parvis-du-collecteur': [0, -17, null, 'matin'], '02-quai-du-pistil': [0, -88, null, 'matin'], '03-calice': [120, -120, null, 'down'], '04-fond-du-bassin': [-40, -30, null, 2.214], '05-boulevard-de-l-anneau': [382, 220, null, 0.524],
    '06-sur-l-anneau': [338, 304, 137.2, -0.838], '07-lit-du-trop-plein': [-295.4, 52.1, null, 1.396], '08-couronne': [12, 0, 176.2, 'down'],
  },
};
const VIEWS = {
  balcons: {
    '21-vue-du-pont-aval': [3, 0, 383, 'down', -14], '22-vue-du-pont-amont': [-3, 30, 383, 'up', -16], '23-vue-du-belvedere': [330, 284, null, 'soir', -22], '24-vue-rue-du-milieu': [300, 162, 289.1, 'soir', -12], '25-vue-place-de-la-roue': [170, 20, null, 'matin', 28],
    '26-vue-rue-de-l-ombre': [300, -108, 256.1, 'matin', 6], '27-vue-des-nids': [13, 30, 330.2, 'down', -10], '28-vue-fond-vers-le-pont': [260, 0, null, 'up', 22], '29-vue-carriere': [-80, -216, null, 'up', -14], '30-vue-arrivee-aqueduc': [20, -300, null, 'matin', -2],
    '31-vue-porte-d-aval': [900, 0, null, 'up', 14], '32-vue-quatre-cents': [320, -198, null, 'matin', -26],
  },
  corolle: {
    '21-vue-quai-vers-le-porte-greffe': [56.6, -56.6, null, -2.356, 14], '22-vue-du-fond-du-bassin': [-40, -30, null, 2.214, 20], '23-vue-de-la-couronne': [13.5, 0, 176.1, 'down', -20], '24-vue-rue-de-l-horloge': [141.4, -141.4, null, -2.356, 6],
    '25-vue-avenue-du-fer': [0, -400, null, 'matin', 6], '26-vue-sous-l-anneau': [386, 223, null, 0.524, 12], '27-vue-de-l-anneau': [338, 304, 137.1, -0.838, -12], '28-vue-lit-du-trop-plein': [-295.4, 52.1, null, 1.396, 8],
    '29-vue-porte-du-levant': [896.6, -78.4, null, 'up', 3], '30-vue-avenue-de-l-aqueduc': [55, 898, null, 'soir', 3], '31-vue-le-camp': [-249, 535, null, 'down', 0], '32-vue-des-jardins': [-239, -658, null, 'matin', 3],
    '33-vue-venelle-des-potiers': [277, 115, null, -1.177, 5], '34-vue-coeur-d-ilot': [253, 170.6, null, 'down', 0],
  },
};
export default async ({ open, shot, page }) => {
  const spots = process.env.SPOTS ? JSON.parse(process.env.SPOTS) : TOUR[id], only = process.env.ONLY?.split(','), first = at(0, 0), t0 = Date.now();
  await open(`town-lab&city=${id}&visit=${Math.round(first[0])},${Math.round(first[1])}&mode=walk&hour=${process.env.HOUR ?? 15.5}${process.env.MORE ?? ''}`, 3500);
  console.log(`ouvert en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!process.env.PANEL) await page.addStyleTag({ content: '#panel,.land-mini{display:none!important}' });
  for (const [name, [u, v, y, turn, hour]] of Object.entries(spots)) {
    if (only && !only.some((one) => name.includes(one))) continue;
    const [x, z] = at(u, v);
    await page.evaluate(async ([x, z, y, turn, hour]) => { const { stage, jump } = __lab; stage.setMode('walk'); if (hour) stage.daylight.hour = hour; await jump(x, z, turn, y ?? undefined); }, [x, z, y, typeof turn === 'string' ? facing[turn] : turn, hour ?? 0]);
    await page.waitForTimeout(1600);
    await shot(name);
    console.log(name, await page.evaluate(() => { const { stage } = __lab, { calls, triangles } = stage.renderer.info.render, p = stage.hero.position; return `Pete en ${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)} · ${calls} appels, ${(triangles / 1e6).toFixed(2)} M triangles, ${stage.pace.fps.toFixed(0)} images/s`; }));
  }
  // What one sees from a place, at the height of his eyes, without him in the way: EYES='{"name":[u,v,y|null,turn,pitch°]}'.
  const eyes = process.env.EYES ? JSON.parse(process.env.EYES) : process.env.SPOTS ? {} : VIEWS[id] ?? {};
  for (const [name, [u, v, y, turn, pitch]] of Object.entries(eyes)) {
    if (only && !only.some((one) => name.includes(one))) continue;
    const [x, z] = at(u, v);
    await page.evaluate(async ([x, z, y, turn, pitch]) => {
      const { stage, world, jump } = __lab;
      stage.paused = false; stage.setMode('walk');
      await jump(x, z, turn, y ?? undefined);
      await new Promise((next) => setTimeout(next, 900));
      stage.paused = true;
      const { camera } = stage, feet = y ?? Math.max(world.height(x, z), stage.ground.deck(x, z, world.height(x, z) + 400) ?? -Infinity);
      stage.hero.figure.show(false);
      camera.position.set(x, feet + 1.25, z); camera.rotation.set((pitch * Math.PI) / 180, turn + Math.PI, 0, 'YXZ'); camera.updateMatrixWorld();
      while (stage.ground.follow(camera.position, 200) > 0);
      stage.renderer.render(stage.scene, camera);
    }, [x, z, y, typeof turn === 'string' ? facing[turn] : turn, pitch ?? 0]);
    await shot(name);
  }
  await page.evaluate(() => { __lab.stage.paused = false; __lab.stage.hero.figure.show(true); });
  if (process.env.PROBE) {
    const walked = await page.evaluate(() => __town.run());
    writeFileSync(`bench-results/v19-town/walked-${id}.json`, JSON.stringify(walked, null, 1));
    console.log(`sonde : ${walked.walks} parcours, ${(walked.metres / 1000).toFixed(2)} km, ${walked.seconds.toFixed(0)} s, ${walked.failed.length} arrêts, ${walked.stops.filter((s) => !s.ok).length} paliers perdus sur ${walked.stops.length}`);
    const by = {};
    for (const w of walked.failed) (by[`${w.name} (${w.kind}, ${w.why})`] ??= []).push(`${w.back ? '←' : '→'} ${w.got.toFixed(0)}/${w.length.toFixed(0)} m en ${w.x.toFixed(0)}, ${w.y.toFixed(1)}, ${w.z.toFixed(0)}${w.against ? ` contre ${w.against}` : ''}`);
    for (const [name, list] of Object.entries(by)) console.log(`  ${name} : ${list.length} · ${list.slice(0, 3).join(' | ')}`);
    for (const s of walked.stops.filter((s) => !s.ok)) console.log(`  palier ${s.lift} · ${s.stop} : ${s.y.toFixed(1)} m`);
  }
};
