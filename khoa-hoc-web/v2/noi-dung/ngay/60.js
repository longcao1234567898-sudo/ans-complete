'use strict';
const { ma } = require('../../cong-cu');

/* 60t2 và 60u dùng chung hai hàm chuẩn hoá. */
const HAM_IP = ma`
  function chuanHoaIp(ip) {
    const s = String(ip || '').trim().replace(/%.*$/, '');
    const m = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(s);
    return (m ? m[1] : s).slice(0, 45);
  }

  function khoaDem(ip) {
    const s = chuanHoaIp(ip);
    if (!s.includes(':')) return s;                    // IPv4: giữ nguyên
    const [dau, sau] = s.toLowerCase().split('::');
    const trai = dau ? dau.split(':') : [];
    const phai = sau ? sau.split(':') : [];
    const nhom = sau === undefined ? trai : [...trai, ...Array(8 - trai.length - phai.length).fill('0'), ...phai];
    return nhom.slice(0, 4).map((h) => parseInt(h, 16).toString(16)).join(':') + '::/64';
  }
`;

const NEN_60U = ma`
  const express = require('express');

  // ---- có sẵn, giữ nguyên (lời giải của bài 60t2) ----
` + '\n' + HAM_IP + '\n' + ma`
  // ---- hết phần có sẵn ----
`;

module.exports = {
  n: 60,
  muc_tieu: [
    'Biết yêu cầu đi qua những chặng nào trước khi tới máy chủ, và vì sao máy chủ đứng sau proxy không tự thấy IP của người gửi',
    'Đọc `X-Forwarded-For` đúng cách: hiểu `trust proxy 1` và vì sao lấy phần tử đầu tiên là để người gửi tự khai IP',
    'Hiểu vì sao app sau Nginx phải nghe `127.0.0.1`, và vì sao thiếu điều đó thì mọi lớp chặn theo IP bị lách',
    'Đếm giới hạn theo **mạng**: IPv4 giữ nguyên, IPv6 gom về dải /64; nhớ CGNAT khiến một IP có thể là cả trăm người'
  ],
  hoc: [
    { k: 'p', t: 'Giới hạn lượt, chống tin rác, khoá đăng nhập sai, nhật ký điều tra: tất cả dựa vào **một** con số, địa chỉ IP của người gửi. Lấy sai con số này thì mọi lớp trên vô hiệu, mà không có test nào đỏ. Hôm nay học cách lấy cho đúng, và học luôn giới hạn của nó.' },

    { k: 'h', t: 'Yêu cầu đi qua những ai' },
    { k: 'ma', ngon: 'text', t: ma`
      Điện thoại bà con
        │  (IP riêng trong mạng nhà mạng: 100.64.x.x)
        ▼
      Nhà mạng 4G (CGNAT: hàng trăm thuê bao ra Internet bằng CHUNG một IP)
        │  IP công khai: 198.51.100.7
        ▼
      Proxy phía trước (Render, hoặc Nginx trên máy Viettel)
        │  nối thêm "198.51.100.7" vào CUỐI tiêu đề X-Forwarded-For
        ▼
      App Express (cổng 4000): kết nối tới từ proxy, nên socket chỉ thấy IP của proxy
    ` },
    { k: 'ds', t: [
      'App không nói chuyện trực tiếp với điện thoại. Socket của nó thấy IP của **proxy**. Nếu dùng thẳng IP đó, mọi người dân trên đời là “một người”: một kẻ phá là cả kênh bị 429.',
      'Proxy giải quyết bằng tiêu đề `X-Forwarded-For` (XFF): “tôi chuyển tiếp yêu cầu này cho địa chỉ …”. Nó **nối thêm** vào cuối, không xoá thứ có sẵn.'
    ] },

    { k: 'h', t: 'X-Forwarded-For là thứ người gửi viết được' },
    { k: 'ma', ngon: 'text', t: ma`
      Người gửi tự thêm tiêu đề:   X-Forwarded-For: 1.2.3.4
      Proxy nhận, nối IP thật:     X-Forwarded-For: 1.2.3.4, 198.51.100.7
                                                    ↑ tự khai  ↑ proxy ghi
    ` },
    { k: 'ma', ngon: 'js', t: ma`
      // CÁCH SAI — trước đây 8 chỗ trong mã nguồn dự án viết thế này:
      const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.ip;

      // CÁCH ĐÚNG — server/src/nen-tang.js và index.js:
      app.set('trust proxy', 1);   // tin ĐÚNG MỘT chặng proxy
      // … rồi mọi nơi chỉ đọc req.ip (qua layIpThat)
    ` },
    { k: 'ds', t: [
      'Phần tử `[0]` là phần **người gửi tự điền**. Thêm một dòng tiêu đề là giả được IP bất kỳ. Chú thích trong `server/src/lib/helpers.js` liệt kê hậu quả: chống tin rác vô hiệu (đổi IP giả mỗi lần gửi), giới hạn đăng nhập sai bị vượt nên dò được mật khẩu, nhật ký ghi IP bịa.',
      '`trust proxy 1` bảo Express: có đúng **một** chặng proxy đáng tin đứng ngay trước. Express lấy phần tử **cuối** của XFF (thứ proxy đó ghi) làm `req.ip`. Hai chặng (một CDN rồi tới Nginx) thì là `2`: lấy phần tử thứ hai tính từ cuối.',
      '`trust proxy true` là tin **mọi** chặng: Express lấy phần tử **đầu**, tức là quay về cách sai. Số chặng phải khớp đúng hạ tầng thật.'
    ] },
    { k: 'luat', t: '“IP chỉ lấy từ `req.ip` (đã qua `trust proxy`). Không bao giờ tin header client tự đặt.” (CLAUDE.md, luật 3)' },

    { k: 'h', t: 'Khi người gửi đi vòng qua proxy' },
    { k: 'p', t: '`trust proxy 1` tin “chặng ngay trước”. Nhưng nếu cổng 4000 của app **mở ra Internet**, kẻ tấn công nối thẳng vào đó: lúc ấy **hắn** là chặng ngay trước, và phần tử cuối của XFF là thứ hắn tự viết. Chặn IP cán bộ, giới hạn lượt, tất cả bị lách. Cách chặn nằm ở chỗ app **nghe**.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/nen-tang.js (rút gọn)
      export function diaChiNghe() {
        const h = process.env.HOST ?? '';
        if (h === '') return undefined;      // trống: nghe mọi địa chỉ (Render bắt buộc thế)
        if (h === 'localhost' || DANG_IPV4.test(h) || (h.includes(':') && DANG_IPV6.test(h))) return h;
        throw new Error(\`HOST="\${h}" không hợp lệ — ghi một địa chỉ IP (vd 127.0.0.1) hoặc để trống\`);
      }

      // điểm khởi động:
      app.listen(PORT, diaChiNghe(), () => { … });
    ` },
    { k: 'ds', t: [
      'Đứng sau Nginx **trên cùng máy**: ghi `HOST=127.0.0.1`. App chỉ nhận kết nối từ chính máy đó, kể cả khi tường lửa bị cấu hình sai. Chỉ Nginx gọi được app.',
      'Giá trị `HOST` lạ thì **ném lỗi, không khởi động**: “Fail-safe, không fail-open.” Một lỗi gõ không được âm thầm thành “nghe mọi địa chỉ”.',
      'Khai danh sách IP cơ quan (`ADMIN_ALLOWED_IPS`) mà `HOST` không phải địa chỉ nội bộ thì máy chủ in một **cảnh báo đỏ** lúc khởi động (`canhBaoChanIpKhongAnToan`). Không từ chối khởi động, vì có hạ tầng hợp lệ đặt Nginx ở máy khác; nhưng báo to để người vận hành kiểm tường lửa.'
    ] },

    { k: 'h', t: 'Chuẩn hoá ở một chỗ' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/helpers.js (rút gọn)
      export function layIpThat(req) {
        const tho = String(req?.ip || '').trim();
        const daBoc = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(tho);
        return (daBoc ? daBoc[1] : tho).slice(0, 45);
      }
    ` },
    { k: 'ds', t: [
      'Node có lúc trả `192.168.1.7`, có lúc trả `::ffff:192.168.1.7` cho **cùng** một máy (tuỳ socket chạy IPv4 hay hai ngăn xếp). Không bóc tiền tố thì một người thành hai khoá đếm.',
      'Chỉ bóc khi phần còn lại đúng là IPv4, để không cắt nhầm một IPv6 thật.',
      'Chuẩn hoá nằm **trong** hàm, không để nơi gọi tự làm: chuỗi IP được **băm** rồi dùng làm khoá đối chiếu ở nhiều nơi. Hai chỗ chuẩn hoá khác nhau là hai bản băm khác nhau, và mọi phép đối chiếu âm thầm trượt.'
    ] },

    { k: 'h', t: 'CGNAT và IPv6: một IP không phải một người' },
    { k: 'ds', t: [
      '**CGNAT**: nhà mạng 4G cho nhiều thuê bao ra Internet bằng chung một IPv4. Một lần vào trang gọi chừng 5 yêu cầu xem; 100 người chung IP cùng mở trang lúc có tin nóng là 500 yêu cầu từ “một IP”. Vì vậy dự án **tách** giới hạn xem và gửi ([[61]]), và không bao giờ khoá hẳn một IP vì tin rác ([[80]]).',
      '**IPv6**: nhà mạng cấp cho **mỗi** thuê bao cả một dải /64 (2^64 địa chỉ), và điện thoại tự đổi địa chỉ tạm thời trong dải. Đếm theo địa chỉ đầy đủ thì một máy đổi địa chỉ mỗi lần là thoát mọi giới hạn. Vì vậy đếm theo **dải /64**: bốn nhóm đầu.',
      'Hai hàm, hai việc: `layIpThat(req)` trả địa chỉ **đầy đủ** cho nhật ký và danh sách IP cơ quan; `khoaIp(req)` trả **khoá đếm** (IPv4 nguyên, IPv6 gom /64) cho mọi bộ giới hạn.',
      'IPv6 **chứa** một IPv4 (dạng `::ffff:…` viết khác chuẩn, hay địa chỉ của bộ chuyển đổi NAT64 `64:ff9b::/96`) thì khoá là IPv4 bên trong. Gom chúng về /64 thì mọi khách đi qua bộ chuyển đổi chung **một** khoá, và một kẻ phá làm cạn lượt của tất cả.'
    ] },
    { k: 'canh', t: 'Giới hạn theo mạng chỉ **hãm tốc độ**. Chú thích của `khoaIp` nói thẳng: kẻ thuê cả một dải /48 vẫn có 65.536 dải /64. Lớp chặn chính là xác minh người thật ([[79]]) và các bộ đếm theo hồ sơ, số điện thoại, thiết bị.' },
    { k: 'du-an', t: 'Mở `server/src/lib/helpers.js`, đọc trọn khối chú thích trên `layIpThat` và trên `gomDaiIp`. Rồi chạy `grep -rn "x-forwarded-for" server/src` và đọc từng chỗ còn nhắc tới tiêu đề này: chỗ nào **đọc** nó để lấy IP? (Lúc viết bài, không chỗ nào đọc nó: chỉ còn chú thích và một câu cảnh báo in lúc khởi động.)' }
  ],
  lam: [
    { k: 'thu', id: '60t', loai: 'js',
      de: 'Viết `layIp(xff, ipKetNoi, soChang)` làm đúng việc Express làm với `trust proxy soChang`. `xff` là chuỗi tiêu đề `X-Forwarded-For` (có thể rỗng; các phần tử cách nhau bằng dấu phẩy, có thể có khoảng trắng hoặc phần tử rỗng); `ipKetNoi` là IP mà socket thấy. Dựng danh sách `[ipKetNoi, …các phần tử XFF xếp từ CUỐI lên ĐẦU]`. Trả phần tử ở vị trí `soChang`; nếu danh sách ngắn hơn thì trả phần tử cuối danh sách (tức phần tử đầu của XFF).',
      mau: ma`
        function layIp(xff, ipKetNoi, soChang) {
          return xff.split(',')[0] || ipKetNoi;
        }
      `,
      giai: ma`
        function layIp(xff, ipKetNoi, soChang) {
          const cacChang = String(xff || '').split(',').map((s) => s.trim()).filter(Boolean);
          const ds = [ipKetNoi, ...cacChang.reverse()];
          return ds[Math.min(soChang, ds.length - 1)];
        }
      `,
      giai_thich: 'Đếm từ phía máy chủ ra: vị trí 0 là socket (chính proxy, hay kẻ nối thẳng), vị trí 1 là thứ proxy gần nhất ghi, vị trí 2 là thứ proxy kế đó ghi. Phần người gửi tự khai luôn nằm **xa nhất** về phía đầu, nên với số chặng đúng, nó không bao giờ được chọn. Bản mẫu là đúng cách sai cũ của dự án: lấy phần tử đầu, ai thêm một dòng tiêu đề là đổi được IP.',
      goi_y: ['Tách và làm sạch: `xff.split(\',\').map((s) => s.trim()).filter(Boolean)`.', '`[ipKetNoi, ...cacChang.reverse()]` đặt chặng gần máy chủ nhất lên trước.', 'Vị trí: `Math.min(soChang, ds.length - 1)`.'],
      kiem: [
        { goi: 'layIp', vao: ['', '10.0.0.5', 1], ra: '10.0.0.5' },
        { goi: 'layIp', vao: ['198.51.100.7', '10.0.0.5', 1], ra: '198.51.100.7' },
        { goi: 'layIp', vao: ['1.2.3.4, 198.51.100.7', '10.0.0.5', 1], ra: '198.51.100.7', bao: 'Phần người gửi tự khai bị bỏ qua.' },
        { goi: 'layIp', vao: ['1.2.3.4, 198.51.100.7', '10.0.0.5', 0], ra: '10.0.0.5' },
        { goi: 'layIp', vao: ['1.2.3.4, 198.51.100.7, 172.16.0.2', '10.0.0.5', 2], ra: '198.51.100.7', bao: 'Hai chặng proxy: lấy thứ chặng xa hơn ghi.' },
        { goi: 'layIp', vao: [' 198.51.100.7 ,', '10.0.0.5', 1], ra: '198.51.100.7' },
        { goi: 'layIp', vao: ['198.51.100.7', '10.0.0.5', 5], ra: '198.51.100.7' },
        { goi: 'layIp', vao: ['2001:db8::7', '10.0.0.5', 1], ra: '2001:db8::7' }
      ] },
    { k: 'thu', id: '60t2', loai: 'js',
      de: 'Viết hai hàm. `chuanHoaIp(ip)`: bỏ khoảng trắng hai đầu, bỏ phần chỉ số vùng từ dấu `%` trở đi (như `fe80::1%eth0`), bóc tiền tố `::ffff:` (không phân biệt hoa thường) **chỉ khi** phần còn lại đúng dạng IPv4 bốn số, rồi cắt còn tối đa 45 ký tự. `khoaDem(ip)`: chuẩn hoá trước; không có dấu `:` (IPv4) thì trả nguyên; IPv6 thì mở `::` thành đủ 8 nhóm (nhóm thiếu là `0`), lấy **4 nhóm đầu**, viết mỗi nhóm bằng chữ thường, bỏ số 0 đứng đầu, nối bằng `:` rồi thêm `::/64`.',
      mau: ma`
        function chuanHoaIp(ip) {
          return ip.replace('::ffff:', '');
        }

        function khoaDem(ip) {
          return chuanHoaIp(ip);
        }
      `,
      giai: HAM_IP,
      giai_thich: '`split(\'::\')` cho phần trước và sau chỗ viết tắt; số nhóm `0` cần chèn là `8 - trai.length - phai.length`. `parseInt(h, 16).toString(16)` vừa đổi `DB8` thành `db8`, vừa bỏ số 0 đầu (`00AA` thành `aa`), nên mọi cách viết của cùng một dải ra **cùng một** khoá. Hàm thật `gomDaiIp` của dự án còn lo thêm dạng IPv6 chứa IPv4 (NAT64) như phần học kể. Bản mẫu: `replace(\'::ffff:\', …)` bóc cả khi đứng giữa chuỗi và không bỏ khoảng trắng; IPv6 thì đếm theo địa chỉ đầy đủ, máy đổi địa chỉ là thoát giới hạn.',
      goi_y: ['Bóc tiền tố: `/^::ffff:(\\d{1,3}(?:\\.\\d{1,3}){3})$/i.exec(s)`.', 'Mở rộng: `const [dau, sau] = s.split(\'::\')`; `trai`, `phai` là các nhóm hai bên; chèn `Array(8 - trai.length - phai.length).fill(\'0\')` vào giữa.', '`nhom.slice(0, 4).map((h) => parseInt(h, 16).toString(16)).join(\':\') + \'::/64\'`.'],
      kiem: [
        { goi: 'chuanHoaIp', vao: ['  ::FFFF:198.51.100.7 '], ra: '198.51.100.7' },
        { goi: 'chuanHoaIp', vao: ['::ffff:2001:db8::1'], ra: '::ffff:2001:db8::1', bao: 'Chỉ bóc khi phần còn lại là IPv4.' },
        { goi: 'chuanHoaIp', vao: ['fe80::1%eth0'], ra: 'fe80::1' },
        { goi: 'khoaDem', vao: ['203.0.113.10'], ra: '203.0.113.10' },
        { goi: 'khoaDem', vao: ['::ffff:203.0.113.10'], ra: '203.0.113.10' },
        { goi: 'khoaDem', vao: ['2001:db8:aa:bb:1:2:3:4'], ra: '2001:db8:aa:bb::/64' },
        { goi: 'khoaDem', vao: ['2001:db8:aa:bb:ffff:1::9'], ra: '2001:db8:aa:bb::/64', bao: 'Địa chỉ tạm thời khác, cùng dải: cùng khoá.' },
        { goi: 'khoaDem', vao: ['2001:DB8:00AA:0BB::7'], ra: '2001:db8:aa:bb::/64' },
        { goi: 'khoaDem', vao: ['2001:db8::7'], ra: '2001:db8:0:0::/64' },
        { goi: 'khoaDem', vao: ['2001:db8:aa:cc::1'], ra: '2001:db8:aa:cc::/64' }
      ] },
    { k: 'may', tieu: 'Giả IP trên máy bạn', buoc: [
      'Thêm vào máy chủ của bạn: `app.get(\'/ip\', (req, res) => res.json({ ip: req.ip, xff: req.headers[\'x-forwarded-for\'] || null }));`. Chưa đặt `trust proxy`.',
      'Gõ `curl http://localhost:4000/ip` rồi `curl -H "X-Forwarded-For: 1.2.3.4" http://localhost:4000/ip`. `ip` có đổi không?',
      'Thêm `app.set(\'trust proxy\', true);`, khởi động lại, gõ lại lệnh thứ hai. Bây giờ `ip` là gì? Đó là lý do không bao giờ đặt `true`.',
      'Đổi thành `app.set(\'trust proxy\', 1);`, gõ `curl -H "X-Forwarded-For: 1.2.3.4, 198.51.100.7" http://localhost:4000/ip`. `ip` là phần tử nào? Ở đây không có proxy nào thật, nên chính bạn là “chặng ngay trước”: đúng tình huống nối thẳng vào cổng app ở phần học.',
      'Chạy `HOST=127.0.0.1 node index.js` trên máy có `app.listen(4000, process.env.HOST)`: từ một máy khác trong cùng mạng Wi-Fi, mở `http://<IP máy bạn>:4000/ip` còn được không?'
    ] }
  ],
  kiem: [
    { id: '60a', hoi: 'Tiêu đề `X-Forwarded-For: 1.2.3.4, 198.51.100.7` tới app sau **một** proxy. Phần nào do người gửi tự khai được?', chon: ['Cả hai do proxy ghi', '`198.51.100.7`', 'Không phần nào', '`1.2.3.4`: proxy chỉ nối thêm vào cuối, phần đứng trước là thứ người gửi viết'], dung: 3, giai: 'Lấy `[0]` là lấy đúng phần người gửi tự điền.' },
    { id: '60b', hoi: '`app.set(\'trust proxy\', true)` làm gì sai?', chon: ['Không sai gì', 'Tin mọi chặng nên Express lấy phần tử đầu XFF: người gửi tự chọn được IP của mình', 'Tắt hẳn `req.ip`', 'Làm máy chủ chậm'], dung: 1, giai: 'Số chặng phải khớp hạ tầng thật: dự án dùng `1`.' },
    { id: '60c', hoi: 'App sau Nginx cùng máy, nhưng cổng 4000 lỡ mở ra Internet. Vì sao đó là chuyện lớn?', chon: ['Kẻ tấn công nối thẳng vào cổng app thì chính hắn là “chặng ngay trước”, và tự viết XFF để lách mọi lớp chặn theo IP', 'Vì cổng 4000 chậm hơn cổng 443', 'Vì Nginx sẽ tắt', 'Không sao, có `trust proxy 1` rồi'], dung: 0, giai: 'Vì vậy ghi `HOST=127.0.0.1`.' },
    { id: '60d', hoi: '`HOST` được ghi một giá trị lạ (gõ nhầm). Máy chủ dự án làm gì?', chon: ['Nghe mọi địa chỉ cho chắc', 'Bỏ qua và nghe `localhost`', 'Ném lỗi, không khởi động', 'In cảnh báo rồi chạy tiếp'], dung: 2, giai: '“Fail-safe, không fail-open.”' },
    { id: '60e', hoi: 'Vì sao `layIpThat` bóc tiền tố `::ffff:`?', chon: ['Để rút ngắn nhật ký', 'Node trả cùng một máy lúc là `192.168.1.7`, lúc là `::ffff:192.168.1.7`; không bóc thì một người thành hai khoá đếm', 'Vì IPv6 bị cấm', 'Vì MySQL không lưu được dấu hai chấm'], dung: 1, giai: 'Chuẩn hoá ở một chỗ để mọi bản băm khớp nhau.' },
    { id: '60f', hoi: 'Vì sao giới hạn lượt đếm IPv6 theo dải /64 chứ không theo địa chỉ đầy đủ?', chon: ['Vì địa chỉ IPv6 quá dài để lưu', 'Vì IPv6 không có thật', 'Vì /64 nhanh hơn', 'Mỗi thuê bao có cả một dải /64 và điện thoại tự đổi địa chỉ trong dải: đếm theo địa chỉ đầy đủ là đổi địa chỉ là thoát'], dung: 3, giai: 'IPv4 thì giữ nguyên.' },
    { id: '60g', hoi: 'Nhật ký thao tác cán bộ nên ghi IP nào?', chon: ['Địa chỉ đầy đủ từ `layIpThat(req)`; khoá gom /64 chỉ dùng để đếm giới hạn', 'Khoá gom /64', 'Phần tử đầu của XFF', 'Không ghi IP'], dung: 0, giai: 'Hai hàm, hai việc.' },
    { id: '60h', hoi: 'Vì sao không thể chỉ dựa vào giới hạn theo IP để chặn tin rác?', chon: ['Vì IP luôn đúng', 'Vì giới hạn IP tốn bộ nhớ', 'CGNAT gộp hàng trăm người vào một IP, còn kẻ có nhiều dải /64 thì đổi được mạng: theo IP chỉ hãm tốc độ', 'Vì Express không đọc được IP'], dung: 2, giai: 'Lớp chặn chính là xác minh người thật và bộ đếm theo hồ sơ, số điện thoại, thiết bị.' }
  ],
  them: [
    { k: 'thu', id: '60u', loai: 'express', cao: true,
      env: { ADMIN_ALLOWED_IPS: '203.0.113.50, 203.0.113.51' },
      de: 'Dùng hai hàm có sẵn (lời giải 60t2). (1) Trạm `chanTheoIp`: danh sách lấy từ `process.env.ADMIN_ALLOWED_IPS` (cách nhau bằng dấu phẩy, bỏ khoảng trắng, bỏ phần tử rỗng); danh sách rỗng thì cho qua hết; không thì `chuanHoaIp(req.ip)` phải có trong danh sách, sai thì **403** `{ error: \'Trang cán bộ chỉ truy cập được từ mạng cơ quan.\' }`. Chỉ đọc `req.ip`, **không** đọc tiêu đề nào. Gắn cho `GET /api/admin/ho-so` (trả `{ ok: true }`). (2) Trạm `gioiHanGui`: đếm theo `khoaDem(req.ip)`, mỗi khoá tối đa **3** lượt, lượt thứ 4 trở đi trả **429** `{ error: \'Bạn gửi quá nhanh.\' }`. Gắn cho `POST /api/gui` (trả **201** `{ ok: true }`).',
      mau: NEN_60U + '\n' + ma`
        const app = express();
        app.use(express.json());

        function ipNguoiGui(req) {
          return req.headers['x-forwarded-for']?.split(',')[0] || req.ip;
        }

        function chanTheoIp(req, res, next) {
          const ds = process.env.ADMIN_ALLOWED_IPS.split(',');
          if (!ds.includes(ipNguoiGui(req))) return res.status(403).json({ error: 'Trang cán bộ chỉ truy cập được từ mạng cơ quan.' });
          next();
        }

        const dem = new Map();
        function gioiHanGui(req, res, next) {
          const k = ipNguoiGui(req);
          dem.set(k, (dem.get(k) || 0) + 1);
          if (dem.get(k) > 3) return res.status(429).json({ error: 'Bạn gửi quá nhanh.' });
          next();
        }

        app.get('/api/admin/ho-so', chanTheoIp, (req, res) => res.json({ ok: true }));
        app.post('/api/gui', gioiHanGui, (req, res) => res.status(201).json({ ok: true }));
        app.listen(4000);
      `,
      giai: NEN_60U + '\n' + ma`
        const app = express();
        app.use(express.json());

        const IP_CO_QUAN = (process.env.ADMIN_ALLOWED_IPS || '')
          .split(',').map((s) => s.trim()).filter(Boolean);

        function chanTheoIp(req, res, next) {
          if (IP_CO_QUAN.length === 0) return next();          // chưa khai: không chặn (lúc thử)
          if (IP_CO_QUAN.includes(chuanHoaIp(req.ip))) return next();
          return res.status(403).json({ error: 'Trang cán bộ chỉ truy cập được từ mạng cơ quan.' });
        }

        const demGui = new Map();
        function gioiHanGui(req, res, next) {
          const k = khoaDem(req.ip);
          const n = (demGui.get(k) || 0) + 1;
          demGui.set(k, n);
          if (n > 3) return res.status(429).json({ error: 'Bạn gửi quá nhanh.' });
          next();
        }

        app.get('/api/admin/ho-so', chanTheoIp, (req, res) => res.json({ ok: true }));
        app.post('/api/gui', gioiHanGui, (req, res) => res.status(201).json({ ok: true }));
        app.use((req, res) => res.status(404).json({ error: 'Endpoint không tồn tại.' }));
        app.listen(4000);
      `,
      giai_thich: 'Danh sách IP cơ quan so với địa chỉ **đầy đủ** đã chuẩn hoá; bộ đếm dùng **khoá đếm**. Không dòng nào đọc `x-forwarded-for`: ở máy thật, `req.ip` đã được Express tính từ tiêu đề đó theo `trust proxy`, đúng một lần, đúng một cách. Chú ý nhánh “danh sách rỗng thì cho qua”: dự án chọn vậy cho lúc chạy thử và ghi rõ trong chú thích; vì là ngoại lệ với luật fail-safe nên máy chủ in cảnh báo lúc khởi động cho trường hợp nguy hiểm hơn. Bản mẫu: tin XFF nên ai khai `X-Forwarded-For: 203.0.113.50` cũng vào trang cán bộ; đếm theo địa chỉ đầy đủ nên đổi địa chỉ IPv6 là thoát; không bỏ khoảng trắng nên IP thứ hai trong biến không bao giờ khớp.',
      goi_y: ['Danh sách: `(process.env.ADMIN_ALLOWED_IPS || \'\').split(\',\').map((s) => s.trim()).filter(Boolean)`.', 'So: `IP_CO_QUAN.includes(chuanHoaIp(req.ip))`; đếm: `khoaDem(req.ip)`.', 'Gắn trạm cho riêng một route: `app.get(\'/api/admin/ho-so\', chanTheoIp, (req, res) => …)`.'],
      mau_yc: [
        { method: 'GET', url: '/api/admin/ho-so', ip: '198.51.100.7', headers: { 'X-Forwarded-For': '203.0.113.50' }, ten: 'khai IP giả' },
        { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:bb::1', body: {}, ten: 'gửi từ IPv6' }
      ],
      kiem: [
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', ip: '203.0.113.50' }, trang_thai: 200, json_co: { ok: true } },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', ip: '203.0.113.51' }, trang_thai: 200, bao: 'IP thứ hai trong biến (có khoảng trắng phía trước) vẫn khớp.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', ip: '::ffff:203.0.113.50' }, trang_thai: 200 },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', ip: '198.51.100.7', headers: { 'X-Forwarded-For': '203.0.113.50' } }, trang_thai: 403, json_co: { error: 'Trang cán bộ chỉ truy cập được từ mạng cơ quan.' }, bao: 'Tự khai IP cơ quan trong tiêu đề: không được tin.' },
        { yeu_cau: { method: 'GET', url: '/api/admin/ho-so', ip: '203.0.113.10' }, trang_thai: 403 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:bb::1', body: {} }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:bb::2', body: {} }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:bb:3:3:3:3', body: {} }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:bb:9:8:7:6', body: {} }, trang_thai: 429, json_co: { error: 'Bạn gửi quá nhanh.' }, bao: 'Đổi địa chỉ trong cùng dải /64: vẫn chung lượt.' },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '2001:db8:aa:cc::1', body: {} }, trang_thai: 201, bao: 'Dải /64 khác: lượt riêng.' },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '::ffff:198.51.100.20', body: {} }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '198.51.100.20', body: {}, headers: { 'X-Forwarded-For': '192.0.2.1' } }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '198.51.100.20', body: {}, headers: { 'X-Forwarded-For': '192.0.2.2' } }, trang_thai: 201 },
        { yeu_cau: { method: 'POST', url: '/api/gui', ip: '198.51.100.20', body: {}, headers: { 'X-Forwarded-For': '192.0.2.3' } }, trang_thai: 429, bao: 'Đổi XFF mỗi lần không thoát được giới hạn.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'expressjs.com: Express behind proxies', url: 'https://expressjs.com/en/guide/behind-proxies.html', loai: 'doc' },
      { ten: 'MDN: X-Forwarded-For', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-For', loai: 'doc' },
      { ten: 'Wikipedia: Carrier-grade NAT', url: 'https://en.wikipedia.org/wiki/Carrier-grade_NAT', loai: 'doc' },
      { ten: 'Wikipedia: IPv6 address', url: 'https://en.wikipedia.org/wiki/IPv6_address', loai: 'doc' },
      { ten: 'YouTube: X-Forwarded-For và reverse proxy (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=X-Forwarded-For+reverse+proxy+explained', loai: 'video' }
    ] }
  ]
};
