// La simulation de la course de billes, reprise telle quelle du jeu d'origine
// (references/billes-magiques.html, bloc SIM). Les couleurs viennent d'une palette passée à
// buildCourse() (lue dans theme.css par game.ts) : aucune couleur écrite ici.

export const W = 480;
export const R = 10;
export const WORLD_H = 6060;
export const FINISH_Y = 5750;
const G = 950;
const VMAX = 1300;
const MAXM = 26;

export interface Palette {
  marbles: string[];
  white: string;
  gold: string;
  orange: string;
  pink: string;
  blue: string;
  yellow: string;
  green: string;
  purple: string;
  magenta: string;
  indigo: string;
  cyan: string;
  amber: string;
  red: string;
  teal: string;
  sand: string;
  violet: string;
  tangerine: string;
  lilac: string;
  mint: string;
}

export interface Seg { ax: number; ay: number; bx: number; by: number; rad: number; rest: number; fric: number; color: string; kind: string; hit: number; minY: number; maxY: number }
export interface Peg { x: number; y: number; r: number; kind: string; color: string; hit: number }
export interface Spinner { x: number; y: number; L: number; arms: number; om: number; a: number; color: string; bt: number; oe: number }
export interface Slider { y: number; hw: number; gx: number; tx: number; v: number; wait: number; color: string; flash: number }
export interface Boost { s: Seg; t0: number; t1: number; acc: number; dx: number; dy: number; flash: number }
export interface Portal { x: number; y: number; tx: number; ty: number; color: string; r: number; spin: number }
export interface Marble { id: number; color: string; x: number; y: number; vx: number; vy: number; done: boolean; doneT: number; stuck: number; pcd: number; trail: [number, number][]; joy: number }
export interface SimEvent { t: string; x?: number; y?: number; c?: string; i?: number; m?: Marble; big?: number }

export class Sim {
  statics: Seg[] = [];
  pegs: Peg[] = [];
  spinners: Spinner[] = [];
  sliders: Slider[] = [];
  boosts: Boost[] = [];
  portals: Portal[] = [];
  marbles: Marble[] = [];
  events: SimEvent[] = [];
  simTime = 0;
  private nextColor = 0;
  private nextId = 0;
  private LN = { x: 0, y: 0 };

  constructor(
    private P: Palette,
    private rand: () => number = () => 0.5,
  ) {
    this.buildCourse();
  }

  private buildCourse(): void {
    const P = this.P;
    const S = (ax: number, ay: number, bx: number, by: number, o: Partial<Seg> = {}): Seg => {
      const s: Seg = { ax, ay, bx, by, rad: o.rad ?? 4, rest: o.rest ?? 0.3, fric: o.fric ?? 0.004, color: o.color ?? P.white, kind: o.kind ?? 'wall', hit: 0, minY: 0, maxY: 0 };
      s.minY = Math.min(ay, by) - s.rad - R - 4;
      s.maxY = Math.max(ay, by) + s.rad + R + 4;
      this.statics.push(s);
      return s;
    };
    const Pg = (x: number, y: number, r: number, kind = 'peg', color = P.white) => this.pegs.push({ x, y, r, kind, color, hit: 0 });
    const boost = (s: Seg, t0: number, t1: number) => {
      let dx = s.bx - s.ax;
      let dy = s.by - s.ay;
      const L = Math.hypot(dx, dy);
      dx /= L;
      dy /= L;
      if (dy < 0) {
        dx = -dx;
        dy = -dy;
      }
      this.boosts.push({ s, t0, t1, acc: 1500, dx, dy, flash: 0 });
    };
    const sp = (x: number, y: number, L: number, arms: number, om: number, color: string) =>
      this.spinners.push({ x, y, L, arms, om, a: this.rand() * 6.28, color, bt: 0, oe: om });
    S(0, -300, 0, WORLD_H + 50, { kind: 'side', rest: 0.4 });
    S(W, -300, W, WORLD_H + 50, { kind: 'side', rest: 0.4 });
    S(0, 185, 205, 300, { color: P.gold });
    S(W, 185, 275, 300, { color: P.gold });
    const C1 = P.orange;
    const rs: Seg[] = [];
    for (let k = 0; k < 5; k++) {
      const y0 = 340 + k * 140;
      rs.push(k % 2 ? S(W, y0, 80, y0 + 80, { color: C1, rest: 0.2 }) : S(0, y0, 400, y0 + 80, { color: C1, rest: 0.2 }));
    }
    boost(rs[1], 0.15, 0.85);
    boost(rs[3], 0.15, 0.85);
    S(170, 654, 200, 645, { color: C1 });
    S(200, 645, 230, 666, { color: C1 });
    S(W, 1000, 330, 1045, { color: C1, rest: 0.2 });
    const BC = [P.pink, P.blue, P.yellow];
    let bi = 0;
    for (let r = 0; r < 12; r++) {
      const y = 1080 + r * 46;
      const odd = r % 2;
      for (let i = 0; i < (odd ? 7 : 8); i++) {
        const x = odd ? 60 + 60 * i : 30 + 60 * i;
        if ((r === 3 && x === 240) || (r === 7 && (x === 120 || x === 360))) Pg(x, y, 13, 'bumper', BC[bi++ % 3]);
        else Pg(x, y, 5);
      }
    }
    S(0, 1620, 140, 1700, { color: P.blue });
    S(W, 1620, 340, 1700, { color: P.blue });
    sp(150, 1790, 70, 4, 2.4, P.pink);
    sp(330, 1790, 70, 4, -2.4, P.yellow);
    sp(240, 1960, 85, 3, 2, P.blue);
    sp(55, 1960, 40, 2, 3, P.green);
    sp(425, 1960, 40, 2, -3, P.green);
    sp(145, 2130, 72, 4, -2.6, P.orange);
    sp(335, 2130, 72, 4, 2.6, P.purple);
    const BB = [P.magenta, P.indigo, P.cyan, P.amber];
    [[130, 2290], [350, 2290], [240, 2380], [90, 2470], [390, 2470], [240, 2560], [160, 2650], [320, 2650]].forEach(([x, y], i) => Pg(x, y, 20, 'bumper', BB[i % 4]));
    for (const y of [2340, 2560]) {
      S(0, y, 45, y + 80, { kind: 'tramp', color: P.red });
      S(W, y, 435, y + 80, { kind: 'tramp', color: P.red });
    }
    S(0, 2780, 270, 2850, { kind: 'tramp' });
    S(W, 2930, 210, 3000, { kind: 'tramp' });
    S(0, 3080, 270, 3150, { kind: 'tramp' });
    S(W, 3230, 210, 3300, { kind: 'tramp' });
    [3440, 3600, 3760].forEach((y) => this.sliders.push({ y, hw: 36, gx: 120 + this.rand() * 240, tx: 240, v: 0, wait: 0, color: P.teal, flash: 0 }));
    S(0, 3880, 170, 3990, { color: P.sand });
    S(W, 3880, 310, 3990, { color: P.sand });
    sp(240, 4170, 135, 6, 1.5, P.sand);
    S(0, 4300, 195, 4400, { color: P.sand });
    S(W, 4300, 285, 4400, { color: P.sand });
    const pts: Portal[] = [
      { x: 120, y: 4630, tx: 360, ty: 4880, color: P.violet, r: 18, spin: 0 },
      { x: 360, y: 4630, tx: 120, ty: 4880, color: P.tangerine, r: 18, spin: 0 },
    ];
    pts.forEach((p) => this.portals.push(p));
    for (let r = 0; r < 8; r++) {
      const y = 4480 + r * 60;
      const odd = r % 2;
      for (let i = 0; i < (odd ? 6 : 5); i++) {
        const x = odd ? 40 + 80 * i : 80 + 80 * i;
        if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 44 || Math.hypot(p.tx - x, p.ty - y) < 44)) continue;
        Pg(x, y, 6, 'peg', P.lilac);
      }
    }
    S(0, 4960, 150, 5040, { color: P.mint });
    S(W, 4960, 330, 5040, { color: P.mint });
    const f0 = S(0, 5090, 400, 5200, { color: P.mint, rest: 0.2 });
    const f1 = S(W, 5260, 80, 5370, { color: P.mint, rest: 0.2 });
    const f2 = S(0, 5430, 400, 5540, { color: P.mint, rest: 0.2 });
    boost(f0, 0.1, 0.9);
    boost(f1, 0.1, 0.9);
    boost(f2, 0.1, 0.9);
    S(0, 5590, 200, 5680, { color: P.white });
    S(W, 5590, 280, 5680, { color: P.white });
    S(200, 5680, 200, 5800, { color: P.white });
    S(280, 5680, 280, 5800, { color: P.white });
    S(0, 5960, 240, 6020, { color: P.gold, rad: 6 });
    S(240, 6020, W, 5960, { color: P.gold, rad: 6 });
  }

  private blocked(x: number, y: number): boolean {
    for (const s of this.statics) {
      if (s.kind === 'side') continue;
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      let t = ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t) < R + s.rad + 1) return true;
    }
    for (const p of this.pegs) if (Math.hypot(x - p.x, y - p.y) < R + p.r + 1) return true;
    for (const m of this.marbles) if (Math.hypot(x - m.x, y - m.y) < 2 * R) return true;
    return false;
  }

  spawn(x: number, y: number): Marble | null {
    x = Math.max(R + 6, Math.min(W - R - 6, x));
    for (let k = 0; k < 12 && this.blocked(x, y); k++) y -= 8;
    if (this.blocked(x, y)) return null;
    const P = this.P;
    const m: Marble = { id: this.nextId++, color: P.marbles[this.nextColor++ % P.marbles.length], x, y, vx: (this.rand() - 0.5) * 40, vy: 0, done: false, doneT: 0, stuck: 0, pcd: 0, trail: [], joy: 0 };
    this.marbles.push(m);
    if (this.marbles.length > MAXM) {
      const old = this.marbles.find((o) => o.done) || this.marbles[0];
      this.marbles.splice(this.marbles.indexOf(old), 1);
      this.events.push({ t: 'poof', x: old.x, y: old.y, c: old.color });
    }
    return m;
  }

  private collideSeg(m: Marble, ax: number, ay: number, bx: number, by: number, rad: number, rest: number, fric: number, svx: number, svy: number, om: number, cx = 0, cy = 0): number {
    const dx = bx - ax;
    const dy = by - ay;
    const L2 = dx * dx + dy * dy;
    let t = ((m.x - ax) * dx + (m.y - ay) * dy) / L2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t;
    const py = ay + dy * t;
    let nx = m.x - px;
    let ny = m.y - py;
    const md = R + rad;
    const d2 = nx * nx + ny * ny;
    if (d2 >= md * md) return -1;
    let d = Math.sqrt(d2);
    if (d < 1e-6) {
      nx = -dy;
      ny = dx;
      d = Math.sqrt(L2);
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      nx /= d;
      ny /= d;
      d = 0;
    } else {
      nx /= d;
      ny /= d;
    }
    m.x += nx * (md - d);
    m.y += ny * (md - d);
    if (om) {
      svx = -om * (py - cy);
      svy = om * (px - cx);
    }
    const rvx = m.vx - svx;
    const rvy = m.vy - svy;
    const vn = rvx * nx + rvy * ny;
    this.LN.x = nx;
    this.LN.y = ny;
    if (vn >= 0) return 0;
    const tx = -ny;
    const ty = nx;
    const vt = (rvx * tx + rvy * ty) * (1 - fric);
    const nvn = -vn * rest;
    m.vx = svx + nx * nvn + tx * vt;
    m.vy = svy + ny * nvn + ty * vt;
    return -vn;
  }

  private collideCircle(m: Marble, x: number, y: number, r: number, rest: number): number {
    const dx = m.x - x;
    const dy = m.y - y;
    const md = R + r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= md * md) return -1;
    let d = Math.sqrt(d2);
    let nx: number;
    let ny: number;
    if (d < 1e-6) {
      nx = this.rand() - 0.5;
      ny = -1;
      d = Math.hypot(nx, ny);
      nx /= d;
      ny /= d;
    } else {
      nx = dx / d;
      ny = dy / d;
    }
    m.x = x + nx * md;
    m.y = y + ny * md;
    this.LN.x = nx;
    this.LN.y = ny;
    const vn = m.vx * nx + m.vy * ny;
    if (vn < 0) {
      m.vx -= (1 + rest) * vn * nx;
      m.vy -= (1 + rest) * vn * ny;
      return -vn;
    }
    return 0;
  }

  private springOut(m: Marble, minV: number): void {
    const vn = m.vx * this.LN.x + m.vy * this.LN.y;
    if (vn < minV) {
      m.vx += this.LN.x * (minV - vn);
      m.vy += this.LN.y * (minV - vn);
    }
  }

  step(dt: number): void {
    this.simTime += dt;
    const ev = this.events;
    for (const s of this.spinners) {
      s.oe = s.om * (1 + 3 * Math.min(1, s.bt));
      s.bt = Math.max(0, s.bt - dt * 0.6);
      s.a += s.oe * dt;
    }
    for (const s of this.sliders) {
      s.wait -= dt;
      if (s.wait <= 0) {
        s.tx = 60 + this.rand() * 360;
        s.wait = 2 + this.rand() * 2.5;
      }
      const sp = s.flash > 0 ? 520 : 200;
      const d = s.tx - s.gx;
      const mv = Math.max(-sp * dt, Math.min(sp * dt, d));
      s.gx += mv;
      s.v = mv / dt;
    }
    for (const m of this.marbles) {
      m.vy += G * dt;
      for (const b of this.boosts) {
        const s = b.s;
        const dx = s.bx - s.ax;
        const dy = s.by - s.ay;
        const L2 = dx * dx + dy * dy;
        const t = ((m.x - s.ax) * dx + (m.y - s.ay) * dy) / L2;
        if (t < b.t0 || t > b.t1) continue;
        const px = s.ax + dx * t;
        const py = s.ay + dy * t;
        if (Math.hypot(m.x - px, m.y - py) < R + s.rad + 8) {
          const a = b.acc * (b.flash > 0 ? 2.2 : 1);
          m.vx += b.dx * a * dt;
          m.vy += b.dy * a * dt;
        }
      }
      const v = Math.hypot(m.vx, m.vy);
      if (v > VMAX) {
        m.vx *= VMAX / v;
        m.vy *= VMAX / v;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      for (const s of this.statics) {
        if (m.y < s.minY || m.y > s.maxY) continue;
        const imp = this.collideSeg(m, s.ax, s.ay, s.bx, s.by, s.rad, s.rest, s.fric, 0, 0, 0);
        if (imp < 0) continue;
        if (s.kind === 'tramp') {
          if (imp > 60) {
            this.springOut(m, 400);
            s.hit = 1;
            ev.push({ t: 'tramp', x: m.x, y: m.y });
          }
        } else if (imp > 140) ev.push({ t: 'tick', x: m.x, y: m.y, i: imp, m });
      }
      for (const p of this.pegs) {
        if (Math.abs(m.y - p.y) > p.r + R + 1) continue;
        const imp = this.collideCircle(m, p.x, p.y, p.r, p.kind === 'bumper' ? 0.6 : 0.45);
        if (imp < 0) continue;
        if (p.kind === 'bumper') {
          this.springOut(m, imp * 0.5 + 330);
          p.hit = 1;
          ev.push({ t: 'bump', x: p.x, y: p.y, c: p.color });
        } else if (imp > 110) {
          p.hit = 1;
          ev.push({ t: 'tick', x: m.x, y: m.y, i: imp, m });
        }
      }
      for (const s of this.spinners) {
        if (Math.abs(m.y - s.y) > s.L + R + 8) continue;
        this.collideCircle(m, s.x, s.y, 14, 0.4);
        for (let k = 0; k < s.arms; k++) {
          const a = s.a + (k * Math.PI * 2) / s.arms;
          const imp = this.collideSeg(m, s.x, s.y, s.x + Math.cos(a) * s.L, s.y + Math.sin(a) * s.L, 5, 0.35, 0.004, 0, 0, s.oe, s.x, s.y);
          if (imp > 160) ev.push({ t: 'tick', x: m.x, y: m.y, i: imp, m });
        }
      }
      for (const s of this.sliders) {
        if (Math.abs(m.y - s.y) > R + 12) continue;
        this.collideSeg(m, 0, s.y, s.gx - s.hw, s.y, 5, 0.25, 0.004, s.v, 0, 0);
        this.collideSeg(m, s.gx + s.hw, s.y, W, s.y, 5, 0.25, 0.004, s.v, 0, 0);
      }
      if (m.pcd > 0) m.pcd -= dt;
      else
        for (const p of this.portals) {
          if (Math.hypot(m.x - p.x, m.y - p.y) < p.r) {
            ev.push({ t: 'portal', x: p.x, y: p.y, c: p.color });
            m.x = p.tx;
            m.y = p.ty;
            m.pcd = 0.8;
            m.trail.length = 0;
            ev.push({ t: 'portal', x: p.tx, y: p.ty, c: p.color });
            break;
          }
        }
      if (m.x < R + 4) {
        m.x = R + 4;
        if (m.vx < 0) m.vx = -m.vx * 0.4;
      }
      if (m.x > W - R - 4) {
        m.x = W - R - 4;
        if (m.vx > 0) m.vx = -m.vx * 0.4;
      }
      if (m.y < -250) {
        m.y = -250;
        m.vy = Math.max(0, m.vy);
      }
      if (!(m.x === m.x && m.y === m.y)) {
        m.x = 240;
        m.y = 100;
        m.vx = m.vy = 0;
      }
      if (!m.done && m.y > FINISH_Y) {
        m.done = true;
        m.doneT = 0;
        ev.push({ t: 'finish', m });
      }
      if (m.done) m.doneT += dt;
      else {
        if (Math.hypot(m.vx, m.vy) < 25) m.stuck += dt;
        else m.stuck = 0;
        if (m.stuck > 2.5) {
          m.vx += (this.rand() - 0.5) * 320;
          m.vy -= 220;
          m.stuck = 0;
        }
      }
      if (m.joy > 0) m.joy -= dt;
    }
    const ms = this.marbles;
    for (let i = 0; i < ms.length; i++)
      for (let j = i + 1; j < ms.length; j++) {
        const a = ms[i];
        const b = ms[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 4 * R * R) continue;
        let d = Math.sqrt(d2);
        if (d < 1e-6) {
          dx = 0.01;
          dy = 0;
          d = 0.01;
        }
        const nx = dx / d;
        const ny = dy / d;
        const o = (2 * R - d) / 2;
        a.x -= nx * o;
        a.y -= ny * o;
        b.x += nx * o;
        b.y += ny * o;
        const vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vr < 0) {
          const j2 = (-1.85 * vr) / 2;
          a.vx -= j2 * nx;
          a.vy -= j2 * ny;
          b.vx += j2 * nx;
          b.vy += j2 * ny;
        }
      }
    for (let i = ms.length - 1; i >= 0; i--) {
      const m = ms[i];
      if (m.done && m.doneT > 5) {
        ms.splice(i, 1);
        ev.push({ t: 'collect', x: m.x, y: m.y, c: m.color });
      }
    }
  }

  /** Ce que fait un toucher en (x, y) du monde. Rend le genre de chose touchée. */
  tapAt(x: number, y: number, tol: number, canSpawn = true): string | null {
    const ev = this.events;
    let best: Marble | null = null;
    let bd = 1e9;
    for (const m of this.marbles) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    if (best && bd < R + tol) {
      best.vy = -520 - this.rand() * 120;
      best.vx += (this.rand() - 0.5) * 200;
      best.joy = 1.2;
      best.stuck = 0;
      ev.push({ t: 'jump', x: best.x, y: best.y, c: best.color });
      return 'marble';
    }
    for (const p of this.pegs)
      if (p.kind === 'bumper' && Math.hypot(p.x - x, p.y - y) < p.r + tol) {
        p.hit = 1;
        for (const m of this.marbles) {
          const dx = m.x - p.x;
          const dy = m.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 120 && d > 0) {
            m.vx += (dx / d) * 480;
            m.vy += (dy / d) * 480 - 120;
          }
        }
        ev.push({ t: 'bump', x: p.x, y: p.y, c: p.color, big: 1 });
        return 'bumper';
      }
    for (const s of this.spinners)
      if (Math.hypot(s.x - x, s.y - y) < s.L + tol * 0.5) {
        s.bt = 2.5;
        ev.push({ t: 'spin', x: s.x, y: s.y, c: s.color });
        return 'spinner';
      }
    for (const p of this.portals)
      for (const [px, py] of [[p.x, p.y], [p.tx, p.ty]])
        if (Math.hypot(px - x, py - y) < p.r + tol) {
          p.spin = 1.5;
          ev.push({ t: 'portal', x: px, y: py, c: p.color });
          return 'portal';
        }
    for (const s of this.sliders)
      if (Math.abs(s.y - y) < tol + 6) {
        s.tx = Math.max(60, Math.min(420, x));
        s.wait = 3;
        s.flash = 1;
        ev.push({ t: 'slide', x, y: s.y });
        return 'slider';
      }
    for (const s of this.statics) {
      if (s.kind !== 'tramp') continue;
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      let t = ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t) < tol + 4) {
        s.hit = 1;
        let nx = -dy;
        let ny = dx;
        const l = Math.hypot(nx, ny);
        nx /= l;
        ny /= l;
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        for (const m of this.marbles) {
          const u = ((m.x - s.ax) * dx + (m.y - s.ay) * dy) / (dx * dx + dy * dy);
          if (u < 0 || u > 1) continue;
          if (Math.hypot(m.x - s.ax - dx * u, m.y - s.ay - dy * u) < R + 40) {
            m.vx += nx * 650;
            m.vy += ny * 650;
            m.joy = 1;
          }
        }
        ev.push({ t: 'tramp', x, y, big: 1 });
        return 'tramp';
      }
    }
    for (const b of this.boosts) {
      const s = b.s;
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      const t = ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy);
      if (t < b.t0 - 0.05 || t > b.t1 + 0.05) continue;
      if (Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t) < tol + 6) {
        b.flash = 2;
        ev.push({ t: 'turbo', x, y });
        return 'boost';
      }
    }
    for (const p of this.pegs)
      if (p.kind === 'peg' && Math.hypot(p.x - x, p.y - y) < p.r + tol * 0.6) {
        p.hit = 1;
        ev.push({ t: 'note', x: p.x, y: p.y });
        return 'peg';
      }
    if (!canSpawn) return null;
    const m = this.spawn(x, y);
    if (m) {
      ev.push({ t: 'spawn', x: m.x, y: m.y, c: m.color });
      return 'spawn';
    }
    return null;
  }
}
