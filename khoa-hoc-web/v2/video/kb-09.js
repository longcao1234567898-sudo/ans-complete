/* Video phần 9 · Cơ sở dữ liệu MySQL (ngày 67–74) */
window.KB = {
  so: 9, ten: 'Cơ sở dữ liệu MySQL', bia: 3,
  canh: [
    VE.tieuDe({ so: 9, ten: 'Cơ sở dữ liệu MySQL', phu: 'Bảng và kiểu, câu lệnh có tham số, đếm atomic, nâng cấp an toàn.',
      loi: ['Phần 9: cơ sở dữ liệu MySQL.', 'Bảng và kiểu, câu lệnh có tham số, đếm atomic, và nâng cấp an toàn.'] }),

    VE.ma({ tieu: 'Bảng, kiểu, ràng buộc',
      dong: [
        { c: 'CREATE TABLE ho_so (' },
        { c: '  id INT AUTO_INCREMENT PRIMARY KEY,' },
        { c: '  ma CHAR(6) NOT NULL UNIQUE,', buoc: 1, danh: 1 },
        { c: '  noi_dung TEXT NOT NULL,', buoc: 1, danh: 1 },
        { c: '  trang_thai VARCHAR(20) NOT NULL,', buoc: 1 },
        { c: '  deleted_at DATETIME NULL', buoc: 1 },
        { c: ') CHARACTER SET utf8mb4;', buoc: 2, danh: 2 }
      ],
      loi: ['Dữ liệu nằm trong bảng: mỗi cột một kiểu, mỗi dòng một bản ghi.',
        'Ràng buộc như NOT NULL và UNIQUE là lớp chặn cuối khi mã có lỗi.',
        'Bảng mã utf8mb4 để ghi được mọi chữ Việt, kể cả biểu tượng cảm xúc.'] }),

    VE.haiCot({ tieu: 'SQL injection',
      trai: { tieu: 'Ghép chuỗi', mono: true, co: 22, dong: ['"… WHERE ma = \'" + ma + "\'"', "ma = \"' OR '1'='1\"", '→ điều kiện luôn đúng,', '   trả mọi hồ sơ'] },
      phai: { tieu: 'Câu có tham số', dung: true, mono: true, co: 22, dong: ["'… WHERE ma = ?', [ma]", '→ ma chỉ là một giá trị,', '   không bao giờ thành lệnh'] },
      loi: ['Ghép chữ người gửi vào câu SQL là mở cửa cho SQL injection.',
        'Một chuỗi khéo léo biến điều kiện thành luôn đúng, và câu lệnh trả về mọi hồ sơ.',
        'Dấu chấm hỏi chỉ thay giá trị; thư viện tự thoát đúng cách.'] }),

    VE.haiCot({ tieu: 'Đếm giới hạn khi hai yêu cầu cùng tới',
      trai: { tieu: 'Hai bước', mono: true, co: 22, dong: ['SELECT dem … → 2', 'nếu dem < 3: ghi thêm', '→ A và B cùng đọc 2,', '   cùng ghi: vượt trần'] },
      phai: { tieu: 'Một câu', dung: true, mono: true, co: 22, dong: ['UPDATE dem_gioi_han', '  SET dem = dem + 1', ' WHERE khoa = ? AND dem < 3', '→ affectedRows = 0: từ chối'] },
      loi: ['Đếm giới hạn bằng hai bước là hở khi hai yêu cầu chạy song song.',
        'Cả hai cùng đọc số cũ, cùng thấy còn chỗ, cùng ghi thêm.',
        'Gộp kiểm và ghi vào một câu UPDATE có điều kiện, rồi xem affectedRows.'] }),

    VE.ds({ tieu: 'Những nếp khác', co: 30,
      muc: ['ORDER BY chỉ nhận tên cột trong danh sách được phép.', 'Xoá mềm: đánh dấu deleted_at, khôi phục được từ thùng rác.', 'Khoá ngoại giữ dữ liệu giữa các bảng khớp nhau.', 'Tệp nâng cấp chạy lại nhiều lần vẫn an toàn.', 'Bản sao lưu cũng mã hoá, và phải diễn tập khôi phục thật.'],
      loi: ['Vài nếp khác của phần này.',
        'Dấu chấm hỏi không thay được tên cột, nên ORDER BY chỉ nhận cột trong danh sách được phép.',
        'Xoá mềm: đánh dấu deleted_at, khôi phục được từ thùng rác.',
        'Khoá ngoại giữ dữ liệu giữa các bảng luôn khớp nhau.',
        'Tệp nâng cấp cơ sở dữ liệu viết sao cho chạy lại nhiều lần vẫn an toàn.',
        'Bản sao lưu cũng phải mã hoá, và phải diễn tập khôi phục thật.'] }),

    VE.luat({ chu: 'Mọi giới hạn đếm phải atomic.', nguon: 'Luật 6, CLAUDE.md',
      loi: ['Kiểm và ghi phải là một bước không chia cắt được.', 'Mọi ý của video này đều có trong bài đọc từ ngày 67 tới ngày 74.'] })
  ]
};
