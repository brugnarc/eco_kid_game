// Food truck : trois clients animaux commandent, l'enfant cuisine plat par plat, une cible à la
// fois. À gauche le poste de cuisine (stations.ts), à droite l'ouverture du camion avec le client
// et sa commande en images. Les commandes et les étapes sont dans logic.ts.

import type { CustomGame, GameContext } from '../../core/types';
import { childName } from '../../core/child';
import { dur, wait } from '../../core/time';
import { h, onTap } from '../../ui/tap';
import { dishSvg } from './art';
import { makeOrders, orderSaid, stepsOf, type Dish, type Order, type Step } from './logic';
import { createStation, play, type Station } from './stations';
import './food-truck.css';

/** L'indice vient après tant d'erreurs, ou tant de ms sans toucher. */
const HINT_ERRORS = 2;
const HINT_IDLE = 5000;

const game: CustomGame = {
  type: 'custom',
  id: 'food-truck',
  title: 'Food truck',
  icon: '🍔',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'ft-wrap');
    const kitchen = h('div', 'ft-kitchen');
    const truck = h('div', 'ft-truck', `
      <div class="ft-sky"><span class="ft-tree">🌳</span><span class="ft-cloud">☁️</span></div>
      <div class="ft-customer"></div><div class="ft-counter"></div><div class="ft-bubble"></div>
      <div class="ft-awning">${'<i></i>'.repeat(7)}</div>`);
    const bubble = truck.querySelector<HTMLElement>('.ft-bubble')!;
    const customer = truck.querySelector<HTMLElement>('.ft-customer')!;
    const counter = truck.querySelector<HTMLElement>('.ft-counter')!;
    const hand = h('span', 'ft-hand', '<span>👆</span>');
    wrap.append(kitchen, truck, hand);
    ctx.stage.append(wrap);

    const orders = makeOrders(ctx.rng);
    ctx.setStars(orders.length);

    let station: Station | null = null;
    /** L'étape qui attend un toucher ; null pendant une cuisson ou un geste. */
    let waiting: { step: Step; errors: number; done: () => void } | null = null;
    let idle = 0;

    // ---------- l'indice : la cible brille et une main la montre ----------
    const hideHint = () => {
      clearTimeout(idle);
      station?.hint(null);
      hand.classList.remove('is-on');
    };
    const showHint = () => {
      if (!waiting || !station || ctx.over) return;
      clearTimeout(idle);
      waiting.errors = 0;
      const r = station.hint(waiting.step.target)!;
      const w = wrap.getBoundingClientRect();
      hand.style.left = `${r.left - w.left + r.width / 2}px`;
      hand.style.top = `${r.top - w.top + r.height * 0.6}px`;
      hand.classList.add('is-on');
    };
    const armIdle = () => {
      clearTimeout(idle);
      idle = window.setTimeout(showHint, dur(HINT_IDLE));
    };

    // ---------- effets ----------
    /** Des emojis qui montent depuis un point de l'écran. */
    function burst(emoji: string, x: number, y: number, n = 1): void {
      const w = wrap.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const el = h('span', 'ft-burst', emoji);
        el.style.left = `${x - w.left}px`;
        el.style.top = `${y - w.top}px`;
        wrap.append(el);
        const dx = (ctx.rng.next() - 0.5) * (n > 1 ? 400 : 60);
        void play(
          el,
          [
            { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
            { transform: `translate(${dx / 2 - 50}%, -130%) scale(1.1)`, opacity: 1, offset: 0.3 },
            { transform: `translate(${dx - 50}%, -330%) scale(.9)`, opacity: 0 },
          ],
          1000 + i * 130,
          'ease-out',
        ).then(() => el.remove());
      }
    }
    const hop = () =>
      play(customer, [{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.06, .97)' }, { transform: 'scale(1.05, .93)' }, { transform: 'none' }], 450);
    const chomp = () => {
      ctx.sound.tone(220, 0.08, 'square', 0.04, 140);
      return play(customer, [{ transform: 'none' }, { transform: 'scale(1.1, .86)' }, { transform: 'scale(.97, 1.06)' }, { transform: 'none' }], 300);
    };
    const pulseOrder = () => void play(bubble, [{ transform: 'none' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 500);

    /** Un plat vole d'une place à l'autre de l'écran. */
    async function fly(dish: Dish, from: DOMRect, to: DOMRect, end = 1): Promise<void> {
      const w = wrap.getBoundingClientRect();
      const el = h('div', 'ft-flying', dishSvg(dish));
      Object.assign(el.style, {
        left: `${from.left - w.left}px`,
        top: `${from.top - w.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
      });
      wrap.append(el);
      const dx = to.left + to.width / 2 - from.left - from.width / 2;
      const dy = to.top + to.height / 2 - from.top - from.height / 2;
      const k = Math.min(to.width / from.width, to.height / from.height) * end;
      await play(
        el,
        [
          { transform: 'none' },
          { transform: `translate(${dx / 2}px, ${Math.min(0, dy) - 30}px) scale(${(1 + k) / 2})`, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) scale(${k})` },
        ],
        650,
      );
      el.remove();
    }

    // ---------- toucher la cuisine ----------
    const offTap = onTap(
      kitchen,
      (ev) => {
        if (ctx.over || !station) return;
        const id = (ev.target as Element).closest<SVGElement>('[data-id]')?.dataset.id;
        hideHint();
        if (!waiting) {
          // ça cuit : un petit effet, jamais une erreur
          const { clientX, clientY } = ev as PointerEvent;
          ctx.sound.play('bubble');
          burst(station.fun, clientX, clientY);
          return;
        }
        if (id === waiting.step.target) {
          ctx.sound.play('pop');
          waiting.done();
          return;
        }
        if (id) {
          station.shake(id);
          if (++waiting.errors >= HINT_ERRORS) return showHint();
        }
        armIdle();
      },
      { cooldown: 150 },
    );

    async function playStep(at: Station, step: Step): Promise<void> {
      ctx.setPrompt(step.say, pulseOrder);
      void ctx.voice.say(step.say);
      at.setTargets(step.targets);
      bubble.classList.toggle('is-choice', !!step.choice);
      await new Promise<void>((done) => {
        waiting = { step, errors: 0, done };
        ctx.signal.addEventListener('abort', () => done(), { once: true });
        kitchen.dataset.answer = step.target;
        armIdle();
      });
      waiting = null;
      delete kitchen.dataset.answer;
      bubble.classList.remove('is-choice');
      if (ctx.over) return;
      await at.act(step.action);
    }

    let prebuilt: { dish: Dish; station: Station } | null = null;
    // ---------- un plat, du poste au comptoir ----------
    async function cook(order: Order, dish: Dish, i: number): Promise<void> {
      const at = (station = prebuilt?.dish === dish ? prebuilt.station : createStation(dish, ctx));
      prebuilt = null;
      if (at.el.parentElement !== kitchen) kitchen.replaceChildren(at.el);
      const item = bubble.children[i];
      item.classList.add('is-now');
      for (const step of stepsOf(dish, order.customer)) {
        await playStep(at, step);
        if (ctx.over) return;
      }
      ctx.sound.play('sparkle');
      await wait(450);
      if (ctx.over) return;
      const slot = h('div', 'ft-slot', dishSvg(dish));
      counter.append(slot);
      ctx.sound.play('whoosh');
      await fly(dish, at.takeDish(), slot.getBoundingClientRect());
      if (ctx.over) return;
      slot.classList.add('is-on');
      item.classList.remove('is-now');
      item.classList.add('is-done');
      ctx.sound.play('coin');
      await hop();
      await wait(250);
    }

    // ---------- un client, de l'arrivée au départ ----------
    async function serve(order: Order): Promise<void> {
      const { customer: animal, dishes } = order;
      bubble.innerHTML = dishes.map((d) => `<div class="ft-want">${dishSvg(d)}<b>✓</b></div>`).join('');
      counter.textContent = '';
      customer.innerHTML = `<span>${animal.emoji}</span>`;
      if (animal.sound) ctx.sound.animal(animal.sound);
      await play(
        customer,
        [{ transform: 'translateX(120%)' }, { transform: 'translate(60%, -10%)' }, { transform: 'translateX(20%)' }, { transform: 'translate(6%, -8%)' }, { transform: 'none' }],
        1100,
      );
      if (ctx.over) return;
      bubble.classList.add('is-on');
      ctx.setPrompt(orderSaid(order), pulseOrder);
      await ctx.voice.say(orderSaid(order));
      for (const [i, dish] of dishes.entries()) {
        if (ctx.over) return;
        await cook(order, dish, i);
      }
      if (ctx.over) return;

      for (const [i, slot] of [...counter.children].entries()) {
        slot.classList.remove('is-on');
        await fly(dishes[i], slot.getBoundingClientRect(), customer.getBoundingClientRect(), 0.3);
        if (ctx.over) return;
        await chomp();
        if (ctx.over) return;
        await chomp();
        if (ctx.over) return;
      }
      bubble.classList.remove('is-on');
      ctx.roundWon();
      ctx.sound.play('bravo');
      const r = customer.getBoundingClientRect();
      burst('❤️', r.left + r.width / 2, r.top + r.height * 0.35, 7);
      void ctx.dragon.happy();
      void hop().then(hop);
      await ctx.voice.say(`Miam ! Merci ${childName()} !`);
      await wait(400);
      if (ctx.over) return;
      await play(customer, [{ transform: 'none' }, { transform: 'translate(40%, -10%)' }, { transform: 'translateX(70%)' }, { transform: 'translateX(130%)' }], 900);
      customer.textContent = '';
    }

    void (async () => {
      // le premier poste est déjà affiché pendant que le client arrive (et réutilisé dans cook)
      const firstDish = orders[0].dishes[0];
      prebuilt = { dish: firstDish, station: createStation(firstDish, ctx) };
      kitchen.append(prebuilt.station.el);
      for (const order of orders) {
        await serve(order);
        if (ctx.over) return;
      }
      ctx.finish();
    })();

    return () => {
      clearTimeout(idle);
      offTap();
    };
  },
};

export default game;
