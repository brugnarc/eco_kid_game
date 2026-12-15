import { box, flat, group, oval, path, repeat } from './art';
import { breads, cart, crate } from './buildings';

// Comptoirs et arrière-boutiques fixes. Les personnages sont dans un calque
// séparé pour que leur réaction ne redessine pas les rayons.
const tiles = flat(box(0, 0, 1000, 500, 0, 'road-cream') +
  repeat(10, i => box(0, 30 * i, 1000, 3, 0, 'cream-edge')) +
  repeat(14, i => box(74 * i, 0, 3, 320, 0, 'cream-edge')));
const shelf = box(0, 68, 238, 15, 5, 'road-trunk') + flat(box(4, 70, 230, 4, 1, 'foot-bear'));
const buns = repeat(3, i => group(`translate(${78 * i + 6} 0)`,
  path('M4 66 Q-5 25 36 25 Q75 25 66 66Z', 'road-fur-cat') + path('M18 29 L28 40 M34 27 L44 38 M49 28 L59 39'))) + shelf;
const oven = path('M0 249 V129 C0 -22 250 -22 250 129 V249Z', 'road-roof') +
  flat(repeat(4, i => box(3, 125 + 36 * i, 244, 4, 1, 'road-roof-dark'))) +
  path('M21 221 V134 C21 8 229 8 229 134 V221Z', 'foot-bear-light') +
  repeat(9, i => group(`rotate(${i * 20 - 80} 125 136)`, path('M125 39 V64'))) +
  path('M44 219 V133 C44 40 206 40 206 133 V219Z', 'road-ink') +
  path('M83 214 Q51 187 86 136 Q84 164 102 170 Q99 133 135 103 Q126 147 155 167 L174 140 Q202 184 167 215Z', 'coral') +
  flat(path('M100 210 Q85 195 102 174 L117 190 L134 151 Q168 196 150 210Z', 'sun')) +
  box(28, 211, 194, 19, 7, 'road-metal-dark') + box(-4, 239, 258, 22, 6, 'road-trunk');
const counter = (color: string) => box(-6, 331, 1012, 173, 0, color) +
  box(-5, 326, 1010, 15, 4, 'foot-bear') + box(-5, 469, 1010, 33, 3, 'road-trunk') +
  flat(box(0, 474, 1000, 5, 0, 'foot-bear'));
const cloth = flat(repeat(20, i => box(50 * i, 342, 25, 125, 0, 'shine')) +
  repeat(3, i => box(0, 344 + i * 44, 1000, 22, 0, 'shine')));

export const bakery = tiles + box(39, 68, 245, 271, 10, 'foot-bear-light') +
  group('translate(42 80)', buns) + group('translate(42 155)', buns) +
  group('translate(72 215) scale(1.2)', breads) + group('translate(158 212) scale(1.2)', breads) +
  box(770, -14, 111, 130, 4, 'road-roof-dark') + group('translate(700 72)', oven) +
  group('rotate(-22 657 295)', box(646, 199, 18, 148, 8, 'foot-bear') + box(620, 104, 70, 119, 26, 'foot-bear-light') + path('M638 126 V191 M654 120 V194')) +
  counter('road-wall-rose') + cloth;

const products = ['lagoon', 'road-yellow', 'road-car', 'road-violet', 'road-blue'];
function aisle(offset: number) {
  return box(-8, -8, 257, 303, 6, 'lagoon-deep') +
    repeat(3, j => group(`translate(0 ${j * 90})`, repeat(6, i => {
      const color = products[(Math.floor(i / 2) + j + offset) % products.length];
      return group(`translate(${40 * i + 3} 0)`, j === 1
        ? box(3, 23, 29, 46, 8, color) + box(6, 15, 23, 10, 4, 'cream') + flat(box(4, 37, 27, 16, 1, 'cream'))
        : box(0, 10, 34, 57, 3, color) + flat(oval(17, 34, 11, 12, 'cream') + box(6, 53, 22, 4, 1, 'shine')));
    }) + shelf));
}
export const register = box(0, 100, 145, 32, 5, 'road-tyre-light') + box(55, 24, 21, 64, 3, 'road-metal') +
  box(7, 0, 120, 55, 9, 'road-tyre') + box(16, 8, 102, 39, 4, 'road-wall-mint') +
  group('translate(47 8) scale(.37)', cart) + path('M1 100 L17 68 H124 L143 100Z', 'road-metal') +
  repeat(4, i => box(16 + 28 * i, 79, 20, 12, 3, i === 3 ? 'road-green' : 'white')) +
  box(49, 111, 42, 9, 3, 'road-ink');
export const market = flat(box(0, 0, 1000, 500, 0, 'road-wall-mint')) +
  group('translate(32 54)', aisle(0)) + group('translate(730 54)', aisle(2)) +
  repeat(15, i => box(67 * i, -33, 67, 110, 22, i % 2 ? 'cream' : 'lagoon')) +
  group('translate(60 246) scale(1.4)', crate('road-car')) + group('translate(179 246) scale(1.4)', crate('sun')) +
  counter('road-metal') + flat(box(0, 349, 1000, 111, 1, 'road-metal-dark') +
    repeat(24, i => box(i * 43, 349, 5, 111, 1, 'road-metal')));

// Les deux tablettes centrales sont réservées aux produits à prendre.
export const groceries = market + box(167, 87, 666, 357, 16, 'lagoon-deep') +
  box(182, 101, 636, 321, 8, 'road-wall-mint') +
  repeat(2, i => group(`translate(0 ${i * 160})`, box(157, 241, 686, 24, 6, 'cream') +
    flat(box(161, 256, 678, 6, 2, 'road-metal-dark')))) +
  repeat(2, i => box(181 + i * 615, 442, 23, 30, 2, 'road-tyre-light'));

const eyes = repeat(2, i => group(`translate(${35 + i * 30} 44)`, oval(0, 0, 4, 6, 'road-ink') + flat(oval(1, -2, 1.8, 2, 'white'))));
// Le chien de berger du comptoir de la ferme.
export const farmer = '<g stroke-width="2.3">' +
  path('M10 100 Q12 65 50 65 Q88 65 90 100Z', 'road-green') +
  path('M22 78 L30 71 L39 85 H61 L70 71 L78 78 L72 90 V102 H28 V90Z', 'road-blue') +
  oval(34, 90, 2, 2, 'sun') + oval(66, 90, 2, 2, 'sun') +
  path('M19 48 C16 1 84 1 81 48 C86 91 14 91 19 48Z', 'foot-bear') +
  path('M22 22 C9 27 -3 56 7 64 Q20 73 25 51 L30 23Z M78 22 C91 27 103 56 93 64 Q80 73 75 51 L70 23Z', 'c-marron') +
  flat(path('M46 23 H54 L59 51 Q85 57 69 70 Q50 84 31 70 Q15 57 41 51Z', 'cream')) +
  eyes + oval(50, 55, 8, 5, 'road-tyre') + path('M45 65 V70 Q50 79 55 70 V65Z', 'bubble-1') +
  path('M50 59 V62 Q45 69 39 63 M50 62 Q55 69 61 63') +
  group('rotate(-6 50 22)', box(19, -11, 62, 33, 15, 'sun') + box(19, 7, 62, 11, 3, 'road-green') +
    oval(50, 20, 49, 6, 'sun') + path('M27 1 L30 -3 M34 1 L37 -3 M41 1 L44 -3')) +
  oval(20, 98, 11, 7, 'road-cream') + oval(80, 98, 11, 7, 'road-cream') + '</g>';

export function shopkeeper(hat: string): string {
  const baker = !!hat;
  const fur = baker ? 'foot-bear' : 'road-fur-cat';
  const ears = baker
    ? repeat(2, i => oval(21 + i * 58, 25, 13, 13, fur) + oval(21 + i * 58, 25, 7, 7, 'foot-bear-ear'))
    : path('M12 37 L15 5 L39 22 M61 22 L85 5 L88 37Z', fur) + flat(path('M19 30 L20 14 L31 23 M69 23 L80 14 L81 30Z', 'pig-light'));
  return `<g stroke-width="2.3">` +
    path('M13 100 Q16 63 50 61 Q84 63 87 100Z', baker ? 'white' : 'lagoon') +
    path('M23 70 L35 90 L50 78 L65 90 L77 70Z', baker ? 'coral' : 'cream') +
    ears + oval(50, 45, 39, 31, fur) + flat(oval(50, 58, 22, 15, 'road-cream') +
      oval(25, 55, 6, 3, 'foot-bear-ear') + oval(75, 55, 6, 3, 'foot-bear-ear')) + eyes +
    oval(50, 53, 5, 3, 'road-ink') + path('M50 54 V59 Q46 65 41 59 M50 59 Q54 65 59 59') +
    (baker ? group('translate(17 -31) scale(.66)', hat) : path('M7 51 L24 55 M7 62 L24 60 M93 51 L76 55 M93 62 L76 60')) +
    oval(20, 98, 11, 7, fur) + oval(80, 98, 11, 7, fur) + '</g>';
}
