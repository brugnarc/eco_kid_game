// Les sons d'interface, synthétisés en WebAudio comme dans les jeux d'origine (pas de fichiers),
// plus les cris d'animaux (fichiers public/sounds/animals/<id>.mp3).
// Aucun son négatif : même l'erreur est un petit « boïng » doux.

export type SoundName =
  | 'tap'
  | 'pop'
  | 'bubble'
  | 'coin'
  | 'bravo'
  | 'wobble'
  | 'flip'
  | 'whoosh'
  | 'jump'
  | 'kiss'
  | 'drum'
  | 'sparkle'
  | 'crowd';

let ac: AudioContext | null = null;
let muted = false;

function ctx(create = false): AudioContext | null {
  try {
    if (!ac) {
      if (!create) return null;
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === 'closed') return null;
    if (ac.state !== 'running') void ac.resume().catch(() => undefined);
    return ac;
  } catch {
    return null;
  }
}

/** Une note : fréquence, durée (s), forme, volume, glissando vers f2, délai (s). */
export function tone(f: number, d = 0.15, type: OscillatorType = 'sine', vol = 0.15, f2 = 0, delay = 0): void {
  if (muted) return;
  const a = ctx();
  if (!a) return;
  try {
    const t = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + d + 0.03);
  } catch {
    /* rien */
  }
}

/** Un bruit bref (tambour, souffle). */
function noise(d: number, vol: number, delay = 0, lowpass = 1200): void {
  if (muted) return;
  const a = ctx();
  if (!a) return;
  try {
    const t = a.currentTime + delay;
    const len = Math.max(1, Math.floor(a.sampleRate * d));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  } catch {
    /* rien */
  }
}

const SOUNDS: Record<SoundName, () => void> = {
  tap: () => tone(800, 0.1, 'sine', 0.06),
  pop: () => {
    tone(420, 0.12, 'sine', 0.18, 1100);
    tone(1400, 0.06, 'triangle', 0.06, 0, 0.05);
  },
  bubble: () => tone(300, 0.25, 'sine', 0.12, 900),
  coin: () => {
    tone(988, 0.08, 'square', 0.05);
    tone(1319, 0.3, 'square', 0.05, 0, 0.08);
  },
  bravo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.16, 0, i * 0.12)),
  wobble: () => {
    tone(330, 0.12, 'triangle', 0.08, 300);
    tone(300, 0.14, 'triangle', 0.07, 340, 0.12);
  },
  flip: () => tone(660, 0.12, 'triangle', 0.12),
  whoosh: () => noise(0.35, 0.12, 0, 2500),
  jump: () => {
    tone(300, 0.25, 'sine', 0.1, 900);
    tone(1200, 0.12, 'triangle', 0.05, 1600, 0.08);
  },
  kiss: () => {
    tone(1800, 0.06, 'sine', 0.12, 900);
    tone(700, 0.2, 'sine', 0.08, 1300, 0.08);
  },
  drum: () => {
    tone(150, 0.18, 'sine', 0.3, 60);
    noise(0.08, 0.15, 0, 900);
  },
  /** La clameur d'un public : des souffles qui se chevauchent pendant 1,5 s. */
  crowd: () => {
    for (let i = 0; i < 7; i++) noise(0.6, 0.06 - i * 0.006, i * 0.15, 1400 + i * 120);
  },
  sparkle: () => [1568, 1976, 2349].forEach((f, i) => tone(f, 0.18, 'triangle', 0.05, 0, i * 0.07)),
};

export function play(name: SoundName): void {
  SOUNDS[name]();
}

/** Les notes d'une gamme pentatonique (guitare, piano…), index 0 = do. */
export function note(i: number, d = 0.4, type: OscillatorType = 'triangle', vol = 0.12, delay = 0): void {
  const scale = [523, 587, 659, 784, 880];
  const f = scale[((i % 5) + 5) % 5] * 2 ** Math.floor(i / 5);
  tone(f, d, type, vol, 0, delay);
}

const bufferCache = new Map<string, Promise<AudioBuffer | null>>();
let activeAnimalSource: AudioBufferSourceNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let animalToken = 0;

/** Coupe immédiatement tout cri d'animal en cours. */
export function stopAnimals(): void {
  animalToken++;
  if (activeAnimalSource) {
    try {
      activeAnimalSource.stop();
    } catch {
      /* déjà arrêté */
    }
    activeAnimalSource = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      /* rien */
    }
    activeHtmlAudio = null;
  }
}

function loadAnimalBuffer(id: string, a: AudioContext): Promise<AudioBuffer | null> {
  let p = bufferCache.get(id);
  if (!p) {
    const url = `${import.meta.env.BASE_URL}sounds/animals/${id}.mp3`;
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((buf) => (buf ? a.decodeAudioData(buf.slice(0)) : null))
      .catch(() => null);
    bufferCache.set(id, p);
  }
  return p;
}

/**
 * Joue le cri `public/sounds/animals/<id>.mp3`.
 * Décodé via fetch + WebAudio (évite les requêtes HTTP Range qui cassent `<audio>` hors-ligne
 * sur iOS Safari, coupe proprement le cri précédent et se tait à la sortie de partie).
 */
export function animal(id: string): void {
  if (muted) return;
  stopAnimals();
  const my = animalToken;
  const a = ctx(true);
  if (a && typeof fetch === 'function') {
    void loadAnimalBuffer(id, a).then((buf) => {
      if (!buf || muted || my !== animalToken || a.state === 'closed') return;
      try {
        if (a.state !== 'running') void a.resume().catch(() => undefined);
        const src = a.createBufferSource();
        src.buffer = buf;
        src.connect(a.destination);
        src.onended = () => {
          if (activeAnimalSource === src) activeAnimalSource = null;
        };
        activeAnimalSource = src;
        src.start();
      } catch {
        /* rien */
      }
    });
    return;
  }
  try {
    const el = new Audio(`${import.meta.env.BASE_URL}sounds/animals/${id}.mp3`);
    activeHtmlAudio = el;
    el.currentTime = 0;
    void el.play().catch(() => undefined);
  } catch {
    /* rien */
  }
}

/** À appeler dans le premier geste de l'utilisateur. */
export function unlock(): void {
  ctx(true);
}

// Le premier toucher ou appui clavier débloque le son (les navigateurs l'exigent).
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => unlock(), { once: true, capture: true });
  document.addEventListener('keydown', () => unlock(), { once: true, capture: true });
}

export function setMuted(m: boolean): void {
  muted = m;
  if (m) stopAnimals();
}
