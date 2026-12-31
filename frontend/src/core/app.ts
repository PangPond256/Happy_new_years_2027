import type { Gift } from '../../../shared/types.ts';
import { Audio } from '../effects/audio.ts';
import { createGlitch } from '../effects/glitch.ts';
import { screens } from '../screens/index.ts';
import { button, h } from './dom.ts';
import { Scope } from './scope.ts';
import type { Session, State } from './types.ts';

const DOT: Partial<Record<State, number>> = { envelope: 0, horse: 1, chase: 2, counter: 2, sky: 3 };
const SKIP: Partial<Record<State, State>> = { horse: 'chase', chase: 'counter', counter: 'sky' };

/** state เดียวคุมทั้งแอป เปลี่ยนหน้าต้องหยุด timer เสียง และกลิตช์ของหน้าเดิม */
export function startApp(container: HTMLElement, gift: Gift) {
  // ?motion=full ใช้ทดสอบบนเครื่องที่ปิดภาพเคลื่อนไหว
  const reducedMotion = !location.search.includes('motion=full') && matchMedia('(prefers-reduced-motion: reduce)').matches;
  container.classList.toggle('reduced', reducedMotion);
  const audio = new Audio(gift.who === 'family');
  const session: Session = { chaseStartedAt: null, title: null, finaleSeen: false };

  const scene = h('div');
  scene.id = 'scene';
  scene.ariaHidden = 'true';
  const canvas = h('canvas');
  canvas.id = 'glitch';
  canvas.ariaHidden = 'true';
  const root = h('main');
  root.id = 'screen';
  const glitch = createGlitch(canvas, scene, gift.tuning.glitch, !reducedMotion);

  let scope = new Scope();
  let state: State = 'envelope';

  const sound = button('round', '🔊', () => {
    audio.muted = !audio.muted;
    if (audio.muted) audio.stop();
    sound.textContent = audio.muted ? '🔇' : '🔊';
  });
  sound.id = 'sound';
  sound.ariaLabel = 'เปิดปิดเสียง';
  const skip = button('round', 'ข้าม', () => {
    const next = SKIP[state];
    if (next) goTo(next);
  });
  skip.id = 'skip';
  const dots = h('div', '', ...Array.from({ length: 5 }, () => h('i')));
  dots.id = 'dots';

  container.style.setProperty('--font', `${gift.fontSize}px`);
  container.append(scene, canvas, root, sound, dots, skip);
  container.addEventListener('pointerdown', () => audio.unlock());

  function goTo(next: State) {
    scope.dispose();
    audio.stop();
    glitch.stop();
    scope = new Scope();
    state = next;
    container.dataset.state = next;
    skip.hidden = !SKIP[next];
    sound.hidden = next === 'blessing';
    dots.hidden = DOT[next] === undefined;
    [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === DOT[next]));
    root.replaceChildren();
    screens[next]({ gift, root, glitch, audio, scope, session, reducedMotion, goTo });
  }

  goTo(state);
}
