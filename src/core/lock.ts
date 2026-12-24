// Verrou « enfant qui tape fort » : ce que la page peut faire elle-même sans piéger l'utilisateur.
// - empêche le zoom à deux doigts (pincer) et le zoom de Safari (gesturestart) ;
// - ne force pas le plein écran navigateur (pour pouvoir quitter ou naviguer librement).
// Pour un vrai verrouillage système sur tablette : Accès guidé (iPhone/iPad) ou Épinglage d'écran (Android).

export function installLock(): void {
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
