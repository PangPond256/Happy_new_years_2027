import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Gift } from '../../shared/types.ts';
import { findGiftErrors } from './validate.ts';

const TOKEN = /^[a-z0-9-]{8,64}$/;

/** หนึ่งคน หนึ่งลิงก์ หนึ่งไฟล์ข้อมูล */
export function createGiftRepository(dir: string) {
  return {
    async find(token: string): Promise<Gift | null> {
      if (!TOKEN.test(token)) return null; // กัน path traversal
      let raw: string;
      try {
        raw = await readFile(path.join(dir, `${token}.json`), 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
      }
      const data: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''));
      const errors = findGiftErrors(data);
      if (errors.length) throw new Error(`${token}.json ผิดที่: ${errors.join(', ')}`);
      return data as Gift;
    },
  };
}

export type GiftRepository = ReturnType<typeof createGiftRepository>;
