'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 31,
  muc_tieu: [
    'Tạo, đọc, thêm bớt phần tử mảng; phân biệt phương thức đổi mảng gốc và phương thức trả mảng mới',
    'Dùng filter, map, some, every, find, includes, reduce và nối chúng thành dây chuyền',
    'Sắp xếp số đúng cách, sao chép trước khi sắp; tính trung vị, tứ phân vị như mã gợi ý ngưỡng ngập',
    'Không tin mảng từ bên ngoài: kiểm Array.isArray, cắt theo trần, báo rõ phần không nhận'
  ],
  hoc: [
    { k: 'p', t: '**Mảng** là một dãy giá trị có thứ tự: danh sách ảnh đính kèm, danh sách từ khoá khẩn, lượng mưa từng giờ, các lần một con đường bị ngập. Hôm nay học các phương thức mảng mà mã của dự án dùng nhiều nhất, và học một mảng có thể **nói dối** thế nào khi nó đến từ người ngoài.' },

    { k: 'h', t: 'Cơ bản' },
    { k: 'ma', ngon: 'js', t: ma`
      const anh = ['a.jpg', 'b.png'];
      anh[0];              // 'a.jpg'   (đếm từ 0)
      anh.at(-1);          // 'b.png'   (phần tử cuối)
      anh.length;          // 2
      anh.push('c.webp');  // thêm vào cuối -> ['a.jpg', 'b.png', 'c.webp']
      anh.includes('b.png');        // true
      anh.indexOf('x.gif');         // -1  (không có)
      Array.isArray(anh);           // true
      Array.isArray('a.jpg');       // false
    ` },
    { k: 'p', t: '`const anh = […]` không có nghĩa là mảng không đổi được: `const` chỉ cấm **gán lại** biến `anh`, còn nội dung mảng vẫn `push` được. Muốn khoá cả nội dung thì dùng `Object.freeze`, như `LANH_DAO = Object.freeze([\'admin\', \'manager\'])` ở [[29]].' },

    { k: 'h', t: 'Đổi mảng gốc, hay trả mảng mới?' },
    { k: 'bang', dau: ['Đổi mảng gốc', 'Trả mảng (hoặc giá trị) mới, gốc giữ nguyên'],
      dong: [
        ['`push`, `pop` (cuối), `unshift`, `shift` (đầu)', '`slice(dau, cuoi)`: cắt một đoạn'],
        ['`splice`: xoá hoặc chèn giữa mảng', '`map`, `filter`, `concat`, `[...a, x]`'],
        ['`sort`, `reverse`', '`toSorted`, `toReversed` (bản mới), hoặc `[...a].sort(…)`'],
        ['`fill`', '`join`, `includes`, `some`, `every`, `find`, `reduce`']
      ] },
    { k: 'canh', t: '**`sort` sắp xếp ngay trên mảng gốc.** Hàm `trungVi` trong `server/src/lib/du-bao-mua.js` viết `const s = [...ds].sort((a, b) => a - b);`: dấu `...` sao chép mảng trước khi sắp. Nếu viết `ds.sort(…)`, chỗ gọi đưa vào một danh sách toạ độ và nhận lại danh sách đó **đã bị xáo thứ tự** sau lưng mình. Hàm nhận mảng thì đừng đổi mảng của người khác.' },

    { k: 'h', t: 'Sắp xếp số: cái bẫy kinh điển' },
    { k: 'ma', ngon: 'js', t: ma`
      [10, 9, 1].sort();                  // [1, 10, 9]   ✗ so như chuỗi: '10' < '9'
      [10, 9, 1].sort((a, b) => a - b);   // [1, 9, 10]   ✓ tăng dần
      [10, 9, 1].sort((a, b) => b - a);   // [10, 9, 1]   ✓ giảm dần
    ` },
    { k: 'p', t: '`sort` không truyền gì thì đổi mọi phần tử thành **chuỗi** rồi so theo bảng chữ. Hàm so sánh `(a, b) => a - b` trả về số âm nếu `a` đứng trước, dương nếu `b` đứng trước. Sắp đối tượng theo một trường: `(a, b) => b.tong - a.tong` (trang nhật ký cán bộ sắp người theo tổng số thao tác, `routes/admin/logs.js`). Sắp chuỗi không cần thứ tự tiếng Việt chuẩn thì `sort()` trơn là đủ, như `[...new Set(ds)].sort()` trong `giu-cho-gui.js` ([[29]]): ở đó chỉ cần **ai cũng sắp giống nhau**.' },

    { k: 'h', t: 'filter, map, some, every, find' },
    { k: 'ma', ngon: 'js', t: ma`
      const mua = [0, 2.5, 12, 30.5, 8, 0];

      mua.filter((x) => x > 0);          // [2.5, 12, 30.5, 8]   giữ phần tử thoả điều kiện
      mua.map((x) => x * 10);            // [0, 25, 120, 305, 80, 0]   biến đổi từng phần tử
      mua.some((x) => x >= 25);          // true   có ít nhất một
      mua.every((x) => x >= 0);          // true   tất cả đều
      mua.find((x) => x > 10);           // 12     phần tử đầu tiên thoả (không có: undefined)
      mua.findIndex((x) => x > 10);      // 2
    ` },
    { k: 'du-an', t: 'Hàm đoán mức khẩn ([[29]]) dùng ba thứ này liền một mạch:\n\n`const coTreEm = CO_TRE_EM.some((k) => coKhop(vb, k));` nghĩa là “có từ nào trong danh sách trẻ em khớp nội dung không”.\n\n`TU_KHOA_KHAN.filter((k) => coKhop(vb, k)).map((k) => k.replace(/^[!~]+/, \'\'))` nghĩa là: giữ các từ khoá khẩn khớp với nội dung, rồi bỏ ký hiệu đánh dấu ở đầu mỗi từ. Kết quả được cắt `.slice(0, 4)` trước khi đưa lên màn hình cán bộ: đủ để giải thích “vì sao khẩn”, không dài vô tận.' },

    { k: 'h', t: 'reduce: gộp cả mảng thành một giá trị' },
    { k: 'ma', ngon: 'js', t: ma`
      // tổng lượng mưa (du-bao-mua.js)
      const tong = mua.reduce((x, y) => x + y, 0);
      //                       ^ dồn  ^ phần tử  ^ giá trị ban đầu

      // lớn nhất
      const lonNhat = mua.reduce((m, x) => (x > m ? x : m), -Infinity);
      Math.max(...mua);   // cũng được, ngắn hơn
    ` },
    { k: 'ds', t: [
      '`reduce` đi qua từng phần tử, mang theo một giá trị **dồn** (`x`), mỗi bước trả về giá trị dồn mới.',
      '**Luôn đưa giá trị ban đầu** (số `0` ở trên). Thiếu nó mà mảng rỗng thì `reduce` báo lỗi “Reduce of empty array with no initial value”. Một ngày chưa có tin nào là đủ làm trang thống kê sập.',
      '`Math.max(...[])` ra `-Infinity`, không báo lỗi nhưng hiện lên màn hình là con số vô nghĩa: kiểm mảng rỗng trước khi hiện.'
    ] },

    { k: 'h', t: 'Đọc một dây chuyền thật: gợi ý ngưỡng ngập' },
    { k: 'p', t: 'Mỗi lần cán bộ bấm “Đang ngập” ở một con đường, hệ thống ghi lại lượng mưa lúc đó. Đủ ba lần trở lên thì `server/src/lib/nguong-ngap.js` **gợi ý** một ngưỡng mưa cho riêng con đường đó (lãnh đạo mới là người quyết định đặt):' },
    { k: 'ma', ngon: 'js', t: ma`
      export function goiYNguong(cacLan) {
        const so = cacLan
          .filter((x) => x !== null && x !== undefined && Number.isFinite(Number(x)))
          .map(Number)
          .sort((a, b) => a - b);
        const kq = { soLan: so.length, thapNhat: so[0] ?? null, caoNhat: so[so.length - 1] ?? null, goiY: null };
        if (so.length < SO_LAN_TOI_THIEU) return kq;
        const q1 = so[Math.floor((so.length - 1) * 0.25)];
        kq.goiY = Math.min(NGUONG_TOI_DA, Math.max(NGUONG_TOI_THIEU, Math.floor(q1 / 5) * 5));
        return kq;
      }
    ` },
    { k: 'so', t: [
      '`filter`: bỏ lần không có số mưa (`null`) và giá trị hỏng. Dữ liệu từ CSDL có thể là chuỗi (`\'42.5\'`), nên kiểm `Number.isFinite(Number(x))`.',
      '`.map(Number)`: đổi hết sang số. (Truyền thẳng hàm `Number` cho `map`, không cần viết `(x) => Number(x)`.)',
      '`.sort((a, b) => a - b)`: sắp tăng dần. `filter` đã tạo mảng mới, nên `sort` ở đây không đụng mảng gốc của người gọi.',
      'Chưa đủ số lần tối thiểu thì không gợi ý: ít dữ liệu mà đoán là đoán bừa.',
      'Lấy **tứ phân vị dưới** (giá trị ở khoảng 1/4 đầu danh sách đã sắp) chứ không lấy trung bình, rồi **làm tròn xuống** 5 mm, kẹp trong khoảng cho phép. Chú thích ghi lý do: “Chọn phía thấp: thà báo sớm còn hơn báo muộn.”'
    ] },
    { k: 'meo', t: 'Cũng tệp đó có một **lưới an toàn**: khi mưa ở mức Nguy hiểm, cảnh báo ngập bật cho **mọi** tuyến, bất kể ngưỡng riêng. Lý do: “đặt nhầm ngưỡng cao không được làm im cảnh báo mưa rất to”. Một con số do người nhập không bao giờ được là thứ duy nhất đứng giữa người dân và cảnh báo.' },
    { k: 'p', t: 'Hàm chọn điểm lấy dự báo thời tiết (`du-bao-mua.js`) dùng **trung vị** toạ độ các đường hay ngập, chú thích: “trung vị để một điểm nhập sai toạ độ không kéo lệch cả đơn vị”. Trung bình của 10,77; 10,78; 10,79 và một điểm gõ nhầm 21,03 là 13,34: một chỗ giữa biển. Trung vị vẫn là 10,785. Trước đó, điểm nằm ngoài khung toạ độ Việt Nam bị `filter` bỏ hẳn, vì “gần như chắc là nhập ngược lat/lng”.' },

    { k: 'h', t: 'Set: bỏ trùng' },
    { k: 'ma', ngon: 'js', t: ma`
      const khoa = ['sdt:ab', 'mang:cd', 'sdt:ab'];
      [...new Set(khoa)];          // ['sdt:ab', 'mang:cd']
      new Set(khoa).has('mang:cd'); // true, tra rất nhanh
    ` },
    { k: 'p', t: '`Set` là tập hợp không có phần tử trùng. `[...new Set(a)]` là cách bỏ trùng ngắn nhất. Bộ chặn tin trùng (`duplicate.js`) biến mỗi tin thành một **tập từ** bằng `new Set(…split(\' \').filter((w) => w.length >= 2))` rồi đo hai tập giống nhau bao nhiêu ([[36]]).' },

    { k: 'h', t: 'Mảng từ bên ngoài' },
    { k: 'p', t: 'Trình duyệt gửi ảnh lên trong trường `images`, đáng lẽ là một mảng. Nhưng kẻ phá có thể gửi **bất cứ thứ gì**: một chuỗi, một đối tượng, một mảng một triệu phần tử. Route gửi tin (`server/src/routes/submissions.js`) xử lý thế này:' },
    { k: 'ma', ngon: 'js', t: ma`
      const anhGui = Array.isArray(body.images) ? body.images : [];
      const images = anhGui.slice(0, SO_ANH_TOI_DA);
      …
      const khongNhan = [];
      if (body.images !== undefined && body.images !== null && !Array.isArray(body.images))
        khongNhan.push(moTaSaiDang('anh'));
      /* Phần thừa gộp MỘT mục — mỗi phần tử một mục thì mảng dựng tay dài là hàng triệu câu INSERT */
      if (anhGui.length > SO_ANH_TOI_DA)
        khongNhan.push(moTaThua('anh', anhGui.length - SO_ANH_TOI_DA, SO_ANH_TOI_DA));
    ` },
    { k: 'so', t: [
      '**`Array.isArray`, không phải `.length`.** Chuỗi `\'abc\'` cũng có `.length` và `.slice`; đối tượng `{ length: 5 }` cũng có `.length`. Chỉ `Array.isArray` trả lời đúng câu hỏi “có phải mảng không”.',
      '**Cắt theo trần** bằng `slice(0, SO_ANH_TOI_DA)`. Trần lúc viết bài là 3 ảnh; tìm bằng `grep -rn "SO_ANH_TOI_DA =" server/src`.',
      '**Phần thừa gộp thành một mục**, không phải mỗi ảnh thừa một mục: một mảng dựng tay một triệu phần tử không được biến thành một triệu dòng trong CSDL.',
      '**Báo rõ phần không nhận.** Chú thích trong mã kể lại: trước đây ảnh bị loại chỉ được ghi vào nhật ký máy chủ, nên “người tố giác tưởng chứng cứ đã tới, cán bộ không biết từng có tệp”. Nay ý kiến vẫn được nhận, nhưng phản hồi kèm danh sách tệp không nhận, và cán bộ cũng thấy danh sách đó.'
    ] },
    { k: 'luat', t: 'Kiểm ở backend, luôn luôn. Ô chọn ảnh trên trang cũng giới hạn số ảnh (`MAX_FEEDBACK_IMAGES` trong `src/utils/constants.ts`): đó là trải nghiệm, không phải lớp bảo vệ. Máy chủ kiểm lại từ đầu.' }
  ],
  lam: [
    { k: 'thu', id: '31t', loai: 'js',
      de: 'Mảng `mua` là lượng mưa (mm) từng giờ. In ra **đúng sáu dòng**, theo thứ tự:\n\n1. `Tổng: 54` (dùng `reduce`)\n2. `Giờ có mưa: 5` (dùng `filter`, đếm giờ có mưa lớn hơn 0)\n3. `Lớn nhất: 30.5`\n4. `Có giờ từ 25 mm: true` (dùng `some`)\n5. `Giảm dần: 30.5,12,8,2.5,1,0,0,0` (sắp **một bản sao**, nối bằng dấu phẩy)\n6. `Gốc: 0,2.5,12,30.5,8,0,0,1` (mảng gốc phải còn nguyên thứ tự)',
      mau: ma`
        const mua = [0, 2.5, 12, 30.5, 8, 0, 0, 1];

        console.log('Tổng: ' + mua);
      `,
      giai: ma`
        const mua = [0, 2.5, 12, 30.5, 8, 0, 0, 1];

        console.log('Tổng: ' + mua.reduce((x, y) => x + y, 0));
        console.log('Giờ có mưa: ' + mua.filter((x) => x > 0).length);
        console.log('Lớn nhất: ' + Math.max(...mua));
        console.log('Có giờ từ 25 mm: ' + mua.some((x) => x >= 25));
        console.log('Giảm dần: ' + [...mua].sort((a, b) => b - a).join(','));
        console.log('Gốc: ' + mua.join(','));
      `,
      giai_thich: 'Mã mẫu in “Tổng: 0,2.5,12,…”: ghép chuỗi với một mảng thì mảng tự đổi thành chuỗi nối bằng dấu phẩy. Dòng 6 là để bắt lỗi hay gặp nhất: viết `mua.sort(…)` ở dòng 5 thì mảng gốc bị xáo, dòng 6 in ra thứ tự đã sắp. Viết `[...mua].sort(…)` hoặc `mua.toSorted(…)` thì gốc còn nguyên.',
      goi_y: ['Tổng: `mua.reduce((x, y) => x + y, 0)`.', 'Lớn nhất: `Math.max(...mua)`.', 'Bản sao rồi sắp giảm dần: `[...mua].sort((a, b) => b - a).join(\',\')`.'],
      kiem: [{ log: 'Tổng: 54' }, { log: 'Giờ có mưa: 5' }, { log: 'Lớn nhất: 30.5' }, { log: 'Có giờ từ 25 mm: true' }, { log: 'Giảm dần: 30.5,12,8,2.5,1,0,0,0' }, { log: 'Gốc: 0,2.5,12,30.5,8,0,0,1', bao: 'Mảng gốc bị xáo: hãy sắp một bản sao.' }, { log_so: 6 }, { ma_co: 'reduce' }, { khong_loi: true }] },
    { k: 'thu', id: '31t2', loai: 'js',
      de: 'Viết `goiYNguong(cacLan)` theo mã thật, nhưng chỉ trả về **con số gợi ý** (hoặc `null`):\n\n1. Bỏ phần tử `null`, `undefined` và phần tử mà `Number(x)` không phải số hữu hạn; đổi phần còn lại sang số.\n2. Sắp **tăng dần theo số**.\n3. Ít hơn 3 phần tử → `null`.\n4. `q1 = so[Math.floor((so.length - 1) * 0.25)]`.\n5. Gợi ý = `q1` làm tròn **xuống** bội của 5, rồi kẹp trong khoảng 5 đến 300.\n6. **Không đổi** mảng `cacLan` của người gọi.\n\nHàm `khongDoiGoc` ở cuối mã mẫu dùng để chấm: giữ nguyên.',
      mau: ma`
        function goiYNguong(cacLan) {
          if (cacLan.length < 3) return null;
          const so = cacLan.sort();
          return Math.floor(so[0] / 5) * 5;
        }

        // --- Dùng để chấm, giữ nguyên ---
        function khongDoiGoc() {
          const a = [61, 38, 55];
          goiYNguong(a);
          return a;
        }
        console.log(goiYNguong([42, 38, 55, 61]), khongDoiGoc());
      `,
      giai: ma`
        function goiYNguong(cacLan) {
          const so = cacLan
            .filter((x) => x !== null && x !== undefined && Number.isFinite(Number(x)))
            .map(Number)
            .sort((a, b) => a - b);
          if (so.length < 3) return null;
          const q1 = so[Math.floor((so.length - 1) * 0.25)];
          return Math.min(300, Math.max(5, Math.floor(q1 / 5) * 5));
        }

        // --- Dùng để chấm, giữ nguyên ---
        function khongDoiGoc() {
          const a = [61, 38, 55];
          goiYNguong(a);
          return a;
        }
        console.log(goiYNguong([42, 38, 55, 61]), khongDoiGoc());
      `,
      giai_thich: 'Mã mẫu sai ở bốn chỗ: đếm đủ 3 **trước** khi bỏ giá trị hỏng (hai số thật cộng một `null` vẫn qua); `sort()` không hàm so sánh nên `[100, 9, 12, 80]` sắp thành `[100, 12, 80, 9]`; sắp ngay trên mảng của người gọi; và không kẹp trong khoảng cho phép. Thứ tự **lọc → đổi → sắp → đếm** là thứ tự đúng: mọi bước sau chỉ làm việc trên dữ liệu đã sạch.',
      goi_y: ['Dây chuyền: `cacLan.filter(…).map(Number).sort((a, b) => a - b)`. `filter` tạo mảng mới nên gốc không bị đụng.', 'Kiểm số phần tử **sau** khi lọc.', 'Kẹp: `Math.min(300, Math.max(5, giaTri))`.'],
      kiem: [
        { goi: 'goiYNguong', vao: [[42, 38, 55, 61]], ra: 35 },
        { goi: 'goiYNguong', vao: [[42, 38]], ra: null },
        { goi: 'goiYNguong', vao: [[42, null, 38, 'abc', 55]], ra: 35, bao: 'Bỏ null và giá trị hỏng trước khi đếm và sắp.' },
        { goi: 'goiYNguong', vao: [[42, null, 'abc']], ra: null, bao: 'Chỉ còn 1 số thật sau khi lọc: chưa đủ để gợi ý.' },
        { goi: 'goiYNguong', vao: [['47', '52', '61']], ra: 45, bao: 'Số lưu dạng chuỗi phải được đổi sang số.' },
        { goi: 'goiYNguong', vao: [[100, 9, 12, 80]], ra: 5, bao: 'Sắp theo số, không theo chữ: sort((a, b) => a - b).' },
        { goi: 'goiYNguong', vao: [[400, 500, 600]], ra: 300 },
        { goi: 'goiYNguong', vao: [[10, 20, 30, 40, 50, 60, 70, 80, 90]], ra: 30 },
        { goi: 'goiYNguong', vao: [[]], ra: null },
        { goi: 'khongDoiGoc', vao: [], ra: [61, 38, 55], bao: 'Không được sắp lại mảng của người gọi.' }
      ] },
    { k: 'thu', id: '31t3', loai: 'js',
      de: 'Viết `nhanAnh(images, toiDa)` theo cách route gửi tin xử lý trường ảnh. Trả về đối tượng `{ nhan, khongNhan }`, cả hai là mảng:\n\n- `images` là `undefined` hoặc `null` (không gửi ảnh): `{ nhan: [], khongNhan: [] }`.\n- `images` không phải **mảng thật** (chuỗi, số, đối tượng): `{ nhan: [], khongNhan: [\'sai-dang\'] }`.\n- Là mảng: `nhan` là tối đa `toiDa` phần tử đầu. Nếu thừa thì `khongNhan` có **đúng một** mục `\'thua:\' + soThua`.',
      mau: ma`
        function nhanAnh(images, toiDa) {
          const khongNhan = [];
          for (let i = toiDa; i < images.length; i++) khongNhan.push('thua:1');
          return { nhan: images.slice(0, toiDa), khongNhan };
        }
        console.log(nhanAnh(['a', 'b', 'c', 'd', 'e'], 3));
      `,
      giai: ma`
        function nhanAnh(images, toiDa) {
          if (images === undefined || images === null) return { nhan: [], khongNhan: [] };
          if (!Array.isArray(images)) return { nhan: [], khongNhan: ['sai-dang'] };
          const khongNhan = [];
          if (images.length > toiDa) khongNhan.push('thua:' + (images.length - toiDa));
          return { nhan: images.slice(0, toiDa), khongNhan };
        }
        console.log(nhanAnh(['a', 'b', 'c', 'd', 'e'], 3));
      `,
      giai_thich: 'Gửi chuỗi `\'abc\'` vào mã mẫu: không báo lỗi gì, `nhan` thành chuỗi `\'abc\'`, phần sau của máy chủ sẽ xử lý một “danh sách ảnh” là ba chữ cái. Đó là lý do phải hỏi `Array.isArray` chứ không hỏi `.length`. Còn vòng `for` mỗi ảnh thừa một mục: một mảng dựng tay dài một triệu phần tử thành một triệu mục, rồi một triệu câu ghi vào CSDL. Gộp thành một mục `\'thua:999997\'` thì mảng dài bao nhiêu cũng chỉ một dòng.',
      goi_y: ['Hai chốt đầu: `images === undefined || images === null`, rồi `!Array.isArray(images)`.', 'Thừa thì `khongNhan.push(\'thua:\' + (images.length - toiDa))`, không dùng vòng lặp.'],
      kiem: [
        { goi: 'nhanAnh', vao: [['a', 'b'], 3], ra: { nhan: ['a', 'b'], khongNhan: [] } },
        { goi: 'nhanAnh', vao: [['a', 'b', 'c', 'd', 'e'], 3], ra: { nhan: ['a', 'b', 'c'], khongNhan: ['thua:2'] }, bao: 'Phần thừa gộp thành MỘT mục.' },
        { goi: 'nhanAnh', vao: [['x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x'], 3], ra: { nhan: ['x', 'x', 'x'], khongNhan: ['thua:7'] } },
        { goi: 'nhanAnh', vao: ['abc', 3], ra: { nhan: [], khongNhan: ['sai-dang'] }, bao: 'Chuỗi cũng có .length và .slice nhưng không phải mảng.' },
        { goi: 'nhanAnh', vao: [{ length: 2 }, 3], ra: { nhan: [], khongNhan: ['sai-dang'] } },
        { goi: 'nhanAnh', vao: [42, 3], ra: { nhan: [], khongNhan: ['sai-dang'] } },
        { goi: 'nhanAnh', vao: [null, 3], ra: { nhan: [], khongNhan: [] }, bao: 'Không gửi ảnh là bình thường, không báo lỗi.' },
        { goi: 'nhanAnh', vao: [[], 3], ra: { nhan: [], khongNhan: [] } }
      ] },
    { k: 'may', tieu: 'Mảng trong dự án', buoc: [
      'F12 → Console: `[10, 9, 1].sort()`, rồi `[].reduce((a, b) => a + b)`, rồi `Math.max(...[])`. Ghi lại ba kết quả, nói vì sao mỗi cái nguy hiểm khi hiện lên trang thống kê.',
      'Tìm các chỗ sắp xếp: `grep -rn "\\.sort(" server/src`. Với mỗi chỗ: có hàm so sánh không, có sao chép trước không, và nếu không thì mảng đó có phải của người gọi không?',
      'Mở `server/src/lib/nguong-ngap.js`, đọc chú thích đầu tệp (bốn bước học ngưỡng từ địa bàn). Tìm hai hằng `NGUONG_TOI_THIEU`, `NGUONG_TOI_DA` và hằng số lần tối thiểu: lúc bạn đọc chúng là bao nhiêu?',
      'Trong `server/src/routes/submissions.js`, tìm `khongNhan` (`grep -n "khongNhan" server/src/routes/submissions.js`) và đọc xem danh sách đó được đưa về cho người gửi ở đâu.'
    ] },
    { k: 'tu-luan', id: '31-anh', de: 'Một người tố giác gửi 5 ảnh, máy chủ nhận 3. Viết lại **từ góc nhìn người đó** điều gì xảy ra nếu máy chủ âm thầm bỏ 2 ảnh, so với khi máy chủ báo rõ. Rồi nêu **hai** cách một kẻ phá có thể lợi dụng trường `images` nếu máy chủ chỉ kiểm `images.length <= 3` (không kiểm `Array.isArray`, không gộp phần thừa).',
      goi_y: 'Ví dụ đạt: Âm thầm bỏ: người tố giác tin rằng cả 5 ảnh (có thể là ảnh quan trọng nhất ở cuối) đã tới, không gửi lại, không mang tới trụ sở; cán bộ không biết từng có 5 ảnh nên không hỏi thêm; chứng cứ mất mà không ai hay. Báo rõ: phản hồi ghi “2 ảnh không nhận vì quá số lượng”, người đó biết để gửi bổ sung hoặc mang tới; cán bộ cũng thấy danh sách tệp không nhận. Lợi dụng: (1) gửi chuỗi hoặc đối tượng `{ length: 1, 0: … }`: qua được kiểm `.length`, phần sau của máy chủ xử lý một thứ không phải mảng, có thể báo lỗi giữa chừng hoặc ghi dữ liệu rác; (2) gửi mảng một triệu phần tử: nếu ghi mỗi phần thừa một dòng thì một yêu cầu thành một triệu câu INSERT, CSDL nghẽn, kéo chậm cả người gửi tố giác thật. Thêm điểm nếu nhắc giới hạn cỡ gói tin JSON ở tầng Express ([[59]]) là lớp chặn đầu tiên.' }
  ],
  kiem: [
    { id: '31a', hoi: '`[10, 9, 1].sort()` cho ra gì?', chon: ['`[1, 9, 10]`', '`[1, 10, 9]`: không có hàm so sánh thì so như chuỗi', '`[10, 9, 1]`', 'Báo lỗi'], dung: 1, giai: 'Sắp số phải là `sort((a, b) => a - b)`.' },
    { id: '31b', hoi: 'Vì sao `trungVi` viết `[...ds].sort(…)` thay vì `ds.sort(…)`?', chon: ['Để chạy nhanh hơn', 'Vì `ds` là chuỗi', '`sort` đổi ngay mảng gốc; sao chép trước để không xáo trộn mảng của người gọi', 'Vì `...` là bắt buộc trước sort'], dung: 2, giai: 'Hàm nhận mảng thì đừng đổi mảng của người khác.' },
    { id: '31c', hoi: '`[].reduce((a, b) => a + b)` (không có giá trị ban đầu) thì sao?', chon: ['Báo lỗi “Reduce of empty array with no initial value”: luôn đưa giá trị ban đầu như `0`', 'Ra 0', 'Ra undefined', 'Ra NaN'], dung: 0, giai: 'Một ngày chưa có tin nào là mảng rỗng.' },
    { id: '31d', hoi: 'Vì sao route gửi tin kiểm `Array.isArray(body.images)` thay vì chỉ dùng `body.images.length`?', chon: ['Vì `.length` chậm', 'Vì mảng không có `.length`', 'Vì trình duyệt luôn gửi chuỗi', 'Chuỗi và đối tượng `{ length: 5 }` cũng có `.length`; chỉ `Array.isArray` trả lời đúng “có phải mảng không”'], dung: 3, giai: 'Kẻ phá gửi bất cứ thứ gì, không nhất thiết là thứ giao diện gửi.' },
    { id: '31e', hoi: 'Ảnh thừa được gộp thành **một** mục trong danh sách không nhận. Vì sao không ghi mỗi ảnh thừa một mục?', chon: ['Cho gọn màn hình', 'Vì người dân không cần biết', 'Một mảng dựng tay dài một triệu phần tử sẽ thành một triệu câu ghi vào CSDL', 'Vì MySQL không lưu được nhiều dòng'], dung: 2, giai: 'Số dòng ghi ra phải có trần, không phụ thuộc độ dài thứ người ngoài gửi.' },
    { id: '31f', hoi: '`goiYNguong` lấy tứ phân vị dưới và làm tròn **xuống**. Vì sao?', chon: ['Cho số đẹp', '“Thà báo sớm còn hơn báo muộn”: ngưỡng thấp làm cảnh báo bật sớm hơn', 'Vì tứ phân vị dễ tính hơn trung bình', 'Ngẫu nhiên'], dung: 1, giai: 'Chọn phía có hậu quả nhẹ hơn khi sai.' },
    { id: '31g', hoi: 'Chọn điểm lấy dự báo thời tiết bằng **trung vị** toạ độ thay vì trung bình. Vì sao?', chon: ['Trung vị tính nhanh hơn', 'Trung bình không tính được với số thập phân', 'Vì Open-Meteo yêu cầu', 'Một điểm nhập sai toạ độ kéo trung bình lệch xa (có khi ra giữa biển), còn trung vị gần như không đổi'], dung: 3, giai: 'Trung vị “bền” trước vài giá trị sai.' },
    { id: '31h', hoi: '`CO_TRE_EM.some((k) => coKhop(vb, k))` nghĩa là gì?', chon: ['`true` nếu **ít nhất một** từ trong danh sách khớp nội dung', '`true` nếu **mọi** từ đều khớp', 'Số từ khớp', 'Danh sách các từ khớp'], dung: 0, giai: '`every` mới là “tất cả”; `filter` mới trả danh sách.' }
  ],
  them: [
    { k: 'thu', id: '31u', loai: 'js', cao: true,
      de: 'Thử thách: viết `chonToaDo(diem)` theo hàm chọn điểm dự báo thật. `diem` là mảng đối tượng `{ lat, lng, loai }` (lat, lng có thể là chuỗi từ CSDL):\n\n1. Đổi `lat`, `lng` sang số; **bỏ** điểm không phải số hữu hạn hoặc nằm ngoài khung Việt Nam (lat 8 đến 24, lng 102 đến 118).\n2. Nếu còn điểm `loai === \'ngap\'` thì chỉ dùng chúng, nguồn là `\'duong_hay_ngap\'`; không thì dùng mọi điểm hợp lệ, nguồn `\'diem_den\'`.\n3. Không còn điểm nào → `null`.\n4. Trả về `{ lat, lng, nguon }` với lat, lng là **trung vị** (số phần tử chẵn thì trung bình hai số giữa), làm tròn 2 chữ số: `Math.round(x * 100) / 100`.\n\nViết thêm hàm phụ `trungVi(ds)` (nhớ sao chép trước khi sắp).',
      mau: ma`
        function chonToaDo(diem) {
          const lat = diem.reduce((s, d) => s + d.lat, 0) / diem.length;
          const lng = diem.reduce((s, d) => s + d.lng, 0) / diem.length;
          return { lat, lng, nguon: 'diem_den' };
        }
        console.log(chonToaDo([{ lat: 10.77, lng: 106.7, loai: 'ngap' }]));
      `,
      giai: ma`
        const trongVietNam = (lat, lng) => lat >= 8 && lat <= 24 && lng >= 102 && lng <= 118;
        const lam2 = (x) => Math.round(x * 100) / 100;

        function trungVi(ds) {
          const s = [...ds].sort((a, b) => a - b);
          const g = Math.floor(s.length / 2);
          return s.length % 2 === 1 ? s[g] : (s[g - 1] + s[g]) / 2;
        }

        function chonToaDo(diem) {
          const hopLe = diem
            .map((d) => ({ lat: Number(d.lat), lng: Number(d.lng), loai: d.loai }))
            .filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lng) && trongVietNam(d.lat, d.lng));
          const ngap = hopLe.filter((d) => d.loai === 'ngap');
          const chon = ngap.length > 0 ? ngap : hopLe;
          if (chon.length === 0) return null;
          return {
            lat: lam2(trungVi(chon.map((d) => d.lat))),
            lng: lam2(trungVi(chon.map((d) => d.lng))),
            nguon: ngap.length > 0 ? 'duong_hay_ngap' : 'diem_den'
          };
        }
        console.log(chonToaDo([{ lat: 10.77, lng: 106.7, loai: 'ngap' }]));
      `,
      giai_thich: 'Mã mẫu lấy trung bình mọi điểm, kể cả điểm nhập ngược (lat 106,7) và điểm chuỗi (`\'10.77\'` cộng vào thành nối chuỗi). Bản đúng là một dây chuyền **map → filter → chọn nhóm → map → trung vị**. Bản thật trong `du-bao-mua.js` còn đi trước một bước: nếu người vận hành tự khai toạ độ trong biến môi trường mà khai sai (ngoài khung), nó báo “cấu hình sai” chứ **không lặng lẽ đoán** một điểm khác (luật 1).',
      goi_y: ['Bước 1: `diem.map((d) => ({ lat: Number(d.lat), lng: Number(d.lng), loai: d.loai })).filter(…)`.', '`trungVi`: sao chép, sắp số, lấy phần tử giữa; chẵn thì trung bình hai phần tử giữa.', 'Chọn nhóm: `const chon = ngap.length > 0 ? ngap : hopLe;`.'],
      kiem: [
        { goi: 'chonToaDo', vao: [[{ lat: 10.77, lng: 106.69, loai: 'ngap' }, { lat: 10.78, lng: 106.7, loai: 'ngap' }, { lat: 10.79, lng: 106.71, loai: 'ngap' }, { lat: 10.8, lng: 106.72, loai: 'ngap' }, { lat: 21.03, lng: 105.85, loai: 'ngap' }]], ra: { lat: 10.79, lng: 106.7, nguon: 'duong_hay_ngap' }, bao: 'Dùng trung vị: một điểm lệch xa không kéo cả kết quả.' },
        { goi: 'chonToaDo', vao: [[{ lat: 10.7, lng: 106.6, loai: 'ngap' }, { lat: 10.8, lng: 106.8, loai: 'ngap' }, { lat: 11.5, lng: 107.5, loai: 'diem_den' }]], ra: { lat: 10.75, lng: 106.7, nguon: 'duong_hay_ngap' }, bao: 'Có điểm ngập thì chỉ dùng điểm ngập.' },
        { goi: 'chonToaDo', vao: [[{ lat: 10.77, lng: 106.7, loai: 'diem_den' }, { lat: 106.7, lng: 10.77, loai: 'ngap' }]], ra: { lat: 10.77, lng: 106.7, nguon: 'diem_den' }, bao: 'Điểm nhập ngược lat/lng nằm ngoài khung: bỏ, kể cả khi nó là điểm ngập.' },
        { goi: 'chonToaDo', vao: [[{ lat: '10.77', lng: '106.70', loai: 'diem_den' }]], ra: { lat: 10.77, lng: 106.7, nguon: 'diem_den' }, bao: 'Toạ độ dạng chuỗi phải đổi sang số.' },
        { goi: 'chonToaDo', vao: [[{ lat: 'abc', lng: 106.7, loai: 'ngap' }, { lat: null, lng: null, loai: 'diem_den' }]], ra: null },
        { goi: 'chonToaDo', vao: [[]], ra: null }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: mảng', url: 'https://javascript.info/array', loai: 'bai' },
      { ten: 'javascript.info: các phương thức mảng (map, filter, reduce, sort…)', url: 'https://javascript.info/array-methods', loai: 'bai' },
      { ten: 'MDN: Array.prototype.sort (vì sao sort() so như chuỗi)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort', loai: 'doc' },
      { ten: 'MDN: Array.isArray', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray', loai: 'doc' },
      { ten: 'MDN: Set', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript array methods map filter reduce”', url: 'https://www.youtube.com/results?search_query=javascript+array+methods+map+filter+reduce', loai: 'video' }
    ] }
  ]
};
