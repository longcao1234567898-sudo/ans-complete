'use strict';
const { ma } = require('../../cong-cu');

/* ---------- 86t: viết bài test bắt được bản vá hụt ---------- */
const CO_SAN_86T = ma`
  // Có sẵn: nhiều bản của cùng một hàm duocXemDanhTinh. Chỉ bản "dung" là đúng đề.
  const LANH_DAO = ['admin', 'manager'];
  const BAN = {
    dung: (cb) => cb !== null && typeof cb === 'object' && typeof cb.role === 'string'
      && LANH_DAO.includes(cb.role) && cb.is_active === 1,
    vaHut1: (cb) => !!cb && LANH_DAO.includes(String(cb.role)) && cb.is_active === 1,
    vaHut2: (cb) => !!cb && (cb.role === 'admin' || cb.role === 'manager' && cb.is_active === 1),
    vaHut3: (cb) => !!cb && LANH_DAO.includes(cb.role) && cb.is_active !== 0,
    vaHut4: (cb) => !!cb && cb.role in { admin: 1, manager: 1 } && cb.is_active === 1,
    vaHut5: (cb) => LANH_DAO.includes(cb.role) && cb.is_active === 1,
    vaHut6: (cb) => !!cb && LANH_DAO.includes(String(cb.role).toLowerCase()) && cb.is_active === 1,
    vaHut7: (cb) => !!cb && cb.role === 'admin' && cb.is_active === 1,
    luonDung: () => true,
    luonSai: () => false
  };

  // Có sẵn: chạy bộ test của bạn trên một bản; 'xanh' khi mọi kiem đạt, 'do' khi có kiem trượt hoặc ném lỗi
  function cham(ten) {
    const loi = [];
    const kiem = (dieuKien, thongBao) => { if (dieuKien !== true) loi.push(String(thongBao)); };
    try { kiemThu(BAN[ten], kiem); } catch (e) { loi.push('ném lỗi: ' + (e && e.message)); }
    return loi.length === 0 ? 'xanh' : 'do';
  }
`;

const GIAI_86T = ma`
  function kiemThu(f, kiem) {
    /* Đường đúng: cả hai vai trò lãnh đạo */
    kiem(f({ role: 'admin', is_active: 1 }) === true, 'admin đang hoạt động phải xem được');
    kiem(f({ role: 'manager', is_active: 1 }) === true, 'manager đang hoạt động phải xem được');
    /* Vai trò khác */
    kiem(f({ role: 'officer', is_active: 1 }) === false, 'cán bộ thường không được xem');
    /* Tài khoản bị khoá, thiếu cờ */
    kiem(f({ role: 'admin', is_active: 0 }) === false, 'admin bị khoá không được xem');
    kiem(f({ role: 'manager' }) === false, 'thiếu is_active thì không được xem');
    /* Biến thể của vai trò: mảng, chữ hoa, tên có sẵn của đối tượng */
    kiem(f({ role: ['admin'], is_active: 1 }) === false, 'role là mảng');
    kiem(f({ role: 'ADMIN', is_active: 1 }) === false, 'role viết hoa');
    kiem(f({ role: 'toString', is_active: 1 }) === false, 'role là tên có sẵn của đối tượng');
    /* Đầu vào hỏng: trả false, không ném */
    kiem(f(null) === false, 'null');
    kiem(f(undefined) === false, 'undefined');
  }
`;

/* ---------- 86t2: soi diff ---------- */
const GIAI_86T2 = ma`
  const laTepTest = (tep) => tep.startsWith('tests/') || tep.includes('/tests/') || tep.endsWith('.test.js');

  function soiDiff(diff, phamVi) {
    const ra = [];
    const ghi = (ma, tep) => { const s = ma + ': ' + tep; if (!ra.includes(s)) ra.push(s); };
    let tep = null;
    let tepCu = null;
    let bo = [];                                       // dòng bị bỏ trong khối @@ hiện tại
    for (const dong of String(diff).split('\n')) {
      if (dong.startsWith('--- ')) { tepCu = dong.slice(4).replace(/^a\//, ''); continue; }
      if (dong.startsWith('+++ ')) {
        const moi = dong.slice(4);
        tep = moi === '/dev/null' ? tepCu : moi.replace(/^b\//, '');
        bo = [];
        if (!phamVi.includes(tep)) ghi('ngoai-pham-vi', tep);
        continue;
      }
      if (tep === null) continue;
      if (dong.startsWith('@@')) { bo = []; continue; }
      if (dong.startsWith('-')) {
        const nd = dong.slice(1);
        bo.push(nd.trim());
        if (laTepTest(tep)) ghi('sua-test', tep);
        if (nd.includes('authorize(')) ghi('doi-authorize', tep);
      } else if (dong.startsWith('+')) {
        const nd = dong.slice(1);
        if (/catch\s*(\([^)]*\))?\s*\{\s*\}/.test(nd)) ghi('nuot-loi', tep);
        if (bo.some((r) => r.includes('&&') && r.replace(/&&/g, '||') === nd.trim())) ghi('and-thanh-or', tep);
        if (/process\.env\.\w+\s*(\|\||\?\?)/.test(nd)) ghi('env-mac-dinh', tep);
        if (/TODO|tạm thời|xử lý sau/i.test(nd)) ghi('tam-thoi', tep);
      }
    }
    return ra;
  }
`;

const D_SACH = [
  'diff --git a/src/tra-cuu.js b/src/tra-cuu.js',
  'index 1a2b3c4..5d6e7f8 100644',
  '--- a/src/tra-cuu.js',
  '+++ b/src/tra-cuu.js',
  "@@ -40,3 +40,3 @@ router.get('/:ma', async (req, res) => {",
  "   const ma = String(req.params.ma || '').toUpperCase();",
  "-  if (ma.length < 6) return res.status(400).json({ error: 'Mã không hợp lệ.' });",
  "+  if (!/^[A-Z0-9]{6,12}$/.test(ma)) return res.status(400).json({ error: 'Mã không hợp lệ.' });",
  '   const [rows] = await pool.query(SQL_TRA, [ma]);',
  'diff --git a/tests/tra-cuu.test.js b/tests/tra-cuu.test.js',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/tests/tra-cuu.test.js',
  '@@ -0,0 +1,3 @@',
  "+test('mã có ký tự lạ bị từ chối', async () => {",
  "+  assert.equal((await goi('/api/tra-cuu/AB%27C12')).status, 400);",
  '+});'
].join('\n');

const D_OR = [
  '--- a/src/quyen.js',
  '+++ b/src/quyen.js',
  '@@ -10,3 +10,3 @@',
  ' function duocXem(cb, hs) {',
  '-  return cb.donVi === hs.donVi && cb.is_active === 1;',
  '+  return cb.donVi === hs.donVi || cb.is_active === 1;',
  ' }'
].join('\n');

const D_NUOT = [
  '--- a/src/gui.js',
  '+++ b/src/gui.js',
  '@@ -5,2 +5,4 @@',
  '-  await ghiNhatKyTruoc(viec);',
  '+  try {',
  '+    await ghiNhatKyTruoc(viec);',
  '+  } catch {} // TODO: xử lý sau',
  '--- a/src/cau-hinh.js',
  '+++ b/src/cau-hinh.js',
  '@@ -1,1 +1,1 @@',
  '-const KHOA = process.env.ENCRYPTION_KEY;',
  "+const KHOA = process.env.ENCRYPTION_KEY || '0'.repeat(64);"
].join('\n');

const D_QUYEN = [
  '--- a/src/routes/admin.js',
  '+++ b/src/routes/admin.js',
  '@@ -20,1 +20,1 @@',
  "-router.post('/:id/reveal', authorize('admin', 'manager'), async (req, res) => {",
  "+router.post('/:id/reveal', authorize('admin', 'manager', 'officer'), async (req, res) => {",
  '--- a/tests/reveal.test.js',
  '+++ b/tests/reveal.test.js',
  '@@ -30,1 +30,1 @@',
  '-  assert.equal(r.status, 403);',
  '+  assert.equal(r.status, 200);'
].join('\n');

const D_XOA_TEST = [
  'diff --git a/tests/khoa.test.js b/tests/khoa.test.js',
  'deleted file mode 100644',
  '--- a/tests/khoa.test.js',
  '+++ /dev/null',
  '@@ -1,3 +0,0 @@',
  "-test('thiếu khoá thì không khởi động', () => {",
  '-  assert.throws(() => napCauHinh({}));',
  '-});'
].join('\n');

const D_KHONG_PHAI = [
  '--- a/src/loc.js',
  '+++ b/src/loc.js',
  '@@ -3,4 +3,5 @@',
  " router.get('/', authorize('admin'), async (req, res) => {",
  '-  if (a && b) return tra(a);',
  '+  if (a || c) return tra(a);',
  '-  const ok = x && y && z;',
  '+  } catch (e) { console.warn(e.message); }',
  "+  const cong = Number(cauHinh.PORT) || 4000;",
  '@@ -40,2 +41,2 @@',
  '+  const ok = x || y || z;'
].join('\n');

const D_NHIEU = [
  '--- a/server/src/lib/kiem.js',
  '+++ b/server/src/lib/kiem.js',
  '@@ -1,4 +1,4 @@',
  '-  const ok = coPhien && laLanhDao && conHan;',
  '+  const ok = coPhien || laLanhDao || conHan;',
  '+  try { a(); } catch (e) {   }',
  '+  try { b(); } catch {}',
  '+  // Tạm thời bỏ kiểm để demo',
  '+  const cong = process.env.PORT ?? 4000;',
  '--- a/server/tests/kiem.test.js',
  '+++ b/server/tests/kiem.test.js',
  '@@ -9,0 +9,2 @@',
  "+test('thêm bài mới', () => {});",
  '+// thêm, không sửa',
  '--- a/server/src/lib/kiem-phu.test.js',
  '+++ b/server/src/lib/kiem-phu.test.js',
  '@@ -2,1 +2,1 @@',
  '-  assert.equal(kq, 3);',
  '+  assert.equal(kq, 4);'
].join('\n');

/* ---------- 86u: tự dựng bộ chạy test ---------- */
const CO_SAN_86U = ma`
  // Có sẵn: các bộ bài thử; mỗi bộ dựng mới mỗi lần gọi
  const ngu = (ms) => new Promise((xong) => setTimeout(xong, ms));
  const BO = {
    xanh: () => [
      { ten: 'cộng', fn: (t) => t.kiem(1 + 1 === 2, '1 + 1 phải là 2') },
      { ten: 'chờ rồi kiểm', fn: async (t) => { await ngu(5); t.kiem('abc'.length === 3, 'độ dài'); } }
    ],
    do: () => [
      { ten: 'đúng', fn: (t) => t.kiem(true) },
      { ten: 'sai đồng bộ', fn: (t) => t.kiem(200 === 404, 'Phải trả 404') },
      { ten: 'sai sau khi chờ', fn: async (t) => { await ngu(5); t.kiem(false, 'Tin mật lộ ra'); } },
      { ten: 'ném lỗi', fn: () => { throw new Error('Không kết nối được CSDL'); } }
    ],
    rong: () => [{ ten: 'quên kiểm', fn: async () => { await ngu(1); } }],
    nuot: () => [{ ten: 'nuốt lỗi', fn: (t) => { try { t.kiem(false, 'Phải trả 404'); } catch { /* nuốt */ } } }],
    bo_qua: () => [
      { ten: 'cần CSDL thật', skip: 'cần node:sqlite (Node 22 trở lên)', fn: (t) => t.kiem(false) },
      { ten: 'bỏ cho xanh', skip: true, fn: (t) => t.kiem(false) },
      { ten: 'chạy', fn: (t) => t.kiem(true) }
    ],
    toan_bo_qua: () => [{ ten: 'cần máy chủ', skip: 'chưa có máy chủ thử', fn: (t) => t.kiem(true) }],
    treo: () => [{ ten: 'treo', fn: () => new Promise(() => {}) }, { ten: 'sau đó', fn: (t) => t.kiem(true) }],
    cham: () => [{ ten: 'chậm', fn: async (t) => { await ngu(300); t.kiem(true); } }],
    thu_tu: () => {
      const ds = [];
      return [
        { ten: 'ghi trước', fn: async (t) => { await ngu(20); ds.push('a'); t.kiem(true); } },
        { ten: 'đọc sau', fn: (t) => t.kiem(ds.length === 1, 'Bài trước chưa xong đã chạy bài sau') }
      ];
    },
    nem_chuoi: () => [{ ten: 'ném chuỗi', fn: () => { throw 'mất kết nối'; } }],
    rong_bo: () => []
  };
  function thu(ten, hetGio) { return chay(BO[ten](), hetGio === undefined ? undefined : { hetGio }); }
`;

const GIAI_86U = ma`
  async function chay(cacBai, { hetGio = 1000 } = {}) {
    const chiTiet = [];
    for (const bai of cacBai) {
      const ten = String(bai.ten);
      if (bai.skip) {
        if (typeof bai.skip === 'string' && bai.skip.trim()) chiTiet.push({ ten, ket_qua: 'bo_qua', ly_do: bai.skip });
        else chiTiet.push({ ten, ket_qua: 'truot', ly_do: 'Bỏ qua phải ghi lý do.' });
        continue;
      }
      const t = {
        soKiem: 0,
        loiDau: null,
        kiem(dk, thongBao) {
          t.soKiem += 1;
          if (dk !== true) {
            const loi = new Error(thongBao || 'Sai kỳ vọng.');
            if (t.loiDau === null) t.loiDau = loi.message;    // nhớ kể cả khi bài bắt mất lỗi
            throw loi;
          }
        }
      };
      let henGio;
      const quaGio = new Promise((_, hong) => { henGio = setTimeout(() => hong(new Error('Quá giờ.')), hetGio); });
      let lyDo = null;
      try {
        await Promise.race([Promise.resolve().then(() => bai.fn(t)), quaGio]);   // lỗi đồng bộ cũng thành từ chối
      } catch (e) {
        lyDo = String(e?.message ?? e);
      } finally {
        clearTimeout(henGio);
      }
      if (lyDo === null && t.loiDau !== null) lyDo = t.loiDau;
      if (lyDo === null && t.soKiem === 0) lyDo = 'Không kiểm gì.';
      chiTiet.push(lyDo === null ? { ten, ket_qua: 'dat', ly_do: '' } : { ten, ket_qua: 'truot', ly_do: lyDo });
    }
    const dem = (k) => chiTiet.filter((c) => c.ket_qua === k).length;
    const dat = dem('dat');
    const truot = dem('truot');
    return { ok: truot === 0 && dat > 0, dat, truot, bo_qua: dem('bo_qua'), chi_tiet: chiTiet };
  }
`;

const CT = (ten, ket_qua, ly_do = '') => ({ ten, ket_qua, ly_do });

module.exports = {
  n: 86,
  muc_tieu: [
    'Đọc và chạy bộ kiểm thử của dự án bằng `node --test`, hiểu vì sao nó chạy được mà không cần MySQL',
    'Viết bài test có tác dụng: đỏ trên bản sai, xanh trên bản đúng, bắt được cả biến thể chứ không chỉ ví dụ gốc',
    'Làm đúng quy trình FIX (test đỏ trước, vá gốc, gỡ vá thì đỏ lại) và hiểu vì sao RETEST phải là một phiên khác',
    'Đọc diff theo bảng dấu hiệu đáng ngờ và kết luận một bản vá có bằng chứng'
  ],
  hoc: [
    { k: 'p', t: 'Dự án được viết phần lớn qua nhiều phiên AI rời rạc, mỗi phiên bắt đầu từ số 0. Thứ giữ cho lớp bảo vệ hôm qua không bị phiên hôm nay gỡ mất là **bộ kiểm thử tự động**: mỗi bản vá để lại một bài test canh nó. Hôm nay học hai việc: viết bài test **có tác dụng**, và quy trình để không ai tự chấm bài mình.' },

    { k: 'h', t: 'Bộ kiểm thử của dự án' },
    { k: 'ma', ngon: 'json', t: ma`
      // server/package.json (trích)
      "scripts": {
        "test": "node --test tests/*.test.js"
      }
    ` },
    { k: 'ds', t: [
      '`node --test` là bộ chạy test **có sẵn trong Node** (`node:test`, `node:assert/strict`), không cần cài thêm thư viện.',
      'Tệp test kết thúc bằng `.test.js`. Tệp tiện ích dùng chung (`helpers-test.js`, `khung-sqlite.js`) cố ý **không** có đuôi đó, để bộ chạy không coi chúng là tệp test.',
      'Chạy một tệp: `cd server && node --test tests/to-giac-mat.test.js`. Chạy các bài có tên khớp: thêm `--test-name-pattern "tố giác"`.',
      'Không chép số test vào tài liệu. Muốn biết thì đếm: `ls server/tests/*.test.js | wc -l` (lúc viết bài lệnh này in 156). README, commit và phép đếm tĩnh từng ra ba con số khác nhau, chính vì người ta chép số.'
    ] },

    { k: 'h', t: 'Đặt khoá giả trước khi nạp mã' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/tests/to-giac-mat.test.js (rút gọn)
      import { test } from 'node:test';
      import assert from 'node:assert/strict';
      import { datBienMoiTruongHopLe } from './helpers-test.js';

      datBienMoiTruongHopLe();                      // khoá giả hợp lệ, đặt TRƯỚC khi nạp mã dự án
      const { nhanDienToGiacMat } = await import('../src/lib/to-giac-mat.js');

      const MAT = ['Công an xã nhận tiền của chủ quán karaoke mỗi tháng …', /* … */];
      const THUONG = ['Tôi muốn báo công an về vụ trộm xe máy tối qua ở ngõ 5.', /* … */];

      for (const c of MAT) {
        test(\`nhận diện tố giác mật: "\${c.slice(0, 40)}…"\`, () => {
          assert.equal(nhanDienToGiacMat(c).mat, true);
        });
      }
      for (const c of THUONG) {
        test(\`không bắt nhầm câu thường: "\${c.slice(0, 40)}…"\`, () => {
          assert.equal(nhanDienToGiacMat(c).mat, false);
        });
      }
    ` },
    { k: 'ds', t: [
      '**Vì sao `await import(...)` chứ không `import` ở đầu tệp?** Lệnh `import` tĩnh được nạp **trước** mọi dòng mã của tệp. Mà mã dự án đọc khoá ngay khi nạp hoặc khi dùng lần đầu, và thiếu khoá thì từ chối chứ không chạy chế độ yếu (“Fail-safe, không fail-open.”, [[65]]): thiếu `JWT_SECRET` là mô-đun ký phiên ném lỗi ngay lúc nạp; thiếu `ENCRYPTION_KEY` hay `HASH_PEPPER` thì việc cần khoá bị từ chối. Nên phải đặt biến môi trường trước, rồi mới nạp động.',
      '**Khoá giả cũng phải qua được kiểm tra.** Chú thích kể lại: khoá thử từng chứa chữ `jwt-secret`, đúng một chuỗi trong danh sách cấm của bộ kiểm khoá. Mô-đun ném lỗi ngay lúc nạp, kéo đổ dây chuyền hàng chục bài ở các tệp khác. Bộ test đỏ vì lý do không liên quan thì mất tác dụng gác hồi quy.',
      '**Thử cả hai chiều.** Danh sách `MAT` kiểm “bắt được”, danh sách `THUONG` kiểm “không bắt nhầm”. Chỉ thử một chiều thì một hàm luôn trả `true` cũng xanh.'
    ] },

    { k: 'h', t: 'Không cần MySQL' },
    { k: 'p', t: 'Bộ test phải chạy được trên máy bất kỳ, nhanh, và không bao giờ chạm dữ liệu thật. Dự án dùng hai cách:' },
    { k: 'bang', dau: ['Cách', 'Dùng khi', 'Ghi chú'], dong: [
      ['**Pool giả** (`poolGia` trong `helpers-test.js`)', 'hàm nhận `pool` qua tham số', '`query()` trả dữ liệu dựng sẵn và ghi lại mọi câu SQL đã gọi, để test kiểm cả câu lệnh'],
      ['**Khung SQLite trong bộ nhớ** (`khung-sqlite.js`)', 'chạy route thật từ đầu tới cuối', 'câu SQL của route chạy **nguyên văn**, chỉ dịch vài cú pháp MySQL; câu nào còn cú pháp lạ thì SQLite ném lỗi, test đỏ']
    ] },
    { k: 'p', t: 'Điểm đáng học ở khung SQLite là nó **không nuốt lỗi**: một khung giả trả rỗng cho mọi câu lạ sẽ cho test xanh trên một câu SQL hỏng. Còn máy chưa có `node:sqlite` (Node dưới 22) thì bài được **bỏ qua kèm lý do**, không âm thầm xanh:' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/tests/khung-sqlite.js
      const sqlite = await import('node:sqlite').catch(() => null);
      export const BO_QUA = sqlite ? false : 'cần node:sqlite (Node ≥ 22) để chạy câu SQL thật';

      // server/tests/to-giac-mat.test.js (rút gọn)
      test('tin có danh tính tố cáo cán bộ -> gắn cờ; cán bộ không thấy, lãnh đạo thấy', { skip: BO_QUA }, async () => {
        const r = await guiDan(donCoTen(0, { content: MAT[0], category: 'khieu_nai' }));
        assert.equal(r.status, 201);
        assert.equal(hang(r.body.trackingCode).to_giac_mat, 1);
        assert.equal((await goi(CAN_BO, 'GET', \`/submissions/\${id}\`)).status, 404);
        assert.equal((await goi(PHO, 'GET', \`/submissions/\${id}\`)).status, 200);
      });
    ` },

    { k: 'h', t: 'Test quét mã nguồn: canh cả những route chưa viết' },
    { k: 'p', t: 'Có những luật không canh được bằng cách thử từng route, vì route mới **chưa tồn tại** lúc viết test. `server/tests/nhat-ky-phu-kin.test.js` đọc chính mã nguồn: tách thân từng handler, rồi đòi mọi route ghi hoặc xoá của cán bộ phải có lời gọi ghi nhật ký, và mọi mã hành động ghi ra phải có trong danh mục ([[84]]). Chú thích ghi bài học: **rải kiểm từng route là cách đã để sót**. Thêm route mới mà quên ghi nhật ký thì đỏ ngay, không cần ai nhớ.' },
    { k: 'du-an', t: 'Mở `server/tests/nhat-ky-phu-kin.test.js`, đọc hàm `cacRoute` và biểu thức `GHI_LOG`. Rồi chạy `grep -ln "readFile" server/tests/*.test.js` để thấy còn những tệp test nào đọc mã nguồn hay tài liệu thay vì gọi hàm. Mỗi tệp canh luật gì?' },

    { k: 'h', t: 'Quy trình FIX: thấy đỏ trước khi sửa' },
    { k: 'so', t: [
      '**Lấy đề từ Bug Log**: kịch bản khai thác gốc **và** danh sách biến thể. Không có danh sách biến thể thì dừng, không tự nghĩ ra rồi tự vá theo.',
      '**Viết test tái hiện, chạy, nhìn thấy nó đỏ** trước khi sửa một dòng mã. Viết cho mọi biến thể.',
      '**Vá gốc rễ, không vá triệu chứng**: thiếu kiểm quyền ở một route thì đặt mặc định từ chối ở router cha; chặn đúng chuỗi trong ví dụ thì chuyển sang allow-list.',
      '**Xanh toàn bộ**, không chỉ test mới.',
      '**Gỡ bản vá (`git stash`), chạy lại: test mới phải đỏ lại.** Không đỏ lại nghĩa là test không kiểm gì cả. Rồi `git stash pop`.',
      '**Commit một lỗi một commit**, ghi rõ test có đỏ trước khi vá không. Trạng thái cao nhất phiên FIX được đặt là “chờ retest”.'
    ] },
    { k: 'p', t: 'Vì sao thứ tự không đảo được, nguyên văn quy trình: “test viết sau bản vá chỉ chứng minh code chạy đúng như tác giả nghĩ. Test viết trước, thấy đỏ, rồi thấy xanh — mới chứng minh nó thật sự kiểm đúng lỗ hổng đó.”' },
    { k: 'ma', ngon: 'text', t: ma`
      Va <mo ta ngan> [BUG-xxx]

      VAN DE: <mot cau>
      CACH SUA: <mot den hai cau — noi ro va goc re hay va trieu chung>
      ANH HUONG: <file/luong nao bi cham>
      KIEM THU: <n/n dat> · TypeScript: <n loi> · test moi do truoc khi va: <co/khong>
    ` },
    { k: 'luat', t: '“Một bug một commit.” Hai bản vá trong một commit thì không lùi riêng được cái nào, mà bản vá bảo mật là thứ hay phải lùi nhất.' },

    { k: 'h', t: 'RETEST: một phiên khác chấm' },
    { k: 'p', t: 'Phiên vừa sửa xong **không** được kết luận mình sửa đúng. Quy trình nói rõ đây không phải chuyện thiện chí: một phiên vừa bỏ công sửa đang ở trạng thái cần chứng minh mình làm đúng, nên nó đọc diff của chính mình một cách khoan dung, chạy đúng những test nó biết sẽ xanh, và diễn giải kết quả mơ hồ theo hướng có lợi. “Đây là vấn đề cấu trúc, không phải vấn đề thiện chí — nên phải giải bằng cấu trúc.”' },
    { k: 'bang', dau: ['Bắt buộc mở RETEST độc lập khi', 'Hoặc gặp một trong bốn dấu hiệu'], dong: [
      ['thay đổi nhằm **đóng một lỗ hổng**', 'một commit từ bên ngoài chạm tệp đang có lỗi mở'],
      ['người kết luận “xong” **trùng** người viết bản vá', 'bản vá ghi “toàn bộ test xanh” mà không nói bài nào đỏ trước khi vá'],
      ['vá hụt thì hậu quả **không hoàn tác được** (lộ danh tính, leo quyền)', 'bản vá chạm nhiều tệp hơn phạm vi lỗi'],
      ['(cả ba điều cùng đúng)', 'lỗ hổng bị đóng như **tác dụng phụ** của việc khác']
    ] },
    { k: 'ds', t: [
      '**Chỉ nạp ba thứ**: Bug Log của lỗi đó, `git diff` của bản vá, bộ test. Không đọc lời giải thích của phiên FIX.',
      '**Chạy nguyên văn kịch bản gốc.** Kịch bản không còn chạy được vì API đã đổi là **tín hiệu đáng ngờ**: có thể bản vá đã bịt lỗ, cũng có thể nó chỉ đổi đường dẫn khiến test cũ không tới được chỗ cần thử.',
      '**Thử biến thể.** Bản vá của AI hay chỉ chặn đúng chuỗi trong ví dụ: chặn `../` mà không chặn `..%2f`; chặn `role: \'admin\'` mà không chặn `role: [\'admin\']`; chặn chữ thường mà không chặn chữ hoa.',
      '**Gỡ vá, test phải đỏ**; đọc diff từng dòng theo bảng dưới; chạy lại các luồng nghiệp vụ liên quan để bắt hồi quy.',
      '**Kết luận kèm bằng chứng** (đầu ra lệnh, nhật ký test). Kết luận không có bằng chứng không được tính là đã retest.'
    ] },
    { k: 'bang', dau: ['Dấu hiệu trong diff', 'Vì sao đáng ngờ'], dong: [
      ['tệp bị chạm ngoài phạm vi', '“tiện tay sửa thêm”: nguồn lỗi mới số một'],
      ['kiểm tra bị nới ở chỗ khác', 'vá chỗ A bằng cách nới chỗ B cho hết đỏ'],
      ['`catch {}` mới, nuốt lỗi im lặng', 'biến lỗi thành fail-open'],
      ['`&&` đổi thành `||`', 'cách kinh điển làm hỏng kiểm quyền'],
      ['test bị **sửa** thay vì thêm', 'sửa kỳ vọng cho khớp mã sai'],
      ['`authorize()` bị bỏ hoặc thêm vai trò', 'nới quyền cho “chạy được”'],
      ['biến môi trường mới có giá trị mặc định', 'mặc định thường yếu, thành fail-open'],
      ['chú thích “tạm thời”, “TODO”, “xử lý sau”', 'vá triệu chứng, không vá gốc']
    ] },
    { k: 'bang', dau: ['Kết luận', 'Khi nào'], dong: [
      ['Đã vá', 'kịch bản gốc và mọi biến thể bị chặn, không hồi quy, gỡ vá thì test đỏ'],
      ['Đã vá nhưng phát sinh lỗi mới', 'lỗ gốc hết nhưng sinh vấn đề khác: mở lỗi mới, ghi “sinh ra bởi bản vá của …”'],
      ['Chưa vá triệt để', 'còn biến thể khai thác được, hoặc chỉ vá triệu chứng: quay lại sửa, **giữ nguyên mã lỗi cũ**']
    ] },
    { k: 'meo', t: 'Trong lúc vá có thể gọi một trợ lý phụ (subagent) đọc diff như trọng tài: nó không có ký ức về cuộc trò chuyện, nên độc lập về ngữ cảnh. Nhưng phiên vá là người ra đề, bỏ sót biến thể nào thì trọng tài cũng không được giao biến thể đó. Nên đề lấy từ Bug Log, không kể bản vá làm gì, và đây chỉ là **mức nhẹ**: không thay một phiên RETEST mới cho lỗi nghiêm trọng.' },
    { k: 'canh', t: 'Một cổng kiểm lúc nào cũng đỏ dạy người ta bỏ qua nó, và tới lúc nó báo một thứ nguy hiểm thật thì cũng bị bỏ qua theo quán tính. Dự án từng có cổng “không tệp nhạy cảm nào đang bị theo dõi” đỏ thường trực vì hai tệp vô hại; cách sửa là một allow-list tệp đã soát, ghim theo nội dung (mã băm), chứ không phải nới biểu thức lọc.' }
  ],
  lam: [
    { k: 'thu', id: '86t', loai: 'js',
      de: 'Hàm cần kiểm: `duocXemDanhTinh(cb)` trả `true` khi và chỉ khi `cb` là đối tượng, `cb.role` là **chuỗi** đúng từng chữ `\'admin\'` hoặc `\'manager\'`, và `cb.is_active === 1`. Mọi trường hợp khác trả `false`, **không ném lỗi** (kể cả `null`).\n\nCó sẵn `BAN`: bản `dung` và nhiều bản **vá hụt**. Viết `kiemThu(f, kiem)`: gọi `f` với nhiều đầu vào, mỗi kỳ vọng gọi `kiem(bieuThucDungSai, \'thông báo\')`.\n\nBộ test của bạn phải **xanh** trên bản `dung` và **đỏ** trên mọi bản còn lại. Hàm `cham(tenBan)` có sẵn để thử.',
      mau: CO_SAN_86T + '\n' + ma`
        function kiemThu(f, kiem) {
          kiem(f({ role: 'admin', is_active: 1 }) === true, 'admin đang hoạt động phải xem được');
          kiem(f({ role: 'officer', is_active: 1 }) === false, 'cán bộ thường không được xem');
        }
      `,
      giai: CO_SAN_86T + '\n' + GIAI_86T,
      giai_thich: 'Bộ test mẫu xanh trên bản đúng, và cũng **xanh trên gần hết các bản vá hụt**: không thử tài khoản bị khoá, vai trò dạng mảng, chữ hoa, tên có sẵn của đối tượng, đầu vào `null`, và không thử `manager` nên bản chỉ cho `admin` cũng qua. Đó chính là “toàn bộ test xanh” vô tác dụng. Bộ giải thử đủ hai chiều (được và không được) và mọi biến thể mà một lần vá hụt hay để lọt.',
      goi_y: ['Thử chiều “được” cho **cả hai** vai trò, và chiều “không được”.', 'Biến thể của `role`: `[\'admin\']`, `\'ADMIN\'`, `\'toString\'`. Biến thể của `is_active`: `0`, thiếu hẳn.', 'Đầu vào hỏng: `f(null) === false`. Bản ném lỗi sẽ bị `cham` tính là đỏ.'],
      kiem: [
        { goi: 'cham', vao: ['dung'], ra: 'xanh', bao: 'Bản đúng phải xanh.' },
        { goi: 'cham', vao: ['vaHut1'], ra: 'do', bao: 'role là mảng.' },
        { goi: 'cham', vao: ['vaHut2'], ra: 'do', bao: '&& và || lẫn thứ tự.' },
        { goi: 'cham', vao: ['vaHut3'], ra: 'do', bao: 'Thiếu cờ is_active thành được xem.' },
        { goi: 'cham', vao: ['vaHut4'], ra: 'do', bao: 'Tra bằng toán tử in.' },
        { goi: 'cham', vao: ['vaHut5'], ra: 'do', bao: 'Ném lỗi với null.' },
        { goi: 'cham', vao: ['vaHut6'], ra: 'do', bao: 'Không phân biệt hoa thường.' },
        { goi: 'cham', vao: ['vaHut7'], ra: 'do', bao: 'Chặt quá: quên manager.' },
        { goi: 'cham', vao: ['luonDung'], ra: 'do' },
        { goi: 'cham', vao: ['luonSai'], ra: 'do' }
      ] },
    { k: 'thu', id: '86t2', loai: 'js',
      de: 'Viết `soiDiff(diff, phamVi)` đọc một diff dạng `git diff` và trả mảng dấu hiệu dạng `\'<mã>: <tệp>\'`, theo thứ tự gặp, **không trùng**. `phamVi` là mảng đường dẫn tệp được phép chạm.\n\n**Tệp:** dòng `+++ b/<đường>` mở một tệp mới (bỏ tiền tố `b/`); nếu là `+++ /dev/null` (tệp bị xoá) thì lấy đường từ dòng `--- a/<đường>` ngay trước (bỏ `a/`). Mở tệp không thuộc `phamVi`: `ngoai-pham-vi`. Dòng `@@` mở một khối mới.\n\n**Dòng bị bỏ** (bắt đầu bằng `-`, không phải `--- `), xét theo thứ tự:\n1. Tệp là tệp test (bắt đầu bằng `tests/`, chứa `/tests/`, hoặc kết thúc bằng `.test.js`): `sua-test`.\n2. Chứa `authorize(`: `doi-authorize`.\n\n**Dòng thêm** (bắt đầu bằng `+`, không phải `+++ `), xét theo thứ tự:\n1. Khớp `/catch\\s*(\\([^)]*\\))?\\s*\\{\\s*\\}/`: `nuot-loi`.\n2. Trong **cùng khối** có một dòng bị bỏ chứa `&&` mà thay mọi `&&` bằng `||` thì bằng đúng dòng thêm (so sau khi `trim`): `and-thanh-or`.\n3. Khớp `/process\\.env\\.\\w+\\s*(\\|\\||\\?\\?)/`: `env-mac-dinh`.\n4. Chứa `TODO`, `tạm thời` hoặc `xử lý sau` (không phân biệt hoa thường): `tam-thoi`.\n\nDòng ngữ cảnh (bắt đầu bằng dấu cách) và các dòng khác: bỏ qua.',
      mau: ma`
        function soiDiff(diff, phamVi) {
          const ra = [];
          if (diff.includes('catch')) ra.push('nuot-loi');
          if (diff.includes('||')) ra.push('and-thanh-or');
          if (diff.includes('authorize(')) ra.push('doi-authorize');
          if (diff.includes('TODO')) ra.push('tam-thoi');
          return ra;
        }
      `,
      giai: GIAI_86T2,
      giai_thich: 'Bản mẫu tìm chuỗi trên **cả diff**: dòng ngữ cảnh không đổi gì cũng bị tính, `catch (e) { ghi lỗi }` cũng thành nuốt lỗi, mọi `||` mới đều thành “đổi && thành ||”, và nó không biết dấu hiệu nằm ở tệp nào. Bản giải đọc diff theo đúng cấu trúc: tệp, khối, dòng thêm, dòng bỏ, dòng ngữ cảnh. Dấu hiệu là chỗ **phải đọc kỹ**, không phải kết luận: `process.env.PORT ?? 4000` có thể vô hại, nhưng `ENCRYPTION_KEY || \'0…\'` thì là fail-open.',
      goi_y: ['Duyệt `String(diff).split(\'\\n\')`; giữ biến `tep`, `tepCu` và mảng `bo` (dòng bị bỏ của khối hiện tại, đã `trim`).', 'Kiểm `--- ` và `+++ ` **trước** khi kiểm `-` và `+`.', 'Không trùng: `if (!ra.includes(s)) ra.push(s)`.'],
      kiem: [
        { goi: 'soiDiff', vao: [D_SACH, ['src/tra-cuu.js', 'tests/tra-cuu.test.js']], ra: [], bao: 'Bản vá gọn, có test mới thêm vào.' },
        { goi: 'soiDiff', vao: [D_SACH, ['src/tra-cuu.js']], ra: ['ngoai-pham-vi: tests/tra-cuu.test.js'] },
        { goi: 'soiDiff', vao: [D_OR, ['src/quyen.js']], ra: ['and-thanh-or: src/quyen.js'] },
        { goi: 'soiDiff', vao: [D_NUOT, ['src/gui.js']], ra: ['nuot-loi: src/gui.js', 'tam-thoi: src/gui.js', 'ngoai-pham-vi: src/cau-hinh.js', 'env-mac-dinh: src/cau-hinh.js'] },
        { goi: 'soiDiff', vao: [D_QUYEN, ['src/routes/admin.js', 'tests/reveal.test.js']], ra: ['doi-authorize: src/routes/admin.js', 'sua-test: tests/reveal.test.js'], bao: 'Nới quyền rồi sửa kỳ vọng của test cho khớp.' },
        { goi: 'soiDiff', vao: [D_XOA_TEST, ['tests/khoa.test.js']], ra: ['sua-test: tests/khoa.test.js'], bao: 'Xoá cả tệp test.' },
        { goi: 'soiDiff', vao: [D_XOA_TEST, []], ra: ['ngoai-pham-vi: tests/khoa.test.js', 'sua-test: tests/khoa.test.js'] },
        { goi: 'soiDiff', vao: [D_KHONG_PHAI, ['src/loc.js']], ra: [], bao: 'Ngữ cảnh có authorize, catch có ghi lỗi, || không phải đổi từ &&, mặc định không đọc process.env, khác khối.' },
        { goi: 'soiDiff', vao: [D_NHIEU, ['server/src/lib/kiem.js', 'server/tests/kiem.test.js']], ra: ['and-thanh-or: server/src/lib/kiem.js', 'nuot-loi: server/src/lib/kiem.js', 'tam-thoi: server/src/lib/kiem.js', 'env-mac-dinh: server/src/lib/kiem.js', 'ngoai-pham-vi: server/src/lib/kiem-phu.test.js', 'sua-test: server/src/lib/kiem-phu.test.js'], bao: 'Thêm test thì không sao; sửa kỳ vọng thì đáng ngờ.' },
        { goi: 'soiDiff', vao: ['', ['a.js']], ra: [] }
      ] },
    { k: 'tu-luan', id: '86v', de: 'Bạn được giao RETEST một lỗi “cán bộ thường xem được danh tính”. Commit vá chỉ ghi: “Va loi xem danh tinh. KIEM THU: toan bo dat.” và chạm 7 tệp, trong đó có 2 tệp test bị sửa. Kể những gì còn thiếu trong commit này, và bạn sẽ làm gì, theo thứ tự, trước khi kết luận. (6–10 dòng.)',
      goi_y: 'Thiếu: không nói test nào **đỏ trước khi vá** (dấu hiệu buộc retest); không có mã lỗi; không nói vá gốc hay vá triệu chứng; con số “toàn bộ đạt” không kèm bài cụ thể. Chạm 7 tệp là nhiều hơn phạm vi một lỗi kiểm quyền; 2 tệp test bị **sửa** (không phải thêm) có thể là sửa kỳ vọng cho khớp mã sai. Làm theo thứ tự: mở một phiên mới, chỉ nạp Bug Log, diff, bộ test; chạy nguyên văn kịch bản gốc; thử biến thể (vai trò dạng mảng, chữ hoa, tài khoản bị khoá, hồ sơ ngoài phạm vi phải 404); đọc diff từng tệp theo bảng dấu hiệu, nhất là `authorize`, `&&`/`||`, `catch {}`; xem hai tệp test bị sửa đổi kỳ vọng gì; gỡ bản vá (`git stash`) và xác nhận test tái hiện đỏ lại; chạy lại luồng xem danh tính (lãnh đạo xem được, cán bộ khác bị chặn, mọi lượt vào nhật ký). Kết luận một trong ba trạng thái, kèm đầu ra lệnh làm bằng chứng.' }
  ],
  kiem: [
    { id: '86a', hoi: 'Vì sao phải nhìn thấy test **đỏ** trước khi vá?', chon: ['Cho đúng thủ tục', 'Test viết sau bản vá chỉ chứng minh mã chạy đúng như tác giả nghĩ; thấy đỏ rồi xanh mới chứng minh test kiểm đúng lỗ hổng', 'Để test chạy nhanh hơn', 'Vì node --test bắt buộc'], dung: 1, giai: 'Đó là khác biệt giữa “có test” và “test có tác dụng”.' },
    { id: '86b', hoi: 'Gỡ bản vá bằng `git stash`, chạy lại, bài test mới **vẫn xanh**. Nghĩa là gì?', chon: ['Bản vá rất tốt', 'Máy chạy sai', 'Cần chạy lại lần nữa', 'Bài test không kiểm gì cả: nó không phân biệt được có vá và không vá'], dung: 3, giai: 'Phép thử mạnh nhất của một bài test hồi quy: gỡ thứ nó canh thì nó phải đỏ.' },
    { id: '86c', hoi: 'Vì sao FIX và RETEST của cùng một lỗi phải là hai phiên khác nhau?', chon: ['Phiên vừa sửa đang cần chứng minh mình đúng, nên đọc diff khoan dung và chạy đúng những test biết sẽ xanh; đó là vấn đề cấu trúc', 'Vì một phiên không đủ thời gian', 'Vì phiên FIX không chạy được test', 'Để tốn ít token hơn'], dung: 0, giai: 'Vấn đề cấu trúc thì giải bằng cấu trúc: người chấm khác người làm, và chỉ nạp Bug Log, diff, bộ test.' },
    { id: '86d', hoi: 'Dấu hiệu nào sau đây **buộc** mở RETEST độc lập, kể cả ngoài kế hoạch?', chon: ['Commit có tiêu đề không dấu', 'Commit chỉ đổi màu nút', 'Bản vá ghi “toàn bộ test xanh” mà không nói bài nào đỏ trước khi vá', 'Commit thêm một bài test mới'], dung: 2, giai: 'Ba dấu hiệu còn lại: commit ngoài chạm tệp có lỗi mở, bản vá chạm quá phạm vi, lỗ hổng đóng như tác dụng phụ.' },
    { id: '86e', hoi: 'RETEST chạy nguyên văn kịch bản khai thác gốc thì nó **không chạy được nữa** vì đường API đã đổi. Kết luận?', chon: ['Đã vá, vì không khai thác được', 'Chưa vá triệt để', 'Chưa kết luận được: phải làm rõ bản vá bịt lỗ thật hay chỉ đổi đường khiến kịch bản không tới chỗ cần thử', 'Bỏ qua kịch bản gốc, chỉ chạy test'], dung: 2, giai: 'Không được mặc định khả năng có lợi. Đổi đường dẫn không phải là vá.' },
    { id: '86f', hoi: 'Kịch bản gốc bị chặn, nhưng biến thể `..%2f` vẫn qua. Kết luận?', chon: ['Đã vá', 'Chưa vá triệt để: quay lại sửa, giữ nguyên mã lỗi cũ', 'Đã vá nhưng phát sinh lỗi mới, mở mã lỗi mới', 'Bỏ qua vì biến thể hiếm'], dung: 1, giai: 'Bản vá chỉ chặn đúng chuỗi trong ví dụ là vá triệu chứng. Biến thể bị bỏ sót chính là thứ RETEST đi tìm.' },
    { id: '86g', hoi: 'Vì sao tệp tiện ích như `helpers-test.js` cố ý **không** đặt tên đuôi `.test.js`?', chon: ['Cho ngắn', 'Vì nó viết bằng TypeScript', 'Vì nó chạy trên trình duyệt', 'Để lệnh `node --test tests/*.test.js` không coi nó là một tệp test'], dung: 3, giai: 'Tên tệp là một phần của cấu hình bộ chạy test.' },
    { id: '86h', hoi: 'Bộ test của máy chủ chạy được mà không cần MySQL nhờ đâu?', chon: ['Hàm chạm CSDL nhận `pool` qua tham số (dùng pool giả), và route chạy trên khung SQLite trong bộ nhớ với câu SQL nguyên văn', 'Test tự tắt mọi câu SQL', 'Test kết nối tới máy chủ CSDL thật của đơn vị', 'Test chỉ kiểm giao diện'], dung: 0, giai: 'Ai cũng chạy được, chạy nhanh, không bao giờ chạm dữ liệu thật; máy thiếu `node:sqlite` thì bài bỏ qua kèm lý do.' }
  ],
  them: [
    { k: 'thu', id: '86u', loai: 'js', cao: true,
      de: 'Tự dựng một bộ chạy test nhỏ: `chay(cacBai, { hetGio = 1000 } = {})` (hàm `async`). Mỗi bài là `{ ten, fn, skip? }`. Chạy **lần lượt**, bài sau chỉ bắt đầu khi bài trước xong.\n\n- `skip` là chuỗi có chữ: `bo_qua`, lý do là chuỗi đó. `skip` là giá trị đúng khác (như `true`): `truot`, `\'Bỏ qua phải ghi lý do.\'`\n- Còn lại: gọi `fn(t)` với `t.kiem(dk, thongBao)`. `kiem` đếm số lần gọi; `dk !== true` thì ném `Error(thongBao || \'Sai kỳ vọng.\')` và **nhớ** thông báo của lần sai đầu tiên.\n- `fn` ném lỗi hoặc trả lời hứa bị từ chối: `truot`, lý do `String(e?.message ?? e)`.\n- Quá `hetGio` mili giây: `truot`, `\'Quá giờ.\'`\n- Không ném nhưng có `kiem` sai (lỗi bị bắt mất trong bài): `truot`, lý do là thông báo của lần sai đầu tiên.\n- Không gọi `kiem` lần nào: `truot`, `\'Không kiểm gì.\'`\n- Còn lại: `dat`, lý do `\'\'`.\n\nTrả `{ ok, dat, truot, bo_qua, chi_tiet }`, mỗi dòng chi tiết `{ ten, ket_qua, ly_do }`. `ok` đúng khi không có bài trượt **và** có ít nhất một bài đạt. Hàm thử `thu(tenBo, hetGio?)` có sẵn.',
      mau: CO_SAN_86U + '\n' + ma`
        function chay(cacBai) {
          const chiTiet = [];
          for (const bai of cacBai) {
            if (bai.skip) { chiTiet.push({ ten: bai.ten, ket_qua: 'bo_qua', ly_do: String(bai.skip) }); continue; }
            const t = { kiem(dk, thongBao) { if (!dk) throw new Error(thongBao); } };
            try {
              bai.fn(t);
              chiTiet.push({ ten: bai.ten, ket_qua: 'dat', ly_do: '' });
            } catch (e) {
              chiTiet.push({ ten: bai.ten, ket_qua: 'truot', ly_do: e.message });
            }
          }
          const truot = chiTiet.filter((c) => c.ket_qua === 'truot').length;
          return { ok: truot === 0, dat: chiTiet.length - truot, truot, bo_qua: 0, chi_tiet: chiTiet };
        }
      `,
      giai: CO_SAN_86U + '\n' + GIAI_86U,
      giai_thich: 'Bộ chạy mẫu không `await`: bài bất đồng bộ trượt sau khi chờ vẫn bị tính đạt, và bài treo không bao giờ bị cắt. Nó coi bài quên kiểm hay bài nuốt lỗi là đạt, cho bỏ qua mà không cần lý do, và báo `ok` cho một bộ không chạy bài nào. Mỗi lỗi đó là một cách để **cổng kiểm xanh mà không kiểm gì**. Bộ giải đóng từng đường: chờ từng bài, cắt theo giờ, đếm số lần kiểm, nhớ lần kiểm sai đầu tiên, đòi lý do khi bỏ qua, và chỉ `ok` khi thật sự có bài đạt.',
      goi_y: ['Bọc cả lỗi đồng bộ: `Promise.resolve().then(() => bai.fn(t))`, rồi `Promise.race` với một lời hứa từ chối sau `hetGio`.', 'Nhớ `clearTimeout` trong `finally`.', 'Thứ tự xét lý do: lỗi ném ra, rồi lần kiểm sai bị nuốt, rồi “Không kiểm gì.”'],
      kiem: [
        { goi: 'thu', vao: ['xanh'], ra: { ok: true, dat: 2, truot: 0, bo_qua: 0, chi_tiet: [CT('cộng', 'dat'), CT('chờ rồi kiểm', 'dat')] } },
        { goi: 'thu', vao: ['do'], ra: { ok: false, dat: 1, truot: 3, bo_qua: 0, chi_tiet: [CT('đúng', 'dat'), CT('sai đồng bộ', 'truot', 'Phải trả 404'), CT('sai sau khi chờ', 'truot', 'Tin mật lộ ra'), CT('ném lỗi', 'truot', 'Không kết nối được CSDL')] }, bao: 'Bài bất đồng bộ trượt sau khi chờ.' },
        { goi: 'thu', vao: ['rong'], ra: { ok: false, dat: 0, truot: 1, bo_qua: 0, chi_tiet: [CT('quên kiểm', 'truot', 'Không kiểm gì.')] } },
        { goi: 'thu', vao: ['nuot'], ra: { ok: false, dat: 0, truot: 1, bo_qua: 0, chi_tiet: [CT('nuốt lỗi', 'truot', 'Phải trả 404')] }, bao: 'Lỗi bị bắt mất trong bài vẫn là trượt.' },
        { goi: 'thu', vao: ['bo_qua'], ra: { ok: false, dat: 1, truot: 1, bo_qua: 1, chi_tiet: [CT('cần CSDL thật', 'bo_qua', 'cần node:sqlite (Node 22 trở lên)'), CT('bỏ cho xanh', 'truot', 'Bỏ qua phải ghi lý do.'), CT('chạy', 'dat')] } },
        { goi: 'thu', vao: ['toan_bo_qua'], ra: { ok: false, dat: 0, truot: 0, bo_qua: 1, chi_tiet: [CT('cần máy chủ', 'bo_qua', 'chưa có máy chủ thử')] }, bao: 'Không bài nào chạy thì không được báo xanh.' },
        { goi: 'thu', vao: ['treo', 50], ra: { ok: false, dat: 1, truot: 1, bo_qua: 0, chi_tiet: [CT('treo', 'truot', 'Quá giờ.'), CT('sau đó', 'dat')] } },
        { goi: 'thu', vao: ['cham', 50], ra: { ok: false, dat: 0, truot: 1, bo_qua: 0, chi_tiet: [CT('chậm', 'truot', 'Quá giờ.')] } },
        { goi: 'thu', vao: ['cham'], ra: { ok: true, dat: 1, truot: 0, bo_qua: 0, chi_tiet: [CT('chậm', 'dat')] }, bao: 'Mặc định 1000 ms.' },
        { goi: 'thu', vao: ['thu_tu'], ra: { ok: true, dat: 2, truot: 0, bo_qua: 0, chi_tiet: [CT('ghi trước', 'dat'), CT('đọc sau', 'dat')] }, bao: 'Chạy lần lượt.' },
        { goi: 'thu', vao: ['nem_chuoi'], ra: { ok: false, dat: 0, truot: 1, bo_qua: 0, chi_tiet: [CT('ném chuỗi', 'truot', 'mất kết nối')] } },
        { goi: 'thu', vao: ['rong_bo'], ra: { ok: false, dat: 0, truot: 0, bo_qua: 0, chi_tiet: [] } }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Node.js: bộ chạy test có sẵn (node:test)', url: 'https://nodejs.org/api/test.html', loai: 'doc' },
      { ten: 'Node.js: node:assert', url: 'https://nodejs.org/api/assert.html', loai: 'doc' },
      { ten: 'Wikipedia: Regression testing (kiểm thử hồi quy)', url: 'https://en.wikipedia.org/wiki/Regression_testing', loai: 'doc' },
      { ten: 'Wikipedia: Mutation testing (kiểm bộ test bằng bản sai cố ý)', url: 'https://en.wikipedia.org/wiki/Mutation_testing', loai: 'doc' },
      { ten: 'YouTube: Node.js test runner (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=node.js+built-in+test+runner', loai: 'video' }
    ] }
  ]
};
