const FIRST_AFTER = 5000; // ms, and between two lines
const FADE = 250; // ms, see #loading-text

/** Mostly plausible, sometimes absurd. A pair is always told in order. */
const LINES: string[][] = [
  ['Vérification de la pression des pneus…'],
  ['Remplissage du réservoir…'],
  ['Réglage des rétroviseurs…'],
  ['Recherche d’une station de radio…'],
  ['Secouage des tapis de sol…'],
  ['Contrôle du niveau d’huile…'],
  ['Préchauffage du moteur…'],
  ['Nettoyage du pare-brise…'],
  ['Serrage des écrous de roue…'],
  ['Chargement de la roue de secours…'],
  ['Remplissage des bidons d’eau…'],
  ['Arrimage de la galerie…'],
  ['Dépliage de la carte…'],
  ['Dernier contrôle technique…', 'Ignorance du dernier contrôle technique…'],
  ['Désactivation du bon sens…'],
  ['Négociation avec les lois de la physique…'],
  ['Lecture approximative du manuel…'],
  ['Vérification de l’absence de témoins…'],
  ['Repliage de la carte, sans succès…'],
];

/** Every line once, in any order, pairs kept together. */
export function shuffled(random = Math.random): string[] {
  const groups = LINES.slice();
  for (let i = groups.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [groups[i], groups[j]] = [groups[j], groups[i]];
  }
  return groups.flat();
}

/** Tell the lines one after the other in `element`. Returns what stops them. */
export function tell(element: HTMLElement): () => void {
  let lines = shuffled(), next = 0, fading = 0;
  const show = () => {
    if (next === lines.length) [lines, next] = [shuffled(), 0];
    element.textContent = lines[next++];
    element.classList.remove('fading');
  };
  // The line written in the page only shows when this file is late: it then fades like any other.
  if (Number(getComputedStyle(element).opacity) < 0.05) show();
  else { element.classList.add('fading'); fading = window.setTimeout(show, FADE); }
  const timer = window.setInterval(() => {
    element.classList.add('fading');
    fading = window.setTimeout(show, FADE);
  }, FIRST_AFTER);
  return () => {
    clearInterval(timer);
    clearTimeout(fading);
    element.classList.remove('fading');
  };
}
