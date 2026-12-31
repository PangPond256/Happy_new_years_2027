import type { Gift } from '../../shared/types.ts';
import { startApp } from './core/app.ts';
import './styles.css';

async function main() {
  const container = document.getElementById('app')!;
  const token = location.pathname.match(/^\/g\/([^/]+)/)?.[1] ?? 'demo-talk';
  try {
    // โฟลเดอร์ที่ส่งออกมีข้อมูลของคนเดียวใน data.json ส่วนแบบรันเซิร์ฟเวอร์ถาม API
    const response = await fetch(document.body.dataset.gift ?? `/api/gifts/${encodeURIComponent(token)}`);
    if (!response.ok) throw new Error(String(response.status));
    startApp(container, (await response.json()) as Gift);
  } catch (error) {
    console.error(error);
    container.textContent = 'เปิดซองไม่ได้ ลองรีเฟรชอีกครั้งนะ';
  }
}

void main();
