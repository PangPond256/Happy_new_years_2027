# งานวัดคืนข้ามปี

TypeScript ทั้งโปรเจกต์ · frontend: Vite + Canvas (ไม่ใช้ framework) · backend: Node + Express

## โครงสร้าง
```
shared/types.ts        รูปแบบข้อมูลที่สองฝั่งใช้ร่วมกัน
backend/
  src/                 server, API, ตรวจข้อมูล, ใส่ชื่อหน้าในลิงก์
  data/<token>.json    หนึ่งคน หนึ่งไฟล์
  scripts/new-link.ts  สร้างลิงก์ใหม่
  scripts/export.ts    ส่งออกเว็บนิ่งของคนเดียว
frontend/
  src/core/            state machine และตัวจัดการ timer ของแต่ละหน้า
  src/screens/         หน้าละไฟล์
  src/logic/           กติกาเกมล้วนๆ (มีเทสต์)
  src/effects/         ฉากเป็นชั้นภาพ กลิตช์ พลุ พลุปิดท้าย เสียง
  public/assets/       ภาพจริง (ฉาก {mood}-{layer}, ตัวละคร, บั๊ก, โคม, พลุ, 12 นักษัตร)
```

## ลำดับการทำงาน
`/g/<token>` → backend ส่งหน้าเว็บพร้อมชื่อ → frontend ดึง `/api/gifts/<token>` →
envelope → horse → chase → counter → sky → blessing

## คำสั่ง (Node 22)
| คำสั่ง | ทำอะไร |
|---|---|
| `npm install` | ติดตั้งครั้งแรก |
| `npm run dev` | พัฒนา เปิด http://localhost:5173/g/demo-talk |
| `npm run build` แล้ว `npm start` | รันจริงที่พอร์ต 3000 |
| `npm test` / `npm run typecheck` | ตรวจโค้ด |
| `npm run e2e` | เล่นจนจบบน iPhone, Samsung, คอม (จำลอง) ราว 12 นาที ภาพอยู่ใน `e2e/shots/` |
| `npm run e2e -- samsung` | เฉพาะเครื่องที่ชื่อมีคำนั้น (`iphone`, `samsung`, `android`, `pc`) |

ก่อนใช้ `e2e` ครั้งแรกบนคอมเครื่องใหม่: `npx playwright install chromium webkit firefox` (โหลดเบราว์เซอร์ทดสอบหลายร้อย MB)
| `npm run new-link -- talk` | สร้างลิงก์ใหม่ (`talk`, `family`, `kids`) |
| `npm run export -- <token>` | สร้าง `export/<token>/` เว็บนิ่งของคนเดียว |

เติม `?motion=full` ท้ายลิงก์เพื่อดูกลิตช์และพลุบนเครื่องที่ปิดภาพเคลื่อนไหว

## ก่อนส่ง
1. สร้างลิงก์จริงด้วย `new-link` แล้วแก้ชื่อ ข้อความ ผู้ส่ง และ `zodiac` (ค่าในไฟล์ demo เป็นตัวอย่าง)
2. เลือกทางส่ง (ลิงก์ localhost ส่งให้คนอื่นเปิดไม่ได้)
   - เว็บฝากไฟล์: `npm run export -- <token>` แล้วอัปโหลดโฟลเดอร์ `export/<token>/`
   - โฮสต์ที่รัน Node ได้: `npm run build` แล้ว `npm start` และลบ `backend/data/demo-*.json` บนเครื่องนั้น
3. เปิดจากแอปแชตบน iPhone และ Android แล้วเล่นจนจบ

## ยังไม่ตรง spec
- ตัดคำชวนไปเที่ยว (F15) ออกตามที่ตกลง
- ยังไม่มีควันประกอบพลุ
- ปุ่มข้ามข้ามทีละด่าน (spec ให้ข้ามจากม้าบุกไปการ์ด และจากด่านเกมไปพลุ)
- ตำแหน่งชิ้นต่างๆ จัดตามสัดส่วนจอ ไม่ได้ตรงพิกเซลตาม 390×844
