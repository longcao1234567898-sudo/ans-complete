'use strict';
const { ma } = require('../../cong-cu');

const HTML_39T = '<ul id="ds">\n  <li data-ma="K7MX4P"><span>Đèn đường hẻm 12 hỏng</span> <button class="xem">Xem</button></li>\n  <li data-ma="Q2WN8R"><span>Có người lạ hỏi thăm nhà</span> <button class="xem">Xem</button></li>\n  <li data-ma="H5TZ3D"><span>Nẹt pô lúc 23 giờ</span> <button class="xem">Xem</button></li>\n</ul>\n<p id="chon">Chưa chọn tin nào</p>';

const CHAM_39T = ma`
  // ---- hàm chấm, giữ nguyên: một tin MỚI tới sau khi đã gắn sự kiện ----
  const moi = document.createElement('li');
  moi.dataset.ma = 'M3VB9C';
  const chuMoi = document.createElement('span');
  chuMoi.textContent = 'Tin vừa tới';
  const nutMoi = document.createElement('button');
  nutMoi.className = 'xem';
  nutMoi.textContent = 'Xem';
  moi.append(chuMoi, ' ', nutMoi);
  document.querySelector('#ds').append(moi);
`;

const CHAM_39T3 = ma`
  // ---- hàm chấm, giữ nguyên: đồng hồ giả để thử không phải chờ thật ----
  function thuChongGiat(cacMoc) {
    let bay = 0, id = 0, hang = [];
    const daLuu = [];
    const hen = (f, ms) => { hang.push({ id: ++id, luc: bay + ms, f }); return id; };
    const huy = (i) => { hang = hang.filter((x) => x.id !== i); };
    const luu = chongGiat((chu) => daLuu.push(bay + ':' + chu), 800, hen, huy);
    function chayToi(t) {
      hang.sort((a, b) => a.luc - b.luc);
      while (hang.length && hang[0].luc <= t) { const x = hang.shift(); bay = x.luc; x.f(); }
      bay = t;
    }
    cacMoc.forEach((t, i) => { chayToi(t); luu('lan' + (i + 1)); });
    chayToi(1e9);
    return daLuu;
  }
`;

const CHAM_39U = ma`
  // ---- hàm chấm, giữ nguyên: máy chủ giả và đường "tự gửi lại" ----
  let soLan = 0;
  function guiLen(noiDung) {
    soLan++;
    document.querySelector('#so-lan').textContent = String(soLan);
    return new Promise((ok, hong) => setTimeout(() => {
      if (noiDung.includes('lỗi')) hong(new Error('Máy chủ bận'));
      else ok({ ma: 'K7MX4P' });
    }, 300));
  }
  document.querySelector('#tu-gui').addEventListener('click', () => guiDon());
`;

const HTML_39U = '<form id="gui">\n  <label for="nd">Nội dung</label><br>\n  <textarea id="nd" rows="3"></textarea><br>\n  <button id="nut">Gửi</button>\n  <button id="tu-gui" type="button">Tự gửi lại (giả lập)</button>\n</form>\n<p id="trang-thai"></p>\n<p>Máy chủ đã nhận <span id="so-lan">0</span> lần gửi.</p>';

module.exports = {
  n: 39,
  muc_tieu: [
    'Gắn và gỡ sự kiện đúng cách: addEventListener, removeEventListener cùng một hàm, đối tượng sự kiện (target, currentTarget, key)',
    'Hiểu sự kiện nổi bọt và dùng một bộ nghe cho cả danh sách (uỷ quyền), kể cả phần tử thêm vào sau',
    'Xử lý gửi biểu mẫu: preventDefault, chặn gửi hai lần bằng cờ đặt ngay, giữ chữ khi lỗi; biết vì sao máy chủ vẫn phải chống trùng',
    'Xử lý bàn phím có bộ gõ tiếng Việt (isComposing), chống giật khi gõ liên tục, và các tuỳ chọn passive, once'
  ],
  hoc: [
    { k: 'p', t: 'Trang web ngồi chờ: người dùng bấm, gõ, cuộn, chuyển tab, mất mạng. Mỗi việc là một **sự kiện** (event). Hôm [[38]] bạn sửa cây DOM theo ý mình; hôm nay bạn sửa nó **khi người dùng làm gì đó**. Toàn bộ khung trò chuyện, biểu mẫu gửi tin, lớp bảo vệ màn hình cán bộ của dự án đều xây trên mấy dòng dưới đây.' },
    { k: 'ma', ngon: 'js', t: ma`
      const nut = document.querySelector('#nut');
      function khiBam(e) {
        console.log(e.type);           // "click"
        console.log(e.target);         // phần tử bị bấm trúng (có thể là con bên trong)
        console.log(e.currentTarget);  // phần tử gắn bộ nghe này (ở đây là nut)
      }
      nut.addEventListener('click', khiBam);
      nut.removeEventListener('click', khiBam);   // gỡ: PHẢI đưa đúng hàm đã gắn
    ` },

    { k: 'h', t: 'Gỡ đúng hàm' },
    { k: 'p', t: '`removeEventListener` tìm bộ nghe theo **chính hàm** đã gắn, không theo nội dung hàm. Viết hai hàm mũi tên giống hệt nhau là hai hàm khác nhau, gỡ cái này không gỡ được cái kia. Vì vậy hàm cần gỡ sau này phải được **đặt tên** (gán vào biến). Mẫu đúng trong dự án, `src/hooks/useMatMang.ts`:' },
    { k: 'ma', ngon: 'ts', t: ma`
      useEffect(() => {
        const doi = () => setMat(navigator.onLine === false);
        window.addEventListener('online', doi);
        window.addEventListener('offline', doi);
        return () => { window.removeEventListener('online', doi); window.removeEventListener('offline', doi); };
      }, []);
    ` },
    { k: 'p', t: 'Trong React, hàm trả về từ `useEffect` chạy khi thành phần bị gỡ khỏi trang. Quên gỡ thì mỗi lần thành phần hiện lại là thêm một bộ nghe: sự kiện chạy hai, ba, mười lần. Phần thực hành có một bài “đi tìm cặp gắn, gỡ không khớp” trong chính dự án.' },

    { k: 'h', t: 'Nổi bọt và uỷ quyền' },
    { k: 'p', t: 'Bấm vào nút “Xem” nằm trong một `<li>` trong `<ul>`: sự kiện chạy ở nút, rồi **nổi bọt** lên `li`, lên `ul`, lên tới `document`. Nhờ vậy chỉ cần **một** bộ nghe ở `ul` cho cả danh sách, kể cả dòng thêm vào sau, thay vì gắn cho từng dòng:' },
    { k: 'ma', ngon: 'js', t: ma`
      ul.addEventListener('click', (e) => {
        const li = e.target.closest('li');   // từ chỗ bấm trúng đi ngược lên tìm dòng
        if (!li || !ul.contains(li)) return;  // bấm vào khoảng trống của ul
        moTin(li.dataset.ma);                 // data-ma dựng ở [[38]]
      });
    ` },
    { k: 'p', t: '`e.target` là chỗ bấm trúng thật, có thể là chữ `<span>` hay nút con, nên đừng đọc `e.target.dataset.ma` trực tiếp; `closest` đưa bạn về đúng dòng. Không phải sự kiện nào cũng nổi bọt: `focus` và `blur` thì không, còn `focusin` và `focusout` thì có. Chú thích trong `src/hooks/useDangGo.ts` dùng đúng điều này: nghe `focusin` ở `document` “nên bắt được mọi ô nhập kể cả ô mới thêm vào sau”.' },

    { k: 'h', t: 'Chặn việc mặc định: preventDefault' },
    { k: 'p', t: 'Nhiều sự kiện có việc mặc định của trình duyệt: gửi biểu mẫu thì tải lại trang, bấm liên kết thì chuyển trang, Ctrl+P thì mở hộp in, chuột phải thì hiện trình đơn. `e.preventDefault()` bỏ việc đó. Khác với `e.stopPropagation()`, chỉ dừng nổi bọt, còn việc mặc định vẫn xảy ra.' },
    { k: 'p', t: 'Ví dụ thật: `src/components/admin/BaoVeManHinh.tsx` bảo vệ màn hình trang cán bộ. Nó chặn chuột phải, sao chép, cắt **trừ trong ô nhập** (cán bộ còn phải gõ ghi chú), chặn Ctrl+P và báo máy chủ ghi nhật ký, làm mờ nội dung khi cửa sổ mất tập trung (`blur`, `visibilitychange`), và phủ chữ chìm mang tên, mã cán bộ, giờ phút.' },
    { k: 'canh', t: 'Chú thích đầu tệp đó viết thẳng: trang web **không chặn tuyệt đối được** chụp hay quay màn hình; luôn chụp được bằng một điện thoại khác. Mục tiêu thực tế là **răn đe và truy vết**: ảnh lọt ra ngoài mang tên người chụp. Đây là lớp chống mối đe doạ (2), cán bộ tha hoá. Viết mã an ninh mà nói rõ giới hạn của nó là đức tính, không phải điểm yếu: người đọc biết đừng trông cậy vào nó quá mức.' },

    { k: 'h', t: 'Biểu mẫu: nghe submit, đừng nghe click' },
    { k: 'ma', ngon: 'js', t: ma`
      form.addEventListener('submit', (e) => {
        e.preventDefault();                 // không tải lại trang
        const duLieu = new FormData(form);  // đọc mọi ô có thuộc tính name
        guiDon(duLieu.get('noi_dung'));
      });
    ` },
    { k: 'p', t: 'Người dùng gửi biểu mẫu bằng nhiều đường: bấm nút, nhấn Enter trong ô một dòng, công cụ hỗ trợ người khiếm thị. Nghe `submit` của form thì một chỗ xử lý hết; nghe `click` của nút là bỏ sót đường Enter.' },

    { k: 'h', t: 'Chặn gửi hai lần' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/pages/SendFeedbackPage.tsx (rút gọn)
      /* Một lần gửi một lúc — chặn cả lần bấm chen vào trước khi isPending kịp đổi */
      const dangGui = useRef(false);

      const guiDon = (xacMinhThem?: string) => {
        if (dangGui.current) return;
        dangGui.current = true;
        submitMutation.mutate({ draft, xacMinhThem }, {
          onSettled: () => { dangGui.current = false; },   // xong, dù thành công hay lỗi
          …
        });
      };
    ` },
    { k: 'ds', t: [
      'Chú thích ngay trên đó kể một lỗi có thật: ô xác minh đóng ngay, bà con bấm Gửi tay trong lúc trang đang tự gửi lại, thành **hai lần gửi**. Lần sau bị chặn trùng, lần trước thì **mất mã tra cứu và PIN**: người dân không còn cách nào theo dõi tin của mình.',
      'Cờ đặt bằng `useRef` đổi **ngay lập tức**. Trạng thái React (`useState`, `isPending`) chỉ đổi ở lần vẽ sau, nên lần gọi chen vào giữa vẫn thấy giá trị cũ. Cờ phải đặt **trước** mọi `await`.',
      '`onSettled` mở lại cờ cả khi lỗi. Quên mở là biểu mẫu kẹt vĩnh viễn sau một lần mạng chập chờn.',
      'Khoá nút (`disabled`) giúp người dùng **thấy** đang gửi, nhưng chỉ chặn được đường bấm nút. Cả hai đều là trải nghiệm. Lớp bảo vệ thật ở máy chủ: mỗi lần gửi mang một mã lần gửi, máy chủ nhận ra lần gửi lại và trả lại đúng kết quả cũ ([[43]]).'
    ] },

    { k: 'h', t: 'Bàn phím: Enter gửi, và bộ gõ tiếng Việt' },
    { k: 'ma', ngon: 'tsx', t: ma`
      // src/components/Tracking/ChatPanel.tsx
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); gui(); }
      }}
    ` },
    { k: 'p', t: 'Enter gửi, Shift+Enter xuống dòng: quen thuộc với mọi ứng dụng nhắn tin. Nhưng có hai kiểu bộ gõ tiếng Việt. Kiểu Unikey, EVKey trên Windows xoá chữ vừa gõ rồi gõ lại chữ có dấu. Kiểu **soạn chữ** (bộ gõ tiếng Việt có sẵn của macOS, nhiều bàn phím điện thoại, bộ gõ tiếng Trung, Nhật) hiện chữ đang soạn có gạch chân, và phím Enter có thể dùng để **chốt** chữ đó. Trong lúc soạn, sự kiện phím có `isComposing` bằng `true`; một số trình duyệt (Safari) có lúc báo `false` nhưng `keyCode` bằng 229. Ô gửi bằng Enter nên bỏ qua Enter trong lúc soạn, nếu không có thể gửi đi một tin gõ dở. Trong React, đọc ở `e.nativeEvent.isComposing`.' },
    { k: 'meo', t: 'Lúc viết bài, hai ô trò chuyện của dự án (người dân và cán bộ) chưa kiểm `isComposing`. Đây là chuyện trải nghiệm, không phải lỗ hổng. Nếu bạn thấy điều tương tự khi làm việc trong dự án, luật 9 nói: **ghi vào nợ kỹ thuật**, đừng tiện tay sửa giữa một việc khác. Bài 39t2 hôm nay cho bạn viết hàm quyết định đúng.' },

    { k: 'h', t: 'Gõ liên tục: chống giật và theo nhịp khung hình' },
    { k: 'ma', ngon: 'ts', t: ma`
      // src/hooks/useDraftAutosave.ts (rút gọn): lưu nháp khi NGỪNG gõ 800 ms
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        localStorage.setItem(KEY, JSON.stringify({ content, category, urgency, savedAt: Date.now() }));
      }, 800);
    ` },
    { k: 'ds', t: [
      '**Chống giật** (debounce): mỗi phím huỷ hẹn cũ, đặt hẹn mới. Gõ liền một mạch thì chỉ lưu **một lần**, 800 ms sau phím cuối. Lưu theo từng phím là ghi đĩa hàng trăm lần cho một câu.',
      'Nháp chỉ giữ nội dung, nhóm, mức khẩn: **không** lưu họ tên, số điện thoại, email lên máy ([[41]] nói vì sao), và tự bỏ sau 24 giờ.',
      '**Theo nhịp khung hình**: `src/components/common/HuongDanBanDau.tsx` nghe `scroll` nhưng chỉ cập nhật tối đa một lần mỗi khung hình bằng `requestAnimationFrame`. Khác chống giật: vẫn cập nhật **trong lúc** cuộn, chỉ không dồn dập.',
      '`{ passive: true }` hứa với trình duyệt “bộ nghe này không gọi preventDefault”, nên cuộn được mượt ngay. Tệp hướng dẫn dùng `{ passive: false }` cho `wheel`, `touchmove` vì nó **cần** chặn cuộn khi đang dẫn bà con xem từng phần. `{ once: true }` tự gỡ sau lần đầu (khung trợ lý dùng cho sự kiện `load`).'
    ] },
    { k: 'bang', dau: ['Sự kiện', 'Khi nào', 'Dự án dùng ở'], dong: [
      ['`click`', 'Bấm chuột, chạm, hoặc Enter/Space trên nút', 'Khắp nơi'],
      ['`input`', 'Mỗi lần chữ trong ô đổi', 'Đếm ký tự còn lại ([[7]])'],
      ['`change`', 'Chọn xong, hoặc rời ô sau khi sửa', 'Ô chọn nhóm'],
      ['`submit`', 'Biểu mẫu được gửi, bằng bất kỳ đường nào', 'Biểu mẫu gửi tin, đăng nhập'],
      ['`keydown`', 'Nhấn phím (có `key`, `shiftKey`, `isComposing`)', 'Enter gửi tin, Ctrl+P'],
      ['`focusin`, `focusout`', 'Vào, ra một ô; có nổi bọt', 'Ẩn nút nổi khi bàn phím bật'],
      ['`visibilitychange`, `blur`', 'Chuyển tab, rời cửa sổ', 'Làm mờ trang cán bộ'],
      ['`online`, `offline`', 'Trình duyệt thấy mất hay có mạng', 'Hàng chờ gửi ([[43]])'],
      ['`beforeprint`', 'Sắp in trang', 'Ghi nhật ký in trang cán bộ']
    ] },
    { k: 'luat', t: 'Giao diện chặn để người dùng thấy dễ chịu (khoá nút, bỏ Enter lúc soạn chữ, mờ màn hình). Máy chủ chặn để bảo vệ (chống trùng, ghi nhật ký). Đừng bao giờ đếm một dòng mã giao diện là một lớp bảo vệ (luật 2).' }
  ],
  lam: [
    { k: 'thu', id: '39t', loai: 'dom',
      de: 'Danh sách tin có nút “Xem” ở mỗi dòng. Viết **một** bộ nghe `click` duy nhất gắn vào `#ds` (uỷ quyền): bấm vào bất kỳ đâu trong một dòng (chữ hay nút) thì `#chon` hiện `Đang xem ` + mã tin (lấy từ `data-ma` của dòng), dòng đó có lớp `dang-chon`, các dòng khác bỏ lớp này. Bấm vào khoảng trống của danh sách thì không làm gì và **không báo lỗi**. Phần cuối thêm một tin mới **sau** khi bạn gắn sự kiện: nó cũng phải bấm được.',
      html: HTML_39T,
      mau: ma`
        const ds = document.querySelector('#ds');
        const chon = document.querySelector('#chon');

        // Gắn cho từng dòng: dòng thêm vào sau không có bộ nghe.
        // Và e.target là chỗ bấm trúng (nút, chữ), không phải dòng li.
        ds.querySelectorAll('li').forEach((li) => {
          li.addEventListener('click', (e) => {
            chon.textContent = 'Đang xem ' + e.target.dataset.ma;
          });
        });

      ` + CHAM_39T,
      giai: ma`
        const ds = document.querySelector('#ds');
        const chon = document.querySelector('#chon');

        ds.addEventListener('click', (e) => {
          const li = e.target.closest('li');
          if (!li || !ds.contains(li)) return;
          ds.querySelectorAll('li.dang-chon').forEach((x) => x.classList.remove('dang-chon'));
          li.classList.add('dang-chon');
          chon.textContent = 'Đang xem ' + li.dataset.ma;
        });

      ` + CHAM_39T,
      giai_thich: 'Một bộ nghe ở `#ds` nhận mọi cú bấm nổi bọt lên từ các dòng, có cả dòng thêm vào sau, vì nó không gắn vào dòng nào cả. `closest(\'li\')` đi từ chỗ bấm trúng ngược lên tới dòng; bấm vào khoảng trống của danh sách thì `closest` ra `null` và hàm dừng. Trang cán bộ có danh sách hàng trăm tin làm mới liên tục: uỷ quyền nghĩa là không phải gắn, gỡ bộ nghe mỗi lần danh sách vẽ lại.',
      goi_y: ['`ds.addEventListener(\'click\', (e) => { ... })`, chỉ một lần, ngoài mọi vòng lặp.', 'Trong bộ nghe: `const li = e.target.closest(\'li\'); if (!li) return;`', 'Bỏ lớp cũ: `ds.querySelectorAll(\'li.dang-chon\').forEach((x) => x.classList.remove(\'dang-chon\'))`, rồi `li.classList.add(\'dang-chon\')`.'],
      kiem: [
        { chu: '#chon', co_chu: 'Chưa chọn tin nào' },
        { bam: '#ds li:nth-child(2) .xem' },
        { chu: '#chon', co_chu: 'Đang xem Q2WN8R' },
        { co: '#ds li:nth-child(2).dang-chon', ten: 'Dòng 2 có lớp dang-chon' },
        { bam: '#ds li:nth-child(3) span' },
        { chu: '#chon', co_chu: 'Đang xem H5TZ3D' },
        { khong_co: '#ds li:nth-child(1).dang-chon, #ds li:nth-child(2).dang-chon', ten: 'Chỉ một dòng có lớp dang-chon' },
        { bam: '#ds li:nth-child(4) .xem' },
        { chu: '#chon', co_chu: 'Đang xem M3VB9C', bao: 'Tin thêm vào sau cũng phải bấm được: gắn bộ nghe ở #ds, không gắn từng dòng.' },
        { bam: '#ds' },
        { chu: '#chon', co_chu: 'Đang xem M3VB9C' },
        { ma_co: 'closest' }
      ] },
    { k: 'thu', id: '39t2', loai: 'js',
      de: 'Viết `xuLyPhim(e, tt)` quyết định làm gì khi người dùng nhấn phím trong ô trò chuyện. `e` có `key`, và có thể có `shiftKey`, `isComposing`, `keyCode`; `tt` có `dangGui` (đúng/sai) và `noiDung` (chuỗi). Trả về: `\'bo-qua\'` nếu không phải phím `Enter`; `\'bo-qua\'` nếu đang soạn chữ (`isComposing` đúng **hoặc** `keyCode` bằng 229), để bộ gõ chốt chữ; `\'xuong-dong\'` nếu có giữ Shift; `\'cho\'` nếu đang gửi dở; `\'bo-qua\'` nếu nội dung chỉ toàn khoảng trắng; còn lại `\'gui\'`. Xét theo đúng thứ tự trên.',
      mau: ma`
        // Bản giống ô trò chuyện lúc viết bài: chưa nghĩ tới bộ gõ, gửi dở, ô trống.
        function xuLyPhim(e, tt) {
          return e.key === 'Enter' && !e.shiftKey ? 'gui' : 'bo-qua';
        }

        console.log(xuLyPhim({ key: 'Enter', isComposing: true }, { dangGui: false, noiDung: 'Đèn đường hỏ' }));
      `,
      giai: ma`
        function xuLyPhim(e, tt) {
          if (e.key !== 'Enter') return 'bo-qua';
          if (e.isComposing || e.keyCode === 229) return 'bo-qua';
          if (e.shiftKey) return 'xuong-dong';
          if (tt.dangGui) return 'cho';
          if (!tt.noiDung.trim()) return 'bo-qua';
          return 'gui';
        }

        console.log(xuLyPhim({ key: 'Enter', isComposing: true }, { dangGui: false, noiDung: 'Đèn đường hỏ' }));
      `,
      giai_thich: 'Thứ tự là phần quan trọng. Kiểm “đang soạn chữ” **trước** Shift: Shift+Enter lúc đang soạn vẫn thuộc về bộ gõ. Kiểm `dangGui` **trước** ô trống để trả `cho`: giao diện có thể hiện “đang gửi…” thay vì im lặng. Ở React, gọi `e.preventDefault()` khi kết quả là `gui` hay `cho` để Enter không chèn xuống dòng; khi `xuong-dong` thì để trình duyệt tự làm. Tách quyết định ra một hàm thuần như thế này thì thử được bằng test, không cần bàn phím thật.',
      goi_y: ['Mỗi điều kiện một dòng `if (...) return ...;`, đúng thứ tự trong đề.', 'Đang soạn chữ: `if (e.isComposing || e.keyCode === 229) return \'bo-qua\';`', 'Ô trống: `!tt.noiDung.trim()`.'],
      kiem: [
        { goi: 'xuLyPhim', vao: [{ key: 'Enter' }, { dangGui: false, noiDung: 'Đèn đường hỏng' }], ra: 'gui' },
        { goi: 'xuLyPhim', vao: [{ key: 'a' }, { dangGui: false, noiDung: 'Đèn' }], ra: 'bo-qua' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter', shiftKey: true }, { dangGui: false, noiDung: 'Đèn' }], ra: 'xuong-dong' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter', isComposing: true }, { dangGui: false, noiDung: 'Đèn đường hỏ' }], ra: 'bo-qua', bao: 'Đang soạn chữ: Enter để bộ gõ chốt chữ, không gửi.' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter', keyCode: 229 }, { dangGui: false, noiDung: 'Đèn đường hỏ' }], ra: 'bo-qua' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter', shiftKey: true, isComposing: true }, { dangGui: false, noiDung: 'Đèn' }], ra: 'bo-qua' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter' }, { dangGui: true, noiDung: 'Đèn đường hỏng' }], ra: 'cho' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter' }, { dangGui: false, noiDung: '   \n ' }], ra: 'bo-qua' },
        { goi: 'xuLyPhim', vao: [{ key: 'Enter' }, { dangGui: true, noiDung: '' }], ra: 'cho' }
      ] },
    { k: 'thu', id: '39t3', loai: 'js',
      de: 'Viết `chongGiat(f, ms, hen = setTimeout, huy = clearTimeout)` trả về một hàm mới. Mỗi lần hàm mới được gọi với các tham số nào đó, nó **huỷ** hẹn cũ (nếu có) và hẹn gọi `f` với **đúng các tham số của lần gọi này** sau `ms` mili giây. Dùng `hen`, `huy` thay cho `setTimeout`, `clearTimeout` để hàm chấm thử được bằng đồng hồ giả. Hàm chấm `thuChongGiat(cacMoc)` gõ phím ở các mốc thời gian cho sẵn rồi trả danh sách “mốc lưu:lần gõ”. Giữ nguyên.',
      mau: ma`
        // Lưu theo từng phím: không chống giật gì cả.
        function chongGiat(f, ms, hen = setTimeout, huy = clearTimeout) {
          return (...thamSo) => f(...thamSo);
        }

      ` + CHAM_39T3 + ma`

        console.log(thuChongGiat([0, 100, 200]));
      `,
      giai: ma`
        function chongGiat(f, ms, hen = setTimeout, huy = clearTimeout) {
          let cho = null;
          return (...thamSo) => {
            if (cho !== null) huy(cho);
            cho = hen(() => { cho = null; f(...thamSo); }, ms);
          };
        }

      ` + CHAM_39T3 + ma`

        console.log(thuChongGiat([0, 100, 200]));
      `,
      giai_thich: 'Biến `cho` nằm trong **bao đóng** ([[30]]): mỗi hàm do `chongGiat` trả về có biến `cho` riêng, giữ mã của hẹn đang chờ. Gõ ở 0, 100, 200 ms thì hai hẹn đầu bị huỷ, chỉ hẹn cuối chạy ở 200 + 800 = 1000 ms, với tham số của lần gõ cuối. Gõ ở 0 rồi 900 thì hẹn đầu đã kịp chạy ở 800, nên lưu hai lần. Truyền `hen`, `huy` vào làm tham số là kỹ thuật **tiêm phụ thuộc**: hàm thật dùng đồng hồ thật, bài thử dùng đồng hồ giả, chạy trong vài mili giây thay vì chờ thật.',
      goi_y: ['Khai báo `let cho = null;` trong `chongGiat`, ngoài hàm trả về.', 'Trong hàm trả về: `if (cho !== null) huy(cho);` rồi `cho = hen(() => { ... }, ms);`', 'Trong hẹn: đặt `cho = null;` rồi gọi `f(...thamSo)`.'],
      kiem: [
        { goi: 'thuChongGiat', vao: [[0, 100, 200]], ra: ['1000:lan3'], bao: 'Gõ liền ba phím chỉ lưu một lần, 800 ms sau phím cuối.' },
        { goi: 'thuChongGiat', vao: [[0, 900, 1000]], ra: ['800:lan1', '1800:lan3'] },
        { goi: 'thuChongGiat', vao: [[0]], ra: ['800:lan1'] },
        { goi: 'thuChongGiat', vao: [[0, 799, 1598, 2397]], ra: ['3197:lan4'] },
        { goi: 'thuChongGiat', vao: [[]], ra: [] }
      ] },
    { k: 'may', tieu: 'Nghe sự kiện tận mắt, và đi tìm cặp gắn, gỡ lệch', buoc: [
      'Mở `https://example.com`, F12, tab **Console**. Gõ `document.addEventListener(\'click\', (e) => console.log(e.target.tagName, e.clientX, e.clientY))` rồi bấm khắp trang: thấy tên thẻ bị bấm trúng và toạ độ.',
      'Trong Chrome hoặc Edge, gõ `monitorEvents(document.body, \'key\')`, bấm vào trang rồi gõ vài chữ có dấu. Xem các sự kiện `keydown`, `keyup` hiện ra. Nếu máy bạn dùng bộ gõ kiểu soạn chữ, để ý `isComposing` và `keyCode`. Gõ `unmonitorEvents(document.body)` để dừng.',
      'Trong dự án, mở `src/hooks/useDangGo.ts`. Liệt kê từng dòng `addEventListener` và dòng `removeEventListener` tương ứng. Với mỗi cặp, hỏi: hàm truyền vào **có phải cùng một hàm** không? Ghi lại cặp nào lệch (lúc viết bài có một cặp) và hậu quả nếu thành phần dùng nó bị gỡ rồi gắn lại nhiều lần. Đừng sửa trong lúc học: luật 9 bảo ghi vào nợ kỹ thuật.',
      'Mở `src/components/admin/BaoVeManHinh.tsx`, đọc chú thích đầu tệp. Liệt kê các sự kiện tệp này nghe và việc nó làm với mỗi sự kiện.',
      'Chạy `grep -rn "passive" src`. Với mỗi chỗ, đoán vì sao chọn `true` hay `false`, rồi đọc mã xung quanh để kiểm.'
    ] },
    { k: 'tu-luan', id: '39-gui-hai-lan', de: 'Bạn làm nút “Gửi” của biểu mẫu tố giác. Một bạn nói: “Chỉ cần `disabled` nút khi đang gửi là hết gửi hai lần.” (1) Kể ít nhất ba đường làm cùng một tin bị gửi hai lần mà `disabled` không chặn được. (2) Bạn đặt những lớp chặn nào, ở giao diện và ở máy chủ? Lớp nào mới là lớp bảo vệ? (3) Vì sao gửi trùng ở hộp thư tố giác có hại hơn ở một trang bán hàng?',
      goi_y: 'Ý đúng: (1) nhấn Enter trong ô (gửi không qua nút); trang tự gửi lại sau khi lấy vé xác minh mới (chuyện thật trong SendFeedbackPage); hai tab cùng mở; mạng chập chờn: yêu cầu đã tới máy chủ nhưng phản hồi mất, người dùng tải lại trang và gửi lại; hàng chờ ngoại tuyến gửi lại khi có mạng; kẻ xấu dùng curl. (2) Giao diện: cờ đặt ngay trước mọi await (useRef), khoá nút và đổi chữ “Đang gửi…”, mở lại khi xong cả lúc lỗi; máy chủ: mỗi lần gửi mang một mã lần gửi, máy chủ nhận ra lần gửi lại và trả đúng kết quả cũ (mã tra cứu, PIN) thay vì tạo tin mới; chặn trùng nội dung ([[36]]). Lớp bảo vệ là máy chủ (luật 2). (3) Lần sau bị chặn trùng có thể làm người dân mất mã tra cứu và PIN của lần trước; với người tố giác ẩn danh, mã tra cứu là đường duy nhất để theo dõi và trao đổi với cán bộ; cán bộ xử lý một việc hai lần, số liệu sai; người dân hoang mang không biết tin đã tới chưa.' }
  ],
  kiem: [
    { id: '39a', hoi: 'Gắn bằng `document.addEventListener(\'focusout\', () => setTimeout(kiem, 0))`, gỡ bằng `document.removeEventListener(\'focusout\', kiem)`. Kết quả?', chon: ['Gỡ đúng bộ nghe đã gắn', 'Báo lỗi vì kiem chưa được gắn', 'Không gỡ được gì: hàm mũi tên đã gắn là một hàm khác với kiem', 'Gỡ hết mọi bộ nghe focusout'], dung: 2, giai: 'removeEventListener so theo chính hàm. Hàm mũi tên viết tại chỗ không có tên để gỡ; phải gán nó vào biến rồi gắn và gỡ cùng biến đó.' },
    { id: '39b', hoi: 'Bộ nghe `click` gắn ở `<ul>`. Người dùng bấm vào nút “Xem” nằm trong một `<li>`. Trong bộ nghe, `e.target` và `e.currentTarget` là gì?', chon: ['e.target là nút, e.currentTarget là ul', 'Cả hai là ul', 'e.target là li, e.currentTarget là nút', 'Cả hai là nút'], dung: 0, giai: 'target là chỗ bấm trúng thật; currentTarget là nơi gắn bộ nghe đang chạy. Muốn dòng thì dùng e.target.closest(\'li\').' },
    { id: '39c', hoi: 'Vì sao xử lý gửi biểu mẫu nên nghe sự kiện `submit` của form thay vì `click` của nút Gửi?', chon: ['Vì submit chạy nhanh hơn', 'Vì người dùng còn gửi bằng Enter trong ô và các công cụ hỗ trợ; submit gom mọi đường gửi về một chỗ', 'Vì click không có preventDefault', 'Vì nút không nhận được click trên điện thoại'], dung: 1, giai: 'Nghe click của nút là bỏ sót đường Enter. Một chỗ xử lý cũng có nghĩa là một chỗ đặt cờ chặn gửi hai lần.' },
    { id: '39d', hoi: 'Trang gửi tin của dự án dùng `useRef` cho cờ “đang gửi” thay vì chỉ dựa vào `isPending`. Vì sao?', chon: ['useRef lưu được vào localStorage', 'useRef làm trang vẽ lại nhanh hơn', 'isPending không có trong React', 'Ref đổi ngay lập tức; isPending và state chỉ đổi ở lần vẽ sau, nên lần gọi chen vào giữa vẫn thấy giá trị cũ'], dung: 3, giai: 'Chú thích trong mã: “chặn cả lần bấm chen vào trước khi isPending kịp đổi”.' },
    { id: '39e', hoi: 'Giao diện đã có cờ và khoá nút chống gửi hai lần. Máy chủ còn cần tự chống trùng không?', chon: ['Không, giao diện đã chặn rồi', 'Chỉ cần khi có nhiều người dùng', 'Chỉ cần với tin có ảnh', 'Có: còn hai tab, mạng chập chờn gửi lại, hàng chờ ngoại tuyến, curl; chặn ở giao diện chỉ là trải nghiệm'], dung: 3, giai: 'Luật 2: kiểm ở backend, luôn luôn. Máy chủ của dự án nhận ra lần gửi lại theo mã lần gửi và trả lại kết quả cũ.' },
    { id: '39f', hoi: 'Ô trò chuyện gửi khi nhấn Enter. Vì sao nên bỏ qua Enter khi `isComposing` đúng (hoặc keyCode là 229)?', chon: ['Vì người dùng đang giữ phím Shift', 'Vì bộ gõ kiểu soạn chữ có thể dùng Enter để chốt chữ đang soạn; gửi lúc đó là gửi tin gõ dở', 'Vì máy chủ không nhận chữ có dấu', 'Vì Enter lúc đó là phím xoá'], dung: 1, giai: 'Bộ gõ tiếng Việt có sẵn của macOS, nhiều bàn phím điện thoại, bộ gõ tiếng Trung, Nhật đều có giai đoạn soạn chữ.' },
    { id: '39g', hoi: 'Nháp được lưu với chống giật 800 ms. Bà con gõ liền một mạch 5 giây, giữa các phím không quá 300 ms, rồi dừng. Nháp được lưu mấy lần?', chon: ['Một lần, khoảng 800 ms sau phím cuối', 'Mỗi phím một lần', 'Sáu lần, mỗi 800 ms một lần', 'Không lần nào vì gõ quá nhanh'], dung: 0, giai: 'Mỗi phím huỷ hẹn cũ. Chỉ khi ngừng đủ 800 ms thì hẹn mới chạy được. Muốn cập nhật đều đặn trong lúc gõ thì dùng kiểu theo nhịp, không phải chống giật.' },
    { id: '39h', hoi: 'Lớp bảo vệ màn hình của trang cán bộ có chặn tuyệt đối được việc chụp màn hình không?', chon: ['Có, nhờ bắt phím PrintScreen', 'Có, nhờ CSS @media print', 'Không; mục tiêu thực tế là răn đe và truy vết: chữ chìm mang tên cán bộ, làm mờ khi rời tab, ghi nhật ký', 'Không, nên lớp này vô ích và nên bỏ'], dung: 2, giai: 'Luôn chụp được bằng một điện thoại khác. Chú thích trong mã nói rõ giới hạn đó, và lớp này vẫn có ích vì ảnh lọt ra ngoài mang tên người chụp.' }
  ],
  them: [
    { k: 'thu', id: '39u', loai: 'dom', cao: true,
      de: 'Viết `guiDon()` và bộ nghe `submit` cho biểu mẫu. Yêu cầu: (1) nghe `submit` của `#gui`, gọi `preventDefault`, rồi gọi `guiDon()`; (2) trong `guiDon`: nếu đang gửi dở thì bỏ qua ngay; nội dung (đã `trim`) trống thì `#trang-thai` hiện `Chưa có nội dung` và dừng, **không** gọi máy chủ; (3) đặt cờ đang gửi **trước** mọi `await`, khoá nút `#nut` và đổi chữ nút thành `Đang gửi…`; (4) gọi `await guiLen(noiDung)`: thành công thì `#trang-thai` hiện `Đã gửi. Mã: ` + mã nhận về và xoá ô; lỗi thì hiện `Chưa gửi được: ` + `e.message` và **giữ nguyên** chữ trong ô; (5) dù thế nào cũng mở lại cờ và nút, chữ nút về `Gửi`. Nút “Tự gửi lại” giả lập đường trang tự gửi trong lúc chờ: nó gọi thẳng `guiDon()`, không qua nút bị khoá. Phần cuối là hàm chấm, giữ nguyên.',
      html: HTML_39U,
      mau: ma`
        const form = document.querySelector('#gui');
        const o = document.querySelector('#nd');
        const nut = document.querySelector('#nut');
        const tt = document.querySelector('#trang-thai');

        async function guiDon() {
          const nd = o.value.trim();
          // còn thiếu: chặn khi đang gửi, báo khi trống, khoá nút, chữ báo lỗi đúng, mở lại nút
          try {
            const kq = await guiLen(nd);
            tt.textContent = 'Đã gửi. Mã: ' + kq.ma;
            o.value = '';
          } catch (e) {
            tt.textContent = 'Lỗi';
          }
        }

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          guiDon();
        });

      ` + CHAM_39U,
      giai: ma`
        const form = document.querySelector('#gui');
        const o = document.querySelector('#nd');
        const nut = document.querySelector('#nut');
        const tt = document.querySelector('#trang-thai');
        let dangGui = false;

        async function guiDon() {
          if (dangGui) return;                 // lần gọi chen vào: bỏ qua
          const nd = o.value.trim();
          if (!nd) { tt.textContent = 'Chưa có nội dung'; return; }
          dangGui = true;                      // đặt NGAY, trước mọi await
          nut.disabled = true;
          nut.textContent = 'Đang gửi…';
          try {
            const kq = await guiLen(nd);
            tt.textContent = 'Đã gửi. Mã: ' + kq.ma;
            o.value = '';
          } catch (e) {
            tt.textContent = 'Chưa gửi được: ' + e.message;   // giữ nguyên chữ bà con đã gõ
          } finally {
            dangGui = false;
            nut.disabled = false;
            nut.textContent = 'Gửi';
          }
        }

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          guiDon();
        });

      ` + CHAM_39U,
      giai_thich: 'Ba chi tiết làm nên khác biệt. Cờ `dangGui` đặt **trước** `await`: nút “Tự gửi lại” bấm chen vào trong 300 ms chờ máy chủ thấy cờ đã bật và dừng, máy chủ chỉ nhận một lần. Nút bị khoá không đủ, vì đường tự gửi lại không đi qua nút. Kiểm ô trống **trước** khi đặt cờ: nếu đặt cờ rồi mới `return`, biểu mẫu kẹt vĩnh viễn. `finally` mở lại mọi thứ cả khi lỗi, và khi lỗi thì **không** xoá ô: bà con gõ cả đoạn dài, mất mạng một lần mà mất hết chữ là lý do họ bỏ cuộc. Trong React, cờ này là `useRef` như trang gửi tin thật của dự án.',
      goi_y: ['Khai báo `let dangGui = false;` ở ngoài hàm. Dòng đầu `guiDon`: `if (dangGui) return;`', 'Kiểm ô trống trước, rồi mới `dangGui = true; nut.disabled = true; nut.textContent = \'Đang gửi…\';`', 'Bọc lời gọi máy chủ bằng `try { ... } catch (e) { ... } finally { ... }`; trong `finally` đặt lại cờ, nút, chữ nút.'],
      kiem: [
        { bam: '#nut' },
        { chu: '#trang-thai', co_chu: 'Chưa có nội dung' },
        { chu: '#so-lan', co_chu: '0', ten: 'Ô trống thì không gọi máy chủ' },
        { nhap: '#nd', gia_tri: 'Đèn đường hẻm 12 hỏng ba hôm' },
        { bam: '#nut' },
        { thuoc_tinh: '#nut', ten_tt: 'disabled', ten: 'Nút bị khoá trong lúc gửi' },
        { chu: '#nut', co_chu: 'Đang gửi' },
        { bam: '#tu-gui' },
        { doi: 450 },
        { chu: '#so-lan', co_chu: '1', ten: 'Máy chủ chỉ nhận MỘT lần dù có lần gọi chen vào', bao: 'Đặt cờ đang gửi trước await; nút bị khoá không chặn được đường tự gửi lại.' },
        { chu: '#trang-thai', co_chu: 'Đã gửi. Mã: K7MX4P' },
        { khong_co: '#nut[disabled]', ten: 'Nút mở lại sau khi gửi xong' },
        { nhap: '#nd', gia_tri: 'Thử lỗi máy chủ' },
        { bam: '#nut' },
        { doi: 450 },
        { chu: '#trang-thai', co_chu: 'Chưa gửi được: Máy chủ bận' },
        { chu: '#nd', co_chu: 'Thử lỗi máy chủ', ten: 'Lỗi thì giữ nguyên chữ trong ô' },
        { khong_co: '#nut[disabled]', ten: 'Lỗi thì nút cũng mở lại' },
        { chu: '#so-lan', co_chu: '2' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: Introduction to browser events', url: 'https://javascript.info/introduction-browser-events', loai: 'bai' },
      { ten: 'javascript.info: Event delegation', url: 'https://javascript.info/event-delegation', loai: 'bai' },
      { ten: 'MDN: KeyboardEvent.isComposing', url: 'https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing', loai: 'doc' },
      { ten: 'MDN: EventTarget.addEventListener (passive, once)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener', loai: 'doc' }
    ] }
  ]
};
