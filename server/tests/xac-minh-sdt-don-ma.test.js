/**
 * P145 — DỌN MÃ XÁC MINH CŨ THEO NHỊP, KHÔNG Ở MỖI LẦN XIN MÃ (ND-127)
 *
 * Đo tải P141 ngày 3: mỗi lần xin mã chạy kèm
 *   DELETE FROM ma_xac_minh_sdt WHERE tao_luc < NOW() - INTERVAL 1 DAY
 * — cột tao_luc không có chỉ mục nên quét cả bảng (2.927 lần × ~234 ms) và
 * giữ khoá trên mọi dòng đã quét, tranh với các lượt xin mã khác.
 *
 * Lan can giữ nguyên: mã quá một ngày vẫn bị xoá; mã hết hạn vẫn bị từ chối dù
 * chưa tới lượt dọn (kiểm hạn nằm ở câu SELECT, không dựa vào việc dọn).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { datBienMoiTruongHopLe, TEST_JWT_SECRET } from './helpers-test.js';
import { BO_QUA, dungCsdl } from './khung-sqlite.js';

datBienMoiTruongHopLe();

const { pool } = await import('../src/db.js');
const modXacMinh = await import('../src/routes/xac-minh-sdt.js');
const { dangKyKenh } = await import('../src/lib/kenh-gui-ma.js');

const daGui = [];
dangKyKenh('sms', { guiMa: async (t) => (daGui.push(t), { ok: true }) });

let ctl;
let cauDon = 0;
beforeEach(() => {
  daGui.length = 0;
  process.env.KENH_XAC_MINH_SDT = 'sms';
  delete process.env.XAC_MINH_TRAN_NGAY;
  if (BO_QUA) return;
  ctl = dungCsdl(pool);
  const goc = pool.query;
  cauDon = 0;
  pool.query = (sql, p) => {
    if (/^\s*DELETE\s+FROM\s+ma_xac_minh_sdt/i.test(String(sql))) cauDon++;
    return goc(sql, p);
  };
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/xac-minh-sdt', modXacMinh.default);
const server = app.listen(0);
test.after(() => server.close());

let so = 0;
const ipMoi = () => { so++; return `10.77.${(so >> 8) & 255}.${so & 255}`; };
const sdtMoi = () => `09${String(4400000 + 7919 * ++so).padStart(8, '0').slice(-8)}`;
const phieuCu = () => jwt.sign({ purpose: 'mo_form', iat: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { expiresIn: '2h', jwtid: crypto.randomUUID() });
async function goi(duong, body) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/xac-minh-sdt${duong}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ipMoi() },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const guiMa = (soDienThoai) => goi('/gui-ma', { soDienThoai, phieuMoForm: phieuCu(), deviceId: crypto.randomUUID(), huaTrungTinh: false });
const datLaiNhip = () => modXacMinh._datLaiNhipDonChoTest?.();
const themMaCu = (phutTruoc) => ctl.db.prepare(
  "INSERT INTO ma_xac_minh_sdt (sdt_bam, ma_bam, kenh, het_han, tao_luc) VALUES ('cu', 'x', 'sms', ?, ?)",
).run(ctl.luc(phutTruoc - 5), ctl.luc(phutTruoc));
const demMaCu = () => ctl.db.prepare("SELECT COUNT(*) AS n FROM ma_xac_minh_sdt WHERE sdt_bam = 'cu'").get().n;

test('ND-127: 8 người xin mã liên tiếp — câu dọn mã cũ (quét cả bảng) chạy MỘT lần, không phải 8', { skip: BO_QUA }, async () => {
  datLaiNhip();
  for (let i = 0; i < 8; i++) {
    const r = await guiMa(sdtMoi());
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  assert.equal(daGui.length, 8);
  assert.equal(cauDon, 1, `câu dọn chạy ${cauDon} lần cho 8 lần xin mã`);
});

test('lan can: mã quá một ngày vẫn bị xoá ở lượt dọn; mã trong ngày giữ nguyên', { skip: BO_QUA }, async () => {
  datLaiNhip();
  themMaCu(25 * 60);   // 25 giờ trước
  themMaCu(23 * 60);   // 23 giờ trước — chưa tới hạn xoá
  assert.equal((await guiMa(sdtMoi())).status, 200);
  await new Promise((r) => setImmediate(r));
  assert.equal(demMaCu(), 1, 'còn đúng mã 23 giờ');
});

test('lan can: mã hết hạn bị từ chối dù chưa tới lượt dọn', { skip: BO_QUA }, async () => {
  const sdt = sdtMoi();
  const r = await guiMa(sdt);
  assert.equal(r.status, 200);
  const ma = /(\d{6})/.exec(daGui.at(-1).noiDung)[1];
  ctl.troiQua(6);      // mã sống 5 phút
  const xn = await goi('/xac-nhan', { soDienThoai: sdt, ma, phien: r.body.phien });
  assert.equal(xn.status, 400);
  assert.match(xn.body.error, /hết hạn/);
});

test('lan can: bảng mã chưa tạo — xin mã trả 503 như cũ, không sập vì câu dọn chạy nền', { skip: BO_QUA }, async () => {
  datLaiNhip();
  ctl.db.exec('DROP TABLE ma_xac_minh_sdt');
  const r = await guiMa(sdtMoi());
  assert.equal(r.status, 503);
  await new Promise((r2) => setImmediate(r2));
});
