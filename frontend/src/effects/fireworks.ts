/**
 * เครื่องวาดพลุ: ประกายบน canvas ที่ทิ้งหาง + ภาพชุด 4x4 + เงาในน้ำ (ค่าจากสเปกหัวข้อ 7)
 * ฟิสิกส์เดินที่ 60 เฟรมต่อวินาทีเสมอ จอ 120Hz จะได้ไม่เร็วขึ้นสองเท่า
 */
import { asset } from '../core/dom.ts';
import type { Scope } from '../core/scope.ts';
import type { Audio } from './audio.ts';

const STEP = 1000 / 60;
const GRAVITY = 0.05;
const DRAG = 0.965;
const LIMIT = 1700;
const FLASH_GAP = 360;
const GOLD = '#ffd36a';
const ORANGE = '#ff8a3d';
const CREAM = '#fff3d0';
/* สัดส่วนความสูงจอของขอบน้ำและพื้นลานในฉากกลางคืน */
const WATER_TOP = 0.578;
const WATER_BOTTOM = 0.71;
const GROUND = 0.71;

const random = (min: number, max: number) => min + Math.random() * (max - min);
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

export type Point = [x: number, y: number, color: string];

interface Spark {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; size: number; color: string;
  hold?: number; tx?: number; ty?: number; ground?: number;
}

/** เอฟเฟกต์หนึ่งชุด คืน false เมื่อจบ */
type Effect = () => boolean;

interface Parts {
  trail: HTMLCanvasElement;
  front: HTMLCanvasElement;
  flash: HTMLElement;
  audio: Audio;
  scope: Scope;
}

export type Fireworks = ReturnType<typeof createFireworks>;

export function createFireworks({ trail, front, flash, audio, scope }: Parts) {
  const tail = trail.getContext('2d')!;
  const context = front.getContext('2d')!;
  const load = (name: string) => Object.assign(new Image(), { src: asset(`${name}.webp`) });
  const bursts = [load('firework-gold'), load('firework-red'), load('firework-jade')];
  const fountainSheet = load('fountain');
  const talaiSheet = load('talai');
  const sparks: Spark[] = [];
  const effects = new Set<Effect>();
  let width = 0;
  let height = 0;
  let ratio = 1;
  let last = performance.now();
  let pending = 0;
  let lastFlash = 0;

  function resize() {
    ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = front.clientWidth;
    height = front.clientHeight;
    for (const canvas of [trail, front]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
  }

  function spark(options: Partial<Spark> & Pick<Spark, 'x' | 'y'>) {
    if (sparks.length >= LIMIT) return;
    sparks.push({ vx: 0, vy: 0, age: 0, life: random(72, 108), size: 1.8, color: GOLD, ...options });
  }

  /** เฟรมที่ index ของภาพชุด 4x4 */
  function sprite(sheet: HTMLImageElement, index: number, x: number, y: number, size: number) {
    if (!sheet.complete || !sheet.naturalWidth) return;
    const cell = sheet.naturalWidth / 4;
    const at = Math.floor(index) % 16;
    context.drawImage(sheet, (at % 4) * cell, Math.floor(at / 4) * cell, cell, cell, x - size / 2, y - size / 2, size, size);
  }

  /** เว้นแสงวาบอย่างน้อย 0.36 วิ */
  function light() {
    const now = performance.now();
    if (now - lastFlash < FLASH_GAP) return;
    lastFlash = now;
    flash.getAnimations().forEach((animation) => animation.cancel());
    flash.animate([{ opacity: 0.32 }, { opacity: 0 }], 340);
  }

  /** พลุดอกไม้: ประกาย 3 ชั้น เรียงเป็น 8 กลีบ */
  function burst(x: number, y: number, scale = 1) {
    const unit = (width / 390) * scale;
    for (const [count, speed, color] of [[112, 5.6, GOLD], [80, 3.8, ORANGE], [44, 2, CREAM]] as const) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const force = speed * unit * (0.7 + 0.3 * Math.abs(Math.cos(angle * 4))) * random(0.92, 1.08);
        spark({ x, y, color, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force });
      }
    }
    const sheet = pick(bursts);
    let age = 0;
    effects.add(() => {
      sprite(sheet, age / 5, x, y, width * 0.92 * scale);
      return (age += 1) < 80;
    });
    light();
    audio.boom();
  }

  /** ไฟพะเนียง: ยิ่งค้างยิ่งสูงและกว้าง คืนฟังก์ชันสั่งหยุด */
  function fountain() {
    const x = width / 2;
    const ground = height * GROUND;
    let age = 0;
    let fade = 1;
    let held = true;
    audio.fizz();
    effects.add(() => {
      age += 1;
      if (!held) fade -= 0.04;
      if (fade <= 0) return false;
      const power = 0.35 + 0.65 * Math.min(1, age / 84);
      for (let i = 0; i < 11 * fade; i++) {
        spark({
          x, y: ground, ground, size: 1.6, color: pick([GOLD, GOLD, ORANGE, CREAM]),
          vx: random(-1, 1) * (0.8 + power * 2), vy: -random(0.6, 1) * power * height * 0.02,
        });
      }
      const size = width * 0.78 * power * fade;
      sprite(fountainSheet, age / 5, x, ground - size * 0.4, size);
      if (age % 30 === 0) audio.fizz();
      return true;
    });
    return () => { held = false; };
  }

  /** ตะไล: วงไฟหมุนลอยขึ้น ส่ายซ้ายขวา แล้วแตกใกล้ขอบบน */
  function talai(x = random(0.3, 0.7) * width) {
    let y = height * GROUND;
    let age = 0;
    audio.whistle();
    effects.add(() => {
      age += 1;
      y -= height * 0.0075;
      const at = x + Math.sin(age / 7) * width * 0.05;
      for (let i = 0; i < 7; i++) {
        const angle = age * 0.6 + (i / 7) * Math.PI * 2;
        spark({
          x: at + Math.cos(angle) * 16, y: y + Math.sin(angle) * 6, color: pick([GOLD, ORANGE]),
          vx: -Math.sin(angle) * 1.6, vy: Math.cos(angle) * 0.8, life: random(30, 55),
        });
      }
      sprite(talaiSheet, age / 2, at, y, width * 0.34);
      if (y > height * 0.16) return true;
      burst(at, y, 0.75);
      return false;
    });
  }

  /** จรวดขึ้นฟ้า แล้วเรียก done ที่จุดสูงสุด */
  function rocket(x: number, targetY: number, done: (x: number, y: number) => void) {
    let y = height * WATER_TOP;
    audio.whistle();
    effects.add(() => {
      y -= height * 0.011;
      spark({ x: x + random(-2, 2), y, color: ORANGE, vy: random(0, 1), life: random(18, 34) });
      if (y > targetY) return true;
      done(x, targetY);
      return false;
    });
  }

  /** พลุด้าน: ควันกับประกายหงอยๆ ร่วงลง */
  function dud(x: number, y: number) {
    for (let i = 0; i < 26; i++) {
      spark({ x, y, color: '#9a8f88', vx: random(-0.8, 0.8), vy: random(-1.2, 0.3), size: 2.4, life: random(50, 90) });
    }
    audio.fizz();
  }

  /** ประกายพุ่งจากจุดกลางไปเกาะเป้าหมาย ค้างราว 2 วิ แล้วร่วง ใช้วาดชื่อและดอกบัว */
  function formation(points: Point[], center: { x: number; y: number }) {
    for (const [tx, ty, color] of points) {
      spark({
        x: center.x, y: center.y, color, tx, ty, size: 1.7,
        vx: random(-6, 6), vy: random(-6, 6), hold: 120 + random(0, 20),
      });
    }
    light();
    audio.boom();
  }

  function update() {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]!;
      if (p.hold !== undefined && p.hold > 0) {
        // ช่วงเกาะเป้าหมาย ยังไม่นับอายุ
        p.hold -= 1;
        p.vx *= 0.8;
        p.vy *= 0.8;
        p.x += p.vx + (p.tx! - p.x) * 0.09;
        p.y += p.vy + (p.ty! - p.y) * 0.09;
        continue;
      }
      p.vx *= DRAG;
      p.vy = p.vy * DRAG + GRAVITY;
      p.x += p.vx;
      p.y += p.vy;
      if (p.ground && p.y > p.ground) {
        p.y = p.ground;
        p.vy *= -0.35;
      }
      if (++p.age > p.life) sparks.splice(i, 1);
    }
  }

  /** เงาในน้ำ: กลับหัว บีบลง ส่ายทีละแถบ 3px */
  function reflect(time: number) {
    const from = WATER_TOP * height;
    const to = WATER_BOTTOM * height;
    const squeeze = from / (to - from);
    context.globalAlpha = 0.3;
    for (let y = from; y < to; y += 3) {
      const source = from - (y - from) * squeeze - 3 * squeeze;
      const sway = Math.sin(time / 180 + y / 6) * 3;
      context.drawImage(trail, 0, Math.max(0, source) * ratio, trail.width, 3 * squeeze * ratio, sway, y, width, 3);
    }
    context.globalAlpha = 1;
  }

  function step(time: number) {
    tail.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    tail.globalCompositeOperation = 'destination-out';
    tail.fillStyle = 'rgb(0 0 0 / .17)';
    tail.fillRect(0, 0, width, height);
    tail.globalCompositeOperation = 'lighter';
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    for (const effect of effects) if (!effect()) effects.delete(effect);
    update();
    for (const p of sparks) {
      const held = p.hold !== undefined && p.hold > 0;
      // จุดที่เรียงเป็นรูปต้องคงสีเดิม ถ้าบวกแสงซ้อนทุกเฟรมจะอิ่มเป็นสีขาว
      tail.globalCompositeOperation = held ? 'source-over' : 'lighter';
      tail.globalAlpha = held ? 1 : 1 - p.age / p.life;
      tail.fillStyle = p.color;
      tail.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    tail.globalAlpha = 1;
    reflect(time);
  }

  resize();
  scope.onResize(resize);
  scope.frame((time) => {
    pending = Math.min(pending + (time - last), STEP * 4);
    last = time;
    for (; pending >= STEP; pending -= STEP) step(time);
  });

  return {
    context,
    burst,
    fountain,
    talai,
    rocket,
    dud,
    formation,
    add: (effect: Effect) => effects.add(effect),
    size: () => ({ width, height }),
  };
}
