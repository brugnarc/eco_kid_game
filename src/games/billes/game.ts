// La course de billes (reprise du jeu d'origine « Billes magiques »), jeu pour s'amuser.
// 1 pièce la course. Trois billes partent toutes seules ; Arthur peut en lâcher d'autres en
// touchant le vide (8 billes en tout, la réserve se voit en haut) et touche les obstacles pour
// les faire réagir. Fin naturelle : quand la dernière bille a passé l'arrivée.

import { Pacer } from '../../core/pace';
import type { CustomGame, GameContext } from '../../core/types';
import { dur, isFast } from '../../core/time';
import { Sim, W, R, WORLD_H, FINISH_Y, type Marble, type Seg, type Palette } from './sim';
import './billes.css';

export const MAX_DROPS = 8;

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

/** Éclaircit (f > 0) ou assombrit (f < 0) une couleur. */
function shade(hex: string, f: number): string {
  let [r, g, b] = hexToRgb(hex);
  if (f > 0) {
    r += (255 - r) * f;
    g += (255 - g) * f;
    b += (255 - b) * f;
  } else {
    r *= 1 + f;
    g *= 1 + f;
    b *= 1 + f;
  }
  return rgbToHex(r, g, b);
}

function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

const game: CustomGame = {
  type: 'custom',
  id: 'billes',
  title: 'Course de billes',
  icon: '🔮',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const P: Palette = {
      marbles: Array.from({ length: 12 }, (_, i) => css(`--billes-${i + 1}`)),
      white: css('--billes-white'),
      gold: css('--billes-gold'),
      orange: css('--billes-orange'),
      pink: css('--billes-pink'),
      blue: css('--billes-blue'),
      yellow: css('--billes-yellow'),
      green: css('--billes-green'),
      purple: css('--billes-purple'),
      magenta: css('--billes-magenta'),
      indigo: css('--billes-indigo'),
      cyan: css('--billes-cyan'),
      amber: css('--billes-amber'),
      red: css('--billes-red'),
      teal: css('--billes-teal'),
      sand: css('--billes-sand'),
      violet: css('--billes-violet'),
      tangerine: css('--billes-tangerine'),
      lilac: css('--billes-lilac'),
      mint: css('--billes-mint'),
    };
    const K = {
      shadeA: css('--billes-shade'),
      light: css('--billes-light'),
      faint: css('--billes-faint'),
      wall: css('--billes-wall'),
      black: css('--billes-black'),
      mouth: css('--billes-mouth'),
      note: css('--billes-note'),
      tealLight: css('--billes-teal-light'),
      skyTop: css('--billes-sky-top'),
      skyBottom: css('--billes-sky-bottom'),
      ink: css('--billes-ink'),
      font: css('--font'),
    };
    const LIGHT: Record<string, string> = {};
    const DARK: Record<string, string> = {};
    P.marbles.forEach((c) => {
      LIGHT[c] = shade(c, 0.6);
      DARK[c] = shade(c, -0.45);
    });

    const sim = new Sim(P, () => ctx.rng.next());
    ctx.dragon.freeze(); // évite 7 boucles SVG 60 fps derrière le canvas plein écran
    const cv = document.createElement('canvas');
    cv.className = 'billes-canvas';
    ctx.stage.append(cv);
    const g = cv.getContext('2d', { alpha: false })!;
    const pacer = new Pacer();
    let dpr = 1, cw = 0, ch = 0, sc = 1, offX = 0, viewH = 520, camY = -20;
    const resize = () => {
      dpr = pacer.dpr;
      cw = ctx.stage.clientWidth;
      ch = ctx.stage.clientHeight;
      cv.width = cw * dpr;
      cv.height = ch * dpr;
      sc = Math.min(cw / W, ch / 520);
      offX = (cw - W * sc) / 2;
      viewH = ch / sc;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(ctx.stage);
    resize();

    // ---- sons (les mêmes que l'original, limités par type pour ne pas saturer) ----
    const lastS: Record<string, number> = {};
    const SCALE = [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760];
    const tone = (f: number, d: number, type: OscillatorType = 'sine', vol = 0.08, f2 = 0, key = 'x', gap = 0, delay = 0) => {
      const t = performance.now() / 1000 + delay;
      if (gap && lastS[key] && t - lastS[key] < gap) return;
      lastS[key] = t;
      ctx.sound.tone(f, d, type, vol, f2, delay);
    };
    const noteAt = (x: number) => SCALE[Math.max(0, Math.min(9, Math.floor((x / W) * 10)))];

    let clock = 0, idle = 0, panT = 0, lastFinishT = -99, drops = 0, finished = 0;
    let ended = false;
    // La consigne (voix et doigt d'aide) : les 2 premières courses seulement, et le doigt
    // disparaît dès qu'il a touché (retour de Rudy, 3 déc.). Le haut-parleur la redit.
    const PROMPT = 'Touche pour lâcher des billes !';
    const races = ctx.store.read(0);
    const teach = races < 2;
    let touched = false;
    if (teach) ctx.store.write(races + 1);
    ctx.setPrompt(PROMPT);
    let parts: { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number; conf: boolean; rot: number }[] = [];
    let rings: { x: number; y: number; c: string; r: number; life: number }[] = [];
    const rand = () => ctx.rng.next();
    let finishTimer = 0;
    const randColor = () => P.marbles[(rand() * 10) | 0];
    const offscreens: HTMLCanvasElement[] = [];
    const makeOff = (w: number, h: number) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      offscreens.push(c);
      return c;
    };

    // ---- pré-rendu 1 : atlas des 12 billes (ombre + dégradé radial + reflet) ----
    const MS = 64;
    const MR = 24;
    const marbleAtlas = makeOff(MS * P.marbles.length, MS);
    const mg = marbleAtlas.getContext('2d')!;
    const marbleIdx = new Map<string, number>();
    P.marbles.forEach((col, i) => {
      marbleIdx.set(col, i);
      const cx = i * MS + MS / 2;
      const cy = MS / 2;
      mg.fillStyle = K.shadeA;
      mg.beginPath();
      mg.arc(cx + 3, cy + 4.5, MR, 0, 6.29);
      mg.fill();
      const gr = mg.createRadialGradient(cx - 5.5, cy - 7, 1.5, cx, cy, MR);
      gr.addColorStop(0, LIGHT[col] ?? col);
      gr.addColorStop(0.55, col);
      gr.addColorStop(1, DARK[col] ?? col);
      mg.fillStyle = gr;
      mg.beginPath();
      mg.arc(cx, cy, MR, 0, 6.29);
      mg.fill();
      mg.fillStyle = K.light;
      mg.beginPath();
      mg.arc(cx - 8, cy - 10.5, 2.7, 0, 6.29);
      mg.fill();
    });

    // ---- pré-rendu 2 : étoiles légères (dessinées en fillRect sans grand canvas alpha) ----
    const bgStars: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 160; i++) bgStars.push({ x: rand() * W, y: rand() * WORLD_H * 0.6, s: rand() * 2 + 1 });

    // ---- pré-rendu 3 : anneaux pointillés des portails (évite setLineDash sur arc à 60 fps) ----
    const portalSprites = new Map<string, HTMLCanvasElement>();
    for (const p of sim.portals) {
      if (portalSprites.has(p.color)) continue;
      const s = Math.ceil((p.r + 12) * 2);
      const pc = makeOff(s, s);
      const pg = pc.getContext('2d')!;
      const half = s / 2;
      for (let i = 0; i < 3; i++) {
        pg.strokeStyle = i % 2 ? P.white : p.color;
        pg.lineWidth = 4;
        pg.setLineDash([8, 6]);
        pg.beginPath();
        pg.arc(half, half, p.r + 4 - i * 6, 0, 6.29);
        pg.stroke();
      }
      portalSprites.set(p.color, pc);
    }

    // ---- pré-rendu 4 : parcours statique en tuiles verticales 1:1 (léger en Commit Skia) ----
    const TILE_H = 1024;
    const TILE_PAD = 16;
    const TILE_S = 1;
    const tileCount = Math.ceil((WORLD_H + 120) / TILE_H);
    const staticTiles: { cv: HTMLCanvasElement; bmp: ImageBitmap | null; y0: number }[] = [];
    const dynamicStatics = sim.statics.filter((s) => s.kind === 'tramp');
    for (let ti = 0; ti < tileCount; ti++) {
      const y0 = ti * TILE_H - 40;
      const y1 = y0 + TILE_H;
      const tc = makeOff(Math.ceil((W + TILE_PAD * 2) * TILE_S), Math.ceil(TILE_H * TILE_S));
      const tg = tc.getContext('2d')!;
      tg.scale(TILE_S, TILE_S);
      tg.translate(TILE_PAD, -y0);
      tg.fillStyle = K.faint;
      tg.fillRect(0, y0, W, TILE_H);
      tg.fillStyle = K.wall;
      tg.fillRect(-6, y0, 6, TILE_H);
      tg.fillRect(W, y0, 6, TILE_H);
      tg.lineCap = 'round';
      const tln = (x1: number, ay: number, x2: number, by: number, w: number, col: string) => {
        tg.strokeStyle = col;
        tg.lineWidth = w;
        tg.beginPath();
        tg.moveTo(x1, ay);
        tg.lineTo(x2, by);
        tg.stroke();
      };
      for (const s of sim.statics) {
        if (s.kind === 'side' || s.kind === 'tramp') continue;
        if (s.maxY < y0 - 20 || s.minY > y1 + 20) continue;
        const w = s.rad * 2 + 2;
        tln(s.ax, s.ay + 3, s.bx, s.by + 3, w, K.shadeA);
        tln(s.ax, s.ay, s.bx, s.by, w, s.color);
        tln(s.ax, s.ay - 1.5, s.bx, s.by - 1.5, 2, K.light);
      }
      if (FINISH_Y >= y0 - 110 && FINISH_Y <= y1 + 30) {
        const q = 8;
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 2; j++) {
            tg.fillStyle = (i + j) % 2 ? K.black : P.white;
            tg.fillRect(204 + i * q, FINISH_Y - q + j * q, q, q);
          }
        for (const x of [120, 360]) {
          tln(x, FINISH_Y - 40, x, FINISH_Y - 90, 3, P.white);
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++) {
              tg.fillStyle = (i + j) % 2 ? K.black : P.white;
              tg.fillRect(x + i * 7, FINISH_Y - 90 + j * 7, 7, 7);
            }
        }
      }
      const entry = { cv: tc, bmp: null as ImageBitmap | null, y0 };
      staticTiles.push(entry);
      if (typeof createImageBitmap === 'function') {
        void createImageBitmap(tc).then((bmp) => {
          if (ctx.over) bmp.close();
          else entry.bmp = bmp;
        }).catch(() => undefined);
      }
    }
    let marbleBmp: ImageBitmap | null = null;
    if (typeof createImageBitmap === 'function') {
      void createImageBitmap(marbleAtlas).then((bmp) => {
        if (ctx.over) bmp.close();
        else marbleBmp = bmp;
      }).catch(() => undefined);
    }

    const burst = (x: number, y: number, c: string, n = 14, spd = 220, conf = false) => {
      const count = pacer.low ? Math.ceil(n * 0.55) : n;
      for (let i = 0; i < count; i++) {
        const a = rand() * 6.28;
        const v = spd * (0.3 + rand());
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (conf ? 200 : 0), life: 1, c: conf || !c ? randColor() : c, s: conf ? 4 : 3, conf, rot: rand() * 6 });
      }
      const cap = pacer.low ? 140 : 280;
      if (parts.length > cap) parts.splice(0, parts.length - cap);
    };
    const ring = (x: number, y: number, c: string, r = 40) => {
      rings.push({ x, y, c, r, life: 1 });
      if (rings.length > 32) rings.splice(0, rings.length - 32);
    };

    const handleEvents = () => {
      const top = camY - 60;
      const bot = camY + viewH + 60;
      for (const e of sim.events) {
        if (e.t === 'finish') {
          lastFinishT = clock;
          finished++;
          burst(240, FINISH_Y, '', 30, 360, true);
          [784, 988, 1175].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, 0, '', 0, i * 0.09));
          continue;
        }
        if (e.t === 'collect') {
          tone(1318, 0.2, 'triangle', 0.07, 1760, 'col', 0.05);
          continue;
        }
        const ey = e.y ?? 0;
        const ex = e.x ?? 0;
        const c = e.c ?? P.white;
        if (ey < top || ey > bot) continue;
        switch (e.t) {
          case 'tick': tone(500 + Math.min(e.i ?? 0, 900) * 0.9 + ((e.m?.id ?? 0) % 8) * 25, 0.06, 'sine', 0.045, 0, 'tick', 0.03); break;
          case 'bump': tone(220, e.big ? 0.3 : 0.18, 'square', 0.05, e.big ? 700 : 520, 'bump', 0.05); burst(ex, ey, c, e.big ? 24 : 10, e.big ? 300 : 200); if (e.big) ring(ex, ey, c, 110); break;
          case 'tramp': tone(180, e.big ? 0.35 : 0.2, 'triangle', 0.09, e.big ? 900 : 700, 'tramp', 0.06); if (e.big) burst(ex, ey, P.red, 16, 220); break;
          case 'portal': tone(900, 0.35, 'sine', 0.07, 200, 'portal', 0.1); burst(ex, ey, c, 18, 160); break;
          case 'jump': tone(300, 0.25, 'sine', 0.1, 900, 'jump', 0.04); tone(1200, 0.12, 'triangle', 0.05, 1600, 'jump2', 0.04, 0.08); burst(ex, ey, c, 12, 180); ring(ex, ey, c, 30); break;
          case 'spin': tone(200, 0.6, 'sawtooth', 0.03, 1200, 'spin', 0.1); ring(ex, ey, c, 90); burst(ex, ey, c, 16, 260); break;
          case 'slide': tone(400, 0.25, 'triangle', 0.07, 250, 'slide', 0.08); ring(ex, ey, P.teal, 40); break;
          case 'turbo': tone(150, 0.4, 'sawtooth', 0.04, 1500, 'turbo', 0.1); burst(ex, ey, K.note, 18, 240); break;
          case 'note': tone(noteAt(ex), 0.6, 'triangle', 0.11, 0, 'note', 0.02); ring(ex, ey, K.note, 26); burst(ex, ey, K.note, 6, 120); break;
          case 'spawn': tone(noteAt(ex) * 0.5, 0.15, 'sine', 0.1, noteAt(ex), 'spawn', 0.03); ring(ex, ey, c, 26); break;
          case 'poof': burst(ex, ey, c, 8, 120); break;
        }
      }
      sim.events.length = 0;
    };

    // ---- dessin ----
    const ln = (x1: number, y1: number, x2: number, y2: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };
    const circ = (x: number, y: number, r: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 6.29);
      g.fill();
    };
    const drawSeg = (s: Seg) => {
      if (s.kind === 'side') return;
      const w = s.rad * 2 + 2;
      ln(s.ax, s.ay + 3, s.bx, s.by + 3, w, K.shadeA);
      if (s.kind === 'tramp') {
        const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2, ox = -(s.by - s.ay), oy = s.bx - s.ax, l = Math.hypot(ox, oy), bend = s.hit * 10 * Math.sin(clock * 40);
        g.lineWidth = w + 2;
        g.strokeStyle = P.white;
        g.beginPath();
        g.moveTo(s.ax, s.ay);
        g.quadraticCurveTo(mx + (ox / l) * bend, my + (oy / l) * bend, s.bx, s.by);
        g.stroke();
        g.setLineDash([10, 10]);
        g.strokeStyle = s.color === P.white ? P.red : s.color;
        g.stroke();
        g.setLineDash([]);
        return;
      }
      ln(s.ax, s.ay, s.bx, s.by, w, s.color);
      ln(s.ax, s.ay - 1.5, s.bx, s.by - 1.5, 2, K.light);
    };
    const drawMarbleSprite = (x: number, y: number, radius: number, color: string) => {
      const idx = marbleIdx.get(color) ?? 0;
      const drawSize = (radius / MR) * MS;
      g.drawImage(marbleBmp ?? marbleAtlas, idx * MS, 0, MS, MS, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
    };
    const drawMarble = (m: Marble) => {
      const tLen = m.trail.length;
      if (tLen > 1) {
        g.fillStyle = m.color;
        for (let i = 0; i < tLen; i += pacer.low ? 2 : 1) {
          const p = m.trail[i], a = i / tLen;
          const r = R * (0.35 + a * 0.45);
          g.globalAlpha = a * 0.32;
          g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
      }
      drawMarbleSprite(m.x, m.y, R, m.color);
      const v = Math.hypot(m.vx, m.vy) || 1, lx = (m.vx / v) * 1.3, ly = (m.vy / v) * 1.3;
      if (m.joy > 0) {
        g.strokeStyle = K.black;
        g.lineWidth = 1.6;
        for (const ex of [-3.6, 3.6]) {
          g.beginPath();
          g.arc(m.x + ex, m.y - 1, 2.4, Math.PI * 1.1, Math.PI * 1.9);
          g.stroke();
        }
      } else {
        g.fillStyle = P.white;
        g.beginPath();
        g.arc(m.x - 3.6, m.y - 2, 3, 0, 6.29);
        g.arc(m.x + 3.6, m.y - 2, 3, 0, 6.29);
        g.fill();
        g.fillStyle = K.black;
        g.beginPath();
        g.arc(m.x - 3.6 + lx, m.y - 2 + ly, 1.5, 0, 6.29);
        g.arc(m.x + 3.6 + lx, m.y - 2 + ly, 1.5, 0, 6.29);
        g.fill();
      }
      g.strokeStyle = K.black;
      g.lineWidth = 1.4;
      g.beginPath();
      if (m.joy > 0) {
        g.fillStyle = K.mouth;
        g.arc(m.x, m.y + 3, 3.4, 0, Math.PI);
        g.closePath();
        g.fill();
      } else {
        g.arc(m.x, m.y + 2.5, 2.6, 0.3, Math.PI - 0.3);
        g.stroke();
      }
    };
    const bgc = (y: number) => mix(K.skyTop, K.skyBottom, Math.max(0, Math.min(1, y / WORLD_H)));

    const render = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = !pacer.low;
      g.fillStyle = bgc(camY + viewH * 0.5);
      g.fillRect(0, 0, cw, ch);
      g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * offX, -dpr * sc * camY);
      // étoiles parallaxe en fillRect groupés (0 grand canvas alpha)
      g.fillStyle = P.white;
      g.globalAlpha = 0.35;
      const starShift = camY * 0.4;
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const y = s.y + starShift;
        if (y >= camY && y <= camY + viewH) g.fillRect(s.x, y, s.s, s.s);
      }
      g.globalAlpha = 1;
      // parcours statique pré-cuit (ImageBitmap 1:1)
      const top = camY - 60, bot = camY + viewH + 60;
      for (const tile of staticTiles) {
        if (tile.y0 + TILE_H < top || tile.y0 > bot) continue;
        g.drawImage(tile.bmp ?? tile.cv, -TILE_PAD, tile.y0, W + TILE_PAD * 2, TILE_H);
      }
      g.lineCap = 'round';
      for (const b of sim.boosts) {
        const s = b.s;
        if (Math.max(s.ay, s.by) < top || Math.min(s.ay, s.by) > bot) continue;
        let nx = -b.dy, ny = b.dx;
        if (ny > 0) { nx = -nx; ny = -ny; }
        const L = Math.hypot(s.bx - s.ax, s.by - s.ay);
        const fwd = (s.bx - s.ax) * b.dx > 0, ox = fwd ? s.ax : s.bx, oy = fwd ? s.ay : s.by;
        g.lineWidth = b.flash > 0 ? 4.5 : 3;
        g.strokeStyle = K.note;
        if (b.flash <= 0) g.beginPath();
        for (let d = L * b.t0 + ((clock * (b.flash > 0 ? 260 : 90)) % 34); d < L * b.t1; d += 34) {
          const px = ox + b.dx * d + nx * 13, py = oy + b.dy * d + ny * 13;
          if (b.flash > 0) {
            g.strokeStyle = P.marbles[Math.floor((d + clock * 400) / 30) % 10];
            g.beginPath();
          }
          g.moveTo(px - b.dx * 6 + nx * 6, py - b.dy * 6 + ny * 6);
          g.lineTo(px, py);
          g.lineTo(px - b.dx * 6 - nx * 6, py - b.dy * 6 - ny * 6);
          if (b.flash > 0) g.stroke();
        }
        if (b.flash <= 0) g.stroke();
      }
      for (const s of dynamicStatics) if (s.maxY > top && s.minY < bot) drawSeg(s);
      for (const s of sim.sliders) {
        if (s.y < top || s.y > bot) continue;
        const c = s.flash > 0 ? K.tealLight : s.color;
        for (const [a, b] of [[0, s.gx - s.hw], [s.gx + s.hw, W]]) {
          ln(a, s.y + 3, b, s.y + 3, 12, K.shadeA);
          ln(a, s.y, b, s.y, 11, c);
          ln(a, s.y - 2, b, s.y - 2, 2, K.light);
        }
      }
      for (const p of sim.pegs) {
        if (p.y < top || p.y > bot) continue;
        const k = 1 + p.hit * (p.kind === 'bumper' ? 0.3 : 0.6);
        if (p.kind === 'bumper') {
          circ(p.x + 2, p.y + 3, p.r * k, K.shadeA);
          circ(p.x, p.y, p.r * k, p.color);
          g.strokeStyle = P.white;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(p.x, p.y, p.r * k * 0.62, 0, 6.29);
          g.stroke();
        } else {
          circ(p.x + 1.5, p.y + 2, p.r, K.shadeA);
          circ(p.x, p.y, p.r * k, p.hit > 0.1 ? K.note : p.color);
        }
      }
      for (const s of sim.spinners) {
        if (s.y + s.L < top || s.y - s.L > bot) continue;
        for (let k = 0; k < s.arms; k++) {
          const a = s.a + (k * Math.PI * 2) / s.arms, ex = s.x + Math.cos(a) * s.L, ey = s.y + Math.sin(a) * s.L;
          ln(s.x + 2, s.y + 3, ex + 2, ey + 3, 11, K.shadeA);
          ln(s.x, s.y, ex, ey, 11, s.color);
          ln(s.x, s.y, ex, ey, 3, K.light);
        }
        circ(s.x, s.y, 14, P.white);
        circ(s.x, s.y, 7, s.color);
      }
      for (const p of sim.portals) {
        const sp = portalSprites.get(p.color);
        if (!sp) continue;
        const sz = sp.width;
        for (const [x, y, a] of [[p.x, p.y, 1], [p.tx, p.ty, 0.55]]) {
          if (y < top || y > bot) continue;
          g.save();
          g.globalAlpha = a;
          g.translate(x, y);
          g.rotate(clock * (1.2 + p.spin * 6));
          g.drawImage(sp, -sz / 2, -sz / 2, sz, sz);
          g.restore();
        }
      }
      for (const r of rings) {
        g.globalAlpha = r.life;
        g.strokeStyle = r.c;
        g.lineWidth = 4 * r.life + 1;
        g.beginPath();
        g.arc(r.x, r.y, r.r * (1.2 - r.life * 0.8), 0, 6.29);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const m of sim.marbles) if (m.y > top && m.y < bot) drawMarble(m);
      for (const p of parts) {
        g.globalAlpha = Math.max(0, p.life);
        g.fillStyle = p.c;
        if (p.conf) {
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.fillRect(-4, -2, 8, 4);
          g.restore();
        } else {
          g.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        }
      }
      g.globalAlpha = 1;
      // ---- calque écran : la réserve de billes en haut au centre (sprites pré-rendus) ----
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const left = MAX_DROPS - drops;
      const rr = Math.max(9, Math.min(16, ch * 0.03));
      const y0 = rr + Math.max(10, ch * 0.03);
      for (let i = 0; i < MAX_DROPS; i++) {
        const x = cw / 2 + (i - (MAX_DROPS - 1) / 2) * rr * 2.5;
        if (i < left) {
          const c = P.marbles[(drops + i) % P.marbles.length];
          drawMarbleSprite(x, y0, rr, c);
        } else {
          g.globalAlpha = 0.35;
          g.strokeStyle = P.white;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(x, y0, rr * 0.8, 0, 6.29);
          g.stroke();
          g.globalAlpha = 1;
        }
      }
      // doigt d'aide quand rien ne bouge
      if (teach && !touched && idle > 5 && left > 0) {
        const a = Math.min(1, (idle - 5) * 1.5), y = ch * 0.45 + Math.sin(clock * 5) * 12;
        g.globalAlpha = a;
        g.font = `${Math.round(ch * 0.15)}px ${K.font}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('👆', cw / 2, y + 40);
        g.strokeStyle = P.white;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(cw / 2 - 6, y - 12, 18 + ((clock * 30) % 24), 0, 6.29);
        g.stroke();
        g.globalAlpha = 1;
      }
    };

    const drop = (x: number, y: number): boolean => {
      if (drops >= MAX_DROPS) return false;
      const m = sim.spawn(x, y);
      if (!m) return false;
      drops++;
      sim.events.push({ t: 'spawn', x: m.x, y: m.y, c: m.color });
      cv.dataset.drops = String(drops);
      return true;
    };

    // ---- boucle ----
    const speed = isFast() ? 20 : 1;
    let last = performance.now(), acc = 0, raf = 0;
    const DT = 1 / 240;
    const frame = (now: number) => {
      if (ctx.over) return;
      if (pacer.tick(now)) resize();
      const fdt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += fdt;
      acc += fdt * speed;
      const dt = pacer.low ? 1 / 160 : DT;
      let n = 0;
      while (acc >= dt && n < 24 * speed) { sim.step(dt); acc -= dt; n++; }
      if (n >= 24 * speed) acc = 0;
      for (const m of sim.marbles) { m.trail.push([m.x, m.y]); if (m.trail.length > 9) m.trail.shift(); }
      handleEvents();
      for (const p of sim.pegs) p.hit = Math.max(0, p.hit - fdt * 4);
      for (const s of sim.statics) s.hit = Math.max(0, s.hit - fdt * 3);
      for (const s of sim.sliders) s.flash = Math.max(0, s.flash - fdt);
      for (const b of sim.boosts) b.flash = Math.max(0, b.flash - fdt);
      for (const p of sim.portals) p.spin = Math.max(0, p.spin - fdt);
      let pk = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.life -= fdt * (p.conf ? 0.5 : 1.6);
        if (p.life <= 0) continue;
        p.vy += (p.conf ? 300 : 200) * fdt;
        p.x += p.vx * fdt;
        p.y += p.vy * fdt;
        if (p.conf) { p.vx *= 0.98; p.rot += fdt * 8; }
        parts[pk++] = p;
      }
      parts.length = pk;
      let rk = 0;
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        r.life -= fdt * 2.2;
        if (r.life > 0) rings[rk++] = r;
      }
      rings.length = rk;
      idle += fdt;
      if (panT > 0) panT -= fdt;
      else {
        let fy = -Infinity;
        for (const m of sim.marbles) if (!m.done && m.y > fy) fy = m.y;
        const hasLive = fy > -Infinity;
        if (!hasLive) fy = clock - lastFinishT < 2.5 ? FINISH_Y + 60 : 150;
        const target = Math.max(-30, Math.min(WORLD_H - viewH + 20, fy - viewH * 0.4));
        camY += (target - camY) * Math.min(1, fdt * (hasLive ? 4 : 1.5) * speed);
      }
      camY = Math.max(-60, Math.min(WORLD_H - viewH + 40, camY));
      render();
      // fin naturelle : toutes les billes lâchées ont passé l'arrivée
      const live = sim.marbles.some((m) => !m.done);
      cv.dataset.finished = String(finished);
      if (!ended && drops > 0 && !live && finished >= drops && clock - lastFinishT > 1.5 / speed && (drops >= MAX_DROPS || idle > 6 / speed)) {
        ended = true;
        void ctx.voice.say('Toutes les billes sont arrivées !');
        finishTimer = window.setTimeout(() => !ctx.over && ctx.finish(), dur(1500));
      }
      raf = requestAnimationFrame(frame);
    };

    // ---- toucher : agir dès que le doigt se pose, un doigt à la fois ----
    let dragS: { id: number; x: number; y: number; t: number } | null = null;
    const toWorld = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left - offX) / sc, (e.clientY - r.top) / sc + camY];
    };
    const tolW = () => Math.max(30, 44 / sc);
    const tapAt = (wx: number, wy: number, canSpawn: boolean): string | null => {
      const hit = sim.tapAt(Math.max(0, Math.min(W, wx)), wy, tolW(), false);
      if (hit) return hit;
      if (canSpawn && drop(Math.max(0, Math.min(W, wx)), wy)) return 'spawn';
      return null;
    };
    cv.addEventListener('pointerdown', (e) => {
      if (ctx.over || ended || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.pointerType === 'touch' && (e.width > 110 || e.height > 110)) return;
      e.preventDefault();
      idle = 0;
      touched = true;
      try { cv.setPointerCapture(e.pointerId); } catch { /* rien */ }
      const [wx, wy] = toWorld(e);
      dragS = { id: e.pointerId, x: wx, y: wy, t: performance.now() };
      const hit = tapAt(wx, wy, true);
      cv.dataset.lastTap = hit ?? 'vide';
      if (!hit) {
        burst(wx, wy, '', 10, 160);
        tone(800, 0.1, 'sine', 0.05, 0, 'tap', 0.05);
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!dragS || e.pointerId !== dragS.id) return;
      e.preventDefault();
      const [wx, wy] = toWorld(e);
      idle = 0;
      if (Math.hypot(wx - dragS.x, wy - dragS.y) < 36) return;
      const now = performance.now();
      if (now - dragS.t < 110) return;
      dragS = { ...dragS, x: wx, y: wy, t: now };
      if (!tapAt(wx, wy, false)) burst(wx, wy, '', 5, 100);
    });
    const up = (e: PointerEvent) => { if (dragS && e.pointerId === dragS.id) dragS = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    const noTouch = (e: TouchEvent) => e.preventDefault();
    cv.addEventListener('touchstart', noTouch, { passive: false });
    cv.addEventListener('touchmove', noTouch, { passive: false });

    // départ : trois billes, comme le bouton ▶ de l'original
    if (teach) void ctx.voice.say(PROMPT);
    const starts = [0, 1, 2].map((i) => window.setTimeout(() => drop(150 + i * 90, 60), (i * 350) / speed));
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(finishTimer);
      starts.forEach(clearTimeout);
      ro.disconnect();
      marbleBmp?.close();
      for (const t of staticTiles) t.bmp?.close();
      for (const c of offscreens) { c.width = 0; c.height = 0; }
      cv.width = 0;
      cv.height = 0;
    };
  },
};

export default game;
