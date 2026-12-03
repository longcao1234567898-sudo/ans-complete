/* Luồng 2: tra cứu + phòng trao đổi + cán bộ xem danh tính, trả lời + người dân nhận tin.
   Dùng mã/PIN từ luong-tam.json (luồng 1 tạo). */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { moTrinhDuyet, ganBoGhi, WWW, RA, MAT_KHAU } = require('./chung.cjs');

const ketQua = [];
const dat = (ten, dung, ct = '') => { ketQua.push({ ten, dung, ct }); console.log(`${dung ? 'ĐẠT ' : 'HỎNG'} ${ten}${ct ? ` — ${ct}` : ''}`); };
const chup = (page, ten) => page.screenshot({ path: path.join(RA, `luong2-${ten}.png`) }).catch(() => {});
const nutHien = async (page) => (await page.getByRole('button').allInnerTexts()).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 30);
const sql = (q) => execFileSync('mysql', ['-N', '-B', 'hop_thu_an_ninh_so', '-e', q], { encoding: 'utf8' }).trim();

(async () => {
  const { ma, pin } = JSON.parse(fs.readFileSync(path.join(RA, 'luong-tam.json'), 'utf8'));
  const browser = await moTrinhDuyet();

  /* A. Người dân tra cứu + vào phòng */
  const c1 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p1 = await c1.newPage();
  const g1 = ganBoGhi(p1, 'dan');
  await p1.goto(`${WWW}/tra-cuu`, { waitUntil: 'networkidle' });
  await p1.getByPlaceholder(/Nhập mã 6 ký tự/).fill(ma);
  await p1.locator('form button[type=submit]').first().click();
  await p1.getByPlaceholder('Nhập mã PIN 6 số').waitFor({ timeout: 15000 }).catch(() => {});
  await chup(p1, 'a-tra-cuu');
  const coKetQua = await p1.getByPlaceholder('Nhập mã PIN 6 số').isVisible().catch(() => false);
  dat('2.1 tra cứu bằng mã ra hồ sơ + ô nhập PIN', coKetQua, coKetQua ? '' : (await nutHien(p1)).join(' | '));
  await p1.getByPlaceholder('Nhập mã PIN 6 số').fill(pin);
  const nutVao = p1.locator('xpath=//input[@placeholder="Nhập mã PIN 6 số"]/following::button[1]');
  await nutVao.click();
  await p1.getByPlaceholder('Nhập nội dung trao đổi…').waitFor({ timeout: 15000 }).catch(() => {});
  const vaoPhong = await p1.getByPlaceholder('Nhập nội dung trao đổi…').isVisible().catch(() => false);
  dat('2.2 vào phòng trao đổi bằng PIN', vaoPhong, vaoPhong ? '' : (await nutHien(p1)).join(' | '));
  await p1.getByPlaceholder('Nhập nội dung trao đổi…').fill('Chào cán bộ, tôi bổ sung: đèn hỏng ở cột số 3 đầu hẻm.');
  await p1.getByRole('button', { name: 'Gửi tin nhắn' }).click();
  await p1.waitForTimeout(1500);
  dat('2.3 người dân gửi tin trong phòng', await p1.getByText('cột số 3 đầu hẻm').isVisible().catch(() => false));
  await chup(p1, 'b-phong');

  /* B. Lãnh đạo */
  const id = sql(`SELECT id FROM submissions WHERE tracking_code='${ma.replace(/[^A-Z0-9]/g, '')}'`);
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p2 = await c2.newPage();
  const g2 = ganBoGhi(p2, 'can-bo');
  await p2.goto(`${WWW}/dang-nhap`, { waitUntil: 'networkidle' });
  await p2.locator('input[autocomplete="username"]').waitFor({ timeout: 15000 });
  await p2.locator('input[autocomplete="username"]').fill('ld.truong');
  await p2.locator('input[type="password"]').fill(MAT_KHAU);
  await p2.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await p2.waitForURL(/\/quan-tri/, { timeout: 15000 }).catch(() => {});
  dat('2.4 lãnh đạo đăng nhập', p2.url().includes('/quan-tri'), p2.url());
  await p2.goto(`${WWW}/quan-tri/y-kien/${id}`, { waitUntil: 'networkidle' });
  await p2.waitForTimeout(1500);
  await chup(p2, 'c-chi-tiet');
  const tenChe = await p2.locator('body').innerText();
  dat('2.5 chưa bấm xem thì tên bị che', !tenChe.includes('Nguyễn Văn Thử'));
  dat('2.6 cán bộ thấy tin người dân trong phòng', tenChe.includes('cột số 3 đầu hẻm'));
  const truocLog = Number(sql("SELECT COUNT(*) FROM staff_activity_logs WHERE action LIKE '%reveal%'"));
  await p2.getByRole('button', { name: /Xem danh tính đầy đủ/ }).click();
  await p2.getByText('Lượt xem danh tính này đã được ghi vào nhật ký').waitFor({ timeout: 10000 }).catch(() => {});
  const sauLog = Number(sql("SELECT COUNT(*) FROM staff_activity_logs WHERE action LIKE '%reveal%'"));
  dat('2.7 xem danh tính -> hiện tên thật + ghi nhật ký', (await p2.locator('body').innerText()).includes('Nguyễn Văn Thử') && sauLog === truocLog + 1, `nhật ký ${truocLog}->${sauLog}`);
  await p2.getByPlaceholder('Hỏi thêm thông tin để làm rõ vụ việc…').fill('Cảm ơn bà con, chiều nay tổ công tác sẽ xuống kiểm tra.');
  await p2.getByRole('button', { name: 'Gửi tin nhắn' }).click();
  await p2.waitForTimeout(1500);
  await chup(p2, 'd-tra-loi');

  /* C. Người dân nhận tin cán bộ (trang tự xem tin mỗi 15 giây) */
  await p1.getByText('tổ công tác sẽ xuống kiểm tra').waitFor({ timeout: 40000 }).catch(() => {});
  dat('2.8 người dân thấy tin cán bộ trong phòng (tự cập nhật)', await p1.getByText('tổ công tác sẽ xuống kiểm tra').isVisible().catch(() => false));
  await chup(p1, 'e-nhan-tin');

  /* D. Kiểm CSDL: danh tính mã hoá */
  const ten = sql(`SELECT LEFT(sender_name,7), LEFT(sender_phone,7) FROM submissions WHERE id=${Number(id)}`);
  dat('2.9 CSDL: tên và số điện thoại mã hoá (enc:v1:)', /^enc:v1\s+enc:v1$/.test(ten.replace(/:$/gm, '').replace(/\t/, ' ')) || ten.split('\t').every((x) => x.startsWith('enc:v1')), ten.replace(/[^\t:a-z0-9]/gi, '*'));

  for (const [n, g] of [['dân', g1], ['cán bộ', g2]]) {
    if (g.loiJs.length) console.log(`  LỖI JS (${n}):`, g.loiJs.join(' | '));
    if (g.apiLoi.length) console.log(`  API lỗi (${n}):`, g.apiLoi.join(' | '));
  }
  fs.writeFileSync(path.join(RA, 'luong2-api.json'), JSON.stringify({ dan: g1.api, canBo: g2.api }, null, 1));
  await browser.close();
  const hong = ketQua.filter((k) => !k.dung).length;
  console.log(`\n${ketQua.length - hong}/${ketQua.length} đạt`);
})().catch((e) => { console.error(e); process.exit(2); });
