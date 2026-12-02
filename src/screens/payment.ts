// Le paiement d'un jeu pour s'amuser : toucher la tirelire fait sauter les pièces une à une
// dans le jeu, en comptant à voix haute. Payer est aussi un exercice de comptage.

import type { GameModule } from '../core/types';
import { balance, pay, priceOf } from '../core/wallet';
import * as voice from '../core/voice';
import * as sound from '../core/sound';
import { dur, wait } from '../core/time';
import { Dragon } from '../mascot/dragon';
import { createPiggy, centerOf, flyCoin } from '../ui/piggy';
import { createBackButton } from '../ui/back-button';
import { h, onTap } from '../ui/tap';

export function showPayment(host: HTMLElement, game: GameModule, onPaid: () => void, onCancel: () => void): void {
  const price = priceOf(game.id, game.price);
  const el = h('div', 'screen payment');
  const top = h('div', 'payment-top');
  const dragon = new Dragon();
  const piggy = createPiggy();
  piggy.setCoins(balance());
  const target = h('div', 'tile tile-target', `<span class="tile-icon">${game.icon}</span>`);
  const slots = h('div', 'pay-slots');
  for (let i = 0; i < price; i++) slots.append(h('span', 'pay-slot'));
  target.append(slots);
  const arrow = h('div', 'pay-arrow', '➜');
  const row = h('div', 'payment-row');
  row.append(piggy.el, arrow, target);
  let done = false;
  const leave = (fn: () => void) => {
    done = true;
    clearInterval(nudge);
    dragon.destroy();
    el.remove();
    fn();
  };
  top.append(createBackButton(() => leave(onCancel)));
  el.append(top, row, dragon.el);
  host.append(el);

  void voice.say('Touche la tirelire pour payer !');
  dragon.point('left');
  const nudge = window.setInterval(() => {
    if (!done) piggy.wiggle();
  }, dur(2500));

  let paying = false;
  onTap(piggy.el, async () => {
    if (paying || done) return;
    if (!pay(price)) {
      leave(onCancel);
      return;
    }
    paying = true;
    clearInterval(nudge);
    dragon.idle();
    let left = balance() + price;
    await voice.count(price, (i) => {
      left--;
      piggy.setCoins(left);
      piggy.bump();
      const slot = slots.children[i - 1] as HTMLElement;
      void flyCoin(piggy.slot(), centerOf(slot), 650).then(() => {
        sound.play('coin');
        slot.classList.add('is-paid');
      });
    }, 1000);
    await wait(500);
    sound.play('bravo');
    void dragon.happy();
    await voice.say("C'est parti !");
    if (!done) leave(onPaid);
  });
}
