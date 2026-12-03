import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { KINDS, makeOrders, optionsOf, orderSaid, stepsOf } from './logic';

describe('food truck — commandes', () => {
  const parties = Array.from({ length: 200 }, (_, seed) => makeOrders(createRng(seed)));

  it('trois clients différents : un plat, deux plats, le menu complet', () => {
    for (const orders of parties) {
      expect(orders.map((o) => o.dishes.length)).toEqual([1, 2, 3]);
      expect(new Set(orders.map((o) => o.customer.id)).size).toBe(3);
      for (const o of orders) expect(new Set(o.dishes.map((d) => d.kind)).size).toBe(o.dishes.length);
    }
  });

  it('chaque étape a une seule cible attendue, à l’écran ; le choix suit la commande', () => {
    for (const { customer, dishes } of parties.flat()) {
      for (const dish of dishes) {
        const steps = stepsOf(dish, customer);
        for (const s of steps) {
          expect(s.targets.filter((t) => t === s.target)).toHaveLength(1);
          expect(new Set(s.targets).size).toBe(s.targets.length);
        }
        const choices = steps.filter((s) => s.choice);
        expect(choices.map((s) => s.target)).toEqual([dish.option]);
        // les deux possibilités sont là : c'est un vrai choix
        expect(choices[0].targets).toEqual(expect.arrayContaining(optionsOf(dish.kind)));
      }
    }
  });

  it('toutes les garnitures sortent, et la commande se dit', () => {
    const seen = new Set(parties.flat().flatMap((o) => o.dishes.map((d) => d.option)));
    expect([...seen].sort()).toEqual(KINDS.flatMap(optionsOf).sort());
    const said = orderSaid({ customer: parties[0][0].customer, dishes: KINDS.map((kind) => ({ kind, option: '' })) });
    expect(said).toMatch(/^\p{Lu}.* veut un burger, des frites et à boire !$/u);
  });
});
