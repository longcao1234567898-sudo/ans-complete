'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 18,
  muc_tieu: [
    'Dựng biểu mẫu với form, label, input, textarea, select, button; biết name, id, for dùng để làm gì',
    'Chọn đúng kiểu ô: tel chứ không phải number cho số điện thoại, inputmode và autocomplete cho mã xác minh',
    'Nhóm ô chọn bằng fieldset và legend; biết vì sao không dùng nút reset và không gửi tố giác bằng GET',
    'Hiểu nguyên tắc “hỏi ít nhất có thể”: mỗi ô thêm vào là một chỗ có thể lộ và một chỗ người dân bỏ cuộc'
  ],
  hoc: [
    { k: 'p', t: 'Biểu mẫu là trái tim của Hộp thư: mọi lá tin đều đi vào qua nó. Hôm nay học các mảnh ghép; ngày mai học cách trình duyệt kiểm dữ liệu và vì sao kiểm như thế là **chưa đủ**.' },

    { k: 'h', t: 'Khung biểu mẫu' },
    { k: 'ma', ngon: 'html', t: ma`
      <form action="/api/gui-y-kien" method="post">
        <label for="noi-dung">Nội dung phản ánh</label>
        <textarea id="noi-dung" name="noi_dung" rows="6" maxlength="2000"></textarea>

        <button type="submit">Gửi</button>
      </form>
    ` },
    { k: 'bang', dau: ['Thuộc tính', 'Nghĩa'],
      dong: [
        ['`action`', 'Gửi tới địa chỉ nào trên máy chủ.'],
        ['`method`', '`get` hay `post` (bên dưới).'],
        ['`id`', 'Tên **duy nhất trên trang** của ô, để nhãn và CSS, JavaScript tìm tới.'],
        ['`for` (trên label)', 'Trỏ tới `id` của ô mà nhãn này đặt tên. Bấm vào nhãn là con trỏ nhảy vào ô.'],
        ['`name`', 'Tên **của dữ liệu khi gửi đi**: máy chủ nhận được `noi_dung=…`. Ô không có `name` thì **không được gửi**.']
      ] },
    { k: 'p', t: '`id` và `name` hay bị lẫn. `id` sống trong trang (nhãn trỏ tới, CSS tô màu); `name` đi theo dữ liệu tới máy chủ. Dự án đặt id kiểu gạch ngang (`noi-dung`) cho trang và name kiểu gạch dưới (`noi_dung`) giống tên cột trong cơ sở dữ liệu ([[67]]); bạn không bắt buộc theo, nhưng thống nhất một kiểu thì dễ đọc.' },

    { k: 'h', t: 'GET hay POST: tin tố giác không bao giờ đi bằng GET' },
    { k: 'bang', dau: ['', '`method="get"`', '`method="post"`'],
      dong: [
        ['Dữ liệu nằm ở', '**Ngay trên địa chỉ**: `/tim?q=trom+xe`', 'Trong thân yêu cầu, không hiện trên địa chỉ'],
        ['Để lại dấu ở', 'Thanh địa chỉ, lịch sử trình duyệt, dấu trang, nhật ký máy chủ và proxy, tiêu đề Referer', 'Ít hơn hẳn (thân yêu cầu không ghi vào lịch sử)'],
        ['Dùng cho', 'Tìm kiếm, lọc: thứ ai xem cũng được, và cần chia sẻ được đường dẫn', 'Gửi dữ liệu, đổi dữ liệu, mọi thứ riêng tư']
      ] },
    { k: 'canh', t: 'Nếu biểu mẫu tố giác dùng GET, nội dung tố giác và số điện thoại người gửi sẽ nằm **nguyên văn trong lịch sử trình duyệt** của chiếc điện thoại đó, và trong nhật ký truy cập của mọi máy chủ trung gian. Người cầm chung máy mở lịch sử là đọc được. Quên ghi `method` thì trình duyệt mặc định là **get**: một lỗi im lặng nữa. Dự án thật không gửi bằng thẻ form thuần mà bằng JavaScript (`fetch`, phương thức POST, [[40]]), nhưng nguyên tắc là một.' },

    { k: 'h', t: 'Nhãn: placeholder không phải là nhãn' },
    { k: 'p', t: 'Mỗi ô nhập cần một `<label>`. Có hai cách nối: dùng `for` trỏ tới `id` như trên, hoặc **bọc** ô vào trong nhãn: `<label><input type="checkbox"> Tôi đồng ý</label>`.' },
    { k: 'p', t: 'Dòng chữ mờ trong ô (`placeholder`) **không thay được nhãn**: nó biến mất khi bắt đầu gõ, nên người lớn tuổi gõ được nửa chừng là quên ô này hỏi gì; chữ thường mờ quá, khó đọc; và nhiều máy đọc màn hình không đọc nó. Dùng placeholder cho **ví dụ** (`09xxxxxxxx`), không dùng cho câu hỏi.' },
    { k: 'du-an', t: 'Ô nhập dùng chung của dự án (`src/components/common/Input.tsx`) tự sinh một `id` duy nhất bằng `useId()` của React rồi gắn nhãn vào bằng `htmlFor` (cách JSX viết `for`). Khi có lỗi, nó đặt `aria-invalid` và `aria-describedby` trỏ tới dòng báo lỗi, để máy đọc đọc kèm lỗi khi người dùng quay lại ô. Viết một lần, dùng cho mọi ô, nên không ô nào quên nhãn.' },

    { k: 'h', t: 'Các kiểu ô' },
    { k: 'bang', dau: ['Kiểu', 'Dùng cho', 'Lưu ý'],
      dong: [
        ['`type="text"`', 'Chữ ngắn: họ tên, tên đường', 'Mặc định khi không ghi type'],
        ['`type="tel"`', 'Số điện thoại', 'Điện thoại hiện **bàn phím số**. Không kiểm định dạng gì cả, vì số mỗi nước mỗi khác'],
        ['`type="email"`', 'Thư điện tử', 'Bàn phím có sẵn @; trình duyệt kiểm sơ dạng a@b'],
        ['`type="number"`', 'Số lượng, tuổi', '**Không** dùng cho số điện thoại hay mã: xem dưới'],
        ['`type="password"`', 'Mật khẩu', 'Che chữ; trình quản lý mật khẩu nhận ra'],
        ['`type="date"`', 'Ngày xảy ra sự việc', 'Hiện lịch chọn ngày'],
        ['`type="checkbox"`', 'Bật/tắt từng ý riêng', 'Mỗi ô độc lập'],
        ['`type="radio"`', 'Chọn **một** trong nhiều', 'Các ô cùng nhóm phải cùng `name`'],
        ['`type="file"`', 'Đính kèm ảnh, tệp', 'Học kỹ phần an toàn tệp ở [[85]]'],
        ['`type="hidden"`', 'Dữ liệu ẩn gửi kèm', '**Không bí mật**: mở F12 là thấy và sửa được'],
        ['`<textarea>`', 'Chữ dài nhiều dòng', '`rows` cho chiều cao, `maxlength` cho độ dài'],
        ['`<select>` + `<option>`', 'Chọn trong danh sách dài', 'Danh sách ngắn (2–5 lựa chọn) thì radio dễ bấm hơn']
      ] },
    { k: 'p', t: 'Vì sao không dùng `type="number"` cho số điện thoại? Ô số coi `0938271645` là **con số**, nên có thể nuốt mất số 0 đầu; nó có hai mũi tên tăng giảm vô nghĩa; lăn chuột lỡ tay trên ô là số đổi; và nó chấp nhận cả `1e5`. Số điện thoại là một **chuỗi chữ số**, không phải một số lượng.' },
    { k: 'h', t: 'inputmode và autocomplete: giúp người gõ' },
    { k: 'ds', t: [
      '`inputmode="numeric"` hoặc `"tel"`: chỉ đổi **bàn phím ảo** trên điện thoại sang bàn phím số, không đổi kiểu ô.',
      '`autocomplete`: gợi ý cho trình duyệt biết ô này là gì để tự điền: `name`, `tel`, `email`, `one-time-code` (mã xác minh vừa nhận qua tin nhắn), hoặc `off`.',
      '`maxlength`: không cho gõ quá số ký tự.'
    ] },
    { k: 'du-an', t: 'Ô số điện thoại của dự án (`ContactInfo.tsx`) dùng `inputMode="tel"`. Ô mã xác minh (`XacMinhSoDienThoai.tsx`) dùng bộ ba `inputMode="numeric"`, `autoComplete="one-time-code"` và `maxLength={6}`: điện thoại hiện bàn phím số, iPhone còn gợi ý luôn mã vừa nhận trong tin nhắn ngay trên bàn phím, bà con khỏi phải chép tay. Ô nội dung tố giác có `maxLength` lấy từ hằng số dùng chung; muốn biết giới hạn hiện tại, đừng đoán, hãy tìm: `grep -rn "CONTENT_MAX_LENGTH =" src server/src`. Lúc viết bài là 2000 ký tự, và bạn sẽ thấy nó được khai báo **hai lần**: một ở giao diện, một ở máy chủ. Ngày mai bạn sẽ hiểu vì sao phải hai lần.' },
    { k: 'meo', t: 'Tự điền (`autocomplete`) là con dao hai lưỡi trên **máy dùng chung**: trình duyệt nhớ họ tên, số điện thoại đã gõ để lần sau gợi ý. Thuận tiện cho người dùng một mình một máy, nhưng để lại dấu vết trên máy của cả nhà. Khi thiết kế ô nào hỏi thông tin nhạy cảm, hãy nghĩ tới cả người **cầm máy sau** người gửi.' },

    { k: 'h', t: 'Nhóm lựa chọn: fieldset và legend' },
    { k: 'ma', ngon: 'html', t: ma`
      <fieldset>
        <legend>Mức độ khẩn cấp</legend>
        <label><input type="radio" name="muc_do" value="thuong" checked> Bình thường</label>
        <label><input type="radio" name="muc_do" value="quan-trong"> Quan trọng</label>
        <label><input type="radio" name="muc_do" value="khan"> Khẩn cấp</label>
      </fieldset>
    ` },
    { k: 'p', t: 'Ba ô radio **cùng `name`** nên chọn ô này là ô kia tự bỏ. `value` là thứ gửi lên máy chủ (`muc_do=khan`), còn chữ trong nhãn là thứ người dùng đọc. `legend` là câu hỏi chung: máy đọc đọc “Mức độ khẩn cấp, nhóm, Bình thường, nút chọn, 1 trên 3”. Bọc ô trong nhãn còn làm **cả dòng chữ** bấm được, không phải chỉ cái chấm tròn bé xíu.' },
    { k: 'du-an', t: 'Dự án làm nhóm mức độ khẩn cấp bằng `role="radiogroup"` với `aria-label="Mức độ khẩn cấp"`, mỗi lựa chọn là một `label` bọc ô radio cao ít nhất 56 px: chạm vào đâu trên thẻ cũng chọn được. Đó là cách viết khác cho cùng ý của fieldset và legend; trong bài tập hôm nay bạn dùng fieldset vì nó có sẵn trong HTML.' },

    { k: 'h', t: 'Nút trong biểu mẫu' },
    { k: 'bang', dau: ['Kiểu', 'Làm gì'],
      dong: [
        ['`type="submit"`', 'Gửi biểu mẫu. Đây là **mặc định** của mọi `button` nằm trong `form`'],
        ['`type="button"`', 'Không gửi; dùng cho nút làm việc khác (đọc to, xem trước, thêm ảnh)'],
        ['`type="reset"`', 'Xoá trắng mọi ô']
      ] },
    { k: 'canh', t: 'Hai cái bẫy. Một: nút “Nghe đọc” nằm trong form mà quên `type="button"` thì bấm vào là **gửi luôn** lá tin đang viết dở. Hai: **đừng đặt nút reset**. Một người lớn tuổi mất 15 phút viết lá tin dài, chạm nhầm “Làm lại” là mất hết, và có khi không viết lại nữa.' },

    { k: 'h', t: 'Hỏi ít nhất có thể' },
    { k: 'p', t: 'Mỗi ô thêm vào biểu mẫu có hai cái giá. Một là **rủi ro**: dữ liệu thu về phải được giữ, mã hoá, xoá đúng hạn, và có thể bị lộ. Không thu thì không thể lộ. Hai là **tỉ lệ bỏ cuộc**: thêm một bước là thêm một chỗ người ta bỏ đi, nhất là người lớn tuổi và người ở vùng mạng yếu.' },
    { k: 'du-an', t: 'Khi người gửi chọn ẩn danh, giao diện của dự án **không vẽ** ô họ tên và số điện thoại (khối `{!anon && …}` trong `ContactInfo.tsx`), không phải vẽ ra rồi để trống. Và có một khối đã bị **gỡ bỏ**: trước đây gửi ẩn danh phải bấm “Lấy mã xác thực” rồi gõ lại 6 số hiện ngay trên màn hình. Chú thích giải thích vì sao gỡ: “mỗi bước thêm là một chỗ bỏ cuộc — mà đây lại là bước KHÔNG bảo vệ được gì: mã hiện ngay trên màn hình chính máy đang gửi, ai cũng chép lại được.” Việc chống người máy đã có lớp khác lo ([[79]]). Bài học: một bước trông an toàn nhưng không chặn được ai thì chỉ làm khó người thật.' }
  ],
  lam: [
    { k: 'thu', id: '18t', loai: 'html',
      de: 'Dựng biểu mẫu gửi phản ánh đơn giản:\n\n1. `form` có `action="/api/gui-y-kien"` và `method="post"`.\n2. Ô chọn loại: `select` có `id="loai"`, `name="loai"`, ba `option` với value `phan-anh`, `to-giac`, `gop-y`; nhãn `Loại tin` nối bằng `for`.\n3. Ô nội dung: `textarea` có `id="noi-dung"`, `name="noi_dung"`, `maxlength="2000"`; nhãn `Nội dung`.\n4. Ô số điện thoại: `input` kiểu `tel`, `id="sdt"`, `name="so_dien_thoai"`, `inputmode="tel"`; nhãn `Số điện thoại (không bắt buộc)`; placeholder ví dụ `0938 271 645`.\n5. Nút `button type="submit"` chữ `Gửi`.',
      mau: ma`
        <form>
          <!-- loại tin, nội dung, số điện thoại, nút gửi -->
        </form>
      `,
      giai: ma`
        <form action="/api/gui-y-kien" method="post">
          <label for="loai">Loại tin</label>
          <select id="loai" name="loai">
            <option value="phan-anh">Phản ánh</option>
            <option value="to-giac">Tố giác</option>
            <option value="gop-y">Góp ý</option>
          </select>

          <label for="noi-dung">Nội dung</label>
          <textarea id="noi-dung" name="noi_dung" rows="6" maxlength="2000"></textarea>

          <label for="sdt">Số điện thoại (không bắt buộc)</label>
          <input type="tel" id="sdt" name="so_dien_thoai" inputmode="tel" placeholder="0938 271 645">

          <button type="submit">Gửi</button>
        </form>
      `,
      giai_thich: 'Bấm vào chữ “Nội dung” trong khung xem: con trỏ nhảy vào ô. Đó là dấu hiệu `for` và `id` đã khớp. Bấm Gửi: bản thử chặn lại và báo đã “gửi”, vì ở đây chưa có máy chủ thật. Trên trang thật, trình duyệt sẽ POST ba cặp `loai=…`, `noi_dung=…`, `so_dien_thoai=…`.',
      goi_y: ['Mỗi ô một cặp: `<label for="X">…</label>` rồi ô có `id="X"`.', '`<option value="to-giac">Tố giác</option>`: value là thứ gửi đi, chữ ở giữa là thứ người dùng thấy.', 'Đừng quên `name`: thiếu name thì ô không được gửi.'],
      kiem: [{ thuoc_tinh: 'form', ten_tt: 'method', la: 'post' }, { thuoc_tinh: 'form', ten_tt: 'action', la: '/api/gui-y-kien' }, { co: 'label[for="loai"] ~ select#loai[name="loai"]' }, { co: 'select#loai option[value="to-giac"]' }, { co: 'select#loai option', it_nhat: 3 }, { co: 'label[for="noi-dung"]' }, { co: 'textarea#noi-dung[name="noi_dung"][maxlength="2000"]' }, { co: 'input#sdt[type="tel"][name="so_dien_thoai"][inputmode="tel"]' }, { co: 'label[for="sdt"]' }, { co: 'form button[type="submit"]' }] },
    { k: 'thu', id: '18t2', loai: 'html',
      de: 'Biểu mẫu này có năm lỗi. Sửa hết:\n\n1. Đổi `method="get"` thành `post`.\n2. Ô số điện thoại đang là `type="number"`: đổi thành `tel`.\n3. Hai ô chỉ có placeholder làm nhãn: thêm `label` thật (`Họ và tên` cho `id="ho-ten"`, `Số điện thoại` cho `id="sdt"`).\n4. Ba ô radio mức độ đang khác `name` nên chọn được cả ba: cho cùng `name="muc_do"` và bọc cả nhóm trong `fieldset` có `legend` là `Mức độ khẩn cấp`.\n5. Xoá nút `reset`.',
      mau: ma`
        <form action="/api/gui-y-kien" method="get">
          <input id="ho-ten" name="ho_ten" placeholder="Họ và tên">
          <input id="sdt" name="so_dien_thoai" type="number" placeholder="Số điện thoại">

          <p>Mức độ khẩn cấp</p>
          <label><input type="radio" name="muc1" value="thuong"> Bình thường</label>
          <label><input type="radio" name="muc2" value="quan-trong"> Quan trọng</label>
          <label><input type="radio" name="muc3" value="khan"> Khẩn cấp</label>

          <button type="reset">Làm lại</button>
          <button type="submit">Gửi</button>
        </form>
      `,
      giai: ma`
        <form action="/api/gui-y-kien" method="post">
          <label for="ho-ten">Họ và tên</label>
          <input id="ho-ten" name="ho_ten">
          <label for="sdt">Số điện thoại</label>
          <input id="sdt" name="so_dien_thoai" type="tel" inputmode="tel" placeholder="0938 271 645">

          <fieldset>
            <legend>Mức độ khẩn cấp</legend>
            <label><input type="radio" name="muc_do" value="thuong" checked> Bình thường</label>
            <label><input type="radio" name="muc_do" value="quan-trong"> Quan trọng</label>
            <label><input type="radio" name="muc_do" value="khan"> Khẩn cấp</label>
          </fieldset>

          <button type="submit">Gửi</button>
        </form>
      `,
      giai_thich: 'Thử bấm lần lượt ba ô radio trong khung xem, trước và sau khi sửa: bản cũ chọn được cả ba cùng lúc vì mỗi ô một name, trình duyệt coi là ba nhóm riêng. `checked` trên ô đầu là lựa chọn mặc định, không bắt buộc nhưng giúp người dùng khỏi gửi thiếu.',
      goi_y: ['Placeholder có thể giữ làm ví dụ hoặc xoá, nhưng phải thêm `<label for="…">` đứng trước mỗi ô.', 'Đoạn `<p>Mức độ khẩn cấp</p>` đổi thành `<fieldset><legend>Mức độ khẩn cấp</legend>` và đóng `</fieldset>` sau ô radio cuối.', 'Ba ô radio: `name="muc_do"`, giữ nguyên `value`.'],
      kiem: [{ thuoc_tinh: 'form', ten_tt: 'method', la: 'post' }, { co: 'input#sdt[type="tel"]' }, { khong_co: 'input[type="number"]' }, { co: 'label[for="ho-ten"]' }, { co: 'label[for="sdt"]' }, { co: 'fieldset input[type="radio"][name="muc_do"]', it_nhat: 3 }, { chu: 'fieldset > legend', co_chu: 'Mức độ khẩn cấp' }, { khong_co: 'input[name="muc1"], input[name="muc2"], input[name="muc3"]' }, { khong_co: 'button[type="reset"], input[type="reset"]' }] },
    { k: 'thu', id: '18t3', loai: 'html',
      de: 'Dựng khối nhập **mã xác minh 6 số** giống dự án, và ô xác nhận cuối:\n\n1. Nhãn `Mã xác minh vừa nhận` nối với ô `id="ma-xac-minh"`.\n2. Ô đó: `type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `name="ma"`.\n3. Nút `Xác nhận` là `type="button"` (nó chỉ kiểm mã, không gửi cả biểu mẫu).\n4. Một ô `checkbox` `name="dong_y"` được **bọc trong label** cùng câu `Tôi xác nhận thông tin là đúng sự thật`.',
      mau: ma`
        <form action="/api/gui-y-kien" method="post">
          <!-- ô mã xác minh + nút Xác nhận -->

          <!-- ô đồng ý -->

          <button type="submit">Gửi</button>
        </form>
      `,
      giai: ma`
        <form action="/api/gui-y-kien" method="post">
          <label for="ma-xac-minh">Mã xác minh vừa nhận</label>
          <input type="text" id="ma-xac-minh" name="ma" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
          <button type="button">Xác nhận</button>

          <label><input type="checkbox" name="dong_y"> Tôi xác nhận thông tin là đúng sự thật</label>

          <button type="submit">Gửi</button>
        </form>
      `,
      giai_thich: 'Vì sao `type="text"` mà không phải `number`? Mã `012345` có số 0 đầu, và nó là chuỗi chữ số, không phải con số để cộng trừ. `inputmode="numeric"` lo phần bàn phím số. Gõ thử 7 số vào ô trong khung xem: số thứ bảy không vào được.',
      goi_y: ['Bốn thuộc tính của ô mã viết liền trong một thẻ `<input …>`; thứ tự không quan trọng.', 'Nút trong form mặc định là submit, nên phải ghi rõ `type="button"`.', 'Bọc: `<label><input type="checkbox" name="dong_y"> Tôi xác nhận …</label>`.'],
      kiem: [{ co: 'label[for="ma-xac-minh"]' }, { co: 'input#ma-xac-minh[type="text"][inputmode="numeric"][maxlength="6"][name="ma"]' }, { thuoc_tinh: '#ma-xac-minh', ten_tt: 'autocomplete', la: 'one-time-code' }, { chu: 'button[type="button"]', co_chu: 'Xác nhận' }, { co: 'label > input[type="checkbox"][name="dong_y"]' }, { chu: 'label', co_chu: 'đúng sự thật' }] },
    { k: 'may', tieu: 'Biểu mẫu thật nhìn từ bên trong', buoc: [
      'Mở một trang tìm kiếm bất kỳ (ví dụ ô tìm của một trang tin). Gõ một từ rồi tìm. Nhìn thanh địa chỉ: từ bạn gõ nằm ngay trên đó, sau dấu `?`. Đó là GET. Mở lịch sử trình duyệt (Ctrl+H): nó cũng nằm trong đó.',
      'Trên một trang có biểu mẫu, F12 → Elements, bấm chọn một ô nhập. Tìm `id`, `name`, `type`, và xem nhãn của nó có `for` khớp không.',
      'Thử sửa ngay trong Elements: đổi `type="email"` thành `type="text"`, hoặc xoá thuộc tính `maxlength`. Gõ vào ô: giới hạn biến mất. Ai cũng làm được điều này, và đó là chủ đề của [[19]].',
      'Trên điện thoại, mở một biểu mẫu có ô số điện thoại và ô email: bàn phím có đổi theo từng ô không?',
      'Nếu có mã dự án: chạy `grep -rn "CONTENT_MAX_LENGTH =" src server/src` (trong Git Bash hoặc Terminal) để tự thấy giới hạn được khai báo ở hai nơi.'
    ] },
    { k: 'tu-luan', id: '18-cccd', de: 'Một đồng nghiệp đề xuất thêm ô **Số căn cước công dân (bắt buộc)** vào biểu mẫu tố giác, “để xác minh người gửi cho chắc, tránh tố giác sai”. Bạn phản biện thế nào? Nêu ít nhất ba lý do, và đề xuất cách khác nếu thật sự cần liên hệ lại người gửi.',
      goi_y: 'Ý đúng: thu thêm dữ liệu định danh mạnh làm tăng hậu quả nếu lộ (tài sản số 1 là danh tính người tố giác); người sợ bị lộ sẽ không dám gửi, mất tin quan trọng; mâu thuẫn với lựa chọn ẩn danh; biểu mẫu không kiểm được số CCCD có thật của người gửi hay không (gõ số người khác được), nên “cho chắc” là ảo; thêm ô là thêm chỗ bỏ cuộc (giống chuyện gỡ bước mã xác thực ẩn danh); phải mã hoá, lưu giữ, xoá đúng hạn. Cách khác: số điện thoại không bắt buộc có xác minh qua mã (dự án đã có), mã tra cứu để trao đổi hai chiều ẩn danh, cán bộ gặp trực tiếp khi cần lấy lời khai. Thêm điểm nếu nêu chống tố giác sai là việc xác minh nội dung của cán bộ chứ không phải việc của ô nhập.' }
  ],
  kiem: [
    { id: '18a', hoi: 'Ô `<input id="sdt">` không có `name`. Khi gửi biểu mẫu thì sao?', chon: ['Dữ liệu ô đó không được gửi lên máy chủ', 'Trình duyệt dùng id thay cho name', 'Trình duyệt báo lỗi và không gửi', 'Máy chủ nhận được với tên “sdt”'], dung: 0, giai: 'name là tên của dữ liệu khi gửi đi. id chỉ sống trong trang, cho nhãn, CSS và JavaScript.' },
    { id: '18b', hoi: 'Biểu mẫu tố giác quên ghi `method`. Điều gì xảy ra?', chon: ['Trình duyệt tự chọn POST cho an toàn', 'Biểu mẫu không gửi được', 'Trình duyệt dùng GET: nội dung nằm trên địa chỉ và trong lịch sử trình duyệt', 'Dữ liệu được mã hoá tự động'], dung: 2, giai: 'Mặc định là get. Với tin tố giác, đó là một lỗi im lặng để lại dấu vết trên máy người gửi.' },
    { id: '18c', hoi: 'Vì sao không dùng `type="number"` cho số điện thoại?', chon: ['Vì ô number không hiện trên điện thoại', 'Vì số điện thoại là chuỗi chữ số: ô number có thể nuốt số 0 đầu, có mũi tên tăng giảm, lăn chuột là đổi số', 'Vì ô number không có bàn phím số', 'Vì ô number chỉ nhận số âm'], dung: 1, giai: 'Dùng type="tel" (thêm inputmode="tel" nếu muốn chắc bàn phím số). Số điện thoại không phải con số để cộng trừ.' },
    { id: '18d', hoi: 'Vì sao placeholder không thay được label?', chon: ['Vì placeholder không hỗ trợ tiếng Việt', 'Vì placeholder làm trang tải chậm', 'Vì máy chủ không nhận placeholder', 'Vì nó biến mất khi gõ, thường mờ khó đọc, và nhiều máy đọc màn hình bỏ qua'], dung: 3, giai: 'Người gõ được nửa chừng không còn thấy ô hỏi gì. Placeholder chỉ nên là ví dụ.' },
    { id: '18e', hoi: 'Ba ô radio “Bình thường / Quan trọng / Khẩn cấp” chọn được cả ba cùng lúc. Lỗi ở đâu?', chon: ['Thiếu value', 'Ba ô có name khác nhau, trình duyệt coi là ba nhóm riêng', 'Phải dùng checkbox', 'Thiếu fieldset nên không chạy'], dung: 1, giai: 'Các ô radio cùng nhóm phải cùng name. fieldset và legend giúp đọc hiểu, nhưng không quyết định nhóm.' },
    { id: '18f', hoi: 'Nút “Nghe đọc” đặt trong form, viết `<button>Nghe đọc</button>`. Bấm vào thì sao?', chon: ['Đọc to nội dung', 'Không làm gì', 'Gửi luôn biểu mẫu, vì button trong form mặc định là submit', 'Xoá trắng biểu mẫu'], dung: 2, giai: 'Phải ghi type="button" cho mọi nút không có nhiệm vụ gửi.' },
    { id: '18g', hoi: 'Bộ ba thuộc tính nào giúp người dân nhập mã xác minh 6 số nhanh nhất trên điện thoại?', chon: ['`type="number" min="0" max="999999"`', '`type="password" maxlength="6"`', '`type="hidden"`', '`inputmode="numeric" autocomplete="one-time-code" maxlength="6"`'], dung: 3, giai: 'Bàn phím số, gợi ý mã vừa nhận trong tin nhắn, và không cho gõ quá 6 ký tự. Dự án dùng đúng bộ này.' },
    { id: '18h', hoi: 'Vì sao dự án gỡ bước “Lấy mã xác thực rồi gõ lại 6 số” khi gửi ẩn danh?', chon: ['Mỗi bước thêm là một chỗ bỏ cuộc, mà bước này không chặn được ai vì mã hiện ngay trên màn hình máy đang gửi', 'Vì nhà mạng không cho gửi mã', 'Vì mã 6 số quá dễ đoán', 'Vì máy chủ hết chỗ lưu mã'], dung: 0, giai: 'Một lớp trông như an toàn nhưng không chặn được kẻ phá chỉ làm khó người thật. Chống người máy do lớp khác lo (ngày 79).' }
  ],
  them: [
    { k: 'thu', id: '18u', loai: 'html', cao: true,
      de: 'Thử thách: dựng bước “Cách liên hệ” của biểu mẫu thật:\n\n1. Một `fieldset` có `legend` `Bạn muốn gửi thế nào?` với hai radio `name="cach_gui"`: value `an-danh` (chọn sẵn, nhãn `Ẩn danh, không để lại tên`) và value `co-ten` (nhãn `Để lại tên và số điện thoại`).\n2. Một `fieldset` thứ hai có `legend` `Thông tin liên hệ`, chứa: ô họ tên (`id="ho-ten"`, `name="ho_ten"`, `autocomplete="name"`) và ô số điện thoại (`id="sdt"`, `name="so_dien_thoai"`, `type="tel"`, `autocomplete="tel"`), mỗi ô có nhãn.\n3. Fieldset thứ hai có thuộc tính `disabled`: khi chọn ẩn danh, cả nhóm bị khoá và **không được gửi** (ở [[39]] bạn sẽ dùng JavaScript mở khoá khi chọn “Để lại tên”).',
      mau: ma`
        <form action="/api/gui-y-kien" method="post">
          <!-- hai fieldset -->
          <button type="submit">Tiếp tục</button>
        </form>
      `,
      giai: ma`
        <form action="/api/gui-y-kien" method="post">
          <fieldset>
            <legend>Bạn muốn gửi thế nào?</legend>
            <label><input type="radio" name="cach_gui" value="an-danh" checked> Ẩn danh, không để lại tên</label>
            <label><input type="radio" name="cach_gui" value="co-ten"> Để lại tên và số điện thoại</label>
          </fieldset>

          <fieldset disabled>
            <legend>Thông tin liên hệ</legend>
            <label for="ho-ten">Họ và tên</label>
            <input id="ho-ten" name="ho_ten" autocomplete="name">
            <label for="sdt">Số điện thoại</label>
            <input id="sdt" name="so_dien_thoai" type="tel" inputmode="tel" autocomplete="tel" placeholder="0938 271 645">
          </fieldset>

          <button type="submit">Tiếp tục</button>
        </form>
      `,
      giai_thich: 'Ô nằm trong `fieldset disabled` không gõ được và **không được gửi đi**, kể cả khi đã có chữ. Đó là hành vi có sẵn của HTML. Nhưng nhớ: người dùng mở F12 xoá `disabled` là gõ được. Máy chủ vẫn phải tự quyết định khi nào nhận tên ([[19]] và [[62]]).',
      goi_y: ['Radio chọn sẵn: thêm `checked` vào ô `an-danh`.', '`disabled` là thuộc tính bật/tắt, chỉ cần viết chữ `disabled` trong thẻ mở `<fieldset disabled>`.', 'Mỗi ô trong fieldset thứ hai cần cặp `label for` và `id`.'],
      kiem: [{ co: 'fieldset input[type="radio"][name="cach_gui"]', it_nhat: 2 }, { thuoc_tinh: 'input[value="an-danh"]', ten_tt: 'checked' }, { chu: 'fieldset > legend', co_chu: 'Bạn muốn gửi thế nào?' }, { co: 'fieldset[disabled] input#ho-ten', ten: 'Nhóm “Thông tin liên hệ” có thuộc tính disabled' }, { co: 'label[for="ho-ten"]' }, { co: 'input#ho-ten[name="ho_ten"][autocomplete="name"]' }, { co: 'input#sdt[type="tel"][name="so_dien_thoai"][autocomplete="tel"]' }, { co: 'label[for="sdt"]' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Biểu mẫu web, bài đầu tiên', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Your_first_form', loai: 'bai' },
      { ten: 'MDN: Các kiểu ô input', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input', loai: 'doc' },
      { ten: 'MDN: thuộc tính autocomplete', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete', loai: 'doc' },
      { ten: 'web.dev: khoá học biểu mẫu (Learn Forms)', url: 'https://web.dev/learn/forms', loai: 'bai' },
      { ten: 'Tìm video: “HTML form input label cho người mới”', url: 'https://www.youtube.com/results?search_query=HTML+form+input+label+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi', loai: 'video' }
    ] }
  ]
};
