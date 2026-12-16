import { cars, paints, stickers, wheels, worlds, traffic, type World, type Traffic } from '../../content/voiture';
import { art, rect, path, line, circle, c, THIN, INK, glyph, tyre, carFront, headFront, SCENERY, beast, type Art } from './art';
import { details } from './landscape';
import { UNICORN_HEAD } from './licorne';
import type { Log } from './voyage';

const peak =
  path('M4 175 L99 14 L196 175Z', c('metal-dark')) + path('M62 76 L99 14 L139 80 L114 70 L96 90 L79 69 Z', c('line'), THIN);
const beacon =
  path('M58 177 L75 52 H125 L142 177Z', c('line')) +
  path('M66 121 L71 83 H129 L134 121Z', c('car'), THIN) +
  rect(66, 33, 68, 31, 5, c('yellow')) +
  path('M56 34 L100 6 L144 34Z', c('car'));
const cabin =
  rect(23, 86, 154, 90, 8, c('trunk')) +
  path('M8 92 L100 16 L192 92Z', c('roof')) +
  rect(78, 116, 44, 60, 6, c('cream')) +
  [40, 132].map((x) => rect(x, 116, 27, 30, 4, c('yellow'), THIN)).join('');
const mill =
  path('M59 177 L79 56 H121 L141 177Z', c('cream')) +
  path('M56 65 L100 17 L144 65Z', c('roof')) +
  [45, 135, 225, 315].map((a) => `<g transform="rotate(${a} 100 74)">${rect(92, 4, 16, 70, 3, c('yellow'), THIN)}</g>`).join('') +
  circle(100, 74, 13, c('car'), INK);
const ship =
  path('M8 124 H192 L161 172 H43Z', c('trunk')) +
  line('M100 120V10', c('ink'), 6) +
  path('M93 19 L25 111 H93Z M108 32 L171 111 H108Z', c('cream')) +
  glyph('☠️', 69, 102, 34);
const special: Partial<Record<World, string>> = {
  champs: mill,
  bois: cabin,
  neige: cabin + path('M9 92 L100 16 L191 92 L150 82 L127 89 L103 66 L55 90Z', c('line')),
  mont: peak + path('M93 89 Q120 120 78 175 H122 Q153 110 93 89Z', c('water'), THIN),
  mer: beacon,
  pirate: ship,
  sable: path('M5 174 L107 22 L195 174Z', c('yellow')) + path('M107 22 L195 174 H130Z', c('yellow-dark'), THIN),
  dino: path('M4 173 L79 41 H126 L196 173Z', c('trunk')) + path('M52 91 L79 41 H126 L153 92 L118 68 L104 111 L87 72Z', c('lamp')),
  magie: `<g transform="translate(0 53)">${['car', 'yellow', 'green', 'blue', 'violet'].map((col, i) => line(`M${10 + i * 12} 109 a${90 - i * 12} ${90 - i * 12} 0 0 1 ${180 - i * 24} 0`, c(col), 14)).join('')}</g>`,
  lune: `<ellipse cx="100" cy="146" rx="96" ry="31" fill="${c('metal-dark')}" ${THIN}/><ellipse cx="100" cy="140" rx="76" ry="17" fill="${c('tyre-light')}"/>`,
};
export function scenery(id: World, n: number): Art {
  if (id === 'nuit') {
    const a = SCENERY[['tour1', 'maison1', 'tour2', 'maison2'][n]];
    return { ...a, svg: a.svg.replaceAll(c('glass'), c('yellow')).replaceAll(c('wall-blue'), c('violet-dark')) };
  }
  if (n === 0 && special[id]) return art(200, 184, 9, special[id]!);
  const icon = worlds[id][2 + ((n + 2) % 3)];
  const base = id === 'sable' && n === 3 ? `<ellipse cx="100" cy="164" rx="98" ry="15" fill="${c('water')}"/>` : '';
  return art(200, 184, n === 2 ? 5 : 6, base + (details[icon] ?? glyph(icon, 100, 154, 144)));
}

export function body(log: Log, carried = 0): Art {
  const id = log.car;
  const col = log.paint >= 0 ? paints[log.paint] : cars[id][2];
  const big = ['tracteur', 'monster', 'jeep', 'pelle'].includes(id);
  const van = ['bus', 'glace', 'colis', 'feu', 'secours', 'depanneuse'].includes(id);
  let svg = carFront.svg
    .replaceAll(c('car'), c(col))
    .replaceAll(c('car-dark'), c(col === 'metal' ? 'metal-dark' : col + '-dark'));
  if (id === 'ovni')
    svg =
      `<ellipse cx="120" cy="93" rx="116" ry="40" fill="${c(col)}" ${INK}/>` +
      [46, 82, 120, 158, 194].map((x) => circle(x, 103 - Math.abs(120 - x) / 6, 10, c('yellow'), THIN)).join('');
  if (van)
    svg +=
      rect(19, 48, 202, 72, 9, c(col)) +
      rect(32, 56, 176, 35, 6, c('glass'), THIN) +
      [55, 184].map((x) => circle(x, 106, 9, c('lamp'), THIN)).join('');
  if (big) svg += [3, 190].map((x) => tyre(x, 78, 47, 69)).join('');
  if (id === 'course') svg += rect(5, 54, 230, 18, 6, c('yellow')) + line('M104 79 V116 M136 79 V116', c('line'), 8);
  if (id === 'pelle') svg += path('M5 87 L22 131 H218 L235 87Z', c('yellow-dark'));
  if (id === 'depanneuse') svg += line('M183 92 L207 12 H228 V50', c('ink'), 8) + line('M228 50 q0 20 -14 5', c('metal-dark'), 8);
  if (id === 'feu') svg += line('M24 24 V124 M48 24 V124 M24 44 H48 M24 64 H48 M24 84 H48 M24 104 H48', c('metal-dark'), 6);
  if (['feu', 'secours', 'police'].includes(id))
    svg += rect(54, 48, 68, 16, 6, c('blue'), THIN) + rect(120, 48, 68, 16, 6, c('lamp'), THIN);
  if (id === 'jeep') svg += circle(120, 93, 33, c('tyre'), INK) + circle(120, 93, 22, c('metal'));
  if (id === 'tracteur') svg += rect(54, 84, 132, 52, 5, c('trunk')) + glyph('🌾🌾', 120, 114, 43);
  if (id === 'glace') svg += glyph('🍦', 188, 75, 67);
  if (id !== 'rouge' || log.badge) svg += glyph(log.badge ? stickers[log.badge] : cars[id][4], 120, 119, 35);
  if (carried > 0) {
    if (id === 'bus')
      svg +=
        beast('lapin', 72, 75, 13) +
        (carried > 1 ? beast('chat', 120, 75, 14) : '') +
        (carried > 2 ? '<g transform="translate(145 48) scale(.24)">' + UNICORN_HEAD + '</g>' : '');
    if (id === 'tracteur' && carried < 3) svg += glyph('🌾'.repeat(carried), 120, 80, 40);
    if (id === 'depanneuse' && carried < 3) svg += '<g transform="translate(54 59) scale(.55)">' + carFront.svg + '</g>';
  }
  return { ...carFront, svg: svg.replaceAll(c('tyre'), c(wheels[log.wheel])) };
}

export function specialCar(id: Traffic): Art {
  const col = c(paints[Object.keys(traffic).indexOf(id) % paints.length]);
  const driver = ['ami', 'jumeau', 'mariage', 'limo', 'taxi'].includes(id);
  const roof = driver
    ? path('M32 146 L51 74 Q55 60 100 60 Q145 60 149 74 L168 146Z', c('glass'))
    : rect(17, 44, 166, 138, 20, col) + rect(27, 55, 146, 91, 15, c('cream'));
  const mini = (y: number, paint: string) =>
    `<g transform="translate(49 ${y}) scale(.42)">${carFront.svg.replaceAll(c('car'), c(paint))}</g>`;
  const load =
    id === 'ami'
      ? '<g transform="translate(45 46) scale(.55)">' + UNICORN_HEAD + '</g>'
      : id === 'beton'
        ? circle(100, 94, 49, c('metal'), INK)
        : id === 'convoi'
          ? rect(34, 66, 132, 52, 10, c('glass')) + path('M35 68 L84 68 L35 116Z M165 68 H116 L165 116Z', col, THIN)
          : id === 'echelle'
            ? line('M55 27 V137 M145 27 V137 M55 45 H145 M55 69 H145 M55 93 H145 M55 117 H145', c('metal-dark'), 13)
            : id === 'jumeau'
              ? `<g transform="translate(49 61) scale(.51)">${headFront().svg}</g>`
              : id === 'porte'
                ? mini(14, 'blue') + mini(75, 'car')
                : id === 'ballons'
                  ? glyph('🎈🎈', 100, 108, 66) + glyph('🎈', 100, 75, 70)
                  : id === 'limo' || id === 'mariage' || id === 'taxi'
                    ? beast('chat', 100, 110, 25) + glyph(traffic[id][0], 100, 74, 62)
                    : glyph(traffic[id][0], 100, 132, id === 'fusee' ? 113 : 82);
  const trim =
    id === 'limo'
      ? rect(14, 145, 172, 46, 16, c('tyre')) + line('M25 165 H175', c('metal'), 6)
      : id === 'mariage'
        ? glyph('💗', 100, 181, 40)
        : id === 'surfer'
          ? rect(4, 10, 26, 183, 12, c('yellow'))
          : '';
  return art(
    200,
    218,
    id === 'limo' ? 3.65 : 3.2,
    tyre(20, 163, 36, 51) +
      tyre(144, 163, 36, 51) +
      roof +
      load +
      rect(9, 137, 182, 55, 16, col) +
      rect(68, 158, 64, 17, 7, c('tyre'), THIN) +
      [37, 163].map((x) => circle(x, 161, 13, c('yellow'), THIN)).join('') +
      trim +
      (id === 'chasse' ? path('M5 171 H195 V202 H5Z', c('metal-dark')) : ''),
  );
}
