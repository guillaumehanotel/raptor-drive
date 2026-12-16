/** Creates an SVG element: the instruments are drawn once, then only attributes change. */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  parent?.append(element);
  return element;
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
