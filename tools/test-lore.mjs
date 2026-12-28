/**
 * The words of the people of the canton (src/lore). Without a browser:
 *   node tools/test-lore.mjs                       checks them
 *   node tools/test-lore.mjs --hear rosa 19 1      what Rosa says when one comes back ten times, at 19:00, in a place in state 1 (then deeds, by their ids)
 *   node tools/test-lore.mjs --blind 20 3          twenty lines without who says them, then the answers: fifteen should be guessed (the last number draws others)
 *   node tools/test-lore.mjs --write               writes them all to docs/aventure/v17/dialogues.md, to be read aloud
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const [, , mode, ...rest] = process.argv;
try {
  const { WORDS, PEOPLE, PLACES, DEEDS, Memory, Teller, pick, onCue, hear, fits } = await server.ssrLoadModule('/src/lore/index.ts');
  const texts = (word) => word.say.flatMap((beat) => (typeof beat === 'string' ? [beat] : Array.isArray(beat) ? [beat[1]] : []));
  /** Lines of each one, by whom they are said. */
  const own = (who) => WORDS.flatMap((word) => word.say.flatMap((beat) => (typeof beat === 'string' && word.who === who ? [beat] : Array.isArray(beat) && beat[0] === who ? [beat[1]] : [])));
  const count = (text) => text.split(/[\s’]+/).filter((one) => /[\p{L}\d]/u.test(one)).length;
  /** Words in one sentence, on average. */
  const span = (lines) => lines.reduce((sum, text) => sum + count(text), 0) / Math.max(1, lines.reduce((sum, text) => sum + text.split(/[.?!…]+(?:\s|$)/).filter((one) => count(one)).length, 0));
  /** A mouth that says everything at once, to read or to measure. */
  const mouth = (said) => ({ busy: false, say: (who, text) => { said.push(`${who} : ${text}`); } });
  const clock = (h) => (h % 1 ? `${Math.floor(h)} h 30` : `${h} h`);
  if (mode === '--hear') {
    const [who, hour = '10', state = '3', ...done] = rest, place = WORDS.find((word) => word.who === who && !word.cue)?.place;
    assert.ok(place, `nobody is called ${who}`);
    let heard = [];
    for (let k = 0; k < 10; k++) {
      const word = pick(place, who, { hour: +hour, state: +state, done: new Set(done), heard });
      if (!word) { console.log('(un signe de tête)'); continue; }
      heard = hear(heard, word);
      for (const beat of word.say) console.log(typeof beat === 'string' ? `${PEOPLE[who].name} : ${beat}` : Array.isArray(beat) ? `${PEOPLE[beat[0]].name} : ${beat[1]}` : 'act' in beat ? `(${beat.note})` : `(${beat.silence} s)`);
    }
  } else if (mode === '--blind') {
    const [many = '20', seed = '1'] = rest, bag = [];
    let draw = +seed * 7919;
    // Those who have a voice and are met more than once.
    for (const [who, { voice }] of Object.entries(PEOPLE)) if (voice) for (const text of own(who)) if (count(text) > 4) bag.push([who, text]);
    const drawn = Array.from({ length: +many }, () => { draw = (draw * 48271) % 2147483647; return bag.splice(draw % bag.length, 1)[0]; });
    drawn.forEach(([, text], k) => console.log(`${k + 1}. ${text}`));
    console.log(`\n${drawn.map(([who], k) => `${k + 1} ${PEOPLE[who].name}`).join(' · ')}`);
  } else if (mode === '--write') {
    const TITLES = { 'clock-street': 'La rue de l’Horloge', balconies: 'Les Balcons', 'dry-harbour': 'Port-à-Sec', 'three-drops': 'Les Trois-Gouttes', bistro: 'P6. Le bistrot des Racines', mill: 'P2. Le moulin à l’envers', train: 'P3. Le dernier train de midi', post: 'P4. La poste engloutie', dam: 'P5. Le barrage qui avait soif', phone: 'Au téléphone', radio: 'Radio Désert' };
    const STATES = ['à sec', 'sécurisé', 'raccordé', 'réhabilité'], deed = (id) => (/^P\d/.test(DEEDS[id]) ? DEEDS[id].slice(0, 2) : `« ${DEEDS[id]} »`), list = (some) => (some === undefined ? [] : [some].flat());
    const when = ({ hours, state, done, not, once, cue, moment, hint }) => [
      cue && (moment ?? { horn: 'Pete klaxonne', shadow: 'Pete marche dans son ombre' }[cue] ?? cue), hours && `${clock(hours[0])} à ${clock(hours[1])}`,
      state !== undefined && (typeof state === 'number' ? (state === 3 ? 'réhabilité' : `dès ${STATES[state]}`) : state[0] === 0 ? `jusqu’à ${STATES[state[1]]}` : `${STATES[state[0]]} à ${STATES[state[1]]}`),
      ...list(done).map((id) => `après ${deed(id)}`), ...list(not).map((id) => `avant ${deed(id)}`), hint && `ajoute à l’atlas : \`${hint}\``, once && !cue && 'une fois',
    ].filter(Boolean).join(' · ');
    const props = new Map();
    const out = ['# Dialogues du premier canton', '', 'Écrit par `node tools/test-lore.mjs --write` à partir de `src/lore/`. Ne pas corriger ici. Tout est une proposition.', '', 'Entre parenthèses, ce qui se fait sans un mot. Pete ne répond jamais. « … » se joue : une à deux secondes. Sous chaque nom, ce qui fait la voix.'];
    for (const place of PLACES) {
      out.push('', `## ${TITLES[place]}`);
      for (const who of [...new Set(WORDS.filter((word) => word.place === place).map((word) => word.who))]) {
        const { name, role, voice } = PEOPLE[who];
        out.push('', `### ${name}`, `*${role}*${voice ? `<br>${voice}` : ''}`, '');
        for (const word of WORDS) if (word.place === place && word.who === who) {
          const said = word.say.map((beat) => (typeof beat === 'string' ? beat : Array.isArray(beat) ? `**${PEOPLE[beat[0]].name}** : ${beat[1]}` : 'act' in beat ? `(*${beat.note}*)` : `(*${beat.silence} secondes*)`)).join('<br>');
          for (const beat of word.say) if (beat.prop) { const key = `${TITLES[place]} | ${beat.prop}`; props.set(key, [...new Set([...(props.get(key) ?? []), name])]); }
          const note = when(word);
          out.push(`- ${said}${note ? `<br><sub>${note}</sub>` : ''}`);
        }
      }
    }
    out.push('', '## Les objets sans lesquels un geste ne dit rien', '', '| Lieu | Ce qu’il faut voir | Pour qui |', '|---|---|---|', ...[...props].map(([key, who]) => `| ${key} | ${who.join(', ')} |`));
    writeFileSync('docs/aventure/v17/dialogues.md', `${out.join('\n')}\n`);
    console.log(`${WORDS.length} words written`);
  } else {
    // --- What is written
    const plan = await server.ssrLoadModule('/src/canton/plan.ts'), known = new Set([plan.PLACES, plan.ROADS, plan.ROADS.flatMap(({ spans = [] }) => spans), plan.RAMPS].flat().map(({ id }) => id));
    const seen = new Map(), long = [], lines = [], mouthOf = (word, text) => word.say.find((beat) => Array.isArray(beat) && beat[1] === text)?.[0] ?? word.who;
    assert.equal(new Set(WORDS.map(({ id }) => id)).size, WORDS.length, 'two words have the same id');
    for (const word of WORDS) {
      assert.ok(word.say.length, `${word.id} is empty`);
      for (const beat of word.say) if (typeof beat === 'object' && 'act' in beat) assert.match(beat.note, /[.»?]$/, `${word.id}: a note ends`);
      for (const text of texts(word)) {
        lines.push(text);
        if (text.length > (PEOPLE[mouthOf(word, text)].breath ?? 90)) long.push(`${text.length} ${word.id}: ${text}`);
        assert.doesNotMatch(text, /['"]|\.\.\.| ,| \.(?!\.)|  /, `${word.id}: typography of « ${text} »`);
        assert.doesNotMatch(text, /[^ ][?!:;»]|«[^ ]/, `${word.id}: a space is missing in « ${text} »`);
        assert.ok(!seen.has(text), `${word.id} repeats ${seen.get(text)}: ${text}`);
        seen.set(text, word.id);
      }
      if (word.cue && !['horn', 'shadow'].includes(word.cue)) assert.ok(word.moment, `${word.id}: a cue says what the player sees`);
      if (word.hint) assert.ok(known.has(word.hint), `${word.id}: no place called ${word.hint}`);
    }
    assert.deepEqual(long, [], 'lines over the breath of who says them');
    for (const who of Object.keys(PEOPLE)) assert.ok(WORDS.some((word) => word.who === who), `${who} has nothing to say`);

    // Not one voice for all: the talkers make long sentences, the quiet ones short ones, and none of the two groups is the rule.
    const spans = Object.keys(PEOPLE).filter((who) => PEOPLE[who].voice && own(who).length > 2).map((who) => [who, span(own(who))]);
    if (process.env.SPANS) console.log(spans.sort((a, b) => b[1] - a[1]).map(([who, mean]) => `${who} ${mean.toFixed(1)}`).join(', '));
    assert.ok(spans.filter(([, mean]) => mean >= 7).length >= 10, 'nobody takes the time of a sentence');
    for (const who of ['georgette', 'marthe', 'hector']) assert.ok(span(own(who)) < 5.5, `${who} talks too much: ${span(own(who))}`);
    for (const [who, { breath }] of Object.entries(PEOPLE)) if (breath === 140) assert.ok(span(own(who)) >= 6, `${who} is short of breath: ${span(own(who))}`);
    assert.ok(own('quitterie').every((text) => !/[.!?…]$/.test(text)), 'Quitterie does not know the full stop');
    // The seat kept for somebody belongs to five people.
    const kept = new Set(WORDS.filter((word) => texts(word).some((text) => /c’est pris|pas ce fauteuil|personne ne s’installe|est retenu|laisse mon verre|garde-moi/i.test(text))).map(({ who }) => who));
    kept.delete('letter');
    assert.deepEqual([...kept].sort(), ['firmin', 'georgette', 'ignace', 'rosa', 'yamina'], 'who keeps a place');
    // In one street, those who talk do not begin with the same letter, except the names the bible gave.
    const given = new Set(['achille', 'armand', 'basile', 'blanche', 'potiron', 'magpie', 'noon', 'parasol']), initials = new Map();
    for (const { who, place } of WORDS) if (place === 'clock-street' && !given.has(who) && !/^(Le|La|Un-|Maître|Mons|Made)/.test(PEOPLE[who].name)) { const letter = PEOPLE[who].name[0].normalize('NFD')[0]; assert.ok((initials.get(letter) ?? who) === who, `${who} and ${initials.get(letter)}`); initials.set(letter, who); }
    // Whoever asks for a moment gets it.
    for (const file of ['src/stories/first/story.ts', 'src/relay/index.ts']) for (const [, cue] of readFileSync(file, 'utf8').matchAll(/\.(?:tell|cue)\('(\w+)'/g)) assert.ok(['phone', 'three-drops', 'dry-harbour'].some((place) => onCue(place, cue, { hour: 12 })), `${file} asks for ${cue}`);
    // An envelope is found, and somebody answers it.
    for (const { id, hint } of WORDS.filter(({ who }) => who === 'letter')) assert.ok(hint, id);
    assert.equal(WORDS.filter(({ cue }) => cue === 'gives-letter').length + 1, WORDS.filter(({ who }) => who === 'letter').length, 'a letter without an answer (Dédé answers by telephone)');

    // Those who already sit somewhere in the towns are of the right kind.
    for (const [who, { kind, seat }] of Object.entries(PEOPLE)) if (seat) {
      const [file, list] = seat[0].split('.'), module = await server.ssrLoadModule(list ? `/src/${file}.ts` : `/src/quarter/houses/${file}.ts`), there = (list ? module[list] : module.house.folk)?.[seat[1]];
      assert.equal(there?.who.split('.')[0], kind, `${who} is not in ${seat.join(' ')}`);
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
    for (const word of WORDS.filter(({ place, who }) => place === 'balconies').slice(0, 6)) heard = hear(heard, word);
    assert.equal(pick('clock-street', 'rosa', { hour: 19, state: 1, heard }).id, first.id);
    assert.equal(pick('clock-street', 'rosa', { hour: 19, state: 1, cue: 'nothing-such' }), null);
    assert.equal(pick('three-drops', 'rosa', { hour: 19 }), null);
    assert.equal(onCue('train', 'wakes', { hour: 12 }).who, 'celestin');
    assert.equal(onCue('three-drops', 'water_back', { hour: 12, heard: ['three-drops.dede.water_back'] }), null, 'a moment is lived once');
    assert.equal(pick('clock-street', 'armand', { hour: 8, state: 1, done: new Set(['first-delivery']) }).id, 'clock-street.armand.fernand', 'news goes first');
    // --- How it is played: one thing after the other, with its silences
    const order = [], slow = { busy: false, left: 0, say(who, text) { order.push([at, text]); this.busy = true; this.left = 2; } }, teller = new Teller(slow, (_, { act }) => { order.push([at, act]); });
    let at = 0;
    const play = (seconds) => { for (let k = 0; k < seconds * 20; k++) { at += 0.05; if ((slow.left -= 0.05) <= 0) slow.busy = false; teller.update(0.05); } };
    teller.tell(WORDS.find(({ id }) => id === 'phone.dede.reads'));
    play(30);
    assert.deepEqual(order.map(([, text]) => text), ['Je l’ai lue.', 'Elle disait de pas l’attendre pour manger.', 'Bon. J’ai mangé.']);
    assert.ok(order[1][0] - order[0][0] > 11.8 && order[1][0] - order[0][0] < 12.6, `ten seconds of silence, after the line: ${order[1][0] - order[0][0]}`);
    assert.ok(!teller.busy);
    order.length = 0; teller.tell(WORDS.find(({ id }) => id === 'clock-street.rosa.letter')); play(30);
    assert.deepEqual(order.map(([, text]) => text), ['Donne.', 'watch', '«\u00a0Garde-moi le bout du bar.\u00a0»', 'serve', 'C’était déjà fait, imbécile.']);
    order.length = 0; teller.tell(onCue('three-drops', 'water_wait', { hour: 12 })); play(9);
    assert.deepEqual(order.map(([, text]) => text), ['Rien\u00a0?', 'Bouge pas. J’écoute.'], 'dots are a silence');
    order.length = 0; teller.tell(WORDS.find(({ id }) => id === 'phone.dede.reads')); teller.tell(onCue('three-drops', 'tank_found', { hour: 12 }), false); teller.tell(onCue('three-drops', 'water_back', { hour: 12 })); play(40);
    assert.deepEqual(order.slice(3).map(([, text]) => text), ['Ça coule.', '… Dis donc. Ça coule.'.slice(2)], 'what waited too long is dropped, what stays is said');
    teller.tell(onCue('three-drops', 'water_back', { hour: 12 })); teller.hush(); order.length = 0; play(5); assert.equal(order.length, 0);
    const memory = new Memory(new Teller(mouth([])));
    for (let k = 0; memory.speak('clock-street', 'rosa', { hour: 19, state: 1 }); k++) assert.ok(k < 9, 'she ends by nodding');
    assert.ok((memory.forget('clock-street'), memory.speak('clock-street', 'rosa', { hour: 19, state: 1 })));
    // What a gesture means is in something one can see; without it, it does not count as a story.
    const acts = WORDS.filter((word) => !texts(word).length), telling = acts.filter(({ say }) => say.some(({ prop }) => prop));
    const quiet = WORDS.filter((word) => !texts(word).length).length;
    console.log(`${Object.keys(PEOPLE).length} people, ${WORDS.length} words, ${lines.length} lines (mean ${Math.round(lines.reduce((sum, { length }) => sum + length, 0) / lines.length)} signs), ${quiet} without a word of which ${telling.length} tell something by an object: all checks passed`);
    console.log(`words in a sentence: ${spans.sort((a, b) => b[1] - a[1]).map(([who, mean]) => `${who} ${mean.toFixed(1)}`).join(', ')}`);
  }
} finally { await server.close(); }
