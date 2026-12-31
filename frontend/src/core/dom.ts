/** สร้าง element แบบสั้น ข้อความใส่ผ่าน textContent เสมอ */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.append(...children);
  return el;
}

export function button(className: string, label: string, onClick: () => void) {
  const el = h('button', className, label);
  el.type = 'button';
  el.addEventListener('click', onClick);
  return el;
}

// BASE_URL เป็น ./ ตอนส่งออกเป็นเว็บนิ่ง จะได้วางไว้โฟลเดอร์ไหนก็ได้
export const asset = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`;

export const preload = (...paths: string[]) => paths.forEach((path) => { new Image().src = asset(path); });

export function image(path: string, className = '') {
  const el = h('img', className);
  el.src = asset(path);
  el.alt = '';
  el.draggable = false;
  return el;
}

export const vibrate = (ms: number) => navigator.vibrate?.(ms);
