/* Video phần 4 · CSS: áo cho trang (ngày 22–26) */
window.KB = {
  so: 4, ten: 'CSS: áo cho trang', bia: 3,
  canh: [
    VE.tieuDe({ so: 4, ten: 'CSS: áo cho trang', phu: 'Màu, chữ, khoảng cách, bố cục, và màn hình điện thoại trước.',
      loi: ['Phần 4: CSS, áo cho trang.', 'Màu, chữ, khoảng cách, bố cục, và một thói quen: làm cho điện thoại 360 px trước.'] }),

    { loi: ['Mỗi phần tử là một hộp, nội dung nằm ở giữa.', 'Bọc ngoài nội dung là đệm, rồi viền, rồi lề.', 'Đặt box-sizing là border-box thì độ rộng đã gồm cả đệm và viền, dễ tính hơn nhiều.'],
      ve: function (t, c) {
        VE.tieuDeCanh('Mô hình hộp', t);
        var lop = [
          { ten: 'lề (margin)', nen: '#fff3c4', vien: '#a88a00', buoc: 1 },
          { ten: 'viền (border)', nen: '#ffe9ed', vien: '#cc1b39', buoc: 1 },
          { ten: 'đệm (padding)', nen: '#dff3e8', vien: '#0a7449', buoc: 1 },
          { ten: 'nội dung', nen: '#ede6ff', vien: '#5b2dc9', buoc: 0 }
        ];
        var x = 240, y = 130, w = 800, h = 420, buoc = 52;
        lop.forEach(function (l, i) {
          var a = VE.tien(t, c, l.buoc, 0.6); if (a <= 0) return;
          var d = i * buoc;
          VE.hop(x + d, y + d, w - 2 * d, h - 2 * d, { nen: l.nen, vien: l.vien, bo: 12, alpha: a });
          VE.chu(l.ten, x + d + 18, y + d + 36, { co: 26, dam: 700, mau: l.vien, alpha: a });
        });
        var p = VE.tien(t, c, 2, 0.6);
        if (p > 0) VE.chu('box-sizing: border-box', 640, 380, { co: 30, dam: 700, mau: '#1c1530', canh: 'center', alpha: p });
      } },

    VE.ma({ tieu: 'Xếp bố cục',
      dong: [
        { c: '.hang { display: flex; gap: 16px; }', danh: 0 },
        { c: '' },
        { c: '.luoi {', buoc: 1 },
        { c: '  display: grid;', buoc: 1 },
        { c: '  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));', buoc: 1, danh: 1 },
        { c: '}', buoc: 1 },
        { c: '' },
        { c: '@media (min-width: 768px) { .the { padding: 24px; } }', buoc: 2, danh: 2 }
      ],
      loi: ['Flexbox xếp các con theo một hàng hoặc một cột, chia đều chỗ trống.',
        'Grid xếp theo lưới hai chiều. auto-fit với minmax tự đổi số cột theo màn hình, không cần media query.',
        'Media query thêm luật khi màn hình rộng hơn một mốc.'] }),

    VE.haiCot({ tieu: 'Điện thoại 360 px trước',
      trai: { tieu: 'Tràn ngang', dong: ['Bảng rộng cố định 600 px', 'Đường dẫn dài không ngắt dòng', 'Ảnh không giới hạn độ rộng'] },
      phai: { tieu: 'Vừa màn hình', dung: true, mono: true, co: 24, dong: ['.bang { overflow-x: auto }', 'overflow-wrap: anywhere', 'img { max-width: 100% }'] },
      loi: ['Phần lớn bà con xem trên điện thoại, nên làm cho màn 360 px trước, rồi mới nới ra.',
        'Thứ gây tràn ngang hay gặp: bảng rộng cố định, đường dẫn dài, ảnh quá khổ.',
        'Sửa bằng khung cuộn riêng cho bảng, cho phép ngắt chữ dài, và giới hạn độ rộng ảnh.'] }),

    VE.ds({ tieu: 'Trang phải đọc được',
      muc: ['Tương phản chữ thường ít nhất 4,5:1.', 'Không báo lỗi chỉ bằng màu: thêm chữ hoặc biểu tượng.', 'Chế độ tối viết bằng biến CSS, đổi một chỗ là đổi cả trang.', 'Tôn trọng tuỳ chọn giảm chuyển động của người dùng.'],
      loi: ['Trang đẹp mà khó đọc thì vô ích.',
        'Chữ thường cần độ tương phản với nền ít nhất 4,5 trên 1.',
        'Đừng báo lỗi chỉ bằng màu đỏ: người mù màu không thấy, hãy thêm chữ.',
        'Chế độ tối viết bằng biến CSS, đổi một chỗ là đổi cả trang.',
        'Người dùng đã bật giảm chuyển động thì trang tắt hiệu ứng động.'] }),

    VE.luat({ chu: 'Không gì được tràn ngang ở 360 px.', nguon: 'Câu mang theo của phần 4',
      loi: ['Tailwind của dự án chỉ là cách viết những luật này ngắn hơn, ngay trong HTML.', 'Mọi ý của video này đều có trong bài đọc từ ngày 22 tới ngày 26.'] })
  ]
};
