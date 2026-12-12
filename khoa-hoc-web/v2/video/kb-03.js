/* Video phần 3 · HTML: bộ khung của trang (ngày 15–21) */
window.KB = {
  so: 3, ten: 'HTML: bộ khung của trang', bia: 3,
  canh: [
    VE.tieuDe({ so: 3, ten: 'HTML: bộ khung của trang', phu: 'Thẻ có nghĩa, biểu mẫu có nhãn, dữ liệu người dùng luôn là chữ.',
      loi: ['Phần 3: HTML, bộ khung của trang.', 'Thẻ có nghĩa, biểu mẫu có nhãn, và dữ liệu người dùng luôn là chữ, không phải mã.'] }),

    VE.ma({ tieu: 'Thẻ lồng nhau thành cây',
      dong: [
        { c: '<main>' },
        { c: '  <h1>Gửi phản ánh</h1>', danh: 1 },
        { c: '  <form>', buoc: 0 },
        { c: '    <label for="nd">Nội dung</label>', buoc: 2, danh: 2 },
        { c: '    <textarea id="nd" name="noiDung" required></textarea>', buoc: 2, danh: 2 },
        { c: '    <button type="submit">Gửi</button>', buoc: 1, danh: 1 },
        { c: '  </form>' },
        { c: '</main>' }
      ],
      loi: ['Một thẻ gồm thẻ mở, nội dung, thẻ đóng. Thẻ lồng nhau thành một cây.',
        'Dùng đúng thẻ cho đúng việc: main cho phần chính, h1 cho tiêu đề, button cho nút bấm.',
        'Mỗi ô nhập cần một nhãn gắn đúng for, để máy đọc màn hình nói được ô đó dùng làm gì.'] }),

    VE.ds({ tieu: 'Trợ năng: ai cũng dùng được',
      muc: ['Máy đọc màn hình đi theo cây phần tử và các vùng mốc.', 'Ảnh có alt mô tả; ảnh trang trí để alt rỗng.', 'Chỗ bấm đủ to, không cấm phóng to.', 'Thông báo “Đã gửi” nằm trong vùng aria-live để được đọc to.'],
      loi: ['Trợ năng là để mọi người dùng được trang, kể cả người khiếm thị và người lớn tuổi.',
        'Máy đọc màn hình đi theo cây phần tử và các vùng mốc như main, nav.',
        'Ảnh cần chữ mô tả trong alt; ảnh chỉ để trang trí thì để alt rỗng.',
        'Chỗ bấm đủ to cho ngón tay, và đừng cấm người dùng phóng to.',
        'Thông báo như “Đã gửi” đặt trong vùng aria-live để được đọc to.'] }),

    VE.haiCot({ tieu: 'XSS: dữ liệu bị coi là mã',
      trai: { tieu: 'Coi là HTML', mono: true, co: 24, dong: ['noiDung = "<img src=x onerror=…>"', 'o.innerHTML = noiDung', '→ mã chạy trên máy cán bộ'] },
      phai: { tieu: 'Coi là chữ', dung: true, mono: true, co: 24, dong: ['o.textContent = noiDung', '→ hiện nguyên văn,', '   không chạy gì'] },
      loi: ['Nguy hiểm lớn nhất của một trang là XSS: chèn mã chạy được vào nội dung người khác xem.',
        'Tin phản ánh có thể chứa thẻ HTML. Đổ thẳng vào trang là mã chạy trên máy cán bộ.',
        'Gán bằng textContent thì trình duyệt hiện nguyên văn, không chạy gì.'] }),

    VE.ds({ tieu: 'Tiêu đề bảo mật: máy chủ dặn trình duyệt', co: 30,
      muc: ['CSP: chỉ chạy script từ nguồn được phép.', 'X-Content-Type-Options: nosniff, không đoán kiểu tệp.', 'Referrer-Policy: không gửi đường dẫn đầy đủ sang trang khác.', 'Permissions-Policy: tắt máy ảnh, micro, vị trí khi không cần.'],
      loi: ['Máy chủ còn gửi kèm các tiêu đề bảo mật để trình duyệt tự vệ.',
        'CSP liệt kê nguồn được chạy script, chặn phần lớn mã chèn vào trang.',
        'nosniff bảo trình duyệt đừng tự đoán kiểu tệp.',
        'Referrer-Policy không để đường dẫn đầy đủ lộ sang trang khác.',
        'Permissions-Policy tắt những quyền trang không dùng tới.'] }),

    VE.luat({ chu: 'Kiểm ở backend, luôn luôn.', nguon: 'Luật 2, CLAUDE.md',
      loi: ['Biểu mẫu có required, có pattern, nhưng người gửi có thể bỏ qua trang, gửi thẳng tới máy chủ.',
        'Kiểm ở trang chỉ để báo lỗi sớm. Mọi ý của video này có trong bài đọc ngày 15 tới 21.'] })
  ]
};
