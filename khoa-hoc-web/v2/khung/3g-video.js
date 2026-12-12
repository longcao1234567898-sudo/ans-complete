
/* ===== video từng phần: thẻ nhỏ trong bài + trang phần (video, lời thoại, đọc to) ===== */
var LOI_THOAI = {};
function taiLoiThoai(p) {
  /* bản tải về nhúng sẵn lời thoại vào trang: mở bằng file:// thì fetch tệp cục bộ bị chặn */
  var san = window.__LOI_THOAI_SAN && window.__LOI_THOAI_SAN[p];
  if (!LOI_THOAI[p]) LOI_THOAI[p] = (san ? Promise.resolve(san) : fetch('video/phan-' + hai(p) + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })).then(function (d) {
    var ds = Array.isArray(d && d.loi) ? d.loi.filter(function (x) { return x && typeof x.t === 'number' && typeof x.chu === 'string'; }).map(function (x) { return { t: x.t, d: typeof x.d === 'number' ? x.d : 4, chu: x.chu.slice(0, 600) }; }) : [];
    return { dai: typeof d.dai === 'number' ? d.dai : 0, loi: ds };
  }).catch(function (e) { delete LOI_THOAI[p]; throw e; });
  return LOI_THOAI[p];
}
function phutGiay(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

function veVideoNho(p) {
  if (!coVideo(p.so)) return tao('div', { 'class': 'vd-nho chua' }, [
    tao('span', { 'class': 'vd-nho-hinh' }, [tao('em', { text: 'Phần ' + p.so })]),
    tao('span', null, [tao('b', { text: 'Video phần ' + p.so + ' đang được dựng' }), tao('small', { text: 'Bài đọc dưới đây đã có đủ ý, bạn học trước không thiếu gì. Video xong sẽ hiện ở chỗ này.' })])
  ]);
  var a = tao('a', { 'class': 'vd-nho', attrs: { href: '#phan-' + p.so } }, [
    tao('span', { 'class': 'vd-nho-hinh', style: "background-image:url('video/phan-" + hai(p.so) + ".jpg')" }, [tao('i', { html: SVG_CHAY })]),
    tao('span', null, [tao('b', { text: 'Video mở đầu phần ' + p.so + ': ' + p.ten }), tao('small', { text: (TT.xem[p.so] ? 'Bạn đã xem. ' : 'Xem trước khi đọc bài. ') + (coDoc(p.so) ? 'Video không tiếng, có phụ đề và giọng đọc lời thoại.' : 'Video không tiếng, có phụ đề; Claude có thể đọc to lời thoại.') })])
  ]);
  taiLoiThoai(p.so).then(function (d) { var s = a.querySelector('small'); if (s && d.dai) s.textContent = phutGiay(d.dai) + ' phút · ' + s.textContent; }, function () { });
  return a;
}

/* đọc to lời thoại theo video: video chạy, tới câu nào thì đọc câu đó; đọc chưa xong thì video chờ */
var TTS = null, TTS_SAN = null;
function sanTts() {
  if (!TTS_SAN) TTS_SAN = Promise.resolve().then(function () { var cl = window.claude; return cl && typeof cl.use === 'function' ? cl.use('tts') : null; }).then(function (t) { TTS = t || null; return TTS; }, function () { return null; });
  return TTS_SAN;
}
var DOC_DANG = null; /* hàm dừng đọc của trang phần đang mở */

/* giọng đọc dựng sẵn (v2/video/doc.py): một tệp mp3 mỗi phần, doan[j] = [giây bắt đầu, giây kết thúc] của câu j.
   Dùng khi không có Claude (bản tải về, mở từ máy không mạng) hoặc Claude không cho đọc to. Cùng giao diện với
   đọc to của Claude (speak trả Promise, stop), nên phần "đọc chưa xong thì video chờ" bên dưới dùng chung. */
var DOAN = {};
function taiDoan(so) {
  var san = window.__DOC_SAN && window.__DOC_SAN[so];   /* bản tải về nhúng sẵn: file:// chặn fetch */
  if (!DOAN[so]) DOAN[so] = (san ? Promise.resolve(san) : fetch('video/phan-' + hai(so) + '-doc.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })).then(function (d) {
    return (Array.isArray(d && d.doan) ? d.doan : []).map(function (x) { return Array.isArray(x) && typeof x[0] === 'number' && typeof x[1] === 'number' && x[1] > x[0] ? [x[0], x[1]] : null; });
  }).catch(function (e) { delete DOAN[so]; throw e; });
  return DOAN[so];
}
function taoGiongSan(so) {
  var am = null, hen = 0, cho = null, toc = 1;
  function xongDoan(loi) { clearInterval(hen); hen = 0; var c = cho; cho = null; if (c) { if (loi) c.ko(loi); else c.ok(); } }
  function tep() {
    if (!am) {
      am = new Audio('video/phan-' + hai(so) + '-doc.mp3'); am.preload = 'auto';
      am.addEventListener('error', function () { xongDoan({ code: 'loi_tep' }); });
    }
    return am;
  }
  return {
    san: true,
    /* gọi ngay trong lúc bấm nút: Safari chỉ cho phát tiếng khi lệnh phát đầu tiên nằm trong cú bấm */
    mo: function () { var a = tep(), pr = a.play(); if (pr && pr.then) pr.then(function () { if (!cho) a.pause(); }, function () { }); else if (!cho) a.pause(); },
    toc: function (r) { toc = r; if (am) am.playbackRate = r; },
    speak: function (chu, o) {
      return taiDoan(so).then(function (doan) {
        var d = doan[o && o.cau];
        if (!d) return;
        xongDoan({ code: 'viewer_stopped' });
        var a = tep();
        return new Promise(function (ok, ko) {
          cho = { ok: ok, ko: ko };
          a.playbackRate = toc;
          a.currentTime = d[0];
          var pr = a.play();
          if (pr && pr.catch) pr.catch(function () { xongDoan({ code: 'chan_phat' }); });
          /* timeupdate chỉ báo vài lần mỗi giây, dừng đúng cuối đoạn cần đồng hồ dày hơn */
          hen = setInterval(function () { if (a.currentTime >= d[1] || a.ended) { a.pause(); xongDoan(); } }, 40);
        });
      });
    },
    stop: function () { if (am) am.pause(); xongDoan({ code: 'viewer_stopped' }); }
  };
}
function dungDoc() { if (DOC_DANG) { try { DOC_DANG(); } catch (e) { } } }

function veNgayCuaPhan(k, p, so) {
  var duoi = tao('div', { 'class': 'phan-duoi' }, [tao('h2', { text: 'Các ngày trong phần này' })]);
  var dsNgay = tao('ol', { 'class': 'ngay-ds' });
  for (var n = p.tu; n <= p.den; n++) {
    var x = NGAY[n];
    dsNgay.appendChild(tao('li', null, [tao('a', { attrs: { href: '#ngay-' + n } }, [tao('b', { text: n }), tao('span', { text: x.ten }), tao('small', { 'class': TT.xong[n] ? 'v' : null, text: TT.xong[n] ? '✓ đã học' : x.phut + ' phút' })])]));
  }
  duoi.appendChild(dsNgay);
  k.appendChild(duoi);
  var chuyen = tao('nav', { 'class': 'ngay-chuyen', attrs: { 'aria-label': 'Phần trước và sau' } });
  if (PHAN[so - 1]) chuyen.appendChild(tao('a', { attrs: { href: '#phan-' + (so - 1) } }, [tao('small', { text: '← Phần ' + (so - 1) }), tao('span', { text: PHAN[so - 1].ten })]));
  chuyen.appendChild(tao('a', { 'class': 'sau', attrs: { href: '#ngay-' + p.tu } }, [tao('small', { text: 'Vào học →' }), tao('span', { text: 'Ngày ' + p.tu + ': ' + NGAY[p.tu].ten })]));
  k.appendChild(chuyen);
}

function moPhan(so) {
  var p = PHAN[so], v = xoaCon($('#v-phan'));
  var k = tao('div', { 'class': 'khung' });
  v.appendChild(tao('section', { 'class': 'phan-trang ngoai', attrs: { 'aria-labelledby': 'phan-tieu' } }, [k]));
  k.appendChild(tao('p', { 'class': 'phan-duong' }, [tao('a', { text: 'Trang chủ', attrs: { href: '#' } }), ' / Phần ' + p.so + ' trên ' + DC.phan.length + ' · Ngày ' + p.tu + '–' + p.den]));
  k.appendChild(tao('h1', { 'class': 'doan-tieu', id: 'phan-tieu', text: 'Phần ' + p.so + ': ' + p.ten }));
  k.appendChild(tao('p', { 'class': 'phan-mo', text: p.mo_ta }));
  if (!coVideo(so)) {
    DOC_DANG = null;
    k.appendChild(tao('div', { 'class': 'vd-chua', attrs: { role: 'note' } }, [
      tao('b', { text: 'Video phần này đang được dựng' }),
      tao('span', { text: 'Mọi ý của video đều có trong bài đọc từng ngày bên dưới, nên bạn học trước không thiếu gì. Video xong sẽ hiện ở chỗ này, kèm lời thoại để đọc hoặc nghe.' })
    ]));
    veNgayCuaPhan(k, p, so);
    return;
  }

  var video = tao('video', { attrs: { controls: true, playsinline: true, preload: 'metadata', poster: 'video/phan-' + hai(so) + '.jpg', 'aria-label': 'Video phần ' + so + ': ' + p.ten } });
  video.src = 'video/phan-' + hai(so) + '.mp4';
  var giongSan = coDoc(so) ? taoGiongSan(so) : null, may = giongSan;   /* may: thứ đang đọc (Claude hoặc giọng dựng sẵn) */
  function nhanDoc() { return may && may.san ? '🔈 Nghe đọc lời thoại' : '🔈 Nhờ Claude đọc to'; }
  var nutDoc = tao('button', { 'class': 'nut nho', text: nhanDoc(), attrs: { type: 'button', 'aria-pressed': 'false', hidden: !giongSan } });
  var tocDo = tao('select', { 'class': 'o', style: 'width:auto;min-height:36px;padding:6px 8px;font-size:14px', attrs: { 'aria-label': 'Tốc độ video' } });
  [['0.75', 'Chậm 0,75×'], ['1', 'Thường 1×'], ['1.25', 'Nhanh 1,25×']].forEach(function (x) { var o = tao('option', { text: x[1], attrs: { value: x[0] } }); if (x[0] === '1') o.selected = true; tocDo.appendChild(o); });
  tocDo.addEventListener('change', function () { video.playbackRate = +tocDo.value; if (giongSan) giongSan.toc(+tocDo.value); });
  var ghiChu = tao('span', { 'class': 'phu-chu', text: 'Video không tiếng, có phụ đề.' }), ghiDai = '', ghiDoc = '';
  function viecGhi() { ghiChu.textContent = (ghiDai || 'Video không tiếng, có phụ đề.') + (ghiDoc ? ' ' + ghiDoc : ''); }
  function ghiTheoMay() { ghiDoc = !may ? '' : may.san ? 'Bấm “Nghe đọc lời thoại” để nghe theo video; đọc chưa xong thì video chờ.' : 'Bấm “Nhờ Claude đọc to” để nghe lời thoại theo video.'; viecGhi(); }
  ghiTheoMay();
  var khungVd = tao('div', { 'class': 'vd-khung' }, [video, tao('div', { 'class': 'vd-dk' }, [nutDoc, tocDo, ghiChu])]);
  var ol = tao('ol', { attrs: { 'aria-label': 'Các câu thoại' } });
  var loiThoai = tao('div', { 'class': 'loi-thoai' }, [tao('h2', { text: 'Lời thoại · bấm một câu để tua tới' }), ol]);
  k.appendChild(tao('div', { 'class': 'phan-tren' }, [khungVd, loiThoai]));
  /* giọng vais1000 theo giấy phép CC BY 4.0: phải ghi nguồn ở nơi phát */
  if (giongSan) k.appendChild(tao('p', { 'class': 'phu-chu', style: 'font-size:13px;margin:8px 0 0', text: 'Giọng đọc dựng sẵn bằng Piper, giọng vi_VN vais1000 (dữ liệu VAIS-1000, giấy phép CC BY 4.0); không cần mạng.' }));
  video.addEventListener('error', function () {
    var cho = tao('div', { 'class': 'vd-cho', text: 'Chưa phát được video trên trình duyệt này. Lời thoại bên cạnh vẫn đọc được đủ ý.' });
    if (video.parentNode) video.parentNode.replaceChild(cho, video);
  });

  veNgayCuaPhan(k, p, so);

  /* lời thoại */
  var cau = [], nut = [], dang = -1;
  function cauLuc(t) { var j = -1; for (var i = 0; i < cau.length; i++) { if (cau[i].t <= t + 0.05) j = i; else break; } return j; }
  function danhDau(j) {
    if (j === dang) return;
    if (nut[dang]) nut[dang].classList.remove('dang');
    dang = j;
    if (nut[j]) { nut[j].classList.add('dang'); var o = ol.getBoundingClientRect(), r = nut[j].getBoundingClientRect(); if (r.top < o.top || r.bottom > o.bottom) ol.scrollTop += r.top - o.top - 40; }
  }
  taiLoiThoai(so).then(function (d) {
    cau = d.loi;
    cau.forEach(function (c, i) {
      var b = tao('button', { attrs: { type: 'button' } }, [tao('small', { text: phutGiay(c.t) }), tao('span', { text: c.chu })]);
      b.addEventListener('click', function () { video.currentTime = c.t + 0.01; danhDau(i); var pr = video.play(); if (pr && pr.catch) pr.catch(function () { }); });
      nut.push(b); ol.appendChild(tao('li', null, [b]));
    });
    if (d.dai) { ghiDai = 'Video ' + phutGiay(d.dai) + ' phút, không tiếng, có phụ đề.'; viecGhi(); }
  }, function () { ol.appendChild(tao('li', { style: 'padding:10px', text: 'Chưa tải được lời thoại.' })); });

  var daXem = !!TT.xem[so];
  video.addEventListener('timeupdate', function () {
    danhDau(cauLuc(video.currentTime));
    if (!daXem && video.duration && video.currentTime / video.duration > 0.9) { daXem = true; TT.xem[so] = 1; ghiTT(); bao('Đã ghi nhận bạn xem xong video phần ' + so + '.'); }
    docTheo();
  });

  /* đọc to */
  var dangDoc = false, dangNoi = false, daNoi = -1, choCau = -1, tuDung = false;
  function batTatDoc(bat) {
    dangDoc = bat; nutDoc.setAttribute('aria-pressed', bat ? 'true' : 'false');
    nutDoc.textContent = bat ? '■ Dừng đọc' : nhanDoc();
    if (!bat) { choCau = -1; daNoi = -1; if (may) { try { may.stop(); } catch (e) { } } dangNoi = false; }
  }
  function sangGiongSan() { may = giongSan; ghiTheoMay(); if (!dangDoc) nutDoc.textContent = nhanDoc(); }
  function noi(j) {
    if (!may || j < 0 || !cau[j]) return;
    daNoi = j; dangNoi = true;
    var dangDung = may;
    may.speak(cau[j].chu, { language: 'vi', cau: j }).then(xong, function (e) {
      dangNoi = false;
      var c = e && e.code;
      /* Claude không cho đọc hoặc hết lượt: còn giọng dựng sẵn thì đọc tiếp bằng nó, câu đang đọc đọc lại */
      if ((c === 'not_granted' || c === 'rate_limited') && giongSan && dangDung !== giongSan) { sangGiongSan(); if (dangDoc) noi(j); return; }
      if (c === 'chan_phat') { batTatDoc(false); bao('Trình duyệt chưa cho phát tiếng. Bấm lại nút nghe đọc.'); return; }
      if (c === 'loi_tep') { batTatDoc(false); nutDoc.hidden = true; bao('Không mở được tệp giọng đọc. Lời thoại bên cạnh vẫn đọc được.'); return; }
      if (c === 'not_granted') { batTatDoc(false); nutDoc.hidden = true; return; }
      if (c === 'rate_limited' || c === 'busy') { batTatDoc(false); bao(c === 'busy' ? 'Đang bận nghe đọc chính tả, thử lại sau.' : 'Đọc to tạm nghỉ một chút, thử lại sau ít phút.'); return; }
      if (dangDoc && c !== 'viewer_stopped') xong();
    });
    function xong() {
      dangNoi = false;
      if (!dangDoc) return;
      if (choCau >= 0) { var k2 = choCau; choCau = -1; noi(k2); if (video.paused) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () { }); } }
    }
  }
  function docTheo() {
    if (!dangDoc) return;
    var j = cauLuc(video.currentTime);
    if (j < 0 || j === daNoi) return;
    if (dangNoi) { if (!video.paused) { tuDung = true; video.pause(); } choCau = j; }
    else noi(j);
  }
  nutDoc.addEventListener('click', function () {
    if (dangDoc) { batTatDoc(false); return; }
    if (may && may.san) may.mo();
    batTatDoc(true);
    daNoi = -1;
    if (video.paused) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () { }); }
    docTheo();
  });
  video.addEventListener('seeking', function () { if (!dangDoc) return; if (may) try { may.stop(); } catch (e) { } dangNoi = false; choCau = -1; daNoi = -1; });
  video.addEventListener('pause', function () { if (tuDung) { tuDung = false; return; } if (dangDoc && !video.ended) { if (may) try { may.stop(); } catch (e) { } dangNoi = false; daNoi = -1; } });
  video.addEventListener('play', function () { if (dangDoc) docTheo(); });
  video.addEventListener('ended', function () { if (dangDoc && !dangNoi) batTatDoc(false); });
  sanTts().then(function (t) {
    if (!t || !nutDoc.isConnected) return;
    if (dangDoc) batTatDoc(false);   /* đang nghe giọng dựng sẵn thì dừng trước khi đổi sang Claude */
    may = t; nutDoc.hidden = false; nutDoc.textContent = nhanDoc(); ghiTheoMay();
    if (typeof t.onState === 'function') t.onState(function (s) { if (s && s.state === 'idle' && s.reason === 'viewer_stopped' && dangDoc) batTatDoc(false); });
  });
  DOC_DANG = function () { batTatDoc(false); video.pause(); };
}
