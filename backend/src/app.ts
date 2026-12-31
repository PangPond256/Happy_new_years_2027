import { readFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import type { GiftRepository } from './giftRepository.ts';
import { renderPage } from './page.ts';

export function createApp(gifts: GiftRepository, webDir: string) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/api/gifts/:token', async (req, res) => {
    const gift = await gifts.find(req.params.token);
    res.set('Cache-Control', 'no-store');
    if (!gift) return void res.status(404).json({ error: 'not_found' });
    res.json(gift);
  });

  app.get('/g/:token', async (req, res) => {
    const gift = await gifts.find(req.params.token);
    if (!gift) return void res.status(404).send('ไม่พบซองแดงนี้');
    const template = await readFile(path.join(webDir, 'index.html'), 'utf8');
    res.type('html').send(renderPage(template, gift));
  });

  app.use(express.static(webDir, { index: false }));
  return app;
}
