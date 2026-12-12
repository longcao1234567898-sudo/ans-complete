
/* ===== từ điển: tìm không cần dấu ===== */
var TU_DIEN = null;
function moTuDien() {
  if (TU_DIEN) return;
  var ds = $('#tu-ds'), o = $('#tu-o'), dem = $('#tu-dem');
  dem.textContent = 'Đang tải…';
  /* bản tải về mở bằng file:// không fetch được: từ điển được nhúng sẵn vào trang (xuat-tai-ve.js) */
  var nguon = window.__TU_DIEN_SAN ? Promise.resolve(window.__TU_DIEN_SAN)
    : fetch('tu-dien.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  TU_DIEN = nguon.then(function (d) {
    var tu = (Array.isArray(d) ? d : []).filter(function (x) { return x && typeof x.tu === 'string' && typeof x.nghia === 'string'; });
    var xep = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('vi', { sensitivity: 'base' }) : null;
    tu.sort(function (a, b) { return xep ? xep.compare(a.tu, b.tu) : a.tu.localeCompare(b.tu); });
    var the = tu.map(function (x) {
      var dd = chuNho(x.nghia, tao('dd'));
      var n = +x.ngay;
      if (n >= 1 && n <= SO_NGAY) { dd.appendChild(document.createTextNode(' ')); dd.appendChild(tao('a', { text: '→ Ngày ' + n, attrs: { href: '#ngay-' + n } })); }
      var el = tao('div', { 'class': 'tu' }, [tao('dt', { text: x.tu }), dd]);
      ds.appendChild(el);
      return { el: el, khoa: boDau(x.tu + ' ' + x.nghia + ' ' + (x.khac || '')) };
    });
    var khong = tao('p', { text: 'Chưa có từ này. Thử từ khác, hoặc hỏi Claude.', attrs: { hidden: true } });
    ds.parentNode.appendChild(khong);
    function loc() {
      var q = boDau(o.value.trim()), n = 0;
      the.forEach(function (t) { var hien = !q || t.khoa.indexOf(q) !== -1; t.el.hidden = !hien; if (hien) n++; });
      dem.textContent = q ? 'Hiện ' + n + '/' + the.length + ' từ' : the.length + ' từ';
      khong.hidden = n > 0;
    }
    o.addEventListener('input', loc);
    loc();
  }).catch(function () { TU_DIEN = null; dem.textContent = 'Chưa tải được từ điển. Thử lại sau.'; });
}
