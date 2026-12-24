/** Held in the hands, with a small screen: fewer things to draw by default. A tablet is not one. */
export const PHONE = matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
