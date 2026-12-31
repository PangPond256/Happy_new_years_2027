import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createChase } from '../src/logic/chase.ts';
import { COMMANDS, createCounterHack } from '../src/logic/counterHack.ts';
import { nextFortune, nickname } from '../src/logic/rules.ts';

test('บั๊กตัวสุดท้ายหนีครบแล้วจับติด', () => {
  const game = createChase(2);
  for (let id = 0; id < 5; id++) assert.equal(game.tap(id), 'caught');
  assert.equal(game.tap(5), 'fled');
  assert.equal(game.tap(5), 'fled');
  assert.equal(game.tap(5), 'cleared');
});

test('บั๊กที่หนีแล้วยังจำโคมเดิมไว้ให้สว่าง', () => {
  const game = createChase(2);
  for (let id = 0; id < 5; id++) game.tap(id);
  game.tap(5);
  game.tap(5);
  assert.equal(game.bugs[5]!.home, 5);
});

test('สลับโคมแล้วบั๊กไม่ซ้อนกัน', () => {
  const game = createChase(0);
  for (let i = 0; i < 100; i++) game.hop();
  assert.equal(new Set(game.bugs.map((b) => b.lantern)).size, 6);
});

test('หยุดแตะแล้วคำสั่งที่เสร็จไม่หาย และม้าไม่เกิน 88', () => {
  const game = createCounterHack(5);
  while (game.done < 1) game.tap();
  for (let i = 0; i < 500; i++) game.decay();
  assert.equal(game.done, 1);
  assert.ok(Math.abs(game.goat - 100 / 6) < 1e-6);
  assert.equal(game.horse, 88);
});

test('แฮกกลับจบได้ ม้าเหลือ 0', () => {
  const game = createCounterHack(2.3);
  let taps = 0;
  while (game.done < COMMANDS.length) { game.tap(); taps++; }
  assert.equal(taps, 48);
  assert.equal(game.horse, 0);
});

test('ฉายาตามเวลา', () => {
  assert.equal(nickname(34.9), 'แฮกเกอร์มือไฟ');
  assert.equal(nickname(35), 'ช่างซ่อมสายชิล');
  assert.equal(nickname(60), 'แฮกเกอร์สายนอน');
});

test('เซียมซีไม่ซ้ำใบล่าสุด', () => {
  for (let i = 0; i < 50; i++) assert.notEqual(nextFortune(['a', 'b'], 'a'), 'a');
});
