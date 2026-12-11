'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 5,
  muc_tieu: [
    'Đọc được một yêu cầu HTTP: phương thức, đường dẫn, tiêu đề, thân',
    'Đọc được một phản hồi HTTP và hiểu các mã trạng thái hay gặp: 200, 201, 400, 401, 403, 404, 429, 500',
    'Biết JSON là định dạng dữ liệu mà giao diện và máy chủ dùng để nói chuyện',
    'Tự gửi yêu cầu GET và POST tới một máy chủ tập bằng `fetch`'
  ],
  hoc: [
    { k: 'p', t: 'Đến giờ ta đã có địa chỉ (IP), tên (tên miền) và cách tìm đường (DNS). Hôm nay là **nội dung lá thư**: trình duyệt và máy chủ viết cho nhau những gì. Ngôn ngữ chung của hai bên là **HTTP** (HyperText Transfer Protocol, giao thức truyền siêu văn bản). Mỗi lần nói chuyện gồm đúng một **yêu cầu** (request) đi và một **phản hồi** (response) về.' },
    { k: 'h', t: 'Một yêu cầu trông như thế nào' },
    { k: 'p', t: 'HTTP thật ra là chữ thường. Đây là yêu cầu mà trang Gửi phản ánh gửi lên máy chủ tập của khoá học:' },
    { k: 'ma', ngon: 'text', ten: 'yêu cầu', t: ma`
      POST /api/submissions HTTP/1.1
      Host: api.example.com
      Content-Type: application/json
      Content-Length: 120

      {"loai":"phan-anh","noi_dung":"Đèn đường hẻm 12 hỏng nhiều ngày, buổi tối rất tối.","an_danh":true}
    ` },
    { k: 'ds', t: [
      '**Dòng đầu**: phương thức (`POST`), đường dẫn (`/api/submissions`), phiên bản HTTP.',
      '**Tiêu đề** (header): mỗi dòng một cặp `Tên: giá trị`. `Host` cho biết hỏi tên miền nào, `Content-Type` cho biết thân viết bằng định dạng gì, `Content-Length` cho biết thân dài bao nhiêu **byte**. Byte chứ không phải ký tự, như ở [[2]]: thân dưới đây có 99 ký tự nhưng tốn 120 byte vì chữ có dấu.',
      '**Một dòng trống**, rồi tới **thân** (body): dữ liệu gửi kèm. Yêu cầu `GET` thường không có thân.'
    ] },
    { k: 'p', t: 'Thân ở trên viết bằng **JSON** (JavaScript Object Notation): các cặp `"tên": giá trị` đặt trong ngoặc nhọn, chữ đặt trong nháy kép, đúng/sai viết `true`/`false`. JSON dễ đọc với người và dễ xử lý với máy, nên gần như mọi trang web hiện đại dùng nó.' },
    { k: 'h', t: 'Phương thức: muốn làm gì' },
    { k: 'bang', dau: ['Phương thức', 'Nghĩa', 'Ví dụ'],
      dong: [
        ['`GET`', 'Lấy dữ liệu, không thay đổi gì', 'Xem trạng thái một mã tra cứu'],
        ['`POST`', 'Gửi dữ liệu mới', 'Gửi một phản ánh'],
        ['`PUT` / `PATCH`', 'Sửa dữ liệu đã có (thay cả / sửa một phần)', 'Cán bộ đổi trạng thái hồ sơ'],
        ['`DELETE`', 'Xoá', 'Người dân yêu cầu xoá thông tin liên hệ']
      ] },
    { k: 'h', t: 'Phản hồi và mã trạng thái' },
    { k: 'ma', ngon: 'text', ten: 'phản hồi', t: ma`
      HTTP/1.1 201 Created
      Content-Type: application/json; charset=utf-8

      {"ma_tra_cuu":"K7M2QX","trang_thai":"moi"}
    ` },
    { k: 'p', t: 'Dòng đầu của phản hồi có **mã trạng thái**, một số có ba chữ số nói kết quả. Chữ số đầu cho biết nhóm: **2xx** là thành công, **4xx** là lỗi phía người gửi (gửi sai, thiếu quyền, gửi quá nhiều), **5xx** là lỗi phía máy chủ.' },
    { k: 'bang', dau: ['Mã', 'Tên', 'Khi nào dự án của bạn trả mã này'],
      dong: [
        ['200', 'OK', 'Tra cứu thành công; gửi lại đúng lá thư vừa gửi (không tạo hồ sơ trùng)'],
        ['201', 'Created', 'Tạo xong một phản ánh mới, trả kèm mã tra cứu'],
        ['400', 'Bad Request', 'Dữ liệu sai: nội dung trống, quá ngắn, số điện thoại sai dạng'],
        ['401', 'Unauthorized', 'Chưa đăng nhập, hoặc vé đăng nhập hết hạn'],
        ['403', 'Forbidden', 'Đã đăng nhập nhưng **không có quyền**, ví dụ cán bộ xem hồ sơ không phải mình phụ trách'],
        ['404', 'Not Found', 'Không có mã tra cứu này, hoặc sai đường dẫn'],
        ['429', 'Too Many Requests', 'Gửi quá nhanh, quá nhiều: lớp chống spam'],
        ['500', 'Internal Server Error', 'Máy chủ gặp sự cố bất ngờ']
      ] },
    { k: 'p', t: 'Hãy thử gửi vài lá thư và xem mã trả về trong bản thử dưới đây. Bấm gửi liên tục để gặp mã 429, hoặc tắt mạng giả để thấy yêu cầu không đi được tới đâu.' },
    { k: 'widget', ten: 'mo-phong-gui' },
    { k: 'p', t: 'HTTP còn một đặc điểm quan trọng: nó **không có trí nhớ** (stateless). Mỗi yêu cầu đứng riêng; máy chủ không tự biết yêu cầu này và yêu cầu trước có cùng một người hay không. Muốn “nhớ” một cán bộ đã đăng nhập, trình duyệt phải gửi kèm một **vé** trong mỗi yêu cầu, thường là cookie hoặc tiêu đề `Authorization`. Ngày 63 sẽ học cách làm vé an toàn.' },
    { k: 'du-an', t: 'Máy chủ tập của khoá học đơn giản hoá cho dễ học: đường dẫn tra cứu là `/api/tra-cuu/:ma`, lỗi trả về dạng `{ "loi": "…" }`. Dự án thật của bạn dùng tên tiếng Anh: gửi phản ánh là `POST /api/submissions` (tệp `server/src/routes/submissions.js`, trả `201` kèm `trackingCode`), tra cứu là `GET /api/tracking/:code`, lỗi trả về dạng `{ "error": "…" }`. Ý tưởng giống hệt nhau.' },
    { k: 'h', t: 'Gửi yêu cầu bằng JavaScript' },
    { k: 'p', t: 'Trong trình duyệt, lệnh `fetch` gửi một yêu cầu HTTP. Vì phải chờ mạng, ta viết `await` trước nó, nghĩa là “chờ có kết quả rồi mới đi tiếp”. Ngày 40 sẽ học kỹ chuyện chờ đợi này; hôm nay chỉ cần chép đúng mẫu:' },
    { k: 'ma', ngon: 'js', t: ma`
      const phanHoi = await fetch('/api/thong-ke');   // gửi GET, chờ phản hồi
      console.log(phanHoi.status);                     // mã trạng thái: 200
      const duLieu = await phanHoi.json();             // đọc thân JSON thành đối tượng
      console.log(duLieu.tong);                        // lấy một trường trong đó
    ` },
    { k: 'meo', t: 'Mở công cụ cho nhà phát triển của trình duyệt (phím **F12**, thẻ **Network**) rồi tải lại một trang bất kỳ. Mỗi dòng là một yêu cầu HTTP; bấm vào một dòng để xem đủ phương thức, mã trạng thái, tiêu đề và thân. Đây là công cụ bạn sẽ dùng nhiều nhất khi gỡ lỗi web.' }
  ],
  lam: [
    { k: 'thu', id: '5t', loai: 'js',
      de: 'Máy chủ tập có đường dẫn `GET /api/tin-tuc` trả về danh sách tin. Hãy gửi yêu cầu, in ra **mã trạng thái**, rồi in ra **số tin** trong danh sách (danh sách có thuộc tính `.length` giống chuỗi).\n\nCuối cùng, gửi thêm yêu cầu tới một đường dẫn không tồn tại, `/api/khong-co`, và in ra mã trạng thái của nó.',
      mau: ma`
        const phanHoi = await fetch('/api/tin-tuc');
        // in mã trạng thái
        // đọc thân JSON, in số tin
        // gửi tới /api/khong-co, in mã trạng thái
      `,
      giai: ma`
        const phanHoi = await fetch('/api/tin-tuc');
        console.log(phanHoi.status);
        const danhSach = await phanHoi.json();
        console.log(danhSach.length);
        const sai = await fetch('/api/khong-co');
        console.log(sai.status);
      `,
      giai_thich: 'Ba dòng in ra là 200, 3 và 404. Mã 404 cho biết đường dẫn không có trên máy chủ, dù máy chủ vẫn chạy bình thường.',
      goi_y: ['Mã trạng thái: `phanHoi.status`.', 'Đọc thân: `const danhSach = await phanHoi.json();` rồi in `danhSach.length`.', 'Yêu cầu thứ hai viết y hệt dòng đầu, chỉ đổi đường dẫn và tên biến.'],
      kiem: [{ log: '200' }, { log: '3' }, { log: '404' }] },
    { k: 'thu', id: '5t2', loai: 'js',
      de: 'Gửi một phản ánh bằng `POST`. Mã mẫu đã có sẵn khung yêu cầu; bạn cần điền **phương thức**, và **thân** là chuỗi JSON tạo bằng `JSON.stringify(...)` từ đối tượng `thu`.\n\nIn ra mã trạng thái (mong đợi 201) và **độ dài** của mã tra cứu nhận được (mong đợi 6). Sau đó gửi thêm một lá thư có nội dung chỉ 3 ký tự `"Hỏi"` và in ra mã trạng thái cùng thông báo lỗi `loi` mà máy chủ trả về.',
      mau: ma`
        const thu = { loai: 'phan-anh', noi_dung: 'Nắp cống bị mất trước số nhà 40.', an_danh: true };
        const phanHoi = await fetch('/api/submissions', {
          method: '...',
          headers: { 'Content-Type': 'application/json' },
          body: '...'
        });
        console.log(phanHoi.status);
      `,
      giai: ma`
        const thu = { loai: 'phan-anh', noi_dung: 'Nắp cống bị mất trước số nhà 40.', an_danh: true };
        const phanHoi = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(thu)
        });
        console.log(phanHoi.status);
        const ketQua = await phanHoi.json();
        console.log(ketQua.ma_tra_cuu.length);

        const ngan = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loai: 'phan-anh', noi_dung: 'Hỏi', an_danh: true })
        });
        console.log(ngan.status);
        console.log((await ngan.json()).loi);
      `,
      giai_thich: 'Lá thư hợp lệ nhận 201 và một mã 6 ký tự. Lá thư quá ngắn nhận 400 cùng câu giải thích. Máy chủ **không tin** giao diện: dù ô nhập trên trang có chặn sẵn, máy chủ vẫn tự kiểm lại.',
      goi_y: ['`method: \'POST\'`', '`body: JSON.stringify(thu)` biến đối tượng thành chuỗi JSON.', 'Đọc thân: `const ketQua = await phanHoi.json();` rồi in `ketQua.ma_tra_cuu.length`.', 'Lá thư thứ hai: chép lại cả khối `fetch`, đổi tên biến và nội dung thành `\'Hỏi\'`.'],
      kiem: [{ log: '201' }, { log: '6' }, { log: '400' }, { log_co: 'ít nhất 10 ký tự' }] },
    { k: 'may', tieu: 'Nhìn tận mắt các yêu cầu HTTP', buoc: [
      'Mở một trang web bất kỳ trên máy tính (ví dụ trang tin tức bạn hay đọc).',
      'Nhấn **F12** (macOS: Cmd + Option + I), chọn thẻ **Network**, rồi nhấn F5 để tải lại trang.',
      'Đếm sơ bộ: một trang tải bao nhiêu yêu cầu? Tìm cột **Status**: có mã nào khác 200 không?',
      'Bấm vào dòng đầu tiên (thường là chính trang HTML). Xem mục **Headers**: tìm phương thức, mã trạng thái, và tiêu đề `content-type`.'
    ] },
    { k: 'tu-luan', id: '5-401-403', de: 'Một cán bộ đã đăng nhập, cố mở hồ sơ không thuộc khu vực mình phụ trách. Máy chủ nên trả 401 hay 403? Giải thích sự khác nhau giữa hai mã, và vì sao kiểm quyền này phải làm ở **máy chủ** chứ không chỉ ẩn nút trên giao diện.',
      goi_y: 'Ý đúng: 403 vì đã biết là ai (đã đăng nhập) nhưng không có quyền; 401 dành cho chưa đăng nhập hoặc vé hỏng. Kiểm ở máy chủ vì giao diện chạy trên máy người dùng, ai cũng có thể tự gửi yêu cầu HTTP bỏ qua giao diện; mối đe doạ “cán bộ tha hoá tra hồ sơ không phụ trách” chỉ chặn được ở máy chủ. Thêm điểm nếu nhắc luật “Kiểm ở backend, luôn luôn”.' }
  ],
  kiem: [
    { id: '5a', hoi: 'Người dân gửi một phản ánh mới. Yêu cầu đó nên dùng phương thức nào?', chon: ['GET', 'DELETE', 'PATCH', 'POST'], dung: 3, giai: 'POST dùng để gửi dữ liệu mới. GET chỉ lấy dữ liệu; PATCH sửa dữ liệu đã có; DELETE xoá.' },
    { id: '5b', hoi: 'Máy chủ trả mã 429. Điều đó có nghĩa là gì?', chon: ['Máy chủ bị hỏng', 'Người gửi gửi quá nhiều, quá nhanh nên tạm bị từ chối', 'Không tìm thấy trang', 'Người gửi chưa đăng nhập'], dung: 1, giai: '429 Too Many Requests: lớp chống spam đang hãm tốc độ. Lỗi do phía gửi (nhóm 4xx), không phải máy chủ hỏng.' },
    { id: '5c', hoi: 'Trong một yêu cầu HTTP, thân (body) nằm ở đâu?', chon: ['Sau một dòng trống, bên dưới các tiêu đề', 'Ngay trên dòng đầu tiên', 'Bên trong địa chỉ URL', 'Trong tiêu đề `Host`'], dung: 0, giai: 'Thứ tự là: dòng đầu, các tiêu đề, một dòng trống, rồi tới thân.' },
    { id: '5d', hoi: '“HTTP không có trí nhớ (stateless)” nghĩa là gì?', chon: ['Máy chủ không lưu được dữ liệu vào ổ cứng', 'Trình duyệt quên trang sau khi đóng', 'Mỗi yêu cầu đứng riêng; muốn máy chủ biết “vẫn là người đó” thì phải gửi kèm vé mỗi lần', 'Yêu cầu bị xoá ngay sau khi gửi'], dung: 2, giai: 'Máy chủ không tự nối các yêu cầu với nhau. Vé đăng nhập (cookie, tiêu đề Authorization) phải đi kèm từng yêu cầu.' }
  ],
  them: [
    { k: 'thu', id: '5u', loai: 'js', cao: true,
      de: 'Thử thách: máy chủ tập chỉ cho gửi **3 lá thư mỗi phút**. Viết mã gửi liền **4** lá thư hợp lệ và in ra mã trạng thái của từng lá. Lá thứ tư phải nhận 429. In thêm giá trị tiêu đề `retry-after` của lá thứ tư bằng `phanHoi.headers.get(\'retry-after\')`.',
      mau: ma`
        const thu = { loai: 'gop-y', noi_dung: 'Nên có số trực ban ghi rõ trên trang chủ.', an_danh: true };
        // gửi 4 lần, in mã trạng thái mỗi lần
      `,
      giai: ma`
        const thu = { loai: 'gop-y', noi_dung: 'Nên có số trực ban ghi rõ trên trang chủ.', an_danh: true };
        const tuyChon = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(thu) };
        console.log((await fetch('/api/submissions', tuyChon)).status);
        console.log((await fetch('/api/submissions', tuyChon)).status);
        console.log((await fetch('/api/submissions', tuyChon)).status);
        const lan4 = await fetch('/api/submissions', tuyChon);
        console.log(lan4.status);
        console.log(lan4.headers.get('retry-after'));
      `,
      giai_thich: 'Gom tuỳ chọn vào một biến để khỏi chép lại. Ba lá đầu nhận 201, lá thứ tư nhận 429 kèm `retry-after: 60`, tức “thử lại sau 60 giây”. Ngày 29 sẽ học vòng lặp để khỏi viết bốn lần.',
      goi_y: ['Gom `{ method, headers, body }` vào một biến `tuyChon` rồi dùng lại.', '`(await fetch(\'/api/submissions\', tuyChon)).status` gửi và lấy mã trong một dòng.'],
      kiem: [{ log: '201' }, { log: '429' }, { log: '60' }, { log_so: 5 }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Tổng quan về HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', loai: 'doc' },
      { ten: 'MDN: Danh sách mã trạng thái HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', loai: 'doc' },
      { ten: 'MDN: JSON', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/JSON', loai: 'doc' },
      { ten: 'Tìm video: “HTTP request response là gì”', url: 'https://www.youtube.com/results?search_query=HTTP+request+response+l%C3%A0+g%C3%AC', loai: 'video' }
    ] }
  ]
};
