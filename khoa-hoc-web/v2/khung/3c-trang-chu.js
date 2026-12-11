
/* ===== trang chủ: việc hôm nay + thời khoá biểu 90 ô + mười phần ===== */
var SVG_CHAY = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0 10 6 0 12z"/></svg>';

function veThanhTren() {
  var x = soXong();
  $('#thanh-vach').style.width = (x / SO_NGAY * 100) + '%';
  $('#thanh-so').textContent = x + '/' + SO_NGAY;
}

function veHomNay() {
  var o = xoaCon($('#hom-nay')), n = ngayKeTiep();
  if (!n) {
    o.appendChild(tao('p', { 'class': 'hom-nay-nhan' }, [tao('span', { 'class': 'tay', text: 'Xong cả khoá!' })]));
    o.appendChild(tao('h2', { text: 'Bạn đã học đủ 90 ngày.' }));
    o.appendChild(tao('p', { 'class': 'hom-nay-phu', text: 'Mở lại bất kỳ ngày nào trên thời khoá biểu để ôn. Ngày 90 có lộ trình học tiếp.' }));
    o.appendChild(tao('div', { 'class': 'hang-nut' }, [tao('a', { 'class': 'nut', text: 'Mở ngày 90', attrs: { href: '#ngay-90' } })]));
    return;
  }
  var d = NGAY[n], p = phanCua(n);
  o.appendChild(tao('p', { 'class': 'hom-nay-nhan' }, [tao('span', { 'class': 'tay', text: soXong() ? 'Hôm nay' : 'Bắt đầu' }), tao('b', { text: 'Ngày ' + n + ' / ' + SO_NGAY })]));
  o.appendChild(tao('h2', { text: d.ten }));
  o.appendChild(tao('p', { 'class': 'hom-nay-phu', text: 'Phần ' + p.so + ' · ' + p.ten + ' · khoảng ' + d.phut + ' phút' }));
  var nut = tao('div', { 'class': 'hang-nut' });
  var dauPhan = n === p.tu;
  if (dauPhan && !TT.xem[p.so] && coVideo(p.so)) {
    nut.appendChild(tao('a', { 'class': 'nut', attrs: { href: '#phan-' + p.so }, html: SVG_CHAY.replace('<svg', '<svg width="12" height="12" fill="currentColor"') + ' ' }, ['Xem video phần ' + p.so]));
    nut.appendChild(tao('a', { 'class': 'nut phu', text: 'Vào học ngày ' + n, attrs: { href: '#ngay-' + n } }));
  } else {
    nut.appendChild(tao('a', { 'class': 'nut', text: (dangDo(n) ? 'Học tiếp ngày ' : 'Học ngày ') + n, attrs: { href: '#ngay-' + n } }));
    if (n > 1) nut.appendChild(tao('a', { 'class': 'nut phu', text: 'Ôn lại ngày ' + (n - 1), attrs: { href: '#ngay-' + (n - 1) } }));
  }
  o.appendChild(nut);
}

function veSoLieu() {
  var o = xoaCon($('#so-lieu')), x = soXong();
  if (!x && !TT.bat_dau) { o.appendChild(tao('span', { text: 'Tiến độ sẽ được lưu ngay khi bạn làm câu hỏi hoặc bài thực hành đầu tiên.' })); return; }
  o.appendChild(tao('span', null, ['Đã học ', tao('b', { text: x + '/' + SO_NGAY }), ' ngày']));
  var c = chuoiNgayHoc();
  o.appendChild(tao('span', null, ['Chuỗi ', tao('b', { text: c + ' ngày' }), ' liên tiếp']));
  if (TT.bat_dau) {
    o.appendChild(tao('span', null, ['Bắt đầu ', tao('b', { text: ngayDep(TT.bat_dau) })]));
    var con = SO_NGAY - x;
    if (con > 0) o.appendChild(tao('span', null, ['Mỗi ngày một bài thì xong vào ', tao('b', { text: ngayDep(congNgay(homNay(), con - 1)) })]));
  }
}

function veTkb() {
  var o = xoaCon($('#tkb-hang')), n0 = ngayKeTiep();
  DC.phan.forEach(function (p) {
    var hang = tao('div', { 'class': 'tkb-hang ' + p.vung });
    hang.appendChild(tao('a', { 'class': 'tkb-ten', attrs: { href: '#phan-' + p.so } }, [tao('i', { text: p.so }), p.ngan]));
    var oNgay = tao('div', { 'class': 'tkb-o' });
    for (var n = p.tu; n <= p.den; n++) {
      var cls = 'o-ngay' + (TT.xong[n] ? ' xong' : (n === n0 ? ' ke-tiep' : (dangDo(n) ? ' do-dang' : '')));
      var nhan = 'Ngày ' + n + ': ' + NGAY[n].ten + (TT.xong[n] ? ' (đã học)' : (n === n0 ? ' (hôm nay)' : ''));
      oNgay.appendChild(tao('a', { 'class': cls, text: n, attrs: { href: '#ngay-' + n, title: nhan, 'aria-label': nhan } }));
    }
    hang.appendChild(oNgay);
    var cv = coVideo(p.so);
    hang.appendChild(tao('a', { 'class': 'tkb-video' + (cv ? '' : ' chua'), attrs: { href: '#phan-' + p.so, title: cv ? 'Video phần ' + p.so : 'Phần ' + p.so + ' (video đang dựng)', 'aria-label': cv ? 'Xem video phần ' + p.so + ': ' + p.ten : 'Mở phần ' + p.so + ': ' + p.ten + ' (video đang dựng)' }, html: SVG_CHAY }));
    o.appendChild(hang);
  });
  $('#tkb-dem').textContent = soXong() + ' / ' + SO_NGAY + ' ngày';
}

function vePhanDs() {
  var o = xoaCon($('#phan-ds'));
  DC.phan.forEach(function (p) {
    var tong = p.den - p.tu + 1, xong = 0;
    for (var n = p.tu; n <= p.den; n++) if (TT.xong[n]) xong++;
    var hinh = coVideo(p.so)
      ? tao('div', { 'class': 'the-phan-hinh', style: "background-image:url('video/phan-" + hai(p.so) + ".jpg')" }, [tao('span', { html: SVG_CHAY }, [TT.xem[p.so] ? 'Đã xem video' : 'Xem video'])])
      : tao('div', { 'class': 'the-phan-hinh chua' }, [tao('em', { text: p.so }), tao('span', { text: 'Video đang dựng' })]);
    var than = tao('div', { 'class': 'the-phan-than' }, [
      tao('span', { 'class': 'the-phan-so', text: 'Phần ' + p.so }),
      tao('h3', { text: p.ten }),
      tao('p', { text: 'Ngày ' + p.tu + '–' + p.den + ' · ' + p.mo_ta }),
      tao('div', { 'class': 'the-phan-tien' }, [tao('i', null, [tao('b', { style: 'width:' + Math.round(xong / tong * 100) + '%' })]), tao('span', { text: xong + '/' + tong })])
    ]);
    o.appendChild(tao('a', { 'class': 'the-phan', attrs: { href: '#phan-' + p.so } }, [hinh, than]));
  });
}

function veTrangChu() { veHomNay(); veSoLieu(); veTkb(); vePhanDs(); }
