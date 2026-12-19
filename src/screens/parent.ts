// La zone parent (appui de 3 s dans le coin de l'accueil + code) : tirelire,
// code parental, temps de jeu, gain et prix par jeu, jeux masqués, progrès, remise à zéro.

import { GAMES } from '../core/registry';
import type { GameBase } from '../core/types';
import { maxLevel } from '../core/types';
import { adjust, balance, earnedToday, gameSettings, priceOf, rewardOf, setGameSettings } from '../core/wallet';
import { skillState, setLevel } from '../core/progress';
import { clearGameData, resetAll } from '../core/storage';
import { childName, setChildName } from '../core/child';
import { parentCode, playedMs, restartSession, sessionMinutes, setParentCode, setSessionMinutes } from '../core/playtime';
import { h } from '../ui/tap';

function stepper(value: number, onChange: (v: number) => void, min = 0, max = 99, step = 1, show: (v: number) => string = String): HTMLElement {
  const wrap = h('span', 'stepper');
  const minus = h('button', 'step-btn', '−');
  minus.type = 'button';
  const out = h('output', 'step-val', show(value));
  const plus = h('button', 'step-btn', '+');
  plus.type = 'button';
  minus.setAttribute('aria-label', 'Moins');
  plus.setAttribute('aria-label', 'Plus');
  let v = value;
  const set = (n: number) => {
    v = Math.max(min, Math.min(max, n));
    out.textContent = show(v);
    onChange(v);
  };
  minus.addEventListener('click', () => set(v - step));
  plus.addEventListener('click', () => set(v + step));
  wrap.append(minus, out, plus);
  return wrap;
}

/** « Reconnaître les chiffres : niveau 2 sur 3 (3 bulles, 1 à 5). Réussit 1, 2, 3 ; hésite sur 4. » */
export function progressSentence(g: GameBase): string {
  if (!g.skill) return 'Pas de niveau suivi.';
  const s = skillState(g.skill.id);
  const max = maxLevel(g);
  const lvl = Math.min(max, s.level);
  const items = Object.entries(s.items);
  if (!items.length && s.level === 1 && s.streak === 0) return `${g.skill.label} : pas encore joué.`;
  let out = `${g.skill.label} : niveau ${lvl} sur ${max} (${g.skill.levels[lvl - 1]}).`;
  if (s.streak > 0) out += ` ${s.streak} réussite${s.streak > 1 ? 's' : ''} d'affilée.`;
  const byName = (a: [string, unknown], b: [string, unknown]) => a[0].localeCompare(b[0], 'fr', { numeric: true });
  const sure = items.filter(([, v]) => v.ok >= 2 && v.err === 0).sort(byName).map(([k]) => k);
  const unsure = items.filter(([, v]) => v.err > 0 && v.err * 2 >= v.ok).sort(byName).map(([k]) => k);
  if (sure.length) out += ` Réussit : ${sure.join(', ')}.`;
  if (unsure.length) out += ` Hésite sur : ${unsure.join(', ')}.`;
  return out;
}

export function showParent(host: HTMLElement, onClose: () => void): void {
  const el = h('div', 'screen parent');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Zone parent');
  const panel = h('div', 'parent-panel');
  el.append(panel);
  host.append(el);

  const leave = () => {
    document.removeEventListener('keydown', onKey);
    el.remove();
    onClose();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') leave();
  };
  document.addEventListener('keydown', onKey);

  const render = () => {
    panel.textContent = '';
    const head = h('header', 'parent-head', '<h1>Zone parent</h1>');
    const close = h('button', 'parent-close', 'Fermer');
    close.type = 'button';
    close.dataset.action = 'close';
    close.addEventListener('click', leave);
    head.append(close);
    panel.append(head);

    // --- Enfant & code parent ---
    const child = h('section', 'parent-sec');
    const nameRow = h('label', 'parent-row', "<span>Prénom de l'enfant</span>");
    const name = document.createElement('input');
    name.type = 'text';
    name.className = 'parent-name';
    name.maxLength = 14;
    name.autocomplete = 'off';
    name.value = childName();
    name.addEventListener('input', () => setChildName(name.value));
    name.addEventListener('change', () => {
      name.value = setChildName(name.value);
    });
    nameRow.append(name);

    const codeRow = h('label', 'parent-row', '<span>Code parent (4 chiffres)</span>');
    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.inputMode = 'numeric';
    codeInput.pattern = '[0-9]{4}';
    codeInput.className = 'parent-name parent-code';
    codeInput.maxLength = 4;
    codeInput.autocomplete = 'off';
    codeInput.value = parentCode();
    codeInput.addEventListener('input', () => {
      const clean = codeInput.value.replace(/\D/g, '').slice(0, 4);
      if (clean !== codeInput.value) codeInput.value = clean;
      if (clean.length === 4) setParentCode(clean);
    });
    codeInput.addEventListener('blur', () => {
      if (!setParentCode(codeInput.value)) codeInput.value = parentCode();
    });
    codeRow.append(codeInput);
    child.append(nameRow, codeRow);
    panel.append(child);

    // --- Temps de jeu ---
    const time = h('section', 'parent-sec', '<h2>Temps de jeu</h2>');
    const limit = h('div', 'parent-row', "<span>Durée d'une session</span>");
    limit.append(stepper(sessionMinutes(), setSessionMinutes, 0, 180, 5, (v) => (v === 0 ? 'sans limite' : `${v} min`)));
    const playedNum = h('b', 'num', String(Math.floor(playedMs() / 60000)));
    const playedRow = h('div', 'parent-row');
    const playedLabel = h('span');
    playedLabel.append(document.createTextNode('Déjà joué : '), playedNum, document.createTextNode(' min'));
    const resetTime = h('button', 'parent-btn', 'Remettre à 0');
    resetTime.type = 'button';
    resetTime.addEventListener('click', () => {
      restartSession();
      playedNum.textContent = '0';
    });
    playedRow.append(playedLabel, resetTime);
    time.append(limit, playedRow);
    panel.append(time);

    // --- Tirelire ---
    const wallet = h('section', 'parent-sec', '<h2>Tirelire</h2>');
    const balNum = h('b', 'num', String(balance()));
    const line1 = h('div', 'parent-row');
    const balLabel = h('span');
    balLabel.append(document.createTextNode('Solde : '), balNum, document.createTextNode(' pièces'));
    const adj = h('span', 'parent-btns');
    for (const n of [-1, 1, 5]) {
      const b = h('button', 'parent-btn', n > 0 ? `+${n}` : `${n}`);
      b.type = 'button';
      b.addEventListener('click', () => {
        balNum.textContent = String(adjust(n));
      });
      adj.append(b);
    }
    line1.append(balLabel, adj);
    const line2 = h('div', 'parent-row', `<span>Gagné aujourd'hui : <b class="num">${earnedToday()}</b> pièces</span>`);
    wallet.append(line1, line2);
    panel.append(wallet);

    // --- Jeux ---
    const games = h('section', 'parent-sec', '<h2>Jeux</h2>');
    const warn = h('p', 'parent-warn', 'Au moins un jeu « pour gagner » doit rester visible.');
    warn.hidden = true;
    const table = h('div', 'parent-games');
    for (const g of GAMES) {
      const row = h('div', 'parent-game');
      const kind = g.kind === 'earn' ? 'gagne' : 'coûte';
      row.append(h('span', 'pg-icon', g.icon), h('span', 'pg-title', g.title), h('span', 'pg-kind', kind));
      row.append(
        g.kind === 'earn'
          ? stepper(rewardOf(g.id, g.reward), (v) => setGameSettings(g.id, { reward: v }), 0, 10)
          : stepper(priceOf(g.id, g.price), (v) => setGameSettings(g.id, { price: v }), 0, 10),
      );
      const hid = h('label', 'pg-hide');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = `hide-${g.id}`;
      cb.checked = !!gameSettings(g.id).hidden;
      cb.addEventListener('change', () => {
        if (cb.checked && g.kind === 'earn') {
          const visibleEarn = GAMES.filter((x) => x.kind === 'earn' && x.id !== g.id && !gameSettings(x.id).hidden);
          if (!visibleEarn.length) {
            cb.checked = false;
            warn.hidden = false;
            return;
          }
        }
        warn.hidden = true;
        setGameSettings(g.id, { hidden: cb.checked });
      });
      hid.append(cb, document.createTextNode(' masqué'));
      row.append(hid);
      table.append(row);
    }
    games.append(warn, table);
    panel.append(games);

    // --- Progrès ---
    const prog = h('section', 'parent-sec', '<h2>Progrès</h2>');
    const seen = new Set<string>();
    for (const g of GAMES) {
      if (!g.skill || seen.has(g.skill.id)) continue;
      seen.add(g.skill.id);
      const p = h('p', 'parent-progress');
      const txt = h('span', 'parent-progress-text', progressSentence(g));
      p.append(h('span', 'pg-icon', g.icon), txt);
      const lv = stepper(
        Math.min(maxLevel(g), skillState(g.skill.id).level),
        (v) => {
          setLevel(g.skill!.id, v);
          txt.textContent = progressSentence(g);
        },
        1,
        maxLevel(g),
      );
      lv.classList.add('is-small');
      p.append(lv);
      prog.append(p);
    }
    panel.append(prog);

    // --- Remise à zéro ---
    const reset = h('section', 'parent-sec parent-danger', '<h2>Remise à zéro</h2>');
    let activeConfirm: { btn: HTMLElement; box: HTMLElement } | null = null;
    /** Un bouton d'effacement, avec sa question de confirmation. */
    const eraser = (label: string, question: string, act: () => void) => {
      const ask = h('button', 'parent-btn', label);
      ask.type = 'button';
      ask.addEventListener('click', () => {
        if (activeConfirm) {
          activeConfirm.box.remove();
          activeConfirm.btn.hidden = false;
        }
        ask.hidden = true;
        const confirm = h('span', 'parent-btns', `<span>${question}</span>`);
        const yes = h('button', 'parent-btn is-danger', 'Oui, effacer');
        yes.type = 'button';
        const no = h('button', 'parent-btn', 'Non');
        no.type = 'button';
        yes.addEventListener('click', () => {
          act();
          render();
        });
        no.addEventListener('click', () => {
          confirm.remove();
          ask.hidden = false;
          activeConfirm = null;
        });
        confirm.append(yes, no);
        ask.after(confirm);
        activeConfirm = { btn: ask, box: confirm };
      });
      return ask;
    };
    reset.append(
      eraser('Tout effacer (pièces, réglages, progrès ; les dessins restent)', 'Vraiment tout effacer ?', () => resetAll()),
      eraser('Effacer les dessins et l’album d’autocollants', 'Effacer la galerie et l’album ?', () => clearGameData()),
    );
    panel.append(reset);
  };
  render();
}
