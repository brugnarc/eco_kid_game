// Les visages des émotions, dessinés en SVG (carré 0..100), gros traits, très expressifs.
// Chaque pièce (sourcils, yeux, bouche, larme, Zzz…) a sa classe : emotions.css l'anime par
// transform (animation par pièces) et lui donne sa couleur (variables de theme.css).

const EYE_DOTS = '<circle class="em-ink" cx="35" cy="46" r="6"/><circle class="em-ink" cx="65" cy="46" r="6"/>';

const FACES: Record<string, string> = {
  content: `
    <circle class="em-cheek" cx="24" cy="62" r="7"/><circle class="em-cheek" cx="76" cy="62" r="7"/>
    <g class="em-eyes"><path class="em-line" d="M27 47 Q35 37 43 47"/><path class="em-line" d="M57 47 Q65 37 73 47"/></g>
    <path class="em-mouth" d="M28 60 Q50 88 72 60 Z"/>
    <path class="em-tongue" d="M41 74 Q50 82 59 74 Q50 70 41 74 Z"/>`,
  triste: `
    <path class="em-line" d="M25 36 L41 30"/><path class="em-line" d="M75 36 L59 30"/>
    <g class="em-eyes">${EYE_DOTS}</g>
    <path class="em-line em-thick" d="M33 76 Q50 60 67 76"/>
    <path class="em-tear" d="M36 55 Q30 64 36 68 Q42 64 36 55 Z"/>`,
  colere: `
    <path class="em-line em-thick" d="M23 32 L43 41"/><path class="em-line em-thick" d="M77 32 L57 41"/>
    <g class="em-eyes">${EYE_DOTS}</g>
    <path class="em-line em-thick" d="M34 74 Q50 64 66 74"/>
    <g class="em-steam"><path class="em-puff" d="M8 20 q4 -6 0 -12"/><path class="em-puff" d="M92 20 q-4 -6 0 -12"/></g>`,
  surpris: `
    <path class="em-line em-brow" d="M25 28 Q34 20 43 28"/><path class="em-line em-brow" d="M57 28 Q66 20 75 28"/>
    <g class="em-eyes">
      <circle class="em-white" cx="35" cy="44" r="10"/><circle class="em-white" cx="65" cy="44" r="10"/>
      <circle class="em-ink" cx="35" cy="45" r="5"/><circle class="em-ink" cx="65" cy="45" r="5"/>
    </g>
    <ellipse class="em-mouth em-o" cx="50" cy="72" rx="9" ry="12"/>`,
  peur: `
    <path class="em-line" d="M25 31 L41 25"/><path class="em-line" d="M75 31 L59 25"/>
    <g class="em-eyes">
      <circle class="em-white" cx="35" cy="44" r="10"/><circle class="em-white" cx="65" cy="44" r="10"/>
      <circle class="em-ink" cx="35" cy="44" r="3"/><circle class="em-ink" cx="65" cy="44" r="3"/>
    </g>
    <path class="em-line em-thick" d="M30 72 Q35 66 40 72 Q45 78 50 72 Q55 66 60 72 Q65 78 70 72"/>
    <path class="em-sweat" d="M82 26 Q76 36 82 40 Q88 36 82 26 Z"/>`,
  fatigue: `
    <g class="em-eyes"><path class="em-line" d="M27 46 Q35 53 43 46"/><path class="em-line" d="M57 46 Q65 53 73 46"/></g>
    <ellipse class="em-mouth em-yawn" cx="50" cy="70" rx="7" ry="8"/>
    <g class="em-zzz" font-size="18"><text x="72" y="26">z</text><text x="82" y="12">Z</text></g>`,
};

/** Le SVG d'un visage (id de content/emotions). */
export function faceSvg(id: string): string {
  return `<svg class="em-face em-${id}" viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
    <g class="em-head"><circle class="em-skin" cx="50" cy="52" r="44"/>${FACES[id] ?? ''}</g>
  </svg>`;
}

export const FACE_IDS = Object.keys(FACES);
