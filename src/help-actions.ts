/** What the drawing of the vehicle shows. */
export type Motion = 'forward' | 'back' | 'left' | 'right' | 'slide' | 'boost' | 'upright';

/** A key, a mouse button or a gamepad button, as drawn and as the browser names it. */
export interface Cap {
  text: string;
  codes: string[];
  /** The other way to do the same thing, less visible. */
  second?: boolean;
}

export interface Action {
  label: string;
  gesture: string;
  /** When it is not the same on a gamepad. */
  padGesture?: string;
  keys: Cap[];
  /** Missing: not on a gamepad. */
  pad?: Cap[];
  motion?: Motion;
  /** All the keys at once, rather than any of them. */
  together?: boolean;
  /** ms the key has to be down. */
  after?: number;
  /** Only with stations to listen to. */
  radio?: boolean;
}

export interface Lesson { id: string; actions: Action[]; advanced?: Action[] }

const cap = (text: string, ...codes: string[]): Cap => ({ text, codes });
const second = (text: string, ...codes: string[]): Cap => ({ text, codes, second: true });

const [HOLD, PRESS, TURN] = ['Maintenir', 'Appuyer', 'Tourner'];

/** Everything the player can do. The rows and the lit keys of the drawings come from here. */
export const LESSONS: Lesson[] = [
  {
    id: 'drive',
    actions: [
      { label: 'Accélérer', gesture: HOLD, motion: 'forward', keys: [cap('↑', 'ArrowUp'), second('Z', 'KeyW')], pad: [cap('RT', 'RT')] },
      { label: 'Freiner, puis reculer', gesture: HOLD, motion: 'back', keys: [cap('↓', 'ArrowDown'), second('S', 'KeyS')], pad: [cap('LT', 'LT')] },
      { label: 'Tourner à gauche', gesture: HOLD, motion: 'left', keys: [cap('←', 'ArrowLeft'), second('Q', 'KeyA')], pad: [cap('Stick gauche ←', 'StickLeft')] },
      { label: 'Tourner à droite', gesture: HOLD, motion: 'right', keys: [cap('→', 'ArrowRight'), second('D', 'KeyD')], pad: [cap('Stick gauche →', 'StickRight')] },
      { label: 'Frein à main', gesture: HOLD, motion: 'slide', keys: [cap('Espace', 'Space')], pad: [cap('A', 'A', 'RB')] },
      { label: 'Accélérer davantage', gesture: HOLD, motion: 'boost', keys: [cap('Maj', 'ShiftLeft', 'AltLeft')], pad: [cap('X', 'X')] },
      { label: 'Remettre le véhicule sur ses roues', gesture: PRESS, motion: 'upright', keys: [cap('R', 'KeyR')], pad: [cap('Y', 'Y')] },
    ],
  },
  {
    id: 'camera',
    actions: [
      { label: 'Changer de vue', gesture: PRESS, keys: [cap('V', 'KeyV')], pad: [cap('B', 'B')] },
      { label: 'Regarder devant soi', gesture: PRESS, keys: [cap('C', 'KeyC')], pad: [cap('Clic stick droit', 'RightStickClick')] },
      { label: 'Rapprocher ou éloigner la caméra', gesture: TURN, padGesture: HOLD, keys: [cap('Molette', 'Wheel')], pad: [cap('Croix ↑', 'Up'), cap('↓', 'Down')] },
      { label: 'Regarder autour du véhicule', gesture: HOLD, keys: [cap('Clic molette', 'MiddleClick')], pad: [cap('Stick droit', 'RightStick')] },
      { label: 'Afficher la carte', gesture: PRESS, keys: [cap('M', 'Semicolon', 'KeyM')], pad: [cap('Clic stick gauche', 'LeftStickClick')] },
    ],
    advanced: [
      { label: 'Incliner le véhicule en l’air', gesture: HOLD, keys: [cap('↑', 'ArrowUp'), cap('↓', 'ArrowDown')], pad: [cap('RT', 'RT'), cap('LT', 'LT')] },
      { label: 'Déplacer la caméra', gesture: HOLD, together: true, keys: [cap('Maj', 'ShiftLeft', 'ShiftRight'), cap('Clic molette', 'MiddleClick')] },
    ],
  },
  {
    id: 'others',
    actions: [
      { label: 'Klaxonner', gesture: PRESS, keys: [cap('G', 'KeyG')], pad: [cap('Croix →', 'Right')] },
      { label: 'Changer de radio', gesture: PRESS, radio: true, keys: [cap('E', 'KeyE')], pad: [cap('LB', 'LB')] },
      { label: 'Choisir une radio', gesture: HOLD, radio: true, after: 250, keys: [cap('E', 'KeyE')], pad: [cap('LB', 'LB')] },
      { label: 'Changer de désert', gesture: PRESS, keys: [cap('N', 'KeyN')], pad: [cap('Affichage', 'View')] },
      { label: 'Revenir à l’accueil', gesture: PRESS, keys: [cap('Échap', 'Escape')], pad: [cap('☰', 'Menu')] },
    ],
    advanced: [{ label: 'Afficher les images par seconde', gesture: PRESS, keys: [cap('F', 'KeyF')] }],
  },
];
