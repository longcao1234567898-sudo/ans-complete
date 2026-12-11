'use strict';
const { ma } = require('../../cong-cu');
const DAI = 'x'.repeat(2001);
module.exports = {
  n: 19,
  muc_tieu: [
    'Dùng các thuộc tính kiểm sẵn của trình duyệt: required, minlength, maxlength, pattern, type',
    'Tự tay vượt qua mọi kiểm tra đó, để thấy vì sao nó chỉ là tiện ích',
    'Thuộc luật “Kiểm ở backend, luôn luôn” và biết dự án kiểm lại những gì ở máy chủ',
    'Viết thông báo lỗi người lớn tuổi đọc là hiểu, và biết khi chép một kiểm tra ra hai nơi thì phải giữ chúng khớp nhau'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn dựng biểu mẫu. Hôm nay dạy nó **nhắc** người dùng khi điền thiếu, điền sai. Rồi bạn sẽ đóng vai kẻ phá và vượt qua mọi lời nhắc đó trong vài giây. Đây là một trong những bài học quan trọng nhất cả khoá: nó là nền của Phần 8 và Phần 10.' },

    { k: 'h', t: 'Trình duyệt kiểm được gì' },
    { k: 'bang', dau: ['Thuộc tính', 'Ý nghĩa', 'Ví dụ'],
      dong: [
        ['`required`', 'Không được để trống', '`<textarea required>`'],
        ['`minlength`, `maxlength`', 'Số ký tự ít nhất, nhiều nhất', '`minlength="20" maxlength="2000"`'],
        ['`pattern`', 'Phải khớp một **biểu thức chính quy** (học kỹ ở [[35]])', '`pattern="0[35789][0-9]{8}"`'],
        ['`type="email"`, `"url"`', 'Phải đúng dạng thư, dạng địa chỉ web', '`a@b` qua, `ab` không qua'],
        ['`min`, `max`, `step`', 'Giới hạn cho ô số, ô ngày', '`<input type="date" max="2026-12-31">`'],
        ['`title` (đi kèm pattern)', 'Câu giải thích hiện trong lời nhắc khi không khớp', '`title="Số di động 10 chữ số, bắt đầu bằng 0"`'],
        ['`novalidate` (trên form)', '**Tắt** toàn bộ kiểm tra của trình duyệt', 'Dự án dùng JavaScript tự kiểm, tự báo lỗi tiếng Việt']
      ] },
    { k: 'p', t: 'Khi bấm Gửi mà có ô sai, trình duyệt **không gửi**, cuộn tới ô sai đầu tiên và hiện một bong bóng nhắc. CSS còn có `:invalid` và `:valid` để tô viền ô ([[22]]). Mẫu `0[35789][0-9]{8}` đọc là: số 0, rồi một trong các chữ số 3, 5, 7, 8, 9, rồi đúng 8 chữ số bất kỳ. Tức là số di động 10 chữ số.' },
    { k: 'p', t: 'Những thứ này **rất tốt cho người dùng**: báo lỗi ngay lập tức, không phải chờ mạng, không mất chữ đã gõ. Người lớn tuổi gõ thiếu một số trong số điện thoại được nhắc liền, sửa liền.' },

    { k: 'h', t: 'Bây giờ, hãy phá nó' },
    { k: 'p', t: 'Kẻ muốn gửi rác hay gửi dữ liệu độc có ít nhất bốn cách đi vòng, và không cách nào khó:' },
    { k: 'so', t: [
      '**Sửa trang ngay trên máy mình**: F12 → Elements, xoá chữ `required` hay `maxlength`. Hai giây.',
      '**Chạy một dòng JavaScript** trong Console: `document.querySelector(\'form\').noValidate = true`. Toàn bộ kiểm tra tắt.',
      '**Không dùng trình duyệt nữa**: gửi thẳng yêu cầu tới máy chủ bằng `curl`, Postman, hay một đoạn script chạy vòng lặp 10.000 lần. Không có trang, không có ô, không có `required` nào.',
      '**Dùng trình duyệt cũ hay công cụ tự động** không hiểu các thuộc tính mới.'
    ] },
    { k: 'ma', ngon: 'sh', ten: 'Gửi thẳng tới máy chủ, không cần trang web', t: ma`
      curl -X POST https://example.com/api/submissions \
        -H "Content-Type: application/json" \
        -d '{"category":"xoa_het","content":"","isAnonymous":true}'
    ` },
    { k: 'p', t: 'Lệnh trên gửi nhóm `xoa_het` không có trong danh sách, nội dung rỗng, ẩn danh cho một nhóm không được ẩn danh. Trang web của bạn không bao giờ cho phép những thứ đó. Nhưng lệnh này **không đi qua trang web**. Máy chủ chỉ nhận được một gói dữ liệu, và nó không có cách nào biết gói đó đến từ biểu mẫu đẹp đẽ của bạn hay từ một dòng lệnh.' },
    { k: 'luat', t: 'Kiểm ở backend, luôn luôn. Sửa frontend chỉ để trải nghiệm tốt hơn, không bao giờ tính là một lớp bảo vệ.' },
    { k: 'p', t: '“Frontend” là phần chạy trên máy người dùng (trang, CSS, JavaScript trong trình duyệt). “Backend” là phần chạy trên máy chủ của đơn vị. Mọi thứ ở frontend nằm trong tay người dùng, kể cả kẻ xấu. Chỉ backend là nơi mình kiểm soát.' },

    { k: 'h', t: 'Dự án kiểm lại những gì ở máy chủ' },
    { k: 'du-an', t: 'Tệp `server/src/lib/security.js` mở đầu bằng câu: “Lá chắn an toàn PHÍA MÁY CHỦ — kiểm tra LẠI toàn bộ dữ liệu dù frontend đã kiểm, vì kẻ tấn công có thể gửi thẳng request bỏ qua giao diện (never trust the client).” Hàm `sanitizeText` trong đó bỏ các ký tự điều khiển và **ký tự vô hình** (loại ký tự không hiện ra nhưng có thể dùng để giấu chữ, lách bộ lọc), rồi cắt nội dung về độ dài tối đa. Hằng số `CONTENT_MAX_LENGTH` bạn tìm thấy hôm qua ở hai nơi chính là vì thế: bản ở `src/` để báo sớm cho người dùng, bản ở `server/src/` mới là lớp chặn thật.' },
    { k: 'bang', dau: ['Giao diện đã kiểm', 'Máy chủ kiểm lại (routes/submissions.js)'],
      dong: [
        ['Ô chọn nhóm chỉ có 4 lựa chọn', 'Tra nhóm trong bảng cho phép `CAT_CODE_TO_ID`; không có trong bảng thì trả lỗi 400 “Nhóm xử lý không hợp lệ.” Đây là **allow-list** (luật 5): liệt kê cái được phép, mọi thứ khác bị từ chối.'],
        ['Nút ẩn danh chỉ hiện ở nhóm tố giác', 'Ẩn danh mà nhóm khác `to_giac` thì trả lỗi 400. Chú thích nêu lý do: khiếu nại cần danh tính theo luật, phản ánh cần liên hệ lại, và thu hẹp cửa ẩn danh giảm tin rác.'],
        ['Ô nội dung có maxlength', 'Cắt về độ dài tối đa; gửi ẩn danh thì đòi nội dung đủ dài (lúc viết bài là ít nhất 50 ký tự) vì “cán bộ không thể liên hệ lại để hỏi thêm”.'],
        ['Ô số điện thoại báo lỗi ngay khi gõ', 'Kiểm lại số bằng cùng quy tắc: đúng đầu số di động Việt Nam, không phải chuỗi lặp hay dãy liên tiếp. `0901234567` bị từ chối vì có dãy `01234567`.'],
        ['Màn hình “không phải người máy”', 'Đòi vé xác minh do chính máy chủ cấp, vì “máy tự động gọi thẳng API, không đi qua màn hình xác minh” ([[79]]).']
      ] },
    { k: 'canh', t: 'Chép một kiểm tra ra hai nơi thì có nguy cơ **hai nơi lệch nhau**. Lệch kiểu máy chủ lỏng hơn giao diện là lỗ hổng. Lệch kiểu máy chủ chặt hơn giao diện thì người dân điền đúng theo lời nhắc mà vẫn bị từ chối, không hiểu vì sao. Dự án giữ khớp bằng **bài kiểm thử**: ví dụ danh sách từ ngữ không phù hợp được chép ở cả `src/utils/security.ts` và `server/src/lib/security.js`, và chú thích ghi rõ có test “soi hai bên phải giống nhau”. Bạn sẽ viết những bài test như vậy ở [[86]].' },

    { k: 'h', t: 'Thông báo lỗi người ta đọc là hiểu' },
    { k: 'ds', t: [
      '**Nói cách sửa**, không chỉ nói là sai: “Số điện thoại phải có 10 số (di động)” tốt hơn “Dữ liệu không hợp lệ”.',
      '**Đặt ngay cạnh ô**, nối bằng `aria-describedby` như ô `Input` của dự án ([[18]]), để máy đọc đọc kèm.',
      '**Không xoá chữ người dùng đã gõ** khi báo lỗi. Bắt gõ lại một lá tin dài là đuổi người ta đi.',
      '**Đừng lộ chi tiết bên trong** máy chủ: lỗi trả cho người dùng là câu tiếng Việt, không phải tên bảng hay dòng lỗi của cơ sở dữ liệu ([[33]], [[65]]).',
      'Với người lớn tuổi: lời lẽ nhẹ nhàng, xưng “bà con”, như dự án viết “Vui lòng kiểm tra lại”, không trách móc.'
    ] },
    { k: 'meo', t: 'Thuộc tính `novalidate` có vẻ ngược đời: tắt kiểm tra đi để làm gì? Vì bong bóng nhắc của trình duyệt có lời lẽ và giao diện khác nhau trên mỗi máy, đôi khi bằng tiếng Anh, và không theo được quy tắc riêng (như chặn dãy số liên tiếp). Nhiều dự án tắt nó rồi tự kiểm bằng JavaScript để báo lỗi đồng nhất bằng tiếng Việt. Dù kiểm bằng cách nào ở trình duyệt, máy chủ vẫn kiểm lại.' }
  ],
  lam: [
    { k: 'thu', id: '19t', loai: 'html',
      de: 'Thêm kiểm tra phía trình duyệt cho biểu mẫu:\n\n1. Ô chọn nhóm: `required`, và thêm một `option` đầu tiên `value=""` chữ `-- Chọn nhóm --` để buộc người dùng phải chọn.\n2. Ô nội dung: `required`, `minlength="20"`, `maxlength="2000"`.\n3. Ô số điện thoại: `pattern="0[35789][0-9]{8}"` và `title="Số di động 10 chữ số, bắt đầu bằng 0"`.\n4. Ô email: đổi thành `type="email"`.\n\nBấm Gửi khi để trống để xem trình duyệt nhắc.',
      mau: ma`
        <form action="/api/gui-y-kien" method="post">
          <label for="nhom">Nhóm</label>
          <select id="nhom" name="nhom">
            <option value="to_giac">Tố giác tội phạm</option>
            <option value="phan_anh">Phản ánh</option>
          </select>

          <label for="noi-dung">Nội dung</label>
          <textarea id="noi-dung" name="noi_dung"></textarea>

          <label for="sdt">Số điện thoại</label>
          <input id="sdt" name="so_dien_thoai" type="tel" inputmode="tel">

          <label for="email">Email (không bắt buộc)</label>
          <input id="email" name="email">

          <button type="submit">Gửi</button>
        </form>
      `,
      giai: ma`
        <form action="/api/gui-y-kien" method="post">
          <label for="nhom">Nhóm</label>
          <select id="nhom" name="nhom" required>
            <option value="">-- Chọn nhóm --</option>
            <option value="to_giac">Tố giác tội phạm</option>
            <option value="phan_anh">Phản ánh</option>
          </select>

          <label for="noi-dung">Nội dung</label>
          <textarea id="noi-dung" name="noi_dung" required minlength="20" maxlength="2000"></textarea>

          <label for="sdt">Số điện thoại</label>
          <input id="sdt" name="so_dien_thoai" type="tel" inputmode="tel" pattern="0[35789][0-9]{8}" title="Số di động 10 chữ số, bắt đầu bằng 0">

          <label for="email">Email (không bắt buộc)</label>
          <input id="email" name="email" type="email">

          <button type="submit">Gửi</button>
        </form>
      `,
      giai_thich: 'Ô số điện thoại có pattern nhưng không có required: để trống thì qua, gõ vào thì phải đúng dạng. Thử gõ `0901234567` vào: mẫu đơn giản này cho qua, nhưng máy chủ của dự án sẽ từ chối vì dãy liên tiếp. Mẫu trên trình duyệt thường **lỏng hơn** quy tắc thật; quy tắc thật nằm ở máy chủ.',
      goi_y: ['`required` là thuộc tính bật/tắt: chỉ cần viết chữ `required` trong thẻ mở.', 'Option rỗng: `<option value="">-- Chọn nhóm --</option>`, đặt đầu tiên. select có required sẽ coi value rỗng là chưa chọn.', 'Chép đúng mẫu pattern, kể cả ngoặc vuông và ngoặc nhọn.'],
      kiem: [{ thuoc_tinh: 'select#nhom', ten_tt: 'required' }, { co: 'select#nhom option[value=""]:first-child' }, { thuoc_tinh: 'textarea#noi-dung', ten_tt: 'required' }, { thuoc_tinh: 'textarea#noi-dung', ten_tt: 'minlength', la: '20' }, { thuoc_tinh: 'textarea#noi-dung', ten_tt: 'maxlength', la: '2000' }, { thuoc_tinh: 'input#sdt', ten_tt: 'pattern', la: '0[35789][0-9]{8}' }, { thuoc_tinh: 'input#sdt', ten_tt: 'title' }, { co: 'input#email[type="email"]' }] },
    { k: 'thu', id: '19t2', loai: 'dom',
      de: 'Đóng vai kẻ phá. Biểu mẫu (xem tab HTML) đã có đủ `required`, `pattern`, và một ô ẩn `loai` đặt sẵn `to_giac`. Mã mẫu điền dữ liệu bậy vào rồi hỏi trình duyệt: biểu mẫu có hợp lệ không? Chạy thử: nó in `false`.\n\nBạn chưa học JavaScript, không sao: chỉ cần điền vào ba chỗ `____` theo chú thích:\n\n1. Xoá thuộc tính `required` khỏi ô nội dung.\n2. Xoá thuộc tính `pattern` khỏi ô số điện thoại.\n3. Đổi giá trị ô ẩn `loai` thành `xoa_het`.\n\nChạy lại: dòng in ra thành `true`. Mọi kiểm tra của trình duyệt đã bị vô hiệu bằng ba dòng.',
      html: ma`
        <form id="f" action="/api/gui-y-kien" method="post">
          <input type="hidden" name="loai" value="to_giac">
          <label for="noi-dung">Nội dung</label>
          <textarea id="noi-dung" name="noi_dung" required></textarea>
          <label for="sdt">Số điện thoại</label>
          <input id="sdt" name="so_dien_thoai" type="tel" pattern="0[35789][0-9]{8}">
          <button type="submit">Gửi</button>
        </form>
      `,
      mau: ma`
        const f = document.querySelector('#f');
        // dữ liệu bậy: nội dung rỗng, số điện thoại là chữ
        document.querySelector('#noi-dung').value = '';
        document.querySelector('#sdt').value = 'abc';

        // 1. xoá thuộc tính required của ô nội dung
        // document.querySelector('#noi-dung').removeAttribute('____');

        // 2. xoá thuộc tính pattern của ô số điện thoại
        // document.querySelector('#sdt').removeAttribute('____');

        // 3. đổi ô ẩn loai thành xoa_het
        // document.querySelector('input[name="loai"]').setAttribute('value', '____');

        console.log(f.checkValidity());
      `,
      giai: ma`
        const f = document.querySelector('#f');
        // dữ liệu bậy: nội dung rỗng, số điện thoại là chữ
        document.querySelector('#noi-dung').value = '';
        document.querySelector('#sdt').value = 'abc';

        // 1. xoá thuộc tính required của ô nội dung
        document.querySelector('#noi-dung').removeAttribute('required');

        // 2. xoá thuộc tính pattern của ô số điện thoại
        document.querySelector('#sdt').removeAttribute('pattern');

        // 3. đổi ô ẩn loai thành xoa_het
        document.querySelector('input[name="loai"]').setAttribute('value', 'xoa_het');

        console.log(f.checkValidity());
      `,
      giai_thich: '`checkValidity()` là chính câu hỏi trình duyệt tự đặt ra khi bạn bấm Gửi. Ba dòng là đủ để nó trả lời “hợp lệ” cho một lá tin rỗng, số điện thoại là chữ, nhóm không tồn tại. Kẻ phá thật còn không cần làm vậy: họ gửi thẳng bằng `curl`. Vì thế máy chủ của dự án tự kiểm lại từng thứ: nhóm theo allow-list, nội dung, số điện thoại. Ô `type="hidden"` cũng không giấu được gì: nó nằm ngay trong HTML.',
      goi_y: ['Bỏ hai dấu `//` ở đầu ba dòng có `____` để chúng được chạy.', 'Thay `____` lần lượt bằng `required`, `pattern`, `xoa_het`; giữ nguyên dấu nháy đơn.', 'Dòng `console.log` phải nằm cuối cùng, sau ba dòng sửa.'],
      kiem: [{ log: 'true' }, { khong_co: '#noi-dung[required]' }, { khong_co: '#sdt[pattern]' }, { thuoc_tinh: 'input[name="loai"]', ten_tt: 'value', la: 'xoa_het' }] },
    { k: 'may', tieu: 'Tự phá biểu mẫu của chính mình', buoc: [
      'Mở trang `trang-dau/index.html` bạn làm hôm [[15]] (hoặc tạo trang mới) và thêm một biểu mẫu nhỏ có `textarea required` và nút Gửi. Mở bằng trình duyệt, bấm Gửi khi để trống: thấy bong bóng nhắc.',
      'F12 → Elements, bấm chuột phải vào thẻ textarea → **Edit as HTML**, xoá chữ `required`, bấm ra ngoài. Bấm Gửi lại: không còn nhắc nữa.',
      'Tải lại trang (F5). Mở tab **Console**, gõ: `document.querySelector(\'form\').noValidate = true` rồi Enter. Bấm Gửi khi trống: cũng đi luôn.',
      'Kiểm xem máy có `curl` không: mở Terminal (hoặc Git Bash, PowerShell trên Windows 10 trở lên) gõ `curl --version`. Rồi gõ `curl -i https://example.com` để thấy một yêu cầu gửi đi và phản hồi về mà không cần trình duyệt. Chỉ thử trên example.com hoặc máy của chính bạn: **không bao giờ** gửi thử vào hệ thống của người khác, kể cả hệ thống thật của đơn vị.',
      'Ghi lại cho mình: cả ba cách trên mất bao nhiêu giây?'
    ] },
    { k: 'tu-luan', id: '19-may-chu', de: 'Một bạn mới vào nhóm nói: “Mình đã đặt `required`, `maxlength=2000` và chỉ cho chọn 4 nhóm trong ô select rồi. Máy chủ khỏi kiểm lại cho code gọn và chạy nhanh.” Giải thích cho bạn ấy bằng **một ví dụ tấn công cụ thể** và hậu quả với hệ thống giữ danh tính người tố giác. Rồi nói việc kiểm ở trình duyệt vẫn có ích gì.',
      goi_y: 'Ý đúng: kẻ xấu gửi thẳng bằng curl/script với nhóm lạ, nội dung 10 MB, nội dung có mã độc, gửi ẩn danh cho nhóm không được ẩn danh, hay hàng nghìn tin rỗng; máy chủ không biết gói tin đến từ đâu; hậu quả: dữ liệu rác làm nghẽn kênh tiếp nhận (mối đe doạ 3), mã độc trong nội dung có thể chạy trên trình duyệt cán bộ (XSS, ngày 38), cơ sở dữ liệu nhận giá trị không lường trước; trích luật “Kiểm ở backend, luôn luôn”. Ích lợi của kiểm ở trình duyệt: báo lỗi ngay, không chờ mạng, giữ chữ đã gõ, giúp người lớn tuổi điền đúng; giảm yêu cầu hỏng tới máy chủ. Thêm điểm nếu nêu phải giữ hai bên khớp nhau bằng test.' }
  ],
  kiem: [
    { id: '19a', hoi: 'Một ô có `pattern="0[35789][0-9]{8}"` nhưng không có `required`. Người dùng để trống rồi bấm Gửi. Kết quả?', chon: ['Trình duyệt báo không khớp mẫu', 'Trình duyệt cho qua, vì pattern chỉ kiểm khi ô có chữ', 'Máy chủ tự điền số', 'Biểu mẫu bị khoá'], dung: 1, giai: 'Ô trống không bị kiểm pattern. Muốn bắt buộc phải thêm required.' },
    { id: '19b', hoi: 'Vì sao `required` và `maxlength` trên trang **không** phải là lớp bảo vệ?', chon: ['Vì chúng chỉ chạy trên Chrome', 'Vì chúng làm trang chậm', 'Vì người dùng có thể xoá chúng bằng F12, tắt bằng một dòng JavaScript, hoặc gửi thẳng tới máy chủ không qua trang', 'Vì chúng không hỗ trợ tiếng Việt'], dung: 2, giai: 'Mọi thứ ở frontend nằm trong tay người dùng. Chỉ máy chủ là nơi mình kiểm soát.' },
    { id: '19c', hoi: 'Ô `<input type="hidden" name="loai" value="to_giac">` có giữ bí mật được giá trị không?', chon: ['Có, vì người dùng không thấy ô đó', 'Có, nếu trang dùng HTTPS', 'Chỉ khi đặt thêm required', 'Không: nó nằm trong HTML, mở F12 là thấy và sửa được'], dung: 3, giai: '“hidden” chỉ nghĩa là không vẽ ra. Giá trị vẫn tới máy người dùng và có thể bị sửa trước khi gửi.' },
    { id: '19d', hoi: 'Máy chủ dự án xử lý nhóm tin không có trong bảng `CAT_CODE_TO_ID` thế nào?', chon: ['Trả lỗi 400 “Nhóm xử lý không hợp lệ.”: chỉ nhận những nhóm được liệt kê', 'Tự đổi thành nhóm phản ánh', 'Lưu lại rồi để cán bộ phân loại', 'Bỏ qua trường nhóm'], dung: 0, giai: 'Đó là allow-list: liệt kê cái được phép, còn lại từ chối. Không đoán, không tự sửa giùm.' },
    { id: '19e', hoi: 'Vì sao máy chủ đòi tin ẩn danh phải mô tả dài hơn tin có danh tính?', chon: ['Để chống người máy', 'Vì cán bộ không thể liên hệ lại để hỏi thêm, nên lá tin phải tự đủ thông tin', 'Vì tin ẩn danh được mã hoá', 'Vì cơ sở dữ liệu cần'], dung: 1, giai: 'Câu báo lỗi của dự án nói rõ: cần thời gian, địa điểm, đối tượng “vì cán bộ không thể liên hệ lại để hỏi thêm”.' },
    { id: '19f', hoi: 'Một kiểm tra được chép ở cả giao diện và máy chủ. Trường hợp lệch nào là **lỗ hổng bảo mật**?', chon: ['Giao diện lỏng hơn máy chủ', 'Hai bên giống hệt nhau', 'Máy chủ lỏng hơn giao diện', 'Giao diện báo lỗi bằng tiếng Việt'], dung: 2, giai: 'Kẻ xấu đi thẳng tới máy chủ, nên chỗ lỏng ở máy chủ là chỗ lọt. Giao diện lỏng hơn chỉ làm người dùng bị từ chối muộn. Dự án dùng test để giữ hai bên khớp.' },
    { id: '19g', hoi: 'Câu báo lỗi nào tốt nhất cho bà con lớn tuổi?', chon: ['“Error 400: validation failed”', '“Dữ liệu không hợp lệ”', '“Lỗi cột so_dien_thoai trong bảng submissions”', '“Số điện thoại phải có 10 số (di động). Bà con vui lòng kiểm tra lại.”'], dung: 3, giai: 'Nói rõ cách sửa, lời lẽ nhẹ nhàng, không lộ chi tiết bên trong máy chủ.' },
    { id: '19h', hoi: 'Hàm `sanitizeText` của máy chủ bỏ “ký tự vô hình”. Vì sao?', chon: ['Vì chúng có thể dùng để giấu chữ, lách bộ lọc mà mắt không thấy', 'Vì chúng làm tin nặng hơn', 'Vì máy in không in được', 'Vì chúng là chữ tiếng Anh'], dung: 0, giai: 'Ký tự rộng bằng 0 nằm giữa các chữ làm từ khoá không còn khớp, trong khi người đọc thấy y nguyên. Bỏ đi trước khi kiểm thì bộ lọc không bị lừa.' }
  ],
  them: [
    { k: 'thu', id: '19u', loai: 'js', cao: true,
      de: 'Thử thách: viết phiên bản thu nhỏ của bước kiểm ở máy chủ. Hàm `kiemTin(d)` nhận dữ liệu gửi lên, trả về **chuỗi rỗng** nếu hợp lệ, hoặc câu báo lỗi đầu tiên gặp phải:\n\n1. `d.noi_dung` không phải chuỗi, hoặc chỉ toàn khoảng trắng → `Nội dung không được để trống.`\n2. `d.noi_dung` dài hơn `TOI_DA` ký tự → `Nội dung quá dài.`\n3. `d.nhom` không nằm trong `NHOM_HOP_LE` → `Nhóm xử lý không hợp lệ.`\n4. `d.an_danh` là `true` mà nhóm khác `to_giac` → `Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.`\n\nQuy tắc 1 đã viết sẵn làm mẫu. JavaScript bạn sẽ học bài bản từ [[27]]; giờ chỉ cần bắt chước dòng mẫu.',
      mau: ma`
        const NHOM_HOP_LE = ['to_giac', 'khieu_nai', 'phan_anh', 'de_xuat'];
        const TOI_DA = 2000;

        function kiemTin(d) {
          if (typeof d.noi_dung !== 'string' || d.noi_dung.trim() === '') return 'Nội dung không được để trống.';
          // 2. quá dài: d.noi_dung.length > TOI_DA
          // 3. nhóm lạ: !NHOM_HOP_LE.includes(d.nhom)
          // 4. ẩn danh sai nhóm: d.an_danh === true && d.nhom !== 'to_giac'
          return '';
        }

        console.log(kiemTin({ noi_dung: 'Đèn đường hẻm 12 hỏng', nhom: 'phan_anh', an_danh: false }));
        console.log(kiemTin({ noi_dung: 'Đèn đường hẻm 12 hỏng', nhom: 'xoa_het', an_danh: false }));
      `,
      giai: ma`
        const NHOM_HOP_LE = ['to_giac', 'khieu_nai', 'phan_anh', 'de_xuat'];
        const TOI_DA = 2000;

        function kiemTin(d) {
          if (typeof d.noi_dung !== 'string' || d.noi_dung.trim() === '') return 'Nội dung không được để trống.';
          if (d.noi_dung.length > TOI_DA) return 'Nội dung quá dài.';
          if (!NHOM_HOP_LE.includes(d.nhom)) return 'Nhóm xử lý không hợp lệ.';
          if (d.an_danh === true && d.nhom !== 'to_giac') return 'Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.';
          return '';
        }

        console.log(kiemTin({ noi_dung: 'Đèn đường hẻm 12 hỏng', nhom: 'phan_anh', an_danh: false }));
        console.log(kiemTin({ noi_dung: 'Đèn đường hẻm 12 hỏng', nhom: 'xoa_het', an_danh: false }));
      `,
      giai_thich: 'Thứ tự kiểm có ý nghĩa: kiểm **kiểu** trước (có phải chuỗi không) rồi mới đo độ dài, vì `d.noi_dung.length` của một con số là `undefined`. Danh sách `NHOM_HOP_LE` là allow-list: thêm nhóm mới thì phải chủ động thêm vào đây, không có chuyện “cái gì lạ cũng lọt”. Hàm thật của dự án dài hơn nhiều; bạn sẽ đọc nó ở [[62]].',
      goi_y: ['Mỗi quy tắc một dòng `if (điều kiện) return \'câu lỗi\';`, giống dòng mẫu.', 'Chép nguyên điều kiện trong chú thích vào trong ngoặc tròn của `if`.', 'Câu lỗi phải đúng từng chữ, kể cả dấu chấm cuối.'],
      kiem: [
        { goi: 'kiemTin', vao: [{ noi_dung: 'Đèn đường hẻm 12 hỏng', nhom: 'phan_anh', an_danh: false }], ra: '' },
        { goi: 'kiemTin', vao: [{ noi_dung: '   ', nhom: 'to_giac', an_danh: true }], ra: 'Nội dung không được để trống.' },
        { goi: 'kiemTin', vao: [{ noi_dung: 12345, nhom: 'to_giac', an_danh: true }], ra: 'Nội dung không được để trống.' },
        { goi: 'kiemTin', vao: [{ noi_dung: DAI, nhom: 'to_giac', an_danh: false }], ra: 'Nội dung quá dài.', ten: 'kiemTin(nội dung 2001 ký tự) trả về "Nội dung quá dài."' },
        { goi: 'kiemTin', vao: [{ noi_dung: 'Có người lạ phá khoá xe', nhom: 'xoa_het', an_danh: false }], ra: 'Nhóm xử lý không hợp lệ.' },
        { goi: 'kiemTin', vao: [{ noi_dung: 'Đường ngập sâu sau mưa', nhom: 'phan_anh', an_danh: true }], ra: 'Gửi ẩn danh chỉ áp dụng cho nhóm tố giác.' },
        { goi: 'kiemTin', vao: [{ noi_dung: 'Có người lạ phá khoá xe', nhom: 'to_giac', an_danh: true }], ra: '' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Kiểm dữ liệu biểu mẫu phía trình duyệt', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation', loai: 'bai' },
      { ten: 'OWASP: Input Validation Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html', loai: 'doc' },
      { ten: 'web.dev: Kiểm biểu mẫu (Learn Forms)', url: 'https://web.dev/learn/forms/validation', loai: 'bai' },
      { ten: 'Tìm video: “client side vs server side validation”', url: 'https://www.youtube.com/results?search_query=client+side+vs+server+side+validation', loai: 'video' }
    ] }
  ]
};
