import type { CustomGame } from '../../core/types';
import { childName } from '../../core/child';
import { dur, wait } from '../../core/time';
import { nameOf, PLACES, RECIPES, source, VILLAGE, type Food, type Place } from '../../content/courses';
import { Dragon } from '../../mascot/dragon';
import { h, onTap } from '../../ui/tap';
import { basket, bowl, dish, FOOD, group, oval, path, svg } from './art';
import { display, nextRecipe, shopping, spokenList, type Album } from './logic';
import { arrow, bee, book, chefHat, fruitTree, host, landscape, places } from './village';
import './courses.css';

const game: CustomGame = {
  id: 'courses', title: 'Les courses de Petit Dragon', icon: '🧺', type: 'custom', kind: 'fun', price: 1,
  skill: {
    id: 'courses', label: 'Faire les courses avec une liste',
    levels: ['Trois ingrédients', 'Quatre ingrédients', 'La recette entière', 'Deux exemplaires à compter', 'La liste de mémoire'],
  },
  start(ctx) {
    const { level, voice, rng, sound } = ctx;
    const album = ctx.store.read<Album>({ done: [] });
    let recipe = nextRecipe(album, rng);
    let list = shopping(recipe, level, rng);
    const found = new Set<number>();
    const missing = () => list.filter((_, i) => !found.has(i));
    const root = h('div', 'co-game');
    ctx.stage.append(root);
    ctx.dragon.el.style.visibility = 'hidden';
    ctx.dragon.freeze();
    const papa = new Dragon('co-papa');
    papa.parts.head.insertAdjacentHTML('beforeend', `<g class="co-hat">${group('translate(50 -37) rotate(-6 50 70)', chefHat)}</g>`);
    papa.setProp(path('M100 141 L76 130 V153 L100 145 L124 153 V130Z', 'lagoon') + oval(100, 142, 6, 6, 'sun'));
    const kid = new Dragon('co-kid');
    let busy = false;
    let hint = 0;
    let cover = 0;
    let mistakes = 0;

    function scene(phase: string, background: Place | 'map' | 'kitchen') {
      clearTimeout(hint);
      clearTimeout(cover);
      root.dataset.phase = phase;
      delete root.dataset.place;
      root.innerHTML = landscape(background);
      root.classList.remove('co-hug');
      busy = false;
    }

    function button(parent: HTMLElement, cls: string, label: string, art: string, tap: () => void) {
      const el = h('button', cls, svg(art));
      el.setAttribute('aria-label', label);
      onTap(el, () => { if (!busy && !ctx.over) tap(); }, { cooldown: dur(250) });
      parent.append(el);
      return el;
    }

    function guide(text: string, target: HTMLElement, delay = 5500) {
      const point = () => {
        clearTimeout(cover);
        target.classList.add('co-hint');
        root.querySelector('.co-list')?.classList.remove('co-covered');
      };
      ctx.setPrompt(text, point);
      void voice.say(text);
      clearTimeout(hint);
      hint = window.setTimeout(point, dur(delay));
    }

    function ribbon(memory = false) {
      const bar = h('div', 'co-list', svg(basket));
      list.forEach((f, i) => bar.append(h('span', found.has(i) ? 'co-found' : '', svg(FOOD[f]))));
      root.append(bar);
      if (memory && level === 5) {
        button(bar, 'co-peek', 'Revoir la liste', book, () => {
          clearTimeout(cover);
          bar.classList.remove('co-covered');
          void voice.say(spokenList(recipe, missing()));
        });
        cover = window.setTimeout(() => bar.classList.add('co-covered'), dur(1700));
      }
      return bar;
    }

    function intro() {
      scene('intro', 'kitchen');
      root.append(papa.el, kid.el, h('div', 'co-platter', svg(dish(recipe))));
      papa.look(.75, .4);
      kid.look(-.9, 0);
      ribbon();
      button(root, 'co-book', 'Livre de recettes', book, library);
      const go = button(root, 'co-go', 'Partir au village', basket + group('translate(65 41) scale(.5)', arrow), map);
      guide(`${childName()}, on prépare ${recipe.dish} ! Peux-tu me rapporter ${spokenList(recipe, list)} ? Touche le panier !`, go);
    }

    function library() {
      scene('album', 'kitchen');
      const pages = h('div', 'co-pages');
      root.append(pages);
      for (const r of RECIPES) {
        const done = album.done.includes(r.id);
        const tile = button(pages, 'co-page', r.dish, dish(r), () => {
          recipe = r;
          list = shopping(recipe, level, rng);
          intro();
        });
        tile.classList.toggle('co-done', done);
      }
      button(root, 'co-back', 'Retour à la cuisine', arrow, intro);
      guide('Voici ton livre de recettes ! Touche le plat que tu veux préparer.', pages.firstElementChild as HTMLElement);
    }

    function map() {
      scene('map', 'map');
      ribbon();
      const grid = h('div', 'co-grid');
      root.append(grid);
      const items = missing();
      let first!: HTMLElement;
      for (const p of PLACES) {
        const b = button(grid, 'co-place', VILLAGE[p].name, places[p], () => visit(p));
        b.dataset.place = p;
        const item = items.find(f => source(f) === p);
        if (item && level < 5) b.append(h('span', 'co-badge', svg(FOOD[item])));
        if (p === source(items[0])) first = b;
      }
      const traveler = h('div', 'co-traveler', svg(basket));
      traveler.prepend(kid.el);
      grid.append(traveler);
      guide(`Où trouver ${nameOf(items[0])} ? Cherche ${VILLAGE[source(items[0])].name} !`, first, level <= 2 ? 2600 : 5500);
    }

    async function fly(el: HTMLElement, to: Element) {
      const a = el.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const dx = b.left + b.width / 2 - a.left - a.width / 2;
      const dy = b.top + b.height / 2 - a.top - a.height / 2;
      el.classList.remove('co-hint');
      el.style.zIndex = '5';
      sound.play('whoosh');
      el.animate([
        { transform: 'none' },
        { transform: `translate(${dx * .45}px, ${dy * .5 - a.height * .6}px) rotate(-14deg) scale(1.1)` },
        { transform: `translate(${dx}px, ${dy}px) scale(.32)` },
      ], { duration: dur(570), easing: 'ease-in-out', fill: 'forwards' });
      await wait(570);
    }

    function visit(p: Place) {
      scene('visit', p);
      root.dataset.place = p;
      const bar = ribbon(true);
      const back = button(root, 'co-back', 'Retour au village', arrow, map);
      const mascot = h('div', 'co-host', svg(host[p]));
      if (p === 'ruche') mascot.append(h('span', 'co-bee', svg(bee)));
      if (p !== 'verger') root.append(mascot);
      const row = h('div', 'co-row');
      root.append(row);
      const local = () => missing().filter(f => source(f) === p);
      const choices = new Map<Food, HTMLElement>();
      const ask = () => {
        const todo = local();
        if (!todo.length) {
          guide(`Ici, c'est ${VILLAGE[p].name}. Reviens au village pour trouver ${nameOf(missing()[0])}.`, back, 1800);
          return;
        }
        const text = level === 5 ? 'Tu te souviens de la liste ?' : `Trouve ${spokenList(recipe, todo)} !`;
        root.querySelectorAll('.co-hint').forEach(el => el.classList.remove('co-hint'));
        guide(text, choices.get(todo[0])!, mistakes >= 2 ? 0 : 5500);
      };
      for (const f of display(p, missing(), level, rng)) {
        const parent = p === 'verger' ? h('div', 'co-tree', fruitTree) : row;
        if (parent !== row) row.append(parent);
        const b = button(parent, 'co-food', nameOf(f), FOOD[f], async () => {
          const index = list.findIndex((v, i) => v === f && !found.has(i));
          if (index < 0) {
            b.animate([{ transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: dur(370) });
            const wanted = local()[0];
            if (wanted) {
              mistakes++;
              ctx.error(nameOf(wanted));
              if (mistakes >= 2) choices.get(wanted)!.classList.add('co-hint');
            }
            void voice.say(`C'est ${nameOf(f)} ! ${wanted ? `Cherche ${nameOf(wanted)}.` : 'Retourne au village.'}`);
            return;
          }
          busy = true;
          clearTimeout(hint);
          clearTimeout(cover);
          bar.classList.remove('co-covered');
          if (p === 'poulailler' || p === 'ferme') sound.animal(p === 'ferme' ? 'vache' : 'poule');
          else sound.play('pop');
          mascot.classList.add('co-pick');
          b.classList.add('co-lift');
          b.classList.remove('co-hint');
          if (p === 'potager') b.append(h('i', 'co-dirt'));
          if (p === 'ruche') mascot.append(h('i', 'co-drip'));
          await wait(420);
          if (ctx.over) return;
          await fly(b, bar.children[index + 1]);
          if (ctx.over) return;
          found.add(index);
          if (!mistakes) ctx.success(nameOf(f));
          mistakes = 0;
          bar.children[index + 1].classList.add('co-found');
          b.style.visibility = 'hidden';
          sound.play('sparkle');
          // La prochaine cible est déjà visible : accepter le doigt dès que
          // l'aliment est rangé. Laisser le temps de voir la coche avant de partir.
          if (!local().length || local().includes(f)) {
            void voice.say(nameOf(f));
            await wait(930);
          }
          if (ctx.over) return;
          if (!missing().length) return cook();
          if (!local().length) return map();
          if (local().includes(f)) {
            b.getAnimations().forEach(a => a.cancel());
            b.classList.remove('co-lift');
            b.style.visibility = '';
            b.style.zIndex = '';
          }
          mascot.classList.remove('co-pick');
          mascot.querySelector('.co-drip')?.remove();
          busy = false;
          ask();
        });
        b.dataset.food = f;
        choices.set(f, b);
      }
      if (p === 'poulailler' || p === 'ruche') {
        // Toucher aussi bien la poule que l'œuf, la ruche que le pot.
        const only = row.firstElementChild as HTMLButtonElement;
        onTap(mascot, () => only.click());
      }
      ask();
    }

    function cook() {
      scene('cook', 'kitchen');
      root.append(papa.el, kid.el);
      const pot = h('div', 'co-bowl', svg(bowl));
      const row = h('div', 'co-row');
      root.append(pot, row);
      const ingredients = level >= 4 ? list : recipe.foods;
      ctx.setStars(ingredients.length);
      let count = 0;
      for (const f of ingredients) {
        const el = button(row, 'co-food', nameOf(f), FOOD[f], async () => {
          busy = true;
          clearTimeout(hint);
          await fly(el, pot);
          if (ctx.over) return;
          el.disabled = true;
          el.style.visibility = 'hidden';
          count++;
          ctx.roundWon();
          const piece = h('span', 'co-piece', svg(FOOD[f]));
          piece.style.left = `${12 + ((count - 1) % 3) * 22}%`;
          piece.style.top = `${21 - Math.floor((count - 1) / 3) * 14}%`;
          pot.prepend(piece);
          sound.play('bubble');
          pot.animate([{ transform: 'scale(1.12,.87)' }, { transform: 'none' }], { duration: dur(310) });
          if (count === ingredients.length) return serve();
          busy = false;
          guide(`${nameOf(f)} ! Encore !`, row.querySelector('button:enabled')!);
        });
      }
      const ready = list.length < recipe.foods.length ? "J'ai préparé le reste." : 'Le panier est plein !';
      guide(`${ready} Touche les ingrédients pour préparer ${recipe.dish} avec Papa.`,
        row.firstElementChild as HTMLElement);
    }

    async function serve() {
      ctx.setStars(0);
      root.dataset.phase = 'serve';
      root.querySelector('.co-row')?.remove();
      const pot = root.querySelector<HTMLElement>('.co-bowl')!;
      pot.animate([{ transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-12deg)' }], { duration: dur(420), iterations: 3 });
      await wait(1260);
      if (ctx.over) return;
      pot.remove();
      sound.play('sparkle');
      const plate = button(root, 'co-platter', `Goûter ${recipe.dish}`, dish(recipe), finish);
      busy = false;
      guide(`Et voilà ${recipe.dish} ! Touche le plat pour goûter !`, plate);
    }

    async function finish() {
      busy = true;
      clearTimeout(hint);
      const plate = root.querySelector('.co-platter')!;
      for (const dragon of [kid, papa]) {
        dragon.setMouth('open');
        sound.play('pop');
        plate.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1)' }], { duration: dur(380) });
        await wait(400);
        if (ctx.over) return;
        dragon.setMouth('grin');
      }
      plate.remove();
      root.classList.add('co-hug');
      papa.look(.7, .7);
      kid.look(-.8, -.5);
      papa.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-65deg)' }], { duration: 540, fill: 'forwards' });
      kid.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(65deg)' }], { duration: 540, fill: 'forwards' });
      root.append(h('div', 'co-heart', svg(path('M50 89 C-36 37 26 -15 50 26 C74 -15 136 37 50 89Z', 'road-car'))));
      sound.play('kiss');
      if (!album.done.includes(recipe.id)) album.done.push(recipe.id);
      album.last = recipe.id;
      ctx.store.write(album);
      const thanks = `Merci ${childName()} ! Heureusement que tu es là pour m'aider !`;
      ctx.setPrompt(thanks);
      await Promise.all([voice.say(thanks), wait(2800)]);
      if (!ctx.over) ctx.finish();
    }

    intro();
    return () => {
      clearTimeout(hint);
      clearTimeout(cover);
      papa.destroy();
      kid.destroy();
    };
  },
};
export default game;
