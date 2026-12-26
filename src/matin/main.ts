import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import '../ui/theme.css';
import '../ui/ui.css';
import './matin.css';

import { dur, setTimeScale, wait } from '../core/time';
import * as sound from '../core/sound';
import * as voice from '../core/voice';
import { installLock } from '../core/lock';
import { browserBackend } from '../core/storage';
import { h, onTap } from '../ui/tap';
import { createParentCorner } from '../ui/parent-corner';
import {
  checkMarkSvg, morningSkySvg, morningStepIconSvg, mountMorningScene, speakerSvg, sunSvg, type MorningScene,
} from '../mascot/matin-scenes';
import { parentPanel } from './parent';
import {
  MORNING_STEPS, completeCurrentStep, loadState, localDayKey, progressFraction, resetMorning, saveState,
} from './state';

// ?test saute l'accueil, &step=0..5 choisit une scène, &parent ouvre les réglages parents.
const dev = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const params = new URLSearchParams(dev ? location.search : '');
const testMode = params.has('test');
if (testMode) {
  const scale = Number(params.get('speed'));
  setTimeScale(Number.isFinite(scale) && scale > 0 ? scale : 0.2);
  Object.assign(window, { __spoken: voice.spoken });
}

document.body.classList.add('is-matin');
installLock();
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
    .register('./matin-sw.js', { scope: './matin.html', updateViaCache: 'none' })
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
const persist = () => saveState(storage, state);

if (testMode && params.has('step')) {
  const step = Number(params.get('step'));
  if (Number.isInteger(step) && step >= 0 && step <= MORNING_STEPS.length) {
    state = { ...resetMorning(state), step };
    persist();
  }
}

const app = document.getElementById('app')!;
const screen = h('main', 'matin-screen');
const header = h('header', 'matin-top');
const parentWrap = h('div', 'matin-parent-wrap', '<span aria-hidden="true">⚙︎</span>');
const corner = createParentCorner(openParent);
corner.setAttribute('role', 'button');
corner.setAttribute('aria-label', 'Réglages parents, maintenir trois secondes');
corner.setAttribute('aria-haspopup', 'dialog');
corner.tabIndex = 0;
corner.addEventListener('keydown', (e) => {
  if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openParent();
  }
});
parentWrap.append(corner);

const progress = h('div', 'matin-progress-track');
progress.setAttribute('role', 'progressbar');
progress.setAttribute('aria-label', 'Étapes du matin');
progress.setAttribute('aria-valuemin', '0');
progress.setAttribute('aria-valuemax', String(MORNING_STEPS.length));
const fill = h('div', 'matin-progress-fill');
progress.append(fill, ...MORNING_STEPS.slice(1).map(() => h('i')));

const sunBadge = h('div', 'matin-sun-badge', sunSvg());
sunBadge.setAttribute('aria-hidden', 'true');
const repeat = h('button', 'matin-speak');
header.append(parentWrap, progress, sunBadge, repeat);

const stage = h('section', 'matin-stage');
const hero = h('button', 'matin-hero');
const action = h('div', 'matin-action');
const validate = h('button', 'matin-validate');
const doneMsg = h('p', 'matin-done-msg', 'Bonne journée Arthur !');
stage.append(hero, action);

const strip = h('ol', 'matin-steps');
strip.setAttribute('aria-label', 'Étapes du matin');
const steps = MORNING_STEPS.map((step) => {
  const item = h('li', 'matin-step');
  item.dataset.step = step.id;
  const box = h('div', 'matin-step-box');
  box.append(h('div', 'matin-step-icon', morningStepIconSvg(step.id)), h('div', 'matin-step-check', checkMarkSvg()));
  item.append(box, h('span', 'matin-step-label', step.label));
  strip.append(item);
  return item;
});
screen.append(header, stage, strip);
app.append(h('div', 'matin-sky', morningSkySvg()), screen);

let scene: MorningScene | null = null;
let started = false;
let suspended = false;
let busy = false;
let readyAt = 0;
let dayTimer = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const visible = () => started && !document.hidden && !suspended;

function applyMute() {
  voice.setMuted(state.muted);
  sound.setMuted(state.muted);
  repeat.innerHTML = speakerSvg(state.muted);
  repeat.setAttribute('aria-label', state.muted ? 'Son coupé' : 'Répéter la consigne');
}
applyMute();

function prompt() {
  const step = MORNING_STEPS[state.step];
  if (!step) return 'Bravo Arthur ! Tu es prêt pour une super journée !';
  return step.prompt;
}

function notes(sequence: number[], interval: number) {
  sequence.forEach((note, i) => sound.note(note, 0.55, 'sine', 0.08, i * interval));
}

function progressBar() {
  fill.style.transform = `scaleX(${progressFraction(state).toFixed(5)})`;
  progress.setAttribute('aria-valuenow', String(state.step));
}

function markSteps() {
  steps.forEach((node, i) => {
    node.classList.toggle('is-done', i < state.step);
    node.classList.toggle('is-active', i === state.step);
    node.setAttribute('aria-label', MORNING_STEPS[i].label + (i < state.step ? ', terminé' : ''));
    if (i === state.step) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  });
  progressBar();
}

const parent = parentPanel(
  app,
  (fn) => {
    if (checkDay()) return;
    voice.stop();
    const before = state;
    state = fn(state, Date.now());
    if (before.muted !== state.muted) applyMute();
    persist();
    render();
    if (!parent.panel.open) void voice.say(prompt());
  },
  closeParent,
);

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

function render() {
  const step = MORNING_STEPS[state.step];
  const id = step?.id ?? 'done';
  if (!scene || screen.dataset.step !== id) {
    scene?.cleanup();
    scene = mountMorningScene(hero, id, reduced.matches);
    screen.dataset.step = id;
    hero.setAttribute('aria-label', step ? `Petit Dragon · ${step.label}. Répéter la consigne` : 'Petit Dragon prêt pour la journée');
  }
  markSteps();
  if (step) {
    validate.innerHTML = checkMarkSvg();
    validate.setAttribute('aria-label', 'Valider ' + step.label);
  }
  const control = step ? validate : doneMsg;
  if (action.firstChild !== control) action.replaceChildren(control);
  if (parent.panel.open) parent.update(state);
}

function react() {
  if (busy || !visible() || checkDay()) return;
  scene?.react();
  const step = MORNING_STEPS[state.step];
  if (!step) {
    notes([0, 2, 4, 7], 0.14);
    void voice.say(prompt());
    return;
  }
  sound.play(
    step.id === 'debarbouiller' || step.id === 'nez'
      ? 'bubble'
      : step.id === 'vitamine'
        ? 'sparkle'
        : 'tap',
  );
  void voice.say(prompt());
}

function burst() {
  if (reduced.matches) return;
  for (let i = 0; i < 8; i++) {
    const star = h('span', 'matin-spark', '✦');
    star.setAttribute('aria-hidden', 'true');
    validate.append(star);
    const start = `rotate(${i * 45}deg)`;
    const a = star.animate(
      [
        { transform: start + ' translateY(-100%) scale(.3)', opacity: 1 },
        { transform: start + ' translateY(-290%) scale(1.2)', opacity: 0 },
      ],
      { duration: dur(900), easing: 'ease-out' },
    );
    a.onfinish = a.oncancel = () => star.remove();
  }
}

async function validateStep() {
  if (busy || performance.now() < readyAt || !visible() || checkDay()) return;
  const step = MORNING_STEPS[state.step];
  if (!step) return;
  busy = true;
  validate.classList.add('is-busy');
  burst();
  scene?.react();
  const last = state.step === MORNING_STEPS.length - 1;
  if (last) notes([0, 2, 4, 5, 7], 0.14);
  else notes([0, 2, 4], 0.12);
  void voice.say(step.praise);

  // Sauvegarder dès le toucher, même si on ferme l'application pendant les étoiles.
  state = completeCurrentStep(state, Date.now());
  const accepted = state;
  persist();
  markSteps();
  await wait(1250);
  if (state !== accepted || !busy || checkDay()) return;
  busy = false;
  validate.classList.remove('is-busy');
  if (!visible()) return;
  render();
  if (!last) voice.sayNext(prompt());
}

onTap(validate, () => void validateStep(), { cooldown: dur(550) });
onTap(hero, react, { cooldown: dur(900) });
onTap(
  repeat,
  () => {
    if (busy || checkDay()) return;
    scene?.react();
    void voice.say(prompt());
  },
  { cooldown: dur(800) },
);

function checkDay() {
  if (state.day === localDayKey()) return false;
  voice.stop();
  if (parent.panel.open) closeParent();
  busy = false;
  validate.classList.remove('is-busy');
  state = resetMorning(state);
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
    busy = false;
    validate.classList.remove('is-busy');
    voice.stop();
    scene?.cleanup();
    scene = null;
    return;
  }
  if (!checkDay()) render();
  watchDay();
}

function start() {
  started = true;
  syncPage();
  document.addEventListener('visibilitychange', syncPage);
  window.addEventListener('pagehide', () => {
    suspended = true;
    syncPage();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      suspended = false;
      syncPage();
    }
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
  // Aucune voix avant le premier geste.
  screen.hidden = true;
  const splash = h('div', 'matin-splash');
  const go = h('button', 'matin-splash-go', sunSvg());
  go.setAttribute('aria-label', 'Commencer la routine du matin');
  const portrait = h('button', 'matin-portrait');
  portrait.setAttribute('aria-label', 'Commencer avec Petit Dragon');
  const welcome = mountMorningScene(portrait, 'habiller', reduced.matches);
  splash.append(h('h1', 'matin-splash-title', 'Le matin d’Arthur'), portrait, go);
  app.append(splash);
  const enter = () => {
    if (started) return;
    readyAt = performance.now() + dur(600);
    sound.unlock();
    voice.unlock();
    welcome.cleanup();
    splash.remove();
    screen.hidden = false;
    start();
    notes([0, 2, 4], 0.14);
    void voice.say(prompt());
  };
  onTap(go, enter);
  onTap(portrait, enter);
}
