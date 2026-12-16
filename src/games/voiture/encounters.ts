import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { h } from '../../ui/tap';
import { cars, riders, surprises, type Surprise } from '../../content/voiture';
import { move } from './activities';
import { collect, type Voyage } from './voyage';
import type { RoadView } from './view';
import type { Drive } from './drive';

export function encounters(ctx: GameContext, host: HTMLElement, v: Voyage, view: RoadView, drive: Drive) {
  let active: Surprise | null = null;
  let echo = false;
  const { sound } = ctx;
  function show(icon: string, frames: string[], ms: number, y = 24, x = 50) {
    const el = h('div', 'vo-float', icon);
    el.style.top = y + '%';
    el.style.left = x + '%';
    host.append(el);
    move(el, frames, ms);
    setTimeout(() => el.remove(), dur(ms));
  }
  const up = ['none', 'translateY(-130%) scale(1.3)', 'translateY(-250%) scale(.3)'];
  const right = ['translateX(-85vw)', 'none', 'translateX(85vw)'];
  async function visit(id: Surprise) {
    const [icon, line] = surprises[id];
    collect(ctx, v.log, id);
    active = id;
    const crossing = ['vache', 'herisson', 'moutons', 'tortue'].includes(id);
    const comic = ['atchoum', 'chapeau', 'lunettes', 'papillon', 'chante'].includes(id);
    if (comic) view.smile(3.6);
    if (id === 'chante') [440, 660, 550, 880].forEach((f, i) => sound.tone(f, 0.3, 'triangle', 0.1, 0, i * 0.33));
    else if (id === 'vache') sound.animal('vache');
    else if (id === 'chien') sound.animal('chien');
    else ctx.voice.sayNext(line + ' !');
    const duration = crossing ? 3600 : 3200;
    if (crossing) show(id === 'vache' ? icon : icon.repeat(3), ['translateX(76vw)', 'none', 'translateX(-76vw)'], duration, 55);
    else
      switch (id) {
        case 'avion':
        case 'kite':
          show(icon, ['translate(-60vw,21vh)', 'none', 'translate(60vw,-28vh)'], duration);
          break;
        case 'envol':
        case 'atchoum':
        case 'chante':
        case 'chapeau':
          show(icon, up, duration, comic ? 61 : 42);
          break;
        case 'lunettes':
        case 'papillon':
          show(
            id === 'lunettes' ? '🕶️' : icon,
            ['translate(40vw,-30vh)', 'none', 'none', 'translate(-50vw,-35vh)'],
            duration,
            64,
          );
          break;
        case 'mouette':
          show(icon, right, duration);
          show('💩', ['scale(0)', 'scale(.1)', 'translateY(40vh)'], duration);
          break;
        case 'martien':
          show(icon, ['none', 'none', 'translateY(-40vh)'], duration);
          show('🌾', ['translateY(32vh)', 'none', 'translateY(-40vh)'], duration);
          break;
        case 'traineau':
          show('🦌🛷🎅', right.slice().reverse(), duration);
          break;
        case 'duvet':
        case 'pluie':
        case 'feuille':
        case 'ballon':
          show(
            id === 'ballon' ? icon : (id === 'pluie' ? '💧' : icon).repeat(5),
            ['translate(-15vw,-38vh)', 'translate(18vw,82vh) rotate(25deg)'],
            duration,
          );
          break;
        case 'chien':
        case 'noix':
          show(id === 'chien' ? '⚽' : '🌰', right.slice().reverse(), 2400, 52);
          show(icon, right.slice().reverse(), duration, 52);
          break;
        case 'girafe':
          show(icon, ['translateX(40vw)', 'scale(2) rotate(-25deg)', 'translateX(45vw)'], duration, 44, 74);
          break;
        case 'lapin':
          show(icon, ['none', 'translate(-26vw,12vh) scale(.5)', 'translate(-26vw,12vh) scale(0)'], duration, 56, 76);
          break;
        case 'copain':
          show(
            icon,
            ['translateY(35vh)', 'none', 'translateY(-7%)', 'none', 'translateY(-7%)', 'translateY(-30vh) scale(.25)'],
            duration,
            62,
            77,
          );
          break;
        case 'grenouille':
        case 'bonhomme':
        case 'baleine':
          show(icon, ['translateY(55vh)', 'none', 'translateY(-9vh)', 'none', 'translateY(55vh)'], duration, 58, 78);
          break;
        case 'lucioles':
        case 'arcenciel':
          show(icon, ['scale(0)', 'scale(1.65)', 'scale(0)'], duration);
          break;
        default:
          show(icon, right, duration);
      }
    await wait(duration);
    if (active === id) active = null;
  }
  function horn() {
    view.bounce();
    const id = v.log.car;
    const freq = cars[id][3];
    if (id === 'course' && drive.state === 'drive') drive.turbo = 2;
    if (id === 'jeep') show('🟤💦🟤', up, 900, 80);
    if (id === 'ovni') view.sparkle();
    const tune = id === 'glace' ? [1, 1.25, 1.5, 2] : ['police', 'feu', 'secours'].includes(id) ? [1, 1.34, 1, 1.34] : [1, 1];
    tune.forEach((f, i) => sound.tone(freq * f, 0.16, id === 'glace' ? 'triangle' : 'square', 0.06, 0, i * 0.21));
    if (active === 'vache') sound.animal('vache');
    else if (view.near === 'ami') show('💗', up, 1500, 52, 30);
    else if (drive.vehicles.some((w) => w.kind === 'bus' && Math.abs(w.s - drive.s) < 32)) show('👋', up, 1300, 52);
    else if (echo || drive.vehicles.some((w) => w.dir === -1 && w.s > drive.s && w.s - drive.s < 40))
      sound.tone(echo ? freq : 330, 0.28, 'square', 0.035, 0, 0.62);
  }
  function passage(tunnel: boolean) {
    echo = tunnel;
    const el = h('div', tunnel ? 'vo-tunnel' : 'vo-bridge');
    host.append(el);
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
      duration: dur(3900),
    });
    setTimeout(() => {
      el.remove();
      echo = false;
    }, dur(3900));
  }
  function unload() {
    void ctx.voice.say('Tout le monde descend !');
    void view.updateCar();
    riders.forEach(([icon], i) =>
      show(icon, ['scale(.3)', `translate(${(i - 1) * 25}vw,-20vh)`, `translate(${(i - 1) * 25}vw,-25vh)`], 2600, 74),
    );
  }
  return { visit, horn, passage, unload };
}
