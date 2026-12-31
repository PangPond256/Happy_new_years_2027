import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { createGiftRepository } from '../src/giftRepository.ts';
import { pageTitle, renderPage } from '../src/page.ts';

const gifts = createGiftRepository(path.resolve(import.meta.dirname, '../data'));

test('ข้อมูลตัวอย่างทั้งสามถูกต้อง', async () => {
  for (const who of ['talk', 'family', 'kids']) assert.equal((await gifts.find(`demo-${who}`))?.who, who);
});

test('token แปลกปลอมหาไม่เจอ', async () => {
  assert.equal(await gifts.find('../../package'), null);
});

test('ชื่อหน้าไม่เฉลยเกม และ escape ชื่อ', async () => {
  const talk = (await gifts.find('demo-talk'))!;
  assert.equal(pageTitle((await gifts.find('demo-family'))!), 'เกมอวยพรปีใหม่');
  assert.ok(!renderPage('<title>x</title>', { ...talk, name: '<script>' }).includes('<script>'));
});

test('API ตอบ 200 / 404 พร้อม noindex', async () => {
  const server = createApp(gifts, '.').listen(0);
  const { port } = server.address() as { port: number };
  const ok = await fetch(`http://localhost:${port}/api/gifts/demo-talk`);
  const missing = await fetch(`http://localhost:${port}/api/gifts/nobody-here`);
  server.close();
  assert.equal(ok.status, 200);
  assert.equal(missing.status, 404);
  assert.match(ok.headers.get('x-robots-tag')!, /noindex/);
});
