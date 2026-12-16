// La route vue de derrière la voiture : un canvas en perspective simple. Le sol est plat, fait de
// bandes ; tout le reste est une image posée debout. Deux courbures donnent le charme : la route
// tourne doucement au loin, et le sol plonge derrière l'horizon (les maisons montent de derrière).

import type { Voyage } from './voyage';
import { body, scenery, specialCar } from './drawings';
import type { Traffic } from '../../content/voiture';
import { wait } from '../../core/time';
import { Pacer } from '../../core/pace';
import { createRng, type Rng } from '../../core/rng';
import { CAR_M, CAR_W, SCENERY, THINGS, VEHICLES, PLACES, carBack, headBack, headFront, sign, type Art } from './art';
import { DUCK_GAP, DUCKLINGS, laneX, type Drive } from './drive';
import { raster, resolver, sized, type Sprite } from './sprites';
import { LANE, type PlaceId, type Side } from './trip';

/** La caméra suit à cette distance (m), et voit à peu près ce qu'il faut du bas de la route. */
const BACK = 12;
const DROP = 0.0004;
const WALK = 2.8;
/** La voie qui brille : d'un peu derrière la voiture à loin devant (m). */
const GLOW_BACK = 5;
const GLOW_AHEAD = 30;

interface Prop {
  sprite: string;
  x: number;
  s: number;
}
interface Puff {
  x: number;
  s: number;
  h: number;
  vx: number;
  vh: number;
  r: number;
  age: number;
  life: number;
  color: string;
}
type Pt = [number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const HALF_PI = Math.PI / 2;

export class RoadView {
  private g: CanvasRenderingContext2D;
  private sprites = new Map<string, Sprite>();
  private props: Prop[][] = [];
  private bends: number[];
  private puffs: Puff[] = [];
  private smoke = createRng(901);
  private color: (name: string) => string;
  private resolve: (t: string) => string;
  private sky: HTMLCanvasElement | null = null;
  private w = 1;
  private h = 1;
  private dpr = 1;
  /** Finesse de l’image ; baisse si l'appareil ne suit pas. */
  private pacer = new Pacer();
  private k = 60;
  private f = 720;
  private hz = 80;
  private camH = 4;
  private ridgeZ = 100;
  private ridgeY = 150;
  private cam = { x: 0, s: 0, yaw: 0 };
  private cosYaw = 1;
  private sinYaw = 0;
  private side = 0; // écart de la caméra par rapport à la voiture
  private lastX = 0;
  private bend = 0;
  private pan = 0;
  private leg = -1;
  private time = 0;
  private puffIn = 0;
  private head = 0;
  private headWant = 0;
  private headUntil = 0;
  private wob = 9;
  private hop = 9;
  /** Éclat de chaque voie, de 0 à 1. */
  private glow = [0, 0, 0];

  constructor(
    private canvas: HTMLCanvasElement,
    private drive: Drive,
    private place: PlaceId,
    private rng: Rng,
    private voyage: Voyage,
    private discover: (id: Traffic) => void,
  ) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    this.resolve = resolver(canvas);
    const palette: Record<string, string> = {};
    this.color = (name) => (palette[name] ??= this.resolve(`var(--${name})`));
    this.bends = drive.trip.legs.map(() => (rng.next() < 0.5 ? -1 : 1) * (0.0016 + rng.next() * 0.0012));
    this.props = drive.trip.legs.map((_, i) => this.decorate(i));
    this.side = 0;
    this.resize();
  }

  private get world() {
    return this.voyage.route[this.drive.i];
  }
  private get dark() {
    return this.world === 'nuit' || this.world === 'lune';
  }
  private get sea() {
    return this.world === 'mer' || this.world === 'pirate';
  }
  private seen = new Set<Traffic>();
  private specials = new WeakMap<object, Traffic | undefined>();
  private count = 0;
  private mixer = (x: number, y: number, w: number, h: number) => {
    const g = this.g;
    g.save();
    g.translate(x, y - h * 0.565);
    g.rotate(this.time * 3);
    g.strokeStyle = this.color('road-blue');
    g.lineWidth = w * 0.065;
    g.beginPath();
    for (let i = 0; i < 3; i++) g.arc(0, 0, w * 0.16, i * 2.094, i * 2.094 + 1);
    g.stroke();
    g.restore();
  };
  async updateCar(carried = 0) {
    this.sprites.set('carFront', await raster(body(this.voyage.log, carried), this.k * this.dpr, this.resolve));
  }
  near?: Traffic;
  async changeBranch() {
    this.props[2] = this.decorate(2);
    const id = this.voyage.route[2];
    if (id === 'ville' || this.sprites.has(id + 0)) return;
    if (id === 'bois' && !this.sprites.has('sapin')) this.sprites.set('sapin', await raster(SCENERY.sapin, this.k * this.dpr * 0.6, this.resolve));
    await Promise.all(
      [0, 1, 2, 3].map(async (n) => {
        this.sprites.set(id + n, await raster(scenery(id, n), this.k * this.dpr * 0.6, this.resolve));
      }),
    );
  }

  async load(): Promise<void> {
    const all: Record<string, [Art, number]> = {};
    const needed = new Set(this.drive.trip.legs.flatMap((l) => l.items.map((it) => (it.type === 'slow' ? it.kind : it.type))));
    for (const [id, a] of Object.entries(VEHICLES)) if (id !== 'pompiers' || needed.has('fire')) all[id] = [a, 0.75];
    for (const p of this.props.flat()) if (SCENERY[p.sprite]) all[p.sprite] = [SCENERY[p.sprite], 0.6];
    for (const id of new Set(this.voyage.route))
      if (id !== 'ville') {
        for (let n = 0; n < 4; n++) all[id + n] = [scenery(id, n), 0.6];
      }
    for (const id of this.voyage.fleet) all[id] = [specialCar(id), 0.75];
    for (const [id, a] of Object.entries(THINGS)) {
      if (id === 'arc' && !needed.has('rainbow')) continue;
      if ((id === 'maman' || id === 'caneton') && !needed.has('ducks')) continue;
      all[id] = [a, id === 'arc' ? 0.6 : 0.8];
    }
    all.carBack = [carBack, 1];
    all.carFront = [body(this.voyage.log), 1];
    const m = (CAR_M / CAR_W) * 200 * 0.8;
    all.headBack = [{ ...headBack, m }, 1];
    all.headFront = [{ ...headFront(), m }, 1];
    // la destination : aussi grande que le ciel le permet, vue du parking
    const goal = PLACES[this.place].art;
    const z = 18 + BACK;
    all.but = [{ ...goal, m: Math.min(14, ((this.sy(z) - 8) * z * goal.w) / (this.f * goal.h)) }, 0.7];
    all.left = [sign(this.place, 'left'), 0.5];
    all.right = [sign(this.place, 'right'), 0.5];
    // Répartir le décodage pendant la montée en voiture. Une longue tâche au
    // tout début retarde le saut du dragon sur les anciens processeurs.
    const entries = Object.entries(all);
    for (let i = 0; i < entries.length; i += 7) {
      if (i) await wait(120);
      await Promise.all(
        entries.slice(i, i + 7).map(async ([id, [a, q]]) => {
          this.sprites.set(id, await raster(a, this.k * this.dpr * q, this.resolve));
        }),
      );
    }
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.w = this.canvas.clientWidth || r.width || 844;
    this.h = this.canvas.clientHeight || r.height || 390;
    this.dpr = this.pacer.dpr;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.k = Math.min(this.h * 0.165, this.w * 0.082);
    this.f = this.k * BACK;
    // les roues juste au-dessus de la barre du temps, l'horizon un peu au-dessus du milieu
    const carY = this.h * 0.9;
    const want = this.h * 0.4;
    let lo = 1;
    let hi = 9;
    for (let n = 0; n < 24; n++) {
      this.camH = (lo + hi) / 2;
      this.hz = carY - (this.f * (this.camH + DROP * BACK * BACK)) / BACK;
      this.ridgeZ = Math.sqrt(this.camH / DROP);
      this.ridgeY = this.hz + 2 * this.f * Math.sqrt(this.camH * DROP);
      if (this.ridgeY > want) lo = this.camH;
      else hi = this.camH;
    }
    this.sky = this.paintSky();
  }

  /** Appelé à chaque image : un téléphone à la traîne reçoit une image moins fine. */
  pace(now: number): void {
    if (this.pacer.tick(now)) this.resize();
  }

  /** Où est la voiture à l'écran (px CSS) : pour savoir si on touche à sa gauche ou à sa droite. */
  car(): { x: number; y: number; w: number; h: number } {
    const w = CAR_M * this.k;
    const p = this.project(this.drive.x, this.drive.s);
    return { x: p ? p.x : this.w / 2, y: this.h * 0.9 - w * 0.45, w: w * 1.05, h: w };
  }

  /** Le doigt est sur la voie d'à côté ? Au loin, elle passe au-dessus de la voiture à l'écran. */
  laneAt(x: number, y: number): Side | null {
    const d = this.drive;
    const q = (y - this.hz) / this.f;
    const root = q * q - 4 * DROP * this.camH;
    if (d.state !== 'drive' || q <= 0 || root < 0) return null;
    const Z = (q - Math.sqrt(root)) / (2 * DROP);
    if (Z < BACK + 2 || Z > BACK + GLOW_AHEAD) return null;
    const off = this.cam.x + ((x - this.w / 2) * Z) / this.f - this.bend * Z * Z - laneX(d.lane);
    if (Math.abs(off) < LANE / 2 || Math.abs(off) > LANE * 1.5) return null;
    return off < 0 ? 'left' : 'right';
  }

  /** La voiture se dandine (elle ne peut pas aller là). */
  wobble(): void {
    this.wob = 0;
  }
  /** Elle sautille (klaxon, étoile). */
  bounce(): void {
    this.hop = 0;
  }
  /** Le dragon se retourne vers l'enfant. */
  smile(seconds = 1.6): void {
    this.headUntil = this.time + seconds;
  }
  sparkle(colors = ['coin', 'coin-light', 'white']): void {
    const d = this.drive;
    for (let n = 0; n < 16; n++) {
      const a = (n / 16) * Math.PI * 2;
      this.puffs.push({
        x: d.x + Math.cos(a),
        s: d.s + 1,
        h: 1.6 + Math.sin(a),
        vx: Math.cos(a) * 5,
        vh: 2 + Math.sin(a) * 5,
        r: 0.2,
        age: 0,
        life: 0.8,
        color: this.color(colors[n % colors.length]),
      });
    }
  }

  // ---------- Le décor au bord de la route ----------

  private decorate(i: number): Prop[] {
    const { legs } = this.drive.trip;
    const leg = legs[i];
    const hw = leg.lanes * LANE;
    const prev = legs[i - 1];
    const next = legs[i + 1];
    const out: Prop[] = [];
    const from = prev ? -85 : 4;
    const to = leg.length - (next ? next.lanes * LANE + 13 : 22);
    const houses = ['maison1', 'maison2', 'maison3', 'maison4', 'tour1', 'tour2'];
    const green = ['arbre', 'sapin', 'arbre', 'buisson'];
    for (const side of [-1, 1]) {
      // de ce côté arrive la route d'avant ; en face est planté le panneau
      const joins = prev && (prev.turn === 'right' ? 1 : -1) === side;
      const gap = !prev ? 0 : joins ? prev.lanes * LANE + 14 : 13;
      let last = '';
      for (let s = from, n = 0; s < to; s += 6.2, n++) {
        if (Math.abs(s) < gap) continue;
        const jit = this.rng.next();
        const world = this.voyage.route[i];
        if (world !== 'ville') {
          const forest = ['bois', 'neige', 'mont'].includes(world);
          const sprite = forest && n % 2 ? 'sapin' : world === 'nuit' && n % 2 ? 'lampe' : world + ((n + (side > 0 ? 1 : 0) + Math.floor(n / 4)) % 4);
          if (n % 3 === 0 && jit < 0.57 && world !== 'nuit') continue;
          out.push({ sprite, x: side * (hw + (n % 2 ? 4 : 8) + jit), s });
          continue;
        }
        if (n % 2) {
          out.push({ sprite: n % 4 === 1 ? 'lampe' : this.rng.pick(green), x: side * (hw + (n % 4 === 1 ? 1.9 : 4.6 + jit)), s });
          continue;
        }
        const pick = this.rng.pick(this.rng.next() < 0.78 ? houses.filter((x) => x !== last) : green);
        last = pick;
        out.push({ sprite: pick, x: side * (hw + WALK + 6.4 + jit * 1.5), s });
        if (jit > 0.5) out.push({ sprite: this.rng.pick(green), x: side * (hw + WALK + 16 + jit * 6), s: s + 3 });
      }
    }
    return out;
  }

  // ---------- Projection ----------

  /** Repère du tronçon → repère de la caméra. */
  private view(x: number, s: number): Pt {
    const dx = x - this.cam.x;
    const ds = s - this.cam.s;
    if (this.cam.yaw === 0) return [dx, ds];
    const c = this.cosYaw;
    const n = this.sinYaw;
    return [dx * c - ds * n, ds * c + dx * n];
  }
  private sx = (X: number, Z: number) => this.w / 2 + (this.f * (X + this.bend * Z * Z)) / Z;
  private sy = (Z: number, h = 0) => this.hz + (this.f * (this.camH - h + DROP * Z * Z)) / Z;

  private project(x: number, s: number): { x: number; y: number; k: number } | null {
    const [X, Z] = this.view(x, s);
    return Z < 1 ? null : { x: this.sx(X, Z), y: this.sy(Z), k: this.f / Z };
  }

  /** Un point du tronçon d'après, dans le repère de celui-ci. */
  private ahead = (x: number, s: number): Pt => {
    const dir = this.drive.leg.turn === 'left' ? -1 : 1;
    return [dir * s, this.drive.leg.length - dir * x];
  };
  private here = (x: number, s: number): Pt => [x, s];

  /** Ajoute au tracé une bande de sol [x0,x1]×[s0,s1], coupée devant et à l'horizon. */
  private strip(x0: number, x1: number, s0: number, s1: number, frame: (x: number, s: number) => Pt, step = 7): void {
    const g = this.g;
    const far = this.ridgeZ;
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    // Dans l'axe, les deux côtés partagent les mêmes profondeurs. Tracer le
    // contour une seule fois, en conservant chaque sommet de la courbe.
    if (frame === this.here && this.cam.yaw === 0 && s1 >= s0) {
      const left = x0 - this.cam.x;
      const right = x1 - this.cam.x;
      const start = s0 - this.cam.s;
      const end = s1 - this.cam.s;
      if (end < 4 || start > far) return;
      const a = Math.max(4, start),
        b = Math.min(far, end);
      g.moveTo(this.sx(left, a), this.sy(a));
      g.lineTo(this.sx(right, a), this.sy(a));
      const stepZ = (s1 - s0) / n;
      for (let i = 1; i < n; i++) {
        const z = start + i * stepZ;
        if (z > a && z < b) g.lineTo(this.sx(right, z), this.sy(z));
      }
      g.lineTo(this.sx(right, b), this.sy(b));
      g.lineTo(this.sx(left, b), this.sy(b));
      for (let i = n - 1; i > 0; i--) {
        const z = start + i * stepZ;
        if (z > a && z < b) g.lineTo(this.sx(left, z), this.sy(z));
      }
      g.closePath();
      return;
    }
    const row = (i: number): [Pt, Pt] => {
      const s = s0 + ((s1 - s0) * i) / n;
      return [this.view(...frame(x0, s)), this.view(...frame(x1, s))];
    };
    let a = row(0);
    for (let i = 1; i <= n; i++) {
      const b = row(i);
      const quad: Pt[] = [a[0], a[1], b[1], b[0]];
      a = b;
      if (quad.every((p) => p[1] < 4) || quad.every((p) => p[1] > far)) continue;
      const poly = quad.every((p) => p[1] >= 4 && p[1] <= far)
        ? quad
        : cut(
            cut(quad, (p) => p[1] - 4),
            (p) => far - p[1],
          );
      poly.forEach((p, j) => (j ? g.lineTo(this.sx(p[0], p[1]), this.sy(p[1])) : g.moveTo(this.sx(p[0], p[1]), this.sy(p[1]))));
      if (poly.length) g.closePath();
    }
  }

  private fill(color: string, draw: () => void): void {
    this.g.beginPath();
    draw();
    this.g.fillStyle = this.color(color);
    this.g.fill();
  }

  // ---------- Image par image ----------

  /** `dt` en secondes de jeu. */
  frame(dt: number): void {
    const d = this.drive;
    this.time += dt;
    this.follow(dt);
    this.cosYaw = Math.cos(this.cam.yaw);
    this.sinYaw = Math.sin(this.cam.yaw);
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSky();

    type Thing = { z: number; draw: () => void };
    const things: Thing[] = [];
    const put = (
      id: string,
      x: number,
      s: number,
      o: { lift?: number; flip?: boolean; alpha?: number; tilt?: number; after?: (px: number, py: number, w: number, h: number) => void } = {},
    ) => {
      const sp = this.sprites.get(id);
      const [X, Z] = this.view(x, s);
      if (!sp || Z < 5 || Z > this.ridgeZ * 1.55) return;
      const k = this.f / Z;
      const w = sp.w * k;
      const h = sp.h * k;
      const px = this.sx(X, Z);
      if (px + w / 2 < 0 || px - w / 2 > this.w) return;
      const py = this.sy(Z, o.lift ?? 0);
      const alpha = (o.alpha ?? 1) * clamp((Z - 5) / 3);
      things.push({
        z: Z,
        draw: () => {
          if (alpha !== 1) g.globalAlpha = alpha;
          if (o.flip || o.tilt) {
            g.save();
            g.translate(px, py);
            if (o.tilt) g.rotate(o.tilt);
            if (o.flip) g.scale(-1, 1);
            g.drawImage(sized(sp, w * this.dpr), -w / 2, -h, w, h);
            g.restore();
          } else g.drawImage(sized(sp, w * this.dpr), px - w / 2, py - h, w, h);
          o.after?.(px, py, w, h);
          if (alpha !== 1 || o.after) g.globalAlpha = 1;
        },
      });
    };

    const leg = d.leg;
    const next = d.trip.legs[d.i + 1];
    for (const p of this.props[d.i]) if (p.s > this.cam.s - 24 && p.s < this.cam.s + this.ridgeZ * 1.6) put(p.sprite, p.x, p.s);
    if (next && leg.length - d.s < 150) {
      for (const p of this.props[d.i + 1]) {
        if (p.s < 95) put(p.sprite, ...this.ahead(p.x, p.s));
      }
      if (d.i !== 1) put(leg.turn!, 4, leg.length + next.lanes * LANE + 3.4);
    }
    if (!next) put('but', 3.5, leg.length + 3);
    for (const it of leg.items) {
      if (it.type === 'star' && !d.taken.has(it)) {
        const t = this.time * 3 + it.s;
        put('etoile', laneX(it.lane), it.s + 1, { lift: 0.3 + Math.sin(t) * 0.18, tilt: Math.sin(t * 0.7) * 0.14 });
      }
      if (it.type === 'rainbow') put('arc', 0, it.s + 2, { alpha: clamp((it.s + 1 - d.s) / 4 + 0.3) });
    }
    for (const k of d.ducks) {
      for (let n = 0; n <= DUCKLINGS; n++) {
        const step = this.time * 11 + n * 1.7;
        const hop = k.walking ? Math.abs(Math.sin(step)) * 0.12 : 0;
        put(n ? 'caneton' : 'maman', k.x + n * DUCK_GAP + (n ? 0.2 : 0), k.s, {
          lift: hop + (this.hop < 0.5 ? Math.sin(this.hop * 6.2) * 0.5 : 0),
          tilt: k.walking ? Math.sin(step) * 0.09 : 0,
        });
      }
    }
    this.near = undefined;
    for (const v of d.vehicles) {
      let special = this.specials.get(v);
      if (v.dir === -1 && !special && !this.specials.has(v)) {
        const fleet = this.voyage.fleet;
        const n = this.count++;
        if (n % 3 === 0 && n / 3 < fleet.length) special = fleet[n / 3];
        this.specials.set(v, special);
      }
      if (special && v.s > d.s && v.s - d.s < 35) {
        this.near = special;
        if (!this.seen.has(special)) {
          this.seen.add(special);
          this.discover(special);
        }
      }
      const moving = v.v > 0.1 ? Math.abs(Math.sin(this.time * (v.kind === 'tracteur' ? 13 : 9) + v.s)) * (v.kind === 'tracteur' ? 0.09 : 0.04) : 0;
      const beacon = v.kind === 'pompiers' ? 'road-blue' : v.kind === 'poubelle' ? 'road-yellow' : '';
      put(special ?? v.kind, v.x, v.s, {
        tilt: special === 'jumeau' ? Math.sin(this.time * 9) * 0.08 : 0,
        alpha: clamp(v.age / 0.6),
        lift: moving,
        after:
          special === 'beton' ? this.mixer : beacon ? (px, py, w, h) => this.flash(px, py, w, h, beacon, v.kind === 'pompiers' ? 12 : 6) : undefined,
      });
    }
    for (const p of this.puffs) {
      const [X, Z] = this.view(p.x, p.s);
      if (Z < 5 || Z > this.ridgeZ) continue;
      things.push({
        z: Z,
        draw: () => {
          const t = p.age / p.life;
          g.globalAlpha = (1 - t) * 0.85;
          g.fillStyle = p.color;
          g.beginPath();
          g.arc(this.sx(X, Z), this.sy(Z, p.h), (p.r * (1 + t * 1.6) * this.f) / Z, 0, 7);
          g.fill();
          g.globalAlpha = 1;
        },
      });
    }
    things.push({ z: BACK, draw: () => this.drawCar() });
    things.sort((a, b) => b.z - a.z);
    let i = 0;
    for (; i < things.length && things[i].z > this.ridgeZ; i++) things[i].draw();
    this.ground();
    for (; i < things.length; i++) things[i].draw();
    if (d.turbo > 0) this.streaks();
  }

  private follow(dt: number): void {
    const d = this.drive;
    const c = this.cam;
    if (d.i !== this.leg) {
      // nouveau tronçon : même caméra, vue du nouveau repère
      if (this.leg >= 0) {
        const dir = d.trip.legs[this.leg].turn === 'left' ? -1 : 1;
        c.yaw -= dir * HALF_PI;
        this.pan += dir * HALF_PI;
      }
      if (this.leg >= 0 && this.world !== this.voyage.route[this.leg]) this.sky = this.paintSky();
      this.leg = d.i;
      this.lastX = d.x;
      this.glow = [0, 0, 0];
      this.puffs = [];
    }
    const turning = d.state === 'turn';
    c.yaw += ((turning ? d.yaw : 0) - c.yaw) * Math.min(1, dt * (turning ? 5 : 3.5));
    if (turning) this.side += -this.side * Math.min(1, dt * 2);
    else {
      // la caméra rattrape la voiture sans se presser : on la voit changer de voie
      this.side = (this.side + this.lastX - d.x) * Math.max(0, 1 - dt * 2.6);
    }
    this.lastX = d.x;
    c.x = d.x + this.side * Math.cos(c.yaw) - BACK * Math.sin(c.yaw);
    c.s = d.s - this.side * Math.sin(c.yaw) - BACK * Math.cos(c.yaw);
    const t = clamp((d.s - 18) / (d.leg.length - 78));
    this.bend = turning ? 0 : this.bends[d.i] * Math.sin(t * Math.PI) ** 2;
    this.pan += this.bend * d.v * dt * 0.8;

    const open = d.blocked ? d.open() : [];
    this.glow = this.glow.map((v, n) => v + ((open.includes(n) ? 1 : 0) - v) * Math.min(1, dt * 6));

    this.wob += dt;
    this.hop += dt;
    this.headWant = this.time < this.headUntil ? 1 : 0;
    this.head += (this.headWant - this.head) * Math.min(1, dt * 9);

    // pots d'échappement et fumée du tracteur
    this.puffIn -= dt;
    if (this.puffIn < 0) {
      this.puffIn = d.turbo > 0 ? 0.05 : 0.22;
      const puff = (x: number, s: number, h: number, r: number, color: string) =>
        this.puffs.push({ x, s, h, vx: (this.smoke.next() - 0.5) * 0.6, vh: 0.9, r, age: 0, life: 0.9, color: this.color(color) });
      if (d.turbo > 0) ['road-car', 'road-yellow', 'road-green', 'road-blue'].forEach((col, n) => puff(d.x - 0.9 + n * 0.6, d.s - 1, 0.3, 0.22, col));
      else if (d.v > 2) puff(d.x - 0.47, d.s - 0.6, 0.15, 0.12, 'white');
      for (const v of d.vehicles) if (v.kind === 'tracteur') puff(v.x + 0.65, v.s + 0.1, 3.1, 0.24, 'road-metal');
    }
    for (const p of this.puffs) {
      p.age += dt;
      p.x += p.vx * dt;
      p.h += p.vh * dt;
      if (p.r >= 0.2 && p.life < 0.9) p.s += d.v * dt; // les étincelles suivent la voiture
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life).slice(-70);
  }

  private ground(): void {
    const d = this.drive;
    const g = this.g;
    const leg = d.leg;
    const next = d.trip.legs[d.i + 1];
    const L = leg.length;
    const hw = leg.lanes * LANE;
    const nw = next ? next.lanes * LANE : 0;
    const near = this.cam.s - 2;
    const far = Math.min(L, this.cam.s + 130);
    const cross = next && L - this.cam.s < 140;

    const ground = this.sea
      ? 'water'
      : this.world === 'neige'
        ? 'sky-bottom'
        : this.world === 'sable'
          ? 'walk'
          : this.world === 'magie'
            ? 'wall-rose'
            : this.world === 'lune'
              ? 'metal-dark'
              : this.dark
                ? 'tyre-light'
                : 'grass';
    g.fillStyle = this.color('road-' + ground);
    g.fillRect(0, this.ridgeY - 1, this.w, this.h);
    const bands = clamp(1 - Math.abs(this.cam.yaw) * 5);
    if (bands > 0 && ground === 'grass') {
      g.globalAlpha = bands;
      this.fill('road-grass-2', () => {
        for (let s = Math.floor(near / 14) * 14; s < near + 110; s += 14) this.strip(-120, 120, s, s + 7, this.here);
      });
      g.globalAlpha = 1;
    }
    const end = next ? L + nw : L - 13;
    const both = (color: string, m: number, n0 = 0) =>
      this.fill(color, () => {
        this.strip(-hw - m, hw + m, near, Math.min(end + n0, far + 12), this.here);
        if (cross) this.strip(-nw - m, nw + m, -95, 95, this.ahead);
        if (!next) this.strip(-hw - 9 - m, hw + 9 + m, L - 14 - m, L + 6, this.here);
      });
    both('road-walk-edge', WALK + 0.35);
    both('road-walk', WALK);
    both('road-line', 0.35);
    this.fill('road-asphalt', () => {
      this.strip(-hw, hw, near, Math.min(end, far + 12), this.here);
      if (cross) this.strip(-nw, nw, -95, 95, this.ahead);
    });

    // coincé derrière un véhicule : la voie libre d'à côté brille
    this.glow.forEach((v, n) => {
      if (v < 0.02) return;
      const end = Math.min(d.s + GLOW_AHEAD, next ? L - nw - 1 : L - 14);
      const band = (s0: number, s1: number) =>
        this.strip(n * LANE + 0.25, (n + 1) * LANE - 0.25, Math.max(s0, d.s - GLOW_BACK), Math.min(s1, end), this.here);
      g.globalAlpha = v * (0.82 + 0.1 * Math.sin(this.time * 5));
      this.fill('glow', () => band(d.s - GLOW_BACK, end));
      // des vagues claires filent vers l'avant
      g.globalAlpha = v * 0.6;
      this.fill('white', () => {
        for (let s = d.s - GLOW_BACK - 8 + ((this.time * 9) % 8); s < end; s += 8) if (s + 2.4 > d.s - GLOW_BACK) band(s, s + 2.4);
      });
      g.globalAlpha = 1;
    });

    // marquage : double ligne au milieu, tirets entre les voies
    const marks = (lanes: number, s0: number, s1: number, frame: (x: number, s: number) => Pt) => {
      this.strip(-0.42, -0.16, s0, s1, frame);
      this.strip(0.16, 0.42, s0, s1, frame);
      for (let s = Math.floor(s0 / 8) * 8; s < s1; s += 8) {
        if (s < s0 || s + 3.4 > s1) continue;
        for (let n = 1; n < lanes; n++) for (const side of [-1, 1]) this.strip(side * n * LANE - 0.13, side * n * LANE + 0.13, s, s + 3.4, frame);
      }
    };
    const stop = next ? L - nw - 1 : L - 14;
    this.fill('road-line', () => {
      marks(leg.lanes, near, Math.min(stop, far), this.here);
      if (next) this.strip(0.4, hw, stop - 0.9, stop, this.here);
      if (cross) {
        marks(next.lanes, hw + 1, 95, this.ahead);
        marks(next.lanes, -95, -hw - 1, this.ahead);
      }
      // passage des canards
      for (const k of d.ducks) for (let x = -hw + 0.6; x < hw - 0.8; x += 1.75) this.strip(x, x + 0.95, k.s - 1.7, k.s + 1.7, this.here);
    });
  }

  private drawCar(): void {
    const g = this.g;
    const d = this.drive;
    const p = this.project(d.x, d.s);
    const front = this.sprites.get('carFront');
    if (!p || !front) return;
    const back = this.sprites.get('carBack')!;
    const face = this.sprites.get(this.head > 0.5 ? 'headFront' : 'headBack')!;
    const u = p.k;
    const wob = this.wob < 0.7 ? Math.sin(this.wob * 28) * (0.7 - this.wob) : 0;
    const jump = this.hop < 0.45 ? Math.sin((this.hop / 0.45) * Math.PI) * 0.35 : 0;
    const shake = d.v > 0.5 ? Math.sin(this.time * 17) * 0.018 : Math.sin(this.time * 30) * 0.006;
    const lean = (d.yaw - this.cam.yaw) * 0.32;
    const put = (sp: Sprite, dy: number, sx = 1) => {
      g.save();
      g.scale(sx, 1);
      g.drawImage(sp.cv, (-sp.w / 2) * u, (-sp.h - dy) * u, sp.w * u, sp.h * u);
      g.restore();
    };
    g.save();
    g.translate(p.x + wob * u * 0.5, p.y);
    g.fillStyle = this.color('shadow-strong');
    g.beginPath();
    g.ellipse(0, -0.06 * u, 1.45 * u, 0.22 * u, 0, 0, 7);
    g.fill();
    const id = this.voyage.log.car;
    if (this.dark) {
      g.fillStyle = this.color('road-yellow');
      g.globalAlpha = 0.21;
      g.beginPath();
      g.moveTo(-u, 0);
      g.lineTo(-2 * u, -3 * u);
      g.lineTo(2 * u, -3 * u);
      g.lineTo(u, 0);
      g.fill();
      g.globalAlpha = 1;
    }
    const lift = id === 'ovni' ? 0.38 + 0.15 * Math.sin(this.time * 4) : id === 'monster' ? Math.abs(Math.sin(this.time * 6)) * 0.18 : 0;
    g.translate(0, -(jump + shake + lift) * u);
    g.rotate(lean + wob * 0.12);
    put(back, 0);
    g.save();
    g.rotate(-lean * 0.8 + Math.sin(this.time * 5) * 0.025);
    put(face, 0.86 + Math.sin(this.time * 8.5) * 0.015, Math.max(0.1, Math.abs(this.head * 2 - 1)));
    g.restore();
    put(front, 0);
    if (['feu', 'police', 'secours'].includes(id)) {
      g.fillStyle = this.color('road-line');
      g.fillRect((Math.sin(this.time * 11) > 0 ? -0.6 : 0.1) * u, -1.12 * u, 0.5 * u, 0.09 * u);
    }
    g.restore();
  }

  /** Les gyrophares : deux halos qui s'allument à tour de rôle. */
  private flash(px: number, py: number, w: number, h: number, color: string, rate: number): void {
    const g = this.g;
    const on = Math.sin(this.time * rate) > 0 ? -1 : 1;
    g.fillStyle = this.color(color);
    for (const [r, a] of [
      [0.24, 0.25],
      [0.13, 0.55],
    ]) {
      g.globalAlpha = a;
      g.beginPath();
      g.arc(px + on * w * 0.25, py - h * 0.92, w * r, 0, 7);
      g.fill();
    }
  }

  private streaks(): void {
    const g = this.g;
    g.strokeStyle = this.color('white');
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.globalAlpha = 0.5;
    g.beginPath();
    for (let n = 0; n < 14; n++) {
      const a = (n / 14) * Math.PI * 2 + 0.2;
      const t = (this.time * 2.2 + n * 0.37) % 1;
      const r = this.w * (0.3 + t * 0.35);
      const cx = this.w / 2 + Math.cos(a) * r;
      const cy = this.ridgeY + Math.sin(a) * r * 0.6;
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 28);
    }
    g.stroke();
    g.globalAlpha = 1;
  }

  // ---------- Le ciel : un panorama qui se répète tous les 90° ----------

  private paintSky(): HTMLCanvasElement {
    const cv = document.createElement('canvas');
    const W = this.f * HALF_PI;
    const H = this.ridgeY + 4;
    cv.width = Math.round(W * this.dpr);
    cv.height = Math.round(H * this.dpr);
    const g = cv.getContext('2d')!;
    g.scale(cv.width / W, cv.height / H);
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(
      0,
      this.color(this.dark ? 'road-tyre' : this.world === 'magie' ? 'road-violet' : this.world === 'sable' ? 'road-yellow' : 'road-sky-top'),
    );
    grad.addColorStop(1, this.color(this.dark ? 'road-violet-dark' : 'road-sky-bottom'));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = this.color('white');
    g.globalAlpha = 0.9;
    if (this.dark) {
      for (let i = 1; i <= 95; i++) {
        g.beginPath();
        g.arc(W * ((i * 0.618) % 1), H * ((i * 0.317) % 1), 1 + (i % 3), 0, 7);
        g.fill();
      }
      g.fillStyle = this.color(this.world === 'lune' ? 'road-water' : 'road-yellow');
      g.beginPath();
      g.arc(W * 0.32, H * 0.42, H * 0.16, 0, 7);
      g.fill();
    } else
      for (const [fx, fy, r] of [
        [0.12, 0.5, 0.1],
        [0.42, 0.26, 0.085],
        [0.64, 0.56, 0.075],
        [0.86, 0.32, 0.1],
      ]) {
        const R = r * H * 1.5;
        g.beginPath();
        for (const [ox, oy, q] of [
          [-1.1, 0.25, 0.7],
          [0, 0, 1],
          [1.1, 0.25, 0.75],
        ]) {
          g.moveTo(fx * W + ox * R + q * R, fy * H + oy * R);
          g.arc(fx * W + ox * R, fy * H + oy * R, q * R, 0, 7);
        }
        g.rect(fx * W - R * 1.4, fy * H + R * 0.4, R * 2.9, R * 0.58);
        g.fill();
      }
    g.globalAlpha = 1;
    for (const [color, base, amp, n] of [
      ['road-hill-far', 0.83, 0.1, 2],
      ['road-hill', 0.93, 0.07, 3],
    ] as const) {
      g.fillStyle = this.color(
        this.dark
          ? 'road-tyre-light'
          : this.sea
            ? 'road-water'
            : this.world === 'sable'
              ? 'road-yellow'
              : this.world === 'neige'
                ? 'road-line'
                : color,
      );
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) {
        const a = (x / W) * Math.PI * 2;
        g.lineTo(x, H * (base - amp * (Math.sin(a * n + n) * 0.6 + Math.sin(a * (n + 2)) * 0.4)));
      }
      g.lineTo(W, H);
      g.fill();
    }
    return cv;
  }

  private drawSky(): void {
    const W = this.f * HALF_PI;
    const H = this.ridgeY + 4;
    const off = (((-(this.pan + this.cam.yaw) * this.f) % W) + W) % W;
    for (let x = off - W; x < this.w; x += W) this.g.drawImage(this.sky!, x, 0, W + 1, H);
  }
}

/** Coupe un polygone : garde le côté où `side` est positif. */
function cut(poly: Pt[], side: (p: Pt) => number): Pt[] {
  if (poly.every((p) => side(p) >= 0)) return poly;
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const da = side(a);
    const db = side(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}
