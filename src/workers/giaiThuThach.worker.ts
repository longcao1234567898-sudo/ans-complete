/**
 * GIẢI THỬ THÁCH DỰ PHÒNG TRONG NỀN (BUG-066)
 * ============================================================================
 *
 * Máy chủ không tới được Cloudflare thì cổng vào cấp một thử thách proof-of-work
 * (server/src/lib/cong-du-phong.js): tìm số `x` để SHA-256("<thử thách>:<x>") có ít
 * nhất `doKho` bit 0 ở đầu. Chạy ở Web Worker để màn hình không đơ trên điện thoại
 * cũ — vòng lặp vài triệu lần băm chạy trên luồng giao diện thì người lớn tuổi thấy
 * "treo máy" và tắt trang.
 *
 * Tự viết SHA-256 (không crypto.subtle): subtle.digest là hàm bất đồng bộ, mỗi lần
 * gọi tốn chi phí chờ — chậm hơn nhiều lần với hàng triệu chuỗi ngắn. Phần đầu chuỗi
 * (thử thách, dài vài trăm byte) giống nhau ở mọi lần thử, nên băm trước các khối
 * 64 byte đầy đủ một lần ("trạng thái giữa"), mỗi lần thử chỉ băm phần đuôi.
 *
 * Không tải gì từ ngoài (CSP worker-src 'self'). Chỉ là trải nghiệm: máy chủ kiểm lại
 * lời giải, kiểm chữ ký thử thách và đánh dấu đã dùng (luật 2).
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const W = new Uint32Array(64);

/** Nén một khối 64 byte vào trạng thái `h` (8 từ 32 bit) */
function nen(h: Uint32Array, b: Uint8Array, o: number) {
  for (let i = 0; i < 16; i++) {
    const j = o + i * 4;
    W[i] = (b[j] << 24) | (b[j + 1] << 16) | (b[j + 2] << 8) | b[j + 3];
  }
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15];
    const y = W[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = h[0]; let bb = h[1]; let c = h[2]; let d = h[3];
  let e = h[4]; let f = h[5]; let g = h[6]; let hh = h[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
    hh = g; g = f; f = e; e = (d + t1) | 0;
    d = c; c = bb; bb = a; a = (t1 + t2) | 0;
  }
  h[0] = (h[0] + a) | 0; h[1] = (h[1] + bb) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
  h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
}

function soBitKhongDau(h: Uint32Array): number {
  let n = 0;
  for (let i = 0; i < 8; i++) {
    if (h[i] === 0) { n += 32; continue; }
    return n + Math.clz32(h[i]);
  }
  return n;
}

interface YeuCau { thuThach: string; doKho: number }

const ctx = self as unknown as {
  postMessage: (m: unknown) => void;
  onmessage: ((ev: MessageEvent<YeuCau>) => void) | null;
};

ctx.onmessage = (ev) => {
  const { thuThach, doKho } = ev.data;
  const dau = new TextEncoder().encode(`${thuThach}:`);
  const soKhoiDu = Math.floor(dau.length / 64);
  const giua = new Uint32Array(H0);
  for (let k = 0; k < soKhoiDu; k++) nen(giua, dau, k * 64);
  const conLai = dau.subarray(soKhoiDu * 64);
  const tongDauBit = dau.length * 8;

  /* Bộ đệm đuôi: phần còn lại của tiền tố + số thử (≤ 16 chữ số) + đệm — tối đa 2 khối */
  const duoi = new Uint8Array(128);
  duoi.set(conLai);
  const h = new Uint32Array(8);
  const BAO_MOI = 20_000;
  const batDau = Date.now();

  for (let x = 0; ; x++) {
    const so = String(x);
    let p = conLai.length;
    for (let i = 0; i < so.length; i++) duoi[p++] = so.charCodeAt(i);
    const dai = p;
    duoi[p++] = 0x80;
    const soKhoi = dai + 9 <= 64 ? 1 : 2;
    const cuoi = soKhoi * 64;
    duoi.fill(0, p, cuoi);
    const bit = tongDauBit + so.length * 8;
    /* Độ dài tính bằng bit, 64 bit big-endian — chuỗi ngắn nên 32 bit cao luôn 0 */
    duoi[cuoi - 4] = (bit >>> 24) & 0xff;
    duoi[cuoi - 3] = (bit >>> 16) & 0xff;
    duoi[cuoi - 2] = (bit >>> 8) & 0xff;
    duoi[cuoi - 1] = bit & 0xff;

    h.set(giua);
    nen(h, duoi, 0);
    if (soKhoi === 2) nen(h, duoi, 64);
    if (soBitKhongDau(h) >= doKho) {
      ctx.postMessage({ xong: true, loiGiai: so, soLanThu: x + 1, ms: Date.now() - batDau });
      return;
    }
    if (x % BAO_MOI === 0) ctx.postMessage({ xong: false, soLanThu: x + 1, ms: Date.now() - batDau });
  }
};
