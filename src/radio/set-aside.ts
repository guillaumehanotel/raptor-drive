import { RADIO_URL } from './player';

/**
 * The stations kept out of the game: one empty file per station in a folder of the Pi, written by nginx itself.
 * The Pi then leaves them out of stations.json, the only list the game reads.
 */
const FOLDER = `${RADIO_URL}set-aside/`;

export async function loadSetAside(patience: number): Promise<Set<string>> {
  const response = await fetch(FOLDER, { cache: 'no-store', signal: AbortSignal.timeout(patience) });
  if (!response.ok) throw new Error(`set-aside: ${response.status}`);
  const files: { name: string }[] = await response.json();
  return new Set(files.map(({ name }) => name));
}

export async function saveSetAside(station: string, aside: boolean): Promise<void> {
  const response = await fetch(FOLDER + encodeURIComponent(station), { method: aside ? 'PUT' : 'DELETE', signal: AbortSignal.timeout(8000) });
  // Already put back from another device: that is what was asked.
  if (!response.ok && (aside || response.status !== 404)) throw new Error(`set-aside: ${response.status}`);
}
