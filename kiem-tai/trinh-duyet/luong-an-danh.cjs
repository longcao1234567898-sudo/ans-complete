/* Luồng 3: TỐ GIÁC ẨN DANH trên trình duyệt thật + kiểm CSDL không có dấu danh tính.
   Lãnh đạo mở hồ sơ: máy chủ từ chối xem danh tính, không lộ tên/số.
   ⚠️ Ẩn danh giới hạn theo MẠNG (cách nhau 10 phút, tối đa 2 tin/ngày): chạy lại trong vòng
   10 phút trên cùng máy thì bước gửi nhận 429 — đúng thiết kế, không phải lỗi luồng. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { moTrinhDuyet, ganBoGhi, WWW, RA, MAT_KHAU } = require('./chung.cjs');

const ketQua = [];
const dat = (ten, dung, ct = '') => { ketQua.push({ ten, dung }); console.log(`${dung ? 'ĐẠT ' : 'HỎNG'} ${ten}${ct ? ` — ${ct}` : ''}`); };
const chup = (page, ten) => page.screenshot({ path: path.join(RA, `an-danh-${ten}.png`) }).catch(() => {});
const sql = (q) => execFileSync('mysql', ['-N', '-B', 'hop_thu_an_ninh_so', '-e', q], { encoding: 'utf8' }).trim();
const nutHien = async (page) => (await page.getByRole('button').allInnerTexts()).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 25);

(async () => {
  const browser = await moTrinhDuyet();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const g = ganBoGhi(page, 'an-danh');
  const noiDung = `Khoảng 22 giờ các tối thứ bảy gần đây, có một nhóm sáu người tụ tập trong căn nhà cuối hẻm 31 khu phố Chánh Lộc đánh bạc ăn tiền, xe máy ra vào liên tục tới hai giờ sáng. (kiểm thử ${Date.now()})`;
  await page.goto(`${WWW}/gui-y-kien`, { waitUntil: 'networkidle' });
  const moLuc = Date.now();
  await page.locator('textarea').first().fill(noiDung);
  let toiAnDanh = false;
  for (let i = 0; i < 12 && !toiAnDanh; i += 1) {
    toiAnDanh = await page.locator('[data-hd="o-an-danh"]').isVisible().catch(() => false);
    if (toiAnDanh) break;
    /* chọn nhóm Tố giác nếu đang ở bước chọn nhóm */
    const toGiac = page.getByText(/Tố giác tin báo/).first();
    if (await toGiac.isVisible().catch(() => false)) await toGiac.click().catch(() => {});
    const nut = page.getByRole('button', { name: /Tiếp tục|Tiếp theo|Phân tích|Đồng ý/ }).last();
    if (await nut.isVisible().catch(() => false) && await nut.isEnabled().catch(() => false)) await nut.click().catch(() => {});
    await page.waitForTimeout(1500);
  }
  dat('3.1 tới bước liên hệ có ô "Gửi ẩn danh"', toiAnDanh, toiAnDanh ? '' : (await nutHien(page)).join(' | '));
  await chup(page, '1-lien-he');
  if (!toiAnDanh) { await browser.close(); return; }
  await page.locator('[data-hd="o-an-danh"]').click();
  await page.waitForTimeout(500);
  dat('3.2 bật ẩn danh thì ẩn ô họ tên / số điện thoại', !(await page.getByLabel(/Họ và tên/).isVisible().catch(() => false)));
  await chup(page, '2-da-bat');
  const conCho = 17_000 - (Date.now() - moLuc); if (conCho > 0) await page.waitForTimeout(conCho);
  await page.getByRole('button', { name: /Tiếp tục/ }).last().click();
  await page.waitForTimeout(1500);
  for (let k = 0; k < await page.locator('input[type=checkbox]').count(); k += 1) {
    const o = page.locator('input[type=checkbox]').nth(k);
    /* cuộn ô ra giữa màn hình: ở mép dưới, nút SOS nổi đè lên ô (bấm trúng SOS) */
    await o.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await o.check().catch(() => {});
  }
  await page.locator('[data-hd="nut-gui"]').click();
  await page.waitForTimeout(5000);
  const chu = await page.locator('body').innerText();
  const ma = chu.match(/\b([A-Z0-9]{6})\b(?=[\s\S]*PIN)/)?.[1];
  await chup(page, '3-ket-qua');
  dat('3.3 gửi ẩn danh thành công, có mã tra cứu', Boolean(ma), ma || (await nutHien(page)).join(' | '));
  if (ma) {
    const dong = sql(`SELECT is_anonymous, COALESCE(sender_name,''), COALESCE(sender_phone,''), COALESCE(sender_email,''), COALESCE(device_id,''), COALESCE(user_agent,''), status FROM submissions WHERE tracking_code='${ma}'`).split('\t');
    dat('3.4 CSDL: is_anonymous=1, không tên/số/email/mã máy/trình duyệt', dong[0] === '1' && dong.slice(1, 6).every((x) => x === '' || x === 'NULL'), dong.map((x, i) => (i === 6 ? x : x ? `(${x.length})` : '-')).join(' '));
    /* lãnh đạo mở hồ sơ ẩn danh */
    const id = sql(`SELECT id FROM submissions WHERE tracking_code='${ma}'`);
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p2 = await c2.newPage();
    await p2.goto(`${WWW}/dang-nhap`, { waitUntil: 'networkidle' });
    await p2.locator('input[autocomplete="username"]').waitFor({ timeout: 15000 });
    await p2.locator('input[autocomplete="username"]').fill('ld.pho');
    await p2.locator('input[type="password"]').fill(MAT_KHAU);
    await p2.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await p2.waitForURL(/\/quan-tri/, { timeout: 15000 }).catch(() => {});
    await p2.goto(`${WWW}/quan-tri/y-kien/${id}`, { waitUntil: 'networkidle' });
    await p2.waitForTimeout(1500);
    await chup(p2, '4-lanh-dao');
    /* Giao diện còn bày nút (ND-125) — điều phải giữ là MÁY CHỦ từ chối, không lộ gì */
    const nut = p2.getByRole('button', { name: /Xem danh tính đầy đủ/ });
    let traVe = null;
    p2.on('response', (r) => { if (r.url().includes('/reveal')) traVe = r.status(); });
    if (await nut.isVisible().catch(() => false)) { await nut.click(); await p2.waitForTimeout(1500); }
    dat('3.5 hồ sơ ẩn danh: máy chủ từ chối xem danh tính (400), không hiện tên/số', (traVe === null || traVe === 400)
      && !/enc:v1|0\d{9}/.test(await p2.locator('body').innerText()), `reveal -> ${traVe}`);
    await c2.close();
  }
  if (g.loiJs.length) console.log('  LỖI JS:', g.loiJs.join(' | '));
  if (g.apiLoi.length) console.log('  API lỗi:', g.apiLoi.join(' | '));
  fs.writeFileSync(path.join(RA, 'an-danh-api.json'), JSON.stringify(g.api, null, 1));
  await browser.close();
  const hong = ketQua.filter((k) => !k.dung).length;
  console.log(`\n${ketQua.length - hong}/${ketQua.length} đạt`);
})().catch((e) => { console.error(e); process.exit(2); });
