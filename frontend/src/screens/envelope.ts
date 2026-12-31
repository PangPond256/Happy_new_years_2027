import { button, h, image, preload } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { moodLayers, showScene } from '../effects/scene.ts';

export const envelope: Screen = ({ gift, root, glitch, audio, scope, goTo }) => {
  showScene('day', { lanterns: true, actors: [h('div', 'actor horse-gift', image('horse-gift.webp', 'body'))] });
  preload(...moodLayers('hack'), 'horse-evil.webp', 'glow-eye.webp', 'alarm-vignette.webp');

  // รอฉากเข้าที่ก่อนถ่ายภาพ แล้วให้ภาพสะดุดสั้นๆ ทุกราว 4 วิ
  scope.timeout(() => void glitch.start(0.2, 4000), 320);

  const open = button('primary gold', 'แกะซอง', () => {
    open.disabled = true;
    audio.unlock();
    audio.tear();
    letter.classList.add('opening');
    scope.timeout(() => goTo('horse'), 400);
  });

  const letter = h('section', 'envelope',
    h('div', 'seal', '福'),
    ...(gift.who === 'family' ? [h('p', 'intro', 'เกมอวยพร ไม่ใช่ไวรัสจริง')] : []),
    h('h1', '', `ถึง ${gift.name}`),
    h('p', '', 'ซองแดงปีใหม่ จากคนที่คิดถึง'),
    open,
    h('code', '', 'red_envelope.gift 88 KB scan: safe_'));
  root.append(letter);
};
