/** หน้า 3ก ไล่บั๊ก กติกาอยู่ใน logic/chase.ts ไฟล์นี้มีแต่การแสดงผล */
import { h, image, vibrate } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { duo, showScene } from '../effects/scene.ts';
import { createChase, type Bug } from '../logic/chase.ts';

const WORDS = [
  ['นอนดึก', 'นอนอิ่ม'], ['งานค้าง', 'งานเสร็จ'], ['รถติด', 'ถึงไว'],
  ['ดราม่า', 'สบายใจ'], ['ปวดหลัง', 'แข็งแรง'], ['คิดมาก', 'หัวโล่ง'],
] as const;
const COLUMNS = [18, 50, 82];
const POWER = 0.35;

export const chase: Screen = ({ gift, root, glitch, audio, scope, session, goTo }) => {
  session.chaseStartedAt = performance.now();
  const game = createChase(gift.tuning.flee);
  showScene('dark', { lanterns: true, actors: duo('horse-evil') });
  void glitch.start(POWER);

  const yard = h('div', 'yard', h('h1', '', 'จับบั๊กให้ทัน!'));
  const tip = h('span', '', 'goat@firewall:~$ patch');
  const count = h('b', '', '0/6');
  root.append(h('section', 'booth', h('div', 'roof'), yard, h('p', 'status', tip, count)));

  const lamps = WORDS.map((_, i) => {
    const word = h('span');
    const label = h('small', '', 'INFECTED');
    const art = h('div', 'art', image('glow-lantern.webp', 'glow'), image('lantern-off.webp', 'off'), image('lantern-on.webp', 'on'));
    art.style.animationDelay = `-${i * 0.4}s`;
    const el = h('div', 'lamp', art, word, label);
    el.style.left = `${COLUMNS[i % 3]}%`;
    yard.append(el);
    return { el, word, label };
  });

  const bugs = game.bugs.map((bug) => {
    const el = h('button', 'bug', image(`bug${bug.id + 1}.webp`));
    el.type = 'button';
    el.ariaLabel = `จับบั๊ก ${WORDS[bug.id]![0]}`;
    // pointerdown เพื่อให้จับตอนกำลังวิ่งได้
    el.onpointerdown = (event) => { event.preventDefault(); tap(bug); };
    el.onclick = (event) => { if (event.detail === 0) tap(bug); };
    yard.append(el);
    return el;
  });

  let rowHeight = 0;
  let lampSize = 0;
  const top = (spot: number) => 40 + Math.floor(spot / 3) * (rowHeight + 2);

  function place(bug: Bug) {
    const el = bugs[bug.id]!;
    el.style.left = `${COLUMNS[bug.lantern % 3]}%`;
    el.style.top = `${top(bug.lantern) + lampSize * 0.5}px`;
    if (bug.home === null && !bug.caught) lamps[bug.lantern]!.word.textContent = WORDS[bug.id]![0];
  }

  const point = (spot: number) =>
    [(yard.clientWidth * COLUMNS[spot % 3]!) / 100, top(spot) + lampSize * 0.5] as const;

  function trail(from: number, to: number) {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    const el = h('div', 'trail');
    Object.assign(el.style, {
      left: `${x1}px`, top: `${y1}px`, width: `${Math.hypot(x2 - x1, y2 - y1)}px`,
      rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad`,
    });
    yard.append(el);
    scope.timeout(() => el.remove(), 700);
  }

  function layout() {
    rowHeight = (yard.clientHeight - 46) / 2;
    lampSize = Math.max(44, Math.min(108, rowHeight - 42));
    yard.style.setProperty('--size', `${lampSize}px`);
    lamps.forEach((lamp, i) => { lamp.el.style.top = `${top(i)}px`; });
    game.bugs.forEach(place);
    glitch.refresh();
  }

  /** เอฟเฟกต์ชั่วคราวตรงตำแหน่งบั๊ก */
  function popAt(bug: Bug, el: HTMLElement, ms: number) {
    const { left, top: y } = bugs[bug.id]!.style;
    Object.assign(el.style, { left, top: y });
    yard.append(el);
    scope.timeout(() => el.remove(), ms);
  }

  function tap(bug: Bug) {
    const result = game.tap(bug.id);
    if (result === 'ignored') return;
    if (result === 'fled') {
      popAt(bug, h('span', 'float', 'หลบได้!'), 700);
      place(bug);
      audio.dodge();
      tip.textContent = 'ม้า: จับไม่ได้หรอก!';
      return;
    }
    bugs[bug.id]!.classList.add('caught');
    const lamp = lamps[bug.home ?? bug.lantern]!;
    lamp.el.classList.add('on');
    lamp.word.textContent = WORDS[bug.id]![1];
    lamp.label.textContent = 'PATCHED';
    popAt(bug, h('div', 'pop'), 500);
    popAt(bug, h('span', 'float', '+1 PATCHED'), 700);
    vibrate(20);
    const done = game.caughtCount();
    audio.ching(done);
    count.textContent = `${done}/6`;
    tip.textContent = `$ patch ${WORDS[bug.id]![0]}`;
    glitch.set(POWER * (1 - done / 6));
    if (result === 'cleared') {
      audio.melody(3);
      tip.textContent = 'firewall: READY';
      scope.timeout(() => goTo('counter'), 1300);
    }
  }

  layout();
  scope.onResize(layout);
  scope.interval(() => {
    const before = game.bugs.map((bug) => bug.lantern);
    game.hop();
    game.bugs.forEach((bug) => {
      if (bug.caught) return;
      if (before[bug.id] !== bug.lantern) trail(before[bug.id]!, bug.lantern);
      place(bug);
    });
    audio.tick();
  }, gift.tuning.hop);
};
