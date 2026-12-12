/* Video phần 8 · Node.js và Express: máy chủ (ngày 56–66) */
window.KB = {
  so: 8, ten: 'Node.js và Express: máy chủ', bia: 3,
  canh: [
    VE.tieuDe({ so: 8, ten: 'Node.js và Express: máy chủ', phu: 'Một yêu cầu đi qua một dãy trạm trước khi tới hàm xử lý.',
      loi: ['Phần 8: Node.js và Express, phía máy chủ.', 'Một yêu cầu đi qua một dãy trạm trước khi tới hàm xử lý.'] }),

    VE.soDo({ tieu: 'Thứ tự middleware là thứ tự bảo vệ',
      nut: [
        { id: 'a', x: 260, y: 210, w: 260, chu: 'trust proxy', phu: 'biết IP thật' },
        { id: 'b', x: 640, y: 210, w: 260, chu: 'helmet', phu: 'tiêu đề bảo mật', buoc: 1 },
        { id: 'c', x: 1020, y: 210, w: 260, chu: 'CORS', phu: 'nguồn được phép', buoc: 1 },
        { id: 'd', x: 1020, y: 430, w: 260, chu: 'Giới hạn', phu: '429 khi quá nhanh', buoc: 2 },
        { id: 'e', x: 640, y: 430, w: 260, chu: 'Đọc thân', phu: 'có trần số byte', buoc: 2 },
        { id: 'f', x: 260, y: 430, w: 260, chu: 'Route', phu: 'hàm xử lý', buoc: 3, mau: '#0a7449' }
      ],
      noi: [{ tu: 'a', den: 'b', buoc: 1 }, { tu: 'b', den: 'c', buoc: 1 }, { tu: 'c', den: 'd', buoc: 2 }, { tu: 'd', den: 'e', buoc: 2 }, { tu: 'e', den: 'f', buoc: 3 }],
      goi: [{ qua: ['a', 'b', 'c', 'd', 'e', 'f'], buoc: 3, dai: 5, chu: 'POST' }],
      loi: ['Thứ tự gắn middleware là thứ tự chạy, và cũng là thứ tự bảo vệ.',
        'trust proxy để biết IP thật; helmet đặt tiêu đề bảo mật; CORS chỉ mở cho nguồn được phép.',
        'Giới hạn tần suất chặn trước, rồi mới đọc thân yêu cầu, có trần số byte.',
        'Tới hàm xử lý thì yêu cầu đã qua đủ trạm rẻ; việc đắt giờ mới bắt đầu.'] }),

    VE.haiCot({ tieu: 'IP lấy ở đâu',
      trai: { tieu: 'Đọc tiêu đề', mono: true, co: 24, dong: ["req.headers['x-forwarded-for']", '→ người gửi tự đặt,', '   đổi mỗi lần là vượt giới hạn'] },
      phai: { tieu: 'req.ip', dung: true, mono: true, co: 24, dong: ["app.set('trust proxy', 1)", 'req.ip', '→ IP do proxy của mình ghi'] },
      loi: ['Đếm giới hạn theo IP thì IP phải lấy đúng chỗ.',
        'Tiêu đề X-Forwarded-For là người gửi tự viết được: đổi tiêu đề là vượt giới hạn.',
        'Đặt trust proxy đúng số tầng proxy, rồi chỉ đọc req.ip.'] }),

    VE.ds({ tieu: 'Đăng nhập và phân quyền', co: 30,
      muc: ['Mật khẩu băm bằng bcrypt, cố ý chậm.', 'Vé truy cập sống ngắn; vé làm mới lưu trong CSDL để thu hồi được.', 'Mỗi yêu cầu hỏi lại CSDL: tài khoản bị khoá là mất quyền ngay.', 'Route liệt kê vai trò được phép; phạm vi hồ sơ viết ở một chỗ.'],
      loi: ['Phía cán bộ cần đăng nhập và phân quyền.',
        'Mật khẩu băm bằng bcrypt, cố ý chậm để dò thử rất tốn thời gian.',
        'Vé truy cập sống ngắn; vé làm mới lưu trong CSDL để thu hồi được.',
        'Mỗi yêu cầu đều hỏi lại CSDL, nên tài khoản bị khoá là mất quyền ngay.',
        'Route liệt kê vai trò được phép, và luật ai xem hồ sơ nào viết ở một chỗ duy nhất.'] }),

    VE.ma({ tieu: 'Thiếu cấu hình thì từ chối', co: 25,
      dong: [
        { c: 'const khoa = process.env.ENCRYPTION_KEY;' },
        { c: 'if (!khoa) {', buoc: 1 },
        { c: '  // không khoá mặc định, không lưu chữ trần', buoc: 1 },
        { c: "  return res.status(503).json({ error: 'Chưa nhận được tin có danh tính lúc này.' });", buoc: 1, danh: 1 },
        { c: '}', buoc: 1 },
        { c: '' },
        { c: "const KHOA = process.env.ENCRYPTION_KEY || 'khoa-tam';", buoc: 2, gach: 2, mau: '#ff6b81' }
      ],
      loi: ['Cấu hình đặt trong biến môi trường, không đưa vào Git.',
        'Thiếu cấu hình thì từ chối phần việc cần nó, không lặng lẽ chạy chế độ yếu.',
        'Một khoá mặc định cho tiện chính là khoá ai đọc mã nguồn cũng biết.'] }),

    VE.luat({ chu: 'Fail-safe, không fail-open.', nguon: 'Luật 1, CLAUDE.md',
      loi: ['Đây là luật đứng đầu danh sách của dự án.', 'Mọi ý của video này đều có trong bài đọc từ ngày 56 tới ngày 66.'] })
  ]
};
