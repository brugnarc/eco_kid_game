import type { GameContext } from '../../core/types';
import * as P from './props';
import { dur, wait } from '../../core/time';
import { h, onTap } from '../../ui/tap';
import { cars, riders, surprises, type Surprise } from '../../content/voiture';
import { move } from './activities';
import { collect, type Voyage } from './voyage';
import type { RoadView } from './view';
import type { Drive } from './drive';

export function encounters(ctx: GameContext, host: HTMLElement, v: Voyage, view: RoadView, drive: Drive) {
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
  function visit(id: Surprise) {
    const [icon, line] = surprises[id];
    collect(ctx, v.log, id);
    const comic = ['atchoum', 'chapeau', 'lunettes', 'papillon', 'chante'].includes(id);
    if (comic) view.smile(3.6);
    if (id === 'chante') [440, 660, 550, 880].forEach((f, i) => sound.tone(f, 0.3, 'triangle', 0.1, 0, i * 0.33));
    else if (id === 'chien') sound.animal('chien');
    else ctx.voice.sayNext(line + ' !');
    if (view.meet(id)) return;
    const duration = 3500;
    switch (id) {
      case 'avion':
        show(
          P.plane,
          ['translate(-60vw,16vh) rotate(-5deg)', 'rotate(-11deg)', 'translate(63vw,-32vh) rotate(-25deg) scale(.5)'],
          duration,
        );
        break;
      case 'kite':
        show(icon, ['translate(-60vw,21vh)', 'none', 'translate(60vw,-28vh)'], duration);
        break;
      case 'envol':
        show(P.rocket, ['translateY(12vh) scale(.5)', 'none', 'translateY(-46vh)'], duration);
        break;
      case 'atchoum':
      case 'chante':
        show(icon, up, duration, 43);
        break;
      case 'mouette':
        show(P.bird, right, duration);
        show('💩', ['scale(0)', 'scale(.1)', 'translateY(19vh)'], duration);
        break;
      case 'martien':
        show(icon, ['none', 'none', 'translateY(-40vh)'], duration);
        show(P.hay, ['translateY(19vh)', 'none', 'translateY(-40vh)'], duration);
        break;
      case 'traineau':
        show('🦌🛷🎅', right.slice().reverse(), duration);
        break;
      case 'duvet':
      case 'pluie':
      case 'feuille':
        for (let i = 0; i < 5; i++) {
          const tilt = i % 2 ? 1 : -1;
          show(
            id === 'pluie' ? '💧' : icon,
            ['translateY(-35vh) scale(.4)', `translate(${tilt * 7}vw,1vh) rotate(${tilt * 42}deg)`, `translate(0,20vh) scale(0)`],
            duration - i * 265,
            15,
            12 + i * 19,
          );
        }
        break;
      case 'ballon':
        show(icon, ['translate(-15vw,-36vh)', 'translate(10vw,15vh) rotate(8deg)', 'translate(30vw,-42vh)'], duration);
        break;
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
  }
  function horn() {
    view.bounce();
    const id = v.log.car;
    const freq = cars[id][3];
    if (id === 'course' && drive.state === 'drive') drive.turbo = 2;
    if (id === 'jeep') show('💦', up, 900, 80, 78);
    if (id === 'ovni') view.sparkle();
    const tune = id === 'glace' ? [1, 1.25, 1.5, 2] : ['police', 'feu', 'secours'].includes(id) ? [1, 1.34, 1, 1.34] : [1, 1];
    tune.forEach((f, i) => sound.tone(freq * f, 0.16, id === 'glace' ? 'triangle' : 'square', 0.06, 0, i * 0.21));
    if (drive.ducks.some((k) => k.herd === 'vache' && k.walking && !k.done)) sound.animal('vache');
    else if (view.near === 'ami') show(P.heart, up, 1500, 52, 30);
    else if (drive.vehicles.some((w) => w.kind === 'bus' && Math.abs(w.s - drive.s) < 32)) show('👋', up, 1300, 52);
    else if (echo || drive.vehicles.some((w) => w.dir === -1 && w.s > drive.s && w.s - drive.s < 40))
      sound.tone(echo ? freq : 330, 0.28, 'square', 0.035, 0, 0.62);
  }
  function passage(tunnel: boolean) {
    echo = tunnel;
    const el = h('div', tunnel ? 'vo-tunnel' : 'vo-bridge');
    host.append(el);
    for (let i = 0; i < 5; i++) {
      const rib = h('div', 'vo-rib');
      el.append(rib);
      rib.animate(
        [
          { transform: 'scale(.42)', opacity: 0 },
          { transform: 'scale(.74)', opacity: 0.85, offset: 0.55 },
          { transform: 'scale(1.65)', opacity: 0 },
        ],
        { duration: dur(1430), delay: dur(i * 590), fill: 'both' },
      );
    }
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
      duration: dur(3900),
    });
    setTimeout(() => {
      el.remove();
      echo = false;
    }, dur(3900));
  }
  async function rain() {
    const drops = h('div', 'vo-drizzle');
    const control = h('button', 'vo-wipe-control', '💦');
    const text = 'Il pleut ! Touche les gouttes pour mettre les essuie-glaces !';
    control.setAttribute('aria-label', text);
    ctx.setPrompt(text);
    void ctx.voice.say(text);
    host.append(drops);
    host.parentElement!.append(control);
    const wipe = new Promise<void>((resolve) => onTap(control, () => resolve()));
    await Promise.race([wait(4800), wipe]);
    control.remove();
    if (ctx.over) return;
    sound.play('whoosh');
    const blade = h('div', 'vo-wiper');
    host.append(blade);
    move(blade, ['rotate(-78deg)', 'rotate(78deg)', 'rotate(-78deg)'], 1210, 2);
    drops.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(1600), fill: 'forwards' });
    await wait(2460);
    drops.remove();
    blade.remove();
  }
  function unload() {
    void ctx.voice.say('Tout le monde descend !');
    void view.updateCar();
    riders.forEach(([icon], i) =>
      show(icon, ['scale(.3)', `translate(${(i - 1) * 25}vw,-20vh)`, `translate(${(i - 1) * 25}vw,-25vh)`], 2600, 47),
    );
  }
  return { rain, visit, horn, passage, unload };
}
