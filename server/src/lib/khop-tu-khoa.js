/**
 * KHỚP TỪ KHOÁ TIẾNG VIỆT — THEO RANH GIỚI TỪ VÀ THEO DẤU (P144)
 * ============================================================================
 *
 * Dùng chung cho phân loại nhóm, nhận diện chủ đề và đánh giá mức khẩn (lib/phan-loai.js).
 *
 * VÌ SAO CÓ TỆP NÀY — bản cũ so CHUỖI CON trên chữ đã BỎ DẤU, không xét ranh giới từ. Đo ở
 * P144, những câu hoàn toàn bình thường bị xếp sai:
 *     "Tôi xin BỔ SUNG thông tin…"      -> "sung" = súng   -> tố giác VŨ KHÍ, mức KHẨN CẤP
 *     "Tôi ĐÃ GẶP cán bộ…"              -> "da ga" = đá gà -> tố giác CỜ BẠC
 *     "giữ ỔN ĐỊNH AN ninh…"            -> "dinh an" = dính án -> tố giác LỪA ĐẢO
 *     "đèn đường bị TẮT ĐÈN…"           -> "tat den"       -> TÍN DỤNG ĐEN
 *     "xin MẪU đơn", "xe MÀU đỏ"        -> "mau" = máu     -> KHẨN CẤP
 * Mức khẩn được LƯU khi nhận tin và quyết định thứ tự hàng chờ của cán bộ (ADR-003 việc 10),
 * nên khớp nhầm là đẩy tin thường lên trên tin khẩn thật.
 *
 * CÁCH KHỚP:
 *   1. Tách văn bản và từ khoá thành TỪNG TIẾNG (bỏ dấu câu). Từ khoá phải khớp trọn các tiếng
 *      liền nhau — "sung" không còn nằm lọt trong "bổ sung" theo kiểu chuỗi con nữa.
 *   2. Từ khoá viết KHÔNG DẤU (như mọi bảng cũ): khớp mọi cách bỏ dấu — giữ nguyên tinh thần
 *      cũ "trom cap" khớp "trộm cắp", "trom cap", "TRỘM CẮP".
 *   3. Từ khoá viết CÓ DẤU ("đá gà", "dính án"): tiếng bà con gõ CÓ DẤU phải đúng dấu. Tin gõ
 *      KHÔNG DẤU (cả tin) thì tiếng không dấu vẫn khớp — bà con không bật bộ gõ. Còn tin đã gõ có
 *      dấu thì một tiếng không dấu là CHỮ THẬT ("da gà" là da gà, không phải "đá gà").
 *   4. Từ khoá có '!' đầu ("!súng"): CHỈ khớp tiếng gõ đúng dấu. Dành cho từ mà bản không dấu
 *      là một từ thông dụng khác: "sung" (bổ sung), "mau" (màu, mẫu, mau lẹ). Bản không dấu của
 *      các ý đó viết thành cụm dài, không thể nhầm ("co sung", "chay mau nhieu").
 *   5. Từ khoá có '~' đầu: tiếng CUỐI khớp theo TIỀN TỐ — cho tiếng Anh ("robber" khớp
 *      "robbery", "robbers"). Tiếng Việt không biến hình nên không cần.
 *
 * Dấu thanh đặt ở đâu cũng được: "hoà" = "hòa", "thuý" = "thúy" (dồn dấu thanh về cuối tiếng
 * trước khi so).
 * ============================================================================
 */

/* Dấu THANH (huyền, sắc, ngã, hỏi, nặng). Dấu mũ/móc/trăng (â ơ ư ă ê ô) là một phần của chữ. */
const DAU_THANH = /[̣̀́̃̉]/g;

/** Bỏ toàn bộ dấu, chữ thường: "Trộm Cắp" -> "trom cap" */
export function boDau(t) {
  return String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

/** Một tiếng có dấu ở dạng chuẩn để so: dấu thanh dồn về cuối ("hoà" và "hòa" như nhau) */
function chuanTieng(tieng) {
  const d = tieng.normalize('NFD');
  const thanh = (d.match(DAU_THANH) || []).join('');
  return d.replace(DAU_THANH, '') + thanh;
}

function tachTieng(vanBan) {
  return String(vanBan ?? '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function moTaTieng(tieng) {
  const kd = boDau(tieng);
  return { cd: chuanTieng(tieng), kd, coDau: kd !== tieng };
}

/* Tin "gõ có dấu" khi từ 30% số tiếng có chữ trở lên mang dấu. Tiếng Việt gõ có dấu thì phần lớn
   tiếng mang dấu; tin gõ không dấu thì 0%. Lẫn vài từ tiếng Anh, viết tắt vẫn qua ngưỡng. */
const NGUONG_GO_CO_DAU = 0.3;

/**
 * Chuẩn bị văn bản MỘT LẦN rồi khớp bao nhiêu từ khoá cũng được.
 * @returns {{ tu: {cd:string,kd:string,coDau:boolean}[], viTri: Map<string, number[]>, goCoDau: boolean }}
 */
/* Phân loại một tin gọi chuanBi hai lần trên CÙNG văn bản (chấm nhóm rồi nhận chủ đề) — nhớ lần
   gần nhất. Kết quả chỉ được đọc, không ai sửa, nên dùng chung an toàn. */
let ganNhat = { vanBan: null, vb: null };

export function chuanBi(vanBan) {
  const chuoi = String(vanBan ?? '');
  if (ganNhat.vanBan === chuoi) return ganNhat.vb;
  const vb = chuanBiMoi(chuoi);
  ganNhat = { vanBan: chuoi, vb };
  return vb;
}

function chuanBiMoi(vanBan) {
  const tu = tachTieng(vanBan).map(moTaTieng);
  const coChu = tu.filter((t) => /\p{L}/u.test(t.kd));
  const goCoDau = coChu.length > 0 && coChu.filter((t) => t.coDau).length / coChu.length >= NGUONG_GO_CO_DAU;
  const viTri = new Map();
  tu.forEach((t, i) => {
    const ds = viTri.get(t.kd);
    if (ds) ds.push(i); else viTri.set(t.kd, [i]);
  });
  return { tu, viTri, goCoDau };
}

const boNhoTuKhoa = new Map();
function chuanTuKhoa(tuKhoa) {
  let k = boNhoTuKhoa.get(tuKhoa);
  if (k) return k;
  let s = String(tuKhoa);
  let chiCoDau = false;
  let tienTo = false;
  for (;;) {
    if (s.startsWith('!')) { chiCoDau = true; s = s.slice(1); continue; }
    if (s.startsWith('~')) { tienTo = true; s = s.slice(1); continue; }
    break;
  }
  k = { tu: tachTieng(s).map(moTaTieng), chiCoDau, tienTo };
  boNhoTuKhoa.set(tuKhoa, k);
  return k;
}

function khopTieng(t, k, chiCoDau, tienTo, goCoDau) {
  if (tienTo ? !t.kd.startsWith(k.kd) : t.kd !== k.kd) return false;
  if (!k.coDau) return true;          // từ khoá không dấu: mọi cách đánh dấu
  if (t.cd === k.cd) return true;     // đúng dấu
  /* Tiếng không dấu chỉ coi là "gõ thiếu dấu" khi CẢ TIN gõ không dấu; '!' thì không bao giờ */
  return !t.coDau && !chiCoDau && !goCoDau;
}

/** Số lần từ khoá xuất hiện trọn tiếng trong văn bản đã chuẩn bị (không chồng lấn) */
export function demKhop(vb, tuKhoa) {
  const k = chuanTuKhoa(tuKhoa);
  const n = k.tu.length;
  if (n === 0) return 0;
  const cuoi = n - 1;
  /* Tiếng đầu tra theo chỉ mục; riêng từ khoá một tiếng khớp tiền tố thì phải quét */
  const batDau = k.tienTo && n === 1
    ? vb.tu.map((_, i) => i)
    : (vb.viTri.get(k.tu[0].kd) || []);
  let dem = 0;
  let tuDo = -1;   // không đếm chồng lấn
  for (const i of batDau) {
    if (i <= tuDo || i + n > vb.tu.length) continue;
    let ok = true;
    for (let j = 0; j < n && ok; j += 1) ok = khopTieng(vb.tu[i + j], k.tu[j], k.chiCoDau, k.tienTo && j === cuoi, vb.goCoDau);
    if (ok) { dem += 1; tuDo = i + cuoi; }
  }
  return dem;
}

/** Có khớp ít nhất một lần không */
export const coKhop = (vb, tuKhoa) => demKhop(vb, tuKhoa) > 0;
