
/* ===== trang một ngày học ===== */
var NHAN_HOP = { meo: 'Mẹo', luat: 'Luật của dự án', canh: 'Cẩn thận', 'du-an': 'Trong dự án của bạn' };
var SVG_MAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
var CHU_CAI = 'ABCDEFGH';
var NGAY_DUNG = null; /* dữ liệu ngày đang mở */

function moNgay(n) {
  NGAY_MO = n; NGAY_DUNG = null;
  var v = xoaCon($('#v-ngay'));
  v.appendChild(tao('div', { 'class': 'ngoai' }, [tao('p', { 'class': 'khung dang-tai', text: 'Đang mở ngày ' + n + '…' })]));
  keoNgay(n);
  if (DC.coBai && DC.coBai.indexOf(n) < 0) {
    var cuoi = DC.coBai[DC.coBai.length - 1];
    xoaCon(v).appendChild(tao('div', { 'class': 'ngoai' }, [tao('div', { 'class': 'khung dang-tai' }, [
      tao('p', { text: 'Ngày ' + n + ' đang được soạn và sẽ có trong bản cập nhật sau.' }),
      cuoi ? tao('a', { 'class': 'nut', text: 'Về ngày ' + cuoi, attrs: { href: '#ngay-' + cuoi } }) : null
    ])]));
    return;
  }
  taiNgay(n).then(function (d) { if (NGAY_MO === n) { NGAY_DUNG = d; veNgay(n, d); } }, function () {
    if (NGAY_MO !== n) return;
    xoaCon(v).appendChild(tao('div', { 'class': 'ngoai' }, [tao('div', { 'class': 'khung dang-tai' }, [
      tao('p', { text: 'Chưa mở được bài của ngày ' + n + '. Kiểm tra mạng rồi thử lại.' }),
      tao('button', { 'class': 'nut', text: 'Thử lại', attrs: { type: 'button' }, on: { click: function () { moNgay(n); } } })
    ])]));
  });
}

function cuonToi(id) { var e = document.getElementById(id); if (e) e.scrollIntoView({ block: 'start' }); }
function lienCuon(chu, id, phu) {
  return tao('a', { attrs: { href: '#ngay-' + NGAY_MO, 'data-den': id }, on: { click: function (e) { e.preventDefault(); cuonToi(id); } } }, [chu, phu ? tao('small', { text: phu }) : null]);
}

function veNgay(n, d) {
  var v = xoaCon($('#v-ngay')), p = phanCua(n);
  var luoi = tao('div', { 'class': 'khung ngay-luoi' });
  v.appendChild(tao('section', { 'class': 'ngay ngoai', attrs: { 'aria-labelledby': 'ngay-tieu' } }, [luoi]));
  luoi.appendChild(tao('aside', { 'class': 'ngay-le', attrs: { 'aria-hidden': 'true' } }, [tao('div', { 'class': 'ngay-le-trong' }, [tao('span', { text: n }), tao('small', { text: 'ngày / ' + SO_NGAY })])]));
  var than = tao('div', { 'class': 'ngay-than' });
  luoi.appendChild(than);

  than.appendChild(tao('p', { 'class': 'ngay-duong' }, [tao('a', { text: 'Phần ' + p.so + ' · ' + p.ten, attrs: { href: '#phan-' + p.so } }), tao('span', { text: 'Ngày ' + n + ' / ' + SO_NGAY })]));
  than.appendChild(tao('h1', { id: 'ngay-tieu', text: d.ten || NGAY[n].ten }));
  var meta = tao('p', { 'class': 'ngay-meta', id: 'ngay-meta' });
  than.appendChild(meta);

  var buoc = tao('ul', { 'class': 'buoc-hoc', id: 'buoc-hoc', attrs: { 'aria-label': 'Các bước của buổi học' } });
  than.appendChild(buoc);

  if ((d.muc_tieu || []).length) {
    var ul = tao('ul');
    d.muc_tieu.forEach(function (x) { ul.appendChild(chuNho(x, tao('li'))); });
    than.appendChild(tao('div', { 'class': 'muc-tieu' }, [tao('h2', { text: 'Hôm nay bạn sẽ' }), ul]));
  }

  /* ôn nhanh */
  if (n > 1) {
    var on = mucMoi('muc-on', 'Ôn nhanh', '5 phút');
    on.appendChild(tao('p', { 'class': 'muc-mo', text: 'Ba câu lấy từ những ngày trước. Nhớ lại được là kiến thức bám lâu hơn; quên thì bấm tên ngày để xem lại.' }));
    var onDs = tao('div', { 'class': 'cau-ds', id: 'on-ds' }, [tao('p', { 'class': 'mo', text: 'Đang lấy câu ôn…' })]);
    on.appendChild(onDs);
    than.appendChild(on);
    veOnNhanh(n, onDs);
  }

  /* học */
  var hoc = mucMoi('muc-hoc', 'Học', 'khoảng 20 phút');
  if (n === p.tu) hoc.appendChild(veVideoNho(p));
  var docHoc = tao('div', { 'class': 'doc' });
  (d.hoc || []).forEach(function (k) { veKhoi(k, docHoc, n); });
  hoc.appendChild(docHoc);
  hoc.appendChild(tao('div', { 'class': 'hang-nut' }, [
    tao('button', { 'class': 'nut phu nho', text: 'Nhờ Claude giải thích lại đơn giản hơn', attrs: { type: 'button' }, on: { click: function () { hoiVe('Mình vừa đọc phần Học của Ngày ' + n + ' (' + (d.ten || '') + ') mà vẫn chưa hiểu hẳn. Bạn giải thích lại thật đơn giản, có một ví dụ đời thường, giúp mình nhé. Chỗ mình còn mơ hồ: '); } } })
  ]));
  than.appendChild(hoc);

  /* làm */
  if ((d.lam || []).length) {
    var lam = mucMoi('muc-lam', 'Làm', 'khoảng 25 phút');
    var docLam = tao('div', { 'class': 'doc' });
    d.lam.forEach(function (k) { veKhoi(k, docLam, n); });
    lam.appendChild(docLam);
    than.appendChild(lam);
  }

  /* kiểm tra */
  if ((d.kiem || []).length) {
    var kiem = mucMoi('muc-kiem', 'Kiểm tra', '');
    var ds = tao('div', { 'class': 'cau-ds' });
    d.kiem.forEach(function (c, i) { ds.appendChild(veCau(c, i, { luu: true, n: n })); });
    kiem.appendChild(ds);
    kiem.appendChild(tao('div', { 'class': 'hang-nut' }, [tao('button', { 'class': 'nut-chu', id: 'lam-lai', text: 'Làm lại phần kiểm tra', attrs: { type: 'button', hidden: true }, on: { click: function () { lamLaiKiem(n, d); } } })]));
    than.appendChild(kiem);
  }

  /* học thêm */
  if ((d.them || []).length) {
    var them = mucMoi('muc-them', 'Muốn học thêm', 'nếu còn thời gian');
    var docThem = tao('div', { 'class': 'doc' });
    d.them.forEach(function (k) { veKhoi(k, docThem, n); });
    them.appendChild(docThem);
    than.appendChild(them);
  }

  /* ghi chú */
  var ghi = mucMoi('muc-ghi', 'Ghi chú của bạn', '2 phút');
  ghi.appendChild(tao('p', { 'class': 'muc-mo', text: 'Viết lại bằng lời của bạn 2–3 câu: hôm nay học gì, dùng vào đâu. Giải thích được cho người khác là đã hiểu.' }));
  var oGhi = tao('textarea', { 'class': 'o', id: 'ghi-o', attrs: { rows: '4', maxlength: '8000', 'aria-label': 'Ghi chú ngày ' + n, placeholder: 'Ví dụ: Hôm nay mình hiểu…' } });
  oGhi.value = docNgay(n).ghi || '';
  var henGhi = null;
  oGhi.addEventListener('input', function () { clearTimeout(henGhi); henGhi = setTimeout(function () { docNgay(n).ghi = oGhi.value; ghiNgay(n); }, 600); });
  ghi.appendChild(oGhi);
  var nx = tao('div', { 'class': 'nhan-xet', attrs: { hidden: true, 'aria-live': 'polite' } });
  ghi.appendChild(tao('div', { 'class': 'hang-nut' }, [nutNhoClaude('Nhờ Claude đọc ghi chú', function () {
    return { viec: 'ghi-chu', n: n, noi_dung: oGhi.value };
  }, nx)]));
  ghi.appendChild(nx);
  than.appendChild(ghi);

  /* kết thúc ngày */
  var ket = tao('div', { 'class': 'ngay-ket', id: 'ngay-ket' });
  than.appendChild(ket);
  var chuyen = tao('nav', { 'class': 'ngay-chuyen', attrs: { 'aria-label': 'Ngày trước và sau' } });
  if (n > 1) chuyen.appendChild(tao('a', { attrs: { href: '#ngay-' + (n - 1) } }, [tao('small', { text: '← Ngày ' + (n - 1) }), tao('span', { text: NGAY[n - 1].ten })]));
  if (n < SO_NGAY) chuyen.appendChild(tao('a', { 'class': 'sau', attrs: { href: '#ngay-' + (n + 1) } }, [tao('small', { text: 'Ngày ' + (n + 1) + ' →' }), tao('span', { text: NGAY[n + 1].ten })]));
  than.appendChild(chuyen);

  /* cột phải */
  var ray = tao('div', { 'class': 'ngay-ray-trong' });
  var ol = tao('ol');
  $$('.muc', than).forEach(function (m) { ol.appendChild(tao('li', null, [lienCuon(m.querySelector('h2').textContent, m.id)])); });
  ray.appendChild(tao('div', { 'class': 'ray-the' }, [tao('h2', { text: 'Trong ngày này' }), ol]));
  ray.appendChild(tao('div', { 'class': 'ray-the' }, [
    tao('h2', { text: 'Bí chỗ nào?' }),
    tao('p', { text: 'Claude biết bạn đang học ngày ' + n + '. Hỏi bằng lời của bạn.' }),
    tao('button', { 'class': 'nut nho', text: 'Hỏi Claude về bài này', attrs: { type: 'button' }, on: { click: function () { hoiVe('Mình đang học Ngày ' + n + ' (' + (d.ten || '') + '). Mình chưa hiểu: '); } } })
  ]));
  luoi.appendChild(tao('aside', { 'class': 'ngay-ray', attrs: { 'aria-label': 'Mục lục ngày' } }, [ray]));

  veTrangThaiNgay(n, d);
}

function mucMoi(id, ten, phu) {
  var s = tao('section', { 'class': 'muc', id: id, attrs: { 'aria-labelledby': id + '-t' } });
  s.appendChild(tao('div', { 'class': 'muc-dau' }, [tao('h2', { id: id + '-t', text: ten }), tao('span', { id: id + '-s', text: phu || '' })]));
  return s;
}

/* trạng thái: dải bước, điểm kiểm tra, ô kết thúc */
function veTrangThaiNgay(n, d) {
  if (NGAY_MO !== n) return;
  d = d || NGAY_DUNG; if (!d) return;
  var kiem = d.kiem || [], daLam = 0, dung = 0;
  kiem.forEach(function (c) { var x = TT.cau[c.id]; if (x != null) { daLam++; if (x === c.dung) dung++; } });
  var thuDs = dsThu(d), thuDat = thuDs.filter(function (t) { return TT.dat[t.id]; }).length;
  var meta = $('#ngay-meta');
  if (meta) {
    xoaCon(meta);
    meta.appendChild(tao('span', { text: 'Khoảng ' + (d.phut || NGAY[n].phut) + ' phút' }));
    if (thuDs.length) meta.appendChild(tao('span', { text: 'Thực hành ' + thuDat + '/' + thuDs.length + ' đạt' }));
    if (kiem.length) meta.appendChild(tao('span', { text: daLam ? 'Kiểm tra đúng ' + dung + '/' + kiem.length : 'Chưa làm kiểm tra' }));
    if (TT.xong[n]) meta.appendChild(tao('span', { 'class': 'xong', text: '✓ Đã học xong ' + ngayDep(TT.xong[n]) }));
  }
  var s = $('#muc-kiem-s'); if (s) s.textContent = daLam ? 'Đúng ' + dung + '/' + kiem.length : kiem.length + ' câu';
  var ll = $('#lam-lai'); if (ll) ll.hidden = !daLam;
  var b = $('#buoc-hoc');
  if (b) {
    xoaCon(b);
    var buoc = [];
    if (n > 1) buoc.push(['muc-on', 'Ôn', "5'", false]);
    buoc.push(['muc-hoc', 'Học', "20'", false]);
    if ($('#muc-lam')) buoc.push(['muc-lam', 'Làm', thuDs.length ? thuDat + '/' + thuDs.length : "25'", thuDs.length && thuDat === thuDs.length]);
    if (kiem.length) buoc.push(['muc-kiem', 'Kiểm tra', daLam === kiem.length ? dung + '/' + kiem.length : "8'", daLam === kiem.length && dung === kiem.length]);
    buoc.push(['muc-ghi', 'Ghi chú', "2'", !!(docNgay(n).ghi || '').trim()]);
    buoc.forEach(function (x) { var a = lienCuon(x[1] + ' ', x[0], x[2]); if (x[3]) a.className = 'da'; b.appendChild(tao('li', null, [a])); });
  }
  var ket = $('#ngay-ket');
  if (ket) {
    xoaCon(ket);
    var xong = !!TT.xong[n];
    ket.appendChild(tao('p', { text: xong ? 'Bạn đã học xong ngày này. Mai học tiếp, hoặc ôn lại bất kỳ lúc nào.' : (kiem.length && dung === kiem.length && thuDat === thuDs.length ? 'Đủ cả rồi: bấm để đánh dấu xong ngày ' + n + '.' : 'Học xong thì bấm nút này. Ngày được đánh dấu tự động khi bạn đạt hết bài thực hành và đúng hết phần kiểm tra.') }));
    ket.appendChild(tao('button', { 'class': 'nut nut-xong', text: xong ? '✓ Đã học xong' : 'Đánh dấu đã học xong', attrs: { type: 'button', 'aria-pressed': xong ? 'true' : 'false' }, on: { click: function () { danhDauXong(n, !TT.xong[n]); } } }));
    if (n < SO_NGAY) ket.appendChild(tao('a', { 'class': 'nut phu', text: 'Sang ngày ' + (n + 1), attrs: { href: '#ngay-' + (n + 1) } }));
  }
}
function dsThu(d) { var r = []; ['hoc', 'lam', 'them'].forEach(function (k) { (d[k] || []).forEach(function (x) { if (x.k === 'thu' && !x.cao) r.push(x); }); }); return r; }
function danhDauXong(n, co) {
  if (co) { TT.xong[n] = homNay(); bao('Xong ngày ' + n + '! ' + (n < SO_NGAY ? 'Ngày mai: ' + NGAY[n + 1].ten : 'Bạn đã đi hết 90 ngày.')); }
  else delete TT.xong[n];
  ghiTT();
}
function tuDanhDau(n) {
  var d = NGAY_DUNG; if (!d || NGAY_MO !== n || TT.xong[n]) return;
  var kiem = d.kiem || [];
  var duHet = kiem.every(function (c) { return TT.cau[c.id] === c.dung; });
  var thuHet = dsThu(d).every(function (t) { return TT.dat[t.id]; });
  if (kiem.length && duHet && thuHet) danhDauXong(n, true);
}
function lamLaiKiem(n, d) {
  (d.kiem || []).forEach(function (c) { delete TT.cau[c.id]; });
  ghiTT();
  var cu = $('#muc-kiem .cau-ds'); if (!cu) return;
  var moi = tao('div', { 'class': 'cau-ds' });
  d.kiem.forEach(function (c, i) { moi.appendChild(veCau(c, i, { luu: true, n: n })); });
  cu.parentNode.replaceChild(moi, cu);
}

/* một câu hỏi trắc nghiệm, chấm Đ/S như thầy chấm vở */
function veCau(c, i, o) {
  var w = tao('div', { 'class': 'cau', attrs: { 'data-id': c.id } });
  if (o.tu) w.appendChild(tao('a', { 'class': 'cau-tu', text: 'Từ ngày ' + o.tu + ': ' + NGAY[o.tu].ten, attrs: { href: '#ngay-' + o.tu } }));
  var hoi = tao('p', { 'class': 'cau-hoi' }, [tao('span', { 'class': 'so-cau', text: (i + 1) + '.' })]);
  chuNho(c.hoi, hoi);
  w.appendChild(hoi);
  var chon = tao('div', { 'class': 'cau-chon' });
  (c.chon || []).forEach(function (x, k) {
    var b = tao('button', { 'class': 'chon', attrs: { type: 'button', 'data-k': k } }, [tao('b', { text: CHU_CAI[k] })]);
    b.appendChild(chuNho(x, tao('span')));
    b.addEventListener('click', function () { traLoi(w, c, k, o); });
    chon.appendChild(b);
  });
  w.appendChild(chon);
  if (o.luu && TT.cau[c.id] != null) hienDapAn(w, c, TT.cau[c.id]);
  return w;
}
function hienDapAn(w, c, k) {
  w.classList.add('da');
  $$('.chon', w).forEach(function (b, j) { if (j === c.dung) b.classList.add('dung'); else if (j === k) b.classList.add('sai'); b.setAttribute('aria-disabled', 'true'); });
  var dung = k === c.dung;
  w.appendChild(tao('span', { 'class': 'cham-diem', text: dung ? 'Đ' : 'S', attrs: { 'aria-hidden': 'true' } }));
  var g = tao('p', { 'class': 'cau-giai' + (dung ? '' : ' sai') }, [tao('strong', { text: dung ? 'Đúng rồi. ' : 'Chưa đúng: đáp án là ' + CHU_CAI[c.dung] + '. ' })]);
  if (c.giai) chuNho(c.giai, g);
  w.appendChild(g);
}
function traLoi(w, c, k, o) {
  if (w.classList.contains('da')) return;
  hienDapAn(w, c, k);
  if (o.luu) { TT.cau[c.id] = k; ghiTT(); tuDanhDau(o.n); }
}

/* ôn nhanh: lấy câu của ngày n-1, n-3, n-7, n-14, n-30 (có đủ thì lấy 3 câu) */
function veOnNhanh(n, cha) {
  var cac = [n - 1, n - 3, n - 7, n - 14, n - 30].filter(function (x) { return x >= 1; });
  Promise.all(cac.map(function (x) { return taiNgay(x).then(function (d) { return { n: x, d: d }; }, function () { return null; }); })).then(function (ds) {
    if (NGAY_MO !== n) return;
    xoaCon(cha);
    var dem = 0;
    ds.forEach(function (x) {
      if (!x || dem >= 3) return;
      var kiem = x.d.kiem || []; if (!kiem.length) return;
      var c = kiem[(n * 7 + x.n) % kiem.length];
      cha.appendChild(veCau(c, dem, { luu: false, tu: x.n }));
      dem++;
    });
    if (!dem) cha.appendChild(tao('p', { 'class': 'mo', text: 'Chưa lấy được câu ôn. Bỏ qua bước này cũng được.' }));
  });
}

/* các khối nội dung */
function veKhoi(k, cha, n) {
  if (!k || typeof k !== 'object') return;
  switch (k.k) {
    case 'p': cha.appendChild(doanChu(k.t)); break;
    case 'h': cha.appendChild(chuNho(k.t, tao('h3'))); break;
    case 'ds': case 'so':
      var l = tao(k.k === 'ds' ? 'ul' : 'ol');
      (k.t || []).forEach(function (x) { l.appendChild(chuNho(x, tao('li'))); });
      cha.appendChild(l); break;
    case 'ma': cha.appendChild(khoiMa(k.t, k.ngon, k.ten)); break;
    case 'meo': case 'luat': case 'canh': case 'du-an':
      var h = tao('div', { 'class': 'hop-chu ' + k.k }, [tao('b', { 'class': 'nhan-hop', text: k.ten || NHAN_HOP[k.k] })]);
      String(k.t || '').split(/\n\n+/).forEach(function (x, i) { var p = doanChu(x); if (i) p.style.marginTop = '8px'; h.appendChild(p); });
      cha.appendChild(h); break;
    case 'bang':
      var t = tao('table', { 'class': 'bang' }), tr = tao('tr');
      (k.dau || []).forEach(function (x) { tr.appendChild(chuNho(x, tao('th', { attrs: { scope: 'col' } }))); });
      t.appendChild(tao('thead', null, [tr]));
      var tb = tao('tbody');
      (k.dong || []).forEach(function (r) { var tr2 = tao('tr'); r.forEach(function (x) { tr2.appendChild(chuNho(x, tao('td'))); }); tb.appendChild(tr2); });
      t.appendChild(tb);
      cha.appendChild(tao('div', { 'class': 'bang-cuon', attrs: { tabindex: '0' } }, [t])); break;
    case 'hinh':
      if (!/^hinh\/[\w-]+\.(svg|png|jpg)$/.test(k.src || '')) break;
      var f = tao('figure', { 'class': 'hinh' }, [tao('img', { attrs: { src: k.src, alt: k.alt || '', loading: 'lazy', decoding: 'async' } })]);
      if (k.chu) f.appendChild(chuNho(k.chu, tao('figcaption')));
      cha.appendChild(f); break;
    case 'widget': veWidget(k, cha, n); break;
    case 'may': cha.appendChild(veMay(k, n)); break;
    case 'tu-luan': cha.appendChild(veTuLuan(k, n)); break;
    case 'lien-ket': cha.appendChild(veLienKet(k)); break;
    case 'thu': cha.appendChild(veThu(k, n)); break;
  }
}

var DEM_MAY = {};
function veMay(k, n) {
  DEM_MAY[n] = (DEM_MAY[n] || 0);
  var w = tao('div', { 'class': 'may' }, [tao('h3', { html: SVG_MAY }, [k.tieu || 'Việc trên máy của bạn'])]);
  var ol = tao('ol');
  (k.buoc || []).forEach(function (x) {
    var id = n + 'm' + (DEM_MAY[n]++);
    var cb = tao('input', { attrs: { type: 'checkbox' } });
    cb.checked = !!TT.may[id];
    cb.addEventListener('change', function () { if (cb.checked) TT.may[id] = 1; else delete TT.may[id]; ghiTT(); });
    ol.appendChild(tao('li', null, [tao('label', null, [cb, chuNho(x, tao('span'))])]));
  });
  w.appendChild(ol);
  if (k.ma) w.appendChild(khoiMa(k.ma, k.ngon || 'sh', k.ten));
  return w;
}
function veTuLuan(k, n) {
  var w = tao('div', { 'class': 'tu-luan' }, [chuNho(k.de, tao('p', { 'class': 'de' }))]);
  var o = tao('textarea', { 'class': 'o', attrs: { rows: '4', maxlength: '8000', 'aria-label': 'Câu trả lời của bạn' } });
  o.value = docNgay(n).tl[k.id] || '';
  var hen = null;
  o.addEventListener('input', function () { clearTimeout(hen); hen = setTimeout(function () { docNgay(n).tl[k.id] = o.value; ghiNgay(n); }, 600); });
  w.appendChild(o);
  var nx = tao('div', { 'class': 'nhan-xet', attrs: { hidden: true, 'aria-live': 'polite' } });
  w.appendChild(tao('div', { 'class': 'hang-nut' }, [nutNhoClaude('Nhờ Claude nhận xét', function () { return { viec: 'tu-luan', n: n, de: k.de, noi_dung: o.value, goi_y: k.goi_y || '' }; }, nx)]));
  w.appendChild(nx);
  return w;
}
var NHAN_LK = { video: 'Video', doc: 'Đọc', bai: 'Bài', 'cong-cu': 'Công cụ' };
/* đường dẫn hiện dưới tên liên kết: bỏ https://, giải mã %xx để đọc được chữ tìm kiếm tiếng Việt */
function hienUrl(u) {
  var s = u.replace(/^https:\/\//, '').replace(/\/$/, '');
  try { s = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { }
  return s;
}
function veLienKet(k) {
  var ul = tao('ul', { 'class': 'lien-ket' });
  (k.t || []).forEach(function (x) {
    if (!/^https:\/\//.test(x.url || '')) return;
    ul.appendChild(tao('li', null, [tao('a', { attrs: { href: x.url, rel: 'noopener noreferrer' } }, [
      tao('i', { text: NHAN_LK[x.loai] || 'Web' }),
      tao('span', null, [tao('b', { text: x.ten }), x.ghi ? tao('small', { text: x.ghi }) : null, tao('small', { 'class': 'lk-url', text: hienUrl(x.url) })])
    ])]));
  });
  return ul;
}
