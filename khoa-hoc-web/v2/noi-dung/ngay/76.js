'use strict';
const { ma } = require('../../cong-cu');

const CO_SAN_76T = ma`
  // ---- có sẵn, giữ nguyên ----
  async function sha256Hex(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_76T = ma`
  async function doNguoc(bamHex, dau, soChu) {
    const het = 10 ** soChu;
    for (let i = 0; i < het; i++) {
      const thu = dau + String(i).padStart(soChu, '0');
      if ((await sha256Hex(thu)) === bamHex) return thu;
    }
    return null;
  }
`;

const GIAI_76T2 = ma`
  async function bamRieng(pepper, mien, loai, v) {
    const p = typeof pepper === 'string' ? pepper.trim() : '';
    if (p.length < 32) throw new Error('pepper chưa đặt hoặc quá ngắn');
    const ten = /^[a-z0-9-]+$/;
    if (!ten.test(mien) || !ten.test(loai)) throw new Error('tên miền, tên loại sai dạng');
    const enc = new TextEncoder();
    const khoa = await crypto.subtle.importKey('raw', enc.encode(p), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const chu = await crypto.subtle.sign('HMAC', khoa, enc.encode(mien + ':' + loai + ':' + String(v)));
    return [...new Uint8Array(chu)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
`;

const NAP_76U = ma`
  CREATE TABLE tin_gui (id INTEGER PRIMARY KEY, ip_bam TEXT NOT NULL, an_danh INTEGER NOT NULL, gio TEXT NOT NULL);
  INSERT INTO tin_gui VALUES
    (1, 'a1b2c3d4e5f60718', 0, '2026-03-02 08:15'),
    (2, '9f8e7d6c5b4a3921', 1, '2026-03-02 08:40'),
    (3, '77aa88bb99cc00dd', 1, '2026-03-02 09:10'),
    (4, '9f8e7d6c5b4a3921', 1, '2026-03-03 08:30'),
    (5, 'c0ffee1234567890', 1, '2026-03-02 10:55'),
    (6, 'a1b2c3d4e5f60718', 1, '2026-03-02 08:50');
  CREATE TABLE xin_ma (khoa TEXT NOT NULL, sdt_bam TEXT NOT NULL, gio TEXT NOT NULL);
  INSERT INTO xin_ma VALUES
    ('ip-gio:9f8e7d6c', '4f1c09ab', '2026-03-02 08:05'),
    ('ip-gio:77aa88bb', 'b27e5d10', '2026-03-02 11:20'),
    ('ip-gio:c0ffee12', 'e83a6f2c', '2026-03-02 10:02'),
    ('ip-gio:a1b2c3d4', '0d44c9e1', '2026-03-02 08:01'),
    ('ip-gio:5e5e5e5e', '9a9a1b1b', '2026-03-02 08:30'),
    ('ip-gio:9f8e7d6c', '4f1c09ab', '2026-03-03 14:00');
`;

const P = 'hat-tieu-vi-du-chi-de-hoc-khong-dung-that-2026';
const H = {
  sdt: 'b7b63741f46b7736375f526bd03106796a4980597858fc83ea286aa4423d441d',
  ip: '96e5bd7355c2f6fc3c0a03703cc4d75ef90ee1c328cbce5ad10c0058d572c9ee',
  ipKhac: '502ff577f0e9360ca8e0321fc533656740dd52927737cd13efccb3841d48573e',
  ip6: 'be0de5bb2e3089a17f1342c23959523892ecbb298fe3a692233e4bde811b2f7b'
};

module.exports = {
  n: 76,
  muc_tieu: [
    'Giải thích vì sao băm trần một số điện thoại, một mã PIN, một địa chỉ IP thì dò ngược được, và tự dò thử',
    'Phân biệt muối và pepper; biết chỗ nào cần băm cố định (để đếm, để tìm) và chỗ nào cần băm chậm có muối',
    'Viết HMAC-SHA256 có pepper và tách miền bằng Web Crypto, thiếu pepper thì từ chối',
    'Thấy tận mắt hai bảng dùng chung một bản băm bị JOIN nối lại như thế nào'
  ],
  hoc: [
    { k: 'p', t: 'Máy chủ cần biết “số này đã xin mấy mã trong giờ”, “mạng này gửi mấy tin”, “tin này có trùng tin trước không”. Muốn trả lời, nó chỉ cần **so bằng nhau**, không cần biết số thật là gì. Có ba cách cất một giá trị:' },
    { k: 'bang', dau: ['Cách cất', 'Đọc lại được?', 'So bằng nhau được?', 'Dùng cho'], dong: [
      ['Chữ trơn', 'Có, ai lấy được CSDL cũng đọc', 'Có', 'Thứ không nhạy cảm'],
      ['Mã hoá (AES-GCM, [[77]])', 'Có, nếu có khoá', 'Không trực tiếp (cùng giá trị mã hoá hai lần ra hai chuỗi khác)', 'Họ tên, số điện thoại để cán bộ liên hệ lại'],
      ['Băm', 'Không', 'Có, nếu cùng cách băm', 'Đếm lượt, chặn trùng, so mật khẩu']
    ] },
    { k: 'p', t: 'Hôm nay là hàng thứ ba: **lưu dấu mà không lưu thật**. Băm là hàm một chiều: từ dấu không tính ngược ra giá trị. Nhưng “không tính ngược được” khác “không đoán ra được”.' },

    { k: 'h', t: 'Băm trần thua khi miền giá trị nhỏ' },
    { k: 'p', t: 'Kẻ có bản băm không cần tính ngược. Họ **thử hết** mọi giá trị có thể, băm từng cái, so với dấu. Số di động Việt Nam có 10 chữ số với đầu số cố định, nên số khả năng chỉ cỡ trăm triệu. Mã PIN 6 chữ số: một triệu. Địa chỉ IPv4: hơn bốn tỉ. Với máy tính, cả ba đều nhỏ.' },
    { k: 'p', t: 'Dự án từng trả giá cho điều này. Chú thích trong `server/src/lib/crypto.js` kể lại:' },
    { k: 'ma', ngon: 'js', t: ma`
      /* ===== BĂM ĐỊNH DANH — CÓ PEPPER =====
         Pepper nằm ở biến môi trường, KHÔNG nằm trong database -> lộ database vẫn
         không dò ngược được.

         Đây là điểm khác biệt then chốt so với SHA-256 trần dùng trước đây: miền giá
         trị SĐT di động Việt Nam chỉ khoảng 10^8, dựng bảng tra ngược toàn bộ mất vài
         phút trên laptop. Nghĩa là cột sender_phone_hash đã PHÁ VỠ HOÀN TOÀN lớp
         AES-256-GCM của cột sender_phone nằm ngay bên cạnh. */
    ` },
    { k: 'canh', t: 'Câu cuối đáng nhớ: một cột băm yếu nằm **cạnh** một cột mã hoá mạnh thì kẻ tấn công đi đường cột yếu. Mã hoá tốt tới đâu cũng vô ích nếu có một bản sao khác của cùng dữ liệu được che kém hơn. Soát bảo mật là soát **mọi** chỗ một giá trị đi qua: cột băm, nhật ký, bộ đếm, bản sao lưu.' },

    { k: 'h', t: 'HMAC và pepper' },
    { k: 'p', t: 'Cách chữa: trộn vào một **bí mật** mà CSDL không có. Kẻ chỉ lấy được CSDL thì không thử được, vì mỗi lần thử cần bí mật đó. Bí mật dùng chung cho mọi giá trị, cất ở biến môi trường, gọi là **pepper** (hạt tiêu). Hàm trộn chuẩn là **HMAC**:' },
    { k: 'ma', ngon: 'js', t: ma`
      let cachedPepper;
      function getPepper() {
        if (cachedPepper !== undefined) return cachedPepper;
        const p = (process.env.HASH_PEPPER || '').trim();
        if (p.length < 32) {
          throw new Error(
            'HASH_PEPPER chưa đặt hoặc quá ngắn (cần tối thiểu 32 ký tự). ' +
            'Tạo: openssl rand -hex 32'
          );
        }
        cachedPepper = p;
        return cachedPepper;
      }

      /** Băm một định danh (SĐT, email, IP) theo cách KHÔNG dò ngược được. */
      export function hashIdentifier(value) {
        return crypto.createHmac('sha256', getPepper())
                     .update(String(value ?? ''))
                     .digest('hex');
      }
    ` },
    { k: 'ds', t: [
      '**Thiếu hay ngắn thì ném lỗi**, không băm với khoá rỗng. Băm với khoá rỗng vẫn ra một chuỗi trông rất thật, và mọi thứ chạy tiếp ở chế độ yếu mà không ai biết. “Fail-safe, không fail-open.”',
      '**Đọc một lần rồi nhớ.** Không đọc lại biến môi trường ở mỗi yêu cầu.',
      '**Lời nhắn lỗi chỉ cách tạo khoá** (`openssl rand -hex 32`; cấu hình thiếu là dừng, [[65]]), không in giá trị khoá.',
      '**Vì sao HMAC mà không phải `sha256(pepper + giá_trị)`?** HMAC là cấu trúc chuẩn cho “băm có khoá”. Ghép chuỗi rồi băm bằng SHA-256 dính kiểu tấn công **nối dài** (length extension): biết dấu của `bí_mật + m` thì tính được dấu của `bí_mật + m + phần_thêm` mà không cần bí mật. Với dấu dùng làm vé hay chữ ký, đó là lỗ hổng. Dùng HMAC thì khỏi phải nhớ chuyện ấy.'
    ] },
    { k: 'luat', t: 'Pepper che được khi **chỉ** CSDL bị lộ. Lộ cả CSDL lẫn biến môi trường thì trở lại như băm trần: kẻ tấn công có pepper, cứ thế thử hết. Vì vậy pepper không nằm trong CSDL, không nằm trong bản sao lưu CSDL, và không vào biến `VITE_*` (“Không đặt secret vào biến `VITE_*`.”).' },

    { k: 'h', t: 'Muối khác pepper' },
    { k: 'bang', dau: ['', 'Muối (salt)', 'Pepper'], dong: [
      ['Là gì', 'Chuỗi ngẫu nhiên **riêng từng dòng**', '**Một** bí mật chung cho mọi dòng'],
      ['Cất ở đâu', 'Ngay cạnh bản băm, trong CSDL', 'Ngoài CSDL (biến môi trường)'],
      ['Cùng giá trị băm hai lần', 'Ra hai dấu khác nhau', 'Ra cùng một dấu'],
      ['Chặn được', 'Bảng tra sẵn; một lần thử không dùng được cho nhiều dòng', 'Kẻ chỉ có CSDL không thử được gì'],
      ['Dùng cho', 'Mật khẩu, mã PIN: chỉ cần so một dòng đã biết', 'Định danh cần **đếm, tìm**: số điện thoại, IP, mã thiết bị']
    ] },
    { k: 'p', t: 'Muốn đếm “số này xin mấy mã” thì cùng một số phải ra **cùng một dấu**, nên không dùng muối riêng từng dòng được. Ngược lại, kiểm mã PIN thì đã biết đúng dòng cần so, nên dùng muối và băm **chậm** (scrypt, bcrypt). Tệp `server/src/lib/bam-pin.js` băm PIN phòng trao đổi bằng scrypt với muối 16 byte, và nói rõ giới hạn của chính nó:' },
    { k: 'ma', ngon: 'js', t: ma`
      * ĐỘ KHÓ GIỮ NGUYÊN: N = 2^14, r = 8 tốn ~82 ms/lần (bcrypt cost 10: ~83 ms), lại
      * tốn 16 MB bộ nhớ mỗi lần nên dò hàng loạt bằng card đồ hoạ khó hơn. PIN chỉ có
      * 6 chữ số — lớp chặn chính vẫn là giới hạn số lần thử ở route mở phòng; băm chậm
      * là để lỡ lộ bảng thì không dò ra ngay.
    ` },
    { k: 'p', t: 'Mã xác minh 6 số gửi qua tin nhắn cũng cất bằng `bamPin(ma)`, sống vài phút, và bị huỷ sau vài lần nhập sai ([[78]], [[82]]). Một triệu khả năng thì băm chậm cỡ nào cũng chỉ **làm chậm**; thứ thật sự chặn là đếm lần thử (đếm atomic, [[72]]). Kiểm PIN dùng `crypto.timingSafeEqual`: so hai chuỗi byte mất cùng một thời gian dù sai ở byte đầu hay byte cuối, để không ai đo thời gian trả lời mà đoán dần.' },

    { k: 'h', t: 'Tách miền: cùng giá trị, khác chỗ dùng, khác dấu' },
    { k: 'p', t: 'Có pepper rồi vẫn còn một đường rò, lần này từ **bên trong**. Nếu bảng tin gửi lưu `băm(IP)`, và bộ đếm gửi mã cũng lưu `băm(IP)` cạnh `băm(số điện thoại)`, thì người đọc được CSDL (cán bộ tha hoá, mối đe doạ 2) chỉ cần một câu JOIN: tin ẩn danh → IP → người xin mã cùng giờ → số điện thoại. Không cần pepper, vì hai dấu đã bằng nhau sẵn. `server/src/routes/xac-minh-sdt.js` chặn đường đó:' },
    { k: 'ma', ngon: 'js', t: ma`
      /* BĂM RIÊNG CHO TÍNH NĂNG NÀY. Không dùng chung bản băm với submissions
         (ip_address, sender_phone_hash): dùng chung thì người đọc được CSDL nối
         "IP của một tin ẩn danh" -> bộ đếm gửi mã cùng giờ -> số điện thoại (mô hình
         đe doạ #2). Băm khác miền thì hai bảng không có cột nào trùng nhau. */
      const bamRieng = (loai, v) => hashIdentifier(\`xac-minh-sdt:\${loai}:\${v}\`);
    ` },
    { k: 'ds', t: [
      '**Tiền tố** `xac-minh-sdt:ip:` làm cùng một IP ra dấu khác hẳn dấu ở bảng tin gửi. Không có cột nào để JOIN.',
      '**Loại trong cùng tính năng cũng tách**: `sdt`, `ip`, `phieu`, `ve`, `tb` (thiết bị). Một chuỗi tình cờ vừa là số điện thoại vừa là mã phiếu cũng không ra cùng dấu.',
      '`server/src/lib/lan-gui.js` làm y như vậy với `lan-gui:`, `lan-gui-pin:`, `lan-gui-dau:`.',
      '**Dấu phân cách phải không mơ hồ.** Nếu tên loại được chứa dấu `:` thì miền `a` loại `b:c` và miền `a:b` loại `c` ghép ra cùng một chuỗi. Tên miền, tên loại chỉ nên là chữ thường, số, gạch ngang (allow-list).',
      '**Cắt ngắn không phải tách miền.** Khoá bộ đếm dùng `.slice(0, 32)` (32 ký tự hex là 128 bit, đủ để không trùng) cho vừa cột. Nhưng nếu bản đầy đủ nằm ở bảng khác, người đọc vẫn nối được bằng cách cắt bản đó cho bằng. Bài nâng cao hôm nay cho bạn làm đúng việc ấy.'
    ] },

    { k: 'h', t: 'Chọn cách cất' },
    { k: 'bang', dau: ['Giá trị', 'Cách cất', 'Vì sao'], dong: [
      ['Mật khẩu cán bộ', 'bcrypt, muối riêng ([[63]])', 'Chỉ cần so; băm chậm làm dò khó'],
      ['PIN phòng, mã xác minh 6 số', 'scrypt, muối riêng + đếm lần thử', 'Miền nhỏ: chặn chính là đếm'],
      ['SĐT, IP, mã thiết bị để đếm, chặn', 'HMAC-SHA256 + pepper + tách miền', 'Phải ra cùng dấu để tìm; không nối được giữa các bảng'],
      ['Họ tên, SĐT để liên hệ lại', 'AES-256-GCM ([[77]])', 'Phải đọc lại được'],
      ['Thứ không cần', 'Không cất', 'Không có thì không lộ được']
    ] },
    { k: 'canh', t: 'Đổi pepper là mọi dấu cũ thành vô nghĩa: chặn trùng, đếm lượt, danh sách theo số đều không nhận ra giá trị cũ, và không tính lại được vì không còn giá trị thật. Tài liệu triển khai dặn: “Ba khoá `JWT_SECRET`, `ENCRYPTION_KEY`, `HASH_PEPPER` phải chép y nguyên” khi chuyển máy. Mất `ENCRYPTION_KEY` thì còn nặng hơn: mất danh tính đã lưu.' },
    { k: 'du-an', t: 'Liệt kê mọi tiền tố miền: `grep -rnE "hashIdentifier\\(.[a-z-]+:" server/src`. Rồi đọc `bamRieng` được gọi với những loại nào: `grep -n "bamRieng(\'" server/src/routes/xac-minh-sdt.js`. Với mỗi loại, tự hỏi: giá trị này còn được băm ở bảng nào khác không? Nếu có, hai dấu có khác nhau không?' }
  ],
  lam: [
    { k: 'thu', id: '76t', loai: 'js',
      de: 'Đóng vai kẻ lấy được một cột băm SHA-256 **trần**. Viết `async doNguoc(bamHex, dau, soChu)`: thử mọi chuỗi `dau` + một số có đúng `soChu` chữ số (từ `0…0` tới `9…9`, **giữ số 0 ở đầu**), băm bằng `sha256Hex` có sẵn, trả chuỗi khớp; thử hết mà không khớp thì trả `null`. Ca kiểm có số điện thoại (thử 1000 số cuối) và một mã PIN 3 số.',
      mau: CO_SAN_76T + '\n' + ma`
        async function doNguoc(bamHex, dau, soChu) {
          for (let i = 0; i < 10 ** soChu; i++) {
            const thu = dau + i;
            if ((await sha256Hex(thu)) === bamHex) return thu;
          }
        }

        doNguoc('c7312f975b2d9b42e655d692fe14fe883711672e2ae8cd091b8bb3766f973599', '0938271', 3).then(console.log);
      `,
      giai: CO_SAN_76T + '\n' + GIAI_76T + '\n' + ma`
        const batDau = Date.now();
        doNguoc('c7312f975b2d9b42e655d692fe14fe883711672e2ae8cd091b8bb3766f973599', '0938271', 3).then((so) => {
          console.log(so, 'sau', Date.now() - batDau, 'ms');
        });
      `,
      giai_thich: 'Bản mẫu ghép `dau + i`: với `i = 7` nó thử `7` chứ không thử `007`, nên mọi giá trị có số 0 ở đầu phần đuôi bị bỏ sót. Thử không ra thì nó trả `undefined` thay vì `null`. Chạy lời giải và xem số mili giây in ra: một nghìn lần băm trong trình duyệt chỉ là chớp mắt. Trăm triệu số di động là gấp trăm nghìn lần, vẫn chỉ là chuyện vài phút với một chương trình viết cho nhanh. Bài học: băm trần không che được giá trị thuộc miền nhỏ.',
      goi_y: ['`String(i).padStart(soChu, \'0\')`: giữ số 0 ở đầu.', 'Nhớ `await` khi gọi `sha256Hex`.', 'Ra khỏi vòng lặp mà chưa `return` thì `return null`.'],
      kiem: [
        { goi: 'doNguoc', vao: ['c7312f975b2d9b42e655d692fe14fe883711672e2ae8cd091b8bb3766f973599', '0938271', 3], ra: '0938271645' },
        { goi: 'doNguoc', vao: ['629f4cf9337b0d0c76f305d860f98894cfa8c279516b425747514ca8710deb97', '', 3], ra: '007', bao: 'Mã PIN 007: phải giữ số 0 ở đầu.' },
        { goi: 'doNguoc', vao: ['c7312f975b2d9b42e655d692fe14fe883711672e2ae8cd091b8bb3766f973599', '093827164', 1], ra: '0938271645' },
        { goi: 'doNguoc', vao: ['d99c7a104575ba7f7ec183dc043b8d1c44ebc2c0acc34869bd00fb2e851c8122', '0938271', 3], ra: null, bao: 'Không nằm trong khoảng thử: trả null.' }
      ] },
    { k: 'thu', id: '76t2', loai: 'js',
      de: 'Viết `async bamRieng(pepper, mien, loai, v)` trả HMAC-SHA256 dạng hex (chữ thường) của chuỗi `mien + \':\' + loai + \':\' + String(v)`, khoá là `pepper` đã cắt khoảng trắng hai đầu (byte UTF-8). Dùng `crypto.subtle.importKey(\'raw\', …, { name: \'HMAC\', hash: \'SHA-256\' }, false, [\'sign\'])` rồi `crypto.subtle.sign(\'HMAC\', …)`. **Từ chối** (ném lỗi) khi: `pepper` không phải chuỗi, hay cắt xong ngắn hơn 32 ký tự; `mien` hay `loai` không khớp `/^[a-z0-9-]+$/`.',
      mau: ma`
        async function bamRieng(pepper, mien, loai, v) {
          const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pepper + mien + loai + v));
          return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
        }

        bamRieng('${P}', 'xac-minh-sdt', 'ip', '203.0.113.10').then(console.log);
      `,
      giai: GIAI_76T2 + '\n' + ma`
        const P = '${P}';
        (async () => {
          console.log(await bamRieng(P, 'xac-minh-sdt', 'ip', '203.0.113.10'));
          console.log(await bamRieng(P, 'gui-tin', 'ip', '203.0.113.10'));
        })();
      `,
      giai_thich: 'Bản mẫu ghép pepper vào chuỗi rồi băm SHA-256: không phải HMAC, nên ra dấu khác hẳn, và dính kiểu tấn công nối dài. Nó cũng ghép liền không dấu phân cách (`xac-minh-sdt` + `ip` + … không phân biệt được với `xac-minh-sdtip` + …), và với pepper ngắn hay thiếu thì vẫn vui vẻ trả một dấu trông rất thật. Bản đúng từ chối trước khi băm. Chạy lời giải: cùng một IP, hai miền, hai dấu không liên quan gì nhau.',
      goi_y: ['`const p = typeof pepper === \'string\' ? pepper.trim() : \'\';` rồi kiểm `p.length < 32`.', '`const khoa = await crypto.subtle.importKey(\'raw\', new TextEncoder().encode(p), { name: \'HMAC\', hash: \'SHA-256\' }, false, [\'sign\']);`', 'Kết quả `sign` là `ArrayBuffer`: đổi sang hex như `sha256Hex` ở bài trước.'],
      kiem: [
        { goi: 'bamRieng', vao: [P, 'xac-minh-sdt', 'sdt', '0938271645'], ra: H.sdt },
        { goi: 'bamRieng', vao: [P, 'xac-minh-sdt', 'ip', '203.0.113.10'], ra: H.ip },
        { goi: 'bamRieng', vao: [P, 'gui-tin', 'ip', '203.0.113.10'], ra: H.ipKhac, bao: 'Cùng IP, miền khác: dấu khác.' },
        { goi: 'bamRieng', vao: ['  ' + P + '\n', 'xac-minh-sdt', 'ip', '203.0.113.10'], ra: H.ip, bao: 'Khoảng trắng hai đầu pepper bị cắt.' },
        { goi: 'bamRieng', vao: [P, 'xac-minh-sdt', 'ip', '2001:db8::7'], ra: H.ip6, bao: 'Giá trị chứa dấu : vẫn được: chỉ tên miền, tên loại bị kiểm.' },
        { nem: 'bamRieng', vao: ['ngan-qua', 'xac-minh-sdt', 'ip', '203.0.113.10'], bao: 'Pepper ngắn: từ chối, không băm.' },
        { nem: 'bamRieng', vao: [null, 'xac-minh-sdt', 'ip', '203.0.113.10'], bao: 'Thiếu pepper: từ chối.' },
        { nem: 'bamRieng', vao: [P, 'xac-minh-sdt', 'ip:x', '203.0.113.10'], bao: 'Tên loại chứa dấu : làm ranh giới mơ hồ.' }
      ] },
    { k: 'tu-luan', id: '76v', de: 'Một sáng, người vận hành phát hiện tệp `.env` của máy chủ người dân bị chép ra ngoài (có `HASH_PEPPER`), còn CSDL thì không. Có nên đổi `HASH_PEPPER` ngay không? Đổi thì cái gì hỏng, hỏng bao lâu, và có cứu được dấu cũ không? Không đổi thì rủi ro là gì? Viết 6–10 dòng, kết bằng quyết định của bạn và đánh đổi đã chấp nhận.',
      goi_y: 'Pepper lộ mà CSDL chưa lộ: chưa ai dò được gì, nhưng chỉ còn một lớp, lần lộ CSDL sau là dò ngược ngay. Đổi pepper: mọi dấu cũ thành vô nghĩa. Bộ đếm lượt sống ngắn (giờ, ngày) nên chỉ “quên” một lúc rồi tự đúng lại. Chặn trùng, danh sách theo số, cột băm số điện thoại thì mất lịch sử. Tin có danh tính còn số đã mã hoá, có `ENCRYPTION_KEY` thì giải ra rồi băm lại bằng pepper mới; tin ẩn danh không có giá trị thật nên không cứu được, và **không nên** cứu. Quyết định hợp lý: đổi, chấp nhận mất lịch sử chặn trùng; đồng thời tìm vì sao `.env` lộ, vì `JWT_SECRET` và `ENCRYPTION_KEY` thường nằm cùng tệp.' }
  ],
  kiem: [
    { id: '76a', hoi: 'Vì sao băm SHA-256 trần một số điện thoại không che được số?', chon: ['SHA-256 đã bị phá', 'Miền giá trị nhỏ: thử hết mọi số, băm từng số rồi so', 'Bản băm quá dài', 'Bản băm giải mã được bằng khoá công khai'], dung: 1, giai: 'Không cần tính ngược; thử hết là đủ.' },
    { id: '76b', hoi: 'Muối và pepper khác nhau ở đâu?', chon: ['Muối ngẫu nhiên riêng từng dòng, cất cạnh bản băm; pepper là một bí mật chung, cất ngoài CSDL', 'Pepper dài hơn muối', 'Pepper cất trong CSDL, muối cất ở biến môi trường', 'Không khác, hai tên của một thứ'], dung: 0, giai: 'Hai thứ chặn hai kiểu tấn công khác nhau.' },
    { id: '76c', hoi: 'Vì sao băm số điện thoại để đếm lượt xin mã thì không dùng muối riêng từng dòng?', chon: ['Muối làm chậm', 'Muối bị luật cấm', 'Muối tốn chỗ', 'Cùng một số phải ra cùng một dấu thì mới đếm, tìm được'], dung: 3, giai: 'Muối riêng từng dòng thì mỗi lần băm một dấu khác.' },
    { id: '76d', hoi: '`bamRieng(\'ip\', ip)` thêm tiền tố `xac-minh-sdt:ip:` trước khi băm để làm gì?', chon: ['Cho nhật ký dễ đọc', 'Để băm nhanh hơn', 'Cùng một IP băm ở hai bảng ra hai dấu khác nhau, không JOIN nối được', 'Để dấu ngắn hơn'], dung: 2, giai: 'Chặn cán bộ tha hoá nối tin ẩn danh với số điện thoại.' },
    { id: '76e', hoi: 'CSDL bị lộ nhưng `HASH_PEPPER` thì không. Kẻ có cột băm số điện thoại (HMAC + pepper) làm được gì?', chon: ['Không dò ngược được: mỗi lần thử cần pepper', 'Dò ra mọi số trong vài phút', 'Giải mã ngay bằng `ENCRYPTION_KEY`', 'Đổi được pepper'], dung: 0, giai: 'Đó là đúng việc pepper được thiết kế để chặn.' },
    { id: '76f', hoi: 'Lộ **cả** CSDL lẫn `HASH_PEPPER` thì sao?', chon: ['Vẫn an toàn tuyệt đối', 'Còn cần `JWT_SECRET` mới dò được', 'Trở lại như băm trần: thử hết các số với pepper đó', 'Không thể xảy ra'], dung: 2, giai: 'Vì vậy pepper không được nằm chung chỗ với CSDL hay bản sao lưu.' },
    { id: '76g', hoi: 'Mã xác minh 6 số được cất bằng scrypt có muối. Thứ chặn chính việc đoán mã là gì?', chon: ['Băm chậm', 'Muối 16 byte', 'Mã dài 6 số', 'Đếm lần nhập sai (atomic) và hạn sống ngắn'], dung: 3, giai: 'Một triệu khả năng: băm chậm chỉ làm chậm.' },
    { id: '76h', hoi: 'Vì sao dự án dùng HMAC thay vì `sha256(pepper + giá_trị)`?', chon: ['HMAC nhanh hơn', 'HMAC là cấu trúc chuẩn cho băm có khoá, không dính tấn công nối dài', 'SHA-256 không nhận chuỗi dài', 'HMAC cho dấu ngắn hơn'], dung: 1, giai: 'Ghép khoá rồi băm là cách tự chế.' }
  ],
  them: [
    { k: 'thu', id: '76u', loai: 'sql', cao: true,
      de: 'Một thiết kế **cũ**, giả định: bảng `tin_gui` lưu `ip_bam` (16 ký tự hex) cho mọi tin; bảng `xin_ma` của tính năng gửi mã lưu khoá `\'ip-gio:\'` + **8 ký tự đầu** của cùng bản băm đó, cạnh `sdt_bam` và giờ. Người thiết kế nghĩ “cắt ngắn rồi thì khác cột, khỏi lo”. Đóng vai người kiểm tra chỉ có quyền đọc CSDL: viết **một** câu SELECT trả `id` của tin **ẩn danh** (`an_danh = 1`) và `sdt_bam` của lượt xin mã **cùng mạng, cùng giờ** (13 ký tự đầu của `gio` giống nhau, tức cùng ngày cùng giờ), sắp theo `id`. Dùng `CONCAT` và `SUBSTRING` như MySQL.',
      nap: NAP_76U,
      mau: ma`
        SELECT t.id, x.sdt_bam
        FROM tin_gui t
        JOIN xin_ma x ON x.khoa = t.ip_bam
        WHERE t.an_danh = 1
        ORDER BY t.id;
      `,
      giai: ma`
        SELECT t.id, x.sdt_bam
        FROM tin_gui t
        JOIN xin_ma x
          ON x.khoa = CONCAT('ip-gio:', SUBSTRING(t.ip_bam, 1, 8))
         AND SUBSTRING(x.gio, 1, 13) = SUBSTRING(t.gio, 1, 13)
        WHERE t.an_danh = 1
        ORDER BY t.id;
      `,
      giai_thich: 'Bản mẫu so thẳng hai cột nên không ra dòng nào, và người thiết kế tưởng thế là an toàn. Chỉ cần dựng lại khoá từ bản băm đầy đủ (`CONCAT` + `SUBSTRING`) là nối được ba tin ẩn danh với ba số điện thoại đã băm; lấy `sdt_bam` đó so với cột băm số điện thoại ở chỗ khác là ra người. Tin 3 không nối được vì khác giờ, tin 4 cũng vậy (cùng mạng với tin 2 nhưng khác ngày), tin 1 không ẩn danh. Cách chữa không phải cắt ngắn hơn mà là **tách miền**: `bamRieng(\'ip\', …)` băm lại với tiền tố riêng, nên không còn phép biến đổi nào từ cột này sang cột kia. Lưu ý: trong MySQL, `||` mặc định là phép **hoặc**, không phải nối chuỗi; dùng `CONCAT`.',
      goi_y: ['Điều kiện nối: `x.khoa = CONCAT(\'ip-gio:\', SUBSTRING(t.ip_bam, 1, 8))`.', 'Cùng ngày cùng giờ: `SUBSTRING(x.gio, 1, 13) = SUBSTRING(t.gio, 1, 13)` (`2026-03-02 08` dài 13 ký tự).', 'Đừng quên `WHERE t.an_danh = 1` và `ORDER BY t.id`.'],
      kiem: [
        { ra: [[2, '4f1c09ab'], [5, 'e83a6f2c'], [6, '0d44c9e1']], ten: 'Ba tin ẩn danh nối được với ba số đã băm' },
        { ma_khong: 'UNION' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: SubtleCrypto.sign() (HMAC)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign', loai: 'doc' },
      { ten: 'Node.js: crypto.createHmac và timingSafeEqual', url: 'https://nodejs.org/api/crypto.html', loai: 'doc' },
      { ten: 'OWASP: Password Storage Cheat Sheet (muối, pepper, băm chậm)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'YouTube: HMAC explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=HMAC+explained', loai: 'video' }
    ] }
  ]
};
