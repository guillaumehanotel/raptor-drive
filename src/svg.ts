/** Creates an SVG element: the instruments are drawn once, then only attributes change. */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  parent?.append(element);
  return element;
}

/** Write only what changed: the browser then has nothing to lay out on most frames, and no memory to clean up after it. */
export function setText(element: Element, text: string): boolean {
  if (element.textContent === text) return false;
  element.textContent = text;
  return true;
}
export function setAttribute(element: Element, name: string, value: string): void {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}
export function setHidden(element: HTMLElement, hidden: boolean): void {
  if (element.hidden !== hidden) element.hidden = hidden;
}

/** Point at `angle` degrees clockwise from the top of a circle. */
export function polar(angle: number, radius: number): [number, number] {
  const a = (angle * Math.PI) / 180;
  return [Math.sin(a) * radius, -Math.cos(a) * radius];
}

/** Radial marks every `step` degrees, as one path. */
export function marks(from: number, to: number, step: number, inner: number, outer: number): string {
  let d = '';
  for (let angle = from; angle <= to + 1e-6; angle += step) {
    d += `M${polar(angle, inner).map((n) => n.toFixed(2))}L${polar(angle, outer).map((n) => n.toFixed(2))}`;
  }
  return d;
}
