/** How each lab of labs.html opens: nothing of a lab is fetched before it is chosen. Their names are in `list.ts`. */
export const LOADS: Record<string, () => Promise<{ open(): Promise<void> | void }>> = {
  'first-delivery': () => import('./pilot'),
  'restoration-lab': () => import('./restoration'),
  'city-lab': () => import('./city'),
  'architecture-lab': () => import('./architecture'),
  'world-lab': () => import('./world'),
  'adventure-lab': () => import('./adventure'),
  'driving-lab': () => import('./driving'),
  'garage-lab': () => import('./garage'),
  'folk-lab': () => import('./folk'),
  'clay-lab': () => import('./clay'),
  'cliff-lab': () => import('./cliff'),
  'harbour-lab': () => import('./harbour'),
  'materials-lab': () => import('./materials'),
  'atlas-lab': () => import('./atlas'),
  'gallery-lab': () => import('./gallery'),
  'canton-lab': () => import('./canton'),
};
