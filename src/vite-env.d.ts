/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the radio files (stations.json and source/), ending with a slash. */
  readonly VITE_RADIO_URL?: string;
}
