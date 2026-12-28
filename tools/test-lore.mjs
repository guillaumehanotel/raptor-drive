/**
 * The words of the people of the canton (src/lore). Without a browser:
 *   node tools/test-lore.mjs                       checks them
 *   node tools/test-lore.mjs --hear rosa 19 1      what Rosa says when one comes back ten times, at 19:00, in a place in state 1 (then deeds, by their ids)
 *   node tools/test-lore.mjs --write               writes them all to docs/aventure/v17/dialogues.md, to be read aloud
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const [, , mode, ...rest] = process.argv;
try {
  const { WORDS, PEOPLE, PLACES, DEEDS, pick, onCue, hear, fits, tell } = await server.ssrLoadModule('/src/lore/index.ts');
  const texts = (word) => word.say.flatMap((beat) => (typeof beat === 'string' ? [beat] : 'act' in beat ? [] : [beat[1]]));
  const clock = (h) => (h % 1 ? `${Math.floor(h)} h 30` : `${h} h`);
  if (mode === '--hear') {
    const [who, hour = '10', state = '3', ...done] = rest, place = WORDS.find((word) => word.who === who && !word.cue)?.place;
    assert.ok(place, `nobody is called ${who}`);
    let heard = [];
    for (let k = 0; k < 10; k++) {
      const word = pick(place, who, { hour: +hour, state: +state, done: new Set(done), heard });
      if (!word) { console.log('(un signe de tête)'); continue; }
      heard = hear(heard, word);
      tell(word, (name, text) => console.log(`${name} : ${text}`), (_, { note }) => console.log(`(${note})`));
    }
  } else if (mode === '--write') {
    const TITLES = { 'clock-street': 'La rue de l’Horloge', balconies: 'Les Balcons', 'dry-harbour': 'Port-à-Sec', 'three-drops': 'Les Trois-Gouttes', bistro: 'P6. Le bistrot des Racines', mill: 'P2. Le moulin à l’envers', train: 'P3. Le dernier train de midi', post: 'P4. La poste engloutie', dam: 'P5. Le barrage qui avait soif', phone: 'Au téléphone', radio: 'Radio Désert' };
    const STATES = ['à sec', 'sécurisé', 'raccordé', 'réhabilité'], deed = (id) => (/^P\d/.test(DEEDS[id]) ? DEEDS[id].slice(0, 2) : `« ${DEEDS[id]} »`), list = (some) => (some === undefined ? [] : [some].flat());
    const when = ({ hours, state, done, not, once, cue, moment, hint }) => [
      cue && (moment ?? { horn: 'Pete klaxonne', shadow: 'Pete marche dans son ombre' }[cue] ?? cue), hours && `${clock(hours[0])} à ${clock(hours[1])}`,
      state !== undefined && (typeof state === 'number' ? (state === 3 ? 'réhabilité' : `dès ${STATES[state]}`) : state[0] === 0 ? `jusqu’à ${STATES[state[1]]}` : `${STATES[state[0]]} à ${STATES[state[1]]}`),
      ...list(done).map((id) => `après ${deed(id)}`), ...list(not).map((id) => `avant ${deed(id)}`), hint && `ajoute à l’atlas : \`${hint}\``, once && !cue && 'une fois',
    ].filter(Boolean).join(' · ');
    const out = ['# Dialogues du premier canton', '', 'Écrit par `node tools/test-lore.mjs --write` à partir de `src/lore/`. Ne pas corriger ici. Tout est une proposition.', '', 'Entre parenthèses, ce qui se fait sans un mot. Pete ne répond jamais. « … » se joue : une à deux secondes.'];
    for (const place of PLACES) {
      out.push('', `## ${TITLES[place]}`);
      for (const who of [...new Set(WORDS.filter((word) => word.place === place).map((word) => word.who))]) {
        const { name, role } = PEOPLE[who];
        out.push('', `### ${name}`, `*${role}*`, '');
        for (const word of WORDS) if (word.place === place && word.who === who) {
          const said = word.say.map((beat) => (typeof beat === 'string' ? beat : 'act' in beat ? `(*${beat.note}*)` : `**${PEOPLE[beat[0]].name}** : ${beat[1]}`)).join('<br>');
          const note = when(word);
          out.push(`- ${said}${note ? `<br><sub>${note}</sub>` : ''}`);
        }
      }
    }
    writeFileSync('docs/aventure/v17/dialogues.md', `${out.join('\n')}\n`);
    console.log(`${WORDS.length} words written`);
  } else {
    // --- What is written
    const plan = await server.ssrLoadModule('/src/canton/plan.ts'), known = new Set([plan.PLACES, plan.ROADS, plan.ROADS.flatMap(({ spans = [] }) => spans), plan.RAMPS].flat().map(({ id }) => id));
    const seen = new Map(), long = [], lines = [];
    assert.equal(new Set(WORDS.map(({ id }) => id)).size, WORDS.length, 'two words have the same id');
    for (const word of WORDS) {
      assert.ok(word.say.length, `${word.id} is empty`);
      for (const beat of word.say) if (typeof beat === 'object' && 'act' in beat) assert.match(beat.note, /[.»?]$/, `${word.id}: a note ends`);
      for (const text of texts(word)) {
        lines.push(text);
        if (text.length > 90) long.push(`${text.length} ${word.id}: ${text}`);
        assert.doesNotMatch(text, /['"]|\.\.\.| ,| \.(?!\.)|  /, `${word.id}: typography of « ${text} »`);
        assert.doesNotMatch(text, /[^ ][?!:;»]|«[^ ]/, `${word.id}: a space is missing in « ${text} »`);
        assert.ok(!seen.has(text), `${word.id} repeats ${seen.get(text)}: ${text}`);
        seen.set(text, word.id);
      }
      if (word.cue && !['horn', 'shadow'].includes(word.cue)) assert.ok(word.moment, `${word.id}: a cue says what the player sees`);
      if (word.hint) assert.ok(known.has(word.hint), `${word.id}: no place called ${word.hint}`);
    }
    assert.deepEqual(long, [], 'lines over 90 signs');
    for (const who of Object.keys(PEOPLE)) assert.ok(WORDS.some((word) => word.who === who), `${who} has nothing to say`);

    // Those who already sit somewhere in the towns are of the right kind.
    for (const [who, { kind, seat }] of Object.entries(PEOPLE)) if (seat) {
      const [file, list] = seat[0].split('.'), module = await server.ssrLoadModule(list ? `/src/${file}.ts` : `/src/quarter/houses/${file}.ts`), there = (list ? module[list] : module.house.folk)?.[seat[1]];
      assert.equal(there?.who, kind, `${who} is not in ${seat.join(' ')}`);
    }

    // --- When it is said: nobody is left without anything at any hour, nobody speaks asleep
    const gaps = new Set(), dreams = new Set(), every = new Set(Object.keys(DEEDS));
    for (const place of PLACES) for (const who of new Set(WORDS.filter((word) => word.place === place && !word.cue).map((word) => word.who))) {
      for (const done of [new Set(), every]) for (let state = PEOPLE[who].since ?? 0; state < 4; state++) for (let hour = 0; hour < 24; hour += 0.5) {
        const now = { hour, state, done }, able = WORDS.filter((word) => word.place === place && word.who === who && fits(word, now));
        const asleep = able.some((word) => word.say.some((beat) => beat.act === 'sleep')), spoken = able.find((word) => texts(word).length);
        if (asleep && spoken) dreams.add(spoken.id);
        if (!able.length) gaps.add(`${place}/${who} state ${state}, ${hour < 6 || hour >= 20 ? 'night' : 'day'}${done.size ? ' all done' : ''}`);
      }
    }
    // Only those who come to the bistro after a mission may be missing.
    const missing = [...gaps].filter((gap) => !gap.startsWith('bistro/'));
    assert.deepEqual([...dreams], [], 'somebody speaks asleep');
    assert.deepEqual(missing, [], 'somebody has nothing to say nor to do');
    for (const word of WORDS) {
      const { hours, state, done } = word, now = { hour: hours?.[0] ?? 12, state: typeof state === 'number' ? state : state?.[1] ?? 3, done: new Set([done ?? []].flat()), cue: word.cue };
      assert.ok(fits(word, now), `${word.id} can never be said`);
    }

    // --- How it is chosen
    for (const place of PLACES) for (const who of new Set(WORDS.filter((word) => word.place === place).map((word) => word.who))) {
      let heard = [];
      const now = { hour: 19, state: 3, done: every }, able = WORDS.filter((word) => word.place === place && word.who === who && fits(word, now)), once = new Map();
      for (let k = 0; k < able.length * 4; k++) {
        const before = heard.slice(), word = pick(place, who, { ...now, heard });
        assert.deepEqual(heard, before, 'pick keeps nothing for itself');
        if (!word) continue;
        if (k < able.length) assert.ok(!before.includes(word.id), `${word.id} comes back before all was said`);
        if (texts(word).length && !word.cue) assert.ok(!before.slice(-6).includes(word.id), `${word.id} comes back too soon`);
        if (word.once) { assert.ok(!once.has(word.id), `${word.id} said twice`); once.set(word.id, 1); }
        heard = hear(heard, word);
      }
      assert.ok(able.every(({ id }) => heard.includes(id)), `${who} keeps something back`);
      assert.equal(new Set(heard).size, heard.length);
    }
    // One comes back to Rosa after a turn in the street: she speaks again, and begins with what is the oldest.
    let heard = [], first = null;
    for (let word; (word = pick('clock-street', 'rosa', { hour: 19, state: 1, heard })); heard = hear(heard, word)) first ??= word;
    assert.ok(heard.length > 2, 'she has more than two things to say');
    for (const word of WORDS.filter(({ place, who }) => place === 'balconies' && who !== 'rosa').slice(0, 6)) heard = hear(heard, word);
    assert.equal(pick('clock-street', 'rosa', { hour: 19, state: 1, heard }).id, first.id);
    assert.equal(pick('clock-street', 'rosa', { hour: 19, state: 1, cue: 'nothing-such' }), null);
    assert.equal(pick('three-drops', 'rosa', { hour: 19 }), null);
    assert.equal(onCue('train', 'wakes', { hour: 12 }).who, 'celestin');
    assert.equal(onCue('three-drops', 'water_back', { hour: 12, heard: ['three-drops.dede.water_back'] }), null, 'a moment is lived once');
    assert.equal(pick('clock-street', 'armand', { hour: 8, state: 1, done: new Set(['first-delivery']) }).id, 'clock-street.armand.fernand', 'news goes first');
    const quiet = WORDS.filter((word) => !texts(word).length).length;
    console.log(`${Object.keys(PEOPLE).length} people, ${WORDS.length} words, ${lines.length} lines (mean ${Math.round(lines.reduce((sum, { length }) => sum + length, 0) / lines.length)} signs), ${quiet} without a word: all checks passed`);
  }
} finally { await server.close(); }
