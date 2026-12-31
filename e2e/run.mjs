// เล่นเกมจนจบบนเครื่องจำลอง:  npm run e2e  หรือเลือกเครื่อง  npm run e2e -- samsung
// ครั้งแรกบนคอมเครื่องใหม่ต้องโหลดเบราว์เซอร์ก่อน:  npx playwright install chromium webkit firefox
import { execSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, rmdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import pw from 'playwright';

const project = path.resolve(import.meta.dirname, '..');
const only = process.argv[2];
const shots = path.join(import.meta.dirname, 'shots');
const PORT = 3217; // ไม่ชนกับ npm start ที่พอร์ต 3000
const BASE = `http://localhost:${PORT}`;
const STATIC_PORT = 3218;

await rm(shots, { recursive: true, force: true });
await mkdir(shots, { recursive: true });

/* build ใหม่ทุกครั้ง จะได้ทดสอบโค้ดล่าสุด */
const run = (command) => execSync(command, { cwd: project, stdio: ['ignore', 'ignore', 'inherit'] });
run('npm run build');
const exported = path.join(project, 'export/demo-talk');
const keepExport = existsSync(exported);
run('npm run export -- demo-talk');

const app = spawn(process.execPath, ['--import', 'tsx', 'backend/src/server.ts'], {
  cwd: project, env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'],
});
process.on('exit', () => app.kill());
for (let i = 0; ; i++) {
  if (app.exitCode !== null || i > 100) throw new Error(`เปิดเซิร์ฟเวอร์ทดสอบที่พอร์ต ${PORT} ไม่ได้`);
  try { if ((await fetch(`${BASE}/g/demo-talk`)).ok) break; } catch { /* ยังไม่พร้อม */ }
  await new Promise((done) => setTimeout(done, 200));
}

/* เว็บฝากไฟล์จำลอง วางไว้ใต้โฟลเดอร์ย่อย เพื่อจับ path ที่ไม่ใช่ relative */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const staticServer = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  if (!url.startsWith('/sub/')) return res.writeHead(404).end();
  const file = path.join(exported, url.slice(5) || 'index.html');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(STATIC_PORT);

const d = pw.devices;
const DEVICES = [
  ['iphone-se', 'webkit', d['iPhone SE (3rd gen)']],
  ['iphone-13', 'webkit', d['iPhone 13']],
  ['iphone-15-pro-max', 'webkit', d['iPhone 15 Pro Max']],
  ['samsung-s9plus', 'chromium', d['Galaxy S9+']],
  ['samsung-s24', 'chromium', d['Galaxy S24']],
  ['android-360x640', 'chromium', { ...d['Galaxy S8'], viewport: { width: 360, height: 640 } }],
  ['pc-chrome', 'chromium', { viewport: { width: 1366, height: 768 } }],
  ['pc-safari-engine', 'webkit', { viewport: { width: 1440, height: 900 } }],
  ['pc-firefox', 'firefox', { viewport: { width: 1280, height: 720 } }],
];

const browsers = {};
const results = [];

async function open(engine, options, url, extra = {}) {
  browsers[engine] ??= await pw[engine].launch();
  const context = await browsers[engine].newContext({ ...options, reducedMotion: 'no-preference', ...extra });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()} ${m.location().url}`); });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => {
    window.__sounds = 0;
    for (const C of [window.OscillatorNode, window.AudioBufferSourceNode]) {
      if (!C) continue;
      const start = C.prototype.start;
      C.prototype.start = function (...args) { window.__sounds += 1; return start.apply(this, args); };
    }
  });
  await page.goto(url);
  return { context, page, problems };
}

const state = (page) => page.evaluate(() => document.getElementById('app').dataset.state);
const waitState = (page, name, ms = 30000) => page.waitForFunction((n) => document.getElementById('app').dataset.state === n, name, { timeout: ms });

/** ปุ่มที่เห็นต้องอยู่ในจอและไม่มีอะไรบัง */
const covered = (page) => page.evaluate(() => [...document.querySelectorAll('button:not(.bug)')]
  .filter((b) => b.checkVisibility({ visibilityProperty: true }))
  .filter((b) => {
    const r = b.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || !(hit && b.contains(hit));
  }).map((b) => b.textContent || b.ariaLabel || 'button'));

async function play(label, engine, options, who, url) {
  const { context, page, problems } = await open(engine, options, url);
  const touch = !!options.hasTouch;
  const shot = (n) => page.screenshot({ path: path.join(shots, `${label}-${who}-${n}.png`) });
  const press = async (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const tapOn = async (locator) => {
    await locator.waitFor({ state: 'visible' });
    if (touch) await locator.tap(); else await locator.click();
  };
  const check = async (where) => {
    const bad = await covered(page);
    if (bad.length) problems.push(`${where}: ปุ่มถูกบัง/ล้นจอ ${bad.join(' | ')}`);
  };
  try {
    await page.locator('.envelope').waitFor();
    await page.waitForTimeout(700);
    await check('envelope'); await shot('1-envelope');
    await tapOn(page.getByRole('button', { name: 'แกะซอง' }));

    await waitState(page, 'horse');
    await page.waitForTimeout(2600);
    await check('horse'); await shot('2-horse');
    await tapOn(page.getByRole('button', { name: 'เรียกแพะไฟมาช่วย' }));

    await waitState(page, 'chase');
    await page.waitForTimeout(500);
    await check('chase'); await shot('3-chase');
    let taps = 0;
    while ((await state(page)) === 'chase' && taps < 120) {
      const bug = page.locator('.bug:not(.caught)').first();
      if (!(await bug.count())) { await page.waitForTimeout(300); continue; }
      const box = await bug.boundingBox();
      if (box) await press(box.x + box.width / 2, box.y + box.height / 2);
      taps += 1;
      await page.waitForTimeout(120);
    }
    await waitState(page, 'counter', 10000);
    await page.waitForTimeout(500);
    await check('counter'); await shot('4-counter');
    const mash = await page.locator('.mash').boundingBox();
    for (let i = 0; i < 300 && (await state(page)) === 'counter'; i++) {
      await press(mash.x + mash.width / 2, mash.y + mash.height / 2);
      await page.waitForTimeout(30);
    }
    await waitState(page, 'sky', 10000);
    const entered = Date.now();
    const openCard = page.locator('.sky-dock .primary');
    await page.waitForTimeout(1500);
    if (await openCard.isVisible()) problems.push('sky: ปุ่มเปิดการ์ดโผล่ก่อนพลุจบ');

    /* สามท่าบนท้องฟ้า และสามปุ่ม */
    const { width, height } = page.viewportSize();
    const x = width / 2, y = height * 0.33;
    await press(x, y);
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
    await page.mouse.move(x, y + 60); await page.mouse.down(); await page.mouse.move(x, y - 60, { steps: 6 }); await page.mouse.up();
    for (const name of ['พลุดอกไม้', 'ไฟพะเนียง', 'ตะไล']) await tapOn(page.getByRole('button', { name }));
    await check('sky'); await shot('5-sky-gestures');

    // ภาพพลุปิดท้าย
    const peak = { talk: 7900, family: 7000, kids: 5900 }[who];
    await page.waitForTimeout(Math.max(0, peak - (Date.now() - entered)));
    await shot('6-finale');
    if (who === 'kids') {
      await page.waitForTimeout(Math.max(0, 7600 - (Date.now() - entered)));
      await shot('6b-kidding');
    }
    await openCard.waitFor({ state: 'visible', timeout: 12000 });
    const shownAt = (Date.now() - entered) / 1000;
    await check('sky-end'); await shot('7-sky-open');
    await tapOn(openCard);

    await waitState(page, 'blessing');
    await page.waitForTimeout(2800);
    await check('blessing'); await shot('8-card');
    const overflow = await page.locator('.card').evaluate((c) => c.scrollHeight - c.clientHeight);
    if (overflow > 1) problems.push(`blessing: การ์ดล้น ${overflow}px`);
    const fortune = page.locator('.slip p');
    const before = await fortune.textContent();
    await tapOn(page.getByRole('button', { name: 'เขย่าเซียมซีอีกใบ' }));
    await page.waitForTimeout(1100);
    if ((await fortune.textContent()) === before) problems.push('blessing: เขย่าแล้วคำพรไม่เปลี่ยน');

    await tapOn(page.getByRole('button', { name: 'กลับไปจุดพลุ' }));
    await waitState(page, 'sky');
    await page.waitForTimeout(1000);
    if (!(await openCard.isVisible())) problems.push('sky รอบสอง: ต้องรอปุ่มอีก');

    const sounds = await page.evaluate(() => window.__sounds);
    const hasAudio = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
    if (hasAudio && !sounds) problems.push('ไม่มีการสั่งเล่นเสียง');
    results.push({ label, who, ok: !problems.length, taps, shownAt, sounds: hasAudio ? sounds : 'ไม่มี Web Audio', problems });
  } catch (error) {
    await shot('fail').catch(() => {});
    results.push({ label, who, ok: false, problems: [...problems, `${await state(page).catch(() => '?')}: ${error.message.split('\n')[0]}`] });
  }
  await context.close();
  console.log(JSON.stringify(results.at(-1)));
}

/** ปุ่มข้าม ปุ่มเสียง โหมดลดการเคลื่อนไหว ลิงก์ผิด */
async function extras(label, engine, options) {
  const problems = [];
  const a = await open(engine, options, `${BASE}/g/demo-talk`);
  await a.page.getByRole('button', { name: 'แกะซอง' }).click();
  await waitState(a.page, 'horse');
  await a.page.getByRole('button', { name: 'เปิดปิดเสียง' }).click();
  const muted = await a.page.evaluate(() => window.__sounds);
  for (const next of ['chase', 'counter', 'sky']) {
    await a.page.getByRole('button', { name: 'ข้าม' }).click();
    await waitState(a.page, next);
  }
  await a.page.waitForTimeout(2000);
  if ((await a.page.evaluate(() => window.__sounds)) !== muted) problems.push('ปิดเสียงแล้วยังมีเสียง');
  problems.push(...a.problems);
  await a.context.close();

  const b = await open(engine, options, `${BASE}/g/demo-family`, { reducedMotion: 'reduce' });
  await b.page.getByRole('button', { name: 'แกะซอง' }).click();
  await waitState(b.page, 'horse');
  for (const next of ['chase', 'counter', 'sky']) {
    await b.page.getByRole('button', { name: 'ข้าม' }).click();
    await waitState(b.page, next);
  }
  await b.page.waitForTimeout(900);
  if (!(await b.page.locator('.sky-dock .primary').isEnabled()) || !(await b.page.locator('.sky-dock .primary').isVisible())) problems.push('ลดการเคลื่อนไหว: ปุ่มการ์ดกดไม่ได้ทันที');
  /* ไม่จุดเอง แต่กดปุ่มแล้วต้องมีพลุ */
  const lit = () => b.page.evaluate(() => [...document.querySelectorAll('canvas.fireworks')]
    .some((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 40)));
  await b.page.waitForTimeout(2500);
  if (await lit()) problems.push('ลดการเคลื่อนไหว: พลุจุดเอง');
  for (const name of ['พลุดอกไม้', 'ไฟพะเนียง', 'ตะไล']) await b.page.getByRole('button', { name }).click();
  await b.page.waitForTimeout(600);
  if (!(await lit())) problems.push('ลดการเคลื่อนไหว: กดปุ่มแล้วไม่มีพลุ');
  problems.push(...b.problems);
  await b.context.close();

  const c = await open(engine, options, `${BASE}/g/no-such-gift-000`);
  if (!(await c.page.content()).includes('ไม่พบซองแดงนี้')) problems.push('ลิงก์ผิดไม่แจ้ง');
  await c.context.close();
  results.push({ label, who: 'extras', ok: !problems.length, problems });
  console.log(JSON.stringify(results.at(-1)));
}

/* ทีละเครื่อง สามชุดพร้อมกัน */
for (const [label, engine, options] of DEVICES) {
  if (only && !label.includes(only)) continue;
  browsers[engine] ??= await pw[engine].launch();
  await Promise.all(['talk', 'family', 'kids'].map((who) => play(label, engine, options, who, `${BASE}/g/demo-${who}`)));
  await extras(label, engine, options);
}
if (!only) {
  await play('export-iphone', 'webkit', d['iPhone 13'], 'talk', `http://localhost:${STATIC_PORT}/sub/`);
  await play('export-samsung', 'chromium', d['Galaxy S24'], 'talk', `http://localhost:${STATIC_PORT}/sub/`);
}
for (const browser of Object.values(browsers)) await browser.close();
staticServer.close();
app.kill();
if (!keepExport) {
  await rm(exported, { recursive: true, force: true });
  await rmdir(path.dirname(exported)).catch(() => {});
}
console.log(`SUMMARY ${results.filter((r) => r.ok).length}/${results.length} ผ่าน`);
if (!results.length) console.log(`ไม่มีเครื่องที่ชื่อมีคำว่า ${only}`);
if (!results.length || results.some((r) => !r.ok)) process.exitCode = 1;
