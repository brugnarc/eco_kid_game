// Les dessins SVG deviennent des images une seule fois, au départ, rangées dans des atlas
// partagés (shelf packing 1024×1024) puis figés en ImageBitmap immuables (évite les flushs
// Skia canvas→canvas et divise par ~4 la VRAM par rapport à ~200 canvas séparés).

import type { Art } from './art';

export interface AtlasSlice {
  pageIndex: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface Sprite {
  /** Chaîne de mipmaps du plus grand au plus petit, tous dans l'atlas. */
  levels: AtlasSlice[];
  /** Taille réelle (m), marge du dessin comprise. */
  w: number;
  h: number;
}

/** Marge autour du dessin pour que le contour ne soit pas coupé. */
const PAD = 5;
const PAGE_SIZE = 1024;
const GAP = 2;
const MAX_W = 512;

interface Page {
  cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  bmp: ImageBitmap | null;
  dirty: boolean;
  x: number;
  y: number;
  rowH: number;
}

export class SpriteAtlas {
  private pages: Page[] = [];

  private newPage(minW: number, minH: number): Page {
    const cv = document.createElement('canvas');
    cv.width = Math.max(PAGE_SIZE, minW);
    cv.height = Math.max(PAGE_SIZE, minH);
    const g = cv.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    const p: Page = { cv, g, bmp: null, dirty: true, x: GAP, y: GAP, rowH: 0 };
    this.pages.push(p);
    return p;
  }

  /** Place une image source dans l'atlas (retourne sa tranche exacte). */
  pack(src: CanvasImageSource, sw: number, sh: number, sx = 0, sy = 0, srcW = sw, srcH = sh): AtlasSlice {
    let idx = this.pages.length - 1;
    let p = this.pages[idx];
    if (!p) {
      p = this.newPage(sw + GAP * 2, sh + GAP * 2);
      idx = this.pages.length - 1;
    }
    if (p.x + sw + GAP > p.cv.width) {
      p.x = GAP;
      p.y += p.rowH + GAP;
      p.rowH = 0;
    }
    if (p.y + sh + GAP > p.cv.height) {
      p = this.newPage(sw + GAP * 2, sh + GAP * 2);
      idx = this.pages.length - 1;
    }
    const dx = p.x;
    const dy = p.y;
    p.g.drawImage(src, sx, sy, srcW, srcH, dx, dy, sw, sh);
    p.dirty = true;
    p.x += sw + GAP;
    if (sh > p.rowH) p.rowH = sh;
    return { pageIndex: idx, sx: dx, sy: dy, sw, sh };
  }

  /** Fige les pages modifiées en ImageBitmap immuables (lecture directe GPU/Skia sans sync). */
  async freeze(): Promise<void> {
    if (typeof createImageBitmap !== 'function') return;
    await Promise.all(
      this.pages.map(async (p) => {
        if (!p.dirty || !p.cv.width) return;
        p.dirty = false;
        const old = p.bmp;
        try {
          p.bmp = await createImageBitmap(p.cv);
          old?.close();
        } catch {
          /* repli sur p.cv */
        }
      }),
    );
  }

  source(pageIndex: number): CanvasImageSource {
    const p = this.pages[pageIndex];
    return p.bmp ?? p.cv;
  }

  canvasOf(pageIndex: number): HTMLCanvasElement {
    return this.pages[pageIndex].cv;
  }

  destroy(): void {
    for (const p of this.pages) {
      p.bmp?.close();
      p.bmp = null;
      p.cv.width = 0;
      p.cv.height = 0;
    }
    this.pages.length = 0;
  }
}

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
export async function raster(art: Art, pxPerM: number, resolve: (t: string) => string, atlas: SpriteAtlas): Promise<Sprite> {
  const uw = art.w + PAD * 2;
  const uh = art.h + PAD * 2;
  const width = Math.min(MAX_W, Math.max(24, Math.round(art.m * pxPerM)));
  const height = Math.max(16, Math.round((width * uh) / uw));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-PAD} ${-PAD} ${uw} ${uh}">${resolve(art.svg)}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const levels: AtlasSlice[] = [atlas.pack(img, width, height, 0, 0, width, height)];
  for (let prev = levels[0]; prev.sw > 64; ) {
    const hw = Math.ceil(prev.sw / 2);
    const hh = Math.ceil(prev.sh / 2);
    const next = atlas.pack(atlas.canvasOf(prev.pageIndex), hw, hh, prev.sx, prev.sy, prev.sw, prev.sh);
    levels.push(next);
    prev = next;
  }
  const unit = art.m / art.w;
  return { levels, w: uw * unit, h: uh * unit };
}

/** Dessine le meilleur niveau de mipmap depuis l'atlas (zéro allocation). */
export function drawSprite(
  g: CanvasRenderingContext2D,
  atlas: SpriteAtlas,
  sp: Sprite,
  targetPx: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const levels = sp.levels;
  let best = levels[0];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i].sw < targetPx) break;
    best = levels[i];
  }
  g.drawImage(atlas.source(best.pageIndex), best.sx, best.sy, best.sw, best.sh, dx, dy, dw, dh);
}
