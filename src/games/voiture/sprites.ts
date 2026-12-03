// Les dessins SVG deviennent des images une seule fois, au départ : le canvas ne redessine
// jamais de SVG pendant la route.

import type { Art } from './art';

export interface Sprite {
  cv: HTMLCanvasElement;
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
  return { cv, w: uw * unit, h: uh * unit };
}
