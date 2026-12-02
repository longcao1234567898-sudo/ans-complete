/**
 * Lá chắn an toàn PHÍA MÁY CHỦ — kiểm tra LẠI toàn bộ dữ liệu dù frontend đã kiểm,
 * vì kẻ tấn công có thể gửi thẳng request bỏ qua giao diện (never trust the client).
 * Bộ từ cấm được nạp thêm từ bảng banned_words trong database lúc khởi động.
 */

export function stripDiacritics(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

export const CONTENT_MAX_LENGTH = 2000;

const SUSPICIOUS_PATTERNS = [
  { pattern: /<\s*script/i, label: 'thẻ script' },
  { pattern: /<\s*(iframe|object|embed|svg|link|meta|form|img)\b/i, label: 'thẻ HTML nhúng' },
  { pattern: /javascript\s*:/i, label: 'giao thức javascript:' },
  { pattern: /\bon(error|load|click|mouseover|focus|submit)\s*=/i, label: 'thuộc tính sự kiện HTML' },
  { pattern: /data:\s*text\/html/i, label: 'data URI dạng HTML' },
  { pattern: /(document|window)\s*\.\s*(cookie|location|write)/i, label: 'mã JavaScript' },
  { pattern: /\beval\s*\(|\bnew\s+Function\s*\(/i, label: 'hàm thực thi mã' },
  { pattern: /\bunion\b[\s\S]{0,60}\bselect\b|\bdrop\s+table\b|('|")\s*or\s+1\s*=\s*1/i, label: 'mẫu tấn công SQL' },
  { pattern: /\{\{[\s\S]{0,80}\}\}|\$\{[\s\S]{0,80}\}/, label: 'mẫu template injection' },
];

export function scanTextForThreats(text) {
  const reasons = [];
  for (const { pattern, label } of SUSPICIOUS_PATTERNS) {
    if (pattern.test(text)) reasons.push(label);
  }
  return { safe: reasons.length === 0, reasons };
}

export function sanitizeText(text, maxLength = CONTENT_MAX_LENGTH) {
  return String(text ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
    .replace(/[ \t]{4,}/g, '   ')
    .trim()
    .slice(0, maxLength);
}

/* ---------- Bộ lọc ngôn từ (nạp thêm từ DB) ----------
   P144 — làm mạnh theo cách nói hiện hành, và chặn các kiểu né:
     · cách nói mới, viết tắt kiểu mạng: dkm, cmn, sml, vl, "mẹ kiếp", "đầu buồi"…
     · chữ lặp ("vclllll", "lồnnnn"), chữ cách rời ("v c l", "đ m"), chữ toàn khổ ("ｖｃｌ"),
       chữ Kirin/Hy Lạp trông như chữ Latinh ("vсl" với "с" Kirin).
   Không thêm những từ chặn nhầm tin THẬT: "thiểu năng trí tuệ", "trẻ bại não" (mô tả người khuyết
   tật bị xâm hại), "óc lợn" (món ăn), "con chó cái" (con vật nuôi bị mất), "cave" (hang động).
   Và miễn những cụm hợp lệ có chứa từ cấm (CUM_HOP_LE) — thà bỏ lọt còn hơn chặn nhầm một tố giác.
   ⚠️ src/utils/security.ts chép lại đúng các danh sách này (giao diện báo sớm) — test tu-cam soi
   hai bên phải giống nhau. */
export const DEFAULT_BAD_PHRASES = [
  'đụ', 'đù má', 'đù mẹ', 'địt', 'đjt', 'đéo', 'cặc', 'con cặc', 'lồn', 'cái lồn',
  'buồi', 'dái', 'đĩ', 'con đĩ', 'điếm', 'đm', 'đmm', 'đcm', 'đcmm', 'vãi lồn',
  'óc chó', 'chó đẻ', 'đồ chó', 'thằng chó', 'mẹ mày', 'má mày', 'bố mày',
  'câm mồm', 'khốn nạn', 'mất dạy', 'súc vật', 'đồ súc sinh', 'đồ ngu', 'ngu như bò',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'dick', 'pussy',
  /* P144 */
  'địt mẹ', 'địt con mẹ', 'đụ mẹ', 'đụ má', 'đù mé', 'vãi lìn', 'cái lìn', 'mặt lồn', 'sấp mặt lồn',
  'đầu buồi', 'chó má', 'đồ chó má', 'thằng chó má', 'đồ khốn', 'thằng khốn', 'khốn kiếp', 'mẹ kiếp',
  'tổ cha mày', 'tiên sư', 'tiên sư bố', 'mả mẹ', 'mả cha', 'ăn cứt', 'đồ ăn hại', 'thằng ngu', 'con ngu',
  'cái đéo', 'đéo gì', 'đĩ điếm', 'con phò', 'đồ phò',
  'motherfucker', 'bullshit', 'fuck you', 'son of a bitch', 'cunt', 'whore', 'slut',
];
export const DEFAULT_BAD_TOKENS = [
  'dm', 'dmm', 'dcm', 'dcmm', 'cmm', 'ccmnr', 'vcl', 'vkl', 'clgt',
  'loz', 'djt', 'cak', 'kak', 'cc', 'wtf', 'fck', 'fuk',
  /* P144 */
  'dkm', 'dmml', 'ditme', 'djtme', 'dume', 'dmvl', 'vcc', 'cmn', 'cmnr', 'clm', 'clmm', 'sml', 'vl',
  'vloz', 'vlin', 'stfu', 'mtfk',
];
/* Cụm HỢP LỆ có chứa từ cấm — gỡ ra trước khi soi. Có dấu: so trên chữ thường; không dấu: so
   trên bản bỏ dấu (cho viết tắt "cc" = căn cước, "VL" = Vĩnh Long / vật liệu). */
export const CUM_HOP_LE = ['dái tai', 'ổ điếm', 'gái điếm', 'chứa điếm', 'nhà điếm'];
export const CUM_HOP_LE_KHONG_DAU = [
  'lam cc', 'cap cc', 'cap lai cc', 'doi cc', 'the cc', 'so cc', 'mat cc', 'cc gan chip', 'cc cong dan',
  'cc moi', 'cc cu', 'vl xd', 'vl xay dung', 'tinh vl',
];
/* Chữ Kirin/Hy Lạp trông như chữ Latinh — kẻ né bộ lọc gõ "vсl" (с Kirin) */
const DONG_HINH = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ӏ: 'l', ν: 'v', κ: 'k', ο: 'o', α: 'a',
};
const RE_DONG_HINH = new RegExp(`[${Object.keys(DONG_HINH).join('')}]`, 'g');

const badPhrases = new Set(DEFAULT_BAD_PHRASES);
const badTokens = new Set(DEFAULT_BAD_TOKENS);

/** Nạp lại toàn bộ từ cấm từ bảng banned_words (gọi lúc khởi động và khi thêm/xoá từ cấm) */
export async function loadBannedWords(pool) {
  const [rows] = await pool.query(
    "SELECT word, word_type FROM banned_words WHERE is_active = TRUE"
  );
  badPhrases.clear();
  for (const p of DEFAULT_BAD_PHRASES) badPhrases.add(p);
  badTokens.clear();
  for (const t of DEFAULT_BAD_TOKENS) badTokens.add(t);
  for (const r of rows) {
    if (r.word_type === 'token') badTokens.add(r.word.toLowerCase());
    else badPhrases.add(r.word.toLowerCase());
  }
  console.log(`🛡️  Đã nạp ${rows.length} từ cấm từ database`);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* Biên dịch một lần mỗi cụm (trước đây dựng lại RegExp cho từng cụm ở mỗi lần soi) */
const boNhoRegex = new Map();
function regexCum(phrase) {
  let re = boNhoRegex.get(phrase);
  if (!re) {
    re = new RegExp(`(?:^|[^\\p{L}])${escapeRegex(phrase)}(?:[^\\p{L}]|$)`, 'u');
    boNhoRegex.set(phrase, re);
  }
  return re;
}

function hasBadPhrase(haystack) {
  for (const phrase of badPhrases) {
    if (regexCum(phrase).test(haystack)) return true;
  }
  return false;
}

/** Gỡ các cụm hợp lệ (theo ranh giới chữ) ra khỏi bản kiểm */
function boCumHopLe(t, ds) {
  let s = t;
  for (const cum of ds) s = s.replace(new RegExp(`(^|[^\\p{L}])${escapeRegex(cum)}(?=[^\\p{L}]|$)`, 'gu'), '$1 ');
  return s;
}

const coTuCam = (tu) => badTokens.has(tu) || badTokens.has(tu.replace(/(.)\1+/g, '$1'));

export function containsProfanity(text) {
  /* NFKC: chữ toàn khổ "ｖｃｌ" -> "vcl"; rồi đổi chữ Kirin/Hy Lạp trông như Latinh */
  const lower = boCumHopLe(String(text ?? '').normalize('NFKC').toLowerCase().replace(RE_DONG_HINH, (c) => DONG_HINH[c]), CUM_HOP_LE);
  if (hasBadPhrase(lower)) return true;
  const unmasked = lower.replace(/[.\-_*]+/g, '');
  if (hasBadPhrase(unmasked)) return true;
  /* Chữ lặp để né: "lồnnnn" -> "lồn" (tiếng Việt không có chữ đôi trừ "oo", gộp lại vẫn vô hại) */
  const gonLap = unmasked.replace(/(\p{L})\1+/gu, '$1');
  if (gonLap !== unmasked && hasBadPhrase(gonLap)) return true;
  const leet = boCumHopLe(stripDiacritics(lower).toLowerCase(), CUM_HOP_LE_KHONG_DAU)
    .replace(/\d+\s*cc(?![a-z])/g, ' ')   // dung tích xe "110 cc" — không phải từ cấm
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
    .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/@/g, 'a').replace(/\$/g, 's');
  if (leet.split(/[^a-z]+/).some((t) => t && coTuCam(t))) return true;
  /* Chữ cái RỜI cách nhau bằng dấu cách hoặc . - _ * : "v c l", "đ m" -> "vcl", "dm".
     Dấu phẩy KHÔNG nối ("đối tượng D, M" là hai người) */
  const roi = leet.match(/(?<![a-z])[a-z](?:[\s.\-_*]+[a-z])+(?![a-z])/g) || [];
  return roi.some((m) => coTuCam(m.replace(/[^a-z]/g, '')));
}

/* ---------- Số điện thoại Việt Nam ---------- */
export function normalizePhone(raw) {
  let digits = String(raw ?? '').replace(/[\s.\-()]/g, '');
  if (digits.startsWith('+84')) digits = '0' + digits.slice(3);
  else if (digits.startsWith('84') && digits.length >= 11) digits = '0' + digits.slice(2);
  return digits;
}

const VN_MOBILE_PREFIX = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;

function hasSequentialRun(digits, minLen) {
  let asc = 1, desc = 1;
  for (let i = 1; i < digits.length; i++) {
    const prev = digits.charCodeAt(i - 1), cur = digits.charCodeAt(i);
    asc = cur - prev === 1 ? asc + 1 : 1;
    desc = prev - cur === 1 ? desc + 1 : 1;
    if (asc >= minLen || desc >= minLen) return true;
  }
  return false;
}

export function getPhoneError(raw) {
  const p = normalizePhone(raw);
  if (!p) return 'Vui lòng nhập số điện thoại';
  if (!/^\d+$/.test(p)) return 'Số điện thoại chỉ được chứa chữ số';
  if (p.length === 11) {
    if (!p.startsWith('02')) return 'Số 11 chữ số phải là số cố định bắt đầu bằng 02';
  } else if (p.length === 10) {
    if (!VN_MOBILE_PREFIX.test(p)) return 'Đầu số di động không tồn tại tại Việt Nam';
  } else {
    return 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)';
  }
  if (/(\d)\1{4,}/.test(p)) return 'Số có chuỗi chữ số lặp bất thường';
  if (hasSequentialRun(p, 8)) return 'Số theo dãy liên tiếp bất thường';
  return '';
}
