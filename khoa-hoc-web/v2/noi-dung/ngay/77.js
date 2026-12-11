'use strict';
const { ma } = require('../../cong-cu');

const K = 'c470bbf1c849c434c6b922d6de0514b939d438763c95468d2cd9a42b9eb75bfe';
const K2 = 'ff75e31344ab375d9801fa7805bb2a3b45729f435fb973cd1db5bf846d2d03b6';
const K0 = '0'.repeat(64);
const BM_TEN = 'enc:v1:0f0e0d0c0b0a090807060504:e5d8c3ed5f5614ebda68f413e5f65000:a39c2397a6a5383b4c02cced69023353';
const BM_SDT = 'enc:v1:a1a2a3a4a5a6a7a8a9aaabac:750e9087d567b13b02d9e52e622b4260:7c4a1c58f3a395f3565d';
const BM_SUA_DU = 'enc:v1:0f0e0d0c0b0a090807060504:e5d8c3ed5f5614ebda68f413e5f65000:a39c2397a6a5383b4c02cced69023350';
const BM_SUA_THE = 'enc:v1:0f0e0d0c0b0a090807060504:05d8c3ed5f5614ebda68f413e5f65000:a39c2397a6a5383b4c02cced69023353';
const HONG = '[Dữ liệu hỏng hoặc sai khoá]';
const THIEU = '[Không giải mã được — thiếu ENCRYPTION_KEY]';

const CO_SAN = ma`
  // ---- có sẵn, giữ nguyên ----
  const hexSangByte = (h) => new Uint8Array((String(h).match(/../g) || []).map((x) => parseInt(x, 16)));
  const byteSangHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  /* khoá dùng được: đúng 64 ký tự hex và không toàn số 0; không thì null */
  function khoaDung(h) {
    const s = typeof h === 'string' ? h.trim() : '';
    return /^[0-9a-fA-F]{64}$/.test(s) && !/^0+$/.test(s) ? s : null;
  }
`;

const CO_SAN_77T = CO_SAN + ma`
  /* mở thử một bản mã (không xử lý lỗi kỹ: bài sau làm việc đó) */
  async function moThu(khoaHex, s) {
    try {
      const [, , iv, the, du] = String(s).split(':');
      const khoa = await crypto.subtle.importKey('raw', hexSangByte(khoaHex), 'AES-GCM', false, ['decrypt']);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexSangByte(iv) }, khoa, hexSangByte(du + the)));
    } catch { return '(không mở được)'; }
  }
  /* hàm chấm: mã hoá hai lần cùng một chữ rồi xem kết quả */
  async function thu(khoaHex, chu) {
    const a = await maHoa(khoaHex, chu);
    const b = await maHoa(khoaHex, chu);
    return {
      dungDang: /^enc:v1:[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/.test(a),
      moRa: await moThu(khoaHex, a),
      haiLanKhac: a !== b,
      soByte: (String(a).split(':')[4] || '').length / 2
    };
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_77T = ma`
  async function maHoa(khoaHex, chu) {
    if (chu === null || chu === undefined || chu === '') return chu;
    const k = khoaDung(khoaHex);
    if (!k) throw new Error('ENCRYPTION_UNAVAILABLE: khoá không dùng được');
    const khoa = await crypto.subtle.importKey('raw', hexSangByte(k), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));   // mỗi lần một IV mới
    const ra = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, khoa, new TextEncoder().encode(String(chu))));
    const du = ra.slice(0, ra.length - 16);                  // Web Crypto trả dữ liệu nối thẻ 16 byte ở cuối
    const the = ra.slice(ra.length - 16);
    return 'enc:v1:' + byteSangHex(iv) + ':' + byteSangHex(the) + ':' + byteSangHex(du);
  }
`;

const GIAI_77T2 = ma`
  const DANG = /^enc:v1:([0-9a-f]{24}):([0-9a-f]{32}):([0-9a-f]+)$/;

  async function giaiMa(khoaHex, giaTri) {
    if (giaTri === null || giaTri === undefined || giaTri === '') return giaTri;
    const s = String(giaTri);
    if (!s.startsWith('enc:v1:')) return s;                   // dữ liệu cũ, chưa mã hoá
    const k = khoaDung(khoaHex);
    if (!k) return '[Không giải mã được — thiếu ENCRYPTION_KEY]';
    const m = s.match(DANG);
    if (!m) return '[Dữ liệu hỏng hoặc sai khoá]';
    try {
      const khoa = await crypto.subtle.importKey('raw', hexSangByte(k), 'AES-GCM', false, ['decrypt']);
      const ro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexSangByte(m[1]) }, khoa, hexSangByte(m[3] + m[2]));
      return new TextDecoder().decode(ro);
    } catch {
      return '[Dữ liệu hỏng hoặc sai khoá]';
    }
  }
`;

const GIAI_77U = ma`
  async function khoaCon(gocHex, mucDich) {
    if (typeof mucDich !== 'string' || !/^[a-z0-9_]+$/.test(mucDich)) throw new Error('mục đích khoá con sai dạng');
    const k = khoaDung(gocHex);
    if (!k) return null;
    const goc = await crypto.subtle.importKey('raw', hexSangByte(k), 'HKDF', false, ['deriveBits']);
    const bit = await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode('hop-thu-an-ninh-so/' + mucDich) },
      goc, 256);
    return byteSangHex(bit);
  }
`;

module.exports = {
  n: 77,
  muc_tieu: [
    'Nói được ba thành phần của AES-256-GCM (khoá, IV, thẻ xác thực) và mỗi thứ chặn cái gì',
    'Mã hoá và giải mã đúng dạng `enc:v1:iv:thẻ:dữ_liệu` của dự án bằng Web Crypto',
    'Giải thích vì sao thiếu khoá thì từ chối tin có danh tính mà vẫn nhận tin ẩn danh',
    'Rút khoá con theo mục đích bằng HKDF: một khoá một việc, không thêm biến môi trường'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua là băm: lưu dấu, không đọc lại được. Nhưng cán bộ cần **đọc lại** họ tên và số điện thoại để gọi cho người dân. Thứ phải đọc lại được mà vẫn không để lộ khi CSDL bị lấy thì **mã hoá**: chỉ ai có khoá mới mở được. Đầu tệp `server/src/lib/crypto.js` nói vì sao:' },
    { k: 'ma', ngon: 'js', t: ma`
      /**
       * Mã hoá danh tính người gửi (AES-256-GCM).
       *
       * VÌ SAO: sender_name / sender_phone là danh tính người TỐ GIÁC.
       * Nếu database bị lộ, kẻ xấu biết ai đã tố giác -> nguy hiểm tính mạng.
       * Mã hoá xong, dù lấy được database cũng chỉ thấy chuỗi vô nghĩa.
       * ...
       * NGUYÊN TẮC AN TOÀN KHI HỎNG (fail-safe):
       *   Thiếu khoá -> encrypt() NÉM LỖI, route trả 503, KHÔNG lưu gì.
       *   Tuyệt đối không lưu danh tính dạng chữ trần như một "phương án dự phòng".
       *   Ý kiến ẩn danh vẫn gửi được vì không có danh tính để mã hoá.
       */
    ` },

    { k: 'h', t: 'Ba thành phần của AES-256-GCM' },
    { k: 'bang', dau: ['Thành phần', 'Cỡ', 'Bí mật?', 'Chặn cái gì'], dong: [
      ['Khoá', '32 byte (256 bit)', '**Có.** Nằm ở `ENCRYPTION_KEY`, ngoài CSDL', 'Không có khoá thì không đọc được'],
      ['IV (nonce)', '12 byte', 'Không. Lưu ngay cạnh bản mã', 'Cùng một chữ mã hoá hai lần ra hai bản khác nhau'],
      ['Thẻ xác thực (tag)', '16 byte', 'Không', 'Ai sửa dù một bit của bản mã thì giải mã **thất bại**, không ra chữ rác']
    ] },
    { k: 'p', t: 'GCM thuộc loại **mã hoá có xác thực** (AEAD): vừa giấu nội dung, vừa phát hiện bị sửa. Bạn đã dùng chính thuật toán này trong trình duyệt ở [[42]]. Máy chủ dùng `node:crypto`; hôm nay bạn viết lại bằng Web Crypto, ra đúng dạng mà máy chủ đọc được.' },
    { k: 'ma', ngon: 'js', t: ma`
      const PREFIX = 'enc:v1:';
      const ALGO = 'aes-256-gcm';

      export function encrypt(plain) {
        if (plain === null || plain === undefined || plain === '') return plain;
        const key = getKey();
        if (!key) throw new EncryptionUnavailableError(keyProblem);
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv(ALGO, key, iv);
        const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
        const tag = cipher.getAuthTag();
        return PREFIX + iv.toString('hex') + ':' + tag.toString('hex') + ':' + enc.toString('hex');
      }
    ` },
    { k: 'ds', t: [
      '**Tiền tố có số phiên bản** `enc:v1:`. Ngày mai đổi thuật toán hay khoá thì viết `enc:v2:`, hai loại sống chung được. Giá trị không có tiền tố là dữ liệu cũ từ trước khi có mã hoá: `decrypt()` trả nguyên văn để không làm hỏng hồ sơ cũ.',
      '**IV ngẫu nhiên mỗi lần**, 12 byte. Lặp lại IV với cùng một khoá là lỗi nặng nhất có thể mắc với GCM: lộ quan hệ giữa hai bản rõ, và kẻ tấn công rèn được thẻ cho bản mã tự chế.',
      '**Thứ tự lưu:** IV, thẻ, rồi dữ liệu. Node tách thẻ riêng (`getAuthTag`); Web Crypto trả dữ liệu **nối liền** thẻ 16 byte ở cuối. Viết bằng Web Crypto thì phải tự tách và tự nối.',
      '**Bản mã dài bằng bản rõ** (tính theo byte UTF-8). Mã hoá giấu nội dung, **không** giấu độ dài. Một tên hai chữ và một tên năm chữ trông khác nhau ngay trên bản mã.'
    ] },
    { k: 'meo', t: 'Cùng một số điện thoại mã hoá hai lần ra hai bản khác nhau, nên **không** `WHERE sender_phone = ?` được. Muốn tìm hay đếm theo số thì lưu thêm một cột HMAC có pepper bên cạnh ([[76]]). Hai cột, hai việc: cột mã hoá để đọc lại, cột băm để so. Đó cũng là lý do cột băm phải mạnh ngang cột mã hoá.' },

    { k: 'h', t: 'Khoá: kiểm chặt, đọc một lần, thiếu thì từ chối' },
    { k: 'ma', ngon: 'js', t: ma`
      function getKey() {
        if (cachedKey !== undefined) return cachedKey;
        const hex = (process.env.ENCRYPTION_KEY || '').trim();
        if (!hex) {
          keyProblem = 'chưa đặt biến môi trường ENCRYPTION_KEY';
        } else if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
          keyProblem = \`ENCRYPTION_KEY sai định dạng (cần đúng 64 ký tự hex 0-9a-f, đang có \${hex.length} ký tự)\`;
        } else if (/^0+$/.test(hex)) {
          // Khoá toàn số 0 thường là do copy thiếu hoặc điền tạm — coi như không có khoá
          keyProblem = 'ENCRYPTION_KEY toàn số 0, không phải khoá thật';
        }
        if (keyProblem) {
          console.error('🔴 ' + keyProblem);
          ...
          cachedKey = null;
          return null;
        }
        cachedKey = Buffer.from(hex, 'hex');
        return cachedKey;
      }
    ` },
    { k: 'ds', t: [
      'Báo **độ dài** của khoá sai, không báo **giá trị**. Nhật ký không bao giờ chứa khoá ([[65]]).',
      'Khoá toàn số 0 đúng dạng nhưng gần như chắc chắn là điền tạm: coi như không có. Đó là allow-list về **nghĩa**, không chỉ về dạng.',
      'Nhớ kết quả, kể cả kết quả “không có khoá”: khoá sai thì cảnh báo in một lần, không in hàng nghìn dòng.'
    ] },
    { k: 'p', t: 'Thiếu khoá thì `encrypt()` **ném lỗi**. Chú thích trong mã kể lại bản cũ “trả về nguyên văn để hệ thống không chết”, và vì sao đó là sai: “web vẫn chạy, không báo lỗi gì, mà tên và số điện thoại người TỐ GIÁC bị ghi thẳng dạng chữ vào database — không ai biết cho tới khi mở bảng ra xem. Hỏng âm thầm nguy hiểm hơn hỏng ồn ào.”' },
    { k: 'p', t: 'Nhưng máy chủ **không tắt hẳn**. Lúc khởi động, nếu khoá không dùng được nó in: “Hệ thống VẪN CHẠY nhưng TỪ CHỐI mọi ý kiến có danh tính. Tố giác ẩn danh không bị ảnh hưởng.” Route gửi ý kiến kiểm khoá **trước khi** làm bất cứ việc gì với tin có danh tính và trả 503 kèm lời khuyên gửi ẩn danh hoặc gọi 113 (bạn đã dựng route này ở [[65]]). Đánh đổi có cân nhắc: tắt hẳn thì an toàn như nhau với danh tính, nhưng cắt luôn kênh tố giác ẩn danh, kênh quan trọng nhất.' },
    { k: 'canh', t: '“Mất khoá = không giải mã được danh tính người gửi.” (lời nhắc của `scripts-tao-khoa-ma-hoa.js`.) Không có cửa sau, không ai khôi phục được. Khoá phải được cất ở chỗ khác máy chủ, và bản sao lưu CSDL vô dụng nếu không có khoá đi kèm ([[73]]).' },

    { k: 'h', t: 'Khoá con: một khoá một việc' },
    { k: 'p', t: 'Ngoài danh tính, vài thứ khác cũng cần mã hoá, ví dụ số phiên của lần xin mã xác minh, thứ đi ra trình duyệt. Dùng chung `ENCRYPTION_KEY` thì bản mã việc này mở được bằng khoá việc kia; thêm một biến môi trường mới thì thêm một cách làm máy chủ hỏng. Dự án chọn cách thứ ba: **rút** khoá con từ khoá gốc bằng HKDF, mỗi mục đích một nhãn.' },
    { k: 'ma', ngon: 'js', t: ma`
      const TIEN_TO_KHOA_CON = 'kc:v1:';
      const khoaCon = new Map();

      function layKhoaCon(mucDich) {
        if (typeof mucDich !== 'string' || !/^[a-z0-9_]+$/.test(mucDich)) throw new Error('mục đích khoá con sai dạng');
        const goc = getKey();
        if (!goc) return null;
        if (!khoaCon.has(mucDich)) {
          khoaCon.set(mucDich, Buffer.from(crypto.hkdfSync('sha256', goc, Buffer.alloc(0), \`hop-thu-an-ninh-so/\${mucDich}\`, 32)));
        }
        return khoaCon.get(mucDich);
      }
    ` },
    { k: 'ds', t: [
      'Cùng ý với tách miền khi băm ([[76]]): nhãn `hop-thu-an-ninh-so/sdt_phien_ma` khác nhãn `hop-thu-an-ninh-so/thong_bao_day`, nên hai khoá con không liên quan gì nhau, và từ khoá con không tính ngược ra khoá gốc.',
      'Tên mục đích kiểm bằng allow-list `^[a-z0-9_]+$` **trước** mọi việc khác: gõ sai tên là lỗi lập trình, phải ồn ào.',
      'Bản mã khoá con mang tiền tố riêng `kc:v1:`, không bao giờ lẫn với `enc:v1:`. Hàm giải mã của nó trả `null` với mọi thứ lạ, **không** trả nguyên văn như `decrypt()`: ở đây không có “dữ liệu cũ chưa mã hoá” nào hợp lệ.'
    ] },
    { k: 'du-an', t: 'Tìm mọi chỗ mã hoá: `grep -rn "encrypt(\\|maHoaTheoMucDich(" server/src --include=*.js`. Với mỗi dòng: trường nào được mã hoá? Tin ẩn danh thì truyền gì vào? Rồi liệt kê các mục đích khoá con: `grep -rn "const MUC_DICH_" server/src`.' }
  ],
  lam: [
    { k: 'thu', id: '77t', loai: 'js',
      de: 'Viết `async maHoa(khoaHex, chu)` ra đúng dạng của máy chủ: `\'enc:v1:\' + ivHex + \':\' + theHex + \':\' + duLieuHex` (hex chữ thường). `chu` là `null`, `undefined` hay `\'\'` thì trả nguyên. Khoá không dùng được (`khoaDung` có sẵn trả `null`) thì **ném lỗi**, không mã hoá. IV 12 byte ngẫu nhiên **mỗi lần** (`crypto.getRandomValues`). Nhớ: `crypto.subtle.encrypt` trả dữ liệu nối thẻ 16 byte ở **cuối**; phải tách ra. Hàm chấm `thu` mã hoá hai lần rồi xem dạng, mở thử, so hai bản, đếm số byte dữ liệu.',
      mau: CO_SAN_77T + '\n' + ma`
        async function maHoa(khoaHex, chu) {
          const khoa = await crypto.subtle.importKey('raw', hexSangByte(khoaHex), 'AES-GCM', false, ['encrypt']);
          const iv = new Uint8Array(12);
          const ra = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, khoa, new TextEncoder().encode(chu));
          return 'enc:v1:' + byteSangHex(iv) + '::' + byteSangHex(ra);
        }

        thu('${K}', 'Nguyễn Văn An').then(console.log);
      `,
      giai: CO_SAN_77T + '\n' + GIAI_77T + '\n' + ma`
        (async () => {
          console.log(await maHoa('${K}', 'Nguyễn Văn An'));
          console.log(await maHoa('${K}', 'Nguyễn Văn An'));
          console.log(await thu('${K}', 'Nguyễn Văn An'));
        })();
      `,
      giai_thich: 'Bản mẫu có ba lỗi, cả ba đều “chạy được”. IV toàn số 0 và cố định: hai lần mã hoá cùng một tên ra cùng một bản mã, người đọc CSDL thấy ngay hai tin cùng người gửi; tệ hơn, IV lặp với cùng khoá làm GCM mất cả tính bí mật lẫn tính chống sửa. Thẻ không được tách nên phần thẻ rỗng, máy chủ không đọc được. Khoá toàn số 0 vẫn được dùng vui vẻ. Bản đúng kiểm khoá trước, IV mới mỗi lần, tách 16 byte cuối làm thẻ. Để ý `soByte`: 16 byte cho “Nguyễn Văn An”, đúng bằng số byte UTF-8 của tên. Mã hoá không giấu độ dài.',
      goi_y: ['`const iv = crypto.getRandomValues(new Uint8Array(12));`', '`const ra = new Uint8Array(await crypto.subtle.encrypt(...));` rồi `ra.slice(0, ra.length - 16)` là dữ liệu, `ra.slice(ra.length - 16)` là thẻ.', 'Kiểm khoá đầu hàm: `const k = khoaDung(khoaHex); if (!k) throw new Error(\'…\');`'],
      kiem: [
        { goi: 'thu', vao: [K, 'Nguyễn Văn An'], ra: { dungDang: true, moRa: 'Nguyễn Văn An', haiLanKhac: true, soByte: 16 } },
        { goi: 'thu', vao: [K, '0938271645'], ra: { dungDang: true, moRa: '0938271645', haiLanKhac: true, soByte: 10 } },
        { goi: 'thu', vao: [K.toUpperCase(), 'Lê Thị Hoa'], ra: { dungDang: true, moRa: 'Lê Thị Hoa', haiLanKhac: true, soByte: 13 }, bao: 'Khoá viết hoa vẫn là khoá hợp lệ.' },
        { goi: 'maHoa', vao: [K, ''], ra: '' },
        { goi: 'maHoa', vao: [K, null], ra: null, bao: 'Tin ẩn danh: không có gì để mã hoá.' },
        { nem: 'maHoa', vao: [K0, 'Nguyễn Văn An'], bao: 'Khoá toàn số 0: từ chối, không mã hoá.' },
        { nem: 'maHoa', vao: [K.slice(2), 'Nguyễn Văn An'], bao: 'Khoá thiếu ký tự: từ chối.' },
        { nem: 'maHoa', vao: [null, 'Nguyễn Văn An'], bao: 'Không có khoá: từ chối.' }
      ] },
    { k: 'thu', id: '77t2', loai: 'js',
      de: 'Viết `async giaiMa(khoaHex, giaTri)` giống `decrypt()` của máy chủ, và **không bao giờ ném lỗi**. Theo thứ tự: `null`, `undefined`, `\'\'` → trả nguyên; không bắt đầu bằng `\'enc:v1:\'` → dữ liệu cũ, trả nguyên văn; khoá không dùng được → `\'' + THIEU + '\'`; không khớp đúng dạng `enc:v1:` + 24 hex + `:` + 32 hex + `:` + hex (chữ thường) → `\'' + HONG + '\'`; giải mã thất bại (sai khoá, bị sửa) → cùng câu đó. Web Crypto cần dữ liệu **nối** thẻ ở cuối. Các bản mã trong ca kiểm do `node:crypto` tạo ra.',
      mau: CO_SAN + '\n' + ma`
        async function giaiMa(khoaHex, giaTri) {
          const [, , iv, the, du] = giaTri.split(':');
          const khoa = await crypto.subtle.importKey('raw', hexSangByte(khoaHex), 'AES-GCM', false, ['decrypt']);
          const ro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexSangByte(iv) }, khoa, hexSangByte(du + the));
          return new TextDecoder().decode(ro);
        }

        giaiMa('${K}', '${BM_TEN}').then(console.log);
      `,
      giai: CO_SAN + '\n' + GIAI_77T2 + '\n' + ma`
        (async () => {
          console.log(await giaiMa('${K}', '${BM_TEN}'));
          console.log(await giaiMa('${K2}', '${BM_TEN}'));
          console.log(await giaiMa('${K}', '${BM_SUA_DU}'));
        })();
      `,
      giai_thich: 'Bản mẫu mở đúng bản mã đúng khoá, và ném lỗi với mọi thứ khác: một hồ sơ cũ chưa mã hoá, một dòng bị sửa, hay khoá vừa đổi là cả trang danh sách của cán bộ sập theo. Bản đúng phân loại trước rồi mới giải mã, bắt mọi lỗi, và trả một câu cố định không lộ gì. Hai ca “bị sửa” cho thấy thẻ xác thực làm việc: đổi **một** ký tự hex ở phần dữ liệu hay phần thẻ là giải mã thất bại hẳn, chứ không ra một cái tên hơi khác.',
      goi_y: ['Kiểm dạng bằng một biểu thức: `/^enc:v1:([0-9a-f]{24}):([0-9a-f]{32}):([0-9a-f]+)$/`.', 'Web Crypto: `hexSangByte(duLieu + the)`, IV là `hexSangByte(iv)`.', 'Bọc phần `importKey` và `decrypt` trong `try { … } catch { return \'' + HONG + '\'; }`.'],
      kiem: [
        { goi: 'giaiMa', vao: [K, BM_TEN], ra: 'Nguyễn Văn An' },
        { goi: 'giaiMa', vao: [K, BM_SDT], ra: '0938271645' },
        { goi: 'giaiMa', vao: [K.toUpperCase(), BM_TEN], ra: 'Nguyễn Văn An' },
        { goi: 'giaiMa', vao: [K, 'du lieu cu chua ma hoa'], ra: 'du lieu cu chua ma hoa', bao: 'Hồ sơ cũ: trả nguyên văn.' },
        { goi: 'giaiMa', vao: [K2, BM_TEN], ra: HONG, bao: 'Sai khoá.' },
        { goi: 'giaiMa', vao: [K, BM_SUA_DU], ra: HONG, bao: 'Sửa một ký tự phần dữ liệu.' },
        { goi: 'giaiMa', vao: [K, BM_SUA_THE], ra: HONG, bao: 'Sửa một ký tự phần thẻ.' },
        { goi: 'giaiMa', vao: [K0, BM_TEN], ra: THIEU },
        { goi: 'giaiMa', vao: [K, 'enc:v1:abc'], ra: HONG, bao: 'Sai dạng.' },
        { goi: 'giaiMa', vao: [K, ''], ra: '' },
        { goi: 'giaiMa', vao: [K, null], ra: null }
      ] },
    { k: 'tu-luan', id: '77v', de: 'Một người đề xuất: “Để cán bộ tìm được mọi tin của cùng một số điện thoại, ta mã hoá số điện thoại với IV **cố định**. Cùng số thì ra cùng bản mã, cứ `WHERE sender_phone = ?` là xong.” Viết 6–10 dòng: đề xuất này phá vỡ những gì (về GCM và về mô hình đe doạ), và nên làm thế nào để vẫn tìm được theo số.',
      goi_y: 'IV lặp với cùng khoá: GCM lộ quan hệ giữa các bản rõ và mất khả năng chống sửa (rèn được thẻ). Về mô hình đe doạ: cùng bản mã nghĩa là ai đọc CSDL cũng nhóm được mọi tin của một người, kể cả khi không có khoá; nếu một tin trong nhóm có tên thì cả nhóm lộ. Cách đúng: giữ mã hoá với IV ngẫu nhiên, thêm cột HMAC-SHA256 có pepper, tách miền riêng cho việc tìm kiếm ([[76]]); chỉ cán bộ có quyền mới được tìm, và lượt tìm được ghi nhật ký ([[84]]).' }
  ],
  kiem: [
    { id: '77a', hoi: 'Trong AES-256-GCM, thành phần nào phải giữ bí mật?', chon: ['IV', 'Thẻ xác thực', 'Chỉ khoá', 'Cả ba'], dung: 2, giai: 'IV và thẻ lưu ngay cạnh bản mã.' },
    { id: '77b', hoi: 'Vì sao IV phải ngẫu nhiên mỗi lần mã hoá?', chon: ['Lặp IV với cùng khoá làm lộ quan hệ giữa các bản rõ và cho rèn được thẻ', 'Cho bản mã ngắn hơn', 'Để giải mã nhanh hơn', 'Vì IV là khoá phụ'], dung: 0, giai: 'Lỗi nặng nhất với GCM.' },
    { id: '77c', hoi: 'Ai đó sửa một ký tự hex trong bản mã lưu ở CSDL. `decrypt()` trả gì?', chon: ['Một cái tên hơi khác', 'Chuỗi rỗng', 'Bản mã nguyên văn', 'Câu báo dữ liệu hỏng: thẻ xác thực không khớp'], dung: 3, giai: 'Đó là việc của thẻ.' },
    { id: '77d', hoi: 'Lúc viết bài, máy chủ có `ENCRYPTION_KEY` sai dạng thì làm gì?', chon: ['Không khởi động', 'Vẫn chạy, từ chối tin có danh tính bằng 503, vẫn nhận tin ẩn danh', 'Lưu tên chữ trần', 'Tự tạo khoá mới'], dung: 1, giai: 'Tắt hẳn thì cắt luôn kênh ẩn danh.' },
    { id: '77e', hoi: 'Bản mã của “Lê Thị Hoa” và của “Nguyễn Thị Minh Khai” lộ ra điều gì?', chon: ['Không gì cả', 'Độ dài tên (tính theo byte)', 'Chữ cái đầu', 'Khoá'], dung: 1, giai: 'GCM không giấu độ dài.' },
    { id: '77f', hoi: 'Vì sao dự án rút khoá con bằng HKDF thay vì thêm biến môi trường mới cho mỗi việc?', chon: ['HKDF nhanh hơn', 'Vì biến môi trường bị giới hạn số lượng', 'Vì khoá con ngắn hơn', 'Mỗi biến bắt buộc mới là thêm một cách làm máy chủ hỏng; khoá con vẫn tách bạch từng việc'], dung: 3, giai: 'Một khoá một việc, không thêm chỗ cấu hình sai.' },
    { id: '77g', hoi: 'Giá trị trong cột `sender_name` không bắt đầu bằng `enc:v1:`. `decrypt()` làm gì?', chon: ['Trả nguyên văn: dữ liệu cũ từ trước khi có mã hoá', 'Ném lỗi', 'Trả null', 'Mã hoá lại'], dung: 0, giai: 'Tương thích ngược; hàm khoá con thì trả null.' },
    { id: '77h', hoi: 'Muốn tìm mọi tin của một số điện thoại mà cột số đã mã hoá với IV ngẫu nhiên. Cách đúng?', chon: ['Đổi sang IV cố định', 'Giải mã cả bảng rồi lọc', 'Thêm cột HMAC có pepper, tách miền, và tìm theo cột đó', 'Bỏ mã hoá cột số'], dung: 2, giai: '[[76]].' }
  ],
  them: [
    { k: 'thu', id: '77u', loai: 'js', cao: true,
      de: 'Viết `async khoaCon(gocHex, mucDich)` rút khoá con 32 byte, dạng hex, **giống hệt** `crypto.hkdfSync(\'sha256\', goc, Buffer.alloc(0), \'hop-thu-an-ninh-so/\' + mucDich, 32)` của máy chủ. Web Crypto: `importKey(\'raw\', …, \'HKDF\', false, [\'deriveBits\'])` rồi `deriveBits({ name: \'HKDF\', hash: \'SHA-256\', salt: new Uint8Array(0), info: … }, khoá, 256)`. Kiểm theo thứ tự: `mucDich` không phải chuỗi khớp `/^[a-z0-9_]+$/` → **ném lỗi** (kể cả khi không có khoá); khoá gốc không dùng được (`khoaDung`) → trả `null`.',
      mau: CO_SAN + '\n' + ma`
        async function khoaCon(gocHex, mucDich) {
          const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(gocHex + mucDich));
          return byteSangHex(b);
        }

        khoaCon('${K}', 'sdt_phien_ma').then(console.log);
      `,
      giai: CO_SAN + '\n' + GIAI_77U + '\n' + ma`
        (async () => {
          console.log(await khoaCon('${K}', 'sdt_phien_ma'));
          console.log(await khoaCon('${K}', 'thong_bao_day'));
        })();
      `,
      giai_thich: 'Bản mẫu “rút khoá” bằng cách băm chuỗi hex của khoá gốc ghép tên mục đích: tự chế, không khớp máy chủ, ghép liền không phân cách, và nhận mọi tên mục đích kể cả khi khoá gốc là toàn số 0. HKDF là cách chuẩn: tách “trích” và “mở rộng”, nhãn `info` riêng từng việc. Ca khoá viết hoa cho cùng kết quả vì khoá là **byte**, không phải chuỗi chữ; bản mẫu băm chuỗi chữ nên ra khác.',
      goi_y: ['Kiểm `mucDich` ở dòng đầu tiên, trước cả khoá.', '`info: new TextEncoder().encode(\'hop-thu-an-ninh-so/\' + mucDich)`', '`deriveBits` trả `ArrayBuffer` 32 byte: đổi sang hex bằng `byteSangHex`.'],
      kiem: [
        { goi: 'khoaCon', vao: [K, 'sdt_phien_ma'], ra: 'eecffed5486233e9d7f90824e0d2d9e80ffe3724889a31ef1b29d66002d3468c' },
        { goi: 'khoaCon', vao: [K, 'thong_bao_day'], ra: 'a58f3924a9abc60aa15fd3ecd3f1122f834f2794f641f43cf0eb31446ae15d35', bao: 'Cùng khoá gốc, mục đích khác: khoá con khác hẳn.' },
        { goi: 'khoaCon', vao: [K2, 'sdt_phien_ma'], ra: '3b5667a34fa0c366863d33d5aa700c3b082535db8a25a211cdb58cbcf0180621' },
        { goi: 'khoaCon', vao: [K.toUpperCase(), 'sdt_phien_ma'], ra: 'eecffed5486233e9d7f90824e0d2d9e80ffe3724889a31ef1b29d66002d3468c', bao: 'Khoá là byte: viết hoa hay thường như nhau.' },
        { goi: 'khoaCon', vao: [K0, 'sdt_phien_ma'], ra: null },
        { nem: 'khoaCon', vao: [K, 'Sdt_Phien'], bao: 'Chữ hoa trong tên mục đích: sai dạng.' },
        { nem: 'khoaCon', vao: [K, 'a/b'], bao: 'Dấu / trong tên làm nhãn mơ hồ.' },
        { nem: 'khoaCon', vao: [K0, 'a b'], bao: 'Tên sai dạng thì báo lỗi trước, dù không có khoá.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: SubtleCrypto.encrypt() (AES-GCM)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/encrypt', loai: 'doc' },
      { ten: 'MDN: SubtleCrypto.deriveBits() (HKDF)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits', loai: 'doc' },
      { ten: 'OWASP: Cryptographic Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'YouTube: AES-GCM explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=AES+GCM+authenticated+encryption+explained', loai: 'video' }
    ] }
  ]
};
