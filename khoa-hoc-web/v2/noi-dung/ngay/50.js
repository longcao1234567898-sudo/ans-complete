'use strict';
const { ma } = require('../../cong-cu');

const DS_50T = ma`
  const BAN_DAU = [
    { code: 'K7MX4P', category: 'to_giac' },
    { code: 'Q2WN8R', category: 'phan_anh' },
    { code: 'H5TZ3D', category: null }
  ];
`;

module.exports = {
  n: 50,
  muc_tieu: [
    'Vẽ danh sách bằng `.map` với `key` ổn định (mã, id); biết vì sao không dùng chỉ số làm `key` khi danh sách thêm bớt',
    'Vẽ có điều kiện bằng `&&`, `? :` và `return` sớm; tránh cái bẫy `0 &&` in ra số 0',
    'Xử lý sự kiện: truyền **hàm** chứ không gọi hàm; `onChange`, `onSubmit` với `preventDefault`; nút trong biểu mẫu phải ghi `type`',
    'Đọc `StatusTimeline.tsx` và `TrackingForm.tsx`: hai thành phần thật của trang tra cứu'
  ],
  hoc: [
    { k: 'p', t: 'Trang tra cứu của dự án làm ba việc mà trang nào cũng làm: vẽ một **danh sách** (các mốc xử lý), vẽ **có điều kiện** (lý do từ chối chỉ hiện khi bị từ chối), và **nghe sự kiện** (người dân gõ mã, bấm Tra cứu). Hôm nay học cả ba trên mã thật.' },

    { k: 'h', t: 'Danh sách: .map và key' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/Tracking/StatusTimeline.tsx (rút gọn)
      <ol className="relative ml-3 space-y-6 border-l-2">
        {result.steps.map((step, idx) => (
          <li key={\`\${step.status}-\${idx}\`} className="relative">
            <p className={cn('text-sm font-semibold', step.done ? 'text-slate-800' : 'text-slate-400')}>
              {step.label}
            </p>
            {step.timestamp && <p className="text-xs">{formatDate(step.timestamp)}</p>}
            {step.note && <p className="text-xs">{step.note}</p>}
          </li>
        ))}
      </ol>
    ` },
    { k: 'ds', t: [
      '`.map` biến **mảng dữ liệu** thành **mảng JSX** ([[31]]). React vẽ được cả một mảng đặt trong `{ }`.',
      'Mỗi phần tử trong mảng cần một thuộc tính `key` **duy nhất trong danh sách đó**. Thiếu `key`, React in cảnh báo đỏ trong Console.',
      '`key` là **danh tính** của dòng: lần vẽ sau, React dùng nó để biết dòng nào vẫn là dòng cũ, dòng nào mới thêm, dòng nào đã bị xoá, rồi chỉ sửa đúng những chỗ đó.',
      'Ở đây dòng thời gian không bao giờ bị xoá giữa chừng hay đổi thứ tự, nên ghép `status` với chỉ số là đủ. Danh sách mã tra cứu lưu trên máy thì **có** xoá, nên `key` phải là chính mã đó.'
    ] },
    { k: 'canh', t: 'Dùng chỉ số mảng (`idx`) làm `key` cho danh sách có xoá: xoá dòng thứ nhất thì dòng thứ hai “thừa kế” `key={0}`, và React giữ lại **trạng thái** của dòng cũ cho nó (chữ trong ô nhập, ô đánh dấu đang tích). Với danh sách hồ sơ cán bộ đang chọn để xử lý hàng loạt, cán bộ có thể vô tình xử lý nhầm hồ sơ. Dùng mã, id từ dữ liệu.' },

    { k: 'h', t: 'Vẽ có điều kiện' },
    { k: 'ma', ngon: 'ts', t: ma`
      // Lý do từ chối: chỉ khi bị từ chối VÀ có lý do
      {result.status === 'rejected' && result.rejectionReason && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5">
          <p className="font-semibold">Lý do từ chối thụ lý</p>
          <p>{result.rejectionReason}</p>
        </div>
      )}

      // Chọn một trong hai: có xong thì dấu tích, chưa thì chấm tròn
      {step.done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2.5 w-2.5" />}
    ` },
    { k: 'bang', dau: ['Cách viết', 'Dùng khi', 'Ghi nhớ'], dong: [
      ['`{dk && <X />}`', 'Hiện hoặc không hiện', 'Nếu `dk` là `false`, `null`, `undefined`: React không vẽ gì'],
      ['`{dk ? <A /> : <B />}`', 'Chọn một trong hai', 'Lồng nhiều tầng `? :` thì khó đọc: tách ra biến hoặc hàm'],
      ['`if (!x) return null;` ở đầu thân', 'Cả thành phần không có gì để vẽ', '`return null` là “không vẽ gì”, hợp lệ'],
      ['`{so > 0 && <X />}`', 'Điều kiện là một **con số**', 'Đừng viết `{so && <X />}`: khi `so` là 0, React vẽ ra chữ “0”']
    ] },
    { k: 'p', t: 'Cái bẫy ở dòng cuối hay gặp: `{soAnh && <p>{soAnh} ảnh</p>}`. `0 && …` cho ra `0` (không phải `false`), và React vẽ số `0` như chữ. Trang tra cứu hiện một số 0 lạc lõng mà không ai hiểu vì sao. `false`, `null`, `undefined`, `true` thì React bỏ qua; **số 0 và chuỗi thì không**. Viết điều kiện thành boolean thật: `soAnh > 0 &&`.' },

    { k: 'h', t: 'Sự kiện: truyền hàm, đừng gọi hàm' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/components/Tracking/TrackingForm.tsx (rút gọn)
      export default function TrackingForm({ initialCode = '', onSubmit, onOpenScanner }: TrackingFormProps) {
        const [code, setCode] = useState(initialCode);

        const handleSubmit = (e: FormEvent) => {
          e.preventDefault();                                  // không để trình duyệt tải lại trang
          if (code.trim().length >= 6) onSubmit(code.trim().toUpperCase());
        };

        return (
          <form onSubmit={handleSubmit}>
            <Input value={code}
                   onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
                   maxLength={6} aria-label="Mã tra cứu" />
            <Button type="submit" disabled={code.trim().length < 6}>Tra cứu</Button>
            <Button type="button" onClick={onOpenScanner} aria-label="Quét mã QR">…</Button>
          </form>
        );
      }
    ` },
    { k: 'ds', t: [
      '`onSubmit={handleSubmit}` truyền **hàm** cho React giữ, để gọi khi có sự kiện. Viết `onSubmit={handleSubmit()}` là **gọi ngay** lúc vẽ và đưa kết quả (`undefined`) cho React: bấm không có gì xảy ra. Cần truyền tham số thì bọc trong hàm mũi tên: `onClick={() => xoa(m.code)}`.',
      'Nghe `onSubmit` của **biểu mẫu**, không nghe `onClick` của nút: người dân gõ mã rồi bấm **Enter** cũng tra được, và trình đọc màn hình hiểu đây là một biểu mẫu ([[17]]).',
      '`e.preventDefault()`: mặc định, gửi biểu mẫu là trình duyệt tải lại trang ([[39]]). Ứng dụng React tự lo việc gửi, nên phải chặn.',
      '`onChange` của React chạy **mỗi phím gõ** (khác sự kiện `change` gốc chỉ chạy khi rời ô). Ở đây ô nhập tự **viết hoa** và **cắt** còn 6 ký tự ngay khi gõ: người dân gõ `k7mx4p` vẫn đúng.',
      'Nút quét QR có `type="button"`. Trong một `<form>`, nút **không ghi** `type` mặc định là `submit`: bấm nút quét sẽ gửi luôn biểu mẫu. Lỗi nhỏ, hay gặp, rất khó hiểu với người dùng.',
      'Kiểu sự kiện: `FormEvent` cho gửi biểu mẫu, `ChangeEvent<HTMLInputElement>` cho ô nhập. Viết hàm xử lý thẳng trong JSX thì TypeScript tự suy, không cần ghi.'
    ] },
    { k: 'luat', t: 'Viết hoa, cắt 6 ký tự, khoá nút khi chưa đủ: tất cả là **trải nghiệm**. Máy chủ vẫn kiểm mã đúng dạng, và còn **giới hạn số lần tra** để không ai dò được mã của người khác ([[61]], [[78]]). “Kiểm ở backend, luôn luôn.”' },
    { k: 'meo', t: 'Mở Console khi chạy `npm run dev`: React in cảnh báo “Each child in a list should have a unique key prop” kèm tên thành phần. Đừng bỏ qua cảnh báo này; nó là dấu hiệu sớm của lỗi “sửa nhầm dòng”.' },
    { k: 'du-an', t: 'Tìm những chỗ dùng chỉ số làm key: `grep -rn "key={i}\\|key={idx}\\|key={index}" src`. Với mỗi chỗ, tự hỏi danh sách đó có bị xoá, chèn, sắp lại không. Chỉ đọc và ghi chú, không sửa (luật 9).' }
  ],
  lam: [
    { k: 'thu', id: '50t', loai: 'react',
      de: 'Danh sách mã tra cứu lưu trên máy. `App` giữ state khởi đầu bằng `BAN_DAU` (cho sẵn). Có mã thì vẽ `<ul id="ds">`, mỗi mục một `<li>` có chữ là mã và một nút `<button className="xoa" data-ma={mã}>Xoá</button>` (bấm thì bỏ mục đó). Danh sách rỗng thì **không** vẽ `ul`, mà vẽ `<p id="trong">Máy này chưa lưu mã nào.</p>`. Thêm nút `#xoa-het` (chỉ hiện khi còn mã) bỏ toàn bộ. Dùng mã làm `key`.',
      mau: DS_50T + ma`
        function App() {
          const [ds, setDs] = useState(BAN_DAU);
          return (
            <div>
              <ul id="ds">
                {ds.map((m, i) => (
                  <li key={i}>
                    {m.code} <button className="xoa" data-ma={m.code} onClick={() => { ds.splice(i, 1); setDs(ds); }}>Xoá</button>
                  </li>
                ))}
              </ul>
            </div>
          );
        }
      `,
      giai: DS_50T + ma`
        function App() {
          const [ds, setDs] = useState(BAN_DAU);

          function xoa(code: string) {
            setDs((cu) => cu.filter((m) => m.code !== code));
          }

          if (ds.length === 0) return <p id="trong">Máy này chưa lưu mã nào.</p>;

          return (
            <div>
              <ul id="ds">
                {ds.map((m) => (
                  <li key={m.code}>
                    {m.code} <button type="button" className="xoa" data-ma={m.code} onClick={() => xoa(m.code)}>Xoá</button>
                  </li>
                ))}
              </ul>
              <button type="button" id="xoa-het" onClick={() => setDs([])}>Xoá tất cả mã trên máy này</button>
            </div>
          );
        }
      `,
      giai_thich: '`splice` sửa thẳng mảng đang là state rồi đưa lại **cùng** mảng, nên React không vẽ lại ([[49]]). `filter` tạo mảng mới. `key={m.code}` giữ đúng danh tính từng dòng khi xoá giữa chừng. `return` sớm cho trường hợp rỗng làm phần chính gọn hơn. Câu chữ của dòng trống nói rõ “máy này”: trên máy dùng chung, người dân cần biết danh sách nằm ở **máy**, không phải ở tài khoản nào ([[41]]).',
      goi_y: ['Xoá: `setDs((cu) => cu.filter((m) => m.code !== code))`.', '`if (ds.length === 0) return <p id="trong">Máy này chưa lưu mã nào.</p>;` đặt trước `return` chính.', '`<li key={m.code}>` và `onClick={() => xoa(m.code)}` (bọc trong hàm mũi tên).'],
      kiem: [
        { co: '#ds li:nth-child(3)' }, { khong_co: '#ds li:nth-child(4)' },
        { khong_co: '#trong' },
        { bam: 'button.xoa[data-ma="Q2WN8R"]' },
        { khong_co: '#ds li:nth-child(3)', bao: 'Bấm Xoá phải bỏ đúng một mục.' },
        { khong_co: 'button[data-ma="Q2WN8R"]' },
        { chu: '#ds li:nth-child(2)', co_chu: 'H5TZ3D' },
        { bam: '#xoa-het' },
        { khong_co: '#ds', bao: 'Rỗng thì không vẽ ul.' },
        { chu: '#trong', co_chu: 'Máy này chưa lưu mã nào' },
        { khong_co: '#xoa-het' },
        { ma_co: 'key={m.code}', ten: 'dùng mã làm key' }
      ] },
    { k: 'thu', id: '50t2', loai: 'react',
      de: 'Biểu mẫu tra cứu như `TrackingForm`. Ô `<input id="ma">` gắn state: mỗi lần gõ, **viết hoa**, **bỏ mọi ký tự không phải A–Z hoặc 0–9** (khoảng trắng, gạch ngang…), rồi cắt còn 6. `<p id="dem">` hiện `N/6`. Nút gửi `<button id="tra" type="submit">` bị `disabled` khi chưa đủ 6 ký tự. Nút `<button id="qr" type="button">` bấm thì đặt `<p id="thong-bao">` thành `Đang mở máy quét` (và **không** được gửi biểu mẫu). Biểu mẫu `<form id="f">` xử lý `onSubmit`: chặn tải lại trang, rồi đặt `<p id="kq" data-ma={mã}>` với chữ `Đang tra cứu mã <mã>`. Trước khi gửi lần nào thì không có `#kq`.',
      mau: ma`
        function App() {
          const [code, setCode] = useState('');
          const [kq, setKq] = useState('');
          return (
            <form id="f">
              <input id="ma" value={code} onChange={(e) => setCode(e.target.value)} />
              <p id="dem">{code.length}/6</p>
              <button id="tra" onClick={() => setKq(code)}>Tra cứu</button>
              <button id="qr">Quét QR</button>
              {kq && <p id="kq" data-ma={kq}>Đang tra cứu mã {kq}</p>}
            </form>
          );
        }
      `,
      giai: ma`
        function App() {
          const [code, setCode] = useState('');
          const [kq, setKq] = useState('');
          const [thongBao, setThongBao] = useState('');

          function doiMa(e: React.ChangeEvent<HTMLInputElement>) {
            setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
          }

          function gui(e: React.FormEvent) {
            e.preventDefault();
            if (code.length === 6) setKq(code);
          }

          return (
            <form id="f" onSubmit={gui}>
              <input id="ma" value={code} onChange={doiMa} maxLength={6} aria-label="Mã tra cứu" />
              <p id="dem">{code.length}/6</p>
              <button id="tra" type="submit" disabled={code.length < 6}>Tra cứu</button>
              <button id="qr" type="button" onClick={() => setThongBao('Đang mở máy quét')}>Quét QR</button>
              {thongBao && <p id="thong-bao">{thongBao}</p>}
              {kq && <p id="kq" data-ma={kq}>Đang tra cứu mã {kq}</p>}
            </form>
          );
        }
      `,
      giai_thich: 'Làm sạch **trong** `onChange`: ô nhập không bao giờ chứa ký tự lạ, nên mọi chỗ khác chỉ cần đếm độ dài. Cắt **sau** khi bỏ ký tự lạ: `k7-mx 4p` có 8 ký tự gõ vào nhưng chỉ 6 ký tự thật. Nghe `onSubmit` của biểu mẫu chứ không `onClick` của nút, để Enter cũng tra được. Nút QR không ghi `type` thì mặc định là `submit`: bấm quét lại thành tra cứu.',
      goi_y: ['`setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, \'\').slice(0, 6))`', '`<form id="f" onSubmit={gui}>` với `function gui(e) { e.preventDefault(); if (code.length === 6) setKq(code); }`', 'Hai nút ghi rõ `type="submit"` và `type="button"`.'],
      kiem: [
        { khong_co: '#kq' },
        { nhap: '#ma', gia_tri: 'k7-mx 4p' },
        { chu: '#dem', co_chu: '6/6', bao: 'Bỏ ký tự lạ rồi mới đếm.' },
        { khong_co: '#tra[disabled]' },
        { bam: '#qr' },
        { chu: '#thong-bao', co_chu: 'Đang mở máy quét' },
        { khong_co: '#kq', bao: 'Bấm nút quét không được gửi biểu mẫu.' },
        { gui: '#f' },
        { thuoc_tinh: '#kq', ten_tt: 'data-ma', la: 'K7MX4P', bao: 'Mã phải viết hoa, đã bỏ gạch ngang và khoảng trắng.' },
        { chu: '#kq', co_chu: 'Đang tra cứu mã K7MX4P' },
        { nhap: '#ma', gia_tri: 'ab1' },
        { chu: '#dem', co_chu: '3/6' },
        { thuoc_tinh: '#tra', ten_tt: 'disabled' },
        { nhap: '#ma', gia_tri: 'q2wn8rxyz' },
        { chu: '#dem', co_chu: '6/6', bao: 'Cắt còn 6 ký tự.' },
        { ma_co: 'preventDefault', ten: 'chặn tải lại trang' }
      ] },
    { k: 'may', tieu: 'Bắt lỗi key và lỗi nút submit trên máy', buoc: [
      'Trong ứng dụng tập `~/thu-react` ([[48]]), vẽ một danh sách 3 ô `<input>` bằng `.map((x, i) => <li key={i}><input defaultValue={x} /></li>)` kèm nút xoá dòng đầu. Gõ chữ vào ô thứ hai, xoá dòng đầu: chữ bạn gõ nhảy sang dòng nào? Đổi `key` thành chính chuỗi `x` rồi thử lại.',
      'Bỏ hẳn `key`: mở Console, đọc cảnh báo của React.',
      'Thêm một `<form onSubmit={…}>` có hai nút, một nút không ghi `type`. Bấm nút đó và quan sát: biểu mẫu có bị gửi không?',
      'Trong kho dự án, mở `src/components/Tracking/TrackingForm.tsx` và `StatusTimeline.tsx`, đối chiếu với bài. Chạy `grep -rn "type=\\"button\\"" src/components/Tracking | wc -l` để thấy dự án ghi `type` cho nút ở bao nhiêu chỗ trong vùng tra cứu.'
    ] }
  ],
  kiem: [
    { id: '50a', hoi: 'Danh sách mã tra cứu có nút xoá từng mục. Nên dùng gì làm `key`?', chon: ['Chỉ số `i` của `.map`', '`Math.random()`', 'Chính mã tra cứu (duy nhất, ổn định)', 'Không cần key'], dung: 2, giai: 'Chỉ số đổi khi xoá giữa chừng; số ngẫu nhiên đổi mỗi lần vẽ. Key phải ổn định và duy nhất.' },
    { id: '50b', hoi: '`{soAnh && <p>{soAnh} ảnh</p>}` với `soAnh = 0` thì trang hiện gì?', chon: ['Không hiện gì', 'Chữ “0”', 'Chữ “0 ảnh”', 'Lỗi'], dung: 1, giai: '`0 && …` cho ra 0, và React vẽ số 0. Viết `soAnh > 0 &&`.' },
    { id: '50c', hoi: '`<button onClick={xoa(m.code)}>` sai ở đâu?', chon: ['Thiếu dấu chấm phẩy', 'Phải viết `onclick` thường', '`m.code` không phải chuỗi', 'Nó GỌI `xoa` ngay lúc vẽ thay vì truyền hàm; phải viết `onClick={() => xoa(m.code)}`'], dung: 3, giai: 'Truyền hàm cho React giữ; muốn kèm tham số thì bọc trong hàm mũi tên.' },
    { id: '50d', hoi: 'Vì sao `TrackingForm` nghe `onSubmit` của biểu mẫu thay vì `onClick` của nút Tra cứu?', chon: ['Bấm Enter trong ô nhập cũng gửi được, và trình đọc màn hình hiểu đây là biểu mẫu', 'Vì onClick không chạy trên điện thoại', 'Vì onSubmit nhanh hơn', 'Vì nút không có onClick'], dung: 0, giai: 'Và nhớ `e.preventDefault()` để trình duyệt không tải lại trang.' },
    { id: '50e', hoi: 'Trong một `<form>`, nút `<button>` không ghi `type` thì là loại gì?', chon: ['`button`', '`reset`', '`submit`: bấm sẽ gửi biểu mẫu', 'Không làm gì'], dung: 2, giai: 'Vì vậy nút quét QR của dự án ghi rõ `type="button"`.' },
    { id: '50f', hoi: '`onChange` của React chạy khi nào trên một ô `<input>`?', chon: ['Mỗi lần giá trị đổi, tức là mỗi phím gõ', 'Chỉ khi rời khỏi ô', 'Chỉ khi bấm Enter', 'Chỉ khi gửi biểu mẫu'], dung: 0, giai: 'Khác sự kiện `change` gốc của trình duyệt. Nhờ vậy viết hoa và cắt mã ngay khi gõ.' },
    { id: '50g', hoi: 'Ô mã tra cứu tự viết hoa, cắt 6 ký tự, nút khoá khi chưa đủ. Vậy máy chủ có cần kiểm mã nữa không?', chon: ['Không, giao diện đã kiểm', 'Chỉ cần kiểm độ dài', 'Chỉ khi người dùng ở nước ngoài', 'Có: kẻ dò gửi thẳng yêu cầu, không qua giao diện; máy chủ kiểm dạng mã và giới hạn số lần tra'], dung: 3, giai: '“Kiểm ở backend, luôn luôn.” Giới hạn lần tra chặn việc dò mã người khác.' },
    { id: '50h', hoi: 'Thành phần không có gì để vẽ (ví dụ chưa có kết quả tra cứu). Trả về gì?', chon: ['`undefined` bắt buộc', '`null`', 'Một `<div>` rỗng bắt buộc', 'Ném lỗi'], dung: 1, giai: '`return null` là hợp lệ: React không vẽ gì cho thành phần đó.' }
  ],
  them: [
    { k: 'thu', id: '50u', loai: 'react', cao: true,
      de: 'Vẽ kết quả tra cứu như `StatusTimeline`. Hằng `KQ` cho sẵn. Vẽ `<p id="ma">` chữ là mã; `<span id="anh">` chứa chữ `<số> ảnh đính kèm` **chỉ khi** số ảnh lớn hơn 0 (bằng 0 thì `span` phải **rỗng hoàn toàn**); `<div id="ly-do">` có lý do từ chối **chỉ khi** trạng thái là `rejected` **và** lý do khác rỗng; `<ol id="moc">` mỗi mốc một `<li key=…>`, mốc `done` có lớp `xong`, chữ là `label`, và **chỉ khi** `timestamp` khác rỗng thì có `<small className="gio">` chứa `timestamp`. Hàm `Ve({ kq })` vẽ một kết quả; `App` vẽ `<Ve kq={KQ} />`.',
      mau: ma`
        const KQ = { code: 'K7MX4P', status: 'rejected', rejectionReason: 'Nội dung trùng với tin đã tiếp nhận.', soAnh: 0,
          steps: [
            { status: 'received', label: 'Đã tiếp nhận', timestamp: '2026-03-02 08:15', done: true },
            { status: 'rejected', label: 'Từ chối', timestamp: '2026-03-03 10:00', done: true },
            { status: 'resolved', label: 'Đã giải quyết', timestamp: '', done: false }
          ] };

        function Ve({ kq }) {
          return (
            <div>
              <p id="ma">{kq.code}</p>
              <span id="anh">{kq.soAnh && kq.soAnh + ' ảnh đính kèm'}</span>
              <div id="ly-do">{kq.rejectionReason}</div>
              <ol id="moc">
                {kq.steps.map((s, i) => <li key={i} className={s.done ? 'xong' : ''}>{s.label}<small className="gio">{s.timestamp}</small></li>)}
              </ol>
            </div>
          );
        }

        function App() {
          return <Ve kq={KQ} />;
        }
      `,
      giai: ma`
        const KQ = { code: 'K7MX4P', status: 'rejected', rejectionReason: 'Nội dung trùng với tin đã tiếp nhận.', soAnh: 0,
          steps: [
            { status: 'received', label: 'Đã tiếp nhận', timestamp: '2026-03-02 08:15', done: true },
            { status: 'rejected', label: 'Từ chối', timestamp: '2026-03-03 10:00', done: true },
            { status: 'resolved', label: 'Đã giải quyết', timestamp: '', done: false }
          ] };

        interface Moc { status: string; label: string; timestamp: string; done: boolean; }
        interface KetQua { code: string; status: string; rejectionReason?: string; soAnh: number; steps: Moc[]; }

        function Ve({ kq }: { kq: KetQua }) {
          return (
            <div>
              <p id="ma">{kq.code}</p>
              <span id="anh">{kq.soAnh > 0 && kq.soAnh + ' ảnh đính kèm'}</span>
              {kq.status === 'rejected' && kq.rejectionReason && <div id="ly-do">{kq.rejectionReason}</div>}
              <ol id="moc">
                {kq.steps.map((s, i) => (
                  <li key={s.status + '-' + i} className={s.done ? 'xong' : undefined}>
                    {s.label}
                    {s.timestamp && <small className="gio">{s.timestamp}</small>}
                  </li>
                ))}
              </ol>
            </div>
          );
        }

        function App() {
          return <Ve kq={KQ} />;
        }
      `,
      giai_thich: 'Ba điều kiện, ba cách viết đúng. `kq.soAnh > 0 &&` là boolean thật, nên khi 0 ảnh thì `span` rỗng chứ không có chữ “0”. Lý do từ chối cần **hai** điều kiện cùng đúng, đúng như mã thật. Mốc chưa diễn ra có `timestamp` rỗng: chuỗi rỗng là giá trị “sai” và React không vẽ chuỗi rỗng, nên `{s.timestamp && …}` an toàn ở đây (khác với số 0). Bản mẫu luôn vẽ khung lý do và khung giờ, để lại những ô trống mà trình đọc màn hình vẫn đọc tới.',
      goi_y: ['`<span id="anh">{kq.soAnh > 0 && kq.soAnh + \' ảnh đính kèm\'}</span>`', '`{kq.status === \'rejected\' && kq.rejectionReason && <div id="ly-do">…</div>}`', 'Trong mỗi `<li>`: `{s.timestamp && <small className="gio">{s.timestamp}</small>}`'],
      kiem: [
        { chu: '#ma', co_chu: 'K7MX4P' },
        { co: '#anh:empty', bao: 'Không có ảnh thì span phải rỗng, không được có chữ “0”.' },
        { chu: '#ly-do', co_chu: 'Nội dung trùng' },
        { co: '#moc li:nth-child(3)' },
        { co: '#moc li:nth-child(2).xong' },
        { khong_co: '#moc li:nth-child(3).xong' },
        { chu: '#moc li:nth-child(1) .gio', co_chu: '2026-03-02 08:15' },
        { khong_co: '#moc li:nth-child(3) .gio', bao: 'Mốc chưa diễn ra thì không có khung giờ.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'react.dev: Rendering Lists (key)', url: 'https://react.dev/learn/rendering-lists', loai: 'doc' },
      { ten: 'react.dev: Conditional Rendering (bẫy số 0)', url: 'https://react.dev/learn/conditional-rendering', loai: 'doc' },
      { ten: 'react.dev: Responding to Events', url: 'https://react.dev/learn/responding-to-events', loai: 'doc' },
      { ten: 'react.dev: Preserving and Resetting State (vì sao key quan trọng)', url: 'https://react.dev/learn/preserving-and-resetting-state', loai: 'doc' },
      { ten: 'MDN: button, thuộc tính type', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button', loai: 'doc' }
    ] }
  ]
};
