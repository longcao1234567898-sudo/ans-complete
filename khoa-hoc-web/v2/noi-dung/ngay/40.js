'use strict';
const { ma } = require('../../cong-cu');

const CHAM_40T = ma`
  // ---- hàm chấm, giữ nguyên: máy chủ giả, mỗi lần tra mất 300 ms ----
  async function thuTraCuu() {
    const lich = { K7MX4P: 'dang-xu-ly', Q2WN8R: null, H5TZ3D: 'da-xong' };
    const layMot = (ma) => new Promise((ok, hong) => setTimeout(() => {
      if (lich[ma]) ok(lich[ma]); else hong(new Error('Không tìm thấy'));
    }, 300));
    const batDau = Date.now();
    const kq = await traCuuNhieu(['K7MX4P', 'Q2WN8R', 'H5TZ3D'], layMot);
    return { kq, songSong: Date.now() - batDau < 600 };
  }
`;

const CHAM_40U = ma`
  // ---- hàm chấm, giữ nguyên: máy chủ giả trả lời theo kịch bản ----
  async function chayKichBan(kichBan, soLanToiDa) {
    let lan = 0, dem = 0;
    const daCho = [], dsMa = [], cach = [];
    const fetchGia = async (url, tuyChon) => {
      const r = kichBan[lan++];
      dsMa.push(JSON.parse(tuyChon.body).ma_lan_gui);
      cach.push(tuyChon.method + ' ' + (tuyChon.headers && tuyChon.headers['Content-Type']));
      if (r === 'mang') throw new TypeError('Failed to fetch');
      const h = r.h || {};
      return {
        ok: r.s >= 200 && r.s < 300,
        status: r.s,
        headers: { get: (k) => h[k.toLowerCase()] ?? null },
        json: async () => { if (r.html) throw new SyntaxError('Unexpected token <'); return r.j || {}; }
      };
    };
    let ketQua;
    try {
      const j = await guiCoThuLai({ noi_dung: 'Đèn đường hẻm 12 hỏng ba hôm' },
        { fetch: fetchGia, cho: async (ms) => { daCho.push(ms); }, taoMa: () => 'lan-' + (++dem), soLanToiDa });
      ketQua = 'Đã nhận: ' + j.trackingCode;
    } catch (e) {
      ketQua = 'LỖI: ' + e.message;
    }
    const dungCach = dsMa.length > 0 && dsMa.every((m) => m === 'lan-1')
      && cach.every((c) => c === 'POST application/json');
    return { lanThu: lan, cho: daCho, ketQua, dungCach };
  }
`;

const LOI_113 = 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.';

module.exports = {
  n: 40,
  muc_tieu: [
    'Hiểu Promise, async/await; chạy nhiều việc song song bằng Promise.all, allSettled, race',
    'Gọi máy chủ bằng fetch (GET, POST JSON), tự kiểm res.ok vì fetch không ném lỗi với 4xx, 5xx; đặt hẹn giờ huỷ cho mạng treo',
    'Đọc mã trạng thái thành một quyết định: xong, sửa lại, hỏi người dùng, đợi rồi thử, hay dừng hẳn',
    'Thử lại có giãn luỹ thừa, có trần, theo Retry-After; chỉ thử lại khi lặp lại không gây hại (mã lần gửi)'
  ],
  hoc: [
    { k: 'p', t: 'Một lần gọi máy chủ mất từ vài chục mili giây tới cả phút, nhất là khi bà con gửi ảnh qua 4G yếu. Trong lúc chờ, trang không được đứng hình: vẫn phải cuộn, gõ, bấm được. JavaScript giải bài này bằng mã **bất đồng bộ**: bắt đầu một việc, hẹn “xong thì làm tiếp”, rồi đi làm việc khác.' },

    { k: 'h', t: 'Promise và async/await' },
    { k: 'ma', ngon: 'js', t: ma`
      function cho(ms) {
        return new Promise((xong) => setTimeout(xong, ms));   // lời hứa: ms mili giây nữa sẽ xong
      }

      async function demo() {
        console.log('A: bắt đầu');
        await cho(500);           // tạm dừng HÀM NÀY; trang và mã khác vẫn chạy
        console.log('C: sau nửa giây');
        return 42;                // hàm async luôn trả về một Promise
      }

      demo().then((x) => console.log('D:', x));
      console.log('B: dòng này in TRƯỚC dòng C');
    ` },
    { k: 'ds', t: [
      'Một **Promise** (lời hứa) ở một trong ba trạng thái: đang chờ, đã xong (có giá trị), bị từ chối (có lỗi).',
      '`await` chờ lời hứa xong rồi lấy giá trị; lời hứa bị từ chối thì `await` **ném lỗi ngay tại dòng đó**, nên `try/catch` bắt được như mã thường ([[33]]).',
      '`await` chỉ dùng trong hàm `async` (hoặc ở cấp ngoài cùng của một mô-đun).',
      'Thứ tự in là A, B, C, D: sau `await`, phần còn lại của hàm chạy **sau**, khi lời hứa xong.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // chạy SONG SONG: tổng thời gian bằng việc lâu nhất, không phải cộng dồn
      const [tin, duBao] = await Promise.all([layTin(), layDuBao()]);   // một cái hỏng là cả cụm hỏng

      const kq = await Promise.allSettled([layTin(), layDuBao()]);       // chờ đủ, mỗi cái tự báo xong hay hỏng
      // [{ status: 'fulfilled', value: ... }, { status: 'rejected', reason: Error }]

      await Promise.race([napDuLieu(), cho(3000)]);                     // cái nào xong trước thì đi tiếp
    ` },
    { k: 'p', t: 'Dự án dùng cả ba. Trợ lý hỏi đáp (`src/services/aiService.ts`) nạp dữ liệu đơn vị và dữ liệu công khai **song song**, và dùng `Promise.race` với một hẹn giờ: dữ liệu chậm quá thì trả lời bằng những gì đang có, không bắt bà con chờ. `src/hooks/useChat.ts` thì `Promise.all` câu trả lời với một nhịp chờ tối thiểu, để câu trả lời không bật ra tức thì như máy (bà con đọc không kịp thấy dấu “đang gõ”).' },

    { k: 'h', t: 'fetch: gọi máy chủ' },
    { k: 'ma', ngon: 'js', t: ma`
      // GET
      const res = await fetch('/api/tracking/K7MX4P');
      console.log(res.status, res.ok);        // 200 true   (ok = mã từ 200 tới 299)
      const duLieu = await res.json();        // đọc thân phản hồi dạng JSON (cũng là một lời hứa)

      // POST một gói JSON
      const res2 = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },   // báo máy chủ: thân là JSON
        body: JSON.stringify({ category: 'an_ninh', content: '…' }),
      });
    ` },
    { k: 'canh', t: '`fetch` chỉ ném lỗi khi **không có phản hồi**: mất mạng, bị huỷ, bị trình duyệt chặn. Máy chủ trả 404 hay 500 thì với `fetch` đó vẫn là “thành công”: bạn nhận về một `res` có `status` 500. Quên kiểm `res.ok` là trang vui vẻ báo “Đã gửi” trong khi máy chủ vừa từ chối.' },

    { k: 'h', t: 'Lớp gọi máy chủ của dự án' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/api.ts (rút gọn)
      export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
        const res = await fetch(\`\${API_URL}\${path}\`, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...(options?.headers || {}),      // GỘP, không để options ghi đè cả cụm
          },
        });
        const data = await res.json().catch(() => ({}));   // 502 của cổng mạng trả HTML, không phải JSON
        if (!res.ok) {
          throw Object.assign(new Error(data?.error || \`Lỗi máy chủ (\${res.status})\`), {
            status: res.status,
            tuMayChu: Boolean(data?.error),    // máy chủ CÓ trả lời kèm lý do
            code: typeof data?.code === 'string' ? data.code : undefined,
          });
        }
        return data as T;
      }
    ` },
    { k: 'ds', t: [
      'Chú thích trong tệp kể một lỗi có thật: bản trước viết `headers` trước rồi mới `...options`. Phòng trò chuyện truyền `headers` riêng có `Authorization`, thế là **cả cụm** `headers` bị thay, mất luôn `Content-Type`. Máy chủ không biết thân là JSON nên đọc ra rỗng, báo “chưa nhập nội dung” dù bà con đã gõ đầy đủ. Thứ tự trải đối tượng ([[32]]) quyết định ai thắng.',
      '`res.json().catch(() => ({}))`: thân phản hồi không phải JSON (trang lỗi HTML của cổng mạng) thì coi như rỗng, không để lỗi phân tích che mất mã trạng thái thật.',
      'Lỗi ném ra mang theo `status`, `tuMayChu`, `code`, để nơi gọi ra quyết định đúng, không phải đoán từ câu chữ.'
    ] },

    { k: 'h', t: 'Mạng treo: hẹn giờ huỷ' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/api.ts
      export function hanCho(ms: number): AbortSignal {
        const c = new AbortController();
        setTimeout(() => c.abort(), ms);
        return c.signal;
      }
      // dùng: fetch(url, { signal: hanCho(5000) })  -> quá 5 giây thì fetch ném lỗi AbortError
    ` },
    { k: 'p', t: 'Có wifi mà không ra được internet, hay sóng rất yếu: `fetch` không báo lỗi, chỉ **chờ mãi**. Chú thích ghi màn hình đã từng kẹt ở bước Phân tích vì thế. `AbortController` cho phép huỷ một yêu cầu đang chạy. Trình duyệt mới có sẵn `AbortSignal.timeout(ms)`, nhưng Safari cũ hơn bản 16 thì chưa, nên dự án tự viết. Hàng chờ gửi ngầm còn tính hạn chờ **theo cỡ thân** yêu cầu: tin kèm ảnh lớn qua 4G yếu được chờ lâu hơn tin chỉ có chữ.' },

    { k: 'h', t: 'Mỗi mã trạng thái là một quyết định' },
    { k: 'p', t: 'Hàm `guiMot` trong `src/services/hangChoGui.ts` gửi một tin trong hàng chờ và đọc phản hồi thành đúng một trong mấy việc sau (lúc viết bài):' },
    { k: 'bang', dau: ['Phản hồi', 'Nghĩa là', 'Hàng chờ làm gì'], dong: [
      ['200, 201 kèm mã tra cứu đúng dạng', 'Máy chủ đã nhận', 'Cất kết quả trước, xoá tin chờ sau'],
      ['200, 201 nhưng không có mã đúng dạng', 'Trả lời lạ (cổng mạng, trang chặn)', '**Không** coi là đã nhận; hẹn thử lại'],
      ['403 kèm mã `CAN_XAC_MINH`, `CAN_XAC_MINH_SDT`; 429 kèm `CAN_XAC_MINH_THEM`', 'Cần người dùng làm gì đó', 'Đứng chờ bà con xác minh, không tự thử'],
      ['409 kèm `DANG_GUI`, 429, mọi mã từ 500', 'Tạm thời; máy chủ có thể đã lưu', 'Giãn thời gian rồi thử lại, có trần số lần'],
      ['400, 409 khác, 413…', 'Yêu cầu sai; gửi y nguyên vẫn sai', 'Báo lý do của máy chủ, dừng tự gửi'],
      ['fetch ném lỗi (mạng, hết giờ)', 'Không biết đã tới hay chưa', 'Đánh dấu “có thể đã tới”, giãn rồi thử, không trần']
    ] },
    { k: 'ds', t: [
      '“Xoá tin là mất tin”: một phản hồi 200 chưa đủ để tin. Cổng wifi khách sạn, nhà mạng có thể trả 200 kèm trang HTML của họ. Hàng chờ chỉ xoá khi thấy **mã tra cứu đúng dạng**.',
      '“Cất kết quả trước, xoá tin sau”: đứt điện giữa hai bước thì lần sau gửi lại cùng mã lần gửi, máy chủ trả lại đúng mã tra cứu cũ ([[43]]).',
      'Lỗi mạng **sau khi** yêu cầu đã đi không có nghĩa là “chưa gửi”. Máy chủ có thể đã lưu, chỉ phản hồi bị mất trên đường về.'
    ] },
    { k: 'p', t: 'Còn lời báo cho bà con thì theo `src/utils/loiGui.ts`: máy chủ trả lời kèm lý do và mã dưới 500 (thiếu họ tên, gửi quá nhanh) thì giữ nguyên lý do, vì bà con cần nó để sửa. **Mọi** thất bại khác, kể cả loại chưa ai nghĩ tới, ra **một** câu cố định có số 113. Chú thích giải thích: “thà báo chung mà chắc chắn chỉ đường, còn hơn đoán từng loại lỗi rồi sót”. Tin tố giác khẩn cấp không được kẹt ở một dòng “Failed to fetch”.' },

    { k: 'h', t: 'Thử lại: giãn luỹ thừa và có trần' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/hangChoGui.ts
      const THU_TOI_DA = 12;
      const GIAN_DAU_MS = 20_000;
      const GIAN_TOI_DA_MS = 15 * 60_000;
      const gian = (n: number) => Date.now() + Math.min(GIAN_DAU_MS * 2 ** (n - 1), GIAN_TOI_DA_MS);
    ` },
    { k: 'ds', t: [
      'Lần thử thứ n chờ 20 giây × 2 mũ (n − 1): 20 giây, 40, 80, 160… tới trần 15 phút (các con số lúc viết bài; tự mở tệp xem). Máy chủ đang quá tải mà hàng nghìn máy cùng thử lại mỗi giây là **đè nó chết hẳn**; giãn dần cho nó thời gian hồi.',
      'Lỗi do **máy chủ** (5xx, 429) có trần số lần: chú thích nói gửi lại mãi “ngốn 4G người dân, nhất là tin kèm tệp lớn”. Quá trần thì báo lỗi kèm đường gọi trực ban.',
      'Lỗi **mạng** thì giãn nhưng không có trần: vùng sóng yếu có thể mất cả buổi, tin vẫn phải đi được khi có sóng.',
      'Máy chủ có thể nói thẳng “chờ bao lâu” bằng tiêu đề `Retry-After` (số giây). `server/src/nen-tang.js` gửi `503` kèm `Retry-After` khi đang đọc quá nhiều tệp lớn cùng lúc. Nhiều hệ thống còn cộng thêm một khoảng **ngẫu nhiên** (jitter) vào thời gian chờ, để các máy không thử lại cùng một giây khi máy chủ vừa sống lại.'
    ] },
    { k: 'canh', t: 'Chỉ tự thử lại khi **lặp lại không gây hại** (gọi là idempotent). Đọc trạng thái hồ sơ (GET) thử bao nhiêu lần cũng được. Gửi một tố giác (POST) thì khác: thử lại mù quáng là hai tin, và như [[39]] đã kể, có thể làm người dân mất mã tra cứu. Hàng chờ của dự án thử lại được là nhờ mỗi tin mang một **mã lần gửi** giữ nguyên qua mọi lần thử; máy chủ nhận ra lần gửi lại và trả lại kết quả cũ.' },

    { k: 'h', t: 'Phiên cán bộ: 401 thì làm mới một lần' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/services/adminService.ts (rút gọn)
      async function tryRefresh(): Promise<boolean> {
        if (refreshInFlight) return refreshInFlight;     // đang làm mới rồi: chờ chung một lời hứa
        refreshInFlight = (async () => {
          try { /* POST /api/auth/refresh, lưu token mới vào biến trong RAM */ }
          finally { refreshInFlight = null; }
        })();
        return refreshInFlight;
      }
      // adminFetch: gặp 401 và chưa thử -> tryRefresh() -> được thì gọi lại ĐÚNG MỘT lần
    ` },
    { k: 'p', t: 'Trang cán bộ mở ra là năm, sáu yêu cầu cùng chạy. Token hết hạn thì cả năm cùng nhận 401. Không có `refreshInFlight`, trang gọi làm mới năm lần song song, và có máy chủ sẽ coi đó là dấu hiệu bị trộm phiên. Giữ **lời hứa** đang chạy trong một biến là cách gom mọi người chờ về một việc. Tham số `retry = false` ở lần gọi lại chặn vòng lặp vô tận: làm mới xong mà vẫn 401 thì dừng, mời đăng nhập lại.' },
    { k: 'luat', t: 'Đừng tin 200 mù quáng, đừng coi lỗi mạng là “chưa gửi”. Mỗi phản hồi phải thành **một** quyết định rõ: xong, sửa lại, hỏi người dùng, đợi rồi thử, hay dừng. Và mọi ngả thất bại đều chỉ đường 113.' }
  ],
  lam: [
    { k: 'thu', id: '40t', loai: 'js',
      de: 'Viết `async function traCuuNhieu(cacMa, layMot)`: tra **song song** mọi mã bằng `layMot(ma)` (trả về một lời hứa có trạng thái hồ sơ). Trả về mảng cùng thứ tự với `cacMa`, mỗi phần tử là `{ ma, trangThai }` nếu tra được, hoặc `{ ma, loi }` (chữ của lỗi) nếu lời hứa bị từ chối. Một mã hỏng không được làm hỏng cả lượt. Hàm chấm có máy chủ giả, mỗi lần tra mất 300 ms: ba mã tra lần lượt sẽ mất 900 ms, song song thì khoảng 300.',
      mau: ma`
        // Đúng kết quả, nhưng tra LẦN LƯỢT: ba mã mất ba lần thời gian.
        async function traCuuNhieu(cacMa, layMot) {
          const kq = [];
          for (const ma of cacMa) {
            try {
              kq.push({ ma, trangThai: await layMot(ma) });
            } catch (e) {
              kq.push({ ma, loi: e.message });
            }
          }
          return kq;
        }

      ` + CHAM_40T + ma`

        thuTraCuu().then((x) => console.log(JSON.stringify(x)));
      `,
      giai: ma`
        async function traCuuNhieu(cacMa, layMot) {
          const ketQua = await Promise.allSettled(cacMa.map((ma) => layMot(ma)));
          return ketQua.map((r, i) => r.status === 'fulfilled'
            ? { ma: cacMa[i], trangThai: r.value }
            : { ma: cacMa[i], loi: r.reason.message });
        }

      ` + CHAM_40T + ma`

        thuTraCuu().then((x) => console.log(JSON.stringify(x)));
      `,
      giai_thich: '`cacMa.map((ma) => layMot(ma))` **bắt đầu cả ba** việc ngay lập tức và cho ra mảng ba lời hứa; `await` đặt ngoài cùng, chờ cả cụm. Trong bản mẫu, `await` nằm trong vòng lặp nên việc sau chỉ bắt đầu khi việc trước xong. `allSettled` thay vì `all`: `Promise.all` bị từ chối ngay khi **một** mã hỏng, mất luôn kết quả hai mã kia. Kết quả `allSettled` giữ đúng thứ tự đầu vào, dù việc nào xong trước.',
      goi_y: ['Tạo mảng lời hứa: `cacMa.map((ma) => layMot(ma))`. Đừng `await` bên trong `map`.', '`const kq = await Promise.allSettled(mangLoiHua);` mỗi phần tử có `status` là `\'fulfilled\'` (kèm `value`) hoặc `\'rejected\'` (kèm `reason`).', 'Dùng chỉ số `i` trong `kq.map((r, i) => ...)` để lấy lại `cacMa[i]`.'],
      kiem: [
        { goi: 'thuTraCuu', vao: [], ra: { kq: [{ ma: 'K7MX4P', trangThai: 'dang-xu-ly' }, { ma: 'Q2WN8R', loi: 'Không tìm thấy' }, { ma: 'H5TZ3D', trangThai: 'da-xong' }], songSong: true }, bao: 'songSong phải là true: tổng thời gian dưới 600 ms.' },
        { goi: 'traCuuNhieu', vao: [[]], ra: [] },
        { ma_co: 'Promise.' }
      ] },
    { k: 'thu', id: '40t2', loai: 'js',
      de: 'Viết `phanLoai(p)` đọc một phản hồi gửi tin thành một quyết định, giống hàng chờ của dự án. `p` có thể có `loiMang` (true khi fetch ném lỗi), `status`, `code`, `trackingCode`. Trả về: `\'thu-lai-mang\'` nếu `loiMang`; với 200 hoặc 201: `\'xong\'` nếu `trackingCode` là chuỗi khớp `/^[A-Z0-9]{4,20}$/`, không thì `\'thu-lai\'`; `\'hoi-nguoi-dung\'` nếu 403 kèm `CAN_XAC_MINH` hoặc `CAN_XAC_MINH_SDT`, hay 429 kèm `CAN_XAC_MINH_THEM`; `\'thu-lai\'` nếu 409 kèm `DANG_GUI`, hoặc 429 (mã khác), hoặc từ 500 trở lên; còn lại `\'dung\'`.',
      mau: ma`
        function phanLoai(p) {
          if (p.status < 400) return 'xong';
          if (p.status >= 500) return 'thu-lai';
          return 'dung';
        }

        console.log(phanLoai({ status: 200 }));   // 200 mà không có mã tra cứu: thật sự "xong"?
      `,
      giai: ma`
        const DANG_MA = /^[A-Z0-9]{4,20}$/;

        function phanLoai(p) {
          if (p.loiMang) return 'thu-lai-mang';
          const s = p.status, c = p.code;
          if (s === 200 || s === 201) {
            return typeof p.trackingCode === 'string' && DANG_MA.test(p.trackingCode) ? 'xong' : 'thu-lai';
          }
          if (s === 403 && (c === 'CAN_XAC_MINH' || c === 'CAN_XAC_MINH_SDT')) return 'hoi-nguoi-dung';
          if (s === 429 && c === 'CAN_XAC_MINH_THEM') return 'hoi-nguoi-dung';
          if ((s === 409 && c === 'DANG_GUI') || s === 429 || s >= 500) return 'thu-lai';
          return 'dung';
        }

        console.log(phanLoai({ status: 200 }));
      `,
      giai_thich: 'Thứ tự các `if` là luật: 429 kèm `CAN_XAC_MINH_THEM` phải xét **trước** luật “429 thì thử lại”, không thì máy cứ tự gửi mãi trong khi máy chủ đang đợi bà con giải câu đố. `loiMang` xét đầu tiên vì khi đó không có `status` nào để đọc. Mặc định cuối cùng là `dung` chứ không phải `thu-lai`: mã lạ chưa ai nghĩ tới thì dừng lại báo cho người dùng, không tự gửi lại một yêu cầu có thể đang sai. Nhớ luật 5: cái gì được thử lại phải được **liệt kê**.',
      goi_y: ['Xét `p.loiMang` trước tiên.', 'Với 200, 201: `typeof p.trackingCode === \'string\' && /^[A-Z0-9]{4,20}$/.test(p.trackingCode)`.', 'Đặt hai luật “hỏi người dùng” trước luật “429 thì thử lại”.'],
      kiem: [
        { goi: 'phanLoai', vao: [{ status: 201, trackingCode: 'K7MX4P' }], ra: 'xong' },
        { goi: 'phanLoai', vao: [{ status: 200, trackingCode: 'Q2WN8R' }], ra: 'xong' },
        { goi: 'phanLoai', vao: [{ status: 200 }], ra: 'thu-lai', bao: '200 mà không có mã tra cứu: không coi là đã nhận, xoá tin là mất tin.' },
        { goi: 'phanLoai', vao: [{ status: 200, trackingCode: '<html>' }], ra: 'thu-lai' },
        { goi: 'phanLoai', vao: [{ loiMang: true }], ra: 'thu-lai-mang' },
        { goi: 'phanLoai', vao: [{ status: 403, code: 'CAN_XAC_MINH' }], ra: 'hoi-nguoi-dung' },
        { goi: 'phanLoai', vao: [{ status: 403, code: 'CAN_XAC_MINH_SDT' }], ra: 'hoi-nguoi-dung' },
        { goi: 'phanLoai', vao: [{ status: 429, code: 'CAN_XAC_MINH_THEM' }], ra: 'hoi-nguoi-dung' },
        { goi: 'phanLoai', vao: [{ status: 429 }], ra: 'thu-lai' },
        { goi: 'phanLoai', vao: [{ status: 409, code: 'DANG_GUI' }], ra: 'thu-lai' },
        { goi: 'phanLoai', vao: [{ status: 409, code: 'LAN_GUI_KHAC' }], ra: 'dung' },
        { goi: 'phanLoai', vao: [{ status: 503 }], ra: 'thu-lai' },
        { goi: 'phanLoai', vao: [{ status: 400 }], ra: 'dung' },
        { goi: 'phanLoai', vao: [{ status: 403 }], ra: 'dung' },
        { goi: 'phanLoai', vao: [{ status: 413 }], ra: 'dung' }
      ] },
    { k: 'thu', id: '40t3', loai: 'js',
      de: 'Viết `henThuLai(n, laLoiMang, bay)` cho lần thử thất bại thứ `n` (đếm từ 1), lúc `bay` (mili giây). Lỗi **không phải** lỗi mạng mà `n` đã từ 12 trở lên thì trả `{ dung: true }`. Còn lại trả `{ henLuc: bay + thời gian chờ }`, với thời gian chờ = 20 000 × 2 mũ (n − 1), nhưng không quá 15 phút (900 000 ms). Lỗi mạng thì không có trần số lần.',
      mau: ma`
        function henThuLai(n, laLoiMang, bay) {
          return { henLuc: bay + 20000 * n };   // giãn đều, không có trần, không bao giờ dừng
        }

        console.log(henThuLai(3, false, 0));
      `,
      giai: ma`
        const THU_TOI_DA = 12;
        const GIAN_DAU_MS = 20_000;
        const GIAN_TOI_DA_MS = 15 * 60_000;

        function henThuLai(n, laLoiMang, bay) {
          if (!laLoiMang && n >= THU_TOI_DA) return { dung: true };
          return { henLuc: bay + Math.min(GIAN_DAU_MS * 2 ** (n - 1), GIAN_TOI_DA_MS) };
        }

        console.log(henThuLai(3, false, 0));
      `,
      giai_thich: 'Giãn **đều** (20, 40, 60 giây…) vẫn dồn máy chủ quá lâu; giãn **luỹ thừa** lùi xa nhanh: lần thứ 7 đã chạm trần 15 phút. Trần giữ cho bà con không phải chờ hàng giờ khi máy chủ đã sống lại. `2 ** (n - 1)` với n rất lớn cho số rất lớn (n = 40 ra hơn 500 tỷ) nhưng `Math.min` vẫn kéo về trần, không lỗi. Đặt các con số thành hằng có tên ở đầu tệp như dự án: người đọc thấy ngay chính sách, sửa một chỗ.',
      goi_y: ['Câu dừng: `if (!laLoiMang && n >= 12) return { dung: true };`', 'Thời gian chờ: `Math.min(20000 * 2 ** (n - 1), 900000)`.', 'Nhớ cộng `bay` vào.'],
      kiem: [
        { goi: 'henThuLai', vao: [1, false, 1796664600000], ra: { henLuc: 1796664620000 } },
        { goi: 'henThuLai', vao: [2, false, 0], ra: { henLuc: 40000 } },
        { goi: 'henThuLai', vao: [4, true, 0], ra: { henLuc: 160000 } },
        { goi: 'henThuLai', vao: [6, false, 0], ra: { henLuc: 640000 } },
        { goi: 'henThuLai', vao: [7, false, 0], ra: { henLuc: 900000 }, bao: '20 000 × 64 = 1 280 000, quá trần 900 000.' },
        { goi: 'henThuLai', vao: [11, false, 1000], ra: { henLuc: 901000 } },
        { goi: 'henThuLai', vao: [12, false, 0], ra: { dung: true } },
        { goi: 'henThuLai', vao: [12, true, 0], ra: { henLuc: 900000 } },
        { goi: 'henThuLai', vao: [40, true, 0], ra: { henLuc: 900000 } }
      ] },
    { k: 'may', tieu: 'Nhìn tận mắt yêu cầu đi và về', buoc: [
      'Mở `https://example.com`, F12, tab **Network**, rồi F5. Mỗi dòng là một yêu cầu: xem cột Status, Type, Time. Bấm vào một dòng, xem tab Headers.',
      'Sang tab **Console**, gõ `const r = await fetch(\'https://example.com/khong-co-trang-nay\'); r.status` rồi Enter. Thấy 404, và **không** có lỗi đỏ nào: fetch không ném lỗi với 404.',
      'Trở lại tab Network, ở ô **No throttling** chọn **Offline**. Chạy lại lệnh fetch ở Console: lần này có lỗi đỏ `TypeError: Failed to fetch`. Chọn lại No throttling.',
      'Thử `fetch(\'https://example.com\', { signal: AbortSignal.timeout(1) })` để thấy lỗi huỷ do hết giờ (`TimeoutError` hoặc `AbortError` tuỳ trình duyệt).',
      'Trong dự án, mở `src/services/hangChoGui.ts`, Ctrl+F `async function guiMot`. Đọc từng nhánh `if (res.status` và đối chiếu với bảng trong bài. Ghi lại các con số `THU_TOI_DA`, `GIAN_DAU_MS`, `GIAN_TOI_DA_MS` hôm nay bạn đọc được.',
      'Chạy `grep -rn "Retry-After" server/src` và `grep -rn "retry:" src` để xem máy chủ báo “đợi” ở đâu, và giao diện để thư viện tự thử lại ở những chỗ nào.'
    ] },
    { k: 'tu-luan', id: '40-loi-bao', de: 'Bà con bấm Gửi một tố giác. Với mỗi tình huống sau, nêu: trang báo gì cho bà con, máy tự làm gì tiếp, và chữ đã gõ có được giữ không. (a) Máy đang mất mạng hẳn. (b) Máy chủ trả 429 “gửi quá nhanh”. (c) Máy chủ trả 500. (d) Máy chủ trả 400 “nội dung phải có ít nhất 10 ký tự”. (e) Yêu cầu đã đi được nửa phút thì mạng đứt, không có phản hồi.',
      goi_y: 'Ý đúng: (a) cất vào hàng chờ trên máy (mã hoá, [[42]], [[43]]), báo rõ tin đang chờ mạng và sẽ tự gửi, kèm 113 cho việc khẩn; nghe sự kiện online để thử ngay khi có mạng; giữ chữ. (b) hiện lý do của máy chủ (4xx có lý do thì giữ nguyên lời), giãn rồi thử lại hoặc theo Retry-After, có trần; giữ chữ. (c) không hiện “Lỗi máy chủ” chung chung: câu cố định có 113 (loiGuiDeHieu), giãn rồi thử lại có trần, giữ chữ; máy chủ có thể đã lưu nên thử lại phải mang cùng mã lần gửi. (d) hiện đúng lý do để bà con sửa, không tự gửi lại (gửi y nguyên vẫn sai), giữ chữ để sửa tiếp. (e) không được coi là chưa gửi: máy chủ có thể đã lưu; đánh dấu “có thể đã tới”, thử lại với cùng mã lần gửi để máy chủ trả lại mã tra cứu cũ, không tạo tin thứ hai; báo bà con đang xác nhận. Thêm điểm: mọi lời báo thất bại đều chỉ đường 113; không bao giờ xoá chữ khi chưa có mã tra cứu đúng dạng.' }
  ],
  kiem: [
    { id: '40a', hoi: 'Gọi `await fetch(\'/api/tracking/ZZZZZZ\')` và máy chủ trả 404. Chuyện gì xảy ra?', chon: ['fetch ném lỗi TypeError', 'fetch trả về res có status 404 và ok là false; không có lỗi nào được ném', 'fetch tự thử lại ba lần', 'Trình duyệt chuyển sang trang 404'], dung: 1, giai: 'fetch chỉ ném lỗi khi không có phản hồi. Mọi mã trạng thái đều là “có phản hồi”, nên phải tự kiểm res.ok.' },
    { id: '40b', hoi: 'Bản cũ của `apiFetch` viết `{ headers: { \'Content-Type\': \'application/json\' }, ...options }`. Nơi gọi truyền `headers: { Authorization: ... }`. Hậu quả?', chon: ['Không sao, hai cụm headers tự gộp', 'Authorization bị mất', 'Cả cụm headers bị thay bằng cụm của nơi gọi, mất Content-Type; máy chủ không đọc được thân JSON', 'Trình duyệt báo lỗi cú pháp'], dung: 2, giai: 'Trải đối tượng chép đè theo thứ tự: ...options đứng sau thay nguyên khoá headers. Phải gộp riêng hai cụm headers.' },
    { id: '40c', hoi: 'Vì sao dự án đặt hẹn giờ huỷ (AbortController) cho các lần gọi máy chủ?', chon: ['Vì mạng treo (có wifi mà không ra internet) làm fetch chờ mãi, màn hình kẹt', 'Để tiết kiệm pin', 'Để máy chủ chạy nhanh hơn', 'Vì fetch không chạy được nếu thiếu signal'], dung: 0, giai: 'Không có lỗi thì không có gì để bắt. Hẹn giờ biến “chờ mãi” thành một lỗi có thể xử lý.' },
    { id: '40d', hoi: 'Hàng chờ gửi ngầm nhận 200 nhưng thân không có mã tra cứu đúng dạng. Nó làm gì?', chon: ['Xoá tin chờ vì 200 là thành công', 'Báo lỗi và dừng hẳn', 'Hỏi bà con có muốn gửi lại không', 'Không coi là đã nhận, hẹn thử lại; xoá tin lúc này là có thể mất tin'], dung: 3, giai: 'Cổng wifi, nhà mạng có thể trả 200 kèm trang HTML của họ. Chỉ mã tra cứu đúng dạng mới chứng minh máy chủ thật đã nhận.' },
    { id: '40e', hoi: 'Yêu cầu gửi tố giác đã đi, rồi mạng đứt trước khi có phản hồi. Nên hiểu thế nào?', chon: ['Chắc chắn chưa gửi, gửi lại như tin mới', 'Chắc chắn đã gửi, báo thành công', 'Máy chủ có thể đã lưu; thử lại phải mang cùng mã lần gửi để máy chủ nhận ra', 'Bỏ tin, yêu cầu bà con gõ lại'], dung: 2, giai: 'Mất phản hồi không có nghĩa là mất yêu cầu. Mã lần gửi biến việc thử lại thành an toàn.' },
    { id: '40f', hoi: 'Giãn luỹ thừa bắt đầu 20 giây, nhân đôi mỗi lần, trần 15 phút. Lần thử thất bại thứ 4 thì chờ bao lâu?', chon: ['160 giây', '80 giây', '20 giây', '15 phút'], dung: 0, giai: '20 × 2 mũ 3 = 160 giây. Lần thứ 7 (1280 giây) mới chạm trần 900 giây.' },
    { id: '40g', hoi: 'Vì sao hàng chờ không tự thử lại khi máy chủ trả 400?', chon: ['Vì 400 nghĩa là máy chủ đang bận', 'Vì 400 tốn nhiều dữ liệu', 'Vì máy chủ đã lưu tin rồi', 'Vì yêu cầu sai; gửi y nguyên bao nhiêu lần cũng sai, phải báo lý do để bà con sửa'], dung: 3, giai: 'Chỉ lỗi tạm thời (429, 5xx, mạng, đang gửi) mới đáng thử lại. Danh sách “được thử lại” là một allow-list.' },
    { id: '40h', hoi: 'Năm yêu cầu của trang cán bộ cùng nhận 401 vì token hết hạn. Với `refreshInFlight`, trang gọi làm mới token mấy lần?', chon: ['Năm lần, mỗi yêu cầu một lần', 'Một lần; các yêu cầu cùng chờ một lời hứa đang chạy', 'Không lần nào, đăng xuất ngay', 'Mười lần vì mỗi yêu cầu thử hai lần'], dung: 1, giai: 'Giữ lời hứa đang chạy trong một biến là cách gom nhiều người chờ về một việc (single-flight).' }
  ],
  them: [
    { k: 'thu', id: '40u', loai: 'js', cao: true,
      de: 'Viết `async function guiCoThuLai(than, { fetch, cho, taoMa, soLanToiDa = 4 })`. (1) Gọi `taoMa()` **một lần**, thêm vào thân thành trường `ma_lan_gui`, dựng chuỗi JSON một lần và dùng nó cho **mọi** lần thử. (2) Mỗi lần thử: `fetch(\'/api/submissions\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body })`. (3) Đọc thân bằng `res.json()`, đọc hỏng thì coi là `{}`. `res.ok` thì trả thân đó. (4) Mã 429 hoặc từ 500: tạm thời. Mã khác: ném `Error` với `error` của máy chủ, không có thì `Máy chủ từ chối (mã N).` (5) fetch ném lỗi: cũng tạm thời. (6) Sau lần thử tạm thời thất bại thứ `lan` (chưa phải lần cuối): nếu phản hồi có `Retry-After` là số giây dương thì chờ ngần ấy giây, tối đa 60; không thì chờ `1000 × 2 mũ (lan − 1)` ms; chờ bằng `await cho(ms)`. (7) Hết `soLanToiDa` lần: ném `Error` với đúng câu `' + LOI_113 + '`. Phần cuối là hàm chấm, giữ nguyên.',
      mau: ma`
        async function guiCoThuLai(than, { fetch, cho, taoMa, soLanToiDa = 4 }) {
          // Một phát ăn ngay: không thử lại, không mã lần gửi, lời báo vô nghĩa.
          const res = await fetch('/api/submissions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(than),
          });
          if (!res.ok) throw new Error('Lỗi');
          return res.json();
        }

      ` + CHAM_40U,
      giai: ma`
        const LOI_113 = 'Gửi thất bại — Vấn đề khẩn cấp liên hệ ngay 113 để được giải quyết.';

        async function guiCoThuLai(than, { fetch, cho, taoMa, soLanToiDa = 4 }) {
          const body = JSON.stringify({ ...than, ma_lan_gui: taoMa() });   // MỘT mã cho mọi lần thử

          for (let lan = 1; lan <= soLanToiDa; lan++) {
            let res = null;
            try {
              res = await fetch('/api/submissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
              });
            } catch {
              res = null;                                                    // lỗi mạng: tạm thời
            }

            let doiGiay = 0;
            if (res) {
              const j = await res.json().catch(() => ({}));
              if (res.ok) return j;
              const tamThoi = res.status === 429 || res.status >= 500;
              if (!tamThoi) throw new Error(j.error || \`Máy chủ từ chối (mã \${res.status}).\`);
              const ra = Number(res.headers.get('Retry-After'));
              if (ra > 0) doiGiay = Math.min(ra, 60);
            }

            if (lan === soLanToiDa) break;
            await cho(doiGiay > 0 ? doiGiay * 1000 : 1000 * 2 ** (lan - 1));
          }
          throw new Error(LOI_113);
        }

      ` + CHAM_40U,
      giai_thich: 'Bốn điều làm hàm này đáng tin. **Một mã lần gửi** dựng một lần ngoài vòng lặp: mọi lần thử là cùng một yêu cầu, máy chủ nhận ra và không tạo tin thứ hai. **Phân loại trước khi thử**: 400, 404 dừng ngay với lý do; chỉ 429, 5xx, lỗi mạng mới thử lại. **Nghe lời máy chủ**: `Retry-After` thắng nhịp tự tính, nhưng vẫn có trần 60 giây để một giá trị lạ không làm trang chờ cả giờ; `Number(\'abc\')` ra `NaN`, so `> 0` là sai, tự rơi về nhịp luỹ thừa. **Thất bại vẫn chỉ đường**: hết lượt thì câu báo có 113. Không chờ sau lần thử cuối, vì chờ xong cũng không làm gì nữa. `cho` và `fetch` được tiêm vào nên hàm chấm chạy cả bảy kịch bản trong tích tắc.',
      goi_y: ['Ngoài vòng lặp: `const body = JSON.stringify({ ...than, ma_lan_gui: taoMa() });`', 'Trong vòng `for (let lan = 1; lan <= soLanToiDa; lan++)`: bọc `fetch` bằng `try/catch`; có `res` thì đọc `const j = await res.json().catch(() => ({}))`, `res.ok` thì `return j`.', 'Tạm thời mà chưa phải lần cuối: `Number(res.headers.get(\'Retry-After\'))`, dương thì `Math.min(giay, 60) * 1000`, không thì `1000 * 2 ** (lan - 1)`; rồi `await cho(ms)`. Ra khỏi vòng thì ném câu có 113.'],
      kiem: [
        { goi: 'chayKichBan', vao: [['mang', { s: 503, h: { 'retry-after': '10' }, j: { error: 'Máy chủ đang nhận nhiều tệp cùng lúc.' } }, { s: 201, j: { trackingCode: 'K7MX4P' } }], 4], ra: { lanThu: 3, cho: [1000, 10000], ketQua: 'Đã nhận: K7MX4P', dungCach: true }, bao: 'Mạng lỗi → chờ 1000; 503 có Retry-After 10 → chờ 10000; lần ba nhận.' },
        { goi: 'chayKichBan', vao: [[{ s: 400, j: { error: 'Nội dung phải có ít nhất 10 ký tự.' } }], 4], ra: { lanThu: 1, cho: [], ketQua: 'LỖI: Nội dung phải có ít nhất 10 ký tự.', dungCach: true } },
        { goi: 'chayKichBan', vao: [[{ s: 502, html: true }, { s: 502, html: true }, { s: 502, html: true }], 3], ra: { lanThu: 3, cho: [1000, 2000], ketQua: 'LỖI: ' + LOI_113, dungCach: true }, bao: '502 kèm trang HTML: đọc thân hỏng thì coi là {}, vẫn là lỗi tạm thời; hết lượt thì báo câu có 113.' },
        { goi: 'chayKichBan', vao: [[{ s: 429, h: { 'retry-after': '3600' }, j: { error: 'Gửi quá nhanh.' } }, { s: 201, j: { trackingCode: 'Q2WN8R' } }], 4], ra: { lanThu: 2, cho: [60000], ketQua: 'Đã nhận: Q2WN8R', dungCach: true }, bao: 'Retry-After quá 60 giây thì chỉ chờ 60.' },
        { goi: 'chayKichBan', vao: [[{ s: 500 }, { s: 500 }, { s: 200, j: { trackingCode: 'H5TZ3D' } }], 4], ra: { lanThu: 3, cho: [1000, 2000], ketQua: 'Đã nhận: H5TZ3D', dungCach: true } },
        { goi: 'chayKichBan', vao: [[{ s: 404, html: true }], 4], ra: { lanThu: 1, cho: [], ketQua: 'LỖI: Máy chủ từ chối (mã 404).', dungCach: true } },
        { goi: 'chayKichBan', vao: [[{ s: 503, h: { 'retry-after': 'abc' } }, 'mang', { s: 201, j: { trackingCode: 'M3VB9C' } }], 4], ra: { lanThu: 3, cho: [1000, 2000], ketQua: 'Đã nhận: M3VB9C', dungCach: true }, bao: 'Retry-After không phải số thì theo nhịp luỹ thừa.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: Async/await', url: 'https://javascript.info/async-await', loai: 'bai' },
      { ten: 'javascript.info: Fetch', url: 'https://javascript.info/fetch', loai: 'bai' },
      { ten: 'MDN: Retry-After', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After', loai: 'doc' },
      { ten: 'AWS Architecture Blog: Exponential Backoff And Jitter', url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/', loai: 'bai' }
    ] }
  ]
};
