#!/usr/bin/env node
// Find and fetch Sketchfab models for Raptor Drive, licence first.
//
//   node tools/sketchfab.mjs search "abandoned truck" [--max 10000] [--license by,cc0] [--count 24]
//   node tools/sketchfab.mjs show <uid>            details + thumbnail URL
//   node tools/sketchfab.mjs get <uid> [--dir assets/sketchfab]
//
// Searching needs no account. Downloading needs a personal API token from
// https://sketchfab.com/settings/password, stored as SKETCHFAB_TOKEN=... in .env (git-ignored).
// The repository is public: only CC Attribution (by) and CC0 are accepted by default; `get` refuses
// NonCommercial / NoDerivs licences and records the credit in assets/sketchfab/CREDITS.md.
import { mkdirSync, readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.sketchfab.com/v3';
const ALLOWED = ['by', 'cc0'];

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

function token() {
  if (process.env.SKETCHFAB_TOKEN) return process.env.SKETCHFAB_TOKEN;
  const env = join(ROOT, '.env');
  if (existsSync(env)) {
    const line = readFileSync(env, 'utf8').split('\n').find(l => l.startsWith('SKETCHFAB_TOKEN='));
    if (line) return line.slice('SKETCHFAB_TOKEN='.length).trim();
  }
  throw new Error('No SKETCHFAB_TOKEN: add SKETCHFAB_TOKEN=<token> to .env (token from sketchfab.com/settings/password)');
}

async function api(path, auth = false) {
  const res = await fetch(API + path, { headers: auth ? { Authorization: `Token ${token()}` } : {} });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} on ${path}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const thumb = m => (m.thumbnails?.images || []).filter(i => i.width <= 1024).sort((a, b) => b.width - a.width)[0]?.url;

async function search(query) {
  const licences = flag('license', ALLOWED.join(',')).split(',');
  const params = new URLSearchParams({ type: 'models', q: query, downloadable: 'true',
    count: flag('count', '24'), sort_by: '-likeCount' });
  if (flag('max')) params.set('max_face_count', flag('max'));
  const results = [];
  for (const licence of licences) {
    params.set('license', licence);
    results.push(...(await api(`/search?${params}`)).results);
  }
  results.sort((a, b) => b.likeCount - a.likeCount);
  for (const m of results) {
    console.log([m.uid, m.name.slice(0, 48).padEnd(48), `${m.faceCount} faces`.padStart(13),
      m.license?.label, m.user.username, `${m.likeCount} likes`].join(' | '));
  }
  if (args.includes('--json')) console.log(JSON.stringify(results.map(m => ({ uid: m.uid, name: m.name,
    faces: m.faceCount, licence: m.license?.slug, author: m.user.username, thumbnail: thumb(m) })), null, 1));
}

async function show(uid) {
  const m = await api(`/models/${uid}`);
  console.log(JSON.stringify({ uid, name: m.name, author: m.user.displayName || m.user.username,
    profile: m.user.profileUrl, url: m.viewerUrl, licence: m.license?.label, licenceSlug: m.license?.slug,
    faces: m.faceCount, vertices: m.vertexCount, materials: m.materialCount, textures: m.textureCount,
    animated: m.animationCount > 0, thumbnail: thumb(m) }, null, 1));
}

async function get(uid) {
  const m = await api(`/models/${uid}`);
  const slug = m.license?.slug;
  if (!ALLOWED.includes(slug) && !args.includes('--force-license')) {
    throw new Error(`Licence "${m.license?.label}" refused for a public repository (allowed: ${ALLOWED.join(', ')})`);
  }
  const dl = await api(`/models/${uid}/download`, true);
  const pick = dl.glb || dl.gltf;
  if (!pick) throw new Error(`No glTF download offered for ${uid}`);
  const dir = join(ROOT, flag('dir', 'assets/sketchfab'));
  mkdirSync(dir, { recursive: true });
  const name = m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + `-${uid.slice(0, 6)}`;
  const file = join(dir, `${name}.${dl.glb ? 'glb' : 'zip'}`);
  const res = await fetch(pick.url);
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  const credits = join(dir, 'CREDITS.md');
  if (!existsSync(credits)) writeFileSync(credits, '# Sketchfab models\n\nEach model below is used under its licence; the credit is mandatory.\n\n');
  appendFileSync(credits, `- **${m.name}** by [${m.user.displayName || m.user.username}](${m.user.profileUrl}), ` +
    `[${m.license.label}](${m.license.url || 'https://creativecommons.org/licenses/'}) — ${m.viewerUrl} ` +
    `(file \`${file.slice(ROOT.length + 1)}\`, ${m.faceCount} faces, fetched ${new Date().toISOString().slice(0, 10)})\n`);
  console.log(`saved ${file} (${(pick.size / 1e6).toFixed(1)} MB), credit added to ${credits.slice(ROOT.length + 1)}`);
}

const [command, value] = args;
const run = { search, show, get }[command];
if (!run || !value) {
  console.log('usage: node tools/sketchfab.mjs search "<words>" [--max N] [--license by,cc0] | show <uid> | get <uid>');
  process.exit(1);
}
run(value).catch(e => { console.error(e.message); process.exit(1); });
