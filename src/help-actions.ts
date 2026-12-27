import { TOUCH_ICONS } from './touch';

/** What the drawing of the vehicle shows. */
export type Motion = 'forward' | 'back' | 'left' | 'right' | 'slide' | 'boost' | 'upright';

/** A key, a mouse button or a gamepad button, as drawn and as the browser names it. */
export interface Cap {
  text: string;
  codes: string[];
  /** The other way to do the same thing, less visible. */
  second?: boolean;
  /** Drawn instead of the text. */
  icon?: string;
  /** Written on the small keys of the road, when the text is too long for them. */
  short?: string;
}

/** The actions that the road also suggests (src/control-hints.ts). */
export type ActionId = 'boost' | 'handbrake' | 'reset' | 'exit' | 'eject' | 'fire' | 'jump' | 'glide' | 'ball' | 'bounce' | 'root' | 'enter' | 'whistle' | 'view' | 'map' | 'station' | 'pick';

export interface Action {
  id?: ActionId;
  label: string;
  /** On the road, where there is only room for two or three words. */
  short?: string;
  gesture: string;
  /** When it is not the same on a gamepad. */
  padGesture?: string;
  keys: Cap[];
  /** Missing: not on a gamepad. */
  pad?: Cap[];
  /** Missing: not on a touch screen. */
  touch?: Cap[];
  touchGesture?: string;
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

/** A control on the screen, as drawn on the tablet of the help. */
const icon = (name: keyof typeof TOUCH_ICONS): Cap => ({ text: '', codes: [`touch-${name}`], icon: TOUCH_ICONS[name] });

const [HOLD, PRESS, TURN] = ['Maintenir', 'Appuyer', 'Tourner'];
const [TOUCH, SLIDE] = ['Toucher', 'Glisser le pouce, ou incliner'];

/** Everything the player can do. The rows and the lit keys of the drawings come from here. */
export const LESSONS: Lesson[] = [
  {
    id: 'drive',
    actions: [
      { label: 'Accélérer', gesture: HOLD, motion: 'forward', keys: [cap('↑', 'ArrowUp'), second('Z', 'KeyW')], pad: [cap('RT', 'RT')], touch: [icon('throttle')] },
      { label: 'Freiner, puis reculer', gesture: HOLD, motion: 'back', keys: [cap('↓', 'ArrowDown'), second('S', 'KeyS')], pad: [cap('LT', 'LT')], touch: [icon('reverse')] },
      { label: 'Tourner à gauche', gesture: HOLD, motion: 'left', keys: [cap('←', 'ArrowLeft'), second('Q', 'KeyA')], pad: [cap('Stick gauche ←', 'StickLeft')], touch: [cap('←', 'touch-stick')], touchGesture: SLIDE },
      { label: 'Tourner à droite', gesture: HOLD, motion: 'right', keys: [cap('→', 'ArrowRight'), second('D', 'KeyD')], pad: [cap('Stick gauche →', 'StickRight')], touch: [cap('→', 'touch-stick')], touchGesture: SLIDE },
      { id: 'handbrake', label: 'Frein à main', gesture: HOLD, motion: 'slide', keys: [cap('Espace', 'Space')], pad: [cap('A', 'A', 'RB')], touch: [icon('handbrake')] },
      { id: 'boost', label: 'Boost', gesture: HOLD, motion: 'boost', keys: [cap('Maj', 'ShiftLeft', 'AltLeft')], pad: [cap('X', 'X')], touch: [icon('boost')], touchGesture: 'Maintenir, ou y glisser depuis l’accélérateur' },
      { id: 'reset', label: 'Remettre le véhicule sur ses roues', short: 'Redresser', gesture: PRESS, motion: 'upright', keys: [cap('R', 'KeyR')], pad: [cap('Y', 'Y')], touch: [icon('pause')], touchGesture: 'Toucher, puis Replacer le véhicule' },
      { id: 'exit', label: 'Descendre du véhicule', short: 'Descendre', gesture: 'Appuyer, à l’arrêt', padGesture: 'Maintenir, à l’arrêt', touchGesture: 'Toucher, à l’arrêt', keys: [cap('X', 'KeyX')], pad: [cap('Y', 'Y')], touch: [icon('door')] },
      { id: 'eject', label: 'S’éjecter', gesture: 'Maintenir, en roulant', keys: [cap('X', 'KeyX')], pad: [cap('Y', 'Y')], touch: [icon('door')] },
    ],
  },
  {
    id: 'foot',
    actions: [
      { label: 'Marcher', gesture: HOLD, padGesture: 'Pencher', touchGesture: 'Glisser le pouce', keys: [cap('↑', 'ArrowUp'), cap('←', 'ArrowLeft'), cap('↓', 'ArrowDown'), cap('→', 'ArrowRight')], pad: [cap('Stick gauche', 'StickLeft', 'StickRight')], touch: [cap('Rond', 'touch-stick')] },
      { label: 'Courir', gesture: HOLD, touchGesture: 'Pousser le pouce hors du rond', keys: [cap('Maj', 'ShiftLeft')], pad: [cap('X', 'X')], touch: [cap('Rond', 'touch-stick')] },
      { id: 'fire', label: 'Tirer', gesture: 'Appuyer, maintenir pour enchaîner', touchGesture: 'Toucher, maintenir pour enchaîner', keys: [cap('Clic gauche', 'LeftClick'), second('J', 'KeyJ')], pad: [cap('RT', 'RT')], touch: [icon('fire')] },
      { id: 'jump', label: 'Sauter', gesture: PRESS, touchGesture: TOUCH, keys: [cap('Espace', 'Space')], pad: [cap('A', 'A')], touch: [icon('jump')] },
      { id: 'glide', label: 'Déployer ou replier le poncho', short: 'Déployer le poncho', gesture: 'Appuyer, en l’air', touchGesture: 'Toucher, en l’air', keys: [cap('Espace', 'Space')], pad: [cap('A', 'A')], touch: [icon('jump')] },
      { id: 'ball', label: 'Se mettre en boule', gesture: 'Appuyer, en marchant', touchGesture: 'Toucher, en marchant', keys: [cap('Ctrl', 'ControlLeft'), second('A', 'KeyQ')], pad: [cap('B', 'B')], touch: [icon('ability')] },
      { id: 'bounce', label: 'Rebondir à l’impact', gesture: 'Appuyer juste avant', touchGesture: 'Toucher juste avant', keys: [cap('Ctrl', 'ControlLeft'), second('A', 'KeyQ')], pad: [cap('B', 'B')], touch: [icon('ability')] },
      { id: 'root', label: 'Prendre racine', gesture: 'Appuyer, à l’arrêt', touchGesture: 'Toucher, à l’arrêt', keys: [cap('Ctrl', 'ControlLeft'), second('A', 'KeyQ')], pad: [cap('B', 'B')], touch: [icon('ability')] },
      { id: 'enter', label: 'Monter dans le véhicule', gesture: 'Appuyer, à côté', touchGesture: 'Toucher, à côté', keys: [cap('X', 'KeyX')], pad: [cap('Y', 'Y')], touch: [icon('door')] },
      { id: 'whistle', label: 'Siffler le véhicule', gesture: PRESS, touchGesture: TOUCH, keys: [cap('G', 'KeyG')], pad: [cap('Croix →', 'Right')], touch: [icon('horn')] },
    ],
    advanced: [
      { label: 'Marcher lentement', gesture: HOLD, padGesture: 'Pencher un peu', touchGesture: 'Glisser un peu', keys: [cap('Alt', 'AltLeft')], pad: [cap('Stick gauche', 'StickLeft', 'StickRight')], touch: [cap('Rond', 'touch-stick')] },
      { label: 'Revenir en terrain sûr', gesture: PRESS, touchGesture: 'Toucher, puis Replacer Pete', keys: [cap('R', 'KeyR')], touch: [icon('pause')] },
    ],
  },
  {
    id: 'camera',
    actions: [
      { id: 'view', label: 'Changer de vue', gesture: PRESS, keys: [cap('V', 'KeyV')], pad: [cap('B', 'B')], touch: [icon('pause')], touchGesture: 'Toucher, puis Changer de vue' },
      { label: 'Regarder devant soi', gesture: PRESS, keys: [cap('C', 'KeyC')], pad: [cap('Clic stick droit', 'RightStickClick')] },
      { label: 'Rapprocher ou éloigner la caméra', gesture: TURN, padGesture: HOLD, keys: [cap('Molette', 'Wheel')], pad: [cap('Croix ↑', 'Up'), cap('↓', 'Down')], touch: [cap('Deux doigts', 'touch-scene')], touchGesture: 'Pincer ou écarter' },
      { label: 'Regarder autour du véhicule', gesture: HOLD, keys: [cap('Clic molette', 'MiddleClick')], pad: [cap('Stick droit', 'RightStick')], touch: [cap('Un doigt', 'touch-scene')], touchGesture: 'Glisser sur le paysage' },
      { id: 'map', label: 'Afficher la carte', short: 'Carte', gesture: PRESS, keys: [cap('M', 'Semicolon', 'KeyM')], pad: [{ ...cap('Clic stick gauche', 'LeftStickClick'), short: 'LS' }], touch: [cap('Mini-carte', 'touch-map')], touchGesture: TOUCH },
    ],
    advanced: [
      { label: 'Incliner le véhicule en l’air', gesture: HOLD, keys: [cap('↑', 'ArrowUp'), cap('↓', 'ArrowDown')], pad: [cap('RT', 'RT'), cap('LT', 'LT')], touch: [icon('throttle'), icon('reverse')] },
      { label: 'Déplacer la caméra', gesture: HOLD, together: true, keys: [cap('Maj', 'ShiftLeft', 'ShiftRight'), cap('Clic molette', 'MiddleClick')] },
    ],
  },
  {
    id: 'others',
    actions: [
      { label: 'Klaxonner', gesture: PRESS, keys: [cap('G', 'KeyG')], pad: [cap('Croix →', 'Right')], touch: [icon('horn')], touchGesture: TOUCH },
      { id: 'station', label: 'Changer de radio', short: 'Radio', gesture: PRESS, radio: true, keys: [cap('E', 'KeyE')], pad: [cap('LB', 'LB')] },
      { id: 'pick', label: 'Choisir une radio', short: 'Choisir la radio', gesture: HOLD, radio: true, after: 250, keys: [cap('E', 'KeyE')], pad: [cap('LB', 'LB')], touch: [icon('radio')], touchGesture: TOUCH },
      { label: 'Changer de désert', gesture: PRESS, keys: [cap('N', 'KeyN')], pad: [cap('Affichage', 'View')] },
      { label: 'Mettre en pause', gesture: PRESS, keys: [cap('Échap', 'Escape')], pad: [cap('☰', 'Menu')], touch: [icon('pause')], touchGesture: TOUCH },
      { label: 'Prendre une photo', gesture: PRESS, padGesture: 'Appuyer, puis Mode photo', keys: [cap('P', 'KeyP')], pad: [cap('☰', 'Menu')], touch: [icon('pause')], touchGesture: 'Toucher, puis Mode photo' },
      { label: 'Couper ou remettre le son', gesture: PRESS, padGesture: 'Appuyer, puis Couper le son', keys: [cap('B', 'KeyB')], pad: [cap('☰', 'Menu')], touch: [icon('pause')], touchGesture: 'Toucher, puis Couper le son' },
    ],
    advanced: [{ label: 'Afficher les images par seconde', gesture: PRESS, keys: [cap('F', 'KeyF')] }],
  },
];

const NAMED = new Map(LESSONS.flatMap(({ actions, advanced = [] }) => [...actions, ...advanced]).map((action) => [action.id, action]));
export const actionOf = (id: ActionId): Action => NAMED.get(id)!;
