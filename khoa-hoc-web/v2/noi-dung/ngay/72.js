'use strict';
const { ma } = require('../../cong-cu');

const NAP_72T = ma`
  CREATE TABLE dem_gioi_han (khoa TEXT PRIMARY KEY, so INTEGER NOT NULL, het_han INTEGER NOT NULL);
  INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES
    ('mang:a1', 2, 1100), ('mang:b2', 3, 1100), ('sdt:c3', 3, 950), ('sdt:d4', 1, 1000);
`;

const NAP_72T2 = ma`
  CREATE TABLE tin_den (id INTEGER PRIMARY KEY, khu_vuc TEXT NOT NULL, phut INTEGER NOT NULL);
  INSERT INTO tin_den (khu_vuc, phut) VALUES
    ('Khu phố 1', 3), ('Khu phố 1', 7), ('Khu phố 2', 12), ('Khu phố 1', 29), ('Khu phố 1', 31),
    ('Khu phố 2', 44), ('Khu phố 2', 59), ('Khu phố 1', 61), ('Khu phố 2', 60);
`;

const CO_SAN_72U = ma`
  // ---- có sẵn, giữ nguyên ----
  /* CSDL giả cho bảng khoa_gui_tam (cột khoa là KHOÁ CHÍNH). Mỗi câu lệnh "đi mạng" một nhịp:
     trong lúc chờ, yêu cầu khác chạy tiếp được, đúng như với MySQL thật. */
  const nhip = () => Promise.resolve();
  function loi(code) { const e = new Error(code); e.code = code; return e; }
  function taoCsdl(hong = null) {
    const bang = new Map();                      // khoa -> chu
    return {
      /* INSERT INTO khoa_gui_tam (khoa, chu) VALUES (?, ?) */
      async chen(khoa, chu) {
        await nhip();
        if (khoa === hong) throw loi('ECONNRESET');
        if (bang.has(khoa)) throw loi('ER_DUP_ENTRY');
        bang.set(khoa, chu);
      },
      /* DELETE FROM khoa_gui_tam WHERE khoa = ? AND chu = ? */
      async xoa(khoa, chu) {
        await nhip();
        if (bang.get(khoa) !== chu) return { affectedRows: 0 };
        bang.delete(khoa);
        return { affectedRows: 1 };
      },
      dangGiu: () => [...bang.keys()].sort(),
    };
  }
  let soChu = 0;
  const taoChu = () => 'chu-' + (++soChu);

  /* Các phép thử máy chấm gọi */
  async function motMinh(dsKhoa) {
    const db = taoCsdl();
    const a = await giuCho(db, dsKhoa);
    const luc = db.dangGiu();
    await a.nha();
    return { ok: a.ok, dangGiu: luc, sauKhiNha: db.dangGiu() };
  }
  async function haiCungLuc(khoaA, khoaB) {      // hai yêu cầu bắn cùng lúc
    const db = taoCsdl();
    const [a, b] = await Promise.all([giuCho(db, khoaA), giuCho(db, khoaB)]);
    const thang = [...new Set(a.ok ? khoaA : khoaB)].sort();
    const chiConNguoiThang = JSON.stringify(db.dangGiu()) === JSON.stringify(thang);
    await a.nha(); await b.nha();
    return { soOk: [a, b].filter((x) => x.ok).length, chiConNguoiThang, sauKhiNha: db.dangGiu() };
  }
  async function nhaHaiLan() {
    const db = taoCsdl();
    const a = await giuCho(db, ['mang:x']);
    await a.nha();
    const b = await giuCho(db, ['mang:x']);
    await a.nha();                                // finally gọi thêm lần nữa
    return { aOk: a.ok, bOk: b.ok, conLai: db.dangGiu() };
  }
  async function loiKhac() {                     // CSDL mất kết nối giữa chừng
    const db = taoCsdl('sdt:hong');
    try {
      await giuCho(db, ['mang:x', 'sdt:hong']);
      return { nem: false, conLai: db.dangGiu() };
    } catch (e) {
      return { nem: true, ma: e.code, conLai: db.dangGiu() };
    }
  }
  // ---- hết phần có sẵn ----
`;

const GIAI_72U = ma`
  async function giuCho(db, dsKhoa) {
    const ds = [...new Set(dsKhoa)].sort();     // cùng thứ tự cho mọi yêu cầu
    const chu = taoChu();
    const daGiu = [];
    let daNha = false;

    const nha = async () => {
      if (daNha) return;
      daNha = true;
      for (const khoa of daGiu) await db.xoa(khoa, chu);
    };

    for (const khoa of ds) {
      try {
        await db.chen(khoa, chu);
        daGiu.push(khoa);
      } catch (e) {
        await nha();                              // trả mọi chỗ đã giữ trước
        if (e.code === 'ER_DUP_ENTRY') return { ok: false, nha: async () => {} };
        throw e;                                  // lỗi thật: không giả làm "bận"
      }
    }
    return { ok: true, nha };
  }
`;

const DEM_SAU = [['mang:a1', 3, 1100], ['mang:b2', 3, 1100], ['mang:e5', 1, 1060], ['sdt:c3', 1, 1060], ['sdt:d4', 1, 1060]];

module.exports = {
  n: 72,
  muc_tieu: [
    'Viết được câu `UPDATE` có điều kiện mở cửa sổ mới **ngay trong cùng câu**, và biết vì sao tách câu “đặt lại” riêng là hở',
    'Dùng **khoá chính / khoá duy nhất** làm chỗ atomic: giữ chỗ gửi tin, một cảnh báo mỗi khung giờ, giành việc trong hàng đợi',
    'Đọc lỗi trùng khoá (`ER_DUP_ENTRY`, mã 1062) như một **tín hiệu**, tách nó khỏi lỗi thật; trả lại chỗ đã giữ khi hụt',
    'Thấy hai quyết định ngược nhau khi thiếu bảng (vẫn nhận tin / không mở phòng) và lý do của từng cái'
  ],
  hoc: [
    { k: 'p', t: '[[61]] đã cho thấy vì sao “đọc rồi mới ghi” là hở: giữa hai câu, yêu cầu khác chen vào. Hôm nay viết chính các câu SQL đóng chỗ hở đó. Nguyên tắc chung: **để CSDL làm phép kiểm và phép ghi trong cùng một bước**. CSDL khoá dòng (hoặc khoá chỉ mục) trong lúc làm; mã JS thì không khoá được gì giữa hai lần `await`.' },
    { k: 'bang', dau: ['Bước', 'Yêu cầu A', 'Yêu cầu B'], dong: [
      ['1', '`SELECT COUNT(*)` → 4 (giới hạn 5)', ''],
      ['2', '', '`SELECT COUNT(*)` → 4'],
      ['3', '`INSERT` → bảng có 5 tin', ''],
      ['4', '', '`INSERT` → 6 tin: vượt giới hạn']
    ] },
    { k: 'p', t: 'Node chỉ chạy một luồng, nhưng mỗi `await pool.query(…)` là một lần nhường chỗ; máy thật còn có thể chạy nhiều tiến trình. Chú thích đầu `server/src/lib/giu-cho-gui.js` ghi lại phép đo thật trước khi vá: gửi dồn cùng lúc thì nhận đủ cả lô, vượt giới hạn. Đọc con số trong tệp, đừng nhớ con số ở đây.' },

    { k: 'h', t: 'Cách 1: UPDATE có điều kiện, mở cửa sổ ngay trong câu' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/dem-gioi-han.js
      export async function giuLuot(pool, khoa, toiDa, giay) {
        await pool.query(
          \`INSERT INTO dem_gioi_han (khoa, so, het_han) VALUES (?, 0, NOW() + INTERVAL ? SECOND)
           ON DUPLICATE KEY UPDATE khoa = khoa\`,
          [khoa, giay]
        );
        const [kq] = await pool.query(
          \`UPDATE dem_gioi_han
              SET so = CASE WHEN het_han <= NOW() THEN 1 ELSE so + 1 END,
                  het_han = CASE WHEN het_han <= NOW() THEN NOW() + INTERVAL ? SECOND ELSE het_han END
            WHERE khoa = ? AND (so < ? OR het_han <= NOW())\`,
          [giay, khoa, toiDa]
        );
        return kq.affectedRows === 1;
      }
    ` },
    { k: 'ds', t: [
      '`INSERT … ON DUPLICATE KEY UPDATE khoa = khoa` bảo đảm khoá có dòng mà **không đụng** dòng đã có (gán cột cho chính nó là không đổi gì). Dùng `REPLACE` là xoá dòng cũ, bộ đếm về 0: kẻ phá gửi bao nhiêu cũng được đếm lại từ đầu.',
      'Câu `UPDATE` đặt điều kiện ở `WHERE`: còn lượt **hoặc** cửa sổ đã hết. Không thoả thì không đổi dòng nào, `affectedRows` là 0: hết lượt.',
      'Cửa sổ hết thì mở cửa sổ mới **trong cùng câu** bằng `CASE`. Tách thành câu “đặt lại” riêng thì hai yêu cầu song song có thể cùng đặt lại: B đặt `so` về 0 ngay sau khi A đã đếm lượt của mình, lượt của A biến mất.',
      'MySQL gán các cột của một câu `UPDATE` **từ trái sang phải**: cột gán sau thấy giá trị **mới** của cột gán trước. Vì vậy `so` phải gán trước `het_han`, để lúc gán `so` thì `het_han` vẫn là giá trị cũ. Chú thích trong tệp nói đúng điều này.'
    ] },
    { k: 'meo', t: 'SQLite (bài thử bên dưới) theo chuẩn SQL: mọi vế phải của `SET` đều đọc giá trị **cũ**, nên đổi thứ tự hai cột không đổi kết quả. Trên MySQL thì có. Khi chuyển câu giữa hai hệ, thứ tự gán là chỗ dễ vấp.' },

    { k: 'h', t: 'Cách 2: giữ chỗ bằng khoá chính' },
    { k: 'p', t: 'Có chỗ không gói được vào một câu: route gửi tin kiểm nhiều thứ (mạng, số điện thoại, nội dung) qua hàng chục bước rồi mới `INSERT`. Dự án không cố nhồi vào một câu, mà bắt mỗi yêu cầu **giữ chỗ** trước: chèn một dòng vào bảng có khoá chính là chính khoá cần đếm. Hai câu `INSERT` cùng khoá thì CSDL chỉ cho một câu thành công. Phần atomic nằm ở ràng buộc khoá chính, không nằm ở mã.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/giu-cho-gui.js (rút gọn)
      export function khoaCuaLanGui({ ipHash, phoneHash, contentHash }) {
        const ds = [];
        if (ipHash) ds.push(catKhoa('mang', ipHash));
        if (phoneHash) ds.push(catKhoa('sdt', phoneHash));
        if (contentHash) ds.push(catKhoa('noidung', contentHash));
        /* Sắp xếp để hai yêu cầu chung khoá luôn giữ theo cùng một thứ tự */
        return [...new Set(ds)].sort();
      }

      // trong giuCho(): mỗi khoá một câu INSERT; trùng khoá = người khác đang giữ
      await pool.query('INSERT INTO khoa_gui_tam (khoa, chu, het_han) VALUES (?, ?, ?)', [khoa, chu, hetHan]);
      // trả chỗ: chỉ xoá dòng của chính mình
      await pool.query('DELETE FROM khoa_gui_tam WHERE khoa = ? AND chu = ?', [khoa, chu]);
    ` },
    { k: 'ds', t: [
      'Trùng khoá (`ER_DUP_ENTRY`, mã 1062) là **tín hiệu giới hạn**: trả 429 ngay, không chờ, không thử lại. Người thật không gửi hai tin trong cùng một giây.',
      'Hụt một khoá thì **trả lại** những khoá đã giữ trước đó; không thì chúng nằm đó chặn người khác tới khi hết hạn.',
      '**Sắp xếp** danh sách khoá. A giữ `mang` rồi xin `sdt`, B giữ `sdt` rồi xin `mang`: mỗi bên cầm một nửa, cả hai cùng hụt, không ai gửi được. Cùng thứ tự thì một bên thắng ngay từ khoá đầu.',
      'Mỗi lần giữ mang một mã `chu` ngẫu nhiên (`crypto.randomUUID()`). Trả chỗ xoá theo `khoa` **và** `chu`: chỗ của mình đã hết hạn rồi bị người khác giữ lại thì dòng đó không còn là của mình.',
      'Chỗ giữ có hạn (`het_han`): máy chủ chết giữa chừng thì chỗ tự hết hạn, không treo mãi. Gặp trùng khoá mà dòng kia đã hết hạn thì xoá đúng dòng hết hạn đó (`affectedRows` cho biết ai xoá được) rồi giữ lại **một** lần.',
      'Lỗi khác trùng khoá (mất kết nối, InnoDB huỷ câu vì hai bên kẹt khoá nhau) **không phải** “quá giới hạn”: trả chỗ rồi ném tiếp. Câu bị huỷ vì kẹt khoá thì dự án thử lại vài lần, chờ lệch ngẫu nhiên để hai bên không lao vào lại cùng lúc.'
    ] },
    { k: 'p', t: 'Vì sao không dùng `GET_LOCK` của MySQL? Chú thích trong tệp trả lời: khoá đó gắn với **một kết nối**, phải giữ riêng kết nối suốt lúc xử lý tin. Bể kết nối nhỏ (xem `connectionLimit` trong `server/src/db.js`); một đợt gửi dồn sẽ giam hết kết nối chờ khoá, kéo sập cả trang cán bộ. Bảng giữ chỗ chỉ cần những câu ngắn như mọi câu khác.' },

    { k: 'h', t: 'Thiếu bảng: hai quyết định ngược nhau' },
    { k: 'bang', dau: ['Tệp', 'Chưa chạy tệp nâng cấp tạo bảng thì', 'Vì sao'], dong: [
      ['`giu-cho-gui.js`', 'Vẫn nhận tin, ghi cảnh báo đỏ trong log', 'Chặn hết tin báo của người dân vì quên chạy một tệp nâng cấp là hại hơn để hở giới hạn chống tin rác'],
      ['`khoa-mo-phong.js`', 'Không mở phòng trao đổi', 'Không đếm được lần thử PIN thì không cho thử: mở ra là để kẻ dò PIN vào phòng của người tố giác']
    ] },
    { k: 'luat', t: '“Fail-safe, không fail-open.” không có nghĩa là “lỗi thì chặn hết”. Nó hỏi: **hỏng thì phía nào an toàn hơn cho người tố giác?** Hai tệp trả lời khác nhau, và cả hai đều ghi lý do trong chú thích đầu tệp. Cách dự án báo “chưa chạy tệp nâng cấp” học tiếp ở [[73]].' },

    { k: 'h', t: 'Cách 3: khoá duy nhất theo khung thời gian' },
    { k: 'p', t: '`dot-bien.js` xét sau mỗi tin có địa bàn: số tin 30 phút qua có vượt mức thường không, vượt thì ghi **một** cảnh báo. Mười tin đến cùng lúc là mười yêu cầu cùng thấy “vượt”. Để chỉ có một cảnh báo mỗi địa bàn mỗi khung 30 phút, bảng cảnh báo có khoá duy nhất `(ward_id, khung)`, với `khung` là số thứ tự của khung 30 phút tính từ mốc thời gian.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/dot-bien.js (rút gọn)
      const khung = Math.floor(Date.now() / (PHUT_CUA_SO * 60_000));
      try {
        await pool.query(
          'INSERT INTO canh_bao_dot_bien (ward_id, khung, so_tin, nguong) VALUES (?, ?, ?, ?)',
          [wardId, khung, Number(hienTai), nguong]
        );
      } catch (e) {
        if (trungKhoa(e)) return null;   // khung này đã có cảnh báo
        throw e;
      }
    ` },
    { k: 'ds', t: [
      'Không `SELECT` xem có chưa rồi mới `INSERT`: đó lại là đọc rồi ghi. Ràng buộc `UNIQUE` là chỗ atomic, mã chỉ đọc mã lỗi.',
      'MySQL có `INSERT IGNORE`, nhưng nó biến cả những lỗi khác (dữ liệu sai kiểu, quá dài) thành cảnh báo rồi vẫn ghi. Dự án bắt đúng mã lỗi trùng khoá, lỗi khác vẫn ném. Trong bài thử SQLite, `INSERT OR IGNORE` đóng vai đó (nó cũng bỏ qua lỗi `NOT NULL`, `CHECK`, nên chỉ hợp khi dữ liệu do chính câu lệnh sinh ra).',
      'Cả hàm bọc trong `try … catch` và không bao giờ ném ra ngoài: cảnh báo hỏng không được làm hỏng việc bà con đã gửi thành công. Và nó **chỉ cảnh báo, không chặn**: đột biến có thể là một vụ cháy thật mười người cùng báo.'
    ] },

    { k: 'h', t: 'Cách 4: giành việc trong hàng đợi' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/hang-doi-trich-chu.js (rút gọn)
      for (let n = 0; n < 1000; n += 1) {
        const [[viec]] = await pool.query(
          "SELECT id, tep_id, ngon_ngu FROM trich_chu_tep WHERE trang_thai = 'cho' ORDER BY id LIMIT 1");
        if (!viec) return;
        const [r] = await pool.query(
          "UPDATE trich_chu_tep SET trang_thai = 'dang_lam', cap_nhat_luc = NOW() WHERE id = ? AND trang_thai = 'cho'",
          [viec.id]);
        if (r.affectedRows !== 1) continue;   // tiến trình khác vừa giành
        await lamMotViec(viec);
      }
    ` },
    { k: 'ds', t: [
      'Có `SELECT` trước `UPDATE`, nhưng không sai: câu `UPDATE` **kiểm lại** điều kiện (`AND trang_thai = \'cho\'`). `SELECT` chỉ chọn ứng viên; quyết định nằm ở `affectedRows`.',
      'Việc “đang làm” quá lâu là của một lần chạy đã chết: đầu mỗi vòng trả nó về hàng chờ. Không có bước này, khởi động lại máy chủ giữa chừng là việc kẹt mãi.',
      'Hàng đợi nằm trong CSDL, không nằm trong bộ nhớ: khởi động lại thì việc dở vẫn còn.'
    ] },

    { k: 'canh', t: 'Thử từng yêu cầu một thì cả cách sai lẫn cách đúng đều “chạy”. Lỗi này chỉ lộ khi bắn **song song** (`Promise.all`, [[40]]). Với mọi giới hạn, tự hỏi: “Một nghìn yêu cầu đến trong cùng một mili giây thì sao?”' },
    { k: 'du-an', t: 'Tìm các chỗ dự án dựa vào `affectedRows` và lỗi trùng khoá: `grep -rn "affectedRows" server/src/lib | head -20` và `grep -rln "ER_DUP_ENTRY" server/src`. Chọn hai chỗ, mỗi chỗ trả lời: điều kiện atomic nằm ở đâu (mệnh đề `WHERE` hay ràng buộc khoá)? `affectedRows` bằng 0 (hoặc lỗi trùng khoá) nghĩa là gì ở đó? Rồi đọc trọn khối chú thích đầu `giu-cho-gui.js` và tìm mọi câu bắt đầu bằng “VÌ SAO” và “ĐÁNH ĐỔI”.' }
  ],
  lam: [
    { k: 'thu', id: '72t', loai: 'sql',
      de: 'Bảng `dem_gioi_han` đã có bốn khoá. Cho dễ đọc, thời gian tính bằng giây và **bây giờ là 1000**. Giới hạn: 3 lượt mỗi cửa sổ 60 giây. (1) Viết câu `INSERT … ON CONFLICT(khoa) DO NOTHING` (cách SQLite viết `ON DUPLICATE KEY UPDATE khoa = khoa`) bảo đảm hai khoá `mang:a1` và `mang:e5` có dòng: dòng mới có `so = 0`, `het_han = 1060`; dòng đã có giữ nguyên. (2) Viết **một** câu `UPDATE` giành một lượt: dòng đã hết cửa sổ (`het_han <= 1000`) thì mở cửa sổ mới (`so = 1`, `het_han = 1060`); dòng còn trong cửa sổ thì chỉ tăng `so` khi `so < 3`. Để chấm gọn, câu `UPDATE` không có `khoa = ?`: nó giành lượt cho mọi khoá cùng lúc, như thể mỗi khoá vừa có một yêu cầu.',
      nap: NAP_72T,
      mau: ma`
        INSERT OR REPLACE INTO dem_gioi_han (khoa, so, het_han)
        VALUES ('mang:a1', 0, 1060), ('mang:e5', 0, 1060);

        UPDATE dem_gioi_han SET so = so + 1 WHERE so < 3;
      `,
      giai: ma`
        INSERT INTO dem_gioi_han (khoa, so, het_han)
        VALUES ('mang:a1', 0, 1060), ('mang:e5', 0, 1060)
        ON CONFLICT(khoa) DO NOTHING;

        UPDATE dem_gioi_han
           SET so      = CASE WHEN het_han <= 1000 THEN 1 ELSE so + 1 END,
               het_han = CASE WHEN het_han <= 1000 THEN 1060 ELSE het_han END
         WHERE so < 3 OR het_han <= 1000;
      `,
      giai_thich: 'Bản mẫu sai hai chỗ. `INSERT OR REPLACE` xoá dòng cũ rồi chèn lại: `mang:a1` về 0 lượt, kẻ phá chỉ cần gửi tiếp là được đếm lại từ đầu. Câu `UPDATE` quên cửa sổ: `sdt:c3` đã hết cửa sổ mà vẫn bị chặn vì `so = 3`, `sdt:d4` không được mở cửa sổ mới. Nếu bạn viết hai câu (một câu đặt lại cửa sổ hết hạn, một câu tăng) thì bài này vẫn ra đúng, vì ở đây chỉ một người chạy; trên máy thật, hai yêu cầu song song chen vào giữa hai câu đó là xoá mất lượt của nhau.',
      goi_y: ['`ON CONFLICT(khoa) DO NOTHING` đặt sau `VALUES (…), (…)`.', '`WHERE so < 3 OR het_han <= 1000`: còn lượt, hoặc cửa sổ đã hết.', 'Mỗi cột một `CASE WHEN het_han <= 1000 THEN … ELSE … END`.'],
      kiem: [
        { thay_doi: 4, ten: 'Câu UPDATE giành được đúng 4 lượt (mang:b2 đã hết lượt)' },
        { sau: 'SELECT khoa, so, het_han FROM dem_gioi_han ORDER BY khoa', ra: DEM_SAU, ten: 'Bảng đếm sau một lượt: a1 lên 3, b2 giữ nguyên, e5 mới, c3 và d4 mở cửa sổ mới' },
        { ma_co: 'ON CONFLICT' },
        { ma_khong: 'REPLACE', bao: 'REPLACE xoá dòng cũ: bộ đếm về 0.' }
      ] },
    { k: 'thu', id: '72t2', loai: 'sql',
      de: 'Bảng `tin_den` ghi các tin vừa đến: khu vực và phút đến (tính từ đầu ca). Giả sử tin nào cũng làm vượt ngưỡng, nên tin nào cũng “muốn” ghi một cảnh báo. Yêu cầu giống `dot-bien.js`: mỗi khu vực tối đa **một** cảnh báo mỗi khung 30 phút. (1) Tạo bảng `canh_bao` với `id INTEGER PRIMARY KEY AUTOINCREMENT`, `khu_vuc TEXT NOT NULL`, `khung INTEGER NOT NULL`, `tin_dau INTEGER NOT NULL` và **khoá duy nhất** trên cặp `(khu_vuc, khung)`. (2) Viết **một** câu `INSERT OR IGNORE … SELECT` lấy từ `tin_den` theo thứ tự `id`, với `khung = phut / 30` (chia nguyên) và `tin_dau = id`. Không dùng `DISTINCT` hay `GROUP BY`: để ràng buộc làm việc chặn trùng.',
      nap: NAP_72T2,
      mau: ma`
        CREATE TABLE canh_bao (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          khu_vuc TEXT NOT NULL,
          khung INTEGER NOT NULL,
          tin_dau INTEGER NOT NULL
        );

        INSERT INTO canh_bao (khu_vuc, khung, tin_dau)
        SELECT khu_vuc, phut / 30, id FROM tin_den ORDER BY id;
      `,
      giai: ma`
        CREATE TABLE canh_bao (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          khu_vuc TEXT NOT NULL,
          khung INTEGER NOT NULL,
          tin_dau INTEGER NOT NULL,
          UNIQUE (khu_vuc, khung)
        );

        INSERT OR IGNORE INTO canh_bao (khu_vuc, khung, tin_dau)
        SELECT khu_vuc, phut / 30, id FROM tin_den ORDER BY id;
      `,
      giai_thich: 'Bản mẫu thiếu khoá duy nhất nên ghi 9 cảnh báo cho 6 khung. Có `UNIQUE (khu_vuc, khung)` và `INSERT OR IGNORE` thì câu ghi trùng bị CSDL bỏ qua, dòng giữ lại là dòng đến trước. Vì sao không `SELECT DISTINCT`? Trên máy thật, mỗi tin đến là một yêu cầu riêng ghi một dòng; không câu nào nhìn thấy cả lô để lọc. Chỉ ràng buộc trong CSDL đứng giữa các yêu cầu song song.',
      goi_y: ['Ràng buộc trên nhiều cột viết cuối danh sách cột: `UNIQUE (khu_vuc, khung)`.', '`phut / 30` với hai số nguyên là phép chia nguyên trong SQLite: 29 / 30 = 0, 31 / 30 = 1.'],
      kiem: [
        { sau: 'SELECT khu_vuc, khung, tin_dau FROM canh_bao ORDER BY khu_vuc, khung', ra: [['Khu phố 1', 0, 1], ['Khu phố 1', 1, 5], ['Khu phố 1', 2, 8], ['Khu phố 2', 0, 3], ['Khu phố 2', 1, 6], ['Khu phố 2', 2, 9]], ten: 'Mỗi khu vực một cảnh báo mỗi khung, giữ tin đến đầu tiên' },
        { sau: "INSERT OR IGNORE INTO canh_bao (khu_vuc, khung, tin_dau) VALUES ('Khu phố 1', 0, 99); SELECT COUNT(*) FROM canh_bao", ra: [[6]], ten: 'Cảnh báo trùng khung bị CSDL bỏ qua (khoá duy nhất)' },
        { sau: "INSERT OR IGNORE INTO canh_bao (khu_vuc, khung, tin_dau) VALUES ('Khu phố 3', 0, 10); SELECT COUNT(*) FROM canh_bao", ra: [[7]], ten: 'Khu vực khác, cùng khung vẫn ghi được (khoá trên cả cặp)' },
        { ma_khong: 'DISTINCT' },
        { ma_khong: 'GROUP BY' }
      ] },
    { k: 'tu-luan', id: '72v', de: 'Một đồng nghiệp đề xuất: “Bỏ bảng giữ chỗ đi, bọc cả route gửi tin trong một giao dịch với `SELECT … FOR UPDATE` cho gọn.” Viết 4–6 câu trả lời: cách đó có atomic không, nó tốn gì khi bị gửi dồn, và bạn chọn cách nào cho hệ thống này.',
      goi_y: 'Atomic thì có, nếu khoá đúng dòng (dòng đếm phải có sẵn; khoá khoảng trống của InnoDB khó đoán hơn). Cái giá: mỗi yêu cầu giữ một kết nối suốt lúc xử lý tin (kiểm nội dung, mã hoá, ghi ảnh), mà bể kết nối nhỏ; gửi dồn từ một mạng là giam hết kết nối, trang cán bộ chết theo. Yêu cầu sau phải **chờ** thay vì nhận 429 ngay. Bảng giữ chỗ: câu ngắn, trả lời ngay, chỗ giữ tự hết hạn. Chọn giữ chỗ, và ghi rõ đánh đổi: hai người chung một mạng bấm gửi đúng cùng giây thì người sau thử lại.' }
  ],
  kiem: [
    { id: '72a', hoi: 'Câu nào làm bộ đếm giới hạn đúng khi nhiều yêu cầu đến cùng lúc?', chon: ['`SELECT so`, rồi `if (so < toiDa)`, rồi `UPDATE … SET so = so + 1`', '`SELECT COUNT(*)` rồi `INSERT`', 'Đọc vào biến JS, cộng, rồi ghi lại', 'Một câu `UPDATE … SET so = so + 1 WHERE khoa = ? AND so < ?` rồi xem `affectedRows`'], dung: 3, giai: 'Kiểm và ghi trong cùng một câu, CSDL khoá dòng.' },
    { id: '72b', hoi: 'Vì sao mở cửa sổ mới ngay trong câu `UPDATE` (bằng `CASE`) chứ không viết câu “đặt lại” riêng?', chon: ['Hai yêu cầu song song có thể cùng đặt lại, xoá mất lượt vừa đếm của nhau', 'Cho câu ngắn hơn', 'Vì MySQL không cho hai câu UPDATE liền nhau', 'Để chạy nhanh hơn'], dung: 0, giai: 'Chú thích của `dem-gioi-han.js` nói đúng điều này.' },
    { id: '72c', hoi: 'Bảo đảm dòng đếm tồn tại trước khi `UPDATE`. Câu nào đúng?', chon: ['`REPLACE INTO dem_gioi_han …`', '`DELETE` rồi `INSERT`', '`INSERT … ON DUPLICATE KEY UPDATE khoa = khoa`', '`SELECT` xem có chưa, chưa thì `INSERT`'], dung: 2, giai: '`REPLACE` đưa bộ đếm về 0; `SELECT` rồi `INSERT` lại là đọc rồi ghi.' },
    { id: '72d', hoi: 'Trên MySQL: `UPDATE t SET het_han = CASE …, so = CASE WHEN het_han <= NOW() THEN 1 ELSE so + 1 END` (gán `het_han` trước). Sai ở đâu?', chon: ['Không sai gì', 'MySQL gán từ trái sang phải: vế của `so` đọc `het_han` **mới**, cửa sổ hết hạn không được đặt `so` về 1', '`CASE` không dùng được trong `UPDATE`', 'Thiếu `LIMIT 1`'], dung: 1, giai: 'Gán `so` trước `het_han`.' },
    { id: '72e', hoi: 'Giữ chỗ gửi tin gặp lỗi `ER_DUP_ENTRY` ở khoá `sdt:…`. Làm gì?', chon: ['Trả lại các khoá đã giữ trước đó, rồi trả 429 ngay', 'Chờ một giây rồi thử lại tới khi được', 'Bỏ qua khoá đó, gửi tiếp', 'Trả 500'], dung: 0, giai: 'Trùng khoá là tín hiệu giới hạn, không thử lại.' },
    { id: '72f', hoi: 'Vì sao sắp xếp danh sách khoá trước khi giữ?', chon: ['Cho log dễ đọc', 'Vì khoá chính phải theo thứ tự chữ cái', 'Để chạy nhanh hơn', 'Hai yêu cầu chung khoá giữ theo cùng thứ tự thì một bên thắng ngay; khác thứ tự thì có thể mỗi bên cầm một nửa và cùng hụt'], dung: 3, giai: 'Cùng một thứ tự khoá cũng là cách chung để tránh kẹt khoá.' },
    { id: '72g', hoi: 'Hàng đợi trích chữ: `SELECT` việc đang chờ, rồi `UPDATE … WHERE id = ? AND trang_thai = \'cho\'`. Có vi phạm luật 6 không?', chon: ['Có, vì có `SELECT` trước', 'Không: câu `UPDATE` kiểm lại điều kiện, `affectedRows` = 1 mới là giành được; `SELECT` chỉ chọn ứng viên', 'Có, phải dùng `GET_LOCK`', 'Không, vì Node chạy một luồng'], dung: 1, giai: 'Quyết định nằm ở câu ghi có điều kiện.' },
    { id: '72h', hoi: 'Chưa chạy tệp nâng cấp tạo bảng giữ chỗ gửi tin. Dự án làm gì?', chon: ['Từ chối mọi tin', 'Không khởi động', 'Vẫn nhận tin, ghi cảnh báo đỏ trong log: chặn hết tin báo vì quên một tệp nâng cấp còn hại hơn', 'Âm thầm nhận, không báo gì'], dung: 2, giai: 'Ngược với phòng trao đổi: thiếu bảng đếm PIN thì không mở phòng.' }
  ],
  them: [
    { k: 'thu', id: '72u', loai: 'js', cao: true,
      de: 'Viết `giuCho(db, dsKhoa)` theo cách của `giu-cho-gui.js`, trên CSDL giả có sẵn: `db.chen(khoa, chu)` ném lỗi có `code: \'ER_DUP_ENTRY\'` khi khoá đã có người giữ; `db.xoa(khoa, chu)` chỉ xoá dòng đúng chủ. Yêu cầu: bỏ trùng và **sắp xếp** danh sách khoá; lấy một mã chủ bằng `taoChu()`; giữ lần lượt từng khoá. Giữ được hết → trả `{ ok: true, nha }`. Gặp `ER_DUP_ENTRY` → trả lại các khoá đã giữ, rồi trả `{ ok: false, nha: async () => {} }`. Gặp lỗi khác → trả lại các khoá đã giữ, rồi **ném tiếp** lỗi đó. `nha()` trả mọi khoá đã giữ, gọi bao nhiêu lần cũng được. Máy chấm bắn hai yêu cầu cùng lúc bằng `Promise.all`.',
      mau: CO_SAN_72U + '\n' + ma`
        async function giuCho(db, dsKhoa) {
          const chu = taoChu();
          for (const khoa of dsKhoa) {
            try {
              await db.chen(khoa, chu);
            } catch (e) {
              return { ok: false, nha: async () => {} };   // hụt một khoá: báo bận
            }
          }
          return { ok: true, nha: async () => { for (const k of dsKhoa) await db.xoa(k, chu); } };
        }
      `,
      giai: CO_SAN_72U + '\n' + GIAI_72U,
      giai_thich: 'Bản mẫu thua ở bốn chỗ. Không bỏ trùng nên tự vấp khoá của chính mình. Hụt một khoá mà không trả các khoá đã giữ, chúng nằm đó chặn người khác. Không sắp xếp nên hai yêu cầu `[mang, sdt]` và `[sdt, mang]` mỗi bên cầm một nửa rồi cùng hụt, không ai gửi được. Và coi mọi lỗi là “bận”: mất kết nối CSDL cũng thành 429, lỗi thật không ai thấy. Trong bản đúng, phần atomic nằm hoàn toàn ở khoá chính của bảng; mã chỉ giữ theo một thứ tự và dọn cho sạch.',
      goi_y: ['`const ds = [...new Set(dsKhoa)].sort();`', 'Giữ mảng `daGiu`; `nha` duyệt mảng đó, có cờ `daNha` để lần gọi thứ hai không làm gì.', 'Trong `catch`: `await nha();` trước, rồi mới xét `e.code`.'],
      kiem: [
        { goi: 'motMinh', vao: [['sdt:1', 'mang:x', 'mang:x']], ra: { ok: true, dangGiu: ['mang:x', 'sdt:1'], sauKhiNha: [] }, bao: 'Bỏ trùng trước khi giữ.' },
        { goi: 'haiCungLuc', vao: [['mang:x', 'sdt:1'], ['sdt:1', 'noidung:z']], ra: { soOk: 1, chiConNguoiThang: true, sauKhiNha: [] }, bao: 'Bên thua phải trả các khoá đã giữ.' },
        { goi: 'haiCungLuc', vao: [['mang:x', 'sdt:1'], ['sdt:1', 'mang:x']], ra: { soOk: 1, chiConNguoiThang: true, sauKhiNha: [] }, bao: 'Giữ theo cùng một thứ tự (sắp xếp), không thì cả hai cùng hụt.' },
        { goi: 'nhaHaiLan', vao: [], ra: { aOk: true, bOk: true, conLai: ['mang:x'] }, bao: 'Gọi nha lần hai không được xoá chỗ của người khác.' },
        { goi: 'loiKhac', vao: [], ra: { nem: true, ma: 'ECONNRESET', conLai: [] }, bao: 'Lỗi khác trùng khoá: trả chỗ rồi ném tiếp, không giả làm “bận”.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'MySQL 8.0: UPDATE (thứ tự gán từ trái sang phải)', url: 'https://dev.mysql.com/doc/refman/8.0/en/update.html', loai: 'doc' },
      { ten: 'MySQL 8.0: INSERT … ON DUPLICATE KEY UPDATE', url: 'https://dev.mysql.com/doc/refman/8.0/en/insert-on-duplicate.html', loai: 'doc' },
      { ten: 'MySQL 8.0: Deadlocks in InnoDB', url: 'https://dev.mysql.com/doc/refman/8.0/en/innodb-deadlocks.html', loai: 'doc' },
      { ten: 'SQLite: UPSERT (ON CONFLICT … DO NOTHING)', url: 'https://www.sqlite.org/lang_upsert.html', loai: 'doc' },
      { ten: 'PortSwigger Web Security Academy: Race conditions', url: 'https://portswigger.net/web-security/race-conditions', loai: 'doc' },
      { ten: 'YouTube: race condition trong ứng dụng web (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=race+condition+web+application+limit+overrun', loai: 'video' }
    ] }
  ]
};
