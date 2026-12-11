'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 32,
  muc_tieu: [
    'Tạo, đọc, sửa đối tượng; dùng dấu chấm, ngoặc vuông, ?. , ?? ; tách đối tượng và trải (...)',
    'Duyệt đối tượng bằng Object.keys/entries; hiểu vì sao phải sắp khoá khi cần một chuỗi ổn định để ký',
    'Dùng JSON.stringify/JSON.parse; biết cái gì mất hay đổi khi đi qua JSON; đọc JSON từ ngoài vào cho an toàn',
    'Trả về đúng những trường được phép, không đưa nguyên dòng CSDL; khoá do người ngoài đặt thì dùng Map'
  ],
  hoc: [
    { k: 'p', t: 'Một tin gửi vào hộp thư có mã, nhóm, nội dung, cờ ẩn danh, danh sách ảnh, địa bàn. Gom các thứ có tên đó vào một chỗ là **đối tượng**. Còn khi tin đó đi từ điện thoại lên máy chủ, hay từ máy chủ về trang tra cứu, nó được viết thành chữ theo một định dạng tên là **JSON**. Hôm nay học cả hai, và học điều quan trọng nhất: **đưa ra ngoài những trường nào**.' },

    { k: 'h', t: 'Tạo và đọc' },
    { k: 'ma', ngon: 'js', t: ma`
      const tin = {
        ma: 'K7MX4P',
        nhom: 'to_giac',
        anDanh: true,
        anh: ['a.jpg', 'b.png'],
        diaBan: { phuong: 'Phường 1', khuPho: 'KP3' },
      };

      tin.ma;                  // 'K7MX4P'
      tin['nhom'];             // 'to_giac'  (ngoặc vuông: khi tên khoá nằm trong biến)
      tin.diaBan.phuong;       // 'Phường 1'
      tin.nguoiGui;            // undefined  (không có khoá này)
      tin.nguoiGui.ten;        // ✗ TypeError: Cannot read properties of undefined
      tin.nguoiGui?.ten;       // undefined, không lỗi
      tin.nguoiGui?.ten ?? 'Không có';   // 'Không có'

      tin.trangThai = 'received';   // thêm hoặc sửa một khoá
      delete tin.anh;               // xoá một khoá
      Object.hasOwn(tin, 'ma');     // true
    ` },
    { k: 'ds', t: [
      'Dấu phẩy sau phần tử cuối (`khuPho: \'KP3\' },`) là hợp lệ, dự án dùng nó để thêm dòng mới không phải sửa dòng cũ.',
      '`?.` dừng lại khi gặp `undefined`/`null` thay vì báo lỗi. Đừng rải nó khắp nơi để “cho chắc”: chỗ nào dữ liệu **bắt buộc phải có** thì để lỗi lộ ra còn hơn chạy tiếp với `undefined`.',
      'Tên khoá trong mã dự án: tiếng Việt không dấu cho dữ liệu nghiệp vụ (`soLan`, `goiY`); khoá trả về cho giao diện có chỗ dùng tiếng Anh (`code`, `status`) theo lối cũ của API. Cột CSDL viết `chu_thuong_gach_duoi` (`tracking_code`).'
    ] },

    { k: 'h', t: 'Viết gọn: tách, trải, viết tắt' },
    { k: 'ma', ngon: 'js', t: ma`
      const { ma, nhom } = tin;                 // tách: ma = tin.ma, nhom = tin.nhom
      const { khuPho = 'Chưa rõ' } = tin.diaBan; // tách kèm giá trị mặc định
      const { tracking_code: code } = row;      // tách và đổi tên

      const ban = { ...tin, trangThai: 'processing' };  // sao chép rồi ghi đè một khoá
      const ketQua = { hanMs, toiDa };                  // viết tắt của { hanMs: hanMs, toiDa: toiDa }
    ` },
    { k: 'canh', t: '**`{ ...tin }` chỉ sao chép một tầng.** `ban.diaBan` và `tin.diaBan` vẫn là **cùng một** đối tượng: sửa `ban.diaBan.phuong` là sửa luôn của `tin`. Tương tự, `Object.freeze` chỉ khoá tầng ngoài. Cần sao chép sâu thì dùng `structuredClone(tin)`.' },

    { k: 'h', t: 'Duyệt một đối tượng' },
    { k: 'ma', ngon: 'js', t: ma`
      const diem = { trom_cap: 3, ma_tuy: 7, giao_thong: 1 };

      Object.keys(diem);      // ['trom_cap', 'ma_tuy', 'giao_thong']
      Object.values(diem);    // [3, 7, 1]
      Object.entries(diem);   // [['trom_cap', 3], ['ma_tuy', 7], ['giao_thong', 1]]

      for (const [chuDe, d] of Object.entries(diem)) console.log(chuDe, d);

      // phan-loai.js: xếp hạng các chủ đề theo điểm, cao nhất lên đầu
      Object.entries(ketQua).sort((a, b) => b[1].diem - a[1].diem);
    ` },
    { k: 'p', t: 'Thứ tự các khoá trong đối tượng là **thứ tự lúc thêm vào** (trừ khoá là số nguyên, luôn lên trước). Phần lớn thời gian điều đó không quan trọng. Nhưng có lúc nó quyết định tất cả:' },
    { k: 'p', t: 'Muốn xoá một ảnh trên kho ảnh Cloudinary, máy chủ phải gửi kèm một **chữ ký** (`server/src/lib/tep-sau-xoa-danh-tinh.js`):' },
    { k: 'ma', ngon: 'js', t: ma`
      const thamSo = { invalidate: 'true', public_id: anh.maAnh, timestamp };
      const chuoi = Object.keys(thamSo).sort().map((k) => \`\${k}=\${thamSo[k]}\`).join('&');
      const signature = createHash('sha1').update(chuoi + biMat).digest('hex');
    ` },
    { k: 'du-an', t: 'Kho ảnh tự dựng lại đúng chuỗi `khoa=giaTri&khoa=giaTri…` từ các tham số nhận được rồi so chữ ký. Hai bên phải dựng ra **cùng một chuỗi**, nên quy ước là sắp khoá theo bảng chữ trước khi nối: không phụ thuộc mình đã thêm khoá theo thứ tự nào. Chú thích còn ghi điều quan trọng hơn: “Khoá bí mật chỉ vào phép băm — không bao giờ đi trên đường truyền” ([[76]]).' },

    { k: 'h', t: 'JSON: đối tượng viết thành chữ' },
    { k: 'ma', ngon: 'js', t: ma`
      const chu = JSON.stringify({ ma: 'K7MX4P', soAnh: 2 });
      // '{"ma":"K7MX4P","soAnh":2}'    một chuỗi, gửi qua mạng hay lưu được

      const lai = JSON.parse(chu);     // đối tượng trở lại
      lai.soAnh;                       // 2
    ` },
    { k: 'p', t: 'JSON trông giống đối tượng JavaScript nhưng chặt hơn: khoá **bắt buộc** trong nháy kép, chuỗi cũng nháy kép, không có dấu phẩy thừa, không có chú thích. Và không phải thứ gì cũng đi qua được nguyên vẹn:' },
    { k: 'bang', dau: ['Giá trị', 'Sau JSON.stringify', 'Hậu quả'],
      dong: [
        ['`undefined`, hàm', 'khoá đó **biến mất** (trong mảng thì thành `null`)', 'Hữu ích: muốn bỏ một khoá khỏi phản hồi thì cho nó `undefined`'],
        ['`new Date()`', 'chuỗi `"2026-…T…Z"`', 'Parse lại vẫn là **chuỗi**, không tự thành Date: phải `new Date(chuoi)`'],
        ['`NaN`, `Infinity`', '`null`', 'Một phép tính hỏng thành “không có giá trị” mà không ai báo'],
        ['`Map`, `Set`', '`{}`', 'Mất sạch nội dung. Đổi sang mảng trước: `[...map]`']
      ] },
    { k: 'ds', t: [
      '`JSON.parse` gặp chữ không đúng định dạng thì **báo lỗi** (`SyntaxError`). Mọi chỗ đọc JSON từ ngoài vào phải bọc `try { … } catch { … }` ([[33]]). Ở máy chủ, `express.json()` đọc thân yêu cầu, gặp JSON hỏng thì tự trả mã 400, và có **giới hạn cỡ gói** (`nen-tang.js`, [[59]]).',
      'Đọc được rồi cũng chưa chắc đúng **hình dạng**. `JSON.parse(\'42\')` cho số 42, `JSON.parse(\'null\')` cho `null`: cả hai không phải đối tượng.'
    ] },
    { k: 'du-an', t: 'Trợ lý hỏi đáp nhớ cuộc trò chuyện trong `sessionStorage` (bộ nhớ của tab, [[41]]). Hàm `docPhien` trong `src/hooks/useChat.ts` đọc lại nó thế này:\n\n`const v = JSON.parse(sessionStorage.getItem(KHOA_PHIEN) || \'[]\');` trong một khối `try`, rồi `return Array.isArray(v) ? v.filter(laTinHopLe) : [];`, lỗi thì `return []`.\n\n`laTinHopLe` kiểm **từng** tin: `id` là chuỗi, `content` là chuỗi, `role` là `\'user\'` hoặc `\'assistant\'`. Dữ liệu lưu trên máy người dùng có thể hỏng, có thể do phiên bản cũ của trang ghi với hình dạng khác, có thể bị sửa tay. Tin nào sai hình dạng thì bỏ, trang vẫn chạy.' },

    { k: 'h', t: 'Đưa ra ngoài những trường nào' },
    { k: 'p', t: 'Trang tra cứu công khai: ai có mã 6 ký tự cũng xem được. `server/src/routes/tracking.js` làm hai việc đúng: câu SELECT chỉ lấy những cột cần (không có họ tên, số điện thoại), và phản hồi được dựng **từng trường một**:' },
    { k: 'ma', ngon: 'js', t: ma`
      const laChanNgam = s.status === 'spam';
      const trangThaiHienThi = laChanNgam ? 'received' : s.status;
      …
      res.json({
        code: s.tracking_code,
        status: trangThaiHienThi,
        category: s.category_code,
        summary: s.ai_processed_content || s.original_content,
        createdAt: s.created_at,
        steps,
        rejectionReason: laChanNgam ? undefined : (s.rejection_reason || undefined),
        overdue: quaHan,
        deadlineAt: s.deadline_at || undefined,
      });
    ` },
    { k: 'so', t: [
      '**Liệt kê trường được phép** (allow-list, luật 5). Viết `res.json(s)` hay `res.json({ ...s })` thì hôm nay có thể chưa sao, nhưng ngày ai đó thêm một cột vào câu SELECT (hay thêm cột danh tính vào bảng rồi đổi thành `SELECT *`), cột đó **tự động** lộ ra trang công khai mà không ai sửa dòng `res.json` nào.',
      '**`undefined` để bỏ khoá.** `rejectionReason: … || undefined`: không có lý do thì khoá biến mất khỏi JSON, trình duyệt không nhận được cả cái tên khoá.',
      '**Chặn ngầm**: tin bị hệ thống xếp là rác (`spam`) vẫn hiện “Đã tiếp nhận” như thường, không có lý do. Kẻ phá không biết mình bị chặn nên không đổi cách để lách ([[80]]).'
    ] },

    { k: 'h', t: 'Khoá do người ngoài đặt' },
    { k: 'p', t: 'Đối tượng thường **thừa hưởng** sẵn vài thuộc tính (`constructor`, `toString`, `__proto__`…). Nếu tên khoá đến từ người dùng, đối tượng thường sẽ cư xử kỳ quặc:' },
    { k: 'ma', ngon: 'js', t: ma`
      const dem = {};
      for (const k of ['toGiac', 'constructor', 'toGiac']) dem[k] = (dem[k] || 0) + 1;
      dem.toGiac;        // 2
      dem.constructor;   // 'function Object() { [native code] }1'   ✗

      const dem2 = new Map();
      for (const k of ['toGiac', 'constructor', 'toGiac']) dem2.set(k, (dem2.get(k) ?? 0) + 1);
      dem2.get('constructor');   // 1   ✓
    ` },
    { k: 'p', t: 'Khoá `\'__proto__\'` còn tệ hơn: gán vào nó không tạo khoá mới mà **đổi đời cha** của đối tượng, và có những hàm “gộp sâu” bị lợi dụng để sửa `Object.prototype` của **cả chương trình** (gọi là **ô nhiễm prototype**). Quy tắc của dự án: khoá do người ngoài đặt thì dùng `Map` (bộ nhớ tạm `nho-tam.js` dùng Map, [[30]]), hoặc tra bằng `Object.hasOwn(bang, khoa)` như bài `lopNut` ở [[25]].' }
  ],
  lam: [
    { k: 'thu', id: '32t', loai: 'js',
      de: 'Với đối tượng `tin` có sẵn, in ra **đúng sáu dòng**:\n\n1. `K7MX4P to_giac`: tách `ma`, `nhom` ra hai biến rồi `console.log(ma, nhom)`.\n2. `Phường 1`\n3. `Chưa rõ`: khu phố của địa bàn, không có thì `\'Chưa rõ\'` (dùng `??`).\n4. `Không có`: tên người gửi (`tin.nguoiGui` không tồn tại), dùng `?.` và `??`.\n5. `ma,nhom,anDanh,anh,diaBan`: các khoá của `tin`, nối bằng dấu phẩy.\n6. `{"ma":"K7MX4P","soAnh":2}`: `JSON.stringify` một đối tượng mới chỉ gồm `ma` và `soAnh` (số ảnh).',
      mau: ma`
        const tin = {
          ma: 'K7MX4P',
          nhom: 'to_giac',
          anDanh: true,
          anh: ['a.jpg', 'b.png'],
          diaBan: { phuong: 'Phường 1' },
        };

        console.log(tin.ma + tin.nhom);
        console.log(tin.nguoiGui.ten);
      `,
      giai: ma`
        const tin = {
          ma: 'K7MX4P',
          nhom: 'to_giac',
          anDanh: true,
          anh: ['a.jpg', 'b.png'],
          diaBan: { phuong: 'Phường 1' },
        };

        const { ma, nhom } = tin;
        console.log(ma, nhom);
        console.log(tin.diaBan.phuong);
        console.log(tin.diaBan.khuPho ?? 'Chưa rõ');
        console.log(tin.nguoiGui?.ten ?? 'Không có');
        console.log(Object.keys(tin).join(','));
        console.log(JSON.stringify({ ma, soAnh: tin.anh.length }));
      `,
      giai_thich: 'Mã mẫu dừng ở dòng thứ hai với `TypeError`: đọc `.ten` của một thứ không tồn tại. Một lỗi như thế trong route máy chủ là một yêu cầu bị hỏng; trong trang React là cả trang trắng. Dòng 6: `{ ma, soAnh: … }` là viết tắt của `{ ma: ma, soAnh: … }`, và JSON viết khoá trong nháy kép, không có khoảng trắng.',
      goi_y: ['`const { ma, nhom } = tin;` rồi `console.log(ma, nhom);`.', '`tin.nguoiGui?.ten ?? \'Không có\'`.', '`JSON.stringify({ ma, soAnh: tin.anh.length })`.'],
      kiem: [{ log: 'K7MX4P to_giac' }, { log: 'Phường 1' }, { log: 'Chưa rõ' }, { log: 'Không có' }, { log: 'ma,nhom,anDanh,anh,diaBan' }, { log: '{"ma":"K7MX4P","soAnh":2}' }, { log_so: 6 }, { ma_co: '?.' }, { khong_loi: true }] },
    { k: 'thu', id: '32t2', loai: 'js',
      de: 'Viết `phanHoiTraCuu(s)` dựng phản hồi **công khai** từ một dòng CSDL `s`, theo lối `tracking.js`. Đối tượng trả về có các khoá **theo đúng thứ tự** này:\n\n1. `code`: lấy từ `s.tracking_code`.\n2. `status`: `s.status`, riêng `\'spam\'` thì hiện `\'received\'` (chặn ngầm).\n3. `summary`: `s.ai_processed_content`, không có thì `s.original_content`.\n4. `rejectionReason`: `s.rejection_reason`; nhưng **bỏ hẳn khoá** (cho `undefined`) khi là tin chặn ngầm hoặc khi lý do rỗng.\n\nDòng CSDL còn có họ tên, số điện thoại: **không được** lọt ra. Hàm `traCuuJson` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        function phanHoiTraCuu(s) {
          return { ...s, code: s.tracking_code };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function traCuuJson(s) {
          return JSON.stringify(phanHoiTraCuu(s));
        }
        console.log(traCuuJson({ tracking_code: 'K7MX4P', status: 'processing', original_content: 'Đèn đường hỏng', full_name: 'Nguyễn Văn An' }));
      `,
      giai: ma`
        function phanHoiTraCuu(s) {
          const laChanNgam = s.status === 'spam';
          return {
            code: s.tracking_code,
            status: laChanNgam ? 'received' : s.status,
            summary: s.ai_processed_content || s.original_content,
            rejectionReason: laChanNgam ? undefined : (s.rejection_reason || undefined),
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function traCuuJson(s) {
          return JSON.stringify(phanHoiTraCuu(s));
        }
        console.log(traCuuJson({ tracking_code: 'K7MX4P', status: 'processing', original_content: 'Đèn đường hỏng', full_name: 'Nguyễn Văn An' }));
      `,
      giai_thich: 'Mã mẫu trải cả dòng CSDL: `full_name`, `phone`, `ip_hash` cùng lên trang công khai. Ai đoán trúng (hay mua được) một mã 6 ký tự là đọc được danh tính người tố giác. Bản đúng **liệt kê** bốn khoá; mọi cột khác, kể cả cột thêm vào sau này, không bao giờ ra ngoài. Để ý `||` ở dòng `summary` là chủ ý: chuỗi rỗng cũng nên rơi về nội dung gốc.',
      goi_y: ['Không dùng `...s`. Viết một đối tượng mới với đúng bốn khoá.', '`const laChanNgam = s.status === \'spam\';`', '`rejectionReason: laChanNgam ? undefined : (s.rejection_reason || undefined)`.'],
      kiem: [
        { goi: 'traCuuJson', vao: [{ tracking_code: 'K7MX4P', status: 'processing', original_content: 'Đèn đường hỏng', ai_processed_content: null, rejection_reason: null, full_name: 'Nguyễn Văn An', phone: '0938271645', ip_hash: 'ab12' }], ra: '{"code":"K7MX4P","status":"processing","summary":"Đèn đường hỏng"}', bao: 'Chỉ bốn khoá được phép; họ tên, số điện thoại không được lọt ra.' },
        { goi: 'traCuuJson', vao: [{ tracking_code: 'Q3RT8W', status: 'received', original_content: 'Đèn đường hỏng', ai_processed_content: 'Phản ánh: đèn đường KP3 hỏng', rejection_reason: null }], ra: '{"code":"Q3RT8W","status":"received","summary":"Phản ánh: đèn đường KP3 hỏng"}' },
        { goi: 'traCuuJson', vao: [{ tracking_code: 'M9KD2P', status: 'rejected', original_content: 'Nội dung', ai_processed_content: '', rejection_reason: 'Không thuộc thẩm quyền' }], ra: '{"code":"M9KD2P","status":"rejected","summary":"Nội dung","rejectionReason":"Không thuộc thẩm quyền"}' },
        { goi: 'traCuuJson', vao: [{ tracking_code: 'H4XN7C', status: 'spam', original_content: 'Nội dung', ai_processed_content: null, rejection_reason: 'Tin rác tự động' }], ra: '{"code":"H4XN7C","status":"received","summary":"Nội dung"}', bao: 'Chặn ngầm: hiện như đã tiếp nhận, không lộ lý do.' },
        { goi: 'traCuuJson', vao: [{ tracking_code: 'B6WQ5T', status: 'rejected', original_content: 'Nội dung', ai_processed_content: null, rejection_reason: '' }], ra: '{"code":"B6WQ5T","status":"rejected","summary":"Nội dung"}', bao: 'Lý do rỗng thì bỏ hẳn khoá.' }
      ] },
    { k: 'thu', id: '32t3', loai: 'js',
      de: 'Viết lại `docPhien(chuoi)` của trợ lý: nhận **chuỗi** đọc từ bộ nhớ tab, trả về **mảng** các tin hợp lệ.\n\n- `JSON.parse` trong `try`; lỗi thì trả về `[]`.\n- Kết quả không phải mảng thì `[]`.\n- Giữ những phần tử mà `laTinHopLe(m)` đúng: `m` khác null, `m.id` là chuỗi, `m.content` là chuỗi, `m.role` là `\'user\'` hoặc `\'assistant\'`.\n\nViết cả hàm `laTinHopLe`.',
      mau: ma`
        function docPhien(chuoi) {
          return JSON.parse(chuoi);
        }
        console.log(docPhien('[{"id":"1","content":"Xin chào","role":"user"}]'));
      `,
      giai: ma`
        function laTinHopLe(m) {
          return !!m && typeof m.id === 'string' && typeof m.content === 'string'
            && (m.role === 'user' || m.role === 'assistant');
        }

        function docPhien(chuoi) {
          try {
            const v = JSON.parse(chuoi || '[]');
            return Array.isArray(v) ? v.filter(laTinHopLe) : [];
          } catch {
            return [];
          }
        }
        console.log(docPhien('[{"id":"1","content":"Xin chào","role":"user"}]'));
      `,
      giai_thich: 'Mã mẫu tin tuyệt đối vào thứ đã lưu: chuỗi hỏng làm cả trợ lý báo lỗi khi mở, một tin có `role: \'system\'` hay `content` là đối tượng lọt thẳng vào giao diện. Hãy hình dung bản cũ của trang lưu tin theo hình dạng khác, rồi ai đó cập nhật trang: không có `docPhien` cẩn thận, người dùng cũ mở trợ lý là gặp trang trắng. `!!m` ở đầu đổi `m` thành đúng/sai, chặn `null` (vì `typeof null` là `\'object\'`, [[27]]).',
      goi_y: ['Khung: `try { const v = JSON.parse(chuoi || \'[]\'); … } catch { return []; }`.', '`return Array.isArray(v) ? v.filter(laTinHopLe) : [];`', '`laTinHopLe`: `!!m && typeof m.id === \'string\' && …`.'],
      kiem: [
        { goi: 'docPhien', vao: ['[{"id":"1","content":"Xin chào","role":"user"},{"id":"2","content":"Chào bạn","role":"assistant"}]'], ra: [{ id: '1', content: 'Xin chào', role: 'user' }, { id: '2', content: 'Chào bạn', role: 'assistant' }] },
        { goi: 'docPhien', vao: ['{hỏng'], ra: [], bao: 'JSON hỏng: trả về mảng rỗng, không báo lỗi.' },
        { goi: 'docPhien', vao: [''], ra: [] },
        { goi: 'docPhien', vao: [null], ra: [] },
        { goi: 'docPhien', vao: ['{"id":"1"}'], ra: [], bao: 'Không phải mảng.' },
        { goi: 'docPhien', vao: ['[{"id":"1","content":"A","role":"user"},null,{"id":2,"content":"B","role":"user"},{"id":"3","content":"C","role":"system"},{"id":"4","content":{"x":1},"role":"assistant"}]'], ra: [{ id: '1', content: 'A', role: 'user' }], bao: 'Bỏ từng tin sai hình dạng: null, id là số, role lạ, content không phải chuỗi.' }
      ] },
    { k: 'may', tieu: 'Đối tượng và JSON trong dự án', buoc: [
      'F12 → Console: `JSON.stringify({ a: undefined, b: new Date(0), c: NaN, d: new Map([[1, 2]]) })`. Đối chiếu với bảng trong bài.',
      'Mở một trang web bất kỳ, F12 → **Network**, bấm một yêu cầu có loại `fetch` hoặc `xhr` → **Response**: đó thường là JSON. Khi đã chạy được dự án trên máy (từ [[56]]), làm lại với trang tra cứu: đếm các khoá trả về và so với câu `res.json({ … })` trong `server/src/routes/tracking.js`.',
      'Tìm các chỗ trả nguyên dòng CSDL: `grep -rn "res.json(rows\\[0\\])\\|res.json(row)\\|\\.\\.\\.row" server/src`. Với mỗi chỗ tìm thấy, xem route đó công khai hay chỉ cán bộ, câu SELECT lấy những cột nào. Nghi ngờ thì ghi lại (luật 9), đừng sửa.',
      'Tìm các chỗ đọc JSON trên trình duyệt: `grep -rn "JSON.parse(" src`. Chỗ nào có `try`, chỗ nào kiểm hình dạng sau khi đọc như `docPhien`?'
    ] },
    { k: 'tu-luan', id: '32-truong', de: 'Một đồng đội sửa route tra cứu: “Thêm cột `phone_last4` (4 số cuối điện thoại) vào câu SELECT để sau này hiện cho người dân đối chiếu.” Họ chưa sửa `res.json`. (1) Hôm nay, cột đó có lộ ra không? Vì sao? (2) Nếu route viết `res.json({ ...s, steps })` thì sao? (3) Bốn số cuối điện thoại có phải thông tin nhạy cảm với dự án này không? Lập luận theo mô hình đe doạ.',
      goi_y: 'Ví dụ đạt: (1) Không lộ: phản hồi dựng từng khoá (allow-list), cột mới chỉ nằm trong biến `s` trên máy chủ. (2) Lộ ngay, không ai để ý, vì trải cả dòng: mọi cột của SELECT đều ra. (3) Có: mã tra cứu 6 ký tự là thứ người khác có thể thấy (phiếu bị chụp, điện thoại bị mượn); bốn số cuối kết hợp với nội dung tố giác và khu phố đủ để người quen trong khu xác định ai đã báo, đặc biệt với cán bộ tha hoá có danh bạ địa bàn (mối đe doạ 2) hoặc người bị tố giác (mối đe doạ 1). Danh tính người tố giác là tài sản cần bảo vệ nhất; trang công khai không nên hiện bất cứ mảnh danh tính nào. Thêm điểm nếu đề xuất cách đối chiếu khác: người dân nhìn nội dung tóm tắt, ngày gửi.' }
  ],
  kiem: [
    { id: '32a', hoi: '`tin.nguoiGui.ten` khi `tin` không có khoá `nguoiGui` thì sao?', chon: ['Ra chuỗi rỗng', 'Ra undefined', 'Ra null', 'Báo `TypeError`: đọc thuộc tính của undefined. Viết `tin.nguoiGui?.ten` nếu khoá có thể vắng'], dung: 3, giai: 'Dấu `?.` dừng lại khi gặp undefined/null.' },
    { id: '32b', hoi: '`JSON.stringify({ a: undefined, c: new Date(0) })` cho ra gì?', chon: ['`\'{"c":"1970-01-01T00:00:00.000Z"}\'`: khoá undefined biến mất, Date thành chuỗi', '`\'{"a":null,"c":0}\'`', '`\'{"a":undefined,"c":{}}\'`', 'Báo lỗi'], dung: 0, giai: 'Parse lại thì c vẫn là chuỗi, phải `new Date(c)`.' },
    { id: '32c', hoi: 'Vì sao route tra cứu dựng phản hồi **từng khoá một** thay vì `res.json(s)`?', chon: ['Cho chạy nhanh', 'Vì JSON không gửi được nhiều khoá', 'Liệt kê trường được phép: cột nào thêm vào SELECT sau này (có khi là danh tính) cũng không tự động lộ ra trang công khai', 'Vì trình duyệt chỉ đọc được bốn khoá'], dung: 2, giai: 'Allow-list cho cả dữ liệu đi ra, không chỉ dữ liệu đi vào.' },
    { id: '32d', hoi: 'Chữ ký gửi kho ảnh: vì sao `Object.keys(thamSo).sort()` trước khi nối?', chon: ['Cho đẹp', 'Hai bên phải dựng ra đúng một chuỗi; thứ tự khoá trong đối tượng là thứ tự lúc thêm, nên phải quy ước sắp theo bảng chữ', 'Vì sort làm chữ ký mạnh hơn', 'Vì Cloudinary không đọc được chữ hoa'], dung: 1, giai: 'Lệch một ký tự là chữ ký không khớp.' },
    { id: '32e', hoi: 'Đếm bằng `dem[k] = (dem[k] || 0) + 1` với `k` do người dùng gõ. Gặp `k = \'constructor\'` thì sao?', chon: ['Ra một chuỗi kỳ quặc, vì đối tượng thường có sẵn thuộc tính thừa hưởng tên đó. Khoá do người ngoài đặt thì dùng `Map`', 'Ra 1, không sao', 'Báo lỗi cú pháp', 'Xoá đối tượng'], dung: 0, giai: '`\'__proto__\'` còn tệ hơn: đổi đời cha của đối tượng.' },
    { id: '32f', hoi: '`docPhien` đọc lịch sử trò chuyện rồi `Array.isArray(v) ? v.filter(laTinHopLe) : []`. Vì sao không dùng luôn kết quả `JSON.parse`?', chon: ['Vì JSON.parse chậm', 'Vì sessionStorage mã hoá dữ liệu', 'Vì mảng không lưu được', 'Dữ liệu lưu trên máy có thể hỏng, do phiên bản cũ của trang ghi với hình dạng khác, hoặc bị sửa tay: phải kiểm hình dạng từng phần tử'], dung: 3, giai: 'Tin sai hình dạng thì bỏ, trang vẫn chạy.' },
    { id: '32g', hoi: '`const ban = { ...tin }; ban.diaBan.phuong = \'Phường 2\';` Khi đó `tin.diaBan.phuong` là gì?', chon: ['Vẫn `\'Phường 1\'`', 'Cũng thành `\'Phường 2\'`: trải chỉ sao chép một tầng, `diaBan` vẫn là cùng một đối tượng', 'undefined', 'Báo lỗi'], dung: 1, giai: 'Sao chép sâu dùng `structuredClone`.' },
    { id: '32h', hoi: 'Một tin bị xếp là rác (`spam`). Người gửi tra cứu mã sẽ thấy gì?', chon: ['“Tin rác”, kèm lý do', 'Không tìm thấy mã', '“Đã tiếp nhận” như thường, không có lý do: kẻ phá không biết mình bị chặn nên không đổi cách lách', 'Trang báo lỗi'], dung: 2, giai: 'Gọi là chặn ngầm, học kỹ ở Ngày 80.' }
  ],
  them: [
    { k: 'thu', id: '32u', loai: 'js', cao: true,
      de: 'Thử thách: trang lưu cài đặt người dùng trong bộ nhớ trình duyệt dưới dạng JSON. Viết `docCaiDat(chuoi)` trả về **đủ** bộ cài đặt, theo mặc định:\n\n`const MAC_DINH = { theme: \'light\', chuLon: false, ngonNgu: \'vi\' };`\n\n- Chuỗi hỏng, rỗng, hoặc không phải đối tượng (mảng, số, null) → trả về **bản sao** của `MAC_DINH`.\n- Với từng khoá của `MAC_DINH`: chỉ lấy giá trị đã lưu nếu khoá đó **có thật** trong đối tượng đã đọc (`Object.hasOwn`) **và** giá trị hợp lệ: `theme` thuộc `[\'light\', \'dark\']`, `chuLon` là boolean, `ngonNgu` thuộc `[\'vi\', \'en\']`. Không thì giữ mặc định.\n- Khoá lạ (`__proto__`, `admin`…) bị bỏ qua. Không bao giờ sửa `MAC_DINH`.',
      mau: ma`
        const MAC_DINH = { theme: 'light', chuLon: false, ngonNgu: 'vi' };

        function docCaiDat(chuoi) {
          const daLuu = JSON.parse(chuoi);
          return Object.assign(MAC_DINH, daLuu);
        }
        console.log(docCaiDat('{"theme":"dark"}'));
      `,
      giai: ma`
        const MAC_DINH = { theme: 'light', chuLon: false, ngonNgu: 'vi' };
        const HOP_LE = {
          theme: (v) => v === 'light' || v === 'dark',
          chuLon: (v) => typeof v === 'boolean',
          ngonNgu: (v) => v === 'vi' || v === 'en',
        };

        function docCaiDat(chuoi) {
          let daLuu = null;
          try {
            daLuu = JSON.parse(chuoi);
          } catch {
            daLuu = null;
          }
          const ra = { ...MAC_DINH };
          if (!daLuu || typeof daLuu !== 'object' || Array.isArray(daLuu)) return ra;
          for (const khoa of Object.keys(MAC_DINH)) {
            if (Object.hasOwn(daLuu, khoa) && HOP_LE[khoa](daLuu[khoa])) ra[khoa] = daLuu[khoa];
          }
          return ra;
        }
        console.log(docCaiDat('{"theme":"dark"}'));
      `,
      giai_thich: 'Mã mẫu có ba lỗi nặng: `JSON.parse` không có `try` (bộ nhớ hỏng là trang trắng), `Object.assign(MAC_DINH, …)` **sửa chính bản mặc định** (lần đọc sau nhận mặc định đã bị ghi đè), và chép mọi khoá đã lưu, kể cả khoá lạ hay giá trị sai kiểu (`chuLon: "có"`). Bản đúng đi theo danh sách khoá **của mình** (`Object.keys(MAC_DINH)`), không theo danh sách khoá **của dữ liệu**: allow-list. Bảng `HOP_LE` là một đối tượng chứa **hàm**, mỗi khoá một quy tắc.',
      goi_y: ['Đọc trong `try … catch`, lỗi thì coi như `null`.', 'Bắt đầu từ bản sao: `const ra = { ...MAC_DINH };`, không đụng `MAC_DINH`.', 'Duyệt `Object.keys(MAC_DINH)`, không duyệt khoá của dữ liệu đã lưu. Mỗi khoá kiểm `Object.hasOwn(daLuu, khoa)` và một quy tắc hợp lệ riêng.'],
      kiem: [
        { goi: 'docCaiDat', vao: ['{"theme":"dark"}'], ra: { theme: 'dark', chuLon: false, ngonNgu: 'vi' } },
        { goi: 'docCaiDat', vao: ['{"theme":"dark","chuLon":true,"ngonNgu":"en"}'], ra: { theme: 'dark', chuLon: true, ngonNgu: 'en' } },
        { goi: 'docCaiDat', vao: ['{"theme":"neon","chuLon":"có","ngonNgu":"fr"}'], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' }, bao: 'Giá trị không hợp lệ thì giữ mặc định.' },
        { goi: 'docCaiDat', vao: ['{"__proto__":{"admin":true},"admin":true,"theme":"dark"}'], ra: { theme: 'dark', chuLon: false, ngonNgu: 'vi' }, bao: 'Khoá lạ bị bỏ qua.' },
        { goi: 'docCaiDat', vao: ['{hỏng'], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' }, bao: 'JSON hỏng: trả về mặc định, không báo lỗi.' },
        { goi: 'docCaiDat', vao: ['[1,2]'], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' } },
        { goi: 'docCaiDat', vao: ['null'], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' } },
        { goi: 'docCaiDat', vao: [null], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' } },
        { goi: 'docCaiDat', vao: ['{}'], ra: { theme: 'light', chuLon: false, ngonNgu: 'vi' }, bao: 'Lần đọc trước không được làm hỏng MAC_DINH.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: đối tượng', url: 'https://javascript.info/object', loai: 'bai' },
      { ten: 'javascript.info: JSON', url: 'https://javascript.info/json', loai: 'bai' },
      { ten: 'javascript.info: optional chaining ?.', url: 'https://javascript.info/optional-chaining', loai: 'bai' },
      { ten: 'MDN: JSON.stringify', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify', loai: 'doc' },
      { ten: 'MDN: structuredClone (sao chép sâu)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone', loai: 'doc' },
      { ten: 'OWASP: ô nhiễm prototype (chuyên sâu, tiếng Anh)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript objects and JSON for beginners”', url: 'https://www.youtube.com/results?search_query=javascript+objects+json+for+beginners', loai: 'video' }
    ] }
  ]
};
