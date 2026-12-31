// ส่งออกเว็บนิ่งของคนเดียว ไม่มีข้อมูลคนอื่นติดไป:  npm run export -- <token>
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'vite';
import { createGiftRepository } from '../src/giftRepository.ts';
import { renderPage } from '../src/page.ts';

const root = path.resolve(import.meta.dirname, '../..');
const token = process.argv[2] ?? '';
const gift = await createGiftRepository(path.join(root, 'backend/data')).find(token);
if (!gift) {
  console.error('ใช้: npm run export -- <token>  (ชื่อไฟล์ใน backend/data ไม่ต้องมี .json)');
  process.exit(1);
}

const out = path.join(root, 'export', token);
await build({
  root: path.join(root, 'frontend'),
  base: './',
  logLevel: 'warn',
  build: { outDir: out, emptyOutDir: true },
});

const index = path.join(out, 'index.html');
const html = renderPage(await readFile(index, 'utf8'), gift).replace('<body>', '<body data-gift="./data.json">');
await writeFile(index, html);
await writeFile(path.join(out, 'data.json'), JSON.stringify(gift));
console.log(`พร้อมส่ง: export/${token}/  (อัปโหลดทั้งโฟลเดอร์ขึ้นเว็บฝากไฟล์)`);
