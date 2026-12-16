// Petits décors composés dans le même repère que les grands repères du trajet.
import { c, circle, line, path, rect, THIN, INK, star } from './art';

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
const hay =
  rect(22, 99, 156, 65, 13, c('yellow')) +
  rect(47, 37, 106, 62, 12, c('yellow')) +
  line('M68 40 V160 M135 40 V160', c('trunk'), 6) +
  line('M81 57 H113 M37 116 H49 M98 137 H120', c('cream'), 7);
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
