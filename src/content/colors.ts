// Les 10 couleurs qu'Arthur connaît. `css` nomme une variable de theme.css.

export interface ColorEntry {
  id: string;
  /** Ce que dit la voix : « rouge ». */
  name: string;
  /** Accord au féminin quand l'objet l'exige (« la pomme rouge », « la voiture verte »). */
  feminine: string;
  css: string;
  /** Ordre d'introduction (1 = les plus faciles). */
  stage: number;
}

export const COLORS: ColorEntry[] = [
  { id: 'rouge', name: 'rouge', feminine: 'rouge', css: 'var(--c-rouge)', stage: 1 },
  { id: 'bleu', name: 'bleu', feminine: 'bleue', css: 'var(--c-bleu)', stage: 1 },
  { id: 'jaune', name: 'jaune', feminine: 'jaune', css: 'var(--c-jaune)', stage: 1 },
  { id: 'vert', name: 'vert', feminine: 'verte', css: 'var(--c-vert)', stage: 1 },
  { id: 'orange', name: 'orange', feminine: 'orange', css: 'var(--c-orange)', stage: 2 },
  { id: 'rose', name: 'rose', feminine: 'rose', css: 'var(--c-rose)', stage: 2 },
  { id: 'violet', name: 'violet', feminine: 'violette', css: 'var(--c-violet)', stage: 2 },
  { id: 'marron', name: 'marron', feminine: 'marron', css: 'var(--c-marron)', stage: 3 },
  { id: 'noir', name: 'noir', feminine: 'noire', css: 'var(--c-noir)', stage: 3 },
  { id: 'blanc', name: 'blanc', feminine: 'blanche', css: 'var(--c-blanc)', stage: 3 },
];

export function colorById(id: string): ColorEntry | undefined {
  return COLORS.find((c) => c.id === id);
}
