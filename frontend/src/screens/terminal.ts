/** เทอร์มินัลจำลอง: แสดงข้อความล้วนๆ ไม่ได้รันคำสั่งจริง */
import { h } from '../core/dom.ts';

export function addLine(terminal: HTMLElement, command = '') {
  const text = h('span', '', command);
  const row = h('div', '', text);
  terminal.append(row);
  while (terminal.children.length > 8) terminal.firstElementChild!.remove();
  return {
    type: (value: string) => { text.textContent = value; },
    result: (value: string, tone: string) => row.append(h('b', tone, value)),
  };
}
