'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 88t: đọc tệp biến của giao diện như dữ liệu ---------- */
const CO_SAN_88T = ma`
  // Có sẵn: allow-list địa chỉ máy chủ, chép từ deploy/dung-giao-dien.sh
  const LA_GOC_HTTPS = /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:[0-9]{1,5})?$/;
`;

const GIAI_88T = ma`
  function docBienGiaoDien(noiDung) {
    const bien = {};
    for (let dong of String(noiDung).split('\n')) {
      if (dong.endsWith('\r')) dong = dong.slice(0, -1);
      const m = /^(VITE_[A-Z0-9_]+)=(.*)$/.exec(dong);
      if (!m) continue;                       // chú thích, khoá bí mật, dòng lạ: bỏ
      let gia = m[2];
      const nhay = /^"(.*)"$/.exec(gia) || /^'(.*)'$/.exec(gia);
      if (nhay) gia = nhay[1];
      if (gia === '') continue;               // dòng trống không ghi đè
      bien[m[1]] = gia;
    }
    const api = bien.VITE_API_URL || '';
    if (!LA_GOC_HTTPS.test(api)) return { loi: 'VITE_API_URL sai dạng: "' + api + '"' };
    let mayChu = api;
    const canBo = bien.VITE_ADMIN_API_URL;
    if (canBo !== undefined) {
      if (!LA_GOC_HTTPS.test(canBo)) return { loi: 'VITE_ADMIN_API_URL sai dạng: "' + canBo + '"' };
      if (canBo !== api) mayChu = api + ' ' + canBo;
    }
    return { bien, mayChu };
  }
`;

const API = 'https://api.example.com';
const CB = 'https://canbo-api.example.com';
const TS = '1x00000000000000000000AA';

/* ---------- 88t2: so hai tệp cấu hình của hai máy chủ ---------- */
const MAU_ENV = {
  HOST: '127.0.0.1',
  DB_HOST: 'kho.example.com',
  DB_USER: 'hop_thu_ung_dung',
  DB_PASSWORD: 'MatKhauMauChiDeThuBai88',
  JWT_SECRET: 'chuoi-mau-chi-de-thu-bai-88-khong-dung-that',
  ENCRYPTION_KEY: '0123456789abcdef'.repeat(4),
  HASH_PEPPER: 'tieu-mau-bai-88-O0-l1',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA'
};
function doi(thay) {
  const o = { ...MAU_ENV, ...thay };
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
  return o;
}

const CO_SAN_88T2 = ma`
  // Có sẵn: kiểm không dòng nào để lộ một đoạn 8 ký tự của khoá hay mật khẩu
  function khongLo(congKhai, canBo) {
    const doan = [];
    for (const b of [congKhai, canBo]) {
      for (const k of ['JWT_SECRET', 'ENCRYPTION_KEY', 'HASH_PEPPER', 'TURNSTILE_SECRET_KEY', 'DB_PASSWORD']) {
        const v = b[k];
        if (typeof v === 'string') for (let i = 0; i + 8 <= v.length; i += 1) doan.push(v.slice(i, i + 8));
      }
    }
    return soHaiTep(congKhai, canBo).every((dong) => doan.every((d) => !dong.includes(d)));
  }
`;

const GIAI_88T2 = ma`
  const CHUNG = ['JWT_SECRET', 'ENCRYPTION_KEY', 'HASH_PEPPER', 'TURNSTILE_SECRET_KEY', 'DB_HOST', 'DB_USER', 'DB_PASSWORD'];

  function coGiaTri(v) { return typeof v === 'string' && v !== ''; }

  function laNoiBo(h) {
    const s = String(h ?? '').trim().toLowerCase();
    return s === 'localhost' || s === '::1' || /^127(\.\d{1,3}){3}$/.test(s);
  }

  // Thứ tự (đếm từ 1) của ký tự đầu tiên khác nhau: đủ để sửa, không lộ khoá
  function viTriKhac(a, b) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
    return i + 1;
  }

  function soHaiTep(congKhai, canBo) {
    const loi = [];
    for (const [tep, b] of [['cong-khai.env', congKhai], ['can-bo.env', canBo]]) {
      if (!laNoiBo(b.HOST)) loi.push(tep + ': HOST phải là 127.0.0.1.');
      if (String(b.DB_USER ?? '').trim().toLowerCase() === 'root') loi.push(tep + ': DB_USER không được là root.');
      for (const ten of CHUNG) if (!coGiaTri(b[ten])) loi.push(tep + ': thiếu ' + ten + '.');
      if (coGiaTri(b.ENCRYPTION_KEY) && !/^[0-9a-f]{64}$/i.test(b.ENCRYPTION_KEY)) loi.push(tep + ': ENCRYPTION_KEY phải là 64 ký tự hex.');
      if (coGiaTri(b.JWT_SECRET) && b.JWT_SECRET.length < 32) loi.push(tep + ': JWT_SECRET phải dài ít nhất 32 ký tự.');
      if (coGiaTri(b.DB_PASSWORD) && !/^[A-Za-z0-9]+$/.test(b.DB_PASSWORD)) loi.push(tep + ': DB_PASSWORD chỉ nên gồm chữ và số.');
    }
    for (const ten of CHUNG) {
      const a = congKhai[ten], c = canBo[ten];
      if (coGiaTri(a) && coGiaTri(c) && a !== c) loi.push(ten + ' ở hai tệp khác nhau (từ ký tự thứ ' + viTriKhac(a, c) + ').');
    }
    return loi;
  }
`;

/* ---------- 88u: soi cấu hình Nginx ---------- */
const GIAI_88U = ma`
  const BAO_MAT = ['strict-transport-security', 'content-security-policy', 'x-frame-options', 'x-content-type-options'];

  function tachTu(vb) {
    const tu = [];
    let i = 0;
    while (i < vb.length) {
      const c = vb[i];
      if (/\s/.test(c)) { i += 1; continue; }
      if (c === '#') { while (i < vb.length && vb[i] !== '\n') i += 1; continue; }
      if (c === '{' || c === '}' || c === ';') { tu.push({ dau: c }); i += 1; continue; }
      if (c === '"' || c === "'") {
        let s = '';
        i += 1;
        while (i < vb.length && vb[i] !== c) {
          if (vb[i] === '\\' && i + 1 < vb.length) i += 1;
          s += vb[i];
          i += 1;
        }
        if (i >= vb.length) throw new Error('Thiếu nháy đóng.');
        i += 1;
        tu.push({ chu: s });
        continue;
      }
      let s = '';
      while (i < vb.length && !/[\s{};]/.test(vb[i])) { s += vb[i]; i += 1; }
      tu.push({ chu: s });
    }
    return tu;
  }

  function docCay(vb) {
    const tu = tachTu(vb);
    let i = 0;
    function khoi(trong) {
      const ds = [];
      let tham = [];
      while (i < tu.length) {
        const t = tu[i];
        i += 1;
        if (t.dau === ';') {
          if (tham.length) ds.push({ ten: tham[0], ts: tham.slice(1), con: null });
          tham = [];
        } else if (t.dau === '{') {
          if (!tham.length) throw new Error('Khối không tên.');
          const ten = tham[0], ts = tham.slice(1);
          tham = [];
          ds.push({ ten, ts, con: khoi(true) });
        } else if (t.dau === '}') {
          if (!trong || tham.length) throw new Error('Sai dấu }.');
          return ds;
        } else tham.push(t.chu);
      }
      if (trong || tham.length) throw new Error('Thiếu dấu.');
      return ds;
    }
    return khoi(false);
  }

  function moRong(ds, tepKem) {
    const ra = [];
    for (const d of ds) {
      if (d.ten === 'include' && !d.con && d.ts.length === 1 && Object.hasOwn(tepKem, d.ts[0])) {
        ra.push(...docCay(String(tepKem[d.ts[0]])));   // một tầng: include bên trong để nguyên
      } else if (d.con) {
        ra.push({ ten: d.ten, ts: d.ts, con: moRong(d.con, tepKem) });
      } else ra.push(d);
    }
    return ra;
  }

  function giay(s) {
    const m = /^(\d+)(ms|s|m)?$/.exec(String(s));
    if (!m) return NaN;
    const n = Number(m[1]);
    if (m[2] === 'ms') return n / 1000;
    if (m[2] === 'm') return n * 60;
    return n;
  }

  function thieuAlways(h, nhan, loi) {
    const ten = String(h.ts[0] ?? '');
    if (BAO_MAT.includes(ten.toLowerCase()) && h.ts[2] !== 'always') loi.push(nhan + ': ' + ten + ' thiếu always.');
  }

  function soiServer(ds, loi) {
    const sn = ds.find((d) => d.ten === 'server_name' && d.ts.length);
    const sv = sn ? sn.ts[0] : '(không tên)';
    if (!ds.some((d) => d.ten === 'server_tokens' && d.ts[0] === 'off')) loi.push(sv + ': thiếu server_tokens off.');
    const hdServer = ds.filter((d) => d.ten === 'add_header');
    for (const h of hdServer) thieuAlways(h, sv, loi);
    const psServer = ds.filter((d) => d.ten === 'proxy_set_header');
    for (const l of ds) {
      if (l.ten !== 'location' || !l.con) continue;
      const nhan = sv + ' location ' + l.ts.join(' ');
      const hd = l.con.filter((d) => d.ten === 'add_header');
      for (const h of hd) thieuAlways(h, nhan, loi);
      if (hd.length) {                       // có add_header riêng: không thừa kế của server
        const co = new Set(hd.map((h) => String(h.ts[0] ?? '').toLowerCase()));
        for (const h of hdServer) if (!co.has(String(h.ts[0] ?? '').toLowerCase())) loi.push(nhan + ': mất ' + h.ts[0] + ' của server.');
      }
      if (l.con.some((d) => d.ten === 'proxy_pass')) {
        const rieng = l.con.filter((d) => d.ten === 'proxy_set_header');
        const ps = rieng.length ? rieng : psServer;   // cùng luật thừa kế với add_header
        const xff = ps.filter((d) => String(d.ts[0] ?? '').toLowerCase() === 'x-forwarded-for');
        if (!xff.length || xff.some((d) => d.ts[1] !== '$remote_addr')) loi.push(nhan + ': X-Forwarded-For phải là $remote_addr.');
      }
    }
  }

  function duyet(ds, loi) {
    for (const k of ds) {
      if (!k.con) continue;
      if (k.ten === 'http') duyet(k.con, loi);
      else if (k.ten === 'upstream') {
        const coGiu = k.con.some((d) => d.ten === 'keepalive');
        const han = k.con.find((d) => d.ten === 'keepalive_timeout');
        if (coGiu && !(han && giay(han.ts[0]) < 5)) loi.push('upstream ' + k.ts[0] + ': keepalive_timeout phải dưới 5s.');
      } else if (k.ten === 'server') soiServer(k.con, loi);
    }
  }

  function soiNginx(vanBan, tepKem = {}) {
    let cay;
    try { cay = moRong(docCay(String(vanBan)), tepKem); } catch { return ['Không đọc được cấu hình.']; }
    const loi = [];
    duyet(cay, loi);
    return loi;
  }
`;

const NG_API = ma`
  upstream hop_thu_cong_khai {
      server 127.0.0.1:4000;
      keepalive 256;
      keepalive_timeout 4s;    # dưới 5 s
  }

  server {
      listen 80;
      server_name api.example.com;
      server_tokens off;
      client_max_body_size 32m;

      location / {
          proxy_pass http://hop_thu_cong_khai;
          proxy_http_version 1.1;
          proxy_set_header Connection "";
          proxy_set_header Host $host;
          proxy_set_header X-Forwarded-For $remote_addr;
          proxy_set_header X-Forwarded-Proto $scheme;
      }
  }
`;

const NG_WEB = ma`
  server {
      listen 80;
      server_name www.example.com;
      server_tokens off;
      root /var/www/hop-thu/hien-tai;
      include snippets/header.conf;

      location / {
          try_files $uri $uri/ /index.html;
      }
      location = /index.html {
          include snippets/header.conf;
          add_header Cache-Control "no-cache, no-store, must-revalidate" always;
      }
      location /assets/ {
          include snippets/header.conf;
          add_header Cache-Control "public, max-age=31536000, immutable";
          try_files $uri =404;
      }
  }
`;

const NG_HEADER = ma`
  # Tiêu đề bảo mật; "always" để trang lỗi cũng có
  add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
  add_header X-Frame-Options "DENY" always;
  add_header Content-Security-Policy "default-src 'self'; frame-ancestors 'none'; object-src 'none'" always;
`;
const KEM = { 'snippets/header.conf': NG_HEADER };

const NG_BAY = NG_WEB.replace(/(location \/assets\/ \{\n)\s*include snippets\/header\.conf;\n/, '$1');
if (NG_BAY === NG_WEB) throw new Error('88u: không bỏ được dòng include ở /assets/');

const NG_WS = ma`
  server {
      server_name canbo-api.example.com;
      server_tokens off;
      proxy_set_header Host $host;
      proxy_set_header X-Forwarded-For $remote_addr;

      location / {
          proxy_pass http://127.0.0.1:4001;
      }
      location /ws/ {
          proxy_pass http://127.0.0.1:4001;
          proxy_set_header Upgrade $http_upgrade;
      }
  }
`;

const NG_UP = ma`
  upstream a { server 127.0.0.1:4000; keepalive 16; }
  upstream b { server 127.0.0.1:4000; keepalive 16; keepalive_timeout 5s; }
  upstream c { server 127.0.0.1:4000; keepalive 16; keepalive_timeout 4500ms; }
  upstream d { server 127.0.0.1:4000; keepalive 16; keepalive_timeout 1m; }
  upstream e { server 127.0.0.1:4000; keepalive_timeout 60s; }
  upstream f { server 127.0.0.1:4000; keepalive 16; keepalive_timeout 4; }
`;

const NG_ALWAYS = ma`
  server {
      server_name x.example.com;
      server_tokens off;
      add_header X-Frame-Options DENY;
      add_header x-content-type-options nosniff;
      add_header Referrer-Policy "strict-origin-when-cross-origin";

      location /tai/ {
          add_header x-frame-options "DENY" always;
          add_header Content-Security-Policy "default-src 'none'";
      }
  }
`;

const NG_CHU_THICH = ma`
  # location /cu { proxy_pass http://cu.example.com; }
  server {
      server_name y.example.com;   # tên; có dấu chấm phẩy và { ngoặc
      server_tokens off;
      add_header Content-Security-Policy "default-src 'self'; script-src 'self' # không phải chú thích" always;
      location /api/ {
          proxy_pass http://127.0.0.1:4000;
          proxy_set_header X-Forwarded-For
              $remote_addr;
      }
  }
`;

const NG_TRONG_LOC = ma`
  server {
      server_name w.example.com;
      server_tokens off;
      add_header X-Frame-Options "DENY" always;
      location /a/ {
          include tieu-de.conf;
          add_header Cache-Control "no-store";
      }
  }
`;

const HONG = ['Không đọc được cấu hình.'];

module.exports = {
  n: 88,
  muc_tieu: [
    'Vẽ được bức tranh một máy: Nginx nhìn ra Internet, hai máy chủ Node chỉ nghe 127.0.0.1, kho dữ liệu ở mạng nội bộ; nói được mỗi lớp giữ việc gì',
    'Giải thích kịch bản dựng giao diện: đọc tệp biến như dữ liệu, allow-list địa chỉ, đổi bản bằng một nhát, hỏng là trả lại',
    'Đọc được cấu hình Nginx của dự án: giữ kết nối, giới hạn cỡ gói, ghi đè X-Forwarded-For, bẫy thừa kế add_header, certbot',
    'Biết ba khoá hỏng theo ba kiểu khác nhau, và vì sao chúng phải giống hệt ở hai máy chủ'
  ],
  hoc: [
    { k: 'p', t: 'Tám mươi bảy ngày qua, mã chạy trên máy bạn. Hôm nay đưa nó lên một máy thật cho người dân gọi tới: dựng giao diện, đặt Nginx đứng trước, xin ổ khoá HTTPS, đóng hết cổng thừa, cho hai máy chủ chạy dưới hai tài khoản riêng, rồi cất khoá. Nguồn đọc: `docs/HUONG-DAN-TRIEN-KHAI.md` (tài liệu kỹ thuật), `docs/SO-TAY-TRIEN-KHAI.md` (sổ tay từng bước cho người không lập trình), thư mục `deploy/` và tệp `render.yaml`.' },
    { k: 'luat', t: 'Sổ tay mở đầu bằng năm quy tắc. Quy tắc một: **không bao giờ** gửi cho ai, kể cả trợ lý AI, mật khẩu, ba khoá bí mật hay nội dung tệp `.env`; cần nhờ xem màn hình thì che chúng trước khi chụp. Quy tắc năm: trang cũ **vẫn phục vụ** người dân tới tận đêm chuyển, nên mọi chặng trước đó làm thong thả, từng chặng một, dừng giữa chừng được.' },

    { k: 'h', t: 'Bức tranh một máy' },
    { k: 'ma', ngon: 'text', t: ma`
      Internet ─► cổng 443 ─► Nginx ─┬─► 127.0.0.1:4000  máy chủ công khai (tài khoản hopthu-ck)
                                     ├─► 127.0.0.1:4001  máy chủ cán bộ    (tài khoản hopthu-cb)
                                     └─► /var/www/hop-thu/hien-tai  giao diện đã dựng
      hai máy chủ ─► kho MySQL qua mạng nội bộ của nhà cung cấp (không ra Internet)
    ` },
    { k: 'p', t: 'Chỉ Nginx nhìn ra Internet. Hai máy chủ Node nghe ở `127.0.0.1`, nghĩa là chỉ chương trình trên chính máy đó gọi được. Kho dữ liệu nằm trong mạng riêng. Cả bài hôm nay là giữ đúng bức tranh này: mỗi lớp một việc, và lớp sau vẫn đứng được khi lớp trước bị cấu hình sai.' },

    { k: 'h', t: 'Dựng giao diện: một nguồn cho cả gói JS lẫn CSP' },
    { k: 'p', t: '`npm run build` chạy `tsc` (kiểm kiểu) rồi `vite build`, ra thư mục `dist/` toàn tệp tĩnh mà Nginx chỉ việc phát. Mọi biến `VITE_*` được **chép thẳng vào gói JS** lúc dựng: ai mở DevTools cũng đọc được. Luật dự án: “Không đặt secret vào biến `VITE_*`.” ([[56]])' },
    { k: 'p', t: 'Kịch bản `deploy/dung-giao-dien.sh` dựng ngay trên máy chủ, chạy bằng root. Bước một đọc tệp biến của giao diện:' },
    { k: 'ma', ngon: 'sh', t: ma`
      # deploy/dung-giao-dien.sh, bước 1 (rút gọn)
      # Đọc như DỮ LIỆU, không "source": tệp cấu hình không được là nơi chạy lệnh.
      while IFS= read -r dong || [ -n "$dong" ]; do
        dong="\${dong%$'\r'}"                              # tệp soạn trên Windows
        [[ "$dong" =~ ^(VITE_[A-Z0-9_]+)=(.*)$ ]] || continue
        ten="\${BASH_REMATCH[1]}"; gia="\${BASH_REMATCH[2]}"
        if [[ "$gia" =~ ^\"(.*)\"$ || "$gia" =~ ^\'(.*)\'$ ]]; then gia="\${BASH_REMATCH[1]}"; fi
        [ -n "$gia" ] || continue                          # dòng trống KHÔNG ghi đè
        export "$ten=$gia"
      done < "$TEP_BIEN"
    ` },
    { k: 'ds', t: [
      '**Không `source`.** `source` là chạy tệp như một kịch bản: một dòng `$(...)` trong đó sẽ chạy bằng quyền root. Đọc từng dòng như chữ thì nó chỉ là chữ.',
      '**Chỉ nhận `VITE_*`.** Mọi dòng khác bị bỏ, kể cả khi có người lỡ dán khoá bí mật vào: thứ đó không bao giờ lọt vào gói JS công khai.',
      'Bỏ `\\r` cuối dòng (tệp soạn trên Windows) và **một** cặp nháy bao quanh.',
      '**Dòng trống không ghi đè.** Xuất chuỗi rỗng là bản dựng mất khoá Turnstile ghi sẵn trong `.env.production`, tức tắt lớp chống máy tự động ([[79]]) mà không ai hay.'
    ] },
    { k: 'p', t: 'Địa chỉ máy chủ API còn được chép vào tệp tiêu đề của Nginx (CSP, [[20]]), một tệp mà root nạp. Nên nó phải qua allow-list:' },
    { k: 'ma', ngon: 'sh', t: ma`
      # Đúng dạng https://ten-mien (chữ thường, có thể kèm cổng), không đường dẫn,
      # không dấu ; " ' $ hay khoảng trắng. Sai dạng thì DỪNG, không cố "làm sạch".
      la_goc_https() {
        [[ "$1" =~ ^https://…$ ]]     # biểu thức đầy đủ: LA_GOC_HTTPS trong bài 88t
      }
      VITE_API_URL="\${VITE_API_URL:-}"
      la_goc_https "$VITE_API_URL" \
        || dung "VITE_API_URL phải có dạng https://api.ten-mien.vn (chữ thường, không có / ở cuối). Đang là: '$VITE_API_URL'"
    ` },
    { k: 'p', t: 'Một địa chỉ mang dấu `;` mà lọt vào CSP là thêm được cả một chỉ thị mới vào chính sách bảo vệ trang. Sai dạng thì dừng, không gọt bớt rồi đi tiếp ([[62]]). Và vì gói JS lẫn CSP lấy địa chỉ từ **cùng một biến**, chúng không bao giờ lệch nhau. Chú thích đầu kịch bản kể lại cái giá của cách cũ, khi địa chỉ phải sửa tay ở ba nơi: lệch một ký tự là trình duyệt chặn sạch mọi lời gọi API, mà trang vẫn hiện bình thường.' },
    { k: 'p', t: 'Các bước sau theo cùng một nếp: hỏng bước nào là dừng, trang đang chạy không bị đụng tới.' },
    { k: 'ds', t: [
      'Kiểm gói JS **thật sự chứa** địa chỉ máy chủ (`grep -rqF`). Gõ sai tên biến thì Vite lặng lẽ lấy giá trị cũ trong `.env.production`: trang chạy, nhưng gọi nhầm máy chủ.',
      'Chép bản dựng sang một thư mục mới `ban-NGAYGIO`, rồi đổi liên kết `hien-tai` sang đó bằng **một nhát**: không có lúc nào Nginx trỏ vào chỗ trống.',
      '`nginx -t` báo lỗi thì trả lại tệp tiêu đề và liên kết cũ, xoá bản hỏng (để lại thì nó là thư mục mới nhất, người quay lại bằng tay dễ chọn nhầm).',
      'Giữ 5 bản gần nhất. Bản mới lỗi giao diện thì quay về bằng cách trỏ liên kết sang bản trước.'
    ] },
    { k: 'ma', ngon: 'sh', t: ma`
      BAN="$NOI_DAT/ban-$(date +%Y%m%d-%H%M%S)"
      cp -a dist "$BAN"
      # Đổi liên kết một nhát (mv -T thay nguyên tử)
      ln -sfn "$BAN" "$NOI_DAT/hien-tai.moi"
      mv -Tf "$NOI_DAT/hien-tai.moi" "$NOI_DAT/hien-tai"
      if ! nginx -t; then
        tra_lai
        dung "nginx -t báo lỗi — đã trả lại bản cũ, trang đang chạy không bị ảnh hưởng"
      fi
      systemctl reload nginx
    ` },
    { k: 'meo', t: '“Dựng ra chỗ mới, rồi đổi một liên kết” dùng được cho mọi thứ cần thay mà không được có lúc dở dang. Đừng chép đè lên thư mục đang phục vụ: giữa chừng, người dân tải về nửa bản cũ nửa bản mới.' },

    { k: 'h', t: 'Nginx đứng trước' },
    { k: 'p', t: 'Nginx nhận mọi kết nối từ Internet, giữ chứng chỉ HTTPS, phát tệp tĩnh và chuyển yêu cầu API vào hai cổng nội bộ. Mục B9 của tài liệu kỹ thuật, rút gọn:' },
    { k: 'ma', ngon: 'text', t: ma`
      upstream hop_thu_cong_khai {
          server 127.0.0.1:4000;
          keepalive 256;
          keepalive_timeout 4s;    # DƯỚI 5 s: máy chủ Node tự đóng kết nối rảnh sau 5 s
      }
      server {
          listen 80;
          server_name api.example.com;
          server_tokens off;
          client_max_body_size 32m;
          location / {
              proxy_pass http://hop_thu_cong_khai;
              proxy_http_version 1.1;
              proxy_set_header Connection "";
              proxy_set_header Host $host;
              proxy_set_header X-Forwarded-For $remote_addr;
              proxy_set_header X-Forwarded-Proto $scheme;
              proxy_read_timeout 120s;
          }
      }
    ` },
    { k: 'bang', dau: ['Dòng', 'Vì sao'], dong: [
      ['`upstream … keepalive`', 'giữ sẵn kết nối tới Node thay vì mở mới cho mỗi yêu cầu. Lần đo tải ([[87]]) thấy thiếu khối này là có lỗi 502 khi đông người'],
      ['`keepalive_timeout 4s`', 'Nginx phải bỏ kết nối rảnh **trước** khi Node tự đóng nó (5 giây). Ngược lại, Nginx có thể gửi vào đúng kết nối Node vừa đóng, và người dân nhận 502. Không ghi dòng này thì Nginx giữ tới 60 giây'],
      ['`proxy_http_version 1.1`, `Connection ""`', 'giữ kết nối chỉ chạy với HTTP/1.1; mặc định Nginx gửi kèm `Connection: close`, phải xoá đi'],
      ['`client_max_body_size 32m`', 'mặc định Nginx chỉ nhận 1 MB: ảnh và tài liệu gửi kèm ([[85]]) bị trả 413 trước khi tới máy chủ'],
      ['`server_tokens off`', 'không khoe số phiên bản Nginx trong tiêu đề và trang lỗi'],
      ['`X-Forwarded-For $remote_addr`', '**ghi đè** bằng IP thật của bên kết nối, không nối thêm vào giá trị trình duyệt tự gửi'],
      ['`X-Forwarded-Proto $scheme`', 'máy chủ biết yêu cầu gốc đi bằng HTTPS']
    ] },
    { k: 'p', t: 'Dòng `X-Forwarded-For` đáng dừng lại ([[60]]). Máy chủ đặt `trust proxy 1`: tin **một** chặng proxy, lấy địa chỉ ở **cuối** tiêu đề. Với `$proxy_add_x_forwarded_for`, Nginx nối IP thật vào sau giá trị kẻ gian tự gửi, nên `req.ip` hôm nay vẫn đúng. Nhưng giá trị giả vẫn đi vào ứng dụng và nằm chờ: ngày ai đó đổi `trust proxy` thành `true` (Express lấy địa chỉ **đầu** tiêu đề), hay một thư viện tự đọc tiêu đề, là bị lừa. Ghi đè bằng `$remote_addr` thì thứ giả không bao giờ tới nơi.' },
    { k: 'p', t: 'Nginx còn một giới hạn ít ai để ý: mặc định trên Ubuntu mỗi tiến trình chỉ giữ 768 kết nối, mà mỗi yêu cầu chuyển vào máy chủ tốn **hai** (một phía trình duyệt, một phía Node). Lúc máy chủ chậm, yêu cầu giữ kết nối lâu, Nginx cạn chỗ và trả lỗi cho người dân. Tài liệu nâng `worker_connections` lên 4096 sau khi nhật ký ghi lại đúng chuyện đó.' },

    { k: 'h', t: 'Bẫy thừa kế của add_header' },
    { k: 'p', t: 'Giao diện cũng do Nginx phát (`deploy/nginx/hop-thu-giao-dien.conf`), kèm các tiêu đề bảo mật đã học ở [[20]]: HSTS, CSP, chống nhúng iframe. Tệp tiêu đề `deploy/nginx/hop-thu-header.conf` ghi chú hai cái bẫy:' },
    { k: 'ds', t: [
      '**`always`.** Mặc định Nginx **bỏ** `add_header` ở trang lỗi (404, 500…). Trang lỗi cũng phải có CSP và chống nhúng như mọi trang khác.',
      '**Thừa kế.** Khối `location` nào có `add_header` riêng thì **không nhận** `add_header` nào của tầng `server`. Thêm một dòng `Cache-Control` vào một `location` là âm thầm mất cả HSTS lẫn CSP ở đó.'
    ] },
    { k: 'p', t: 'Nên mỗi `location` có tiêu đề riêng phải `include` lại tệp tiêu đề:' },
    { k: 'ma', ngon: 'text', t: ma`
      location = /index.html {
          include snippets/hop-thu-header.conf;
          add_header Cache-Control "no-cache, no-store, must-revalidate" always;
      }
      # Tên tệp chứa mã băm: đổi nội dung là đổi tên -> lưu đệm vĩnh viễn.
      # Cache-Control ở đây CỐ Ý không có "always": có thì trang 404 cũng mang
      # "lưu 1 năm" và trình duyệt nhớ "không có tệp" suốt một năm.
      location /assets/ {
          include snippets/hop-thu-header.conf;
          add_header Cache-Control "public, max-age=31536000, immutable";
          try_files $uri =404;
      }
    ` },
    { k: 'p', t: 'Thêm hai chi tiết. Thiếu tệp trong `/assets/` thì trả 404 thật, không trả `index.html` thay cho tệp JS (lỗi kiểu tệp sai rất khó đoán). Và `proxy_set_header` theo **đúng cùng** luật thừa kế: một `location` có riêng một dòng `proxy_set_header Upgrade …` là mất luôn dòng `X-Forwarded-For` của tầng trên. Dự án có test so từng ký tự tệp tiêu đề với hai bản cấu hình còn lại, và kiểm mọi `location` có `add_header` đều `include` lại. Bẫy đã biết thì biến thành test ([[86]]). Bài 88u viết một công cụ soi đúng các bẫy đó.' },

    { k: 'h', t: 'HTTPS bằng certbot' },
    { k: 'ma', ngon: 'sh', t: ma`
      nginx -t                  # phải ra "syntax is ok" và "test is successful"
      systemctl reload nginx
      certbot --nginx -d api.example.com -d canbo-api.example.com
      certbot renew --dry-run   # kiểm việc tự gia hạn
    ` },
    { k: 'ds', t: [
      'certbot xin chứng chỉ miễn phí của Let’s Encrypt ([[6]]), **tự sửa** tệp Nginx để thêm phần HTTPS, và tự gia hạn trước khi chứng chỉ hết hạn. Từ đó đừng chép đè tệp cấu hình nữa: mất phần certbot vừa thêm.',
      'Luôn `nginx -t` trước `reload`: tệp lỗi thì Nginx không nạp, cấu hình cũ vẫn chạy, mà bạn tưởng đã đổi.',
      'Chọn chuyển HTTP sang HTTPS. Tiêu đề HSTS dặn trình duyệt **luôn** dùng HTTPS cho tên miền này trong hai năm.'
    ] },
    { k: 'canh', t: 'HSTS kèm `includeSubDomains; preload` là lời hứa dài hạn cho **mọi** tên miền con, và `preload` là xin các trình duyệt ghi sẵn tên miền vào danh sách của chúng; muốn rút ra phải chờ rất lâu. Chỉ bật khi chắc mọi tên miền con đều có HTTPS.' },

    { k: 'h', t: 'Tường lửa và chốt HOST' },
    { k: 'p', t: 'Mục B4 làm **trước** khi chạy ứng dụng: chỉ mở ba cổng.' },
    { k: 'ma', ngon: 'sh', t: ma`
      ufw default deny incoming
      ufw default allow outgoing
      ufw allow OpenSSH          # cổng 22
      ufw allow 80/tcp
      ufw allow 443/tcp
      ufw enable
      ufw status                 # phải thấy đúng 22, 80, 443
    ` },
    { k: 'p', t: 'Cổng 4000, 4001 **tuyệt đối không mở**. Người ngoài gọi thẳng được ứng dụng là vượt qua Nginx, và vì `trust proxy 1` tin chặng ngay trước, họ tự đặt `X-Forwarded-For` để lách mọi lớp chặn theo IP. Security Group ở trang quản trị nhà cung cấp đặt giống hệt: hai lớp, do hai nơi giữ.' },
    { k: 'p', t: 'Lớp thứ ba nằm trong mã: biến `HOST`. Ghi `HOST=127.0.0.1` thì cổng ứng dụng không nhận kết nối từ ngoài máy, **kể cả khi tường lửa bị cấu hình sai**.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js (rút gọn)
      const DANG_IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
      const DANG_IPV6 = /^[0-9a-f:]+$/i;
      export function diaChiNghe() {
        const h = process.env.HOST ?? '';
        if (h === '') return undefined;      // nghe mọi địa chỉ (Render bắt buộc)
        if (h === 'localhost' || DANG_IPV4.test(h) || (h.includes(':') && DANG_IPV6.test(h))) return h;
        throw new Error(\`HOST="\${h}" không hợp lệ — ghi một địa chỉ IP (vd 127.0.0.1) hoặc để trống\`);
      }
      // cả ba tệp khởi động: app.listen(PORT, diaChiNghe(), ...)
    ` },
    { k: 'p', t: 'Allow-list (“Allow-list, không deny-list.”): một địa chỉ IP hoặc `localhost`; giá trị lạ thì ném lỗi, máy chủ không khởi động (“Fail-safe, không fail-open.”). Để trống là nghe mọi địa chỉ, vì Render tự đứng trước ứng dụng và bắt buộc thế. Khi bật chặn IP cán bộ (`ADMIN_ALLOWED_IPS`, [[84]]) mà `HOST` không phải địa chỉ nội bộ, máy chủ cán bộ in một dòng đỏ lúc khởi động. Chỉ cảnh báo, không từ chối: có cách bố trí hợp lệ đặt Nginx ở máy khác sau tường lửa, chặn cứng thì gãy các cách đó.' },
    { k: 'luat', t: 'Tài liệu ghi: danh sách IP cơ quan chỉ chặn được khi **đủ cả ba**: (1) `HOST=127.0.0.1` ở cả hai tệp cấu hình; (2) tường lửa và Security Group không mở 4000, 4001; (3) Nginx ghi đè `X-Forwarded-For` bằng `$remote_addr`. Mất một là thành hàng rào giấy, kể cả “tạm thời để thử”.' },

    { k: 'h', t: 'Hai máy chủ, hai tài khoản, systemd lo phần còn lại' },
    { k: 'p', t: 'Cùng một mã nguồn chạy thành hai tiến trình ([[56]]): `may-chu-cong-khai.js` cho người dân, **không nạp** mã quản trị; `may-chu-can-bo.js` cho cán bộ. Hai tiến trình dùng chung một kho dữ liệu: tin bà con gửi vào đâu, cán bộ đọc ra ngay ở đó. Mỗi tiến trình chạy dưới một tài khoản hệ thống riêng, không đăng nhập được:' },
    { k: 'ma', ngon: 'sh', t: ma`
      useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-ck   # công khai
      useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-cb   # cán bộ
    ` },
    { k: 'p', t: 'systemd là bộ phận của Ubuntu lo việc tự chạy khi bật máy và chạy lại khi ứng dụng chết (mục B8):' },
    { k: 'ma', ngon: 'text', t: ma`
      [Service]
      User=hopthu-ck
      Group=hopthu-ck
      WorkingDirectory=/opt/hop-thu/server
      EnvironmentFile=/etc/hop-thu/cong-khai.env
      Environment=NODE_ENV=production
      ExecStart=/usr/bin/node src/may-chu-cong-khai.js
      Restart=always
      RestartSec=5
      NoNewPrivileges=true
      PrivateTmp=true
      ProtectSystem=strict
      ProtectHome=true
    ` },
    { k: 'bang', dau: ['Dòng', 'Làm gì'], dong: [
      ['`User=`, `Group=`', 'chạy dưới tài khoản riêng, không phải root'],
      ['`EnvironmentFile=`', 'systemd đọc tệp khoá bằng quyền root **rồi mới** chuyển sang tài khoản kia. Tệp để `chmod 600`, chủ là root'],
      ['`Restart=always`, `RestartSec=5`', 'chết thì 5 giây sau chạy lại'],
      ['`NoNewPrivileges=true`', 'tiến trình và các tiến trình con không bao giờ leo lên quyền cao hơn'],
      ['`PrivateTmp=true`', 'thư mục tạm riêng, không thấy tệp tạm của chương trình khác'],
      ['`ProtectSystem=strict`, `ProtectHome=true`', 'cả hệ thống tệp chỉ đọc với tiến trình, thư mục nhà của người dùng bị ẩn']
    ] },
    { k: 'p', t: 'Đừng hiểu quá về `EnvironmentFile`: kẻ chiếm được tiến trình vẫn đọc được biến môi trường của **chính** tiến trình đó. Cái được là nó không đọc được tệp cấu hình của máy chủ kia, và không sửa được tệp nào để lần khởi động sau chạy theo ý nó. Tệp khoá nằm ở `/etc/hop-thu/`, **ngoài** thư mục mã nguồn: `git pull` không đụng tới, `git add -A` không vơ lên GitHub ([[14]]).' },
    { k: 'p', t: 'Kho dữ liệu cũng có tài khoản riêng cho ứng dụng:' },
    { k: 'ma', ngon: 'sql', t: ma`
      CREATE USER 'hop_thu_ung_dung'@'IP-MAY-CHU' IDENTIFIED BY '<mật khẩu dài, chỉ chữ và số>';
      GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON hop_thu_an_ninh_so.* TO 'hop_thu_ung_dung'@'IP-MAY-CHU';
    ` },
    { k: 'ds', t: [
      'Đọc, ghi dữ liệu và gọi thủ tục: đủ cho mọi việc của ứng dụng. **Không** đổi được cấu trúc bảng, trigger hay quyền.',
      'Vì sao không dùng root: trigger “nhật ký chỉ ghi thêm” ([[84]]) chặn sửa, xoá nhật ký cán bộ, mà root gỡ được chính trigger đó. Máy chủ bị chiếm mà đang dùng root là xoá được dấu vết.',
      'Ghi đúng địa chỉ máy chủ, không ghi `%` (mọi nơi).',
      'Tệp nâng cấp CSDL ([[73]]) vẫn chạy bằng root, do người làm bằng tay, không phải ứng dụng.',
      'Mật khẩu dài, ngẫu nhiên, **chỉ chữ và số**: dấu `\\`, dấu nháy, dấu `$` trong tệp `.env` dễ bị hiểu sai, và lỗi kiểu này rất khó lần ra.'
    ] },

    { k: 'h', t: 'Cùng mã, nền tảng khác: render.yaml' },
    { k: 'p', t: 'Trước khi về máy thật, dự án chạy trên Render. `render.yaml` khai hai dịch vụ từ cùng thư mục `server`, chỉ khác lệnh khởi động:' },
    { k: 'ma', ngon: 'text', t: ma`
      services:
        - type: web
          name: hop-thu-cong-khai
          rootDir: server
          startCommand: npm run start:cong-khai
          healthCheckPath: /api/health
          envVars:
            - key: ENCRYPTION_KEY
              sync: false            # 64 ký tự hex. ĐỔI = MẤT VĨNH VIỄN danh tính đã lưu
            - key: NODE_ENV
              value: production
        - type: web
          name: hop-thu-can-bo
          rootDir: server
          startCommand: npm run start:can-bo
          # … cùng ba khoá, GIỐNG HỆT dịch vụ trên
    ` },
    { k: 'ds', t: [
      '`sync: false`: Render **hỏi** giá trị lúc dựng, không lưu trong tệp. Tệp chỉ có tên biến, không có khoá, nên an toàn để đưa lên GitHub.',
      '`healthCheckPath`: nền tảng gọi `/api/health` ([[87]]) để biết tiến trình còn sống.',
      'Hai cảnh báo viết hoa trong tệp: ba khoá phải **giống hệt** ở hai dịch vụ; và không được khai `ADMIN_PORT`, vì Render tự cấp cổng qua biến `PORT` và bắt ứng dụng nghe đúng cổng đó.'
    ] },

    { k: 'h', t: 'Giữ khoá' },
    { k: 'p', t: 'Ba khoá `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER` phải giống hệt ở hai máy chủ. Khác nhau thì cán bộ đăng nhập bên này mà bên kia không công nhận; danh tính mã hoá bên này mà bên kia mở ra thấy chuỗi vô nghĩa. Mỗi khoá hỏng theo một kiểu riêng:' },
    { k: 'bang', dau: ['Khoá', 'Nếu mất', 'Nếu lộ'], dong: [
      ['`JWT_SECRET` ([[63]])', 'tạo khoá mới: mọi cán bộ phải đăng nhập lại, không mất dữ liệu', 'kẻ có khoá tự ký được phiên cán bộ: phải thay ngay'],
      ['`ENCRYPTION_KEY` ([[77]])', '**mất vĩnh viễn** mọi danh tính đã lưu, không ai giải mã lại được', 'có thêm một bản sao CSDL là mở được danh tính; thay khoá nghĩa là giải mã bằng khoá cũ rồi mã hoá lại toàn bộ, một việc phải lên kế hoạch'],
      ['`HASH_PEPPER` ([[76]])', 'dấu băm cũ không khớp nữa: chặn trùng và đếm giới hạn theo số điện thoại mất trí nhớ', 'số điện thoại chỉ có vài trăm triệu khả năng: có pepper là dò ngược được dấu băm']
    ] },
    { k: 'p', t: 'Sổ tay, chặng 0: chép ba khoá ra **giấy và hai USB**, cất tủ có khoá. `ENCRYPTION_KEY` sai **một ký tự** là mất toàn bộ danh tính, nên khi điền hai tệp cấu hình phải so từng ký tự với giấy. Chép từ giấy là chỗ hay nhầm nhất: chữ `O` với số `0`, chữ `l` với số `1`. Bài 88t2 viết công cụ so hai tệp, chỉ ra ký tự lệch đầu tiên mà **không in khoá ra màn hình**.' },
    { k: 'meo', t: 'Công cụ nào chạm khoá cũng phải tự hỏi: dòng mình in ra có lọt vào ảnh chụp màn hình, vào nhật ký `journalctl`, vào tin nhắn nhờ người xem giúp không? Báo “khác nhau từ ký tự thứ 17” là đủ để sửa, không cần in khoá ([[65]]).' },
    { k: 'p', t: 'Sao lưu đã học ở [[73]]: bản mã hoá mỗi đêm gửi sang nhà cung cấp **khác**, khoá mở bản sao nằm trên USB. Thêm một điều ở góc giữ khoá: bản sao chỉ đọc lại được danh tính nếu còn đúng ba khoá cũ, nên tài liệu dặn cất khoá mở bản sao **cùng chỗ** với ba khoá.' },

    { k: 'h', t: 'Đêm chuyển và những việc định kỳ' },
    { k: 'ds', t: [
      'Làm từng chặng, mỗi chặng chạy được độc lập; trang cũ vẫn phục vụ tới đêm chuyển. Đêm đó chỉ còn ít việc: dừng nhận ở chỗ cũ, chép dữ liệu, đổi DNS ([[4]]).',
      '**Tổng duyệt trước**: chép thử dữ liệu sang kho mới khi trang cũ vẫn chạy, đối chiếu số dòng hai bên.',
      'Trước mỗi lần cập nhật lớn: chụp ảnh máy (snapshot) ở trang quản trị nhà cung cấp, hỏng nặng thì khôi phục.',
      'Mỗi tuần xem sao lưu đêm nào cũng có dòng `OK`; mỗi tháng diễn tập khôi phục; ổ đĩa dưới 70%.',
      'Nghi bị xâm nhập: **không tắt máy, không xoá gì**. Đổi mật khẩu root kho, gọi người phụ trách an ninh mạng. Tắt máy là mất dấu vết trong bộ nhớ; xoá là mất bằng chứng.'
    ] },
    { k: 'du-an', t: 'Mở `docs/HUONG-DAN-TRIEN-KHAI.md`, mục B7: liệt kê những thứ tài liệu yêu cầu phải giống nhau ở hai tệp `.env`, rồi đối chiếu với các cảnh báo ở đầu `render.yaml`. Sau đó chạy `grep -n "add_header\\|include\\|location" deploy/nginx/hop-thu-giao-dien.conf` và kiểm: mỗi `location` có `add_header` đều có dòng `include` chưa? Cuối cùng chạy `grep -n "test(" server/tests/trien-khai-nginx.test.js`: bẫy nào hôm nay đã thành test?' }
  ],
  lam: [
    { k: 'thu', id: '88t', loai: 'js',
      de: 'Viết `docBienGiaoDien(noiDung)`, bản JavaScript của bước 1 trong `deploy/dung-giao-dien.sh`. `noiDung` là chữ của tệp `giao-dien.env`.\n\n1. Tách theo `\\n`; bỏ **một** `\\r` ở cuối mỗi dòng.\n2. Chỉ nhận dòng khớp `/^(VITE_[A-Z0-9_]+)=(.*)$/`. Mọi dòng khác bỏ qua: chú thích, khoá bí mật, `export …`, dòng có khoảng trắng đầu.\n3. Giá trị bao trong **một** cặp `"…"` hoặc `\'…\'` thì bỏ cặp nháy đó.\n4. Giá trị rỗng (sau bước 3): bỏ qua, **không ghi đè**. Tên trùng: dòng sau thắng.\n5. `VITE_API_URL` (thiếu thì coi là chuỗi rỗng) phải khớp `LA_GOC_HTTPS` có sẵn; sai thì trả `{ loi: \'VITE_API_URL sai dạng: "<giá trị>"\' }`.\n6. Có `VITE_ADMIN_API_URL` thì nó cũng phải khớp; sai thì `{ loi: \'VITE_ADMIN_API_URL sai dạng: "<giá trị>"\' }`.\n7. Trả `{ bien, mayChu }`: `bien` là đối tượng tên → giá trị; `mayChu` là địa chỉ API, thêm một dấu cách và địa chỉ cán bộ nếu hai địa chỉ khác nhau.',
      mau: CO_SAN_88T + '\n' + ma`
        function docBienGiaoDien(noiDung) {
          const bien = {};
          for (const dong of noiDung.split('\n')) {
            const [ten, gia] = dong.split('=');
            if (ten.startsWith('VITE_')) bien[ten] = gia;
          }
          const api = bien.VITE_API_URL;
          if (!api || !api.startsWith('https://')) return { loi: 'VITE_API_URL sai dạng: "' + api + '"' };
          let mayChu = api;
          if (bien.VITE_ADMIN_API_URL) mayChu += ' ' + bien.VITE_ADMIN_API_URL;
          return { bien, mayChu };
        }
      `,
      giai: CO_SAN_88T + '\n' + GIAI_88T,
      giai_thich: 'Bản mẫu cắt giá trị ở dấu `=` thứ hai, giữ nguyên `\\r` và cặp nháy, để dòng trống ghi đè giá trị trước, và chỉ kiểm địa chỉ “bắt đầu bằng https://”: `https://api.example.com; script-src *` lọt thẳng vào CSP của Nginx. Bản giải đọc mỗi dòng theo đúng một mẫu, coi mọi thứ khác là không tồn tại, và kiểm địa chỉ bằng allow-list cả chuỗi: sai dạng thì dừng, không gọt.',
      goi_y: ['`/^(VITE_[A-Z0-9_]+)=(.*)$/.exec(dong)` tách tên và phần còn lại trong một lần; tên không chứa `=` nên dấu `=` đầu tiên là chỗ cắt.', 'Bỏ nháy: `/^"(.*)"$/.exec(gia) || /^\'(.*)\'$/.exec(gia)`.', 'Kiểm `VITE_ADMIN_API_URL !== undefined` chứ không kiểm “có giá trị”: dòng trống đã bị bỏ từ bước 4.'],
      kiem: [
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com\nVITE_TURNSTILE_SITE_KEY=' + TS + '\n'], ra: { bien: { VITE_API_URL: API, VITE_TURNSTILE_SITE_KEY: TS }, mayChu: API } },
        { goi: 'docBienGiaoDien', vao: ['JWT_SECRET=khong-bao-gio-o-day\n# VITE_API_URL=https://cu.example.com\nexport VITE_ADMIN_API_URL=https://x.example.com\n VITE_API_URL=https://y.example.com\nvite_api_url=https://z.example.com\nVITE_API_URL=https://api.example.com'], ra: { bien: { VITE_API_URL: API }, mayChu: API }, bao: 'Chỉ dòng bắt đầu đúng bằng VITE_ mới được nhận.' },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com\r\nVITE_ADMIN_API_URL=https://canbo-api.example.com\r\n'], ra: { bien: { VITE_API_URL: API, VITE_ADMIN_API_URL: CB }, mayChu: API + ' ' + CB }, bao: 'Tệp soạn trên Windows.' },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL="https://api.example.com"\nVITE_TEN=\'Hộp thư\'\nVITE_LECH="abc\''], ra: { bien: { VITE_API_URL: API, VITE_TEN: 'Hộp thư', VITE_LECH: '"abc\'' }, mayChu: API }, bao: 'Chỉ bỏ một cặp nháy cùng loại.' },
        { goi: 'docBienGiaoDien', vao: ['VITE_TURNSTILE_SITE_KEY=' + TS + '\nVITE_API_URL=https://api.example.com\nVITE_TURNSTILE_SITE_KEY=\nVITE_GHI_CHU=""'], ra: { bien: { VITE_TURNSTILE_SITE_KEY: TS, VITE_API_URL: API }, mayChu: API }, bao: 'Dòng trống không ghi đè.' },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://cu.example.com\nVITE_API_URL=https://api.example.com\nVITE_GHI_CHU=a=b $(rm -rf /)'], ra: { bien: { VITE_API_URL: API, VITE_GHI_CHU: 'a=b $(rm -rf /)' }, mayChu: API }, bao: 'Dòng sau thắng; giá trị là chữ, không phải lệnh.' },
        { goi: 'docBienGiaoDien', vao: [''], ra: { loi: 'VITE_API_URL sai dạng: ""' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com/'], ra: { loi: 'VITE_API_URL sai dạng: "https://api.example.com/"' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://Api.example.com'], ra: { loi: 'VITE_API_URL sai dạng: "https://Api.example.com"' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=http://api.example.com'], ra: { loi: 'VITE_API_URL sai dạng: "http://api.example.com"' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com; script-src *'], ra: { loi: 'VITE_API_URL sai dạng: "https://api.example.com; script-src *"' }, bao: 'Dấu ; mà lọt vào CSP là thêm được chỉ thị mới.' },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://localhost'], ra: { loi: 'VITE_API_URL sai dạng: "https://localhost"' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com:8443'], ra: { bien: { VITE_API_URL: 'https://api.example.com:8443' }, mayChu: 'https://api.example.com:8443' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com\nVITE_ADMIN_API_URL=https://canbo-api.example.com/'], ra: { loi: 'VITE_ADMIN_API_URL sai dạng: "https://canbo-api.example.com/"' } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com\nVITE_ADMIN_API_URL=https://api.example.com'], ra: { bien: { VITE_API_URL: API, VITE_ADMIN_API_URL: API }, mayChu: API } },
        { goi: 'docBienGiaoDien', vao: ['VITE_API_URL=https://api.example.com\nVITE_ADMIN_API_URL='], ra: { bien: { VITE_API_URL: API }, mayChu: API } }
      ] },
    { k: 'thu', id: '88t2', loai: 'js',
      de: 'Viết `soHaiTep(congKhai, canBo)` so hai tệp cấu hình của hai máy chủ trên cùng một máy sau Nginx (đã đọc thành đối tượng tên → chuỗi). Trả mảng lời nhắc theo đúng thứ tự dưới; rỗng là ổn. `CHUNG` = `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER`, `TURNSTILE_SECRET_KEY`, `DB_HOST`, `DB_USER`, `DB_PASSWORD`. “Có” nghĩa là chuỗi khác rỗng.\n\n**Từng tệp**, `cong-khai.env` trước, `can-bo.env` sau (`<tệp>` là tên đó):\n1. `HOST` không phải `localhost`, `::1` hay `127.a.b.c`: `\'<tệp>: HOST phải là 127.0.0.1.\'`\n2. `DB_USER` (bỏ khoảng trắng, chữ thường) là `root`: `\'<tệp>: DB_USER không được là root.\'`\n3. Mỗi tên trong `CHUNG` không có: `\'<tệp>: thiếu <tên>.\'`\n4. `ENCRYPTION_KEY` có mà không phải đúng 64 ký tự hex (hoa thường đều được): `\'<tệp>: ENCRYPTION_KEY phải là 64 ký tự hex.\'`\n5. `JWT_SECRET` có mà ngắn hơn 32 ký tự: `\'<tệp>: JWT_SECRET phải dài ít nhất 32 ký tự.\'`\n6. `DB_PASSWORD` có mà không chỉ gồm chữ cái Latin và chữ số: `\'<tệp>: DB_PASSWORD chỉ nên gồm chữ và số.\'`\n\n**Rồi so**, theo thứ tự `CHUNG`: hai tệp cùng có mà khác nhau thì `\'<tên> ở hai tệp khác nhau (từ ký tự thứ N).\'`, với `N` (đếm từ 1) là chỗ khác đầu tiên; một chuỗi là đầu của chuỗi kia thì `N` = độ dài chuỗi ngắn + 1.\n\n**Không dòng nào được chứa khoá hay mật khẩu.** Hàm `khongLo` có sẵn kiểm việc đó.',
      mau: CO_SAN_88T2 + '\n' + ma`
        function soHaiTep(congKhai, canBo) {
          const loi = [];
          for (const ten of ['JWT_SECRET', 'ENCRYPTION_KEY', 'HASH_PEPPER']) {
            if (congKhai[ten] !== canBo[ten]) loi.push(ten + ' khác nhau: ' + congKhai[ten] + ' / ' + canBo[ten]);
          }
          return loi;
        }
      `,
      giai: CO_SAN_88T2 + '\n' + GIAI_88T2,
      giai_thich: 'Bản mẫu chỉ so ba khoá, và **in cả hai giá trị** ra màn hình: người vận hành chụp màn hình nhờ người khác xem là khoá đã rời tủ. Nó cũng coi “thiếu ở cả hai” là giống nhau, và không nhìn thấy `HOST` mở ra ngoài hay tài khoản `root`. Bản giải tách hai việc: soi từng tệp theo một danh sách luật cố định, rồi so cặp; chỗ lệch chỉ báo bằng **vị trí**, đủ để dò lại trên giấy.',
      goi_y: ['Duyệt `[[\'cong-khai.env\', congKhai], [\'can-bo.env\', canBo]]` để không viết hai lần.', '`viTriKhac(a, b)`: tăng `i` khi `a[i] === b[i]` và chưa hết chuỗi nào, trả `i + 1`.', 'Phần so chỉ báo khi **cả hai** cùng có: thiếu đã được báo ở phần từng tệp.'],
      kiem: [
        { goi: 'soHaiTep', vao: [MAU_ENV, MAU_ENV], ra: [] },
        { goi: 'khongLo', vao: [MAU_ENV, doi({ JWT_SECRET: MAU_ENV.JWT_SECRET.replace('khong', 'kh0ng'), HASH_PEPPER: 'tieu-mau-bai-88-00-l1', DB_PASSWORD: 'MatKhauMauChiDeThuBai89' })], ra: true, bao: 'Không in khoá hay mật khẩu ra màn hình.' },
        { goi: 'soHaiTep', vao: [MAU_ENV, doi({ HASH_PEPPER: 'tieu-mau-bai-88-00-l1' })], ra: ['HASH_PEPPER ở hai tệp khác nhau (từ ký tự thứ 17).'], bao: 'Chữ O chép nhầm thành số 0.' },
        { goi: 'soHaiTep', vao: [MAU_ENV, doi({ ENCRYPTION_KEY: '0123456789abcdef'.repeat(3) + '0123456789abcdee' })], ra: ['ENCRYPTION_KEY ở hai tệp khác nhau (từ ký tự thứ 64).'] },
        { goi: 'soHaiTep', vao: [MAU_ENV, doi({ JWT_SECRET: MAU_ENV.JWT_SECRET + 'x' })], ra: ['JWT_SECRET ở hai tệp khác nhau (từ ký tự thứ ' + (MAU_ENV.JWT_SECRET.length + 1) + ').'], bao: 'Thừa một ký tự ở cuối.' },
        { goi: 'soHaiTep', vao: [MAU_ENV, doi({ TURNSTILE_SECRET_KEY: undefined })], ra: ['can-bo.env: thiếu TURNSTILE_SECRET_KEY.'] },
        { goi: 'soHaiTep', vao: [doi({ JWT_SECRET: '' }), MAU_ENV], ra: ['cong-khai.env: thiếu JWT_SECRET.'], bao: 'Chuỗi rỗng là thiếu.' },
        { goi: 'soHaiTep', vao: [doi({ HOST: undefined }), doi({ HOST: '0.0.0.0' })], ra: ['cong-khai.env: HOST phải là 127.0.0.1.', 'can-bo.env: HOST phải là 127.0.0.1.'] },
        { goi: 'soHaiTep', vao: [doi({ HOST: 'localhost' }), doi({ HOST: '::1' })], ra: [] },
        { goi: 'soHaiTep', vao: [doi({ HOST: '127.0.0.2' }), MAU_ENV], ra: [] },
        { goi: 'soHaiTep', vao: [doi({ DB_USER: 'root' }), doi({ DB_USER: 'Root ' })], ra: ['cong-khai.env: DB_USER không được là root.', 'can-bo.env: DB_USER không được là root.', 'DB_USER ở hai tệp khác nhau (từ ký tự thứ 1).'] },
        { goi: 'soHaiTep', vao: [doi({ ENCRYPTION_KEY: 'abc'.repeat(21) }), doi({ ENCRYPTION_KEY: 'abc'.repeat(21) })], ra: ['cong-khai.env: ENCRYPTION_KEY phải là 64 ký tự hex.', 'can-bo.env: ENCRYPTION_KEY phải là 64 ký tự hex.'] },
        { goi: 'soHaiTep', vao: [doi({ ENCRYPTION_KEY: 'ABCDEF0123456789'.repeat(4) }), doi({ ENCRYPTION_KEY: 'ABCDEF0123456789'.repeat(4) })], ra: [] },
        { goi: 'soHaiTep', vao: [doi({ JWT_SECRET: 'ngan-qua' }), doi({ JWT_SECRET: 'ngan-qua' })], ra: ['cong-khai.env: JWT_SECRET phải dài ít nhất 32 ký tự.', 'can-bo.env: JWT_SECRET phải dài ít nhất 32 ký tự.'] },
        { goi: 'soHaiTep', vao: [doi({ DB_PASSWORD: 'MatKhau$Dai2026' }), doi({ DB_PASSWORD: 'MatKhau$Dai2026' })], ra: ['cong-khai.env: DB_PASSWORD chỉ nên gồm chữ và số.', 'can-bo.env: DB_PASSWORD chỉ nên gồm chữ và số.'] },
        { goi: 'soHaiTep', vao: [doi({ HOST: '0.0.0.0', DB_USER: 'root', HASH_PEPPER: undefined, ENCRYPTION_KEY: 'xyz' }), doi({ JWT_SECRET: 'chuoi-mau-chi-de-thu-bai-88-KHONG-dung-that' })],
          ra: ['cong-khai.env: HOST phải là 127.0.0.1.', 'cong-khai.env: DB_USER không được là root.', 'cong-khai.env: thiếu HASH_PEPPER.', 'cong-khai.env: ENCRYPTION_KEY phải là 64 ký tự hex.', 'JWT_SECRET ở hai tệp khác nhau (từ ký tự thứ 29).', 'ENCRYPTION_KEY ở hai tệp khác nhau (từ ký tự thứ 1).', 'DB_USER ở hai tệp khác nhau (từ ký tự thứ 1).'], bao: 'Thứ tự: từng tệp trước, so sau.' }
      ] },
    { k: 'tu-luan', id: '88v', de: 'Một đồng nghiệp muốn thử nhanh máy chủ cán bộ từ máy ở nhà: “Chiều nay mình mở cổng 4001 trên tường lửa và đổi `HOST` thành `0.0.0.0`, thử xong tối đóng lại.” Bạn trả lời thế nào? Nêu cái hỏng cụ thể, rồi đề xuất một cách thử không phải mở cổng. (6–10 dòng.)',
      goi_y: 'Không. Gọi thẳng cổng 4001 là đi vòng qua Nginx; máy chủ đặt `trust proxy 1` nên tin chặng ngay trước nó, tức tin luôn `X-Forwarded-For` do người gọi tự đặt. Trong buổi chiều đó, bất kỳ ai quét thấy cổng đều tự xưng IP cơ quan để lách `ADMIN_ALLOWED_IPS`, đổi IP giả mỗi lần để né giới hạn tần suất theo IP, và gõ thẳng vào trang đăng nhập cán bộ. Chính tài liệu ghi “kể cả tạm thời để thử”: ba lớp (HOST, tường lửa, ghi đè X-Forwarded-For) phải đủ cùng lúc, và “tối đóng lại” là thứ hay bị quên nhất. Máy chủ cán bộ cũng sẽ in dòng cảnh báo đỏ. Cách thử an toàn: đường hầm SSH (`ssh -L 4001:127.0.0.1:4001 nguoi-dung@may-chu`) rồi gọi `http://127.0.0.1:4001` trên máy mình: đi qua cổng 22 đã mở, ứng dụng vẫn chỉ nghe nội bộ, phải có khoá SSH mới vào được. Hoặc thử qua tên miền thật sau Nginx, hoặc chạy một bản sao trên máy mình với dữ liệu giả.' }
  ],
  kiem: [
    { id: '88a', hoi: 'Vì sao `dung-giao-dien.sh` đọc `giao-dien.env` từng dòng như dữ liệu thay vì `source` nó?', chon: ['Vì `source` chậm hơn', 'Vì bash không có lệnh `source`', 'Để đọc được tệp soạn trên Windows', '`source` chạy tệp như lệnh bằng quyền root; đọc như dữ liệu thì một dòng `$(...)` chỉ là chữ, và chỉ dòng `VITE_*` được nhận'], dung: 3, giai: 'Tệp cấu hình không được là nơi chạy lệnh. Chỉ nhận `VITE_*` còn chặn luôn việc khoá bí mật lỡ dán vào bị nhúng lên gói JS công khai.' },
    { id: '88b', hoi: 'Tệp biến có dòng `VITE_API_URL=https://api.example.com; script-src *`. Kịch bản dựng làm gì?', chon: ['Bỏ phần sau dấu `;` rồi dựng tiếp', 'Dừng: địa chỉ không khớp allow-list `https://ten-mien`, không cố làm sạch', 'Dựng bình thường, vì đó là biến `VITE_`', 'Mã hoá địa chỉ rồi dựng'], dung: 1, giai: 'Địa chỉ này đi vào CSP trong tệp Nginx. Dấu `;` mà lọt vào là thêm được một chỉ thị mới vào chính sách bảo vệ trang.' },
    { id: '88c', hoi: 'Vì sao `keepalive_timeout` của khối upstream đặt 4 giây?', chon: ['Node tự đóng kết nối rảnh sau 5 giây; Nginx phải bỏ kết nối trước, kẻo gửi vào đúng kết nối vừa bị đóng và trả 502', 'Để tiết kiệm RAM', 'Vì Let’s Encrypt yêu cầu', 'Để người dân chờ ít hơn'], dung: 0, giai: 'Không ghi dòng này thì Nginx giữ kết nối rảnh tới 60 giây, lâu hơn hẳn phía Node.' },
    { id: '88d', hoi: 'HSTS và CSP đặt ở tầng `server`. Bạn thêm `add_header Cache-Control "no-cache" always;` vào một `location`. Chuyện gì xảy ra?', chon: ['Không sao, location cộng thêm tiêu đề', '`nginx -t` báo lỗi', 'Location đó mất hết `add_header` của tầng server: không còn HSTS, CSP', 'Chỉ mất HSTS'], dung: 2, giai: 'Location có `add_header` riêng thì không thừa kế của tầng trên. Cách chữa: `include` lại tệp tiêu đề trong location đó.' },
    { id: '88e', hoi: 'Máy chủ đặt `trust proxy 1`. Vì sao vẫn nên ghi đè `X-Forwarded-For $remote_addr` thay vì `$proxy_add_x_forwarded_for`?', chon: ['Vì `$proxy_add_x_forwarded_for` làm sai `req.ip` ngay hôm nay', 'Ghi đè thì giá trị giả không bao giờ tới ứng dụng; nối thêm thì nó nằm chờ, ngày ai đó đổi `trust proxy` hay một thư viện tự đọc tiêu đề là bị lừa', 'Vì ghi đè nhanh hơn', 'Vì certbot yêu cầu'], dung: 1, giai: 'Hôm nay `req.ip` đúng ở cả hai cách. Ghi đè bỏ hẳn một cái bẫy chờ người sửa cấu hình sau này.' },
    { id: '88f', hoi: 'Tường lửa đã chặn 4000, 4001. `HOST=127.0.0.1` còn thêm được gì?', chon: ['Không thêm gì', 'Làm máy chủ chạy nhanh hơn', 'Cho phép tắt tường lửa', 'Cổng ứng dụng không nhận kết nối từ ngoài máy kể cả khi tường lửa hay Security Group bị cấu hình sai: thêm một lớp do mã giữ'], dung: 3, giai: 'Chặn IP cán bộ chỉ đứng được khi đủ ba thứ: HOST nội bộ, tường lửa, Nginx ghi đè `X-Forwarded-For`.' },
    { id: '88g', hoi: 'systemd đọc `EnvironmentFile` bằng quyền root rồi mới chuyển sang tài khoản `hopthu-ck`. Được gì?', chon: ['Tệp khoá trên đĩa vẫn đóng với ứng dụng: lỡ bị chiếm, nó không đọc được cấu hình của máy chủ kia và không sửa được tệp nào', 'Ứng dụng chạy bằng root nên mạnh hơn', 'Tệp khoá tự được mã hoá', 'Kẻ chiếm được tiến trình không đọc được khoá nào nữa'], dung: 0, giai: 'Đừng hiểu quá: kẻ chiếm được tiến trình vẫn đọc được biến môi trường của chính nó. Cái được nằm ở các tệp trên đĩa.' },
    { id: '88h', hoi: 'Mất `ENCRYPTION_KEY` (không còn bản nào) thì sao?', chon: ['Tạo khoá mới, danh tính cũ tự chuyển sang', 'Cán bộ phải đăng nhập lại, thế thôi', 'Mọi danh tính đã lưu mất vĩnh viễn: không ai giải mã lại được', 'Chỉ mất danh tính của tuần gần nhất'], dung: 2, giai: 'Mất `JWT_SECRET` chỉ làm cán bộ đăng nhập lại. Mất `ENCRYPTION_KEY` là mất hẳn. Vì vậy: giấy và hai USB, cất tủ có khoá, so từng ký tự khi điền.' }
  ],
  them: [
    { k: 'thu', id: '88u', loai: 'js', cao: true,
      de: 'Viết `soiNginx(vanBan, tepKem = {})` soi một tệp cấu hình Nginx, trả mảng lời nhắc (rỗng là ổn). Đọc không được thì trả đúng `[\'Không đọc được cấu hình.\']`.\n\n**Đọc.** Tách thành từ: khoảng trắng ngăn cách; `{`, `}`, `;` là dấu riêng; `#` ở **đầu một từ** mở chú thích tới hết dòng; chuỗi trong nháy đơn hoặc kép là một từ (bỏ nháy, `\\` thoát ký tự ngay sau nó; thiếu nháy đóng là lỗi). Chỉ thị là các từ kết thúc bằng `;`, hoặc các từ rồi một khối `{ … }`. Lỗi: thiếu `}`, thừa `}`, còn từ chưa có `;` trước `}` hay ở cuối tệp, khối không có tên.\n\n**include.** `include X;` mà `tepKem` có **khoá riêng** `X` thì thay bằng các chỉ thị của tệp đó (đọc theo cùng luật, hỏng là lỗi; `include` bên trong tệp đó để nguyên). Không có thì để nguyên và bỏ qua.\n\n**Soi** các khối `upstream`, `server` ở ngoài cùng hoặc trong `http`, theo thứ tự trong tệp:\n1. `upstream T` có `keepalive` mà `keepalive_timeout` thiếu (mặc định 60 giây) hoặc không dưới 5 giây (`4s`, `4500ms`, `1m`; không đơn vị là giây): `upstream T: keepalive_timeout phải dưới 5s.`\n2. Tên `S` = tham số đầu của `server_name`, không có thì `(không tên)`. Không có `server_tokens off`: `S: thiếu server_tokens off.`\n3. `add_header` của `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` (không phân biệt hoa thường) mà tham số thứ ba không phải `always`: `N: <tên như trong tệp> thiếu always.` Ở tầng server `N` là `S`; ở location `N` là `S location <các tham số, cách nhau một dấu cách>`. Tầng server trước, rồi từng location.\n4. Trong mỗi location (không có location lồng nhau), sau mục 3: location có `add_header` riêng thì mỗi `add_header` của server mà location không có cùng tên (không phân biệt hoa thường): `N: mất <tên> của server.`\n5. Location có `proxy_pass`: lấy các `proxy_set_header` của location; **không có cái nào** thì lấy của server. Không có `X-Forwarded-For` (không phân biệt hoa thường), hoặc có cái mang giá trị khác `$remote_addr`: `N: X-Forwarded-For phải là $remote_addr.`',
      mau: ma`
        function soiNginx(vanBan, tepKem = {}) {
          const loi = [];
          if (!vanBan.includes('server_tokens off')) loi.push('(không tên): thiếu server_tokens off.');
          if (vanBan.includes('$proxy_add_x_forwarded_for')) loi.push('X-Forwarded-For phải là $remote_addr.');
          return loi;
        }
      `,
      giai: GIAI_88U,
      giai_thich: 'Bản mẫu tìm chữ trong cả tệp: một dòng chú thích có chữ `server_tokens off` là nó yên tâm, và nó không biết dòng nào thuộc khối nào, nên không thấy được bẫy thừa kế, thứ chỉ hiện ra khi biết `add_header` nằm ở tầng nào. Bản giải làm như chính Nginx: tách từ (tôn trọng nháy và chú thích), dựng cây khối, mở `include`, rồi mới áp luật lên cây. Lưu ý `Object.hasOwn`: tên tệp lấy từ cấu hình, `include constructor;` không được tìm thấy thứ gì trên nguyên mẫu của đối tượng.',
      goi_y: ['Ba bước tách riêng: `tachTu` (chữ → danh sách từ và dấu), `docCay` (từ → cây `{ ten, ts, con }`, đệ quy khi gặp `{`), rồi các hàm soi.', 'Trong `tachTu`, xét `#` và nháy **chỉ ở đầu một từ**; giữa một từ thì chúng là chữ thường.', 'Thừa kế: `const ps = rieng.length ? rieng : psServer;` — có một dòng riêng là mất hết của tầng trên.'],
      kiem: [
        { goi: 'soiNginx', vao: [NG_API + '\n' + NG_WEB, KEM], ra: [], bao: 'Cấu hình đúng như dự án.' },
        { goi: 'soiNginx', vao: [NG_WEB], ra: [], bao: 'include chưa mở được thì bỏ qua.' },
        { goi: 'soiNginx', vao: [NG_BAY, KEM], ra: ['www.example.com location /assets/: mất Strict-Transport-Security của server.', 'www.example.com location /assets/: mất X-Frame-Options của server.', 'www.example.com location /assets/: mất Content-Security-Policy của server.'], bao: 'Bẫy thừa kế: quên include ở một location.' },
        { goi: 'soiNginx', vao: [NG_API.replace('$remote_addr', '$proxy_add_x_forwarded_for')], ra: ['api.example.com location /: X-Forwarded-For phải là $remote_addr.'] },
        { goi: 'soiNginx', vao: [NG_WS], ra: ['canbo-api.example.com location /ws/: X-Forwarded-For phải là $remote_addr.'], bao: 'proxy_set_header theo cùng luật thừa kế.' },
        { goi: 'soiNginx', vao: ['server { listen 80; server_tokens on; location / { root /var/www; } }\nserver { server_name a.example.com b.example.com; }'], ra: ['(không tên): thiếu server_tokens off.', 'a.example.com: thiếu server_tokens off.'] },
        { goi: 'soiNginx', vao: [NG_UP], ra: ['upstream a: keepalive_timeout phải dưới 5s.', 'upstream b: keepalive_timeout phải dưới 5s.', 'upstream d: keepalive_timeout phải dưới 5s.'] },
        { goi: 'soiNginx', vao: [NG_ALWAYS], ra: ['x.example.com: X-Frame-Options thiếu always.', 'x.example.com: x-content-type-options thiếu always.', 'x.example.com location /tai/: Content-Security-Policy thiếu always.', 'x.example.com location /tai/: mất x-content-type-options của server.', 'x.example.com location /tai/: mất Referrer-Policy của server.'] },
        { goi: 'soiNginx', vao: [NG_CHU_THICH], ra: [], bao: 'Chú thích, dấu ; và # trong nháy, chỉ thị nhiều dòng.' },
        { goi: 'soiNginx', vao: [NG_TRONG_LOC, { 'tieu-de.conf': 'add_header X-Frame-Options "SAMEORIGIN" always;' }], ra: [] },
        { goi: 'soiNginx', vao: [NG_TRONG_LOC], ra: ['w.example.com location /a/: mất X-Frame-Options của server.'] },
        { goi: 'soiNginx', vao: ['http {\n' + NG_API.replace('server_tokens off;', '') + '\n}'], ra: ['api.example.com: thiếu server_tokens off.'] },
        { goi: 'soiNginx', vao: ['server { server_name z.example.com; server_tokens off; include constructor; include toString; }', {}], ra: [] },
        { goi: 'soiNginx', vao: [NG_WEB, { 'snippets/header.conf': 'add_header X-Frame-Options "DENY" always' }], ra: HONG, bao: 'Tệp kèm hỏng cũng là cấu hình hỏng.' },
        { goi: 'soiNginx', vao: ['server { server_tokens off;'], ra: HONG },
        { goi: 'soiNginx', vao: ['server { server_tokens off; } }'], ra: HONG },
        { goi: 'soiNginx', vao: ['server { server_tokens off }'], ra: HONG },
        { goi: 'soiNginx', vao: ['server { add_header X-Frame-Options "DENY always; }'], ra: HONG },
        { goi: 'soiNginx', vao: ['{ server_tokens off; }'], ra: HONG }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Nginx: add_header, always và luật thừa kế', url: 'https://nginx.org/en/docs/http/ngx_http_headers_module.html', loai: 'doc' },
      { ten: 'Nginx: keepalive tới upstream', url: 'https://nginx.org/en/docs/http/ngx_http_upstream_module.html#keepalive', loai: 'doc' },
      { ten: 'Express: chạy sau proxy (trust proxy)', url: 'https://expressjs.com/en/guide/behind-proxies.html', loai: 'doc' },
      { ten: 'Certbot: xin và gia hạn chứng chỉ HTTPS', url: 'https://certbot.eff.org/', loai: 'doc' },
      { ten: 'Let’s Encrypt: cách hoạt động', url: 'https://letsencrypt.org/how-it-works/', loai: 'doc' },
      { ten: 'systemd.exec: NoNewPrivileges, ProtectSystem…', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html', loai: 'doc' },
      { ten: 'Render: Blueprint (render.yaml)', url: 'https://render.com/docs/blueprint-spec', loai: 'doc' },
      { ten: 'YouTube: Nginx reverse proxy và certbot (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=nginx+reverse+proxy+certbot+ufw', loai: 'video' }
    ] }
  ]
};
