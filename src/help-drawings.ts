import { svg } from './svg';
import { TOUCH_ICONS } from './touch';

/** A drawn key or button, and the codes that light it up. */
export interface Drawn { element: SVGElement; codes: string[] }

type Key = [text: string, code: string, width?: number];
const UNIT = 50;
const GAP = 5;
/** Labels as printed on a French keyboard, codes by position. */
const ROWS: Key[][] = [
  [['Échap', 'Escape', 1.5]],
  [['²', 'Backquote'], ['1', 'Digit1'], ['2', 'Digit2'], ['3', 'Digit3'], ['4', 'Digit4'], ['5', 'Digit5'], ['6', 'Digit6'], ['7', 'Digit7'], ['8', 'Digit8'], ['9', 'Digit9'], ['0', 'Digit0'], [')', 'Minus'], ['=', 'Equal'], ['', 'Backspace', 2]],
  [['', 'Tab', 1.5], ['A', 'KeyQ'], ['Z', 'KeyW'], ['E', 'KeyE'], ['R', 'KeyR'], ['T', 'KeyT'], ['Y', 'KeyY'], ['U', 'KeyU'], ['I', 'KeyI'], ['O', 'KeyO'], ['P', 'KeyP'], ['^', 'BracketLeft'], ['$', 'BracketRight'], ['', '', 1.5]],
  [['', 'CapsLock', 1.75], ['Q', 'KeyA'], ['S', 'KeyS'], ['D', 'KeyD'], ['F', 'KeyF'], ['G', 'KeyG'], ['H', 'KeyH'], ['J', 'KeyJ'], ['K', 'KeyK'], ['L', 'KeyL'], ['M', 'Semicolon KeyM'], ['ù', 'Quote'], ['*', 'Backslash'], ['', 'Enter', 1.25]],
  [['Maj', 'ShiftLeft', 1.25], ['<', 'IntlBackslash'], ['W', 'KeyZ'], ['X', 'KeyX'], ['C', 'KeyC'], ['V', 'KeyV'], ['B', 'KeyB'], ['N', 'KeyN'], [',', ''], [';', 'Comma'], [':', 'Period'], ['!', 'Slash'], ['Maj', 'ShiftRight', 2.75]],
  [['Ctrl', 'ControlLeft', 1.25], ['', 'MetaLeft', 1.25], ['Alt', 'AltLeft', 1.25], ['Espace', 'Space', 6.25], ['', 'AltRight', 1.25], ['', 'MetaRight', 1.25], ['', 'ContextMenu', 1.25], ['Ctrl', 'ControlRight', 1.25]],
];
const ARROWS: [string, number, number][] = [['ArrowUp', 16.4, 4], ['ArrowLeft', 15.4, 5], ['ArrowDown', 16.4, 5], ['ArrowRight', 17.4, 5]];
const ARROW = 'M0 -11L11 2H4V11H-4V2H-11Z';
const TURNED: Record<string, number> = { ArrowUp: 0, ArrowRight: 90, ArrowDown: 180, ArrowLeft: 270, '↑': 0, '→': 90, '↓': 180, '←': 270 };

const picture = (width: number, height: number, name: string) => svg('svg', { viewBox: `0 0 ${width} ${height}`, class: name, 'aria-hidden': 'true' });

/** What is written on a key. The arrows are drawn: the typeface has none, and the ones of the system are too thin. */
export function engrave(key: HTMLElement, text = key.textContent ?? ''): void {
  key.replaceChildren(...text.split(/([↑→↓←])/).filter(Boolean).map((part) => {
    if (!(part in TURNED)) return part;
    const arrow = svg('svg', { viewBox: '-13 -13 26 26', class: 'glyph', role: 'img', 'aria-label': part });
    svg('path', { d: ARROW, transform: `rotate(${TURNED[part]})` }, arrow);
    return arrow;
  }));
}

export function drawKeyboard(): { root: SVGElement; keys: Drawn[] } {
  const root = picture(18.4 * UNIT, 6 * UNIT + 12, 'keyboard');
  const keys: Drawn[] = [];
  const key = (code: string, x: number, y: number, width: number) => {
    const element = svg('g', { class: 'key', transform: `translate(${x * UNIT} ${y * UNIT + (y ? 12 : 0)})` }, root);
    svg('rect', { x: 0, y: 3, width: width * UNIT - GAP, height: UNIT - GAP, rx: 6, class: 'edge' }, element);
    svg('rect', { x: 0, y: 0, width: width * UNIT - GAP, height: UNIT - GAP, rx: 6, class: 'top' }, element);
    keys.push({ element, codes: code.split(' ').filter(Boolean) });
    return element;
  };
  ROWS.forEach((row, y) => {
    let x = 0;
    for (const [text, code, width = 1] of row) {
      const element = key(code, x, y, width);
      svg('text', { x: (width * UNIT - GAP) / 2, y: 30, class: text.length > 1 ? 'word' : '' }, element).textContent = text;
      x += width;
    }
  });
  for (const [code, x, y] of ARROWS) {
    const middle = (UNIT - GAP) / 2;
    svg('path', { d: ARROW, class: 'arrow', transform: `translate(${middle} ${middle}) rotate(${TURNED[code]})` }, key(code, x, y, 1));
  }
  return { root, keys };
}

export function drawMouse(): { root: SVGElement; keys: Drawn[] } {
  const root = picture(220, 260, 'mouse');
  svg('path', { d: 'M110 12C162 12 184 46 184 92V168C184 218 152 248 110 248S36 218 36 168V92C36 46 58 12 110 12Z', class: 'case' }, root);
  const left = svg('g', { class: 'key' }, root);
  svg('path', { d: 'M107 109H39V92C39 49 59 17 107 15Z', class: 'top' }, left);
  svg('path', { d: 'M36 112H184M110 12V34M110 92V112', class: 'line' }, root);
  const wheel = svg('g', { class: 'key' }, root);
  svg('rect', { x: 97, y: 34, width: 26, height: 58, rx: 13, class: 'top' }, wheel);
  svg('path', { d: 'M103 52H117M103 63H117M103 74H117', class: 'line' }, wheel);
  const turn = svg('g', { class: 'key hint' }, root);
  svg('path', { d: 'M140 56L148 44L156 56M140 70L148 82L156 70', class: 'line' }, turn);
  return { root, keys: [{ element: left, codes: ['LeftClick'] }, { element: wheel, codes: ['Wheel', 'MiddleClick'] }, { element: turn, codes: ['Wheel'] }] };
}

export function drawPad(): { root: SVGElement; keys: Drawn[] } {
  const root = picture(560, 380, 'pad-drawing');
  const keys: Drawn[] = [];
  const part = (codes: string) => {
    const element = svg('g', { class: 'key' }, root);
    keys.push({ element, codes: codes.split(' ') });
    return element;
  };
  const label = (parent: Element, x: number, y: number, text: string) => { svg('text', { x, y: y + 7, class: text.length > 1 ? 'word' : '' }, parent).textContent = text; };
  const block = (codes: string, x: number, y: number, width: number, height: number, text: string) => {
    const element = part(codes);
    svg('rect', { x, y, width, height, rx: 9, class: 'top' }, element);
    label(element, x + width / 2, y + height / 2, text);
  };
  block('LT', 92, 4, 96, 40, 'LT');
  block('RT', 372, 4, 96, 40, 'RT');
  block('LB', 82, 50, 116, 30, 'LB');
  block('RB', 362, 50, 116, 30, 'RB');
  svg('path', { d: 'M150 88H410C462 88 488 112 504 164L534 286C546 338 522 370 488 370C454 370 438 336 414 300Q404 286 386 286H174Q156 286 146 300C122 336 106 370 72 370C38 370 14 338 26 286L56 164C72 112 98 88 150 88Z', class: 'case' }, root);
  const round = (codes: string, x: number, y: number, r: number, text = '') => {
    const element = part(codes);
    svg('circle', { cx: x, cy: y, r, class: 'top' }, element);
    if (text) label(element, x, y, text);
    return element;
  };
  const stick = (x: number, y: number, codes: string, click: string) => { round(codes, x, y, 38); round(`${codes} ${click}`, x, y, 23); };
  stick(142, 162, 'LeftStick StickLeft StickRight', 'LeftStickClick');
  stick(346, 240, 'RightStick', 'RightStickClick');
  for (const [code, x, y] of [['Up', 0, -28], ['Right', 28, 0], ['Down', 0, 28], ['Left', -28, 0]] as const) {
    svg('rect', { x: 214 + x - 14, y: 240 + y - 14, width: 28, height: 28, rx: 5, class: 'top' }, part(code));
  }
  round('Y', 418, 126, 19, 'Y');
  round('X', 382, 162, 19, 'X');
  round('B', 454, 162, 19, 'B');
  round('A', 418, 198, 19, 'A');
  round('View', 246, 162, 14);
  round('Menu', 314, 162, 14);
  return { root, keys };
}

/** The screen while driving, as laid out by the style sheet. */
/** `afoot`: what Pete has under the right thumb, instead of the pedals. */
export function drawTablet(afoot = false): { root: SVGElement; keys: Drawn[] } {
  const root = picture(640, 430, 'tablet');
  const keys: Drawn[] = [];
  svg('rect', { x: 2, y: 2, width: 636, height: 426, rx: 30, class: 'case' }, root);
  const part = (code: string, shape: 'rect' | 'circle', place: Record<string, number>, icon = '', x = 0, y = 0, size = 0) => {
    const element = svg('g', { class: 'key' }, root);
    svg(shape, { ...place, class: 'top' }, element);
    if (icon) svg('g', { class: 'line', transform: `translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})` }, element).innerHTML = icon.replace(/^[^]*?<svg[^>]*>|<\/svg>\s*$/g, '');
    keys.push({ element, codes: [code] });
    return element;
  };
  const block = (name: keyof typeof TOUCH_ICONS, x: number, y: number, width: number, height: number) =>
    part(`touch-${name}`, 'rect', { x, y, width, height, rx: 6 }, TOUCH_ICONS[name], x + width / 2, y + height / 2, Math.min(width, height) * 0.62);
  part('touch-scene', 'rect', { x: 210, y: 90, width: 210, height: 220, rx: 14 });
  const ring = (name: keyof typeof TOUCH_ICONS, cx: number, cy: number, r: number) => part(`touch-${name}`, 'circle', { cx, cy, r }, TOUCH_ICONS[name], cx, cy, r * 1.2);
  block('pause', 400, 34, 38, 38);
  block('radio', 446, 34, 38, 38);
  ring('horn', 52, 212, 20);
  part('touch-map', 'circle', { cx: 556, cy: 80, r: 50 });
  const stick = part('touch-stick', 'circle', { cx: 92, cy: 306, r: 62 });
  svg('circle', { cx: 92, cy: 306, r: 26, class: 'line' }, stick);
  for (const [x, turn] of [[46, 270], [138, 90]]) svg('path', { d: ARROW, class: 'arrow', transform: `translate(${x} 306) rotate(${turn})` }, stick);
  ring('door', 104, 212, 20);
  if (afoot) {
    ring('ability', 398, 350, 27);
    ring('jump', 466, 338, 31);
    ring('fire', 554, 326, 43);
    return { root, keys };
  }
  ring('handbrake', 494, 228, 28);
  ring('boost', 570, 200, 28);
  block('reverse', 464, 268, 60, 100);
  block('throttle', 540, 240, 60, 128);
  return { root, keys };
}

/** Seen from above, nose up. The style sheet moves it, by the classes set on it. */
export function drawCar(): SVGElement {
  const root = picture(260, 230, 'car');
  svg('path', { d: 'M130 6L146 26H137V40H123V26H114Z', class: 'go forward' }, root);
  svg('path', { d: 'M130 226L114 206H123V194H137V206H146Z', class: 'go back' }, root);
  svg('path', { d: 'M84 58Q46 62 40 100M29 88L39 103L53 92', class: 'way left' }, root);
  svg('path', { d: 'M176 58Q214 62 220 100M207 92L221 103L231 88', class: 'way right' }, root);
  svg('path', { d: 'M96 168Q84 196 58 214M164 168Q152 200 126 218', class: 'skid' }, root);
  const car = svg('g', { class: 'whole' }, root);
  svg('path', { d: 'M112 182L118 210L124 182ZM136 182L142 210L148 182Z', class: 'flame' }, car);
  for (const [x, y, name] of [[98, 80, 'wheel front'], [162, 80, 'wheel front'], [98, 152, 'wheel'], [162, 152, 'wheel']] as const) {
    svg('rect', { x: -7, y: -15, width: 14, height: 30, rx: 4, class: name }, svg('g', { transform: `translate(${x} ${y})` }, car));
  }
  svg('path', { d: 'M106 62Q108 48 130 48T154 62L158 176Q158 184 150 184H110Q102 184 102 176Z', class: 'body' }, car);
  svg('path', { d: 'M110 94Q130 86 150 94L146 110H114ZM114 146H146L149 158H111ZM110 100L112 142V148L109 154ZM150 100L148 142V148L151 154Z', class: 'glass' }, car);
  svg('path', { d: 'M104 178H118V184H104ZM142 178H156V184H142Z', class: 'stop' }, car);
  // Its other side, while it rolls over.
  svg('path', { d: 'M106 62Q108 48 130 48T154 62L158 176Q158 184 150 184H110Q102 184 102 176ZM126 70H134V166H126ZM98 76H162V84H98ZM98 148H162V156H98Z', class: 'under' }, car);
  return root;
}
