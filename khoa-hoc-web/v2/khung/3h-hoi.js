
/* ===== hỏi Claude: trang hỏi đáp + các nút nhờ nhận xét trong bài ===== */
var SAMPLE = null, SAMPLE_TT = 'cho', NUT_CLAUDE = [];
var AN_HOI = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
function sanSample() {
  var cl = window.claude;
  if (!cl || typeof cl.use !== 'function') { datSample(null); return; }
  Promise.resolve().then(function () { return cl.use('sample'); }).then(function (fn) { datSample(typeof fn === 'function' ? fn : null); }, function () { datSample(null); });
}
function datSample(fn) {
  SAMPLE = fn; SAMPLE_TT = fn ? 'co' : 'khong';
  NUT_CLAUDE = NUT_CLAUDE.filter(function (b) { return b.isConnected; });
  NUT_CLAUDE.forEach(function (b) { b.hidden = !fn; });
  capNhatHoi();
}
function luatGiaSu() {
  var dsNgay = DC.ngay.map(function (x) { return 'Ngày ' + x.n + ': ' + x.ten; }).join('\n');
  var n = NGAY_MO || ngayKeTiep() || SO_NGAY;
  return [
    'Bạn là gia sư lập trình web kiên nhẫn, dạy một người mới hoàn toàn chưa biết gì, theo khoá "Học web từ số 0" 90 ngày (mỗi ngày khoảng 1 giờ).',
    'Các ngày của khoá:', dsNgay, '',
    'Người học hiện đang ở Ngày ' + n + ' (' + (NGAY[n] ? NGAY[n].ten : '') + '), đã học xong ' + soXong() + ' ngày. Đừng dùng kiến thức của các ngày sau mà chưa giải thích.',
    'Người học điều khiển một dự án thật: web tiếp nhận ý kiến, phản ánh, tố giác tội phạm của người dân cho công an cấp cơ sở. Giao diện React + TypeScript + Vite + Tailwind (thư mục src/); máy chủ Node.js + Express + MySQL (thư mục server/), tách máy chủ công khai và máy chủ cán bộ. Tài sản cần bảo vệ nhất là danh tính người tố giác.',
    'Luật của dự án: hỏng thì đóng (thiếu khoá thì máy chủ từ chối chạy); luôn kiểm ở máy chủ; IP chỉ lấy từ req.ip; không đặt bí mật vào biến VITE_*; danh sách cho phép thay vì danh sách cấm; mọi giới hạn đếm phải atomic; một lỗi một commit; phiên FIX và phiên RETEST là hai phiên Claude khác nhau; chi tiết lỗ hổng đang mở chỉ nằm trong buglogs/ trên máy.', '',
    'Cách trả lời:',
    '- Tiếng Việt, câu ngắn, thân thiện. Gặp thuật ngữ thì giải thích ngay lần đầu dùng.',
    '- Mở đầu bằng một ví dụ đời thường, rồi mới tới cách nói kỹ thuật. Khi có ích, thêm một đoạn mã thật ngắn.',
    '- Khi hợp, chỉ ra ngày nên xem lại, ví dụ "xem lại Ngày 12".',
    '- Mặc định dưới 200 chữ; chỉ dài hơn khi người học xin giải thích kỹ.',
    '- Định dạng: đoạn văn ngắn, gạch đầu dòng "- ", **chữ đậm**, `mã ngắn`, khối mã ```. Không dùng bảng, không dùng tiêu đề.',
    '- Bạn không xem được mã nguồn của dự án: đừng bịa tên tệp hay chi tiết mã. Nếu câu hỏi cần đọc mã thật, khuyên người học mở một phiên Claude Code trong dự án.',
    '- Nếu người học dán khoá, mật khẩu, nội dung .env hay dữ liệu người dân: không nhắc lại giá trị đó, khuyên họ xoá khỏi nơi đã dán và thay khoá mới nếu là khoá thật.',
    '- Về bảo mật: giải thích nguyên lý và cách phòng; không viết hướng dẫn tấn công từng bước nhắm vào một hệ thống có thật.'
  ].join('\n');
}

/* câu trả lời luôn dựng bằng DOM + textContent: chữ của Claude không bao giờ thành mã chạy */
function noiDong(cha, s) {
  s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).forEach(function (x) {
    if (!x) return;
    if (x.length > 4 && x.slice(0, 2) === '**' && x.slice(-2) === '**') cha.appendChild(tao('strong', { text: x.slice(2, -2) }));
    else if (x.length > 2 && x[0] === '`' && x[x.length - 1] === '`') cha.appendChild(tao('code', { text: x.slice(1, -1) }));
    else cha.appendChild(document.createTextNode(x));
  });
}
function veTraLoi(el, text) {
  xoaCon(el);
  var dong = String(text || '').replace(/\r/g, '').split('\n'), i = 0, p = null, list = null;
  while (i < dong.length) {
    var d = dong[i];
    if (/^\s*```/.test(d)) {
      var ma = []; i++;
      while (i < dong.length && !/^\s*```/.test(dong[i])) { ma.push(dong[i]); i++; }
      i++;
      el.appendChild(tao('pre', null, [tao('code', { text: ma.join('\n') })]));
      p = null; list = null; continue;
    }
    var ul = d.match(/^\s*[-*•]\s+(.*)$/), ol = d.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      var loai = ul ? 'ul' : 'ol';
      if (!list || list.tagName.toLowerCase() !== loai) { list = tao(loai); el.appendChild(list); }
      var li = tao('li'); noiDong(li, (ul || ol)[1]); list.appendChild(li);
      p = null; i++; continue;
    }
    if (!d.trim()) { p = null; list = null; i++; continue; }
    var h = d.match(/^#{1,6}\s+(.*)$/);
    if (h) { var t = tao('p', { 'class': 'tieu' }); noiDong(t, h[1]); el.appendChild(t); p = null; list = null; i++; continue; }
    if (!p) { p = tao('p'); el.appendChild(p); } else p.appendChild(tao('br'));
    noiDong(p, d); list = null; i++;
  }
}
function loiChuClaude(code) {
  switch (code) {
    case 'rate_limited': return 'Bạn hỏi hơi dồn, đợi một lát rồi gửi lại nhé.';
    case 'session_expired': return 'Phiên đăng nhập Claude đã hết hạn. Tải lại trang rồi hỏi lại.';
    case 'refused': return 'Claude không trả lời câu này. Thử hỏi theo cách khác.';
    case 'empty_completion': return 'Claude chưa đưa ra câu trả lời. Thử hỏi lại.';
    case 'prompt_too_large': return 'Nội dung gửi đi quá dài. Rút ngắn rồi thử lại.';
    default: return 'Có lỗi khi gọi Claude. Thử lại sau ít phút.';
  }
}

/* nút nhỏ "Nhờ Claude …" trong bài: gửi một yêu cầu một lượt, hiện nhận xét ngay dưới */
function deBaiClaude(x) {
  var ngay = NGAY[x.n] ? 'Ngày ' + x.n + ' (' + NGAY[x.n].ten + ')' : '';
  var nd = String(x.noi_dung || x.ma || '').slice(0, 6000);
  if (x.viec === 'ghi-chu') return 'Người học vừa viết ghi chú cuối ' + ngay + '. Nhận xét trong 120 chữ: một câu khen chỗ hiểu đúng, sửa nhẹ nhàng chỗ hiểu sai hoặc thiếu (nếu có), rồi một câu hỏi gợi mở để họ nghĩ thêm. Nếu ghi chú trống hoặc quá ngắn, gợi ý 2 câu họ có thể tự viết.\n\nGhi chú:\n"""\n' + nd + '\n"""';
  if (x.viec === 'tu-luan') return 'Người học trả lời một câu tự luận của ' + ngay + '.\nĐề: ' + x.de + (x.goi_y ? '\nÝ chính cần có (chỉ để bạn đối chiếu, đừng chép ra): ' + x.goi_y : '') + '\n\nNhận xét trong 150 chữ: chỗ đúng, chỗ thiếu hoặc sai (giải thích vì sao), rồi một gợi ý để câu trả lời tốt hơn. Đừng viết lại cả câu trả lời mẫu.\n\nCâu trả lời:\n"""\n' + nd + '\n"""';
  if (x.viec === 'xem-ma') return 'Người học đang làm bài thực hành của ' + ngay + ' (loại: ' + x.loai + ').\nĐề:\n' + x.de + '\n\nKết quả máy chấm gần nhất:\n' + (x.ket_qua || '(chưa chấm)') + '\n\nMã của họ:\n```\n' + nd + '\n```\n\nGiúp họ tự sửa: chỉ ra dòng hoặc chỗ sai, giải thích vì sao bằng lời dễ hiểu, gợi ý hướng sửa. KHÔNG đưa lời giải hoàn chỉnh. Nếu mã đã đúng, khen và gợi ý một cách viết gọn hơn. Tối đa 170 chữ.';
  return nd;
}
function nutNhoClaude(nhan, layDuLieu, nx) {
  var b = tao('button', { 'class': 'nut phu nho', text: nhan, attrs: { type: 'button', hidden: SAMPLE_TT !== 'co' } });
  NUT_CLAUDE.push(b);
  var ctrl = null;
  b.addEventListener('click', function () {
    if (!SAMPLE) return;
    if (ctrl) { ctrl.abort(); return; }
    var x = layDuLieu();
    if (!String(x.noi_dung || x.ma || '').trim()) { nx.hidden = false; xoaCon(nx).appendChild(tao('p', { text: 'Bạn viết vài dòng trước đã, rồi bấm lại nhé.' })); return; }
    ctrl = new AbortController();
    b.textContent = 'Dừng';
    nx.hidden = false; xoaCon(nx).appendChild(tao('p', { 'class': 'cho', text: 'Claude đang đọc…', style: 'color:var(--muc-2);font-style:italic' }));
    var cuoi = '', raf = 0;
    SAMPLE([{ role: 'user', content: luatGiaSu() }, { role: 'assistant', content: 'Mình hiểu rồi.' }, { role: 'user', content: deBaiClaude(x) }], {
      onText: function (y) { cuoi = (y && y.text) || ''; if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (cuoi) veTraLoi(nx, cuoi); }); },
      signal: ctrl.signal, cache: false, modelTier: 'default'
    }).then(function (kq) {
      if (raf) cancelAnimationFrame(raf);
      cuoi = (kq && kq.text) || cuoi;
      if (cuoi) veTraLoi(nx, cuoi); else xoaCon(nx).appendChild(tao('p', { text: loiChuClaude('empty_completion') }));
    }, function (e) {
      if (raf) cancelAnimationFrame(raf);
      var code = (e && e.code) || 'upstream_error';
      if (code === 'cancelled') { if (cuoi) veTraLoi(nx, cuoi); else nx.hidden = true; }
      else if (AN_HOI.indexOf(code) >= 0) { datSample(null); nx.hidden = true; }
      else xoaCon(nx).appendChild(tao('p', { text: loiChuClaude(code) }));
    }).then(function () { ctrl = null; b.textContent = nhan; });
  });
  return b;
}

/* trang hỏi đáp */
var HOI = { lich: [], dang: false, ctrl: null, daDung: false };
var GOI_Y_HOI = ['Vì sao không được đặt khoá bí mật vào biến VITE_?', 'Máy khách và máy chủ khác nhau thế nào?', 'Commit trong Git là gì, ví dụ đời thường?', 'Vì sao kiểm ở trình duyệt rồi vẫn phải kiểm ở máy chủ?', 'Băm và mã hoá khác nhau chỗ nào?', 'Mình nên làm gì khi bị kẹt quá 20 phút?'];
function hoiVe(chu) {
  location.hash = '#hoi';
  setTimeout(function () { var o = $('#hoi-o'); o.value = chu; o.focus(); o.setSelectionRange(o.value.length, o.value.length); }, 60);
}
function capNhatHoi() {
  var tt = $('#hoi-tt'), gui = $('#hoi-gui');
  if (!tt) return;
  if (SAMPLE_TT === 'co') { if (!HOI.dang) gui.disabled = false; if (/Đang kết nối/.test(tt.textContent)) tt.textContent = 'Ctrl + Enter (⌘ + Enter trên Mac) để gửi nhanh.'; }
  else if (SAMPLE_TT === 'khong') {
    gui.disabled = true;
    $('#hoi-khung').hidden = true;
    $('#goi-y').hidden = true; $('#goi-y-tieu').hidden = true;
    if (!$('#hoi-khong')) $('#v-hoi .hoi-luoi > div').appendChild(tao('p', { id: 'hoi-khong', 'class': 'doan-mo', text: 'Ô hỏi Claude chỉ chạy khi trang được mở trong Claude và được phép gọi Claude. Bạn vẫn có thể hỏi trong một cuộc trò chuyện bình thường; nhớ đừng dán khoá hay dữ liệu người dân.' }));
  }
}
function batDauHoi() {
  var log = $('#hoi-log'), trong = $('#hoi-trong'), form = $('#hoi-form'), oHoi = $('#hoi-o');
  var ky = $('#hoi-ky'), gui = $('#hoi-gui'), dungNut = $('#hoi-dung'), moi = $('#hoi-moi'), tt = $('#hoi-tt');
  var goiY = $('#goi-y');
  GOI_Y_HOI.forEach(function (c) { goiY.appendChild(tao('button', { text: c, attrs: { type: 'button' }, on: { click: function () { hoi(c); } } })); });
  moi.hidden = true;
  function cuon() { log.scrollTop = log.scrollHeight; }
  function themTin(loai, chu) { var d = tao('div', { 'class': 'tin ' + loai, text: chu || null }); log.appendChild(d); trong.hidden = true; cuon(); return d; }
  function datNut(dang) { gui.disabled = dang || !SAMPLE; dungNut.hidden = !dang; moi.hidden = dang || !HOI.lich.length; $$('button', goiY).forEach(function (b) { b.disabled = dang; }); }
  function hoi(cauHoi) {
    if (!SAMPLE || HOI.dang) return;
    var q = String(cauHoi || '').trim();
    if (!q) { tt.textContent = 'Gõ câu hỏi trước đã.'; oHoi.focus(); return; }
    HOI.dang = true;
    var bongBan = themTin('ban', q), bong = themTin('claude', '');
    bong.appendChild(tao('span', { 'class': 'cho', text: 'Claude đang nghĩ…' }));
    oHoi.value = '';
    HOI.ctrl = new AbortController();
    datNut(true); tt.textContent = 'Claude đang trả lời…';
    var ds = [{ role: 'user', content: luatGiaSu() }, { role: 'assistant', content: 'Mình hiểu rồi. Mời bạn hỏi.' }].concat(HOI.lich.slice(-12)).concat([{ role: 'user', content: q }]);
    var cuoi = '', raf = 0;
    SAMPLE(ds, {
      onText: function (x) { cuoi = (x && x.text) || ''; if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (cuoi) { veTraLoi(bong, cuoi); cuon(); } }); },
      signal: HOI.ctrl.signal, cache: false, modelTier: ky.checked ? 'default' : 'quick'
    }).then(function (kq) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      cuoi = (kq && kq.text) || cuoi;
      if (!cuoi) throw { code: 'empty_completion' };
      veTraLoi(bong, cuoi);
      if (kq && kq.truncated) bong.appendChild(tao('div', { 'class': 'tin-ghi', text: 'Câu trả lời bị cắt vì quá dài. Gõ “nói tiếp” để xem phần sau.' }));
      HOI.lich.push({ role: 'user', content: q }, { role: 'assistant', content: cuoi });
      tt.textContent = '';
    }).catch(function (e) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      var code = (e && e.code) || 'upstream_error';
      if (code === 'cancelled') {
        if (cuoi) { veTraLoi(bong, cuoi); bong.appendChild(tao('div', { 'class': 'tin-ghi', text: 'Đã dừng.' })); HOI.lich.push({ role: 'user', content: q }, { role: 'assistant', content: cuoi }); }
        else { bong.remove(); bongBan.remove(); if (!oHoi.value) oHoi.value = q; }
        tt.textContent = '';
      } else if (AN_HOI.indexOf(code) >= 0) { bong.remove(); bongBan.remove(); datSample(null); }
      else { bong.remove(); bongBan.remove(); if (!oHoi.value) oHoi.value = q; tt.textContent = loiChuClaude(code); }
      if (!log.querySelector('.tin')) trong.hidden = false;
    }).then(function () { HOI.dang = false; HOI.ctrl = null; datNut(false); });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); hoi(oHoi.value); });
  oHoi.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); hoi(oHoi.value); } });
  dungNut.addEventListener('click', function () { if (HOI.ctrl) HOI.ctrl.abort(); });
  moi.addEventListener('click', function () { HOI.lich = []; $$('.tin', log).forEach(function (t) { t.remove(); }); trong.hidden = false; moi.hidden = true; tt.textContent = 'Đã xoá cuộc trò chuyện. Hỏi câu mới nhé.'; });
  capNhatHoi();
}
