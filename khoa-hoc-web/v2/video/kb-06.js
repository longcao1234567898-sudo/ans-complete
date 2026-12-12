/* Video phần 6 · JavaScript trên trang web (ngày 38–45) */
window.KB = {
  so: 6, ten: 'JavaScript trên trang web', bia: 3,
  canh: [
    VE.tieuDe({ so: 6, ten: 'JavaScript trên trang web', phu: 'DOM an toàn, sự kiện, gọi máy chủ, lưu trên máy, mất mạng vẫn gửi.',
      loi: ['Phần 6: JavaScript trên trang web.', 'DOM an toàn, sự kiện, gọi máy chủ, lưu trên máy, và mất mạng vẫn gửi được.'] }),

    VE.ma({ tieu: 'Một lần bấm Gửi', co: 24,
      dong: [
        { c: "nut.addEventListener('click', async () => {" },
        { c: '  nut.disabled = true;                 // chặn bấm hai lần', buoc: 1, danh: 1 },
        { c: "  const res = await fetch('/api/submissions', { method: 'POST', body });", buoc: 2 },
        { c: '  if (res.status === 201) thongBao.textContent = "Đã gửi.";', buoc: 2, danh: 3 },
        { c: '  else if (res.status === 429) thongBao.textContent = "Chờ chút rồi gửi lại.";', buoc: 2, danh: 2 },
        { c: '});' }
      ],
      loi: ['Sự kiện: mã lắng nghe việc người dùng làm, như bấm nút Gửi.',
        'Khoá nút ngay khi bấm, để một cú chạm run tay không thành hai lần gửi.',
        'fetch không báo lỗi khi máy chủ trả 4xx hay 5xx: phải tự xem mã trạng thái.',
        'Kết quả hiện bằng textContent, không bao giờ bằng innerHTML.'] }),

    VE.soDo({ tieu: 'Mất mạng vẫn gửi, không gửi trùng',
      nut: [
        { id: 'a', x: 230, y: 300, w: 240, chu: 'Bấm Gửi', phu: 'tạo mã lần gửi' },
        { id: 'b', x: 640, y: 300, w: 240, chu: 'Hàng chờ', phu: 'trên máy, khi mất mạng', buoc: 0 },
        { id: 'c', x: 1050, y: 300, w: 240, chu: 'Máy chủ', phu: 'nhớ mã đã nhận', buoc: 1, mau: '#0a7449' }
      ],
      noi: [{ tu: 'a', den: 'b', buoc: 0 }, { tu: 'b', den: 'c', buoc: 1, chu: 'có mạng lại', dy: -60 }],
      goi: [{ qua: ['a', 'b', 'c'], buoc: 1, dai: 3, chu: 'mã 7f3a' }, { qua: ['b', 'c'], buoc: 2, dai: 2.4, chu: 'mã 7f3a' }],
      ghi: [{ chu: 'cùng mã gửi lại → trả đơn cũ, không tạo đơn mới', x: 640, y: 460, buoc: 2, mau: '#0a7449' }],
      loi: ['Mất mạng giữa chừng thì tin nằm trong hàng chờ trên máy, có mạng lại thì gửi tiếp.',
        'Mỗi lần bấm Gửi có một mã lần gửi ngẫu nhiên, đi theo tin tới tận máy chủ.',
        'Mạng chập chờn phải gửi lại, máy chủ thấy cùng mã thì trả lại đơn cũ, không tạo đơn trùng.'] }),

    VE.haiCot({ tieu: 'Lưu gì trên máy người dùng',
      trai: { tieu: 'Không cất', dong: ['Họ tên, số điện thoại người báo', 'Nội dung tin đã gửi', 'Vé đăng nhập trên máy dùng chung'] },
      phai: { tieu: 'Cất được', dung: true, dong: ['Chế độ tối hay sáng đã chọn', 'Cỡ chữ đã chọn', 'Đã xem hướng dẫn lần đầu chưa'] },
      loi: ['localStorage còn nguyên sau khi tắt máy, và ai cầm máy sau cũng đọc được.',
        'Vì vậy không cất danh tính hay nội dung tin trên máy.',
        'Chỉ cất thứ vô hại, như chế độ tối hay cỡ chữ bạn đã chọn.'] }),

    VE.ds({ tieu: 'Vài viên gạch nữa', co: 30,
      muc: ['Khoá Web Crypto tạo ra không xuất được: mã lạ trên trang cũng không lấy khoá ra.', 'Mỗi lần mã hoá dùng một IV mới.', 'Thông báo đẩy chỉ bật khi người dùng tự chọn.', 'Trợ lý hướng dẫn chạy ngay trên trình duyệt, không cần AI.'],
      loi: ['Phần này còn vài viên gạch nhỏ.',
        'Khoá Web Crypto có thể tạo ra không xuất được: mã lạ trên trang cũng không lấy khoá ra.',
        'Mỗi lần mã hoá dùng một IV mới, để hai lần mã hoá cùng một chữ ra kết quả khác nhau.',
        'Thông báo đẩy chỉ bật khi người dùng tự chọn bật.',
        'Trợ lý hướng dẫn chạy ngay trên trình duyệt, không cần gọi AI.'] }),

    VE.luat({ chu: 'textContent, không innerHTML.', nguon: 'Câu mang theo của phần 6',
      loi: ['Dữ liệu người dùng luôn là chữ, ở bất kỳ chỗ nào trên trang.', 'Mọi ý của video này đều có trong bài đọc từ ngày 38 tới ngày 45.'] })
  ]
};
