'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 34,
  muc_tieu: [
    'Phân biệt mốc thời gian (một con số, không có múi giờ) với cách đọc mốc đó ở một múi giờ',
    'Lấy “ngày hôm nay ở Việt Nam” đúng trên máy chủ chạy giờ UTC, tính “hôm nay / ngày mai” theo ngày lịch',
    'Ghi đơn vị vào tên (ms, giây, phút) và không nhầm chúng',
    'Viết bộ đếm cửa sổ cố định như dem-gioi-han.js, thấy điểm yếu ở biên cửa sổ và cách dự án bịt nó'
  ],
  hoc: [
    { k: 'p', t: 'Hộp thư sống nhờ thời gian ở khắp nơi: mã xác minh hết hạn sau vài phút, “một số điện thoại chỉ xin được mấy mã trong một giờ”, trần tin nhắn **mỗi ngày**, dự báo mưa nói “chiều nay” hay “sáng mai”, nhật ký ghi ai làm gì lúc nào. Sai thời gian ở đây không chỉ là hiện giờ sai: giới hạn có thể lỏng gấp nghìn lần, hoặc trần tin nhắn có thể tự đặt lại giữa buổi sáng.' },

    { k: 'h', t: 'Mốc thời gian là một con số' },
    { k: 'ma', ngon: 'js', t: ma`
      Date.now();                      // 1796664600000: số mili giây kể từ 00:00 ngày 1/1/1970 giờ UTC
      const d = new Date(1796664600000);
      d.getTime();                     // lại là con số đó
      d.toISOString();                 // '2026-12-07T17:30:00.000Z'  (chữ Z = giờ UTC)
    ` },
    { k: 'ds', t: [
      'Mốc thời gian **không có múi giờ**. Cùng một khoảnh khắc, ở Hà Nội và ở London là cùng một con số. Múi giờ chỉ xuất hiện khi **đọc** con số đó ra ngày, giờ cho con người.',
      'Con số trên đọc theo UTC là 17:30 ngày 7/12, đọc theo giờ Việt Nam (UTC+7) là **00:30 ngày 8/12**. Cùng một mốc, khác cả ngày.',
      'Cộng trừ thời gian là cộng trừ số: 15 phút sau là `t + 15 * 60_000`. Dấu `_` trong số chỉ để dễ đọc, `60_000` là 60000.',
      'Lưu và gửi thời gian giữa các máy bằng con số hoặc chuỗi ISO có chữ `Z` (hay có `+07:00`). Một chuỗi “07/12/2026 17:30” không có múi giờ là một câu đố.'
    ] },
    { k: 'canh', t: 'Ba cái bẫy của `Date` hay gặp nhất:\n\n- **Tháng đếm từ 0**: `new Date(2026, 11, 7)` là ngày 7 **tháng 12**. `getMonth()` của tháng 1 trả về 0.\n- **Chuỗi chỉ có ngày được hiểu là UTC**, chuỗi có cả giờ mà không ghi múi giờ được hiểu là **giờ của máy đang chạy**: `new Date(\'2026-12-07\')` và `new Date(\'2026-12-07T00:00\')` có thể lệch nhau 7 tiếng.\n- **`getHours()`, `getDate()` đọc theo múi giờ của máy đang chạy.** Trên máy tính của bạn là giờ Việt Nam; trên máy chủ thuê ngoài hay trong Docker thì thường là UTC. Cùng một dòng mã, hai kết quả.' },

    { k: 'h', t: '“Hôm nay” ở Việt Nam, trên máy chủ chạy giờ UTC' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/xac-minh-sdt.js
      /** Ngày theo giờ Việt Nam — trần tính theo ngày ở phường, không theo UTC */
      export const ngayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
    ` },
    { k: 'ds', t: [
      '`Intl.DateTimeFormat` đọc một mốc thời gian **ở múi giờ mình chỉ định**, không quan tâm máy đang đặt múi giờ nào. `\'Asia/Ho_Chi_Minh\'` là tên múi giờ chuẩn (bảng IANA) của Việt Nam.',
      'Chọn `\'en-CA\'` (tiếng Anh kiểu Canada) chỉ vì cách viết ngày của nó là `2026-12-08`: năm trước, số có hai chữ số, sắp theo chữ cái cũng là sắp theo thời gian. Không liên quan gì tới Canada.',
      'Vì sao không dùng `new Date().toISOString().slice(0, 10)`? Nó cho ngày **UTC**. Từ 0 giờ tới 7 giờ sáng ở Việt Nam, UTC vẫn đang là “hôm qua”, nên trần tin nhắn mỗi ngày sẽ đặt lại lúc **7 giờ sáng** thay vì nửa đêm, và đêm khuya lại được tính chung với ngày hôm trước.'
    ] },
    { k: 'p', t: 'Ngày đó dùng làm một phần của **khoá đếm**: `tran-ngay:2026-12-08`. Sang ngày mới là sang khoá mới, bộ đếm mới. Mã gửi tin gọi `giuLuot` với khoá là `\'tran-ngay:\'` nối với ngày đó, tối đa `tran` lượt, cửa sổ `26 * 3600` giây. Chú thích ghi “cửa sổ dài hơn một ngày cho chắc”.' },
    { k: 'meo', t: 'Vì sao 26 giờ mà không phải 24? Chú thích chỉ ghi “cho chắc”; đây là một cách hiểu. Ngày trong khoá lấy theo đồng hồ của **Node**, còn cửa sổ mở từ lượt đầu tiên của ngày và tính hạn bằng `NOW()` của **MySQL**. Với 24 giờ vừa khít, cửa sổ của hôm qua có thể hết hạn chỉ vài giây sau nửa đêm. Một yêu cầu bắt đầu lúc 23:59:59 (đã lấy ngày cũ) mà tới lúc trừ trần đã qua nửa đêm sẽ gặp đúng cửa sổ vừa hết, và bộ đếm của ngày cũ về 0. Hai đồng hồ lệch nhau, hay máy tự chỉnh giờ giữa chừng, đều làm những ca sát nút này dễ xảy ra hơn. Dư hai tiếng thì khỏi phải nghĩ tới chúng.' },
    { k: 'luat', t: 'Không bao giờ tin múi giờ của máy chủ. Cần ngày, giờ “ở phường” thì nói rõ `timeZone: \'Asia/Ho_Chi_Minh\'`. Viết `+ 7 * 3600_000` bằng tay chạy được (Việt Nam không đổi giờ theo mùa) nhưng người đọc sau phải tự hiểu con số 7 từ đâu ra.' },

    { k: 'h', t: '“Hôm nay”, “ngày mai” là chuyện ngày lịch, không phải 24 giờ' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/utils/duBaoMua.ts
      const VUNG = 'Asia/Ho_Chi_Minh';
      const dinhDang = new Intl.DateTimeFormat('en-GB', {
        timeZone: VUNG, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });

      function phan(d: Date) {
        const p = Object.fromEntries(dinhDang.formatToParts(d).map((x) => [x.type, x.value]));
        return { ngay: \`\${p.year}-\${p.month}-\${p.day}\`, dm: \`\${p.day}/\${p.month}\`, gio: \`\${p.hour}:\${p.minute}\` };
      }

      /** Số ngày lịch (giờ VN) từ goc tới d: 0 hôm nay, 1 ngày mai, -1 hôm qua */
      function cachNgay(d: Date, goc: Date): number {
        const a = Date.parse(\`\${phan(d).ngay}T00:00:00Z\`);
        const b = Date.parse(\`\${phan(goc).ngay}T00:00:00Z\`);
        return Math.round((a - b) / 86_400_000);
      }
    ` },
    { k: 'ds', t: [
      '`formatToParts` trả về từng mảnh (năm, tháng, ngày, giờ…) thay vì một chuỗi liền, nên không phải tự cắt chuỗi. `Object.fromEntries` gom các mảnh thành đối tượng `{ year, month, day, hour, minute }` ([[32]]).',
      '`hourCycle: \'h23\'` nói rõ giờ chạy từ 00 tới 23. Với vài cách đặt khác (như `hour12: false` ở một số ngôn ngữ), nửa đêm có thể bị in thành “24:00”.',
      '`cachNgay` **bỏ giờ đi**: lấy ngày lịch ở Việt Nam của cả hai mốc, đặt cả hai về nửa đêm (tính như UTC, chỉ để có hai con số cùng mốc giờ), rồi chia cho số mili giây một ngày. 23 giờ đêm nay và 1 giờ sáng mai cách nhau 2 tiếng nhưng là **hai ngày** khác nhau. Chia thẳng hiệu hai mốc cho 24 giờ sẽ ra 0: báo “mưa lúc 01:00 hôm nay” trong khi người đọc hiểu là sáng mai.',
      'Mọi hàm hiển thị giờ của dự án nhận `bayGio` làm tham số có giá trị mặc định (`khoangGio(tuIso, denIso, bayGio = new Date())`). Kiểm thử truyền một mốc cố định vào, kết quả không đổi theo ngày chạy ([[30]]).'
    ] },

    { k: 'h', t: 'Khoảng thời gian: đơn vị phải nằm trong tên' },
    { k: 'bang', dau: ['Chỗ trong dự án', 'Đơn vị', 'Ví dụ'],
      dong: [
        ['`windowMs` của express-rate-limit', 'mili giây', '`windowMs: 15 * 60_000` (15 phút)'],
        ['`HAN_GIU_MS` trong giu-cho-gui.js', 'mili giây', '`60_000`'],
        ['Tham số `giay` của `giuLuot`', 'giây', '`giuLuot(pool, khoa, 3, 3600)` (3 lượt / giờ)'],
        ['`MA_SONG_PHUT` của mã xác minh', 'phút', '`NOW() + INTERVAL ? MINUTE`'],
        ['`INTERVAL ? SECOND` trong SQL', 'giây', '`NOW() + INTERVAL ? SECOND`']
      ] },
    { k: 'p', t: 'Cùng một dự án có ba đơn vị. Nhầm giây với mili giây là lệch **1000 lần**: `giuLuot(pool, khoa, 3, 3_600_000)` biến “3 lần mỗi giờ” thành “3 lần mỗi 41 ngày” (quá chặt, người dân bị khoá oan); `windowMs: 3600` biến “mỗi giờ” thành “mỗi 3,6 giây” (gần như không giới hạn gì). Cả hai đều không báo lỗi. Cách phòng duy nhất là **viết đơn vị vào tên**: `Ms`, `giay`, `PHUT`, và viết phép nhân ra (`15 * 60_000`) thay vì số đã nhân sẵn (`900000`).' },

    { k: 'h', t: 'Cửa sổ cố định: cách dem-gioi-han.js đếm' },
    { k: 'p', t: 'Chú thích đầu `server/src/lib/dem-gioi-han.js` mô tả luật: “lượt đầu mở cửa sổ `giay` giây; hết cửa sổ thì lượt kế tiếp mở cửa sổ mới”. Mỗi khoá chỉ cần nhớ **hai thứ**: đã đếm bao nhiêu (`so`) và cửa sổ hết hạn lúc nào (`het_han`). Viết lại bằng JavaScript trên bộ nhớ, để thấy luật:' },
    { k: 'ma', ngon: 'js', t: ma`
      function taoBoDem(toiDa, cuaSoMs) {
        const bang = new Map();                    // khoa -> { so, hetHan }
        return function thu(khoa, bayGio) {
          const o = bang.get(khoa);
          if (!o || o.hetHan <= bayGio) {          // chưa có, hoặc cửa sổ cũ đã hết: mở cửa sổ mới
            bang.set(khoa, { so: 1, hetHan: bayGio + cuaSoMs });
            return true;
          }
          if (o.so < toiDa) { o.so += 1; return true; }
          return false;                            // hết lượt tới khi cửa sổ hết
        };
      }
    ` },
    { k: 'ds', t: [
      'Hạn được lưu là **mốc tuyệt đối** (`hetHan`), không phải “còn bao lâu”. Mốc tuyệt đối so được bất kỳ lúc nào; “còn 5 phút” thì sai ngay khi vừa ghi xong.',
      'Dấu `<=`: đúng tới mốc hết hạn là đã hết. Bản SQL viết `het_han <= NOW()`. Mã xác minh cũng vậy: an toàn nằm ở chỗ **so `het_han` khi đọc**, không phụ thuộc việc dọn dòng cũ (chú thích trong `xac-minh-sdt.js`: “mã hết hạn bị chặn ở câu SELECT”).',
      'Bản thật làm cả việc kiểm lẫn tăng trong **một câu UPDATE có điều kiện**, vì hai yêu cầu song song không được cùng đọc “còn lượt” ([[72]]). Hôm nay chỉ học phần thời gian.'
    ] },
    { k: 'canh', t: '**Điểm yếu ở biên cửa sổ.** Giới hạn 3 lượt mỗi phút, cửa sổ mở lúc 0 giây. Kẻ phá gửi 1 lượt lúc 0 giây, 2 lượt lúc 58–59 giây (cửa sổ cũ còn), rồi đúng 60 giây cửa sổ mới mở và gửi thêm 3 lượt. Trong khoảng hai giây có **5 lượt** đi qua một giới hạn “3 lượt mỗi phút”, tệ nhất là gần gấp đôi.' },
    { k: 'du-an', t: 'Dự án bịt biên bằng **nhiều cửa sổ chồng lên nhau** cho cùng một số điện thoại khi xin mã xác minh: khoá `sdt-phut` (1 lượt / 60 giây), `sdt-gio` (theo giờ), `sdt-ngay` (theo ngày), cộng khoá theo máy và trần cả hệ thống mỗi ngày. Lách biên của cửa sổ phút thì vẫn đụng cửa sổ giờ; lách cửa sổ giờ thì đụng cửa sổ ngày. Con số cụ thể của từng lớp tự xem bằng `grep -n "giuLuot" server/src/routes/xac-minh-sdt.js` ([[82]]).' },
    { k: 'p', t: 'Cách khác là **cửa sổ trượt**: nhớ mốc của từng lượt đã cho qua, mỗi lần hỏi thì bỏ các mốc cũ hơn `bayGio - cuaSoMs` rồi đếm phần còn lại. Không còn biên để lách, nhưng mỗi khoá phải nhớ tới `toiDa` con số thay vì hai. Bài thử thách hôm nay viết cách này.' },

    { k: 'h', t: 'Hai đồng hồ' },
    { k: 'ds', t: [
      'Máy chủ Node có đồng hồ (`Date.now()`), MySQL có đồng hồ riêng (`NOW()`). Thường hai máy lệch nhau rất ít, nhưng không bao giờ bằng không.',
      '`dem-gioi-han.js` ghi hạn **và** so hạn đều bằng `NOW()` của MySQL. `giu-cho-gui.js` ghi hạn bằng `new Date(bayGio + HAN_GIU_MS)` **và** dọn bằng `het_han < ?` với `new Date(bayGio)`, đều là đồng hồ của Node. Mỗi bảng tự nhất quán với chính nó.',
      'Nguyên tắc: trong một bảng, ghi và so bằng **cùng một đồng hồ**. Ghi bằng giờ Node rồi so bằng `NOW()` là để độ lệch hai máy cộng thẳng vào hạn.',
      'Đo một việc chạy mất bao lâu thì dùng `performance.now()`: nó chỉ tăng, còn `Date.now()` có thể nhảy lùi khi máy tự chỉnh giờ theo mạng.'
    ] }
  ],
  lam: [
    { k: 'thu', id: '34t', loai: 'js',
      de: 'Có sẵn mốc `t` (17:30 ngày 7/12/2026 giờ UTC). In ra **đúng sáu dòng**:\n\n1. `2026-12-07`: ngày UTC, từ `toISOString()`.\n2. `2026-12-08`: ngày ở Việt Nam, dùng `Intl.DateTimeFormat(\'en-CA\', { timeZone: \'Asia/Ho_Chi_Minh\' })`.\n3. `00:30`: giờ phút ở Việt Nam, dùng `\'en-GB\'` với `hour: \'2-digit\', minute: \'2-digit\', hourCycle: \'h23\'` và cùng `timeZone`.\n4. `2026-12-07T17:45:00.000Z`: mốc 15 phút sau `t`, viết `15 * 60_000`.\n5. `tháng 12`: `\'tháng \'` cộng tháng UTC của `t` (nhớ tháng đếm từ 0).\n6. `true`: một mã tạo lúc `t`, hạn 5 phút, kiểm ở mốc `t + 5 * 60_000` thì đã hết hạn chưa (dùng `<=`).',
      mau: ma`
        const t = Date.UTC(2026, 11, 7, 17, 30);   // 17:30 ngày 7/12/2026 giờ UTC

        console.log(new Date(t).toISOString());
        console.log(new Date(t).getMonth());
      `,
      giai: ma`
        const t = Date.UTC(2026, 11, 7, 17, 30);   // 17:30 ngày 7/12/2026 giờ UTC
        const VUNG = 'Asia/Ho_Chi_Minh';

        console.log(new Date(t).toISOString().slice(0, 10));
        console.log(new Intl.DateTimeFormat('en-CA', { timeZone: VUNG }).format(t));
        console.log(new Intl.DateTimeFormat('en-GB', { timeZone: VUNG, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t));
        console.log(new Date(t + 15 * 60_000).toISOString());
        console.log('tháng ' + (new Date(t).getUTCMonth() + 1));
        const hetHan = t + 5 * 60_000;
        console.log(hetHan <= t + 5 * 60_000);
      `,
      giai_thich: 'Dòng 1 và dòng 2 đọc **cùng một mốc** mà ra hai ngày khác nhau: đó là cả bài học hôm nay trong hai dòng. Dòng 5 dùng `getUTCMonth()` chứ không dùng `getMonth()`: `getMonth()` đọc theo múi giờ của máy đang chạy, máy đặt giờ Việt Nam thì vẫn ra tháng 12, nhưng mốc rơi vào đêm cuối tháng thì hai cách cho hai tháng khác nhau. Dòng 6: đúng tới mốc hết hạn là đã hết, như `het_han <= NOW()`.',
      goi_y: ['`Intl.DateTimeFormat(...).format(t)` nhận thẳng con số mili giây.', 'Dòng 3: `new Intl.DateTimeFormat(\'en-GB\', { timeZone: VUNG, hour: \'2-digit\', minute: \'2-digit\', hourCycle: \'h23\' }).format(t)`.', 'Dòng 5: `new Date(t).getUTCMonth() + 1`, nhớ đặt trong ngoặc trước khi cộng với chuỗi.'],
      kiem: [{ log: '2026-12-07' }, { log: '2026-12-08' }, { log: '00:30' }, { log: '2026-12-07T17:45:00.000Z' }, { log: 'tháng 12' }, { log: 'true' }, { log_so: 6 }, { ma_co: 'Asia/Ho_Chi_Minh' }] },
    { k: 'thu', id: '34t2', loai: 'js',
      de: 'Viết hai hàm, tham số là mốc thời gian (số mili giây):\n\n- `ngayVN(ms)`: chuỗi `YYYY-MM-DD` của ngày ở Việt Nam. Không được phụ thuộc múi giờ của máy đang chạy.\n- `cachNgay(ms, gocMs)`: số **ngày lịch** (ở Việt Nam) từ `gocMs` tới `ms`: 0 là cùng ngày, 1 là ngày mai, -1 là hôm qua. 23 giờ đêm và 1 giờ sáng hôm sau cách nhau **1** ngày dù chỉ cách 2 tiếng.\n\nMã mẫu sai cả hai: nó dùng ngày UTC và chia thẳng hiệu hai mốc cho 24 giờ.',
      mau: ma`
        function ngayVN(ms) {
          return new Date(ms).toISOString().slice(0, 10);
        }

        function cachNgay(ms, gocMs) {
          return Math.round((ms - gocMs) / 86_400_000);
        }

        // 23:00 ngày 7/12 và 01:00 ngày 8/12, giờ Việt Nam
        console.log(cachNgay(Date.UTC(2026, 11, 7, 18), Date.UTC(2026, 11, 7, 16)));
      `,
      giai: ma`
        const dinhDangNgay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

        function ngayVN(ms) {
          return dinhDangNgay.format(ms);
        }

        function cachNgay(ms, gocMs) {
          const a = Date.parse(ngayVN(ms) + 'T00:00:00Z');
          const b = Date.parse(ngayVN(gocMs) + 'T00:00:00Z');
          return Math.round((a - b) / 86_400_000);
        }

        // 23:00 ngày 7/12 và 01:00 ngày 8/12, giờ Việt Nam
        console.log(cachNgay(Date.UTC(2026, 11, 7, 18), Date.UTC(2026, 11, 7, 16)));
      `,
      giai_thich: 'Mã mẫu có hai lỗi độc lập. `toISOString()` cho ngày UTC, nên từ 0 tới 7 giờ sáng ở Việt Nam nó trả về ngày hôm qua: nếu ngày này làm khoá trần tin nhắn thì trần đặt lại lúc 7 giờ sáng. Còn chia hiệu hai mốc cho 24 giờ là đếm **khoảng thời gian**, không phải **ngày lịch**: 2 tiếng làm tròn ra 0, 22 tiếng làm tròn ra 1, không cái nào khớp với lịch treo tường. Cách của `duBaoMua.ts`: đưa cả hai về nửa đêm của ngày lịch rồi mới trừ. Tạo `Intl.DateTimeFormat` một lần bên ngoài hàm vì dựng nó khá tốn.',
      goi_y: ['`new Intl.DateTimeFormat(\'en-CA\', { timeZone: \'Asia/Ho_Chi_Minh\' }).format(ms)` cho thẳng `YYYY-MM-DD`.', 'Trong `cachNgay`: `Date.parse(ngayVN(ms) + \'T00:00:00Z\')` là nửa đêm của ngày đó (tính như UTC).', 'Hiệu hai nửa đêm chia `86_400_000` rồi `Math.round`.'],
      kiem: [
        { goi: 'ngayVN', vao: [1796664600000], ra: '2026-12-08', bao: '17:30 UTC ngày 7/12 đã là 00:30 ngày 8/12 ở Việt Nam.' },
        { goi: 'ngayVN', vao: [1796601600000], ra: '2026-12-07', bao: '00:00 UTC ngày 7/12 là 7 giờ sáng ngày 7/12 ở Việt Nam.' },
        { goi: 'ngayVN', vao: [1796662799000], ra: '2026-12-07', bao: '16:59:59 UTC vẫn là ngày 7/12 ở Việt Nam (23:59:59).' },
        { goi: 'cachNgay', vao: [1796666400000, 1796659200000], ra: 1, bao: '01:00 ngày 8/12 so với 23:00 ngày 7/12 (giờ VN): ngày mai, dù chỉ cách 2 tiếng.' },
        { goi: 'cachNgay', vao: [1796655600000, 1796576400000], ra: 0, bao: '22:00 và 00:00 cùng ngày 7/12 (giờ VN): cách 22 tiếng nhưng vẫn hôm nay.' },
        { goi: 'cachNgay', vao: [1796536800000, 1796623200000], ra: -1, bao: 'Chiều 6/12 so với chiều 7/12: hôm qua.' }
      ] },
    { k: 'thu', id: '34t3', loai: 'js',
      de: 'Viết `taoBoDem(toiDa, cuaSoMs)` trả về hàm `thu(khoa, bayGio)` theo đúng luật của `dem-gioi-han.js`:\n\n- Khoá chưa có, **hoặc** cửa sổ của nó đã hết (`hetHan <= bayGio`): mở cửa sổ mới (`so = 1`, `hetHan = bayGio + cuaSoMs`), trả `true`.\n- Còn trong cửa sổ và `so < toiDa`: tăng `so`, trả `true`.\n- Ngược lại trả `false`.\n\nMỗi khoá đếm riêng. Hàm `kichBan` ở cuối dùng để chấm: giữ nguyên. Nó dựng lại đúng cảnh lách biên trong bài học.',
      mau: ma`
        function taoBoDem(toiDa, cuaSoMs) {
          let so = 0;
          return function thu(khoa, bayGio) {
            if (so < toiDa) { so += 1; return true; }
            return false;
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const thu = taoBoDem(3, 60_000);
          const ra = [0, 58_000, 59_000, 59_500, 60_000, 60_100, 60_200, 60_300].map((t) => thu('sdt:ab', t));
          ra.push(thu('sdt:cd', 60_300));
          return ra;
        }
        console.log(kichBan());
      `,
      giai: ma`
        function taoBoDem(toiDa, cuaSoMs) {
          const bang = new Map();
          return function thu(khoa, bayGio) {
            const o = bang.get(khoa);
            if (!o || o.hetHan <= bayGio) {
              bang.set(khoa, { so: 1, hetHan: bayGio + cuaSoMs });
              return true;
            }
            if (o.so < toiDa) { o.so += 1; return true; }
            return false;
          };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const thu = taoBoDem(3, 60_000);
          const ra = [0, 58_000, 59_000, 59_500, 60_000, 60_100, 60_200, 60_300].map((t) => thu('sdt:ab', t));
          ra.push(thu('sdt:cd', 60_300));
          return ra;
        }
        console.log(kichBan());
      `,
      giai_thich: 'Mã mẫu có một bộ đếm chung cho mọi khoá và không bao giờ hết cửa sổ: người thứ hai bị chặn vì người thứ nhất, và người thứ nhất bị chặn vĩnh viễn. Kết quả đúng cũng cho thấy điểm yếu của cửa sổ cố định: các lượt lúc 0, 58 và 59 giây qua, lúc 59,5 giây bị chặn, nhưng tới đúng 60 giây cửa sổ mới mở và thêm ba lượt nữa qua. Từ giây 58 tới giây 60,2 có **5 lượt** đi qua một giới hạn “3 lượt mỗi phút”. Vì thế dự án chồng thêm cửa sổ giờ, cửa sổ ngày cho cùng một số điện thoại.',
      goi_y: ['Dùng `new Map()` với khoá là `khoa`, giá trị `{ so, hetHan }`.', 'Điều kiện mở cửa sổ mới: `!o || o.hetHan <= bayGio`.', 'Kết quả mong đợi của `kichBan`: `[true, true, true, false, true, true, true, false, true]`.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: [true, true, true, false, true, true, true, false, true], bao: 'Hết cửa sổ (đúng mốc 60 giây) phải mở cửa sổ mới; mỗi khoá đếm riêng.' }
      ] },
    { k: 'may', tieu: 'Thời gian trong dự án', buoc: [
      'Liệt kê các cửa sổ đếm của bộ giới hạn: `grep -rn "windowMs" server/src`. Đọc từng dòng: đơn vị là gì, cửa sổ dài bao lâu?',
      'Liệt kê các lần gọi `giuLuot`: `grep -rn "giuLuot(" server/src`. Đơn vị tham số cuối là gì? Lúc viết bài, xin mã xác minh có ba khoá theo số điện thoại (`sdt-phut`, `sdt-gio`, `sdt-ngay`): tự đọc con số của từng khoá.',
      'Tìm mọi chỗ đọc giờ Việt Nam: `grep -rn "Asia/Ho_Chi_Minh" server/src src`. Có chỗ nào dùng `toISOString().slice(0, 10)` để lấy “hôm nay” không? (`grep -rn "toISOString().slice(0, 10)" server/src src`)',
      'F12 → Console: `new Date(\'2026-12-07\').toString()` và `new Date(\'2026-12-07T00:00\').toString()`. Hai dòng lệch nhau mấy tiếng trên máy bạn?'
    ] },
    { k: 'tu-luan', id: '34-cua-so', de: 'Trần tin nhắn gửi mã mỗi ngày dùng khoá `tran-ngay:<ngày VN>` với cửa sổ 26 giờ. (1) Nếu đổi `ngayVN()` thành `new Date().toISOString().slice(0, 10)`, trần sẽ đặt lại lúc mấy giờ theo giờ Việt Nam, và ai thấy sai? (2) Nếu khoá chỉ là `tran-ngay` (không có ngày) và cửa sổ 24 giờ, trần còn là “mỗi ngày” không? (3) Bạn chọn cửa sổ cố định hay cửa sổ trượt cho giới hạn “3 mã mỗi giờ cho một số điện thoại”? Nêu lý do bằng cả hai mặt: an toàn và chi phí lưu trữ.',
      goi_y: 'Đạt khi nêu: (1) 7 giờ sáng giờ Việt Nam (0 giờ UTC). “Ngày” của hệ thống không còn là ngày ở phường: tin xin mã lúc 2 giờ sáng ngày 9 bị tính vào ngày 8, nhật ký “chạm trần hôm 8/12” không khớp với lịch của cán bộ, lãnh đạo đặt trần mỗi ngày mà không biết nó đặt lại giữa buổi sáng. Còn chuyện dồn lượt ngay trước và ngay sau lúc đặt lại thì trần theo ngày nào cũng có, đặt lại lúc nửa đêm hay 7 giờ đều vậy: đó không phải cái sai riêng của UTC. (2) Không: cửa sổ mở từ lượt **đầu tiên**, nên “ngày” bắt đầu lúc nào tuỳ người gửi tin đầu tiên, có thể là 15 giờ chiều; có ngày trong khoá thì sang ngày mới luôn đúng nửa đêm. (3) Chấp nhận cả hai nếu lý do đúng: cửa sổ cố định rẻ (hai giá trị mỗi khoá, một câu UPDATE), lách biên được gần gấp đôi nhưng đã có cửa sổ ngày chặn ở trên; cửa sổ trượt chính xác nhưng mỗi khoá nhớ tới 3 mốc và câu lệnh phức tạp hơn. Điểm cộng: nhận ra với mã xác minh mỗi lượt là tiền thật, nên đáng chồng nhiều lớp.' }
  ],
  kiem: [
    { id: '34a', hoi: '`Date.now()` trả về gì?', chon: ['Chuỗi ngày giờ theo giờ Việt Nam', 'Số giây từ đầu ngày hôm nay', 'Một đối tượng Date', 'Số mili giây kể từ 1/1/1970 giờ UTC: một con số, không có múi giờ'], dung: 3, giai: 'Múi giờ chỉ xuất hiện khi đọc con số đó ra cho người xem.' },
    { id: '34b', hoi: '17:30 ngày 7/12 giờ UTC là mấy giờ ở Việt Nam?', chon: ['10:30 ngày 7/12', '00:30 ngày 8/12', '17:30 ngày 7/12', '00:30 ngày 7/12'], dung: 1, giai: 'Việt Nam là UTC+7: cộng 7 tiếng, sang ngày mới.' },
    { id: '34c', hoi: 'Vì sao `ngayVN` dùng `timeZone: \'Asia/Ho_Chi_Minh\'` thay vì `toISOString().slice(0, 10)`?', chon: ['`toISOString` cho ngày UTC: từ 0 tới 7 giờ sáng ở Việt Nam nó vẫn là hôm qua, trần mỗi ngày sẽ đặt lại lúc 7 giờ sáng', 'Vì `toISOString` chậm hơn', 'Vì `toISOString` không có trên Node', 'Không khác gì nhau'], dung: 0, giai: 'Máy chủ thường chạy giờ UTC; “hôm nay” phải là hôm nay ở phường.' },
    { id: '34d', hoi: '`new Date(2026, 11, 7)` là ngày nào?', chon: ['7/11/2026', '11/7/2026', '7/12/2026', 'Báo lỗi vì tháng 11'], dung: 2, giai: 'Tháng đếm từ 0: 11 là tháng 12.' },
    { id: '34e', hoi: 'Dự án có `giuLuot(pool, khoa, 3, 3600)` và `windowMs: 60_000`. Hai con số cuối dùng đơn vị gì?', chon: ['Cùng là mili giây', 'Giây và mili giây: nhầm là lệch 1000 lần mà không báo lỗi', 'Cùng là giây', 'Phút và giây'], dung: 1, giai: 'Viết đơn vị vào tên (`Ms`, `giay`) và viết phép nhân ra.' },
    { id: '34f', hoi: 'Điểm yếu của cửa sổ cố định là gì, và dự án bịt thế nào?', chon: ['Tốn bộ nhớ; dự án dùng Redis', 'Không có điểm yếu', 'Chậm; dự án dùng bộ nhớ đệm', 'Dồn lượt ở cuối cửa sổ cũ và đầu cửa sổ mới, gần gấp đôi giới hạn trong quãng ngắn; dự án chồng cửa sổ phút, giờ, ngày'], dung: 3, giai: 'Lách được lớp này thì đụng lớp trên.' },
    { id: '34g', hoi: 'Vì sao lưu hạn là mốc tuyệt đối (`het_han`) chứ không lưu “còn 5 phút”?', chon: ['Cho đỡ tốn chỗ', 'Vì MySQL không lưu được số phút', 'Mốc tuyệt đối so được bất kỳ lúc nào; “còn bao lâu” sai ngay sau khi ghi và phải cập nhật liên tục', 'Vì mã hết hạn phải được xoá ngay'], dung: 2, giai: 'An toàn nằm ở chỗ so `het_han` khi đọc, không phụ thuộc việc dọn.' },
    { id: '34h', hoi: '`dem-gioi-han.js` ghi và so hạn bằng `NOW()` của MySQL; `giu-cho-gui.js` ghi và so bằng giờ của Node. Nguyên tắc chung là gì?', chon: ['Trong một bảng, ghi và so bằng cùng một đồng hồ, để độ lệch giữa hai máy không cộng vào hạn', 'Luôn dùng giờ MySQL', 'Luôn dùng giờ Node', 'Đồng hồ nào cũng như nhau'], dung: 0, giai: 'Hai máy luôn lệch nhau một chút.' }
  ],
  them: [
    { k: 'thu', id: '34u', loai: 'js', cao: true,
      de: 'Thử thách: viết `taoBoDemTruot(toiDa, cuaSoMs)` trả về đối tượng `{ thu, dem }` theo **cửa sổ trượt**:\n\n- `thu(khoa, bayGio)`: bỏ các mốc đã lưu của khoá mà `mốc <= bayGio - cuaSoMs`; nếu số mốc còn lại `< toiDa` thì lưu `bayGio` và trả `true`, không thì trả `false`. Lượt bị từ chối **không** được lưu.\n- `dem(khoa)`: số mốc đang lưu cho khoá (khoá chưa có là 0).\n\nBộ nhớ phải gọn: một khoá không bao giờ giữ quá `toiDa` mốc. Hai hàm `kichBan` và `kichBanDai` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        function taoBoDemTruot(toiDa, cuaSoMs) {
          const bang = new Map();
          function thu(khoa, bayGio) {
            const ds = bang.get(khoa) ?? [];
            ds.push(bayGio);
            bang.set(khoa, ds);
            return ds.length <= toiDa;
          }
          function dem(khoa) { return (bang.get(khoa) ?? []).length; }
          return { thu, dem };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const { thu } = taoBoDemTruot(3, 60_000);
          return [0, 58_000, 59_000, 59_500, 60_000, 60_100, 60_200, 118_000, 119_000].map((t) => thu('sdt:ab', t));
        }
        function kichBanDai() {
          const { thu, dem } = taoBoDemTruot(3, 10_000);
          let qua = 0, lonNhat = 0;
          for (let t = 0; t < 1_000_000; t += 1_000) {
            if (thu('may:1', t)) qua++;
            lonNhat = Math.max(lonNhat, dem('may:1'));
          }
          return [qua, lonNhat, dem('may:2')];
        }
        console.log(kichBan(), kichBanDai());
      `,
      giai: ma`
        function taoBoDemTruot(toiDa, cuaSoMs) {
          const bang = new Map();
          function thu(khoa, bayGio) {
            const ds = (bang.get(khoa) ?? []).filter((moc) => moc > bayGio - cuaSoMs);
            if (ds.length >= toiDa) {
              bang.set(khoa, ds);
              return false;
            }
            ds.push(bayGio);
            bang.set(khoa, ds);
            return true;
          }
          function dem(khoa) { return (bang.get(khoa) ?? []).length; }
          return { thu, dem };
        }

        // --- Dùng để chấm, giữ nguyên ---
        function kichBan() {
          const { thu } = taoBoDemTruot(3, 60_000);
          return [0, 58_000, 59_000, 59_500, 60_000, 60_100, 60_200, 118_000, 119_000].map((t) => thu('sdt:ab', t));
        }
        function kichBanDai() {
          const { thu, dem } = taoBoDemTruot(3, 10_000);
          let qua = 0, lonNhat = 0;
          for (let t = 0; t < 1_000_000; t += 1_000) {
            if (thu('may:1', t)) qua++;
            lonNhat = Math.max(lonNhat, dem('may:1'));
          }
          return [qua, lonNhat, dem('may:2')];
        }
        console.log(kichBan(), kichBanDai());
      `,
      giai_thich: 'Cùng chuỗi thời điểm với bài cửa sổ cố định, giờ lúc 60 giây chỉ **một** lượt qua (mốc 0 vừa trượt ra khỏi cửa sổ), không phải ba: không còn biên để lách. Mã mẫu lưu cả lượt bị từ chối và không bao giờ bỏ mốc cũ, nên một máy gửi liên tục bị chặn mãi mãi và bộ nhớ phình theo số lần gửi. Kịch bản dài: 1000 lần thử cách nhau 1 giây, cửa sổ 10 giây, tối đa 3, cho qua đúng 3 lượt mỗi 10 giây (300 lượt), và không lúc nào giữ quá 3 mốc. Cái giá so với cửa sổ cố định: mỗi khoá nhớ tới `toiDa` con số thay vì hai, và câu lệnh SQL tương ứng phức tạp hơn nhiều.',
      goi_y: ['Bước đầu của `thu`: `const ds = (bang.get(khoa) ?? []).filter((moc) => moc > bayGio - cuaSoMs);`.', 'Hết lượt thì vẫn `bang.set(khoa, ds)` (để lưu bản đã dọn) rồi `return false`, **không** `push`.', 'Kết quả mong đợi của `kichBan`: `[true, true, true, false, true, false, false, true, true]`.'],
      kiem: [
        { goi: 'kichBan', vao: [], ra: [true, true, true, false, true, false, false, true, true], bao: 'Lúc 60 giây chỉ mốc 0 trượt ra: chỉ một lượt mới được qua.' },
        { goi: 'kichBanDai', vao: [], ra: [300, 3, 0], bao: 'Lượt bị từ chối không được lưu; mốc cũ phải bị bỏ; không giữ quá toiDa mốc.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: Date và thời gian', url: 'https://javascript.info/date', loai: 'bai' },
      { ten: 'MDN: Intl.DateTimeFormat (tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat', loai: 'doc' },
      { ten: 'Cloudflare: các kiểu giới hạn tần suất, cửa sổ cố định và cửa sổ trượt (tiếng Anh)', url: 'https://blog.cloudflare.com/counting-things-a-lot-of-different-things/', loai: 'bai' },
      { ten: 'Tìm video: “JavaScript Date time zones”', url: 'https://www.youtube.com/results?search_query=javascript+date+time+zones', loai: 'video' }
    ] }
  ]
};
