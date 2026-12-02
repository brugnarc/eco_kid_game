// Démarrage et navigation entre écrans : démarrage → accueil → (paiement) → jeu → accueil.
//
// Paramètres d'URL (tests et captures) :
//   ?test            temps ×20, la bonne réponse est exposée (data-answer), pas d'écran « Jouer »
//   &seed=42         hasard reproductible
//   &game=<id>       lance directement ce jeu
//   &coins=5         fixe le solde de la tirelire
//   &parent          ouvre la zone parent
//   &celebrate=<id>  joue ce numéro de fête seul (ou force celui de fin de partie avec &game)

import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './ui/theme.css';
import './ui/ui.css';
import './screens/screens.css';

import type { GameModule } from './core/types';
import { gameById } from './core/registry';
import { runGame } from './core/session';
import { setTimeScale } from './core/time';
import { createRng } from './core/rng';
import { adjust, balance } from './core/wallet';
import { showSplash } from './screens/splash';
import { showHome } from './screens/home';
import { showPayment } from './screens/payment';
import { showParent } from './screens/parent';
import { playCelebration } from './mascot/celebrations/index';
import * as voice from './core/voice';
import { setLevel } from './core/progress';
import { installLock } from './core/lock';
import { registerSW } from 'virtual:pwa-register';
import { readGameData, writeGameData } from './core/storage';

installLock();

const app = document.getElementById('app')!;
const params = new URLSearchParams(location.search);
const test = params.has('test');
const seed = params.has('seed') ? Number(params.get('seed')) : undefined;
if (test) {
  setTimeScale(Number(params.get('speed') ?? 0.2));
  document.documentElement.classList.add('is-test');
}
if (params.has('coins')) adjust(Number(params.get('coins')) - balance());

// Cadeaux ponctuels de la part des parents, donnés une seule fois par appareil.
// 2026-12-02 : 30 pièces pour les parties jouées pendant que l'ancienne version (limite
// du jour) ne comptait plus rien.
const GIFTS: { id: string; coins: number }[] = [{ id: '2026-12-02-parties-perdues', coins: 30 }];
if (!test) {
  const given = readGameData<string[]>('_cadeaux', []);
  const fresh = GIFTS.filter((g) => !given.includes(g.id));
  if (fresh.length) {
    adjust(fresh.reduce((s, g) => s + g.coins, 0));
    writeGameData('_cadeaux', [...given, ...fresh.map((g) => g.id)]);
  }
}

// Les tests de fumée lisent ce qui a été dit.
(window as unknown as { __spoken: string[] }).__spoken = voice.spoken;

let closeHome: (() => void) | null = null;

// Mises à jour du site : la nouvelle version se télécharge en fond et s'applique à l'accueil
// (jamais en pleine partie). Sans ça, le téléphone gardait l'ancienne version en cache.
let applyUpdate: (() => void) | null = null;
let onHome = false;
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    applyUpdate = () => void updateSW(true);
    if (onHome) applyUpdate();
  },
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    setInterval(() => void reg.update(), 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reg.update();
    });
  },
});

function home(): void {
  if (applyUpdate) return applyUpdate();
  onHome = true;
  app.textContent = '';
  closeHome = showHome(app, {
    play: (g) => startGame(g),
    buy: (g) => {
      closeHome?.();
      onHome = false;
      showPayment(app, g, () => startGame(g), home);
    },
    parent: () => showParent(app, home),
  });
}

function startGame(g: GameModule): void {
  // `?level=N` : force le niveau du jeu lancé (captures, tests).
  if (params.has('level') && g.skill) setLevel(g.skill.id, Number(params.get('level')));
  onHome = false;
  closeHome?.();
  closeHome = null;
  app.textContent = '';
  runGame(g, app, {
    onExit: home,
    onReplay: () => startGame(g),
    seed,
    test,
    celebrate: params.get('celebrate') ?? undefined,
  });
}

// Empêcher le geste « retour » du téléphone de quitter l'application par accident.
history.pushState(null, '', location.href);
addEventListener('popstate', () => history.pushState(null, '', location.href));

function boot(): void {
  const direct = params.get('game');
  const g = direct ? gameById(direct) : undefined;
  if (g) startGame(g);
  else if (params.has('celebrate')) {
    app.textContent = '';
    const loop = () => void playCelebration(createRng(seed), params.get('celebrate')!).then(() => params.has('loop') && loop());
    loop();
  } else {
    home();
    if (params.has('parent')) showParent(app, home);
  }
}

if (test) boot();
else showSplash(app, boot);
