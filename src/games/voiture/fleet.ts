import { cars, paints, wheels, type Car } from '../../content/voiture';
import { art, c, rect, circle, path, star, line, headFront, carFront, carBack, tyre, THIN, INK, beast, type Art } from './art';
import { UNICORN_HEAD } from './licorne';
import type { Log } from './voyage';

const paint = (log: Log) => c(log.paint < 0 ? cars[log.car][2] : paints[log.paint]);
const group = (transform: string, svg: string) => `<g transform="${transform}">${svg}</g>`;
const white = c('line'),
  glass = c('glass'),
  red = c('car'),
  yellow = c('yellow'),
  steel = c('metal'),
  dark = c('tyre');
const warning = (x: number, y: number) => rect(x, y, 68, 16, 6, c('blue'), THIN) + rect(x + 34, y, 34, 16, 5, red, THIN);
const beacon = (x: number, y: number) => rect(x, y, 19, 23, 8, c('lamp'), THIN) + circle(x + 6, y + 6, 3, yellow);
const cross = (x: number, y: number) => line(`M${x} ${y - 16} v32 M${x - 16} ${y} h32`, red, 13);
const shield =
  path('M0 -21 Q10 -14 22 -14 Q24 11 0 25 Q-24 11 -22 -14 Q-10 -14 0 -21Z', c('blue-dark'), THIN) + star(0, 0, 15, yellow);
const ice =
  path('M-16 0 H16 L0 33Z', yellow, THIN) +
  circle(0, -7, 19, c('pink'), THIN) +
  circle(0, -23, 14, white, THIN) +
  circle(2, -37, 6, red, THIN);
const packageBox =
  rect(-23, -21, 46, 42, 5, c('fur-cat'), THIN) + rect(-5, -21, 10, 19, 1, white, '') + line('M-16 10 h9', white, 4);
const ladder = (w: number) =>
  rect(0, 0, w, 23, 5, steel) +
  [...Array(Math.floor((w - 10) / 20))].map((_, i) => rect(8 + i * 20, 5, 12, 13, 2, c('tyre-light'), THIN)).join('');
const hook = line('M0 0 v36 q-1 20 -16 11 l-3 -8', c('ink'), 11) + line('M0 0 v36 q-1 20 -16 11 l-3 -8', steel, 5);
const bolt = path('M4 -24 L-20 4 H-3 L-11 24 L20 -6 H4 L15 -24Z', yellow, THIN);
const stripe = (x: number, y: number, w: number) =>
  rect(x, y, w, 12, 4, white, THIN) +
  Array.from({ length: Math.floor(w / 25) }, (_, i) => path(`M${x + 3 + i * 25} ${y + 11} l8 -10 h12 l-8 10Z`, red, '')).join('');
const badge = (log: Log, x: number, y: number, k = 1) =>
  group(
    `translate(${x} ${y}) scale(${k})`,
    [
      star(0, 0, 18, yellow, THIN),
      path('M0 17 Q-33 -5 -14 -15 Q-5 -19 0 -8 Q7 -19 15 -14 Q31 -3 0 17Z', red, THIN),
      bolt,
      ['car', 'yellow', 'green', 'blue']
        .map((col, i) => line(`M${-21 + 5 * i} 9 a${21 - i * 5} ${21 - i * 5} 0 0 1 ${42 - 10 * i} 0`, c(col), 5))
        .join(''),
    ][log.badge],
  );
const passenger = (i: number, x: number, y: number, r: number) =>
  i === 2 ? group(`translate(${x - r} ${y - r * 1.6}) scale(${r / 100})`, UNICORN_HEAD) : beast(i ? 'chat' : 'lapin', x, y, r);

export function wheel(x: number, y: number, r: number, log: Log, heavy = false) {
  const lugs = heavy
    ? Array.from({ length: 14 }, (_, i) =>
        group(`rotate(${(360 * i) / 14})`, rect(-8, -49, 16, 13, 3, c(wheels[log.wheel]), THIN)),
      ).join('')
    : '';
  return group(
    `translate(${x} ${y}) scale(${r / 50})`,
    `<g class="vo-rim">${lugs}${circle(0, 0, heavy ? 42 : 47, c(wheels[log.wheel]), INK)}${circle(0, 0, 27, heavy ? yellow : steel, INK)}${circle(0, 0, 11, c('metal-dark'), THIN)}${[0, 90, 180, 270].map((a) => group(`rotate(${a})`, circle(0, 19, 3.8, c('ink')))).join('')}</g>`,
  );
}
function face(x: number, y: number, size: number) {
  return `<g class="vo-driver">${group(`translate(${x - size / 2} ${y - size * 0.44}) scale(${size / 200})`, headFront().svg)}</g>`;
}

// Le profil de l'atelier sert aussi au plan de côté pendant les haltes.
export function profile(log: Log, people = 0, driver = true): string {
  const col = paint(log),
    id = log.car;
  const pilot = (x: number, y: number, size: number) => (driver ? face(x, y, size) : '');
  const rim = (x: number, r: number, heavy = false) => wheel(x, 211 - r, r, log, heavy);
  let shell = '',
    gear = '',
    tires = rim(87, 37) + rim(274, 37);
  const cab =
    path('M188 155 V62 Q188 45 205 45 H269 Q288 45 314 117 L335 132 V175 H190Z', col) +
    path('M201 115 V57 H267 Q281 57 300 115Z', glass, THIN) +
    pilot(246, 86, 101) +
    rect(198, 118, 124, 45, 7, col, THIN) +
    circle(321, 140, 10, yellow, THIN);
  switch (id) {
    case 'tracteur':
      shell =
        rect(59, 134, 242, 46, 10, c('green-dark')) +
        rect(74, 38, 120, 105, 14, col) +
        rect(85, 47, 98, 87, 9, glass, THIN) +
        pilot(149, 79, 99) +
        rect(60, 25, 148, 21, 8, col) +
        beacon(86, 4) +
        rect(245, 44, 15, 78, 5, dark) +
        rect(239, 38, 27, 14, 4, dark, THIN) +
        rect(187, 97, 128, 67, 13, col) +
        rect(285, 104, 27, 54, 6, dark, THIN) +
        circle(301, 118, 8, yellow) +
        line('M206 116 h47 M206 130 h47', c('green-dark'), 6) +
        path('M25 121 Q77 60 163 123 L153 141 Q83 96 40 136Z', col) +
        badge(log, 174, 138, 0.68);
      tires = rim(84, 62, true) + rim(272, 38, true);
      break;
    case 'bus':
      shell =
        rect(15, 35, 327, 145, 27, col) +
        rect(23, 51, 309, 70, 12, glass, THIN) +
        [0, 1, 2]
          .map((i) => rect(32 + i * 55, 59, 46, 56, 4, glass, THIN) + (people > i ? passenger(i, 54 + i * 55, 96, 19) : ''))
          .join('') +
        pilot(282, 85, 104) +
        rect(194, 52, 48, 124, 6, dark) +
        rect(201, 60, 34, 61, 6, glass, THIN) +
        line('M27 137 H188 M27 152 H188', dark, 6) +
        circle(327, 142, 8, yellow, THIN) +
        badge(log, 267, 140, 0.65);
      gear = rect(92, 23, 114, 20, 7, dark) + [116, 149, 182].map((x) => star(x, 33, 8, yellow)).join('');
      break;
    case 'feu':
    case 'glace':
    case 'colis':
    case 'secours':
      shell = rect(17, 44, 187, 136, 14, col) + cab + badge(log, 224, 142, 0.65);
      if (id === 'feu')
        gear =
          rect(34, 68, 147, 92, 8, steel) +
          line('M43 85 H170 M43 104 H170 M43 123 H170', c('metal-dark'), 6) +
          circle(144, 123, 30, red, INK) +
          circle(144, 123, 17, yellow, THIN) +
          group('translate(16 19)', ladder(202)) +
          warning(220, 28);
      if (id === 'secours')
        gear = rect(26, 55, 165, 83, 10, white, THIN) + cross(106, 98) + line('M35 147 H183', red, 10) + warning(223, 27);
      if (id === 'colis') gear = group('translate(102 98) scale(1.7)', packageBox) + line('M42 92 h16 M36 110 h26', white, 6);
      if (id === 'glace')
        gear =
          rect(32, 74, 151, 66, 8, glass) +
          Array.from({ length: 7 }, (_, i) => rect(24 + i * 24, 53, 24, 33, 8, i % 2 ? white : c('pink-dark'), THIN)).join('') +
          group('translate(107 47)', ice) +
          [60, 100, 140].map((x) => group(`translate(${x} 117) scale(.52)`, ice)).join('');
      break;
    case 'depanneuse':
      shell = rect(12, 133, 310, 47, 10, col) + cab + stripe(20, 139, 161);
      gear = beacon(223, 23) + path('M120 133 L64 52 H28 V30 H79 L184 133Z', yellow) + group('translate(46 52)', hook);
      break;
    case 'pelle':
      shell =
        rect(15, 145, 218, 61, 29, dark) +
        rect(26, 154, 193, 40, 19, c('metal-dark'), THIN) +
        rect(26, 102, 197, 54, 14, col) +
        rect(65, 36, 117, 89, 13, glass) +
        pilot(124, 82, 106) +
        rect(54, 24, 139, 20, 6, col) +
        badge(log, 94, 134, 0.8);
      gear =
        path('M152 133 L219 14 H251 L317 139 L298 151 L232 52 L190 145Z', col) +
        circle(232, 36, 11, steel, THIN) +
        path('M298 133 Q346 134 345 180 Q336 207 265 196 L284 177Z', col);
      tires = [56, 116, 176].map((x) => wheel(x, 175, 25, log)).join('');
      break;
    case 'ovni':
      shell =
        path('M83 125 Q82 23 177 23 Q263 23 269 125Z', glass) +
        pilot(178, 81, 140) +
        `<ellipse cx="176" cy="135" rx="157" ry="44" fill="${col}" ${INK}/>` +
        [66, 121, 176, 231, 286].map((x) => circle(x, 140, 12, yellow, THIN)).join('');
      tires = '';
      break;
    default: {
      const big = id === 'jeep' || id === 'monster',
        race = id === 'course';
      shell =
        path(big ? 'M45 147 V59 Q45 44 66 44 H219 L273 114 H316 V163 H45Z' : 'M64 143 Q79 48 168 48 Q228 48 277 129Z', glass) +
        pilot(173, 88, 125) +
        path(race ? 'M14 101 L278 121 L342 155 V176 H25Z' : 'M22 124 Q27 105 74 105 H260 Q335 105 338 166 L322 178 H32Z', col) +
        circle(319, 134, 10, yellow, THIN) +
        badge(log, 173, 141);
      if (id === 'jeep') gear = rect(17, 69, 34, 90, 13, dark) + rect(52, 30, 168, 17, 5, col) + line('M116 50 v52', dark, 7);
      if (id === 'monster') gear = group('translate(179 123) scale(1.4)', bolt);
      if (id === 'police')
        gear = warning(142, 31) + rect(122, 109, 103, 63, 7, white, THIN) + group('translate(173 140)', shield);
      if (race) gear = rect(29, 63, 13, 58, 4, dark) + rect(6, 54, 91, 16, 6, col) + boltMark(240, 139);
      if (big) tires = rim(81, id === 'jeep' ? 46 : 65, true) + rim(277, id === 'jeep' ? 46 : 65, true);
    }
  }
  return `<svg class="vo-profile" viewBox="0 0 360 224" aria-hidden="true"><ellipse cx="180" cy="208" rx="153" ry="10" fill="var(--shadow-strong)"/><g class="vo-cab">${shell}${gear}</g>${tires}</svg>`;
}
const boltMark = (x: number, y: number) => group(`translate(${x} ${y}) scale(.8)`, bolt);

const high: Car[] = ['bus', 'tracteur', 'pelle', 'secours', 'feu', 'glace', 'colis', 'depanneuse', 'jeep'];
export const tall = (id: Car) => high.includes(id);
export function cabin(log: Log): Art {
  const id = log.car,
    col = paint(log);
  if (!tall(id)) return carBack;
  const tractor = id === 'tracteur';
  const x = tractor ? 57 : 29;
  return art(
    240,
    238,
    2.7,
    rect(x, 33, 240 - 2 * x, 143, 12, col) +
      rect(x + 9, 43, 222 - 2 * x, 109, 10, glass, THIN) +
      rect(x - 10, 23, 260 - 2 * x, 22, 9, col) +
      (tractor ? beacon(66, 2) + rect(197, 34, 17, 127, 7, dark) + rect(191, 28, 29, 14, 5, dark) : '') +
      (id === 'bus' ? rect(70, 12, 100, 26, 6, dark) + [93, 120, 147].map((k) => star(k, 25, 9, yellow)).join('') : '') +
      (id === 'secours' || id === 'feu' ? warning(86, 7) : '') +
      (id === 'pelle' || id === 'depanneuse' ? beacon(46, 2) : ''),
    false,
  );
}

export function rear(log: Log, carried: number): Art {
  const id = log.car,
    col = paint(log);
  let svg =
    tyre(20, 176, 43, 58) +
    tyre(177, 176, 43, 58) +
    rect(23, 131, 194, 81, 12, col) +
    rect(17, 199, 206, 16, 5, steel) +
    [42, 198].map((x) => circle(x, 181, 11, red, THIN)).join('');
  switch (id) {
    case 'tracteur':
      svg =
        rect(45, 136, 150, 76, 15, col) +
        tyre(3, 111, 59, 123) +
        tyre(178, 111, 59, 123) +
        rect(3, 104, 63, 20, 6, col) +
        rect(174, 104, 63, 20, 6, col) +
        path('M120 147 L146 189 H94Z', c('lamp')) +
        line('M120 196 v32', dark, 12) +
        [34, 206].map((x) => circle(x, 137, 9, red, THIN)).join('');
      if (carried > 0 && carried < 3)
        svg +=
          rect(43, 182, 154, 51, 6, c('trunk')) +
          Array.from(
            { length: carried },
            (_, i) =>
              rect(51 + i * 69, 157, 66, 49, 6, yellow) + line(`M${70 + i * 69} 160 v44 M${98 + i * 69} 160 v44`, c('trunk'), 4),
          ).join('') +
          line('M48 211 H192', c('fur-bear'), 10);
      break;
    case 'bus':
      svg +=
        rect(41, 125, 158, 50, 5, glass) +
        [0, 1, 2]
          .map((i) => rect(46 + i * 50, 130, 48, 40, 5, glass, THIN) + (i < carried ? passenger(i, 70 + i * 50, 157, 15) : ''))
          .join('') +
        line('M64 186 H176', dark, 6);
      break;
    case 'pelle':
      svg =
        tyre(4, 142, 56, 92) +
        tyre(180, 142, 56, 92) +
        rect(27, 128, 186, 69, 11, col) +
        stripe(46, 153, 148) +
        path('M179 192 L194 56 L215 48 L227 151 L207 190Z', col) +
        circle(205, 68, 9, steel, THIN);
      break;
    case 'feu':
      svg +=
        rect(55, 140, 124, 53, 7, steel) +
        circle(120, 165, 23, red, INK) +
        circle(120, 165, 12, yellow, THIN) +
        group('translate(46 192) rotate(-90)', ladder(151));
      break;
    case 'secours':
      svg += rect(65, 132, 110, 66, 6, white, THIN) + cross(120, 164);
      break;
    case 'jeep':
      svg += circle(120, 166, 43, dark, INK) + circle(120, 166, 25, steel, THIN);
      break;
    case 'colis':
      svg += group('translate(120 163)', packageBox);
      break;
    case 'glace':
      svg +=
        group('translate(120 168) scale(.84)', ice) +
        [0, 1, 2, 3, 4, 5].map((i) => rect(28 + i * 31, 118, 31, 24, 7, i % 2 ? white : col, THIN)).join('');
      break;
    case 'depanneuse':
      svg += stripe(31, 137, 178) + path('M174 193 L186 48 H231 V68 H209 L207 193Z', yellow) + group('translate(223 64)', hook);
      if (carried > 0 && carried < 3) svg += group('translate(54 144) scale(.55)', carFront.svg);
  }
  if (log.badge) svg += badge(log, 120, log.car === 'tracteur' ? 132 : 209, 0.55);
  return art(240, 238, 2.7, svg.replaceAll(dark, c(wheels[log.wheel])), false);
}
