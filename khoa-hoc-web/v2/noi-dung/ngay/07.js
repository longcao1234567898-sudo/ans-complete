'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 7,
  muc_tieu: [
    'Phân biệt ba lớp của một trang: HTML là nội dung, CSS là cách trình bày, JavaScript là hành vi',
    'Biết trình duyệt biến chữ HTML thành cây DOM rồi vẽ lên màn hình theo những bước nào',
    'Dùng được DevTools để nhìn vào bên trong một trang: Elements, Console, Network',
    'Hiểu vì sao mọi kiểm tra trên trình duyệt chỉ để tiện cho người dùng, không phải lớp bảo vệ'
  ],
  hoc: [
    { k: 'p', t: 'Ở [[5]], bạn thấy máy chủ trả về một lá thư trả lời. Khi bạn mở một trang web, lá thư trả lời đầu tiên chứa một tệp **HTML**, cũng chỉ là chữ thường. Hôm nay ta xem trình duyệt làm gì để biến đống chữ đó thành một trang có màu sắc, có nút bấm được, có ô nhập phản hồi ngay khi bạn gõ.' },
    { k: 'h', t: 'Ba lớp, ba vai' },
    { k: 'p', t: 'Hãy nghĩ tới một ngôi nhà. **HTML** là tường, cửa, các phòng: cái gì nằm ở đâu. **CSS** là sơn, rèm, cách bày đồ: trông thế nào. **JavaScript** là điện, nước, chuông cửa: cái gì xảy ra khi có người chạm vào. Bỏ sơn đi nhà vẫn ở được; bỏ tường đi thì không còn nhà.' },
    { k: 'bang', dau: ['Lớp', 'Vai', 'Ví dụ', 'Thiếu lớp này thì'],
      dong: [
        ['**HTML**', 'Nội dung và cấu trúc: đây là tiêu đề, đây là ô nhập, đây là nút', '`<button>Gửi</button>`', 'Không còn gì để xem'],
        ['**CSS**', 'Trình bày: màu, cỡ chữ, khoảng cách, bố cục trên điện thoại và máy tính', '`button { background: #b91c1c; }`', 'Vẫn đọc và dùng được, chỉ xấu và khó nhìn'],
        ['**JavaScript**', 'Hành vi: phản ứng khi bấm, kiểm dữ liệu, gửi yêu cầu mà không tải lại trang', '`nut.addEventListener(\'click\', …)`', 'Trang đứng yên, không phản hồi tức thì']
      ] },
    { k: 'p', t: 'Dưới đây là một trang hoàn chỉnh, đủ cả ba lớp. Đừng cố thuộc từng chữ: chỉ cần nhận ra ba vùng. Bạn sẽ học HTML từ [[15]], CSS từ [[22]] và JavaScript từ [[27]].' },
    { k: 'ma', ngon: 'html', ten: 'gui-phan-anh.html', t: ma`
      <!doctype html>
      <html lang="vi">
      <head>
        <meta charset="UTF-8">
        <title>Gửi phản ánh</title>
        <style>
          body { font-family: system-ui, sans-serif; max-width: 480px; margin: 24px auto; }
          .nut { background: #b91c1c; color: #ffffff; border: 0; padding: 10px 16px; border-radius: 8px; }
        </style>
      </head>
      <body>
        <h1>Gửi phản ánh</h1>
        <label for="nd">Nội dung</label>
        <textarea id="nd" required></textarea>
        <button class="nut" id="gui">Gửi</button>
        <p id="bao"></p>
        <script>
          document.querySelector('#gui').addEventListener('click', () => {
            const nd = document.querySelector('#nd').value.trim();
            document.querySelector('#bao').textContent =
              nd ? 'Đã nhận ' + nd.length + ' ký tự' : 'Bạn chưa nhập nội dung';
          });
        </script>
      </body>
      </html>
    ` },
    { k: 'ds', t: [
      '`<head>` chứa thông tin **về** trang: bảng mã chữ (UTF-8, [[2]]), tiêu đề hiện trên tab, và CSS trong thẻ `<style>`.',
      '`<body>` chứa những gì người xem **thấy**: tiêu đề, nhãn, ô nhập, nút.',
      '`<script>` chứa JavaScript. Đoạn này nói: “khi nút `#gui` được bấm, đọc chữ trong ô `#nd` rồi ghi một câu vào đoạn `#bao`”.'
    ] },
    { k: 'h', t: 'Trình duyệt dựng trang qua sáu bước' },
    { k: 'so', t: [
      '**Tải về.** Nhận tệp HTML từ máy chủ. Gặp thẻ trỏ tới tệp CSS, tệp JavaScript hay ảnh nào, trình duyệt gửi thêm yêu cầu để lấy tệp đó. Một trang bình thường tốn hàng chục yêu cầu, bạn đã thấy chúng trong tab Network ở [[5]].',
      '**Dựng cây DOM.** Đọc HTML từ trên xuống, mỗi thẻ thành một **nút** trong một cái cây. `<html>` là gốc, `<body>` là con của nó, `<h1>`, `<textarea>`, `<button>` là con của `<body>`.',
      '**Đọc CSS.** Xác định mỗi nút trong cây trông thế nào: màu gì, chữ cỡ nào, có hiện ra không.',
      '**Tính bố cục.** Tính vị trí và kích thước của từng hộp theo bề rộng màn hình. Cùng một trang, điện thoại và máy tính ra bố cục khác nhau.',
      '**Vẽ.** Tô màu từng điểm ảnh lên màn hình.',
      '**Chạy JavaScript.** JavaScript đọc và sửa cây DOM bất cứ lúc nào. Mỗi lần cây đổi, trình duyệt tự tính lại và vẽ lại phần bị đổi.'
    ] },
    { k: 'p', t: '**DOM** (Document Object Model, mô hình đối tượng của tài liệu) là cái cây đang sống trong bộ nhớ trình duyệt. JavaScript không sửa chữ HTML gốc; nó sửa cái cây. Đó là lý do bạn có thể gõ vào ô nhập, thấy dòng báo hiện ra, mà tệp HTML trên máy chủ không hề thay đổi. Bạn sẽ học kỹ về cây này ở [[38]].' },
    { k: 'widget', ten: 'lop-trang', loi: 'Một biểu mẫu nhỏ có đủ ba lớp. Tắt CSS, tắt JavaScript, rồi bấm Gửi khi ô còn trống để thấy mỗi lớp đang làm gì.' },
    { k: 'h', t: 'Kiểm tra trên trình duyệt không phải là bảo vệ' },
    { k: 'p', t: 'Trong bản thử trên, khi tắt JavaScript thì không còn ai kiểm tra ô trống nữa. Trên trang thật còn dễ hơn: thuộc tính `required` hay giới hạn độ dài trong HTML gỡ được bằng hai cú nhấp trong DevTools. Và người cố ý còn chẳng cần mở trang: như bạn thấy ở [[5]], một yêu cầu HTTP chỉ là chữ, ai cũng tự soạn và gửi thẳng tới máy chủ được.' },
    { k: 'luat', t: '**Kiểm ở backend, luôn luôn.** Sửa frontend chỉ để trải nghiệm tốt hơn, không bao giờ tính là một lớp bảo vệ.' },
    { k: 'p', t: 'Vậy kiểm ở trình duyệt để làm gì? Để **người dùng thật** biết mình sai ngay, sửa ngay, không phải đợi thư trả lời từ máy chủ. Nó giúp người tốt; nó không chặn được kẻ xấu. Ngày [[19]] dành riêng cho chuyện này.' },
    { k: 'h', t: 'Mở nắp trang web: DevTools' },
    { k: 'p', t: 'Mọi trình duyệt máy tính đều có bộ công cụ cho lập trình viên, mở bằng **F12** (hoặc Ctrl+Shift+I; trên máy Mac là Cmd+Option+I). Bốn tab bạn sẽ dùng nhiều nhất:' },
    { k: 'bang', dau: ['Tab', 'Dùng để'],
      dong: [
        ['**Elements** (Phần tử)', 'Xem cây DOM đang sống; sửa thử chữ hoặc CSS ngay trên trang'],
        ['**Console** (Bảng điều khiển)', 'Đọc lỗi JavaScript; gõ thử một dòng JavaScript'],
        ['**Network** (Mạng)', 'Xem mọi yêu cầu trang đã gửi và thư trả lời của từng yêu cầu'],
        ['**Application** (Ứng dụng)', 'Xem cookie và dữ liệu trang lưu trên máy bạn (localStorage, [[41]])']
      ] },
    { k: 'canh', t: 'Sửa trong DevTools chỉ đổi bản trên máy bạn; bấm F5 là mất. Nhưng chính điều đó cho thấy một sự thật quan trọng: **mọi thứ đã xuống tới trình duyệt đều nằm trong tay người dùng**. Họ đọc được, sửa được, bỏ qua được. Máy chủ không được tin bất cứ điều gì trình duyệt gửi lên.' },
    { k: 'du-an', t: 'Giao diện của dự án viết bằng React, TypeScript và Tailwind (thư mục `src/`). Nhưng trình duyệt của người dân không biết ba thứ đó. Lệnh `npm run build` dùng công cụ Vite gộp tất cả thành vài tệp HTML, CSS, JavaScript bình thường. Mở tệp `index.html` của dự án, phần thân gần như trống, chỉ có `<div id="root"></div>`: toàn bộ trang do JavaScript dựng vào cây DOM sau khi tải. Mọi thứ trong những tệp này, ai mở DevTools cũng đọc được, nên dự án có luật: **không đặt secret vào biến `VITE_*`**, vì Vite nhúng thẳng chúng vào tệp JavaScript gửi cho mọi người.' }
  ],
  lam: [
    { k: 'thu', id: '7t', loai: 'html',
      de: 'Lớp thứ nhất: HTML. Mã mẫu là một trang còn thiếu. Hãy sửa để trang có đủ:\n\n1. Thuộc tính `lang="vi"` trong thẻ `<html>` (báo trang viết bằng tiếng Việt, giúp máy đọc màn hình đọc đúng giọng).\n2. Tiêu đề tab `Gửi phản ánh` trong thẻ `<title>`.\n3. Một ô nhập nhiều dòng `<textarea>` có thuộc tính `required`.\n4. Một nút `<button>` ghi chữ `Gửi`.',
      mau: ma`
        <!doctype html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title></title>
        </head>
        <body>
          <h1>Gửi phản ánh</h1>
          <label for="nd">Nội dung</label>
          <!-- thêm ô nhập và nút ở đây -->
        </body>
        </html>
      `,
      giai: ma`
        <!doctype html>
        <html lang="vi">
        <head>
          <meta charset="UTF-8">
          <title>Gửi phản ánh</title>
        </head>
        <body>
          <h1>Gửi phản ánh</h1>
          <label for="nd">Nội dung</label>
          <textarea id="nd" required></textarea>
          <button>Gửi</button>
        </body>
        </html>
      `,
      giai_thich: 'Thẻ mở và thẻ đóng bao lấy nội dung: `<title>Gửi phản ánh</title>`. Thuộc tính viết bên trong thẻ mở: `<html lang="vi">`. `required` không cần giá trị, chỉ cần có mặt. `id="nd"` khớp với `for="nd"` của nhãn, nên bấm vào chữ “Nội dung” là con trỏ nhảy vào ô.',
      goi_y: ['Thuộc tính đặt trong thẻ mở: `<html lang="vi">`.', 'Chữ của tiêu đề nằm giữa `<title>` và `</title>`.', 'Ô nhập: `<textarea id="nd" required></textarea>`; nút: `<button>Gửi</button>`.'],
      kiem: [{ co: 'html[lang="vi"]', bao: 'Thẻ <html> chưa có lang="vi".' }, { tieu_de: 'Gửi phản ánh' }, { co: 'textarea' }, { thuoc_tinh: 'textarea', ten_tt: 'required' }, { chu: 'button', co_chu: 'Gửi' }] },
    { k: 'thu', id: '7t2', loai: 'html',
      de: 'Lớp thứ hai: CSS. Phần HTML đã có sẵn (bấm tab để xem). Mã mẫu đã tô màu tiêu đề; hãy làm tương tự cho nút có class `nut`: **nền** màu `#b91c1c`, **chữ** màu trắng `#ffffff`, **bo góc** 8px.\n\nMỗi dòng CSS có dạng `thuộc-tính: giá-trị;`. Nền là `background`, màu chữ là `color`, bo góc là `border-radius`.',
      html: ma`
        <h1>Gửi phản ánh</h1>
        <label for="nd">Nội dung</label>
        <textarea id="nd"></textarea>
        <button class="nut">Gửi</button>
      `,
      mau: ma`
        h1 { color: #b91c1c; }

        .nut {
          /* nền, màu chữ, bo góc */
        }
      `,
      giai: ma`
        h1 { color: #b91c1c; }

        .nut {
          background: #b91c1c;
          color: #ffffff;
          border-radius: 8px;
        }
      `,
      giai_thich: 'Dấu chấm trong `.nut` nghĩa là “mọi phần tử có class `nut`”. Mã màu `#b91c1c` gồm ba cặp số hệ 16 cho đỏ, xanh lá, xanh dương ([[22]] giải thích kỹ). Viết `white` thay cho `#ffffff` cũng được.',
      goi_y: ['Ba dòng nằm giữa hai dấu ngoặc nhọn của `.nut { … }`.', 'Mỗi dòng kết thúc bằng dấu chấm phẩy: `background: #b91c1c;`', 'Bo góc: `border-radius: 8px;` (không có dấu cách giữa 8 và px).'],
      kiem: [{ kieu: '.nut', prop: 'background-color', la: '#b91c1c' }, { kieu: '.nut', prop: 'color', la: '#ffffff' }, { kieu: '.nut', prop: 'border-top-left-radius', la: '8px', ten: '.nut được bo góc 8px' }, { kieu: 'h1', prop: 'color', la: '#b91c1c' }] },
    { k: 'may', tieu: 'Mở nắp một trang thật', buoc: [
      'Mở một trang tin tức bất kỳ trên Chrome, Edge hoặc Cốc Cốc trên máy tính. Bấm **F12**.',
      'Tab **Elements**: bấm biểu tượng mũi tên ở góc trái thanh DevTools, rồi bấm vào một tiêu đề bài trên trang. Dòng HTML tương ứng sáng lên. Nhấp đúp vào chữ trong dòng đó, sửa thành chữ khác, bấm Enter: trang đổi ngay. Bấm F5: chữ cũ quay lại.',
      'Tab **Console**: gõ `document.title` rồi Enter, trình duyệt in tiêu đề trang. Gõ `document.querySelectorAll(\'a\').length` để đếm số liên kết trên trang.',
      'Bấm **Ctrl+U** để xem mã nguồn gốc máy chủ gửi về, so với cây trong tab Elements. Với những trang dựng bằng JavaScript (như dự án của bạn), mã nguồn gốc ngắn hơn hẳn cây đang sống.',
      'Tắt JavaScript: trong DevTools bấm **Ctrl+Shift+P**, gõ `Disable JavaScript`, chọn dòng đó, rồi F5. Trang nào còn đọc được, trang nào trắng trơn? Làm lại với `Enable JavaScript` để bật lại.'
    ] },
    { k: 'tu-luan', id: '7-tat-js', de: 'Một bạn trong nhóm nói: “Ô nội dung đã có `required`, JavaScript cũng kiểm độ dài rồi. Máy chủ khỏi kiểm nữa cho nhẹ.” Bạn trả lời thế nào? Nêu ít nhất **hai** cách khác nhau mà một người có thể vượt qua kiểm tra ở trình duyệt.',
      goi_y: 'Ý đúng: kiểm ở trình duyệt chỉ giúp người dùng thật sửa sai nhanh; người dùng điều khiển hoàn toàn trình duyệt của họ. Cách vượt: gỡ thuộc tính required hoặc sửa mã trong DevTools; tắt JavaScript; tự soạn yêu cầu HTTP gửi thẳng tới máy chủ (curl, tab Console với fetch, công cụ như Postman) không qua trang; dùng một chương trình tự động. Kết luận: máy chủ phải kiểm lại mọi thứ (luật “Kiểm ở backend, luôn luôn”).' }
  ],
  kiem: [
    { id: '7a', hoi: 'Tắt hết CSS của một trang thì chuyện gì xảy ra?', chon: ['Trang trắng trơn, mất hết chữ', 'Nút bấm không còn gửi được', 'Máy chủ từ chối trả trang', 'Chữ, ô nhập và nút vẫn còn; chỉ mất màu, khung và bố cục'], dung: 3, giai: 'CSS chỉ lo trình bày. Nội dung nằm ở HTML, hành vi nằm ở JavaScript, nên tắt CSS thì trang xấu đi nhưng vẫn đọc và dùng được.' },
    { id: '7b', hoi: 'DOM là gì?', chon: ['Tên miền của trang web', 'Một ngôn ngữ thay thế cho HTML', 'Cây đối tượng trình duyệt dựng từ HTML; JavaScript đọc và sửa cây này', 'Tệp CSS chính của trang'], dung: 2, giai: 'Trình duyệt đọc HTML rồi dựng thành cây DOM trong bộ nhớ. JavaScript thay đổi cây, trình duyệt vẽ lại; tệp HTML gốc không đổi.' },
    { id: '7c', hoi: 'Ô nội dung có `required` và `maxlength="5000"`. Câu nào đúng?', chon: ['Đó là tiện ích cho người dùng; ai cũng gỡ được hoặc gửi thẳng yêu cầu, nên máy chủ vẫn phải tự kiểm', 'Trình duyệt bảo đảm không ai gửi quá 5000 ký tự', 'Có hai thuộc tính này thì máy chủ khỏi cần kiểm nữa', 'Chỉ cán bộ quản trị mới gỡ được hai thuộc tính này'], dung: 0, giai: 'Mọi thứ ở trình duyệt nằm trong tay người dùng. Thuộc tính HTML giúp người tốt sửa sai nhanh, không chặn được người cố ý.' },
    { id: '7d', hoi: 'Đặt một khoá bí mật trong mã JavaScript của giao diện (hoặc trong biến `VITE_*`) thì sao?', chon: ['An toàn, vì mã đã được Vite nén lại', 'An toàn nếu đặt tên biến thật khó đoán', 'Chỉ lộ khi trang bị tin tặc tấn công', 'Lộ cho bất kỳ ai mở trang: tệp JavaScript tải về máy họ và đọc được trong DevTools'], dung: 3, giai: 'Mọi tệp giao diện đều được gửi tới máy người xem. Nén chỉ làm khó đọc hơn chút, không giấu được gì. Bí mật chỉ được nằm ở máy chủ.' }
  ],
  them: [
    { k: 'thu', id: '7u', loai: 'dom', cao: true,
      de: 'Thử thách lớp thứ ba: JavaScript. Ô nội dung cho tối đa 200 ký tự. Hãy làm dòng `#dem` tự cập nhật **mỗi khi người dùng gõ**: “Còn N ký tự”.\n\nMã mẫu đã lắng nghe sự kiện `input` (xảy ra mỗi lần chữ trong ô thay đổi). Bạn chỉ cần viết một dòng bên trong: `o.value` là chữ đang có trong ô, `.length` là số ký tự ([[2]]), và gán `dem.textContent = …` để đổi chữ của dòng đếm.',
      html: ma`
        <label for="nd">Nội dung</label>
        <textarea id="nd" maxlength="200"></textarea>
        <p id="dem">Còn 200 ký tự</p>
      `,
      mau: ma`
        const o = document.querySelector('#nd');
        const dem = document.querySelector('#dem');
        o.addEventListener('input', () => {
          // viết ở đây
        });
      `,
      giai: ma`
        const o = document.querySelector('#nd');
        const dem = document.querySelector('#dem');
        o.addEventListener('input', () => {
          dem.textContent = 'Còn ' + (200 - o.value.length) + ' ký tự';
        });
      `,
      giai_thich: 'Mỗi lần gõ, hàm bên trong chạy lại, tính `200 - o.value.length` rồi ghi vào cây DOM; trình duyệt vẽ lại dòng đó. Đây đúng là vòng “JavaScript sửa cây, trình duyệt vẽ lại” ở bước 6. Nhớ: `maxlength` chỉ là tiện ích, máy chủ của dự án vẫn tự kiểm độ dài.',
      goi_y: ['Ghép chuỗi bằng dấu `+`: `\'Còn \' + soConLai + \' ký tự\'`.', 'Số còn lại là `200 - o.value.length`; đặt trong ngoặc tròn để tính trước khi ghép.'],
      kiem: [{ nhap: '#nd', gia_tri: 'Đèn đường hỏng' }, { chu: '#dem', co_chu: 'Còn 186 ký tự' }, { nhap: '#nd', gia_tri: 'Xe chạy quá tốc độ trước cổng trường' }, { chu: '#dem', co_chu: 'Còn 164 ký tự' }, { nhap: '#nd', gia_tri: '' }, { chu: '#dem', co_chu: 'Còn 200 ký tự' }] },
    { k: 'lien-ket', t: [
      { ten: 'web.dev: Trình duyệt hoạt động thế nào (tiếng Anh, bài dài)', url: 'https://web.dev/articles/howbrowserswork', loai: 'bai' },
      { ten: 'Chrome DevTools: tài liệu chính thức', url: 'https://developer.chrome.com/docs/devtools/', loai: 'doc' },
      { ten: 'MDN: Tìm hiểu phát triển web (lộ trình cho người mới)', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development', loai: 'doc' },
      { ten: 'Tìm video: “HTML CSS JavaScript là gì”', url: 'https://www.youtube.com/results?search_query=HTML+CSS+JavaScript+l%C3%A0+g%C3%AC', loai: 'video' }
    ] }
  ]
};
