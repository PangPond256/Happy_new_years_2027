export function nickname(seconds: number): string {
  if (seconds < 35) return 'แฮกเกอร์มือไฟ';
  if (seconds < 60) return 'ช่างซ่อมสายชิล';
  return 'แฮกเกอร์สายนอน';
}

/** สุ่มใบใหม่ ห้ามซ้ำใบล่าสุด */
export function nextFortune(list: string[], last: string, random: () => number = Math.random): string {
  const pool = list.filter((f) => f !== last);
  return pool[Math.floor(random() * pool.length)] ?? last;
}

export const ZODIAC = [
  ['rat', 'ชวด', 'เก็บเงินเก่งขึ้น เริ่มจากค่าชานม'],
  ['ox', 'ฉลู', 'เหนื่อยน้อยลง แต่ได้ผลเท่าเดิม'],
  ['tiger', 'ขาล', 'กล้าพูดเรื่องค้างใจ แล้วโล่ง'],
  ['rabbit', 'เถาะ', 'มีคนเลี้ยงข้าวบ่อยกว่าปีก่อน'],
  ['naga', 'มะโรง', 'คิดการใหญ่ได้ มีคนพร้อมช่วย'],
  ['snake', 'มะเส็ง', 'คนที่เงียบไป จะทักกลับมาก่อน'],
  ['horse', 'มะเมีย', 'ได้เที่ยวไกล และได้พักจริงๆ'],
  ['goat', 'มะแม', 'ปีนี้เป็นปีของคุณ ยิ้มไว้เลย'],
  ['monkey', 'วอก', 'ไอเดียแปลกๆ ปีนี้ใช้ได้จริง'],
  ['rooster', 'ระกา', 'ตื่นเช้าไหวกว่าที่เคย'],
  ['dog', 'จอ', 'คนข้างๆ คือโชคดีที่สุด'],
  ['pig', 'กุน', 'กินอิ่ม นอนหลับ ใจเบา'],
] as const;
