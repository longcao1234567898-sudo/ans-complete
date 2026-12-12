/* Video phần 5 · JavaScript nền tảng (ngày 27–37) */
window.KB = {
  so: 5, ten: 'JavaScript nền tảng', bia: 3,
  canh: [
    VE.tieuDe({ so: 5, ten: 'JavaScript nền tảng', phu: 'Biến, chuỗi tiếng Việt, hàm, mảng, thời gian, biểu thức chính quy, bộ lọc tin rác.',
      loi: ['Phần 5: JavaScript nền tảng.', 'Biến, chuỗi tiếng Việt, hàm, mảng, thời gian, biểu thức chính quy, và một bộ lọc tin rác tự viết.'] }),

    VE.ma({ tieu: 'Biến và phép so',
      dong: [
        { c: "const ma = 'HT-101';      // không gán lại", danh: 0 },
        { c: 'let soLan = 0;            // gán lại được' },
        { c: '' },
        { c: "'5' == 5                  // true: tự đổi kiểu", buoc: 1, gach: 1 },
        { c: "'5' === 5                 // false: so cả kiểu", buoc: 1, danh: 1 },
        { c: '' },
        { c: "Number('abc')             // NaN", buoc: 2 },
        { c: 'NaN === NaN               // false', buoc: 2, danh: 2 }
      ],
      loi: ['const cho giá trị không gán lại, let cho giá trị đổi được. Bỏ hẳn var.',
        'Luôn so bằng ba dấu bằng: hai dấu bằng tự đổi kiểu và cho kết quả khó lường.',
        'Number của một chữ không phải số ra NaN, giá trị duy nhất không bằng chính nó.'] }),

    VE.haiCot({ tieu: 'Chữ Việt: trông giống, so khác',
      trai: { tieu: 'Dạng tổ hợp (NFD)', mono: true, co: 26, dong: ['"Hoà" = H, o, a, ◌̀', 'length: 4', '=== "Hoà" (NFC) → false'] },
      phai: { tieu: 'Chuẩn hoá NFC', dung: true, mono: true, co: 26, dong: ['s.normalize("NFC")', 'length: 3', '=== → true'] },
      loi: ['Chữ Việt có hai cách ghi: một ký tự dựng sẵn, hoặc chữ gốc cộng dấu tổ hợp.',
        'Hai cách hiện y hệt nhau trên màn hình, nhưng so bằng ba dấu bằng thì khác.',
        'Chuẩn hoá về NFC trước khi so, trước khi tìm, trước khi băm.'] }),

    VE.ma({ tieu: 'Hàm, mảng, biểu thức chính quy',
      dong: [
        { c: "const NHOM = ['to_giac', 'phan_anh', 'kien_nghi'];" },
        { c: 'const hopLe = (nhom) => NHOM.includes(nhom);', danh: 0 },
        { c: '' },
        { c: "const moi = ds.filter((h) => h.trang_thai === 'moi');", buoc: 1, danh: 1 },
        { c: 'const ma = moi.map((h) => h.ma);', buoc: 1 },
        { c: '' },
        { c: 'const SDT = /^0[35789]\\d{8}$/;      // từ đầu tới cuối', buoc: 2, danh: 2 }
      ],
      loi: ['Hàm nhận tham số, trả kết quả. Hàm thuần không đụng gì bên ngoài nên rất dễ kiểm thử.',
        'Mảng có includes, filter, map: kiểm theo danh sách được phép, lọc, rồi biến đổi.',
        'Biểu thức chính quy mô tả cái được phép, neo từ đầu tới cuối chuỗi, không thừa ký tự nào.'] }),

    VE.ds({ tieu: 'Thời gian và giới hạn',
      muc: ['Lưu mốc thời gian theo UTC, đổi sang giờ Việt Nam khi hiển thị.', 'Tháng trong Date đếm từ 0: tháng 12 là 11.', 'Cửa sổ thời gian: đếm số lần gửi trong một khoảng gần nhất.', 'Vòng lặp nào cũng có điểm dừng, giới hạn nào cũng có trần.'],
      loi: ['Thời gian là chỗ hay sai nhất.',
        'Lưu mốc theo UTC, chỉ đổi sang giờ Việt Nam lúc hiển thị.',
        'Tháng trong Date đếm từ 0, nên tháng 12 là số 11.',
        'Giới hạn gửi tin đếm trong một cửa sổ thời gian, chẳng hạn mười phút gần nhất.',
        'Vòng lặp nào cũng phải có điểm dừng, giới hạn nào cũng phải có trần.'] }),

    VE.soDo({ tieu: 'Bộ lọc tin mini',
      nut: [
        { id: 'a', x: 175, y: 300, w: 190, chu: 'Chuẩn hoá', phu: 'NFC, bỏ dấu' },
        { id: 'b', x: 405, y: 300, w: 190, chu: 'Gõ bừa?', phu: 'chuỗi vô nghĩa', buoc: 1 },
        { id: 'c', x: 635, y: 300, w: 190, chu: 'Trùng?', phu: 'độ giống', buoc: 1 },
        { id: 'd', x: 865, y: 300, w: 190, chu: 'Từ cấm?', phu: 'theo ranh giới từ', buoc: 1 },
        { id: 'e', x: 1095, y: 300, w: 190, chu: 'Kết luận', phu: 'nhiều dấu hiệu', buoc: 2, mau: '#0a7449' }
      ],
      noi: [{ tu: 'a', den: 'b', buoc: 1 }, { tu: 'b', den: 'c', buoc: 1 }, { tu: 'c', den: 'd', buoc: 1 }, { tu: 'd', den: 'e', buoc: 2 }],
      goi: [{ qua: ['a', 'b', 'c', 'd', 'e'], buoc: 1, dai: 5, chu: 'tin' }],
      ghi: [{ chu: '“bổ sung” không được coi là có chữ “súng”', x: 640, y: 450, buoc: 1, mau: '#5d5478' }],
      loi: ['Cuối phần, ta ghép tất cả thành một bộ lọc tin mini.',
        'Chuẩn hoá trước, rồi kiểm gõ bừa, kiểm trùng bằng độ giống, kiểm từ khoá theo ranh giới từ.',
        'Nhiều dấu hiệu cộng lại mới kết luận; một dấu hiệu lẻ thì chưa đủ.',
        'Mọi ý của video này đều có trong bài đọc từ ngày 27 tới ngày 37.'] })
  ]
};
