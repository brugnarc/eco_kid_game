// Verrou « enfant qui tape fort » : ce que la page peut faire elle-même.
// - remet le plein écran (et le paysage) au toucher suivant s'il a été quitté ;
// - empêche le zoom à deux doigts (pincer) et le zoom de Safari (gesturestart) ;
// - empêche le « tirer pour recharger » et le glisser-retour du navigateur.
// Ce que la page NE PEUT PAS bloquer : le geste d'accueil du système (glisser du bas,
// bouton Home). Pour ça : Accès guidé (iPhone/iPad) ou Épinglage d'écran (Android).

type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };

function reenterFullscreen(landscape: boolean): void {
  // Ne pas forcer le plein écran dans la zone parent (clavier virtuel, réglages).
  if (document.querySelector('.parent, dialog[open]')) return;
  const d = document.documentElement;
  if (document.fullscreenElement || !d.requestFullscreen) return;
  void d
    .requestFullscreen({ navigationUI: 'hide' })
    .then(() => {
      if (landscape) return (screen.orientation as LockableOrientation).lock?.('landscape');
    })
    .catch(() => undefined);
}

export function installLock({ landscape = true, fullscreen = true } = {}): void {
  // Plein écran perdu (geste retour, bord d'écran…) : on le reprend au prochain toucher.
  if (fullscreen) {
    addEventListener('pointerup', () => reenterFullscreen(landscape), { capture: true, passive: true });
  }

  // Pas de zoom à plusieurs doigts.
  addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) {
    addEventListener(t, (e) => e.preventDefault(), { passive: false });
  }
  // Note : `touch-action: manipulation` dans ui.css désactive déjà le double-tap-zoom iOS
  // sans avaler un `click` sur deux dans la zone parent.
}
