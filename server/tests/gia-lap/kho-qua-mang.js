/**
 * KHO MYSQL GIẢ QUA MẠNG THẬT + ĐƯỜNG NỐI BỊ NUỐT GÓI TIN (BUG-065)
 *
 * Không phải tệp test. Dựng hai thứ trên 127.0.0.1, cổng ngẫu nhiên:
 *   · một "kho" nói đúng giao thức MySQL (máy chủ có sẵn trong mysql2) — trả lời
 *     mọi câu SELECT bằng một dòng { kq: 1 }, câu khác bằng OK;
 *   · một chặng chuyển tiếp TCP đứng giữa, bật được chế độ NUỐT: byte đi qua bị bỏ
 *     im lặng theo cả hai chiều, kết nối mới vẫn được nhận nhưng không chuyển gì —
 *     y như tường lửa DROP / đứt mạng VPC: không trả lời, không RST.
 *
 * Vì sao không dùng iptables như kịch bản gốc: cần quyền root và network namespace,
 * bộ test chạy được trên máy nào cũng phải chạy được. Hành vi phía máy chủ ứng dụng
 * nhìn thấy là như nhau: socket mở, gửi đi không lỗi, không bao giờ có trả lời.
 */
import net from 'node:net';
import mysql from 'mysql2';

const COT_KQ = {
  catalog: 'def', schema: '', table: '', orgTable: '', name: 'kq', orgName: 'kq',
  characterSet: 63, columnLength: 11, columnType: 3, flags: 0, decimals: 0,
};

/**
 * @param {{ treMs?: number }} opts treMs: kho trả lời chậm bấy nhiêu ms (kết nối vẫn sống)
 */
export async function dungKhoGia({ treMs = 0 } = {}) {
  let soKetNoi = 0;
  const kho = { treMs, soCau: 0 };
  const mayChu = mysql.createServer();
  const ketNoiKho = new Set();
  mayChu.on('connection', (c) => {
    ketNoiKho.add(c);
    c.stream.on('close', () => ketNoiKho.delete(c));
    c.on('error', () => {});
    c.serverHandshake({
      protocolVersion: 10, serverVersion: '8.0.36-gia', connectionId: ++soKetNoi,
      statusFlags: 2, characterSet: 8,
      /* LONG_PASSWORD | CONNECT_WITH_DB | PROTOCOL_41 | TRANSACTIONS | SECURE_CONNECTION */
      capabilityFlags: 0x1 | 0x8 | 0x200 | 0x2000 | 0x8000,
      /* Nhận mọi tài khoản; gói OK sau xác thực mang số thứ tự 2 (sau lời chào 0, trả lời 1) */
      authCallback: (_tt, xong) => { c.sequenceId = 2; xong(null); c.sequenceId = 0; },
    });
    /* Máy chủ giả của mysql2 chuyển câu bắt đầu bằng SET sang sự kiện 'stmt_prepare' thay
       vì 'query' — không bắt thì kho giả im lặng, kết nối treo. Kho thật trả OK cho SET
       (src/db.js đặt time_zone cho mỗi kết nối mới — BUG-068), nên trả lời như mọi câu. */
    c.on('stmt_prepare', (sql) => c.emit('query', sql));
    c.on('query', (sql) => {
      kho.soCau += 1;
      const traLoi = () => {
        if (c.stream.destroyed) return;
        c.sequenceId = 1;   // trả lời lệnh vừa nhận (gói số 0): bắt đầu từ gói số 1
        if (/^\s*select/i.test(sql)) c.writeTextResult([{ kq: 1 }], [COT_KQ]);
        else c.writeOk({ affectedRows: 1, insertId: kho.soCau });
        c.sequenceId = 0;   // lệnh kế tiếp của máy khách bắt đầu từ gói số 0
      };
      if (kho.treMs > 0) setTimeout(traLoi, kho.treMs); else traLoi();
    });
  });
  await new Promise((ok) => mayChu.listen(0, '127.0.0.1', ok));
  const congKho = mayChu._server.address().port;

  /* Chặng giữa: chuyển tiếp hai chiều, trừ khi đang nuốt */
  let nuot = false;
  const socketGiua = new Set();
  const giua = net.createServer((vao) => {
    socketGiua.add(vao);
    vao.on('error', () => {});
    vao.on('close', () => socketGiua.delete(vao));
    const ra = net.connect(congKho, '127.0.0.1');
    socketGiua.add(ra);
    ra.on('error', () => {});
    ra.on('close', () => socketGiua.delete(ra));
    vao.on('data', (b) => { if (!nuot) ra.write(b); });
    ra.on('data', (b) => { if (!nuot) vao.write(b); });
    /* Đóng một phía thì đóng phía kia — trừ khi đang nuốt (gói FIN cũng bị nuốt) */
    vao.on('end', () => { if (!nuot) ra.end(); });
    ra.on('end', () => { if (!nuot) vao.end(); });
  });
  await new Promise((ok) => giua.listen(0, '127.0.0.1', ok));

  return {
    cong: giua.address().port,
    kho,
    /** Bật/tắt nuốt gói tin trên đường nối tới kho */
    datNuot: (v) => { nuot = v; },
    /** Số kết nối TCP đang mở qua chặng giữa (để thấy kết nối chết có bị loại) */
    soSocketGiua: () => socketGiua.size,
    async dong() {
      for (const s of socketGiua) s.destroy();
      for (const c of ketNoiKho) c.stream.destroy();
      await new Promise((ok) => giua.close(ok));
      await new Promise((ok) => mayChu.close(ok));
    },
  };
}

/** Một cổng chắc chắn KHÔNG ai nghe — kết nối tới bị từ chối ngay (ECONNREFUSED) */
export async function congDong() {
  const s = net.createServer();
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const cong = s.address().port;
  await new Promise((ok) => s.close(ok));
  return cong;
}
