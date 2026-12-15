import type { Place } from '../../content/courses';
import { box, flat, FOOD, group, oval, path, repeat, svg } from './art';

const tree = box(43, 48, 14, 43, 5, 'road-trunk') + path('M28 66 Q-2 53 18 32 Q13 14 35 15 Q52 -6 69 14 Q96 14 87 38 Q108 64 73 70Z', 'road-leaf')
  + flat(oval(50, 33, 30, 21, 'road-leaf-light'));

// Le tronc et le feuillage restent en place quand le fruit rejoint le panier.
export const fruitTree = svg(
  flat(oval(50, 115, 36, 7, 'shadow')) +
  path('M39 114 Q45 91 40 77 L25 62 L37 58 L51 74 L66 56 L75 62 L58 81 Q55 100 63 114Z', 'road-trunk') +
  path('M26 77 Q1 74 7 50 Q-1 29 20 24 Q23 8 38 11 Q54 -4 71 14 Q94 15 91 36 Q106 55 87 67 Q81 85 60 79 Q43 91 26 77Z', 'road-leaf') +
  flat(path('M12 47 Q6 32 25 28 Q27 12 41 16 Q55 3 68 19 Q86 18 85 34 Q96 49 75 54 Q59 68 37 58 Q18 66 12 47Z', 'road-leaf-light')
    + oval(29, 28, 7, 4, 'good-edge') + oval(73, 33, 5, 3, 'good-edge')),
  '0 0 100 124',
);
export const bird = path('M20 70 Q1 57 11 36 Q20 50 42 46 Q51 18 72 26 Q94 38 81 65 Q67 87 20 70Z', 'cream')
  + path('M52 27 Q45 14 58 15 Q63 2 70 15 Q84 12 77 27Z', 'road-car') + path('M81 36 L96 44 L82 49Z', 'sun')
  + oval(69, 37, 2, 2, 'road-ink') + path('M29 52 Q40 75 58 53', 'road-cream');
export const bee = oval(42, 33, 13, 17, 'white') + oval(61, 29, 11, 14, 'road-glass')
  + oval(50, 56, 32, 19, 'sun') + path('M36 40 Q31 55 36 72 M49 38 Q44 55 49 74') + oval(69, 52, 2, 2, 'road-ink') + path('M64 61 Q70 67 76 60');
const hive = repeat(4, i => box(30 - i * 6, 13 + 16 * i, 40 + 12 * i, 23, 12, 'sun')) + oval(50, 70, 10, 14, 'c-marron') + box(6, 82, 88, 9, 4, 'road-trunk');
const cow = oval(19, 43, 14, 10, 'white') + oval(81, 43, 14, 10, 'white')
  + path('M28 36 Q11 27 23 9 Q24 21 43 21 M72 36 Q89 27 77 9 Q76 21 57 21', 'coin-light') + box(20, 20, 60, 59, 23, 'white')
  + flat(oval(64, 41, 12, 16, 'road-fur-mask')) + oval(38, 42, 2, 3, 'road-ink') + oval(62, 42, 2, 3, 'white')
  + oval(50, 69, 32, 19, 'pig-light') + oval(39, 67, 2, 2, 'road-ink') + oval(61, 67, 2, 2, 'road-ink') + path('M43 76 Q50 81 57 76');

function shop(color: string, sign: string): string {
  return box(12, 29, 76, 62, 6, 'road-cream') + box(20, 51, 37, 30, 5, 'road-glass') + path('M38 52 V80') +
    box(66, 51, 16, 40, 4, 'road-trunk') + repeat(5, i => box(5 + i * 18, 19, 18, 26, 6, i % 2 ? 'cream' : color)) +
    group('translate(30 -4) scale(.4)', sign);
}

export const places: Record<Place, string> = {
  potager: path('M6 64 L24 36 H76 L94 64 V86 H6Z', 'road-trunk') +
    group('translate(2 7) scale(.58)', FOOD.carotte) + group('translate(41 17) scale(.55)', FOOD.laitue) +
    box(4, 63, 92, 26, 4, 'road-fur-cat') + path('M14 76 H86 M22 65 V87 M78 65 V87'),
  verger: tree + repeat(5, i => oval(24 + i * 13, i % 2 ? 26 : 48, 6, 6, 'road-car')),
  poulailler: box(18, 29, 64, 61, 3, 'road-fur-cat') + path('M8 36 L50 7 L92 36Z', 'road-roof') + box(30, 44, 40, 46, 16, 'c-marron') + group('translate(25 41) scale(.58)', bird),
  ruche: hive + group('translate(59 -4) scale(.42)', bee),
  ferme: path('M10 90 V38 L24 18 L50 8 L76 18 L90 38 V90Z', 'road-roof') + path('M4 40 L20 14 L50 4 L80 14 L96 40', 'road-roof-dark') +
    box(22, 38, 56, 52, 3, 'road-cream') + group('translate(22 36) scale(.56)', cow),
  boulangerie: shop('coral', FOOD.croissant),
  epicerie: shop('lagoon', FOOD.pomme),
};

export const chefHat = path('M23 77 L21 54 C-7 52 3 12 27 22 C34 -3 66 -3 73 22 C99 12 106 54 79 54 L77 77Z', 'white')
  + box(20, 64, 60, 18, 5, 'road-glass') + path('M41 58 L38 43 M59 58 L62 43');
export const book = box(12, 15, 76, 76, 9, 'road-roof-dark') + box(12, 9, 76, 74, 9, 'coral') + path('M26 11 V81') + group('translate(30 22) scale(.54)', chefHat);
export const arrow = path('M12 38 H54 V15 L94 50 L54 85 V62 H12Z', 'cream');
export const oven = box(5, 6, 90, 90, 17, 'road-roof') + box(14, 28, 72, 59, 15, 'road-ink') +
  repeat(3, i => oval(25 + i * 24, 18, 5, 5, 'sun')) + group('translate(20 30) scale(.6)', FOOD.pain);
const flower = repeat(5, i => group(`rotate(${72 * i} 0 0)`, oval(0, -6, 4, 5, 'cream'))) + oval(0, 0, 4, 4, 'sun');
const cloud = path('M0 26 Q-4 3 23 11 Q54 -24 73 11 Q107 5 100 30 H4Z', 'white');
const outdoors = flat(oval(856, 69, 43, 43, 'coin-light') + group('translate(112 52)', cloud) + group('translate(694 95) scale(.8)', cloud)
  + path('M0 169 Q150 50 380 175 Q620 48 770 175 Q900 69 1000 134 V500 H0Z', 'road-hill-far')
  + path('M0 142 Q200 215 420 166 Q660 124 1000 185 V500 H0Z', 'road-hill')
  + path('M0 207 Q250 138 630 204 Q840 213 1000 172 V500 H0Z', 'road-grass'));
const meadow = flat(repeat(24, i => group(`translate(${(i * 173 + 16) % 990} ${215 + i * 71 % 280}) scale(.7)`, i % 3 ? path('M-8 0 L-15 -13 L0 -6 L12 -17 L7 1Z', 'road-leaf-light') : flower)));
const village = outdoors + flat(path('M437 500 Q650 350 365 329 Q117 312 103 220 L164 220 Q170 277 415 280 Q760 284 587 500Z', 'road-walk')
  + path('M518 321 Q829 307 896 206 L845 206 Q807 267 498 286Z', 'road-walk')) + meadow;
const worktop = box(-10, 330, 1020, 182, 0, 'road-fur-cat') + flat(repeat(4, i => box(0, 341 + i * 44, 1000, 5, 1, 'skin-edge')));
const windowView = box(318, 44, 364, 256, 20, 'road-glass') + flat(group('translate(393 117)', cloud) + path('M322 244 Q437 164 677 246 V288 H322Z', 'road-hill')) + box(491, 45, 18, 248, 4, 'white') + box(308, 278, 384, 25, 9, 'cream');
const kitchen = flat(box(0, 0, 1000, 500, 0, 'road-wall-mint') + repeat(16, i => box(i * 64, 0, 29, 330, 0, 'good'))) +
  windowView + repeat(2, i => group(`translate(${i ? 754 : 51} 110)`, box(0, 62, 195, 15, 6, 'road-fur-cat') +
    repeat(3, j => group(`translate(${6 + 60 * j} 8) scale(.57)`, [FOOD.farine, FOOD.miel, FOOD.sucre][j])))) + worktop;

export function landscape(scene: Place | 'map' | 'kitchen'): string {
  let body: string;
  if (scene === 'map') body = village;
  else if (scene === 'verger') body = outdoors + meadow;
  else if (scene === 'kitchen') body = kitchen;
  else if (scene === 'epicerie' || scene === 'boulangerie') {
    body = kitchen + repeat(16, i => box(i * 64 - 10, -20, 64, 129, 25, i % 2 ? 'cream' : scene === 'epicerie' ? 'lagoon' : 'coral'));
  } else {
    body = outdoors + meadow + flat(repeat(20, i => box(i * 54 - 14, 195, 39, 106, 10, 'road-cream')) + box(0, 219, 1000, 23, 0, 'cream'))
      + group('translate(20 70) scale(2.4)', tree) + group('translate(778 115) scale(1.7)', tree);
    if (scene === 'potager') body += path('M36 470 L133 307 H867 L968 470Z', 'foot-bear') + box(36, 466, 932, 32, 4, 'road-fur-cat');
    if (scene === 'ferme') body += worktop;
  }
  return svg(body, '0 0 1000 500').replace('<svg ', '<svg preserveAspectRatio="none" class="co-land" ');
}

export const host: Record<Place, string> = {
  potager: path('M35 42 Q35 5 56 10 Q79 13 75 42 M77 36 Q116 48 78 71') +
    path('M39 59 L9 32 L5 40 L37 80Z', 'road-water') + box(31, 32, 50, 54, 9, 'road-water') +
    box(28, 29, 56, 9, 4, 'road-blue') + group('translate(56 60) scale(1.3)', flower),
  verger: tree, ruche: hive, poulailler: bird,
  ferme: cow, boulangerie: oven, epicerie: places.epicerie,
};
