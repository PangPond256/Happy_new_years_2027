import path from 'node:path';
import { createApp } from './app.ts';
import { createGiftRepository } from './giftRepository.ts';

const root = path.resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT ?? 3000);
const gifts = createGiftRepository(process.env.DATA_DIR ?? path.join(root, 'data'));

createApp(gifts, path.resolve(root, '../frontend/dist')).listen(port, () => {
  console.log(`http://localhost:${port}/g/demo-talk`);
});
