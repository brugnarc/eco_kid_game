// Le toucher d'un enfant de 2 ans : réagir dès que le doigt se pose (pas besoin d'un « clic »
// propre), un seul doigt à la fois, ignorer la paume et les doubles appuis trop rapides.
// Toutes les cibles du projet passent par onTap().

// Un deuxième doigt posé pendant le premier n'est pas « primaire » : il est ignoré.
if (typeof document !== 'undefined') {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** Largeur de contact au-delà de laquelle on pense à une paume (unités CSS). */
const PALM = 110;

export interface TapOptions {
  /** Délai mini entre deux appuis sur la même cible (ms). */
  cooldown?: number;
}

/**
 * Appelle `fn` quand on touche `el` (ou un de ses enfants). Rend une fonction pour se désabonner.
 * Clavier : Entrée / Espace marchent aussi (clic de detail 0).
 */
export function onTap(el: HTMLElement | SVGElement, fn: (ev: Event) => void, opts: TapOptions = {}): () => void {
  const cooldown = opts.cooldown ?? 250;
  let last = -Infinity;
  const fire = (ev: Event) => {
    const now = performance.now();
    if (now - last < cooldown) return;
    last = now;
    fn(ev);
  };
  const down = (e: Event) => {
    const ev = e as PointerEvent;
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    if (ev.pointerType === 'touch' && (ev.width > PALM || ev.height > PALM)) return;
    ev.preventDefault();
    fire(ev);
  };
  const click = (e: Event) => {
    if ((e as MouseEvent).detail === 0) fire(e);
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('click', click);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('click', click);
  };
}

/** Raccourci : crée un élément avec classes et contenu. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html) el.innerHTML = html;
  return el;
}
