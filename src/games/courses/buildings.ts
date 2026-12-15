import { box, flat, FOOD, group, oval, path, repeat } from './art';

// Même mobilier sur le plan et en gros plan dans les boutiques.
const loaf = box(0, 0, 20, 84, 10, 'road-fur-cat') + repeat(4, i =>
  group(`translate(0 ${i * 15})`, flat(path('M2 17 Q10 15 15 6 Q4 7 2 17Z', 'coin-light'))));
export const breads = repeat(4, i => group(`rotate(${i * 13 - 21} 42 79) translate(${18 + i * 10} ${i % 2 * 7})`, loaf))
  + path('M7 56 H78 L68 101 H17Z', 'foot-bear') + path('M14 78 H72 M27 60 L33 99 M56 60 L51 99') + box(3, 54, 79, 12, 5, 'sun');

export const cart = path('M4 13 H19 L32 70 H83') + path('M23 27 H94 L85 59 H30Z', 'road-glass')
  + path('M44 28 L47 59 M61 28 V59 M78 28 L75 59 M28 43 H89')
  + oval(39, 82, 7, 7, 'road-tyre') + oval(77, 82, 7, 7, 'road-tyre') + box(0, 9, 20, 8, 4, 'coral');

export function crate(color: string) {
  return repeat(3, i => oval(24 + i * 21, 17, 12, 12, color)) +
    repeat(4, i => oval(14 + i * 20, 29, 11, 11, color)) +
    box(1, 31, 86, 33, 3, 'foot-bear-light') + path('M2 47 H86 M10 32 V63 M77 32 V63');
}

const tiles = repeat(2, j => repeat(8, i => group(`translate(${20 + i * 20} ${27 + j * 12})`, path('M0 0 Q10 15 20 0'))));
const bakeryFront = box(19, 51, 162, 108, 6, 'road-cream') +
  box(143, 5, 23, 36, 3, 'road-roof') + box(139, 5, 31, 10, 3, 'road-roof-dark') +
  path('M6 57 L32 18 H168 L194 57Z', 'road-roof') + tiles + box(5, 53, 190, 11, 5, 'road-roof-dark') +
  box(31, 79, 89, 61, 8, 'road-glass') + flat(path('M35 126 L73 82 H86 L42 137 H35Z', 'shine')) +
  group('translate(38 84) scale(.5)', breads) + group('translate(80 95) scale(.4)', FOOD.brioche) +
  box(27, 135, 98, 9, 3, 'road-trunk') + path('M133 158 V101 A19 19 0 0 1 171 101 V158Z', 'foot-bear') +
  oval(152, 104, 12, 12, 'road-glass') + oval(141, 130, 3, 3, 'sun') +
  repeat(9, i => box(10 + 20 * i, 57, 20, 20, 8, i % 2 ? 'cream' : 'road-car')) +
  oval(98, 34, 46, 32, 'cream') + group('translate(58 -5) scale(.8)', FOOD.croissant);

const marketFront = box(9, 56, 182, 101, 6, 'road-wall-mint') + box(16, 80, 168, 71, 3, 'road-glass') +
  flat(path('M23 125 L53 83 H72 L29 142 H23Z M140 139 L174 91 V114 L151 139Z', 'shine')) +
  box(69, 76, 62, 82, 2, 'road-teal-dark') + box(75, 82, 50, 72, 1, 'road-glass') +
  path('M100 83 V153 M92 114 V128 M108 114 V128') +
  group('translate(1 110) scale(.76)', crate('road-car')) + group('translate(135 110) scale(.76)', crate('sun')) +
  box(3, 44, 194, 34, 7, 'lagoon') + box(0, 69, 200, 10, 4, 'lagoon-deep') +
  repeat(3, i => oval(20 + i * 19, 57, 5, 5, 'coin-light') + oval(142 + i * 19, 57, 5, 5, 'coin-light')) +
  box(63, 4, 74, 69, 15, 'cream') + group('translate(70 9) scale(.62)', cart);

// Vache en pied, orientée de trois quarts. Cadre 220 × 160.
const hoof = (x: number, y: number, shade: string) =>
  box(x, y, 16, 46, 7, shade) + box(x - 1, y + 34, 18, 12, 4, 'road-tyre');
const eye = oval(0, 0, 7, 10, 'white') + flat(oval(1, 2, 5, 7, 'road-ink') + oval(3, -1, 2, 2, 'white'));
const cowHead =
  path('M34 38 Q12 34 21 9 Q28 26 44 24 M80 33 Q102 30 95 8 Q87 23 71 22', 'coin-light') +
  path('M31 40 Q16 22 3 35 Q5 54 28 53 M83 39 Q101 21 115 34 Q110 55 88 51', 'road-tyre') +
  flat(path('M24 45 Q15 35 9 39 Q14 48 24 45 M92 45 Q100 35 108 38 Q102 48 92 45', 'pig-light')) +
  box(22, 21, 71, 79, 29, 'white') +
  flat(path('M67 23 Q90 25 91 50 Q93 70 73 69 Q49 66 64 43 Q69 35 67 23Z', 'road-tyre')) +
  path('M43 32 Q35 14 56 18 L53 11 Q73 13 67 28 Q59 37 51 29Z', 'road-tyre') +
  group('translate(41 55)', eye) + group('translate(74 55)', eye) +
  oval(57, 84, 40, 23, 'pig-light') + flat(oval(43, 80, 4, 5, 'pig-ink') + oval(71, 80, 4, 5, 'pig-ink')) +
  path('M48 93 Q57 100 66 93');
export const cow = flat(oval(115, 145, 90, 8, 'shadow')) +
  path('M166 45 Q202 32 202 80') + path('M202 72 Q190 87 209 95 Q214 80 202 72', 'road-tyre') +
  hoof(85, 95, 'road-metal') + hoof(148, 95, 'road-metal') +
  box(131, 109, 7, 20, 3, 'pig') + box(150, 109, 7, 20, 3, 'pig') + oval(144, 107, 26, 16, 'pig-light') +
  hoof(62, 102, 'white') + hoof(171, 102, 'white') +
  box(55, 39, 135, 76, 34, 'white') +
  flat(path('M113 41 H150 Q155 58 141 66 Q137 84 120 74 Q107 68 113 41Z M187 67 Q167 60 163 78 Q144 85 154 113 Q192 111 187 67Z M98 113 Q121 91 136 113Z', 'road-tyre')) +
  path('M58 90 Q79 102 96 65 L100 78 Q87 109 61 101Z', 'road-car') +
  path('M72 108 Q79 93 86 108 L91 119 H67Z', 'sun') + group('rotate(-6 57 70)', cowHead);

export const barn = box(118, 27, 52, 124, 9, 'road-metal') +
  path('M115 30 Q143 -18 174 30Z', 'road-roof') + path('M119 49 H168 M119 67 H168') +
  path('M8 151 V75 L30 37 L73 20 L118 37 L138 75 V151Z', 'road-car') +
  flat(repeat(8, i => box(14 + i * 16, 77, 5, 72, 1, 'road-car-dark'))) +
  path('M2 73 L25 31 L73 12 L123 31 L145 73 L133 78 L114 42 L73 26 L34 42 L14 78Z', 'road-tyre') +
  box(53, 40, 40, 27, 2, 'cream') + box(60, 46, 26, 15, 1, 'road-glass') +
  box(28, 79, 90, 72, 2, 'cream') + box(34, 85, 78, 66, 1, 'road-roof-dark') +
  '<path d="M37 89 L108 147 M37 147 L108 89 M73 88 V148" stroke="var(--cream)" stroke-width="6"/>';

export const storefronts = {
  boulangerie: group('translate(0 11) scale(.5)', bakeryFront),
  epicerie: group('translate(0 10) scale(.5)', marketFront),
  ferme: group('translate(0 3) scale(.48)', barn) + group('translate(23 39) scale(.37)', cow),
};
