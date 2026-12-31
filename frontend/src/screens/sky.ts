/** หน้า 4 พลุ: ม้าบอกลา แตะ/กดค้าง/ปัดขึ้นเพื่อจุดพลุ แล้วปิดท้ายเฉพาะคน */
import { button, h, image } from '../core/dom.ts';
import type { Screen } from '../core/types.ts';
import { runFinale } from '../effects/finale.ts';
import { createFireworks } from '../effects/fireworks.ts';
import { duo, showScene } from '../effects/scene.ts';

const QUIET = 1200;
const HOLD = 320;
const SWIPE = 50;

const named = (el: HTMLButtonElement, label: string) => Object.assign(el, { ariaLabel: label });

export const sky: Screen = ({ gift, root, audio, scope, session, reducedMotion, goTo }) => {
  showScene('night', { lanterns: true, actors: duo('horse-happy') });

  const open = button('primary gold', 'เปิดการ์ดพร', () => goTo('blessing'));
  // กันนิ้วที่ยังแตะรัวจากหน้าก่อนไปโดนปุ่ม
  open.disabled = true;
  scope.timeout(() => { open.disabled = false; }, 700);

  const heading = h('header', 'new-year',
    h('h2', '', 'สวัสดีปีใหม่ | 新年快樂'),
    h('h1', '', '๒๕๗๐'),
    h('p', 'restored', 'SYSTEM RESTORED new_year_2570: ONLINE'));
  const controls = h('div', 'sky-controls',
    h('div', 'goodbye', h('code', '', 'old_year_2569: exit(0)'), h('p', '', 'แค่ยังไม่อยากลา ขอบคุณทั้งปีเลยนะ')));
  const dock = h('div', 'sky-dock', controls, open);

  const trail = h('canvas', 'fireworks');
  const front = h('canvas', 'fireworks');
  const flash = image('glow-flash.webp', 'flash');
  const pad = h('div', 'sky-pad');
  const message = h('p', 'shout');
  message.role = 'status';
  // ฉากหลังตรงกลางสว่าง หรี่ลงชั่วครู่ให้ชื่อสีทองเด่น
  const backdrop = gift.finale === 'name' && !reducedMotion ? [h('div', 'name-backdrop')] : [];
  root.append(h('div', 'veil'), ...backdrop, flash, trail, front, pad, heading, message, dock);
  heading.classList.add('late');
  flash.hidden = reducedMotion; // แสงวาบทั้งจอไม่เหมาะกับคนที่ลดการเคลื่อนไหว

  const fireworks = createFireworks({ trail, front, flash, audio, scope });
  const tapSky = (x?: number, y?: number) => {
    const { width, height } = fireworks.size();
    fireworks.burst(x ?? width * (0.2 + Math.random() * 0.6), Math.min(y ?? height * (0.22 + Math.random() * 0.18), height * 0.5));
  };

  /* ท่านิ้วบนท้องฟ้า: แตะ = ดอกไม้, ค้าง = พะเนียง, ปัดขึ้น = ตะไล */
  interface Touch { id: number; x: number; y: number; timer?: ReturnType<typeof setTimeout>; stop?: () => void; swiped?: boolean }
  let touch: Touch | null = null;
  function release(fire: boolean) {
    if (!touch) return;
    clearTimeout(touch.timer);
    touch.stop?.();
    if (fire && !touch.stop && !touch.swiped) tapSky(touch.x, touch.y);
    touch = null;
  }
  pad.onpointerdown = (event) => {
    if (touch) return;
    pad.setPointerCapture(event.pointerId);
    const current: Touch = { id: event.pointerId, x: event.offsetX, y: event.offsetY };
    current.timer = setTimeout(() => { current.stop = fireworks.fountain(); }, HOLD);
    touch = current;
  };
  pad.onpointermove = (event) => {
    if (touch?.id !== event.pointerId || touch.swiped || touch.y - event.offsetY <= SWIPE) return;
    clearTimeout(touch.timer);
    touch.stop?.();
    touch.swiped = true;
    fireworks.talai(touch.x);
  };
  pad.onpointerup = (event) => { if (touch?.id === event.pointerId) release(true); };
  pad.onpointercancel = () => release(false);
  scope.cleanup(() => release(false));

  /* ปุ่มสามปุ่ม ทำแทนท่านิ้วได้ */
  let stopFountain: (() => void) | null = null;
  let pressedAt = 0;
  const startFountain = () => { stopFountain ??= fireworks.fountain(); pressedAt = performance.now(); };
  // แตะสั้นๆ ก็ยังได้พะเนียงอย่างน้อย 1.4 วิ
  const endFountain = () => {
    const stop = stopFountain;
    if (!stop) return;
    stopFountain = null;
    scope.timeout(stop, Math.max(0, 1400 - (performance.now() - pressedAt)));
  };
  const fountain = button('', '♨ กดค้าง', () => {});
  fountain.ariaLabel = 'ไฟพะเนียง';
  fountain.onpointerdown = (event) => { fountain.setPointerCapture(event.pointerId); startFountain(); };
  fountain.onpointerup = endFountain;
  fountain.onpointercancel = endFountain;
  fountain.onclick = (event) => { if (event.detail === 0) { startFountain(); endFountain(); } };
  controls.append(h('div', 'launchers',
    named(button('', '✳ แตะ', () => tapSky()), 'พลุดอกไม้'),
    fountain,
    named(button('', '➰ ปัดขึ้น', () => fireworks.talai()), 'ตะไล')));

  // ลดการเคลื่อนไหว: ไม่จุดพลุเอง ให้คนรับเลือกจุด และเปิดการ์ดได้ทันที
  if (reducedMotion) {
    audio.melody(4);
    return;
  }

  scope.timeout(() => {
    audio.melody(4);
    tapSky();
  }, QUIET);
  const end = runFinale(gift, fireworks, scope, (text) => { message.textContent = text; });
  // ครั้งแรกซ่อนปุ่มจนพลุปิดท้ายจบ คนรับจะได้ไม่กดข้ามจุดเด่น
  if (!session.finaleSeen) {
    open.style.visibility = 'hidden';
    scope.timeout(() => {
      open.style.visibility = '';
      session.finaleSeen = true;
    }, end);
  }
};
