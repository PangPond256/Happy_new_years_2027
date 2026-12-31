import type { Gift } from '../../shared/types.ts';

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => ENTITIES[c]!);

/** ชื่อที่ขึ้นใน chat ต้องไม่เฉลยว่าเป็นเกมแฮก ยกเว้นของพ่อแม่ */
export const pageTitle = (gift: Gift) =>
  gift.who === 'family' ? 'เกมอวยพรปีใหม่' : `มีซองแดงถึง ${gift.name}`;

export function renderPage(template: string, gift: Gift): string {
  const title = escapeHtml(pageTitle(gift));
  return template.replace(
    /<title>[^<]*<\/title>/,
    () => `<title>${title}</title>\n    <meta property="og:title" content="${title}" />`,
  );
}
