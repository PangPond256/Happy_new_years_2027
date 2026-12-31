// สร้างลิงก์ใหม่ที่เดาไม่ได้:  npm run new-link -- talk
import { randomBytes } from 'node:crypto';
import { copyFile } from 'node:fs/promises';
import path from 'node:path';

const who = process.argv[2] ?? '';
if (!['talk', 'family', 'kids'].includes(who)) {
  console.error('ใช้: npm run new-link -- talk|family|kids');
  process.exit(1);
}
const dir = path.resolve(import.meta.dirname, '../data');
const token = `${who}-${randomBytes(9).toString('hex')}`;
await copyFile(path.join(dir, `demo-${who}.json`), path.join(dir, `${token}.json`));
console.log(`แก้ข้อความใน backend/data/${token}.json แล้วส่งลิงก์ /g/${token}`);
