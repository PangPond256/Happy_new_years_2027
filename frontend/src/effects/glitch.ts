/**
 * กลิตช์ตามค่า power 0–1 (คูณด้วยค่า glitch ของผู้รับ)
 * วาดบน canvas ใสที่ซ้อนเหนือฉาก เฉพาะแถบที่ฉีก ช่วงพักจะเห็นฉากจริงตามปกติ
 */
const FRAME = 95;
const DIM: Record<string, number> = { day: 0, night: 0.08, hack: 0.34, dark: 0.45 };
const BLOCKS = ['#35e6ffaa', '#ff2d55bb', '#ffffff77', '#0a0004cc'];
const random = (min: number, max: number) => min + Math.random() * (max - min);
const surface = (width: number, height: number) => Object.assign(document.createElement('canvas'), { width, height });

export interface Glitch {
  /** every = พักคงที่ระหว่างช่วง (ms) */
  start(power: number, every?: number): Promise<void>;
  set(power: number): void;
  burst(): void;
  refresh(): void;
  stop(): void;
}

export function createGlitch(canvas: HTMLCanvasElement, scene: HTMLElement, strength: number, enabled: boolean): Glitch {
  const context = canvas.getContext('2d')!;
  let power = 0;
  let every = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;
  let layers: { ratio: number; red: HTMLCanvasElement; cyan: HTMLCanvasElement } | null = null;

  const clear = () => context.clearRect(0, 0, canvas.width, canvas.height);

  function drawImage(target: CanvasRenderingContext2D, image: HTMLImageElement, frame: DOMRect, ratio: number) {
    const rect = image.getBoundingClientRect();
    const x = (rect.left - frame.left) * ratio;
    const y = (rect.top - frame.top) * ratio;
    const w = rect.width * ratio;
    const height = rect.height * ratio;
    if (image.classList.contains('layer') || image.classList.contains('scanlines')) {
      const scale = Math.max(w / image.naturalWidth, height / image.naturalHeight);
      const sw = w / scale;
      const sh = height / scale;
      target.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, w, height);
      return;
    }
    const dim = image.classList.contains('body') ? DIM[scene.dataset.mood ?? ''] : 0;
    if (!dim) return target.drawImage(image, x, y, w, height);
    const box = surface(Math.ceil(w), Math.ceil(height));
    const tint = box.getContext('2d')!;
    tint.drawImage(image, 0, 0, w, height);
    tint.globalCompositeOperation = 'source-atop';
    tint.fillStyle = `rgb(0 0 0 / ${dim})`;
    tint.fillRect(0, 0, box.width, box.height);
    target.drawImage(box, x, y);
  }

  /** ถ่ายฉากเป็น 3 ชุด: ภาพเต็ม ช่องแดง ช่องฟ้า */
  async function snapshot(ticket: number) {
    const images = [...scene.querySelectorAll('img')]
      .filter((image) => !image.closest('.lantern') && !image.classList.contains('alarm'));
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
    if (ticket !== run) return;
    const frame = scene.getBoundingClientRect();
    if (!frame.width || !frame.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(frame.width * ratio);
    canvas.height = Math.round(frame.height * ratio);
    const full = surface(canvas.width, canvas.height);
    const target = full.getContext('2d')!;
    for (const image of images) {
      if (!image.naturalWidth) continue;
      target.globalCompositeOperation = image.matches('.moon-glow, .eye') ? 'screen' : 'source-over';
      drawImage(target, image, frame, ratio);
    }
    const channel = (color: string) => {
      const copy = surface(full.width, full.height);
      const paint = copy.getContext('2d')!;
      paint.drawImage(full, 0, 0);
      paint.globalCompositeOperation = 'multiply';
      paint.fillStyle = color;
      paint.fillRect(0, 0, copy.width, copy.height);
      return copy;
    };
    layers = { ratio, red: channel('#f00'), cyan: channel('#0ff') };
  }

  function paint() {
    clear();
    if (!layers) return;
    const { ratio, red, cyan } = layers;
    const { width, height } = canvas;
    const split = (1.5 + power * 3.5) * ratio;
    for (let i = 0; i < Math.floor(3 + power * 16); i++) {
      const y = Math.floor(random(0.1, 0.92) * height);
      const band = Math.floor(random(3, 26) * ratio);
      const x = random(-1, 1) * (7 + power * 38) * ratio;
      context.save();
      context.beginPath();
      context.rect(0, y, width, band);
      context.clip();
      context.fillStyle = '#000';
      context.fillRect(0, y, width, band);
      context.globalCompositeOperation = 'lighter';
      context.drawImage(red, x - split, 0);
      context.drawImage(cyan, x + split, 0);
      context.restore();
    }
    for (let i = 0; i < Math.floor(power * 26); i++) {
      context.fillStyle = BLOCKS[i % BLOCKS.length]!;
      context.fillRect(random(0, width), random(0.12, 0.9) * height, random(5, 70) * ratio, random(2, 7) * ratio);
    }
    if (power > 0.5) {
      context.fillStyle = '#0003';
      for (let y = 0; y < height; y += 3 * ratio) context.fillRect(0, y, width, ratio);
    }
  }

  function burst(frames = Math.floor(3 + power * 4)) {
    clearTimeout(timer);
    if (power <= 0) return clear();
    if (frames <= 0) {
      clear();
      const rest = every || (power > 0.6 ? random(400, 900) : random(1100, 2600));
      timer = setTimeout(burst, rest);
      return;
    }
    paint();
    timer = setTimeout(() => burst(frames - 1), FRAME);
  }

  function stop() {
    run += 1;
    clearTimeout(timer);
    power = 0;
    layers = null;
    clear();
  }

  const set = (value: number) => { power = Math.min(1, value) * strength; };

  return {
    stop,
    set,
    async start(value, rest = 0) {
      stop();
      if (!enabled) return;
      const ticket = run;
      set(value);
      every = rest;
      await snapshot(ticket);
      if (ticket !== run) return;
      if (every) timer = setTimeout(burst, every);
      else burst();
    },
    burst: () => { if (layers) burst(); },
    refresh: () => { if (layers) void snapshot(run); },
  };
}
