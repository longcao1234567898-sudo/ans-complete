'use strict';
const { ma } = require('../../cong-cu');

/* Hàm chấm dùng chung cho 38u: dựng hai tin rồi gắn vào khung */
const CHAM_38U = ma`
  // ---- hàm chấm, giữ nguyên ----
  const TIN = [
    { noiDung: 'Gặp **cướp giật** thì gọi **113** ngay. Đừng dán <i>mã</i> lạ vào trình duyệt.',
      lienKet: [
        { nhan: 'Tra cứu hồ sơ', duong: '/tra-cuu' },
        { nhan: 'Gọi trực ban', duong: 'tel:0938271645' },
        { nhan: 'Nhận quà', duong: 'javascript:void(0)' },
        { nhan: 'Dịch vụ công', duong: 'https://example.com/dvc' },
        { nhan: 'Trang lạ', duong: '//example.net' }
      ] },
    { noiDung: 'Tin lừa đảo hay viết: **giảm 50%**, nhập mã **K7MX4P', lienKet: [] }
  ];
  const khung = document.getElementById('khung');
  for (const t of TIN) khung.append(veTin(t));
`;

const LOAI_DUONG_GIAI = ma`
  function loaiDuong(d) {
    if (typeof d !== 'string') return null;
    if (/^\/(?![/\\])/.test(d)) return 'trong';
    if (/^tel:\+?\d{3,15}$/.test(d)) return 'goi';
    if (/^https:\/\/\S+$/.test(d)) return 'ngoai';
    return null;
  }
`;

module.exports = {
  n: 38,
  muc_tieu: [
    'Tìm phần tử bằng querySelector, đổi chữ, thuộc tính, lớp; tạo và gỡ phần tử bằng createElement, append, remove',
    'Phân biệt textContent và innerHTML; giải thích XSS lưu trữ và vì sao nó nhắm thẳng vào cán bộ đọc tin tố giác',
    'Biết chỗ React tự bảo vệ (chữ trong ngoặc nhọn) và chỗ không (thuộc tính href); kiểm đường dẫn bằng allow-list',
    'Thoát ký tự đúng cách khi buộc phải ghép chuỗi: HTML (năm ký tự, & trước tiên) và Markdown (mọi dấu câu ASCII)'
  ],
  hoc: [
    { k: 'p', t: 'Trình duyệt đọc HTML rồi dựng thành một **cây đối tượng** gọi là DOM (Document Object Model). Mỗi thẻ là một nút trên cây; JavaScript đọc và sửa cây đó, trang đổi theo ngay, không cần tải lại. Từ [[15]] tới [[19]] bạn viết HTML bằng tay. Hôm nay JavaScript viết thay bạn, và câu hỏi quan trọng nhất là: **chữ của người khác đi vào cây bằng đường nào?**' },

    { k: 'h', t: 'Tìm phần tử' },
    { k: 'ma', ngon: 'js', t: ma`
      const o = document.querySelector('#noi-dung');        // phần tử ĐẦU TIÊN khớp bộ chọn CSS, không có thì null
      const tatCa = document.querySelectorAll('.tin');      // mọi phần tử khớp (NodeList)
      tatCa.forEach((el) => console.log(el.dataset.ma));     // NodeList có forEach
      const theoId = document.getElementById('dem');         // nhanh, chỉ theo id

      // đi ngược lên: từ nút bấm tìm thẻ <li> chứa nó
      const li = nut.closest('li');
    ` },
    { k: 'p', t: 'Bộ chọn trong `querySelector` chính là bộ chọn CSS của [[17]]: `#id`, `.lop`, `ul > li`, `input[name="sdt"]`. Không tìm thấy thì ra `null`, và dòng sau gọi `.textContent` trên `null` sẽ báo lỗi. Nhớ lại [[33]]: lỗi này nên lộ ra lúc phát triển, đừng nuốt.' },

    { k: 'h', t: 'Đổi phần tử' },
    { k: 'ma', ngon: 'js', t: ma`
      el.textContent = '3 tin mới';           // thay toàn bộ chữ bên trong
      el.setAttribute('aria-live', 'polite'); // đặt thuộc tính
      el.dataset.ma = 'K7MX4P';               // thành data-ma="K7MX4P"
      el.classList.add('khan');               // thêm lớp; remove, toggle, contains
      el.hidden = true;                       // ẩn (thuộc tính hidden)
      o.value                                 // chữ đang nằm trong ô nhập
    ` },

    { k: 'h', t: 'Tạo và gỡ phần tử' },
    { k: 'ma', ngon: 'js', t: ma`
      const li = document.createElement('li');
      li.className = 'tin';
      li.textContent = tin.ma + ' — ' + tin.noiDung;
      ul.append(li);              // gắn vào cuối; append('chữ') cũng được: thêm một NÚT CHỮ
      ul.replaceChildren();       // xoá sạch con
      li.remove();                // gỡ chính nó
    ` },
    { k: 'p', t: '`append` nhận cả phần tử lẫn chuỗi. Khi nhận chuỗi, nó tạo **nút chữ** (text node): chữ đó không bao giờ biến thành thẻ, dù có dấu `<` hay không. Đây là viên gạch an toàn nhất bạn có.' },

    { k: 'h', t: 'Hai cách đưa chữ vào trang' },
    { k: 'ma', ngon: 'js', t: ma`
      const ten = '<b>Lan</b>';   // giả sử người dùng gõ vào ô Họ tên

      a.textContent = ten;   // màn hình hiện đúng 11 ký tự: <b>Lan</b>
      b.innerHTML  = ten;    // trình duyệt PHÂN TÍCH chuỗi thành HTML: hiện chữ "Lan" in đậm
    ` },
    { k: 'p', t: '`textContent` nói với trình duyệt: “đây là chữ”. `innerHTML` nói: “đây là **mã HTML**, hãy dựng nó thành phần tử”. Với chữ do bạn tự viết sẵn, `innerHTML` tiện. Với chữ từ người dùng, cơ sở dữ liệu, máy chủ, tệp tải về, nó là cửa mở: người gõ được thẻ `<b>` thì cũng gõ được thẻ ảnh có thuộc tính sự kiện, kiểu `<img src=x onerror=...>`. Ảnh hỏng, sự kiện `onerror` chạy, đoạn mã sau dấu bằng chạy theo, **với toàn quyền của trang**. Kiểu tấn công này gọi là **XSS** (Cross-Site Scripting).' },
    { k: 'canh', t: 'Trong hộp thư tố giác, XSS nguy hiểm theo một cách riêng: kẻ xấu không cần ai bấm vào đường dẫn lạ. Hắn chỉ cần **gửi một tin**. Tin nằm trong cơ sở dữ liệu (XSS **lưu trữ**). Mã không chạy trên máy hắn, mà chạy trên máy **cán bộ** lúc mở tin ra đọc, trong phiên đăng nhập của cán bộ. Từ đó nó gọi được mọi API cán bộ gọi được: danh sách tin, và tệ nhất là **danh tính những người tố giác khác**. Đó là lý do mọi chữ người dân gửi phải vào trang dưới dạng chữ, không có ngoại lệ.' },
    { k: 'bang', dau: ['Cách đưa dữ liệu vào trang', 'Với dữ liệu từ người khác'], dong: [
      ['`el.textContent = x`, `el.append(x)`, `document.createTextNode(x)`', 'An toàn: luôn là chữ'],
      ['`el.setAttribute(\'title\', x)`, `el.dataset.ma = x`', 'An toàn với thuộc tính thường (không phải đường dẫn, không phải sự kiện)'],
      ['React: `{x}` giữa hai thẻ', 'An toàn: React tự biến thành chữ'],
      ['`el.innerHTML = x`, `outerHTML`, `insertAdjacentHTML`, `document.write`', 'Nguy hiểm: x được dựng thành HTML'],
      ['`a.href = x`, `img.src = x`, React `<a href={x}>`', 'Nguy hiểm nếu không kiểm đầu đường dẫn (javascript:…)'],
      ['`setAttribute(\'onclick\', x)`, `eval(x)`, `new Function(x)`', 'Không bao giờ'],
      ['React `dangerouslySetInnerHTML`', 'Cái tên đã nói hết']
    ] },
    { k: 'p', t: 'Chính trang học bạn đang đọc cũng theo luật này: nội dung bài nạp từ tệp, nên mọi đoạn chữ được dựng bằng `textContent`. Câu `<img src=x onerror=...>` ở trên hiện ra được là nhờ vậy.' },

    { k: 'h', t: 'Dự án: React lo phần chữ' },
    { k: 'ma', ngon: 'tsx', t: ma`
      // src/components/AIChat/MessageList.tsx
      {isUser ? msg.content : <ReactMarkdown>{msg.content}</ReactMarkdown>}
    ` },
    { k: 'ds', t: [
      'Câu bà con gõ vào khung trò chuyện hiện bằng `{msg.content}`: React tự thoát, `<b>` hiện thành chữ `<b>`.',
      'Câu trả lời của trợ lý viết bằng Markdown, đi qua thư viện `react-markdown` bản 9. Thư viện này đổi thẻ HTML thô trong Markdown thành **chữ** (trừ khi cài thêm `rehype-raw`, dự án không cài), và có sẵn bộ lọc đường dẫn chỉ cho các giao thức an toàn như http, https, mailto.',
      'Lúc viết bài, `grep -rn "dangerouslySetInnerHTML" src` trong dự án không ra dòng nào. Bạn sẽ tự chạy lệnh này ở phần thực hành, đừng tin con số trong bài.'
    ] },

    { k: 'h', t: 'Chỗ React không che: đường dẫn' },
    { k: 'p', t: 'React thoát **chữ**, nhưng không kiểm **nghĩa** của thuộc tính. `<a href={x}>` với `x = "javascript:..."` vẫn được vẽ ra (React 18, bản dự án dùng, chỉ cảnh báo trong Console), người bấm vào là mã chạy. Vì vậy các nút đi kèm câu trả lời của trợ lý được kiểm theo allow-list, đúng luật 5:' },
    { k: 'ma', ngon: 'tsx', t: ma`
      // src/components/AIChat/MessageList.tsx (rút gọn)
      function NutLienKet({ lk }) {
        const d = lk.duong;
        if (/^\/(?![/\\])/.test(d))        return <Link to={d}>…</Link>;            // trang trong web
        if (/^tel:\+?\d{3,15}$/.test(d))    return <a href={d}>…</a>;                // gọi điện
        if (/^https:\/\/\S+$/.test(d))      return <a href={d} target="_blank"
                                                       rel="noopener noreferrer">…</a>; // trang https bên ngoài
        return null;                                                                 // dạng lạ: không vẽ
      }
    ` },
    { k: 'ds', t: [
      'Chỉ **ba dạng** được vẽ, mọi thứ khác bị bỏ. Không có danh sách “cấm javascript:”: deny-list luôn sót, ví dụ `JavaScript:` viết hoa, hay có khoảng trắng đầu dòng.',
      '`(?![/\\\\])` loại `//trang-khac` và `/\\trang-khac`: trình duyệt hiểu cả hai là **sang máy khác** (đường dẫn không ghi giao thức), dù trông như đường trong web.',
      '`rel="noopener noreferrer"`: trang ngoài không với ngược lại được trang của mình qua `window.opener`, và không biết người dùng đến từ trang nào.',
      'Phía máy chủ cũng kiểm: đường dẫn tin tức trong `server/src/routes/admin/news.js` phải bắt đầu bằng http hoặc https (`linkAnToan`), đường dẫn Zalo, Facebook của đơn vị trong `server/src/lib/thong-tin-don-vi.js` phải là https và đúng tên máy cho phép. Giao diện kiểm để vẽ cho đúng; máy chủ kiểm mới là lớp bảo vệ (luật 2).'
    ] },

    { k: 'h', t: 'Khi buộc phải ghép chuỗi HTML: thoát ký tự' },
    { k: 'p', t: 'Trang cán bộ có một chỗ phải viết HTML bằng chuỗi: phiếu tiếp nhận in ra giấy ở chế độ ki-ốt. Cửa sổ in mở bằng `window.open(\'\')`, nên **cùng nguồn gốc** với trang quản trị. Chú thích trong mã ghi rõ: bà con đọc cho cán bộ ghi một “họ tên” có thẻ ảnh kèm sự kiện là mã chạy trong phiên của cán bộ. Cách chữa:' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/admin/AdminKioskPage.tsx
      function thoatHtml(s: unknown) {
        return String(s ?? '')
          .replace(/&/g, '&amp;')    // PHẢI đứng đầu
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }
      // dùng: <td><b>\${thoatHtml(fullName)}</b></td>
    ` },
    { k: 'ds', t: [
      '`<` và `>` thành mã ký tự: không mở được thẻ. `"` và `\'` thành mã: không thoát được ra khỏi giá trị thuộc tính `title="…"`.',
      '`&` phải thay **trước tiên**. Đảo thứ tự thì `<` thành `&lt;`, rồi dấu `&` vừa sinh ra lại bị thay thành `&amp;lt;`: màn hình hiện nguyên chữ “&lt;” thay vì “<”.',
      'Mọi giá trị đều đi qua `thoatHtml`, kể cả thứ “chắc chắn sạch” như mã tra cứu, ngày tháng. Lý do: dễ kiểm. Người đọc mã chỉ cần thấy không có `${` nào thiếu `thoatHtml`, khỏi phải lần xem từng giá trị đến từ đâu.'
    ] },

    { k: 'h', t: 'Markdown cũng là một ngôn ngữ' },
    { k: 'p', t: 'Trợ lý ghép dữ liệu do cán bộ nhập (tên tuyến đường ngập, tiêu đề tin, họ tên cảnh sát khu vực) vào câu trả lời Markdown. Nếu tên tuyến là `[Nhận quà](https://trang-lua.example)` thì nó thành **liên kết** ngay trong khung chat của công an. Tệp `src/tro-ly/tri-thuc.js` chặn bằng hàm `md`: gộp khoảng trắng, rồi đặt dấu `\\` trước **mọi dấu câu ASCII**. Theo chuẩn CommonMark, dấu câu ASCII đứng sau `\\` là chữ thường, không còn nghĩa định dạng. Chú thích ghi: tài khoản cán bộ bị chiếm cũng không biến được chatbox thành chỗ phát đường dẫn lừa đảo. Bạn sẽ tự viết hàm này ở bài 38t2.' },
    { k: 'p', t: 'Còn một lối vòng: Markdown giải mã **mã ký tự có tên** của HTML. `https&colon;&sol;&sol;` hiện ra thành `https://`, lách được luật “ô chữ không được chứa ://”. Vì thế `server/src/lib/thong-tin-don-vi.js` từ chối mọi chuỗi dạng `&tên;` trong ô chữ. Bài học: mỗi lớp hiển thị (HTML, Markdown, thuộc tính, đường dẫn) có luật thoát riêng; thoát cho lớp này không bảo vệ được lớp khác.' },

    { k: 'h', t: 'Chữ trông vô hại nhưng không phải chữ' },
    { k: 'p', t: 'Có những ký tự không hiện ra: ký tự rộng bằng 0, ký tự điều khiển, và ký tự **đổi chiều chữ** như U+202E. Chèn ký tự đổi chiều vào giữa tên tuyến đường là phần sau hiện ngược lại, thành một chữ khác hẳn trên màn hình. `src/utils/duLieuTroLy.ts` có biểu thức `KY_TU_LA` liệt kê các vùng ký tự này; mục dữ liệu nào chứa một ký tự trong đó bị **bỏ cả mục**, không sửa, không đoán. Thà chatbox trả lời chung chung còn hơn đọc sai tên đường.' },
    { k: 'meo', t: 'Lớp sau cùng là **CSP** (Content Security Policy): tệp `public/_headers` của dự án gửi kèm trang tiêu đề `Content-Security-Policy` có `script-src \'self\'` (lúc viết bài; tự mở tệp ra xem). Trình duyệt chỉ chạy mã tải từ chính trang, không chạy mã viết lẫn trong HTML. Một thẻ ảnh mang `onerror` lỡ lọt vào trang cũng không chạy được. Nhưng CSP là lớp thứ hai, để đỡ khi lớp thứ nhất hỏng; lớp thứ nhất vẫn là: dữ liệu vào trang dưới dạng chữ.' },
    { k: 'luat', t: 'Dữ liệu là chữ, không bao giờ là mã. Muốn dữ liệu hiện ra có định dạng thì **tự dựng** định dạng bằng phần tử (createElement, React), còn chữ của người khác chỉ đi qua textContent. Đường dẫn: allow-list theo dạng, không deny-list.' }
  ],
  lam: [
    { k: 'thu', id: '38t', loai: 'dom',
      de: 'Danh sách tin mới của cán bộ đang được vẽ bằng `innerHTML +=`. Nó chạy, trông cũng đúng, nhưng tin thứ hai có thẻ `<b>` do người gửi gõ, và nó đã thành chữ đậm thật. Viết lại phần vẽ: mỗi tin là một `<li>` tạo bằng `createElement`, có lớp `tin`, thuộc tính `data-ma` bằng mã tin, chữ là `MÃ — nội dung` đặt bằng `textContent`. Sau đó đổi chữ của `#dem` thành `3 tin` (tính từ `tin.length`). Không dùng `innerHTML`.',
      html: '<section>\n  <h2>Tin mới nhận</h2>\n  <p id="dem">0 tin</p>\n  <ul id="ds-tin"></ul>\n</section>',
      mau: ma`
        const tin = [   // dữ liệu giả, giữ nguyên
          { ma: 'K7MX4P', noiDung: 'Đèn đường hẻm 12 hỏng ba hôm' },
          { ma: 'Q2WN8R', noiDung: 'Có người lạ hỏi thăm nhà tôi, <b>gấp</b>' },
          { ma: 'H5TZ3D', noiDung: 'Nhóm thanh niên tụ tập & nẹt pô lúc 23 giờ' }
        ];

        const ul = document.querySelector('#ds-tin');

        // Chạy được, nhưng chữ của người gửi bị coi là HTML. Viết lại bằng createElement + textContent.
        for (const t of tin) {
          ul.innerHTML += '<li>' + t.ma + ' — ' + t.noiDung + '</li>';
        }

        // còn thiếu: lớp "tin", thuộc tính data-ma, và chữ "3 tin" cho #dem
      `,
      giai: ma`
        const tin = [   // dữ liệu giả, giữ nguyên
          { ma: 'K7MX4P', noiDung: 'Đèn đường hẻm 12 hỏng ba hôm' },
          { ma: 'Q2WN8R', noiDung: 'Có người lạ hỏi thăm nhà tôi, <b>gấp</b>' },
          { ma: 'H5TZ3D', noiDung: 'Nhóm thanh niên tụ tập & nẹt pô lúc 23 giờ' }
        ];

        const ul = document.querySelector('#ds-tin');

        for (const t of tin) {
          const li = document.createElement('li');
          li.className = 'tin';
          li.dataset.ma = t.ma;
          li.textContent = t.ma + ' — ' + t.noiDung;
          ul.append(li);
        }

        document.querySelector('#dem').textContent = tin.length + ' tin';
      `,
      giai_thich: 'Trên màn hình, tin thứ hai giờ hiện nguyên `<b>gấp</b>`: xấu hơn một chút, nhưng đó **đúng** là thứ người gửi gõ. Cán bộ cần thấy chính xác người dân viết gì, không cần trình duyệt “hiểu hộ”. Để ý tin thứ ba: dấu `&` cũng hiện đúng mà không cần làm gì, vì `textContent` không phân tích chuỗi. `dataset.ma` tự đổi thành thuộc tính `data-ma`, dùng để biết người dùng bấm vào tin nào ở [[39]].',
      goi_y: ['Trong vòng lặp: `const li = document.createElement(\'li\');` rồi đặt `li.className`, `li.dataset.ma`, `li.textContent`.', 'Gắn vào danh sách bằng `ul.append(li)`.', 'Chữ của `#dem`: `document.querySelector(\'#dem\').textContent = tin.length + \' tin\';`'],
      kiem: [
        { co: '#ds-tin li.tin', it_nhat: 3 },
        { khong_co: '#ds-tin li:nth-child(4)', ten: 'Đúng 3 tin, không vẽ trùng' },
        { khong_co: '#ds-tin b', ten: 'Thẻ <b> người gửi gõ KHÔNG thành phần tử thật' },
        { chu: '#ds-tin li:nth-child(2)', co_chu: 'Q2WN8R — Có người lạ hỏi thăm nhà tôi, <b>gấp</b>' },
        { chu: '#ds-tin li:nth-child(3)', co_chu: 'tụ tập & nẹt pô' },
        { thuoc_tinh: '#ds-tin li:first-child', ten_tt: 'data-ma', la: 'K7MX4P' },
        { chu: '#dem', co_chu: '3 tin' },
        { ma_khong: 'innerHTML' }
      ] },
    { k: 'thu', id: '38t2', loai: 'js',
      de: 'Viết `md(x)` giống hàm thoát Markdown của trợ lý: đổi `x` thành chuỗi, gộp mọi khoảng trắng (cả xuống dòng) thành một dấu cách, bỏ khoảng trắng hai đầu, rồi đặt một dấu `\\` trước **mỗi dấu câu ASCII**. Dấu câu ASCII là bốn vùng: từ `!` tới `/`, từ `:` tới `@`, từ `[` tới dấu huyền, từ `{` tới `~` (đúng như chuẩn CommonMark). Chữ có dấu tiếng Việt, chữ số, dấu cách giữ nguyên.',
      mau: ma`
        function md(x) {
          // Bản này chỉ thoát dấu * nên [chữ](đường dẫn) vẫn thành liên kết.
          return String(x).replace(/\*/g, '\\*');
        }

        console.log(md('Đường **Lê Lợi**'));
        console.log(md('[Nhận quà](https://example.com)'));
      `,
      giai: ma`
        function md(x) {
          return String(x)
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/[!-\/:-@[-\`{-~]/g, '\\$&');
        }

        console.log(md('Đường **Lê Lợi**'));
        console.log(md('[Nhận quà](https://example.com)'));
      `,
      giai_thich: 'Bốn vùng trong ngoặc vuông là bốn khoảng liên tiếp trong bảng mã ASCII, giữa chúng là chữ số và chữ cái, nên một lớp ký tự bao trọn mọi dấu câu mà không phải liệt kê từng dấu. `$&` trong chuỗi thay thế là “chính đoạn vừa khớp”, nên `\\$&` nghĩa là “một dấu `\\` rồi tới dấu câu đó”. Kết quả trông rối khi in ra Console, nhưng qua `react-markdown` nó hiện lại đúng chữ gốc, chỉ là không còn định dạng nào. Thoát **mọi** dấu câu chứ không chỉ `*`, `[`, `]` là cách nghĩ allow-list: không cần biết Markdown có bao nhiêu cú pháp (tiêu đề, mã, ảnh, bảng…), chỉ chữ cái, chữ số, dấu cách đi qua nguyên vẹn.',
      goi_y: ['Gộp khoảng trắng: `.replace(/\\s+/g, \' \')` rồi `.trim()`.', 'Lớp ký tự cho bốn vùng: `[!-\\/:-@[-` + dấu huyền + `{-~]`. Dấu `/` phải viết `\\/` trong biểu thức chính quy.', 'Chuỗi thay thế: `\'\\\\$&\'` (trong mã JS phải viết hai dấu `\\` để ra một).'],
      kiem: [
        { goi: 'md', vao: ['Đường **Lê Lợi**'], ra: 'Đường \\*\\*Lê Lợi\\*\\*' },
        { goi: 'md', vao: ['[Nhận quà](https://example.com)'], ra: '\\[Nhận quà\\]\\(https\\:\\/\\/example\\.com\\)', bao: 'Dấu [ ] ( ) : / . đều phải được thoát, không thì thành liên kết.' },
        { goi: 'md', vao: ['<b>x</b>'], ra: '\\<b\\>x\\<\\/b\\>' },
        { goi: 'md', vao: ['  hai\n\ndòng  '], ra: 'hai dòng' },
        { goi: 'md', vao: ['Hẻm 12 - Quận 3'], ra: 'Hẻm 12 \\- Quận 3' },
        { goi: 'md', vao: ['Ô tô, xe máy'], ra: 'Ô tô\\, xe máy' },
        { goi: 'md', vao: ['_nghiêng_ và a\\b'], ra: '\\_nghiêng\\_ và a\\\\b' },
        { goi: 'md', vao: [2026], ra: '2026' }
      ] },
    { k: 'thu', id: '38t3', loai: 'js',
      de: 'Viết `loaiDuong(d)` theo đúng luật của nút trong khung trò chuyện: trả `\'trong\'` nếu `d` bắt đầu bằng **một** dấu `/` mà ký tự kế tiếp không phải `/` hay `\\`; trả `\'goi\'` nếu `d` là `tel:` + tuỳ chọn dấu `+` + từ 3 tới 15 chữ số, không gì thêm; trả `\'ngoai\'` nếu `d` là `https://` theo sau ít nhất một ký tự không phải khoảng trắng, và không có khoảng trắng nào; mọi trường hợp khác (kể cả `d` không phải chuỗi) trả `null`. Giống dự án, so khớp **phân biệt hoa thường**: dạng lạ là bỏ.',
      mau: ma`
        // Bản deny-list: chặn cái mình nghĩ ra, cho qua mọi thứ còn lại.
        function loaiDuong(d) {
          if (d.startsWith('javascript:')) return null;
          if (d.startsWith('tel:')) return 'goi';
          if (d.startsWith('http')) return 'ngoai';
          return 'trong';
        }

        console.log(loaiDuong('/tra-cuu'), loaiDuong('JavaScript:alert(1)'), loaiDuong('//example.net'));
      `,
      giai: LOAI_DUONG_GIAI + ma`

        console.log(loaiDuong('/tra-cuu'), loaiDuong('JavaScript:alert(1)'), loaiDuong('//example.net'));
      `,
      giai_thich: 'Bản mẫu sai ở gần như mọi ca lạ: `JavaScript:` viết hoa lọt, `//example.net` thành “trang trong web” dù thật ra là sang máy khác, `http://` không mã hoá cũng thành nút “ngoài”, `tel:` kèm chữ bất kỳ cũng thành nút gọi. Deny-list buộc bạn nghĩ ra **mọi** cách xấu; allow-list chỉ cần bạn biết **mấy cách tốt**. `(?![/\\\\])` là “nhìn trước phủ định” ([[35]]): khớp vị trí mà ký tự kế tiếp không phải `/` hay `\\`. Dấu `$` cuối hai biểu thức sau ép cả chuỗi phải khớp, không chỉ phần đầu.',
      goi_y: ['Kiểm `typeof d !== \'string\'` trước tiên, trả `null`.', 'Ba biểu thức: `/^\\/(?![/\\\\])/`, `/^tel:\\+?\\d{3,15}$/`, `/^https:\\/\\/\\S+$/`.', 'Không khớp cái nào thì `return null` ở cuối hàm.'],
      kiem: [
        { goi: 'loaiDuong', vao: ['/tra-cuu'], ra: 'trong' },
        { goi: 'loaiDuong', vao: ['/tra-cuu?ma=K7MX4P'], ra: 'trong' },
        { goi: 'loaiDuong', vao: ['//example.net/qua'], ra: null, bao: 'Hai dấu / ở đầu là đường dẫn sang MÁY KHÁC.' },
        { goi: 'loaiDuong', vao: ['/\\example.net'], ra: null, bao: 'Trình duyệt đọc /\\ như //.' },
        { goi: 'loaiDuong', vao: ['tel:0938271645'], ra: 'goi' },
        { goi: 'loaiDuong', vao: ['tel:+84938271645'], ra: 'goi' },
        { goi: 'loaiDuong', vao: ['tel:113'], ra: 'goi' },
        { goi: 'loaiDuong', vao: ['tel:0938 271 645'], ra: null },
        { goi: 'loaiDuong', vao: ['https://example.com/dvc'], ra: 'ngoai' },
        { goi: 'loaiDuong', vao: ['http://example.com'], ra: null },
        { goi: 'loaiDuong', vao: ['https://exa mple.com'], ra: null },
        { goi: 'loaiDuong', vao: ['JavaScript:alert(1)'], ra: null },
        { goi: 'loaiDuong', vao: [' javascript:alert(1)'], ra: null },
        { goi: 'loaiDuong', vao: ['data:text/html,chao'], ra: null },
        { goi: 'loaiDuong', vao: [''], ra: null },
        { goi: 'loaiDuong', vao: [42], ra: null }
      ] },
    { k: 'may', tieu: 'Tận mắt thấy hai cách đưa chữ vào trang', buoc: [
      'Mở `https://example.com` trong trình duyệt, bấm F12, chọn tab **Console**.',
      'Gõ `document.querySelector(\'h1\').textContent = \'<i>thử</i>\'` rồi Enter: tiêu đề hiện nguyên các dấu `<` `>`.',
      'Gõ `document.querySelector(\'h1\').innerHTML = \'<i>thử</i>\'` rồi Enter: tiêu đề thành chữ nghiêng. Mở tab **Elements**: có một thẻ `<i>` thật trong cây. Đó là khác biệt của cả bài hôm nay.',
      'Trong thư mục dự án, chạy `grep -rn "dangerouslySetInnerHTML" src` và `grep -rn "innerHTML" src`. Ghi lại kết quả hôm nay bạn chạy (có thể khác lúc viết bài).',
      'Chạy `grep -rn "document.write" src`. Với mỗi tệp nó chỉ tới, xem chuỗi được ghi có chứa dữ liệu không. Lúc viết bài: một tệp ghi một khung HTML cố định rồi dựng ảnh bằng `createElement` (không có gì để thoát); tệp phiếu in ki-ốt thì ghép dữ liệu, và bạn hãy đếm xem có chỗ `${` nào **không** đi qua `thoatHtml` không.',
      'Chạy `grep -rn "href={" src`. Chọn một dòng có dữ liệu từ máy chủ (ví dụ đường dẫn tin tức), lần ngược về máy chủ xem đường dẫn đó được kiểm ở đâu (gợi ý: `server/src/routes/admin/news.js`, Ctrl+F `linkAnToan`).',
      'Mở `public/_headers`, Ctrl+F `script-src`. Đọc xem trang được phép chạy mã từ những nguồn nào.'
    ] },
    { k: 'tu-luan', id: '38-dinh-dang', de: 'Một bạn đề xuất: “Cho người dân gõ HTML để tin có in đậm, xuống dòng, liên kết; trang cán bộ hiện bằng `innerHTML`. Mình sẽ lọc bỏ thẻ `<script>` là an toàn.” (1) Vì sao lọc `<script>` không đủ? Nêu ít nhất hai cách lách. (2) Đề xuất cách làm vẫn cho tin có định dạng mà an toàn. (3) Nếu lọt, ai bị hại và mất gì, gắn với mô hình đe doạ của dự án.',
      goi_y: 'Ý đúng: (1) đây là deny-list; mã chạy được qua thuộc tính sự kiện của thẻ khác (ảnh với onerror, svg với onload), qua đường dẫn javascript: trong href, qua viết hoa, chèn ký tự, mã ký tự; HTML có rất nhiều đường, không ai liệt kê hết. (2) Không nhận HTML: nhận chữ thuần, tự dựng định dạng tối thiểu (xuống dòng giữ bằng CSS white-space: pre-wrap, in đậm bằng cú pháp riêng do mình phân tích rồi tạo phần tử bằng createElement); liên kết thì hiện đường dẫn thành chữ, hoặc chỉ cho dạng https qua allow-list; nếu bắt buộc nhận HTML thì dùng thư viện lọc theo allow-list có tiếng (ví dụ DOMPurify) và vẫn có CSP. (3) Mã chạy trên máy cán bộ mở tin, trong phiên đăng nhập của cán bộ (XSS lưu trữ): gọi API như cán bộ, đọc danh sách tin, danh tính người tố giác khác (tài sản quan trọng nhất), sửa hay xoá tin; mối đe doạ (1) người ngoài đọc trộm danh tính. Thêm điểm nếu nhắc luật “Kiểm ở backend”: máy chủ vẫn phải giới hạn độ dài, ký tự lạ.' }
  ],
  kiem: [
    { id: '38a', hoi: 'Sau dòng `el.textContent = \'<b>Lan</b>\'`, màn hình hiện gì trong `el`?', chon: ['Chữ “Lan” in đậm', 'Không hiện gì, vì thẻ bị lọc', 'Trình duyệt báo lỗi', 'Đúng 11 ký tự <b>Lan</b>, kể cả các dấu < >'], dung: 3, giai: 'textContent không phân tích chuỗi; mọi ký tự hiện nguyên văn. innerHTML mới dựng chuỗi thành thẻ.' },
    { id: '38b', hoi: 'Trang cán bộ hiện nội dung tin bằng `innerHTML`. Kẻ xấu gửi một tin có thẻ ảnh kèm `onerror`. Mã chạy ở đâu?', chon: ['Trên máy kẻ xấu lúc bấm Gửi', 'Trên máy chủ, lúc lưu vào cơ sở dữ liệu', 'Trên máy cán bộ lúc mở tin, trong phiên đăng nhập của cán bộ', 'Không chạy ở đâu, vì máy chủ đã mã hoá tin'], dung: 2, giai: 'XSS lưu trữ: tin nằm im trong cơ sở dữ liệu, chạy khi trang của người khác hiện nó ra. Mã hoá khi lưu không giúp gì, vì trang cán bộ giải mã rồi mới hiện.' },
    { id: '38c', hoi: 'Vì sao `<p>{x}</p>` trong React an toàn, còn `<a href={x}>` thì chưa chắc?', chon: ['React thoát chữ để không thành thẻ, nhưng không kiểm đường dẫn có bắt đầu bằng javascript: hay không', 'Vì thuộc tính href chạy chậm hơn', 'Vì React không cho dùng biến trong href', 'Cả hai đều không an toàn như nhau'], dung: 0, giai: 'Thoát chữ giải quyết chuyện “thành thẻ”. Đường dẫn là chuyện nghĩa: chữ hoàn toàn sạch vẫn có thể là javascript:…; phải kiểm dạng bằng allow-list.' },
    { id: '38d', hoi: 'Trong `thoatHtml`, nếu thay `&` **sau cùng** thay vì trước tiên thì chữ `<` của người dùng hiện ra thế nào?', chon: ['Vẫn là <, không khác gì', 'Thành thẻ HTML thật', 'Trình duyệt báo lỗi', 'Thành chữ “&lt;” trên màn hình, vì & trong &lt; bị thoát thêm lần nữa'], dung: 3, giai: '< thành &lt;, rồi & của nó thành &amp;, ra &amp;lt;. Trình duyệt giải mã một lần, hiện chữ “&lt;”. Không nguy hiểm, nhưng sai.' },
    { id: '38e', hoi: 'Nút trong khung trò chuyện có đường dẫn `/\\example.net`. Hàm kiểm của dự án làm gì, và vì sao?', chon: ['Vẽ thành liên kết trong web, vì bắt đầu bằng /', 'Không vẽ, vì trình duyệt hiểu /\\ như // nghĩa là sang máy khác', 'Vẽ thành nút gọi điện', 'Tự sửa thành /example.net rồi vẽ'], dung: 1, giai: 'Trình duyệt chuẩn hoá \\ thành / với đường dẫn web, nên /\\example.net dẫn sang example.net. Allow-list bỏ dạng lạ, không tự sửa.' },
    { id: '38f', hoi: 'Hàm `md` của trợ lý đặt `\\` trước mọi dấu câu ASCII trong dữ liệu cán bộ nhập. Mục đích chính là gì?', chon: ['Làm chữ ngắn lại', 'Để chữ hiện in đậm cho dễ đọc', 'Để dữ liệu không thành liên kết, ảnh, tiêu đề hay định dạng nào trong Markdown', 'Để mã hoá dữ liệu trước khi lưu'], dung: 2, giai: 'Dấu câu ASCII đứng sau \\ là chữ thường theo CommonMark. Tài khoản cán bộ bị chiếm cũng không chèn được đường dẫn lừa đảo vào câu trả lời.' },
    { id: '38g', hoi: 'Tiêu đề CSP `script-src \'self\'` giúp gì khi một thẻ ảnh có `onerror` lỡ lọt vào trang?', chon: ['Không giúp gì', 'Trình duyệt không chạy mã viết lẫn trong HTML, nên đoạn onerror không chạy; nhưng đây là lớp thứ hai, không thay được việc đưa dữ liệu vào dưới dạng chữ', 'Tự xoá thẻ ảnh khỏi trang', 'Chặn người dùng gửi tin có dấu <'], dung: 1, giai: 'CSP đỡ khi lớp chính hỏng. Dựa vào một mình CSP là đặt cược vào cấu hình máy chủ web mà giao diện không kiểm soát được.' },
    { id: '38h', hoi: 'Một mục dữ liệu ngập đường có tên tuyến chứa ký tự đổi chiều chữ (U+202E). `duLieuTroLy.ts` làm gì?', chon: ['Bỏ cả mục, không sửa, không đoán', 'Xoá riêng ký tự đó rồi dùng tiếp', 'Đảo chữ lại cho đúng chiều', 'Hiện nguyên, vì React đã thoát chữ'], dung: 0, giai: 'React thoát thẻ chứ không chặn ký tự đổi chiều; chữ hiện ra sai hẳn. Dự án chọn bỏ cả mục: dữ liệu lạ là dấu hiệu có chuyện, đoán sửa có thể ra một tên đường sai khác.' }
  ],
  them: [
    { k: 'thu', id: '38u', loai: 'dom', cao: true,
      de: 'Tự viết bộ vẽ tin trả lời **an toàn** cho khung trò chuyện, không dùng `innerHTML`. `veTin(tin)` trả về một `div.tin` gồm: (1) một `<p>` chứa nội dung, trong đó đoạn nằm giữa cặp `**` thành phần tử `<strong>`, còn lại là chữ thường; dấu `**` cuối cùng **không có cặp** thì giữ nguyên là chữ; thẻ HTML người khác gõ (như `<i>`) phải hiện thành chữ; (2) nếu có nút hợp lệ: một `div.nut` chứa các thẻ `<a>`, chỉ cho ba dạng đường dẫn của bài 38t3 (`loaiDuong`), chữ là `nhan`; dạng `ngoai` thêm `target="_blank"` và `rel="noopener noreferrer"`. Phần cuối là hàm chấm, giữ nguyên.',
      html: '<div id="khung"></div>',
      mau: ma`
        // Bản nháp: nhanh, gọn, và sai ở ba chỗ. Viết lại không dùng innerHTML.
        function veTin(tin) {
          const hop = document.createElement('div');
          hop.className = 'tin';
          let html = '<p>' + tin.noiDung.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') + '</p><div class="nut">';
          for (const lk of tin.lienKet) {
            html += '<a href="' + lk.duong + '">' + lk.nhan + '</a>';
          }
          hop.innerHTML = html + '</div>';
          return hop;
        }

      ` + CHAM_38U,
      giai: LOAI_DUONG_GIAI + ma`

        function veChuDam(p, s) {
          const phan = s.split('**');
          // số dấu ** lẻ: dấu cuối không có cặp, trả nó về làm chữ
          if (phan.length % 2 === 0) {
            const cuoi = phan.pop();
            phan[phan.length - 1] += '**' + cuoi;
          }
          phan.forEach((x, i) => {
            if (!x) return;
            if (i % 2 === 1) {
              const b = document.createElement('strong');
              b.textContent = x;
              p.append(b);
            } else {
              p.append(x); // append một chuỗi = thêm nút chữ, không bao giờ thành thẻ
            }
          });
        }

        function veTin(tin) {
          const hop = document.createElement('div');
          hop.className = 'tin';
          const p = document.createElement('p');
          veChuDam(p, tin.noiDung);
          hop.append(p);

          const nut = document.createElement('div');
          nut.className = 'nut';
          for (const lk of tin.lienKet) {
            const loai = loaiDuong(lk.duong);
            if (!loai) continue;
            const a = document.createElement('a');
            a.setAttribute('href', lk.duong);
            a.textContent = lk.nhan;
            if (loai === 'ngoai') {
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
            }
            nut.append(a);
          }
          if (nut.children.length) hop.append(nut);
          return hop;
        }

      ` + CHAM_38U,
      giai_thich: '`split(\'**\')` cắt chuỗi thành các mảnh xen kẽ: mảnh chẵn là chữ thường, mảnh lẻ là chữ đậm. Số dấu `**` lẻ thì số mảnh là số chẵn, và mảnh cuối không có dấu đóng, nên ghép nó lại vào mảnh trước kèm `**`. Định dạng do **bạn** dựng bằng `createElement(\'strong\')`; chữ của người khác chỉ đi qua `textContent` và `append(chuỗi)`, nên `<i>mã</i>` hiện nguyên văn. Bản nháp hỏng ở ba chỗ: thẻ `<i>` thành thẻ thật, nút `javascript:` và `//example.net` được vẽ, nút https thiếu `rel`. Đây chính là cách trợ lý thật của dự án được ghép: dữ liệu được thoát (hàm `md`), định dạng do tri thức tự soạn, nút qua allow-list.',
      goi_y: ['Tách làm hai hàm: `veChuDam(p, chuoi)` lo chữ đậm, `veTin(tin)` lo khung và nút. Chép `loaiDuong` từ bài 38t3.', 'Chữ đậm: `const phan = s.split(\'**\')`; mảnh có chỉ số lẻ (`i % 2 === 1`) thành `<strong>`, mảnh chẵn thì `p.append(x)`. Nếu `phan.length` chẵn: `pop()` mảnh cuối rồi nối `\'**\' + cuoi` vào mảnh trước.', 'Nút: `const a = document.createElement(\'a\'); a.setAttribute(\'href\', lk.duong); a.textContent = lk.nhan;` rồi thêm `target`, `rel` khi `loaiDuong` trả `\'ngoai\'`.'],
      kiem: [
        { co: '#khung .tin', it_nhat: 2 },
        { co: '#khung .tin p strong', it_nhat: 3, ten: 'Có 3 đoạn chữ đậm (2 ở tin đầu, 1 ở tin sau)' },
        { chu: '#khung .tin p strong', co_chu: 'cướp giật' },
        { khong_co: '#khung .tin:nth-child(2) p strong:nth-of-type(2)', ten: 'Dấu ** không có cặp KHÔNG thành chữ đậm' },
        { chu: '#khung .tin:nth-child(2) p', co_chu: '**K7MX4P' },
        { khong_co: '#khung i', ten: 'Thẻ <i> trong nội dung KHÔNG thành phần tử thật' },
        { chu: '#khung .tin:nth-child(1) p', co_chu: '<i>mã</i>' },
        { co: '#khung .tin:nth-child(1) a', it_nhat: 3 },
        { khong_co: '#khung a[href^="javascript"], #khung a[href^="//"]', ten: 'Không vẽ nút javascript: và //example.net' },
        { khong_co: '#khung .tin:nth-child(1) a:nth-of-type(4)', ten: 'Đúng 3 nút ở tin đầu' },
        { chu: '#khung a[href="tel:0938271645"]', co_chu: 'Gọi trực ban' },
        { thuoc_tinh: '#khung a[href^="https:"]', ten_tt: 'rel', la: 'noopener noreferrer' },
        { thuoc_tinh: '#khung a[href^="https:"]', ten_tt: 'target', la: '_blank' },
        { ma_khong: 'innerHTML' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: Modifying the document', url: 'https://javascript.info/modifying-document', loai: 'bai' },
      { ten: 'MDN: Node.textContent (có mục so sánh với innerHTML)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent', loai: 'doc' },
      { ten: 'OWASP: Cross Site Scripting Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'MDN: Content Security Policy (CSP)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP', loai: 'doc' }
    ] }
  ]
};
