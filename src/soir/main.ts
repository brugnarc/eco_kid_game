import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import '../ui/theme.css';
import '../ui/ui.css';
import './soir.css';

import { dur, setTimeScale, wait } from '../core/time';
import * as sound from '../core/sound';
import * as voice from '../core/voice';
import { installLock } from '../core/lock';
import { browserBackend } from '../core/storage';
import { h, onTap } from '../ui/tap';
import { createParentCorner } from '../ui/parent-corner';
import {
  checkMarkSvg, moonSvg, mountEveningScene, stepIconSvg, nightSkySvg, speakerSvg, type EveningScene,
} from '../mascot/soir-scenes';
import { parentPanel } from './parent';
import {
  PLAY_STEP_INDEX, STEPS, completeCurrentStep, finishPlayTimer, formatCountdown,
  isTimerFinished, isTimerPaused, loadState, localDayKey, playDurationMs, progressFraction,
  resetEvening, saveState, startPlayTimer, timerRemainingMs,
} from './state';

// ?test saute l'accueil, &step=0..6 choisit une scène, &playSec=N fixe le chrono en secondes réelles.
const dev = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const params = new URLSearchParams(dev ? location.search : '');
const testMode = params.has('test');
if (testMode) {
  const scale = Number(params.get('speed'));
  setTimeScale(Number.isFinite(scale) && scale > 0 ? scale : 0.2);
  Object.assign(window, { __spoken: voice.spoken });
}

document.body.classList.add('is-soir');
installLock({ landscape: false, fullscreen: false });
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  const hadController = Boolean(sw.controller);
  let reloaded = false;
  sw.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  void sw
    .register('./soir-sw.js', { scope: './soir.html', updateViaCache: 'none' })
    .then((reg) => {
      const check = () => void reg.update().catch(() => undefined);
      check();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    })
    .catch(() => {
      // Stockage ou service worker indisponible : la routine fonctionne en ligne.
    });
}

const storage = browserBackend();
let state = loadState(storage);
const testSeconds = testMode ? Number(params.get('playSec')) : 0;
const playMs = () => testSeconds > 0 ? testSeconds * 1000 : playDurationMs(state);
const persist = () => saveState(storage, state);

if (testMode && params.has('step')) {
  const step = Number(params.get('step'));
  if (Number.isInteger(step) && step >= 0 && step <= STEPS.length) {
    state = { ...resetEvening(state), step };
    if (step === PLAY_STEP_INDEX) state = startPlayTimer(state, Date.now(), playMs());
    persist();
  }
}

const app = document.getElementById('app')!;
const screen = h('main', 'soir-screen');
const header = h('header', 'soir-top');
const parentWrap = h('div', 'soir-parent-wrap', '<span aria-hidden="true">⚙︎</span>');
const corner = createParentCorner(openParent);
corner.setAttribute('role', 'button');
corner.setAttribute('aria-label', 'Réglages parents, maintenir trois secondes');
corner.setAttribute('aria-haspopup', 'dialog');
corner.tabIndex = 0;
corner.addEventListener('keydown', e => {
  if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openParent();
  }
});
parentWrap.append(corner);
const progress = h('div', 'soir-progress-track');
progress.setAttribute('role', 'progressbar');
progress.setAttribute('aria-valuemin', '0');
progress.setAttribute('aria-valuemax', String(STEPS.length));
const fill = h('div', 'soir-progress-fill');
progress.append(fill, ...STEPS.slice(1).map(() => h('i')));
const bedtime = h('div', 'soir-bedtime');
const hour = h('span');
bedtime.append(hour, h('span', 'soir-bedtime-moon', moonSvg()));
const repeat = h('button', 'soir-speak');
header.append(parentWrap, progress, bedtime, repeat);

const stage = h('section', 'soir-stage');
const hero = h('button', 'soir-hero');
const action = h('div', 'soir-action');
const validate = h('button', 'soir-validate');
const goodnight = h('p', 'soir-goodnight', 'Bonne nuit Arthur !');
const timer = h('span', 'soir-timer');
const pie = h('span', 'soir-timer-pie');
const countdown = h('span', 'soir-timer-core');
timer.append(pie, countdown);
stage.append(hero, action);

const strip = h('ol', 'soir-steps');
strip.setAttribute('aria-label', 'Étapes du soir');
const steps = STEPS.map(step => {
  const item = h('li', 'soir-step');
  item.dataset.step = step.id;
  const box = h('div', 'soir-step-box');
  box.append(h('div', 'soir-step-icon', stepIconSvg(step.id)), h('div', 'soir-step-check', checkMarkSvg()));
  item.append(box, h('span', 'soir-step-label', step.label));
  strip.append(item);
  return item;
});
screen.append(header, stage, strip);
app.append(h('div', 'soir-sky', nightSkySvg()), screen);

let scene: EveningScene | null = null;
let started = false;
let suspended = false;
let busy = false;
let readyAt = 0;
let warned = false;
let ticker = 0;
let dayTimer = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const visible = () => started && !document.hidden && !suspended;
const playing = () => state.step === PLAY_STEP_INDEX;

// Une seule demande en vol. La page peut être masquée ou le chrono arrêté avant la réponse.
let lock: WakeLockSentinel | null = null;
let requesting = false;
const needsLock = () => visible() && playing() && !isTimerPaused(state) && !isTimerFinished(state);
async function syncWakeLock() {
  if (!navigator.wakeLock) return;
  if (!needsLock()) {
    const old = lock;
    lock = null;
    await old?.release().catch(() => undefined);
  } else if (!requesting && (!lock || lock.released)) {
    requesting = true;
    try {
      lock = await navigator.wakeLock.request('screen');
      if (!needsLock()) void syncWakeLock();
    } catch { /* L'économie de batterie peut refuser la demande. */ }
    finally { requesting = false; }
  }
}

function applyMute() {
  voice.setMuted(state.muted);
  sound.setMuted(state.muted);
  repeat.innerHTML = speakerSvg(state.muted);
  repeat.setAttribute('aria-label', state.muted ? 'Son coupé' : 'Répéter la consigne');
}
applyMute();

function prompt() {
  const step = STEPS[state.step];
  if (!step) return 'Bonne nuit Arthur ! Fais de beaux rêves !';
  if (!playing()) return step.prompt;
  if (state.timerDone) return "On range les jouets ! Touche le bouton vert pour l’histoire.";
  if (isTimerPaused(state)) return 'Le jeu est en pause.';
  const rest = timerRemainingMs(state);
  if (rest < 60_000) return "Encore un petit moment pour jouer !";
  const minutes = Math.ceil(rest / 60_000);
  const duration = minutes === 1 ? 'une minute' : voice.numberWord(minutes) + ' minutes';
  return `Tu as encore ${duration} pour jouer avec tes jouets !`;
}

function notes(sequence: number[], interval: number) {
  sequence.forEach((note, i) => sound.note(note, 0.65, 'sine', 0.075, i * interval));
}

function progressBar() {
  fill.style.transform = `scaleX(${progressFraction(state).toFixed(5)})`;
  progress.setAttribute('aria-valuenow', String(state.step));
}

function markSteps() {
  steps.forEach((node, i) => {
    node.classList.toggle('is-done', i < state.step);
    node.classList.toggle('is-active', i === state.step);
    node.setAttribute('aria-label', STEPS[i].label + (i < state.step ? ', terminé' : ''));
    if (i === state.step) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  });
  progressBar();
}

const parent = parentPanel(app, fn => {
  if (checkDay()) return;
  voice.stop();
  const before = state;
  state = fn(state, Date.now());
  if (before.muted !== state.muted) applyMute();
  if (before.timerDone || before.playMinutes !== state.playMinutes) warned = false;
  persist();
  const ended = playing() && state.timerDone && before.step === state.step && !before.timerDone;
  render();
  if (ended) chime();
  if (!parent.panel.open) void voice.say(prompt());
}, closeParent);

function closeParent() {
  parent.panel.close();
}

function openParent() {
  if (busy || !visible() || checkDay() || parent.panel.open) return;
  voice.stop();
  parent.update(state);
  parent.panel.showModal();
  parent.panel.scrollTop = 0;
}

function chime() {
  notes([0, 2, 4, 5], 0.18);
  scene?.react();
  void voice.say(prompt());
}

function tick() {
  clearTimeout(ticker);
  if (!visible() || !playing() || state.timerDone || busy || checkDay()) return;
  const remaining = timerRemainingMs(state);
  if (remaining <= 0) {
    state = finishPlayTimer(state);
    persist();
    render();
    chime();
    return;
  }
  const fraction = Math.min(1, remaining / (state.timerTotalMs ?? playDurationMs(state)));
  pie.style.setProperty('--p', fraction.toFixed(5));
  const paused = isTimerPaused(state);
  const soon = remaining <= 120_000 && fraction <= 0.25;
  timer.classList.toggle('is-soon', soon);
  timer.classList.toggle('is-paused', paused);
  const text = formatCountdown(remaining);
  countdown.textContent = text;
  validate.setAttribute('aria-label', (paused ? 'Jeu en pause, ' : 'Temps de jeu restant, ') + text);
  if (parent.panel.open) parent.updateTime(state, remaining);
  progressBar();
  if (paused) return;
  if (!soon) warned = false;
  if (soon && !warned && !parent.panel.open && (state.timerTotalMs ?? 0) >= 180_000) {
    warned = true;
    notes([2, 4], 0.18);
    void voice.say('Bientôt fini de jouer, Arthur !');
  }
  // Aligné sur la seconde affichée, sans dérive au retour de veille.
  ticker = window.setTimeout(tick, Math.min(dur(1000), remaining % 1000 || 1000));
}

function render() {
  clearTimeout(ticker);
  const step = STEPS[state.step];
  const id = step?.id ?? 'done';
  if (!scene || screen.dataset.step !== id) {
    if (screen.dataset.step !== id) warned = false;
    scene?.cleanup();
    scene = mountEveningScene(hero, id, reduced.matches);
    screen.dataset.step = id;
    document.body.classList.toggle('is-asleep', !step);
    hero.setAttribute('aria-label', step ? `Petit Dragon · ${step.label}. Répéter la consigne` : 'Petit Dragon dort');
  }
  hour.textContent = state.bedtime;
  progress.setAttribute('aria-label', `Étapes avant le coucher à ${state.bedtime}`);
  markSteps();
  const waiting = playing() && !state.timerDone;
  validate.dataset.ready = waiting ? '0' : '1';
  validate.classList.toggle('is-waiting', waiting);
  validate.classList.toggle('is-dodo', id === 'dodo');
  if (waiting) validate.replaceChildren(timer);
  else if (step) {
    validate.innerHTML = id === 'dodo' ? moonSvg() : checkMarkSvg();
    validate.setAttribute('aria-label', id === 'dodo' ? 'Bonne nuit !' : 'Valider ' + step.label);
  }
  const control = step ? validate : goodnight;
  if (action.firstChild !== control) action.replaceChildren(control);
  if (parent.panel.open) parent.update(state);
  void syncWakeLock();
  if (waiting) tick();
}

function react() {
  if (busy || !visible() || checkDay()) return;
  scene?.react();
  const step = STEPS[state.step];
  if (!step) {
    notes([-3, -1], 0.3);
    return;
  }
  sound.play(
    step.id === 'dents' || step.id === 'visage'
      ? 'bubble'
      : step.id === 'creme'
        ? 'sparkle'
        : step.id === 'histoire'
          ? 'flip'
          : step.id === 'dodo'
            ? 'kiss'
            : 'tap',
  );
  if (playing() && !state.timerDone && !reduced.matches) {
    timer.animate([{ transform: 'scale(1)' }, { transform: 'scale(.91)' }, { transform: 'scale(1)' }],
      { duration: dur(440), easing: 'ease-out' });
  }
  void voice.say(prompt());
}

function burst() {
  if (reduced.matches) return;
  for (let i = 0; i < 8; i++) {
    const star = h('span', 'soir-spark', '✦');
    star.setAttribute('aria-hidden', 'true');
    validate.append(star);
    const start = `rotate(${i * 45}deg)`;
    const a = star.animate([
      { transform: start + ' translateY(-100%) scale(.3)', opacity: 1 },
      { transform: start + ' translateY(-290%) scale(1.2)', opacity: 0 },
    ], { duration: dur(900), easing: 'ease-out' });
    a.onfinish = a.oncancel = () => star.remove();
  }
}

async function validateStep() {
  if (busy || performance.now() < readyAt || !visible() || checkDay()) return;
  const step = STEPS[state.step];
  if (!step) return;
  // Seule la coche déjà visible valide Jouer, même au moment où le chrono arrive à zéro.
  if (playing() && !state.timerDone) {
    react();
    return;
  }
  busy = true;
  validate.classList.add('is-busy');
  burst();
  scene?.react();
  const last = step.id === 'dodo';
  if (last) notes([4, 2, 0, 2, 0], 0.34);
  else notes([0, 2, 4], 0.12);
  void voice.say(step.praise);

  // Sauvegarder dès le toucher, même si on ferme l'application pendant les étoiles.
  state = completeCurrentStep(state, Date.now(), playMs());
  const accepted = state;
  persist();
  markSteps();
  await wait(1250);
  if (state !== accepted || !busy || checkDay()) return;
  busy = false;
  validate.classList.remove('is-busy');
  if (!visible()) return;
  render();
  if (!last && !(playing() && state.timerDone)) voice.sayNext(prompt());
}

onTap(validate, () => void validateStep(), { cooldown: dur(550) });
onTap(hero, react, { cooldown: dur(900) });
onTap(repeat, () => {
  if (busy || checkDay()) return;
  scene?.react();
  void voice.say(prompt());
}, { cooldown: dur(800) });

function checkDay() {
  if (state.day === localDayKey()) return false;
  voice.stop();
  if (parent.panel.open) closeParent();
  busy = false;
  validate.classList.remove('is-busy');
  state = resetEvening(state);
  persist();
  if (visible()) render();
  return true;
}

function watchDay() {
  clearTimeout(dayTimer);
  if (!visible()) return;
  checkDay();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  dayTimer = window.setTimeout(watchDay, Math.min(dur(3_600_000), midnight.getTime() - Date.now() + 1));
}

function syncPage() {
  if (!visible()) {
    clearTimeout(dayTimer);
    clearTimeout(ticker);
    busy = false;
    validate.classList.remove('is-busy');
    voice.stop();
    scene?.cleanup();
    scene = null;
    void syncWakeLock();
    return;
  }
  if (!checkDay()) render();
  watchDay();
}

function start() {
  started = true;
  syncPage();
  document.addEventListener('visibilitychange', syncPage);
  window.addEventListener('pagehide', () => { suspended = true; syncPage(); });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { suspended = false; syncPage(); }
  });
  reduced.addEventListener('change', () => {
    scene?.cleanup();
    scene = null;
    if (visible() && !busy) render();
  });
}

if (testMode) {
  start();
  if (params.has('parent')) openParent();
} else {
  // Aucune voix ni demande de maintien d'écran avant le premier geste.
  screen.hidden = true;
  const splash = h('div', 'soir-splash');
  const go = h('button', 'soir-splash-go', moonSvg());
  go.setAttribute('aria-label', 'Commencer la routine du soir');
  const portrait = h('button', 'soir-portrait');
  portrait.setAttribute('aria-label', 'Commencer avec Petit Dragon');
  const welcome = mountEveningScene(portrait, 'pyjama', reduced.matches);
  splash.append(h('h1', 'soir-splash-title', 'Le soir d’Arthur'), portrait, go);
  app.append(splash);
  const enter = () => {
    if (started) return;
    readyAt = performance.now() + dur(600);
    sound.unlock();
    voice.unlock();
    welcome.cleanup();
    splash.remove();
    screen.hidden = false;
    const expired = playing() && !state.timerDone && isTimerFinished(state);
    start();
    if (!expired || !state.timerDone) {
      notes([0, 2], 0.2);
      void voice.say(prompt());
    }
  };
  onTap(go, enter);
  onTap(portrait, enter);
}
