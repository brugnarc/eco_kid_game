import type { Food, Recipe } from '../../content/courses';

// Petites illustrations en unités de dessin. Les contours et les reflets restent
// les mêmes dans la liste, sur les étals et dans le saladier.
export const svg = (body: string, view = '0 0 100 100') =>
  `<svg aria-hidden="true" viewBox="${view}" stroke="var(--road-ink)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const group = (t: string, body: string) => `<g transform="${t}">${body}</g>`;
export const path = (d: string, color = 'none') => `<path d="${d}" fill="${color === 'none' ? color : `var(--${color})`}"/>`;
export const oval = (x: number, y: number, r: number, h: number, color: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="var(--${color})"/>`;
export const box = (x: number, y: number, w: number, h: number, r: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--${color})"/>`;
export const flat = (body: string) => `<g stroke="none">${body}</g>`;
export const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const shine = (x: number, y: number) => flat(oval(x, y, 5, 7, 'shine'));
const leaf = path('M49 25 Q55 3 81 10 Q74 32 49 25Z', 'road-leaf-light');
const stem = path('M48 33 Q53 17 42 9') + leaf;
const fruit = (color: string) => path('M49 28 C6 9 2 65 29 86 Q40 94 50 88 C85 107 113 9 49 28Z', color) + stem + shine(31, 43);
const tomato = oval(50, 54, 35, 33, 'road-car') + path('M49 27 L29 17 L44 18 L51 7 L58 19 L74 17 L58 28 L54 39Z', 'road-leaf') + shine(31, 44);
const egg = oval(50, 55, 24, 31, 'cream');
const bag = (color: string, label: string) => path('M22 13 H78 L71 30 Q89 45 84 85 Q49 94 16 85 Q11 45 29 30Z', color)
  + path('M29 30 H71') + oval(50, 59, 24, 22, 'cream') + group('translate(30 39) scale(.4)', label);
const grain = oval(36, 34, 11, 20, 'sun') + oval(62, 59, 11, 22, 'sun') + oval(32, 77, 12, 14, 'sun');
const bread = group('rotate(39 50 50)', box(31, 1, 38, 98, 19, 'road-fur-cat') +
  repeat(4, i => group(`translate(0 ${i * 18})`, path('M34 22 Q51 22 56 13 Q40 11 34 22', 'coin-light'))));
const pod = path('M12 73 Q41 66 66 15 Q78 3 83 21 C90 54 44 91 12 86 Q3 82 12 73Z', 'road-green')
  + flat(oval(68, 34, 5, 7, 'good-edge') + oval(56, 51, 6, 6, 'good-edge') + oval(39, 67, 6, 5, 'good-edge'));
const leaves = repeat(3, i => group(`rotate(${(i - 1) * 40} 50 46)`, oval(50, 28, 8, 21, 'road-leaf-light')));
const greens = path('M47 88 Q14 88 16 66 Q-3 48 17 38 Q12 15 34 20 Q47 0 65 18 Q89 13 85 39 Q106 49 84 66 Q81 89 47 88Z', 'road-leaf')
  + path('M50 89 Q24 77 19 47 Q39 38 49 59 Q54 35 81 40 Q81 73 50 89Z', 'road-grass') + path('M50 85 L43 64 M50 85 L63 58');
const honey = box(18, 30, 64, 59, 17, 'sun') + box(19, 15, 62, 18, 6, 'coral') +
  path('M20 33 H80 V49 Q74 59 69 47 Q65 40 61 54 V65 Q52 80 46 64 V48 Q41 40 37 51 Q28 66 20 53Z', 'sun-deep') + shine(31, 72);
const cake = box(11, 44, 78, 40, 10, 'foot-bear') + box(11, 58, 78, 10, 4, 'cream') +
  path('M10 51 V37 Q50 16 90 37 V50 Q83 60 76 48 Q69 41 63 53 Q56 65 49 52 Q43 39 36 52 Q31 63 24 51 Q19 44 10 51Z', 'c-marron') +
  oval(50, 24, 10, 10, 'road-car') + path('M50 16 Q50 8 61 5');

export const FOOD: Record<Food, string> = {
  tomates: group('translate(0 1) scale(.64)', tomato) + group('translate(35 6) scale(.64)', tomato) + group('translate(18 36) scale(.69)', tomato),
  laitue: greens,
  haricots: group('translate(-3 -2) scale(.9)', pod) + group('translate(23 10) scale(.88)', pod),
  oignon: path('M49 6 Q48 22 27 33 C-12 68 33 99 50 87 C83 97 108 53 73 32 Q54 21 49 6Z', 'road-uni-shade') +
    path('M48 27 Q14 74 48 86 M55 28 Q80 68 55 86 M41 94 L49 87 L57 94'),
  carotte: group('rotate(32 50 50)', leaves + path('M31 40 Q50 32 69 40 L55 90 Q50 101 45 90Z', 'c-orange') + path('M36 51 H47 M62 63 H54 M42 73 H48')),
  radis: leaves + oval(50, 61, 28, 25, 'bubble-1') + path('M40 84 Q56 88 53 96 L62 83', 'white') + shine(35, 53),
  concombre: group('rotate(42 50 50)', box(31, 4, 38, 92, 18, 'road-green-dark') + flat(box(39, 14, 6, 70, 3, 'road-leaf-light')) + path('M57 25 v1 M55 38 v1 M58 62 v1')),
  pomme: fruit('c-rouge'), peche: fruit('road-car-light') + path('M50 34 Q66 52 50 80'),
  poire: path('M34 35 Q47 5 64 32 C65 52 95 59 77 82 Q52 99 26 85 C4 65 32 49 34 35Z', 'road-grass') + stem + shine(32, 65),
  cerises: path('M25 68 Q48 35 48 12 Q72 39 73 63') + leaf + oval(26, 69, 20, 20, 'road-car-dark') + oval(72, 64, 21, 21, 'road-car') + shine(18, 62) + shine(64, 56),
  prune: oval(50, 58, 30, 35, 'road-violet-dark') + stem + shine(37, 45),
  oeuf: path('M50 10 C75 10 108 89 50 91 C-8 89 25 10 50 10Z', 'cream') + flat(oval(36, 46, 7, 13, 'white')),
  miel: honey,
  lait: path('M34 13 H66 V31 Q80 42 80 56 V82 Q80 92 69 92 H31 Q20 92 20 82 V56 Q20 42 34 31Z', 'white')
    + box(30, 7, 40, 13, 4, 'road-blue') + box(20, 48, 60, 30, 3, 'foot-sky') + flat(path('M50 51 Q69 72 50 74 Q31 72 50 51', 'white')),
  beurre: oval(50, 72, 46, 14, 'road-glass') + path('M14 44 L35 24 H86 V59 L64 75 H14Z', 'coin-light') + path('M14 44 H64 L86 24 M64 44 V75'),
  fromage: path('M7 51 L64 17 Q90 24 93 47 V80 H7Z', 'sun') + path('M7 51 L93 47') + flat(oval(64, 37, 10, 5, 'sun-edge') + oval(35, 64, 8, 7, 'sun-edge') + oval(75, 62, 6, 6, 'sun-edge')),
  pain: bread,
  croissant: path('M11 80 Q-5 24 50 21 Q101 23 90 80 L68 64 Q50 48 30 66Z', 'sun') +
    path('M18 37 Q50 5 82 37 L65 64 Q50 56 35 64Z', 'road-fur-cat') + path('M32 23 Q50 14 68 23 L58 58 H42Z', 'sun'),
  brioche: box(14, 44, 72, 40, 17, 'foot-bear') + repeat(3, i => oval(24 + i * 26, 41, 18, 21, 'road-fur-cat') + shine(20 + i * 26, 33)),
  farine: bag('road-wall-blue', path('M9 71 Q48 10 91 71Z', 'white')),
  sucre: bag('pig-light', box(19, 21, 62, 62, 6, 'white') + path('M23 45 H57 L79 24 M57 46 V80')),
  chocolat: group('rotate(17 50 50)', box(21, 8, 58, 85, 5, 'road-trunk') + repeat(4, i => box(25 + i % 2 * 26, 12 + Math.floor(i / 2) * 23, 23, 21, 3, 'c-marron')) + path('M20 43 L80 60 V92 H20Z', 'road-car') + flat(path('M20 47 L80 64 V72 L20 55Z', 'white'))),
  riz: bag('road-wall-mint', grain),
  pates: bag('sun', repeat(3, i => box(15 + i * 25, 16, 16, 68, 6, 'sun'))),
};

export const basket = path('M21 57 C20 -3 80 -3 79 57', 'none') + path('M8 46 H92 L80 86 Q50 94 20 86Z', 'road-fur-cat')
  + path('M21 65 H79 M32 49 L38 83 M50 49 V85 M68 49 L62 83') + box(5, 40, 90, 14, 7, 'sun');
export const bowl = path('M7 49 H93 Q85 89 59 89 H41 Q14 86 7 49Z', 'lagoon') + box(4, 44, 92, 11, 5, 'road-wall-mint')
  + flat(path('M38 66 Q40 57 50 66 Q60 57 62 66 Q64 72 50 81 Q36 72 38 66', 'white'));

export function dish(recipe: Recipe): string {
  switch (recipe.id) {
    case 'gateau': return cake;
    case 'crepes': return repeat(4, i => oval(50, 72 - i * 11, 43, 14, 'road-fur-cat')) +
      path('M18 36 Q49 18 82 35 Q89 46 75 46 V58 Q68 66 62 58 V44 L36 45 V66 Q27 74 25 62 V46 Q9 44 18 36Z', 'sun');
    case 'pique': return box(7, 56, 86, 24, 12, 'road-fur-cat') + path('M7 49 H93 L78 61 L62 57 L40 68 L24 58 L7 62Z', 'road-grass') +
      box(9, 40, 82, 13, 6, 'road-car') + path('M6 42 Q9 3 73 19 Q93 23 94 42Z', 'sun') + path('M28 22 L36 29 M49 18 L56 26 M68 19 L74 26');
    case 'tarte': return oval(50, 57, 46, 31, 'road-fur-cat') + oval(50, 51, 44, 27, 'sun') +
      repeat(6, i => group(`rotate(${i * 60} 50 51)`, oval(50, 35, 7, 12, 'coin-light'))) + oval(50, 51, 8, 8, 'road-car');
    default: return recipe.foods.map((f, i) => group(`translate(${3 + (i % 3) * 28 + (i > 2 ? 10 : 0)} ${i > 2 ? 17 : 5}) scale(.38)`, f === 'oeuf' ? egg : FOOD[f])).join('') + bowl;
  }
}
