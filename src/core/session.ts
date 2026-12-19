// Le moteur de partie. Pour tous les jeux :
//   écran (retour protégé, étoiles, haut-parleur, petit dragon) → manches → fin.
// Jeu « choisis parmi N » : 5 manches. Erreur = l'objet tremble, le dragon fait « hmm » ;
// après 2 erreurs la bonne réponse brille. Fin = fête du dragon puis pièces qui tombent une à
// une dans la tirelire en comptant.
// Jeu sur mesure : il reçoit un GameContext et appelle ctx.finish() pour la même fin.

import type { ChooseGame, CustomGame, GameContext, GameModule, Round } from './types';
import { maxLevel } from './types';
import { createRng, type Rng } from './rng';
import { SkillTracker } from './progress';
import * as voice from './voice';
import * as sound from './sound';
import { wait, dur } from './time';
import { earn, rewardOf, balance } from './wallet';
import { readGameData, writeGameData } from './storage';
import { childName } from './child';
import { Dragon } from '../mascot/dragon';
import { cheer, ponder } from '../mascot/reactions';
import { playCelebration } from '../mascot/celebrations/index';
import { createChoices, renderVisual } from '../ui/choices';
import { createStars, type Stars } from '../ui/stars';
import { createBackButton } from '../ui/back-button';
import { createPiggy, flyCoin } from '../ui/piggy';
import { h, onTap } from '../ui/tap';

export const ROUNDS = 5;

export interface SessionOptions {
  /** Retour à l'accueil (bouton retour ou fin). */
  onExit: () => void;
  /** Rejouer (bouton ↻ de fin de partie). */
  onReplay?: () => void;
  seed?: number;
  /** Mode test : la bonne réponse est exposée dans le DOM (data-answer). */
  test?: boolean;
  /** Forcer un numéro de fête (captures). */
  celebrate?: string;
}

const PRAISES = ['Bravo !', 'Super !', 'Oui !', 'Bien joué !', 'Génial !'];

export function runGame(game: GameModule, host: HTMLElement, opts: SessionOptions): () => void {
  const rng: Rng = createRng(opts.seed ?? Date.now());
  const tracker = new SkillTracker(game.skill?.id ?? game.id, maxLevel(game));
  let gameOver = false;
  let exited = false;
  let dragonHidden = false;
  let cleanupGame: void | (() => void);
  let activeBoard: { destroy(): void } | null = null;
  let activeBigDragon: Dragon | null = null;
  let idleTimer = 0;
  const roundTimers = new Set<number>();
  const gameAc = new AbortController();
  const sessionAc = new AbortController();

  const clearRoundTimers = () => {
    for (const t of roundTimers) clearTimeout(t);
    roundTimers.clear();
  };

  const screen = h('div', 'screen game-screen');
  screen.dataset.game = game.id;
  const top = h('div', 'game-top');
  const side = h('div', 'game-side');
  const stage = h('div', 'game-stage');
  const stars: Stars = createStars(game.type === 'choose' ? ROUNDS : 0);
  const speaker = h('button', 'icon-btn', '🔊');
  speaker.type = 'button';
  speaker.setAttribute('aria-label', 'Répéter la consigne');
  const dragon = new Dragon();
  side.append(dragon.el);
  top.append(createBackButton(() => exit()), stars.el, speaker);
  screen.append(top, side, stage);
  host.append(screen);

  let prompt = '';
  let promptAnimal: string | undefined;
  /** Jeu sur mesure : rejoué avant la consigne par le haut-parleur (ctx.setPrompt). */
  let promptReplay: (() => void) | undefined;
  const repeatPrompt = () => {
    if (gameOver || exited) return;
    if (promptAnimal) sound.animal(promptAnimal);
    promptReplay?.();
    if (prompt) void voice.say(prompt);
    if (!dragonHidden) {
      dragon.point('right');
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => !gameOver && !exited && !dragonHidden && dragon.idle(), dur(1400));
    }
  };
  onTap(speaker, repeatPrompt);
  onTap(side, repeatPrompt);

  function stopGameOnly(): void {
    if (gameOver) return;
    gameOver = true;
    clearTimeout(idleTimer);
    clearRoundTimers();
    activeBoard?.destroy();
    activeBoard = null;
    gameAc.abort();
    if (typeof cleanupGame === 'function') {
      const fn = cleanupGame;
      cleanupGame = undefined;
      fn();
    }
  }

  function exit(): void {
    if (exited) return;
    exited = true;
    stopGameOnly();
    sessionAc.abort();
    voice.stop();
    sound.stopAnimals();
    activeBigDragon?.destroy();
    activeBigDragon = null;
    dragon.destroy();
    screen.remove();
    opts.onExit();
  }

  async function finish(): Promise<void> {
    if (gameOver || exited) return;
    stopGameOnly();
    if (dragonHidden) {
      dragonHidden = false;
      side.style.visibility = '';
      dragon.el.style.visibility = '';
      dragon.idle();
    }
    if (game.kind === 'earn') {
      void voice.say(rng.pick([`Bravo ${childName()} !`, 'Tu as gagné !', 'Bravo, tu as réussi !']));
      sound.play('bravo');
      await wait(600);
      if (exited) return;
      await playCelebration(rng, opts.celebrate, sessionAc.signal);
      if (exited) return;
      await endEarn();
    } else {
      sound.play('bravo');
      void voice.say("C'était super !");
      await dragon.happy();
      if (exited) return;
      await wait(600);
      if (exited) return;
      endScreen(false).showActions();
    }
  }

  /** Les pièces gagnées tombent une à une dans la tirelire, en comptant. */
  async function endEarn(): Promise<void> {
    const before = balance();
    const got = earn(rewardOf(game.id, game.reward));
    const end = endScreen(true);
    end.piggy.setCoins(before);
    await wait(500);
    if (exited) return;
    if (got === 0) {
      await voice.say('Bravo !'); // gain réglé à 0 pour ce jeu dans la zone parent
    } else {
      await voice.say(got > 1 ? `Tu as gagné ${got} pièces !` : 'Tu as gagné une pièce !');
      if (exited) return;
      let shown = before;
      await voice.count(got, () => {
        if (exited) return;
        const r = end.el.getBoundingClientRect();
        void flyCoin({ x: r.left + r.width / 2, y: r.top - 20 }, end.piggy.slot(), 700, 0.1).then(() => {
          if (exited) return;
          shown++;
          sound.play('coin');
          end.piggy.setCoins(shown);
          end.piggy.bump();
        });
      }, 1000);
      if (exited) return;
      await wait(800);
    }
    if (!exited) end.showActions();
  }

  function endScreen(withPiggy: boolean) {
    stage.textContent = '';
    const el = h('div', 'screen end-screen');
    el.dataset.end = game.kind;
    const piggy = createPiggy();
    piggy.setCoins(balance());
    const bigDragon = new Dragon('dragon');
    activeBigDragon = bigDragon;
    el.append(bigDragon.el);
    if (withPiggy) el.append(piggy.el);
    const actions = h('div', 'end-actions');
    const home = h('button', 'btn-sun', '🏠');
    home.type = 'button';
    home.setAttribute('aria-label', "Retour à l'accueil");
    home.dataset.action = 'home';
    actions.append(home);
    const leaveEnd = (fn: () => void) => {
      if (exited) return;
      exited = true;
      sessionAc.abort();
      voice.stop();
      sound.stopAnimals();
      bigDragon.destroy();
      activeBigDragon = null;
      dragon.destroy();
      screen.remove();
      fn();
    };
    if (game.kind === 'earn' && opts.onReplay) {
      const again = h('button', 'btn-sun', '↻');
      again.type = 'button';
      again.setAttribute('aria-label', 'Rejouer');
      again.dataset.action = 'replay';
      actions.prepend(again);
      onTap(again, () => leaveEnd(opts.onReplay!));
    }
    onTap(home, () => leaveEnd(opts.onExit));
    el.append(actions);
    screen.append(el);
    return {
      el,
      piggy,
      showActions() {
        actions.classList.add('is-on');
        void bigDragon.happy();
      },
    };
  }

  if (game.type === 'choose') {
    void playChoose(game);
  } else {
    stage.classList.add('is-full');
    side.hidden = true;
    stars.el.hidden = true;
    cleanupGame = startCustom(game);
  }

  async function playChoose(g: ChooseGame): Promise<void> {
    const wrap = h('div', 'choose-stage');
    const scene = h('div', 'scene');
    const area = h('div', 'choose-area');
    area.style.height = '100%';
    wrap.append(scene, area);
    stage.append(wrap);
    let previous: Round | undefined;
    await wait(300);
    for (let i = 0; i < ROUNDS && !gameOver && !exited; i++) {
      const round = g.makeRound(tracker.level, rng, previous);
      previous = round;
      await playRound(g, round, scene, area);
      if (gameOver || exited) return;
      stars.fill();
      await wait(300);
    }
    if (!gameOver && !exited) await finish();
  }

  function playRound(g: ChooseGame, round: Round, scene: HTMLElement, area: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      scene.textContent = '';
      if (round.scene) {
        const s = h('div', 'scene-face');
        renderVisual(s, round.scene);
        scene.append(s);
      }
      area.textContent = '';
      let errors = 0;
      let roundDone = false;
      let errTimer = 0;
      const schedule = (fn: () => void, ms: number): number => {
        const id = window.setTimeout(() => {
          roundTimers.delete(id);
          fn();
        }, dur(ms));
        roundTimers.add(id);
        return id;
      };
      const done = () => {
        if (roundDone) return;
        roundDone = true;
        clearTimeout(errTimer);
        roundTimers.delete(errTimer);
        clearRoundTimers();
        if (activeBoard === board) activeBoard = null;
        board.destroy();
        board.el.remove();
        resolve();
      };
      sessionAc.signal.addEventListener('abort', done, { once: true });

      const answerName = round.choices.find((c) => c.id === round.answer)?.name ?? round.answer;
      const board = createChoices(round.choices, g.look ?? 'card', (id) => {
        if (gameOver || exited || roundDone) return;
        if (id === round.answer) {
          roundDone = true;
          clearTimeout(errTimer);
          clearRoundTimers();
          board.setEnabled(false);
          board.win(id);
          const winner = round.choices.find((c) => c.id === id);
          if (round.onWin && winner) round.onWin(winner);
          sound.play(g.look === 'bubble' ? 'pop' : 'bravo');
          void cheer(dragon);
          if (errors === 0) tracker.success(answerName);
          void voice.say(`${rng.pick(PRAISES)} ${round.praise ?? ''}`.trim());
          schedule(() => {
            sessionAc.signal.removeEventListener('abort', done);
            if (activeBoard === board) activeBoard = null;
            board.destroy();
            board.el.remove();
            resolve();
          }, 1500);
        } else {
          errors++;
          tracker.error(answerName);
          board.wobble(id);
          sound.play('wobble');
          void ponder(dragon);
          if (errors >= 2) board.glow(round.answer);
          // la consigne est redite ; une seule ré-annonce active à la fois
          clearTimeout(errTimer);
          roundTimers.delete(errTimer);
          errTimer = schedule(async () => {
            if (gameOver || exited || roundDone) return;
            if (round.promptAnimal) {
              sound.animal(round.promptAnimal);
              await wait(1600);
            }
            if (!gameOver && !exited && !roundDone) void voice.say(round.prompt);
          }, 700);
        }
      });
      activeBoard = board;
      if (opts.test) board.el.dataset.answer = round.answer;
      area.append(board.el);
      prompt = round.prompt;
      promptAnimal = round.promptAnimal;
      schedule(async () => {
        if (gameOver || exited || roundDone) return;
        if (round.promptAnimal) {
          sound.animal(round.promptAnimal);
          await wait(1600);
        }
        if (gameOver || exited || roundDone) return;
        void voice.say(round.prompt);
        dragon.point('right');
        clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => !gameOver && !exited && !roundDone && dragon.idle(), dur(1400));
      }, 250);
    });
  }

  function startCustom(g: CustomGame): void | (() => void) {
    const ctx: GameContext = {
      stage,
      get level() {
        return tracker.level;
      },
      rng,
      voice,
      sound,
      dragon,
      hideDragon() {
        dragonHidden = true;
        side.style.visibility = 'hidden';
        dragon.el.style.visibility = 'hidden';
        dragon.freeze();
      },
      get signal() {
        return gameAc.signal;
      },
      setStars(total) {
        stars.setTotal(total);
        stars.el.hidden = total === 0;
      },
      roundWon() {
        stars.fill();
      },
      store: {
        read: (fallback) => readGameData(g.id, fallback),
        write: (value) => writeGameData(g.id, value),
      },
      setPrompt(text, replay) {
        prompt = text;
        promptAnimal = undefined;
        promptReplay = replay;
      },
      success: (item) => tracker.success(item),
      error: (item) => tracker.error(item),
      finish: () => void finish(),
      get over() {
        return gameOver || exited;
      },
    };
    // le dragon reste visible dans un coin pour les jeux sur mesure
    side.hidden = false;
    side.classList.add('is-corner');
    return g.start(ctx);
  }

  return exit;
}
