// Les formes : un tracé SVG (viewBox 0 0 100 100), la couleur est donnée par le jeu.

export interface Shape {
  id: string;
  name: string;
  /** Tracé SVG dans un carré 0..100. */
  path: string;
}

export const SHAPES: Shape[] = [
  { id: 'rond', name: 'le rond', path: 'M50 6 A44 44 0 1 1 49.9 6 Z' },
  { id: 'carre', name: 'le carré', path: 'M10 10 H90 V90 H10 Z' },
  { id: 'triangle', name: 'le triangle', path: 'M50 6 L95 90 H5 Z' },
  { id: 'etoile', name: "l'étoile", path: 'M50 4 L62 38 L97 38 L69 59 L80 94 L50 73 L20 94 L31 59 L3 38 L38 38 Z' },
  { id: 'coeur', name: 'le cœur', path: 'M50 90 C20 68 4 50 4 30 C4 14 16 6 29 6 C40 6 47 13 50 22 C53 13 60 6 71 6 C84 6 96 14 96 30 C96 50 80 68 50 90 Z' },
  { id: 'rectangle', name: 'le rectangle', path: 'M4 25 H96 V75 H4 Z' },
  { id: 'ovale', name: "l'ovale", path: 'M50 6 A32 44 0 1 1 49.9 6 Z' },
];

/** Un SVG prêt à poser dans une cible ; `fill` est une valeur CSS (variable). */
export function shapeSvg(shape: Shape, fill: string): string {
  return `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="${shape.path}" fill="${fill}" stroke="var(--white)" stroke-width="5" stroke-linejoin="round"/></svg>`;
}
