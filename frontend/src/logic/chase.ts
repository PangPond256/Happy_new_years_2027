/** กติกาไล่บั๊ก (ไม่มี DOM จึงทดสอบได้) */
export interface Bug {
  id: number;
  lantern: number;
  home: number | null; // โคมที่จองไว้ตอนตัวสุดท้ายหนี
  caught: boolean;
}

export type TapResult = 'ignored' | 'fled' | 'caught' | 'cleared';

export function createChase(flee: number, random: () => number = Math.random) {
  const bugs: Bug[] = Array.from({ length: 6 }, (_, id) => ({ id, lantern: id, home: null, caught: false }));
  const alive = () => bugs.filter((b) => !b.caught);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]!;
  let fleeLeft = flee;

  return {
    bugs,
    caughtCount: () => 6 - alive().length,

    hop() {
      const pool = alive();
      if (pool.length < 2) return;
      const a = pick(pool);
      const b = pick(pool.filter((x) => x !== a));
      [a.lantern, b.lantern] = [b.lantern, a.lantern];
    },

    tap(id: number): TapResult {
      const bug = bugs[id];
      if (!bug || bug.caught) return 'ignored';
      if (alive().length === 1 && fleeLeft > 0) {
        fleeLeft -= 1;
        bug.home ??= bug.lantern;
        bug.lantern = pick([0, 1, 2, 3, 4, 5].filter((l) => l !== bug.lantern));
        return 'fled';
      }
      bug.caught = true;
      return alive().length ? 'caught' : 'cleared';
    },
  };
}
