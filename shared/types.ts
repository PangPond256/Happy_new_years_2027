/** สัญญาข้อมูลระหว่าง backend กับ frontend (spec หัวข้อ 12) */
export type Audience = 'talk' | 'family' | 'kids';
export type Finale = 'name' | 'lotus' | 'dud';

export interface Tuning {
  hop: number; // บั๊กย้ายโคมทุกกี่ ms
  flee: number; // ตัวสุดท้ายหนีกี่ครั้ง
  tap: number; // แฮกกลับได้กี่ % ต่อแตะ
  glitch: number; // ตัวคูณความแรงกลิตช์
}

export interface Gift {
  who: Audience;
  name: string;
  from: string;
  zodiac: number; // 0 = ชวด ... 11 = กุน
  message: string;
  note: string;
  finale: Finale;
  fontSize: number;
  tuning: Tuning;
  fortunes: string[];
}
