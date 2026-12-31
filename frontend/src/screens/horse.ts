import { button, h, image, preload } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { moodLayers, showScene } from '../effects/scene.ts';
import { addLine } from './terminal.ts';

/* ข้อความจำลองทั้งหมด */
const COMMANDS = [
  ['$ connect temple-fair:2569', 'OK', 'ok'],
  ['$ bypass firewall', 'OK', 'ok'],
  ['$ stop lanterns.service', 'DOWN', 'bad'],
  ['$ read wallet.db', 'EMPTY', 'warn'],
  ['$ lock new_year_2570', '99%', 'bad'],
] as const;

export const horse: Screen = ({ root, glitch, audio, scope, reducedMotion, goTo }) => {
  const lamps = showScene('hack', {
    lanterns: true,
    actors: [h('div', 'actor horse-evil', image('horse-evil.webp', 'body'), image('glow-eye.webp', 'eye'))],
    overlays: [image('alarm-vignette.webp', 'alarm'), image('scanlines.png', 'scanlines')],
  });
  void glitch.start(1);
  scope.onResize(glitch.refresh);
  preload(...moodLayers('dark'), 'goat.webp', 'patched-pop.webp', ...[1, 2, 3, 4, 5, 6].map((n) => `bug${n}.webp`));
  audio.hiss();
  lamps.forEach((lamp, i) => scope.timeout(() => lamp.classList.add('out'), 100 * (i + 1)));

  const terminal = h('div', 'terminal');
  root.append(
    h('p', 'breach', 'SYSTEM BREACHED'),
    h('section', 'terminal-window',
      h('header', '', '● root@old_year_2569: ~'),
      terminal,
      h('div', 'message',
        h('h1', '', 'โคมทั้งงานดับหมดแล้ว!'),
        h('p', '', 'ฮี่ๆ ปีนี้ฉันไม่ยอมให้ขึ้นปีใหม่'),
        button('primary', 'เรียกแพะไฟมาช่วย', () => goTo('chase')))));

  function type(index: number) {
    const entry = COMMANDS[index];
    if (!entry) return;
    const [command, result, tone] = entry;
    const line = addLine(terminal);
    const finish = () => {
      line.result(result, tone);
      type(index + 1);
    };
    const step = (length: number) => {
      line.type(command.slice(0, length));
      if (length % 3 === 0) audio.key();
      if (length < command.length) scope.timeout(() => step(length + 1), 22);
      else scope.timeout(finish, 260);
    };
    if (reducedMotion) {
      line.type(command);
      finish();
    } else step(1);
  }
  type(0);
};
