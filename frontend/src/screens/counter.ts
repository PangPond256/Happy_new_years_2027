/** หน้า 3ข แฮกกลับ กติกาอยู่ใน logic/counterHack.ts */
import { h, preload, vibrate } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { duo, moodLayers, showScene } from '../effects/scene.ts';
import { COMMANDS, createCounterHack } from '../logic/counterHack.ts';
import { nickname } from '../logic/rules.ts';
import { addLine } from './terminal.ts';

const POWER = 0.55;

function meter(name: string, className: string) {
  const bar = h('i');
  const value = h('span');
  return {
    el: h('p', `meter ${className}`, h('span', '', name), bar, value),
    set(percent: number) {
      bar.style.setProperty('--value', `${percent}%`);
      value.textContent = `${Math.round(percent)}%`;
    },
  };
}

export const counter: Screen = ({ gift, root, glitch, audio, scope, session, goTo }) => {
  const game = createCounterHack(gift.tuning.tap);
  showScene('hack', { lanterns: true, actors: duo('horse-evil') }).forEach((lamp) => lamp.classList.add('out'));
  void glitch.start(POWER);
  scope.onResize(glitch.refresh);
  preload(...moodLayers('night'), 'horse-happy.webp', 'glow-flash.webp', 'fountain.webp', 'talai.webp',
    'firework-gold.webp', 'firework-red.webp', 'firework-jade.webp');

  const terminal = h('div', 'terminal log');
  const goat = meter('แพะ', 'goat-meter');
  const horse = meter('ม้า', 'horse-meter');
  const mash = h('button', 'mash', 'แตะรัวๆ แฮกกลับเลย!', h('small', '', 'หยุดแตะ ม้าจะตีกลับ'));
  mash.type = 'button';
  root.append(
    h('p', 'breach safe', 'COUNTER-HACK'),
    h('section', 'terminal-window counter',
      h('header', '', '● goat@firewall: ~  counter-hack'),
      terminal, goat.el, horse.el, mash));
  addLine(terminal, '# ม้ากำลังแฮกอยู่ รีบแฮกกลับ!');

  let line: ReturnType<typeof addLine> | null = null;
  const show = () => { goat.set(game.goat); horse.set(game.horse); };

  function tap() {
    const current = COMMANDS[game.done];
    if (!current) return;
    const [command, result] = current;
    line ??= addLine(terminal);
    audio.key();
    if (game.tap()) {
      line.type(`$ ${command}`);
      line.result(result, 'ok');
      line = null;
      vibrate(30);
      audio.drum();
      glitch.set(POWER + 0.09 * game.done);
      glitch.burst();
      if (game.done === COMMANDS.length) finish();
    } else {
      line.type(`$ ${command.slice(0, Math.ceil(command.length * game.typed))}`);
    }
    show();
  }

  function finish() {
    if (session.chaseStartedAt !== null && gift.who === 'kids') {
      session.title = nickname((performance.now() - session.chaseStartedAt) / 1000);
    }
    scope.timeout(() => goTo('sky'), 1000);
  }

  let lastTap = 0;
  mash.onpointerdown = (event) => { event.preventDefault(); lastTap = performance.now(); tap(); };
  mash.onclick = (event) => { if (event.detail === 0) tap(); };
  scope.interval(() => {
    if (performance.now() - lastTap < 120 || game.done === COMMANDS.length) return;
    game.decay();
    show();
  }, 120);
  show();
};
