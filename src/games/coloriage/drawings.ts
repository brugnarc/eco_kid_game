// Les six dessins du coloriage, en données : des zones (chemins SVG à grandes surfaces, dans
// l'ordre de peinture — une zone plus loin dans la liste passe par-dessus) et des traits de
// décor qui ne se colorient pas (yeux, roues, croisillons). viewBox commun : 0 0 240 180.

export const VIEWBOX = '0 0 240 180';

export interface Zone {
  id: string;
  d: string;
}

export interface Deco {
  d: string;
  /** line = trait seul ; ink = plein de la couleur du trait ; white = plein blanc cerclé. */
  kind: 'line' | 'ink' | 'white';
}

export interface Drawing {
  id: string;
  /** Dit à voix haute : « le dragon ». */
  name: string;
  zones: Zone[];
  deco: Deco[];
}

/** Un cercle en chemin. */
function circ(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
}

/** Une ellipse en chemin. */
function ell(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
}

function rect(x: number, y: number, w: number, h: number): string {
  return `M${x} ${y} h${w} v${h} h${-w} Z`;
}

/** Une petite étoile à 4 branches (décor). */
function twinkle(x: number, y: number, s: number): string {
  return `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`;
}

const PETALS = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return { id: `petale${i + 1}`, d: circ(Math.round(120 + Math.cos(a) * 34), Math.round(62 + Math.sin(a) * 34), 23) };
});

export const DRAWINGS: Drawing[] = [
  {
    id: 'dragon',
    name: 'le dragon',
    zones: [
      { id: 'queue', d: 'M150 138 Q195 150 208 118 L230 104 L222 128 Q206 168 148 156 Z' },
      { id: 'aile', d: 'M138 98 Q150 38 204 48 Q186 66 194 84 Q170 78 162 104 Z' },
      { id: 'corne', d: 'M66 46 L58 14 L88 40 Z' },
      { id: 'corps', d: ell(128, 124, 48, 40) },
      { id: 'ventre', d: ell(118, 132, 26, 28) },
      { id: 'tete', d: circ(82, 70, 34) },
      { id: 'museau', d: ell(54, 84, 24, 17) },
      { id: 'pied1', d: ell(104, 162, 18, 10) },
      { id: 'pied2', d: ell(152, 162, 18, 10) },
    ],
    deco: [
      { d: circ(88, 60, 10), kind: 'white' },
      { d: circ(90, 61, 5), kind: 'ink' },
      { d: circ(46, 80, 2.5), kind: 'ink' },
      { d: circ(58, 78, 2.5), kind: 'ink' },
      { d: 'M44 92 Q54 100 66 92', kind: 'line' },
      { d: 'M108 116 Q118 120 128 116 M106 130 Q118 134 130 130 M108 144 Q118 148 128 144', kind: 'line' },
    ],
  },
  {
    id: 'voiture',
    name: 'la voiture',
    zones: [
      { id: 'carrosserie', d: 'M18 122 Q18 96 44 92 L72 90 L96 60 Q101 54 112 54 L162 54 Q172 54 178 62 L200 90 L212 92 Q226 96 226 116 L226 126 Q226 134 218 134 L26 134 Q18 134 18 126 Z' },
      { id: 'vitre1', d: 'M102 88 L114 64 L136 64 L136 88 Z' },
      { id: 'vitre2', d: 'M144 88 L144 64 L163 64 Q167 64 170 68 L186 88 Z' },
      { id: 'roue1', d: circ(66, 134, 22) },
      { id: 'roue2', d: circ(180, 134, 22) },
    ],
    deco: [
      { d: circ(66, 134, 8), kind: 'white' },
      { d: circ(180, 134, 8), kind: 'white' },
      { d: 'M140 92 L140 126 M150 102 L160 102', kind: 'line' },
      { d: circ(214, 106, 6), kind: 'white' },
      { d: circ(28, 106, 5), kind: 'white' },
    ],
  },
  {
    id: 'maison',
    name: 'la maison',
    zones: [
      { id: 'soleil', d: circ(212, 32, 20) },
      { id: 'cheminee', d: 'M150 22 L172 22 L172 62 L150 46 Z' },
      { id: 'mur', d: rect(50, 80, 140, 88) },
      { id: 'toit', d: 'M32 86 L120 20 L208 86 Z' },
      { id: 'porte', d: 'M100 168 L100 120 Q100 108 112 108 L128 108 Q140 108 140 120 L140 168 Z' },
      { id: 'fenetre1', d: rect(62, 96, 28, 28) },
      { id: 'fenetre2', d: rect(150, 96, 28, 28) },
    ],
    deco: [
      { d: 'M76 96 V124 M62 110 H90 M164 96 V124 M150 110 H178', kind: 'line' },
      { d: circ(132, 140, 3), kind: 'ink' },
      { d: 'M212 4 V8 M212 56 V60 M184 32 H188 M236 32 H240', kind: 'line' },
    ],
  },
  {
    id: 'poisson',
    name: 'le poisson',
    zones: [
      { id: 'queue', d: 'M170 90 L224 52 Q212 90 224 128 Z' },
      { id: 'nageoire1', d: 'M84 52 Q112 12 144 52 Z' },
      { id: 'nageoire2', d: 'M98 126 Q116 156 134 124 Z' },
      { id: 'corps', d: ell(110, 90, 72, 46) },
      { id: 'raie1', d: 'M100 46 Q88 90 100 134 L118 136 Q106 90 118 44 Z' },
      { id: 'raie2', d: 'M140 52 Q130 90 140 128 L156 120 Q146 90 156 60 Z' },
    ],
    deco: [
      { d: circ(66, 80, 11), kind: 'white' },
      { d: circ(63, 80, 5), kind: 'ink' },
      { d: 'M40 98 Q48 104 56 100', kind: 'line' },
      { d: circ(24, 50, 6) + circ(14, 30, 4) + circ(30, 16, 3), kind: 'line' },
    ],
  },
  {
    id: 'fleur',
    name: 'la fleur',
    zones: [
      { id: 'tige', d: rect(112, 80, 16, 76) },
      { id: 'feuille1', d: 'M114 140 Q70 104 52 130 Q80 166 114 140 Z' },
      { id: 'feuille2', d: 'M126 124 Q170 88 188 114 Q160 150 126 124 Z' },
      ...PETALS,
      { id: 'coeur', d: circ(120, 62, 21) },
      { id: 'pot', d: 'M84 148 L156 148 L148 178 L92 178 Z' },
    ],
    deco: [{ d: 'M84 156 H156', kind: 'line' }],
  },
  {
    id: 'fusee',
    name: 'la fusée',
    zones: [
      { id: 'flamme', d: 'M100 138 L140 138 Q138 162 120 178 Q102 162 100 138 Z' },
      { id: 'aileron1', d: 'M90 98 L60 138 L60 160 L92 140 Z' },
      { id: 'aileron2', d: 'M150 98 L180 138 L180 160 L148 140 Z' },
      { id: 'corps', d: 'M120 12 Q152 38 152 86 L152 142 L88 142 L88 86 Q88 38 120 12 Z' },
      { id: 'nez', d: 'M120 12 Q143 32 149 60 L91 60 Q97 32 120 12 Z' },
      { id: 'hublot', d: circ(120, 96, 17) },
    ],
    deco: [
      { d: circ(120, 96, 9), kind: 'line' },
      { d: twinkle(40, 40, 9) + twinkle(200, 30, 7) + twinkle(206, 110, 9) + twinkle(30, 120, 6), kind: 'line' },
    ],
  },
];

export function drawingById(id: string): Drawing | undefined {
  return DRAWINGS.find((d) => d.id === id);
}

/** Toutes les zones du dessin ont reçu une couleur ? */
export function isComplete(drawing: Drawing, painted: Record<string, string>): boolean {
  return drawing.zones.every((z) => painted[z.id]);
}

/** Une œuvre de la galerie : le dessin et la couleur (id de content/colors) de chaque zone. */
export interface Artwork {
  d: string;
  c: Record<string, string>;
}

/** Nombre d'œuvres gardées (les plus récentes). */
export const GALLERY_MAX = 24;

export function addToGallery(gallery: Artwork[], art: Artwork): Artwork[] {
  return [...gallery, art].slice(-GALLERY_MAX);
}
