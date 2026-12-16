// Tous les dessins du jeu, en SVG par pièces, dans la famille du dragon : contour brun épais,
// formes rondes, couleurs --road-* de theme.css. Les véhicules se voient de derrière (même sens)
// ou de face (en face) ; le bas du dessin est posé sur la route.
// Servent tels quels dans la page, ou transformés en images pour le canvas (sprites.ts).

import { visits, type Visit } from '../../content/voiture';
import { Dragon, DRAGON_COLORS as D } from '../../mascot/dragon';
import type { Kind } from './drive';
import { UNICORN_HEAD } from './licorne';
import type { PlaceId } from './trip';

export interface Art {
  w: number;
  h: number;
  svg: string;
  /** Largeur réelle sur la route, en mètres. */
  m: number;
}

const c = (name: string) => `var(--road-${name})`;
const INK = `stroke="${c('ink')}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const THIN = `stroke="${c('ink')}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, stroke = INK) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${stroke}/>`;
const circle = (x: number, y: number, r: number, fill: string, stroke = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${stroke}/>`;
const path = (d: string, fill: string, stroke = INK) => `<path d="${d}" fill="${fill}" ${stroke}/>`;
const line = (d: string, color: string, w: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;
const star = (x: number, y: number, r: number, fill: string, stroke = '') => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.5 : r;
    return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`;
  });
  return `<path d="M${pts.join(' L')} Z" fill="${fill}" ${stroke}/>`;
};

/** Un pneu vu de derrière, avec ses crampons. */
const tyre = (x: number, y: number, w: number, h: number) =>
  rect(x, y, w, h, Math.min(w, h) * 0.32, c('tyre')) +
  Array.from({ length: Math.floor((h - 16) / 12) }, (_, i) => line(`M${x + w * 0.28} ${y + 13 + i * 12} h${w * 0.44}`, c('tyre-light'), 4)).join('');

type Beast = 'chat' | 'ours' | 'grenouille' | 'lapin' | 'raton';
const FUR: Record<Beast, string> = {
  chat: c('fur-cat'), ours: c('fur-bear'), grenouille: c('fur-frog'), lapin: c('cream'), raton: c('fur-grey'),
};

/** Une petite tête d'animal (rayon r) : conducteurs et passagers. */
function beast(kind: Beast, x: number, y: number, r: number): string {
  const f = FUR[kind];
  const k = r / 20;
  const ears: Record<Beast, string> = {
    chat: path('M-18 -6 L-17 -26 L-4 -17 Z M18 -6 L17 -26 L4 -17 Z', f, THIN),
    ours: circle(-14, -15, 7, f, THIN) + circle(14, -15, 7, f, THIN),
    grenouille: circle(-10, -17, 8, f, THIN) + circle(10, -17, 8, f, THIN),
    lapin: `<ellipse cx="-8" cy="-27" rx="5.5" ry="14" fill="${f}" ${THIN}/><ellipse cx="8" cy="-27" rx="5.5" ry="14" fill="${f}" ${THIN}/>`,
    raton: path('M-18 -8 L-15 -25 L-4 -17 Z M18 -8 L15 -25 L4 -17 Z', f, THIN),
  };
  const mask = kind === 'raton' ? `<ellipse cx="-8" cy="-2" rx="8.5" ry="6.5" fill="${c('fur-mask')}"/><ellipse cx="8" cy="-2" rx="8.5" ry="6.5" fill="${c('fur-mask')}"/>` : '';
  const ey = kind === 'grenouille' ? -17 : -3;
  const eyes = [-8, 8].map((ex) => circle(ex * (kind === 'grenouille' ? 1.25 : 1), ey, 4.2, 'var(--white)') + circle(ex * (kind === 'grenouille' ? 1.25 : 1), ey, 2.6, c('tyre'))).join('');
  return `<g transform="translate(${x} ${y}) scale(${k})">${ears[kind]}
<ellipse rx="20" ry="17.5" fill="${f}" ${THIN}/>${mask}${eyes}
<ellipse cx="0" cy="4" rx="2.8" ry="2" fill="${c('ink')}"/>${line('M-6 8 Q0 13 6 8', c('ink'), 2.4)}
${circle(-14, 5, 3.2, 'var(--pig)')}${circle(14, 5, 3.2, 'var(--pig)')}</g>`;
}

const shadow = (w: number, h: number) => `<ellipse cx="${w / 2}" cy="${h - 7}" rx="${w / 2 - 2}" ry="9" fill="var(--shadow-strong)"/>`;
const art = (w: number, h: number, m: number, svg: string, ground = true): Art => ({ w, h, m, svg: (ground ? shadow(w, h) : '') + svg });

/** Bandes rouges et blanches en biais (arrière des camions). */
const chevrons = (id: string, x: number, y: number, w: number, h: number, a: string, b: string) =>
  `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath><g clip-path="url(#${id})">
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${a}"/>${Array.from({ length: 8 }, (_, i) => {
    const step = w / 6;
    const px = x + (i - 1) * step;
    return `<path d="M${px} ${y + h} l${step / 2} ${-h} h${step / 2} l${-step / 2} ${h} Z" fill="${b}"/>`;
  }).join('')}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" ${INK}/>`;

// ---------- Même sens que nous : vus de derrière ----------

const tracteur = art(220, 224, 3.1, `
${path('M150 64 V14 q0 -6 8 -6 h4 V64 Z', c('metal-dark'), THIN)}
${tyre(8, 96, 54, 120)}${tyre(158, 96, 54, 120)}
${rect(66, 152, 88, 22, 8, c('tyre-light'))}
${path('M72 46 Q74 36 84 36 H136 Q146 36 148 46 L156 122 H64 Z', c('green'))}
${path('M82 48 H138 L143 100 H77 Z', c('glass'))}
${beast('ours', 110, 84, 19)}
${path('M78 68 Q110 54 142 68 Q136 60 126 60 Q122 46 110 46 Q98 46 94 60 Q84 60 78 68Z', c('yellow'), THIN)}
${rect(62, 22, 96, 18, 9, c('car'))}
${path('M10 108 Q12 82 40 82 H70 V116 H60 Q58 100 36 102 Q22 102 10 108Z', c('green-dark'))}
${path('M210 108 Q208 82 180 82 H150 V116 H160 Q162 100 184 102 Q198 102 210 108Z', c('green-dark'))}
${rect(62, 112, 96, 48, 12, c('green'))}
${path('M110 120 L130 152 H90 Z', c('lamp'), THIN)}${path('M110 133 L118 146 H102 Z', c('yellow'), '')}
${circle(74, 126, 7, c('lamp'), THIN)}${circle(146, 126, 7, c('lamp'), THIN)}
${rect(102, 160, 16, 22, 5, c('metal-dark'), THIN)}`);

const poubelle = art(220, 244, 3.1, `
${tyre(22, 192, 44, 46)}${tyre(154, 192, 44, 46)}
${rect(50, 6, 30, 18, 8, c('yellow'), THIN)}${rect(140, 6, 30, 18, 8, c('yellow'), THIN)}
${path('M14 44 Q14 20 38 20 H182 Q206 20 206 44 V206 H14 Z', c('teal'))}
${path('M24 46 Q24 30 40 30 H180 Q196 30 196 46 V58 H24 Z', c('teal-dark'), '')}
<g fill="none">${line('M52 44 h30 M138 44 h30', c('teal'), 6)}</g>
${path('M40 74 H180 L190 160 H30 Z', c('tyre'))}
${circle(64, 140, 24, c('violet'), INK)}${path('M56 118 l8 -12 l8 12 Z', c('violet-dark'), THIN)}
${circle(158, 142, 22, c('green'), INK)}${path('M150 122 l8 -11 l8 11 Z', c('green-dark'), THIN)}
${beast('raton', 111, 118, 27)}
${path('M78 158 Q82 140 94 144 L98 158 Z M144 158 Q140 140 128 144 L124 158 Z', c('fur-grey'), THIN)}
${rect(26, 152, 168, 20, 8, c('teal'))}
${chevrons('vo-c1', 18, 176, 184, 26, c('line'), c('car'))}
${circle(32, 162, 7, c('lamp'), THIN)}${circle(188, 162, 7, c('lamp'), THIN)}
${line('M6 84 V150 M214 84 V150', c('ink'), 11)}${line('M6 84 V150 M214 84 V150', c('yellow'), 5)}`);

const bus = art(220, 250, 3.2, `
${tyre(24, 198, 42, 46)}${tyre(154, 198, 42, 46)}
${path('M12 50 Q12 10 52 10 H168 Q208 10 208 50 V212 H12 Z', c('yellow'))}
${path('M12 160 H208 V212 H12 Z', c('yellow-dark'))}
${rect(70, 18, 80, 20, 8, c('tyre'), THIN)}${star(110, 28, 8, c('yellow'))}${star(90, 28, 6, c('yellow'))}${star(130, 28, 6, c('yellow'))}
${path('M28 62 Q28 48 44 48 H176 Q192 48 192 62 V132 H28 Z', c('glass'))}
${beast('chat', 62, 110, 24)}${beast('lapin', 110, 112, 23)}${beast('grenouille', 158, 110, 24)}
${path('M26 130 H194 V144 H26 Z', c('yellow'))}
${line('M30 152 h160', c('line'), 6)}
${circle(32, 178, 11, c('lamp'), THIN)}${circle(188, 178, 11, c('lamp'), THIN)}
${rect(80, 168, 60, 24, 6, c('cream'), THIN)}${circle(100, 180, 5, c('blue'))}${circle(120, 180, 5, c('lamp'))}
${rect(8, 202, 204, 16, 8, c('metal-dark'))}`);

const pompiers = art(220, 250, 3.2, `
${tyre(22, 198, 44, 46)}${tyre(154, 198, 44, 46)}
${rect(34, 12, 36, 24, 10, c('blue'))}${rect(150, 12, 36, 24, 10, c('blue'))}
${circle(46, 20, 4, 'var(--shine)')}${circle(162, 20, 4, 'var(--shine)')}
${line('M92 8 V36 M128 8 V36 M92 18 H128', c('ink'), 12)}${line('M92 8 V36 M128 8 V36 M92 18 H128', c('metal'), 6)}
${path('M12 54 Q12 32 34 32 H186 Q208 32 208 54 V210 H12 Z', c('car'))}
${path('M22 56 Q22 42 36 42 H184 Q198 42 198 56 V62 H22 Z', c('car-light'), '')}
${rect(52, 66, 116, 92, 10, c('metal'))}
${[82, 98, 114, 130, 146].map((y) => line(`M60 ${y} h100`, c('metal-dark'), 4)).join('')}
${circle(110, 112, 30, c('yellow'), INK)}${circle(110, 112, 19, c('cream'), THIN)}
${path('M110 97 q14 15 8 22 q-8 8 -16 0 q-5 -7 2 -13 q3 4 4 1 Z', c('lamp'), '')}
${line('M30 72 V150 M190 72 V150', c('ink'), 13)}${line('M30 72 V150 M190 72 V150', c('metal'), 6)}
${chevrons('vo-c2', 18, 166, 184, 32, c('yellow'), c('car-dark'))}
${rect(8, 202, 204, 16, 8, c('metal'))}
${circle(30, 210, 6, c('lamp'))}${circle(190, 210, 6, c('lamp'))}`);

// ---------- En face : vus de devant ----------

const auto = (color: string, who: Beast) => art(200, 168, 2.6, `
${tyre(18, 116, 36, 46)}${tyre(146, 116, 36, 46)}
${path('M42 76 Q48 14 70 12 H130 Q152 14 158 76 Z', c(color))}
${path('M54 72 Q58 26 74 24 H126 Q142 26 146 72 Z', c('glass'))}
${beast(who, 100, 56, 21)}
${path('M78 72 Q80 60 100 60 Q120 60 122 72 Z', c('tyre'), THIN)}
${rect(20, 56, 20, 16, 7, c(color), THIN)}${rect(160, 56, 20, 16, 7, c(color), THIN)}
${path('M12 112 Q12 72 42 70 H158 Q188 72 188 112 V128 Q188 138 176 138 H24 Q12 138 12 128 Z', c(color))}
${line('M46 80 Q100 72 154 80', 'var(--shine)', 6)}
${circle(42, 102, 15, c('cream'), INK)}${circle(158, 102, 15, c('cream'), INK)}
${circle(38, 98, 5, 'var(--white)')}${circle(154, 98, 5, 'var(--white)')}
${path('M72 104 Q100 124 128 104 Q126 126 100 126 Q74 126 72 104 Z', c('tyre'), THIN)}
${rect(16, 128, 168, 15, 7, c('metal'))}`);

const camion = art(210, 226, 3.1, `
${tyre(20, 174, 40, 46)}${tyre(150, 174, 40, 46)}
${rect(14, 8, 182, 150, 16, c('cream'))}${line('M28 22 h154', c('pink'), 10)}
${path('M28 70 Q28 46 52 46 H158 Q182 46 182 70 V190 H28 Z', c('violet'))}
${path('M42 74 Q42 60 56 60 H154 Q168 60 168 74 V116 H42 Z', c('glass'))}
${beast('chat', 105, 98, 22)}
${rect(6, 78, 18, 34, 7, c('violet-dark'), THIN)}${rect(186, 78, 18, 34, 7, c('violet-dark'), THIN)}
${path('M40 114 H170 V126 H40 Z', c('violet'))}
${circle(52, 150, 14, c('cream'), INK)}${circle(158, 150, 14, c('cream'), INK)}
${rect(78, 138, 54, 30, 8, c('tyre'), THIN)}${line('M88 148 h34 M88 158 h34', c('metal'), 4)}
${rect(20, 178, 170, 18, 9, c('metal'))}`);

// ---------- La voiture du dragon : le pare-brise derrière lui, la carrosserie devant ----------

export const CAR_W = 240;
export const CAR_M = 2.7;
export const carBack = art(CAR_W, 150, CAR_M, `
${path('M44 96 Q50 22 74 18 H166 Q190 22 196 96 Z', c('glass'))}
${path('M66 84 L86 28 H104 L82 84 Z', 'var(--shine)', '')}
${rect(98, 6, 44, 16, 7, c('tyre'), THIN)}`);

export const carFront = art(CAR_W, 150, CAR_M, `
${tyre(22, 94, 42, 52)}${tyre(176, 94, 42, 52)}
${path('M22 74 L14 34 Q36 40 52 64 Z M218 74 L226 34 Q204 40 188 64 Z', c('yellow'))}
${path('M14 104 Q14 62 50 58 Q120 48 190 58 Q226 62 226 104 V112 Q226 124 212 124 H28 Q14 124 14 112 Z', c('car'))}
${path('M44 58 Q50 78 120 78 Q190 78 196 58 Q120 47 44 58Z', c('car-dark'))}
${line('M36 84 Q120 92 204 84', c('car-light'), 6)}
${circle(46, 98, 14, c('lamp'), INK)}${circle(194, 98, 14, c('lamp'), INK)}
${circle(42, 94, 5, c('yellow'))}${circle(190, 94, 5, c('yellow'))}
${rect(86, 92, 68, 25, 7, c('cream'), THIN)}${star(120, 105, 10, c('yellow'), THIN)}
${rect(10, 116, 220, 15, 7, c('metal'))}
${circle(78, 136, 7, c('metal-dark'), THIN)}${circle(162, 136, 7, c('metal-dark'), THIN)}`, false);

const DINK = `stroke="${D.outline}" stroke-width="3.5" stroke-linejoin="round"`;
/** La tête du dragon vue de dos (même repère que la vraie : viewBox 0 0 200 150). */
export const headBack: Art = {
  w: 200, h: 150, m: 0,
  svg: `
<path d="M58 132 Q30 96 8 104 Q16 116 14 130 Q30 126 40 144 Z M142 132 Q170 96 192 104 Q184 116 186 130 Q170 126 160 144 Z" fill="${D.wing}" ${DINK}/>
<ellipse cx="100" cy="146" rx="46" ry="26" fill="${D.body}" ${DINK}/>
<path d="M62 44 Q48 18 64 12 Q66 30 78 38 Z M138 44 Q152 18 136 12 Q134 30 122 38 Z" fill="${D.horn}" ${DINK}/>
<ellipse cx="100" cy="78" rx="60" ry="50" fill="${D.body}" ${DINK}/>
<path d="M54 60 Q64 40 84 34" fill="none" stroke="${D.bodyLight}" stroke-width="8" stroke-linecap="round"/>
<path d="M86 40 L100 10 L114 40 Q100 46 86 40Z M86 74 L100 46 L114 74 Q100 80 86 74Z M88 106 L100 80 L112 106 Q100 112 88 106Z" fill="${D.spike}" ${DINK}/>`,
};

/** La tête du dragon de face, prise dans la vraie mascotte. */
let portrait: Art | undefined;
export function headFront(): Art {
  if (portrait) return portrait;
  const d = new Dragon();
  d.setMouth('grin');
  const g = d.parts.head.cloneNode(true) as SVGGElement;
  g.removeAttribute('style');
  g.querySelectorAll('[data-part^="lid"]').forEach((el) => el.remove());
  g.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style'));
  const body = `<path d="M58 132 Q30 96 8 104 Q16 116 14 130 Q30 126 40 144 Z M142 132 Q170 96 192 104 Q184 116 186 130 Q170 126 160 144 Z" fill="${D.wing}" ${DINK}/><ellipse cx="100" cy="146" rx="46" ry="26" fill="${D.body}" ${DINK}/>`;
  const svg = body + g.innerHTML;
  d.destroy();
  return portrait = { w: 200, h: 150, m: 0, svg };
}

// ---------- Surprises ----------

const duck = (body: string, dark: string) => `
${line('M56 92 v12 h-9 M72 92 v12 h-9', c('lamp'), 6)}
${path('M34 58 Q30 96 66 96 Q104 96 110 54 Q94 66 78 58 Q62 48 56 56 Z', body)}
${path('M62 70 Q78 88 96 70 Q84 64 62 70Z', dark, THIN)}
${path('M24 40 L2 46 Q8 56 28 52 Z', c('lamp'))}
${circle(40, 38, 22, body, INK)}${circle(34, 34, 5, c('ink'))}${circle(33, 32, 1.8, 'var(--white)')}`;
const maman: Art = art(114, 108, 1.75, duck(c('line'), c('metal')) + path('M28 18 Q40 4 54 18 Q62 22 60 28 Q40 16 24 26 Q22 20 28 18Z', c('pink'), THIN));
const caneton: Art = art(114, 108, 1.1, duck(c('yellow'), c('yellow-dark')));

const etoile: Art = art(120, 130, 1.9, `${star(60, 58, 54, c('yellow'), INK)}${star(60, 58, 36, 'var(--coin-light)')}
${circle(48, 54, 5, c('ink'))}${circle(72, 54, 5, c('ink'))}${line('M50 66 Q60 76 70 66', c('ink'), 4.5)}`);

const BOW = ['car', 'lamp', 'yellow', 'green', 'blue', 'violet'];
const arc: Art = art(400, 210, 17, `${BOW.map((n, i) => `<path d="M${12 + i * 13} 196 A${188 - i * 13} ${176 - i * 13} 0 0 1 ${388 - i * 13} 196" fill="none" stroke="${c(n)}" stroke-width="14"/>`).join('')}
${[[40, 190], [360, 190]].map(([x, y]) => `<g fill="var(--white)">${[[-26, 6, 18], [0, -8, 24], [26, 6, 18]].map(([dx, dy, r]) => circle(x + dx, y + dy, r, 'var(--white)')).join('')}</g>`).join('')}`, false);

// ---------- Le décor ----------

const win = (x: number, y: number, w = 30, hh = 32) => rect(x, y, w, hh, 6, c('glass'), THIN) + line(`M${x + w / 2} ${y} v${hh} M${x} ${y + hh / 2} h${w}`, c('ink'), 2.6);
const house = (wall: string, roof: string, roofDark: string) => art(220, 214, 9, `
${rect(150, 22, 24, 50, 4, c('cream'))}
${rect(28, 92, 164, 114, 6, c(wall))}
${path('M8 98 L96 18 Q110 8 124 18 L212 98 Q214 106 204 106 H16 Q6 106 8 98Z', c(roof))}
${line('M30 100 H190', c(roofDark), 6)}
${win(46, 122)}${win(144, 122)}
${path('M92 206 V148 Q92 130 110 130 Q128 130 128 148 V206 Z', c(roofDark))}${circle(120, 170, 4, c('yellow'))}
${circle(110, 66, 15, c('glass'), INK)}
${circle(46, 168, 8, c('pink'), THIN)}${circle(62, 168, 8, c('yellow'), THIN)}${circle(158, 168, 8, c('yellow'), THIN)}${circle(174, 168, 8, c('pink'), THIN)}
${line('M38 178 h34 M148 178 h34', c('leaf'), 9)}`);
const tower = (wall: string, dark: string) => art(200, 330, 9.5, `
${rect(22, 20, 156, 302, 12, c(wall))}${rect(14, 10, 172, 26, 10, c(dark))}
${[58, 112, 166].map((y) => [42, 85, 128].map((x) => win(x, y)).join('')).join('')}
${path('M14 246 H186 L178 220 H22 Z', c(dark))}
${[0, 1, 2, 3].map((i) => path(`M${30 + i * 36} 246 l2 -26 h16 l2 26 Z`, c('line'), '')).join('')}
${rect(38, 258, 60, 44, 6, c('glass'), THIN)}${path('M118 322 V258 H158 V322 Z', c(dark))}`);
const arbre: Art = art(150, 200, 5, `${path('M64 194 L68 120 H84 L88 194 Z', c('trunk'))}
${path('M76 8 Q108 6 112 36 Q146 44 138 80 Q140 118 104 118 Q76 140 50 118 Q12 118 14 82 Q4 46 40 36 Q44 8 76 8Z', c('leaf'))}
${path('M52 34 Q60 18 80 22 Q60 32 58 48 Q34 52 32 74 Q22 46 52 34Z', c('leaf-light'), '')}
${circle(98, 66, 8, c('lamp'), THIN)}${circle(54, 88, 8, c('lamp'), THIN)}${circle(90, 102, 8, c('lamp'), THIN)}`);
const sapin: Art = art(140, 210, 4.4, `${rect(60, 168, 20, 34, 3, c('trunk'))}
${path('M70 92 L124 176 H16 Z', c('leaf'))}${path('M70 48 L114 124 H26 Z', c('leaf'))}${path('M70 8 L102 72 H38 Z', c('leaf-light'))}`);
const lampe: Art = art(60, 220, 1.5, `${rect(25, 50, 10, 160, 4, c('teal-dark'), THIN)}${rect(16, 198, 28, 14, 5, c('teal-dark'), THIN)}
${path('M12 52 L18 18 H42 L48 52 Z', c('yellow'))}${path('M8 20 Q30 -6 52 20 Z', c('teal-dark'), THIN)}`);
const buisson: Art = art(140, 80, 3, `${path('M14 72 Q4 44 32 40 Q42 10 70 20 Q98 8 108 38 Q136 42 126 72 Z', c('leaf-light'))}
${[[40, 54], [70, 40], [98, 56]].map(([x, y]) => circle(x, y, 7, c('pink'), THIN) + circle(x, y, 2.4, c('yellow'))).join('')}`);

// ---------- Les trois destinations (façades) ----------

const ciseaux = `<g transform="translate(110 46)">${line('M-16 -22 L10 14 M16 -22 L-10 14', c('ink'), 13)}${line('M-16 -22 L10 14 M16 -22 L-10 14', c('metal'), 7)}
<circle cx="-14" cy="20" r="9" fill="none" stroke="${c('ink')}" stroke-width="11"/><circle cx="14" cy="20" r="9" fill="none" stroke="${c('ink')}" stroke-width="11"/>
<circle cx="-14" cy="20" r="9" fill="none" stroke="${c('pink-dark')}" stroke-width="6"/><circle cx="14" cy="20" r="9" fill="none" stroke="${c('pink-dark')}" stroke-width="6"/></g>`;
const pole = (x: number) => rect(x, 112, 18, 80, 8, c('line')) + [0, 1, 2].map((i) => line(`M${x + 4} ${134 + i * 22} l10 -12`, c(i % 2 ? 'blue' : 'car'), 7)).join('') + circle(x + 9, 108, 10, c('yellow'), THIN);
const awning = (a: string) => Array.from({ length: 8 }, (_, i) => path(`M${26 + i * 21} 92 h21 v18 q-10.5 14 -21 0 Z`, c(i % 2 ? 'line' : a), THIN)).join('');
const carrot = (x: number, y: number) => path(`M${x} ${y} q-9 -14 0 -20 q12 -4 16 6 q-2 12 -16 14Z`, c('lamp'), THIN);



export const glyph = (icon:string,x:number,y:number,size:number) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${icon}</text>`;

function landmark(id: Visit) {
 const [icon,name]=visits[id];
 const make=(svg:string)=>({name,go:name+' !',art:art(220,214,8,svg)});
 const panel=(x:number,y:number,r:number)=>circle(x,y,r,c('line'),INK)+glyph(icon,x,y+r*.49,r*1.35);
 const windows=(n:number,x:number,y:number,w:number,h:number)=>Array.from({length:n},(_,i)=>rect(x+i*(w+6),y,w,h,4,c('glass'),THIN)).join('');
 const gate=(x:number,y:number,w:number)=>rect(x,y,w,204-y,5,c('trunk'))+line(`M${x+6} ${y+6}L${x+w-6} 196 M${x+6} 196L${x+w-6} ${y+6}`,c('cream'),5);
 const lawn=path('M6 197 Q18 153 112 153 Q191 153 214 197Z',c('leaf-light'));
 const flag=(x:number,y:number)=>line(`M${x} ${y}v-37`,c('ink'),4)+path(`M${x} ${y-37}l32 10 -32 10Z`,c('car'),THIN);
 const pine=(x:number,y:number)=>rect(x-6,y-32,12,32,3,c('trunk'))+path(`M${x-28} ${y-20}l16 -33h-11l23 -55 24 55h-11l15 33Z`,c('green'));
 switch(id){
 case 'ferme':
 return make(rect(158,58,48,143,12,c('metal'))+path('M151 64Q182 8 213 64Z',c('blue'))+
 path('M17 201V92L40 53L95 24L151 53L172 94V201Z',c('car'))+
 line('M8 95L34 46L95 15L158 46L182 95',c('ink'),10)+gate(58,128,76)+windows(1,25,132,22,32)+windows(1,142,132,22,32)+panel(95,78,43));
 case 'gare':
 return make(rect(20,88,180,115,8,c('wall-blue'))+rect(9,86,202,18,6,c('teal'))+
 path('M53 201V131 Q110 68 167 131V201Z',c('tyre'))+windows(1,27,118,19,57)+windows(1,174,118,19,57)+
 line('M86 180L62 206M134 180L158 206',c('ink'),7)+glyph(icon,110,184,81)+circle(110,56,46,c('cream'),INK)+line('M110 27V56L131 69',c('ink'),6)+circle(110,56,5,c('car')));
 case 'aeroport':
 return make(rect(161,60,30,140,5,c('metal'))+path('M157 75 L139 31H212L197 75Z',c('glass'))+rect(135,22,80,13,5,c('blue'))+
 rect(15,120,190,84,8,c('wall-blue'))+rect(6,109,208,19,6,c('blue'))+windows(5,23,140,30,50)+glyph(icon,77,98,101));
 case 'caserne':
 return make(rect(24,62,171,141,7,c('car'))+rect(14,59,192,18,5,c('roof-dark'))+
 rect(42,112,135,90,8,c('tyre'))+glyph(icon,110,190,97)+windows(2,32,83,27,20)+windows(2,128,83,27,20)+
 circle(110,48,36,c('cream'),INK)+star(110,48,29,c('yellow'),THIN));
 case 'espace':
 return make(path('M8 204L39 170H180L213 204Z',c('metal-dark'))+gate(25,36,47)+line('M49 60H133M49 122H133',c('tyre-light'),9)+
 glyph(icon,136,155,122)+circle(128,179,22,c('line'),THIN)+circle(155,182,17,c('line'),THIN));
 case 'chateau':
 return make(rect(44,100,140,103,7,c('wall-rose'))+path('M86 204V162Q110 126 134 162V204Z',c('trunk'))+
 [35,185].map(x=>rect(x-23,72,46,132,7,c('wall-blue'))+path(`M${x-30} 76l30 -59 30 59Z`,c('violet'))+windows(1,x-10,102,20,45)).join('')+panel(110,81,44));
 case 'maison':case 'noel':
 return make(rect(128,45,36,63,5,c('trunk'))+rect(23,93,158,111,6,c('cream'))+path('M9 102L102 27L194 102Z',c('roof'))+
 rect(79,142,53,62,8,c('teal'))+windows(1,33,133,33,39)+panel(103,83,42)+pine(182,204)+(id==='noel'?star(182,94,19,c('yellow'),THIN)+line('M16 95L102 28L185 95',c('line'),10):''));
 case 'pizza':case 'anniversaire':
 return make(rect(23,75,174,128,12,c(id==='pizza'?'wall-mint':'wall-rose'))+windows(1,36,133,79,51)+rect(131,126,49,77,7,c('glass'))+awning(id==='pizza'?'car':'pink')+panel(110,49,45));
 case 'aquarium':
 return make(rect(11,64,198,139,32,c('blue'))+rect(23,78,174,108,27,c('glass'))+glyph(icon,107,169,112)+circle(163,99,10,c('line'),THIN)+circle(177,77,6,c('line'),THIN)+line('M73 56Q110 1 147 56',c('blue'),15));
 case 'plage':
 return make(path('M7 198Q41 110 133 146Q205 145 213 198Z',c('yellow'))+glyph(icon,110,171,159));
 case 'zoo':
 return make(lawn+[24,168].map(x=>rect(x,72,28,125,6,c('trunk'))).join('')+path('M6 90Q110 -6 214 90L203 116Q110 53 17 116Z',c('green'))+glyph(icon,110,188,109));
 case 'jurassique':
 return make(lawn+path('M13 163L66 43H108L164 163Z',c('trunk'))+path('M48 82L66 43H108L128 87L96 71L80 96L69 73Z',c('lamp'))+glyph(icon,137,182,120));
 case 'stade':
 return make(flag(32,93)+flag(155,93)+rect(10,82,200,113,48,c('metal'))+rect(21,101,178,81,35,c('grass'))+line('M110 103V180',c('line'),5)+panel(110,69,55));
 case 'camping':return make(lawn+pine(39,194)+pine(180,184)+glyph(icon,108,188,128));
 case 'fete':return make(lawn+glyph(icon,110,185,173));
 }
}
const extra = Object.fromEntries((Object.keys(visits) as Visit[]).map(id=>[id,landmark(id)])) as Record<Visit,ReturnType<typeof landmark>>;
export {c,art,rect,circle,path,line,star,INK,THIN,tyre,beast};

export const PLACES: Record<PlaceId, { art: Art; name: string; go: string }> = {
  coiffeur: {
    name: 'Le coiffeur !',
    go: 'On va chez le coiffeur !',
    art: art(220, 214, 8, `${rect(24, 70, 172, 136, 10, c('wall-rose'))}
${path('M40 72 Q40 2 110 2 Q180 2 180 72 Z', c('cream'))}${ciseaux}${awning('pink')}
${rect(86, 126, 62, 46, 8, c('glass'))}${beast('lapin', 117, 156, 15)}${path('M101 148 Q92 126 110 130 Q116 118 126 130 Q142 126 133 148 Q126 138 117 140 Q108 138 101 148Z', c('violet'), THIN)}
${path('M158 206 V142 Q158 128 172 128 Q186 128 186 142 V206 Z', c('pink-dark'))}${pole(42)}`),
  },
  courses: {
    name: 'Les courses !',
    go: 'On va faire les courses !',
    art: art(220, 214, 8, `${rect(18, 66, 184, 140, 10, c('wall-mint'))}
${rect(38, 8, 144, 74, 18, c('cream'))}
<g transform="translate(110 46)">${line('M-40 -22 h14 l12 40 h34 l10 -28 h-50', c('ink'), 12)}${path('M-22 -10 h52 l-9 26 h-35 Z', c('metal'), THIN)}${circle(-4, -14, 10, c('car'), THIN)}${circle(14, -16, 10, c('yellow'), THIN)}${circle(-10, 28, 6, c('tyre'))}${circle(16, 28, 6, c('tyre'))}</g>
${awning('green')}
${rect(34, 148, 58, 36, 5, c('trunk'))}${[0, 1, 2].map((i) => circle(46 + i * 17, 146, 10, c(['car', 'green', 'car'][i]), THIN)).join('')}
${rect(98, 148, 46, 36, 5, c('trunk'))}${carrot(106, 152)}${carrot(124, 152)}
${path('M154 206 V128 H192 V206 Z', c('glass'))}${line('M173 130 V204', c('ink'), 4)}`),
  },
  licorne: {
    name: 'Monsieur Licorne !',
    go: 'On va chez Monsieur Licorne !',
    art: art(220, 214, 8, `${path('M110 2 L124 50 H96 Z', c('yellow'))}${line('M104 36 l14 -6 M108 22 l8 -4', c('yellow-dark'), 4)}
${rect(34, 92, 152, 114, 12, c('uni'))}
${path('M10 102 Q20 44 110 40 Q200 44 210 102 Z', c('violet'))}
${path('M32 100 Q44 60 110 56 Q176 60 188 100 Z', c('pink'), '')}${path('M54 100 Q64 74 110 72 Q156 74 166 100 Z', c('yellow'), '')}${path('M76 100 Q84 86 110 86 Q136 86 144 100 Z', c('wall-blue'), '')}
${line('M14 102 H206', c('ink'), 5)}
${path('M60 146 q-16 -12 -14 -22 q8 -10 14 0 q8 -10 14 0 q2 10 -14 22Z M160 146 q-16 -12 -14 -22 q8 -10 14 0 q8 -10 14 0 q2 10 -14 22Z', c('pink-dark'), THIN)}
${path('M84 206 V152 Q84 126 110 126 Q136 126 136 152 V206 Z', c('violet-dark'))}<g transform="translate(52 118) scale(.58)">${UNICORN_HEAD}</g>
${line('M40 192 h32 M148 192 h32', c('leaf'), 10)}${[46, 64, 154, 174].map((x) => circle(x, 184, 8, c('pink'), THIN)).join('')}`),
  },
  ...extra,
};

/** Le panneau du carrefour : la destination et sa flèche. */
export function sign(place: PlaceId, side: 'left' | 'right'): Art {
  const a = PLACES[place].art;
  const flip = side === 'left' ? 'translate(360 0) scale(-1 1)' : '';
  return art(360, 226, 9, `${rect(92, 150, 14, 70, 4, c('metal'), THIN)}${rect(254, 150, 14, 70, 4, c('metal'), THIN)}
${rect(8, 8, 344, 168, 26, c('blue'))}<rect x="20" y="20" width="320" height="144" rx="16" fill="none" stroke="${c('line')}" stroke-width="6"/>
<svg x="${side === 'left' ? 196 : 32}" y="28" width="132" height="128" viewBox="0 0 ${a.w} ${a.h}">${a.svg}</svg>
<g transform="${flip}">${path('M196 74 H258 V46 L324 92 L258 138 V110 H196 Z', c('yellow'))}</g>`, false);
}

export const VEHICLES: Record<Kind, Art> = {
  tracteur, poubelle, bus, pompiers, camion,
  auto1: auto('blue', 'chat'),
  auto2: auto('pink', 'ours'),
  auto3: auto('green', 'lapin'),
};

export const SCENERY: Record<string, Art> = {
  maison1: house('cream', 'roof', 'roof-dark'),
  maison2: house('wall-blue', 'violet', 'violet-dark'),
  maison3: house('wall-mint', 'pink', 'pink-dark'),
  maison4: house('wall-rose', 'teal', 'teal-dark'),
  tour1: tower('wall-rose', 'car'),
  tour2: tower('wall-blue', 'blue-dark'),
  arbre, sapin, lampe, buisson,
};
export const THINGS: Record<string, Art> = { maman, caneton, etoile, arc };

/** Un dessin prêt à poser dans la page. */
export const inline = (a: Art, cls = ''): string => `<svg class="${cls}" viewBox="0 0 ${a.w} ${a.h}" aria-hidden="true">${a.svg}</svg>`;
