import type { Gift } from '../../shared/types.ts';

const isText = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** คืนรายชื่อฟิลด์ที่ผิด ว่าง = ใช้ได้ */
export function findGiftErrors(value: unknown): string[] {
  const g = (value ?? {}) as Partial<Gift>;
  const t = (g.tuning ?? {}) as Partial<Gift['tuning']>;
  const checks: Record<string, boolean> = {
    who: ['talk', 'family', 'kids'].includes(g.who as string),
    name: isText(g.name) && g.name !== '',
    from: isText(g.from),
    zodiac: Number.isInteger(g.zodiac) && g.zodiac! >= 0 && g.zodiac! <= 11,
    message: isText(g.message),
    note: isText(g.note),
    finale: ['name', 'lotus', 'dud'].includes(g.finale as string),
    fontSize: isNum(g.fontSize),
    'tuning.hop': isNum(t.hop) && t.hop! >= 300,
    'tuning.flee': isNum(t.flee),
    'tuning.tap': isNum(t.tap) && t.tap! > 0,
    'tuning.glitch': isNum(t.glitch),
    fortunes: Array.isArray(g.fortunes) && g.fortunes.every(isText),
  };
  return Object.keys(checks).filter((key) => !checks[key]);
}
