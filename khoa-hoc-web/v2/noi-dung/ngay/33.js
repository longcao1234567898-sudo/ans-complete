'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 33,
  muc_tieu: [
    'Dùng throw, try/catch/finally; đọc đối tượng lỗi (name, message, stack); viết lớp lỗi riêng có mã trạng thái',
    'Chỉ bắt lỗi mình hiểu, ném tiếp mọi lỗi khác; không bao giờ nuốt lỗi mà không ghi lý do',
    'Viết thông báo lỗi cho hai người đọc: người dân (rõ, làm tiếp được) và nhật ký (đủ để sửa, không lộ bí mật hay dữ liệu)',
    'Dọn dẹp bằng finally; hiểu lỗi trong mã bất đồng bộ và vì sao mỗi route async của Express 4 cần try/catch'
  ],
  hoc: [
    { k: 'p', t: 'Cơ sở dữ liệu sẽ có lúc mất kết nối. Người ta sẽ gửi lên những thứ không ai lường trước. Tệp đính kèm sẽ có tệp hỏng. Câu hỏi không phải “có lỗi không”, mà là **khi lỗi thì hệ thống ở trạng thái nào, và ai được biết những gì**. Hôm nay học công cụ (throw, try, catch, finally) và học thói quen của dự án khi dùng chúng.' },

    { k: 'h', t: 'Ném lỗi và bắt lỗi' },
    { k: 'ma', ngon: 'js', t: ma`
      function docMa(ma) {
        if (!/^[A-Z0-9]{6}$/.test(ma)) throw new Error('Mã tra cứu phải gồm 6 ký tự.');
        return ma;
      }

      try {
        docMa('K7M');
        console.log('không bao giờ tới dòng này');
      } catch (e) {
        console.log(e.name);      // 'Error'
        console.log(e.message);   // 'Mã tra cứu phải gồm 6 ký tự.'
      } finally {
        console.log('luôn chạy');
      }
    ` },
    { k: 'ds', t: [
      '`throw` dừng hàm ngay lập tức, lỗi **leo ngược** lên chỗ gọi, chỗ gọi của chỗ gọi… cho tới khi gặp một `try` bao quanh. Không ai bắt thì trên trình duyệt là dòng đỏ trong Console, trên Node có thể là **cả máy chủ dừng**.',
      'Đối tượng lỗi có `name` (loại: `Error`, `TypeError`, `SyntaxError`…), `message` (câu mô tả) và `stack` (đường đi qua các hàm, kèm tên tệp và số dòng).',
      '`finally` **luôn** chạy: try xong êm, try có `return`, hay try ném lỗi. Chỗ dành cho việc dọn dẹp.',
      'Không cần dùng biến lỗi thì viết `catch { … }`, không cần `(e)`.'
    ] },

    { k: 'h', t: 'Chỉ bắt lỗi mình hiểu' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/nguong-ngap.js
      const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE' || /doesn't exist|no such table/i.test(String(e?.message));

      export async function docNguong(pool) {
        try {
          const [r] = await pool.query('SELECT hotspot_id, nguong_mua_3h FROM nguong_ngap_duong');
          return new Map(r.map((x) => [Number(x.hotspot_id), Number(x.nguong_mua_3h)]));
        } catch (e) {
          if (thieuBang(e)) return null;   // chưa chạy bản nâng cấp CSDL: chạy không có ngưỡng riêng
          throw e;                          // mọi lỗi khác: ném tiếp
        }
      }
    ` },
    { k: 'p', t: 'Đây là khuôn mẫu xuất hiện khắp dự án. Đơn vị nào chưa chạy tệp nâng cấp CSDL thì bảng ngưỡng chưa có: tình huống **đã lường trước**, có cách chạy tiếp được ghi rõ trong chú thích đầu tệp (“không có ngưỡng riêng, mọi tuyến theo mức chung… không lỗi”). Còn mất kết nối, sai mật khẩu CSDL, lỗi cú pháp SQL thì **không phải** chuyện của hàm này: `throw e` đẩy nó lên trên để route trả lỗi 500 và ghi nhật ký.' },
    { k: 'canh', t: '**Nuốt lỗi là cách nhanh nhất để mất dữ liệu mà không ai biết.** Ngày 31 bạn đã gặp câu chuyện thật: ảnh lưu lỗi từng chỉ được ghi một dòng cảnh báo vào nhật ký máy chủ, nên “người tố giác tưởng chứng cứ đã tới, cán bộ không biết từng có tệp”. Một khối `catch {}` rỗng chỉ chấp nhận được khi đã nghĩ kỹ hậu quả **và viết lý do ngay đó**, như hai chỗ thật trong dự án:\n\n`catch { /* bộ nhớ đầy / bị chặn: chỉ mất lịch sử, trò chuyện vẫn chạy */ }` (trợ lý ghi lịch sử vào bộ nhớ tab).\n\n`catch { /* không phải Linux — bỏ qua */ }` (tiến trình trích chữ tự hạ mức ưu tiên bộ nhớ, chỉ có trên Linux).' },
    { k: 'luat', t: 'Fail-safe, không fail-open. Phân vân giữa “chạy tiếp như không có gì” và “dừng lại, báo lỗi”, thì chọn dừng: một lỗi được báo sửa được, một lỗi bị nuốt thì không ai biết để sửa.' },

    { k: 'h', t: 'Lớp lỗi riêng: mang theo mã trạng thái' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/tep-sau-xoa-danh-tinh.js
      export class LoiKhoAnh extends Error {
        constructor(message, status = 502) { super(message); this.status = status; }
      }

      // ném ở nơi phát hiện vấn đề:
      throw new LoiKhoAnh('Mã ảnh lưu trong hồ sơ không khớp đường dẫn ảnh — nghi bị khai sai, máy không xoá. '
        + 'Báo quản trị kiểm tra trước khi xoá tay.', 409);

      // bắt ở route:
      } catch (err) {
        if (err instanceof LoiKhoAnh) return res.status(err.status).json({ error: err.message });
        console.error('Lỗi xoá tệp hồ sơ đã xoá danh tính:', err.message);
        res.status(500).json({ error: 'Lỗi máy chủ — chưa xoá tệp.' });
      }
    ` },
    { k: 'ds', t: [
      '`class LoiKhoAnh extends Error` tạo một **loại lỗi riêng**; `instanceof` hỏi “lỗi này có phải loại đó không”. Thông điệp của loại lỗi này được viết **để đưa cho người đọc** (ở đây là lãnh đạo), nên route trả nguyên văn. Mọi lỗi khác chỉ trả một câu chung.',
      'Nội dung lỗi 409 ở trên là một quyết định an toàn: khi dữ liệu không khớp, **máy không xoá**. Xoá nhầm một ảnh chứng cứ là không hoàn tác được; chờ người kiểm tra thì chỉ chậm.',
      'Câu lỗi 500 nói rõ **trạng thái sau lỗi**: “chưa xoá tệp”. Người bấm nút biết chắc là phải làm lại, không phải đoán “đã xoá được một nửa chưa?”.'
    ] },

    { k: 'h', t: 'Một lỗi, hai người đọc' },
    { k: 'bang', dau: ['', 'Người dùng thấy', 'Nhật ký máy chủ ghi', 'Không ai được thấy'],
      dong: [
        ['Mục đích', 'Biết chuyện gì xảy ra với **mình** và làm gì tiếp', 'Đủ để người vận hành tìm ra chỗ hỏng', ''],
        ['Ví dụ', '“Tệp đính kèm quá lớn nên không gửi được. Bà con thử bỏ video hoặc quay đoạn ngắn hơn, rồi gửi lại.”', '`Lỗi không xử lý: connect ECONNREFUSED`', 'Câu SQL, tên bảng, đường dẫn tệp trên máy chủ, `stack`, khoá bí mật, họ tên, số điện thoại']
      ] },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/middleware/errorHandler.js: lưới cuối cùng cho mọi lỗi chưa ai bắt
      export function errorHandler(err, _req, res, _next) {
        console.error('Lỗi không xử lý:', err.message);
        if (err.message?.includes('CORS')) return res.status(403).json({ error: 'Truy cập bị chặn (CORS).' });
        res.status(500).json({ error: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
      }
    ` },
    { k: 'ds', t: [
      '**Người dùng không bao giờ thấy chi tiết kỹ thuật.** Thông điệp lỗi của CSDL kiểu “Table \'hop_thu.submissions\' doesn\'t exist” cho kẻ tấn công biết tên cơ sở dữ liệu, tên bảng, có khi cả giá trị dữ liệu: đó là bản đồ để dò tiếp.',
      '**Nhật ký ghi `err.message`, không ghi cả đối tượng lỗi.** Với thư viện `mysql2`, lỗi của `pool.query` mang theo thuộc tính `sql` chứa câu lệnh **đã điền sẵn giá trị**: in cả đối tượng lỗi là in luôn dữ liệu vào nhật ký. Nhật ký cũng là nơi có thể lộ ([[65]]).',
      '**Thông báo phải giúp làm tiếp.** Chú thích trong `server/src/nen-tang.js` kể lại: gói tin quá lớn từng làm trình duyệt chỉ báo “lỗi mạng”, “bà con bấm gửi mà không biết vì sao không được, cứ bấm đi bấm lại… cả ý kiến bị mất theo”. Nay máy chủ bắt riêng lỗi 413 và trả câu dặn cụ thể ở bảng trên. Các lỗi khác đi tiếp bằng `next(err)` tới `errorHandler`.'
    ] },
    { k: 'meo', t: '**Cùng một câu cho hai lý do khác nhau** cũng là một kỹ thuật bảo mật. Trang tra cứu trả đúng một câu “Không tìm thấy mã tra cứu…” cho cả mã không tồn tại lẫn tin đã bị đưa vào thùng rác. Nếu hai câu khác nhau, người ngoài thử mã sẽ biết mã nào **từng có thật**. Đăng nhập cán bộ cũng vậy: sai tên hay sai mật khẩu đều là một câu ([[63]]).' },

    { k: 'h', t: 'Dọn dẹp bằng finally' },
    { k: 'p', t: 'Route gửi tin mở đầu bằng việc **giữ chỗ** cho các khoá đếm (theo mạng, theo số điện thoại, theo nội dung: [[29]], [[72]]), để hai lần gửi song song không cùng lọt qua giới hạn. Giữ thì phải trả:' },
    { k: 'ma', ngon: 'js', t: ma`
      router.post('/', async (req, res) => {
        /* Chỗ giữ cho các khoá đếm (lib/giu-cho-gui.js) — trả lại ở finally */
        let giu = null;
        try {
          …                      // kiểm, giữ chỗ, lưu tin, lưu ảnh, trả phản hồi
        } catch (err) {
          …
        } finally {
          if (giu) await giu.nha();
        }
      });
    ` },
    { k: 'p', t: 'Nếu chỉ gọi `giu.nha()` ở cuối đoạn chạy êm, thì mọi lần lỗi giữa chừng (CSDL bận, ảnh hỏng) sẽ để chỗ bị giữ tới khi hết hạn: người dân bấm gửi lại ngay sau đó bị báo “đang có lần gửi khác” dù không có lần nào cả. `finally` bảo đảm trả chỗ trong **mọi** đường ra. Chú thích của `giu-cho-gui.js` ghi thêm: `nha()` “gọi bao nhiêu lần cũng được”, nên gọi sớm ngay sau khi lưu xong rồi gọi thêm ở `finally` cũng không sao.' },

    { k: 'h', t: 'Lỗi trong mã bất đồng bộ' },
    { k: 'ds', t: [
      'Với `await`, lỗi của việc đang chờ (CSDL, mạng) được ném ra **ngay tại dòng `await`**, nên `try/catch` bắt được như mã thường ([[40]]).',
      '**Quên `await`** thì lỗi xảy ra sau khi đã ra khỏi `try`: không ai bắt. Node gọi đó là “unhandled rejection”, và từ bản 15 trở đi, mặc định **dừng cả tiến trình**.',
      'Dự án dùng Express 4. Bản này **không** tự chuyển lỗi của hàm `async` tới `errorHandler`: route async ném lỗi mà không tự bắt thì yêu cầu treo, và tiến trình có thể dừng. Vì thế mỗi route async của dự án có `try { … } catch (err) { … }` riêng.'
    ] },
    { k: 'du-an', t: 'Có một chỗ dự án **cố ý** để chết: tiến trình con trích chữ từ tệp đính kèm (`server/src/lib/trich-chu/tien-trinh-con.js`) có `process.on(\'uncaughtException\', () => process.exit(1))`. Nó đọc tệp do người ngoài gửi (Word, PDF, ảnh), thứ có thể làm thư viện đọc tệp rơi vào trạng thái hỏng. Gặp lỗi không lường trước thì chết sạch, tiến trình cha dựng lại một cái mới, còn máy chủ chính (nơi nhận tin của người dân) không hề bị ảnh hưởng ([[85]]).' }
  ],
  lam: [
    { k: 'thu', id: '33t', loai: 'js',
      de: 'Đọc ba chuỗi JSON trong `dsChuoi`. Với mỗi chuỗi, trong một khối `try`:\n\n- `JSON.parse` nó;\n- nếu kết quả **không** phải đối tượng (hoặc là `null`) thì `throw new Error(\'Không phải đối tượng\')`;\n- còn lại in `OK: ` + giá trị khoá `a`.\n\nKhối `catch` in `Lỗi ` + `e.name`. Khối `finally` tăng biến đếm. Cuối cùng in số đã xử lý. Kết quả **đúng bốn dòng**:\n\n- `OK: 1`\n- `Lỗi SyntaxError`\n- `Lỗi Error`\n- `Đã xử lý: 3`',
      mau: ma`
        const dsChuoi = ['{"a":1}', '{hỏng', '42'];
        let daXuLy = 0;

        for (const chuoi of dsChuoi) {
          const v = JSON.parse(chuoi);
          console.log('OK: ' + v.a);
          daXuLy++;
        }
        console.log('Đã xử lý: ' + daXuLy);
      `,
      giai: ma`
        const dsChuoi = ['{"a":1}', '{hỏng', '42'];
        let daXuLy = 0;

        for (const chuoi of dsChuoi) {
          try {
            const v = JSON.parse(chuoi);
            if (typeof v !== 'object' || v === null) throw new Error('Không phải đối tượng');
            console.log('OK: ' + v.a);
          } catch (e) {
            console.log('Lỗi ' + e.name);
          } finally {
            daXuLy++;
          }
        }
        console.log('Đã xử lý: ' + daXuLy);
      `,
      giai_thich: 'Mã mẫu dừng hẳn ở chuỗi thứ hai: một bản ghi hỏng làm hỏng cả lô. Bọc **từng phần tử** trong `try` thì phần tử hỏng chỉ hỏng chính nó. Chuỗi `\'42\'` là JSON hợp lệ (một con số), nên `JSON.parse` không báo lỗi: chính mình phải ném lỗi khi hình dạng sai. Biến đếm tăng trong `finally` nên đếm cả lần lỗi.',
      goi_y: ['Bọc thân vòng lặp: `try { … } catch (e) { … } finally { daXuLy++; }`.', 'Kiểm hình dạng: `if (typeof v !== \'object\' || v === null) throw new Error(\'Không phải đối tượng\');`.', 'Trong `catch`: `console.log(\'Lỗi \' + e.name);`.'],
      kiem: [{ log: 'OK: 1' }, { log: 'Lỗi SyntaxError' }, { log: 'Lỗi Error' }, { log: 'Đã xử lý: 3' }, { log_so: 4 }, { ma_co: 'finally' }, { ma_co: 'throw new Error' }, { khong_loi: true }] },
    { k: 'thu', id: '33t2', loai: 'js',
      de: 'Viết `traLoiLoi(e)` quyết định trả gì cho trình duyệt, theo lối `errorHandler` cộng lớp lỗi riêng. Trả về `{ status, error }`:\n\n- `e` là một `LoiNghiepVu` (lớp có sẵn trong mã mẫu): `{ status: e.status, error: e.message }`. Thông điệp của lớp này được viết sẵn cho người dùng.\n- Thông điệp lỗi có chữ `CORS`: `{ status: 403, error: \'Truy cập bị chặn (CORS).\' }`.\n- Mọi trường hợp khác: `{ status: 500, error: \'Lỗi máy chủ. Vui lòng thử lại sau.\' }`.\n\nCẩn thận: thứ bị ném ra **không nhất thiết** là đối tượng Error (có người `throw \'chuỗi\'`). Hàm `thu` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        class LoiNghiepVu extends Error {
          constructor(message, status) { super(message); this.status = status; }
        }

        function traLoiLoi(e) {
          return { status: 500, error: e.message };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thu(kieu) {
          let e;
          if (kieu === 'nghiep-vu') e = new LoiNghiepVu('Mã tra cứu phải gồm 6 ký tự.', 400);
          else if (kieu === 'csdl') {
            e = new Error("Table 'hop_thu.submissions' doesn't exist");
            e.code = 'ER_NO_SUCH_TABLE';
            e.sql = "SELECT * FROM submissions WHERE tracking_code = 'K7MX4P'";
          } else if (kieu === 'cors') e = new Error('Not allowed by CORS');
          else if (kieu === 'chuoi') e = 'lỗi dạng chuỗi';
          else e = new TypeError("Cannot read properties of undefined (reading 'ten')");
          return traLoiLoi(e);
        }
        console.log(thu('csdl'));
      `,
      giai: ma`
        class LoiNghiepVu extends Error {
          constructor(message, status) { super(message); this.status = status; }
        }

        function traLoiLoi(e) {
          if (e instanceof LoiNghiepVu) return { status: e.status, error: e.message };
          if (String(e?.message ?? '').includes('CORS')) return { status: 403, error: 'Truy cập bị chặn (CORS).' };
          return { status: 500, error: 'Lỗi máy chủ. Vui lòng thử lại sau.' };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thu(kieu) {
          let e;
          if (kieu === 'nghiep-vu') e = new LoiNghiepVu('Mã tra cứu phải gồm 6 ký tự.', 400);
          else if (kieu === 'csdl') {
            e = new Error("Table 'hop_thu.submissions' doesn't exist");
            e.code = 'ER_NO_SUCH_TABLE';
            e.sql = "SELECT * FROM submissions WHERE tracking_code = 'K7MX4P'";
          } else if (kieu === 'cors') e = new Error('Not allowed by CORS');
          else if (kieu === 'chuoi') e = 'lỗi dạng chuỗi';
          else e = new TypeError("Cannot read properties of undefined (reading 'ten')");
          return traLoiLoi(e);
        }
        console.log(thu('csdl'));
      `,
      giai_thich: 'Mã mẫu đưa nguyên thông điệp lỗi CSDL ra trình duyệt: tên cơ sở dữ liệu `hop_thu`, tên bảng `submissions`, lộ cấu trúc cho người dò. Nó còn **báo lỗi ngay trong chính hàm xử lý lỗi** khi `e` là một chuỗi (`\'lỗi dạng chuỗi\'.message` là undefined, không sao; nhưng `null.message` thì có). Hàm xử lý lỗi là chỗ cuối cùng: nó không bao giờ được phép tự hỏng, nên viết phòng thủ bằng `e?.message`.',
      goi_y: ['Nhánh đầu: `if (e instanceof LoiNghiepVu) return { status: e.status, error: e.message };`.', 'Đọc thông điệp an toàn: `String(e?.message ?? \'\')`.', 'Nhánh cuối luôn là câu chung, mã 500.'],
      kiem: [
        { goi: 'thu', vao: ['nghiep-vu'], ra: { status: 400, error: 'Mã tra cứu phải gồm 6 ký tự.' } },
        { goi: 'thu', vao: ['csdl'], ra: { status: 500, error: 'Lỗi máy chủ. Vui lòng thử lại sau.' }, bao: 'Không được đưa thông điệp lỗi CSDL (tên bảng, câu SQL) ra trình duyệt.' },
        { goi: 'thu', vao: ['cors'], ra: { status: 403, error: 'Truy cập bị chặn (CORS).' } },
        { goi: 'thu', vao: ['chuoi'], ra: { status: 500, error: 'Lỗi máy chủ. Vui lòng thử lại sau.' }, bao: 'Thứ bị ném có thể không phải Error.' },
        { goi: 'thu', vao: ['khac'], ra: { status: 500, error: 'Lỗi máy chủ. Vui lòng thử lại sau.' } },
        { goi: 'traLoiLoi', vao: [null], ra: { status: 500, error: 'Lỗi máy chủ. Vui lòng thử lại sau.' }, bao: 'Hàm xử lý lỗi không được tự hỏng khi e là null.' }
      ] },
    { k: 'thu', id: '33t3', loai: 'js',
      de: 'Mô phỏng giữ chỗ khi gửi tin. Mã mẫu có sẵn `giu(khoa)` (giữ được thì `true`, đang có người giữ thì `false`), `nha(khoa)` và `luu(kieu)` (`\'loi\'` thì ném lỗi “CSDL bận”). Viết `guiTin(khoa, kieu)`:\n\n1. Không giữ được chỗ → trả về `\'Đang có lần gửi khác\'` (và **không** được nhả chỗ của người kia).\n2. Giữ được → gọi `luu(kieu)` và trả kết quả. Lỗi thì để lỗi **đi ra ngoài** (không nuốt).\n3. Dù lưu xong hay lỗi, chỗ đã giữ phải được trả lại.\n\nHai hàm `kichBan`, `kichBanBan` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        const dangGiu = new Set();
        function giu(khoa) { if (dangGiu.has(khoa)) return false; dangGiu.add(khoa); return true; }
        function nha(khoa) { dangGiu.delete(khoa); }
        function luu(kieu) { if (kieu === 'loi') throw new Error('CSDL bận'); return 'Đã lưu'; }

        function guiTin(khoa, kieu) {
          if (!giu(khoa)) return 'Đang có lần gửi khác';
          const kq = luu(kieu);
          nha(khoa);
          return kq;
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const ra = [];
          try { guiTin('sdt:ab', 'loi'); } catch (e) { ra.push('lỗi: ' + e.message); }
          ra.push(guiTin('sdt:ab', 'ok'));
          ra.push(String(dangGiu.size));
          return ra;
        }
        function kichBanBan() {
          giu('sdt:cd');
          const ra = [guiTin('sdt:cd', 'ok'), String(dangGiu.has('sdt:cd'))];
          nha('sdt:cd');
          return ra;
        }
        console.log(kichBan(), kichBanBan());
      `,
      giai: ma`
        const dangGiu = new Set();
        function giu(khoa) { if (dangGiu.has(khoa)) return false; dangGiu.add(khoa); return true; }
        function nha(khoa) { dangGiu.delete(khoa); }
        function luu(kieu) { if (kieu === 'loi') throw new Error('CSDL bận'); return 'Đã lưu'; }

        function guiTin(khoa, kieu) {
          if (!giu(khoa)) return 'Đang có lần gửi khác';
          try {
            return luu(kieu);
          } finally {
            nha(khoa);
          }
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const ra = [];
          try { guiTin('sdt:ab', 'loi'); } catch (e) { ra.push('lỗi: ' + e.message); }
          ra.push(guiTin('sdt:ab', 'ok'));
          ra.push(String(dangGiu.size));
          return ra;
        }
        function kichBanBan() {
          giu('sdt:cd');
          const ra = [guiTin('sdt:cd', 'ok'), String(dangGiu.has('sdt:cd'))];
          nha('sdt:cd');
          return ra;
        }
        console.log(kichBan(), kichBanBan());
      `,
      giai_thich: 'Với mã mẫu, lần gửi lỗi để lại chỗ bị giữ, nên lần gửi lại ngay sau đó bị báo “Đang có lần gửi khác”: người dân bị chặn oan. `try { return luu(kieu); } finally { nha(khoa); }` trả chỗ trong mọi đường ra, mà **không có `catch`**: lỗi vẫn đi tiếp ra ngoài cho route xử lý. Để ý vị trí của `giu`: nằm **ngoài** khối try. Nếu đặt nó vào trong, lần không giữ được chỗ cũng chạy `finally` và nhả mất chỗ của người đang gửi thật.',
      goi_y: ['Giữ nguyên dòng `if (!giu(khoa)) return …` ở ngoài, phía trên khối try.', '`try { return luu(kieu); } finally { nha(khoa); }`.', 'Không cần `catch`: lỗi phải đi ra ngoài.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: ['lỗi: CSDL bận', 'Đã lưu', '0'], bao: 'Lần lỗi phải trả lại chỗ, và lỗi vẫn phải đi ra ngoài.' },
        { goi: 'kichBanBan', vao: [], ra: ['Đang có lần gửi khác', 'true'], bao: 'Không giữ được chỗ thì không được nhả chỗ của người kia.' }
      ] },
    { k: 'may', tieu: 'Lỗi trong dự án', buoc: [
      'Đếm khuôn “chỉ bắt lỗi mình hiểu”: `grep -rn "ER_NO_SUCH_TABLE" server/src | wc -l`. Mở hai chỗ bất kỳ, xem sau nhánh “thiếu bảng” có `throw e` không.',
      'Tìm các khối `catch` rỗng: `grep -rnE "catch (\\(\\w+\\) )?\\{ *\\}" server/src src`. Mỗi chỗ có chú thích lý do không? Chỗ nào không có, ghi lại (luật 9).',
      'Tìm câu trả lỗi 500 của các route: `grep -rn "status(500)" server/src/routes | head -20`. Có câu nào đưa `err.message` ra trình duyệt không?',
      'F12 → Console: `null.message` (đọc kỹ tên lỗi), `JSON.parse(\'{hỏng\')`, rồi `try { null.x } catch (e) { console.log(e.name, e.message) }`.'
    ] },
    { k: 'tu-luan', id: '33-thong-bao', de: 'Viết lại **ba** thông báo lỗi sau cho người dân, mỗi câu phải: nói chuyện gì đã xảy ra với **tin của họ**, nói họ làm gì tiếp, và không lộ chi tiết kỹ thuật. (1) Máy chủ gặp lỗi khi lưu tin (lỗi 500). (2) Ảnh thứ 4 bị loại vì quá số lượng, tin vẫn được nhận. (3) Gửi quá nhanh, bị giới hạn tần suất (429). Sau đó nêu: thông báo (1) có nên kèm “mã sự cố” không, và mã đó dùng để làm gì?',
      goi_y: 'Ví dụ đạt: (1) “Tin của bà con CHƯA được gửi do máy chủ đang gặp sự cố. Nội dung vẫn còn trên máy, bà con bấm Gửi lại sau ít phút. Việc khẩn cấp, gọi 113.” (nói rõ trạng thái “chưa gửi”, nội dung không mất, có đường khẩn). (2) “Đã nhận tin của bà con (mã K7MX4P). Chỉ nhận tối đa 3 ảnh nên 1 ảnh không được gửi; nếu ảnh đó quan trọng, bà con gửi bổ sung qua trang tra cứu hoặc mang tới trụ sở.” (3) “Bà con vừa gửi liên tục nên hệ thống tạm dừng nhận từ máy này. Vui lòng thử lại sau [thời gian]. Việc khẩn cấp, gọi 113.” (không nói chi tiết ngưỡng để kẻ phá canh). Mã sự cố: một chuỗi ngẫu nhiên ngắn, ghi cả vào nhật ký cùng chi tiết lỗi; người dân đọc mã khi gọi hỗ trợ, người vận hành tìm đúng dòng nhật ký mà người dân không thấy gì kỹ thuật. Mã không được suy ra từ dữ liệu của người gửi.' }
  ],
  kiem: [
    { id: '33a', hoi: '`finally` chạy khi nào?', chon: ['Chỉ khi có lỗi', 'Chỉ khi không có lỗi', 'Luôn chạy: try xong êm, có `return`, hay ném lỗi', 'Chỉ khi có `catch` đi kèm'], dung: 2, giai: 'Chỗ cho việc dọn dẹp như trả lại chỗ giữ.' },
    { id: '33b', hoi: '`errorHandler` của dự án trả gì cho một lỗi không lường trước?', chon: ['Nguyên thông điệp lỗi, cho dễ sửa', 'Mã 500 và câu chung “Lỗi máy chủ. Vui lòng thử lại sau.”; chi tiết chỉ vào nhật ký', 'Không trả gì, để yêu cầu tự hết giờ', 'Toàn bộ `stack`'], dung: 1, giai: 'Chi tiết là cho người vận hành, không cho người dùng.' },
    { id: '33c', hoi: 'Vì sao không đưa `err.message` của lỗi CSDL cho trình duyệt?', chon: ['Vì quá dài', 'Vì trình duyệt không hiện được chữ tiếng Anh', 'Vì Express cấm', 'Nó lộ tên cơ sở dữ liệu, tên bảng, có khi cả giá trị: bản đồ cho người dò hệ thống'], dung: 3, giai: 'Người dùng cần biết làm gì tiếp, không cần tên bảng.' },
    { id: '33d', hoi: 'Trong `catch (e) { if (thieuBang(e)) return null; throw e; }`, dòng `throw e` để làm gì?', chon: ['Lỗi không thuộc loại đã lường trước thì ném tiếp lên trên, không nuốt', 'Ném lỗi mới thay lỗi cũ', 'Thử lại câu truy vấn', 'Không để làm gì'], dung: 0, giai: 'Chỉ bắt lỗi mình hiểu.' },
    { id: '33e', hoi: 'Vì sao route gửi tin trả lại chỗ giữ trong `finally`?', chon: ['Cho mã gọn', 'Để lần lỗi giữa chừng không để chỗ bị giữ, làm người gửi lại ngay sau đó bị chặn oan', 'Vì finally chạy nhanh hơn', 'Vì catch không gọi được hàm async'], dung: 1, giai: '`finally` chạy trên mọi đường ra.' },
    { id: '33f', hoi: 'Trang tra cứu trả **cùng một câu** cho mã không tồn tại và tin đã vào thùng rác. Vì sao?', chon: ['Lập trình viên lười', 'Vì cùng mã lỗi HTTP', 'Không để người ngoài thử mã mà biết được mã nào từng có thật', 'Vì tin trong thùng rác không còn mã'], dung: 2, giai: 'Hai câu khác nhau là một kênh rò rỉ.' },
    { id: '33g', hoi: 'Express 4: một route `async` ném lỗi mà không có `try/catch`. Chuyện gì xảy ra?', chon: ['Lỗi không tới `errorHandler`: yêu cầu treo, và Node (từ bản 15) mặc định dừng cả tiến trình khi một promise bị từ chối mà không ai bắt', 'Express tự trả 500', 'Không có gì', 'Trình duyệt tự gửi lại'], dung: 0, giai: 'Vì thế mỗi route async của dự án tự có try/catch.' },
    { id: '33h', hoi: 'Tiến trình con trích chữ gặp lỗi không lường trước thì tự `process.exit(1)`. Vì sao không cố chạy tiếp?', chon: ['Để tiết kiệm điện', 'Vì Node bắt buộc', 'Để người dùng gửi lại tệp', 'Đọc tệp người ngoài gửi có thể để tiến trình ở trạng thái hỏng; chết sạch rồi dựng lại an toàn hơn, và máy chủ chính không bị ảnh hưởng'], dung: 3, giai: 'Cô lập phần rủi ro, để nó hỏng một mình.' }
  ],
  them: [
    { k: 'thu', id: '33u', loai: 'js', cao: true,
      de: 'Thử thách: viết `docNguong(chayTruyVan)` theo mã thật, trong đó `chayTruyVan()` trả về mảng dòng `{ hotspot_id, nguong }` hoặc ném lỗi.\n\n- Chạy được: trả về `Map` từ `Number(hotspot_id)` sang `Number(nguong)`.\n- Lỗi “thiếu bảng”: trả về `null`. Thiếu bảng là khi `e?.code === \'ER_NO_SUCH_TABLE\'` **hoặc** thông điệp có `doesn\'t exist` hay `no such table` (không phân biệt hoa thường). Viết hàm phụ `thieuBang(e)`.\n- **Mọi lỗi khác**: ném tiếp, không đổi.\n- Lỗi có thể không phải Error (một chuỗi, `null`): `thieuBang` không được tự hỏng.\n\nHàm `thu` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        function docNguong(chayTruyVan) {
          try {
            const r = chayTruyVan();
            return new Map(r.map((x) => [Number(x.hotspot_id), Number(x.nguong)]));
          } catch (e) {
            return null;
          }
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thu(kieu) {
          const chay = () => {
            if (kieu === 'ok') return [{ hotspot_id: '3', nguong: '45' }, { hotspot_id: 7, nguong: 60 }];
            if (kieu === 'thieu-bang') { const e = new Error('Table missing'); e.code = 'ER_NO_SUCH_TABLE'; throw e; }
            if (kieu === 'thieu-bang-chu') throw new Error("Table 'hop_thu.nguong_ngap_duong' DOESN'T EXIST");
            if (kieu === 'chuoi') throw 'mất kết nối';
            if (kieu === 'null') throw null;
            throw new Error('connect ECONNREFUSED 127.0.0.1:3306');
          };
          const kq = docNguong(chay);
          return kq === null ? null : [...kq.entries()];
        }
        console.log(thu('ok'));
      `,
      giai: ma`
        const thieuBang = (e) => e?.code === 'ER_NO_SUCH_TABLE'
          || /doesn't exist|no such table/i.test(String(e?.message ?? ''));

        function docNguong(chayTruyVan) {
          try {
            const r = chayTruyVan();
            return new Map(r.map((x) => [Number(x.hotspot_id), Number(x.nguong)]));
          } catch (e) {
            if (thieuBang(e)) return null;
            throw e;
          }
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thu(kieu) {
          const chay = () => {
            if (kieu === 'ok') return [{ hotspot_id: '3', nguong: '45' }, { hotspot_id: 7, nguong: 60 }];
            if (kieu === 'thieu-bang') { const e = new Error('Table missing'); e.code = 'ER_NO_SUCH_TABLE'; throw e; }
            if (kieu === 'thieu-bang-chu') throw new Error("Table 'hop_thu.nguong_ngap_duong' DOESN'T EXIST");
            if (kieu === 'chuoi') throw 'mất kết nối';
            if (kieu === 'null') throw null;
            throw new Error('connect ECONNREFUSED 127.0.0.1:3306');
          };
          const kq = docNguong(chay);
          return kq === null ? null : [...kq.entries()];
        }
        console.log(thu('ok'));
      `,
      giai_thich: 'Mã mẫu biến **mọi** lỗi thành “chưa có ngưỡng riêng”. Hậu quả thật: CSDL mất kết nối, hệ thống lặng lẽ coi như không con đường nào có ngưỡng riêng, cảnh báo ngập theo từng tuyến tắt mà không ai hay, đúng lúc mưa to (khi máy chủ bận nhất). Ném tiếp thì route trả lỗi, nhật ký ghi lại, người vận hành biết. Ở mã thật còn một lớp nữa: dù ngưỡng riêng hỏng, mưa ở mức Nguy hiểm vẫn bật cảnh báo cho mọi tuyến ([[31]]).',
      goi_y: ['`thieuBang`: `e?.code === \'ER_NO_SUCH_TABLE\' || /doesn\'t exist|no such table/i.test(String(e?.message ?? \'\'))`.', 'Trong catch: `if (thieuBang(e)) return null; throw e;`.', '`null?.code` là undefined, không lỗi; `String(undefined ?? \'\')` là chuỗi rỗng.'],
      kiem: [
        { goi: 'thu', vao: ['ok'], ra: [[3, 45], [7, 60]] },
        { goi: 'thu', vao: ['thieu-bang'], ra: null },
        { goi: 'thu', vao: ['thieu-bang-chu'], ra: null, bao: 'Nhận ra thiếu bảng qua thông điệp, không phân biệt hoa thường.' },
        { nem: 'thu', vao: ['mat-ket-noi'], bao: 'Mất kết nối CSDL không phải “thiếu bảng”: phải ném tiếp.' },
        { nem: 'thu', vao: ['chuoi'], bao: 'Lỗi dạng chuỗi không phải thiếu bảng: ném tiếp, và thieuBang không được tự hỏng.' },
        { nem: 'thu', vao: ['null'], bao: 'throw null: ném tiếp, thieuBang không được báo lỗi khi đọc e.code.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: try…catch', url: 'https://javascript.info/try-catch', loai: 'bai' },
      { ten: 'javascript.info: lớp lỗi riêng (custom errors)', url: 'https://javascript.info/custom-errors', loai: 'bai' },
      { ten: 'Express: xử lý lỗi (tiếng Anh)', url: 'https://expressjs.com/en/guide/error-handling.html', loai: 'doc' },
      { ten: 'OWASP: xử lý lỗi không lộ thông tin', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript error handling try catch”', url: 'https://www.youtube.com/results?search_query=javascript+error+handling+try+catch', loai: 'video' }
    ] }
  ]
};
