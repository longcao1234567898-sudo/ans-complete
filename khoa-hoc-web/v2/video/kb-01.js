/* Video phần 1 · Web chạy thế nào (ngày 1–8) */
window.KB = {
  so: 1, ten: 'Web chạy thế nào', bia: 3,
  canh: [
    VE.tieuDe({ so: 1, ten: 'Web chạy thế nào', phu: 'Đường đi của một lá thư phản ánh, từ điện thoại người dân tới máy cán bộ.',
      loi: ['Phần 1: web chạy thế nào.', 'Ta theo một lá thư phản ánh, từ lúc bà con bấm Gửi tới lúc cán bộ mở ra đọc.'] }),

    VE.soDo({ tieu: 'Một lá thư đi qua nhiều máy',
      nut: [
        { id: 'dt', x: 205, y: 330, w: 200, chu: 'Điện thoại', phu: 'trình duyệt' },
        { id: 'r', x: 495, y: 330, w: 200, chu: 'Bộ định tuyến', phu: 'Wi-Fi ở nhà', buoc: 1 },
        { id: 'net', x: 785, y: 330, w: 200, chu: 'Internet', phu: 'máy nhà mạng', buoc: 1 },
        { id: 'mc', x: 1075, y: 330, w: 200, chu: 'Máy chủ', phu: '203.0.113.10', buoc: 3 }
      ],
      noi: [{ tu: 'dt', den: 'r', buoc: 1 }, { tu: 'r', den: 'net', buoc: 1 }, { tu: 'net', den: 'mc', buoc: 3 }],
      goi: [{ qua: ['dt', 'r', 'net', 'mc'], buoc: 2, dai: 4 }],
      ghi: [{ chu: 'gói tin = phong bì có địa chỉ IP gửi và nhận', x: 640, y: 470, buoc: 2, mau: '#5b2dc9' }],
      loi: ['Bấm Gửi, điện thoại chia lá thư thành nhiều gói tin nhỏ.',
        'Gói đi qua bộ định tuyến ở nhà, rồi qua nhiều máy của nhà mạng.',
        'Mỗi gói mang địa chỉ IP nơi gửi và nơi nhận, như một phong bì có ghi địa chỉ.',
        'Tới máy chủ, các gói được ghép lại thành lá thư ban đầu.'] }),

    VE.soDo({ tieu: 'Tên miền và DNS',
      nut: [
        { id: 'dt', x: 260, y: 330, w: 240, chu: 'Điện thoại', phu: 'biết: example.com' },
        { id: 'dns', x: 1000, y: 230, w: 240, chu: 'DNS', phu: 'danh bạ của Internet', buoc: 1 },
        { id: 'mc', x: 1000, y: 450, w: 240, chu: 'Máy chủ', phu: '203.0.113.10', buoc: 2 }
      ],
      noi: [{ tu: 'dt', den: 'dns', chu: 'example.com là IP nào?', buoc: 1, dy: -26 }, { tu: 'dt', den: 'mc', chu: 'gửi tới 203.0.113.10', buoc: 2, mau: '#0a7449', dy: 30 }],
      ghi: [{ chu: 'TTL: nhớ tạm kết quả một lúc', x: 300, y: 450, buoc: 2, mau: '#5d5478' }],
      loi: ['Nhưng điện thoại chỉ biết tên miền, chẳng hạn example.com.',
        'Nó hỏi DNS, giống tra danh bạ, để đổi tên miền ra địa chỉ IP.',
        'Kết quả được nhớ tạm một lúc, gọi là TTL, nên lần sau không phải hỏi lại.'] }),

    VE.ma({ tieu: 'Lá thư viết theo HTTP',
      dong: [
        { c: 'POST /api/submissions HTTP/1.1', danh: 0, ghi: 'dòng đầu', ghiBuoc: 0 },
        { c: 'Host: example.com', buoc: 1, ghi: 'tiêu đề', ghiBuoc: 1 },
        { c: 'Content-Type: application/json', buoc: 1 },
        { c: '', buoc: 1, ghi: 'dòng trống', ghiBuoc: 1 },
        { c: '{"noiDung": "Đèn đường hẻm 4 hỏng ba tuần nay"}', buoc: 1, ghi: 'thân', ghiBuoc: 1 },
        { c: '', buoc: 2 },
        { c: 'HTTP/1.1 201 Created', buoc: 2, danh: 2, mau: '#55d6a0', ghi: 'phản hồi', ghiBuoc: 2 }
      ],
      loi: ['Lá thư viết theo HTTP: dòng đầu nói làm gì và ở đâu.',
        'Tiếp theo là các tiêu đề, một dòng trống, rồi thân thư dạng JSON.',
        'Máy chủ trả một mã trạng thái: 201 là đã tạo, 4xx là lỗi phía người gửi, 5xx là lỗi máy chủ.'] }),

    VE.haiCot({ tieu: 'HTTPS che gì, không che gì',
      trai: { tieu: 'Không che được', buoc: 1, dong: ['Bạn đang vào tên miền nào', 'Lúc nào, gửi bao nhiêu byte', 'Máy chủ vẫn đọc được hết thư'] },
      phai: { tieu: 'Che được', dung: true, buoc: 0, dong: ['Nội dung lá thư và các tiêu đề', 'Đường dẫn đầy đủ', 'Không ai sửa được thư dọc đường'] },
      loi: ['HTTPS bọc lá thư trong đường hầm TLS: người dọc đường không đọc được, không sửa được.',
        'Nhưng HTTPS không che việc bạn đang vào tên miền nào, lúc nào, gửi bao nhiêu.',
        'Tới máy chủ thì thư được mở ra. Bảo vệ ở máy chủ là việc của các phần sau.'] }),

    VE.ds({ tieu: 'Ba kiểu người hệ thống phải chống',
      muc: ['Người ngoài muốn đọc trộm danh tính người tố giác.', 'Cán bộ tha hoá dùng tài khoản thật tra hồ sơ mình không phụ trách.', 'Tin rác và người máy làm nghẽn kênh tiếp nhận.'],
      loi: ['Ghép lại, ta biết hệ thống phải chống ba kiểu người.',
        'Người ngoài muốn đọc trộm danh tính người tố giác.',
        'Cán bộ tha hoá dùng tài khoản thật để tra hồ sơ mình không phụ trách.',
        'Và tin rác, người máy làm nghẽn kênh tiếp nhận.'] }),

    VE.luat({ chu: 'Tài sản cần bảo vệ nhất: danh tính người tố giác.', nguon: 'CLAUDE.md của dự án',
      loi: ['Cả khoá học xoay quanh một câu trong CLAUDE.md của dự án.', 'Mọi ý của video này đều có trong bài đọc từ ngày 1 tới ngày 8.'] })
  ]
};
