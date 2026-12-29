import { type CityPlan, type WorldSpec, parseCity, parseWorld, writeWorld } from '../../world';

/**
 * Where the sheets of the world are kept. The repository holds the truth (public/world/*.json). What is changed in the
 * workshop is first a working copy, kept by the browser, so that a visit in 3D shows it at once; « Enregistrer » writes it
 * back into the repository when the page comes from a development server, and offers the file otherwise.
 */
export interface Listed { id: string; name: string; note: string }
const key = (id: string): string => `jpl-world-${id}`;
const fresh = async (name: string): Promise<string> => {
  // A development server that does not know the sheets answers with its own page: only JSON counts.
  if (import.meta.env.DEV) { const answer = await fetch(`/__world/${name}`).catch(() => null); if (answer?.ok && answer.headers.get('content-type')?.includes('json')) return answer.text(); }
  const answer = await fetch(`world/${name}.json`, { cache: 'no-cache' });
  if (!answer.ok) throw new Error(`Carte introuvable : ${name}`);
  return answer.text();
};

export async function listed(): Promise<{ canon: string; worlds: Listed[] }> { return JSON.parse(await fresh('index')); }

/** The plan of a town, as the repository has it. */
export const town = async (id: string): Promise<CityPlan> => parseCity(await fresh(`cities/${id}`));

/** The sheet as the repository has it. */
export const kept = async (id: string): Promise<WorldSpec> => parseWorld(await fresh(id));

/** The working copy if there is one, the sheet of the repository otherwise. */
export async function load(id: string): Promise<{ spec: WorldSpec; working: boolean }> {
  const copy = localStorage.getItem(key(id));
  if (copy) try { return { spec: parseWorld(copy), working: true }; } catch { localStorage.removeItem(key(id)); }
  return { spec: await kept(id), working: false };
}

export function keepWorking(spec: WorldSpec): void { try { localStorage.setItem(key(spec.id), JSON.stringify(spec)); } catch { /* full: the sheet stays in the page */ } }
export function dropWorking(id: string): void { localStorage.removeItem(key(id)); }

/** Into the repository. False when the page cannot write there: the file is then offered. */
export async function save(spec: WorldSpec): Promise<boolean> {
  const stamped = { ...spec, edited: new Date().toISOString().slice(0, 16).replace('T', ' ') } as WorldSpec, text = writeWorld(stamped);
  if (import.meta.env.DEV) { const answer = await fetch(`/__world/${spec.id}`, { method: 'POST', body: text }); if (answer.status === 204) { dropWorking(spec.id); return true; } }
  offer(`${spec.id}.json`, text);
  return false;
}

export function offer(name: string, text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

/** A file chosen by hand. */
export function pick(): Promise<string | null> {
  return new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.addEventListener('change', async () => done(input.files?.[0] ? await input.files[0].text() : null));
    input.addEventListener('cancel', () => done(null));
    input.click();
  });
}
