import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import type { Step } from './loading-screen';

/** Let the browser draw the bar. A hidden tab has nothing to draw, and slows its timers down. */
export const breathe = () => document.hidden ? undefined : new Promise<void>((resolve) => { setTimeout(resolve); });

const downloads = new Map<string, Promise<ArrayBuffer>>();

/** Start downloading a file of public/models now; `loadModel` picks it up later. */
export function prefetch(file: string, step: Step): void {
  step.expect(MODELS[file].bytes); // known when the game is built, so that the total is exact from the start
  const job = download(file, step);
  job.catch(() => {}); // reported by loadModel
  downloads.set(file, job);
}

const STORE = 'raptor-drive:models';
const address = (file: string) => `${import.meta.env.BASE_URL}models/${file}`;
const keyOf = (file: string) => new URL(`${address(file)}?v=${MODELS[file].hash}`, location.href).href;
// Private windows and plain http may have no storage: the game then downloads as usual.
const store: Promise<Cache | null> = 'caches' in globalThis ? caches.open(STORE).catch(() => null) : Promise.resolve(null);

/** The copy kept by the browser if its fingerprint is right, otherwise the network. */
async function download(file: string, step?: Step): Promise<ArrayBuffer> {
  const copy = await store.then((cache) => cache?.match(keyOf(file))).then((response) => response?.arrayBuffer()).catch(() => undefined);
  if (copy?.byteLength === MODELS[file].bytes) {
    step?.add(copy.byteLength, true);
    return copy;
  }
  let seen = 0;
  const bytes = await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(address(file), ({ loaded }) => {
    step?.add(loaded - seen);
    seen = loaded;
  }) as ArrayBuffer;
  // Right after a release the server may still send the previous file: never keep it under the new name.
  void keep(file, bytes.slice(0)).catch(() => {}); // disk full
  return bytes;
}

async function keep(file: string, bytes: ArrayBuffer): Promise<void> {
  const cache = await store;
  if (!cache) return;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (hash.startsWith(MODELS[file].hash)) await cache.put(keyOf(file), new Response(bytes));
}

/** Drop the copies of models that have changed since. */
export async function tidyModels(): Promise<void> {
  const cache = await store;
  if (!cache) return;
  const current = new Set(Object.keys(MODELS).map(keyOf));
  for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
}

/** Have the browser keep a file for later, out of memory: nothing is read from it now. */
export async function stock(file: string): Promise<void> {
  if (downloads.has(file) || await (await store)?.match(keyOf(file))) return;
  const job = download(file);
  downloads.set(file, job); // whoever wants it meanwhile joins in
  try {
    await job;
  } finally {
    if (downloads.get(file) === job) downloads.delete(file);
  }
}

export function fetchModel(file: string): Promise<ArrayBuffer> {
  const job = downloads.get(file) ?? download(file);
  downloads.delete(file); // the bytes are only needed once
  return job;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const parseModel = (bytes: ArrayBuffer): Promise<GLTF> => loader.parseAsync(bytes, '');
export const loadModel = async (file: string): Promise<GLTF> => parseModel(await fetchModel(file));
