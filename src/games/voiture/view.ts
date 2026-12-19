// La route vue de derrière la voiture : un canvas en perspective simple. Le sol est plat, fait de
// bandes ; tout le reste est une image posée debout. Deux courbures donnent le charme : la route
// tourne doucement au loin, et le sol plonge derrière l'horizon (les maisons montent de derrière).

import type { Voyage } from './voyage';
import { body, specialCar } from './drawings';
import { vistas } from './landscape';
import { decorate, decorArt, type Prop } from './decor';
import { cars, stops, type Car, type StopId, type Traffic } from '../../content/voiture';
import { trains } from '../../content/voiture';
import { profile } from './fleet';
import { locomotive, wagon } from './props';
import { BAY_WIDTH, BAY_IN, BAY_OUT, ease, JUNCTION, sideTraffic } from './trip';
import { art, c, rect, glyph, circle, path } from './art';
import { wait } from '../../core/time';
import { Pacer } from '../../core/pace';
import { createRng, type Rng } from '../../core/rng';
import { CAR_M, CAR_W, THINGS, VEHICLES, PLACES, headBack, headFront, sign, type Art } from './art';
import { DUCK_GAP, DUCKLINGS, laneX, type Drive } from './drive';
import { drawSprite, raster, resolver, SpriteAtlas, type Sprite } from './sprites';
import { cabin, tall } from './fleet';
import type { Surprise } from '../../content/voiture';
import { roadside, toy, nut, animal, paw } from './wildlife';
import { herds, LANE, type PlaceId, type Side } from './trip';

/** La caméra suit à cette distance (m), et voit à peu près ce qu'il faut du bas de la route. */
const BACK = 12;
const DROP = 0.0004;
export const WALK = 2.8;

/** Le bord du sprite (marge de rastérisation comprise) reste au-delà du trottoir. */
export function roadsideX(x: number, lanes: number, width: number): number {
  const edge = lanes * LANE + WALK + 0.35;
  return Math.sign(x) * Math.max(Math.abs(x), edge + width / 2 + 0.25);
}
/** La voie qui brille : d'un peu derrière la voiture à loin devant (m). */
const GLOW_BACK = 5;
const GLOW_AHEAD = 30;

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

interface DrawItem {
  z: number;
  kind: 0 | 1; // 0 = sprite, 1 = puff
  sp: Sprite | null;
  px: number;
  py: number;
  w: number;
  h: number;
  alpha: number;
  flip: boolean;
  tilt: number;
  after?: (px: number, py: number, w: number, h: number) => void;
  color: string;
}

export class RoadView {
  private g: CanvasRenderingContext2D;
  private atlas = new SpriteAtlas();
  private sprites = new Map<string, Sprite>();
  private pool: DrawItem[] = [];
  private poolUsed = 0;
  private props: Prop[][];
  private branchWorld: Voyage['route'][number];
  private decorRng: Rng;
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
  private before?: { sky: HTMLCanvasElement; ground: string; start: number };
  private surface = 'grass';
  private encounter?: { id: Surprise; start: number };
  meet(id: Surprise) {
    if (!roadside[id] && !['chapeau', 'lunettes', 'papillon'].includes(id)) return false;
    this.encounter = { id, start: this.time };
    return true;
  }
  private puffIn = 0;
  private pullback = 0;
  private frameSeconds = 0;
  // Le pivot suit le même point au sol pendant tout le changement de vue.
  private orbit?: { turn: number; x: number; y: number; width: number; profile: HTMLElement };
  pivot(dt: number, turn: number, x: number, y: number, width: number, profile: HTMLElement) {
    this.orbit = { turn, x, y, width, profile };
    if (this.drive.atBay) this.drive.moveTraffic(dt);
    this.frame(dt);
    this.orbit = undefined;
  }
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
    rng: Rng,
    private voyage: Voyage,
    private discover: (id: Traffic) => void,
  ) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    this.resolve = resolver(canvas);
    const palette: Record<string, string> = {};
    this.color = (name) => (palette[name] ??= this.resolve(`var(--${name})`));
    this.bends = drive.trip.legs.map(() => (rng.next() < 0.5 ? -1 : 1) * (0.0016 + rng.next() * 0.0012));
    this.branchWorld = voyage.route[2];
    this.decorRng = createRng(rng.int(0, 0x7fffffff));
    this.props = drive.trip.legs.map((_, i) => decorate(drive.trip, i, voyage, this.decorRng));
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
    this.sprites.set('carFront', await raster(body(this.voyage.log, carried), this.k * this.dpr, this.resolve, this.atlas));
    await this.atlas.freeze();
  }
  empty = false;
  near?: Traffic;
  private clearWalk(i: number) {
    const lanes = this.drive.trip.legs[i].lanes;
    for (const p of this.props[i]) {
      const width = this.sprites.get(p.sprite)!.w;
      p.x = roadsideX(p.x, lanes, width);
      if (['mer1', 'pirate0', 'pirate2'].includes(p.sprite)) p.x = Math.sign(p.x) * (lanes * LANE + 18 + width / 2);
    }
  }

  async changeBranch() {
    const world = this.voyage.route[2];
    if (world === this.branchWorld) return;
    const props = decorate(this.drive.trip, 2, this.voyage, this.decorRng);
    const missing = [...new Set(props.map((p) => p.sprite))].filter((id) => !this.sprites.has(id));
    await Promise.all(
      missing.map(async (id) => {
        const [a, q] = decorArt(id);
        this.sprites.set(id, await raster(a, this.k * this.dpr * q, this.resolve, this.atlas));
      }),
    );
    await this.atlas.freeze();
    this.props[2] = props;
    this.clearWalk(2);
    this.branchWorld = world;
  }

  async load(): Promise<void> {
    const all: Record<string, [Art, number]> = {};
    const needed = new Set(this.drive.trip.legs.flatMap((l) => l.items.map((it) => (it.type === 'slow' ? it.kind : it.type))));
    for (const [id, a] of Object.entries(VEHICLES)) if (id !== 'pompiers' || needed.has('fire')) all[id] = [a, 0.75];
    for (const { sprite } of this.props.flat()) all[sprite] ??= decorArt(sprite);
    for (const id of this.voyage.fleet) all[id] = [specialCar(id), 0.75];
    for (const [id, a] of Object.entries(THINGS)) {
      if (id === 'arc' && !needed.has('rainbow')) continue;
      if ((id === 'maman' || id === 'caneton') && !needed.has('ducks')) continue;
      all[id] = [a, id === 'arc' ? 0.6 : 0.8];
    }
    for (const leg of this.drive.trip.legs)
      for (const it of leg.items) {
        if (it.type === 'ducks' && it.herd) {
          all[it.herd] = [animal(it.herd), 1];
          all.paw = [paw, 1];
        }
      }
    for (const id of this.voyage.events) {
      if (!id) continue;
      const actor = roadside[id];
      if (actor) all['meet-' + id] = [actor, 1];
      if (id === 'chien' || id === 'noix') all['play-' + id] = [id === 'chien' ? toy : nut, 1];
      if (['chapeau', 'lunettes', 'papillon'].includes(id))
        all['meet-' + id] = [
          art(
            120,
            120,
            id === 'papillon' ? 0.67 : 1.26,
            glyph(id === 'lunettes' ? '🕶️' : id === 'papillon' ? '🦋' : '🎩', 60, 96, 98),
            false,
          ),
          1,
        ];
    }
    const junction = this.drive.trip.legs[2]?.junction;
    if (junction) {
      for (const green of [false, true]) {
        all[green ? 'go' : 'wait'] = [
          art(
            100,
            278,
            2.4,
            rect(41, 141, 18, 135, 6, c('metal-dark')) +
              rect(4, 4, 92, 198, 20, c('tyre')) +
              [0, 1, 2]
                .map((n) => circle(50, 41 + 62 * n, 27, c(green && n === 2 ? 'grass' : !green && !n ? 'car' : 'tyre-light')))
                .join(''),
          ),
          1,
        ];
      }
      if (junction === 'train') {
        all.engine = [art(200, 200, 5.7, locomotive, false), 0.8];
        all.wagon = [art(200, 200, 5.7, wagon(trains[this.voyage.variant], 0), false), 0.8];
      } else {
        (['jeep', 'bus', 'course', 'rouge'] as const).forEach((car, i) => {
          all['side' + i] = [
            art(
              360,
              224,
              car === 'bus' ? 7 : 5.1,
              profile({ ...this.voyage.log, car, paint: -1, wheel: 0, badge: 0 }, 0, false),
              false,
            ),
            0.9,
          ];
        });
      }
    }
    if (this.drive.trip.legs[2]?.works !== undefined) {
      all.works = [
        art(
          200,
          158,
          3,
          rect(18, 55, 17, 100, 6, c('metal')) +
            rect(165, 55, 17, 100, 6, c('metal')) +
            rect(1, 35, 198, 66, 8, c('line')) +
            [0, 1, 2].map((n) => path(`M${6 + n * 62} 94l28 -54h34l-28 54Z`, c('car'), '')).join('') +
            circle(27, 18, 14, c('yellow')) +
            circle(173, 18, 14, c('yellow')),
        ),
        1,
      ];
    }
    const signs: (Car | StopId)[] = [this.voyage.stop];
    if (this.voyage.job) signs.push(this.voyage.log.car);
    if (this.voyage.fork[0] === 'lavage') signs.push('plein', 'lavage');
    for (const id of signs) {
      const icon = id in cars ? cars[id as Car][0] : stops[id as StopId][0];
      all['halt-' + id] = [
        art(
          130,
          192,
          3.8,
          rect(58, 92, 14, 97, 5, c('metal')) +
            rect(4, 4, 122, 120, 20, c('blue')) +
            rect(11, 11, 108, 106, 16, c('line'), '') +
            glyph(icon, 65, 93, 76),
        ),
        0.8,
      ];
    }
    all.carBack = [cabin(this.voyage.log), 1];
    all.carFront = [body(this.voyage.log), 1];
    const m = (CAR_M / CAR_W) * 200 * (tall(this.voyage.log.car) ? 0.58 : 0.8);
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
          this.sprites.set(id, await raster(a, this.k * this.dpr * q, this.resolve, this.atlas));
        }),
      );
    }
    await this.atlas.freeze();
    this.props.forEach((_, i) => this.clearWalk(i));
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
    const p = this.project(this.drive.x, this.drive.s);
    const w = CAR_M * (p?.k ?? this.k);
    return { x: p ? p.x : this.w / 2, y: (p?.y ?? this.h * 0.9) - w * 0.45, w: w * 1.05, h: w };
  }

  /** Coordonnées de la place dans le canvas, recalculées aussi après rotation. */
  laneTarget(lane: number, s: number) {
    const p = this.project(laneX(lane), s)!;
    return { x: p.x, y: p.y - p.k * 0.62, size: p.k * (LANE - 0.15) };
  }

  /** Le doigt est sur la voie d'à côté ? Au loin, elle passe au-dessus de la voiture à l'écran. */
  laneAt(x: number, y: number): Side | null {
    const d = this.drive;
    const q = (y - this.hz) / this.f;
    const root = q * q - 4 * DROP * this.camH;
    if (d.state !== 'drive' || q <= 0 || root < 0) return null;
    const Z = (q - Math.sqrt(root)) / (2 * DROP);
    if (Z < BACK + 2 || Z > BACK + GLOW_AHEAD) return null;
    const off = this.cam.x + ((x - this.w / 2) * Z) / (this.f * this.lens) - this.bend * Z * Z - laneX(d.lane);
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
  private lens = 1;
  private sx = (X: number, Z: number) => this.w / 2 + (this.f * this.lens * (X + this.bend * Z * Z)) / Z;
  private sy = (Z: number, h = 0) => this.hz + (this.f * (this.camH - h * this.lens + DROP * Z * Z)) / Z;

  private project(x: number, s: number): { x: number; y: number; k: number } | null {
    const [X, Z] = this.view(x, s);
    return Z < 1 ? null : { x: this.sx(X, Z), y: this.sy(Z), k: (this.f * this.lens) / Z };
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
    const effStep = step === 7 && this.pacer.low ? 15 : step === 7 ? 10 : step;
    const flat = frame === this.here && Math.abs(this.bend) < 0.0002;
    const n = flat ? 1 : Math.max(1, Math.ceil((s1 - s0) / effStep));
    // Dans l'axe (y compris résidu de yaw après virage/changement de voie), pas de découpage polygonal.
    if (frame === this.here && Math.abs(this.cam.yaw) < 0.002 && s1 >= s0) {
      const left = x0 - this.cam.x;
      const right = x1 - this.cam.x;
      const start = s0 - this.cam.s;
      const end = s1 - this.cam.s;
      if (end < 4 || start > far) return;
      const a = Math.max(4, start),
        b = Math.min(far, end);
      g.moveTo(this.sx(left, a), this.sy(a));
      g.lineTo(this.sx(right, a), this.sy(a));
      if (n > 1) {
        const stepZ = (s1 - s0) / n;
        for (let i = 1; i < n; i++) {
          const z = start + i * stepZ;
          if (z > a && z < b) g.lineTo(this.sx(right, z), this.sy(z));
        }
      }
      g.lineTo(this.sx(right, b), this.sy(b));
      g.lineTo(this.sx(left, b), this.sy(b));
      if (n > 1) {
        const stepZ = (s1 - s0) / n;
        for (let i = n - 1; i > 0; i--) {
          const z = start + i * stepZ;
          if (z > a && z < b) g.lineTo(this.sx(left, z), this.sy(z));
        }
      }
      g.closePath();
      return;
    }
    // Pendant un virage ou le passage de profil, découper le contour
    // entier aux deux plans de profondeur au lieu de redessiner chaque dalle.
    const border: Pt[] = [];
    const vertex = (x: number, i: number) => {
      const [rx, rs] = frame(x, s0 + ((s1 - s0) * i) / n);
      border.push(this.view(rx, rs));
    };
    vertex(x0, 0);
    for (let i = 0; i <= n; i++) vertex(x1, i);
    for (let i = n; i >= 1; i--) vertex(x0, i);
    const poly = cut(
      cut(border, (p) => p[1] - 4),
      (p) => far - p[1],
    );
    for (let i = 0; i < poly.length; i++) {
      const [x, z] = poly[i];
      if (i) g.lineTo(this.sx(x, z), this.sy(z));
      else g.moveTo(this.sx(x, z), this.sy(z));
    }
    if (poly.length) g.closePath();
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
    this.frameSeconds = dt;
    this.follow(dt);
    this.cosYaw = Math.cos(this.cam.yaw);
    this.sinYaw = Math.sin(this.cam.yaw);
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = !this.pacer.low;
    this.drawSky();

    this.poolUsed = 0;
    const alloc = (): DrawItem => {
      let item = this.pool[this.poolUsed];
      if (!item) {
        item = { z: 0, kind: 0, sp: null, px: 0, py: 0, w: 0, h: 0, alpha: 1, flip: false, tilt: 0, after: undefined, color: '' };
        this.pool.push(item);
      }
      this.poolUsed++;
      return item;
    };
    const put = (
      id: string,
      x: number,
      s: number,
      o?: {
        scale?: number;
        lift?: number;
        flip?: boolean;
        alpha?: number;
        tilt?: number;
        after?: (px: number, py: number, w: number, h: number) => void;
      },
    ) => {
      if (o && o.alpha === 0) return;
      const sp = this.sprites.get(id);
      const [X, Z] = this.view(x, s);
      if (!sp || Z < 5 || Z > this.ridgeZ * 1.55) return;
      const k = ((this.f * this.lens) / Z) * (o?.scale ?? 1);
      const w = sp.w * k;
      const h = sp.h * k;
      const px = this.sx(X, Z);
      if (px + w / 2 < 0 || px - w / 2 > this.w) return;
      const item = alloc();
      item.z = Z;
      item.kind = 0;
      item.sp = sp;
      item.px = px;
      item.py = this.sy(Z, o?.lift ?? 0);
      item.w = w;
      item.h = h;
      item.alpha = (o?.alpha ?? 1) * clamp((Z - 5) / 3);
      item.flip = !!o?.flip;
      item.tilt = o?.tilt ?? 0;
      item.after = o?.after;
    };

    const leg = d.leg;
    const next = d.trip.legs[d.i + 1];
    // La caméra passe au-dessus du talus droit : ses fleurs sortent du
    // champ avant de pouvoir recouvrir les roues en vue de profil.
    const nearBank = this.orbit ? 1 - ease(this.orbit.turn / 0.4) : 1;
    for (const p of this.props[d.i]) {
      if (p.s <= this.cam.s - 24 || p.s >= this.cam.s + this.ridgeZ * 1.6) continue;
      if (p.x > 0 && nearBank < 1) put(p.sprite, p.x, p.s, { alpha: nearBank });
      else put(p.sprite, p.x, p.s);
    }
    if (next && leg.length - d.s < 150) {
      const revealNext = clamp((68 - leg.length + d.s) / 32);
      for (const p of this.props[d.i + 1]) {
        if (revealNext && p.s < 95) put(p.sprite, ...this.ahead(p.x, p.s), { alpha: revealNext });
      }
      if (d.i !== 1) put(leg.turn!, 4, leg.length + next.lanes * LANE + 3.4);
    }
    if (this.encounter) {
      const { id, start } = this.encounter;
      const t = (this.time - start) / 3.6;
      if (t >= 1) this.encounter = undefined;
      else if (roadside[id]) {
        const stride = Math.sin(30 * t);
        const running = id === 'chien' || id === 'copain';
        const hop = id === 'grenouille' ? Math.max(0, Math.sin(t * 15)) * 1.6 : running ? Math.abs(stride) * 0.3 : 0;
        const x = leg.lanes * LANE + WALK * 0.57;
        const s = d.s + 25 - 24 * t;
        const alpha = clamp(t * 10) * clamp((1 - t) * 10);
        put('meet-' + id, x, s, { alpha, lift: hop, tilt: id === 'girafe' ? -0.22 * Math.sin(t * 3.14) : stride * 0.052 });
        if (id === 'chien' || id === 'noix')
          put('play-' + id, x - 0.78, s - 2.6 + t * 2, { alpha, lift: running ? hop * 1.6 : 0, tilt: t * 13 });
      }
    }
    if (leg.works !== undefined) {
      for (const z of [0, 4]) put('works', laneX(leg.works), JUNCTION + z);
    }
    if (leg.parking !== undefined) {
      for (let i = 0; i < 3; i++) if (i !== leg.parking) put('auto' + (i + 1), laneX(i), leg.length - 15);
    }
    if (leg.junction && d.s < JUNCTION + 22) {
      const roadWidth = leg.lanes * LANE;
      const light = d.green ? 'go' : 'wait';
      const rail = leg.junction === 'train';
      put(light, roadWidth + 1.4, JUNCTION - 9);
      put(light, -roadWidth - 1.4, JUNCTION + 9);
      const t = d.junctionTime;
      if (rail) {
        for (let i = 0; i < 6; i++) put(i ? 'wagon' : 'engine', (2.25 - t) * 14 + i * 5.61, JUNCTION);
        put(light, 0.2, JUNCTION - 8, {
          scale: 0.58,
          after: (x, y) => {
            const g = this.g,
              k = (this.f * this.lens) / (JUNCTION - 8 - this.cam.s);
            g.save();
            g.translate(x, y - 1.65 * k);
            g.rotate(-1.5 * clamp((t - 5.8) / 1.2));
            for (let n = 0; n < 12; n++) {
              g.fillStyle = this.color(n % 2 ? 'road-car' : 'road-line');
              g.fillRect((n * roadWidth * k) / 12, -0.17 * k, (roadWidth * k) / 12 + 0.5, 0.34 * k);
            }
            g.restore();
          },
        });
      } else if (!d.green) {
        for (let i = 0; i < 4; i++) {
          const { x, s, flip } = sideTraffic(t, i);
          put('side' + i, x, s, { flip });
        }
      }
    }
    // Le panneau reste au bord de l'aire après la halte, jusqu'à ce
    // qu'on le dépasse. L'effacer dans le contrechamp évite qu'il masque la voiture.
    if (leg.bays)
      for (const at of leg.bays) {
        const job = this.voyage.job && at === leg.bays[leg.bays.length - 1];
        const id = job ? this.voyage.log.car : this.voyage.stop;
        put('halt-' + id, leg.lanes * LANE + BAY_WIDTH + 1.9, at + 14, {
          alpha: ease((65 - at + d.s) / 15) * (this.orbit ? 1 - ease(this.orbit.turn / 0.55) : 1),
        });
      }
    if (leg.parking !== undefined && this.voyage.stop === 'parking')
      put('halt-parking', 12.85, leg.length - 18, { alpha: ease((d.s - leg.length + 97) / 15) });
    if (!next) put('but', 3.5, leg.length + 3);
    for (const it of leg.items) {
      if (it.type === 'star' && !d.taken.has(it)) {
        const t = this.time * 3 + it.s;
        put('etoile', laneX(it.lane), it.s + 1, { lift: 0.3 + Math.sin(t) * 0.18, tilt: Math.sin(t * 0.7) * 0.14 });
      }
      if (it.type === 'rainbow') put('arc', 0, it.s + 2, { alpha: clamp((it.s + 1 - d.s) / 4 + 0.3) });
    }
    for (const k of d.ducks) {
      if (k.herd) {
        const { count, spacing } = herds[k.herd];
        for (let n = 0; n < count; n++) {
          const phase = this.time * (k.herd === 'vache' ? 7 : 14) - n * 1.83;
          const x = k.x + n * spacing;
          const step = k.walking ? Math.sin(phase) : 0;
          const scale = n === 0 ? 1 : 0.74 + 0.06 * (n % 2);
          const z = k.s + (n % 2 ? 0.28 : 0);
          put(k.herd, x, z, {
            scale,
            lift: Math.abs(step) * 0.09,
            tilt: step * 0.055,
            after: (px, py, w, h) => {
              const foot = this.sprites.get('paw')!;
              g.fillStyle = this.color('shadow-strong');
              g.beginPath();
              g.ellipse(px, py + h * 0.02, w * 0.39, h * 0.065, 0, 0, 7);
              g.fill();
              for (const sign of [-1, 1]) {
                const fx = px + w * (sign * (0.21 + step * 0.055) - 0.04);
                drawSprite(g, this.atlas, foot, w * 0.12 * this.dpr, fx, py - h * (0.21 + Math.max(0, sign * step) * 0.08), w * 0.12, h * 0.23);
              }
            },
          });
        }
        continue;
      }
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
      if (leg.parking !== undefined && v.dir > 0 && v.s > leg.length - 16) continue;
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
      const moving =
        v.v > 0.1
          ? Math.abs(Math.sin(this.time * (v.kind === 'tracteur' ? 13 : 9) + v.s)) * (v.kind === 'tracteur' ? 0.09 : 0.04)
          : 0;
      const beacon = v.kind === 'pompiers' ? 'road-blue' : v.kind === 'poubelle' ? 'road-yellow' : '';
      put(special ?? v.kind, v.x, v.s, {
        tilt: special === 'jumeau' ? Math.sin(this.time * 9) * 0.08 : 0,
        alpha: clamp(v.age / 0.6) * (this.orbit ? 1 - ease((this.orbit.turn - 0.2) / 0.4) : 1),
        lift: moving,
        after:
          special === 'beton'
            ? this.mixer
            : beacon
              ? (px, py, w, h) => this.flash(px, py, w, h, beacon, v.kind === 'pompiers' ? 12 : 6)
              : undefined,
      });
    }
    for (const p of this.puffs) {
      const [X, Z] = this.view(p.x, p.s);
      if (Z < 5 || Z > this.ridgeZ) continue;
      const t = p.age / p.life;
      const item = alloc();
      item.z = Z;
      item.kind = 1;
      item.sp = null;
      item.px = this.sx(X, Z);
      item.py = this.sy(Z, p.h);
      item.w = (p.r * (1 + t * 1.6) * this.f) / Z;
      item.alpha = (1 - t) * 0.85;
      item.color = p.color;
      item.after = undefined;
    }
    // Tri par insertion sur les 20–50 éléments visibles (zéro allocation).
    const pool = this.pool;
    const count = this.poolUsed;
    for (let j = 1; j < count; j++) {
      const cur = pool[j];
      let k = j - 1;
      while (k >= 0 && pool[k].z < cur.z) {
        pool[k + 1] = pool[k];
        k--;
      }
      pool[k + 1] = cur;
    }
    const drawItem = (it: DrawItem) => {
      if (it.kind === 1) {
        g.globalAlpha = it.alpha;
        g.fillStyle = it.color;
        g.beginPath();
        g.arc(it.px, it.py, it.w, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        return;
      }
      if (it.alpha !== 1) g.globalAlpha = it.alpha;
      const sp = it.sp!;
      if (it.flip || it.tilt) {
        const c = it.tilt ? Math.cos(it.tilt) : 1;
        const s = it.tilt ? Math.sin(it.tilt) : 0;
        const sx = it.flip ? -1 : 1;
        g.setTransform(this.dpr * c * sx, this.dpr * s * sx, -this.dpr * s, this.dpr * c, this.dpr * it.px, this.dpr * it.py);
        drawSprite(g, this.atlas, sp, it.w * this.dpr, -it.w / 2, -it.h, it.w, it.h);
        g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      } else {
        drawSprite(g, this.atlas, sp, it.w * this.dpr, it.px - it.w / 2, it.py - it.h, it.w, it.h);
      }
      it.after?.(it.px, it.py, it.w, it.h);
      if (it.alpha !== 1 || it.after) g.globalAlpha = 1;
    };
    let i = 0;
    for (; i < count && pool[i].z > this.ridgeZ; i++) drawItem(pool[i]);
    this.ground();
    for (; i < count; i++) drawItem(pool[i]);
    if (d.turbo > 0) this.streaks();
    this.drawCar();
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
      if (this.leg >= 0 && this.sky && this.world !== this.voyage.route[this.leg]) {
        this.before = { sky: this.sky, ground: this.surface, start: this.time };
        this.sky = this.paintSky();
      }
      this.leg = d.i;
      this.lastX = d.x;
      this.glow = [0, 0, 0];
      this.puffs = [];
    }
    if (this.orbit) c.yaw = 0;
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
    // Les derniers mètres, la caméra s'arrête progressivement derrière
    // les trois places. On laisse au premier plan l'espace pour descendre.
    if (d.leg.parking !== undefined) c.s -= 7.4 * ease((d.s - d.leg.length + 28) / 13);
    // Au feu, élargir progressivement le champ aux deux rues latérales.
    const blend = d.leg.junction ? clamp(1 - Math.abs(d.s - JUNCTION + 16) / 24) : 0;
    this.lens = 1 - blend * (d.leg.lanes === 3 ? 0.42 : 0.27);
    c.x -= blend * Math.min(2, d.x * 0.55);
    const t = clamp((d.s - 18) / (d.leg.length - 78));
    this.bend = turning ? 0 : (1 - blend) * this.bends[d.i] * Math.sin(t * Math.PI) ** 2;
    // La caméra prend du recul pour voir le clignotant, le marquage et le bas-côté.
    const edging = Math.max(0, (d.x - (d.leg.lanes - 0.5) * LANE) / (BAY_WIDTH / 2 + LANE / 2));
    if (edging > 0 && !turning && d.leg.bays) {
      const amount = ease(edging);
      this.lens *= 1 - 0.13 * amount;
      c.x -= amount * 1.25;
      this.bend *= 1 - amount;
    }
    this.pan += this.bend * d.v * dt * 0.8;
    if (this.orbit) {
      const { turn, x, y } = this.orbit;
      this.bend *= 1 - turn;
      // Résoudre la projection inverse pour que les pneus restent posés
      // sur la chaussée jusqu'aux coordonnées exactes du profil.
      const q = (y * this.h - this.hz) / this.f;
      const endZ = (2 * this.camH) / (q + Math.sqrt(Math.max(0, q * q - 4 * DROP * this.camH)));
      const z = BACK + (endZ - BACK) * turn;
      const lateral = ((x - 0.5) * this.w * z) / (this.f * this.lens);
      const offset = (d.x - c.x) * (1 - turn) + turn * lateral;
      c.yaw = -HALF_PI * turn;
      const cos = Math.cos(c.yaw),
        sin = Math.sin(c.yaw);
      c.x = d.x - offset * cos - z * sin;
      c.s = d.s - z * cos + offset * sin;
    }

    const open = d.blocked ? d.open() : [];
    const kGlow = Math.min(1, dt * 6);
    for (let n = 0; n < this.glow.length; n++) {
      this.glow[n] += ((open.includes(n) ? 1 : 0) - this.glow[n]) * kGlow;
    }

    this.wob += dt;
    this.hop += dt;
    this.headWant = this.time < this.headUntil ? 1 : 0;
    this.head += (this.headWant - this.head) * Math.min(1, dt * 9);

    // pots d'échappement et fumée du tracteur
    this.puffIn -= dt;
    if (this.puffIn < 0) {
      this.puffIn = d.turbo > 0 ? 0.05 : 0.22;
      const puff = (x: number, s: number, h: number, r: number, color: string) =>
        this.puffs.push({
          x,
          s,
          h,
          vx: (this.smoke.next() - 0.5) * 0.6,
          vh: 0.9,
          r,
          age: 0,
          life: 0.9,
          color: this.color(color),
        });
      if (d.turbo > 0)
        ['road-car', 'road-yellow', 'road-green', 'road-blue'].forEach((col, n) =>
          puff(d.x - 0.9 + n * 0.6, d.s - 1, 0.3, 0.22, col),
        );
      else if (d.v > 2) puff(d.x - 0.47, d.s - 0.6, 0.15, 0.12, 'white');
      for (const v of d.vehicles) if (v.kind === 'tracteur') puff(v.x + 0.65, v.s + 0.1, 3.1, 0.24, 'road-metal');
    }
    let keep = 0;
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      p.x += p.vx * dt;
      p.h += p.vh * dt;
      if (p.r >= 0.2 && p.life < 0.9) p.s += d.v * dt; // les étincelles suivent la voiture
      this.puffs[keep++] = p;
    }
    this.puffs.length = keep;
    if (keep > 70) this.puffs.splice(0, keep - 70);
  }

  private ground(): void {
    const d = this.drive;
    const g = this.g;
    const leg = d.leg;
    const next = d.trip.legs[d.i + 1];
    const L = leg.length;
    const hw = leg.lanes * LANE;
    const nw = next ? next.lanes * LANE : 0;
    const near = this.cam.s - (this.orbit ? 2 + 40 * this.orbit.turn : 2);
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
    this.surface = ground;
    if (this.before) {
      g.globalAlpha = clamp(1 - (this.time - this.before.start) / 1.15);
      g.fillStyle = this.color('road-' + this.before.ground);
      g.fillRect(0, this.ridgeY - 1, this.w, this.h);
      g.globalAlpha = 1;
    }
    const bands = clamp(1 - Math.abs(this.cam.yaw) * 5);
    if (bands > 0 && ground === 'grass') {
      g.globalAlpha = bands;
      const pitch = this.pacer.low ? 28 : 14;
      this.fill('road-grass-2', () => {
        for (let s = Math.floor(near / pitch) * pitch; s < near + 110; s += pitch) this.strip(-120, 120, s, s + pitch * 0.5, this.here);
      });
      g.globalAlpha = 1;
    }
    const end = next ? L + nw : L - 13;
    const both = (color: string, m: number, n0 = 0) =>
      this.fill(color, () => {
        this.strip(-hw - m, hw + m, near, Math.min(end + n0, far + 12), this.here);
        if (leg.junction === 'feuVert') this.strip(-90, 90, JUNCTION - 5 - m, JUNCTION + 5 + m, this.here);
        if (cross) this.strip(-nw - m, nw + m, -95, 95, this.ahead);
        if (!next) this.strip(-hw - 9 - m, hw + 9 + m, L - 14 - m, L + 6, this.here);
      });
    // Le rivage suit la chaussée, y compris au virage. Les phares, palmiers
    // et coffres reposent sur le sable. Les bateaux sont placés au large.
    if (this.sea) {
      for (const [color, w] of [
        ['road-line', 14.2],
        ['road-cream', 13.7],
        ['road-walk-edge', 6],
      ] as const) {
        this.fill(color, () => {
          const coast = (a: number, b: number) => {
            if (b > a) this.strip(-hw - w, hw + w, a, b, this.here);
          };
          if (leg.junction === 'train') {
            coast(near, Math.min(end, JUNCTION - 13));
            coast(Math.max(near, JUNCTION + 13), end);
          } else coast(near, end);
          if (cross) this.strip(-nw - w, nw + w, -95, 95, this.ahead);
          if (!next) this.strip(-hw - w, hw + w, L - 20, L + 16, this.here);
          if (leg.junction === 'feuVert') this.strip(-90, 90, JUNCTION - 5 - w, JUNCTION + 5 + w, this.here);
        });
      }
    }
    both('road-walk-edge', WALK + 0.35);
    both('road-walk', WALK);
    both('road-line', 0.35);
    this.fill('road-asphalt', () => {
      this.strip(-hw, hw, near, Math.min(end, far + 12), this.here);
      if (leg.junction === 'feuVert') this.strip(-90, 90, JUNCTION - 5, JUNCTION + 5, this.here);
      if (cross) this.strip(-nw, nw, -95, 95, this.ahead);
    });

    if (leg.bays)
      for (const at of leg.bays) {
        if (at + BAY_OUT < near || at - BAY_IN > far) continue;
        // La bordure et le trottoir contournent l'aire. Raccords progressifs
        // assez larges pour les deux roues, même en quittant la voie extérieure.
        const apron = (offset: number, z: number): Pt => [
          hw + offset + BAY_WIDTH * ease(Math.min((z - at + BAY_IN) / 9, (at + BAY_OUT - z) / 10)),
          z,
        ];
        // Seul le bord extérieur suit la courbe ; l'intérieur rejoint la chaussée.
        const bay = (color: string, m: number) =>
          this.fill(color, () =>
            this.strip(-1, m, at - BAY_IN, at + BAY_OUT, (x, z) => (x < 0 ? [hw - 0.15, z] : apron(x, z)), 2),
          );
        bay('road-walk-edge', WALK + 0.35);
        bay('road-walk', WALK);
        bay('road-line', 0.28);
        bay('road-metal-dark', 0);
        this.fill('road-line', () => {
          for (let z = at - BAY_IN; z < at + BAY_OUT - 1; z += 3.4) this.strip(hw - 0.13, hw + 0.13, z, z + 1.45, this.here);
          for (const z of [-4.6, 4.6]) this.strip(hw + 0.5, hw + BAY_WIDTH - 0.4, at + z, at + z + 0.22, this.here);
        });
      }
    if (leg.parking !== undefined) {
      this.fill('road-asphalt', () => this.strip(-hw, 3 * LANE + 1, L - 21, L - 10, this.here));
      this.fill('road-line', () => {
        for (let i = 0; i <= 3; i++) this.strip(i * LANE - 0.09, i * LANE + 0.09, L - 18, L - 12, this.here);
        this.strip(0, LANE * 3, L - 12, L - 11.8, this.here);
      });
    }
    if (leg.junction === 'train') {
      this.railBed(hw);
      this.fill('road-trunk', () => {
        for (let x = -45; x < 45; x += 1.4) this.strip(x, x + 0.43, JUNCTION - 1.7, JUNCTION + 1.7, this.here);
      });
      this.fill('road-metal-dark', () => {
        for (const z of [-1, 1]) this.strip(-90, 90, JUNCTION + z - 0.16, JUNCTION + z + 0.16, this.here);
      });
    }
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
        for (let s = d.s - GLOW_BACK - 8 + ((this.time * 9) % 8); s < end; s += 8)
          if (s + 2.4 > d.s - GLOW_BACK) band(s, s + 2.4);
      });
      g.globalAlpha = 1;
    });

    // marquage : double ligne au milieu, tirets entre les voies
    const marks = (lanes: number, s0: number, s1: number, frame: (x: number, s: number) => Pt) => {
      this.strip(-0.42, -0.16, s0, s1, frame);
      this.strip(0.16, 0.42, s0, s1, frame);
      for (let s = Math.floor(s0 / 8) * 8; s < s1; s += 8) {
        if (s < s0 || s + 3.4 > s1) continue;
        for (let n = 1; n < lanes; n++)
          for (const side of [-1, 1]) this.strip(side * n * LANE - 0.13, side * n * LANE + 0.13, s, s + 3.4, frame);
      }
    };
    const stop = next ? L - nw - 1 : L - (leg.parking !== undefined ? 21 : 14);
    this.fill('road-line', () => {
      if (leg.junction) {
        if (near < JUNCTION - 10) marks(leg.lanes, near, JUNCTION - 10, this.here);
        if (far > JUNCTION + 10) marks(leg.lanes, Math.max(near, JUNCTION + 10), Math.min(stop, far), this.here);
        this.strip(0.4, hw, JUNCTION - 11, JUNCTION - 10, this.here);
        this.strip(-hw, -0.4, JUNCTION + 10, JUNCTION + 11, this.here);
        if (leg.junction === 'feuVert') {
          for (const side of [-1, 1]) {
            const a = JUNCTION + side * 7.4;
            for (let x = -hw + 0.3; x < hw - 0.7; x += 1.55) this.strip(x, x + 0.86, a - 1.3, a + 1.3, this.here);
            this.strip(side * (hw + 1), side * 75, JUNCTION - 0.15, JUNCTION + 0.15, this.here);
            for (let z = -4.5; z < 4.6; z += 1.5)
              this.strip(side * (hw + 1), side * (hw + 3), JUNCTION + z, JUNCTION + z + 0.8, this.here);
          }
        }
      } else marks(leg.lanes, near, Math.min(stop, far), this.here);
      if (next) this.strip(0.4, hw, stop - 0.9, stop, this.here);
      if (cross) {
        marks(next.lanes, hw + 1, 95, this.ahead);
        marks(next.lanes, -95, -hw - 1, this.ahead);
      }
      // passage des canards
      for (const k of d.ducks)
        for (let x = -hw + 0.6; x < hw - 0.8; x += 1.75) this.strip(x, x + 0.95, k.s - 1.7, k.s + 1.7, this.here);
    });
  }

  /** Le ballast et le tablier sont dessinés sous le train, dans le même
   * repère que les rails. La dalle s'arrête aux trottoirs du passage à niveau. */
  private railBed(hw: number) {
    const edge = hw + WALK;
    const a = JUNCTION - 2.5;
    const b = JUNCTION + 2.5;
    if (this.drive.s > b + BACK) return;
    for (const side of [-1, 1]) {
      const slab = (color: string, x1: number, x2: number, z1: number, z2: number) => {
        this.fill(color, () => this.strip(side > 0 ? x1 : -x2, side > 0 ? x2 : -x1, z1, z2, this.here));
      };
      slab('road-metal-dark', hw, 80, a, b);
      slab('road-tyre-light', hw, 80, a + 0.42, b - 0.42);
      if (this.sea) {
        const p = this.project(side * edge, a);
        if (!p) continue;
        // Face verticale du tablier et des piles, projetée à profondeur
        // constante. Ne pas tracer les piles à plat dans le plan de la mer.
        const g = this.g;
        const beam = (x: number, y: number, w: number, h: number, color: string) => {
          g.fillStyle = this.color('road-' + color);
          g.fillRect(x, y, w, h);
        };
        g.save();
        g.translate(p.x, p.y);
        g.scale(side * p.k, p.k);
        beam(0, 1.58, 80, 0.52, 'blue');
        for (let x = 1; x < 46; x += 5) {
          beam(x - 0.2, 0.2, 1.83, 1.66, 'ink');
          beam(x - 0.07, 0.28, 1.56, 1.46, 'metal-dark');
          beam(x - 0.07, 0.72, 0.44, 0.98, 'metal');
          beam(x - 0.38, 1.78, 2.4, 0.12, 'line');
          beam(x - 0.64, 2.13, 1.36, 0.1, 'line');
        }
        beam(0, -0.12, 80, 0.85, 'ink');
        beam(0, 0.01, 80, 0.56, 'trunk');
        beam(0, 0.15, 80, 0.16, 'yellow');
        for (let x = 0; x < 46; x += 2.5) beam(x, -0.62, 0.12, 0.58, 'metal-dark');
        beam(0, -0.7, 80, 0.13, 'metal-dark');
        beam(0, -0.7, 80, 0.055, 'line');
        g.restore();
      }
    }
  }

  private drawCar(): void {
    const g = this.g;
    const d = this.drive;
    const p = this.project(d.x, d.s);
    const front = this.sprites.get('carFront');
    if (!p || !front) return;
    const back = this.sprites.get('carBack')!;
    const face = this.sprites.get(this.head > 0.5 ? 'headFront' : 'headBack')!;
    // Dézoomer en douceur à l'approche du passage pour garder les petits visibles.
    const passage = d.ducks.find((k) => !k.done);
    const target = passage ? clamp((32 - (passage.s - d.s)) / 16) : 0;
    this.pullback += (target - this.pullback) * Math.min(1, this.frameSeconds * 4);
    const u = p.k * (1 - 0.32 * this.pullback);
    const wob = this.wob < 0.7 ? Math.sin(this.wob * 28) * (0.7 - this.wob) : 0;
    const jump = this.hop < 0.45 ? Math.sin((this.hop / 0.45) * Math.PI) * 0.35 : 0;
    const shake = d.v > 0.5 ? Math.sin(this.time * 17) * 0.018 : Math.sin(this.time * 30) * 0.006;
    const lean = this.orbit ? 0 : (d.yaw - this.cam.yaw) * 0.32;
    const put = (sp: Sprite, dy: number, sx = 1) => {
      if (sx === 1) {
        drawSprite(g, this.atlas, sp, sp.w * u * this.dpr, (-sp.w / 2) * u, (-sp.h - dy) * u, sp.w * u, sp.h * u);
      } else {
        g.save();
        g.scale(sx, 1);
        drawSprite(g, this.atlas, sp, sp.w * u * this.dpr, (-sp.w / 2) * u, (-sp.h - dy) * u, sp.w * u, sp.h * u);
        g.restore();
      }
    };
    g.save();
    g.translate(p.x + wob * u * 0.5, p.y);
    if (this.orbit) {
      const { turn, width, profile } = this.orbit;
      const angle = turn * HALF_PI;
      const side = Math.sin(angle),
        end = Math.cos(angle);
      const length = width * this.w;
      const scale = side * (1 + 0.11 * end);
      const x = p.x + u * 0.72 * end * end;
      const lift = (1 - turn) * 0.11;
      // Les deux faces partagent le même essieu. Le flanc passe devant
      // le hayon quand le point de vue arrive à hauteur de la portière.
      profile.style.transform = `translate(${x}px,${p.y}px) skewY(${-end * 0.16}rad) scale(${scale},${1 + lift})`;
      profile.style.opacity = String(ease(turn / 0.18));
      g.translate(-length * side * 0.18, 0);
      g.scale(Math.max(0.001, end), 1 - 0.26 * ease(turn / 0.5));
      g.globalAlpha = 1 - ease((turn - 0.36) / 0.3);
    }
    g.fillStyle = this.color('shadow-strong');
    g.beginPath();
    g.ellipse(0, -0.06 * u, 1.45 * u, 0.22 * u, 0, 0, 7);
    g.fill();
    const id = this.voyage.log.car;
    if (this.dark && !this.orbit) {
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
    const lift =
      id === 'ovni' ? 0.38 + 0.15 * Math.sin(this.time * 4) : id === 'monster' ? Math.abs(Math.sin(this.time * 6)) * 0.18 : 0;
    g.translate(0, -(jump + shake + lift) * u);
    g.rotate(lean + wob * 0.12);
    put(back, 0);
    g.save();
    g.rotate(-lean * 0.8 + Math.sin(this.time * 5) * 0.025);
    const backView = this.orbit ? 1 - ease((this.orbit.turn - 0.19) / 0.115) : 1;
    if (!this.empty && backView > 0)
      put(
        face,
        (tall(id) ? 1.19 : 1.04) + Math.sin(this.time * 8.5) * 0.015,
        backView * Math.max(0.1, Math.abs(this.head * 2 - 1)),
      );
    g.restore();
    put(front, 0);
    if (this.encounter && !roadside[this.encounter.id]) {
      const { id, start } = this.encounter,
        t = (this.time - start) / 3.6;
      const icon = this.sprites.get('meet-' + id);
      if (icon) {
        const away = 1 - clamp(Math.min(t, 1 - t) * 3.3);
        const h = tall(this.voyage.log.car) ? 0.65 : 0.9;
        g.save();
        g.translate((t < 0.5 ? 1 : -1) * away * u * 4, -away * u * 3);
        g.rotate(away * 2 + (id === 'papillon' ? 0.17 * Math.sin(t * 53) : 0));
        put(icon, (tall(this.voyage.log.car) ? 1.19 : 1.04) + h * (id === 'chapeau' ? 1.25 : id === 'lunettes' ? 0 : 0.05));
        g.restore();
      }
    }
    if (d.v < 0.5 && (d.state === 'done' || d.halt - d.s < 1 || d.ducks.some((k) => k.walking && !k.done))) {
      g.fillStyle = this.color('road-lamp');
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(side * u * 0.82, -0.6 * u, 0.1 * u, 0, 7);
        g.fill();
      }
    }
    if (d.indicator && Math.sin(this.time * 9) > -0.1) {
      const dx = (d.indicator === 'right' ? 0.9 : -0.9) * u;
      g.fillStyle = this.color('road-lamp');
      g.beginPath();
      g.arc(dx, -0.58 * u, 0.18 * u, 0, 7);
      g.fill();
      g.fillStyle = this.color('road-yellow');
      g.beginPath();
      g.arc(dx, -0.58 * u, 0.112 * u, 0, 7);
      g.fill();
    }
    if (['feu', 'police', 'secours'].includes(id)) {
      g.fillStyle = this.color('road-line');
      g.fillRect((Math.sin(this.time * 11) > 0 ? -0.34 : 0.05) * u, (id === 'police' ? -1.12 : -2.57) * u, 0.29 * u, 0.09 * u);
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
      this.color(
        this.dark
          ? 'road-tyre'
          : this.world === 'magie'
            ? 'road-violet'
            : this.world === 'sable'
              ? 'road-yellow'
              : 'road-sky-top',
      ),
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
    const vista = vistas[this.world];
    if (vista) {
      g.save();
      g.scale(W / 1000, H / 240);
      for (const [shade, outline] of vista) {
        g.fillStyle = this.color('road-' + shade);
        g.fill(new Path2D(outline));
      }
      g.restore();
    }
    for (const [color, base, amp, n] of [
      ['road-hill-far', 0.83, 0.1, 2],
      ['road-hill', 0.93, 0.07, 3],
    ] as const) {
      if (vista && n === 2) continue;
      g.fillStyle = this.color(
        this.dark
          ? 'road-tyre-light'
          : this.sea
            ? 'road-water'
            : this.world === 'sable'
              ? 'road-yellow'
              : this.world === 'neige'
                ? 'road-line'
                : this.world === 'magie'
                  ? n === 2
                    ? 'road-uni-shade'
                    : 'road-wall-rose'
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

  /** Libère immédiatement la mémoire GPU des canvas (atlas, ciel et route). */
  destroy(): void {
    this.atlas.destroy();
    this.sprites.clear();
    if (this.sky) {
      this.sky.width = 0;
      this.sky.height = 0;
      this.sky = null;
    }
    if (this.before) {
      this.before.sky.width = 0;
      this.before.sky.height = 0;
      this.before = undefined;
    }
    this.canvas.width = 0;
    this.canvas.height = 0;
  }

  private drawSky(): void {
    const W = this.f * HALF_PI;
    const H = this.ridgeY + 4;
    const off = (((-(this.pan + this.cam.yaw) * this.f) % W) + W) % W;
    for (let x = off - W; x < this.w; x += W) this.g.drawImage(this.sky!, x, 0, W + 1, H);
    if (this.before) {
      const opacity = 1 - (this.time - this.before.start) / 1.15;
      if (opacity <= 0) {
        this.before = undefined;
        return;
      }
      this.g.globalAlpha = opacity;
      for (let x = off - W; x < this.w; x += W) this.g.drawImage(this.before.sky, x, 0, W + 1, H);
      this.g.globalAlpha = 1;
    }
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
