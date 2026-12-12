/* Video phần 10 · Hệ thống thật: bảo vệ người tố giác (ngày 75–90) */
window.KB = {
  so: 10, ten: 'Hệ thống thật: bảo vệ người tố giác', bia: 3,
  canh: [
    VE.tieuDe({ so: 10, ten: 'Hệ thống thật: bảo vệ người tố giác', phu: 'Mỗi ngày một lớp bảo vệ, ghép lại thành đường đi của một tin tố giác.',
      loi: ['Phần 10: hệ thống thật, bảo vệ người tố giác.', 'Mười sáu ngày, mỗi ngày một lớp bảo vệ, ghép lại thành đường đi của một tin tố giác.'] }),

    VE.soDo({ tieu: 'Các trạm của một tin tố giác',
      nut: [
        { id: 'a', x: 260, y: 210, w: 260, chu: 'Gửi lại?', phu: 'cùng mã: trả đơn cũ' },
        { id: 'b', x: 640, y: 210, w: 260, chu: 'Vé vào cửa', phu: 'không phải người máy', buoc: 1 },
        { id: 'c', x: 1020, y: 210, w: 260, chu: 'Kiểm dữ liệu', phu: '400 khi sai', buoc: 1 },
        { id: 'd', x: 1020, y: 430, w: 260, chu: 'Giới hạn', phu: 'đếm atomic', buoc: 1 },
        { id: 'e', x: 640, y: 430, w: 260, chu: 'Mã hoá danh tính', phu: 'AES-256-GCM', buoc: 2 },
        { id: 'f', x: 260, y: 430, w: 260, chu: 'Lưu', phu: 'trả mã tra cứu', buoc: 2, mau: '#0a7449' }
      ],
      noi: [{ tu: 'a', den: 'b', buoc: 1 }, { tu: 'b', den: 'c', buoc: 1 }, { tu: 'c', den: 'd', buoc: 1 }, { tu: 'd', den: 'e', buoc: 2 }, { tu: 'e', den: 'f', buoc: 2 }],
      goi: [{ qua: ['a', 'b', 'c', 'd', 'e', 'f'], buoc: 2, dai: 5, chu: 'tin' }],
      ghi: [{ chu: 'thiếu khoá → 503, không lưu chữ trần', x: 640, y: 548, buoc: 3 }],
      loi: ['Một tin tố giác đi qua nhiều trạm trên máy chủ.',
        'Rẻ trước, đắt sau: kiểm vé và dữ liệu trước, rồi mới tốn hạn mức.',
        'Danh tính được mã hoá bằng AES-256-GCM trước khi lưu.',
        'Thiếu khoá thì trả 503 và để người dân chọn gửi ẩn danh, không bao giờ lưu chữ trần.'] }),

    VE.ds({ tieu: 'Các lớp bảo vệ', co: 29,
      muc: ['Băm có khoá: HMAC cộng pepper, lưu dấu mà không lưu thật.', 'Mã PIN băm bằng scrypt; đếm lần sai theo chính hồ sơ.', 'Tin rác bị chặn ngầm theo mã thiết bị; không khoá IP.', 'Tố giác cán bộ được gắn cờ mật ngay khi lưu.', 'Mở danh tính thì ghi nhật ký trước; không ghi được thì không mở.'],
      loi: ['Các lớp bảo vệ chính của phần này.',
        'Băm có khoá: HMAC cộng pepper, để lưu dấu của số điện thoại mà không lưu số thật.',
        'Mã PIN băm bằng scrypt, và lần đoán sai đếm theo chính hồ sơ, vì kẻ dò đổi IP liên tục.',
        'Tin rác bị chặn ngầm theo mã thiết bị; không khoá IP vì cả nghìn người dùng chung một IP.',
        'Tin tố giác chính cán bộ được gắn cờ mật ngay khi lưu.',
        'Ai mở danh tính thì nhật ký ghi trước; không ghi được thì không mở.'] }),

    VE.soDo({ tieu: 'Hai máy chủ tách nhau',
      nut: [
        { id: 'dan', x: 190, y: 210, w: 220, chu: 'Người dân', phu: 'Internet' },
        { id: 'ng', x: 490, y: 210, w: 220, chu: 'Nginx', phu: 'HTTPS, tường lửa' },
        { id: 'ck', x: 810, y: 210, w: 260, chu: 'Máy chủ công khai', phu: 'không có mã quản trị', buoc: 1 },
        { id: 'cb', x: 190, y: 440, w: 220, chu: 'Cán bộ', phu: 'mạng cơ quan', buoc: 2 },
        { id: 'mcb', x: 810, y: 440, w: 260, chu: 'Máy chủ cán bộ', phu: 'chỉ nghe nội bộ', buoc: 2, mau: '#cc1b39' },
        { id: 'db', x: 1140, y: 325, w: 180, chu: 'MySQL', buoc: 1, mau: '#0a7449' }
      ],
      noi: [{ tu: 'dan', den: 'ng', buoc: 0 }, { tu: 'ng', den: 'ck', buoc: 1 }, { tu: 'ck', den: 'db', buoc: 1 }, { tu: 'cb', den: 'mcb', buoc: 2, mau: '#cc1b39' }, { tu: 'mcb', den: 'db', buoc: 2, mau: '#cc1b39' }],
      loi: ['Khi triển khai, máy chủ công khai và máy chủ cán bộ tách hẳn nhau.',
        'Máy chủ công khai không có mã quản trị; dò đồ thị nạp mô-đun là chứng minh được điều đó.',
        'Máy chủ cán bộ chỉ nghe trong mạng nội bộ; tường lửa chỉ mở những cổng cần thiết.'] }),

    VE.haiCot({ tieu: 'Vá lỗ hổng cũng có quy trình',
      trai: { tieu: 'Tự chấm bài mình', dong: ['Phiên vừa vá tự kết luận “xong”', '“Toàn bộ test đã pass”', 'Sửa test cho khớp mã'] },
      phai: { tieu: 'Kiểm độc lập', dung: true, dong: ['Test đỏ trước khi vá, xanh sau khi vá', 'Phiên RETEST mới chạy lại kịch bản gốc', 'Một bug một commit'] },
      loi: ['Sửa một lỗ hổng cũng có quy trình riêng.',
        'Phiên vừa vá đang cần chứng minh mình đúng, nên đọc bản vá của chính nó một cách khoan dung.',
        'Vì vậy test phải đỏ trước khi vá, và một phiên mới kiểm độc lập.'] }),

    VE.luat({ co: 42, chu: 'Khi phân vân giữa hai phương án, luôn chọn phương án bảo vệ người tố giác — kể cả khi đó là để hệ thống từ chối phục vụ thay vì âm thầm chạy sai.', nguon: 'CLAUDE.md của dự án',
      loi: ['Nếu chỉ giữ một câu của cả khoá học, hãy giữ câu này.',
        'Mọi ý của video này đều có trong bài đọc từ ngày 75 tới ngày 90.',
        'Chúc bạn giữ an toàn cho những người dám lên tiếng.'] })
  ]
};
