import { glyph, c, circle, rect, line, path, star, THIN, INK, beast } from './art';
import { UNICORN_HEAD } from './licorne';
import { details } from './landscape';

export const svg = (s: string, w = 200, h = 200) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
const white = c('line'),
  metal = c('metal'),
  dark = c('tyre'),
  red = c('car'),
  yellow = c('yellow'),
  blue = c('blue'),
  glass = c('glass');
export const shadow = '<ellipse cx="100" cy="188" rx="83" ry="10" fill="var(--shadow-strong)"/>';
export const g = (t: string, body: string) => `<g transform="${t}">${body}</g>`;
const spot = (x: number, y: number) => circle(x, y, 7, c('ink')) + circle(x - 2, y - 2, 2, white);
export const hay = svg(g('translate(0 13)', details['🌾']));
export const cow = svg(
  shadow +
    path('M159 95 Q201 84 190 135', 'none') +
    circle(189, 137, 8, dark, THIN) +
    rect(56, 76, 122, 91, 36, white) +
    circle(129, 99, 19, dark) +
    circle(153, 138, 15, dark) +
    [73, 143].map((x) => rect(x, 151, 23, 38, 7, white) + rect(x - 2, 175, 27, 15, 4, dark, THIN)).join('') +
    `<g class="vo-cow-head">${path('M25 67 Q5 43 21 24 L46 53 M76 48 L107 21 Q119 48 90 67Z', yellow)}
 ${path('M36 67 Q-4 38 6 79 Q12 90 36 78 M88 66 Q139 38 111 83 L79 76Z', c('wall-rose'))}
 ${rect(18, 45, 86, 86, 34, white)}${circle(48, 75, 18, c('trunk'))}${spot(44, 76)}${spot(79, 76)}
 ${rect(9, 94, 92, 42, 19, c('wall-rose'))}${circle(36, 109, 4, dark)}${circle(74, 109, 4, dark)}${line('M46 122 Q54 128 64 122', dark, 3)}
 ${path('M54 139 L47 155 H72 L65 139Z', yellow, THIN)}</g>`,
);
export const barn = svg(
  rect(17, 89, 166, 99, 7, c('roof')) +
    path('M4 93 L38 35 L100 9 L164 35 L196 93Z', c('roof-dark')) +
    rect(61, 104, 78, 84, 5, c('trunk')) +
    line('M66 110 L134 181 M134 110 L66 181', white, 7) +
    rect(78, 39, 44, 38, 6, glass) +
    line('M100 42V74 M81 57H119', white, 4),
);
export const fence = svg(
  [0, 1, 2, 3, 4, 5].map((i) => rect(5 + i * 75, 12, 17, 70, 6, c('trunk'), THIN)).join('') +
    [25, 53].map((y) => rect(0, y, 404, 13, 5, c('fur-bear'), THIN)).join(''),
  404,
  86,
);

export function friend(n: number) {
  const fur = c(['cream', 'fur-cat', 'uni'][n]);
  return svg(
    shadow +
      rect(66, 109, 70, 73, 29, fur) +
      [52, 126].map((x) => rect(x, 162, 28, 25, 11, fur)).join('') +
      circle(61, 141, 13, fur, THIN) +
      `<g class="vo-wave">${rect(127, 114, 21, 40, 10, fur, THIN)}</g>` +
      (n === 2 ? g('translate(31 -4) scale(.71)', UNICORN_HEAD) : beast(n === 0 ? 'lapin' : 'chat', 100, 96, 46)) +
      path('M81 126 L102 134 L123 126 V148 L102 139 L81 148Z', c(['teal', 'blue', 'pink'][n]), THIN),
  );
}
export const busStop = svg(
  rect(93, 52, 14, 140, 4, metal) +
    rect(30, 8, 140, 111, 20, blue) +
    rect(48, 27, 104, 70, 13, yellow, THIN) +
    [57, 88, 119].map((x) => rect(x, 36, 24, 29, 5, glass, THIN)).join('') +
    circle(68, 96, 10, dark) +
    circle(130, 96, 10, dark),
);
export const rock = svg(
  shadow +
    path('M8 167 L18 92 L69 46 L135 53 L178 103 L191 163 L145 185 H52Z', c('metal-dark')) +
    path('M18 92 L69 46 L135 53 L97 111Z', metal, THIN) +
    path('M97 111 L135 53 L178 103 L191 163 L145 185Z', c('tyre-light'), THIN),
);
export const ladder = svg(
  [13, 68].map((x) => rect(x, 3, 17, 229, 6, metal, THIN)).join('') +
    Array.from({ length: 7 }, (_, i) => rect(25, 18 + i * 31, 48, 13, 5, white, THIN)).join(''),
  96,
  240,
);
export const pump = svg(
  shadow +
    path('M131 58 C192 69 151 158 179 158 Q196 158 184 64 L165 41', 'none') +
    rect(28, 15, 117, 166, 16, red) +
    rect(38, 28, 97, 62, 8, white) +
    line('M56 68 Q83 26 116 68', c('green'), 8) +
    line('M84 75 L106 48', dark, 5) +
    circle(84, 75, 6, dark) +
    rect(19, 166, 135, 21, 7, metal) +
    path('M78 104 Q38 145 79 150 Q121 144 78 104Z', yellow, THIN),
);
export const heart = svg(
  path('M100 175 Q-40 75 37 32 Q69 16 100 59 Q126 14 164 32 Q241 83 100 175Z', c('car')) + line('M38 71 Q41 51 59 51', white, 11),
);
export const ball = svg(
  circle(100, 100, 89, white, INK) +
    path('M100 60 L137 90 L121 133 H79 L63 90Z', dark) +
    [0, 72, 144, 216, 288]
      .map((a) => g(`rotate(${a} 100 100)`, path('M73 19 Q100 7 127 19 L100 34Z', dark, THIN) + line('M100 34 V60', dark, 5)))
      .join(''),
);
export const cone = (n: number) =>
  svg(
    path('M45 79 L98 185 L150 79Z', yellow) +
      circle(98, 71, 55, c(['pink', 'trunk', 'yellow'][n]), INK) +
      line('M68 56 Q75 37 96 37', white, 9) +
      circle(115, 22, 17, red, THIN),
  );
export const parcel = (n: number) =>
  svg(
    rect(17, 71, 166, 112, 11, c(['car', 'blue', 'yellow'][n])) +
      rect(9, 55, 182, 32, 8, c(['car-dark', 'blue-dark', 'yellow-dark'][n])) +
      rect(85, 55, 30, 128, 4, white, THIN) +
      path('M100 54 Q24 49 53 17 Q79 -3 100 54 Q129 -4 150 17 Q188 53 100 54Z', white, THIN),
  );
export const sparkle = svg(
  star(100, 88, 79, yellow, THIN) + star(167, 152, 29, c('lamp'), THIN) + star(35, 145, 23, white, THIN),
);
export const bird = svg(path('M8 94 Q44 44 101 106 Q158 44 192 94 Q132 70 101 151 Q72 73 8 94Z', white));
export const plane = svg(
  path('M9 112 L20 53 H46 L69 91 H155 Q191 92 194 117 Q191 132 140 132 H40Z', white) +
    path('M60 102 L81 32 H106 L98 101Z M92 126 L60 179 H93 L135 126Z', blue) +
    [118, 140, 162].map((x) => circle(x, 107, 6, glass, THIN)).join(''),
);
export const rocket = svg(
  path('M68 107 L27 151 V183 L85 150 M132 107 L173 151 V183 L115 150', red) +
    path('M68 145 Q48 57 100 6 Q152 57 132 145Z', white) +
    path('M72 48 Q82 18 100 6 Q123 24 128 48Z', red) +
    circle(100, 83, 23, glass, INK) +
    rect(65, 132, 70, 18, 6, blue) +
    `<g class="vo-exhaust">${path('M79 151 Q67 171 100 196 Q132 172 121 151Z', yellow, THIN)}</g>`,
);
export const locomotive = svg(
  rect(15, 77, 118, 78, 18, c('teal')) +
    rect(110, 27, 79, 132, 11, red) +
    rect(120, 40, 55, 54, 6, glass) +
    rect(97, 16, 101, 17, 5, yellow) +
    rect(38, 38, 27, 44, 6, dark) +
    rect(29, 31, 45, 17, 4, dark) +
    [50, 140].map((x) => circle(x, 157, 33, dark, INK) + circle(x, 157, 23, yellow, THIN)).join('') +
    line('M50 157 H140', metal, 10),
);
export const flower = svg(
  line('M100 180V93', c('green'), 12) +
    path('M98 150 Q37 142 30 106 Q90 104 98 150 M104 168 Q164 168 171 130 Q111 122 104 168', c('leaf-light'), THIN) +
    [0, 60, 120, 180, 240, 300].map((a) => g(`rotate(${a} 100 76)`, circle(100, 40, 21, c('pink'), THIN))).join('') +
    circle(100, 76, 23, yellow, THIN),
);

export const wheelRide = svg(
  shadow +
    path('M55 185 L100 84 L145 185Z', blue) +
    '<g class="vo-spokes">' +
    circle(100, 89, 75, 'none', INK) +
    circle(100, 89, 63, 'none', THIN) +
    Array.from({ length: 8 }, (_, i) =>
      g(
        `rotate(${45 * i} 100 89)`,
        line('M100 89V14', metal, 5) +
          g(
            `rotate(${-45 * i} 100 14)`,
            circle(100, 14, 15, glass, THIN) + rect(81, 14, 38, 19, 8, [red, yellow, c('teal'), c('pink')][i % 4], THIN),
          ),
      ),
    ).join('') +
    star(100, 89, 27, yellow, THIN) +
    '</g>',
);
export const cake = svg(
  shadow +
    rect(14, 86, 172, 91, 16, c('pink')) +
    rect(14, 124, 172, 18, 3, white, THIN) +
    path(
      'M14 102V89 Q14 75 29 75H171 Q186 75 186 89V101 Q169 121 152 101Q135 121 118 101Q101 121 84 101Q67 121 50 101Q31 121 14 102Z',
      c('cream'),
    ) +
    [54, 100, 146]
      .map(
        (x) =>
          rect(x - 6, 43, 12, 35, 3, blue, THIN) +
          g(`translate(${x} 40)`, '<g class="vo-flame">' + path('M0 0 Q-19 -5 1 -31 Q19 -6 0 0Z', yellow, THIN) + '</g>'),
      )
      .join(''),
);
export const goal = svg(
  rect(12, 40, 176, 139, 7, glass) +
    Array.from({ length: 7 }, (_, i) => line(`M${28 + i * 24} 42V178 M14 ${50 + 19 * i}H186`, white, 3)).join('') +
    line('M11 182V38H189V182', white, 11),
);
export const tent = svg(
  shadow +
    path('M6 180L91 25L147 43L195 178Z', yellow) +
    path('M91 25L153 180H6Z', c('roof')) +
    path('M45 180L89 68L118 180Z', dark) +
    line('M91 26V6', metal, 6) +
    path('M91 4L133 12L91 24Z', blue),
);
export const fish = svg(
  circle(62, 41, 12, glass, THIN) +
    circle(43, 15, 7, glass, THIN) +
    path('M153 98L194 54V163L153 126Z', yellow) +
    rect(6, 56, 154, 103, 50, yellow) +
    path('M87 56Q61 107 87 159H111Q85 107 111 56Z', white, THIN) +
    spot(40, 98) +
    path('M24 121Q39 137 52 121', 'none', THIN),
);
export const giraffe = svg(
  path('M95 185L109 60H162L176 185Z', yellow) +
    circle(126, 127, 11, c('trunk')) +
    circle(151, 161, 13, c('trunk')) +
    [85, 141].map((x) => line(`M${x} 49V16`, c('trunk'), 9) + circle(x, 14, 10, c('trunk'), THIN)).join('') +
    path('M152 57Q188 5 192 38Q194 75 152 76Z', yellow) +
    rect(46, 27, 118, 86, 39, yellow) +
    rect(13, 72, 109, 58, 27, c('cream')) +
    spot(89, 58) +
    spot(32, 92) +
    path('M60 106Q77 117 89 101', 'none', THIN),
);

export const wagon = (cargo: string, n: number) =>
  svg(
    rect(1, 147, 198, 12, 4, metal) +
      rect(8, 50, 184, 113, 15, [yellow, blue, red, c('teal')][n]) +
      rect(23, 65, 154, 79, 9, glass, THIN) +
      glyph(cargo, 100, 132, 67) +
      [52, 148].map((x) => circle(x, 174, 23, dark, THIN) + circle(x, 174, 11, metal)).join(''),
  );
