/* ===== Bộ vẽ video (chạy trong Chromium, trên một canvas 1280x720) =====
   Kịch bản kb-XX.js gán window.KB = { so, ten, bia, canh: [...] }. Mỗi cảnh là { loi, ve(t, g, c) } hoặc tạo bằng
   một mẫu cảnh của VE (tieuDe, soDo, ma, ds, haiCot, lenh, luat). `loi` là danh sách câu thoại: bộ máy tự tính
   mốc giờ theo độ dài câu (đọc kịp phụ đề), cảnh dài bằng tổng thời gian đọc. c.moc[k] là giây câu k bắt đầu,
   để hình động khớp với lời. Phụ đề do bộ máy vẽ ở dải đáy, tối đa 2 dòng, chữ 40 px; câu dài hơn thì báo lỗi. */
(function () {
  'use strict';
  var W = 1280, H = 720, FPS = 24, DAY_PD = 588;   // dải phụ đề từ y = 588 tới đáy
  var M = {
    giay: '#ffffff', o: '#ece7f8', le: '#f2bcc6', muc: '#1c1530', phu: '#5d5478', tim: '#5b2dc9', timNen: '#ede6ff',
    do: '#cc1b39', doNen: '#ffe9ed', xanh: '#0a7449', xanhNen: '#dff3e8', daQuang: '#ffe14d', maNen: '#1c1530',
    maChu: '#efeaff', maPhu: '#a99fd0', maChuoi: '#ffd479', maTu: '#b39bff', vien: '#dcd3f3'
  };
  var CHU = 'Inter, "DejaVu Sans", sans-serif', MA = '"JetBrains Mono", "DejaVu Sans Mono", monospace';
  var g = null;

  /* ---------- tiện ích thời gian ---------- */
  function kep(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function em(x) { x = kep(x, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  /* tiến độ 0..1 của bước k: bắt đầu ở câu k, kéo dài `dai` giây */
  function tien(t, c, k, dai) { var bd = (c.moc[k] == null ? c.dai : c.moc[k]); return em((t - bd) / (dai || 0.6)); }

  /* ---------- tiện ích vẽ ---------- */
  function phong(co, dam, mono) { return (dam || 400) + ' ' + co + 'px ' + (mono ? MA : CHU); }
  function boc(s, rong, co, dam, mono) {
    g.font = phong(co, dam, mono);
    var ra = [];
    String(s).split('\n').forEach(function (doan) {
      var tu = doan.split(' '), dong = '';
      tu.forEach(function (w) {
        var thu = dong ? dong + ' ' + w : w;
        if (g.measureText(thu).width > rong && dong) { ra.push(dong); dong = w; } else dong = thu;
      });
      ra.push(dong);
    });
    return ra;
  }
  function rongChu(s, co, dam, mono) { g.font = phong(co, dam, mono); g.letterSpacing = mono ? '0.4px' : '0px'; var w = g.measureText(s).width; g.letterSpacing = '0px'; return w; }
  /* cỡ chữ lớn nhất (không quá co) để s vừa rong */
  function vua(s, rong, co, dam) { while (co > 14 && rongChu(s, co, dam) > rong) co -= 1; return co; }
  /* nhãn có nền trắng để không đè lên đường kẻ */
  function nhan(s, x, y, o) {
    o = o || {}; var co = o.co || 22, w = rongChu(s, co, 600) + 20;
    hop(x - w / 2, y - co - 4, w, co + 16, { nen: M.giay, bo: 8, alpha: o.alpha });
    chu(s, x, y, { co: co, dam: 600, mau: o.mau, canh: 'center', alpha: o.alpha });
  }
  /* như boc, nhưng nếu ra đúng 2 dòng thì chia lại cho hai dòng dài gần bằng nhau */
  function bocCan(s, rong, co, dam, mono) {
    var dong = boc(s, rong, co, dam, mono);
    if (dong.length !== 2) return dong;
    var tu = String(s).split(' '), tot = null;
    for (var k = 1; k < tu.length; k++) {
      var a = tu.slice(0, k).join(' '), b = tu.slice(k).join(' '), m = Math.max(rongChu(a, co, dam, mono), rongChu(b, co, dam, mono));
      if (m <= rong && (!tot || m < tot.m)) tot = { m: m, d: [a, b] };
    }
    return tot ? tot.d : dong;
  }
  function chu(s, x, y, o) {
    o = o || {};
    var co = o.co || 34, cao = o.cao || Math.round(co * 1.3);
    var dong = o.rong ? (o.can ? bocCan(s, o.rong, co, o.dam, o.mono) : boc(s, o.rong, co, o.dam, o.mono)) : String(s).split('\n');
    g.font = phong(co, o.dam, o.mono);
    g.letterSpacing = o.mono ? '0.4px' : '0px';   // khoảng cách chữ khác 0 thì phông mã không gộp === hay => thành ký hiệu ghép
    g.fillStyle = o.mau || M.muc; g.textAlign = o.canh || 'left'; g.textBaseline = 'alphabetic';
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    dong.forEach(function (d, i) { g.fillText(d, x, y + i * cao); });
    g.globalAlpha = 1; g.textAlign = 'left'; g.letterSpacing = '0px';
    return dong.length * cao;
  }
  function hop(x, y, w, h, o) {
    o = o || {};
    var r = o.bo == null ? 18 : o.bo;
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    if (o.bong) { g.save(); g.shadowColor = 'rgba(28,21,48,0.18)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = o.nen || M.giay; g.fill(); g.restore(); }
    if (o.nen) { g.fillStyle = o.nen; g.fill(); }
    if (o.vien) { g.lineWidth = o.day || 3; g.strokeStyle = o.vien; g.stroke(); }
    g.globalAlpha = 1;
  }
  function muiTen(x1, y1, x2, y2, o) {
    o = o || {};
    var p = o.tien == null ? 1 : o.tien; if (p <= 0) return;
    var x = x1 + (x2 - x1) * p, y = y1 + (y2 - y1) * p, goc = Math.atan2(y2 - y1, x2 - x1);
    g.strokeStyle = g.fillStyle = o.mau || M.tim; g.lineWidth = o.day || 4; g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.net) g.setLineDash([12, 10]);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    if (p > 0.95 && !o.khongDau) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 18 * Math.cos(goc - 0.45), y - 18 * Math.sin(goc - 0.45)); g.lineTo(x - 18 * Math.cos(goc + 0.45), y - 18 * Math.sin(goc + 0.45)); g.closePath(); g.fill(); }
    g.globalAlpha = 1;
  }
  function tron(x, y, r, mau, alpha) { g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = mau; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  function dauTich(x, y, dung, co) {
    co = co || 40; tron(x, y, co / 2, dung ? M.xanh : M.do);
    g.strokeStyle = '#fff'; g.lineWidth = co / 9; g.lineCap = 'round'; g.beginPath();
    if (dung) { g.moveTo(x - co * 0.22, y); g.lineTo(x - co * 0.05, y + co * 0.18); g.lineTo(x + co * 0.24, y - co * 0.17); }
    else { g.moveTo(x - co * 0.17, y - co * 0.17); g.lineTo(x + co * 0.17, y + co * 0.17); g.moveTo(x + co * 0.17, y - co * 0.17); g.lineTo(x - co * 0.17, y + co * 0.17); }
    g.stroke(); g.lineCap = 'butt';
  }
  function daQuang(x, y, w, h, p) { if (p <= 0) return; g.globalAlpha = 0.75; g.fillStyle = M.daQuang; g.fillRect(x, y, w * p, h); g.globalAlpha = 1; }

  /* nền vở ô ly + dòng đầu trang */
  function nen(kb, phu) {
    g.fillStyle = M.giay; g.fillRect(0, 0, W, H);
    g.strokeStyle = M.o; g.lineWidth = 1;
    for (var y = 32; y < DAY_PD; y += 32) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
    for (var x = 32; x < W; x += 32) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, DAY_PD); g.stroke(); }
    g.strokeStyle = M.le; g.lineWidth = 2; g.beginPath(); g.moveTo(72, 0); g.lineTo(72, DAY_PD); g.stroke();
    if (phu) chu('Phần ' + kb.so + ' · ' + kb.ten, 96, 40, { co: 22, dam: 600, mau: M.tim });
  }
  function tieuDeCanh(s, t) { if (!s) return; chu(s, 96, 96, { co: 40, dam: 800, alpha: em(t / 0.4) }); }

  /* phụ đề: dải tối ở đáy, căn giữa, tối đa 2 dòng */
  function phuDe(cau) {
    g.fillStyle = M.maNen; g.fillRect(0, DAY_PD, W, H - DAY_PD);
    if (!cau) return;
    var dong = bocCan(cau, W - 120, 40, 600);   // hai dòng cân nhau, khỏi lẻ một chữ ở dòng sau
    var y0 = dong.length === 1 ? DAY_PD + 80 : DAY_PD + 56;
    chu(dong.join('\n'), W / 2, y0, { co: 40, dam: 600, mau: '#ffffff', canh: 'center', cao: 50 });
  }

  /* ---------- mẫu cảnh ---------- */
  var VE = { M: M, nhan: nhan, vua: vua, rongChu: rongChu, chu: chu, hop: hop, muiTen: muiTen, tron: tron, dauTich: dauTich, daQuang: daQuang, tien: tien, em: em, kep: kep, boc: boc, tieuDeCanh: tieuDeCanh };

  VE.tieuDe = function (o) {
    return { loi: o.loi, phuDau: false, ve: function (t, c) {
      var a = em(t / 0.8);
      chu(o.nhan || ('Phần ' + o.so), 140, 210, { co: 36, dam: 700, mau: M.tim, alpha: a });
      var dongTen = bocCan(o.ten, 1000, 64, 800), cao = chu(o.ten, 140, 290, { co: 64, dam: 800, rong: 1000, can: true, alpha: a, cao: 76 });
      daQuang(140, 290 + cao - 62, rongChu(dongTen[dongTen.length - 1], 64, 800), 18, em((t - 0.6) / 0.8));
      if (o.phu) chu(o.phu, 140, 330 + cao, { co: 32, mau: M.phu, rong: 1000, can: true, alpha: em((t - 1) / 0.8) });
    } };
  };

  /* sơ đồ: nút {id, x, y, chu, phu?, w?, mau?, buoc?}; nối {tu, den, chu?, buoc, mau?, net?}; gói {qua:[id…], buoc, mau?, chu?} */
  VE.soDo = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      tieuDeCanh(o.tieu, t);
      var bang = {};
      o.nut.forEach(function (n) { bang[n.id] = n; });
      function tam(n) { return { x: n.x, y: n.y }; }
      function mep(a, b) {   // điểm trên viền hộp a theo hướng b
        var w = (a.w || 220) / 2 + 8, h = 52 + 8, dx = b.x - a.x, dy = b.y - a.y;
        var s = Math.min(Math.abs(dx) > 0.1 ? w / Math.abs(dx) : 1e9, Math.abs(dy) > 0.1 ? h / Math.abs(dy) : 1e9);
        return { x: a.x + dx * s, y: a.y + dy * s };
      }
      (o.noi || []).forEach(function (l) {
        var a = bang[l.tu], b = bang[l.den], p1 = mep(a, b), p2 = mep(b, a), p = tien(t, c, l.buoc || 0, 0.8);
        muiTen(p1.x, p1.y, p2.x, p2.y, { tien: p, mau: l.mau || M.tim, net: l.net });
        if (l.chu && p > 0.9) nhan(l.chu, (p1.x + p2.x) / 2 + (l.dx || 0), (p1.y + p2.y) / 2 + (l.dy || 0) + 8, { mau: l.mau || M.tim });
      });
      o.nut.forEach(function (n) {
        var a = tien(t, c, n.buoc || 0, 0.5); if (a <= 0) return;
        var w = n.w || 220, mau = n.mau || M.tim;
        hop(n.x - w / 2, n.y - 52, w, 104, { nen: n.nen || M.giay, vien: mau, alpha: a, bong: true });
        chu(n.chu, n.x, n.y + (n.phu ? -2 : 11), { co: vua(n.chu, w - 24, 30, 700), dam: 700, mau: mau, canh: 'center', alpha: a });
        if (n.phu) chu(n.phu, n.x, n.y + 32, { co: vua(n.phu, w - 20, 22, 400), mau: M.phu, canh: 'center', alpha: a });
      });
      (o.goi || []).forEach(function (q) {
        var bd = c.moc[q.buoc] == null ? c.dai : c.moc[q.buoc], dai = q.dai || 2.4, p = (t - bd) / dai;
        if (p < 0 || p > 1) return;
        var doan = q.qua.length - 1, i = Math.min(doan - 1, Math.floor(p * doan)), r = p * doan - i;
        var a = bang[q.qua[i]], b = bang[q.qua[i + 1]], x = a.x + (b.x - a.x) * em(r), y = a.y + (b.y - a.y) * em(r);
        var wq = q.chu ? rongChu(q.chu, 22, 700) + 24 : 68;
        hop(x - wq / 2, y - 92, wq, 44, { nen: q.mau || M.daQuang, vien: M.muc, day: 2, bo: 8 });
        chu(q.chu || '✉', x, y - 61, { co: 22, dam: 700, canh: 'center' });
      });
      if (o.ghi) o.ghi.forEach(function (gh) { var a = tien(t, c, gh.buoc || 0, 0.5); if (a > 0) chu(gh.chu, gh.x, gh.y, { co: gh.co || 28, dam: gh.dam || 600, mau: gh.mau || M.do, canh: gh.canh || 'center', alpha: a, rong: gh.rong }); });
    } };
  };

  /* khối mã: dong = [{c: 'mã', buoc?, danh?: buoc tô dạ quang, gach?: buoc gạch đỏ, ghi?: chú thích bên phải}] */
  VE.ma = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      tieuDeCanh(o.tieu, t);
      var x = 110, y = o.tieu ? 130 : 90, w = o.rong || 1060, co = o.co || 26;
      o.dong.forEach(function (d) { while (co > 16 && rongChu(d.c, co, 400, true) + 56 + (d.ghi ? rongChu(d.ghi, 22, 700) + 20 : 0) > w) co -= 1; });
      var cao = Math.round(co * 1.55);
      var h = o.dong.length * cao + 44;
      hop(x, y, w, h, { nen: M.maNen, bo: 16 });
      o.dong.forEach(function (d, i) {
        var a = tien(t, c, d.buoc || 0, 0.4); if (a <= 0) return;
        var yy = y + 34 + i * cao;
        if (d.danh != null) { var p = tien(t, c, d.danh, 0.5); if (p > 0) { g.globalAlpha = 0.28; g.fillStyle = M.daQuang; g.fillRect(x + 8, yy - co - 2, (w - 16) * p, cao); g.globalAlpha = 1; } }
        var mau = /^\s*(\/\/|#|--)/.test(d.c) ? M.maPhu : M.maChu;
        var so = Math.round(d.c.length * kep((t - (c.moc[d.buoc || 0] || 0)) / Math.max(0.3, d.c.length / 40), 0, 1));
        chu(d.c.slice(0, so), x + 28, yy + 4, { co: co, mono: true, mau: d.mau || mau, alpha: a });
        if (d.gach != null && tien(t, c, d.gach, 0.4) > 0) { var dd = rongChu(d.c, co, 400, true); g.strokeStyle = M.do; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 24, yy - co * 0.3); g.lineTo(x + 28 + dd * tien(t, c, d.gach, 0.4), yy - co * 0.3); g.stroke(); }
        if (d.ghi && d.ghiBuoc != null && tien(t, c, d.ghiBuoc, 0.4) > 0) chu(d.ghi, x + w - 24, yy + 2, { co: 22, dam: 700, mau: d.ghiMau || M.daQuang, canh: 'right', alpha: tien(t, c, d.ghiBuoc, 0.4) });
      });
      if (o.duoi) o.duoi.forEach(function (gh) { var a = tien(t, c, gh.buoc, 0.5); if (a > 0) chu(gh.chu, x, y + h + 50, { co: 30, dam: 700, mau: gh.mau || M.do, alpha: a, rong: w }); });
    } };
  };

  /* danh sách: muc = ['…'] xuất hiện lần lượt từ câu `tu` (mặc định 1) */
  VE.ds = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      tieuDeCanh(o.tieu, t);
      var y = o.tieu ? 170 : 120, tu = o.tu == null ? 1 : o.tu, co = o.co || 32;
      o.muc.forEach(function (m, i) {
        var a = tien(t, c, (o.buoc ? o.buoc[i] : tu + i), 0.5); if (a <= 0) return;
        tron(132, y - co * 0.35, 22, o.mau || M.tim, a);
        chu(String(i + 1), 132, y - co * 0.35 + 9, { co: 24, dam: 800, mau: '#fff', canh: 'center', alpha: a });
        y += chu(m, 172, y, { co: co, dam: 500, rong: 1000, alpha: a }) + 18;
      });
    } };
  };

  /* hai cột so sánh: trai/phai = { tieu, dong: ['…'], dung: true|false, buoc } */
  VE.haiCot = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      tieuDeCanh(o.tieu, t);
      [o.trai, o.phai].forEach(function (b, i) {
        var a = tien(t, c, b.buoc == null ? i * 2 : b.buoc, 0.5); if (a <= 0) return;   // cột trái hiện cùng câu mở, cột phải ở câu thứ ba: cảnh không trống
        var x = 110 + i * 540, y = o.tieu ? 140 : 100, w = 510, h = o.cao || 330;
        hop(x, y, w, h, { nen: b.dung ? M.xanhNen : M.doNen, vien: b.dung ? M.xanh : M.do, alpha: a });
        dauTich(x + 44, y + 46, b.dung, 44);
        chu(b.tieu, x + 80, y + 56, { co: 30, dam: 800, mau: b.dung ? M.xanh : M.do, alpha: a, rong: w - 100 });
        var yy = y + 120;
        b.dong.forEach(function (d) { yy += chu(d, x + 30, yy, { co: b.co || 28, mono: b.mono, rong: w - 60, alpha: a, dam: b.mono ? 400 : 500 }) + 12; });
      });
    } };
  };

  /* dòng lệnh: dong = [{lenh, ra?, buoc}] */
  VE.lenh = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      tieuDeCanh(o.tieu, t);
      var x = 110, y = o.tieu ? 130 : 90, w = 1060, h = o.cao || 420, co = 26, cao = 38;
      hop(x, y, w, h, { nen: '#0b0913', bo: 14 });
      [M.do, M.daQuang, '#55d6a0'].forEach(function (m, i) { tron(x + 26 + i * 26, y + 22, 8, m); });
      var yy = y + 74;
      o.dong.forEach(function (d) {
        var bd = c.moc[d.buoc] == null ? c.dai : c.moc[d.buoc]; if (t < bd) return;
        var so = Math.round(d.lenh.length * kep((t - bd) / Math.max(0.4, d.lenh.length / 22), 0, 1));
        chu('$', x + 26, yy, { co: co, mono: true, mau: '#55d6a0' });
        chu(d.lenh.slice(0, so), x + 56, yy, { co: co, mono: true, mau: M.maChu });
        yy += cao;
        if (d.ra && so === d.lenh.length && t - bd > d.lenh.length / 22 + 0.3) d.ra.split('\n').forEach(function (r) { chu(r, x + 56, yy, { co: co - 2, mono: true, mau: d.mau || M.maPhu }); yy += cao - 2; });
      });
    } };
  };

  /* luật: câu trích nguyên văn, nguồn */
  VE.luat = function (o) {
    return { loi: o.loi, ve: function (t, c) {
      var a = em(t / 0.6);
      chu('“', 120, 250, { co: 160, dam: 800, mau: M.timNen });
      var coL = o.co || 52, dongL = bocCan(o.chu, 960, coL, 800), cao = chu(o.chu, 200, 240, { co: coL, dam: 800, rong: 960, can: true, alpha: a, cao: Math.round(coL * 1.25) });
      daQuang(200, 240 + cao - Math.round(coL * 1.25) + 8, rongChu(dongL[dongL.length - 1], coL, 800), 14, em((t - 0.8) / 0.8));
      if (o.nguon) chu(o.nguon, 200, 290 + cao, { co: 28, dam: 600, mau: M.tim, alpha: em((t - 1.2) / 0.6) });
    } };
  };

  /* ---------- bộ máy: tính mốc giờ, vẽ từng khung ---------- */
  var CANH = [], DAI = 0, LOI = [];
  function thoiGianDoc(cau) { return Math.max(2.8, cau.length / 15 + 1.0); }

  VE.chuanBi = function (kb) {
    g = document.getElementById('c').getContext('2d');
    CANH = []; LOI = []; DAI = 0;
    kb.canh.forEach(function (c, i) {
      var loi = c.loi || [], moc = [], t = 0.6;
      loi.forEach(function (cau) {
        if (boc(cau, W - 120, 40, 600).length > 2) throw new Error('Phụ đề quá 2 dòng (cảnh ' + (i + 1) + '): ' + cau);
        moc.push(t); t += thoiGianDoc(cau);
      });
      var dai = Math.max(c.dai || 0, t + 0.6);
      c.moc = moc; c.dai = dai; c.bd = DAI;
      loi.forEach(function (cau, k) { LOI.push({ t: +(DAI + moc[k]).toFixed(2), d: +((k + 1 < moc.length ? moc[k + 1] : dai - 0.3) - moc[k]).toFixed(2), chu: cau }); });
      DAI += dai; CANH.push(c);
    });
    return { dai: +DAI.toFixed(2), soKhung: Math.ceil(DAI * FPS), loi: LOI };
  };

  VE.veKhung = function (i, khongPhuDe) {
    var tt = i / FPS, c = CANH[CANH.length - 1];
    for (var k = 0; k < CANH.length; k++) if (tt < CANH[k].bd + CANH[k].dai) { c = CANH[k]; break; }
    var t = tt - c.bd, kb = window.KB;
    g.save(); nen(kb, c.phuDau !== false); c.ve(t, c); g.restore();
    /* mờ dần khi chuyển cảnh */
    var mo = Math.min(t / 0.35, (c.dai - t) / 0.35);
    if (mo < 1) { g.globalAlpha = 1 - kep(mo, 0, 1); g.fillStyle = M.giay; g.fillRect(0, 0, W, DAY_PD); g.globalAlpha = 1; }
    var cau = null;
    if (!khongPhuDe) LOI.forEach(function (l) { if (tt >= l.t && tt < l.t + l.d) cau = l.chu; });
    phuDe(cau);
    return document.getElementById('c').toDataURL('image/jpeg', 0.9).split(',')[1];
  };
  VE.veLo = function (a, b) { var ra = []; for (var i = a; i < b; i++) ra.push(VE.veKhung(i)); return ra; };

  window.VE = VE;
})();
