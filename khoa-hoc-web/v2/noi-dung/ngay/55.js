'use strict';
const { ma } = require('../../cong-cu');

/* Lời giải của 55t, cho sẵn trong 55t2, 55t3, 55u. */
const NEN_55 = ma`
  // ---- có sẵn: lời giải bài 55t, giữ nguyên ----
  type Nhom = 'to-giac' | 'phan-anh' | 'gop-y';
  interface Don { noiDung: string; nhom: Nhom | ''; anDanh: boolean; soDienThoai: string }
  type TrangThai = 'moi' | 'dang-xu-ly' | 'da-xu-ly';

  const NHOM: { id: Nhom; ten: string }[] = [
    { id: 'to-giac', ten: 'Tố giác' },
    { id: 'phan-anh', ten: 'Phản ánh' },
    { id: 'gop-y', ten: 'Góp ý' },
  ];
  const NHAN: Record<TrangThai, string> = { moi: 'Mới tiếp nhận', 'dang-xu-ly': 'Đang xử lý', 'da-xu-ly': 'Đã xử lý' };

  function boKyTuPhu(so: string): string { return so.replace(/[\s.\-()]/g, ''); }

  function kiemBuoc(buoc: 1 | 2 | 3, don: Don): string {
    if (buoc === 1) {
      const n = don.noiDung.trim().length;
      if (n < 10) return 'Nội dung cần ít nhất 10 ký tự.';
      if (n > 5000) return 'Nội dung tối đa 5000 ký tự.';
    }
    if (buoc === 2 && !NHOM.some((x) => x.id === don.nhom)) return 'Chọn một nhóm.';
    if (buoc === 3 && !don.anDanh && !/^0\d{9}$/.test(boKyTuPhu(don.soDienThoai))) {
      return 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.';
    }
    return '';
  }

  function taoThanGui(don: Don) {
    const than: { loai: string; noi_dung: string; an_danh: boolean; so_dien_thoai?: string } =
      { loai: don.nhom, noi_dung: don.noiDung.trim(), an_danh: don.anDanh };
    if (!don.anDanh) than.so_dien_thoai = boKyTuPhu(don.soDienThoai);
    return than;
  }

  function nhanTrangThai(tt: string): string {
    return Object.hasOwn(NHAN, tt) ? NHAN[tt as TrangThai] : 'Không rõ';
  }
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 55,
  muc_tieu: [
    'Ghép mọi thứ của Phần 7 thành một ứng dụng nhỏ chạy được: kiểu dữ liệu, biểu mẫu nhiều bước, gọi API có ba trạng thái, hook tự viết, danh sách mã đã lưu',
    'Tự quyết state đặt ở đâu và tách hàm thuần (kiểm bước, tạo thân gửi) ra khỏi thành phần để thử riêng được',
    'Xử lý đủ các câu trả lời của máy chủ: 201, 400, 404, 429 (đọc tiêu đề `Retry-After`), và luôn chỉ đường 113 khi gửi hỏng',
    'So hộp thư mini với trang thật của dự án để thấy trang thật thêm những lớp nào, và vì sao'
  ],
  hoc: [
    { k: 'p', t: 'Chín ngày qua bạn đã học từng mảnh: kiểu ([[46]], [[47]]), thành phần ([[48]]), state ([[49]]), danh sách ([[50]]), biểu mẫu nhiều bước ([[51]]), gọi API ([[52]]), hook và nhiều trang ([[53]]), rồi đọc một thành phần thật ([[54]]). Hôm nay ghép chúng thành **Hộp thư mini**: người dân viết tin, chọn nhóm, chọn ẩn danh hay để lại số, gửi lên máy chủ giả, nhận mã tra cứu, rồi tra trạng thái. Máy chủ giả của khoá học trả lời như máy chủ thật: chậm vài trăm mili giây, có kiểm dữ liệu, có giới hạn tần suất.' },

    { k: 'h', t: 'Bản vẽ trước khi viết' },
    { k: 'ma', ngon: 'text', t: ma`
      App
      ├─ TrangGui                 state: buoc, don, daThu, dangGui, loiMayChu, ma
      │   ├─ Bước 1: Nội dung     (textarea có kiểm số ký tự)
      │   ├─ Bước 2: Nhóm         (3 nút, aria-pressed)
      │   ├─ Bước 3: Liên hệ      (ẩn danh? nếu không: số điện thoại)
      │   └─ Màn hình xong        (mã tra cứu)
      └─ TrangTraCuu              hook: useTraCuu(ma), useDanhSachMa()
          ├─ Ô nhập mã            (lọc ký tự, viết hoa, đúng 6 ký tự)
          ├─ Kết quả / lỗi / đang chờ
          └─ Danh sách mã đã lưu  (bấm để tra lại)
    ` },
    { k: 'ds', t: [
      'Trang thật đi theo thứ tự **Nội dung → Phân tích → Chọn nhóm → Liên hệ → Xác nhận** (năm bước, `src/pages/SendFeedbackPage.tsx`). Hộp thư mini giữ ba bước cốt lõi, cùng thứ tự: viết trước, chọn nhóm sau, vì hệ thống gợi ý nhóm từ nội dung.',
      'Cả đơn nằm trong **một** state `don` ở `TrangGui`, không chia cho từng bước. Quay lại bước trước không mất chữ, bước cuối gửi được đủ dữ liệu. Đó là “nâng state lên” ở [[49]].',
      'Mọi luật kiểm nằm trong **hàm thuần** `kiemBuoc(buoc, don)`: nhận dữ liệu, trả câu lỗi hoặc chuỗi rỗng, không chạm giao diện. Thử riêng được (bài 55t), và thành phần chỉ việc gọi.',
      'Thân yêu cầu cũng do một hàm thuần tạo ra: `taoThanGui(don)`. Ẩn danh thì hàm này **không** đưa số điện thoại vào, kể cả khi ô số vẫn còn chữ người dân gõ dở ([[51]]).'
    ] },

    { k: 'h', t: 'Kiểu dữ liệu là bản hợp đồng' },
    { k: 'ma', ngon: 'ts', t: ma`
      type Nhom = 'to-giac' | 'phan-anh' | 'gop-y';
      interface Don { noiDung: string; nhom: Nhom | ''; anDanh: boolean; soDienThoai: string }
      type TrangThai = 'moi' | 'dang-xu-ly' | 'da-xu-ly';
      const NHAN: Record<TrangThai, string> = { moi: 'Mới tiếp nhận', 'dang-xu-ly': 'Đang xử lý', 'da-xu-ly': 'Đã xử lý' };

      function nhanTrangThai(tt: string): string {
        return Object.hasOwn(NHAN, tt) ? NHAN[tt as TrangThai] : 'Không rõ';
      }
    ` },
    { k: 'ds', t: [
      '`nhom: Nhom | \'\'`: chuỗi rỗng là “chưa chọn”, ghi thẳng vào kiểu. Ai đọc kiểu là biết có trạng thái đó, phải xử lý.',
      '`Record<TrangThai, string>` buộc bảng nhãn có **đủ** mọi trạng thái. Thêm trạng thái mới vào kiểu mà quên nhãn thì TypeScript báo ngay khi dựng ([[46]]).',
      'Trạng thái đến từ máy chủ là chuỗi bất kỳ, không phải `TrangThai`. `NHAN[tt]` với `tt = \'toString\'` trả về một **hàm** có sẵn của mọi đối tượng, không phải `undefined`. `Object.hasOwn` chỉ nhận khoá của chính bảng: một allow-list nhỏ.'
    ] },

    { k: 'h', t: 'Gửi: ba trạng thái và đủ mọi câu trả lời' },
    { k: 'ma', ngon: 'ts', t: ma`
      async function gui() {
        setDaThu(true);
        if (loiBuoc || khoa.current) return;          // lỗi ở bước này, hoặc đang gửi dở
        khoa.current = true;
        setDangGui(true);
        setLoiMayChu('');
        try {
          const res = await fetch('/api/submissions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taoThanGui(don)),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.loi || 'Gửi không thành công (' + res.status + ').');
          setMa(data.ma_tra_cuu);
        } catch (e) {
          setLoiMayChu(e.message + ' Việc khẩn cấp, gọi ngay 113.');
        } finally {
          khoa.current = false;
          setDangGui(false);
        }
      }
    ` },
    { k: 'bang', dau: ['Máy chủ trả', 'Nghĩa là', 'Giao diện làm gì'], dong: [
      ['201', 'Đã nhận, kèm `ma_tra_cuu`', 'Hiện mã, nhắc ghi lại, lưu vào danh sách trên máy'],
      ['400', 'Dữ liệu không qua kiểm (ví dụ nội dung quá ngắn)', 'Hiện câu lỗi máy chủ gửi về, giữ nguyên đơn'],
      ['404', 'Không có mã tra cứu này', 'Nói rõ “không tìm thấy”, không lưu mã đó'],
      ['429', 'Gửi quá nhanh; tiêu đề `Retry-After` nói phải chờ bao nhiêu giây', 'Nói người dân chờ bao lâu, giữ nguyên đơn, kèm số 113'],
      ['500 / mất mạng', 'Máy chủ hỏng, hoặc không tới được', 'Câu lỗi dễ hiểu kèm 113 (trang thật còn cất tin vào hàng chờ, [[43]])']
    ] },
    { k: 'ds', t: [
      '`res.json().catch(() => ({}))`: cổng mạng trả trang lỗi HTML thì `json()` ném lỗi; bắt lại để vẫn ra được câu báo lỗi có mã trạng thái.',
      '`khoa` là ref, không phải state: hai lần chạm thật nhanh có thể chạy trước khi React kịp vẽ nút đã khoá ([[52]]). `disabled={dangGui}` lo phần nhìn thấy, ref lo phần không nhìn thấy.',
      '`finally` mở khoá ở cả hai đường, thành công lẫn thất bại. Quên dòng này thì sau một lần lỗi, nút Gửi khoá vĩnh viễn.'
    ] },
    { k: 'luat', t: '“Kiểm ở backend, luôn luôn.” Hộp thư mini kiểm nội dung ở giao diện để người dân biết sớm. Máy chủ giả **vẫn** tự kiểm lại: gửi thẳng `fetch` với nội dung 3 ký tự sẽ nhận 400. Thử trong bảng điều khiển của trang bài tập để tự thấy.' },

    { k: 'h', t: 'Ôn Phần 7 trong một sản phẩm' },
    { k: 'bang', dau: ['Kiến thức', 'Ngày', 'Ở hộp thư mini'], dong: [
      ['Kiểu hợp, `Record`, `interface`', '46–47', '`Nhom`, `Don`, bảng nhãn trạng thái'],
      ['Thành phần, JSX tự thoát chữ', '48', 'Nội dung người dân gõ hiện lại an toàn, không cần `dangerouslySetInnerHTML`'],
      ['State, nâng state, cập nhật bất biến', '49', 'Một `don` chung, `setDon((d) => ({ ...d, [truong]: giaTri }))`'],
      ['Danh sách và `key`', '50', 'Danh sách mã đã lưu, `key={ma}`'],
      ['Nhiều bước, `daThu`, ẩn danh', '51', 'Chưa bấm Tiếp thì chưa la lỗi; ẩn danh thì không gửi số'],
      ['`useEffect`, cờ con, ref chống gửi đôi', '52', 'Tra cứu bỏ kết quả về muộn; nút Gửi không gửi hai lần'],
      ['Hook tự viết', '53', '`useTraCuu`, `useDanhSachMa`'],
      ['Đường lui 113, không lặp vô tận', '54', 'Mọi câu lỗi khi gửi đều kèm 113']
    ] },
    { k: 'canh', t: 'Hộp thư mini **chưa** an toàn để dùng thật, và điều đó là bình thường với một bài ôn tập. Trang thật còn: ô “không phải người máy” ([[54]]), hàng chờ khi mất mạng ([[43]]), lưu bản nháp, phân tích nội dung, xác minh số điện thoại, mã PIN đi kèm mã tra cứu. Còn phía máy chủ là cả Phần 8, 9, 10: giới hạn tần suất theo IP thật ([[60]], [[61]]), kiểm lại đầu vào ([[62]]), mã hoá danh tính ([[77]]). Giao diện đẹp không làm hệ thống an toàn hơn.' },
    { k: 'du-an', t: 'Mở `src/pages/SendFeedbackPage.tsx`. Đếm số `useState` lúc bạn đọc: `grep -c "useState" src/pages/SendFeedbackPage.tsx`. Với mỗi state, đoán nó thuộc nhóm nào: dữ liệu đơn, bước, trạng thái gửi, xác minh, hay giao diện. Hộp thư mini có tương đương cho nhóm nào, và thiếu nhóm nào? (Chỉ đọc.)' }
  ],
  lam: [
    { k: 'thu', id: '55t', loai: 'ts',
      de: 'Viết ba hàm thuần của Hộp thư mini. (1) `kiemBuoc(buoc, don)` trả câu lỗi hoặc `\'\'`. Bước 1: nội dung sau khi bỏ khoảng trắng hai đầu dưới 10 ký tự → `\'Nội dung cần ít nhất 10 ký tự.\'`, trên 5000 → `\'Nội dung tối đa 5000 ký tự.\'`. Bước 2: `nhom` không nằm trong allow-list `to-giac`, `phan-anh`, `gop-y` → `\'Chọn một nhóm.\'`. Bước 3: không ẩn danh mà số (sau khi bỏ khoảng trắng, dấu chấm, gạch ngang, ngoặc) không khớp `/^0\\d{9}$/` → `\'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.\'`. (2) `taoThanGui(don)` trả `{ loai, noi_dung, an_danh }` (nội dung đã bỏ khoảng trắng hai đầu), và **chỉ khi không ẩn danh** mới có thêm trường `so_dien_thoai` (đã bỏ ký tự phụ). (3) `nhanTrangThai(tt)`: `moi` → `Mới tiếp nhận`, `dang-xu-ly` → `Đang xử lý`, `da-xu-ly` → `Đã xử lý`, mọi chuỗi khác → `Không rõ`.',
      mau: ma`
        function kiemBuoc(buoc, don) {
          if (buoc === 1 && don.noiDung.length < 10) return 'Nội dung cần ít nhất 10 ký tự.';
          if (buoc === 2 && don.nhom === '') return 'Chọn một nhóm.';
          if (buoc === 3 && don.soDienThoai.length !== 10) return 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.';
          return '';
        }

        function taoThanGui(don) {
          return { loai: don.nhom, noi_dung: don.noiDung, an_danh: don.anDanh, so_dien_thoai: don.soDienThoai };
        }

        const NHAN = { moi: 'Mới tiếp nhận', 'dang-xu-ly': 'Đang xử lý', 'da-xu-ly': 'Đã xử lý' };
        function nhanTrangThai(tt) {
          return NHAN[tt] || 'Không rõ';
        }
      `,
      giai: NEN_55.replace('// ---- có sẵn: lời giải bài 55t, giữ nguyên ----\n', '').replace('// ---- hết phần có sẵn ----\n', ''),
      giai_thich: 'Bản mẫu sai ở những chỗ rất đời thường. Không `trim()` nên mười dấu cách cũng qua. Chỉ chặn nhóm rỗng nên `khieu-nai` (nhóm không có) lọt: phải là allow-list. Kiểm số khi người dân đã chọn ẩn danh, và đếm độ dài thô nên `0938 271 645` bị từ chối oan. Tệ nhất: gửi `so_dien_thoai` cả khi ẩn danh. Còn `NHAN[\'toString\']` trả một hàm (mọi đối tượng đều có), `||` không cứu được; `Object.hasOwn` chỉ nhận khoá của chính bảng.',
      goi_y: ['Bước 1: `const n = don.noiDung.trim().length;` rồi so với 10 và 5000.', 'Bước 2: `![\'to-giac\', \'phan-anh\', \'gop-y\'].includes(don.nhom)`. Bước 3: `!don.anDanh && !/^0\\d{9}$/.test(don.soDienThoai.replace(/[\\s.\\-()]/g, \'\'))`.', '`taoThanGui`: tạo đối tượng ba trường, rồi `if (!don.anDanh) than.so_dien_thoai = …`. Đừng gán `undefined`: không có trường nghĩa là không có khoá.', '`nhanTrangThai`: `Object.hasOwn(NHAN, tt) ? NHAN[tt] : \'Không rõ\'`.'],
      kiem: [
        { goi: 'kiemBuoc', vao: [1, { noiDung: '          ', nhom: '', anDanh: true, soDienThoai: '' }], ra: 'Nội dung cần ít nhất 10 ký tự.', bao: 'Mười dấu cách không phải nội dung.' },
        { goi: 'kiemBuoc', vao: [1, { noiDung: 'Có người lạ hay đứng trước cổng trường', nhom: '', anDanh: true, soDienThoai: '' }], ra: '' },
        { goi: 'kiemBuoc', vao: [2, { noiDung: 'x', nhom: '', anDanh: true, soDienThoai: '' }], ra: 'Chọn một nhóm.' },
        { goi: 'kiemBuoc', vao: [2, { noiDung: 'x', nhom: 'khieu-nai', anDanh: true, soDienThoai: '' }], ra: 'Chọn một nhóm.', bao: 'Nhóm phải nằm trong allow-list.' },
        { goi: 'kiemBuoc', vao: [2, { noiDung: 'x', nhom: 'to-giac', anDanh: true, soDienThoai: '' }], ra: '' },
        { goi: 'kiemBuoc', vao: [3, { noiDung: 'x', nhom: 'to-giac', anDanh: false, soDienThoai: '12345' }], ra: 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0.' },
        { goi: 'kiemBuoc', vao: [3, { noiDung: 'x', nhom: 'to-giac', anDanh: false, soDienThoai: '0938 271 645' }], ra: '', bao: 'Bỏ khoảng trắng trước khi kiểm số.' },
        { goi: 'kiemBuoc', vao: [3, { noiDung: 'x', nhom: 'to-giac', anDanh: true, soDienThoai: '12345' }], ra: '', bao: 'Ẩn danh thì không đòi số.' },
        { goi: 'taoThanGui', vao: [{ noiDung: '  Có người lạ hay đứng trước cổng trường ', nhom: 'to-giac', anDanh: true, soDienThoai: '0938 271 645' }], ra: { loai: 'to-giac', noi_dung: 'Có người lạ hay đứng trước cổng trường', an_danh: true }, bao: 'Ẩn danh: không có trường so_dien_thoai, kể cả khi ô số còn chữ.' },
        { goi: 'taoThanGui', vao: [{ noiDung: 'Đèn đường hỏng hai tuần nay', nhom: 'phan-anh', anDanh: false, soDienThoai: '0938.271.645' }], ra: { loai: 'phan-anh', noi_dung: 'Đèn đường hỏng hai tuần nay', an_danh: false, so_dien_thoai: '0938271645' } },
        { goi: 'nhanTrangThai', vao: ['dang-xu-ly'], ra: 'Đang xử lý' },
        { goi: 'nhanTrangThai', vao: ['toString'], ra: 'Không rõ', bao: 'Khoá có sẵn của mọi đối tượng không phải trạng thái.' },
        { goi: 'nhanTrangThai', vao: ['xyz'], ra: 'Không rõ' }
      ] },
    { k: 'thu', id: '55t2', loai: 'react',
      de: 'Dựng trang gửi ba bước, dùng các hàm có sẵn (lời giải 55t). Hiện `<p id="buoc">Bước N/3</p>`. Bước 1: `<textarea id="noi-dung">`. Bước 2: các nút `button.nhom` (`data-id`, `aria-pressed`). Bước 3: ô tích `#an-danh` (mặc định **đã tích**); bỏ tích thì hiện `<input id="so">`. Nút `#tiep` (bước 1, 2), `#lui` (bước 2, 3), `#gui` (bước 3). Lỗi của bước hiện ở `<p id="loi-buoc" role="alert">` nhưng **chỉ sau khi đã bấm** Tiếp/Gửi ở bước đó. Quay lại không mất dữ liệu. Gửi: `POST /api/submissions` với thân `taoThanGui(don)`; đang gửi thì khoá `#gui`; máy chủ trả lỗi thì hiện `<p id="loi-may-chu">` (câu của máy chủ + số 113); thành công thì thay cả trang bằng `<div id="xong">` có `<strong id="ma">` chứa mã tra cứu.',
      mau: NEN_55 + '\n' + ma`
        function App() {
          const [buoc, setBuoc] = useState(1);
          const [noiDung, setNoiDung] = useState('');
          const [ma, setMa] = useState('');
          async function gui() {
            const res = await fetch('/api/submissions', { method: 'POST', body: JSON.stringify({ noi_dung: noiDung }) });
            const data = await res.json();
            setMa(data.ma_tra_cuu);
          }
          if (ma) return <p id="xong">Mã: <b id="ma">{ma}</b></p>;
          return (
            <div>
              <p id="buoc">Bước {buoc}/3</p>
              {buoc === 1 && <textarea id="noi-dung" onChange={(e) => setNoiDung(e.target.value)} />}
              {buoc < 3
                ? <button type="button" id="tiep" onClick={() => setBuoc(buoc + 1)}>Tiếp</button>
                : <button type="button" id="gui" onClick={gui}>Gửi</button>}
            </div>
          );
        }
      `,
      giai: NEN_55 + '\n' + ma`
        function App() {
          const [buoc, setBuoc] = useState<1 | 2 | 3>(1);
          const [don, setDon] = useState<Don>({ noiDung: '', nhom: '', anDanh: true, soDienThoai: '' });
          const [daThu, setDaThu] = useState(false);       // đã bấm Tiếp/Gửi ở bước này chưa
          const [dangGui, setDangGui] = useState(false);
          const [loiMayChu, setLoiMayChu] = useState('');
          const [ma, setMa] = useState('');
          const khoa = useRef(false);

          const loiBuoc = kiemBuoc(buoc, don);
          function sua(truong: keyof Don, giaTri: string | boolean) {
            setDon((d) => ({ ...d, [truong]: giaTri }));
          }
          function tiep() {
            setDaThu(true);
            if (loiBuoc) return;
            setDaThu(false);
            setBuoc((b) => (b + 1) as 1 | 2 | 3);
          }
          function lui() {
            setDaThu(false);
            setBuoc((b) => (b - 1) as 1 | 2 | 3);
          }

          async function gui() {
            setDaThu(true);
            if (loiBuoc || khoa.current) return;
            khoa.current = true;
            setDangGui(true);
            setLoiMayChu('');
            try {
              const res = await fetch('/api/submissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(taoThanGui(don)),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(data.loi || 'Gửi không thành công (' + res.status + ').');
              setMa(data.ma_tra_cuu);
            } catch (e) {
              setLoiMayChu((e as Error).message + ' Việc khẩn cấp, gọi ngay 113.');
            } finally {
              khoa.current = false;
              setDangGui(false);
            }
          }

          if (ma) {
            return (
              <div id="xong">
                <p>Đã gửi. Mã tra cứu: <strong id="ma">{ma}</strong></p>
                <p>Ghi lại mã này để tra cứu kết quả.</p>
              </div>
            );
          }

          return (
            <div>
              <p id="buoc">Bước {buoc}/3</p>
              {buoc === 1 && (
                <label>Nội dung
                  <textarea id="noi-dung" value={don.noiDung} onChange={(e) => sua('noiDung', e.target.value)} />
                </label>
              )}
              {buoc === 2 && (
                <div role="group" aria-label="Chọn nhóm">
                  {NHOM.map((n) => (
                    <button type="button" key={n.id} className="nhom" data-id={n.id}
                      aria-pressed={don.nhom === n.id} onClick={() => sua('nhom', n.id)}>{n.ten}</button>
                  ))}
                </div>
              )}
              {buoc === 3 && (
                <div>
                  <label>
                    <input type="checkbox" id="an-danh" checked={don.anDanh} onChange={(e) => sua('anDanh', e.target.checked)} /> Gửi ẩn danh
                  </label>
                  {!don.anDanh && (
                    <label>Số điện thoại
                      <input id="so" inputMode="tel" value={don.soDienThoai} onChange={(e) => sua('soDienThoai', e.target.value)} />
                    </label>
                  )}
                </div>
              )}
              {daThu && loiBuoc && <p id="loi-buoc" role="alert">{loiBuoc}</p>}
              {loiMayChu && <p id="loi-may-chu" role="alert">{loiMayChu}</p>}
              {buoc > 1 && <button type="button" id="lui" onClick={lui}>Quay lại</button>}
              {buoc < 3
                ? <button type="button" id="tiep" onClick={tiep}>Tiếp</button>
                : <button type="button" id="gui" disabled={dangGui} onClick={gui}>{dangGui ? 'Đang gửi…' : 'Gửi'}</button>}
            </div>
          );
        }
      `,
      giai_thich: 'Một state `don` cho cả đơn, nên quay lại không mất gì. `loiBuoc` tính lại ở mỗi lần vẽ từ `kiemBuoc`, không cần state riêng; `daThu` chỉ quyết định **khi nào** hiện nó. Ô số chỉ hiện khi bỏ ẩn danh, và `taoThanGui` bảo đảm số không đi lên máy chủ khi ẩn danh dù ô đã có chữ. Ba trạng thái gửi: `dangGui` khoá nút, `loiMayChu` báo lỗi kèm 113, `ma` thay cả trang. Bản mẫu không kiểm gì, không giữ dữ liệu, không có bước 2, 3, không xem `res.ok`.',
      goi_y: ['State: `buoc`, `don` (một đối tượng), `daThu`, `dangGui`, `loiMayChu`, `ma`, và `useRef(false)` làm khoá.', '`const loiBuoc = kiemBuoc(buoc, don);` ngay trong thân; hiện bằng `{daThu && loiBuoc && <p id="loi-buoc" role="alert">{loiBuoc}</p>}`.', 'Gửi: `fetch(\'/api/submissions\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(taoThanGui(don)) })`, rồi kiểm `res.ok`.'],
      kiem: [
        { chu: '#buoc', co_chu: '1/3' },
        { khong_co: '#loi-buoc', bao: 'Chưa bấm Tiếp thì chưa la lỗi.' },
        { bam: '#tiep' },
        { chu: '#loi-buoc', co_chu: '10 ký tự' },
        { nhap: '#noi-dung', gia_tri: 'Có người lạ hay đứng trước cổng trường lúc tan học' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: '2/3' },
        { khong_co: '#loi-buoc', bao: 'Sang bước mới thì chưa la lỗi.' },
        { bam: '#tiep' },
        { chu: '#loi-buoc', co_chu: 'Chọn một nhóm' },
        { bam: '.nhom[data-id="to-giac"]' },
        { thuoc_tinh: '.nhom[data-id="to-giac"]', ten_tt: 'aria-pressed', la: 'true' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: '3/3' },
        { bam: '#lui' },
        { bam: '#lui' },
        { chu: '#noi-dung', co_chu: 'cổng trường', bao: 'Quay lại không mất chữ đã gõ.' },
        { bam: '#tiep' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: '3/3', bao: 'Nhóm đã chọn vẫn còn khi quay lại.' },
        { khong_co: '#so', bao: 'Mặc định ẩn danh: không hỏi số.' },
        { bam: '#an-danh' },
        { co: '#so' },
        { nhap: '#so', gia_tri: '12345' },
        { bam: '#gui' },
        { chu: '#loi-buoc', co_chu: '10 số' },
        { khong_co: '#xong' },
        { nhap: '#so', gia_tri: '0938 271 645' },
        { bam: '#gui' },
        { co: '#gui:disabled', bao: 'Đang gửi thì khoá nút.' },
        { doi: 700 },
        { co: '#xong #ma', bao: 'Gửi xong thì hiện mã tra cứu.' },
        { ma_co: 'res.ok', ten: 'kiểm res.ok' },
        { ma_co: 'taoThanGui(', ten: 'gửi bằng taoThanGui' }
      ] },
    { k: 'thu', id: '55t3', loai: 'react',
      de: 'Dựng trang tra cứu. Ô `<input id="o-ma">`: viết hoa, bỏ mọi ký tự không phải chữ A–Z hay số, tối đa 6 ký tự. Nút `#tra` chỉ mở khi đủ 6 ký tự. Viết hook `useTraCuu(ma)` gọi `GET /api/tra-cuu/<mã>` mỗi khi `ma` đổi, trả `{ kq, loi, dangCho }`, có **cờ con** để bỏ kết quả về muộn, và xoá kết quả cũ khi bắt đầu tra mã mới. Hiện `<p id="dang-cho">` khi chờ, `<p id="kq">` với nhãn trạng thái (`nhanTrangThai`), `<p id="loi">` với câu lỗi của máy chủ. Mã tra **thành công** thì lưu vào `<ul id="da-luu">`: mỗi mã một `<li>` có `<button data-ma={mã}>`, bấm thì tra lại mã đó. Mã sẵn có trên máy chủ giả: `ABC234`.',
      mau: NEN_55 + '\n' + ma`
        function App() {
          const [o, setO] = useState('');
          const [kq, setKq] = useState(null);
          const [loi, setLoi] = useState('');
          const [ds, setDs] = useState([]);
          function tra() {
            fetch('/api/tra-cuu/' + o)
              .then((r) => r.json())
              .then((d) => { if (d.loi) setLoi(d.loi); else setKq(d); setDs([...ds, o]); });
          }
          return (
            <div>
              <input id="o-ma" value={o} onChange={(e) => setO(e.target.value)} />
              <button type="button" id="tra" disabled={o.length !== 6} onClick={tra}>Tra cứu</button>
              {kq && <p id="kq">{kq.trang_thai}</p>}
              {loi && <p id="loi">{loi}</p>}
              <ul id="da-luu">{ds.map((m, i) => <li key={i}>{m}</li>)}</ul>
            </div>
          );
        }
      `,
      giai: NEN_55 + '\n' + ma`
        interface KetQua { ma: string; trang_thai: string; cap_nhat: string }

        function useTraCuu(ma: string) {
          const [kq, setKq] = useState<KetQua | null>(null);
          const [loi, setLoi] = useState('');
          const [dangCho, setDangCho] = useState(false);
          useEffect(() => {
            if (!ma) return undefined;
            let con = true;
            setKq(null);
            setLoi('');
            setDangCho(true);
            fetch('/api/tra-cuu/' + encodeURIComponent(ma))
              .then(async (r) => {
                const d = await r.json().catch(() => ({}));
                if (!r.ok) throw new Error(d.loi || 'Không tra cứu được (' + r.status + ').');
                return d as KetQua;
              })
              .then((d) => { if (con) setKq(d); })
              .catch((e) => { if (con) setLoi(e.message); })
              .finally(() => { if (con) setDangCho(false); });
            return () => { con = false; };
          }, [ma]);
          return { kq, loi, dangCho };
        }

        function useDanhSachMa() {
          const [ds, setDs] = useState<string[]>([]);
          const them = (m: string) => setDs((cu) => [m, ...cu.filter((x) => x !== m)].slice(0, 5));
          return { ds, them };
        }

        function locMa(s: string): string {
          return s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        }

        function App() {
          const [o, setO] = useState('');
          const [ma, setMa] = useState('');
          const { kq, loi, dangCho } = useTraCuu(ma);
          const { ds, them } = useDanhSachMa();

          useEffect(() => { if (kq) them(kq.ma); }, [kq]);   // chỉ lưu mã tra thành công

          function traLai(m: string) { setO(m); setMa(m); }

          return (
            <div>
              <label>Mã tra cứu <input id="o-ma" value={o} onChange={(e) => setO(locMa(e.target.value))} /></label>
              <button type="button" id="tra" disabled={o.length !== 6} onClick={() => setMa(o)}>Tra cứu</button>
              {dangCho && <p id="dang-cho">Đang tra cứu…</p>}
              {kq && <p id="kq">Mã {kq.ma}: {nhanTrangThai(kq.trang_thai)} (cập nhật {kq.cap_nhat})</p>}
              {loi && <p id="loi" role="alert">{loi}</p>}
              <ul id="da-luu">
                {ds.map((m) => (
                  <li key={m}><button type="button" data-ma={m} onClick={() => traLai(m)}>{m}</button></li>
                ))}
              </ul>
            </div>
          );
        }
      `,
      giai_thich: 'Hook gói cả ba trạng thái và cờ con: trang chỉ đặt `ma`, hook lo phần còn lại. Đặt lại `kq` và `loi` lúc bắt đầu mỗi lần tra, nếu không người dân thấy trạng thái của mã cũ cạnh lỗi của mã mới. Cờ con làm kết quả của lần tra đã bị thay thế bị bỏ qua, dù nó về sau. Lọc ký tự ngay khi gõ: mã có dấu gạch, khoảng trắng (chép từ tin nhắn) vẫn dùng được. Bản mẫu không lọc nên nút không bao giờ mở, lưu cả mã không tồn tại, và hiện chuỗi `dang-xu-ly` thô.',
      goi_y: ['Ô nhập: `onChange={(e) => setO(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, \'\').slice(0, 6))}`.', 'Hook: `useEffect(() => { if (!ma) return; let con = true; …; return () => { con = false; }; }, [ma])`; mọi `set…` sau khi chờ đều kiểm `if (con)`.', 'Lưu mã: `useEffect(() => { if (kq) them(kq.ma); }, [kq]);`'],
      kiem: [
        { co: '#tra:disabled', bao: 'Chưa đủ 6 ký tự thì khoá nút.' },
        { nhap: '#o-ma', gia_tri: 'ab-c 2!34' },
        { co: '#tra:enabled', bao: 'Lọc ký tự lạ thì còn đúng 6 ký tự.' },
        { bam: '#tra' },
        { co: '#dang-cho' },
        { doi: 700 },
        { chu: '#kq', co_chu: 'Đang xử lý', bao: 'Hiện nhãn trạng thái, không hiện chuỗi thô.' },
        { khong_co: '#dang-cho' },
        { chu: '#da-luu', co_chu: 'ABC234' },
        { nhap: '#o-ma', gia_tri: 'ZZZ999' },
        { bam: '#tra' },
        { doi: 700 },
        { chu: '#loi', co_chu: 'Không tìm thấy' },
        { khong_co: '#kq', bao: 'Tra mã khác thì kết quả cũ phải mất.' },
        { khong_co: '#da-luu li:nth-child(2)', bao: 'Mã không tồn tại thì không lưu.' },
        { nhap: '#o-ma', gia_tri: 'H5TZ3D' },
        { bam: '#tra' },
        { bam: '#da-luu button[data-ma="ABC234"]' },
        { doi: 1200 },
        { chu: '#kq', co_chu: 'Đang xử lý' },
        { khong_co: '#loi', bao: 'Kết quả của mã cũ về muộn không được đè lên.' },
        { ma_co: 'function useTraCuu', ten: 'có hook useTraCuu' }
      ] },
    { k: 'may', tieu: 'So hộp thư mini với trang thật', buoc: [
      'Chạy giao diện dự án (`npm run dev`, chế độ chạy một mình cũng được), đi hết năm bước gửi ý kiến. Ghi lại: bước nào hộp thư mini không có?',
      'Ở bước nội dung, gõ vài chữ rồi tải lại trang. Chữ còn không? Tìm chỗ lưu bản nháp: `grep -n "Draft\\|nhap" src/pages/SendFeedbackPage.tsx | head`.',
      'Mở DevTools → **Network**, gửi một tin (cần máy chủ chạy). Xem thân yêu cầu `POST /api/submissions`: có những trường nào? Gửi ẩn danh thì trường số điện thoại có mặt không?',
      'Trang Tra cứu thật đòi gì ngoài mã? Đọc chú thích đầu `src/pages/TrackingPage.tsx` (nếu có) hoặc tìm: `grep -rln "pin" src/pages | head`.'
    ] },
    { k: 'tu-luan', id: '55v', de: 'Bạn được giao đưa Hộp thư mini lên dùng thật cho một xã. Liệt kê năm việc phải làm thêm, xếp theo mức quan trọng với **người tố giác**, mỗi việc một câu nói vì sao. Gợi ý nhìn lại [[41]], [[42]], [[43]], [[54]] và đề cương Phần 8–10.', goi_y: 'Ví dụ: máy chủ kiểm lại mọi dữ liệu (giao diện không phải lớp bảo vệ); giới hạn tần suất ở máy chủ; mã hoá danh tính khi lưu; mã PIN đi kèm mã tra cứu để người khác biết mã cũng không xem được; hàng chờ khi mất mạng; ô chống máy tự động; không lưu danh sách mã trên máy dùng chung.' }
  ],
  kiem: [
    { id: '55a', hoi: 'Vì sao cả đơn nằm trong **một** state `don` ở thành phần trang, thay vì mỗi bước tự giữ state riêng?', chon: ['Vì React cấm nhiều useState', 'Quay lại không mất dữ liệu, và bước cuối có đủ dữ liệu để gửi; bước con bị gỡ khỏi trang thì state riêng của nó mất theo', 'Vì chạy nhanh hơn', 'Vì TypeScript bắt buộc'], dung: 1, giai: 'Nâng state lên thành phần cha chung ([[49]]).' },
    { id: '55b', hoi: '`kiemBuoc(buoc, don)` là hàm thuần. Lợi ích chính là gì?', chon: ['Thử riêng được với dữ liệu bất kỳ, không cần dựng giao diện; thành phần chỉ gọi', 'Chạy được ở máy chủ thay cho kiểm ở máy chủ', 'Không cần TypeScript', 'Tự gửi dữ liệu lên máy chủ'], dung: 0, giai: 'Hàm thuần dễ thử, dễ dùng lại. Nhưng nó vẫn **không** thay được việc máy chủ tự kiểm.' },
    { id: '55c', hoi: 'Người dân bỏ tích ẩn danh, gõ số, rồi đổi ý tích lại ẩn danh. Thân yêu cầu nên thế nào?', chon: ['Có số, vì người dân đã gõ', 'Có số nhưng mã hoá', 'Không có trường số điện thoại; ẩn danh nghĩa là không gửi, không chỉ là ẩn ô', 'Có số, máy chủ sẽ tự bỏ'], dung: 2, giai: '`taoThanGui` chỉ thêm `so_dien_thoai` khi không ẩn danh ([[51]]).' },
    { id: '55d', hoi: 'Máy chủ trả 429 kèm tiêu đề `Retry-After: 60`. Giao diện nên làm gì?', chon: ['Tự gửi lại ngay', 'Xoá đơn', 'Coi như gửi thành công', 'Nói người dân chờ khoảng 60 giây, giữ nguyên đơn, kèm số 113 nếu việc gấp'], dung: 3, giai: 'Đọc bằng `res.headers.get(\'retry-after\')`. Gửi lại ngay chỉ làm giới hạn kéo dài.' },
    { id: '55e', hoi: 'Trong `useTraCuu`, vì sao đặt `setKq(null)` lúc **bắt đầu** mỗi lần tra?', chon: ['Để không hiện trạng thái của mã cũ trong lúc tra mã mới, hoặc cạnh lỗi của mã mới', 'Để tiết kiệm bộ nhớ', 'Vì React bắt buộc', 'Để máy chủ trả lời nhanh hơn'], dung: 0, giai: 'Người dân thấy “Đang xử lý” cạnh “Không tìm thấy” sẽ không biết tin nào đúng.' },
    { id: '55f', hoi: '`NHAN[\'toString\']` với `NHAN` là một đối tượng thường trả về gì?', chon: ['`undefined`', 'Một hàm có sẵn của mọi đối tượng, nên `NHAN[tt] || \'Không rõ\'` không bắt được', 'Chuỗi `\'toString\'`', 'Lỗi TypeError'], dung: 1, giai: 'Dùng `Object.hasOwn(NHAN, tt)` để chỉ nhận khoá của chính bảng.' },
    { id: '55g', hoi: 'Hộp thư mini đã kiểm nội dung ở giao diện. Máy chủ có cần kiểm lại không?', chon: ['Không, giao diện kiểm rồi', 'Chỉ khi dùng HTTPS', 'Chỉ với tin tố giác', 'Có: ai cũng gọi thẳng `fetch` được mà không qua giao diện; máy chủ giả của bài trả 400 cho nội dung quá ngắn'], dung: 3, giai: '“Kiểm ở backend, luôn luôn.”' },
    { id: '55h', hoi: 'Sau một lần gửi lỗi, nút Gửi khoá vĩnh viễn. Nguyên nhân hay gặp nhất?', chon: ['Máy chủ khoá nút', 'Thiếu `key`', 'Mở khoá (`setDangGui(false)`, ref khoá) chỉ ở nhánh thành công; phải đặt trong `finally`', 'Thiếu `useEffect`'], dung: 2, giai: '`finally` chạy ở cả hai đường.' }
  ],
  them: [
    { k: 'thu', id: '55u', loai: 'react', cao: true,
      de: 'Ghép thành một trang Hộp thư mini gọn, dùng các hàm có sẵn. Biểu mẫu: `<select id="nhom">` (lựa chọn rỗng đầu tiên rồi ba nhóm), `<textarea id="nd">`, ô tích `#an-danh` (mặc định tích), nút `#gui`. Bấm Gửi: kiểm đủ ba bước bằng `kiemBuoc` (lỗi đầu tiên hiện ở `<p id="loi">`), rồi `POST /api/submissions`. **Thành công**: lưu mã vào `<ul id="da-luu">` (mỗi mã một `<li>`), **tự tra** mã vừa nhận và hiện nhãn ở `<p id="kq">`, **xoá** ô nội dung, xoá lỗi cũ. **Thất bại**: giữ nguyên ô nội dung, hiện `#loi` gồm câu của máy chủ, nếu mã 429 thì thêm `Thử lại sau N giây.` với N đọc từ tiêu đề `Retry-After`, và luôn thêm số 113. (Máy chủ giả nhận tối đa 3 tin mỗi phút.)',
      mau: NEN_55 + '\n' + ma`
        function App() {
          const [nd, setNd] = useState('');
          const [nhom, setNhom] = useState('');
          const [ds, setDs] = useState([]);
          const [loi, setLoi] = useState('');
          async function gui() {
            const res = await fetch('/api/submissions', { method: 'POST', body: JSON.stringify({ loai: nhom, noi_dung: nd, an_danh: true }) });
            const data = await res.json();
            if (data.ma_tra_cuu) setDs([...ds, data.ma_tra_cuu]); else setLoi(data.loi);
          }
          return (
            <div>
              <select id="nhom" value={nhom} onChange={(e) => setNhom(e.target.value)}>
                <option value="">Chọn nhóm</option>
                <option value="to-giac">Tố giác</option>
                <option value="phan-anh">Phản ánh</option>
                <option value="gop-y">Góp ý</option>
              </select>
              <textarea id="nd" value={nd} onChange={(e) => setNd(e.target.value)} />
              <button type="button" id="gui" onClick={gui}>Gửi</button>
              {loi && <p id="loi">{loi}</p>}
              <ul id="da-luu">{ds.map((m, i) => <li key={i}>{m}</li>)}</ul>
            </div>
          );
        }
      `,
      giai: NEN_55 + '\n' + ma`
        function useTraCuu(ma: string) {
          const [kq, setKq] = useState<{ ma: string; trang_thai: string } | null>(null);
          useEffect(() => {
            if (!ma) return undefined;
            let con = true;
            setKq(null);
            fetch('/api/tra-cuu/' + encodeURIComponent(ma))
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => { if (con) setKq(d); })
              .catch(() => { if (con) setKq(null); });
            return () => { con = false; };
          }, [ma]);
          return kq;
        }

        function App() {
          const [don, setDon] = useState<Don>({ noiDung: '', nhom: '', anDanh: true, soDienThoai: '' });
          const [loi, setLoi] = useState('');
          const [dangGui, setDangGui] = useState(false);
          const [ds, setDs] = useState<string[]>([]);
          const [maVuaGui, setMaVuaGui] = useState('');
          const kq = useTraCuu(maVuaGui);
          const khoa = useRef(false);

          function sua(truong: keyof Don, giaTri: string | boolean) {
            setDon((d) => ({ ...d, [truong]: giaTri }));
          }

          async function gui() {
            if (khoa.current) return;
            const loiDau = ([1, 2, 3] as const).map((b) => kiemBuoc(b, don)).find(Boolean);
            if (loiDau) { setLoi(loiDau); return; }
            khoa.current = true;
            setDangGui(true);
            try {
              const res = await fetch('/api/submissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(taoThanGui(don)),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                let cau = data.loi || 'Gửi không thành công (' + res.status + ').';
                if (res.status === 429) cau += ' Thử lại sau ' + (res.headers.get('retry-after') || '60') + ' giây.';
                throw new Error(cau);
              }
              setLoi('');
              setDs((cu) => [data.ma_tra_cuu, ...cu]);
              setMaVuaGui(data.ma_tra_cuu);
              setDon((d) => ({ ...d, noiDung: '' }));
            } catch (e) {
              setLoi((e as Error).message + ' Việc khẩn cấp, gọi ngay 113.');
            } finally {
              khoa.current = false;
              setDangGui(false);
            }
          }

          return (
            <div>
              <label>Nhóm
                <select id="nhom" value={don.nhom} onChange={(e) => sua('nhom', e.target.value)}>
                  <option value="">Chọn nhóm</option>
                  {NHOM.map((n) => <option key={n.id} value={n.id}>{n.ten}</option>)}
                </select>
              </label>
              <label>Nội dung <textarea id="nd" value={don.noiDung} onChange={(e) => sua('noiDung', e.target.value)} /></label>
              <label><input type="checkbox" id="an-danh" checked={don.anDanh} onChange={(e) => sua('anDanh', e.target.checked)} /> Gửi ẩn danh</label>
              {!don.anDanh && <label>Số điện thoại <input id="so" value={don.soDienThoai} onChange={(e) => sua('soDienThoai', e.target.value)} /></label>}
              <button type="button" id="gui" disabled={dangGui} onClick={gui}>{dangGui ? 'Đang gửi…' : 'Gửi'}</button>
              {loi && <p id="loi" role="alert">{loi}</p>}
              {kq && <p id="kq">Mã {kq.ma}: {nhanTrangThai(kq.trang_thai)}</p>}
              <ul id="da-luu">{ds.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
          );
        }
      `,
      giai_thich: 'Lỗi đầu tiên của ba bước lấy bằng `map(…).find(Boolean)`: chuỗi rỗng là “không lỗi”. Gửi thành công thì xoá ô nội dung, để bấm Gửi lần nữa không gửi lặp cùng một tin. Gửi lỗi thì **giữ** ô nội dung: người dân không phải gõ lại một tin dài. Tiêu đề `Retry-After` cho con số thật để nói với người dân, thay vì một câu mơ hồ “thử lại sau”. Tự tra mã vừa nhận là một hook nhỏ có cờ con, chạy lại mỗi khi `maVuaGui` đổi. Bản mẫu không kiểm gì, không xem `res.ok`, không xoá ô, không tra, không nói chờ bao lâu, không có 113.',
      goi_y: ['Kiểm cả ba bước: `const loiDau = [1, 2, 3].map((b) => kiemBuoc(b, don)).find(Boolean);`.', 'Đọc tiêu đề: `res.headers.get(\'retry-after\')` (tên tiêu đề không phân biệt hoa thường).', 'Tự tra: giữ state `maVuaGui`, viết hook `useTraCuu(maVuaGui)` như bài 55t3 (bản gọn).'],
      kiem: [
        { chon_gt: '#nhom', gia_tri: 'phan-anh' },
        { nhap: '#nd', gia_tri: 'Đèn đường ở đầu hẻm 12 bị hỏng hai tuần nay' },
        { bam: '#gui' },
        { doi: 1300 },
        { co: '#da-luu li', bao: 'Gửi xong thì lưu mã.' },
        { chu: '#kq', co_chu: 'Mới tiếp nhận', bao: 'Gửi xong thì tự tra mã vừa nhận.' },
        { bam: '#gui' },
        { doi: 700 },
        { chu: '#loi', co_chu: '10 ký tự', bao: 'Gửi xong phải xoá ô nội dung, tránh gửi lặp.' },
        { khong_co: '#da-luu li:nth-child(2)' },
        { nhap: '#nd', gia_tri: 'Cống thoát nước trước chợ bị tắc, nước tràn ra đường' },
        { bam: '#gui' },
        { doi: 1300 },
        { khong_co: '#loi', bao: 'Gửi thành công thì xoá lỗi cũ.' },
        { nhap: '#nd', gia_tri: 'Xe tải chở vật liệu chạy quá tốc độ qua cổng trường' },
        { bam: '#gui' },
        { doi: 1300 },
        { co: '#da-luu li:nth-child(3)' },
        { nhap: '#nd', gia_tri: 'Bãi rác tự phát mọc lên ở cuối ngõ 7 đã ba ngày' },
        { bam: '#gui' },
        { doi: 700 },
        { chu: '#loi', co_chu: 'quá nhanh' },
        { chu: '#loi', co_chu: '60 giây', bao: 'Đọc tiêu đề Retry-After để nói người dân chờ bao lâu.' },
        { chu: '#loi', co_chu: '113' },
        { khong_co: '#da-luu li:nth-child(4)' },
        { chu: '#nd', co_chu: 'Bãi rác', bao: 'Gửi lỗi thì giữ nguyên nội dung.' },
        { ma_co: 'headers.get', ten: 'đọc tiêu đề Retry-After' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Thinking in React (chia thành phần, đặt state ở đâu)', url: 'https://react.dev/learn/thinking-in-react', loai: 'doc' },
      { ten: 'react.dev: Choosing the State Structure', url: 'https://react.dev/learn/choosing-the-state-structure', loai: 'doc' },
      { ten: 'MDN: Retry-After', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After', loai: 'doc' },
      { ten: 'MDN: Object.hasOwn()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn', loai: 'doc' },
      { ten: 'YouTube: dự án React nhỏ cho người mới (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=react+project+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi', loai: 'video' }
    ] }
  ]
};
