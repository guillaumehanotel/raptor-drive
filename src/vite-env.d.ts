/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the radio files (stations.json and source/), ending with a slash. */
  readonly VITE_RADIO_URL?: string;
}

/** Size and fingerprint of each file of public/models, by path (vite.config). */
declare const MODELS: Record<string, { bytes: number; hash: string }>;

/** Commit the game was built from (vite.config), `dev` with the development server. */
declare const VERSION: string;
