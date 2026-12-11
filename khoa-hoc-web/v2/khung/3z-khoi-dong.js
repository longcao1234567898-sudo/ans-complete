
/* ===== định tuyến và khởi động ===== */
var VIEW = ['v-chu', 'v-ngay', 'v-phan', 'v-tu-dien', 'v-hoi'];
function hienView(id) {
  VIEW.forEach(function (v) { $('#' + v).hidden = v !== id; });
  var lk = { 'v-chu': '#lk-chu', 'v-tu-dien': '#lk-tu', 'v-hoi': '#lk-hoi' };
  ['#lk-chu', '#lk-tu', '#lk-hoi'].forEach(function (s) { var a = $(s); if (a) { if (lk[id] === s) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } });
}
var VIEW_DANG = '';
function diToi() {
  var h = location.hash.slice(1), m;
  dungHetThu(); dungDoc();
  if ((m = /^ngay-(\d{1,2})$/.exec(h)) && NGAY[+m[1]]) { hienView('v-ngay'); VIEW_DANG = 'ngay'; moNgay(+m[1]); window.scrollTo(0, 0); }
  else if ((m = /^phan-(\d{1,2})$/.exec(h)) && PHAN[+m[1]]) { NGAY_MO = 0; hienView('v-phan'); VIEW_DANG = 'phan'; moPhan(+m[1]); window.scrollTo(0, 0); }
  else if (h === 'tu-dien') { NGAY_MO = 0; hienView('v-tu-dien'); VIEW_DANG = 'tu'; moTuDien(); window.scrollTo(0, 0); }
  else if (h === 'hoi') { hienView('v-hoi'); VIEW_DANG = 'hoi'; window.scrollTo(0, 0); }
  else { NGAY_MO = 0; hienView('v-chu'); VIEW_DANG = 'chu'; veTrangChu(); }
  var tieu = { ngay: NGAY[NGAY_MO] ? 'Ngày ' + NGAY_MO + ' · ' : '', phan: '', tu: 'Từ điển · ', hoi: 'Hỏi Claude · ', chu: '' }[VIEW_DANG] || '';
  document.title = tieu + 'Học Web Từ Số 0';
}

function batDau(du) {
  veThanhTren();
  khiDoi(function () {
    veThanhTren();
    if (VIEW_DANG === 'chu') veTrangChu();
    else if (VIEW_DANG === 'ngay' && NGAY_DUNG) veTrangThaiNgay(NGAY_MO, NGAY_DUNG);
  });
  nguoiNgheNgay.push(function (n) {
    if (VIEW_DANG !== 'ngay' || NGAY_MO !== n || !NGAY_DUNG) return;
    var a = document.activeElement;
    if (a && a.closest && a.closest('#v-ngay') && /^(TEXTAREA|INPUT)$/.test(a.tagName)) return;
    var y = window.scrollY; dungHetThu(); veNgay(n, NGAY_DUNG); window.scrollTo(0, y);
  });
  /* xoá tiến độ: hai bước, không dùng hộp thoại */
  var xoa = $('#xoa-tien'), chac = $('#xoa-chac'), thoi = $('#xoa-thoi');
  function hien(hai) { xoa.hidden = hai; chac.hidden = !hai; thoi.hidden = !hai; }
  xoa.addEventListener('click', function () { hien(true); chac.focus(); });
  thoi.addEventListener('click', function () { hien(false); xoa.focus(); });
  chac.addEventListener('click', function () { xoaHet(); hien(false); diToi(); bao('Đã xoá toàn bộ tiến độ. Học lại từ đầu nhé.'); });
  batDauHoi();
  window.addEventListener('hashchange', diToi);
  diToi();
  if (du && typeof du.cuon === 'number' && du.hash === location.hash) setTimeout(function () { window.scrollTo(0, du.cuon); }, 200);
  noiKho();
  sanSample();
  /* bản tải về máy: không có tài khoản Claude, chỉ có trình duyệt */
  if (window.__BAN_TAI_VE) { var nl = document.getElementById('noi-luu'); if (nl) nl.textContent = 'Bản tải về máy: tiến độ học chỉ lưu trong trình duyệt này.'; }
  var hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(function () { return { hash: location.hash, cuon: Math.round(window.scrollY) }; });
}
(function () {
  var hot = window.claude && window.claude.hot;
  if (hot && typeof hot.ready === 'function') hot.ready(batDau);
  else batDau((hot && hot.data) || {});
})();
})();
