// Les dessins SVG deviennent des images une seule fois, au départ : le canvas ne redessine
// jamais de SVG pendant la route.

import type { Art } from './art';

export interface Sprite {
  cv: HTMLCanvasElement;
  /** La même image de plus en plus petite (moitié, quart…) : réduire une grande image à
   *  chaque dessin coûte cher, surtout sur une vieille tablette. */
  small: HTMLCanvasElement[];
  /** Taille réelle (m), marge du dessin comprise. */
  w: number;
  h: number;
}

/** Marge autour du dessin pour que le contour ne soit pas coupé. */
const PAD = 5;

/** Remplace les var(--x) par leur valeur : une image SVG ne voit pas le style de la page. */
export function resolver(el: HTMLElement): (text: string) => string {
  const style = getComputedStyle(el);
  const known = new Map<string, string>();
  return (text) =>
    text.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      let v = known.get(name);
      if (v === undefined) known.set(name, (v = style.getPropertyValue(name).trim()));
      return v;
    });
}

/** `pxPerM` : finesse voulue, en pixels réels par mètre. */
export async function raster(art: Art, pxPerM: number, resolve: (t: string) => string): Promise<Sprite> {
  const uw = art.w + PAD * 2;
  const uh = art.h + PAD * 2;
  const width = Math.min(1100, Math.max(24, Math.round(art.m * pxPerM)));
  const height = Math.round((width * uh) / uw);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-PAD} ${-PAD} ${uw} ${uh}">${resolve(art.svg)}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  cv.getContext('2d')!.drawImage(img, 0, 0, width, height);
  const unit = art.m / art.w;
  const small: HTMLCanvasElement[] = [];
  for (let src = cv; src.width > 48; ) {
    const half = document.createElement('canvas');
    half.width = Math.ceil(src.width / 2);
    half.height = Math.ceil(src.height / 2);
    const g = half.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, half.width, half.height);
    small.push((src = half));
  }
  return { cv, small, w: uw * unit, h: uh * unit };
}

/** La plus petite version qui reste nette à cette largeur (en pixels réels). */
export function sized(sp: Sprite, px: number): HTMLCanvasElement {
  let best = sp.cv;
  for (const c of sp.small) {
    if (c.width < px) break;
    best = c;
  }
  return best;
}
