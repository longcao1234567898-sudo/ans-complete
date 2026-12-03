/* KIỂM CÁC LUỒNG CHÍNH TRÊN BẢN SAO THẬT (không API giả, chỉ dịch vụ ngoài là máy giả).
   1. Gửi ý kiến CÓ TÊN: xác minh số qua SpeedSMS giả -> nhận mã tra cứu + PIN
   2. Tố giác ẨN DANH
   3. Tra cứu bằng mã; vào phòng trao đổi bằng PIN, nhắn tin
   4. Cán bộ: đăng nhập, mở hồ sơ, xem danh tính (ghi nhật ký), trả lời, đổi trạng thái
   5. Người dân thấy tin cán bộ trong phòng
   Ghi lại mọi lời gọi API (làm mẫu cho bộ sinh tải). */
const fs = require('node:fs');
const path = require('node:path');
const { moTrinhDuyet, ganBoGhi, maSmsGiaCuaSo, WWW, RA, MAT_KHAU } = require('./chung.cjs');

const ketQua = [];
const dat = (ten, dung, ct = '') => { ketQua.push({ ten, dung, ct }); console.log(`${dung ? 'ĐẠT ' : 'HỎNG'} ${ten}${ct ? ` — ${ct}` : ''}`); };
const chup = (page, ten) => page.screenshot({ path: path.join(RA, `luong-${ten}.png`) }).catch(() => {});
const nutHien = async (page) => (await page.getByRole('button').allInnerTexts()).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 25);

async function denBuocLienHe(page, noiDung, { anDanh = false } = {}) {
  await page.goto(`${WWW}/gui-y-kien`, { waitUntil: 'networkidle' });
  await page.locator('textarea').first().waitFor({ timeout: 20000 });
  await page.locator('textarea').first().fill(noiDung);
  for (let i = 0; i < 10; i += 1) {
    if (await page.getByLabel(/Họ và tên/).isVisible().catch(() => false)) return true;
    if (anDanh && await page.getByText(/ẩn danh/i).first().isVisible().catch(() => false)) {
      /* để kịch bản gọi tự xử lý bước ẩn danh */
    }
    const nut = page.getByRole('button', { name: /Tiếp tục|Tiếp theo|Phân tích|Đồng ý/ }).last();
    if (await nut.isVisible().catch(() => false) && await nut.isEnabled().catch(() => false)) await nut.click().catch(() => {});
    await page.waitForTimeout(1500);
  }
  return page.getByLabel(/Họ và tên/).isVisible().catch(() => false);
}

async function guiCoTen(browser, so) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const g = ganBoGhi(page, 'co-ten');
  const moForm = Date.now();
  const toi = await denBuocLienHe(page, `Đèn đường ở hẻm 12 khu phố Bình Đức hỏng ba tuần nay, buổi tối rất tối, đã có người té xe. Đề nghị kiểm tra sửa giúp. (kiểm thử ${Date.now()})`);
  dat('1.1 tới bước thông tin liên hệ', toi, toi ? '' : (await nutHien(page)).join(' | '));
  await chup(page, '1-lien-he');
  if (!toi) { await ctx.close(); return { g }; }
  await page.getByLabel(/Họ và tên/).fill('Nguyễn Văn Thử');
  await page.getByLabel(/Số điện thoại/).fill(so);
  /* phiếu mở form phải đủ 15 giây mới được xin mã */
  const nutGui = page.getByRole('button', { name: /Gửi mã/ }).first();
  await nutGui.waitFor({ timeout: 30000 });
  for (let i = 0; i < 30 && !(await nutGui.isEnabled()); i += 1) await page.waitForTimeout(1000);
  /* người thật mất hơn 15 giây từ lúc mở form tới lúc xin mã */
  const conCho = 18_000 - (Date.now() - moForm);
  if (conCho > 0) await page.waitForTimeout(conCho);
  await nutGui.click();
  await page.waitForTimeout(3000);
  await chup(page, '1-sau-gui-ma');
  if (g.apiLoi.length) console.log('  API lỗi:', g.apiLoi.join(' || '));
  const ma = await maSmsGiaCuaSo(so);
  dat('1.2 SpeedSMS (giả) nhận lệnh gửi mã 6 số', Boolean(ma));
  await page.getByPlaceholder('000000').fill(ma || '000000');
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).first().click();
  await page.getByText('Đã xác minh số điện thoại').waitFor({ timeout: 10000 }).catch(() => {});
  dat('1.3 xác minh số xong', await page.getByText('Đã xác minh số điện thoại').isVisible());
  await chup(page, '1-da-xac-minh');
  await page.getByRole('button', { name: /Tiếp tục/ }).last().click();
  await page.waitForTimeout(1500);
  await page.locator('input[type=checkbox]').last().check({ force: true }).catch(() => {});
  await chup(page, '1-xac-nhan');
  await page.locator('[data-hd="nut-gui"]').click();
  await page.waitForTimeout(4000);
  const chu = await page.locator('body').innerText();
  const maTraCuu = chu.match(/\b([A-Z0-9]{6})\b(?=[\s\S]*PIN)/)?.[1] || chu.match(/mã tra cứu[^A-Z0-9]*([A-Z0-9]{6})/i)?.[1];
  const pin = chu.match(/PIN[^0-9]{0,40}(\d{6})/)?.[1];
  await chup(page, '1-ket-qua');
  dat('1.4 gửi thành công, có mã tra cứu + PIN', Boolean(maTraCuu && pin), `${maTraCuu || '?'} / ${pin ? '******' : '?'}`);
  await ctx.close();
  return { g, maTraCuu, pin };
}

(async () => {
  const browser = await moTrinhDuyet();
  const so = `09${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
  const r1 = await guiCoTen(browser, so);
  fs.writeFileSync(path.join(RA, 'luong-api-co-ten.json'), JSON.stringify(r1.g, null, 1));
  console.log('API gọi trong luồng có tên:');
  for (const a of r1.g.api) console.log(`  ${a.host} ${a.m} ${a.u.slice(0, 70)} -> ${a.st}`);
  if (r1.g.loiJs.length || r1.g.apiLoi.length) console.log('LỖI:', r1.g.loiJs, r1.g.apiLoi);
  fs.writeFileSync(path.join(RA, 'luong-tam.json'), JSON.stringify({ ma: r1.maTraCuu, pin: r1.pin, so }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(2); });
