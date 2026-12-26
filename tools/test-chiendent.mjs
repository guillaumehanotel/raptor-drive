// The creatures of the Chiendent, without a browser: genomes, meshes, bones and steps. Run with node tools/test-chiendent.mjs.
// One line per test, "ok" or "ÉCHEC" with what was found and the seed that shows it; exit code 1 when one fails.
// The measures themselves (feet on the ground, sliding, meshes) are those of the bank: tools/chiendent/bank.mjs.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { BANK, BUDGET, GAITS, LEVELS, LIMITS, MODES, PHASES, gait, mesh, motion, open, poses, read, rolls, subject } from './chiendent/bank.mjs';

const MASS = 400, MOVERS = 40, CHILDREN = 300, HEALTHY = 0.85;
let passed = 0, failed = 0, skipped = 0;

/** A test passes when it returns; what it returns is shown after its name. `skip(why)` leaves it out, and says so. */
class Skip extends Error {}
const skip = (why) => { throw new Skip(why); };
function test(name, run) {
  try {
    const note = run();
    passed++;
    console.log(`ok      ${name}${note ? ` — ${note}` : ''}`);
  } catch (error) {
    if (error instanceof Skip) { skipped++; console.log(`ignoré  ${name} — ${error.message}`); return; }
    failed++;
    console.log(`ÉCHEC   ${name}`);
    const lines = error instanceof Wrong ? error.message.split('\n') : [`exception : ${error.message}`, ...String(error.stack).split('\n').slice(1, 3).map((line) => line.trim())];
    for (const line of lines) console.log(`          ${line}`);
  }
}
/** What a test found: a few examples, and how many there are. */
class Wrong extends Error {}
function none(list, what, shown = 5) {
  if (!list.length) return;
  throw new Wrong([`${list.length} ${what} :`, ...list.slice(0, shown), ...(list.length > shown ? [`… et ${list.length - shown} de plus`] : [])].join('\n'));
}
const sure = (truth, text) => { if (!truth) throw new Wrong(text); };

const lab = await open();
try {
  const { PLANS, SPECIES, SECTIONS, VERSION } = lab;
  const named = (plan) => SPECIES[plan].name;
  const genes = (plan) => SECTIONS.flatMap((section) => Object.entries(SPECIES[plan].schema[section]).map(([name, about]) => ({ section, name, about, path: `${section}.${name}` })));
  /** Genes that are not what the schema allows: beyond their bounds, not a number, a fraction where a count is expected. */
  const outside = (genome, plan) => {
    const found = [], known = genes(plan);
    for (const { section, name, about, path } of known) {
      const value = genome[section]?.[name];
      if (typeof value !== 'number' || !Number.isFinite(value)) found.push(`${path} = ${value}`);
      else if (value < about.min || value > about.max) found.push(`${path} = ${value}, hors de ${about.min}..${about.max}`);
      else if (about.whole && !Number.isInteger(value)) found.push(`${path} = ${value}, entier attendu`);
    }
    for (const section of SECTIONS) for (const name of Object.keys(genome[section] ?? {})) if (!known.some((gene) => gene.section === section && gene.name === name)) found.push(`${section}.${name} inconnu`);
    return found;
  };
  const changed = (a, b) => SECTIONS.flatMap((section) => [...new Set([...Object.keys(a[section]), ...Object.keys(b[section])])].filter((name) => a[section][name] !== b[section][name]).map((name) => `${section}.${name} ${a[section][name]} → ${b[section][name]}`));
  /** The first genomes of a family that `unfit` lets through. */
  const healthy = (plan, count, from = 1) => {
    const list = [];
    for (let seed = from; list.length < count && seed < from + count * 10; seed++) { const genome = lab.born(plan, seed); if (!lab.unfit(genome).length) list.push(genome); }
    return list;
  };
  /** Every array of every mesh, as a short print. */
  const print = (blueprint) => {
    const prints = {};
    for (const level of LEVELS) {
      const geometry = blueprint[level], arrays = { ...Object.fromEntries(Object.entries(geometry.attributes).map(([name, attribute]) => [name, attribute.array])), index: geometry.index.array };
      for (const [name, array] of Object.entries(arrays)) prints[`${level}.${name}`] = createHash('sha1').update(Buffer.from(array.buffer, array.byteOffset, array.byteLength)).digest('hex').slice(0, 12);
    }
    return prints;
  };
  const unlike = (a, b) => Object.keys({ ...a, ...b }).filter((key) => a[key] !== b[key]);
  const grown = (genome) => { const blueprint = lab.grow(genome), prints = print(blueprint); lab.discard(blueprint); return prints; };

  // --- The same seed gives the same creature ---------------------------------------------------------------------------
  for (const plan of PLANS) {
    test(`reproductibilité · ${named(plan)} : même graine, même génome`, () => {
      const bad = [], texts = new Set();
      for (let seed = 1; seed <= 100; seed++) {
        const a = lab.born(plan, seed), b = lab.born(plan, seed);
        if (!isDeepStrictEqual(a, b)) bad.push(`graine ${seed} : ${changed(a, b).join(', ')}`);
        texts.add(lab.encode({ ...a, seed: 0 }));
      }
      none(bad, 'graines qui ne redonnent pas le même génome');
      sure(texts.size === 100, `100 graines ne donnent que ${texts.size} génomes différents`);
      return '100 graines, 100 génomes différents';
    });
    test(`reproductibilité · ${named(plan)} : même génome, même maillage (empreinte de position et index, trois niveaux)`, () => {
      const bad = [];
      let near = '';
      for (let seed = 1; seed <= 8; seed++) {
        const genome = lab.born(plan, seed), first = grown(genome);
        // Another creature in between, then the same one again, read back from text.
        grown(lab.born(PLANS[(PLANS.indexOf(plan) + 1) % PLANS.length], seed + 50));
        const second = grown(lab.decode(lab.encode(genome))), third = grown(lab.born(plan, seed)), differ = [...new Set([...unlike(first, second), ...unlike(first, third)])];
        if (differ.length) bad.push(`graine ${seed} : ${differ.join(', ')} diffèrent d’une construction à l’autre`);
        if (seed === 1) near = `${first['near.position']} / ${first['near.index']}`;
      }
      none(bad, 'génomes construits différemment la seconde fois');
      return `8 génomes × 3 constructions ; graine 1, near : ${near}`;
    });
  }
  test('reproductibilité : deux créatures qui poussent en alternance sortent comme si elles avaient poussé seules', () => {
    if (typeof lab.draft !== 'function') skip('blueprint.ts n’exporte plus draft');
    const bad = [];
    for (let seed = 1; seed <= 6; seed++) {
      const pair = [lab.born(PLANS[seed % PLANS.length], seed), lab.born(PLANS[(seed + 1) % PLANS.length], seed)], alone = pair.map(grown), steps = pair.map((genome) => lab.draft(genome)), done = [null, null];
      while (done.some((one) => !one)) steps.forEach((step, i) => { if (done[i]) return; const state = step.next(); if (state.done) done[i] = state.value; });
      done.forEach((blueprint, i) => {
        const differ = unlike(alone[i], print(blueprint));
        lab.discard(blueprint);
        if (differ.length) bad.push(`${pair[i].plan}, graine ${seed}, poussé en même temps que ${pair[1 - i].plan} : ${differ.join(', ')} diffèrent`);
      });
    }
    none(bad, 'maillages changés par une autre construction en cours');
    return '6 paires';
  });

  // --- A genome as text ------------------------------------------------------------------------------------------------
  for (const plan of PLANS) test(`sérialisation · ${named(plan)} : decode(encode(g)) rend le même génome`, () => {
    const bad = [], rng = new lab.Rng(lab.hash(11, plan)), { schema, correlate } = SPECIES[plan];
    for (let seed = 1; seed <= 60; seed++) for (const genome of [lab.born(plan, seed), lab.mutate(lab.born(plan, seed), schema, correlate, rng, 0.5, 0.5)]) {
      const text = lab.encode(genome), back = lab.decode(text);
      if (!isDeepStrictEqual(back, genome)) bad.push(`graine ${genome.seed} : ${changed(genome, back).join(', ') || 'version, plan ou graine'}`);
      else if (lab.encode(back) !== text) bad.push(`graine ${genome.seed} : le texte change au second passage`);
    }
    none(bad, 'génomes changés par un aller-retour');
    return '120 génomes';
  });
  test('sérialisation : decode refuse un texte qui n’est pas un génome', () => {
    const genome = lab.encode(lab.born(PLANS[0], 1)), accepted = [];
    const texts = ['', 'chiendent', '{', 'null', '42', 'true', '"wilted"', '[]', '{}', '{"seed":7}', `{"plan":"${PLANS[0]}"}`, `{"plan":"${PLANS[0]}","seed":"7"}`, `{"plan":"${PLANS[0]}","seed":null}`, '{"plan":"cactus","seed":7}', `[${genome}]`, genome.slice(0, -1)];
    for (const text of texts) { try { lab.decode(text); accepted.push(JSON.stringify(text.slice(0, 40))); } catch { /* refused, as it should */ } }
    none(accepted, 'textes acceptés à tort');
    return `${texts.length} textes refusés`;
  });

  // --- What `unfit` and `repair` do with wrong numbers ------------------------------------------------------------------
  for (const plan of PLANS) {
    const { schema } = SPECIES[plan], [sound] = healthy(plan, 1), list = genes(plan);
    /** `unfit` must find something once `spoil` has been at a sound genome. */
    const caught = (spoil) => { const genome = lab.copy(sound); spoil(genome); return lab.unfit(genome).length > 0; };
    test(`validation · ${named(plan)} : un gène hors bornes est signalé par unfit`, () => {
      sure(sound, 'aucun génome sain pour partir');
      const missed = [];
      for (const { section, name, about, path } of list) {
        const step = about.whole ? 1 : Math.max(1e-3, (about.max - about.min) * 0.01);
        for (const value of [about.max + step, about.min - step, about.max + 1000, about.min - 1000]) if (!caught((genome) => { genome[section][name] = value; })) missed.push(`${path} = ${value} (bornes ${about.min}..${about.max})`);
      }
      none(missed, 'valeurs hors bornes acceptées');
      return `${list.length} gènes × 4 valeurs`;
    });
    test(`validation · ${named(plan)} : un gène manquant, non fini ou fractionnaire là où un entier est attendu est signalé`, () => {
      const missed = [];
      for (const { section, name, about, path } of list) {
        // A gene that came after the first genomes were written may be missing: it then has its lowest value (next test).
        if (!about.optional && !caught((genome) => { delete genome[section][name]; })) missed.push(`${path} absent`);
        for (const value of [NaN, Infinity, null, '0.5']) if (!caught((genome) => { genome[section][name] = value; })) missed.push(`${path} = ${JSON.stringify(value)}`);
        if (about.whole && !caught((genome) => { genome[section][name] = about.min + 0.5; })) missed.push(`${path} = ${about.min + 0.5}, entier attendu`);
      }
      for (const section of SECTIONS) if (Object.values(schema[section]).some((about) => !about.optional)) {
        let threw = '';
        try { if (!caught((genome) => { delete genome[section]; })) missed.push(`section ${section} absente`); } catch (error) { threw = error.message; }
        if (threw) missed.push(`section ${section} absente : unfit lève « ${threw} » au lieu de la signaler`);
      }
      none(missed, 'défauts non signalés');
      return `${list.length} gènes, ${SECTIONS.length} sections`;
    });
    test(`compatibilité · ${named(plan)} : un génome écrit avant les accessoires reste sain et donne la même créature nue`, () => {
      const late = list.filter(({ about }) => about.optional), sections = [...new Set(late.map(({ section }) => section))], bad = [];
      sure(late.length, 'aucun gène facultatif dans ce schéma');
      for (const now of healthy(plan, 6)) {
        // As it is written today with nothing on, and as it was written before: without those genes, then without their sections.
        const bare = lab.copy(now);
        for (const { section, name, about } of late) bare[section][name] = about.min;
        const before = [lab.copy(bare), lab.copy(bare)];
        for (const { section, name } of late) delete before[0][section][name];
        for (const section of sections) if (Object.values(schema[section]).every((about) => about.optional)) delete before[1][section];
        const wanted = lab.grow(bare);
        for (const [k, old] of before.entries()) {
          const where = `graine ${now.seed}, ${k ? 'sections absentes' : 'gènes absents'}`;
          const found = lab.unfit(old);
          if (found.length) { bad.push(`${where} : ${found[0]}`); continue; }
          let read;
          try { read = lab.decode(JSON.stringify(old)); } catch (error) { bad.push(`${where} : decode lève « ${error.message} »`); continue; }
          if (!isDeepStrictEqual(lab.complete(read, schema), bare)) { bad.push(`${where} : relu et complété, il diffère du même génome sans rien sur lui (${changed(bare, read).join(', ')})`); continue; }
          const grown = lab.grow(old);
          for (const level of LEVELS) {
            const a = wanted[level].attributes.position.array, b = grown[level].attributes.position.array;
            if (a.length !== b.length || a.some((value, i) => value !== b[i])) { bad.push(`${where} : maillage ${level} différent`); break; }
          }
          lab.discard(grown);
        }
        lab.discard(wanted);
      }
      none(bad, 'anciens génomes mal relus');
      return `${late.length} gènes facultatifs, 6 génomes × 2 écritures`;
    });
    test(`validation · ${named(plan)} : un gène inconnu est signalé`, () => {
      const missed = SECTIONS.filter((section) => !caught((genome) => { genome[section].unknownGene = 0.5; }));
      none(missed.map((section) => `${section}.unknownGene accepté`), 'gènes inconnus acceptés');
    });
    test(`validation · ${named(plan)} : une mauvaise version, un plan inconnu sont signalés`, () => {
      const missed = [];
      for (const version of [VERSION + 1, VERSION - 1, 0, undefined, String(VERSION)]) if (!caught((genome) => { genome.version = version; })) missed.push(`version ${JSON.stringify(version)} acceptée`);
      let found = [];
      try { found = lab.unfit({ ...lab.copy(sound), plan: 'cactus' }); } catch (error) { missed.push(`plan inconnu : unfit lève « ${error.message} »`); found = ['']; }
      if (!found.length) missed.push('plan inconnu accepté');
      none(missed, 'défauts non signalés');
    });
    test(`validation · ${named(plan)} : repair remet chaque gène dans ses bornes`, () => {
      const bad = [];
      for (const { section, name, about, path } of list) {
        const span = about.max - about.min || 1;
        for (const [value, want] of [[about.max + span, about.max], [about.min - span, about.min], [NaN, undefined], [Infinity, undefined], [about.whole ? about.min + 0.4 : about.min, about.min]]) {
          const genome = lab.copy(sound);
          genome[section][name] = value;
          lab.repair(genome, schema);
          const got = genome[section][name], wrong = outside(genome, plan);
          if (wrong.length) bad.push(`${path} = ${value} puis repair : ${wrong.join(', ')}`);
          else if (want !== undefined && got !== want) bad.push(`${path} = ${value} puis repair : ${got}, ${want} attendu`);
        }
      }
      // Every gene wrong at once.
      const rng = new lab.Rng(lab.hash(5, plan)), wreck = lab.copy(sound);
      for (const { section, name, about } of list) wreck[section][name] = rng.pick([about.max + 3 * (about.max - about.min + 1), about.min - 3 * (about.max - about.min + 1), NaN, about.min + 0.37]);
      lab.repair(wreck, schema);
      const left = [...outside(wreck, plan), ...lab.problems(wreck, schema)];
      if (left.length) bad.push(`tous les gènes faux puis repair : ${left.slice(0, 4).join(', ')}`);
      none(bad, 'gènes laissés hors bornes');
      return `${list.length} gènes × 5 valeurs`;
    });
  }

  // --- Children ----------------------------------------------------------------------------------------------------------
  for (const plan of PLANS) {
    const { schema, correlate } = SPECIES[plan], parents = Array.from({ length: 30 }, (_, i) => lab.born(plan, i + 1));
    test(`mutation · ${named(plan)} : ${CHILDREN} enfants dans les bornes, entiers respectés, parent intact`, () => {
      const bad = [], rng = new lab.Rng(lab.hash(7, plan));
      let moved = 0;
      for (let i = 0; i < CHILDREN; i++) {
        const parent = parents[i % parents.length], before = lab.encode(parent), rate = [0.25, 0.6, 1][i % 3], strength = [0.2, 0.6, 1][Math.floor(i / 3) % 3];
        const child = lab.mutate(parent, schema, correlate, rng, rate, strength), wrong = outside(child, plan);
        if (wrong.length) bad.push(`enfant ${i} de la graine ${parent.seed} (taux ${rate}, force ${strength}) : ${wrong.slice(0, 3).join(', ')}`);
        if (child.plan !== plan || child.version !== VERSION) bad.push(`enfant ${i} : plan ${child.plan}, version ${child.version}`);
        if (lab.encode(parent) !== before) bad.push(`enfant ${i} : le parent (graine ${parent.seed}) a été modifié`);
        if (changed(parent, child).length) moved++;
      }
      none(bad, 'enfants fautifs');
      sure(moved >= CHILDREN * 0.9, `seulement ${moved} enfants sur ${CHILDREN} diffèrent de leur parent`);
      const twice = [0, 1].map(() => lab.encode(lab.mutate(parents[0], schema, correlate, new lab.Rng(99), 0.5, 0.5)));
      sure(twice[0] === twice[1], 'le même tirage ne donne pas deux fois le même enfant');
      return `${moved} diffèrent de leur parent`;
    });
    test(`croisement · ${named(plan)} : ${CHILDREN} enfants dans les bornes, entiers respectés, parents intacts`, () => {
      const bad = [], rng = new lab.Rng(lab.hash(8, plan));
      for (let i = 0; i < CHILDREN; i++) {
        const a = parents[i % parents.length], b = parents[(i * 7 + 3) % parents.length], before = lab.encode(a) + lab.encode(b);
        const child = lab.cross(a, b, schema, correlate, rng), wrong = outside(child, plan);
        if (wrong.length) bad.push(`enfant ${i} des graines ${a.seed} et ${b.seed} : ${wrong.slice(0, 3).join(', ')}`);
        if (child.plan !== plan || child.version !== VERSION) bad.push(`enfant ${i} : plan ${child.plan}, version ${child.version}`);
        if (lab.encode(a) + lab.encode(b) !== before) bad.push(`enfant ${i} : un parent a été modifié`);
      }
      none(bad, 'enfants fautifs');
    });
    test(`corrélation · ${named(plan)} : la règle de l’espèce, appliquée une seconde fois, ne change plus rien`, () => {
      const bad = [];
      for (const parent of parents.slice(0, 20)) {
        const again = lab.copy(parent);
        correlate(again);
        const moved = changed(parent, lab.repair(again, schema));
        if (moved.length) bad.push(`graine ${parent.seed} : ${moved.join(', ')}`);
      }
      none(bad, 'génomes sur 20 que la règle déplace encore', 3);
    });
    test(`mutation · ${named(plan)} : à taux 0, aucun gène ne bouge`, () => {
      const bad = [];
      for (const parent of parents.slice(0, 20)) {
        const moved = changed(parent, lab.mutate(parent, schema, correlate, new lab.Rng(parent.seed), 0, 0.5));
        if (moved.length) bad.push(`graine ${parent.seed} : ${moved.join(', ')}`);
      }
      none(bad, 'parents sur 20 dont l’enfant diffère sans mutation', 3);
    });
    test(`mutation · ${named(plan)} : limitée à une section, elle ne touche ailleurs que les gènes que la règle de l’espèce réécrit`, () => {
      // What the rule of the species may rewrite: whatever it moves on any of many genomes, drawn or pushed to their bounds.
      const ruled = new Set(), rng = new lab.Rng(lab.hash(4, plan));
      for (let i = 0; i < 400; i++) {
        const before = i % 2 ? lab.mutate(parents[i % parents.length], schema, () => {}, rng, 1, 1) : lab.copy(parents[i % parents.length]), after = lab.copy(before);
        correlate(after);
        for (const line of changed(before, after)) ruled.add(line.split(' ')[0]);
      }
      const bad = [];
      for (const section of SECTIONS) {
        if (!Object.keys(schema[section]).length) continue;
        for (const parent of parents.slice(0, 10)) {
          const child = lab.mutate(parent, schema, correlate, new lab.Rng(lab.hash(parent.seed, section)), 1, 0.5, [section]);
          const stray = changed(parent, child).filter((line) => !line.startsWith(`${section}.`) && !ruled.has(line.split(' ')[0]));
          if (stray.length) bad.push(`graine ${parent.seed}, mutation de ${section} seulement : ${stray.join(', ')}`);
          if (!changed(parent, child).some((line) => line.startsWith(`${section}.`))) bad.push(`graine ${parent.seed}, mutation de ${section} à taux 1 : rien n’a bougé dans ${section}`);
        }
      }
      none(bad, 'mutations qui débordent de leur section', 3);
      return `gènes que la règle réécrit : ${[...ruled].sort().join(', ') || 'aucun'}`;
    });
    test(`parenté · ${named(plan)} : born(plan, graine, aîné, 0) donne un jumeau de l’aîné, et 1 un étranger`, () => {
      const bad = [];
      for (let seed = 1; seed <= 10; seed++) {
        const elder = lab.born(plan, seed), twin = lab.born(plan, seed + 100, elder, 0), stranger = lab.born(plan, seed + 100, elder, 1);
        const apart = changed(elder, twin), same = changed(lab.born(plan, seed + 100), stranger);
        if (apart.length) bad.push(`aîné de graine ${seed}, écart 0 : ${apart.join(', ')}`);
        if (same.length) bad.push(`aîné de graine ${seed}, écart 1 : diffère de born(${seed + 100}) par ${same.join(', ')}`);
      }
      none(bad, 'parentés fausses', 3);
    });
  }
  test('croisement : refusé entre deux familles', () => {
    const accepted = [];
    for (const a of PLANS) for (const b of PLANS) {
      if (a === b) continue;
      try { lab.cross(lab.born(a, 1), lab.born(b, 1), SPECIES[a].schema, SPECIES[a].correlate, new lab.Rng(1)); accepted.push(`${a} × ${b}`); } catch { /* refused, as it should */ }
    }
    none(accepted, 'croisements acceptés à tort');
    return `${PLANS.length * (PLANS.length - 1)} couples refusés`;
  });

  // --- Many of them --------------------------------------------------------------------------------------------------
  for (const plan of PLANS) {
    const threw = [], flawed = [], by = { mesh: [], skin: [], budget: [], bones: [], lod: [], rest: [] }, most = { near: 0, mid: 0, far: 0 };
    let sound = 0, built = 0, bones = 0, lowest = Infinity, highest = -Infinity;
    for (let seed = 1; seed <= MASS; seed++) {
      let genome, flaws, blueprint;
      try {
        genome = lab.born(plan, seed);
        flaws = lab.unfit(genome);
        if (flaws.length) { flawed.push(`graine ${seed} : ${flaws.join(', ')}`); continue; }
        sound++;
        blueprint = lab.grow(genome);
        const shape = mesh(blueprint);
        built++;
        for (const level of LEVELS) most[level] = Math.max(most[level], shape.triangles[level]);
        bones = Math.max(bones, shape.bones);
        lowest = Math.min(lowest, shape.low);
        highest = Math.max(highest, shape.low);
        for (const control of Object.keys(by)) { const first = shape.found.find((one) => one.control === control); if (first) by[control].push(`graine ${seed} : ${first.text}`); }
      } catch (error) {
        threw.push(`graine ${seed} : ${error.message} (${String(error.stack).split('\n')[1]?.trim()})`);
      } finally {
        if (blueprint) lab.discard(blueprint);
      }
    }
    const name = named(plan);
    test(`génération de masse · ${name} : ${MASS} graines sans exception`, () => { none(threw, 'graines qui lèvent une exception'); return `${built} créatures construites`; });
    test(`génération de masse · ${name} : au moins ${HEALTHY * 100} % de génomes sans défaut`, () => {
      const rate = sound / MASS;
      sure(rate >= HEALTHY, `${sound} sur ${MASS} (${(rate * 100).toFixed(1)} %). Par exemple : ${flawed.slice(0, 3).join(' ; ')}`);
      return `${sound} sur ${MASS} (${(rate * 100).toFixed(1)} %)`;
    });
    test(`génération de masse · ${name} : ni NaN ni infini dans position, normal, color, uv ; indices valides`, () => none(by.mesh, 'maillages fautifs'));
    test(`génération de masse · ${name} : poids de peau de somme 1, index d’os valides`, () => none(by.skin, 'peaux fautives'));
    test(`génération de masse · ${name} : triangles dans le budget (${LEVELS.map((level) => `${level} ≤ ${BUDGET[level]}`).join(', ')})`, () => { none(by.budget, 'créatures hors budget'); return `au plus ${LEVELS.map((level) => most[level]).join(' / ')}`; });
    test(`génération de masse · ${name} : ${LIMITS.bones} os au plus`, () => { none(by.bones, 'squelettes trop grands'); return `au plus ${bones}`; });
    test(`niveaux de détail · ${name} : near > mid > far en triangles, pour chaque génome`, () => none(by.lod, 'génomes dont les niveaux ne décroissent pas'));
    test(`repos · ${name} : le point le plus bas du maillage near est au sol (entre ${LIMITS.low * 100} et ${LIMITS.high * 100} cm)`, () => { none(by.rest, `créatures sur ${built} qui ne sont pas posées au sol`); return `de ${(lowest * 100).toFixed(1)} à ${(highest * 100).toFixed(1)} cm`; });
  }

  // --- Bones and steps -------------------------------------------------------------------------------------------------
  /** How far the bones are, at the very end of a cycle, from where they are at its start: m and rad. */
  const seam = (body, mode) => {
    const { species, genome, design, poser } = body, at = (phase) => {
      species.pose(poser, genome, motion(genome, mode, phase));
      poser.settle();
      return design.bones.map((_, i) => ({ p: poser.wp[i].clone(), q: poser.wq[i].clone() }));
    };
    const start = at(0), end = at(1 - 1e-7);
    let jump = 0, turn = 0, where = '';
    start.forEach((bone, i) => {
      const moved = bone.p.distanceTo(end[i].p), angle = 2 * Math.acos(Math.min(1, Math.abs(bone.q.dot(end[i].q))));
      if (moved > jump + 1e-9 || angle > turn + 1e-9) where = design.bones[i].name;
      jump = Math.max(jump, moved);
      turn = Math.max(turn, angle);
    });
    return { jump, turn, where };
  };
  for (const plan of PLANS) {
    const name = named(plan), movers = healthy(plan, MOVERS), by = { pose: [], limb: [], stride: [], ground: [], slip: [], reach: [], terrain: [] }, loops = [], sunk = [], worst = { ground: 0, slip: 0, miss: 0, limb: 0, air: 0, off: 0 };
    // What rolls has no leg to measure: the same questions are asked of its cage, on its mesh (`rolls` of the bank).
    const rolling = movers.length > 0 && !!subject(lab, movers[0]).design.roll;
    let threw = '', aimed = true;
    try {
      for (const genome of movers) {
        const body = subject(lab, genome), stand = poses(body), found = [...stand.found];
        if (stand.floor < 0) sunk.push(`graine ${genome.seed} : ${stand.under}`);
        if (rolling) {
          const blueprint = lab.grow(genome);
          try {
            const rolled = rolls(blueprint, body, { hills: true });
            found.push(...rolled.found);
            worst.ground = Math.max(worst.ground, rolled.walk.ground, rolled.chase.ground); worst.slip = Math.max(worst.slip, rolled.walk.slip, rolled.chase.slip); worst.air = Math.max(worst.air, rolled.chase.air); worst.off = Math.max(worst.off, rolled.off);
          } finally { lab.discard(blueprint); }
        }
        for (const mode of GAITS) {
          const step = gait(body, mode);
          found.push(...step.found);
          aimed &&= step.aimed;
          worst.ground = Math.max(worst.ground, step.ground); worst.slip = Math.max(worst.slip, step.slip); worst.miss = Math.max(worst.miss, step.miss); worst.limb = Math.max(worst.limb, step.limb);
        }
        const [walk, chase] = GAITS.map((mode) => body.design.stride[mode]);
        if (!(chase >= walk)) found.push({ control: 'stride', text: `foulée de course (${chase} m) plus courte que la foulée de marche (${walk} m)` });
        for (const control of Object.keys(by)) { const all = found.filter((one) => one.control === control); if (all.length) by[control].push(`graine ${genome.seed} : ${all[0].text}${all.length > 1 ? ` (+ ${all.length - 1})` : ''}`); }
        for (const mode of ['idle', ...GAITS]) {
          const { jump, turn, where } = seam(body, mode);
          if (jump > 0.002 || turn > 0.01) loops.push(`graine ${genome.seed}, ${mode} : entre la fin et le début du cycle, ${(jump * 1000).toFixed(1)} mm et ${turn.toFixed(3)} rad (os ${where})`);
        }
      }
    } catch (error) { threw = `${error.message} (${String(error.stack).split('\n')[1]?.trim()})`; }
    const count = `${movers.length} génomes sains`, each = (list, what) => { sure(!threw, `exception : ${threw}`); sure(movers.length === MOVERS, `seulement ${movers.length} génomes sains trouvés`); none(list, `génomes sur ${movers.length} ${what}`); };
    test(`articulation · ${name} : os finis et quaternions de norme 1 sur ${PHASES} phases des ${MODES.length} modes`, () => { each(by.pose, 'avec une pose fautive'); return count; });
    if (rolling) {
      test(`roulement · ${name} : foulées positives, course au moins aussi longue que la marche, une foulée est un tour complet de la cage, toujours dans le même sens`, () => each(by.stride, 'à la foulée fautive'));
      test(`roulement · ${name} : la cage reste au sol en walk (${LIMITS.low * 100} à ${LIMITS.high * 100} cm), et en chase rebondit sans s’enfoncer ni s’envoler, sur ${PHASES} phases du maillage near`, () => { each(by.ground, 'dont la cage quitte le sol ou s’y enfonce'); return `écart maximal ${(worst.ground * 100).toFixed(2)} cm, rebonds jusqu’à ${(worst.air * 100).toFixed(1)} cm`; });
      test(`roulement · ${name} : la cage tourne autant qu’elle avance (± 15 % de stride × Δphase)`, () => { each(by.slip, 'dont la cage glisse'); return `glissement maximal ${(worst.slip * 100).toFixed(2)} %`; });
      test(`roulement · ${name} : sur une pente de 14°, un dévers et des bosses, la cage ne s’enfonce pas de plus de ${LIMITS.terrain * 100} cm et ne flotte pas à plus de ${(LIMITS.high + LIMITS.terrain) * 100} cm en walk`, () => { each(by.terrain, 'dont la cage s’enfonce ou flotte sur un relief'); return `écart maximal ${(worst.off * 100).toFixed(1)} cm`; });
    } else {
      test(`articulation · ${name} : segments de patte de longueur constante (1 mm) en walk et chase`, () => { each(by.limb, 'dont une patte s’étire'); return `écart maximal ${(worst.limb * 1000).toFixed(3)} mm`; });
      test(`locomotion · ${name} : foulées positives, course au moins aussi longue que la marche, chaque patte a un appui`, () => each(by.stride, 'à la foulée fautive'));
      test(`locomotion · ${name} : pieds en appui au sol (± 2 cm) sur ${PHASES} phases de walk et chase`, () => { each(by.ground, 'dont un pied en appui n’est pas au sol'); return `écart maximal ${(worst.ground * 100).toFixed(2)} cm`; });
      test(`locomotion · ${name} : pieds en appui sans glissement (± 15 % de stride × Δphase)`, () => { each(by.slip, 'dont un pied en appui glisse'); return `glissement maximal ${(worst.slip * 100).toFixed(1)} %`; });
      test(`locomotion · ${name} : le bout de chaque patte arrive où la pose le demande (1 mm) en walk et chase`, () => {
        if (!aimed) skip('la pose ne passe plus par poser.reach : cible inconnue');
        each(by.reach, 'dont une patte n’atteint pas sa cible');
        return `écart maximal ${(worst.miss * 1000).toFixed(2)} mm`;
      });
    }
    test(`articulation · ${name} : aucun os ne passe sous le sol sur ${PHASES} phases des ${MODES.length} modes`, () => each(sunk, 'dont un os passe sous le sol'));
    test(`boucle · ${name} : idle, walk et chase reprennent à la phase 0 là où ils finissent à la phase 1`, () => { sure(!threw, `exception : ${threw}`); none(loops, `cycles sur ${movers.length * 3} qui sautent en rebouclant`); });
    test(`articulation · ${name} : une pose ne dépend pas de celle qui la précède`, () => {
      const bad = [];
      for (const genome of movers.slice(0, 10)) {
        const used = subject(lab, genome), { species } = used, shot = (body, mode, phase) => {
          species.pose(body.poser, genome, motion(genome, mode, phase));
          body.poser.settle();
          return body.design.bones.flatMap((_, i) => [...body.poser.wp[i].toArray(), ...body.poser.wq[i].toArray()]);
        };
        for (const mode of MODES) for (const phase of [0.1, 0.55]) {
          const fresh = shot(subject(lab, genome), mode, phase);
          for (const before of MODES) {
            shot(used, before, 0.8);
            const after = shot(used, mode, phase), off = Math.max(...after.map((value, i) => Math.abs(value - fresh[i])));
            if (!(off <= 1e-9)) { bad.push(`graine ${genome.seed} : ${mode} à la phase ${phase} diffère de ${off.toExponential(1)} après ${before}`); break; }
          }
        }
      }
      none(bad, 'poses qui gardent la trace de la précédente');
      return `10 génomes × ${MODES.length * 2} poses × ${MODES.length} précédentes`;
    });
  }

  // --- The measures themselves: each must see what it is there for -----------------------------------------------------
  {
    const walkers = PLANS.filter((plan) => subject(lab, healthy(plan, 1)[0]).design.legs.length), rollers = PLANS.filter((plan) => subject(lab, healthy(plan, 1)[0]).design.roll);
    const [genome] = healthy(walkers[0], 1), real = subject(lab, genome), { species } = real;
    const sees = (control, pose, mode = 'walk', options) => gait({ ...real, species: { ...species, pose } }, mode, options).found.some((one) => one.control === control);
    const first = real.design.legs[0];
    test('témoin : un pied qui va deux fois trop vite est vu comme un glissement', () => {
      sure(sees('slip', (poser, g, m) => species.pose(poser, g, { ...m, phase: (m.phase * 2) % 1 })), 'glissement non vu');
      sure(sees('slip', (poser, g, m) => species.pose(poser, g, { ...m, phase: (m.phase * 2) % 1 }), 'walk', { blind: true }), 'glissement non vu sans la cible des pattes');
    });
    test('témoin : un corps soulevé de 5 cm est vu comme des pieds qui ne touchent pas le sol', () => {
      // The bone that carries the legs, not the root: a species may count on the root never moving.
      const carrier = real.design.bones[first.upper].parent, lifted = (poser, g, m) => { species.pose(poser, g, m); poser.p[carrier].y += 0.05; };
      sure(sees('ground', lifted), 'pieds décollés non vus');
      sure(sees('ground', lifted, 'chase', { blind: true }), 'pieds décollés non vus sans la cible des pattes');
      sure(sees('reach', lifted), 'cible manquée non vue');
    });
    test('témoin : un os déplacé le long d’une patte est vu comme un segment qui s’étire', () => {
      sure(sees('limb', (poser, g, m) => { species.pose(poser, g, m); poser.p[first.lower].y -= 0.01; }), 'segment étiré non vu');
    });
    test('témoin : une valeur non finie ou un quaternion non unitaire dans une pose sont vus', () => {
      sure(sees('pose', (poser, g, m) => { species.pose(poser, g, m); poser.q[1].x = NaN; }), 'NaN non vu');
      sure(sees('pose', (poser, g, m) => { species.pose(poser, g, m); poser.q[1].w *= 1.01; }), 'quaternion non unitaire non vu');
      sure(poses({ ...real, species: { ...species, pose: (poser, g, m) => { species.pose(poser, g, m); if (m.mode === 'roar') poser.p[1].z = Infinity; } } }).found.length > 0, 'infini non vu dans roar');
    });
    test('témoin : une créature saine ne déclenche aucune de ces mesures, avec ou sans la cible des pattes', () => {
      const spider = healthy(walkers[walkers.length - 1], 1)[0], quiet = [];
      for (const [who, body] of [[genome, real], [spider, subject(lab, spider)]]) for (const mode of GAITS) for (const blind of [false, true]) {
        const found = gait(body, mode, { blind }).found.filter((one) => one.control !== 'reach');
        if (found.length) quiet.push(`${who.plan} graine ${who.seed}, ${mode}${blind ? ', sans cible' : ''} : ${found[0].text}`);
      }
      // Not a failure of the measure when the generator itself is at fault: say which.
      none(quiet, 'mesures déclenchées (le générateur, ou la mesure sans cible)');
    });
    for (const plan of rollers) {
      // The measures of what rolls: each must see what it is there for, and nothing on a sound one.
      const [roller] = healthy(plan, 1), wheel = subject(lab, roller), blueprint = lab.grow(roller), hub = wheel.design.roll.bone, carrier = wheel.design.bones[hub].parent;
      const seen = (pose, options) => rolls(blueprint, { ...wheel, species: { ...wheel.species, pose } }, options).found.map((one) => one.control);
      const twice = (poser, g, m) => { wheel.species.pose(poser, g, m); const q = poser.q[hub], angle = 2 * Math.atan2(q.x, q.w); q.set(Math.sin(angle), 0, 0, Math.cos(angle)); };
      test(`témoin · ${named(plan)} : une cage qui tourne deux fois trop vite, ou qui ne tourne pas, est vue comme un glissement`, () => {
        sure(seen(twice).includes('slip'), 'cage deux fois trop rapide non vue');
        sure(seen((poser, g, m) => { wheel.species.pose(poser, g, m); poser.q[hub].set(0, 0, 0, 1); }).includes('slip'), 'cage qui ne tourne pas non vue');
        sure(gait({ ...wheel, species: { ...wheel.species, pose: twice } }, 'walk').found.some((one) => one.control === 'stride'), 'deux tours par foulée non vus');
      });
      test(`témoin · ${named(plan)} : une cage soulevée de 8 cm ou enfoncée de 5 cm est vue comme une cage qui n’est pas au sol`, () => {
        sure(seen((poser, g, m) => { wheel.species.pose(poser, g, m); poser.p[carrier].y += 0.08; }).includes('ground'), 'cage soulevée non vue');
        sure(seen((poser, g, m) => { wheel.species.pose(poser, g, m); poser.p[carrier].y -= 0.05; }).includes('ground'), 'cage enfoncée non vue');
      });
      test(`témoin · ${named(plan)} : une cage qui ignore le relief est vue sur les pentes`, () => {
        sure(seen((poser, g, m) => wheel.species.pose(poser, g, { ...m, ground: undefined }), { hills: true }).includes('terrain'), 'relief ignoré non vu');
      });
      test(`témoin · ${named(plan)} : une créature saine ne déclenche aucune de ces mesures`, () => {
        const found = [...rolls(blueprint, wheel, { hills: true }).found, ...GAITS.flatMap((mode) => gait(wheel, mode).found)];
        none(found.map((one) => `${plan} graine ${roller.seed} : [${one.control}] ${one.text}`), 'mesures déclenchées (le générateur, ou la mesure)');
      });
      lab.discard(blueprint);
    }
    test('témoin : un sommet NaN, un poids de peau faux, un os inexistant, un pied sous le sol sont vus dans un maillage', () => {
      const spoiled = (spoil) => { const blueprint = lab.grow(genome); spoil(blueprint); const found = mesh(blueprint).found.map((one) => one.control); lab.discard(blueprint); return found; };
      sure(spoiled((b) => { b.near.attributes.position.array[4] = NaN; }).includes('mesh'), 'NaN non vu');
      sure(spoiled((b) => { b.mid.attributes.skinWeight.array[0] += 0.3; }).includes('skin'), 'poids de peau non vu');
      sure(spoiled((b) => { b.far.attributes.skinIndex.array[1] = 200; }).includes('skin'), 'os inexistant non vu');
      sure(spoiled((b) => { b.near.attributes.position.array[1] = -0.5; }).includes('rest'), 'sommet sous le sol non vu');
      sure(spoiled((b) => { b.near.index.array[0] = 65535; }).includes('mesh'), 'indice hors du maillage non vu');
      sure(!spoiled(() => {}).some((control) => control !== 'rest'), 'un maillage intact est signalé');
    });
  }

  // --- The bank --------------------------------------------------------------------------------------------------------
  test('banque : chaque génome de src/chiendent/bank.json est sain et se construit', () => {
    if (!existsSync(BANK)) skip('pas de banque : node tools/chiendent/bank.mjs');
    const bank = read(lab), bad = [];
    let count = 0;
    sure(bank.version === VERSION, `banque en version ${bank.version}, générateur en version ${VERSION} : node tools/chiendent/bank.mjs`);
    for (const [plan, list] of Object.entries(bank.genomes)) list.forEach((genome, i) => {
      count++;
      const where = `${plan} n° ${i + 1} (graine ${genome.seed})`, flaws = genome.plan === plan ? lab.unfit(genome) : [`rangé dans ${plan} mais de plan ${genome.plan}`];
      if (flaws.length) { bad.push(`${where} : ${flaws.join(', ')}`); return; }
      try { lab.discard(lab.grow(genome)); } catch (error) { bad.push(`${where} : ne se construit pas, ${error.message}`); }
    });
    none(bad, `génomes sur ${count} qui ne sont pas sains`);
    for (const plan of PLANS) sure((bank.genomes[plan] ?? []).length > 0, `aucun génome pour ${named(plan)}`);
    return `${count} génomes (${PLANS.map((plan) => `${plan} ${(bank.genomes[plan] ?? []).length}`).join(', ')})`;
  });

  // --- Who lives where -------------------------------------------------------------------------------------------------
  if (existsSync(BANK)) {
    const { roster, HABITAT_COUNT, FINDS: _finds } = await lab.load('/src/chiendent/roster.ts'), bank = read(lab);
    const habitats = { ...(await lab.load('/src/chiendent/habitats.ts')), FINDS: _finds };
    const WORLDS = [1, 2, 7, 123, 424242, 20261226, 4294967295];
    const same = (a, b) => JSON.stringify({ ...a, appearance: { ...a.appearance, dust: 0 } }) === JSON.stringify({ ...b, appearance: { ...b.appearance, dust: 0 } });

    test('peuplement : chaque désert de chaque monde tire de la banque des créatures validées, à sa poussière', () => {
      const bad = [];
      let count = 0;
      sure(HABITAT_COUNT === 6, `${HABITAT_COUNT} déserts peuplés au lieu de 6`);
      for (const world of WORLDS) for (let climate = 0; climate < HABITAT_COUNT; climate++) {
        const tribe = roster(world, climate), where = `monde ${world}, désert ${climate}`, families = {};
        for (const genome of tribe.genomes) {
          count++;
          families[genome.plan] = (families[genome.plan] ?? 0) + 1;
          if (!(bank.genomes[genome.plan] ?? []).some((known) => same(known, genome))) bad.push(`${where} : graine ${genome.seed} absente de la banque`);
          if (genome.appearance.dust !== climate) bad.push(`${where} : graine ${genome.seed} à la poussière ${genome.appearance.dust}`);
          if (lab.unfit(genome).length) bad.push(`${where} : graine ${genome.seed} ${lab.unfit(genome).join(', ')}`);
        }
        if (new Set(tribe.genomes.map((genome) => `${genome.plan}${genome.seed}`)).size !== tribe.genomes.length) bad.push(`${where} : un génome en double`);
        for (const plan of PLANS) if ((families[plan] ?? 0) < 2) bad.push(`${where} : ${families[plan] ?? 0} ${named(plan)}`);
        if (tribe.genomes.length < 7 || tribe.genomes.length > 10) bad.push(`${where} : ${tribe.genomes.length} créatures`);
        // One band of fierce ones per family that runs in bands: every plan but the first, which wanders alone.
        if (tribe.bands.length !== PLANS.length - 1 || tribe.bands.some((odds) => !(odds > 0))) bad.push(`${where} : bandes ${tribe.bands}`);
      }
      none(bad, 'peuplements fautifs');
      return `${count} créatures sur ${WORLDS.length} mondes`;
    });

    test('peuplement : ce que portent les créatures vient surtout du désert où on les croise, et la moitié environ ne porte rien', () => {
      const { FINDS } = habitats, bad = [];
      const wornBy = (genome) => Object.entries(lab.SPECIES[genome.plan].things ?? {}).map(([slot, things]) => things[(genome.gear?.[slot] ?? 0) - 1]).filter(Boolean);
      // Every thing a family can wear has a name, and is found somewhere.
      for (const plan of PLANS) {
        const { schema, things = {} } = lab.SPECIES[plan];
        for (const [slot, gene] of Object.entries(schema.gear)) {
          if ((things[slot] ?? []).length !== gene.max) bad.push(`${named(plan)} : ${slot} a ${gene.max} valeurs et ${(things[slot] ?? []).length} noms`);
          for (const thing of things[slot] ?? []) if (!FINDS.some((finds) => finds.includes(thing))) bad.push(`${named(plan)} : « ${thing} » ne se trouve dans aucun désert`);
        }
      }
      // In the bank, what a creature wears is found where its colour is at home.
      let worn = 0, home = 0;
      for (const plan of PLANS) for (const genome of bank.genomes[plan]) for (const thing of wornBy(genome)) {
        worn++;
        if (habitats.homes(plan, genome.appearance.palette).some((finds) => finds.includes(thing))) home++;
      }
      sure(home >= worn * 0.75, `banque : ${home} objets sur ${worn} viennent d’un désert où leur porteur est chez lui`);
      // In a world, desert by desert.
      let all = 0, dressed = 0, things = 0, local = 0;
      for (let climate = 0; climate < HABITAT_COUNT; climate++) {
        let here = 0, found = 0, count = 0, clothed = 0;
        for (const world of WORLDS) for (const genome of roster(world, climate).genomes) {
          const wears = wornBy(genome);
          count++;
          if (wears.length) clothed++;
          if (wears.length > 3) bad.push(`monde ${world}, désert ${climate} : graine ${genome.seed} porte ${wears.length} objets`);
          here += wears.length;
          found += wears.filter((thing) => FINDS[climate].includes(thing)).length;
        }
        if (found < here * 0.55) bad.push(`désert ${climate} : ${found} objets sur ${here} sont du lieu`);
        if (clothed < count * 0.2 || clothed > count * 0.7) bad.push(`désert ${climate} : ${clothed} créatures habillées sur ${count}`);
        all += count; dressed += clothed; things += here; local += found;
      }
      none(bad, 'garde-robes fautives');
      sure(local >= things * 0.7, `${local} objets sur ${things} viennent du désert où on les croise`);
      sure(dressed > all * 0.3 && dressed < all * 0.6, `${dressed} créatures habillées sur ${all}`);
      return `${local} objets du lieu sur ${things}, ${dressed} créatures habillées sur ${all}`;
    });

    test('peuplement : le même monde donne toujours les mêmes créatures, un autre monde en donne d’autres', () => {
      const key = (world) => Array.from({ length: HABITAT_COUNT }, (_, climate) => roster(world, climate).genomes.map((genome) => `${genome.plan}${genome.seed}`).join()).join('|');
      for (const world of WORLDS) sure(key(world) === key(world), `le monde ${world} change d’un appel à l’autre`);
      const kinds = new Set(WORLDS.map(key));
      sure(kinds.size === WORLDS.length, `${WORLDS.length - kinds.size} mondes sur ${WORLDS.length} ont exactement les mêmes créatures qu’un autre`);
      const before = JSON.stringify(bank.genomes);
      roster(1, 0).genomes[0].morphology.height = -1;
      sure(JSON.stringify(read(lab).genomes) === before && roster(1, 0).genomes[0].morphology.height !== -1, 'modifier une créature rendue abîme la banque');
    });

    test('peuplement : les déserts se distinguent, chacun garde un air de famille et quelques étrangers', () => {
      const bad = [];
      let strangers = 0, total = 0;
      for (const world of WORLDS) {
        const palettes = Array.from({ length: HABITAT_COUNT }, (_, climate) => roster(world, climate).genomes.map((genome) => `${genome.plan}${genome.appearance.palette}`));
        for (let a = 0; a < HABITAT_COUNT; a++) {
          // The colour most worn by a family there is worn by at least half of it.
          for (const plan of PLANS) {
            const worn = palettes[a].filter((palette) => palette.startsWith(plan)), counts = {};
            for (const palette of worn) counts[palette] = (counts[palette] ?? 0) + 1;
            const most = Math.max(...Object.values(counts));
            if (worn.length >= 3 && most * 2 < worn.length) bad.push(`monde ${world}, désert ${a} : ${named(plan)} sans couleur dominante (${worn.join(' ')})`);
            total += worn.length;
            strangers += worn.length - most;
          }
          for (let b = a + 1; b < HABITAT_COUNT; b++) {
            const shared = palettes[a].filter((palette) => palettes[b].includes(palette)).length;
            if (shared > palettes[a].length * 0.7) bad.push(`monde ${world} : les déserts ${a} et ${b} ont ${shared} couleurs sur ${palettes[a].length} en commun`);
          }
        }
      }
      none(bad, 'déserts qui ne se distinguent pas');
      sure(strangers > total * 0.1 && strangers < total * 0.5, `${strangers} créatures sur ${total} hors de la couleur dominante de leur désert`);
      return `${strangers} sur ${total} hors de la couleur dominante de leur famille`;
    });
  }
} finally {
  await lab.close();
}

console.log(`\n${passed} réussis, ${failed} en échec${skipped ? `, ${skipped} ignorés` : ''}`);
process.exitCode = failed ? 1 : 0;
