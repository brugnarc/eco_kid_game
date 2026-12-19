// La conduite : où est la voiture, qui est devant, ce qui arrive. Aucun dessin ici (les tests
// jouent des trajets entiers). La voiture avance seule ; step(dt) fait passer le temps, tap()
// est un toucher. Un choc est impossible : elle ralentit derrière ce qui la précède, et ne
// change de voie que si la place est libre.

import type { Rng } from '../../core/rng';
import {
  JUNCTION,
  BAY_IN,
  BAY_OUT,
  bayPath,
  RED_TIME,
  herds,
  type Herd,
  CRUISE,
  LANE,
  TURN_S,
  entryOf,
  stopAt,
  type Leg,
  type Side,
  type SlowKind,
  type Trip,
} from './trip';

export type Kind = SlowKind | 'pompiers' | 'auto1' | 'auto2' | 'auto3' | 'camion';

export interface Vehicle {
  kind: Kind;
  /** 1 = même sens que nous, -1 = en face. */
  dir: 1 | -1;
  lane: number;
  x: number;
  s: number;
  v: number;
  age: number;
  said?: boolean;
  passed?: boolean;
}

export interface Ducks {
  herd?: Herd;
  s: number;
  /** x de la maman ; les petits suivent à sa droite. */
  x: number;
  walking: boolean;
  /** Notre côté de la route est libre. */
  done: boolean;
}

export type Event =
  | { type: 'lane'; side: Side }
  /** Rien à faire de ce côté : la voiture se dandine. */
  | { type: 'refuse'; why: 'front' | 'edge' | 'busy' | 'wait' }
  | { type: 'slow'; kind: SlowKind }
  | { type: 'passed'; kind: SlowKind }
  | { type: 'star'; count: number }
  | { type: 'rainbow' }
  | { type: 'ducks'; herd?: Herd }
  | { type: 'ducksGone'; herd?: Herd }
  | { type: 'fire' }
  | { type: 'cross'; turn: Side }
  | { type: 'wrong'; side: Side }
  | { type: 'turn'; side: Side; alone: boolean }
  | { type: 'leg' }
  | { type: 'arrive' };

export const DUCKLINGS = 4;
export const DUCK_GAP = 1.5;
const HELP_AFTER = 5;
const ALONE_AFTER = 15;
const SLOW_V = 3;
const FIRE_V = 21;
/** Distance (m) à laquelle la voiture suit celui de devant. */
const FOLLOW = 10.5;
/** Au-delà, la bosse de l'horizon cache tout : les voitures d'en face naissent là. */
const FAR = 105;

export const laneX = (lane: number): number => (lane + 0.5) * LANE;

export class Drive {
  i = 0;
  s = 0;
  x: number;
  lane: number;
  v = 0;
  /** Cap de la voiture dans le repère du tronçon (0 = tout droit). */
  yaw = 0;
  state: 'drive' | 'cross' | 'turn' | 'done' = 'drive';
  turbo = 0;
  /** Prochaine halte facultative, dans le repère du tronçon. */
  halt = Infinity;
  junctionTime = 0;
  parkedLane?: number;
  private approach?: { s: number; from: number };
  get indicator(): Side | null {
    const bay = this.approach;
    return !bay ? null : this.s < bay.s ? 'right' : this.halt === bay.s ? null : 'left';
  }
  get steering() {
    return !!this.approach || this.parkedLane !== undefined;
  }
  get atBay() {
    return this.approach?.s === this.s && this.s === this.halt;
  }
  get green() {
    return this.junctionTime >= RED_TIME;
  }
  stars = 0;
  vehicles: Vehicle[] = [];
  ducks: Ducks[] = [];
  /** Surprises déjà prises (étoiles ramassées…). */
  taken = new Set<object>();
  /** Coup de main en cours : le côté à toucher. */
  help: Side | null = null;
  private stuck = 0;
  private errors = 0;
  private quiet = 0; // depuis le dernier toucher
  private traffic = 1;
  private turnT = 0;
  private from = { x: 0, s: 0 };

  constructor(
    readonly trip: Trip,
    private rng: Rng,
    private emit: (e: Event) => void = () => undefined,
  ) {
    this.lane = trip.legs[0].startLane;
    this.x = laneX(this.lane);
    this.enter();
  }

  get leg(): Leg {
    return this.trip.legs[this.i];
  }

  /** De 0 (départ) à 1 (arrivé). */
  get progress(): number {
    const part = this.state === 'turn' ? 1 : Math.min(1, this.s / stopAt(this.trip, this.i));
    return (this.i + part) / this.trip.legs.length;
  }

  private enter(): void {
    this.junctionTime = 0;
    this.vehicles = [];
    this.ducks = [];
    for (const it of this.leg.items) {
      if (it.type === 'slow')
        this.vehicles.push({ kind: it.kind, dir: 1, lane: it.lane, x: laneX(it.lane), s: it.s, v: 0, age: 9 });
      if (it.type === 'ducks')
        this.ducks.push({ herd: it.herd, s: it.s, x: this.leg.lanes * LANE + 2, walking: false, done: false });
    }
    for (const s of [45, 85, 125]) this.oncoming(s + this.rng.int(-8, 8));
  }

  private oncoming(s: number): void {
    const lane = this.rng.int(0, this.leg.lanes - 1);
    if (this.vehicles.some((w) => w.dir < 0 && w.lane === lane && Math.abs(w.s - s) < 16)) return;
    const kind = this.rng.pick<Kind>(['auto1', 'auto2', 'auto3', 'camion']);
    this.vehicles.push({ kind, dir: -1, lane, x: -laneX(lane), s, v: 8, age: 0 });
  }

  /** La voie est-elle libre à côté de nous ? (Un camion de pompiers arrive vite de derrière.) */
  private free(lane: number): boolean {
    return !this.vehicles.some((w) => {
      if (w.dir < 0 || w.lane !== lane) return false;
      const d = w.s - this.s;
      return d < 8.5 && d > (w.v > CRUISE ? -32 : -9);
    });
  }

  /** Le véhicule (même sens) qui nous précède, y compris celui qu'on finit de doubler. */
  private ahead(): Vehicle | undefined {
    let best: Vehicle | undefined;
    for (const w of this.vehicles) {
      if (w.dir < 0 || w.s <= this.s) continue;
      if (w.lane !== this.lane && Math.abs(w.x - this.x) > 2.7) continue;
      if (!best || w.s < best.s) best = w;
    }
    return best;
  }

  private freeSide(): Side | null {
    if (this.lane > 0 && this.free(this.lane - 1)) return 'left';
    if (this.lane < this.leg.lanes - 1 && this.free(this.lane + 1)) return 'right';
    return null;
  }

  /** Les voies où la voiture peut aller tout de suite (elles brillent quand on est coincé). */
  open(): number[] {
    if (this.state !== 'drive' || this.v < 0.6) return [];
    return [this.lane - 1, this.lane + 1].filter((n) => n >= 0 && n < this.leg.lanes && this.free(n));
  }

  /** Derrière un véhicule lent : c'est le moment de changer de voie. */
  get blocked(): boolean {
    return this.state === 'drive' && this.stuck > 0;
  }

  /** Un toucher à gauche ou à droite de la voiture. */
  tap(side: Side): void {
    this.help = null;
    this.quiet = 0;
    if (this.state === 'cross') {
      if (side === this.leg.turn) return this.go(false);
      this.errors++;
      this.emit({ type: 'wrong', side });
      return;
    }
    if (this.state !== 'drive' || this.steering) return;
    const to = this.lane + (side === 'left' ? -1 : 1);
    const why =
      this.leg.works === to && Math.abs(this.s - JUNCTION) < 22
        ? 'busy'
        : this.v < 0.6
          ? 'wait'
          : to < 0
            ? 'front'
            : to >= this.leg.lanes
              ? 'edge'
              : this.free(to)
                ? null
                : 'busy';
    if (why) {
      if (this.stuck > 0) this.errors++;
      this.emit({ type: 'refuse', why });
      return;
    }
    this.lane = to;
    this.emit({ type: 'lane', side });
  }

  private unstick(): void {
    this.stuck = this.errors = this.quiet = 0;
    this.help = null;
  }

  private go(alone: boolean): void {
    this.state = 'turn';
    this.turnT = 0;
    this.from = { x: this.x, s: this.s };
    this.unstick();
    this.emit({ type: 'turn', side: this.leg.turn!, alone });
  }

  /** Bloqué : l'aide vient après 5 s sans toucher ou 2 erreurs ; après 15 s la voiture agit seule. */
  private waiting(dt: number, target: Side | null, act: () => void): void {
    this.stuck += dt;
    if (!target) return;
    const idle = this.stuck > HELP_AFTER && this.quiet > HELP_AFTER;
    if (idle || (this.errors >= 2 && this.quiet > 0.6)) this.help = target;
    if (this.stuck > ALONE_AFTER) act();
  }

  step(dt: number): void {
    this.quiet += dt;
    if (this.state === 'done') return;
    if (this.leg.junction && this.s >= JUNCTION - 16) this.junctionTime += dt;
    this.moveTraffic(dt);
    if (!this.approach && this.halt - this.s <= BAY_IN && this.leg.bays?.includes(this.halt)) {
      this.approach = { s: this.halt, from: this.x };
      this.turbo = 0;
      this.unstick();
    }
    if (this.state === 'turn') return this.turning(dt);
    if (this.state === 'cross') return this.waiting(dt, this.leg.turn, () => this.go(true));
    const stop = stopAt(this.trip, this.i);
    this.turbo = Math.max(0, this.turbo - dt);

    // jusqu'où peut-on rouler, et à quelle vitesse ?
    const limit = (gap: number, v = 0) => Math.sqrt(v * v + 14 * Math.max(0, gap));
    let want = Math.min(this.turbo > 0 ? 20 : CRUISE, Math.max(0.8, limit(stop - this.s)));
    if (this.approach) want = Math.min(want, 7.8, Math.sqrt(Math.max(0, 5.6 * (this.halt - this.s))));
    if (this.parkedLane !== undefined) want = Math.min(want, 4.2);
    if (this.halt < Infinity) want = Math.min(want, Math.sqrt(Math.max(0, 10 * (this.halt - this.s))));
    const lead = this.ahead();
    if (lead) want = Math.min(want, limit(lead.s - this.s - FOLLOW, lead.v));
    const duck = this.ducks.find((d) => !d.done && d.s > this.s);
    if (duck) want = Math.min(want, limit(duck.s - 12 - this.s));
    this.v = want < this.v ? Math.max(want, this.v - 16 * dt) : Math.min(want, this.v + 6 * dt);
    let next = this.s + this.v * dt;
    if (lead) next = Math.min(next, Math.max(this.s, lead.s - 7));
    if (duck) next = Math.min(next, Math.max(this.s, duck.s - 7));
    this.s = Math.min(next, stop, this.halt);
    if (this.s >= this.halt) this.v = 0;

    // glisse vers le milieu de sa voie
    if (this.approach) {
      const offset = this.s - this.approach.s;
      const x = bayPath(offset, this.approach.from, this.leg.lanes);
      const yaw = Math.atan2(x - this.x, Math.max(0.001, this.v * dt));
      this.yaw += (yaw - this.yaw) * Math.min(1, dt * 9);
      this.x = x;
      if (offset >= BAY_OUT) {
        this.lane = this.leg.lanes - 1;
        this.approach = undefined;
      }
    } else {
      const dx = laneX(this.parkedLane ?? this.lane) - this.x;
      const speed = Math.min(6.5, 2 + this.v * 0.6) * Math.min(1, 0.2 + Math.abs(dx));
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
      this.yaw += (Math.max(-0.2, Math.min(0.2, dx * 0.1)) - this.yaw) * Math.min(1, dt * 8);
    }
    this.surprises();

    if (!this.steering && lead && lead.kind !== 'pompiers' && lead.lane === this.lane && lead.s - this.s < FOLLOW + 3) {
      if (!lead.said) {
        lead.said = true;
        this.emit({ type: 'slow', kind: lead.kind as SlowKind });
      }
      this.waiting(dt, this.freeSide(), () => {
        const side = this.freeSide()!;
        this.unstick();
        this.tap(side);
      });
    } else if (this.stuck > 0) this.unstick();

    if (this.s >= stop - 0.05) {
      this.v = 0;
      this.unstick();
      if (this.leg.turn) {
        this.state = 'cross';
        this.emit({ type: 'cross', turn: this.leg.turn });
      } else {
        this.state = 'done';
        this.emit({ type: 'arrive' });
      }
    }
  }

  private surprises(): void {
    for (const it of this.leg.items) {
      if (it.type === 'slow' || this.taken.has(it)) continue;
      if (this.s < it.s - (it.type === 'ducks' ? 20 : 0)) continue;
      if (it.type === 'star') {
        if (Math.abs(laneX(it.lane) - this.x) > 2) continue; // manquée : elle reste sur la route
        if (this.s > it.s + 3) continue;
        this.emit({ type: 'star', count: ++this.stars });
      } else if (it.type === 'rainbow') {
        this.turbo = 3;
        this.emit({ type: 'rainbow' });
      } else if (it.type === 'fire') {
        const lane = this.lane > 0 ? this.lane - 1 : this.lane + 1;
        this.vehicles.push({ kind: 'pompiers', dir: 1, lane, x: laneX(lane), s: this.s - 22, v: FIRE_V, age: 9 });
        this.emit({ type: 'fire' });
      } else {
        this.ducks.find((d) => d.s === it.s)!.walking = true;
        this.emit({ type: 'ducks', herd: it.herd });
      }
      this.taken.add(it);
    }
  }

  /** Les autres : circulation, canards. */
  moveTraffic(dt: number): void {
    const end = this.leg.length;
    for (const w of this.vehicles) {
      w.age += dt;
      if (w.dir > 0) {
        if (w.kind !== 'pompiers') w.v = w.s - this.s < 42 ? SLOW_V : 0;
        if (w.said && !w.passed && w.s < this.s - 2) {
          w.passed = true;
          this.emit({ type: 'passed', kind: w.kind as SlowKind });
        }
        // au bout de la route, il tourne à droite
        if (w.s >= end - LANE) w.x += w.v * dt;
        else w.s += w.v * dt;
      } else {
        // File dans l'autre sens : freiner avant le passage, puis attendre
        // que le dernier petit ait dépassé la voie de ce véhicule.
        let gap = Infinity;
        if (this.leg.junction && !this.green && w.s > JUNCTION + 9) gap = w.s - JUNCTION - 13;
        for (const d of this.ducks) {
          if (!d.walking || w.s <= d.s) continue;
          const group = d.herd ? herds[d.herd] : null;
          const tail = group ? (group.count - 1) * group.spacing : DUCKLINGS * DUCK_GAP;
          if (d.x + tail > w.x - 3) gap = Math.min(gap, w.s - d.s - 8);
        }
        for (const o of this.vehicles) {
          if (o.dir < 0 && o.lane === w.lane && o.s < w.s) gap = Math.min(gap, w.s - o.s - 8);
        }
        w.v = Math.min(8, w.v + 5 * dt, Math.sqrt(12 * Math.max(0, gap)));
        w.s -= w.v * dt;
      }
    }
    let keep = 0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const w = this.vehicles[i];
      if (w.s > this.s - 24 && w.x < 60) this.vehicles[keep++] = w;
    }
    this.vehicles.length = keep;
    for (const d of this.ducks) {
      if (!d.walking) continue;
      const group = d.herd ? herds[d.herd] : undefined;
      const tail = group ? (group.count - 1) * group.spacing : DUCKLINGS * DUCK_GAP;
      d.x -= (group?.speed ?? 2.9) * dt;
      if (!d.done && d.x + tail < -1.2) {
        d.done = true;
        this.emit({ type: 'ducksGone', herd: d.herd });
      }
    }
    this.traffic -= dt;
    if (this.traffic < 0 && this.state === 'drive') {
      this.traffic = 1.6 + this.rng.next() * 2.4;
      if (end - this.s > 70) this.oncoming(Math.min(this.s + FAR, end - 8));
    }
  }

  /** Le virage : un arc de la ligne d'arrêt jusqu'à la bonne voie de la route d'après. */
  private turning(dt: number): void {
    this.turnT = Math.min(1, this.turnT + dt / TURN_S);
    const next = this.trip.legs[this.i + 1];
    const dir = this.leg.turn === 'left' ? -1 : 1;
    const out = entryOf(this.trip, this.i + 1);
    const a = this.from;
    const d = { x: dir * out, s: this.leg.length - dir * laneX(next.startLane) };
    const b = { x: a.x, s: a.s + (d.s - a.s) * 0.7 };
    const c = { x: a.x + (d.x - a.x) * 0.3, s: d.s };
    const t = this.turnT * this.turnT * (1.9 - 0.9 * this.turnT); // démarre doucement
    const u = 1 - t;
    const at = (k: 'x' | 's') => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    const slope = (k: 'x' | 's') => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
    this.x = at('x');
    this.s = at('s');
    this.yaw = Math.atan2(slope('x'), slope('s'));
    if (this.turnT < 1) return;
    this.i++;
    this.s = out;
    this.lane = next.startLane;
    this.x = laneX(this.lane);
    this.yaw = 0;
    this.v = 8;
    this.state = 'drive';
    this.enter();
    this.emit({ type: 'leg' });
  }
}
