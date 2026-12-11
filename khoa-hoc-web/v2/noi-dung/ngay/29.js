'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 29,
  muc_tieu: [
    'Viết if / else if / else, toán tử ba ngôi và switch; dùng “trả về sớm” để mã phẳng, dễ đọc',
    'Hiểu vì sao thứ tự các nhánh quyết định kết quả, qua hàm đoán mức khẩn thật của dự án',
    'Dùng for, for…of, while, break, continue; vòng lặp nào cũng phải có điểm dừng',
    'Viết vòng thử lại có giới hạn số lần và chỉ thử lại lỗi đáng thử, như thuLaiKhiKeKhoa'
  ],
  hoc: [
    { k: 'p', t: 'Máy chạy mã từ trên xuống, từng dòng một. Hai thứ làm cho mã “biết suy nghĩ”: **rẽ nhánh** (gặp điều kiện này thì làm việc này, không thì việc khác) và **vòng lặp** (làm lại một việc cho từng phần tử, hoặc cho tới khi xong). Hôm nay đọc cả hai qua hai đoạn mã thật: hàm đoán **mức khẩn** của một tin, và vòng **thử lại** khi cơ sở dữ liệu kẹt khoá.' },

    { k: 'h', t: 'if, else if, else' },
    { k: 'ma', ngon: 'js', t: ma`
      const soPhut = 12;

      if (soPhut < 5) {
        console.log('Vừa gửi xong');
      } else if (soPhut < 60) {
        console.log(\`Gửi \${soPhut} phút trước\`);
      } else {
        console.log('Gửi hơn một giờ trước');
      }
    ` },
    { k: 'ds', t: [
      'Điều kiện trong `if (…)` được xét theo **đúng/sai** ([[27]]): `0`, `\'\'`, `null`, `undefined`, `NaN` là sai. Muốn kiểm “chưa có giá trị” mà 0 vẫn hợp lệ thì viết rõ `x === null`, đừng viết `if (!x)`.',
      'Các nhánh xét **từ trên xuống**, gặp nhánh đúng đầu tiên là chạy nó rồi bỏ qua hết phần còn lại.',
      'Luôn có ngoặc nhọn `{ }`, kể cả khi chỉ một dòng: thêm dòng thứ hai mà quên ngoặc là lỗi kinh điển.'
    ] },

    { k: 'h', t: 'Trả về sớm: mã phẳng thay vì lồng sâu' },
    { k: 'ma', ngon: 'js', t: ma`
      // Lồng sâu: khó đọc, khó thấy nhánh nào trả về gì
      function docTran(g) {
        if (typeof g === 'string') {
          if (g.length >= 1 && g.length <= 7) {
            // ... còn một tầng nữa
          }
        }
        return null;
      }

      // Trả về sớm: loại trường hợp xấu trước, phần chính nằm phẳng ở cuối
      function docTran2(g) {
        if (typeof g !== 'string') return null;
        if (g.length < 1 || g.length > 7) return null;
        // ... đến đây chắc chắn g hợp lệ
        return Number(g);
      }
    ` },
    { k: 'p', t: 'Bạn đã viết kiểu này ở bài thử thách Ngày 27. Đây cũng là cách viết **an toàn**: mỗi dòng đầu hàm là một **chốt chặn** (guard). Thiếu điều kiện nào thì dừng ngay, phần xử lý chính không bao giờ thấy dữ liệu xấu. Nhiều route của máy chủ mở đầu bằng vài chốt kiểu `if (!hopLe) return res.status(400).json(…)`.' },

    { k: 'h', t: 'Thứ tự các nhánh là một quyết định' },
    { k: 'p', t: 'Mỗi tin gửi vào được máy chủ **tự đoán mức khẩn**: bình thường, quan trọng, khẩn. Hàm `doanMucKhan` trong `server/src/lib/phan-loai.js` là một chuỗi `if … return` xếp theo thứ tự ưu tiên. Rút gọn lại:' },
    { k: 'ma', ngon: 'js', t: ma`
      function doanMucKhan(vb, cd) {
        // 1. Từ khoá nguy cấp trong câu ("đang đánh nhau", "chảy máu"...) -> khẩn ngay
        if (khopKhan.length > 0) return { suggestedUrgency: 'urgent', ... };
        // 2. Bản thân loại vụ việc thuộc diện khẩn
        if (khanTheoChuDe === 'urgent') return { suggestedUrgency: 'urgent', ... };
        // 3. Vụ việc nghiêm trọng lại có trẻ em liên quan -> nâng lên khẩn
        if (coTreEm && khanTheoChuDe === 'important') return { suggestedUrgency: 'urgent', ... };
        // 4. Từ khoá cho thấy việc kéo dài, ảnh hưởng nhiều người
        if (khopQuanTrong.length > 0) return { suggestedUrgency: 'important', ... };
        // 5. Loại vụ việc thuộc diện nghiêm trọng
        if (khanTheoChuDe === 'important') return { suggestedUrgency: 'important', ... };
        return { suggestedUrgency: 'normal', urgencyReason: '' };
      }
    ` },
    { k: 'ds', t: [
      '**Bước 1 đứng đầu** vì nó trả lời câu hỏi “có đang xảy ra không?”. Đang xảy ra thì khẩn, không cần xét gì thêm.',
      '**Bước 3 đứng trước bước 4.** Nếu đảo lại, một tin bạo hành trẻ em có chữ “kéo dài” sẽ dừng ở bước 4 với mức “quan trọng”, không bao giờ tới được chỗ nâng lên “khẩn”.',
      'Chú thích trong mã kể lại một bài học: **trước đây chỉ xét từ khoá**, nên một tin báo bạo hành trẻ em viết bình tĩnh, không có từ nào gấp gáp, bị xếp mức bình thường: “sai bản chất”. Vì vậy có thêm nguồn tín hiệu thứ hai là chủ đề vụ việc.',
      'Mỗi nhánh trả về cả **lý do** (`urgencyReason`) và từ khoá đã bắt được: màn hình cán bộ chỉ ra được “vì sao hệ thống cho là khẩn”.'
    ] },
    { k: 'luat', t: 'Kiểm ở backend, luôn luôn. Trình duyệt có gửi lên một trường mức khẩn thì máy chủ cũng **bỏ qua**, rồi tự gọi `danhGiaMucKhan(content)`. Chú thích trong `routes/submissions.js` nói vì sao: chọn tay thì kẻ phá tự gắn “khẩn cấp” cho tin rác để chen lên đầu hàng chờ của cán bộ, đẩy tin khẩn thật xuống dưới.' },
    { k: 'du-an', t: 'Hàm bọc bên ngoài, `danhGiaMucKhan`, còn một chốt nữa: `[\'normal\', \'important\', \'urgent\'].includes(kq.suggestedUrgency) ? kq.suggestedUrgency : \'normal\'`. Giá trị nằm ngoài danh sách cho phép (do lỗi lập trình sau này, chẳng hạn) không bao giờ lọt vào cơ sở dữ liệu. Allow-list (luật 5) áp cả cho dữ liệu **chính mình** sinh ra.' },

    { k: 'h', t: 'Ba ngôi và switch' },
    { k: 'ma', ngon: 'js', t: ma`
      // Ba ngôi: điều kiện ? giá trị khi đúng : giá trị khi sai
      const nhan = daXacMinh ? 'Đã xác minh số điện thoại' : '';

      // switch: so một giá trị với nhiều trường hợp
      function tenMuc(muc) {
        switch (muc) {
          case 'urgent':    return 'Khẩn';
          case 'important': return 'Quan trọng';
          case 'normal':    return 'Bình thường';
          default:          return 'Không rõ';   // luôn có default
        }
      }
    ` },
    { k: 'ds', t: [
      'Ba ngôi dùng cho **một giá trị** chọn giữa hai. Lồng ba ngôi trong ba ngôi thì đổi sang `if`.',
      '`switch` so bằng `===`. Trong mỗi `case`, nếu không `return` thì phải `break`, không thì máy **chạy tràn** xuống case tiếp theo. Dùng `return` như trên thì khỏi lo.',
      'Nhánh `default` là chỗ cho “mọi thứ khác”. Khi switch quyết định **quyền**, `default` phải là **cấm**: vai trò lạ, vai trò gõ sai, vai trò thêm sau này mà quên khai báo, đều bị từ chối.'
    ] },
    { k: 'du-an', t: 'Dự án không rải `if (role === \'admin\')` khắp các route. `server/src/lib/vai-tro.js` giữ **một danh sách duy nhất** `LANH_DAO = Object.freeze([\'admin\', \'manager\'])` và một hàm `laLanhDao(staff)` trả về `LANH_DAO.includes(staff?.role)`. Chú thích giải thích: quyền rải thành chuỗi ở từng route “chính là cách quyền của từng vai trò đã trôi dần qua các bản vá”. Vai trò không có trong danh sách thì `includes` ra `false`: mặc định là cấm ([[64]]).' },

    { k: 'h', t: 'Vòng lặp' },
    { k: 'bang', dau: ['Kiểu', 'Mẫu', 'Dùng khi'],
      dong: [
        ['`for` cổ điển', '`for (let i = 0; i < n; i++) { … }`', 'Cần số thứ tự `i`, hoặc bước nhảy khác 1, hoặc so phần tử `i` với `i - 1`'],
        ['`for…of`', '`for (const tu of dsTu) { … }`', 'Đi qua từng phần tử của mảng, từng ký tự của chuỗi. Dùng nhiều nhất'],
        ['`while`', '`while (dieuKien) { … }`', 'Không biết trước bao nhiêu vòng: lặp cho tới khi điều kiện sai'],
        ['`break`', 'trong thân vòng', 'Thoát hẳn vòng lặp'],
        ['`continue`', 'trong thân vòng', 'Bỏ phần còn lại của vòng này, sang vòng sau']
      ] },
    { k: 'ma', ngon: 'js', t: ma`
      const dsSdt = ['0938271645', '', '0901234567', 'abc'];
      for (const sdt of dsSdt) {
        if (sdt === '') continue;           // bỏ ô trống, sang số sau
        if (sdt.length !== 10) {
          console.log('Gặp số hỏng, dừng:', sdt);
          break;                            // thoát hẳn
        }
        console.log('Xử lý', sdt);
      }
    ` },
    { k: 'canh', t: '**Vòng lặp nào cũng phải có điểm dừng.** `while (true)` mà quên `break`, hay `i` không bao giờ tăng, là chương trình chạy mãi. Trên trình duyệt: tab treo. Trên máy chủ Node còn tệ hơn: Node chạy JavaScript trên **một luồng** ([[56]]), một vòng vô tận làm **mọi** người dân đang gửi tin phải chờ. Đây cũng là lý do mọi vòng lặp chạy trên dữ liệu người gửi phải có trần: trong route gửi tin, nội dung bị `sanitizeText` cắt theo trần độ dài ([[28]]) **trước** khi tới hàm đoán mức khẩn và các vòng lặp phân tích.' },
    { k: 'du-an', t: 'Một vòng `while` có trần thật: bộ nhớ đệm trong `server/src/lib/nho-tam.js` sau khi thêm một mục mới chạy `while (daNho.size > toiDa) daNho.delete(daNho.keys().next().value);`, tức là **xoá mục cũ nhất cho tới khi số mục không vượt trần**. Không có dòng này, mỗi khoá lạ (do kẻ phá cố tình gửi) lại chiếm thêm bộ nhớ mãi mãi.' },

    { k: 'h', t: 'Thử lại có giới hạn' },
    { k: 'p', t: 'Khi hai người gửi tin đúng cùng lúc, cơ sở dữ liệu đôi khi **kẹt khoá** (deadlock): mỗi bên giữ một thứ bên kia cần. MySQL gỡ bằng cách huỷ một câu lệnh. Câu lệnh bị huỷ đó **chạy lại là được**. `server/src/lib/giu-cho-gui.js`:' },
    { k: 'ma', ngon: 'js', t: ma`
      const SO_LAN_THU = 3;

      /** Chạy lại khi bị InnoDB huỷ vì khoá; lỗi khác (kể cả trùng khoá) ném ngay */
      async function thuLaiKhiKeKhoa(viec) {
        for (let lan = 1; ; lan += 1) {
          try {
            return await viec();
          } catch (e) {
            if (!keKhoa(e) || lan >= SO_LAN_THU) throw e;
            /* Chờ ngắn, lệch ngẫu nhiên: hai bên vừa kẹt nhau không lao vào lại cùng lúc */
            await ngu(10 * lan + Math.floor(Math.random() * 20));
          }
        }
      }
    ` },
    { k: 'so', t: [
      '`for (let lan = 1; ; lan += 1)`: **không có điều kiện dừng** ở giữa. Vòng chỉ thoát bằng `return` (làm xong) hoặc `throw` (bỏ cuộc). Viết thế để không có đường thứ ba nào “lặng lẽ rơi ra khỏi vòng” mà không báo gì.',
      '`try { … } catch (e) { … }`: thử chạy, lỗi thì nhảy vào `catch` ([[33]]). `async`/`await` là để chờ cơ sở dữ liệu trả lời ([[40]]); hôm nay coi như chạy tuần tự.',
      '**Chỉ thử lại lỗi đáng thử.** `keKhoa(e)` chỉ đúng với hai mã lỗi kẹt khoá của MySQL. Lỗi **trùng khoá** thì không thử lại: nó nghĩa là chỗ đã có lần gửi khác giữ, chạy lại vẫn trùng.',
      '**Có trần**: `lan >= SO_LAN_THU` thì ném lỗi ra ngoài. Thử lại vô hạn là biến một lần kẹt thành một vòng treo.',
      '**Chờ tăng dần, lệch ngẫu nhiên**: lần 1 chờ khoảng 10–30 ms, lần 2 khoảng 20–40 ms. Phần ngẫu nhiên tránh cảnh hai yêu cầu vừa kẹt nhau lại cùng thử đúng một lúc và kẹt tiếp.'
    ] },
    { k: 'meo', t: 'Cùng tệp đó có một mẹo chống kẹt khoá ngay từ đầu: hàm `khoaCuaLanGui` lập danh sách các khoá cần giữ (theo mạng, theo số điện thoại, theo nội dung, mỗi khoá chỉ thêm khi có giá trị: `if (phoneHash) ds.push(…)`), rồi **sắp xếp** trước khi giữ. Hai người cùng cần hai chìa khoá, nếu ai cũng lấy chìa A trước chìa B thì không bao giờ có cảnh mỗi người cầm một chìa đứng chờ nhau.' }
  ],
  lam: [
    { k: 'thu', id: '29t', loai: 'js',
      de: 'Cho danh sách mức khẩn của các tin trong ngày. Dùng **một vòng lặp** và **if / else if / else** (hoặc `switch`) để đếm, rồi in ra **đúng bốn dòng**, theo thứ tự:\n\n- `Khẩn: 2`\n- `Quan trọng: 1`\n- `Bình thường: 3`\n- `Không hợp lệ: 1`\n\nGiá trị nào không phải `urgent`, `important`, `normal` thì tính là không hợp lệ.',
      mau: ma`
        const dsMuc = ['normal', 'urgent', 'important', 'urgent', 'normal', 'khan-cap-lam', 'normal'];
        let khan = 0;
        let quanTrong = 0;
        let binhThuong = 0;
        let khongHopLe = 0;

        // Viết vòng lặp ở đây

        console.log('Khẩn: ' + khan);
      `,
      giai: ma`
        const dsMuc = ['normal', 'urgent', 'important', 'urgent', 'normal', 'khan-cap-lam', 'normal'];
        let khan = 0;
        let quanTrong = 0;
        let binhThuong = 0;
        let khongHopLe = 0;

        for (const muc of dsMuc) {
          if (muc === 'urgent') {
            khan++;
          } else if (muc === 'important') {
            quanTrong++;
          } else if (muc === 'normal') {
            binhThuong++;
          } else {
            khongHopLe++;
          }
        }

        console.log('Khẩn: ' + khan);
        console.log('Quan trọng: ' + quanTrong);
        console.log('Bình thường: ' + binhThuong);
        console.log('Không hợp lệ: ' + khongHopLe);
      `,
      giai_thich: 'Nhánh `else` cuối là chỗ hứng **mọi giá trị lạ**: không cần biết trước kẻ phá hay lỗi lập trình sẽ gửi gì. Nếu viết bốn câu `if` riêng rẽ mà không có `else`, giá trị lạ lặng lẽ không được đếm ở đâu cả: tổng bốn dòng không bằng số tin, và không ai biết có dữ liệu hỏng.',
      goi_y: ['`for (const muc of dsMuc) { … }`', 'Bên trong: `if (muc === \'urgent\') { khan++; } else if (…) { … } else { khongHopLe++; }`.', 'Đừng quên in thêm ba dòng sau dòng “Khẩn”.'],
      kiem: [{ log: 'Khẩn: 2' }, { log: 'Quan trọng: 1' }, { log: 'Bình thường: 3' }, { log: 'Không hợp lệ: 1' }, { log_so: 4 }, { ma_co: 'for' }, { khong_loi: true }] },
    { k: 'thu', id: '29t2', loai: 'js',
      de: 'Viết lại bộ khung của `doanMucKhan`: hàm `mucKhan(coTuKhoaKhan, chuDe, coTreEm, coTuKhoaQuanTrong)` trả về `\'urgent\'`, `\'important\'` hoặc `\'normal\'`, xét **đúng thứ tự** năm bước:\n\n1. Có từ khoá nguy cấp → `urgent`.\n2. `chuDe` là `\'urgent\'` → `urgent`.\n3. Có trẻ em **và** `chuDe` là `\'important\'` → `urgent`.\n4. Có từ khoá quan trọng → `important`.\n5. `chuDe` là `\'important\'` → `important`.\n\nCòn lại → `normal`. Mã mẫu xếp sai thứ tự hai bước: tìm ra và sửa.',
      mau: ma`
        function mucKhan(coTuKhoaKhan, chuDe, coTreEm, coTuKhoaQuanTrong) {
          if (coTuKhoaKhan) return 'urgent';
          if (chuDe === 'urgent') return 'urgent';
          if (coTuKhoaQuanTrong) return 'important';
          if (coTreEm) return 'urgent';
          if (chuDe === 'important') return 'important';
          return 'normal';
        }
        console.log(mucKhan(false, 'important', true, true));
      `,
      giai: ma`
        function mucKhan(coTuKhoaKhan, chuDe, coTreEm, coTuKhoaQuanTrong) {
          if (coTuKhoaKhan) return 'urgent';
          if (chuDe === 'urgent') return 'urgent';
          if (coTreEm && chuDe === 'important') return 'urgent';
          if (coTuKhoaQuanTrong) return 'important';
          if (chuDe === 'important') return 'important';
          return 'normal';
        }
        console.log(mucKhan(false, 'important', true, true));
      `,
      giai_thich: 'Mã mẫu sai **hai** chỗ, và cả hai đều do thứ tự và điều kiện của nhánh: (1) xét từ khoá quan trọng trước trẻ em, nên tin nghiêm trọng có trẻ em mà có chữ “kéo dài” dừng ở `important`; (2) nhánh trẻ em thiếu điều kiện `chuDe === \'important\'`, nên tin bình thường có nhắc “học sinh” cũng bị đẩy lên khẩn. Lỗi thứ hai làm hàng khẩn đầy tin không khẩn: cán bộ quen dần với chữ “khẩn” và bắt đầu bỏ qua nó.',
      goi_y: ['Bước 3 cần cả hai điều kiện: `coTreEm && chuDe === \'important\'`.', 'Đưa bước 3 lên trước dòng `if (coTuKhoaQuanTrong)`.'],
      kiem: [
        { goi: 'mucKhan', vao: [true, 'normal', false, false], ra: 'urgent' },
        { goi: 'mucKhan', vao: [false, 'urgent', false, false], ra: 'urgent' },
        { goi: 'mucKhan', vao: [false, 'important', true, false], ra: 'urgent', bao: 'Vụ việc nghiêm trọng có trẻ em: nâng lên khẩn.' },
        { goi: 'mucKhan', vao: [false, 'important', true, true], ra: 'urgent', bao: 'Xét trẻ em (bước 3) trước từ khoá quan trọng (bước 4).' },
        { goi: 'mucKhan', vao: [false, 'normal', true, false], ra: 'normal', bao: 'Có trẻ em nhưng vụ việc bình thường: không nâng.' },
        { goi: 'mucKhan', vao: [false, 'normal', false, true], ra: 'important' },
        { goi: 'mucKhan', vao: [false, 'important', false, false], ra: 'important' },
        { goi: 'mucKhan', vao: [false, 'normal', false, false], ra: 'normal' },
        { goi: 'mucKhan', vao: [false, 'abc', false, false], ra: 'normal' },
        { goi: 'mucKhan', vao: [true, 'abc', true, true], ra: 'urgent' }
      ] },
    { k: 'thu', id: '29t3', loai: 'js',
      de: 'Mô phỏng vòng thử lại. Viết `thuLai(ketQua, soLanToiDa)`: mảng `ketQua` cho biết kết quả của từng lần chạy (`ketQua[0]` là lần 1, `ketQua[1]` là lần 2…):\n\n- `\'ok\'`: xong, **trả về số lần đã chạy** (lần 1 xong thì trả về 1).\n- `\'ke-khoa\'`: được thử lại, nếu chưa chạm `soLanToiDa`. Chạm rồi thì `throw new Error(\'Hết lượt thử\')`.\n- Bất cứ thứ gì khác (`\'trung-khoa\'`, thiếu phần tử…): **không thử lại**, `throw new Error(\'Lỗi không thử lại: \' + kq)` ngay.\n\n`throw` dừng hàm và báo lỗi cho chỗ gọi; học kỹ ở [[33]]. Dùng `for (let lan = 1; ; lan++)` như mã thật.',
      mau: ma`
        function thuLai(ketQua, soLanToiDa) {
          for (let lan = 1; lan <= soLanToiDa; lan++) {
            if (ketQua[lan - 1] === 'ok') return lan;
          }
          return -1;
        }
        console.log(thuLai(['ke-khoa', 'ok'], 3));
      `,
      giai: ma`
        function thuLai(ketQua, soLanToiDa) {
          for (let lan = 1; ; lan++) {
            const kq = ketQua[lan - 1];
            if (kq === 'ok') return lan;
            if (kq !== 'ke-khoa') throw new Error('Lỗi không thử lại: ' + kq);
            if (lan >= soLanToiDa) throw new Error('Hết lượt thử');
          }
        }
        console.log(thuLai(['ke-khoa', 'ok'], 3));
      `,
      giai_thich: 'Mã mẫu có hai lỗi nguy hiểm vì chúng **im lặng**: thử lại cả lỗi trùng khoá (chạy lại một việc không nên chạy lại), và hết lượt thì trả về `-1` thay vì báo lỗi. Chỗ gọi quên kiểm `-1` là coi như đã xong. Trong mã thật, hết lượt thì `throw e`: lỗi đi lên tới route, người gửi nhận thông báo “thử lại sau”, không có tin nào bị coi là đã lưu khi thật ra chưa (fail-safe, luật 1).',
      goi_y: ['Đầu mỗi vòng: `const kq = ketQua[lan - 1];`.', 'Thứ tự trong thân vòng: xong thì `return lan`; không phải kẹt khoá thì ném ngay; chạm trần thì ném “Hết lượt thử”.', 'Phần tử thiếu cho ra `undefined`, cũng không phải `\'ke-khoa\'`, nên rơi vào nhánh ném ngay.'],
      kiem: [
        { goi: 'thuLai', vao: [['ok'], 3], ra: 1 },
        { goi: 'thuLai', vao: [['ke-khoa', 'ok'], 3], ra: 2 },
        { goi: 'thuLai', vao: [['ke-khoa', 'ke-khoa', 'ok'], 3], ra: 3 },
        { nem: 'thuLai', vao: [['ke-khoa', 'ke-khoa', 'ke-khoa', 'ok'], 3], bao: 'Hết 3 lượt thì phải báo lỗi, không chạy lần thứ 4.' },
        { nem: 'thuLai', vao: [['trung-khoa', 'ok'], 3], bao: 'Lỗi trùng khoá không được thử lại.' },
        { nem: 'thuLai', vao: [[], 3], bao: 'Không có kết quả nào: báo lỗi, không trả -1.' },
        { goi: 'thuLai', vao: [['ok'], 1], ra: 1 },
        { nem: 'thuLai', vao: [['ke-khoa', 'ok'], 1] }
      ] },
    { k: 'may', tieu: 'Rẽ nhánh và vòng lặp trong dự án', buoc: [
      'Mở hàm đoán mức khẩn: `grep -n "function doanMucKhan" server/src/lib/phan-loai.js` rồi mở tệp ở dòng đó. Đọc năm bước và chú thích. Tự hỏi: tin “có người đang đánh nhau ở đầu hẻm” dừng ở bước mấy?',
      'Tìm các vòng thử lại: `grep -rn "SO_LAN_THU\\|lan >= " server/src`. Với mỗi chỗ, trả lời ba câu: thử lại lỗi gì, trần bao nhiêu lần (đọc trong mã, đừng nhớ), hết lượt thì làm gì.',
      'Tự gây một vòng vô tận để thấy nó: mở Terminal, gõ `node`, rồi `while (true) {}`. Cửa sổ đứng im, gõ gì cũng không phản hồi. Bấm Ctrl+C để thoát. Hình dung đó là máy chủ đang phục vụ cả phường.',
      'F12 → Console: `for (let i = 1; i <= 3; i++) console.log(\'Lần\', i)`. Sửa thành `i <= 3; i--` thì sao? (Đừng chạy: đọc và đoán.)'
    ] },
    { k: 'tu-luan', id: '29-thu-tu', de: 'Ba câu: (1) Máy chủ bỏ qua trường mức khẩn mà trình duyệt gửi lên và tự đánh giá. Điều gì xảy ra nếu tin theo giá trị trình duyệt gửi lên? (2) Nêu một cách đổi thứ tự hai nhánh trong `doanMucKhan` làm một tin thật bị xếp sai, và hậu quả với người gửi. (3) Bộ lọc gõ bừa của dự án ghi “thà bỏ lọt còn hơn chặn nhầm”. Với bộ đoán mức khẩn, khi phân vân thì nên nghiêng về “khẩn” hay “bình thường”? Vì sao, và cái giá của lựa chọn đó là gì?',
      goi_y: 'Ví dụ đạt: (1) Kẻ phá gắn “khẩn” cho mọi tin rác để chen hàng; tin khẩn thật bị đẩy xuống; cán bộ mất niềm tin vào nhãn khẩn. Luật 2: kiểm ở máy chủ. (2) Đặt bước 4 (từ khoá quan trọng) trước bước 3 (trẻ em): tin bạo hành trẻ em có chữ “kéo dài”, “nhiều lần” chỉ được “quan trọng”, xử lý chậm, trẻ tiếp tục bị hại. Hoặc đặt bước 5 trước bước 3. (3) Nghiêng về khẩn hơn một chút: xếp nhầm lên khẩn thì tốn công cán bộ xem sớm một tin; xếp nhầm xuống bình thường thì có thể chậm cứu người, hậu quả không hoàn tác được. Cái giá: hàng khẩn có thêm tin không khẩn; nếu quá nhiều, cán bộ quen bỏ qua nhãn khẩn, nên không được nghiêng quá đà (ví dụ không nâng khẩn chỉ vì có chữ “học sinh”). Thêm điểm nếu so với bộ lọc rác: ở đó chặn nhầm là mất tố giác, nên nghiêng về bỏ lọt; hai bộ nghiêng ngược nhau nhưng cùng một nguyên tắc: chọn phía có hậu quả nhẹ, hoàn tác được.' }
  ],
  kiem: [
    { id: '29a', hoi: 'Hàm mở đầu bằng nhiều dòng `if (…) return …;` nối nhau. Lối viết này gọi là gì, lợi ích chính?', chon: ['Đệ quy: chạy nhanh hơn', '“Trả về sớm” (chốt chặn): loại trường hợp xấu trước, mã phẳng, phần chính không thấy dữ liệu xấu', 'Vòng lặp ẩn', 'Lối viết cũ, nên tránh'], dung: 1, giai: 'Mỗi dòng là một chốt; qua hết chốt thì dữ liệu chắc chắn hợp lệ.' },
    { id: '29b', hoi: 'Vì sao `doanMucKhan` xét “từ khoá nguy cấp trong câu” **đầu tiên**?', chon: ['Vì nó chạy nhanh nhất', 'Vì theo thứ tự chữ cái', 'Ngẫu nhiên, đổi thứ tự cũng như nhau', 'Vì nó cho biết việc **đang xảy ra**, nguy hiểm tính mạng: gặp là khẩn ngay, không cần xét gì thêm'], dung: 3, giai: 'Thứ tự nhánh là thứ tự ưu tiên của nghiệp vụ.' },
    { id: '29c', hoi: 'Đi qua từng ký tự của một chuỗi tiếng Việt có emoji, vòng nào hợp nhất?', chon: ['`for (const kyTu of chuoi)`: đi theo ký tự Unicode, không chẻ đôi emoji', '`for (let i = 0; i < chuoi.length; i++)` với `chuoi[i]`', '`while (true)`', '`switch`'], dung: 0, giai: 'Nhớ Ngày 28: `chuoi[i]` đi theo đơn vị UTF-16.' },
    { id: '29d', hoi: '`for (let lan = 1; ; lan += 1)` không có điều kiện dừng. Vòng thoát bằng cách nào?', chon: ['Tự dừng sau 1000 vòng', 'Bằng `return` khi làm xong, hoặc `throw` khi hết lượt hay gặp lỗi không đáng thử', 'Không bao giờ thoát', 'Bằng `continue`'], dung: 1, giai: 'Chỉ hai lối ra, cả hai đều rõ ràng; không có lối “lặng lẽ rơi ra”.' },
    { id: '29e', hoi: '`thuLaiKhiKeKhoa` **không** thử lại lỗi trùng khoá. Vì sao?', chon: ['Vì lỗi trùng khoá hiếm', 'Vì MySQL cấm', 'Trùng khoá nghĩa là chỗ đã có lần gửi khác giữ; chạy lại vẫn trùng, và việc đúng là báo cho người gửi', 'Quên viết'], dung: 2, giai: 'Chỉ thử lại lỗi mà chạy lại có thể thành công (kẹt khoá).' },
    { id: '29f', hoi: 'Thời gian chờ giữa hai lần thử là `10 * lan + Math.floor(Math.random() * 20)` ms. Phần ngẫu nhiên để làm gì?', chon: ['Cho đẹp', 'Để hai yêu cầu vừa kẹt nhau không lao vào lại đúng cùng một lúc và kẹt tiếp', 'Để chậm kẻ tấn công', 'Để đo thời gian'], dung: 1, giai: 'Gọi là “jitter”; tăng dần theo `lan` gọi là “backoff”.' },
    { id: '29g', hoi: 'Một vòng `while` vô tận lọt vào máy chủ Node thì sao?', chon: ['Chỉ yêu cầu đó chậm', 'Node tự ngắt sau 1 giây', 'Không sao, máy nhiều nhân', 'Cả máy chủ đứng: Node chạy JavaScript trên một luồng, mọi yêu cầu khác phải chờ'], dung: 3, giai: 'Mọi vòng lặp trên dữ liệu người gửi phải có trần.' },
    { id: '29h', hoi: '`danhGiaMucKhan` nhận được một mức khẩn lạ (không phải normal / important / urgent). Nó làm gì?', chon: ['Đưa về `\'normal\'`, nhờ kiểm `includes` trong danh sách cho phép', 'Lưu nguyên giá trị lạ', 'Tắt máy chủ', 'Đổi thành `\'urgent\'`'], dung: 0, giai: 'Allow-list áp cả cho giá trị chính hệ thống sinh ra.' }
  ],
  them: [
    { k: 'thu', id: '29u', loai: 'js', cao: true,
      de: 'Thử thách: bộ lọc gõ bừa của dự án bắt kiểu “test test test test”: một từ **lặp liền nhau** nhiều lần. Viết `lapLienNhieuNhat(cau)` trả về số lần lặp liền nhau nhiều nhất của **một từ**:\n\n- Không phân biệt hoa thường; khoảng trắng thừa không tính.\n- Chỉ tính **lặp liền**: “xe máy xe đạp xe tải” có chữ “xe” ba lần nhưng không liền nhau → 1.\n- Câu rỗng hay `null` → 0.\n\nDùng vòng `for` cổ điển và so từ thứ `i` với từ thứ `i - 1`.',
      mau: ma`
        function lapLienNhieuNhat(cau) {
          const tu = cau.split(' ');
          let soLan = 0;
          for (const t of tu) {
            if (t === tu[0]) soLan++;
          }
          return soLan;
        }
        console.log(lapLienNhieuNhat('test test test test'));
      `,
      giai: ma`
        function lapLienNhieuNhat(cau) {
          const gon = String(cau ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
          if (gon === '') return 0;
          const tu = gon.split(' ');
          let tot = 1;
          let dem = 1;
          for (let i = 1; i < tu.length; i++) {
            if (tu[i] === tu[i - 1]) {
              dem++;
              if (dem > tot) tot = dem;
            } else {
              dem = 1;
            }
          }
          return tot;
        }
        console.log(lapLienNhieuNhat('test test test test'));
      `,
      giai_thich: 'Hai biến: `dem` là độ dài **đoạn đang lặp**, `tot` là đoạn dài nhất từng thấy. Gặp từ khác thì `dem` về 1. Bản thật trong `server/src/lib/noi-dung-nham.js` (hàm `doanLapLienNhau`) làm việc này cho cả **cụm 1–4 từ** (“không có gì không có gì”), và chú thích ghi rõ chỉ tính lặp **liền**: “đối tượng A … đối tượng B … đối tượng C” là cách kể bình thường. Và nó chỉ là một tín hiệu: “rất rất rất” trong một lời kể xúc động không làm tin bị chặn. Thà bỏ lọt còn hơn chặn nhầm một tố giác.',
      goi_y: ['Làm gọn trước: `String(cau ?? \'\').toLowerCase().replace(/\\s+/g, \' \').trim()`, rỗng thì `return 0`.', 'Hai biến `let tot = 1; let dem = 1;`, vòng bắt đầu từ `i = 1`.', 'Giống từ trước thì `dem++` và cập nhật `tot`; khác thì `dem = 1`.'],
      kiem: [
        { goi: 'lapLienNhieuNhat', vao: ['test test test test'], ra: 4 },
        { goi: 'lapLienNhieuNhat', vao: ['Tôi bị mất xe máy'], ra: 1 },
        { goi: 'lapLienNhieuNhat', vao: ['xe máy xe đạp xe tải'], ra: 1, bao: 'Chỉ tính lặp liền nhau.' },
        { goi: 'lapLienNhieuNhat', vao: ['Nhà nhà người người'], ra: 2 },
        { goi: 'lapLienNhieuNhat', vao: ['  Đi   đi ĐI về '], ra: 3, bao: 'Không phân biệt hoa thường, bỏ khoảng trắng thừa.' },
        { goi: 'lapLienNhieuNhat', vao: ['a b b c c c d'], ra: 3 },
        { goi: 'lapLienNhieuNhat', vao: ['a a b b b b'], ra: 4, bao: 'Đoạn lặp dài nhất có thể nằm ở cuối câu.' },
        { goi: 'lapLienNhieuNhat', vao: [''], ra: 0 },
        { goi: 'lapLienNhieuNhat', vao: [null], ra: 0 }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: rẽ nhánh if và ?', url: 'https://javascript.info/ifelse', loai: 'bai' },
      { ten: 'javascript.info: vòng lặp while và for', url: 'https://javascript.info/while-for', loai: 'bai' },
      { ten: 'javascript.info: switch', url: 'https://javascript.info/switch', loai: 'bai' },
      { ten: 'MDN: for…of', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of', loai: 'doc' },
      { ten: 'AWS: thử lại với backoff và jitter (tiếng Anh, có hình minh hoạ)', url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/', loai: 'bai' },
      { ten: 'Tìm video: “JavaScript if else loops for beginners”', url: 'https://www.youtube.com/results?search_query=javascript+if+else+loops+for+beginners', loai: 'video' }
    ] }
  ]
};
