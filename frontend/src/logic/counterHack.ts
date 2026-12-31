export const COMMANDS = [
  ['trace old_year_2569', 'FOUND'],
  ['open backdoor --tail', 'OK'],
  ['unlock new_year_2570', 'ONLINE'],
  ['start lanterns.service', '6/6'],
  ['decrypt horse.heart', 'DONE'],
  ['sudo hug old_year_2569', 'ACCEPTED'],
] as const;

const STEP = 100 / COMMANDS.length;
const EPSILON = 1e-6;

export function createCounterHack(tapPower: number) {
  let goat = 0;
  let horse = 35;
  let done = 0;

  return {
    get goat() { return goat; },
    get horse() { return horse; },
    get done() { return done; },
    /** สัดส่วนของคำสั่งปัจจุบันที่พิมพ์แล้ว 0-1 */
    get typed() { return done === COMMANDS.length ? 0 : (goat - done * STEP) / STEP; },

    /** คืน true เมื่อแตะครั้งนี้ทำให้จบ 1 คำสั่ง */
    tap(): boolean {
      if (done === COMMANDS.length) return false;
      const end = (done + 1) * STEP;
      goat = Math.min(end, goat + tapPower);
      horse = Math.max(0, horse - 1.1);
      if (goat < end - EPSILON) return false;
      done += 1;
      if (done === COMMANDS.length) horse = 0;
      return true;
    },

    /** เรียกทุก 120 ms ที่ไม่มีการแตะ */
    decay() {
      if (done === COMMANDS.length) return;
      goat = Math.max(done * STEP, goat - 0.25);
      horse = Math.min(88, horse + 0.5);
    },
  };
}
