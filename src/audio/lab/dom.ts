export const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const input = (id: string) => el<HTMLInputElement>(id);

/** Fills a fieldset with one choice among several. */
export function radios(field: string, name: string, choices: [string, string][], pick: (value: string) => void): void {
  el(field).append(...choices.map(([value, text], i) => {
    const label = document.createElement('label'), radio = Object.assign(document.createElement('input'), { type: 'radio', name, value, checked: i === 0 });
    radio.addEventListener('click', () => pick(value)); // also when it is already chosen: plays again
    label.append(radio, text);
    return label;
  }));
}
export const chosen = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value;

export function button(text: string, click: () => void): HTMLButtonElement {
  const made = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
  made.addEventListener('click', click);
  return made;
}
