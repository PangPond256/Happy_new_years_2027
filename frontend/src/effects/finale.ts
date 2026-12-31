/** พลุปิดท้ายเฉพาะคน เริ่มที่ 4.3 วิ: name (คนคุย) lotus (พ่อแม่) dud (พี่น้อง) */
import type { Gift } from '../../../shared/types.ts';
import { asset } from '../core/dom.ts';
import type { Scope } from '../core/scope.ts';
import { pick, type Fireworks, type Point } from './fireworks.ts';

const GOLD = '#ffd36a';
const NAME_COLORS = ['#ffc62e', '#ffd655', '#ffab24'];
const MAX_POINTS = 650;

/** วาดชื่อบนผืนภาพที่มองไม่เห็น แล้วเก็บตำแหน่งจุดสีมาเป็นเป้า */
async function namePoints(name: string, width: number, centerY: number): Promise<Point[]> {
  const font = (size: number) => `${size}px Chonburi, serif`;
  await document.fonts.load(font(80), name).catch(() => {});
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d', { willReadFrequently: true })!;
  paint.font = font(100);
  const size = Math.min(92, (100 * width * 0.78) / paint.measureText(name).width);
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(size * 2);
  paint.font = font(size);
  paint.textAlign = 'center';
  paint.textBaseline = 'middle';
  paint.fillText(name, width / 2, size);
  const { data } = paint.getImageData(0, 0, canvas.width, canvas.height);
  for (let gap = 3; ; gap += 1) {
    const points: Point[] = [];
    for (let y = 0; y < canvas.height; y += gap) {
      for (let x = 0; x < canvas.width; x += gap) {
        if (data[(y * canvas.width + x) * 4 + 3]! > 128) points.push([x, y + centerY - size, pick(NAME_COLORS)]);
      }
    }
    if (points.length <= MAX_POINTS) return points;
  }
}

/** ดอกบัว: กลีบ 7 กลีบ กางจากฐานเดียวกัน */
function lotusPoints(x: number, y: number, length: number) {
  const points: Point[] = [];
  for (const [degrees, scale] of [[0, 1], [-32, 0.9], [32, 0.9], [-62, 0.75], [62, 0.75], [-90, 0.6], [90, 0.6]] as const) {
    const angle = ((degrees - 90) * Math.PI) / 180;
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 24; i++) {
        const t = i / 24;
        const along = t * length * scale;
        const across = side * Math.sin(t * Math.PI) * length * scale * 0.17;
        points.push([
          x + Math.cos(angle) * along - Math.sin(angle) * across,
          y + Math.sin(angle) * along + Math.cos(angle) * across,
          t > 0.7 ? '#ffe9a8' : GOLD,
        ]);
      }
    }
  }
  return points;
}

/** โคมลอย 8 ดวง ห่างกัน 0.38 วิ */
function lanterns(fireworks: Fireworks, scope: Scope) {
  const load = (name: string) => Object.assign(new Image(), { src: asset(`${name}.webp`) });
  const body = load('lantern-on');
  const glow = load('glow-lantern');
  const { width, height } = fireworks.size();
  for (let i = 0; i < 8; i++) {
    scope.timeout(() => {
      const x = width * (0.12 + ((i * 3) % 8) * 0.108);
      let y = height * 0.6;
      let age = 0;
      fireworks.add(() => {
        age += 1;
        y -= height * 0.0016;
        const at = x + Math.sin(age / 40 + i) * 10;
        for (const [art, size] of [[glow, 110], [body, 52]] as const) {
          if (art.complete) fireworks.context.drawImage(art, at - size / 2, y - size / 2, size, size);
        }
        return y > -60;
      });
    }, i * 380);
  }
}

/* เวลาที่พลุปิดท้ายแต่ละแบบจบ (มิลลิวินาที) ปุ่มเปิดการ์ดรอจนถึงตอนนั้น */
const ENDS: Record<Gift['finale'], number> = { name: 9000, lotus: 8500, dud: 9500 };

/** คืนเวลาที่พลุปิดท้ายจบ */
export function runFinale(gift: Gift, fireworks: Fireworks, scope: Scope, say: (text: string) => void) {
  const at = (ms: number, fn: () => void) => scope.timeout(fn, ms);

  const finales: Record<Gift['finale'], () => void> = {
    name() {
      at(4300, () => {
        const { width, height } = fireworks.size();
        fireworks.rocket(width * 0.24, height * 0.3, (x, y) => fireworks.burst(x, y, 0.75));
        fireworks.rocket(width * 0.76, height * 0.34, (x, y) => fireworks.burst(x, y, 0.75));
      });
      at(6600, async () => {
        const { width, height } = fireworks.size();
        const center = { x: width / 2, y: height * 0.37 };
        const points = await namePoints(gift.name, width, center.y);
        if (!scope.disposed) fireworks.formation(points, center);
      });
    },
    lotus() {
      at(4300, () => {
        const { width, height } = fireworks.size();
        const center = { x: width / 2, y: height * 0.42 };
        fireworks.formation(lotusPoints(center.x, center.y, width * 0.34), center);
      });
      at(5600, () => lanterns(fireworks, scope));
    },
    dud() {
      at(4300, () => {
        const { width, height } = fireworks.size();
        fireworks.rocket(width / 2, height * 0.32, (x, y) => {
          fireworks.dud(x, y);
          say('อ้าว... พลุด้าน');
        });
      });
      at(7000, () => {
        say('ล้อเล่น!');
        const { width, height } = fireworks.size();
        for (let i = 0; i < 9; i++) {
          at(i * 170, () => fireworks.burst(width * (0.15 + ((i * 4) % 9) * 0.0875), height * (0.24 + (i % 3) * 0.08), 0.55));
        }
      });
      at(9500, () => say(''));
    },
  };
  finales[gift.finale]();
  return ENDS[gift.finale];
}
