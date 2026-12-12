/* Video phần 7 · TypeScript và React (ngày 46–55) */
window.KB = {
  so: 7, ten: 'TypeScript và React', bia: 3,
  canh: [
    VE.tieuDe({ so: 7, ten: 'TypeScript và React', phu: 'Kiểu bắt lỗi lúc dựng; React dựng giao diện từ các thành phần.',
      loi: ['Phần 7: TypeScript và React.', 'Kiểu dữ liệu bắt lỗi ngay lúc dựng; React dựng giao diện từ các thành phần.'] }),

    VE.ma({ tieu: 'Kiểu bắt lỗi trước khi chạy', co: 25,
      dong: [
        { c: "type TrangThai = 'moi' | 'dang_xu_ly' | 'da_xu_ly';", danh: 1, buoc: 1 },
        { c: 'interface HoSo { ma: string; trangThai: TrangThai; mat: boolean; }', buoc: 0 },
        { c: '', buoc: 2 },
        { c: "const h: HoSo = { ma: 'HT-101', trangThai: 'xong', mat: false };", buoc: 2, gach: 2 },
        { c: "// lỗi: 'xong' không thuộc TrangThai", buoc: 2, mau: '#ff6b81' }
      ],
      loi: ['TypeScript thêm kiểu dữ liệu cho JavaScript.',
        'Kiểu hợp chỉ nhận vài giá trị liệt kê sẵn, như ba trạng thái của một hồ sơ.',
        'Gõ sai một trạng thái là lỗi ngay lúc dựng, trước khi người dùng nào kịp thấy.'] }),

    VE.soDo({ tieu: 'Thành phần, props, state',
      nut: [
        { id: 'app', x: 640, y: 210, w: 300, chu: 'FormGui', phu: 'giữ state: bước, nội dung' },
        { id: 'a', x: 290, y: 440, w: 260, chu: 'BuocChonNhom', buoc: 1 },
        { id: 'b', x: 640, y: 440, w: 260, chu: 'BuocNoiDung', buoc: 1 },
        { id: 'c', x: 990, y: 440, w: 260, chu: 'BuocGui', buoc: 1 }
      ],
      noi: [{ tu: 'app', den: 'a', buoc: 1, chu: 'props' }, { tu: 'app', den: 'b', buoc: 1, chu: 'props' }, { tu: 'app', den: 'c', buoc: 1, chu: 'props' }],
      loi: ['React chia giao diện thành các thành phần; mỗi thành phần là một hàm trả về giao diện.',
        'Cha truyền dữ liệu xuống con qua props; con chỉ đọc, không sửa.',
        'Dữ liệu đổi theo thời gian là state. Đổi state thì React vẽ lại phần cần vẽ.'] }),

    VE.ma({ tieu: 'Một bước của biểu mẫu', co: 24,
      dong: [
        { c: 'function BuocNoiDung({ noiDung, doi }) {' },
        { c: "  const [loi, datLoi] = useState('');", danh: 0 },
        { c: '  return (' },
        { c: '    <label>Nội dung', buoc: 1 },
        { c: '      <textarea value={noiDung} onChange={(e) => doi(e.target.value)} />', buoc: 1, danh: 1 },
        { c: '      {loi && <p role="alert">{loi}</p>}', buoc: 2, danh: 2 },
        { c: '    </label>', buoc: 1 },
        { c: '  );' },
        { c: '}' }
      ],
      loi: ['Biểu mẫu nhiều bước: mỗi bước một thành phần, giá trị giữ ở thành phần cha.',
        'Ô nhập có điều khiển: giá trị lấy từ state, gõ chữ là cập nhật state.',
        'JSX tự thoát chữ khi hiện, nên nội dung người gửi không chạy thành mã.'] }),

    VE.haiCot({ tieu: 'Ô chống người máy: hai nửa',
      trai: { tieu: 'Chỉ ở trang', dong: ['Ô xác minh hiện, trang nhận một mã', 'Người máy bỏ qua trang, gửi thẳng tới máy chủ'] },
      phai: { tieu: 'Trang và máy chủ', dung: true, dong: ['Trang gửi mã kèm tin', 'Máy chủ đem mã đi kiểm lại', 'Sai thì từ chối'] },
      loi: ['Ô chống người máy trên trang chỉ là một nửa.',
        'Người máy có thể bỏ qua trang và gửi thẳng tới máy chủ.',
        'Nửa kia ở máy chủ: đem mã đi kiểm lại với Cloudflare, sai thì từ chối.'] }),

    VE.luat({ chu: 'Không đặt secret vào biến VITE_*.', nguon: 'Luật 4, CLAUDE.md',
      loi: ['Vite nhúng thẳng biến VITE_ vào tệp JavaScript gửi cho trình duyệt; ai mở DevTools cũng đọc được.',
        'Mọi ý của video này đều có trong bài đọc từ ngày 46 tới ngày 55.'] })
  ]
};
