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
  /**
   * Cible posée dans une liste qui défile (étagères de l'accueil) : on réagit au lever du
   * doigt, et seulement s'il n'a presque pas bougé. Un doigt qui fait défiler ne lance rien.
   */
  inScroll?: boolean;
}

/** Déplacement (px CSS) au-delà duquel un appui n'est plus un toucher, même sans défilement
 *  (doigt qui balaie en travers). Large exprès : un enfant appuie en glissant. */
const SCROLL_SLOP = 60;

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
  const valid = (ev: PointerEvent) =>
    ev.isPrimary &&
    !(ev.pointerType === 'mouse' && ev.button !== 0) &&
    !(ev.pointerType === 'touch' && (ev.width > PALM || ev.height > PALM));
  const click = (e: Event) => {
    if ((e as MouseEvent).detail === 0) fire(e);
  };
  el.addEventListener('click', click);

  if (opts.inScroll) {
    // pas de preventDefault au posé : le navigateur doit pouvoir faire défiler
    // Critère : la liste a-t-elle VRAIMENT défilé ? Un doigt d'enfant qui appuie fort glisse
    // un peu sans faire défiler : ça doit quand même lancer le jeu (retour de Rudy, 2 déc.).
    const scroller = () => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p.scrollHeight > p.clientHeight + 1 && getComputedStyle(p).overflowY !== 'visible') return p;
      }
      return null;
    };
    let start: { id: number; x: number; y: number; top: number } | null = null;
    const down = (e: Event) => {
      const ev = e as PointerEvent;
      start = valid(ev) ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, top: scroller()?.scrollTop ?? 0 } : null;
    };
    const move = (e: Event) => {
      const ev = e as PointerEvent;
      if (start && ev.pointerId === start.id && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > SCROLL_SLOP) start = null;
    };
    const up = (e: Event) => {
      const ev = e as PointerEvent;
      const scrolled = start ? Math.abs((scroller()?.scrollTop ?? 0) - start.top) > 3 : true;
      if (start && ev.pointerId === start.id && !scrolled) fire(ev);
      start = null;
    };
    const cancel = () => (start = null); // le navigateur a pris la main pour défiler
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('click', click);
    };
  }

  const down = (e: Event) => {
    const ev = e as PointerEvent;
    if (!valid(ev)) return;
    ev.preventDefault();
    fire(ev);
  };
  el.addEventListener('pointerdown', down);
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
