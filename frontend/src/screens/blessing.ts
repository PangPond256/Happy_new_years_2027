import { button, h, image } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { showScene } from '../effects/scene.ts';
import { nextFortune, ZODIAC } from '../logic/rules.ts';

export const blessing: Screen = ({ gift, root, audio, scope, session, reducedMotion, goTo }) => {
  showScene('night', { overlays: [h('div', 'shade')] });
  audio.chime();

  const badge = h('p', 'decrypted');
  const secret = `MESSAGE DECRYPTED key: ${gift.name}`;
  const type = (length: number) => {
    badge.textContent = secret.slice(0, length);
    if (length < secret.length) scope.timeout(() => type(length + 1), 22);
  };
  type(reducedMotion ? secret.length : 1);

  /* ใบแรกตรงปีเกิดเสมอ ใบต่อไปสุ่มจากรายการของคนนั้น ไม่ซ้ำใบล่าสุด */
  const [animal, year, first] = ZODIAC[gift.zodiac]!;
  const fortune = h('p', '', first);
  const slip = h('div', 'slip reveal',
    image(`zodiac/${String(gift.zodiac).padStart(2, '0')}-${animal}.svg`),
    h('div', '', h('strong', '', `คนปี${year}`), fortune));

  let last: string = first;
  const shake = button('primary shake', 'เขย่าเซียมซีอีกใบ', () => {
    shake.disabled = true;
    slip.classList.remove('reveal'); // ไม่ให้แอนิเมชันจางเข้าเล่นซ้ำหลังสั่นจบ
    slip.classList.add('shaking');
    audio.unlock();
    audio.clack();
    scope.timeout(() => {
      last = nextFortune(gift.fortunes, last);
      fortune.textContent = last;
      slip.classList.remove('shaking');
      shake.disabled = false;
    }, 800);
  });

  root.append(h('article', 'card',
    h('div', 'gate',
      h('span', 'couplet', '新正如意'),
      h('div', 'moon-gate'),
      h('span', 'couplet', '新年發財')),
    badge,
    h('h2', 'reveal', 'ส.ค.ส. ๒๕๗๐'),
    h('h3', 'reveal', `ถึง ${gift.name}`),
    h('h1', 'reveal main-message', gift.message),
    h('p', 'reveal note', gift.note),
    h('p', 'reveal from', `จาก ${gift.from}`),
    ...(session.title ? [h('p', 'reveal nickname', `ฉายา: ${session.title}`)] : []),
    slip),
    shake,
    button('link', 'กลับไปจุดพลุ', () => goTo('sky')));
};
