'use strict';
/* Bài mẫu để kiểm bộ chạy: mỗi loại, mỗi kiểu luật ít nhất một lần. Lời giải phải đạt, mã mẫu phải trượt. */
const { ma } = require('../cong-cu');
module.exports = [
  {
    id: '1a', loai: 'js', de: 'Viết hàm `chuanHoaSdt(s)` bỏ mọi ký tự không phải chữ số, rồi in kết quả cho `0938 271 645`.',
    mau: ma`
      function chuanHoaSdt(s) {
        // viết ở đây
      }
    `,
    giai: ma`
      function chuanHoaSdt(s) {
        return String(s).replace(/\D/g, '');
      }
      console.log(chuanHoaSdt('0938 271 645'));
    `,
    kiem: [{ goi: 'chuanHoaSdt', vao: ['0938 271 645'], ra: '0938271645' }, { goi: 'chuanHoaSdt', vao: ['+84 (938) 271-645'], ra: '84938271645' }, { log: '0938271645' }, { log_so: 1 }, { khong_loi: true }, { ma_co: 'replace' }, { ma_khong: 'eval(' }]
  },
  {
    id: '1b', loai: 'js', de: 'Hàm `kiemNoiDung(s)` ném lỗi khi nội dung ngắn hơn 10 ký tự.',
    mau: ma`
      function kiemNoiDung(s) {
        return true;
      }
    `,
    giai: ma`
      function kiemNoiDung(s) {
        if (String(s).trim().length < 10) throw new Error('Nội dung quá ngắn');
        return true;
      }
    `,
    kiem: [{ nem: 'kiemNoiDung', vao: ['ngắn'] }, { goi: 'kiemNoiDung', vao: ['Đèn đường hỏng nhiều ngày'], ra: true }]
  },
  {
    id: '1c', loai: 'js', de: 'Gọi máy chủ giả `/api/thong-ke` bằng fetch và in “Tổng: …”. Dùng async/await, có setTimeout.',
    mau: ma`
      // gọi fetch ở đây
    `,
    giai: ma`
      async function layThongKe() {
        const r = await fetch('/api/thong-ke');
        const d = await r.json();
        console.log('Tổng: ' + d.tong);
      }
      layThongKe();
      setTimeout(() => console.log('xong hẹn giờ'), 300);
      const tra = await fetch('/api/tra-cuu/ABC234').then((r) => r.json());
      console.log(tra.trang_thai);
      const khong = await fetch('/api/tra-cuu/ZZZZZZ');
      console.log('mã ' + khong.status);
    `,
    kiem: [{ log: 'Tổng: 128' }, { log: 'xong hẹn giờ' }, { log: 'dang-xu-ly' }, { log: 'mã 404' }]
  },
  {
    id: '1d', loai: 'js', de: 'Viết test cho `laMaHopLe(ma)` (6 ký tự in hoa hoặc số). Bộ test phải bắt được bản viết sai.',
    mau: ma`
      function laMaHopLe(ma) {
        return /^[A-Z0-9]{6}$/.test(ma);
      }
    `,
    giai: ma`
      function laMaHopLe(ma) {
        return /^[A-Z0-9]{6}$/.test(ma);
      }
      test('mã đúng dạng', () => {
        assert.strictEqual(laMaHopLe('ABC234'), true);
      });
      test('chữ thường không hợp lệ', () => {
        assert.strictEqual(laMaHopLe('abcdef'), false);
      });
      test('thiếu ký tự không hợp lệ', () => {
        assert.equal(laMaHopLe('AB12'), false);
      });
    `,
    kiem: [{ test_dat: 3 }, { test_bat: 'laMaHopLe', loi: 'function laMaHopLe(ma) { return ma.length === 6; }' }]
  },
  {
    id: '1e', loai: 'js', de: 'Dùng require("node:test") và assert/strict như trong dự án.',
    mau: '',
    giai: ma`
      const test = require('node:test');
      const assert = require('node:assert/strict');
      const { createHash } = require('node:crypto');
      test('băm cố định', () => {
        const a = createHash('sha256').update('0938271645').digest('hex');
        const b = createHash('sha256').update('0938271645').digest('hex');
        assert.equal(a, b);
        assert.equal(a.length, 64);
      });
      test.test('lồng', () => assert.deepEqual({ a: [1, 2] }, { a: [1, 2] }));
      test('hmac và ngẫu nhiên', () => {
        const h = require('crypto').createHmac('sha256', 'pepper-chi-de-hoc').update('0938271645').digest('hex');
        assert.equal(h, 'f7464366d7dcb9de9c525bd907edb1675fb2311aa2854a9faf2eab609e5060fd');
        const r = require('node:crypto').randomBytes(16).toString('hex');
        assert.equal(r.length, 32);
        const n = require('node:crypto').randomInt(31);
        assert.ok(n >= 0 && n < 31);
      });
    `,
    kiem: [{ test_dat: 3 }]
  },
  {
    id: '1f', loai: 'js', de: 'Biến môi trường thiếu thì dừng (fail-safe).', env: { JWT_SECRET: 'chi-de-hoc-khong-dung-that' },
    mau: ma`
      const biMat = process.env.JWT_SECRET || 'mac-dinh';
      console.log('chạy với ' + biMat.length + ' ký tự');
    `,
    giai: ma`
      const biMat = process.env.JWT_SECRET;
      if (!biMat) throw new Error('Thiếu JWT_SECRET: dừng');
      console.log('chạy với ' + biMat.length + ' ký tự');
    `,
    kiem: [{ log: 'chạy với 26 ký tự' }, { ma_khong: "|| 'mac-dinh'" }]
  },
  {
    id: '1g', loai: 'ts', de: 'Thêm kiểu cho hàm `moTa`.',
    mau: ma`
      function moTa(p) {
        return p.ma;
      }
    `,
    giai: ma`
      type Loai = 'phan-anh' | 'to-giac' | 'gop-y';
      interface PhanAnh {
        ma: string;
        loai: Loai;
        an_danh?: boolean;
      }
      export function moTa(p: PhanAnh): string {
        return \`\${p.ma} · \${p.loai}\`;
      }
      const vd: PhanAnh = { ma: 'K7M2QX', loai: 'phan-anh' };
      console.log(moTa(vd));
    `,
    kiem: [{ log: 'K7M2QX · phan-anh' }, { goi: 'moTa', vao: [{ ma: 'P4N8RT', loai: 'to-giac' }], ra: 'P4N8RT · to-giac' }, { ma_co: ': PhanAnh' }]
  },
  {
    id: '1h', loai: 'html', de: 'Trang gửi phản ánh tối thiểu.',
    mau: ma`
      <!doctype html>
      <html>
      <head><meta charset="utf-8"></head>
      <body>
      </body>
      </html>
    `,
    giai: ma`
      <!doctype html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <title>Gửi phản ánh</title>
        <style>body { margin: 0; background: rgb(250, 250, 240); } :root { --mau: #1d4ed8; } h1 { color: var(--mau); }</style>
      </head>
      <body>
        <h1>Gửi phản ánh</h1>
        <form>
          <label for="nd">Nội dung</label>
          <textarea id="nd" name="noi_dung" required minlength="10"></textarea>
          <img src="hinh/khong-co.svg" alt="Hình minh hoạ">
          <button type="submit">Gửi</button>
        </form>
      </body>
      </html>
    `,
    kiem: [{ tieu_de: 'Gửi phản ánh' }, { co: 'html[lang="vi"]' }, { chu: 'h1', co_chu: 'gửi phản ánh' }, { thuoc_tinh: 'textarea', ten_tt: 'required' }, { thuoc_tinh: 'img', ten_tt: 'alt' }, { thuoc_tinh: 'textarea', ten_tt: 'minlength', la: '10' },
      { co: 'label[for="nd"]' }, { khong_co: 'font' }, { kieu: 'body', prop: 'margin-top', la: '0px' }, { kieu: 'body', prop: 'background-color', la: 'rgb(250,250,240)' }, { kieu: 'h1', prop: 'color', la: '#1d4ed8' }, { ma_co: '<meta charset' }]
  },
  {
    id: '1i', loai: 'html', de: 'Viết CSS: nút màu xanh, hàng ngang bằng flex, xếp dọc dưới 600px.',
    html: ma`
      <div class="hang">
        <button class="nut">Gửi</button>
        <a class="phu" href="#">Huỷ</a>
      </div>
    `,
    mau: ma`
      /* viết CSS ở đây */
    `,
    giai: ma`
      .hang { display: flex; gap: 12px; }
      .nut { background: #1d4ed8; color: white; padding: 8px 16px; }
      @media (max-width: 600px) {
        .hang { flex-direction: column; }
      }
    `,
    kiem: [{ kieu: '.hang', prop: 'display', la: 'flex' }, { kieu: '.nut', prop: 'background-color', la: ['#1d4ed8', 'rgb(29, 78, 216)'] }, { kieu: '.hang', prop: 'gap', la: '12px' }, { media: '.hang', prop: 'flex-direction', la: 'column' }]
  },
  {
    id: '1j', loai: 'dom', de: 'Bấm “Kiểm” thì báo số điện thoại hợp lệ hay không.',
    html: ma`
      <form id="f"><label for="sdt">Số điện thoại</label> <input id="sdt"> <button>Kiểm</button></form>
      <p id="kq"></p>
    `,
    mau: ma`
      const f = document.querySelector('#f');
    `,
    giai: ma`
      const f = document.querySelector('#f');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const so = document.querySelector('#sdt').value.replace(/\D/g, '');
        const dung = /^0\d{9}$/.test(so);
        document.querySelector('#kq').textContent = dung ? 'Hợp lệ' : 'Sai số';
        console.log(so);
        localStorage.setItem('lan-cuoi', so);
      });
      let dem = 0;
      while (dem < 5) dem++;
    `,
    kiem: [{ nhap: '#sdt', gia_tri: '0938 271 645' }, { gui: '#f' }, { chu: '#kq', co_chu: 'Hợp lệ' }, { log: '0938271645' }, { nhap: '#sdt', gia_tri: '12345' }, { gui: '#f' }, { chu: '#kq', co_chu: 'Sai số' }]
  },
  {
    id: '1k', loai: 'dom', de: 'Vòng lặp vô hạn phải bị ngắt, không treo trang (lời giải không có vòng lặp vô hạn).',
    html: '<p id="x">0</p>',
    mau: ma`
      let i = 0;
      while (true) { i++; }
    `,
    giai: ma`
      document.querySelector('#x').textContent = 'xong';
      setTimeout(() => { document.querySelector('#x').textContent = 'đã hẹn'; }, 100);
    `,
    kiem: [{ doi: 200 }, { chu: '#x', co_chu: 'đã hẹn' }, { khong_loi: true }]
  },
  {
    id: '1l', loai: 'react', de: 'Nút đếm số lần bấm, ô nhập hiện chữ, chọn loại.',
    mau: ma`
      function App() {
        return <p>Chưa có gì</p>;
      }
    `,
    giai: ma`
      import { useState } from 'react';
      type Loai = 'phan-anh' | 'to-giac';
      export default function App() {
        const [dem, setDem] = useState<number>(0);
        const [chu, setChu] = useState('');
        const [loai, setLoai] = useState<Loai>('phan-anh');
        const ds = ['K7M2QX', 'P4N8RT'];
        return (
          <div>
            <p id="so">Đã bấm {dem} lần</p>
            <button id="nut" onClick={() => setDem(dem + 1)}>Bấm</button>
            <input id="o" value={chu} onChange={(e) => setChu(e.target.value)} />
            <p id="xem">{chu}</p>
            <select id="loai" value={loai} onChange={(e) => setLoai(e.target.value as Loai)}>
              <option value="phan-anh">Phản ánh</option>
              <option value="to-giac">Tố giác</option>
            </select>
            <p id="loai-xem">{loai}</p>
            <ul>{ds.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        );
      }
    `,
    kiem: [{ chu: '#so', co_chu: 'Đã bấm 0 lần' }, { bam: '#nut' }, { bam: '#nut' }, { chu: '#so', co_chu: 'Đã bấm 2 lần' }, { nhap: '#o', gia_tri: 'xin chào' }, { chu: '#xem', co_chu: 'xin chào' },
      { chon_gt: '#loai', gia_tri: 'to-giac' }, { chu: '#loai-xem', co_chu: 'to-giac' }, { co: 'li', it_nhat: 2 }]
  },
  {
    id: '1m', loai: 'react', de: 'useEffect gọi /api/tin-tuc rồi hiện danh sách.',
    mau: ma`
      function App() {
        return <ul id="ds"></ul>;
      }
    `,
    giai: ma`
      function App() {
        const [tin, setTin] = React.useState([]);
        const [loi, setLoi] = useState('');
        useEffect(() => {
          let conSong = true;
          fetch('/api/tin-tuc')
            .then((r) => r.json())
            .then((d) => { if (conSong) setTin(d); })
            .catch(() => setLoi('Không tải được'));
          return () => { conSong = false; };
        }, []);
        if (loi) return <p>{loi}</p>;
        return <ul id="ds">{tin.map((t) => <li key={t.id}>{t.tieu_de}</li>)}</ul>;
      }
    `,
    kiem: [{ doi: 900 }, { co: '#ds li', it_nhat: 3 }]
  },
  {
    id: '1n', loai: 'sql', de: 'Đếm số tin theo loại, nhiều nhất trước.',
    mau: ma`
      SELECT * FROM submissions;
    `,
    giai: ma`
      -- đếm theo loại
      SELECT loai, COUNT(*) AS so_luong
      FROM submissions
      GROUP BY loai
      ORDER BY so_luong DESC;
    `,
    kiem: [{ ra: [['phan-anh', 6], ['to-giac', 4], ['gop-y', 2]] }, { cot: ['loai', 'so_luong'] }, { ma_co: 'group by' }]
  },
  {
    id: '1o', loai: 'sql', de: 'Giao tin số 4 cho cán bộ 3 và chuyển sang đang xử lý.',
    mau: ma`
      -- viết câu UPDATE ở đây
    `,
    giai: ma`
      UPDATE submissions SET trang_thai = 'dang-xu-ly', can_bo_id = 3 WHERE id = 4;
    `,
    kiem: [{ thay_doi: 1 }, { sau: 'SELECT trang_thai, can_bo_id FROM submissions WHERE id = 4', ra: [['dang-xu-ly', 3]] }, { ma_khong: 'DELETE' }]
  },
  {
    id: '1p', loai: 'sql', de: 'JOIN: mã tra cứu và cán bộ phụ trách của các tin đang xử lý.',
    mau: 'SELECT ma_tra_cuu FROM submissions;\n',
    giai: ma`
      SELECT s.ma_tra_cuu, c.ten_dang_nhap
      FROM submissions s
      JOIN can_bo c ON c.id = s.can_bo_id
      WHERE s.trang_thai = 'dang-xu-ly'
      ORDER BY s.id;
    `,
    kiem: [{ ra: [['P4N8RT', 'canbo02'], ['T8J6PB', 'canbo03'], ['N7K5TA', 'canbo01']] }]
  },
  {
    id: '1q', loai: 'sql', de: 'Bảng đếm theo IP, cộng dồn bằng một câu (MySQL).',
    nap: ma`
      CREATE TABLE gioi_han (ip VARCHAR(45) PRIMARY KEY, so_lan INT UNSIGNED NOT NULL DEFAULT 0) ENGINE=InnoDB;
    `,
    mau: ma`
      INSERT INTO gioi_han (ip, so_lan) VALUES ('203.0.113.10', 1);
      INSERT INTO gioi_han (ip, so_lan) VALUES ('203.0.113.10', 1);
    `,
    giai: ma`
      INSERT INTO gioi_han (ip, so_lan) VALUES ('203.0.113.10', 1)
        ON DUPLICATE KEY UPDATE so_lan = so_lan + 1;
      INSERT INTO gioi_han (ip, so_lan) VALUES ('203.0.113.10', 1)
        ON DUPLICATE KEY UPDATE so_lan = so_lan + 1;
      SELECT ROW_COUNT();
      SHOW TABLES;
      SELECT ip, so_lan FROM gioi_han;
    `,
    kiem: [{ sau: 'SELECT so_lan FROM gioi_han', ra: [[2]] }, { ra: [['203.0.113.10', 2]] }]
  },
  {
    id: '1r', loai: 'express', de: 'POST /api/gui: nội dung dưới 10 ký tự trả 400, đủ thì 201.',
    mau: ma`
      const express = require('express');
      const app = express();
      app.listen(4000);
    `,
    giai: ma`
      import express, { Router } from 'express';
      import helmet from 'helmet';
      import { createHash as bam } from 'node:crypto';
      import type { Request } from 'express';
      const app = express();
      const r = Router();
      if (bam('sha256').update('x').digest('hex').length !== 64) throw new Error('băm hỏng');
      app.use(helmet());
      app.use(express.json());
      app.post('/api/gui', (req, res) => {
        const nd = String(req.body.noi_dung || '').trim();
        if (nd.length < 10) return res.status(400).json({ loi: 'Nội dung quá ngắn' });
        console.log('nhận từ ' + req.ip);
        res.status(201).json({ ok: true, ma_tra_cuu: 'K7M2QX' });
      });
      app.get('/api/tra-cuu/:ma', (req, res) => {
        if (!/^[A-Z0-9]{6}$/.test(req.params.ma)) return res.status(400).json({ loi: 'Mã không hợp lệ' });
        res.json({ ma: req.params.ma, trang_thai: 'moi' });
      });
      app.listen(4000, () => console.log('Máy chủ chạy ở cổng 4000'));
    `,
    mau_yc: [{ method: 'POST', url: '/api/gui', body: { noi_dung: 'ngắn' }, ten: 'quá ngắn' }],
    kiem: [{ yeu_cau: { method: 'POST', url: '/api/gui', body: { noi_dung: 'ngắn' } }, trang_thai: 400, json_co: { loi: '*' } },
      { yeu_cau: { method: 'POST', url: '/api/gui', body: { noi_dung: 'Đèn đường hỏng nhiều ngày' }, ip: '198.51.100.7' }, trang_thai: 201, json_co: { ok: true } },
      { yeu_cau: { method: 'GET', url: '/api/tra-cuu/abc' }, trang_thai: 400 },
      { yeu_cau: { method: 'GET', url: '/api/tra-cuu/K7M2QX' }, trang_thai: 200, json_co: { ma: 'K7M2QX' }, tieu_de: { 'X-Content-Type-Options': 'nosniff' } },
      { log_co: 'nhận từ 198.51.100.7' }, { log: 'Máy chủ chạy ở cổng 4000' }]
  },
  {
    id: '1s', loai: 'express', de: 'Trang cán bộ cần JWT; khoá lấy từ biến môi trường, thiếu là dừng.',
    env: { JWT_SECRET: 'chi-de-hoc-khong-dung-that' },
    mau: ma`
      const express = require('express');
      const app = express();
      app.get('/api/admin/ho-so', (req, res) => res.json({ ok: true }));
      app.listen(4000);
    `,
    giai: ma`
      const express = require('express');
      const jwt = require('jsonwebtoken');
      const bcrypt = require('bcryptjs');
      const rateLimit = require('express-rate-limit');
      const BI_MAT = process.env.JWT_SECRET;
      if (!BI_MAT) throw new Error('Thiếu JWT_SECRET');
      const app = express();
      app.use(express.json());
      const gioiHan = rateLimit({ windowMs: 60000, max: 2, message: { loi: 'Thử lại sau' } });
      function canDangNhap(req, res, next) {
        const h = req.get('authorization') || '';
        const token = h.startsWith('Bearer ') ? h.slice(7) : '';
        try {
          req.nguoi_dung = jwt.verify(token, BI_MAT);
          next();
        } catch (e) {
          res.status(401).json({ loi: 'Chưa đăng nhập' });
        }
      }
      const bam = bcrypt.hashSync('mat-khau-de-hoc', 10);
      app.post('/api/dang-nhap', gioiHan, (req, res) => {
        if (!bcrypt.compareSync(String(req.body.mat_khau || ''), bam)) return res.status(401).json({ loi: 'Sai thông tin' });
        res.json({ token: jwt.sign({ id: 1, ten: 'canbo01' }, BI_MAT, { expiresIn: '1h' }) });
      });
      app.get('/api/admin/ho-so', canDangNhap, (req, res) => res.json({ ok: true, ten: req.nguoi_dung.ten }));
      app.listen(4000);
    `,
    kiem: [{ yeu_cau: { method: 'GET', url: '/api/admin/ho-so' }, trang_thai: 401, khong_co_chu: 'ok' },
      { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidGVuIjoiY2FuYm8wMSIsInZhaV90cm8iOiJjYW4tYm8iLCJpYXQiOjE3NjcyMjU2MDB9.lw23eis2fQvv5zifbFHpOEqnU5ZGFAgaHInNkO7Pn0c' } }, trang_thai: 200, json_co: { ten: 'canbo01' } },
      { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidGVuIjoiY2FuYm8wMSIsInZhaV90cm8iOiJsYW5oLWRhbyIsImlhdCI6MTc2NzIyNTYwMH0.MPWmPlmJcgM4K-QuLjXzbXq7gIlKEuwefCKemo-dfak' } }, trang_thai: 401 },
      { yeu_cau: { method: 'POST', url: '/api/dang-nhap', body: { mat_khau: 'sai' } }, trang_thai: 401 },
      { yeu_cau: { method: 'POST', url: '/api/dang-nhap', body: { mat_khau: 'mat-khau-de-hoc' } }, trang_thai: 200, json_co: { token: '*' } },
      { yeu_cau: { method: 'POST', url: '/api/dang-nhap', body: { mat_khau: 'mat-khau-de-hoc' } }, trang_thai: 429 },
      { ma_khong: 'JWT_SECRET ||' }]
  },
  {
    id: '1t', loai: 'shell', de: 'Tạo thư mục dự án, khởi tạo git, viết README rồi commit.',
    mau: '',
    giai: ma`
      mkdir -p du-an/src
      cd du-an
      git init
      git config --global user.name "Ban Hoc"
      #ghi ["README.md","# Dự án của tôi\n"]
      echo "console.log('chào');" > src/chao.js
      cat src/chao.js | wc -l
      git add .
      git commit -m "Them README va chao.js"
      git switch -c sua-loi
      echo "// sửa" >> src/chao.js
      git commit -am "Sua chao"
      git switch main
      git merge sua-loi
      ls -la
    `,
    kiem: [{ thu_muc: '~/du-an/src' }, { tep: '~/du-an/README.md', co_chu: 'Dự án' }, { git_commit: 2 }, { git_sach: true }, { git_nhanh: 'sua-loi' }, { tren_nhanh: 'main' }, { commit_co: 'README' }, { cwd: '~/du-an' }, { lenh_da_go: 'git merge' }]
  },
  {
    id: '1u', loai: 'shell', de: 'Chép dự án mẫu, tạo .env, chứng minh git bỏ qua nó.',
    mau: 'ls\n',
    giai: ma`
      git clone https://example.com/hop-thu-mau.git
      cd hop-thu-mau
      echo "JWT_SECRET=chi-de-hoc" > .env
      git status
      git check-ignore -v .env
      git add .
      git commit -m "Khong co gi"
      rm -r server
      git status
    `,
    kiem: [{ git_bo_qua: '~/hop-thu-mau/.env' }, { lenh_da_go: 'git check-ignore' }, { git_commit: 3, kho: '~/hop-thu-mau' }, { khong_tep: '~/hop-thu-mau/server' }]
  }
];
