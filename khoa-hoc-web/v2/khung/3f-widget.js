
/* ===== bản thử tương tác trong bài (widget) ===== */
var TIEU_WG = {
  'byte-chu': 'Mỗi chữ tốn bao nhiêu byte?',
  'tach-url': 'Tách một địa chỉ web thành từng phần',
  'mo-phong-gui': 'Gửi một lá thư và chờ thư trả lời',
  'lop-trang': 'Tắt từng lớp của một trang',
  'hanh-trinh': 'Hành trình một lá thư qua bảy trạm',
  'hop-model': 'Mô hình hộp: kéo để thấy lề, viền, đệm',
  'flex-thu': 'Flexbox: đổi từng thuộc tính, xem ngay',
  'kiem-sdt': 'Kiểm số điện thoại như máy chủ của dự án',
  'sinh-ma': 'Sinh mã tra cứu 6 ký tự',
  'bam-ma-hoa': 'Băm và mã hoá ngay trên máy bạn',
  'dua-dem': 'Hai yêu cầu đến cùng lúc: đếm thế nào cho đúng?',
  'lop-bao-ve': 'Nhiều lớp bảo vệ: tắt một lớp, xem chuyện gì xảy ra',
  'sql-tiem': 'SQL injection: nối chuỗi và câu có tham số'
};
function veWidget(k, cha, n) {
  var f = WIDGET[k.ten];
  if (!f) return;
  var w = tao('div', { 'class': 'wg' }, [tao('p', { 'class': 'wg-tieu', text: k.tieu || TIEU_WG[k.ten] || 'Thử ngay' })]);
  if (k.loi) w.appendChild(chuNho(k.loi, tao('p', { style: 'margin:0 0 10px;font-size:15px' })));
  cha.appendChild(w);
  try { f(w, k, n); } catch (e) { w.appendChild(tao('p', { 'class': 'loi-chu', text: 'Bản thử này chưa chạy được trên trình duyệt của bạn.' })); }
}
function nhanO(chu, o) { return tao('label', { style: 'display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:14.5px' }, [chu, o]); }
var WIDGET = {};

/* ngày 2: chữ và byte */
WIDGET['byte-chu'] = function (w, k) {
  var o = tao('input', { 'class': 'o', attrs: { type: 'text', value: k.mau || 'Phản ánh 🚨', maxlength: '40', spellcheck: 'false' } });
  w.appendChild(nhanO('Gõ vài chữ (thử chữ có dấu và biểu tượng cảm xúc)', o));
  var ds = tao('div', { 'class': 'byte-o', attrs: { 'aria-live': 'polite' } }), tong = tao('p', { 'class': 'byte-tong' });
  w.appendChild(ds); w.appendChild(tong);
  var enc = new TextEncoder();
  function ve() {
    xoaCon(ds);
    var chu = Array.from(o.value.normalize('NFC')), soByte = 0;
    chu.forEach(function (c) {
      var b = enc.encode(c); soByte += b.length;
      var hex = Array.prototype.map.call(b, function (x) { return x.toString(16).toUpperCase().padStart(2, '0'); }).join(' ');
      ds.appendChild(tao('div', { 'class': 'byte-chu', attrs: { title: 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') } }, [tao('b', { text: c === ' ' ? '␣' : c }), tao('span', { text: hex }), tao('span', { text: b.length + ' byte' })]));
    });
    xoaCon(tong).appendChild(document.createTextNode(chu.length + ' ký tự nhưng tốn '));
    tong.appendChild(tao('b', { text: soByte + ' byte' }));
    tong.appendChild(document.createTextNode(' khi lưu bằng UTF-8. Chữ không dấu 1 byte, chữ có dấu tiếng Việt thường 2–3 byte, biểu tượng cảm xúc 4 byte.'));
  }
  o.addEventListener('input', ve); ve();
};

/* ngày 4: URL */
WIDGET['tach-url'] = function (w, k) {
  var o = tao('input', { 'class': 'o', attrs: { type: 'url', value: k.mau || 'https://hopthu.example.com:443/tra-cuu?ma=K7M2QX#ket-qua', spellcheck: 'false', 'aria-label': 'Địa chỉ web' } });
  w.appendChild(nhanO('Dán hoặc gõ một địa chỉ web', o));
  var ve = tao('div', { 'class': 'url-ve', attrs: { 'aria-hidden': 'true' } }), bang = tao('dl', { 'class': 'url-bang' }), loi = tao('p', { 'class': 'loi-chu', attrs: { hidden: true } });
  w.appendChild(ve); w.appendChild(bang); w.appendChild(loi);
  var MAU = { gt: 'var(--do)', tm: 'var(--tim)', cong: 'var(--muc-2)', dd: 'var(--xanh)', ts: 'var(--da-quang-dac)', neo: 'var(--muc)' };
  function giaiMa(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function them(loai, chu) { if (!chu) return; var sp = tao('span', { text: chu }); sp.style.setProperty('--mau', MAU[loai]); ve.appendChild(sp); }
  function dong(loai, ten, gt, giai) {
    var mau = tao('i'); mau.style.setProperty('--mau', MAU[loai]);
    bang.appendChild(tao('dt', null, [mau, ten]));
    var dd = tao('dd', null, [gt ? tao('code', { text: gt }) : '(không ghi)']);
    dd.appendChild(chuNho(giai, tao('small')));
    bang.appendChild(dd);
  }
  function chay() {
    var s = o.value.trim(), u = null;
    xoaCon(ve); xoaCon(bang);
    try { u = new URL(s); } catch (e) { u = null; }
    if (!u || !/^https?:$/.test(u.protocol) || !u.hostname) { ve.hidden = true; loi.hidden = false; loi.textContent = s ? 'Chưa tách được: địa chỉ đầy đủ phải bắt đầu bằng https:// hoặc http://, rồi tới tên miền.' : 'Gõ một địa chỉ để tách.'; return; }
    ve.hidden = false; loi.hidden = true;
    var https = u.protocol === 'https:', host = u.hostname, nhan = host.split('.');
    var giaiTen = (host === 'localhost' || host === '127.0.0.1') ? 'Chính máy bạn đang dùng ([[57]]).' : /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ? 'Địa chỉ IP viết thẳng, không cần hỏi DNS ([[3]]).' : 'DNS đổi tên này thành địa chỉ IP ([[4]]).' + (nhan.length > 2 ? ' Phần “' + nhan[0] + '.” đứng đầu là tên miền con.' : '');
    var thamSo = []; u.searchParams.forEach(function (v, key) { thamSo.push(key + ' = ' + v); });
    them('gt', u.protocol + '//'); them('tm', host); if (u.port) them('cong', ':' + u.port);
    them('dd', giaiMa(u.pathname)); them('ts', giaiMa(u.search)); them('neo', giaiMa(u.hash));
    dong('gt', 'Giao thức', u.protocol, https ? 'Có niêm phong: nội dung được mã hoá trên đường đi ([[6]]).' : 'Không niêm phong: ai ở giữa đường cũng đọc được ([[6]]).');
    dong('tm', 'Tên miền', host, giaiTen);
    dong('cong', 'Cổng', u.port, u.port ? 'Cổng ghi rõ trong địa chỉ.' : 'Không ghi thì ' + (https ? 'https dùng cổng 443.' : 'http dùng cổng 80.'));
    dong('dd', 'Đường dẫn', giaiMa(u.pathname), 'Trang hay tài nguyên nào trên máy chủ.');
    dong('ts', 'Tham số', giaiMa(u.search), thamSo.length ? 'Dữ liệu gửi kèm: ' + thamSo.join(', ') + '. Nằm cả trong lịch sử trình duyệt và nhật ký máy chủ, nên không bao giờ đặt bí mật ở đây.' : 'Không có dữ liệu gửi kèm.');
    dong('neo', 'Neo', giaiMa(u.hash), u.hash ? 'Trình duyệt dùng để cuộn tới đúng chỗ; không gửi lên máy chủ.' : 'Không có.');
  }
  o.addEventListener('input', chay); chay();
};

/* ngày 5 và 52: gửi thư, chờ, ba kiểu kết cục */
WIDGET['mo-phong-gui'] = function (w) {
  var hang = tao('div', { 'class': 'hang-nut', style: 'margin:0' });
  var cac = [['ok', 'Gửi: máy chủ nhận'], ['429', 'Gửi: gửi quá nhanh'], ['mang', 'Gửi: mất mạng']];
  var nut = cac.map(function (c) { var b = tao('button', { 'class': 'nut nho' + (c[0] === 'ok' ? '' : ' phu'), text: c[1], attrs: { type: 'button' } }); hang.appendChild(b); return b; });
  w.appendChild(hang);
  var bam = tao('button', { 'class': 'nut-chu', text: 'Bấm thử trong lúc chờ: 0', attrs: { type: 'button' } });
  var khungBam = tao('p', { attrs: { hidden: true }, style: 'margin:8px 0 0' }, [bam]);
  w.appendChild(khungBam);
  var nk = tao('div', { 'class': 'nhat-ky', attrs: { role: 'log', 'aria-live': 'polite' } });
  w.appendChild(nk);
  var dem = 0, dang = false;
  bam.addEventListener('click', function () { dem++; bam.textContent = 'Bấm thử trong lúc chờ: ' + dem; });
  function dong(loai, s) { nk.appendChild(tao('div', { 'class': loai, text: s })); }
  nut.forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (dang) return;
      dang = true; nut.forEach(function (x) { x.disabled = true; });
      xoaCon(nk); dem = 0; bam.textContent = 'Bấm thử trong lúc chờ: 0'; khungBam.hidden = false;
      var kieu = cac[i][0];
      dong('t', "const res = await fetch('/api/submissions', { method: 'POST', body: … })");
      dong('cho', '… đang chờ thư trả lời. Trang vẫn chạy: thử bấm nút bên trên.');
      choMs(kieu === 'mang' ? 2600 : 1800).then(function () {
        if (kieu === 'ok') { dong('ok', '← 201 Created'); dong('t', 'const kq = await res.json()'); return choMs(500).then(function () { var ma = sinhMaTraCuu(); dong('ok', "kq = { ma_tra_cuu: '" + ma + "' }"); dong('ok', 'Hiện cho người dân: Mã tra cứu của bạn là ' + ma); }); }
        if (kieu === '429') { dong('loi', '← 429 Too Many Requests'); dong('t', 'res.status === 429 → đi vào nhánh báo chậm lại'); dong('loi', 'Hiện cho người dân: Bạn gửi hơi nhanh, thử lại sau ít phút.'); return; }
        dong('loi', '✗ TypeError: Failed to fetch (không có thư trả lời nào)'); dong('t', 'catch (loi) → đi vào nhánh mất mạng'); dong('loi', 'Hiện cho người dân: Mất kết nối. Nội dung bạn gõ vẫn còn, thử gửi lại.');
      }).then(function () {
        dong('t', dem ? 'Trong lúc chờ, bạn đã bấm ' + dem + ' lần và trang không hề đơ: chờ mạng không chặn trang.' : 'Thử lại và bấm nút “Bấm thử” trong lúc chờ: trang không đơ.');
        nut.forEach(function (x) { x.disabled = false; }); dang = false;
      });
    });
  });
};

/* ngày 7: ba lớp HTML, CSS, JavaScript */
WIDGET['lop-trang'] = function (w) {
  var css = tao('input', { attrs: { type: 'checkbox', checked: true } }), js = tao('input', { attrs: { type: 'checkbox', checked: true } });
  w.appendChild(tao('div', { 'class': 'lop-nut' }, [tao('label', null, [css, 'CSS (áo)']), tao('label', null, [js, 'JavaScript (cử động)'])]));
  var nd = tao('textarea', { 'class': 'mf-o', attrs: { rows: '3', 'aria-label': 'Nội dung phản ánh' } });
  var tb = tao('p', { 'class': 'mf-tb', attrs: { 'aria-live': 'polite' } });
  var form = tao('form', { 'class': 'mf', attrs: { novalidate: true } }, [tao('p', { 'class': 'mf-t', text: 'Gửi phản ánh' }), tao('span', { 'class': 'mf-n', text: 'Nội dung' }), nd, tao('button', { 'class': 'mf-b', text: 'Gửi', attrs: { type: 'submit' } }), tb]);
  var khung = tao('div', { 'class': 'lop-khung' }, [form]);
  var ghiGoc = 'Bỏ trống nội dung rồi bấm Gửi; sau đó tắt từng lớp và thử lại.';
  var ghi = tao('p', { 'class': 'lop-ghi', text: ghiGoc, attrs: { 'aria-live': 'polite' } });
  w.appendChild(khung); w.appendChild(ghi);
  function capNhat() {
    khung.classList.toggle('khong-css', !css.checked);
    ghi.textContent = !css.checked && !js.checked ? 'Tắt cả hai: chỉ còn HTML trơn. Nội dung vẫn còn, nhưng không đẹp và không biết phản hồi.' : !css.checked ? 'CSS đã tắt: chữ và ô nhập còn nguyên, chỉ mất màu, khung và khoảng cách.' : !js.checked ? 'JavaScript đã tắt: bấm Gửi sẽ không còn ai kiểm tra hay báo gì.' : ghiGoc;
    tb.textContent = ''; tb.className = 'mf-tb';
  }
  css.addEventListener('change', capNhat); js.addEventListener('change', capNhat);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!js.checked) { tb.textContent = ''; ghi.textContent = 'JavaScript đang tắt: không có gì kiểm tra cả. Trang thật sẽ gửi thẳng đi, vì vậy máy chủ luôn phải tự kiểm lại.'; return; }
    if (!nd.value.trim()) { tb.textContent = 'Bạn chưa nhập nội dung.'; tb.className = 'mf-tb loi'; }
    else { tb.textContent = 'Trình duyệt đã kiểm xong. Trang thật sẽ gửi tới máy chủ, và máy chủ kiểm lại lần nữa.'; tb.className = 'mf-tb ok'; }
  });
};

/* ngày 8: hành trình bảy trạm */
var TRAM = [
  { ten: 'Trình duyệt', vung: 'Máy người dân', tieu: 'Trình duyệt soạn lá thư', chu: 'Người dân mở web trên điện thoại, gõ nội dung, có thể không để lại tên. JavaScript của trang kiểm sơ bộ (thiếu nội dung, số điện thoại sai dạng) để người dân sửa ngay. Bấm Gửi, trình duyệt gói mọi thứ thành JSON và gửi một yêu cầu `POST /api/submissions`.', the: ['Giao diện (frontend)', 'React + TypeScript', 'thư mục src/'], hoc: 'Học kỹ ở [[7]], [[19]] và [[40]].', svg: '<rect x="13" y="5" width="22" height="38" rx="4"/><path d="M13 12h22M13 36h22M18 18h12M18 23h12M18 28h7"/>' },
  { ten: 'HTTPS niêm phong', vung: 'Đường truyền', tieu: 'HTTPS niêm phong lá thư', chu: 'Lá thư đi qua wifi, nhà mạng và nhiều máy trung gian. HTTPS mã hoá đường truyền: người ở giữa chỉ biết bạn vào tên miền nào, không đọc được nội dung. Chứng chỉ chứng minh đây đúng là máy chủ của đơn vị, không phải trang giả.', the: ['HTTPS / TLS', "chứng chỉ Let's Encrypt"], hoc: 'Học kỹ ở [[6]] và [[88]].', svg: '<circle cx="21" cy="22" r="14"/><path d="M7 22h28M21 8c-5.5 4-5.5 24 0 28M21 8c5.5 4 5.5 24 0 28"/><rect class="nen" x="28" y="29" width="14" height="11" rx="2"/><path d="M31 29v-3a4 4 0 0 1 8 0v3"/>' },
  { ten: 'Nginx gác cổng', vung: 'Phía máy chủ', tieu: 'Nginx gác cổng', chu: 'Nginx đứng ở cổng 443, mở lớp niêm phong HTTPS rồi chuyển thư vào trong: thư của người dân sang máy chủ công khai, thư của cán bộ sang máy chủ cán bộ. Hai máy chủ đó chỉ nhận kết nối từ chính máy, nên từ Internet chỉ vào được qua Nginx.', the: ['Nginx', 'proxy ngược'], hoc: 'Học kỹ ở [[60]] và [[88]].', svg: '<path d="M8 42V19M40 42V19M5 19h38M8 19c0-7 7-12 16-12s16 5 16 12M15 42V25M21 42V25M27 42V25M33 42V25M4 42h40"/>' },
  { ten: 'Máy chủ kiểm tra', vung: 'Phía máy chủ', tieu: 'Máy chủ công khai kiểm tra', chu: 'Lá thư đi qua một chuỗi trạm kiểm (middleware): có phải người máy không, có gửi dồn dập không, dữ liệu có đúng dạng được phép không. Trạm nào thấy sai thì trả lời từ chối ngay và thư không đi tiếp.', the: ['Node.js + Express', 'middleware', 'may-chu-cong-khai.js'], hoc: 'Học kỹ ở [[59]], [[61]], [[62]] và [[79]].', svg: '<rect x="5" y="7" width="26" height="10" rx="2"/><rect x="5" y="19" width="26" height="10" rx="2"/><rect x="5" y="31" width="26" height="10" rx="2"/><path d="M10 12h2M10 24h2M10 36h2"/><path class="nen" d="M37 21l7 3v6c0 5-3 8.5-7 10.5-4-2-7-5.5-7-10.5v-6z"/><path d="M34 31l2.5 2.5 4.5-5"/>' },
  { ten: 'Mã hoá danh tính', vung: 'Phía máy chủ', tieu: 'Khoá danh tính vào két', chu: 'Tên và số điện thoại người gửi được mã hoá AES-256-GCM bằng khoá `ENCRYPTION_KEY` trước khi cất. Số điện thoại còn được băm kèm `HASH_PEPPER` để dò tin rác mà không cần biết số thật. Thiếu khoá thì máy chủ từ chối khởi động: từ chối còn hơn lưu danh tính dạng chữ trần.', the: ['AES-256-GCM', 'HMAC-SHA256', 'lib/crypto.js'], hoc: 'Học kỹ ở [[65]], [[76]] và [[77]].', svg: '<rect x="6" y="7" width="36" height="31" rx="3"/><rect x="11" y="12" width="26" height="21" rx="2"/><circle cx="24" cy="22.5" r="5.5"/><path d="M24 17v2.5M24 25.5V28M18.5 22.5H21M27 22.5h2.5M11 38v3.5M37 38v3.5"/>' },
  { ten: 'Tủ MySQL', vung: 'Phía máy chủ', tieu: 'Cất vào tủ MySQL, trả mã tra cứu', chu: 'Máy chủ ghi một hàng mới vào bảng `submissions` bằng câu lệnh có tham số, rồi gửi thư trả lời mã `201` kèm mã tra cứu 6 ký tự. Người dân giữ mã này để xem tiến độ xử lý mà không cần để lại tên tuổi.', the: ['MySQL', 'SQL có tham số', 'mã tra cứu'], hoc: 'Học kỹ ở [[67]], [[71]] và [[78]].', svg: '<rect x="10" y="4" width="28" height="40" rx="2"/><path d="M10 17.5h28M10 30.5h28M20 11h8M20 24h8M20 37h8"/>' },
  { ten: 'Trang cán bộ', vung: 'Máy cán bộ', tieu: 'Cán bộ đọc qua cửa riêng', chu: 'Cán bộ đăng nhập trang cán bộ (mật khẩu băm bcrypt, thẻ JWT); thư đi qua máy chủ cán bộ, một cửa riêng tách khỏi phía người dân. Quyền xem chia theo vai, và mỗi lần xem danh tính người gửi đều ghi vào nhật ký.', the: ['máy chủ cán bộ', 'bcrypt + JWT', 'may-chu-can-bo.js'], hoc: 'Học kỹ ở [[63]], [[64]] và [[84]].', svg: '<rect x="9" y="11" width="30" height="21" rx="2"/><path d="M4 36h40l-3 4H7z"/><circle cx="24" cy="18.5" r="3.5"/><path d="M17.5 29c1.5-3.5 4-5 6.5-5s5 1.5 6.5 5"/>' }
];
WIDGET['hanh-trinh'] = function (w) {
  var luoi = tao('div', { 'class': 'ht-luoi' });
  [['v1', 'Máy người dân'], ['v2', 'Đường truyền'], ['v3', 'Phía máy chủ'], ['v4', 'Máy cán bộ']].forEach(function (v) { luoi.appendChild(tao('div', { 'class': 'vung ' + v[0], attrs: { 'aria-hidden': 'true' } }, [tao('span', { text: v[1] })])); });
  var tram = TRAM.map(function (t, i) {
    var b = tao('button', { 'class': 'tram', attrs: { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Trạm ' + (i + 1) + ': ' + t.ten } });
    b.appendChild(tao('span', { 'class': 'vong', html: '<svg viewBox="0 0 48 48" aria-hidden="true">' + t.svg + '</svg>' }, [tao('span', { 'class': 'so', text: i + 1, attrs: { 'aria-hidden': 'true' } })]));
    b.appendChild(tao('span', { 'class': 'ten', text: t.ten }));
    luoi.appendChild(b); return b;
  });
  var la = tao('div', { 'class': 'la-thu', attrs: { 'aria-hidden': 'true' }, html: '<svg viewBox="0 0 40 30"><rect class="than" x="2" y="5" width="36" height="23" rx="3"/><path class="nap" d="M3 7l17 12 17-12"/><circle class="sap" cx="20" cy="19" r="5"/></svg>' });
  luoi.appendChild(la);
  var ct = tao('div', { 'class': 'ht-ct', attrs: { 'aria-live': 'polite' } });
  var chay = tao('button', { 'class': 'nut', text: '▶ Gửi thử cả hành trình', attrs: { type: 'button', 'aria-pressed': 'false' } });
  var truoc = tao('button', { 'class': 'nut phu nho', text: '◀ Trước', attrs: { type: 'button' } }), sau = tao('button', { 'class': 'nut phu nho', text: 'Sau ▶', attrs: { type: 'button' } });
  var dem = tao('span');
  w.appendChild(tao('div', { 'class': 'ht' }, [luoi, ct, tao('div', { 'class': 'ht-dk' }, [chay, tao('div', { 'class': 'ht-buoc' }, [truoc, dem, sau]), tao('p', { 'class': 'ht-meo', text: 'Bấm vào từng trạm để đọc. Khi đang chọn một trạm, phím ← → cũng chuyển được.' })])]));
  var i = 0, hen = 0, dangChay = false, raf = 0;
  function datLa(ngay) {
    var v = $('.vong', tram[i]), r = v.getBoundingClientRect(), g = luoi.getBoundingClientRect();
    if (!g.width) return;
    var x = r.left - g.left + r.width / 2 - la.offsetWidth / 2, y = Math.max(0, r.top - g.top - la.offsetHeight - 6);
    if (ngay) la.style.transition = 'none';
    la.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    if (ngay) { void la.offsetWidth; la.style.transition = ''; }
    la.classList.toggle('niem-phong', i === 1);
  }
  function dung() { dangChay = false; clearTimeout(hen); chay.textContent = '▶ Gửi thử cả hành trình'; chay.setAttribute('aria-pressed', 'false'); }
  function chon(k, tuNguoi) {
    i = Math.max(0, Math.min(tram.length - 1, k));
    tram.forEach(function (t, j) { t.classList.toggle('dang', j === i); t.classList.toggle('qua', j < i); t.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    var t = TRAM[i];
    xoaCon(ct);
    ct.appendChild(tao('p', { 'class': 'ct-vung', text: 'Trạm ' + (i + 1) + '/7 · ' + t.vung }));
    ct.appendChild(tao('h4', { text: t.tieu }));
    ct.appendChild(chuNho(t.chu, tao('p')));
    ct.appendChild(tao('p', { 'class': 'ct-the' }, t.the.map(function (x) { return tao('span', { text: x }); })));
    ct.appendChild(chuNho(t.hoc, tao('p')));
    dem.textContent = (i + 1) + ' / ' + tram.length; truoc.disabled = i === 0; sau.disabled = i === tram.length - 1;
    datLa(false);
    if (tuNguoi) dung();
  }
  function buoc() { if (!dangChay) return; if (i >= tram.length - 1) { dung(); return; } chon(i + 1, false); hen = setTimeout(buoc, 3400); }
  tram.forEach(function (t, j) { t.addEventListener('click', function () { chon(j, true); }); });
  truoc.addEventListener('click', function () { chon(i - 1, true); });
  sau.addEventListener('click', function () { chon(i + 1, true); });
  chay.addEventListener('click', function () { if (dangChay) { dung(); return; } dangChay = true; chay.textContent = '■ Dừng'; chay.setAttribute('aria-pressed', 'true'); chon(0, false); hen = setTimeout(buoc, 2200); });
  luoi.addEventListener('keydown', function (e) {
    if (!e.target.closest('.tram')) return;
    var k = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = i + 1; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = i - 1; else if (e.key === 'Home') k = 0; else if (e.key === 'End') k = tram.length - 1;
    if (k === null) return;
    e.preventDefault(); chon(k, true); tram[i].focus();
  });
  function doLai() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (luoi.isConnected) datLa(true); }); }
  if (window.ResizeObserver) new ResizeObserver(doLai).observe(luoi); else window.addEventListener('resize', doLai);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(doLai);
  chon(0, false); doLai();
};

/* ngày 22: mô hình hộp */
WIDGET['hop-model'] = function (w) {
  var gt = { margin: 16, border: 6, padding: 14, width: 120 };
  var dk = tao('div', { 'class': 'hm-dk' }), oRa = {};
  var nhan = { margin: 'margin (lề)', border: 'border (viền)', padding: 'padding (đệm)', width: 'width (rộng)' }, toi = { margin: 40, border: 20, padding: 40, width: 200 };
  Object.keys(gt).forEach(function (k) {
    var o = tao('input', { attrs: { type: 'range', min: k === 'width' ? '60' : '0', max: String(toi[k]), value: String(gt[k]), 'aria-label': nhan[k] } });
    var ra = tao('output', { text: gt[k] + 'px' }); oRa[k] = ra;
    o.addEventListener('input', function () { gt[k] = +o.value; ve(); });
    dk.appendChild(tao('label', null, [nhan[k], o, ra]));
  });
  var kieu = tao('select', { 'class': 'o', style: 'min-height:36px;padding:6px 8px;font-size:14px', attrs: { 'aria-label': 'box-sizing' } }, [tao('option', { text: 'box-sizing: content-box (mặc định)', attrs: { value: 'content-box' } }), tao('option', { text: 'box-sizing: border-box', attrs: { value: 'border-box' } })]);
  kieu.addEventListener('change', ve);
  dk.appendChild(kieu);
  var tong = tao('p', { style: 'font-size:14.5px;margin:10px 0 0' });
  dk.appendChild(tong);
  var noi = tao('div', { 'class': 'hm-content', text: 'nội dung' }), dem = tao('div', { 'class': 'hm-padding' }, [noi]), vien = tao('div', { 'class': 'hm-border' }, [dem]), le = tao('div', { 'class': 'hm-margin' }, [vien]);
  var veO = tao('div', { 'class': 'hm-ve' }, [le]);
  var ma = tao('div', { 'class': 'fx-ma' });
  w.appendChild(tao('div', { 'class': 'hm-luoi' }, [dk, tao('div', null, [veO, tao('div', { 'class': 'hm-chu', html: '<span><i style="background:#ffd8a8"></i>margin</span><span><i style="background:#5b2dc9"></i>border</span><span><i style="background:#b9f2d0"></i>padding</span><span><i style="background:#8fd3ff"></i>nội dung</span>' })])]));
  w.appendChild(ma);
  function ve() {
    Object.keys(gt).forEach(function (k) { oRa[k].textContent = gt[k] + 'px'; });
    var bb = kieu.value === 'border-box';
    var trong = bb ? Math.max(0, gt.width - 2 * gt.padding - 2 * gt.border) : gt.width;
    noi.style.width = trong + 'px';
    dem.style.padding = gt.padding + 'px'; vien.style.padding = gt.border + 'px'; le.style.padding = gt.margin + 'px';
    var chiem = bb ? gt.width : gt.width + 2 * gt.padding + 2 * gt.border;
    xoaCon(tong).appendChild(document.createTextNode('Hộp chiếm '));
    tong.appendChild(tao('b', { text: chiem + 'px' }));
    tong.appendChild(document.createTextNode(' bề ngang (chưa tính lề) và đẩy hàng xóm ra thêm ' + gt.margin + 'px mỗi bên. ' + (bb ? 'border-box: width đã gồm cả đệm và viền, nên dễ tính.' : 'content-box: width chỉ là phần nội dung, đệm và viền cộng thêm vào.')));
    xoaCon(ma).appendChild(khoiMa('.hop {\n  box-sizing: ' + kieu.value + ';\n  width: ' + gt.width + 'px;\n  padding: ' + gt.padding + 'px;\n  border: ' + gt.border + 'px solid #5b2dc9;\n  margin: ' + gt.margin + 'px;\n}', 'css'));
  }
  ve();
};

/* ngày 23: flexbox */
WIDGET['flex-thu'] = function (w) {
  var tuyChon = {
    'flex-direction': ['row', 'column', 'row-reverse'],
    'justify-content': ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'],
    'align-items': ['stretch', 'flex-start', 'center', 'flex-end'],
    'flex-wrap': ['nowrap', 'wrap'],
    'gap': ['8px', '0px', '24px']
  };
  var gt = {}, dk = tao('div', { 'class': 'fx-dk' });
  Object.keys(tuyChon).forEach(function (p) {
    gt[p] = tuyChon[p][0];
    var s = tao('select', { attrs: { 'aria-label': p } });
    tuyChon[p].forEach(function (v) { s.appendChild(tao('option', { text: v, attrs: { value: v } })); });
    s.addEventListener('change', function () { gt[p] = s.value; ve(); });
    dk.appendChild(tao('label', null, [p, s]));
  });
  var veO = tao('div', { 'class': 'fx-ve' }, [tao('div', { text: 'Tin 1' }), tao('div', { text: 'Tin 2' }), tao('div', { text: 'Tin 3' })]);
  var ma = tao('div', { 'class': 'fx-ma' });
  w.appendChild(dk); w.appendChild(veO); w.appendChild(ma);
  function ve() {
    Object.keys(gt).forEach(function (p) { veO.style.setProperty(p, gt[p]); });
    xoaCon(ma).appendChild(khoiMa('.danh-sach {\n  display: flex;\n' + Object.keys(gt).map(function (p) { return '  ' + p + ': ' + gt[p] + ';'; }).join('\n') + '\n}', 'css'));
  }
  ve();
};

/* ngày 35: kiểm số điện thoại theo từng bước */
var DAU_SO = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;
function chuanHoaSdt(raw) { var d = String(raw || '').replace(/[\s.\-()]/g, ''); if (d.indexOf('+84') === 0) d = '0' + d.slice(3); else if (d.indexOf('84') === 0 && d.length >= 11) d = '0' + d.slice(2); return d; }
function coDaySo(d, n) { var tang = 1, giam = 1; for (var i = 1; i < d.length; i++) { var a = d.charCodeAt(i - 1), b = d.charCodeAt(i); tang = b - a === 1 ? tang + 1 : 1; giam = a - b === 1 ? giam + 1 : 1; if (tang >= n || giam >= n) return true; } return false; }
WIDGET['kiem-sdt'] = function (w) {
  var o = tao('input', { 'class': 'o', attrs: { type: 'tel', value: '0938 271 645', 'aria-label': 'Số điện thoại', inputmode: 'tel' } });
  w.appendChild(nhanO('Gõ một số điện thoại', o));
  var mau = tao('div', { 'class': 'hang-nut', style: 'margin:8px 0 0' }, [tao('small', { text: 'Thử:', style: 'color:var(--muc-2)' })]);
  [['0938 271 645', 'hợp lệ'], ['+84 938 271 645', 'có +84'], ['0123 456 789', 'đầu số lạ'], ['0909 999 999', 'lặp số'], ['0901234567', 'dãy liên tiếp'], ['024 3826 1234', 'cố định'], ['09382a1645', 'có chữ']].forEach(function (x) {
    mau.appendChild(tao('button', { 'class': 'nut-chu', text: x[0] + ' (' + x[1] + ')', attrs: { type: 'button' }, style: 'font-size:13.5px', on: { click: function () { o.value = x[0]; kiem(); } } }));
  });
  w.appendChild(mau);
  var ds = tao('ol', { 'class': 'buoc-ds' }), kq = tao('p', { 'class': 'ket-luan', attrs: { 'aria-live': 'polite' } });
  w.appendChild(ds); w.appendChild(kq);
  function kiem() {
    var p = chuanHoaSdt(o.value), loi = '', buoc = [];
    function them(ten, ok, chi) { buoc.push({ ten: ten, ok: ok, chi: chi || '' }); }
    them('Làm sạch: bỏ dấu cách, chấm, gạch, ngoặc; +84 đổi thành 0', !!p, p ? '→ ' + p : '→ (trống)');
    if (!p) loi = 'Vui lòng nhập số điện thoại';
    if (!loi) { var so = /^\d+$/.test(p); them('Chỉ có chữ số', so); if (!so) loi = 'Số điện thoại chỉ được chứa chữ số'; }
    if (!loi) { var dai = p.length === 10 || p.length === 11; them('Có 10 số (di động) hoặc 11 số (cố định)', dai, p.length + ' số'); if (!dai) loi = 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)'; }
    if (!loi) {
      if (p.length === 10) { var d10 = DAU_SO.test(p); them('Đầu số di động có thật', d10, 'đầu ' + p.slice(0, 3)); if (!d10) loi = 'Đầu số di động không tồn tại tại Việt Nam'; }
      else { var d11 = p.indexOf('02') === 0; them('Số cố định bắt đầu bằng 02', d11, 'đầu ' + p.slice(0, 2)); if (!d11) loi = 'Số 11 chữ số phải là số cố định bắt đầu bằng 02'; }
    }
    if (!loi) { var lap = /(\d)\1{4,}/.test(p); them('Không có chữ số lặp từ 5 lần liền', !lap); if (lap) loi = 'Số có chuỗi chữ số lặp bất thường'; }
    if (!loi) { var day = coDaySo(p, 8); them('Không có dãy 8 số tăng hay giảm liên tiếp', !day); if (day) loi = 'Số theo dãy liên tiếp bất thường'; }
    var TEN = ['Làm sạch', 'Chỉ có chữ số', 'Đúng độ dài', 'Đúng đầu số', 'Không lặp bất thường', 'Không theo dãy'];
    xoaCon(ds);
    TEN.forEach(function (t, j) {
      var b = buoc[j];
      ds.appendChild(tao('li', { 'class': b ? (b.ok ? 'dat' : 'truot') : 'chua' }, [tao('i', { text: b ? (b.ok ? '✓' : '✗') : String(j + 1), attrs: { 'aria-hidden': 'true' } }), tao('span', { text: b ? b.ten + (b.chi ? ' ' + b.chi : '') : t + ': chưa tới bước này' })]));
    });
    if (loi) { kq.className = 'ket-luan loi'; kq.textContent = 'Máy chủ từ chối: “' + loi + '”'; }
    else { kq.className = 'ket-luan ok'; kq.textContent = 'Hợp lệ: ' + (p.length === 10 ? 'số di động ' : 'số cố định ') + p; }
  }
  o.addEventListener('input', kiem); kiem();
};

/* ngày 35: mã tra cứu */
var BANG_MA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function soNgauNhien(n) { var tran = Math.floor(256 / n) * n, a = new Uint8Array(1); do { crypto.getRandomValues(a); } while (a[0] >= tran); return a[0] % n; }
function sinhMaTraCuu() { var s = ''; for (var i = 0; i < 6; i++) s += BANG_MA[soNgauNhien(BANG_MA.length)]; return s; }
WIDGET['sinh-ma'] = function (w) {
  var o = tao('div', { 'class': 'ma-sinh', attrs: { 'aria-live': 'polite', 'aria-label': 'Mã vừa sinh' } });
  var ma = sinhMaTraCuu();
  ma.split('').forEach(function (c) { o.appendChild(tao('span', { text: c })); });
  var nut = tao('button', { 'class': 'nut nho', text: 'Sinh mã mới', attrs: { type: 'button' } });
  var dem = 0, ghi = tao('p', { style: 'margin:8px 0 0;font-size:14.5px;color:var(--muc-2)' });
  nut.addEventListener('click', function () { var m = sinhMaTraCuu(); $$('span', o).forEach(function (s, i) { s.textContent = m[i]; }); dem++; ghi.textContent = 'Đã sinh ' + dem + ' mã. Mỗi ký tự lấy từ 31 ký tự (bỏ 0, O, 1, I, L cho khỏi nhầm), bằng bộ sinh số ngẫu nhiên mật mã crypto.getRandomValues: 31⁶ ≈ 887 triệu mã khác nhau.'; });
  w.appendChild(o); w.appendChild(nut); w.appendChild(ghi);
};

/* ngày 76–77: băm và mã hoá */
WIDGET['bam-ma-hoa'] = function (w) {
  var o = tao('input', { 'class': 'o', attrs: { type: 'text', value: '0938271645', spellcheck: 'false', 'aria-label': 'Chuỗi để băm và mã hoá' } });
  w.appendChild(nhanO('Gõ một chuỗi (ví dụ một số điện thoại mẫu)', o));
  var doi = tao('button', { 'class': 'nut-chu', text: 'Đổi chữ số cuối', attrs: { type: 'button' } }), lai = tao('button', { 'class': 'nut-chu', text: 'Mã hoá lại lần nữa', attrs: { type: 'button' } });
  w.appendChild(tao('div', { 'class': 'hang-nut', style: 'margin:6px 0 0' }, [doi, lai]));
  var o1 = tao('div'), o2 = tao('div'), o3 = tao('div');
  w.appendChild(tao('div', { 'class': 'bam-kq' }, [tao('b', { text: 'SHA-256 (băm, ai cũng tính được)' }), o1]));
  w.appendChild(tao('div', { 'class': 'bam-kq' }, [tao('b', { text: 'HMAC-SHA256 với “pepper” (băm có khoá, như HASH_PEPPER)' }), o2]));
  w.appendChild(tao('div', { 'class': 'bam-kq' }, [tao('b', { text: 'AES-256-GCM (mã hoá, có chìa thì mở lại được)' }), o3]));
  var ghi = tao('p', { style: 'margin:8px 0 0;font-size:14.5px', attrs: { 'aria-live': 'polite' } });
  w.appendChild(ghi);
  var sub = window.crypto && window.crypto.subtle;
  if (!sub) { ghi.textContent = 'Trình duyệt này không có Web Crypto nên không chạy được phần thử.'; return; }
  var enc = new TextEncoder(), dec = new TextDecoder(), khoaHmac, khoaAes, cu1 = '', cu2 = '', luot = 0;
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  function veKhac(el, moi, cu) {
    xoaCon(el);
    if (!cu || cu.length !== moi.length) { el.textContent = moi; return -1; }
    var khac = 0, i = 0;
    while (i < moi.length) { var giong = moi[i] === cu[i], j = i; while (j < moi.length && (moi[j] === cu[j]) === giong) j++; if (giong) el.appendChild(document.createTextNode(moi.slice(i, j))); else { el.appendChild(tao('mark', { text: moi.slice(i, j) })); khac += j - i; } i = j; }
    return khac;
  }
  function maHoa(s) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return sub.encrypt({ name: 'AES-GCM', iv: iv }, khoaAes, enc.encode(s)).then(function (b) {
      var ra = new Uint8Array(b);
      return sub.decrypt({ name: 'AES-GCM', iv: iv }, khoaAes, ra).then(function (mo) { return { chuoi: 'enc:v1:' + hex(iv) + ':' + hex(ra.slice(ra.length - 16)) + ':' + hex(ra.slice(0, ra.length - 16)), mo: dec.decode(mo) }; });
    });
  }
  function tinh() {
    var s = o.value, lan = ++luot;
    Promise.all([sub.digest('SHA-256', enc.encode(s)), sub.sign('HMAC', khoaHmac, enc.encode(s)), maHoa(s)]).then(function (kq) {
      if (lan !== luot) return;
      var x1 = hex(kq[0]), x2 = hex(kq[1]), khac = veKhac(o1, x1, cu1);
      veKhac(o2, x2, cu2); o3.textContent = kq[2].chuoi;
      ghi.textContent = khac < 0 ? 'Bấm “Đổi chữ số cuối” để xem dấu vân tay đổi thế nào.' : (khac === 0 ? 'Đầu vào như cũ nên dấu vân tay y hệt.' : 'Chỉ đổi một chữ số mà ' + khac + '/' + x1.length + ' ký tự của dấu vân tay SHA-256 đã khác (phần tô đậm).');
      cu1 = x1; cu2 = x2;
    });
  }
  Promise.all([sub.importKey('raw', enc.encode('pepper-chi-de-hoc'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), sub.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])]).then(function (k) {
    khoaHmac = k[0]; khoaAes = k[1];
    o.addEventListener('input', tinh);
    doi.addEventListener('click', function () { var s = o.value, m = s.match(/(\d)(\D*)$/); if (m) { var vt = s.length - m[0].length; o.value = s.slice(0, vt) + ((Number(m[1]) + 1) % 10) + m[2]; } else o.value = s + '1'; tinh(); });
    lai.addEventListener('click', function () { var s = o.value; maHoa(s).then(function (mh) { o3.textContent = mh.chuoi; ghi.textContent = 'Cùng chuỗi “' + s + '” mà bản mã khác hẳn lần trước, vì mỗi lần mã hoá có một số ngẫu nhiên (IV) mới. Giải mã bằng đúng chìa vẫn ra: “' + mh.mo + '”.'; }); });
    tinh();
  }, function () { ghi.textContent = 'Không chạy được Web Crypto trên trình duyệt này.'; });
};

/* ngày 72: hai yêu cầu cùng lúc */
WIDGET['dua-dem'] = function (w) {
  var hang = tao('div', { 'class': 'dua-nut' });
  var sai = tao('button', { 'class': 'nut nho phu', text: 'Cách sai: đếm rồi mới ghi', attrs: { type: 'button' } });
  var dung = tao('button', { 'class': 'nut nho', text: 'Cách đúng: một câu lệnh atomic', attrs: { type: 'button' } });
  hang.appendChild(sai); hang.appendChild(dung);
  w.appendChild(chuNho('Luật: mỗi số điện thoại chỉ được gửi **3 tin mỗi giờ**. Số này đã gửi 2 tin. Hai yêu cầu A và B tới **cùng một lúc**.', tao('p', { style: 'margin:0 0 10px' })));
  w.appendChild(hang);
  var bang = tao('div', { 'class': 'dua', attrs: { 'aria-live': 'polite' } }), ket = tao('p', { 'class': 'dua-dem' });
  w.appendChild(bang); w.appendChild(ket);
  var dang = false;
  function chay(kieu) {
    if (dang) return; dang = true; sai.disabled = dung.disabled = true;
    xoaCon(bang); ket.textContent = '';
    bang.appendChild(tao('div', { 'class': 'dua-dau', text: 'Yêu cầu A' })); bang.appendChild(tao('div', { 'class': 'dua-dau', text: 'Yêu cầu B' }));
    var buoc = kieu === 'sai' ? [
      ['SELECT COUNT(*) … → 2', 'SELECT COUNT(*) … → 2', ''],
      ['2 < 3 nên cho qua', '2 < 3 nên cho qua', ''],
      ['INSERT tin mới (đếm = 3)', 'INSERT tin mới (đếm = 4)', 'sai']
    ] : [
      ['UPDATE dem = dem + 1 WHERE dem < 3 → 1 dòng đổi', 'chờ: MySQL khoá hàng này cho A xong đã', 'dung'],
      ['được ghi (đếm = 3)', 'UPDATE … WHERE dem < 3 → 0 dòng đổi', 'dung'],
      ['', 'bị từ chối: 429 Too Many Requests', 'dung']
    ];
    var i = 0;
    (function buocTiep() {
      if (i >= buoc.length) {
        ket.textContent = kieu === 'sai' ? 'Kết quả: số này gửi được 4 tin, vượt luật. Cả hai cùng đọc số 2 trước khi ai kịp ghi: lách được bằng cách gửi song song.' : 'Kết quả: đúng 3 tin. Kiểm và ghi gói trong một câu lệnh nên không có khe hở nào ở giữa.';
        ket.style.color = kieu === 'sai' ? 'var(--do)' : 'var(--xanh)';
        dang = false; sai.disabled = dung.disabled = false; return;
      }
      var b = buoc[i++];
      bang.appendChild(tao('div', { 'class': 'dua-o' + (b[2] === 'sai' && i === buoc.length ? ' sai' : (b[2] === 'dung' && b[0] ? ' dung' : '')), text: b[0] || '—' }));
      bang.appendChild(tao('div', { 'class': 'dua-o' + (b[2] === 'sai' && i === buoc.length ? ' sai' : ''), text: b[1] || '—' }));
      setTimeout(buocTiep, 900);
    })();
  }
  sai.addEventListener('click', function () { chay('sai'); });
  dung.addEventListener('click', function () { chay('dung'); });
};

/* ngày 75: phòng thủ nhiều lớp */
var LOP_BV = [
  { id: 'js', ten: 'Trình duyệt kiểm biểu mẫu', chu: 'Báo lỗi nhập ngay cho người thật. Không chặn được ai cố ý.' },
  { id: 'https', ten: 'HTTPS', chu: 'Niêm phong đường truyền.' },
  { id: 'han', ten: 'Giới hạn tần suất (rate limit)', chu: 'Đếm số lần gửi theo IP và số điện thoại.' },
  { id: 'kiem', ten: 'Kiểm dữ liệu ở máy chủ', chu: 'Allow-list: chỉ nhận dạng dữ liệu được phép.' },
  { id: 'thamso', ten: 'Câu SQL có tham số', chu: 'Dữ liệu không bao giờ thành lệnh.' },
  { id: 'mahoa', ten: 'Mã hoá danh tính', chu: 'Lộ bảng vẫn không đọc được tên, số.' },
  { id: 'quyen', ten: 'Phân quyền theo vai', chu: 'Cán bộ chỉ xem hồ sơ mình phụ trách.' },
  { id: 'nhatky', ten: 'Nhật ký mỗi lần xem danh tính', chu: 'Ai xem, lúc nào, đều để lại dấu.' }
];
var DON_TC = [
  { ten: 'Người lạ ngồi cùng quán cà phê đọc trộm wifi', chan: ['https'], dau: 'đọc được toàn bộ nội dung và số điện thoại người gửi' },
  { ten: 'Bot gửi 10.000 tin rác một giờ', chan: ['han', 'kiem'], dau: 'kênh tiếp nhận ngập rác, tin thật bị chìm' },
  { ten: 'Kẻ gõ \' OR 1=1 -- vào ô tra cứu', chan: ['thamso', 'kiem'], dau: 'đọc được hồ sơ của người khác' },
  { ten: 'Bản sao lưu cơ sở dữ liệu bị lộ', chan: ['mahoa'], dau: 'lộ tên và số điện thoại người tố giác' },
  { ten: 'Cán bộ tha hoá tra danh tính hồ sơ không phụ trách', chan: ['quyen', 'nhatky'], dau: 'lộ danh tính người tố giác mà không ai biết' }
];
WIDGET['lop-bao-ve'] = function (w) {
  var bat = {}; LOP_BV.forEach(function (l) { bat[l.id] = true; });
  var chon = tao('select', { 'class': 'o', style: 'margin-bottom:10px', attrs: { 'aria-label': 'Kiểu tấn công' } });
  DON_TC.forEach(function (d, i) { chon.appendChild(tao('option', { text: d.ten, attrs: { value: String(i) } })); });
  w.appendChild(nhanO('Chọn một kiểu tấn công', chon));
  var dk = tao('div', { 'class': 'lbv-dk' });
  LOP_BV.forEach(function (l) {
    var cb = tao('input', { attrs: { type: 'checkbox', checked: true } });
    cb.addEventListener('change', function () { bat[l.id] = cb.checked; ve(); });
    dk.appendChild(tao('label', null, [cb, l.ten]));
  });
  w.appendChild(tao('p', { text: 'Bật / tắt từng lớp:', style: 'margin:4px 0 6px;font-weight:700;font-size:14px' }));
  w.appendChild(dk);
  var ds = tao('div', { 'class': 'lop-bv' }), kl = tao('p', { 'class': 'ket-luan', attrs: { 'aria-live': 'polite' } });
  w.appendChild(ds); w.appendChild(kl);
  chon.addEventListener('change', ve);
  function ve() {
    var d = DON_TC[+chon.value], chanBoi = d.chan.filter(function (x) { return bat[x]; });
    xoaCon(ds);
    LOP_BV.forEach(function (l) {
      var laLopNay = d.chan.indexOf(l.id) >= 0;
      ds.appendChild(tao('div', { 'class': !bat[l.id] ? 'tat' : (laLopNay ? 'chan' : '') }, [tao('b', { text: (laLopNay && bat[l.id] ? '🛡 ' : '') + l.ten + (bat[l.id] ? '' : ' (đang tắt)') }), tao('small', { text: l.chu })]));
    });
    if (chanBoi.length) { kl.className = 'ket-luan ok'; kl.textContent = 'Bị chặn bởi: ' + chanBoi.map(function (x) { return LOP_BV.filter(function (l) { return l.id === x; })[0].ten; }).join(' và ') + (chanBoi.length < d.chan.length ? '. Một lớp đã tắt nhưng lớp kia vẫn đỡ: đó là phòng thủ nhiều lớp.' : '.'); }
    else { kl.className = 'ket-luan loi'; kl.textContent = 'Lọt: ' + d.dau + '. Không lớp nào còn lại chặn được kiểu tấn công này.'; }
  }
  ve();
};

/* ngày 71: SQL injection */
WIDGET['sql-tiem'] = function (w) {
  var o = tao('input', { 'class': 'o', attrs: { type: 'text', value: 'K7M2QX', spellcheck: 'false', 'aria-label': 'Mã tra cứu' } });
  w.appendChild(nhanO('Ô “Mã tra cứu” trên trang (gõ thử: ' + "' OR '1'='1" + ')', o));
  var mau = tao('div', { 'class': 'hang-nut', style: 'margin:6px 0 10px' });
  ['K7M2QX', "' OR '1'='1", "x' UNION SELECT ho_ten, so_dien_thoai FROM danh_tinh --"].forEach(function (x) { mau.appendChild(tao('button', { 'class': 'nut-chu', text: x, attrs: { type: 'button' }, style: 'font:13px JetBrains Mono,monospace', on: { click: function () { o.value = x; chay(); } } })); });
  w.appendChild(mau);
  var trai = tao('section'), phai = tao('section');
  w.appendChild(tao('div', { 'class': 'tiem-o' }, [trai, phai]));
  var db = null, hen = 0;
  function veKq(cha, tieu, cau, laNoi, kq, loi) {
    xoaCon(cha).appendChild(tao('h4', { text: tieu }));
    var pre = tao('pre');
    if (laNoi) { var i = cau.indexOf("'") + 1, j = cau.lastIndexOf("'"); pre.appendChild(document.createTextNode(cau.slice(0, i))); pre.appendChild(tao('mark', { text: cau.slice(i, j) })); pre.appendChild(document.createTextNode(cau.slice(j))); }
    else pre.textContent = cau;
    cha.appendChild(pre);
    if (loi) { cha.appendChild(tao('p', { style: 'margin:0;color:var(--do);font-size:14px', text: 'Lỗi: ' + loi })); return; }
    var bang = tao('div', { 'class': 'ket-sql', style: 'max-height:180px;border-radius:8px' });
    veBangSql(bang, kq);
    cha.appendChild(bang);
  }
  function chay() {
    clearTimeout(hen);
    hen = setTimeout(function () {
      if (!db) return;
      var gt = o.value.slice(0, 200);
      var noi = "SELECT ma_tra_cuu, trang_thai FROM submissions WHERE ma_tra_cuu = '" + gt + "'";
      try { veKq(trai, '✗ Nối chuỗi (sai)', noi, true, chayHetSql(db, noi)); } catch (e) { veKq(trai, '✗ Nối chuỗi (sai)', noi, true, null, e.message); }
      var cau = 'SELECT ma_tra_cuu, trang_thai FROM submissions WHERE ma_tra_cuu = ?';
      try {
        var st = db.prepare(cau); st.bind([gt]); var dong = []; while (st.step()) dong.push(st.get()); var cot = st.getColumnNames(); st.free();
        veKq(phai, '✓ Câu có tham số (đúng)', cau + '\n-- tham số: ' + JSON.stringify(gt), false, [{ cau: cau, cot: cot, dong: dong }]);
      } catch (e) { veKq(phai, '✓ Câu có tham số (đúng)', cau, false, null, e.message); }
    }, 150);
  }
  xoaCon(trai).appendChild(tao('p', { text: 'Đang nạp SQLite (khoảng 1 MB)…' }));
  sanSql().then(function (SQL) { db = new SQL.Database(); db.exec(CSDL_MAU); o.addEventListener('input', chay); chay(); }, function () { xoaCon(trai).appendChild(tao('p', { 'class': 'loi-chu', text: 'Không nạp được SQLite.' })); });
};
