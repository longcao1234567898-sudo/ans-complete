/* Video phần 2 · Bộ đồ nghề: máy tính, dòng lệnh, Git (ngày 9–14) */
window.KB = {
  so: 2, ten: 'Bộ đồ nghề: máy tính, dòng lệnh, Git', bia: 3,
  canh: [
    VE.tieuDe({ so: 2, ten: 'Bộ đồ nghề: máy tính, dòng lệnh, Git', phu: 'VS Code để viết, dòng lệnh để chạy, Git để giữ lịch sử.',
      loi: ['Phần 2: bộ đồ nghề.', 'VS Code để viết mã, dòng lệnh để chạy, Git để giữ lịch sử của mã.'] }),

    VE.lenh({ tieu: 'Dòng lệnh không đáng sợ',
      dong: [
        { lenh: 'pwd', ra: '/home/an/hop-thu', buoc: 0 },
        { lenh: 'ls', ra: 'database  docs  server  src  package.json', buoc: 1 },
        { lenh: 'cd server && npm test', ra: '# fail 0', buoc: 2, mau: '#55d6a0' },
        { lenh: 'node -v', ra: 'v22.11.0', buoc: 3 }
      ],
      loi: ['Dòng lệnh: gõ chữ thay vì bấm chuột. pwd cho biết mình đang đứng ở thư mục nào.',
        'ls liệt kê những gì có trong thư mục hiện tại.',
        'Hai lệnh nối bằng && thì lệnh sau chỉ chạy khi lệnh trước thành công, tức mã thoát bằng 0.',
        'node -v xem phiên bản Node. Máy chủ thật nên chạy bản LTS, được vá lâu hơn.'] }),

    VE.soDo({ tieu: 'Git: ba chỗ của một thay đổi',
      nut: [
        { id: 'a', x: 230, y: 330, w: 280, chu: 'Thư mục làm việc', phu: 'nơi bạn sửa tệp' },
        { id: 'b', x: 640, y: 330, w: 280, chu: 'Khu chuẩn bị', phu: 'thứ sẽ vào commit', buoc: 1 },
        { id: 'c', x: 1050, y: 330, w: 280, chu: 'Lịch sử', phu: 'các commit', buoc: 2 }
      ],
      noi: [{ tu: 'a', den: 'b', chu: 'git add tệp', buoc: 1, dy: -50 }, { tu: 'b', den: 'c', chu: 'git commit', buoc: 2, dy: -50 }],
      ghi: [{ chu: 'không dùng git add . (gom cả tệp không nên đưa lên)', x: 640, y: 480, buoc: 3 }],
      loi: ['Git giữ lịch sử của mã qua ba chỗ.',
        'Sửa tệp trong thư mục làm việc, rồi git add từng tệp vào khu chuẩn bị.',
        'git commit lưu khu chuẩn bị thành một mốc trong lịch sử, kèm lời ghi vì sao.',
        'Không dùng git add với dấu chấm: nó gom cả những tệp không nên đưa lên.'] }),

    VE.haiCot({ tieu: 'Một bug một commit',
      trai: { tieu: 'Khó lùi, khó đọc', mono: true, co: 26, dong: ['git add .', 'git commit -m "update"', '(ba việc trong một commit)'] },
      phai: { tieu: 'Đọc được, lùi được', dung: true, mono: true, co: 26, dong: ['git add server/src/lib/x.js', 'git commit -m "sua ..."', '(thân: vì sao, đã kiểm gì)'] },
      loi: ['Dự án có luật: một bug một commit.',
        'Gộp nhiều việc vào một commit thì không biết dòng nào sửa lỗi nào, cũng không lùi riêng từng việc được.',
        'Tiêu đề viết không dấu, thân ghi rõ vì sao và đã kiểm những gì.'] }),

    VE.lenh({ tieu: 'Trước khi đọc mã: kiểm lệch nhánh',
      dong: [
        { lenh: 'git fetch origin', buoc: 0 },
        { lenh: 'git rev-list --left-right --count HEAD...origin/master', ra: '0\t3', buoc: 1, mau: '#ffd479' },
        { lenh: 'git merge origin/master', buoc: 2 },
        { lenh: 'git check-ignore -v buglogs/BUG-LOG.md', ra: '.gitignore:N:buglogs/   buglogs/BUG-LOG.md', buoc: 2 }
      ],
      loi: ['Trước khi đọc mã, kiểm lệch nhánh. git fetch tải lịch sử mới về mà chưa trộn vào mã của mình.',
        'Số bên phải khác 0 nghĩa là nhánh chính có commit mình chưa có: hợp nhất trước, đọc sau.',
        'Sau mỗi lần hợp nhất, kiểm luật gitignore của thư mục buglogs vẫn còn.',
        'Luật này từng bị xoá trong một commit không liên quan. Lệnh không in ra dòng nào là đang hở.'] }),

    VE.luat({ chu: 'Kiểm lệch nhánh trước khi đọc mã.', nguon: 'Luật 11, CLAUDE.md',
      loi: ['Đã có những phiên rà soát cả một bản mã cũ chỉ vì bỏ qua bước này.', 'Mọi ý của video này đều có trong bài đọc từ ngày 9 tới ngày 14.'] })
  ]
};
