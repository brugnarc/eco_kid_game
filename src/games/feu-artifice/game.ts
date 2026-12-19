// P2 — Feu d'artifice : chaque toucher lance une fusée qui monte jusqu'au doigt et explose en
// couleurs à cet endroit (particules canvas, sifflement et boum en WebAudio). 60 s de ciel,
// puis le grand bouquet final, puis fin naturelle. 1 pièce.

import type { CustomGame, GameContext } from '../../core/types';
import { onTap } from '../../ui/tap';
import { dur } from '../../core/time';
import { Pacer } from '../../core/pace';
import './feu-artifice.css';

export const DURATION_MS = 60000;
export const FINALE = 26;

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

interface Rocket {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vy: number;
  color: string;
  big: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  ci: number;
  size: number;
  /** Les « saules » tombent lentement et durent. */
  slow: boolean;
  twinkle: boolean;
}

type Shape = 'pivoine' | 'anneau' | 'saule' | 'coeur' | 'double';
const SHAPES: Shape[] = ['pivoine', 'anneau', 'saule', 'coeur', 'double'];

const game: CustomGame = {
  type: 'custom',
  id: 'feu-artifice',
  title: "Feu d'artifice",
  icon: '🎆',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const palette = Array.from({ length: 11 }, (_, i) => css(`--spark-${i + 1}`)).concat([css('--spark-gold'), css('--glow')]);
    const white = css('--sky-star');
    const skyTop = css('--sky-night');
    const skyBottom = css('--sky-dusk');
    const hill = css('--sky-hill');
    const gold = css('--spark-gold');
    const colors = [...palette, white];
    const colorIdx = new Map(colors.map((c, i) => [c, i]));
    const goldIdx = colorIdx.get(gold) ?? 0;
    const whiteIdx = colors.length - 1;

    ctx.dragon.freeze(); // évite 7 boucles SVG derrière le canvas plein écran
    const cv = document.createElement('canvas');
    cv.className = 'fa-canvas';
    cv.dataset.bursts = '0';
    ctx.stage.append(cv);
    const g = cv.getContext('2d', { alpha: false })!;
    const bg = document.createElement('canvas');
    const bgc = bg.getContext('2d', { alpha: false })!;

    // Atlas de disques lumineux pré-rendus (1 drawImage au lieu de beginPath+arc+fill par étincelle)
    const SS = 16;
    const sparkAtlas = document.createElement('canvas');
    sparkAtlas.width = SS * colors.length;
    sparkAtlas.height = SS;
    const ag = sparkAtlas.getContext('2d')!;
    colors.forEach((col, i) => {
      const cx = i * SS + SS / 2;
      const cy = SS / 2;
      const gr = ag.createRadialGradient(cx, cy, 1, cx, cy, SS / 2);
      gr.addColorStop(0, white);
      gr.addColorStop(0.4, col);
      gr.addColorStop(1, 'transparent');
      ag.fillStyle = gr;
      ag.fillRect(i * SS, 0, SS, SS);
    });

    let dpr = 1, cw = 0, ch = 0;
    const paintBg = () => {
      bg.width = cv.width;
      bg.height = cv.height;
      bgc.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grad = bgc.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(1, skyBottom);
      bgc.fillStyle = grad;
      bgc.fillRect(0, 0, cw, ch);
      // petites étoiles fixes (même tirage à chaque redimensionnement)
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      bgc.fillStyle = white;
      for (let i = 0; i < 90; i++) {
        bgc.globalAlpha = 0.25 + rnd() * 0.5;
        bgc.beginPath();
        bgc.arc(rnd() * cw, rnd() * ch * 0.75, 0.5 + rnd() * 1.2, 0, Math.PI * 2);
        bgc.fill();
      }
      bgc.globalAlpha = 1;
      // collines et petite ville en silhouette
      bgc.fillStyle = hill;
      bgc.beginPath();
      bgc.moveTo(0, ch);
      for (let x = 0; x <= cw; x += cw / 40) bgc.lineTo(x, ch * 0.9 - Math.sin(x / cw * 7) * ch * 0.025 - Math.sin(x / cw * 17) * ch * 0.012);
      bgc.lineTo(cw, ch);
      bgc.fill();
      for (let i = 0; i < 14; i++) {
        const w = cw * (0.025 + rnd() * 0.03);
        const hh = ch * (0.05 + rnd() * 0.09);
        const x = (i / 14) * cw + rnd() * cw * 0.03;
        bgc.fillRect(x, ch * 0.91 - hh, w, hh + ch * 0.1);
      }
    };
    const pacer = new Pacer(1.5);
    const resize = () => {
      dpr = pacer.dpr;
      cw = ctx.stage.clientWidth;
      ch = ctx.stage.clientHeight;
      cv.width = Math.max(1, Math.round(cw * dpr));
      cv.height = Math.max(1, Math.round(ch * dpr));
      paintBg();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(bg, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(ctx.stage);
    resize();

    const rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let flash = 0;
    let bursts = 0;
    const rand = () => ctx.rng.next();
    const pick = <T,>(l: T[]) => l[Math.floor(rand() * l.length)];
    const scale = () => Math.min(cw, ch);
    const timers: number[] = [];

    // ---- sons (limités pour ne pas saturer pendant le bouquet) ----
    let lastBoom = 0;
    const whistle = () => ctx.sound.tone(500 + rand() * 300, 0.45, 'sine', 0.035, 1500 + rand() * 500);
    const boom = (big: boolean) => {
      const now = performance.now();
      if (now - lastBoom < 70) return;
      lastBoom = now;
      ctx.sound.tone(big ? 90 : 130, 0.5, 'sine', big ? 0.32 : 0.24, 38);
      ctx.sound.play('whoosh');
      if (rand() < 0.5) timers.push(window.setTimeout(() => !ctx.over && ctx.sound.play('sparkle'), dur(250)));
    };

    const launch = (tx: number, ty: number, big = false) => {
      const x = Math.max(cw * 0.05, Math.min(cw * 0.95, tx + (rand() - 0.5) * cw * 0.08));
      ty = Math.min(ty, ch * 0.78);
      const dist = ch - ty;
      rockets.push({ x, y: ch, tx, ty, vy: -Math.max(dist / 0.55, ch * 0.9), color: pick(palette), big });
      whistle();
    };

    const explode = (r: Rocket) => {
      bursts++;
      cv.dataset.bursts = String(bursts);
      boom(r.big);
      flash = Math.min(1, flash + (r.big ? 0.35 : 0.2));
      const shape = pick(SHAPES);
      const S = scale() * (r.big ? 1.25 : 1);
      const c2 = pick(palette);
      const rCi = colorIdx.get(r.color) ?? 0;
      const c2Ci = colorIdx.get(c2) ?? 0;
      const baseN = shape === 'anneau' ? 60 : shape === 'coeur' ? 70 : 95;
      const n = pacer.low ? Math.round(baseN * 0.6) : baseN;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand() * 0.05;
        let sp: number;
        let vx: number;
        let vy: number;
        if (shape === 'coeur') {
          // la courbe du cœur, à l'endroit
          const t = a;
          const hx = 16 * Math.sin(t) ** 3;
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          vx = hx * S * 0.032;
          vy = hy * S * 0.032;
        } else {
          sp = shape === 'anneau' ? S * 0.85 : S * (0.25 + rand() * 0.75) * (shape === 'saule' ? 0.7 : 1);
          vx = Math.cos(a) * sp;
          vy = Math.sin(a) * sp;
        }
        const slow = shape === 'saule';
        const max = slow ? 2.4 + rand() * 0.8 : 1.3 + rand() * 0.7;
        const ci = slow ? goldIdx : shape === 'double' && i % 2 ? c2Ci : rCi;
        sparks.push({ x: r.x, y: r.y, vx, vy, life: max, max, ci, size: (r.big ? 2.6 : 2.1) * (0.8 + rand() * 0.5), slow, twinkle: rand() < 0.3 });
      }
      if (shape === 'double') {
        const extra = pacer.low ? 20 : 40;
        for (let i = 0; i < extra; i++) {
          const a = rand() * Math.PI * 2;
          const sp = S * 0.3 * rand();
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, max: 1, ci: whiteIdx, size: 1.6, slow: false, twinkle: true });
        }
      }
      const cap = pacer.low ? 420 : Math.round(500 + 300 * pacer.dpr);
      if (sparks.length > cap) sparks.splice(0, sparks.length - cap);
    };

    // ---- le temps ----
    const speed = 1000 / dur(1000); // le mode test accélère tout
    let t = 0;
    let lastTap = 0;
    let finale = false;
    let finaleShots = 0;
    let finaleT = 0;
    let done = false;
    let nudged = false;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      if (ctx.over) return;
      if (pacer.tick(now)) resize();
      const dt = Math.min(0.05, (now - last) / 1000) * speed;
      last = now;
      t += dt;

      // fin de la minute : le grand bouquet
      if (!finale && t * 1000 >= DURATION_MS) {
        finale = true;
        finaleT = t;
        void ctx.voice.say('Le grand bouquet !');
      }
      if (finale && finaleShots < FINALE && t - finaleT > finaleShots * 0.14) {
        finaleShots++;
        launch(cw * (0.1 + rand() * 0.8), ch * (0.12 + rand() * 0.4), true);
      }
      if (finale && !done && finaleShots >= FINALE && rockets.length === 0 && sparks.length === 0) {
        done = true;
        cv.dataset.done = '1';
        timers.push(window.setTimeout(() => !ctx.over && ctx.finish(), dur(400)));
      }
      // personne ne touche ? une fusée part toute seule pour inviter
      if (!finale && t - lastTap > 5) {
        lastTap = t;
        launch(cw * (0.2 + rand() * 0.6), ch * (0.2 + rand() * 0.3));
        if (!nudged) {
          nudged = true;
          void ctx.voice.say('Touche le ciel !');
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        r.x += (r.tx - r.x) * Math.min(1, dt * 3);
        if (r.y <= r.ty) {
          rockets.splice(i, 1);
          explode(r);
        } else {
          // traînée d'étincelles
          sparks.push({ x: r.x, y: r.y + 4, vx: (rand() - 0.5) * 20, vy: 30 + rand() * 30, life: 0.35, max: 0.35, ci: goldIdx, size: 1.6, slow: false, twinkle: false });
        }
      }
      const drag = Math.exp(-1.6 * dt);
      const slowDrag = Math.exp(-2.4 * dt);
      const grav = scale() * 0.35;
      let keep = 0;
      for (let i = 0; i < sparks.length; i++) {
        const p = sparks[i];
        p.life -= dt;
        if (p.life <= 0) continue;
        const dr = p.slow ? slowDrag : drag;
        p.vx *= dr;
        p.vy = p.vy * dr + grav * (p.slow ? 0.45 : 1) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        sparks[keep++] = p;
      }
      sparks.length = keep;
      flash = Math.max(0, flash - dt * 1.8);

      // dessin : le fond repeint à demi laisse des traînées
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.32;
      g.drawImage(bg, 0, 0);
      g.globalAlpha = 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flash > 0) {
        g.globalAlpha = flash * 0.18;
        g.fillStyle = white;
        g.fillRect(0, 0, cw, ch);
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = 'lighter';
      for (const r of rockets) {
        const d = (r.big ? 3.4 : 2.8) * 3.2;
        g.drawImage(sparkAtlas, whiteIdx * SS, 0, SS, SS, r.x - d / 2, r.y - d / 2, d, d);
      }
      for (let i = 0; i < sparks.length; i++) {
        const p = sparks[i];
        const k = p.life / p.max;
        let a = Math.min(1, k * 1.6);
        if (p.twinkle) a *= 0.5 + 0.5 * Math.sin(t * 40 + p.x);
        const d = p.size * (0.6 + 0.4 * k) * 3.4;
        g.globalAlpha = a;
        g.drawImage(sparkAtlas, p.ci * SS, 0, SS, SS, p.x - d / 2, p.y - d / 2, d, d);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    ctx.setPrompt("Touche le ciel ! Fais un feu d'artifice !");
    onTap(
      cv,
      (ev) => {
        if (ctx.over || finale) return;
        const e = ev as PointerEvent;
        const r = cv.getBoundingClientRect();
        const hasPoint = typeof e.clientX === 'number' && (e.clientX || e.clientY);
        const x = hasPoint ? e.clientX - r.left : r.width / 2;
        const y = hasPoint ? e.clientY - r.top : r.height / 3;
        lastTap = t;
        cv.dataset.lastTap = `${Math.round(x)},${Math.round(y)}`;
        launch(x, y);
      },
      { cooldown: 90 },
    );

    timers.push(window.setTimeout(() => {
      if (ctx.over) return;
      void ctx.voice.say("Touche le ciel ! Fais un feu d'artifice !");
      nudged = true;
      launch(cw * 0.5, ch * 0.3);
    }, dur(400)));

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      timers.forEach(clearTimeout);
      bg.width = bg.height = 0;
      sparkAtlas.width = sparkAtlas.height = 0;
      cv.width = cv.height = 0;
    };
  },
};

export default game;
