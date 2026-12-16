// Petits décors composés dans le même repère que les grands repères du trajet.
import type { World } from '../../content/voiture';
import { art, c, circle, line, path, rect, THIN, INK, star } from './art';

// Silhouettes du panorama, peintes une fois avec le ciel. Les deux extrémités
// de chaque ligne se rejoignent quand la caméra tourne à un carrefour.
type Vista = [string, string][];
const peaks: Vista = [
  ['wall-blue', 'M0 204 L115 125 L162 154 L278 107 L395 202 L650 130 L740 168 L802 127 L921 174 L970 184 L1000 204 V240 H0Z'],
  ['hill-far', 'M0 208 L89 168 L175 201 L345 131 L410 174 L520 76 L647 182 L700 153 L804 211 L909 156 L1000 208 V240 H0Z'],
  [
    'line',
    'M461 129 L520 76 L590 134 L548 118 L531 134 L507 113 L493 125 L483 118Z M314 144 L345 131 L370 148 L347 144 L341 150Z',
  ],
];
export const vistas: Partial<Record<World, Vista>> = {
  mont: peaks,
  neige: peaks,
  bois: [
    [
      'hill-far',
      'M0 155 Q65 108 126 148 Q158 118 218 150 T380 142 Q410 121 455 158 Q550 202 671 150 Q723 101 795 146 Q873 95 929 158 Q960 137 1000 155 V240 H0Z',
    ],
    [
      'hill',
      'M0 178 Q44 134 88 166 Q160 105 232 171 Q285 144 315 177 Q378 146 442 185 Q531 210 642 173 Q678 136 732 165 Q780 128 823 159 Q927 119 1000 178 V240 H0Z',
    ],
  ],
  champs: [
    ['hill-far', 'M0 192 Q136 132 271 192 T530 192 Q683 139 824 191 Q912 222 1000 192 V240 H0Z'],
    ['yellow', 'M40 204 Q166 158 295 199 L332 228 H40Z M580 206 Q710 164 837 207 L888 233 H563Z'],
  ],
};

const eye = (x: number, y: number) => circle(x, y, 5, c('ink')) + circle(x - 1, y - 2, 1.8, c('line'));
const palm =
  line('M86 165 Q72 100 105 53', c('ink'), 24) +
  line('M86 165 Q72 100 105 53', c('trunk'), 15) +
  [-80, -36, 10, 52, 98]
    .map(
      (a, i) =>
        `<g transform="rotate(${a} 105 58)">${path('M105 58 Q128 7 189 57 Q141 45 105 58Z', c(i % 2 ? 'leaf' : 'leaf-light'), THIN)}</g>`,
    )
    .join('') +
  [92, 113].map((x) => circle(x, 67, 13, c('trunk'), THIN)).join('');
const cactus =
  line('M96 165 V26 M96 89 Q43 98 43 65 V51 M96 126 Q155 128 155 82', c('ink'), 40) +
  line('M96 165 V26 M96 89 Q43 98 43 65 V51 M96 126 Q155 128 155 82', c('green'), 31) +
  line('M90 153 V46', c('leaf-light'), 6) +
  [25, 42].map((y) => circle(97, y, 9, c('pink'), THIN)).join('');
const snowman =
  circle(100, 124, 49, c('line'), INK) +
  circle(100, 60, 37, c('line'), INK) +
  rect(61, 84, 78, 19, 8, c('car')) +
  rect(74, 5, 52, 28, 5, c('tyre')) +
  rect(54, 27, 92, 10, 4, c('tyre')) +
  eye(88, 55) +
  eye(112, 55) +
  path('M95 63 L136 71 L95 75Z', c('lamp'), THIN) +
  eye(100, 121) +
  eye(100, 145);
const cow =
  path('M40 118 Q10 62 71 60 H153 Q189 63 167 119 V168 H144 L139 136 H66 L60 168 H38Z', c('line')) +
  circle(141, 90, 22, c('tyre')) +
  path('M38 61 Q10 47 20 24 L55 49 M81 49 L108 20 Q116 51 84 61', c('yellow')) +
  rect(20, 46, 89, 80, 31, c('line')) +
  circle(48, 75, 18, c('trunk')) +
  eye(48, 75) +
  eye(84, 75) +
  rect(24, 92, 81, 39, 19, c('wall-rose')) +
  eye(48, 110) +
  eye(82, 110);
const dino =
  path('M28 144 L60 72 L101 62 L134 72 L149 61 L153 95 L170 90 L156 127Z', c('yellow')) +
  path(
    'M7 93 Q45 139 60 100 Q84 63 116 97 Q128 100 123 61 Q102 5 163 16 Q214 41 163 76 L152 119 V169 H124 L119 141 H86 L77 169 H52 L54 143 Q24 142 7 93Z',
    c('teal'),
  ) +
  eye(153, 36) +
  line('M157 54 Q166 62 182 52', c('ink'), 4) +
  circle(86, 109, 9, c('leaf-light')) +
  circle(108, 121, 6, c('leaf-light'));
const egg =
  path('M55 114 Q55 37 100 25 Q138 27 145 114 Q148 165 100 165 Q55 165 55 114Z', c('cream')) +
  circle(97, 66, 14, c('teal')) +
  circle(122, 111, 12, c('teal')) +
  circle(77, 122, 15, c('teal'));
const chest =
  rect(21, 62, 158, 103, 14, c('trunk')) +
  rect(21, 62, 158, 48, 13, c('roof-dark')) +
  [39, 141].map((x) => rect(x, 59, 19, 109, 3, c('yellow'), THIN)).join('') +
  rect(81, 93, 38, 38, 9, c('yellow')) +
  circle(100, 109, 6, c('ink')) +
  star(156, 38, 28, c('yellow'), THIN);
const candy =
  rect(92, 75, 16, 96, 7, c('line')) +
  circle(100, 64, 57, c('pink'), INK) +
  line('M100 63 Q114 49 116 70 Q112 99 84 82 Q52 56 91 33 Q126 14 140 65 Q139 111 98 113', c('line'), 13);
const astronaut =
  rect(63, 80, 74, 78, 22, c('line')) +
  rect(68, 134, 25, 40, 9, c('metal')) +
  rect(107, 134, 25, 40, 9, c('metal')) +
  circle(100, 55, 49, c('line'), INK) +
  rect(62, 34, 76, 45, 19, c('blue-dark')) +
  line('M74 56 L88 43', c('glass'), 7) +
  rect(78, 106, 44, 21, 6, c('metal-dark'), THIN) +
  circle(90, 116, 6, c('car'));
// Une seule botte ficelée, identique au chargement qu'on voit de dos.
const hay =
  rect(12, 66, 176, 107, 17, c('yellow-dark')) +
  rect(12, 55, 176, 99, 16, c('yellow')) +
  line('M24 93h21 M80 79h27 M130 135h31 M35 122h14 M87 135h22 M153 83h20', c('cream'), 6) +
  line('M21 111l14 -3 M90 107l36 -3 M147 120l22 -7 M51 76l16 2', c('yellow-dark'), 5) +
  [57, 135].map((x) => rect(x, 54, 10, 120, 4, c('trunk'), THIN)).join('');
export const details: Record<string, string> = {
  '🌴': palm,
  '🌵': cactus,
  '⛄': snowman,
  '🐄': cow,
  '🦕': dino,
  '🥚': egg,
  '💰': chest,
  '🍭': candy,
  '👨‍🚀': astronaut,
  '🌾': hay,
};

// Les petits massifs sont dessinés d'un bloc, une seule image sur le canvas.
function flowers(petals: string, seed: string) {
  return [
    [42, 63, 0.78],
    [100, 39, 1],
    [158, 70, 0.7],
  ]
    .map(
      ([x, y, k]) =>
        line(`M${x} 131 V${y}`, c('green-dark'), 7) +
        `<g transform="translate(${x} ${y}) scale(${k})">` +
        path('M0 65 Q-28 64 -33 42 Q-8 39 0 65 M0 50 Q5 29 28 32 Q27 48 0 50', c('leaf'), THIN) +
        Array.from(
          { length: 8 },
          (_, n) => `<ellipse rx="10" ry="15" cy="-19" transform="rotate(${45 * n})" fill="${c(petals)}" ${THIN}/>`,
        ).join('') +
        circle(0, 0, 17, c(seed), THIN) +
        '</g>',
    )
    .join('');
}
const orchard =
  path('M92 195 L89 115 L49 82 L59 71 L102 103 L141 77 L150 88 L112 125 L116 195 Z', c('trunk')) +
  path(
    'M44 132 Q2 117 23 73 Q14 39 60 35 Q98 -16 140 31 Q187 30 180 78 Q212 123 161 139 Q134 152 98 133 Q60 154 44 132Z',
    c('green'),
  ) +
  path('M27 86 Q24 40 68 42 Q107 0 132 38 Q86 33 75 69 Q45 56 27 86', c('leaf-light'), '') +
  [
    [53, 95],
    [100, 56],
    [139, 110],
    [152, 64],
    [91, 112],
  ]
    .map(([x, y]) => line(`M${x} ${y}l-4 -14`, c('ink'), 4) + circle(x, y, 10, c('yellow'), THIN))
    .join('');
const patch =
  path('M6 97L37 53H173L208 97Z', c('trunk')) +
  [36, 107, 178]
    .map(
      (x, i) =>
        `<g transform="translate(${x} 87) scale(${i === 1 ? 1 : 0.8})">` +
        path('M0 -21 Q-50 -40 -23 -64 Q-10 -67 0 -41 Q19 -82 31 -55 Q39 -32 0 -21', c('leaf'), THIN) +
        rect(-29, -40, 58, 43, 20, c('lamp'), THIN) +
        rect(-12, -44, 24, 49, 12, c('yellow-dark'), THIN) +
        '</g>',
    )
    .join('');
const stones = (top: string, base = 'metal-dark') =>
  path('M12 101Q16 49 69 70 Q112 -52 175 99Z', c(base)) +
  path('M68 74 Q113 -40 165 80 L132 70 Q112 89 98 66Z', c(top), THIN) +
  path('M114 101 Q157 29 194 101Z', c(base), THIN);
const dune =
  path('M6 97Q61 54 102 73Q163 42 204 97Z', c('yellow-dark'), THIN) +
  line('M32 89Q65 67 96 81', c('yellow'), 7) +
  path('M127 83Q117 48 92 42Q111 31 130 54Q126 25 147 10Q154 25 145 52Q166 33 185 44Q154 51 142 83Z', c('leaf-light'), THIN);
const shade =
  line('M106 145L86 46', c('ink'), 12) +
  line('M106 145L86 46', c('cream'), 5) +
  `<g transform="rotate(-11 86 46)">` +
  path('M12 68Q78 -44 178 68Q159 92 137 69Q96 95 55 69Q33 92 12 68Z', c('car')) +
  path('M55 69Q67 21 91 12Q118 20 137 69Q96 95 55 69Z', c('line'), THIN) +
  '</g>';
const logs = [
  [55, 76],
  [127, 76],
  [91, 40],
]
  .map(
    ([x, y]) =>
      rect(x, y - 27, 53, 54, 10, c('trunk'), THIN) + circle(x, y, 27, c('fur-bear'), THIN) + circle(x, y, 14, c('cream'), THIN),
  )
  .join('');
export const borders = {
  tournesols: art(200, 140, 4.4, flowers('yellow', 'trunk')),
  marguerites: art(200, 140, 2.5, flowers('line', 'yellow')),
  mirabellier: art(200, 202, 5.3, orchard),
  peuplier: art(116,214,3.2,
    rect(49,147,17,60,4,c('trunk'))+
    path('M60 7 Q87 6 94 72 Q124 159 69 172 Q12 184 14 120 Q25 15 60 7Z',c('leaf'))+
    path('M56 19 Q26 57 29 123 Q51 84 56 19Z',c('leaf-light'),'')),
  potager: art(215, 105, 4.5, patch),
  rochers: art(200, 110, 4.2, stones('metal')),
  gres: art(200, 110, 4.2, stones('yellow', 'fur-bear')),
  neigeRochers: art(200, 110, 4.2, stones('line')),
  cristaux: art(
    162,
    110,
    3.8,
    path('M17 93 L8 45 L26 32 L52 54 L67 91Z', c('violet'), THIN) +
      path('M52 96 L54 19 L82 5 L106 26 L88 96Z', c('wall-blue'), THIN) +
      path('M88 96 L112 42 L144 35 L153 61 L124 96Z', c('teal'), THIN) +
      line('M69 34L77 21 M108 74L118 56', c('line'), 5),
  ),
  dune: art(210, 105, 3.8, dune),
  parasol: art(190, 155, 4.6, shade),
  rondins: art(192, 111, 3.4, logs),
};
