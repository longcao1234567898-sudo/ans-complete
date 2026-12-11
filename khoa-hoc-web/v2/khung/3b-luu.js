
/* ===== tiến độ học =====
   Một bản chính (ngày xong, đáp án, bài đạt, việc trên máy, video đã xem) + mỗi ngày một bản riêng (mã đã viết, ghi chú).
   Lưu ở hai nơi: trình duyệt (luôn, để mở là có ngay) và kho của Claude trong phần riêng data/users/<id>/
   (khi có, để học trên điện thoại hay máy tính đều tiếp tục được). Khi hai bản khác nhau: các tập "đã xong" thì
   gộp lại (không bao giờ làm mất một ngày đã học), còn đáp án/ghi chú thì bản ghi sau thắng. */
var KHOA = 'hoc-web-90:v2';
var MA_CAU = /^\d{1,2}[a-z]$/, MA_THU = /^\d{1,2}[a-z]{1,2}\d?$/, MA_MAY = /^\d{1,2}m\d{1,2}$/;
function macDinh() { return { v: 2, luc: 0, bat_dau: null, xong: {}, cau: {}, dat: {}, may: {}, xem: {} }; }
function lamSachTT(o) {
  var t = macDinh();
  if (!o || typeof o !== 'object') return t;
  t.luc = typeof o.luc === 'number' ? o.luc : 0;
  if (typeof o.bat_dau === 'string' && tachNgay(o.bat_dau)) t.bat_dau = o.bat_dau;
  Object.keys(o.xong || {}).forEach(function (k) { var n = +k; if (n >= 1 && n <= SO_NGAY && tachNgay(o.xong[k])) t.xong[n] = o.xong[k]; });
  Object.keys(o.cau || {}).forEach(function (k) { var v = o.cau[k]; if (MA_CAU.test(k) && typeof v === 'number' && v >= 0 && v < 8) t.cau[k] = v; });
  Object.keys(o.dat || {}).forEach(function (k) { if (MA_THU.test(k) && o.dat[k]) t.dat[k] = 1; });
  Object.keys(o.may || {}).forEach(function (k) { if (MA_MAY.test(k) && o.may[k]) t.may[k] = 1; });
  Object.keys(o.xem || {}).forEach(function (k) { var n = +k; if (n >= 1 && n <= DC.phan.length && o.xem[k]) t.xem[n] = 1; });
  return t;
}
function hopNhat(a, b) {
  var moi = a.luc >= b.luc ? a : b, cu = moi === a ? b : a, t = lamSachTT(moi);
  Object.keys(cu.xong).forEach(function (n) { if (!t.xong[n] || cu.xong[n] < t.xong[n]) t.xong[n] = cu.xong[n]; });
  ['dat', 'may', 'xem'].forEach(function (k) { Object.keys(cu[k]).forEach(function (x) { t[k][x] = 1; }); });
  Object.keys(cu.cau).forEach(function (k) { if (t.cau[k] == null) t.cau[k] = cu.cau[k]; });
  if (cu.bat_dau && (!t.bat_dau || cu.bat_dau < t.bat_dau)) t.bat_dau = cu.bat_dau;
  t.luc = Math.max(a.luc, b.luc);
  return t;
}
function giongNhau(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

var TT = lamSachTT(docLS(KHOA));
var DB = null, UID = null, nguoiNghe = [];
function khiDoi(f) { nguoiNghe.push(f); }
function baoDoi() { nguoiNghe.forEach(function (f) { try { f(); } catch (e) { } }); }

function ghiTT() {
  if (!TT.bat_dau) TT.bat_dau = homNay();
  TT.luc = Date.now();
  ghiLS(KHOA, TT);
  henDay('tien-do');
  baoDoi();
}

/* ----- kho của Claude ----- */
var LOI_BO_KHO = ['not_granted', 'revoked', 'capability_disabled', 'capability_removed', 'invalid_argument', 'transform_error', 'quota_exceeded'];
function duongKho(ten) { return 'data/users/' + UID + '/' + ten; }
function noiKho() {
  var cl = window.claude;
  if (!cl || typeof cl.use !== 'function') return;
  Promise.all([cl.use('db'), cl.use('user')]).then(function (r) {
    var db = r[0], user = r[1];
    if (!db || !user || typeof user.id !== 'function') return;
    return user.id().then(function (id) {
      if (!id || !/^[A-Za-z0-9_\-.~:@+]{1,200}$/.test(id)) return;
      DB = db; UID = id;
      keoVe();
      if (NGAY_MO) keoNgay(NGAY_MO);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && DB) { keoVe(); if (NGAY_MO) keoNgay(NGAY_MO); } });
    });
  }).catch(function () { });
}
function keoVe() {
  if (!DB) return;
  DB.doc(duongKho('tien-do')).get().then(function (snap) {
    if (!snap.exists) { if (TT.luc) henDay('tien-do'); return; }
    var xa = lamSachTT(snap.data()), gop = hopNhat(TT, xa);
    var doiCuc = !giongNhau(gop, TT), doiXa = !giongNhau(gop, xa);
    TT = gop; ghiLS(KHOA, TT);
    if (doiCuc) baoDoi();
    if (doiXa) henDay('tien-do');
  }).catch(xuLyLoiKho);
}
function xuLyLoiKho(e) { if (e && LOI_BO_KHO.indexOf(e.code) >= 0) DB = null; }

/* Mỗi tài liệu chỉ một lần ghi tại một thời điểm, gom các thay đổi liên tiếp thành một lần ghi. */
var CHO_GHI = {}, DANG_GHI = {}, HEN = {};
function henDay(ten) {
  if (!DB) return;
  CHO_GHI[ten] = true;
  clearTimeout(HEN[ten]);
  HEN[ten] = setTimeout(function () { dayLen(ten); }, 1200);
}
function dayLen(ten) {
  if (!DB || DANG_GHI[ten] || !CHO_GHI[ten]) return;
  CHO_GHI[ten] = false; DANG_GHI[ten] = true;
  var than = ten === 'tien-do' ? JSON.parse(JSON.stringify(TT)) : JSON.parse(JSON.stringify(docNgay(+ten.slice(5))));
  DB.doc(duongKho(ten)).set(than).then(function () {
    DANG_GHI[ten] = false;
    if (CHO_GHI[ten]) henDay(ten);
  }, function (e) {
    DANG_GHI[ten] = false;
    if (e && e.code === 'unavailable') { CHO_GHI[ten] = true; setTimeout(function () { dayLen(ten); }, 2000 + Math.random() * 2000); }
    else if (e && e.code === 'resource_exhausted') { CHO_GHI[ten] = true; setTimeout(function () { dayLen(ten); }, 8000); }
    else xuLyLoiKho(e);
  });
}

/* ----- bản riêng từng ngày: mã đã viết, ghi chú, câu tự luận ----- */
var NGAY_TT = {}, NGAY_MO = 0;
function lamSachNgay(o) {
  var t = { luc: 0, ma: {}, ghi: '', tl: {} };
  if (!o || typeof o !== 'object') return t;
  t.luc = typeof o.luc === 'number' ? o.luc : 0;
  Object.keys(o.ma || {}).forEach(function (k) { if (MA_THU.test(k) && typeof o.ma[k] === 'string') t.ma[k] = o.ma[k].slice(0, 20000); });
  if (typeof o.ghi === 'string') t.ghi = o.ghi.slice(0, 8000);
  Object.keys(o.tl || {}).forEach(function (k) { if (/^[\w-]{1,20}$/.test(k) && typeof o.tl[k] === 'string') t.tl[k] = o.tl[k].slice(0, 8000); });
  return t;
}
function docNgay(n) {
  if (!NGAY_TT[n]) NGAY_TT[n] = lamSachNgay(docLS(KHOA + ':ngay-' + n));
  return NGAY_TT[n];
}
function ghiNgay(n) {
  var t = docNgay(n); t.luc = Date.now();
  ghiLS(KHOA + ':ngay-' + n, t);
  henDay('ngay-' + n);
}
var nguoiNgheNgay = [];
function keoNgay(n) {
  if (!DB) return;
  DB.doc(duongKho('ngay-' + n)).get().then(function (snap) {
    var cuc = docNgay(n);
    if (!snap.exists) { if (cuc.luc) henDay('ngay-' + n); return; }
    var xa = lamSachNgay(snap.data());
    if (xa.luc > cuc.luc) {
      NGAY_TT[n] = xa; ghiLS(KHOA + ':ngay-' + n, xa);
      nguoiNgheNgay.forEach(function (f) { try { f(n); } catch (e) { } });
    } else if (cuc.luc > xa.luc) henDay('ngay-' + n);
  }).catch(xuLyLoiKho);
}

function xoaHet() {
  TT = macDinh(); xoaLS(KHOA);
  for (var n = 1; n <= SO_NGAY; n++) { xoaLS(KHOA + ':ngay-' + n); }
  NGAY_TT = {};
  if (DB) {
    /* xoá lần lượt từng tài liệu, không bắn cùng lúc 91 lần ghi */
    var hang = ['tien-do'];
    for (var k = 1; k <= SO_NGAY; k++) hang.push('ngay-' + k);
    CHO_GHI = {};
    hang.reduce(function (p, ten) { return p.then(function () { return DB ? DB.doc(duongKho(ten)).delete().catch(function (e) { xuLyLoiKho(e); }) : null; }); }, Promise.resolve());
  }
  baoDoi();
}

/* ----- các con số tiến độ ----- */
function soXong() { return Object.keys(TT.xong).length; }
function ngayKeTiep() { for (var n = 1; n <= SO_NGAY; n++) if (!TT.xong[n]) return n; return 0; }
function chuoiNgayHoc() {
  var ngayCo = {}; Object.keys(TT.xong).forEach(function (n) { ngayCo[TT.xong[n]] = 1; });
  var d = homNay(), dem = 0;
  if (!ngayCo[d]) d = congNgay(d, -1);
  while (ngayCo[d]) { dem++; d = congNgay(d, -1); }
  return dem;
}
function dangDo(n) {
  if (TT.xong[n]) return false;
  var tien = n + '';
  return Object.keys(TT.cau).some(function (k) { return k.replace(/[a-z]$/, '') === tien; }) ||
    Object.keys(TT.dat).some(function (k) { return k.replace(/[a-z]{1,2}\d?$/, '') === tien; });
}
