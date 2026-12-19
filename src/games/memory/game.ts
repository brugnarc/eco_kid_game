// Le memory des animaux (repris du jeu d'origine qu'Arthur adore), jeu pour gagner.
// Ce qui fait son charme, gardé : vraies cartes en carton qui se retournent en 3D, dos jaune
// soleil à pois corail avec un « ? », la voix dit l'animal, la paire trouvée saute de joie,
// les deux cartes ratées tremblent puis se recachent (un nouvel appui les recache aussitôt).
// En plus : le vrai cri de l'animal, le dragon, les étoiles (une par paire), la fin du socle.

import type { CustomGame, GameContext } from '../../core/types';
import { ANIMALS, type Animal } from '../../content/animals';
import { onTap, h } from '../../ui/tap';
import { dur } from '../../core/time';
import './memory.css';

/** Paires par niveau. */
export const PAIRS = [2, 3, 4, 6];

interface Card {
  animal: Animal;
  el: HTMLElement;
  state: 'down' | 'up' | 'ok';
  seen: boolean;
}

/** Le paquet : `pairs` animaux (ceux qui ont un cri d'abord), chacun deux fois, mélangés. */
export function makeDeck(pairs: number, shuffle: <T>(l: readonly T[]) => T[]): Animal[] {
  const pool = shuffle(ANIMALS.filter((a) => a.sound)).slice(0, pairs);
  return shuffle([...pool, ...pool]);
}

function layout(board: HTMLElement, n: number): void {
  const m = board.parentElement!;
  const W = m.clientWidth * 0.94;
  const H = m.clientHeight * 0.9;
  if (W <= 0 || H <= 0) return;
  let best = { cs: 0, c: 1, gap: 10 };
  for (let c = 1; c <= n; c++) {
    if (n % c && c !== Math.ceil(n / Math.ceil(n / c))) continue;
    const r = Math.ceil(n / c);
    const gap = Math.max(10, Math.min(W, H) * 0.03);
    const cs = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r);
    if (cs > best.cs) best = { cs, c, gap };
  }
  const cs = Math.min(best.cs, 260);
  board.style.setProperty('--cs', `${cs}px`);
  board.style.setProperty('--gap', `${best.gap}px`);
  board.style.gridTemplateColumns = `repeat(${best.c}, ${cs}px)`;
}

const game: CustomGame = {
  type: 'custom',
  id: 'memory',
  title: 'Memory des animaux',
  icon: '🃏',
  kind: 'earn',
  skill: {
    id: 'memoire',
    label: 'Mémoire (memory)',
    levels: ['2 paires', '3 paires', '4 paires', '6 paires'],
  },

  start(ctx: GameContext) {
    const pairs = PAIRS[Math.min(ctx.level, PAIRS.length) - 1];
    ctx.setStars(pairs);
    const wrap = h('div', 'mem-wrap');
    const board = h('div', 'mem-board');
    wrap.append(board);
    ctx.stage.append(wrap);

    const deck = makeDeck(pairs, ctx.rng.shuffle);
    const cards: Card[] = deck.map((animal, i) => {
      const el = h('button', 'mem-card', `<div class="mem-in"><div class="mem-side mem-back"></div><div class="mem-side mem-front"><span>${animal.emoji}</span></div></div>`);
      el.dataset.i = String(i);
      el.dataset.k = animal.id; // pour les tests de fumée
      el.setAttribute('aria-label', 'Carte cachée');
      el.style.setProperty('--i', String(i));
      board.append(el);
      return { animal, el, state: 'down', seen: false };
    });
    layout(board, cards.length);
    const ro = new ResizeObserver(() => layout(board, cards.length));
    ro.observe(wrap);

    let open: Card[] = [];
    let lock = false;
    let found = 0;
    let peeking = false;
    let tShake = 0;
    let tClose = 0;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));

    const clearMismatch = () => {
      clearTimeout(tShake);
      clearTimeout(tClose);
      tShake = tClose = 0;
    };

    const hideOpen = () => {
      clearMismatch();
      for (const c of open) {
        c.state = 'down';
        c.el.classList.remove('is-up', 'is-no');
        c.el.setAttribute('aria-label', 'Carte cachée');
      }
      open = [];
      lock = false;
    };

    const tap = (c: Card) => {
      if (peeking || ctx.over || c.state !== 'down') return;
      if (lock) hideOpen(); // deux mauvaises cartes visibles : un appui les recache tout de suite
      c.state = 'up';
      c.el.classList.add('is-up');
      c.el.setAttribute('aria-label', c.animal.name);
      open.push(c);
      ctx.sound.tone(520 + open.length * 140, 0.12, 'triangle');
      if (open.length === 1) {
        void ctx.voice.say(c.animal.name);
        c.seen = true;
        return;
      }
      const [x, y] = open;
      if (x.animal.id === y.animal.id) {
        open = [];
        found++;
        x.state = y.state = 'ok';
        x.el.classList.replace('is-up', 'is-ok');
        y.el.classList.replace('is-up', 'is-ok');
        ctx.sound.tone(660, 0.15, 'sine', 0.18, 0, 0.25);
        ctx.sound.tone(880, 0.15, 'sine', 0.18, 0, 0.37);
        ctx.sound.tone(1100, 0.25, 'sine', 0.18, 0, 0.49);
        ctx.success(x.animal.id);
        ctx.roundWon();
        void ctx.dragon.happy();
        void ctx.voice.say(`Bravo ! ${x.animal.name} !`).then(() => {
          if (!ctx.over && x.animal.sound) ctx.sound.animal(x.animal.sound);
        });
        if (found === pairs) later(() => ctx.finish(), 2600);
      } else {
        // vraie erreur de mémoire : la carte jumelle de la 1re carte avait déjà été vue
        const twinSeen = cards.some((k) => k !== x && k.animal.id === x.animal.id && k.seen);
        if (twinSeen) ctx.error(x.animal.id);
        y.seen = true;
        lock = true;
        void ctx.voice.say(y.animal.name);
        clearMismatch();
        tShake = window.setTimeout(() => {
          if (ctx.over || !lock) return;
          x.el.classList.add('is-no');
          y.el.classList.add('is-no');
          void ctx.dragon.hmm();
        }, dur(700));
        tClose = window.setTimeout(() => {
          if (ctx.over || !lock) return;
          hideOpen();
          ctx.sound.tone(330, 0.12, 'triangle', 0.1);
        }, dur(1700));
      }
    };

    for (const c of cards) onTap(c.el, () => tap(c), { cooldown: 150 });

    ctx.setPrompt('Trouve les paires !');
    // au premier niveau, on montre les cartes au début (« Regarde bien ! »)
    if (ctx.level === 1) {
      peeking = true;
      later(() => {
        cards.forEach((c) => c.el.classList.add('is-peek'));
        void ctx.voice.say('Regarde bien !');
      }, 400);
      later(() => {
        cards.forEach((c) => c.el.classList.remove('is-peek'));
        peeking = false;
        ctx.sound.tone(440, 0.15, 'triangle');
        void ctx.voice.say('À toi ! Trouve les paires !');
      }, 1400 + pairs * 900);
    } else {
      later(() => void ctx.voice.say('Trouve les paires !'), 300);
    }

    return () => {
      clearMismatch();
      timers.forEach(clearTimeout);
      ro.disconnect();
    };
  },
};

export default game;
