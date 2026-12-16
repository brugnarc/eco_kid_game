import type { Surprise } from '../../content/voiture';
import * as P from './props';
import { details } from './landscape';
import { beast, type Art, c, circle, line, path, rect, art, THIN, INK } from './art';
import { herds, type Herd, type Trip } from './trip';
import type { Voyage } from './voyage';

export function populate(trip: Trip, v: Voyage) {
  trip.legs.forEach((leg, i) => {
    const event = v.events[i];
    if (!event || !(event in herds)) return;
    leg.items.push({ type: 'ducks', s: 43, herd: event as Herd });
    for (const it of leg.items) {
      // Laisser le passage libre jusqu'à la traversée du dernier petit.
      if (it.type === 'fire') it.s = 58;
      if (it.type === 'star' && it.s < 60) it.s += 84;
    }
  });
}

const eye = (x: number, y: number) => circle(x, y, 7, c('ink')) + circle(x - 2, y - 2, 2.4, c('line'));
const oval = (x: number, y: number, w: number, h: number, col: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c(col)}" ${THIN}/>`;
const wool = Array.from({ length: 10 }, (_, i) =>
  circle(122 + Math.cos(i * 0.628) * 48, 65 + Math.sin(i * 0.628) * 27, 24, c('line')),
).join('');
const bodies: Record<Herd, string> = {
  herisson:
    path(
      'M39 87 L40 45 L59 54 L67 25 L83 36 L103 11 L116 27 L143 9 L145 30 L176 21 L169 44 L195 48 L182 64 L198 82 L176 91 L183 105 Q112 128 39 100Z',
      c('trunk'),
    ) +
    line('M100 55 l11 -9 M130 78 l13 -10 M150 51 l9 -5 M156 95 l9 -6', c('fur-cat'), 6) +
    path('M12 85 Q35 83 48 56 Q69 31 85 61 Q98 78 90 89 Q114 104 146 110 Q53 127 12 85Z', c('cream')) +
    circle(78, 55, 11, c('fur-bear'), THIN) +
    eye(52, 73) +
    circle(68, 88, 7, c('pink')) +
    circle(13, 85, 10, c('tyre')) +
    line('M32 97 Q44 101 47 95', c('ink'), 3),
  moutons:
    oval(122, 65, 68, 47, 'line') +
    wool +
    oval(54, 75, 36, 35, 'tyre-light') +
    oval(88, 58, 18, 10, 'tyre') +
    circle(45, 76, 11, c('line')) +
    eye(42, 76) +
    circle(33, 50, 16, c('line'), THIN) +
    circle(58, 47, 18, c('line'), THIN) +
    line('M23 91 q12 9 23 0', c('line'), 3),
  tortue:
    path('M33 95 Q61 22 110 24 Q176 20 189 98Z', c('green')) +
    path('M83 47 L118 32 L146 57 L131 83 L91 81Z', c('teal-dark'), THIN) +
    oval(114, 98, 77, 18, 'yellow') +
    circle(36, 80, 30, c('leaf-light'), INK) +
    eye(28, 74) +
    line('M14 92 q12 9 23 0', c('ink'), 3),
  vache:
    rect(47, 32, 135, 76, 27, c('line')) +
    circle(122, 58, 20, c('tyre')) +
    circle(151, 82, 16, c('tyre')) +
    line('M177 52 Q198 65 191 91', c('ink'), 5) +
    path('M25 35 Q6 27 17 7 L43 29 M64 33 L87 7 Q96 30 77 40', c('yellow')) +
    rect(13, 26, 79, 71, 29, c('line')) +
    circle(39, 51, 16, c('trunk')) +
    eye(38, 51) +
    eye(68, 51) +
    rect(8, 68, 77, 34, 16, c('wall-rose')) +
    eye(29, 84) +
    eye(64, 84),
};
export function animal(id: Herd) {
  const width = { herisson: 1.75, moutons: 2.55, tortue: 1.9, vache: 3.75 }[id];
  return art(204, 140, width, bodies[id], false);
}
export const paw = art(36, 46, 0.4, rect(5, 3, 25, 39, 12, c('trunk'), THIN) + rect(2, 25, 31, 18, 8, c('tyre'), THIN), false);

const dog =
  rect(61, 89, 113, 77, 32, c('fur-bear')) +
  path('M157 111 Q183 90 186 58 Q215 123 161 143Z', c('fur-bear')) +
  [67, 139].map((x) => rect(x, 144, 26, 45, 11, c('fur-bear'))).join('') +
  circle(65, 85, 51, c('fur-bear'), INK) +
  oval(101, 83, 19, 45, 'trunk') +
  eye(45, 76) +
  oval(35, 110, 31, 20, 'cream') +
  eye(14, 101);
const squirrel =
  path('M98 171 C212 175 222 6 154 29 Q112 49 146 84 Q171 123 98 133Z', c('fur-cat')) +
  oval(93, 138, 39, 48, 'fur-cat') +
  oval(87, 146, 23, 31, 'cream') +
  path('M40 65L48 25L75 46L109 28L120 77Z', c('fur-cat')) +
  oval(78, 83, 42, 36, 'fur-cat') +
  eye(52, 79) +
  eye(91, 79) +
  eye(68, 99);
export const roadside: Partial<Record<Surprise, Art>> = {
  chien: art(200, 200, 2.1, dog),
  noix: art(200, 200, 1.9, squirrel),
  girafe: art(200, 200, 4.7, P.giraffe),
  copain: art(200, 184, 3.8, details['🦕']),
  lapin: art(200, 200, 2.5, P.friend(0), false),
  grenouille: art(200, 200, 1.9, oval(100, 156, 78, 27, 'green') + beast('grenouille', 100, 110, 61)),
  bonhomme: art(200, 184, 3, details['⛄']),
};
export const toy = art(200, 200, 0.79, P.ball);
export const nut = art(
  200,
  200,
  0.63,
  oval(100, 117, 65, 68, 'fur-bear') + rect(22, 41, 156, 56, 25, c('trunk')) + line('M100 58L114 9', c('trunk'), 14),
);
