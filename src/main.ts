// Démarrage et navigation entre écrans : démarrage → accueil → (paiement) → jeu → accueil.
//
// Paramètres d'URL (tests et captures) :
//   ?test            temps ×20, la bonne réponse est exposée (data-answer), pas d'écran « Jouer »
//   &seed=42         hasard reproductible
//   &game=<id>       lance directement ce jeu
//   &coins=5         fixe le solde de la tirelire
//   &parent          ouvre la zone parent
//   &played=30       temps déjà joué dans la session, en minutes (avec ?test seulement)
//   &celebrate=<id>  joue ce numéro de fête seul (ou force celui de fin de partie avec &game)

import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './ui/theme.css';
import './ui/ui.css';
import './screens/screens.css';

import type { GameModule } from './core/types';
import { gameById } from './core/registry';
import { runGame } from './core/session';
import { dur, setTimeScale } from './core/time';
import { createRng } from './core/rng';
import { adjust, balance } from './core/wallet';
import { showSplash } from './screens/splash';
import { showHome } from './screens/home';
import { showPayment } from './screens/payment';
import { showParent } from './screens/parent';
import { showPause } from './screens/pause';
import { playCelebration } from './mascot/celebrations/index';
import * as voice from './core/voice';
import { setLevel } from './core/progress';
import { installLock } from './core/lock';
import { addPlay, graceOver, isExpired, playedMs, restartSession, sessionMinutes } from './core/playtime';
import { createSunBar } from './ui/sun-bar';
import { registerSW } from 'virtual:pwa-register';
import { readGameData, update, writeGameData } from './core/storage';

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

if (test && params.has('played')) {
  update((d) => {
    d.play = { ms: Number(params.get('played')) * 60_000, lastAt: Date.now() };
  });
}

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

// Temps de jeu : compté seulement quand le jeu est à l'écran (ni en veille, ni derrière une
// autre appli, ni dans la zone parent), et gardé si la page est quittée ou rechargée.
let counting = false;
/** Ferme la partie en cours, et le temps déjà joué quand elle a commencé. */
let running: { exit: () => void; startedAt: number } | null = null;
let lastTick = Date.now();
const sunBar = createSunBar();
/** Rappels dits à voix haute, en minutes restantes. */
const REMINDERS: [number, string][] = [
  [1, "Le dragon a très sommeil. C'est la dernière partie, et après, dodo !"],
  [5, 'Le dragon commence à être fatigué. On joue encore un petit peu !'],
];
let reminded = Infinity;

function flushPlay(): void {
  const now = Date.now();
  const spent = Math.min(now - lastTick, 10_000);
  lastTick = now;
  if (counting) addPlay(spent, now);
}

function showTime(): void {
  const limit = sessionMinutes();
  if (!counting || limit === 0) return sunBar.set(null);
  const left = limit - playedMs() / 60_000;
  sunBar.set(1 - left / limit, left <= 5);
  const due = REMINDERS.find(([m]) => left <= m && limit > m);
  if (!due) reminded = Infinity;
  else if (left > 0 && due[0] < reminded && !voice.isSpeaking()) {
    reminded = due[0];
    void voice.say(due[1]);
  }
}

function tick(): void {
  if (document.visibilityState !== 'visible') return;
  flushPlay();
  if (counting && onHome && isExpired()) return home();
  if (running && graceOver(running.startedAt)) return running.exit();
  showTime();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushPlay();
  else lastTick = Date.now();
});
addEventListener('pagehide', () => {
  if (document.visibilityState === 'visible') flushPlay();
});

function home(): void {
  if (applyUpdate) return applyUpdate();
  const wasPlaying = counting;
  closeHome?.();
  closeHome = null;
  running = null;
  onHome = true;
  app.textContent = '';
  counting = !isExpired();
  showTime();
  if (!counting) {
    // il vient de jouer : il couche le dragon ; sinon (appli rouverte) le dragon dort déjà
    showPause(app, wasPlaying, () => {
      restartSession();
      home();
    });
    return;
  }
  closeHome = showHome(app, {
    play: (g) => startGame(g),
    buy: (g) => {
      closeHome?.();
      onHome = false;
      showPayment(app, g, () => startGame(g), home);
    },
    parent: () => {
      onHome = false;
      flushPlay();
      counting = false;
      showTime();
      showParent(app, home);
    },
  });
}

function startGame(g: GameModule): void {
  // `?level=N` : force le niveau du jeu lancé (captures, tests).
  if (params.has('level') && g.skill) setLevel(g.skill.id, Number(params.get('level')));
  onHome = false;
  closeHome?.();
  closeHome = null;
  app.textContent = '';
  counting = true;
  showTime();
  const startedAt = playedMs();
  const exit = runGame(g, app, {
    onExit: home,
    onReplay: () => (isExpired() ? home() : startGame(g)),
    seed,
    test,
    celebrate: params.get('celebrate') ?? undefined,
  });
  running = { exit, startedAt };
}

// Empêcher le geste « retour » du téléphone de quitter l'application par accident.
history.pushState(null, '', location.href);
addEventListener('popstate', () => history.pushState(null, '', location.href));

function boot(): void {
  lastTick = Date.now();
  setInterval(tick, dur(5000));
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
