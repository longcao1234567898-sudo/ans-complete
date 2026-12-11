'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 51,
  muc_tieu: [
    'Tổ chức biểu mẫu nhiều bước: cha giữ `buoc` và một bản nháp duy nhất; mỗi bước một thành phần; quay lại không mất chữ',
    'Dùng ô nhập điều khiển (controlled) cho chữ, ô đánh dấu, ô chọn; báo lỗi **đúng lúc** và nói đích danh thứ còn thiếu',
    'Hiểu luật ẩn danh của dự án: chỉ nhóm tố giác; bật ẩn danh là **xoá sạch** danh tính đã nhập; đổi nhóm thì tự tắt',
    'Biết lớp “nhắc, không chặn”: cảnh báo tự lộ danh tính trong lời kể, cảnh báo đã xin mã qua tin nhắn rồi mới chuyển ẩn danh'
  ],
  hoc: [
    { k: 'p', t: 'Trang gửi ý kiến của dự án là một biểu mẫu **năm bước**. Chia nhỏ như vậy để người lớn tuổi mỗi lúc chỉ phải nghĩ một việc. Nhưng chia nhỏ cũng sinh ra câu hỏi: dữ liệu nằm ở đâu khi chuyển bước, khi nào cho đi tiếp, quay lại có mất chữ không. [[49]] đã trả lời nửa đầu (nâng state lên cha). Hôm nay đi hết phần còn lại, trên mã thật.' },
    { k: 'bang', dau: ['Bước', 'Thành phần', 'Đi tiếp khi'], dong: [
      ['1. Nội dung', '`ContentInput`', 'Nội dung đủ dài; ảnh, tài liệu, vị trí là tuỳ chọn'],
      ['2. Phân tích', '`AIAnalysis`', 'Đã có kết quả phân loại (máy chủ chạy luật từ khoá, [[36]])'],
      ['3. Chọn nhóm', '`CategorySelect`', 'Đã chọn nhóm **và** có vé “không phải người máy” ([[54]])'],
      ['4. Liên hệ', '`ContactInfo`', 'Đủ họ tên, số điện thoại hợp lệ; **hoặc** ẩn danh (chỉ nhóm tố giác)'],
      ['5. Xác nhận', '`Confirmation`', 'Bấm Gửi: lúc này mới có yêu cầu tới máy chủ']
    ] },

    { k: 'h', t: 'Khung: một biến buoc, năm nhánh' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/SendFeedbackPage.tsx (rút gọn)
      const [step, setStep] = useState(1);
      const [draft, setDraft] = useState<FeedbackDraft>(() => …);   // một bản nháp cho cả năm bước

      return (
        <>
          <StepIndicator current={step} />
          {step === 1 && (
            <ContentInput value={draft.content}
                          onChange={(content) => setDraft((d) => ({ ...d, content }))}
                          onNext={handleAnalyze} />
          )}
          {step === 3 && (
            <CategorySelect value={draft.category} suggested={draft.analysis?.suggestedCategory ?? null}
                            onChange={handleCategoryChange}
                            onNext={() => setStep(4)} onBack={() => setStep(2)} />
          )}
          {step === 4 && (
            <ContactInfo value={draft.contact} category={draft.category} noiDung={draft.content}
                         onChange={handleContactChange}
                         onNext={() => setStep(5)} onBack={() => setStep(3)} onVeBuocDau={() => setStep(1)} />
          )}
          {/* … bước 2 và 5 tương tự … */}
        </>
      );
    ` },
    { k: 'ds', t: [
      'Mỗi lúc chỉ **một** nhánh `step === N &&` đúng, nên chỉ một bước được vẽ. Bước cũ biến mất khỏi DOM, nhưng dữ liệu của nó vẫn nằm trong `draft` ở cha, nên quay lại thì chữ còn nguyên.',
      'Mỗi bước nhận `onNext`, `onBack` thay vì tự đổi `step`: bước không cần biết mình là bước mấy, cha quyết định thứ tự. Thêm hay bớt một bước chỉ sửa ở cha.',
      '`onVeBuocDau`: ở bước 4, 5 có lối tắt về bước 1 để sửa nội dung. Người dân hay nhận ra mình viết thiếu đúng lúc sắp gửi.',
      'Bước 1 đi tiếp bằng `handleAnalyze` chứ không phải `setStep(2)` thẳng: bước này còn gọi máy chủ phân tích ([[52]] học cách chờ, báo lỗi).'
    ] },

    { k: 'h', t: 'Ô nhập điều khiển' },
    { k: 'ma', ngon: 'jsx', t: ma`
      <input value={lh.fullName} onChange={(e) => doi({ ...lh, fullName: e.target.value })} />

      <input type="checkbox" checked={lh.isAnonymous === true}
             onChange={(e) => batAnDanh(e.target.checked)} />

      <select value={nhom ?? ''} onChange={(e) => setNhom(e.target.value as Nhom)}>
        <option value="" disabled>Chọn nhóm</option>
        <option value="to_giac">Tố giác</option>
      </select>
    ` },
    { k: 'p', t: 'Ô nhập **điều khiển** (controlled input): giá trị trên màn hình luôn lấy từ state (`value`, với ô đánh dấu là `checked`), và mọi thay đổi đi qua `onChange`. Ngược lại là ô **không điều khiển** (uncontrolled): trình duyệt tự giữ chữ, bạn đọc ra khi cần. Biểu mẫu nhiều bước dùng ô điều khiển vì chữ phải sống sót qua lúc ô bị gỡ khỏi DOM khi chuyển bước. Ô đánh dấu đọc `e.target.checked`, không phải `e.target.value` (luôn là chuỗi `"on"`).' },

    { k: 'h', t: 'Báo lỗi đúng lúc, nói đích danh' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/FeedbackForm/ContactInfo.tsx (rút gọn)
      const nameError = attempted && !nameValid ? 'Vui lòng nhập họ và tên' : '';
      const phoneError =
        attempted && !value.phone.trim()
          ? 'Vui lòng nhập số điện thoại'
          : value.phone.trim() && !phoneValid
            ? getPhoneError(value.phone)      // gõ sai dạng: báo ngay, kể cả chưa bấm Tiếp
            : '';
    ` },
    { k: 'ds', t: [
      '`attempted` là một state đặt thành `true` khi bà con bấm Tiếp mà chưa đủ. Trước lúc đó, ô **trống** không bị tô đỏ: mới mở trang đã thấy một loạt lỗi đỏ thì người lớn tuổi tưởng mình làm hỏng gì.',
      'Ô **đã gõ mà sai dạng** thì báo ngay, vì bà con đang nhìn vào đúng ô đó. `getPhoneError` ([[35]]) nói rõ sai ở đâu (thiếu số, đầu số lạ), không chỉ “không hợp lệ”.',
      'Tệp còn có khối “LIỆT KÊ ĐÍCH DANH THỨ CÒN THIẾU”: nút Tiếp không chỉ xám đi, mà có dòng chữ nói còn thiếu họ tên hay số điện thoại. Nút xám không lời giải thích là một trong những thứ làm người dân bỏ cuộc nhiều nhất.'
    ] },

    { k: 'h', t: 'Ẩn danh: luật nằm trong mã' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/FeedbackForm/ContactInfo.tsx (rút gọn)
      // ẨN DANH chỉ dành cho TỐ GIÁC TỘI PHẠM — nơi nỗi sợ bị trả thù là có thật.
      // Các nhóm khác (khiếu nại, phản ánh, đề xuất) cần danh tính để cán bộ phản hồi.
      const canBeAnonymous = category === 'to_giac';
      const anon = canBeAnonymous && value.isAnonymous === true;

      function toggleAnonymous(on: boolean) {
        if (on) {
          // Bật ẩn danh: xoá sạch danh tính đã nhập + huỷ OTP
          onChange({ fullName: '', phone: '', email: '', wardId: value.wardId, isAnonymous: true, otpToken: undefined, … });
        } else {
          onChange({ ...value, isAnonymous: false, otpToken: undefined });
        }
      }

      // Người dùng quay lại đổi sang nhóm khác -> tự TẮT ẩn danh
      useEffect(() => {
        if (!canBeAnonymous && value.isAnonymous) onChange({ ...value, isAnonymous: false, otpToken: undefined });
      }, [canBeAnonymous]);
    ` },
    { k: 'ds', t: [
      '`anon` cần **hai** điều kiện: đúng nhóm tố giác **và** đã bật. Quay lại đổi nhóm thì `anon` tự thành sai ngay ở lần vẽ đó; hiệu ứng `useEffect` ([[52]]) còn sửa luôn bản nháp cho khớp.',
      'Bật ẩn danh thì **xoá** họ tên, số điện thoại, email đã gõ, không chỉ ẩn ô nhập đi. Nếu chỉ ẩn, danh tính vẫn nằm trong bản nháp và có thể theo tin gửi lên. Tắt ẩn danh lại thì các ô **trống**: không “khôi phục” thứ bà con đã chủ động bỏ.',
      'Nhóm ẩn danh vẫn giữ `wardId` (địa bàn xảy ra việc) vì cán bộ cần biết việc xảy ra ở đâu; địa bàn không phải danh tính người gửi.',
      'Máy chủ **vẫn** kiểm: tin ẩn danh mà mang theo họ tên, hay nhóm không phải tố giác mà xin ẩn danh, đều bị xử lý ở máy chủ ([[83]]). Luật 2.'
    ] },
    { k: 'canh', t: 'Hai lớp **nhắc, không chặn** đáng học trong tệp này. Một: bà con chọn ẩn danh nhưng lại viết “tôi tên…, số điện thoại…” ngay trong lời kể, tự vô hiệu hoá việc ẩn danh; trang **nhắc** để họ tự quyết, vì có người cố ý để lại cách liên lạc. Hai: bà con đã xin mã xác minh số điện thoại qua Zalo hay tin nhắn rồi mới chuyển sang ẩn danh; trang báo bằng khung đỏ rằng nhà mạng và Zalo **đã ghi** số và giờ gửi mã, hệ thống không xoá được. Nói thật cái giới hạn của mình cũng là bảo vệ người tố giác.' },
    { k: 'luat', t: 'Khi phân vân giữa hai phương án, luôn chọn phương án bảo vệ người tố giác. Ở giao diện, điều đó có nghĩa: xoá thay vì ẩn, mặc định trống thay vì tự điền lại, và nói rõ điều hệ thống **không** làm được.' },
    { k: 'du-an', t: 'Đọc trọn `src/components/FeedbackForm/ContactInfo.tsx` (khá dài) với ba câu hỏi: state nào nằm ở thành phần này, state nào ở cha (`value`)? Chỗ nào chỉ là trải nghiệm, chỗ nào phải có máy chủ kiểm lại? Câu chữ nào được viết cho người lớn tuổi?' }
  ],
  lam: [
    { k: 'thu', id: '51t', loai: 'react',
      de: 'Biểu mẫu 3 bước. `App` giữ `buoc` (1–3) và một bản nháp `{ noiDung, nhom }`. `<p id="buoc">` hiện `Bước N/3`. Bước 1: `<textarea id="nd">`. Bước 2: `<select id="nhom">` với lựa chọn trống (`value=""`) và `to_giac`, `phan_anh`. Bước 3: `<p id="tom-tat">` hiện `<nhóm> · <nội dung>`. Nút `#tiep` (bước 1, 2) và `#lui` (bước 2, 3). Bấm `#tiep` ở bước 1 mà nội dung (bỏ khoảng trắng hai đầu) ngắn hơn 10 ký tự, hay ở bước 2 mà chưa chọn nhóm: **không** chuyển bước, hiện `<p id="loi">` nói đích danh (`Nội dung cần ít nhất 10 ký tự` / `Hãy chọn nhóm`). Lỗi biến mất khi chuyển bước được. Quay lại không được mất chữ.',
      mau: ma`
        function App() {
          const [buoc, setBuoc] = useState(1);
          return (
            <div>
              <p id="buoc">Bước {buoc}/3</p>
              {buoc === 1 && <textarea id="nd" />}
              {buoc === 2 && <select id="nhom"><option value="">Chọn</option><option value="to_giac">Tố giác</option></select>}
              {buoc === 3 && <p id="tom-tat"></p>}
              {buoc > 1 && <button id="lui" onClick={() => setBuoc(buoc - 1)}>Quay lại</button>}
              {buoc < 3 && <button id="tiep" onClick={() => setBuoc(buoc + 1)}>Tiếp</button>}
            </div>
          );
        }
      `,
      giai: ma`
        interface Nhap { noiDung: string; nhom: string; }

        function App() {
          const [buoc, setBuoc] = useState(1);
          const [nhap, setNhap] = useState<Nhap>({ noiDung: '', nhom: '' });
          const [loi, setLoi] = useState('');

          function tiep() {
            if (buoc === 1 && nhap.noiDung.trim().length < 10) { setLoi('Nội dung cần ít nhất 10 ký tự'); return; }
            if (buoc === 2 && !nhap.nhom) { setLoi('Hãy chọn nhóm'); return; }
            setLoi('');
            setBuoc((b) => b + 1);
          }

          function lui() {
            setLoi('');
            setBuoc((b) => b - 1);
          }

          return (
            <div>
              <p id="buoc">Bước {buoc}/3</p>
              {buoc === 1 && (
                <textarea id="nd" value={nhap.noiDung} onChange={(e) => setNhap((d) => ({ ...d, noiDung: e.target.value }))} />
              )}
              {buoc === 2 && (
                <select id="nhom" value={nhap.nhom} onChange={(e) => setNhap((d) => ({ ...d, nhom: e.target.value }))}>
                  <option value="">Chọn nhóm</option>
                  <option value="to_giac">Tố giác</option>
                  <option value="phan_anh">Phản ánh</option>
                </select>
              )}
              {buoc === 3 && <p id="tom-tat">{nhap.nhom} · {nhap.noiDung.trim()}</p>}
              {loi && <p id="loi" role="alert">{loi}</p>}
              {buoc > 1 && <button type="button" id="lui" onClick={lui}>Quay lại</button>}
              {buoc < 3 && <button type="button" id="tiep" onClick={tiep}>Tiếp</button>}
            </div>
          );
        }
      `,
      giai_thich: 'Bản nháp ở `App`, không ở trong từng bước: ô `#nd` bị gỡ khỏi DOM khi sang bước 2, nhưng chữ vẫn sống trong `nhap`, nên quay lại thấy nguyên. Kiểm điều kiện **trong** hàm `tiep` và nói đích danh thiếu gì, thay vì chỉ làm xám nút. `role="alert"` để trình đọc màn hình đọc lỗi ngay khi nó hiện ([[18]]). Bản mẫu cho đi tiếp vô điều kiện và không giữ chữ: ô không điều khiển mất sạch nội dung khi bị gỡ.',
      goi_y: ['State: `buoc`, `nhap = { noiDung, nhom }`, `loi`. Ô nhập điều khiển: `value={nhap.noiDung}` + `onChange` cập nhật bằng bản sao.', '`tiep()`: kiểm theo `buoc`, sai thì `setLoi(…)` và `return`; đúng thì `setLoi(\'\')` rồi tăng bước.', 'Tóm tắt: `{nhap.nhom} · {nhap.noiDung.trim()}`.'],
      kiem: [
        { chu: '#buoc', co_chu: 'Bước 1/3' },
        { nhap: '#nd', gia_tri: 'ngắn' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: 'Bước 1/3', bao: 'Nội dung quá ngắn thì không được đi tiếp.' },
        { chu: '#loi', co_chu: 'Nội dung cần ít nhất 10 ký tự' },
        { nhap: '#nd', gia_tri: 'Có người lạ đứng trước cổng nhà số 12' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: 'Bước 2/3' },
        { khong_co: '#loi', bao: 'Sang bước được thì lỗi phải biến mất.' },
        { bam: '#tiep' },
        { chu: '#loi', co_chu: 'Hãy chọn nhóm' },
        { bam: '#lui' },
        { chu: '#nd', co_chu: 'Có người lạ đứng trước cổng', bao: 'Quay lại không được mất chữ.' },
        { bam: '#tiep' },
        { chon_gt: '#nhom', gia_tri: 'to_giac' },
        { bam: '#tiep' },
        { chu: '#buoc', co_chu: 'Bước 3/3' },
        { chu: '#tom-tat', co_chu: 'to_giac · Có người lạ đứng trước cổng nhà số 12' },
        { khong_co: '#tiep' }
      ] },
    { k: 'thu', id: '51t2', loai: 'react',
      de: 'Bước liên hệ với luật ẩn danh. `App` giữ `{ nhom, ten, sdt, anDanh }` (khởi đầu nhóm `phan_anh`, chữ rỗng, `anDanh: false`). Vẽ `<select id="nhom">` (`to_giac`, `phan_anh`). Ô đánh dấu `<input type="checkbox" id="an-danh">` **chỉ có** khi nhóm là `to_giac`. Khi không ẩn danh: hai ô `#ten`, `#sdt`. Khi ẩn danh: **không** có hai ô đó. Bật ẩn danh thì **xoá** `ten`, `sdt` về rỗng. Đổi sang nhóm khác `to_giac` thì `anDanh` tự về `false`. `<p id="tom-tat">` hiện `Gửi ẩn danh` khi ẩn danh, còn lại hiện `<tên hoặc "chưa có tên"> · <số hoặc "chưa có số">`.',
      mau: ma`
        function App() {
          const [lh, setLh] = useState({ nhom: 'phan_anh', ten: '', sdt: '', anDanh: false });
          return (
            <div>
              <select id="nhom" value={lh.nhom} onChange={(e) => setLh({ ...lh, nhom: e.target.value })}>
                <option value="to_giac">Tố giác</option>
                <option value="phan_anh">Phản ánh</option>
              </select>
              <input type="checkbox" id="an-danh" checked={lh.anDanh} onChange={(e) => setLh({ ...lh, anDanh: e.target.checked })} />
              <div style={{ display: lh.anDanh ? 'none' : 'block' }}>
                <input id="ten" value={lh.ten} onChange={(e) => setLh({ ...lh, ten: e.target.value })} />
                <input id="sdt" value={lh.sdt} onChange={(e) => setLh({ ...lh, sdt: e.target.value })} />
              </div>
              <p id="tom-tat">{lh.anDanh ? 'Gửi ẩn danh' : lh.ten + ' · ' + lh.sdt}</p>
            </div>
          );
        }
      `,
      giai: ma`
        interface LienHe { nhom: string; ten: string; sdt: string; anDanh: boolean; }

        function App() {
          const [lh, setLh] = useState<LienHe>({ nhom: 'phan_anh', ten: '', sdt: '', anDanh: false });
          const duocAnDanh = lh.nhom === 'to_giac';
          const anDanh = duocAnDanh && lh.anDanh;

          function doiNhom(nhom: string) {
            setLh((cu) => ({ ...cu, nhom, anDanh: nhom === 'to_giac' ? cu.anDanh : false }));
          }

          function batAnDanh(bat: boolean) {
            setLh((cu) => (bat ? { ...cu, ten: '', sdt: '', anDanh: true } : { ...cu, anDanh: false }));
          }

          return (
            <div>
              <select id="nhom" value={lh.nhom} onChange={(e) => doiNhom(e.target.value)}>
                <option value="to_giac">Tố giác</option>
                <option value="phan_anh">Phản ánh</option>
              </select>
              {duocAnDanh && (
                <label>
                  <input type="checkbox" id="an-danh" checked={lh.anDanh} onChange={(e) => batAnDanh(e.target.checked)} /> Gửi ẩn danh
                </label>
              )}
              {!anDanh && (
                <div>
                  <input id="ten" aria-label="Họ và tên" value={lh.ten} onChange={(e) => setLh((cu) => ({ ...cu, ten: e.target.value }))} />
                  <input id="sdt" aria-label="Số điện thoại" value={lh.sdt} onChange={(e) => setLh((cu) => ({ ...cu, sdt: e.target.value }))} />
                </div>
              )}
              <p id="tom-tat">{anDanh ? 'Gửi ẩn danh' : (lh.ten || 'chưa có tên') + ' · ' + (lh.sdt || 'chưa có số')}</p>
            </div>
          );
        }
      `,
      giai_thich: 'Ba điều của `ContactInfo.tsx`, viết gọn. (1) Ô ẩn danh chỉ **có mặt** ở nhóm tố giác, và `anDanh` thật sự chỉ đúng khi cả hai điều kiện cùng đúng. (2) Bật ẩn danh thì **xoá** danh tính trong state, không chỉ giấu ô: tắt lại thì ô trống, bà con phải tự gõ lại nếu muốn. (3) Đổi nhóm thì tắt ẩn danh ngay trong hàm đổi nhóm (dự án làm bằng `useEffect` vì nhóm nằm ở bước khác, [[52]]). Bản mẫu giấu ô bằng CSS: tên và số vẫn nằm trong state và trong DOM, và vẫn sẽ theo tin gửi đi.',
      goi_y: ['`const anDanh = lh.nhom === \'to_giac\' && lh.anDanh;` rồi dùng `anDanh` cho mọi chỗ hiện, ẩn.', 'Bật ẩn danh: `setLh((cu) => ({ ...cu, ten: \'\', sdt: \'\', anDanh: true }))`.', 'Đổi nhóm: `anDanh: nhom === \'to_giac\' ? cu.anDanh : false`.'],
      kiem: [
        { khong_co: '#an-danh', bao: 'Nhóm phản ánh không có ô ẩn danh.' },
        { nhap: '#ten', gia_tri: 'Nguyễn Văn A' },
        { nhap: '#sdt', gia_tri: '0938271645' },
        { chu: '#tom-tat', co_chu: 'Nguyễn Văn A · 0938271645' },
        { chon_gt: '#nhom', gia_tri: 'to_giac' },
        { co: '#an-danh' },
        { bam: '#an-danh' },
        { chu: '#tom-tat', co_chu: 'Gửi ẩn danh' },
        { khong_co: '#ten', bao: 'Ẩn danh thì không có ô họ tên trong DOM.' },
        { khong_co: '#sdt' },
        { bam: '#an-danh' },
        { chu: '#tom-tat', co_chu: 'chưa có tên · chưa có số', bao: 'Bật ẩn danh phải xoá danh tính; tắt lại thì không khôi phục.' },
        { bam: '#an-danh' },
        { chon_gt: '#nhom', gia_tri: 'phan_anh' },
        { khong_co: '#an-danh' },
        { co: '#ten', bao: 'Đổi sang nhóm khác thì ẩn danh tự tắt.' },
        { chu: '#tom-tat', co_chu: 'chưa có tên' }
      ] },
    { k: 'may', tieu: 'Đi hết năm bước trên trang thật', buoc: [
      'Chạy giao diện dự án (`npm run dev`), vào trang gửi ý kiến. Gõ một câu ngắn ở bước 1, bấm Tiếp: đọc lời báo. Gõ đủ dài, đi tiếp.',
      'Ở bước 3 chọn nhóm khác “tố giác”, sang bước 4: có ô “Gửi ẩn danh” không? Quay lại chọn “tố giác”, sang bước 4 lần nữa.',
      'Gõ họ tên và số điện thoại mẫu `0938 271 645`, rồi bật ẩn danh, rồi tắt: các ô còn chữ không? Mở React DevTools, xem `draft.contact` của `SendFeedbackPage` lúc đang ẩn danh.',
      'Bật ẩn danh, quay về bước 1, viết thêm vào lời kể một câu tự giới thiệu kiểu “tôi tên Ba, số 0938 271 645”, rồi sang lại bước 4: có lời nhắc nào hiện ra không? Thử vài cách viết khác nhau và ghi lại cách nào được nhắc, cách nào không (bài thử thách bên dưới giải thích vì sao có thể khác nhau). Thấy chỗ đáng ngờ thì ghi vào sổ cho người phụ trách, đừng tự sửa (luật 9).',
      'Đọc đoạn chú thích có chữ “ĐÃ XIN MÃ RỒI MỚI CHUYỂN ẨN DANH” trong `ContactInfo.tsx`. Vì sao trang chỉ **nhắc** mà không xoá được gì?'
    ] }
  ],
  kiem: [
    { id: '51a', hoi: 'Bước 1 bị gỡ khỏi DOM khi sang bước 2. Vì sao quay lại vẫn thấy nguyên nội dung?', chon: ['Nội dung nằm trong bản nháp ở cha (`SendFeedbackPage`), ô nhập là ô điều khiển lấy lại `value` từ đó', 'Trình duyệt tự nhớ ô đã gỡ', 'Nội dung được gửi lên máy chủ mỗi bước', 'Do localStorage, không liên quan React'], dung: 0, giai: 'Nâng state lên cha + ô nhập điều khiển. (Bản nháp còn được cất localStorage để chống tải lại trang, nhưng đó là việc khác.)' },
    { id: '51b', hoi: 'Vì sao ô họ tên trống không bị tô đỏ ngay khi mới mở bước 4?', chon: ['Vì quên viết kiểm tra', 'Vì họ tên không bắt buộc', 'Vì lỗi “trống” chỉ hiện sau khi bà con bấm Tiếp (`attempted`); mới mở trang đã thấy lỗi đỏ thì người lớn tuổi tưởng mình làm hỏng', 'Vì React không tô đỏ được'], dung: 2, giai: 'Ô đã gõ mà sai dạng thì báo ngay; ô trống chỉ báo khi đã thử đi tiếp.' },
    { id: '51c', hoi: 'Ô “Gửi ẩn danh” có ở những nhóm nào?', chon: ['Mọi nhóm', 'Chỉ nhóm tố giác tội phạm, nơi nỗi sợ bị trả thù là có thật', 'Chỉ khiếu nại', 'Chỉ khi đăng nhập'], dung: 1, giai: 'Các nhóm khác cần danh tính để cán bộ phản hồi.' },
    { id: '51d', hoi: 'Bà con gõ họ tên, số điện thoại rồi bật ẩn danh. Dự án làm gì với tên và số đã gõ?', chon: ['Ẩn hai ô đi bằng CSS', 'Giữ lại, gửi kèm nhưng đánh dấu ẩn danh', 'Lưu vào localStorage để khôi phục', 'Xoá sạch khỏi bản nháp; tắt ẩn danh lại thì ô trống'], dung: 3, giai: 'Chỉ giấu thì danh tính vẫn nằm trong state và có thể theo tin đi.' },
    { id: '51e', hoi: 'Trong `<input type="checkbox">`, đọc trạng thái tích bằng gì?', chon: ['`e.target.value`', '`e.target.checked`', '`e.target.selected`', '`e.target.textContent`'], dung: 1, giai: '`value` của ô đánh dấu là chuỗi cố định (mặc định "on"), không đổi khi tích.' },
    { id: '51f', hoi: 'Bà con chọn ẩn danh nhưng trong lời kể lại viết số điện thoại của mình. Dự án làm gì?', chon: ['Nhắc rằng lời kể có vẻ chứa số điện thoại, để bà con tự quyết; không chặn', 'Chặn không cho gửi', 'Tự xoá số khỏi lời kể', 'Không làm gì'], dung: 0, giai: 'Có người cố ý để lại cách liên lạc. Trang giúp tránh sai lầm vô ý, không tước quyền tự quyết.' },
    { id: '51g', hoi: 'Bà con đã xin mã xác minh số qua Zalo rồi mới chuyển sang ẩn danh. Vì sao trang hiện khung đỏ thay vì tự xử lý?', chon: ['Vì quên viết mã xoá', 'Vì Zalo sẽ tự xoá sau 24 giờ', 'Vì đây là lỗi máy chủ', 'Vì Zalo và nhà cung cấp tin nhắn đã ghi số và giờ gửi mã; hệ thống không xoá được, nên phải nói thật'], dung: 3, giai: 'Nói rõ giới hạn của mình cũng là bảo vệ người tố giác.' },
    { id: '51h', hoi: 'Các bước nhận `onNext`, `onBack` từ cha thay vì tự gọi `setStep`. Lợi ích chính?', chon: ['Chạy nhanh hơn', 'Bắt buộc theo TypeScript', 'Cha quyết định thứ tự bước; thêm, bớt, đổi thứ tự chỉ sửa ở một chỗ', 'Để máy chủ biết bước'], dung: 2, giai: 'Thành phần bước không cần biết mình là bước mấy.' }
  ],
  them: [
    { k: 'thu', id: '51u', loai: 'react', cao: true,
      de: 'Lớp “nhắc, không chặn”. `App` có `<textarea id="nd">`, ô đánh dấu `#an-danh` và nút `#gui` (**không bao giờ** bị `disabled`). Khi đang ẩn danh và lời kể có dấu hiệu tự lộ danh tính, hiện `<div id="canh-bao" role="alert">` chữ `Lời kể có vẻ chứa: ` + các loại tìm thấy nối bằng `, ` theo thứ tự: `số điện thoại`, `tên của mình`, `địa chỉ nhà`. Không ẩn danh, hoặc không có dấu hiệu, thì không có `#canh-bao`. Cách nhận: (1) **số điện thoại**: có `0` hoặc `+84` rồi 8 đến 10 chữ số, giữa các chữ số có thể có một dấu cách hay dấu chấm. (2) **tên** và (3) **địa chỉ**: tách lời kể thành từng tiếng như [[36]] (chữ thường, NFC, cắt theo mọi ký tự không phải chữ hay số), rồi tìm các **cụm tiếng liền nhau**: tên là `tôi tên`, `tôi là`, `tên tôi`, `họ tên`, `họ và tên`; địa chỉ là `số nhà`, `địa chỉ nhà`, `nhà tôi ở`, `địa chỉ của tôi`.',
      mau: ma`
        function App() {
          const [nd, setNd] = useState('');
          const [anDanh, setAnDanh] = useState(false);
          const coSo = /\d{10}/.test(nd);
          const coTen = nd.toLowerCase().includes('tôi là');            // chuỗi con: "tôi làm" cũng khớp
          return (
            <div>
              <textarea id="nd" value={nd} onChange={(e) => setNd(e.target.value)} />
              <input type="checkbox" id="an-danh" checked={anDanh} onChange={(e) => setAnDanh(e.target.checked)} />
              {(coSo || coTen) && <div id="canh-bao">Lời kể có vẻ chứa thông tin cá nhân</div>}
              <button id="gui" disabled={coSo || coTen}>Gửi</button>
            </div>
          );
        }
      `,
      giai: ma`
        const CUM_TEN = [['tôi', 'tên'], ['tôi', 'là'], ['tên', 'tôi'], ['họ', 'tên'], ['họ', 'và', 'tên']];
        const CUM_DIA_CHI = [['số', 'nhà'], ['địa', 'chỉ', 'nhà'], ['nhà', 'tôi', 'ở'], ['địa', 'chỉ', 'của', 'tôi']];
        const SO_DT = /(?:\+84|0)(?:[\s.]?\d){8,10}/;

        function tachTieng(s: string): string[] {
          return s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
        }

        function coCum(tieng: string[], cum: string[]): boolean {
          for (let i = 0; i + cum.length <= tieng.length; i++) {
            if (cum.every((t, j) => tieng[i + j] === t)) return true;
          }
          return false;
        }

        function dauHieu(nd: string): string[] {
          const tieng = tachTieng(nd);
          const kq: string[] = [];
          if (SO_DT.test(nd)) kq.push('số điện thoại');
          if (CUM_TEN.some((c) => coCum(tieng, c))) kq.push('tên của mình');
          if (CUM_DIA_CHI.some((c) => coCum(tieng, c))) kq.push('địa chỉ nhà');
          return kq;
        }

        function App() {
          const [nd, setNd] = useState('');
          const [anDanh, setAnDanh] = useState(false);
          const ds = anDanh ? dauHieu(nd) : [];
          return (
            <div>
              <textarea id="nd" value={nd} onChange={(e) => setNd(e.target.value)} />
              <label><input type="checkbox" id="an-danh" checked={anDanh} onChange={(e) => setAnDanh(e.target.checked)} /> Gửi ẩn danh</label>
              {ds.length > 0 && <div id="canh-bao" role="alert">Lời kể có vẻ chứa: {ds.join(', ')}</div>}
              <button type="button" id="gui">Gửi</button>
            </div>
          );
        }
      `,
      giai_thich: 'So **cụm tiếng liền nhau** chứ không so chuỗi con: “tôi làm ruộng” có chuỗi con “tôi là” nhưng tiếng thứ hai là “làm”, không phải “là”. Tách tiếng bằng `\\p{L}` (mọi chữ cái, kể cả có dấu) thay vì dựa vào `\\b`: trong JavaScript, `\\b` chỉ hiểu chữ cái không dấu, nên ranh giới sau một chữ có dấu như “à” không được nhận ra. Đây đúng là lý do `khop-tu-khoa.js` của dự án chuyển sang tách tiếng ([[36]]). Lời nhắc chỉ hiện khi ẩn danh (không ẩn danh thì tên trong lời kể không phá gì), và nút Gửi không bao giờ bị khoá: nhắc, không chặn.',
      goi_y: ['`tachTieng`: `s.toLowerCase().normalize(\'NFC\').split(/[^\\p{L}\\p{N}]+/u).filter(Boolean)`.', '`coCum(tieng, cum)`: thử mọi vị trí `i`, `cum.every((t, j) => tieng[i + j] === t)`.', 'Số điện thoại: `/(?:\\+84|0)(?:[\\s.]?\\d){8,10}/`. Chỉ tính dấu hiệu khi `anDanh` là `true`.'],
      kiem: [
        { nhap: '#nd', gia_tri: 'Tôi là Ba, số nhà 12 hẻm 5, gọi 0938 271 645' },
        { khong_co: '#canh-bao', bao: 'Chưa bật ẩn danh thì không nhắc.' },
        { bam: '#an-danh' },
        { chu: '#canh-bao', co_chu: 'Lời kể có vẻ chứa: số điện thoại, tên của mình, địa chỉ nhà' },
        { khong_co: '#gui[disabled]', bao: 'Nhắc, không chặn: nút Gửi không bị khoá.' },
        { nhap: '#nd', gia_tri: 'Tôi làm ruộng gần chợ, thấy nhóm thanh niên tụ tập' },
        { khong_co: '#canh-bao', bao: '“tôi làm” không phải “tôi là”.' },
        { nhap: '#nd', gia_tri: 'Địa chỉ nhà tôi ở cuối hẻm, gọi số +84.938.271.645' },
        { chu: '#canh-bao', co_chu: 'Lời kể có vẻ chứa: số điện thoại, địa chỉ nhà' },
        { nhap: '#nd', gia_tri: 'Họ và tên người lạ thì tôi không biết' },
        { chu: '#canh-bao', co_chu: 'tên của mình' },
        { nhap: '#nd', gia_tri: 'Xin bổ sung: chiếc xe máy màu đỏ đã quay lại' },
        { khong_co: '#canh-bao' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Reacting to Input with State', url: 'https://react.dev/learn/reacting-to-input-with-state', loai: 'doc' },
      { ten: 'react.dev: <input> (controlled, checkbox)', url: 'https://react.dev/reference/react-dom/components/input', loai: 'doc' },
      { ten: 'GOV.UK Design System: Question pages (mỗi trang một câu hỏi)', url: 'https://design-system.service.gov.uk/patterns/question-pages/', loai: 'doc' },
      { ten: 'GOV.UK Design System: Error message (báo lỗi nói đích danh)', url: 'https://design-system.service.gov.uk/components/error-message/', loai: 'doc' },
      { ten: 'MDN: Unicode property escapes (\\p{L})', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape', loai: 'doc' }
    ] }
  ]
};
