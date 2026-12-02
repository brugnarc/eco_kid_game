// Le temps du jeu. En test (`?test`), tout va 10 fois plus vite : les attentes, les
// animations, le comptage. Les jeux passent par wait() et dur() au lieu de setTimeout brut.

let scale = 1;

export function setTimeScale(s: number): void {
  scale = s;
}

/** Une durée en ms, mise à l'échelle du mode test. */
export function dur(ms: number): number {
  return ms * scale;
}

/** Attendre `ms` (à l'échelle). */
export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms * scale));
}

export function isFast(): boolean {
  return scale < 1;
}
