
/* ----- SQL: sql.js (SQLite chạy trên trình duyệt) với cơ sở dữ liệu mẫu giống hộp thư ----- */
var CSDL_MAU = [
  "CREATE TABLE can_bo (id INTEGER PRIMARY KEY AUTOINCREMENT, ten_dang_nhap TEXT NOT NULL UNIQUE, vai_tro TEXT NOT NULL, khu_vuc TEXT);",
  "CREATE TABLE submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_tra_cuu TEXT NOT NULL UNIQUE, loai TEXT NOT NULL, noi_dung TEXT NOT NULL, an_danh INTEGER NOT NULL DEFAULT 1, trang_thai TEXT NOT NULL DEFAULT 'moi', khu_vuc TEXT, can_bo_id INTEGER, ngay_gui TEXT NOT NULL);",
  "CREATE TABLE danh_tinh (submission_id INTEGER PRIMARY KEY, ho_ten TEXT, so_dien_thoai TEXT);",
  "INSERT INTO can_bo (ten_dang_nhap, vai_tro, khu_vuc) VALUES ('canbo01','can-bo','Khu phố 1'),('canbo02','can-bo','Khu phố 2'),('canbo03','can-bo','Khu phố 3'),('lanhdao01','lanh-dao',NULL);",
  "INSERT INTO submissions (ma_tra_cuu, loai, noi_dung, an_danh, trang_thai, khu_vuc, can_bo_id, ngay_gui) VALUES " +
  "('K7M2QX','phan-anh','Đèn đường hẻm 12 hỏng nhiều ngày, buổi tối rất tối.',1,'da-xu-ly','Khu phố 1',1,'2026-11-02')," +
  "('P4N8RT','to-giac','Có người lạ thường xuyên tụ tập mua bán gần cổng trường.',1,'dang-xu-ly','Khu phố 2',2,'2026-11-05')," +
  "('H2W9KZ','gop-y','Đề nghị niêm yết lịch tiếp dân ở bảng tin khu phố.',0,'da-xu-ly','Khu phố 1',1,'2026-11-07')," +
  "('M5C3VA','phan-anh','Xe tải đậu chắn lối đi bộ vào giờ tan học.',1,'moi','Khu phố 3',NULL,'2026-11-10')," +
  "('T8J6PB','to-giac','Nghi có đánh bạc trong quán nước cuối hẻm 5.',1,'dang-xu-ly','Khu phố 3',3,'2026-11-12')," +
  "('R3Q7XE','phan-anh','Tiếng ồn karaoke sau 22 giờ nhiều đêm liền.',0,'da-xu-ly','Khu phố 2',2,'2026-11-15')," +
  "('B9F2NM','phan-anh','Rác thải đổ trộm ở bãi đất trống đầu đường.',1,'moi','Khu phố 1',NULL,'2026-11-18')," +
  "('W6D4KC','to-giac','Có tin nhắn giả danh công an yêu cầu chuyển tiền.',1,'moi','Khu phố 2',NULL,'2026-11-20')," +
  "('Z2M8HQ','gop-y','Nên có số điện thoại trực ban ghi rõ trên trang chủ.',1,'da-xu-ly','Khu phố 3',3,'2026-11-22')," +
  "('N7K5TA','phan-anh','Cây đổ chắn một nửa đường sau mưa lớn.',0,'dang-xu-ly','Khu phố 1',1,'2026-11-25')," +
  "('C4X9PW','to-giac','Xe máy không biển số chạy tốc độ cao ban đêm.',1,'moi','Khu phố 3',NULL,'2026-11-28')," +
  "('E8R3JV','phan-anh','Nắp cống bị mất trước số nhà 40.',1,'moi','Khu phố 2',NULL,'2026-12-01');",
  "INSERT INTO danh_tinh (submission_id, ho_ten, so_dien_thoai) VALUES (3,'enc:v1:4b1e…:9a07…:c2d8…','enc:v1:77f0…:15ce…:e391…'),(6,'enc:v1:0c9a…:d4b2…:8e16…','enc:v1:a2c4…:6f1b…:30d9…'),(10,'enc:v1:e5d1…:2b8f…:47aa…','enc:v1:91be…:c03d…:5f72…');"
].join('\n');

var SQL_SAN = null;
function sanSql() {
  if (!SQL_SAN) SQL_SAN = napThuVien('sql').then(function () { return window.initSqlJs(); }).catch(function (e) { SQL_SAN = null; throw e; });
  return SQL_SAN;
}
/* đổi vài cách viết riêng của MySQL sang SQLite để chạy được trong bản thử */
function sangSqlite(s) {
  s = String(s || '')
    .replace(/\b(?:BIG|SMALL|MEDIUM|TINY)?INT(?:EGER)?(?:\s*\(\d+\))?\s+(?:UNSIGNED\s+)?(?:NOT\s+NULL\s+)?AUTO_INCREMENT\s+PRIMARY\s+KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\b(?:BIG|SMALL|MEDIUM|TINY)?INT(?:EGER)?(?:\s*\(\d+\))?\s+(?:UNSIGNED\s+)?(?:NOT\s+NULL\s+)?PRIMARY\s+KEY\s+AUTO_INCREMENT/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    /* cột chép từ tệp SQL của dự án: chú thích cột và tự cập nhật giờ sửa không có ở SQLite */
    .replace(/\s+ON\s+UPDATE\s+CURRENT_TIMESTAMP\b/gi, '')
    .replace(/\s+COMMENT\s+'(?:[^'\\]|\\.|'')*'/gi, '')
    .replace(/\bAUTO_INCREMENT\b/gi, '')
    .replace(/\bUNSIGNED\b/gi, '')
    .replace(/\)\s*ENGINE\s*=\s*\w+[^;]*/gi, ')')
    .replace(/\bENUM\s*\([^)]*\)/gi, 'TEXT')
    .replace(/\bNOW\(\)/gi, "datetime('now','localtime')")
    .replace(/\bCURDATE\(\)/gi, "date('now','localtime')")
    .replace(/\bROW_COUNT\(\)/gi, 'changes()')
    .replace(/^\s*SHOW\s+TABLES\s*;?/gim, "SELECT name AS bang FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;")
    .replace(/^\s*(?:DESCRIBE|DESC)\s+`?(\w+)`?\s*;?/gim, "SELECT name AS cot, type AS kieu, CASE WHEN \"notnull\" THEN 'NO' ELSE 'YES' END AS cho_rong, CASE WHEN pk THEN 'PRI' ELSE '' END AS khoa FROM pragma_table_info('$1');");
  /* INSERT … ON DUPLICATE KEY UPDATE c = VALUES(c)  →  INSERT … ON CONFLICT DO UPDATE SET c = excluded.c */
  return s.split(';').map(function (cau) {
    var m = /ON\s+DUPLICATE\s+KEY\s+UPDATE/i.exec(cau);
    if (!m) return cau;
    return cau.slice(0, m.index) + 'ON CONFLICT DO UPDATE SET' + cau.slice(m.index + m[0].length).replace(/\bVALUES\s*\(\s*`?(\w+)`?\s*\)/gi, 'excluded.$1');
  }).join(';');
}
function chayHetSql(db, sql) {
  /* chạy từng câu; giữ kết quả của từng câu để hiện */
  var ket = [];
  var it = db.iterateStatements(sql);
  for (var st of it) {
    var cot = st.getColumnNames(), dong = [];
    var cau = thuGon(st.getSQL());
    while (st.step()) { if (dong.length < 500) dong.push(st.get()); }
    ket.push(cot.length ? { cau: cau, cot: cot, dong: dong } : { cau: cau, doi: db.getRowsModified() });
    st.free();
  }
  return ket;
}
function moCsdl(k) {
  return sanSql().then(function (SQL) {
    var db = new SQL.Database();
    db.exec(CSDL_MAU);
    if (k.nap) db.exec(sangSqlite(k.nap));
    return db;
  });
}
function giaiLoiSql(chu) {
  var m;
  if ((m = /no such table: (\S+)/.exec(chu))) return 'Không có bảng ' + m[1] + '. Gõ SHOW TABLES; để xem tên các bảng.';
  if ((m = /no such column: (\S+)/.exec(chu))) return 'Không có cột ' + m[1] + '. Gõ DESCRIBE tên_bảng; để xem các cột.';
  if (/syntax error/.test(chu)) return 'Sai cú pháp gần chỗ được chỉ: thường do thiếu dấu phẩy, thừa dấu phẩy trước FROM, hoặc quên nháy đơn quanh chữ.';
  if (/UNIQUE constraint failed/.test(chu)) return 'Giá trị bị trùng ở một cột không cho phép trùng (UNIQUE).';
  if (/NOT NULL constraint failed/.test(chu)) return 'Một cột bắt buộc (NOT NULL) đang bị bỏ trống.';
  if (/incomplete input/.test(chu)) return 'Câu SQL chưa kết thúc: thiếu nháy đóng hoặc ngoặc đóng.';
  return '';
}
function veBangSql(o, ket) {
  xoaCon(o);
  if (!ket.length) { o.appendChild(tao('p', { text: 'Không có câu SQL nào để chạy.' })); return; }
  ket.forEach(function (r, i) {
    if (!r.cot) { o.appendChild(tao('p', { text: '✓ ' + (r.cau.length > 70 ? r.cau.slice(0, 67) + '…' : r.cau) + ' → ' + r.doi + ' dòng bị thay đổi' })); return; }
    if (ket.length > 1) o.appendChild(tao('p', { style: 'font-family:JetBrains Mono,monospace;font-size:12.5px', text: (i + 1) + '. ' + (r.cau.length > 80 ? r.cau.slice(0, 77) + '…' : r.cau) }));
    var t = tao('table'), tr = tao('tr');
    r.cot.forEach(function (c) { tr.appendChild(tao('th', { text: c, attrs: { scope: 'col' } })); });
    t.appendChild(tao('thead', null, [tr]));
    var tb = tao('tbody');
    r.dong.forEach(function (d) { var tr2 = tao('tr'); d.forEach(function (x) { tr2.appendChild(tao('td', { text: x === null ? 'NULL' : String(x), style: x === null ? 'color:var(--muc-2);font-style:italic' : null })); }); tb.appendChild(tr2); });
    t.appendChild(tb);
    o.appendChild(t);
    o.appendChild(tao('p', { text: r.dong.length + ' dòng' + (r.dong.length >= 500 ? ' (chỉ hiện 500 dòng đầu)' : '') }));
  });
}
function giongDongSql(thuc, mong, theoThuTu) {
  function chuan(v) { return v === null ? '∅' : (typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v)); }
  var a = thuc.map(function (d) { return d.map(chuan).join('\u0001'); }), b = mong.map(function (d) { return d.map(chuan).join('\u0001'); });
  if (a.length !== b.length) return false;
  if (theoThuTu === false) { a = a.slice().sort(); b = b.slice().sort(); }
  for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
MAY_CHAY.sql = {
  chay: function (ctx, ma) {
    xoaCon(ctx.ketSql).appendChild(tao('p', { text: 'Đang nạp SQLite (lần đầu khoảng 1 MB)…' }));
    return moCsdl(ctx.k).then(function (db) {
      try { veBangSql(ctx.ketSql, chayHetSql(db, sangSqlite(ma))); }
      catch (e) {
        xoaCon(ctx.ketSql).appendChild(tao('p', { style: 'color:var(--do);font-weight:600', text: '✖ Lỗi SQL: ' + e.message }));
        var g = giaiLoiSql(String(e.message)); if (g) ctx.ketSql.appendChild(tao('p', { text: '↳ ' + g }));
      }
      db.close();
    }, function (e) { xoaCon(ctx.ketSql).appendChild(tao('p', { text: 'Không nạp được SQLite: ' + e.message })); });
  },
  cham: function (k, ma, ctx) {
    return moCsdl(k).then(function (db) {
      var ket = null, loi = null;
      try { ket = chayHetSql(db, sangSqlite(ma)); } catch (e) { loi = String(e.message); }
      if (ctx.ketSql) { if (ket) veBangSql(ctx.ketSql, ket); else xoaCon(ctx.ketSql).appendChild(tao('p', { style: 'color:var(--do);font-weight:600', text: '✖ Lỗi SQL: ' + loi })); }
      var cuoi = ket ? ket.filter(function (r) { return r.cot; }).pop() : null;
      var sach = boChuThichSql(ma).toLowerCase();
      var ds = (k.kiem || []).map(function (L) {
        var r;
        if (L.ma_co != null) r = { dat: sach.indexOf(String(L.ma_co).toLowerCase()) >= 0 };
        else if (L.ma_khong != null) r = { dat: sach.indexOf(String(L.ma_khong).toLowerCase()) < 0 };
        else if (loi) r = { dat: false, chi: 'lỗi SQL: ' + loi };
        else if (L.sau) {
          try { var kq2 = chayHetSql(db, sangSqlite(L.sau)).filter(function (x) { return x.cot; }).pop(); r = kq2 ? { dat: giongDongSql(kq2.dong, L.ra, L.thu_tu), chi: kq2.dong.length + ' dòng: ' + gtNgan(kq2.dong.slice(0, 3)) } : { dat: false, chi: 'câu kiểm không trả kết quả' }; }
          catch (e) { r = { dat: false, chi: e.message }; }
        } else if (L.ra) r = cuoi ? { dat: giongDongSql(cuoi.dong, L.ra, L.thu_tu), chi: cuoi.dong.length + ' dòng: ' + gtNgan(cuoi.dong.slice(0, 3)) + (cuoi.dong.length > 3 ? '…' : '') } : { dat: false, chi: 'chưa có câu SELECT nào trả kết quả' };
        else if (L.cot) r = cuoi ? { dat: giongSau(cuoi.cot.map(function (x) { return x.toLowerCase(); }), L.cot.map(function (x) { return x.toLowerCase(); })), chi: 'đang là ' + cuoi.cot.join(', ') } : { dat: false, chi: 'chưa có kết quả' };
        else if (L.thay_doi != null) { var sua = ket.filter(function (x) { return !x.cot; }).pop(); r = sua ? { dat: sua.doi === L.thay_doi, chi: sua.doi + ' dòng bị thay đổi' } : { dat: false, chi: 'chưa có câu INSERT/UPDATE/DELETE' }; }
        else r = { dat: false, chi: 'luật không rõ' };
        var mo = L.thay_doi != null ? (L.ten || 'Câu thay đổi cuối cùng ảnh hưởng đúng ' + L.thay_doi + ' dòng') : moTaLuat(L, 'sql');
        return { dat: r.dat, mo: mo, chi: r.chi, bao: L.bao };
      });
      db.close();
      return { dat: ds.every(function (x) { return x.dat; }), ds: ds };
    });
  }
};

/* ----- Máy chủ Express giả lập: chạy trong luồng phụ, gửi yêu cầu bằng tay hoặc tự động khi chấm ----- */
var CHU_TT = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
var DEM_YC = 0;
function guiYc(kqLuong, yc) {
  return new Promise(function (ok) {
    if (!kqLuong || !kqLuong.luong) { ok({ khong_chay: true }); return; }
    var so = ++DEM_YC;
    var gio = setTimeout(function () { delete kqLuong.cho[so]; ok({ treo: true }); }, 2500);
    kqLuong.cho[so] = function (kq) { clearTimeout(gio); ok(kq); };
    try { kqLuong.luong.postMessage({ t: 'yeu-cau', so: so, yc: yc }); } catch (e) { clearTimeout(gio); ok({ loi: String(e) }); }
  });
}
function khoiDongMayChu(ma, ctx) {
  return chayLuong(boModule(ma, true), [], ctx, capEnv(ctx.k), true).then(function (kq) {
    kq.cho = {};
    kq.khiPhanHoi = function (d) { var f = kq.cho[d.so]; if (f) { delete kq.cho[d.so]; f(d.kq); } };
    return kq;
  });
}
function veTraLoi(o, yc, kq) {
  xoaCon(o);
  if (kq.khong_chay) { o.appendChild(tao('span', { 'class': 'tt loi', text: 'Máy chủ chưa chạy. Bấm ▶ Chạy trước.' })); return; }
  if (kq.khong_app) { o.appendChild(tao('span', { 'class': 'tt loi', text: 'Chưa thấy app Express nào. Mã cần có const app = express();' })); return; }
  if (kq.treo) { o.appendChild(tao('span', { 'class': 'tt loi', text: 'Máy chủ treo: không trả lời trong 2,5 giây (có vòng lặp không dừng?). Đã tắt, bấm ▶ Chạy lại.' })); return; }
  if (kq.khong_tra_loi) { o.appendChild(tao('span', { 'class': 'tt loi', text: kq.async_loi ? 'Hàm async báo lỗi mà không ai bắt, nên yêu cầu bị bỏ lơ. Bọc bằng try/catch rồi trả res.status(500).' : 'Máy chủ nhận yêu cầu nhưng không trả lời: có nhánh nào quên res.json(...) hoặc next()?' })); return; }
  var tt = kq.trang_thai;
  o.appendChild(tao('span', { 'class': 'tt ' + (tt < 400 ? 'ok' : 'loi'), text: 'HTTP ' + tt + ' ' + (CHU_TT[tt] || '') }));
  o.appendChild(document.createTextNode('\n'));
  Object.keys(kq.headers || {}).forEach(function (h) { o.appendChild(tao('span', { style: 'color:var(--muc-2)', text: h + ': ' + kq.headers[h] + '\n' })); });
  o.appendChild(document.createTextNode('\n'));
  var than = kq.than || '';
  if (kq.json !== undefined) { try { than = JSON.stringify(kq.json, null, 2); } catch (e) { } }
  o.appendChild(document.createTextNode(than || '(không có nội dung)'));
}
MAY_CHAY.express = {
  bangPhai: function (ctx, dauXem) {
    var p = ctx.phai;
    p.appendChild(dauXem('Gửi thử yêu cầu tới máy chủ của bạn'));
    var form = tao('form', { 'class': 'yeu-cau', attrs: { 'aria-label': 'Yêu cầu thử' } });
    var pt = tao('select', { attrs: { 'aria-label': 'Phương thức' } });
    ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].forEach(function (m) { pt.appendChild(tao('option', { text: m, attrs: { value: m } })); });
    var url = tao('input', { attrs: { type: 'text', value: '/api/', 'aria-label': 'Đường dẫn', spellcheck: 'false' } });
    var than = tao('textarea', { attrs: { 'aria-label': 'Thân yêu cầu (JSON)', placeholder: 'Thân yêu cầu dạng JSON, ví dụ {"noi_dung": "…"} (để trống nếu là GET)', spellcheck: 'false' } });
    var ip = tao('input', { attrs: { type: 'text', value: '203.0.113.10', 'aria-label': 'IP của người gửi', spellcheck: 'false' } });
    var td = tao('textarea', { attrs: { 'aria-label': 'Tiêu đề thêm', placeholder: 'Tiêu đề thêm, mỗi dòng một cái. Ví dụ:\nAuthorization: Bearer abc\nX-Forwarded-For: 198.51.100.7', spellcheck: 'false' }, style: 'min-height:48px' });
    var gui = tao('button', { 'class': 'nut nho', text: 'Gửi yêu cầu', attrs: { type: 'submit' } });
    form.appendChild(pt); form.appendChild(url); form.appendChild(than);
    var chiTiet = tao('details', { style: 'grid-column:1/-1;font-size:13.5px' }, [tao('summary', { text: 'IP người gửi và tiêu đề (tuỳ chọn)', style: 'cursor:pointer;color:var(--muc-2)' }),
      tao('div', { style: 'display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;margin-top:8px;align-items:center' }, [tao('span', { text: 'IP (req.ip)' }), ip, td])]);
    form.appendChild(chiTiet);
    form.appendChild(gui);
    p.appendChild(form);
    if (ctx.k.mau_yc && ctx.k.mau_yc.length) {
      var nhanh = tao('div', { 'class': 'hang-nut', style: 'padding:0 12px 10px;margin:0;background:var(--giay);border-bottom:1.5px solid var(--vien)' }, [tao('small', { text: 'Thử nhanh:', style: 'color:var(--muc-2)' })]);
      ctx.k.mau_yc.forEach(function (m) {
        nhanh.appendChild(tao('button', { 'class': 'nut-chu', text: (m.method || 'GET') + ' ' + m.url + (m.ten ? ' (' + m.ten + ')' : ''), attrs: { type: 'button' }, style: 'font-size:13px', on: { click: function () {
          pt.value = m.method || 'GET'; url.value = m.url; than.value = m.body !== undefined ? JSON.stringify(m.body, null, 1) : ''; if (m.ip) ip.value = m.ip;
          td.value = m.headers ? Object.keys(m.headers).map(function (h) { return h + ': ' + m.headers[h]; }).join('\n') : '';
          form.requestSubmit ? form.requestSubmit() : gui.click();
        } } }));
      });
      p.appendChild(nhanh);
    }
    ctx.phanHoi = tao('div', { 'class': 'phan-hoi', attrs: { 'aria-live': 'polite' }, text: 'Bấm ▶ Chạy để bật máy chủ, rồi gửi yêu cầu thử.' });
    p.appendChild(ctx.phanHoi);
    ctx.bang = tao('div', { 'class': 'bang-dieu', attrs: { role: 'log' }, style: 'min-height:56px;max-height:140px' });
    p.appendChild(ctx.bang);
    var self = this;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var yc = { method: pt.value, url: url.value.trim() || '/', ip: ip.value.trim() || '203.0.113.10', headers: {} };
      td.value.split('\n').forEach(function (d) { var i = d.indexOf(':'); if (i > 0) yc.headers[d.slice(0, i).trim()] = d.slice(i + 1).trim(); });
      if (than.value.trim()) { try { yc.body = JSON.parse(than.value); } catch (x) { xoaCon(ctx.phanHoi).appendChild(tao('span', { 'class': 'tt loi', text: 'Thân yêu cầu không phải JSON hợp lệ: ' + x.message })); return; } }
      var maNay = ctx.layMa ? ctx.layMa() : '';
      var bat = (!ctx.mayChu || ctx.maMayChu !== maNay) ? self.chay(ctx, maNay) : Promise.resolve();
      bat.then(function () { return guiYc(ctx.mayChu, yc); }).then(function (kq) {
        if (kq.treo) self.dung(ctx);
        veTraLoi(ctx.phanHoi, yc, kq);
      });
    });
  },
  dung: function (ctx) { if (ctx.mayChu && ctx.mayChu.luong) { ctx.mayChu.luong.terminate(); URL.revokeObjectURL(ctx.mayChu.luong.__url); } ctx.mayChu = null; },
  chay: function (ctx, ma) {
    this.dung(ctx);
    if (ctx.bang) xoaCon(ctx.bang);
    var self = this;
    return khoiDongMayChu(ma, ctx).then(function (kq) {
      if (kq.qua_gio || (kq.loi.length && !kq.coApp)) { self.dung(ctx); ctx.mayChu = null; if (ctx.phanHoi) xoaCon(ctx.phanHoi).appendChild(tao('span', { 'class': 'tt loi', text: 'Máy chủ không khởi động được. Xem lỗi ở bảng điều khiển bên dưới.' })); return; }
      ctx.mayChu = kq; ctx.maMayChu = ma;
      THU_SONG[ctx.id] = { dung: function () { self.dung(ctx); } };
      if (ctx.phanHoi && !ctx.an) xoaCon(ctx.phanHoi).appendChild(tao('span', { 'class': 'tt ok', text: kq.coApp ? 'Máy chủ đã chạy. Gửi một yêu cầu thử ở trên.' : 'Mã đã chạy nhưng chưa tạo app Express.' }));
    });
  },
  cham: function (k, ma, ctx) {
    var self = this;
    ctx.dung = function () { self.dung(ctx); };
    return this.chay(ctx, ma).then(function () {
      var ds = [], luat = k.kiem || [], i = 0;
      var kq = ctx.mayChu;
      function tiep() {
        if (i >= luat.length) return Promise.resolve();
        var L = luat[i++];
        if (L.ma_co != null || L.ma_khong != null) { var s = boChuThich(ma); ds.push({ dat: L.ma_co != null ? s.indexOf(L.ma_co) >= 0 : s.indexOf(L.ma_khong) < 0, mo: moTaLuat(L, 'express'), bao: L.bao }); return tiep(); }
        if (L.log_co != null || L.log != null || L.khong_loi) { var r0 = kiemLog(L, kq ? kq.logs : [], kq ? kq.loi : []); ds.push({ dat: r0.dat, mo: moTaLuat(L, 'express'), chi: r0.chi, bao: L.bao }); return tiep(); }
        if (!L.yeu_cau) { ds.push({ dat: false, mo: moTaLuat(L, 'express'), chi: 'luật không rõ' }); return tiep(); }
        return guiYc(kq, JSON.parse(JSON.stringify(L.yeu_cau))).then(function (tl) {
          if (ctx.phanHoi) veTraLoi(ctx.phanHoi, L.yeu_cau, tl);
          var mo = moTaLuat(L, 'express'), r = { dat: true, chi: '' };
          if (tl.khong_chay || tl.khong_app || tl.treo || tl.khong_tra_loi) r = { dat: false, chi: tl.khong_chay ? 'máy chủ không chạy' : (tl.khong_app ? 'chưa có app Express' : (tl.treo ? 'máy chủ treo' : 'máy chủ không trả lời')) };
          else {
            var loi = [];
            if (L.trang_thai && tl.trang_thai !== L.trang_thai) loi.push('mã ' + tl.trang_thai);
            if (L.json_co && !khopMot(tl.json, L.json_co)) loi.push('JSON ' + gtNgan(tl.json));
            if (L.co_chu_tra && String(tl.than).indexOf(L.co_chu_tra) < 0) loi.push('không có “' + L.co_chu_tra + '”');
            if (L.khong_co_chu && String(tl.than).indexOf(L.khong_co_chu) >= 0) loi.push('trả lời có lộ “' + L.khong_co_chu + '”');
            if (L.tieu_de) Object.keys(L.tieu_de).forEach(function (h) { var v = tl.headers[h.toLowerCase()]; if (v === undefined || (L.tieu_de[h] !== '*' && v !== L.tieu_de[h])) loi.push('thiếu tiêu đề ' + h); });
            if (loi.length) r = { dat: false, chi: loi.join('; ') };
          }
          ds.push({ dat: r.dat, mo: mo, chi: r.chi, bao: L.bao });
          if (tl.treo) { self.dung(ctx); kq = null; }
          return tiep();
        });
      }
      return tiep().then(function () {
        if (!ctx.mayChu && !ds.length) ds.push({ dat: false, mo: 'Máy chủ khởi động được', chi: 'xem lỗi trong bảng điều khiển' });
        if (!ctx.mayChu && luat.length && ds.every(function (x) { return x.dat; })) ds.push({ dat: false, mo: 'Máy chủ khởi động được' });
        return { dat: ds.length > 0 && ds.every(function (x) { return x.dat; }), ds: ds };
      });
    });
  },
  xoa: function (ctx) { this.dung(ctx); if (ctx.phanHoi) ctx.phanHoi.textContent = 'Bấm ▶ Chạy để bật máy chủ, rồi gửi yêu cầu thử.'; }
};
