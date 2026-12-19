// L'album d'autocollants, jeu pour s'amuser (1 pièce = une pochette de 3 autocollants).
// Arthur choisit une page de l'album (la ferme, l'espace, la mer) ; la pochette s'ouvre sur
// 3 autocollants tirés au hasard (ceux qui manquent d'abord). Il touche un autocollant (le
// premier est déjà choisi), puis l'endroit du décor où le poser : il s'y envole et se colle.
// Pas de glisser. Les pages remplies sont gardées : l'objectif long, c'est l'album complet.

import type { CustomGame, GameContext } from '../../core/types';
import { createChoices } from '../../ui/choices';
import { onTap, h } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { DECORS, addToPage, clampPlace, drawPouch, ownedOn, stickerPool, type Album, type DecorId, type Placed, type Sticker } from './stickers';
import './autocollants.css';

const ID = 'autocollants';

const PROPS: Record<DecorId, string> = {
  ferme: '<i class="aut-sun"></i><i class="aut-hill is-back"></i><i class="aut-hill"></i><i class="aut-fence"></i>',
  espace: '<i class="aut-planet"></i><i class="aut-ring"></i>',
  mer: '<i class="aut-ray"></i><i class="aut-sand"></i><span class="aut-prop is-weed1">🌿</span><span class="aut-prop is-weed2">🌿</span>',
};

function stickerEl(st: Sticker | undefined, p: Placed): HTMLElement {
  const el = h('span', 'aut-sticker', st?.emoji ?? '⭐');
  el.style.left = `${p.x}%`;
  el.style.top = `${p.y}%`;
  el.dataset.s = p.s;
  return el;
}

/** Une page de l'album : le décor et ses autocollants collés. */
function sceneEl(decor: DecorId, page: Placed[] | undefined, mini = false): HTMLElement {
  const el = h('div', `aut-scene is-${decor}${mini ? ' is-mini' : ''}`, PROPS[decor]);
  const pool = stickerPool(decor);
  for (const p of page ?? []) el.append(stickerEl(pool.find((s) => s.id === p.s), p));
  if (mini) {
    // l'avancement de la page : un point par autocollant différent
    const owned = ownedOn(page);
    const dots = h('div', 'aut-dots');
    for (const s of pool) dots.append(h('i', owned.has(s.id) ? 'is-on' : ''));
    el.append(dots);
  }
  return el;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const game: CustomGame = {
  type: 'custom',
  id: ID,
  title: "L'album d'autocollants",
  icon: '📒',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'aut-wrap');
    ctx.stage.append(wrap);
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));
    const cleanups: (() => void)[] = [];
    const album = ctx.store.read<Album>({});

    // ---- 1. quelle page ? ----
    const pickArea = h('div', 'aut-pick');
    wrap.append(pickArea);
    const board = createChoices(
      DECORS.map((d) => ({ id: d.id, name: d.name, visual: { render: (el: HTMLElement) => el.append(sceneEl(d.id, album[d.id], true)) } })),
      'card',
      (id) => {
        if (ctx.over) return;
        board.setEnabled(false);
        board.win(id);
        ctx.sound.play('pop');
        const d = DECORS.find((x) => x.id === id)!;
        void ctx.voice.say(`${cap(d.name)} !`);
        later(() => {
          board.destroy();
          pickArea.remove();
          play(d.id);
        }, 700);
      },
    );
    pickArea.append(board.el);
    cleanups.push(() => board.destroy());
    ctx.setPrompt('Quelle page de ton album ?');
    later(() => void ctx.voice.say('Quelle page de ton album ?'), 300);

    // ---- 2. la pochette et le collage ----
    const play = (decor: DecorId) => {
      wrap.dataset.decor = decor;
      const pool = stickerPool(decor);
      let page = album[decor] ?? [];
      const pouch = drawPouch(pool, ownedOn(page), ctx.rng);
      const scene = sceneEl(decor, page);
      scene.classList.add('is-big');
      const panel = h('div', 'aut-pouch');
      panel.append(h('div', 'aut-flap'));
      wrap.append(scene, panel);

      let selected = 0;
      let placed = 0;
      let touched = false;
      const slots = pouch.map((st, i) => {
        const b = h('button', 'aut-slot', `<span class="aut-slot-face">${st.emoji}</span>`);
        b.type = 'button';
        b.dataset.s = st.id;
        b.style.setProperty('--i', String(i));
        b.setAttribute('aria-label', st.name);
        panel.append(b);
        onTap(b, () => {
          if (ctx.over || b.classList.contains('is-used')) return;
          touched = true;
          select(i);
          ctx.sound.play('tap');
          void ctx.voice.say(cap(st.name));
        });
        return b;
      });
      const select = (i: number) => {
        selected = i;
        slots.forEach((s, k) => s.classList.toggle('is-on', k === i));
      };
      select(0);
      ctx.setPrompt('Touche le décor pour coller un autocollant !');
      ctx.sound.play('whoosh');
      later(() => {
        if (ctx.over) return;
        if (!touched && placed === 0 && !slots[0].classList.contains('is-used')) select(0);
        if (placed < pouch.length) void ctx.voice.say('Trois autocollants ! Touche le décor pour les coller !');
      }, 900);

      onTap(scene, (ev) => {
        if (ctx.over || placed >= pouch.length || !slots[selected] || slots[selected].classList.contains('is-used')) return;
        const st = pouch[selected];
        const slot = slots[selected];
        const r = scene.getBoundingClientRect();
        const p = ev as PointerEvent;
        const hasPoint = typeof p.clientX === 'number' && (p.clientX || p.clientY);
        const [x, y] = clampPlace(hasPoint ? ((p.clientX - r.left) / r.width) * 100 : 30 + placed * 20, hasPoint ? ((p.clientY - r.top) / r.height) * 100 : 50);
        const spot: Placed = { s: st.id, x, y };
        const el = stickerEl(st, spot);
        scene.append(el);
        // il s'envole de la pochette jusqu'au doigt
        const from = slot.getBoundingClientRect();
        const to = el.getBoundingClientRect();
        const dx = from.left + from.width / 2 - (to.left + to.width / 2);
        const dy = from.top + from.height / 2 - (to.top + to.height / 2);
        el.animate(
          [
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8)` },
            { transform: 'translate(-50%, -50%) scale(1.35) rotate(-8deg)', offset: 0.75 },
            { transform: 'translate(-50%, -50%) scale(1)' },
          ],
          { duration: dur(600), easing: 'ease-out' },
        );
        slot.classList.add('is-used');
        slot.classList.remove('is-on');
        placed++;
        wrap.dataset.placed = String(placed);
        page = addToPage(page, spot);
        album[decor] = page;
        ctx.store.write(album);
        ctx.sound.play('pop');
        void ctx.voice.say(`${cap(st.name)} !`).then(() => {
          if (!ctx.over && st.sound && placed < pouch.length) ctx.sound.animal(st.sound);
        });
        const next = slots.findIndex((s) => !s.classList.contains('is-used'));
        if (next >= 0) select(next);
        else void end();
      });

      // ---- 3. la pochette est vide ----
      const end = async () => {
        await wait(900);
        if (ctx.over) return;
        scene.classList.add('is-done');
        panel.classList.add('is-empty');
        ctx.sound.play('sparkle');
        void ctx.dragon.happy();
        const n = ownedOn(page).size;
        await ctx.voice.say(n >= pool.length ? 'Bravo ! La page est toute remplie !' : 'Bravo ! Ton album est de plus en plus beau !');
        await wait(900);
        if (!ctx.over) ctx.finish();
      };
    };

    return () => {
      timers.forEach(clearTimeout);
      cleanups.forEach((f) => f());
    };
  },
};

export default game;
