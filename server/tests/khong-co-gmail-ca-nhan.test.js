/**
 * MÃ NGUỒN KHÔNG CHỨA ĐỊA CHỈ GMAIL CÁ NHÂN (ND-137)
 *
 * Kho để công khai: địa chỉ email thật viết trong chú thích (làm ví dụ cấu hình) là lộ thông tin
 * cá nhân — ai đọc mã cũng thấy, máy dò email thu về. Ví dụ cấu hình dùng địa chỉ mẫu
 * (`@donvi.example`). Chỉ cho phép hộp thư chung của dự án (allow-list, luật 5).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const THU_MUC = ['server/src', 'src'];
const DUOC_PHEP = new Set(['hopthuanninhso@gmail.com']); // hộp thư chung của dự án

function* duyet(d) {
  for (const ten of readdirSync(d)) {
    const p = join(d, ten);
    if (statSync(p).isDirectory()) yield* duyet(p);
    else if (/\.(js|ts|tsx|mjs|cjs)$/.test(ten)) yield p;
  }
}

test('server/src và src không chứa địa chỉ Gmail ngoài hộp thư chung của dự án', () => {
  const vi = [];
  for (const t of THU_MUC) {
    for (const p of duyet(join(GOC, t))) {
      const ds = readFileSync(p, 'utf8').match(/[A-Za-z0-9._%+-]+@gmail\.com/gi) || [];
      for (const e of ds) if (!DUOC_PHEP.has(e.toLowerCase())) vi.push(`${p.slice(GOC.length + 1)}: ${e.replace(/^(.{3}).*@/, '$1***@')}`);
    }
  }
  assert.deepEqual(vi, [], 'có địa chỉ Gmail cá nhân trong mã nguồn công khai');
});
