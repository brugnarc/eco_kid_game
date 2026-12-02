// L'accueil : deux étagères (« Jeux pour gagner » à gauche, « Jeux pour s'amuser » à droite),
// la tirelire au milieu avec son solde en pièces dessinées, le dragon au-dessus.
// Un jeu trop cher est voilé : le dragon dit « Il te manque N pièces ! ».
// Zone parent : appui de 3 secondes dans le coin en haut à gauche.

import type { GameModule } from '../core/types';
import { GAMES } from '../core/registry';
import { balance, gameSettings, priceOf, rewardOf } from '../core/wallet';
import * as voice from '../core/voice';
import * as sound from '../core/sound';
import { dur } from '../core/time';
import { Dragon } from '../mascot/dragon';
import { createPiggy, makeCoin } from '../ui/piggy';
import { h, onTap } from '../ui/tap';

export interface HomeActions {
  play(game: GameModule): void;
  buy(game: GameModule): void;
  parent(): void;
}

function coinRow(n: number, sign = ''): HTMLElement {
  const row = h('span', 'tile-coins');
  if (sign) row.append(h('span', 'tile-sign', sign));
  for (let i = 0; i < Math.min(n, 5); i++) row.append(makeCoin('coin-small'));
  return row;
}

export function showHome(host: HTMLElement, actions: HomeActions): () => void {
  const el = h('div', 'screen home');
  const coins = balance();
  const dragon = new Dragon();
  const piggy = createPiggy();
  piggy.setCoins(coins);

  const shelf = (kind: 'earn' | 'fun', icon: string, label: string) => {
    const s = h('section', `shelf shelf-${kind}`);
    const head = h('div', 'shelf-head', `<span class="shelf-icon">${icon}</span><span class="shelf-label">${label}</span>`);
    const grid = h('div', 'shelf-grid');
    s.append(head, grid);
    return { s, grid };
  };
  const earn = shelf('earn', '⭐', 'Jeux pour gagner');
  const fun = shelf('fun', '🎈', "Jeux pour s'amuser");

  const center = h('div', 'home-center');
  center.append(dragon.el, piggy.el);

  for (const g of GAMES) {
    if (gameSettings(g.id).hidden) continue;
    const tile = h('button', 'tile');
    tile.type = 'button';
    tile.dataset.game = g.id;
    tile.setAttribute('aria-label', g.title);
    tile.append(h('span', 'tile-icon', g.icon));
    if (g.kind === 'earn') {
      tile.append(coinRow(rewardOf(g.id, g.reward), '+'));
      onTap(tile, () => actions.play(g), { inScroll: true });
      earn.grid.append(tile);
    } else {
      const price = priceOf(g.id, g.price);
      tile.append(coinRow(price));
      const missing = price - coins;
      if (missing > 0) {
        tile.classList.add('is-locked');
        tile.append(h('span', 'tile-lock', '🔒'));
      }
      onTap(tile, () => {
        if (price - balance() > 0) {
          const m = price - balance();
          void dragon.hmm();
          piggy.wiggle();
          sound.play('wobble');
          void voice.say(m > 1 ? `Il te manque ${m} pièces !` : 'Il te manque une pièce !');
          tile.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: dur(400) });
        } else actions.buy(g);
      }, { inScroll: true });
      fun.grid.append(tile);
    }
  }

  // toucher le dragon ou la tirelire : un mot gentil
  onTap(dragon.el, () => {
    sound.play('jump');
    void dragon.happy();
    void voice.say(balance() > 0 ? `Tu as ${balance()} pièce${balance() > 1 ? 's' : ''} !` : 'Joue pour gagner des pièces !');
  });
  onTap(piggy.el, () => {
    piggy.bump();
    sound.play('coin');
    const n = balance();
    void voice.say(n === 0 ? 'La tirelire est vide !' : n === 1 ? 'Une pièce !' : `${n} pièces !`);
  });

  // zone parent : appui de 3 s dans le coin
  const corner = h('div', 'parent-corner', '<span class="parent-ring"></span>');
  let hold: Animation | null = null;
  const ring = corner.querySelector<HTMLElement>('.parent-ring')!;
  corner.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    try {
      corner.setPointerCapture(ev.pointerId);
    } catch {
      /* rien */
    }
    hold = ring.animate([{ '--p': '0', opacity: 0 } as Keyframe, { '--p': '0', opacity: 0, offset: 0.15 } as Keyframe, { '--p': '1', opacity: 1 } as Keyframe], {
      duration: dur(3000),
      fill: 'forwards',
    });
    hold.finished.then(() => {
      if (!hold) return;
      hold = null;
      actions.parent();
    }, () => undefined);
  });
  const stop = () => {
    hold?.cancel();
    hold = null;
  };
  corner.addEventListener('pointerup', stop);
  corner.addEventListener('pointercancel', stop);

  el.append(earn.s, center, fun.s, corner);
  host.append(el);
  setTimeout(() => dragon.point('left'), dur(500));
  setTimeout(() => dragon.idle(), dur(1800));

  return () => {
    dragon.destroy();
    el.remove();
  };
}
