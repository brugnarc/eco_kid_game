// E10 — Montre-moi : « Montre-moi la banane » parmi des images d'objets du quotidien, ou
// « Montre-moi le nez » sur un grand visage dessiné dont on touche la partie.
//
// Jeu sur mesure (le visage n'est pas une grille de cartes), mais il reprend à l'identique les
// règles d'un « choisis parmi N » : 5 manches, consigne dite, tremblement doux, indice après
// 2 erreurs, suivi par objet. Les images passent par ui/choices comme les autres jeux.
// Le socle ne répète la consigne (haut-parleur, dragon) que pour les jeux « choose » : ce jeu
// branche donc lui-même ces deux cibles sur sa consigne (besoin noté dans le rapport du lot 03).

import type { CustomGame, GameContext } from '../../core/types';
import { createChoices } from '../../ui/choices';
import { h, onTap } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { cheer, ponder } from '../../mascot/reactions';
import { createFace } from './face';
import { LEVELS, makeRound, type MmRound } from './rounds';
import './montre-moi.css';

const ROUNDS = 5;
const PRAISES = ['Bravo !', 'Super !', 'Oui !', 'Bien joué !', 'Génial !'];

const game: CustomGame = {
  type: 'custom',
  id: 'montre-moi',
  title: 'Montre-moi',
  icon: '👉',
  kind: 'earn',
  skill: { id: 'vocabulaire', label: 'Vocabulaire (objets, visage)', levels: LEVELS.map((l) => l.label) },

  start(ctx: GameContext) {
    const test = new URLSearchParams(location.search).has('test');
    ctx.setStars(ROUNDS);
    const wrap = h('div', 'mm-wrap');
    ctx.stage.append(wrap);

    let prompt = '';
    const sayPrompt = () => {
      if (!ctx.over && prompt) void ctx.voice.say(prompt);
    };
    // le haut-parleur et le dragon du socle répètent la consigne de ce jeu
    const screen = ctx.stage.closest('.game-screen');
    const unhook = [
      screen?.querySelector<HTMLElement>('.game-top .icon-btn'),
      screen?.querySelector<HTMLElement>('.game-side'),
    ].flatMap((el) => (el ? [onTap(el, sayPrompt)] : []));

    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));

    const playRound = (round: MmRound) =>
      new Promise<void>((resolve) => {
        wrap.textContent = '';
        let errors = 0;
        const pick = (id: string) => {
          if (ctx.over) return;
          if (id === round.answer) {
            board.setEnabled(false);
            board.win(id);
            ctx.sound.play('bravo');
            void cheer(ctx.dragon);
            if (errors === 0) ctx.success(round.answer);
            void ctx.voice.say(`${ctx.rng.pick(PRAISES)} ${round.praise}`);
            later(() => {
              board.destroy();
              board.el.remove();
              resolve();
            }, 1600);
          } else {
            errors++;
            ctx.error(round.answer);
            board.wobble(id);
            ctx.sound.play('wobble');
            void ponder(ctx.dragon);
            if (errors >= 2) board.glow(round.answer);
            later(sayPrompt, 700);
          }
        };
        const board =
          round.kind === 'face'
            ? createFace(pick)
            : createChoices(
                round.choices.map((t) => ({ id: t.id, name: t.id, visual: { emoji: t.emoji } })),
                'card',
                (id) => pick(id),
              );
        if (test) board.el.dataset.answer = round.answer;
        wrap.append(board.el);
        prompt = round.prompt;
        later(() => {
          sayPrompt();
          ctx.dragon.point('right');
          later(() => !ctx.over && ctx.dragon.idle(), 1400);
        }, 250);
      });

    void (async () => {
      let previous: MmRound | undefined;
      await wait(300);
      for (let i = 0; i < ROUNDS && !ctx.over; i++) {
        previous = makeRound(ctx.level, ctx.rng, previous);
        await playRound(previous);
        if (ctx.over) return;
        ctx.roundWon();
        await wait(300);
      }
      if (!ctx.over) ctx.finish();
    })();

    return () => {
      timers.forEach(clearTimeout);
      unhook.forEach((f) => f());
    };
  },
};

export default game;
