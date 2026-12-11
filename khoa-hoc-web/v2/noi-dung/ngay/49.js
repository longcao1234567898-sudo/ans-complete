'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 49,
  muc_tieu: [
    'Phân biệt **props** (cha đưa xuống, con chỉ đọc) và **state** (thành phần tự nhớ, đổi thì vẽ lại)',
    'Dùng `useState`; cập nhật bằng **bản sao mới** chứ không sửa thẳng; dùng dạng hàm `setX((cu) => …)` khi giá trị mới dựa trên giá trị cũ',
    'Nâng state lên cha (lifting state up): một chỗ giữ dữ liệu, các con nhận `value` và `onChange`, như trang gửi ý kiến của dự án',
    'Đọc được cách `SendFeedbackPage.tsx` giữ bản nháp, và vì sao bản nháp khôi phục **không** có thông tin liên hệ'
  ],
  hoc: [
    { k: 'p', t: '[[48]] thành phần của bạn chỉ **vẽ**: đưa vào gì, vẽ ra nấy. Trang thật thì phải **nhớ**: người dân đang ở bước mấy, đã gõ gì, chọn nhóm nào, có bấm “Gửi ẩn danh” không. React chia dữ liệu làm hai loại. **Props** là thứ thành phần **nhận** từ cha, như tham số của hàm. **State** (trạng thái) là thứ thành phần **tự nhớ** giữa các lần vẽ, và mỗi lần nó đổi, React vẽ lại.' },

    { k: 'h', t: 'Props: dữ liệu chảy một chiều' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/FeedbackForm/CategorySelect.tsx (rút gọn)
      interface CategorySelectProps {
        value: FeedbackCategory | null;            // nhóm đang chọn (cha giữ)
        suggested: FeedbackCategory | null;        // nhóm hệ thống gợi ý
        onChange: (c: FeedbackCategory) => void;   // con gọi để báo cha
        onNext: () => void;
        onBack: () => void;
      }

      export default function CategorySelect({ value, suggested, onChange, onNext, onBack }: CategorySelectProps) {
        return (
          <div>
            {CATEGORIES.map((cat) => (
              <button key={cat.id} type="button" onClick={() => onChange(cat.id)}
                      className={value === cat.id ? 'dang-chon' : ''}>
                {cat.label} {cat.id === suggested && <span>Gợi ý</span>}
              </button>
            ))}
            <Button onClick={onNext} disabled={!value}>Tiếp tục</Button>
          </div>
        );
      }
    ` },
    { k: 'ds', t: [
      'Props **chỉ đọc**. `CategorySelect` không tự đổi `value`; nó gọi `onChange(cat.id)` để **xin** cha đổi. Cha đổi xong, vẽ lại, đưa `value` mới xuống.',
      'Dữ liệu chảy **xuống** qua props, sự kiện chảy **lên** qua hàm gọi lại (callback). Một chiều nên dễ lần: muốn biết `value` từ đâu ra, đi ngược lên cha.',
      'Kiểu hàm `(c: FeedbackCategory) => void` nghĩa là “hàm nhận một nhóm, không trả gì”. Con gọi sai kiểu (`onChange(\'to-giac\')`, gạch ngang thay gạch dưới) là lỗi lúc dựng.',
      'Nút Tiếp tục `disabled={!value}`: chưa chọn nhóm thì không đi tiếp được. Nhớ luật 2: đây là trải nghiệm; máy chủ vẫn kiểm nhóm hợp lệ khi nhận tin.'
    ] },

    { k: 'h', t: 'State: thứ thành phần tự nhớ' },
    { k: 'ma', ngon: 'jsx', t: ma`
      function DemSai() {
        let dem = 0;                                 // biến thường: mỗi lần vẽ lại tạo mới = 0
        return <button onClick={() => { dem++; }}>Đã bấm {dem}</button>;   // bấm mãi vẫn hiện 0
      }

      function DemDung() {
        const [dem, setDem] = useState(0);           // React nhớ giá trị giữa các lần vẽ
        return <button onClick={() => setDem(dem + 1)}>Đã bấm {dem}</button>;
      }
    ` },
    { k: 'ds', t: [
      '`useState(0)` trả về một cặp: giá trị hiện tại và hàm để đặt giá trị mới. Tên tự đặt, quen gọi `[x, setX]`. Chữ `use…` đánh dấu đây là một **hook**: hàm đặc biệt của React, chỉ gọi ở **đầu** thân thành phần, không đặt trong `if` hay vòng lặp.',
      'Gọi `setDem(…)` thì React **lên lịch** vẽ lại thành phần. Lần vẽ sau, `useState` trả về giá trị mới.',
      'Mỗi lần vẽ giống một **tấm ảnh chụp**: trong lần vẽ đó, `dem` là một hằng số. Gọi `setDem` không đổi `dem` của tấm ảnh đang chạy; nó chỉ hẹn cho tấm ảnh sau.',
      'Có kiểu: `useState<FeedbackCategory | null>(null)`. Không ghi thì TypeScript suy từ giá trị đầu: `useState(0)` là số.'
    ] },

    { k: 'h', t: 'Không sửa thẳng: tạo bản sao mới' },
    { k: 'ma', ngon: 'ts', t: ma`
      // SAI: sửa thẳng đối tượng cũ rồi đưa lại chính nó
      draft.content = 'Có người lạ…';
      setDraft(draft);                  // cùng một đối tượng: React thấy "không đổi", không vẽ lại

      // ĐÚNG: src/pages/SendFeedbackPage.tsx
      onChange={(content) => setDraft((d) => ({ ...d, content }))}
      setDraft((d) => ({ ...d, contact: { ...d.contact, wardId: point.ward_id } }));
    ` },
    { k: 'p', t: 'React so sánh giá trị cũ và mới bằng **tham chiếu**: cùng một đối tượng (dù bên trong đã sửa) là “không đổi”. Vì vậy luôn tạo đối tượng **mới**: `{ ...d, content }` chép mọi trường của `d` rồi ghi đè `content`. Đối tượng lồng nhau thì chép từng tầng bạn sửa: `contact: { ...d.contact, wardId }`. Mảng cũng vậy: thêm phần tử bằng `[...ds, moi]`, bỏ bằng `ds.filter(…)`, không dùng `push` hay `splice` lên mảng đang là state ([[41]] đã viết `themMa` theo đúng lối này).' },

    { k: 'h', t: 'Dạng hàm: khi giá trị mới dựa trên giá trị cũ' },
    { k: 'ma', ngon: 'jsx', t: ma`
      function themHaiLan() {
        setDem(dem + 1);   // dem đang là 0 trong tấm ảnh này: hẹn đặt 1
        setDem(dem + 1);   // dem VẪN là 0: lại hẹn đặt 1. Kết quả: 1, không phải 2
      }

      function themHaiLanDung() {
        setDem((d) => d + 1);   // React đưa giá trị mới nhất vào d
        setDem((d) => d + 1);   // kết quả: 2
      }
    ` },
    { k: 'p', t: 'Đọc chú thích thật trong `SendFeedbackPage.tsx`: vòng hướng dẫn lần đầu từng **chèn dữ liệu mẫu đè lên chữ bà con đang gõ dở**, “công sức mất sạch mà không hiểu vì sao”. Bản sửa dùng `setDraft((hienTai) => …)`: nhìn đúng bản nháp **mới nhất**, nếu đã có chữ thì giữ nguyên, chỉ cất lại để trả về sau. Chú thích còn ghi một cái bẫy thứ hai: hàm chạy một lần lúc đầu thì biến state đọc bên trong nó “mãi là giá trị lúc đầu”. Đó chính là chuyện tấm ảnh chụp ở trên, gặp trong mã thật.' },
    { k: 'luat', t: 'Bà con đang gõ dở thì tuyệt đối không đè. Người gửi tố giác có thể chỉ có một lần can đảm để viết; mất chữ một lần là có thể không viết lại nữa.' },

    { k: 'h', t: 'Khởi tạo lười và điều không khôi phục' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/SendFeedbackPage.tsx (rút gọn)
      const [draft, setDraft] = useState<FeedbackDraft>(() => {
        const saved = readDraft();                  // đọc localStorage MỘT lần, lúc đầu
        return {
          content: saved?.content ?? '',
          urgency: (saved?.urgency as FeedbackDraft['urgency']) ?? 'normal',
          analysis: null,
          category: (saved?.category as FeedbackDraft['category']) ?? null,
          contact: EMPTY_CONTACT,                   // thông tin liên hệ: luôn bắt đầu trống
          images: [],
        };
      });
    ` },
    { k: 'ds', t: [
      'Truyền một **hàm** vào `useState` thì React chỉ gọi nó ở lần vẽ đầu. Truyền thẳng `useState(docNhap())` thì `docNhap` chạy ở **mọi** lần vẽ (kết quả bị bỏ đi), phí công đọc kho.',
      '`contact: EMPTY_CONTACT`: bản nháp khôi phục có nội dung, nhóm, mức khẩn, nhưng **không** có họ tên, số điện thoại. Khớp với [[41]]: nháp trên máy không bao giờ chứa danh tính, nên cũng không có gì để khôi phục.',
      'Kiểu `FeedbackDraft[\'urgency\']` là “kiểu của trường `urgency` trong `FeedbackDraft`”. Viết vậy thì đổi kiểu ở một chỗ, mọi chỗ theo.'
    ] },

    { k: 'h', t: 'Nâng state lên cha' },
    { k: 'p', t: 'Năm bước gửi ý kiến là năm thành phần khác nhau (`ContentInput`, `AIAnalysis`, `CategorySelect`, `ContactInfo`, `Confirmation`). Bước 5 cần thấy nội dung bước 1 và nhóm bước 3. Nếu mỗi bước tự giữ state riêng, chúng không thấy nhau. Cách của React: đưa state lên **cha chung gần nhất** (`SendFeedbackPage`), cha giữ một `draft` duy nhất, rồi đưa xuống từng bước một cặp `value` + `onChange`. Một nguồn sự thật duy nhất: không bao giờ có chuyện bước 5 hiện một nội dung khác bước 1.' },
    { k: 'meo', t: 'Trong React DevTools (tab Components), bấm vào `SendFeedbackPage`: phần **hooks** liệt kê từng `State` theo thứ tự khai báo. Gõ vào ô nội dung và nhìn giá trị đổi theo từng phím.' },
    { k: 'du-an', t: 'Đếm state của trang gửi ý kiến lúc bạn đọc: `grep -c "useState" src/pages/SendFeedbackPage.tsx`. Con số lớn là dấu hiệu một trang làm nhiều việc; [[53]] học cách tách bớt sang hook riêng.' }
  ],
  lam: [
    { k: 'thu', id: '49t', loai: 'react',
      de: 'Ô nội dung bước 1. `App` giữ state `noiDung`. Vẽ `<textarea id="nd">` gắn với state (`value` + `onChange`), `<p id="dem">` hiện `N/5000 ký tự` (N là độ dài chuỗi hiện tại), `<p id="canh">Cần ít nhất 10 ký tự</p>` **chỉ khi** đã gõ gì đó (bỏ khoảng trắng hai đầu còn > 0) mà ngắn hơn 10, và `<button id="tiep">Tiếp tục</button>` bị `disabled` khi phần đã bỏ khoảng trắng ngắn hơn 10.',
      mau: ma`
        function App() {
          let noiDung = '';
          return (
            <div>
              <textarea id="nd" onChange={(e) => { noiDung = e.target.value; }} />
              <p id="dem">{noiDung.length}/5000 ký tự</p>
              <button id="tiep">Tiếp tục</button>
            </div>
          );
        }
      `,
      giai: ma`
        const TOI_THIEU = 10;
        const TOI_DA = 5000;

        function App() {
          const [noiDung, setNoiDung] = useState('');
          const dai = noiDung.trim().length;
          const quaNgan = dai > 0 && dai < TOI_THIEU;
          return (
            <div>
              <textarea id="nd" value={noiDung} maxLength={TOI_DA} onChange={(e) => setNoiDung(e.target.value)} />
              <p id="dem">{noiDung.length}/{TOI_DA} ký tự</p>
              {quaNgan && <p id="canh">Cần ít nhất {TOI_THIEU} ký tự</p>}
              <button id="tiep" disabled={dai < TOI_THIEU}>Tiếp tục</button>
            </div>
          );
        }
      `,
      giai_thich: 'Biến `let` thường bị tạo lại bằng `\'\'` ở mỗi lần vẽ, và gán nó không làm React vẽ lại: bản mẫu gõ mãi vẫn “0/5000”. `useState` giữ chữ giữa các lần vẽ; `setNoiDung` hẹn vẽ lại. `quaNgan` và `disabled` **tính ra** từ state chứ không phải state riêng: một nguồn sự thật, không bao giờ lệch nhau. Cảnh báo chỉ hiện khi đã gõ gì đó: ô trống mà đã báo lỗi đỏ thì người lớn tuổi tưởng mình làm sai. `maxLength` chặn gõ quá dài ở trình duyệt, còn máy chủ vẫn kiểm lại độ dài (luật 2, [[62]]).',
      goi_y: ['`const [noiDung, setNoiDung] = useState(\'\');` và `<textarea value={noiDung} onChange={(e) => setNoiDung(e.target.value)} />`.', 'Tính `const dai = noiDung.trim().length;` rồi `{dai > 0 && dai < 10 && <p id="canh">…</p>}`.', '`<button id="tiep" disabled={dai < 10}>`'],
      kiem: [
        { chu: '#dem', co_chu: '0/5000 ký tự' },
        { khong_co: '#canh', bao: 'Ô trống thì chưa báo gì.' },
        { thuoc_tinh: '#tiep', ten_tt: 'disabled' },
        { nhap: '#nd', gia_tri: 'Có trộm' },
        { chu: '#dem', co_chu: '7/5000 ký tự' },
        { chu: '#canh', co_chu: 'Cần ít nhất 10 ký tự' },
        { thuoc_tinh: '#tiep', ten_tt: 'disabled' },
        { nhap: '#nd', gia_tri: '          ' },
        { khong_co: '#canh', bao: 'Chỉ có khoảng trắng: coi như chưa gõ.' },
        { nhap: '#nd', gia_tri: 'Đèn đường hẻm 12 hỏng nhiều ngày' },
        { khong_co: '#canh' },
        { khong_co: '#tiep[disabled]', bao: 'Đủ dài thì nút mở.' },
        { chu: '#dem', co_chu: '32/5000 ký tự' }
      ] },
    { k: 'thu', id: '49t2', loai: 'react',
      de: 'Nâng state lên cha. Viết `ChonNhom({ giaTri, onChon })` vẽ bốn nút, mỗi nút có `data-nhom` là mã nhóm (`to_giac`, `khieu_nai`, `phan_anh`, `de_xuat`) và chữ là nhãn (Tố giác, Khiếu nại, Phản ánh, Đề xuất); nút đang chọn có lớp `dang-chon` và `aria-pressed="true"`, nút khác `aria-pressed="false"`; bấm thì gọi `onChon(ma)`. Viết `TomTat({ nhom })` vẽ `<p id="tom-tat">` chữ `Nhóm đã chọn: <nhãn>` hoặc `Chưa chọn nhóm`. `App` giữ state nhóm, vẽ cả hai. Bản mẫu để `ChonNhom` tự giữ state nên `TomTat` không bao giờ biết.',
      mau: ma`
        const NHOM = [['to_giac', 'Tố giác'], ['khieu_nai', 'Khiếu nại'], ['phan_anh', 'Phản ánh'], ['de_xuat', 'Đề xuất']];

        function ChonNhom() {
          const [giaTri, setGiaTri] = useState(null);      // state nằm sai chỗ
          return (
            <div>
              {NHOM.map(([ma, nhan]) => (
                <button key={ma} data-nhom={ma} className={giaTri === ma ? 'dang-chon' : ''} onClick={() => setGiaTri(ma)}>{nhan}</button>
              ))}
            </div>
          );
        }

        function TomTat({ nhom }) {
          return <p id="tom-tat">{nhom ? 'Nhóm đã chọn: ' + nhom : 'Chưa chọn nhóm'}</p>;
        }

        function App() {
          return (
            <div>
              <ChonNhom />
              <TomTat nhom={null} />
            </div>
          );
        }
      `,
      giai: ma`
        type Nhom = 'to_giac' | 'khieu_nai' | 'phan_anh' | 'de_xuat';
        const NHOM: [Nhom, string][] = [['to_giac', 'Tố giác'], ['khieu_nai', 'Khiếu nại'], ['phan_anh', 'Phản ánh'], ['de_xuat', 'Đề xuất']];
        const NHAN: Record<Nhom, string> = { to_giac: 'Tố giác', khieu_nai: 'Khiếu nại', phan_anh: 'Phản ánh', de_xuat: 'Đề xuất' };

        function ChonNhom({ giaTri, onChon }: { giaTri: Nhom | null; onChon: (n: Nhom) => void }) {
          return (
            <div>
              {NHOM.map(([ma, nhan]) => (
                <button key={ma} type="button" data-nhom={ma}
                        className={giaTri === ma ? 'dang-chon' : ''}
                        aria-pressed={giaTri === ma ? 'true' : 'false'}
                        onClick={() => onChon(ma)}>
                  {nhan}
                </button>
              ))}
            </div>
          );
        }

        function TomTat({ nhom }: { nhom: Nhom | null }) {
          return <p id="tom-tat">{nhom ? 'Nhóm đã chọn: ' + NHAN[nhom] : 'Chưa chọn nhóm'}</p>;
        }

        function App() {
          const [nhom, setNhom] = useState<Nhom | null>(null);
          return (
            <div>
              <ChonNhom giaTri={nhom} onChon={setNhom} />
              <TomTat nhom={nhom} />
            </div>
          );
        }
      `,
      giai_thich: 'State đặt ở `App`, cha chung gần nhất của hai thành phần cần nó. `ChonNhom` không nhớ gì: nhận `giaTri` để tô nút, gọi `onChon` để báo lên. `TomTat` cũng chỉ đọc. Truyền thẳng `setNhom` làm `onChon` được, vì kiểu của nó khớp. `aria-pressed` cho trình đọc màn hình biết nút nào đang “được nhấn” trong một nhóm nút chọn ([[18]]). Đây đúng là cách `SendFeedbackPage` đưa `value`/`onChange` xuống `CategorySelect`.',
      goi_y: ['`App`: `const [nhom, setNhom] = useState<Nhom | null>(null);` rồi `<ChonNhom giaTri={nhom} onChon={setNhom} />` và `<TomTat nhom={nhom} />`.', 'Trong `ChonNhom`, bỏ `useState`; dùng `giaTri` từ props và gọi `onChon(ma)` khi bấm.', '`aria-pressed={giaTri === ma ? \'true\' : \'false\'}`'],
      kiem: [
        { chu: '#tom-tat', co_chu: 'Chưa chọn nhóm' },
        { co: 'button[data-nhom]:nth-child(4)', bao: 'Cần bốn nút.' },
        { thuoc_tinh: 'button[data-nhom="to_giac"]', ten_tt: 'aria-pressed', la: 'false' },
        { bam: 'button[data-nhom="phan_anh"]' },
        { chu: '#tom-tat', co_chu: 'Nhóm đã chọn: Phản ánh', bao: 'TomTat phải thấy nhóm vừa chọn: state phải nằm ở App.' },
        { co: 'button[data-nhom="phan_anh"].dang-chon' },
        { thuoc_tinh: 'button[data-nhom="phan_anh"]', ten_tt: 'aria-pressed', la: 'true' },
        { bam: 'button[data-nhom="to_giac"]' },
        { chu: '#tom-tat', co_chu: 'Nhóm đã chọn: Tố giác' },
        { khong_co: 'button[data-nhom="phan_anh"].dang-chon', bao: 'Chỉ một nút được chọn.' },
        { thuoc_tinh: 'button[data-nhom="phan_anh"]', ten_tt: 'aria-pressed', la: 'false' }
      ] },
    { k: 'may', tieu: 'Xem state thật của trang gửi ý kiến', buoc: [
      'Trong kho dự án: `npm install` (lần đầu) rồi `npm run dev`. Không cần máy chủ: giao diện tự chạy chế độ ngoại tuyến (localStorage).',
      'Mở `http://localhost:3000`, vào trang gửi ý kiến. Mở React DevTools → Components → tìm `SendFeedbackPage`. Gõ vài chữ vào ô nội dung và nhìn state `draft` đổi.',
      'Bấm vào `ContentInput` trong cây: phần **props** có `value` và `onChange`. Đối chiếu với bài: con không giữ nội dung, cha giữ.',
      'Gõ một câu, tải lại trang (F5): nội dung còn (bản nháp). Mở tab Application → Local Storage, tìm khoá nháp ([[41]]): có số điện thoại hay họ tên nào trong đó không?',
      'Đọc đoạn chú thích có chữ “TUYỆT ĐỐI KHÔNG ĐÈ” trong `src/pages/SendFeedbackPage.tsx`. Viết lại bằng lời của bạn: lỗi gì đã xảy ra, vì sao dạng hàm `setDraft((hienTai) => …)` sửa được.'
    ] }
  ],
  kiem: [
    { id: '49a', hoi: '`CategorySelect` nhận `value` qua props. Muốn đổi nhóm đang chọn, nó làm gì?', chon: ['Gán `value = cat.id`', 'Gọi `onChange(cat.id)` để báo cha; cha đổi state rồi đưa `value` mới xuống', 'Tự gọi `useState` với `value`', 'Sửa thẳng `props.value`'], dung: 1, giai: 'Props chỉ đọc. Dữ liệu chảy xuống, sự kiện chảy lên qua hàm gọi lại.' },
    { id: '49b', hoi: '`let dem = 0;` trong thân thành phần, bấm nút thì `dem++`. Màn hình hiện gì sau ba lần bấm?', chon: ['3', '1', 'Lỗi', '0: biến thường không làm React vẽ lại, và mỗi lần vẽ nó lại bằng 0'], dung: 3, giai: 'Muốn nhớ và vẽ lại thì dùng useState.' },
    { id: '49c', hoi: '`draft.content = \'mới\'; setDraft(draft);` vì sao không vẽ lại?', chon: ['Cùng một đối tượng (cùng tham chiếu): React coi như không đổi', 'Vì `content` là chỉ đọc', 'Vì setDraft chỉ nhận chuỗi', 'Có vẽ lại, chỉ chậm hơn'], dung: 0, giai: 'Luôn tạo đối tượng mới: `setDraft((d) => ({ ...d, content: \'mới\' }))`.' },
    { id: '49d', hoi: '`dem` đang là 5. Trong một lần bấm, gọi `setDem(dem + 1)` hai lần. Kết quả?', chon: ['7', 'Lỗi vì gọi hai lần', '6: cả hai lần đều đọc dem = 5 của cùng một lần vẽ', '5'], dung: 2, giai: 'Dùng dạng hàm `setDem((d) => d + 1)` hai lần thì được 7.' },
    { id: '49e', hoi: 'Vì sao bản nháp khôi phục của dự án luôn để `contact: EMPTY_CONTACT`?', chon: ['Vì contact quá lớn', 'Vì TypeScript bắt buộc', 'Vì máy chủ xoá contact', 'Vì nháp trên máy không bao giờ chứa danh tính, nên không có gì để khôi phục; người dùng sau trên máy dùng chung không thấy tên, số'], dung: 3, giai: 'Cất ít nhất, ngắn nhất, không bao giờ cất danh tính ([[41]]).' },
    { id: '49f', hoi: 'Bước 5 (xác nhận) cần thấy nội dung bước 1 và nhóm bước 3. Dự án làm thế nào?', chon: ['Mỗi bước tự lưu localStorage rồi bước 5 đọc lại', 'Bước 5 gọi máy chủ hỏi', 'Nâng state lên cha chung (`SendFeedbackPage`): một `draft` duy nhất, đưa xuống từng bước', 'Dùng biến toàn cục'], dung: 2, giai: 'Một nguồn sự thật duy nhất; các bước chỉ nhận value và onChange.' },
    { id: '49g', hoi: '`useState(() => readDraft())` khác `useState(readDraft())` ở đâu?', chon: ['Không khác', 'Dạng hàm chỉ chạy `readDraft` ở lần vẽ đầu; dạng kia chạy ở mọi lần vẽ rồi bỏ kết quả', 'Dạng hàm chạy chậm hơn', 'Dạng hàm không đọc được localStorage'], dung: 1, giai: 'Gọi là khởi tạo lười (lazy initial state).' },
    { id: '49h', hoi: 'Có thể gọi `useState` bên trong một câu `if` không?', chon: ['Không: hook phải gọi ở đầu thân thành phần, cùng thứ tự ở mọi lần vẽ', 'Có, thoải mái', 'Có, nếu điều kiện luôn đúng', 'Chỉ trong TypeScript'], dung: 0, giai: 'React nhận ra từng state theo thứ tự gọi. Đổi thứ tự là lẫn state này với state kia.' }
  ],
  them: [
    { k: 'thu', id: '49u', loai: 'react', cao: true,
      de: 'Bản nháp có ảnh và thông tin liên hệ lồng nhau: `{ anh: string[], lienHe: { ten: string, anDanh: boolean } }`, khởi đầu `{ anh: [], lienHe: { ten: \'Nguyễn Văn A\', anDanh: false } }`. (1) Nút `#them-hai` mô phỏng bà con bấm nhanh hai lần: trong **một** lần bấm, gọi hàm `themAnh()` hai lần; mỗi lần thêm một chuỗi `anh-<số thứ tự>` (bắt đầu từ 1) vào cuối mảng, nhưng không quá **3** ảnh. Danh sách ảnh vẽ trong `<ul id="anh">`, mỗi ảnh một `<li>`. (2) Nút `#an-danh` bật tắt `lienHe.anDanh`; `<p id="lien-he">` hiện `Ẩn danh` hoặc tên. Bản mẫu sửa thẳng và đọc state cũ: sửa lại.',
      mau: ma`
        function App() {
          const [nhap, setNhap] = useState({ anh: [], lienHe: { ten: 'Nguyễn Văn A', anDanh: false } });

          function themAnh() {
            if (nhap.anh.length >= 3) return;
            setNhap({ ...nhap, anh: [...nhap.anh, 'anh-' + (nhap.anh.length + 1)] });   // đọc nhap cũ
          }

          function doiAnDanh() {
            nhap.lienHe.anDanh = !nhap.lienHe.anDanh;   // sửa thẳng
            setNhap(nhap);                              // cùng đối tượng: không vẽ lại
          }

          return (
            <div>
              <button id="them-hai" onClick={() => { themAnh(); themAnh(); }}>Thêm</button>
              <ul id="anh">{nhap.anh.map((a) => <li key={a}>{a}</li>)}</ul>
              <button id="an-danh" onClick={doiAnDanh}>Ẩn danh</button>
              <p id="lien-he">{nhap.lienHe.anDanh ? 'Ẩn danh' : nhap.lienHe.ten}</p>
            </div>
          );
        }
      `,
      giai: ma`
        interface Nhap {
          anh: string[];
          lienHe: { ten: string; anDanh: boolean };
        }
        const TOI_DA_ANH = 3;

        function App() {
          const [nhap, setNhap] = useState<Nhap>({ anh: [], lienHe: { ten: 'Nguyễn Văn A', anDanh: false } });

          function themAnh() {
            setNhap((cu) => {
              if (cu.anh.length >= TOI_DA_ANH) return cu;                 // trả nguyên: không vẽ lại
              return { ...cu, anh: [...cu.anh, 'anh-' + (cu.anh.length + 1)] };
            });
          }

          function doiAnDanh() {
            setNhap((cu) => ({ ...cu, lienHe: { ...cu.lienHe, anDanh: !cu.lienHe.anDanh } }));
          }

          return (
            <div>
              <button id="them-hai" onClick={() => { themAnh(); themAnh(); }}>Thêm</button>
              <ul id="anh">{nhap.anh.map((a) => <li key={a}>{a}</li>)}</ul>
              <button id="an-danh" onClick={doiAnDanh}>Ẩn danh</button>
              <p id="lien-he">{nhap.lienHe.anDanh ? 'Ẩn danh' : nhap.lienHe.ten}</p>
            </div>
          );
        }
      `,
      giai_thich: 'Lỗi thứ nhất: hai lần `themAnh()` trong cùng một lần bấm đều đọc `nhap` của cùng một tấm ảnh chụp (0 ảnh), nên cả hai cùng đặt `[\'anh-1\']`: mất một ảnh. Dạng hàm `setNhap((cu) => …)` nhận bản **mới nhất** sau lần trước. Kiểm trần 3 ảnh cũng phải nằm **trong** hàm cập nhật, vì chỉ ở đó mới biết số ảnh thật. Lỗi thứ hai: sửa thẳng `nhap.lienHe.anDanh` rồi đưa lại cùng đối tượng thì React không vẽ lại; phải chép cả hai tầng `{ ...cu, lienHe: { ...cu.lienHe, anDanh } }`. Đây là hai lỗi đã thật sự xảy ra trong dự án, ghi trong chú thích `SendFeedbackPage.tsx`.',
      goi_y: ['`setNhap((cu) => cu.anh.length >= 3 ? cu : { ...cu, anh: [...cu.anh, \'anh-\' + (cu.anh.length + 1)] })`', 'Đổi ẩn danh: `setNhap((cu) => ({ ...cu, lienHe: { ...cu.lienHe, anDanh: !cu.lienHe.anDanh } }))`', 'Trả về nguyên `cu` khi không đổi gì: React thấy cùng đối tượng thì bỏ qua lần vẽ.'],
      kiem: [
        { khong_co: '#anh li' },
        { bam: '#them-hai' },
        { co: '#anh li:nth-child(2)', bao: 'Một lần bấm gọi themAnh hai lần: phải có 2 ảnh.' },
        { khong_co: '#anh li:nth-child(3)' },
        { chu: '#anh li:nth-child(2)', co_chu: 'anh-2' },
        { bam: '#them-hai' },
        { co: '#anh li:nth-child(3)' },
        { khong_co: '#anh li:nth-child(4)', bao: 'Không quá 3 ảnh.' },
        { chu: '#lien-he', co_chu: 'Nguyễn Văn A' },
        { bam: '#an-danh' },
        { chu: '#lien-he', co_chu: 'Ẩn danh', bao: 'Bấm ẩn danh phải vẽ lại ngay.' },
        { bam: '#an-danh' },
        { chu: '#lien-he', co_chu: 'Nguyễn Văn A' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Passing Props to a Component', url: 'https://react.dev/learn/passing-props-to-a-component', loai: 'doc' },
      { ten: 'react.dev: State: A Component\'s Memory', url: 'https://react.dev/learn/state-a-components-memory', loai: 'doc' },
      { ten: 'react.dev: Queueing a Series of State Updates (dạng hàm)', url: 'https://react.dev/learn/queueing-a-series-of-state-updates', loai: 'doc' },
      { ten: 'react.dev: Updating Objects in State', url: 'https://react.dev/learn/updating-objects-in-state', loai: 'doc' },
      { ten: 'react.dev: Sharing State Between Components (nâng state lên cha)', url: 'https://react.dev/learn/sharing-state-between-components', loai: 'doc' }
    ] }
  ]
};
