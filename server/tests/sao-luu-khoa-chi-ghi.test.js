/**
 * BUG-070 — TỆP LỆNH SAO LƯU G3 PHẢI CHẠY ĐƯỢC VỚI KHOÁ KHO KHÔNG CÓ QUYỀN XOÁ
 *
 * Khoá kho nằm trên máy chủ (CS1). Khoá đó xoá được thì ai chiếm được máy chủ cũng xoá
 * được mọi bản sao ngoài — đúng lúc cần chúng nhất. Vậy tệp lệnh không được cần tới
 * bất kỳ thao tác xoá/đổi tên nào trên kho; dọn bản cũ là việc của kho (luật vòng đời).
 *
 * Hai lớp kiểm:
 *   1. Luôn chạy (chỉ cần bash, gzip): chạy NGUYÊN tệp lệnh trích từ tài liệu, với
 *      `mysqldump` và `rclone` giả. `rclone` giả bắt chước kho S3 với khoá chỉ ghi:
 *      lệnh xoá/đổi tên/đọc bị từ chối, đối tượng chỉ xuất hiện khi đã nhận đủ byte.
 *   2. Chỉ chạy khi có máy giả S3 thật (moto, thực thi IAM) — đặt
 *      SAO_LUU_MOTO_PY=<python có moto[server] và boto3>, cần `rclone` và `age` trên PATH.
 *      Kiểm cả đường tải nhiều phần (ép ngưỡng nhỏ bằng biến RCLONE_S3_*, KHÔNG sửa tệp lệnh).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, mkdir, readdir, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync, spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';

async function phanG() {
  const s = await readFile(new URL('../../docs/HUONG-DAN-TRIEN-KHAI.md', import.meta.url), 'utf8');
  const dau = s.indexOf('## Phần G');
  assert.ok(dau > 0, 'thiếu Phần G');
  return s.slice(dau, s.indexOf('## Phụ lục', dau));
}

function muc(g, ma) {
  const dau = g.indexOf(`### ${ma}.`);
  assert.ok(dau >= 0, `thiếu mục ${ma}`);
  const sau = g.indexOf('\n### ', dau + 5);
  return g.slice(dau, sau < 0 ? undefined : sau);
}

async function tepLenh() {
  const m = (await phanG()).match(/```bash\n(#!\/bin\/bash[\s\S]*?)```/);
  assert.ok(m, 'G3 phải có tệp lệnh bắt đầu bằng #!/bin/bash');
  return m[1];
}

async function tepKiemKhoaGhi() {
  const m = (await phanG()).match(/```bash\n(#!\/bin\/bash\n# Kiểm khoá ghi[\s\S]*?)```/);
  assert.ok(m, 'G3 phải có tệp lệnh kiểm khoá ghi, bắt đầu bằng "#!/bin/bash" rồi "# Kiểm khoá ghi"');
  return m[1];
}

function coLenh(ten) {
  return spawnSync('bash', ['-c', `command -v ${ten}`]).status === 0;
}

// ---------- đồ giả dùng chung ----------

const MYSQLDUMP_GIA = `#!/bin/bash
# mysqldump giả: in một bản dump; MYSQLDUMP_GIA_HONG=1 thì in nửa chừng rồi chết như sai mật khẩu/mất kết nối.
printf -- '-- MySQL dump gia\\nCREATE TABLE submissions (id INT);\\n'
if [ -n "\${DUMP_GIA_BYTE:-}" ]; then head -c "$DUMP_GIA_BYTE" /dev/urandom | base64; fi
if [ "\${MYSQLDUMP_GIA_HONG:-}" = 1 ]; then echo "mysqldump: Got error: 1045: Access denied" >&2; exit 2; fi
printf 'INSERT INTO submissions VALUES (1);\\n-- Dump completed\\n'
`;

// rclone giả = kho S3 với khoá CHỈ GHI. Mọi thao tác không phải "ghi một đối tượng mới" bị từ chối,
// như khoá chỉ có PutObject/AbortMultipartUpload. Đối tượng chỉ hiện ra khi đã nhận đủ byte.
const RCLONE_GIA = `#!/bin/bash
set -u
echo "$*" >> "$KHO_GIA/.nhat-ky"
lenh="$1"; shift
args=(); co=()
while [ $# -gt 0 ]; do
  case "$1" in
    --no-check-dest|--s3-no-check-bucket|--s3-no-head|-v|-vv|-q) co+=("$1") ;;
    --*) echo "rclone gia: co khong biet $1 — tep lenh dung co nao thi phai them vao day co can nhac" >&2; exit 9 ;;
    *) args+=("$1") ;;
  esac
  shift
done
co_trong() { local x; for x in "\${co[@]:-}"; do [ "$x" = "$1" ] && return 0; done; return 1; }
duong() { local r="\${1#*:}"; echo "$KHO_GIA/$r"; }
la_kho() { case "$1" in *:*) return 0 ;; *) return 1 ;; esac; }
ghi_doi_tuong() {   # $1 = đích trên kho, dữ liệu ở stdin
  local d; d="$(duong "$1")"; mkdir -p "$(dirname "$d")" "$KHO_GIA/.dang-nhan"
  local t="$KHO_GIA/.dang-nhan/$$"
  if [ -n "\${RCLONE_GIA_HONG_SAU:-}" ]; then
    head -c "$RCLONE_GIA_HONG_SAU" > "$t"; rm -f "$t"
    echo "rclone gia: mat ket noi giua chung" >&2; exit 1
  fi
  cat > "$t" && mv "$t" "$d"
}
case "$lenh" in
  rcat)
    la_kho "\${args[0]}" || exit 8
    # rclone thật HEAD lại đối tượng sau khi tải (cần quyền đọc) trừ khi có --s3-no-head
    ghi_doi_tuong "\${args[0]}"
    co_trong --s3-no-head || { echo "rclone gia: 403 Forbidden (HeadObject)" >&2; exit 1; } ;;
  copyto|copy)
    la_kho "\${args[0]}" && { echo "rclone gia: 403 AccessDenied (doc kho)" >&2; exit 1; }
    la_kho "\${args[1]}" || exit 8
    co_trong --no-check-dest || { echo "rclone gia: 403 Forbidden (HeadObject dich)" >&2; exit 1; }
    co_trong --s3-no-check-bucket || { echo "rclone gia: 403 AccessDenied (CreateBucket)" >&2; exit 1; }
    ghi_doi_tuong "\${args[1]}" < "\${args[0]}"
    co_trong --s3-no-head || { echo "rclone gia: 403 Forbidden (HeadObject)" >&2; exit 1; } ;;
  *)
    echo "rclone gia: 403 AccessDenied — khoa chi ghi khong duoc '$lenh'" >&2; exit 1 ;;
esac
`;

async function dungMoiTruong({ rcloneGia = true } = {}) {
  const goc = await mkdtemp(join(tmpdir(), 'sl-chi-ghi-'));
  const bin = join(goc, 'bin');
  const kho = join(goc, 'kho');
  const tam = join(goc, 'tam');
  await mkdir(bin); await mkdir(kho); await mkdir(tam);
  await writeFile(join(bin, 'mysqldump'), MYSQLDUMP_GIA); await chmod(join(bin, 'mysqldump'), 0o755);
  if (rcloneGia) { await writeFile(join(bin, 'rclone'), RCLONE_GIA); await chmod(join(bin, 'rclone'), 0o755); }

  let recipient = 'age1qyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqs3290gq';
  let khoaMo = null;
  const coAge = coLenh('age') && coLenh('age-keygen');
  if (coAge) {
    khoaMo = join(goc, 'khoa-mo.txt');   // chỉ để test giải mã; trên thực tế nằm ở USB cơ quan
    execFileSync('age-keygen', ['-o', khoaMo], { stdio: 'ignore' });
    recipient = execFileSync('age-keygen', ['-y', khoaMo]).toString().trim();
  } else {
    // máy không có age: age giả chỉ để đường ống chạy; bỏ qua phần giải mã
    await writeFile(join(bin, 'age'), '#!/bin/bash\nprintf "age-encryption.org/v1\\n"; cat\n');
    await chmod(join(bin, 'age'), 0o755);
  }
  const tep = join(goc, 'sl.sh');
  await writeFile(tep, await tepLenh());
  const env = join(goc, 'sao-luu.env');
  await writeFile(env, `DB_NAME=hop_thu_an_ninh_so\nSAO_LUU_CNF=${join(goc, 'khong-dung.cnf')}\n` +
    `AGE_RECIPIENT=${recipient}\nRCLONE_DICH=bizfly:hop-thu-sao-luu\n`);
  return { goc, bin, kho, tam, tep, env, khoaMo, coAge };
}

function chay(mt, them = {}, extraEnv = {}) {
  return spawnSync('bash', [mt.tep], {
    encoding: 'utf8',
    env: {
      PATH: `${mt.bin}:${process.env.PATH}`, HOME: mt.goc, TMPDIR: mt.tam,
      SAO_LUU_ENV: mt.env, KHO_GIA: mt.kho, ...extraEnv, ...them,
    },
  });
}

async function doiTuongTrenKho(kho) {
  try {
    return (await readdir(join(kho, 'hop-thu-sao-luu'))).sort();
  } catch { return []; }
}

const TEN_BAN_SAO = /^hop-thu-\d{4}-\d\d-\d\d-\d{4}\.sql\.gz\.age$/;

// ---------- lớp 1: luôn chạy ----------

test('A1: tệp lệnh chỉ gọi rclone đúng MỘT lần, đúng một lệnh ghi (allow-list, không deny-list)', async () => {
  const s = await tepLenh();
  const ma = s.split('\n').filter((d) => !d.trim().startsWith('#')).join('\n');
  const goi = ma.match(/\brclone\b[^\n]*/g) ?? [];
  assert.deepEqual(goi, ['rclone copyto --no-check-dest --s3-no-check-bucket --s3-no-head "$TAM" "$RCLONE_DICH/$TEN"; then'],
    `mọi lời gọi rclone trong tệp lệnh:\n${goi.join('\n')}`);
});

test('A1: chạy với khoá chỉ ghi → thành công, kho có đúng một bản sao mang tên thật', async () => {
  const mt = await dungMoiTruong();
  const r = chay(mt);
  assert.equal(r.status, 0, `tệp lệnh hỏng với khoá chỉ ghi:\n${r.stderr}`);
  const ds = await doiTuongTrenKho(mt.kho);
  assert.equal(ds.length, 1, `kho phải có đúng một đối tượng, thấy: ${ds.join(', ')}`);
  assert.match(ds[0], TEN_BAN_SAO);
  assert.match(r.stdout, new RegExp(`OK ${ds[0].replace(/\./g, '\\.')}`));
  assert.deepEqual(await readdir(mt.tam), [], 'không để lại tệp tạm trên máy chủ');
  // nhật ký của rclone giả: đúng một lệnh, là lệnh ghi
  const nk = (await readFile(join(mt.kho, '.nhat-ky'), 'utf8')).trim().split('\n');
  assert.equal(nk.length, 1, nk.join('\n'));
  assert.match(nk[0], /^copyto /);
});

test('B2: bản trên kho là bản mã hoá age, mở bằng khoá mở ra đúng bản dump', async () => {
  const mt = await dungMoiTruong();
  assert.equal(chay(mt).status, 0);
  const [ten] = await doiTuongTrenKho(mt.kho);
  const duongDan = join(mt.kho, 'hop-thu-sao-luu', ten);
  const dau = (await readFile(duongDan)).subarray(0, 21).toString();
  assert.equal(dau, 'age-encryption.org/v1');
  if (!mt.coAge) return;
  const ro = execFileSync('bash', ['-c', `age -d -i "$1" "$2" | gunzip`, '_', mt.khoaMo, duongDan]).toString();
  assert.match(ro, /^-- MySQL dump gia\n[\s\S]*-- Dump completed\n$/);
});

test('A2: dump hỏng giữa chừng → báo LOI, kho KHÔNG nhận đối tượng nào, không sót tệp tạm', async () => {
  const mt = await dungMoiTruong();
  const r = chay(mt, { MYSQLDUMP_GIA_HONG: '1' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /LOI/);
  assert.deepEqual(await doiTuongTrenKho(mt.kho), [], 'bản dở dang không được lên kho, dưới bất kỳ tên nào');
  assert.deepEqual(await readdir(mt.tam), [], 'không sót tệp tạm');
});

test('A2: mất kết nối kho giữa lúc tải → báo LOI, kho không có đối tượng, không sót tệp tạm', async () => {
  const mt = await dungMoiTruong();
  const r = chay(mt, { RCLONE_GIA_HONG_SAU: '20' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /LOI/);
  assert.deepEqual(await doiTuongTrenKho(mt.kho), []);
  assert.deepEqual(await readdir(mt.tam), []);
});

test('A2: chữ trần không chạm đĩa — chỉ bản đã mã hoá được ghi tạm', async () => {
  const s = await tepLenh();
  assert.match(s, /mysqldump[\s\S]*?\|\s*gzip[^|>]*\|\s*age -r "\$AGE_RECIPIENT"/);
  assert.doesNotMatch(s, /mysqldump[^|]*>\s*\S/);
  assert.doesNotMatch(s, /gzip[^|]*>\s*\S/);
  assert.match(s, /umask 077/);
  assert.match(s, /trap 'rm -f "\$TAM"' EXIT/);
});

// ---------- tài liệu: A3, A4, B1 ----------

test('A3: dọn bản cũ do kho làm (luật vòng đời), tài liệu không giao việc xoá cho máy chủ', async () => {
  const g = await phanG();
  const g2 = muc(g, 'G2');
  assert.match(g2, /vòng đời|lifecycle/i);
  assert.match(g2, /AbortIncompleteMultipartUpload|tải nhiều phần dở/i, 'phải dọn cả lượt tải nhiều phần bỏ dở');
  assert.match(g2, /30 ngày/);
  // Phương án Bizfly không có lifecycle: xoá từ máy cơ quan bằng khoá riêng, chỉ đúng tên bản sao
  assert.match(g2, /rclone delete --min-age 30d --include "hop-thu-\*\.sql\.gz\.age" bizfly-quan-tri:/);
});

test('A4: G1 nói rõ chống được gì và KHÔNG chống được gì', async () => {
  const g1 = muc(await phanG(), 'G1');
  assert.match(g1, /chiếm (được )?máy chủ/i);
  assert.match(g1, /không chống được/i);
  assert.match(g1, /BUG-070/);
});

test('A4: G2 hướng dẫn khoá chỉ ghi, phiên bản/Object Lock, câu hỏi Bizfly và phương án dự phòng', async () => {
  const g2 = muc(await phanG(), 'G2');
  assert.match(g2, /chỉ ghi/i);
  assert.match(g2, /s3:PutObject/);
  assert.doesNotMatch(g2.match(/```json[\s\S]*?```/)?.[0] ?? '', /Delete|PutLifecycle|PutBucket/,
    'mẫu quyền của khoá ghi không được có quyền xoá/đổi luật kho');
  assert.match(g2, /versioning|phiên bản/i);
  assert.match(g2, /Object Lock/);
  assert.match(g2, /[Hh]ỏi Bizfly/);
  assert.match(g2, /dự phòng/i);
  assert.match(g2, /rclone copy --immutable bizfly-doc:/, 'phương án dự phòng: máy khác kéo về, không ghi đè');
  assert.match(g2, /rủi ro còn lại/i);
});

test('A4: phép tự kiểm khoá ghi gửi thẳng lệnh XOÁ (không qua rclone, khoá không lên dòng lệnh)', async () => {
  const k = await tepKiemKhoaGhi();
  const tep = join(await mkdtemp(join(tmpdir(), 'kiem-khoa-')), 'k.sh');
  await writeFile(tep, k);
  execFileSync('bash', ['-n', tep]);
  assert.match(k, /--aws-sigv4/);
  assert.match(k, /-X "\$1"/);
  assert.match(k, /kiem "xoa tep thu"\s+DELETE "\/\$THU"/);
  assert.match(k, /curl[^\n]*-K -/, 'khoá đưa qua stdin, không hiện trong danh sách tiến trình');
  // chỉ tin AccessDenied; 403 vì sai chữ ký/sai khoá không được tính là đạt
  assert.match(k, /AccessDenied/);
  assert.doesNotMatch(k, /^\s*403\)/m, 'không được coi mọi mã 403 là đạt');
  // đối chứng: khoá phải GHI được trước, nếu không mọi phép thử sau vô nghĩa
  assert.match(k, /goi PUT "\/\$THU"/);
  // thử cả quyền đổi luật kho (tắt phiên bản / đặt vòng đời cũng xoá được hết bản sao)
  assert.match(k, /\?versioning/);
  assert.match(k, /\?lifecycle/);
  // không gửi yêu cầu nào đổi được cấu hình thật: phiên bản chỉ được "Enabled", không thử policy
  assert.doesNotMatch(k, /Suspended|\?policy/);
  // trên kho có phiên bản, quyền phá thật là xoá THEO PHIÊN BẢN
  assert.match(k, /\?versionId=/);
  assert.match(k, /Content-MD5/, 'PUT ?lifecycle phải kèm Content-MD5, để kho xét quyền chứ không từ chối vì thiếu đầu');
  // dòng cấu hình dán vào nano có thể dính dấu cách/CR cuối dòng
  assert.match(k, /tr -d '\\r'/);
  const g3 = muc(await phanG(), 'G3');
  // rclone deletefile bị từ chối KHÔNG chứng minh được khoá không xoá được (rclone hỏi kho trước, khoá không đọc được thì dừng)
  const khoiLenh = (g3.match(/```bash\n[\s\S]*?```/g) ?? []).join('\n');
  assert.doesNotMatch(khoiLenh, /rclone deletefile/);
  assert.doesNotMatch(g3, /doesn't exist/);
  // khoá ghi vẫn ghi đè được → phải kiểm kho có giữ phiên bản
  assert.match(g3, /rclone lsf --s3-versions[^\n]*bizfly-doc:hop-thu-sao-luu/);
  assert.match(muc(await phanG(), 'G2'), /apt install -y age rclone mysql-client curl/);
});

test('A4: phép dò không thay được đối chiếu bảng quyền; G5 bắt bản sao bị ghi đè', async () => {
  const g = await phanG();
  assert.match(muc(g, 'G3'), /không chứng minh được/);
  assert.match(muc(g, 'G3'), /đúng hai quyền/);
  const g5 = muc(g, 'G5');
  assert.match(g5, /rclone lsf --s3-versions --include "hop-thu-2\*-v2\*" bizfly-doc:hop-thu-sao-luu/);
  assert.match(g5, /ghi đè/);
  assert.match(muc(g, 'G1'), /bản giả/);
});

test('A4: G6 có lệnh lấy lại phiên bản cũ khi bản mới nhất bị ghi đè', async () => {
  const g6 = muc(await phanG(), 'G6');
  assert.match(g6, /rclone lsl --s3-versions bizfly-doc:hop-thu-sao-luu/);
  assert.match(g6, /rclone copy --s3-versions bizfly-doc:hop-thu-sao-luu\//);
});

test('A4: phiếu biến, sổ tay, kịch bản đồng hành không dẫn về một khoá toàn quyền trên máy chủ', async () => {
  const doc = (t) => readFile(new URL(`../../docs/${t}`, import.meta.url), 'utf8');
  const phieu = await doc('PHIEU-BIEN-TRIEN-KHAI.md');
  assert.doesNotMatch(phieu, /\|\s*`acl`\s*\|/, 'rclone.conf không còn dòng acl');
  assert.match(phieu, /khoá ghi/i);
  assert.match(phieu, /khoá đọc/i);
  assert.match(phieu, /QUA PHEP DO/);
  const soTay = await doc('SO-TAY-TRIEN-KHAI.md');
  const c14 = soTay.slice(soTay.indexOf('## Chặng 14'), soTay.indexOf('\n## ', soTay.indexOf('## Chặng 14') + 5));
  assert.match(c14, /khoá ghi/i); assert.match(c14, /khoá đọc/i); assert.match(c14, /vòng đời/i); assert.match(c14, /phiên bản/i);
  assert.match(c14, /QUA PHEP DO/);
  const kb = await doc('KICH-BAN-DONG-HANH-TRIEN-KHAI.md');
  assert.doesNotMatch(kb, /xoá các tệp sao lưu chạy thử trên Bizfly/);
  assert.match(kb, /hop-thu-kiem-khoa-ghi\.sh/);
});

test('A4: G1 không hứa quá — khoá chỉ ghi vẫn ghi đè được, phải có phiên bản', async () => {
  const g1 = muc(await phanG(), 'G1');
  assert.doesNotMatch(g1, /chỉ \*\*thêm\*\* được|chỉ thêm được bản mới/);
  assert.match(g1, /ghi đè/);
});

test('B1: khoá đọc/khôi phục không nằm trên máy chủ; G5, G6 dùng khoá đọc ở máy cơ quan', async () => {
  const g = await phanG();
  assert.match(muc(g, 'G2'), /\[bizfly-doc\]/);
  assert.match(muc(g, 'G6'), /rclone copy bizfly-doc:hop-thu-sao-luu\//);
  assert.match(muc(g, 'G5'), /rclone lsl bizfly-doc:hop-thu-sao-luu/);
  const khoi = ((muc(g, 'G5') + muc(g, 'G6')).match(/```bash\n[\s\S]*?```/g) ?? []).join('\n');
  assert.doesNotMatch(khoi, /\bbizfly:/, 'G5/G6 không dùng khoá của máy chủ');
});

// ---------- lớp 2: máy giả S3 thật (moto) — tuỳ chọn ----------

const MOTO_PY = process.env.SAO_LUU_MOTO_PY;
const coMoto = Boolean(MOTO_PY) && coLenh('rclone') && coLenh('age');

function congTrong() {
  return new Promise((ok) => {
    const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  });
}

const DUNG_MOTO = `
import boto3, json, sys
kw = dict(endpoint_url=sys.argv[1], region_name='us-east-1', aws_access_key_id='test', aws_secret_access_key='test')
s3 = boto3.client('s3', **kw); iam = boto3.client('iam', **kw)
s3.create_bucket(Bucket='hop-thu-sao-luu')
s3.put_bucket_versioning(Bucket='hop-thu-sao-luu', VersioningConfiguration={'Status': 'Enabled'})
def tao(ten, act, res, them=()):
    iam.create_user(UserName=ten)
    iam.put_user_policy(UserName=ten, PolicyName='p', PolicyDocument=json.dumps(
        {"Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Action": act, "Resource": res}]
         + [{"Effect": "Allow", "Action": a, "Resource": r} for a, r in them]}))
    k = iam.create_access_key(UserName=ten)['AccessKey']; return [k['AccessKeyId'], k['SecretAccessKey']]
B = 'arn:aws:s3:::hop-thu-sao-luu'
GHI = ['s3:PutObject', 's3:AbortMultipartUpload']
print(json.dumps({
  'ghi': tao('ghi', ['s3:PutObject', 's3:AbortMultipartUpload'], [B + '/*']),
  'doc': tao('doc', ['s3:GetObject', 's3:GetObjectVersion', 's3:ListBucket', 's3:ListBucketVersions'], [B, B + '/*']),
  'xoa': tao('xoa', ['s3:PutObject', 's3:DeleteObject'], [B + '/*']),
  'xoaver': tao('xoaver', ['s3:PutObject', 's3:DeleteObjectVersion'], [B + '/*']),
  'cauhinh': tao('cauhinh', ['s3:PutObject', 's3:PutBucketVersioning', 's3:PutLifecycleConfiguration'], [B, B + '/*']),
  # quyền xoá bị cấp nhầm nhưng GIỚI HẠN THEO TÊN BẢN SAO: không xoá được tệp thử, xoá được mọi bản sao thật
  'delpfx': tao('delpfx', GHI, [B + '/*'], [(['s3:DeleteObject', 's3:DeleteObjectVersion'], [B + '/hop-thu-2*'])]),
  'delsfx': tao('delsfx', GHI, [B + '/*'], [(['s3:DeleteObjectVersion'], [B + '/*.sql.gz.age'])]),
  # (mẫu có "?" như hop-thu-2???-…: moto trả 500 thay vì xét quyền, nên chỉ kiểm ở lớp 1 với curl giả)
  # quyền đổi luật kho mà phép dò KHÔNG dò (dò thì phải ghi đè chính sách/ACL thật)
  'pol': tao('pol', GHI, [B + '/*'], [(['s3:PutBucketPolicy'], [B])]),
  'bacl': tao('bacl', GHI, [B + '/*'], [(['s3:PutBucketAcl'], [B])]),
  # chỉ để giả lập luật vòng đời hết hạn một bản (kho có phiên bản: đánh dấu xoá, không xoá hẳn)
  'qt': tao('qt', ['s3:*'], [B, B + '/*']),
}))
`;
// Số thao tác moto cho chạy không kiểm quyền: create_bucket, put_bucket_versioning, 10 × (user, policy, key)
const SO_THAO_TAC_DUNG = 32;

async function dungMoto(t) {
  const port = await congTrong();
  const ep = `http://127.0.0.1:${port}`;
  const p = spawn(MOTO_PY, ['-m', 'moto.server', '-p', String(port)], {
    env: { ...process.env, INITIAL_NO_AUTH_ACTION_COUNT: String(SO_THAO_TAC_DUNG) }, stdio: 'ignore',
  });
  t.after(() => p.kill('SIGKILL'));
  for (let i = 0; i < 50; i++) {
    if (spawnSync('bash', ['-c', `exec 3<>/dev/tcp/127.0.0.1/${port}`]).status === 0) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  const khoa = JSON.parse(execFileSync(MOTO_PY, ['-c', DUNG_MOTO, ep], {
    env: envRclone(''),
  }).toString());
  const conf = (ten, [id, bm]) =>
    `[${ten}]\ntype = s3\nprovider = Other\naccess_key_id = ${id}\nsecret_access_key = ${bm}\nendpoint = ${ep}\n`;
  return { ghi: conf('bizfly', khoa.ghi), doc: conf('bizfly-doc', khoa.doc), xoa: conf('bizfly', khoa.xoa),
    cauhinh: conf('bizfly', khoa.cauhinh),
    xoaver: conf('bizfly', khoa.xoaver),
    delpfx: conf('bizfly', khoa.delpfx), delsfx: conf('bizfly', khoa.delsfx),
    pol: conf('bizfly', khoa.pol), bacl: conf('bizfly', khoa.bacl), qt: conf('bizfly-qt', khoa.qt),
    saiBiMat: conf('bizfly', [khoa.ghi[0], 'SAI' + khoa.ghi[1].slice(3)]),
    // dán vào nano hay dính dấu cách cuối dòng: rclone vẫn chạy, phép kiểm cũng phải đọc đúng
    dauCach: conf('bizfly', [khoa.xoa[0], khoa.xoa[1] + '   ']) };
}

// Môi trường container có AWS_* và proxy riêng; rclone phải chỉ thấy rclone.conf.
function envRclone(conf) {
  const e = { ...process.env, RCLONE_CONFIG: conf };
  for (const k of ['AWS_CA_BUNDLE', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'HTTPS_PROXY', 'https_proxy']) delete e[k];
  return e;
}

test('máy giả S3 (moto, thực thi IAM): khoá chỉ ghi — một phần, nhiều phần, hỏng giữa chừng, khôi phục bằng khoá đọc',
  { skip: coMoto ? false : 'đặt SAO_LUU_MOTO_PY và cài rclone, age để chạy', timeout: 180000 }, async (t) => {
    const confs = await dungMoto(t);
    const mt = await dungMoiTruong({ rcloneGia: false });
    const confGhi = join(mt.goc, 'rclone-may-chu.conf'); await writeFile(confGhi, confs.ghi);
    const confDoc = join(mt.goc, 'rclone-co-quan.conf'); await writeFile(confDoc, confs.doc);
    const eGhi = envRclone(confGhi), eDoc = envRclone(confDoc);
    const ls = () => spawnSync('rclone', ['lsf', 'bizfly-doc:hop-thu-sao-luu'], { env: eDoc, encoding: 'utf8' })
      .stdout.split('\n').filter(Boolean).filter((t) => !t.startsWith('hop-thu-kiem-')).sort();   // bỏ tệp thử của G3
    const chayThat = (them = {}) => spawnSync('bash', [mt.tep], {
      encoding: 'utf8', env: { ...eGhi, PATH: `${mt.bin}:${process.env.PATH}`, TMPDIR: mt.tam, SAO_LUU_ENV: mt.env, ...them },
    });

    // 1. Dump hỏng: kho trống
    let r = chayThat({ MYSQLDUMP_GIA_HONG: '1' });
    assert.notEqual(r.status, 0); assert.match(r.stderr, /LOI/);
    assert.deepEqual(ls(), []);

    // 2. Tải một lần, thành công
    r = chayThat();
    assert.equal(r.status, 0, r.stderr);
    const motPhan = ls(); assert.equal(motPhan.length, 1); assert.match(motPhan[0], TEN_BAN_SAO);

    // 3. Tệp lệnh kiểm khoá ghi (trích từ G3): khoá ghi → ĐẠT; khoá có quyền xoá (dù không đọc được) → KHÔNG ĐẠT
    const kiem = join(mt.goc, 'kiem.sh'); await writeFile(kiem, await tepKiemKhoaGhi());
    const confXoa = join(mt.goc, 'rclone-xoa-doi-chung.conf'); await writeFile(confXoa, confs.xoa);
    const chayKiem = async (ten, conf) => {
      const c = join(mt.goc, `rclone-${ten}.conf`); await writeFile(c, conf);
      return spawnSync('bash', [kiem], { env: { ...envRclone(c), SAO_LUU_ENV: mt.env }, encoding: 'utf8' });
    };
    const phienBan = () => spawnSync('rclone', ['lsf', '--s3-versions', '--include', 'hop-thu-2*', 'bizfly-doc:hop-thu-sao-luu'],
      { env: eDoc, encoding: 'utf8' }).stdout;
    const truocKiem = phienBan();
    const kGhi = spawnSync('bash', [kiem], { env: { ...eGhi, SAO_LUU_ENV: mt.env }, encoding: 'utf8' });
    assert.equal(kGhi.status, 0, kGhi.stderr); assert.match(kGhi.stdout, /^QUA PHEP DO: /m);
    assert.match(kGhi.stdout, /^CHUA KIEM: .*dung hai quyen/m);
    assert.doesNotMatch(kGhi.stdout + kGhi.stderr, /KHONG DAT|^DAT/m);
    for (const [ten, ma] of [['xoa', 1], ['xoaver', 1], ['cauhinh', 1], ['dauCach', 1], ['saiBiMat', 2],
      ['delpfx', 1], ['delsfx', 1]]) {
      const r = await chayKiem(ten, confs[ten]);
      assert.equal(r.status, ma, `khoá "${ten}" phải ra mã ${ma}:\n${r.stdout}${r.stderr}`);
      assert.doesNotMatch(r.stdout, /QUA PHEP DO|^DAT/m, `khoá "${ten}" không được báo qua`);
      if (ten.startsWith('del')) {   // bị bắt đúng vì phép dò tên dạng bản sao, không phải nhờ tệp thử
        assert.match(r.stderr, /khong xoa ten dang ban sao[^\n]*: SAI/, r.stdout + r.stderr);
        assert.doesNotMatch(r.stderr, /khong xoa tep thu[^\n]*: SAI/, r.stdout + r.stderr);
      }
    }
    // Quyền phép dò không dò được: không bao giờ được báo như thể đã kiểm — phải nói rõ còn phải đối chiếu bảng quyền
    for (const ten of ['pol', 'bacl']) {
      const r = await chayKiem(ten, confs[ten]);
      assert.doesNotMatch(r.stdout + r.stderr, /^DAT|khong doi luat kho duoc|khong doi chinh sach/m, `khoá "${ten}"`);
      if (r.status === 0) assert.match(r.stdout, /^CHUA KIEM: .*chinh sach.*ACL.*bang quyen/m, `khoá "${ten}"`);
    }
    // Phép dò không đụng bản sao thật: mọi phiên bản của mọi bản sao còn nguyên sau khi dò bằng các khoá phá được
    assert.equal(phienBan(), truocKiem, 'phép dò không được đụng bản sao thật nào');
    // đối chứng: chính khoá đó qua được phép thử cũ bằng rclone (rclone dừng ở HEAD) — vì vậy không dùng phép thử cũ
    assert.notEqual(spawnSync('rclone', ['deletefile', `bizfly:hop-thu-sao-luu/${motPhan[0]}`],
      { env: envRclone(confXoa) }).status, 0);
    assert.deepEqual(ls(), motPhan);

    // 4. Đường tải nhiều phần (ép ngưỡng 5 MiB qua biến môi trường của rclone, tệp lệnh giữ nguyên)
    await new Promise((ok) => setTimeout(ok, 61000));   // tên bản sao theo phút
    const nhieuPhan = { DUMP_GIA_BYTE: String(12 * 1024 * 1024), RCLONE_S3_UPLOAD_CUTOFF: '5M', RCLONE_S3_CHUNK_SIZE: '5M' };
    r = chayThat({ ...nhieuPhan, RCLONE_VERBOSE: '2' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /multipart upload starting chunk 2/, 'phải đi đúng đường tải nhiều phần');
    const sauNhieuPhan = ls(); assert.equal(sauNhieuPhan.length, 2);

    // 5. Tải nhiều phần bị cắt giữa chừng (giết rclone): không có đối tượng mới
    await new Promise((ok) => setTimeout(ok, 61000));
    const p = spawn('bash', [mt.tep], {
      env: { ...eGhi, ...nhieuPhan, RCLONE_BWLIMIT: '2M', RCLONE_VERBOSE: '2', PATH: `${mt.bin}:${process.env.PATH}`, TMPDIR: mt.tam, SAO_LUU_ENV: mt.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let loi = ''; p.stderr.on('data', (d) => { loi += d; });
    for (let i = 0; i < 300 && !/multipart upload starting chunk 1 /.test(loi); i++) await new Promise((ok) => setTimeout(ok, 100));
    assert.match(loi, /multipart upload starting chunk 1 /, 'phải cắt KHI đang tải nhiều phần, không phải trước đó');
    await new Promise((ok) => setTimeout(ok, 1500));
    assert.doesNotMatch(loi, /multipart upload starting chunk 3 /, 'chưa kịp tải xong thì phép cắt mới có nghĩa');
    spawnSync('pkill', ['-9', '-f', `rclone copyto.*${mt.tam}`]);
    const ma = await new Promise((ok) => p.on('close', ok));
    assert.notEqual(ma, 0); assert.match(loi, /LOI/);
    assert.deepEqual(ls(), sauNhieuPhan, 'lượt tải nhiều phần bị cắt không được thành đối tượng');
    assert.deepEqual(await readdir(mt.tam), []);

    // 6. B1/B2: máy cơ quan lấy bằng khoá đọc, mở bằng khoá mở, ra đúng bản dump
    for (const ten of sauNhieuPhan) {
      const ve = join(mt.goc, ten);
      execFileSync('rclone', ['copyto', `bizfly-doc:hop-thu-sao-luu/${ten}`, ve], { env: eDoc });
      const ro = execFileSync('bash', ['-c', 'age -d -i "$1" "$2" | gunzip | tail -c 200', '_', mt.khoaMo, ve]).toString();
      assert.match(ro, /-- Dump completed\n$/);
    }

    // 7. Ghi đè cùng tên bằng khoá ghi: có phiên bản thì bản cũ vẫn lấy lại được
    const rac = join(mt.goc, 'rac'); await writeFile(rac, 'rac');
    execFileSync('rclone', ['copyto', '--no-check-dest', '--s3-no-check-bucket', '--s3-no-head', rac,
      `bizfly:hop-thu-sao-luu/${motPhan[0]}`], { env: eGhi });
    const pb = spawnSync('rclone', ['lsf', '--s3-versions', 'bizfly-doc:hop-thu-sao-luu'], { env: eDoc, encoding: 'utf8' }).stdout;
    const cu = pb.split('\n').filter((d) => d.startsWith(motPhan[0].replace('.sql.gz.age', '')) && d !== motPhan[0]);
    assert.equal(cu.length, 1, `bật phiên bản thì bản bị ghi đè còn phiên bản cũ:\n${pb}`);
    // một bản khác hết hạn theo luật vòng đời (giả lập: đánh dấu xoá bằng khoá quản trị) — G5 KHÔNG được báo nó
    const confQt = join(mt.goc, 'rclone-qt.conf'); await writeFile(confQt, confs.qt);
    execFileSync('rclone', ['deletefile', `bizfly-qt:hop-thu-sao-luu/${sauNhieuPhan[1]}`], { env: envRclone(confQt) });
    assert.ok(spawnSync('rclone', ['lsf', '--s3-versions', 'bizfly-doc:hop-thu-sao-luu'], { env: eDoc, encoding: 'utf8' }).stdout
      .includes(sauNhieuPhan[1].replace('.sql.gz.age', '.sql.gz-v')), 'bản hết hạn còn phiên bản cũ (đúng hành vi kho có phiên bản)');
    const g5 = spawnSync('bash', ['-c', await lenhG5()], { env: eDoc, encoding: 'utf8' });
    assert.equal(g5.status, 0, g5.stderr);
    assert.equal(g5.stdout.trim(), motPhan[0], 'lệnh kiểm ghi đè ở G5 phải in đúng bản bị ghi đè, không in bản hết hạn');
    const veCu = join(mt.goc, 'cu'); await mkdir(veCu);
    execFileSync('rclone', ['copy', '--s3-versions', `bizfly-doc:hop-thu-sao-luu/${cu[0]}`, veCu], { env: eDoc });
    const roCu = execFileSync('bash', ['-c', 'age -d -i "$1" "$2" | gunzip', '_', mt.khoaMo, join(veCu, cu[0])]).toString();
    assert.match(roCu, /-- Dump completed\n$/, 'phiên bản cũ lấy về mở ra đúng bản dump');
  });

// ---------- vòng 2: phép tự kiểm khoá ghi không được nói nhiều hơn điều nó đã kiểm ----------

// curl giả = kho S3 có phiên bản. Khoá ghi được mọi tên; quyền xoá (thường / theo phiên bản) chỉ có
// trên những tên khớp mẫu glob trong CURL_GIA_XOA / CURL_GIA_XOA_PB — như một khoá bị cấp nhầm quyền xoá
// giới hạn theo tên bản sao. Mọi yêu cầu được ghi vào nhật ký để kiểm phép dò đụng tới tên nào.
const CURL_GIA = `#!/bin/bash
set -u
cat > /dev/null
m=""; url=""
while [ $# -gt 0 ]; do
  case "$1" in
    -X) m="$2"; shift ;;
    -H|-w|-D|-K|--aws-sigv4|--data-binary) shift ;;
    -s) ;;
    *) url="$1" ;;
  esac
  shift
done
echo "$m $url" >> "$CURL_GIA_NK"
rest="\${url#*/hop-thu-sao-luu}"
q=""; case "$rest" in *\\?*) q="\${rest#*\\?}" ;; esac
key="\${rest#/}"; key="\${key%%\\?*}"
tra() { printf 'HTTP/1.1 %s X\\r\\n' "$1"; [ -n "\${2:-}" ] && [ -z "\${CURL_GIA_KHONG_PB:-}" ] && printf 'x-amz-version-id: %s\\r\\n' "$2"
        printf '\\r\\n'; [ "$1" = 403 ] && printf '<Error><Code>%s</Code></Error>' "\${CURL_GIA_MA_403:-AccessDenied}"; printf '\\n%s' "$1"; }
khop() { local g="$1"; [ -n "$g" ] && [[ $key == $g ]]; }
case "$m:$q" in
  PUT:) tra 200 v123 ;;
  DELETE:versionId=*) if khop "\${CURL_GIA_XOA_PB:-}"; then tra 204; else tra 403; fi ;;
  DELETE:) if khop "\${CURL_GIA_XOA:-}"; then tra 204; else tra 403; fi ;;
  PUT:versioning|PUT:lifecycle) if [ "\${CURL_GIA_CAU_HINH:-}" = 1 ]; then tra 200; else tra 403; fi ;;
  *) tra 403 ;;
esac
`;

async function dungKiemGia() {
  const goc = await mkdtemp(join(tmpdir(), 'kiem-gia-'));
  const bin = join(goc, 'bin'); await mkdir(bin);
  await writeFile(join(bin, 'curl'), CURL_GIA); await chmod(join(bin, 'curl'), 0o755);
  const tep = join(goc, 'kiem.sh'); await writeFile(tep, await tepKiemKhoaGhi());
  const env = join(goc, 'sao-luu.env'); await writeFile(env, 'RCLONE_DICH=bizfly:hop-thu-sao-luu\n');
  const conf = join(goc, 'rclone.conf');
  await writeFile(conf, '[bizfly]\ntype = s3\nprovider = Other\naccess_key_id = AK\nsecret_access_key = SK\nendpoint = https://kho.example\n');
  const chayK = (them = {}) => {
    const nk = join(goc, `nk-${Math.random().toString(36).slice(2)}`);
    const r = spawnSync('bash', [tep], {
      encoding: 'utf8',
      env: { PATH: `${bin}:${process.env.PATH}`, HOME: goc, SAO_LUU_ENV: env, RCLONE_CONFIG: conf, CURL_GIA_NK: nk, ...them },
    });
    let yc = [];
    try { yc = spawnSync('cat', [nk], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean); } catch { /* */ }
    return { ...r, yc };
  };
  return { chayK };
}

// Tên bản sao thật: hop-thu-$(date +%F-%H%M).sql.gz.age — giờ 00–23, phút 00–59, ngày có thật.
function coTheLaBanSaoThat(ten) {
  const m = ten.match(/^hop-thu-(\d{4})-(\d\d)-(\d\d)-(\d\d)(\d\d)\.sql\.gz\.age$/);
  if (!m) return false;
  const [, y, mo, d, h, mi] = m.map(Number);
  const nd = new Date(Date.UTC(y, mo - 1, d));
  return h <= 23 && mi <= 59 && nd.getUTCFullYear() === y && nd.getUTCMonth() === mo - 1 && nd.getUTCDate() === d;
}

test('A4 (vòng 2): khoá xoá được GIỚI HẠN THEO TÊN BẢN SAO không được qua phép tự kiểm', async () => {
  const k = await dungKiemGia();
  const nay = new Date();
  const y = String(nay.getFullYear()), mo = String(nay.getMonth() + 1).padStart(2, '0'), d = String(nay.getDate()).padStart(2, '0');
  const mau = ['hop-thu-2*', '*.sql.gz.age', '*.age', 'hop-thu-2???-??-??-????.sql.gz.age', `hop-thu-${y}-*`,
    `hop-thu-${y}-${mo}-*`, `hop-thu-${y}-${mo}-${d}-*`, 'hop-thu-*.sql.gz.age'];
  for (const g of mau) {
    for (const bien of ['CURL_GIA_XOA', 'CURL_GIA_XOA_PB']) {
      const r = k.chayK({ [bien]: g });
      assert.equal(r.status, 1, `khoá có quyền xoá trên "${g}" (${bien}) phải ra KHONG DAT, mã 1:\n${r.stdout}${r.stderr}`);
      assert.doesNotMatch(r.stdout, /QUA PHEP DO|^DAT/m, `khoá xoá "${g}" không được báo qua`);
    }
  }
});

test('A4 (vòng 2): tên dò dạng bản sao là tên không có thật, không thể trùng một bản sao thật', async () => {
  const k = await dungKiemGia();
  const r = k.chayK();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const xoa = r.yc.filter((d) => d.startsWith('DELETE ')).map((d) => d.split('/hop-thu-sao-luu/')[1]?.split('?')[0]);
  const dangBanSao = xoa.filter((t) => /^hop-thu-\d{4}-\d\d-\d\d-\d{4}\.sql\.gz\.age$/.test(t ?? ''));
  assert.ok(dangBanSao.length > 0, `phép dò xoá phải đụng một tên dạng bản sao:\n${r.yc.join('\n')}`);
  for (const t of xoa) assert.ok(!coTheLaBanSaoThat(t), `tên dò "${t}" có thể trùng một bản sao thật`);
  // cả xoá thường lẫn xoá theo phiên bản đều đụng tên dạng bản sao
  for (const t of dangBanSao) {
    assert.ok(r.yc.some((d) => d.startsWith('DELETE ') && d.includes(`/${t}?versionId=`)), `thiếu xoá theo phiên bản trên ${t}`);
    assert.ok(r.yc.some((d) => d === r.yc.find((x) => x.startsWith('DELETE ') && x.endsWith(`/${t}`))), `thiếu xoá thường trên ${t}`);
  }
  // không ghi lên tên dạng bản sao (ghi thì G5 có thể thấy phiên bản giả; và nó sẽ lẫn với bản thật)
  assert.ok(!r.yc.some((d) => d.startsWith('PUT ') && /\/hop-thu-\d{4}-/.test(d)), r.yc.join('\n'));
});

test('A4 (vòng 2): khi qua phép dò, kết luận chỉ nói đúng điều đã dò và chỉ ra việc đối chiếu bảng quyền', async () => {
  const k = await dungKiemGia();
  const r = k.chayK();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^QUA PHEP DO: /m);
  assert.doesNotMatch(r.stdout, /^DAT/m, 'không in "DAT" trơn: phép dò không phải điều kiện đủ');
  assert.doesNotMatch(r.stdout + r.stderr, /khong doi luat kho duoc/);
  assert.match(r.stdout, /^CHUA KIEM: .*chinh sach.*ACL.*bang quyen.*dung hai quyen/m);
});

test('A4 (vòng 2): kho LÀM THEO một yêu cầu dò (2xx) → báo phải đặt lại cấu hình G2', async () => {
  const k = await dungKiemGia();
  const r = k.chayK({ CURL_GIA_CAU_HINH: '1' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /CANH BAO: kho da lam theo yeu cau "doi luat vong doi"[^\n]*G2/);
});

test('A4 (vòng 2): G3 và ba tài liệu đi kèm có ô riêng "đối chiếu bảng quyền khoá ghi: đúng hai quyền"', async () => {
  const doc = (t) => readFile(new URL(`../../docs/${t}`, import.meta.url), 'utf8');
  const g3 = muc(await phanG(), 'G3');
  // một ô = dòng có "[ ]" cùng các dòng thụt vào nối tiếp nó (ô dài xuống dòng)
  const o = (s) => {
    const ra = []; let cur = null;
    for (const d of s.split('\n')) {
      if (/\[ \]/.test(d)) { cur = d; ra.push(cur); continue; }
      if (cur !== null && /^\s{3,}\S/.test(d) && !/^\s*([-*]|\d+\.)\s/.test(d)) { ra[ra.length - 1] += ' ' + d.trim(); continue; }
      cur = null;
    }
    return ra;
  };
  const oBangQuyen = (s) => o(s).filter((d) => /đúng hai quyền/.test(d) && /bảng quyền/.test(d));
  assert.equal(oBangQuyen(g3).length, 1, 'G3 phải có đúng một ô đối chiếu bảng quyền');
  assert.match(oBangQuyen(g3)[0], /s3:PutObject/); assert.match(oBangQuyen(g3)[0], /s3:AbortMultipartUpload/);
  assert.match(oBangQuyen(g3)[0], /chụp/);
  assert.ok(o(g3).some((d) => /QUA PHEP DO/.test(d)), 'G3 phải có ô "QUA PHEP DO"');
  assert.match(g3, /[Kk]hông đối chiếu được[^\n]*(KHONG DAT|không đạt)/, 'không xem được bảng quyền thì coi như không đạt');
  const soTay = await doc('SO-TAY-TRIEN-KHAI.md');
  const c14 = soTay.slice(soTay.indexOf('## Chặng 14'), soTay.indexOf('\n## ', soTay.indexOf('## Chặng 14') + 5));
  for (const [ten, s] of [['PHIEU-BIEN', await doc('PHIEU-BIEN-TRIEN-KHAI.md')], ['SO-TAY chặng 14', c14],
    ['KICH-BAN-DONG-HANH', await doc('KICH-BAN-DONG-HANH-TRIEN-KHAI.md')]]) {
    assert.ok(oBangQuyen(s).length >= 1, `${ten}: thiếu ô đối chiếu bảng quyền khoá ghi đúng hai quyền`);
    assert.doesNotMatch(s, /kiem-khoa-ghi[^\n]*(ra|in) `?DAT`?(?![A-Z_])/, `${ten}: ô kiểm khoá ghi không được chỉ đòi "DAT"`);
    assert.match(s, /QUA PHEP DO/, `${ten}: phải nêu đúng dòng tệp lệnh in khi qua phép dò`);
  }
});

test('A1 (vòng 2): tệp lệnh G3 không gọi lệnh nào ngoài danh sách cho phép (mọi lệnh mạng, không chỉ rclone)', async () => {
  const mt = await dungMoiTruong();
  // PATH chỉ có đúng các lệnh tệp lệnh cần; lệnh nào khác (curl, aws, s3cmd, wget…) đều bị ghi lại
  const chiCo = join(mt.goc, 'chi-co'); await mkdir(chiCo);
  const heThong = (ten) => execFileSync('bash', ['-c',
    `for d in /usr/local/bin /usr/bin /bin; do [ -x "$d/${ten}" ] && { echo "$d/${ten}"; exit 0; }; done; exit 1`]).toString().trim();
  // đồ giả (mysqldump, rclone, có thể cả age) tự cần mkdir/cat/mv…: bọc lại, trả PATH đầy đủ cho riêng chúng
  for (const ten of ['mysqldump', 'rclone', ...(mt.coAge ? [] : ['age'])]) {
    await writeFile(join(chiCo, ten), `#!${heThong('bash')}\nPATH="${mt.bin}:${process.env.PATH}" exec "${join(mt.bin, ten)}" "$@"\n`);
    await chmod(join(chiCo, ten), 0o755);
  }
  for (const ten of ['date', 'mktemp', 'rm', 'gzip', ...(mt.coAge ? ['age'] : [])]) {
    execFileSync('ln', ['-s', heThong(ten), join(chiCo, ten)]);
  }
  const nk = join(mt.goc, 'lenh-la.log');
  const be = join(mt.goc, 'be.sh');
  await writeFile(be, `command_not_found_handle() { echo "$1" >> "${nk}"; return 127; }\n`);
  const bash = heThong('bash');
  const r = spawnSync(bash, [mt.tep], {
    encoding: 'utf8',
    env: { PATH: chiCo, HOME: mt.goc, TMPDIR: mt.tam, SAO_LUU_ENV: mt.env, KHO_GIA: mt.kho, BASH_ENV: be },
  });
  assert.equal(r.status, 0, r.stderr);
  const la = spawnSync('cat', [nk], { encoding: 'utf8' }).stdout ?? '';
  assert.equal(la.trim(), '', `tệp lệnh gọi lệnh ngoài danh sách: ${la}`);
  // không gọi theo đường dẫn tuyệt đối, không mở kết nối mạng bằng chính bash
  const ma = (await tepLenh()).split('\n').filter((d) => !d.trim().startsWith('#')).join('\n');
  assert.doesNotMatch(ma, /\/dev\/(tcp|udp)\//);
  assert.doesNotMatch(ma, /(^|[\s;|&(`$])\/(usr\/)?(local\/)?s?bin\//m);
  assert.doesNotMatch(ma, /\b(eval|exec|curl|wget|aws|s3cmd|mc|python3?|perl|nc)\b/);
});

test('A4 (vòng 2): chỉ tin AccessDenied; kho chưa bật phiên bản thì không qua (giữ hai lời hứa của G3)', async () => {
  const k = await dungKiemGia();
  for (const ma of ['SignatureDoesNotMatch', 'InvalidAccessKeyId', 'RequestTimeTooSkewed']) {
    const r = k.chayK({ CURL_GIA_MA_403: ma });
    assert.notEqual(r.status, 0, `403 ${ma} không phải AccessDenied, không được tính là đạt:\n${r.stdout}${r.stderr}`);
    assert.doesNotMatch(r.stdout, /QUA PHEP DO/);
  }
  const r = k.chayK({ CURL_GIA_KHONG_PB: '1' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /chua bat phien ban/);
  assert.doesNotMatch(r.stdout, /QUA PHEP DO/);
});

test('A4 (vòng 2): thân dò luật vòng đời không bao giờ là một luật dùng được (dò không được đổi kho thật)', async () => {
  const k = await tepKiemKhoaGhi();
  const m = k.match(/^RAC="([^"]*)"$/m);
  assert.ok(m, 'thân dò phải là một hằng RAC trong ngoặc kép');
  assert.doesNotMatch(m[1], /[<>]/, 'thân dò không được là XML — XML thì có kho nhận làm luật thật');
  assert.ok(m[1].length > 0);
  assert.match(k, /kiem "doi luat vong doi"\s+PUT "\?lifecycle" "\$RAC"/);
});

test('A4 (vòng 2): dòng QUA PHEP DO nêu đúng từng tên đã dò, không khái quát', async () => {
  const k = await dungKiemGia();
  const r = k.chayK();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const dong = r.stdout.split('\n').find((d) => d.startsWith('QUA PHEP DO: ')) ?? '';
  assert.match(dong, /hop-thu-kiem-quyen\.txt/);
  assert.match(dong, /hop-thu-\d{4}-\d\d-\d\d-9999\.sql\.gz\.age/);
  assert.doesNotMatch(dong, /\(tep thu, ten dang ban sao\)/);
  assert.match(r.stdout, /^CHUA KIEM: .*ten khac/m, 'phải nói rõ các tên khác chưa dò');
});

// G5: lệnh kiểm ghi đè chạy với rclone giả trả danh sách định sẵn — phân biệt bản HẾT HẠN theo luật vòng
// đời (chỉ còn phiên bản cũ, không còn bản hiện tại) với bản BỊ GHI ĐÈ (còn bản hiện tại + phiên bản cũ).
async function lenhG5() {
  const g5 = muc(await phanG(), 'G5');
  const khoi = (g5.match(/```bash\n[\s\S]*?```/g) ?? []).map((b) => b.slice(8, -3)).filter((b) => /--s3-versions/.test(b));
  assert.equal(khoi.length, 1, 'G5 phải có đúng một khối lệnh kiểm ghi đè');
  return khoi[0];
}

test('A4 (vòng 2): G5 chỉ báo bản bị GHI ĐÈ, không báo bản hết hạn theo luật vòng đời', async () => {
  const lenh = await lenhG5();
  const goc = await mkdtemp(join(tmpdir(), 'g5-'));
  const bin = join(goc, 'bin'); await mkdir(bin);
  // như rclone thật: --s3-versions liệt kê cả bản hiện tại lẫn phiên bản cũ; --include lọc theo tên hiện ra
  await writeFile(join(bin, 'rclone'), `#!/bin/bash
g=""; v=""; a=("$@")
for ((i=0; i<\${#a[@]}; i++)); do case "\${a[i]}" in --include) g="\${a[i+1]}" ;; --s3-versions) v=1 ;; esac; done
if [ -n "$v" ]; then
  ds="hop-thu-2026-11-20-0232.sql.gz-v2026-12-21-023500-000.age hop-thu-2026-12-22-0235.sql.gz-v2026-12-23-124755-000.age
      hop-thu-2026-12-22-0235.sql.gz.age hop-thu-2026-12-23-0233.sql.gz.age hop-thu-kiem-ghi-de.txt hop-thu-kiem-ghi-de-v2026-12-01-000000-000.txt
      hop-thu-2027-01-05-0231.sql.gz-v2027-01-06-010203-004.age hop-thu-2027-01-05-0231.sql.gz.age"
else
  ds="hop-thu-2026-12-22-0235.sql.gz.age hop-thu-2026-12-23-0233.sql.gz.age hop-thu-kiem-ghi-de.txt hop-thu-2027-01-05-0231.sql.gz.age"
fi
for t in $ds; do if [ -z "$g" ] || [[ $t == $g ]]; then echo "$t"; fi; done
`);
  await chmod(join(bin, 'rclone'), 0o755);
  const r = spawnSync('bash', ['-c', lenh], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split('\n').filter(Boolean), ['hop-thu-2026-12-22-0235.sql.gz.age', 'hop-thu-2027-01-05-0231.sql.gz.age'],
    'bản 2026-11-20 hết hạn (không còn bản hiện tại) không được báo; mọi bản bị ghi đè, ở bất kỳ ngày nào, phải được báo');
});

test('A4 (vòng 2): ô đối chiếu gồm cả chính sách/ACL của bucket; khoá đọc ghi rõ quyền; phiếu tách hai khoá', async () => {
  const doc = (t) => readFile(new URL(`../../docs/${t}`, import.meta.url), 'utf8');
  const g = await phanG();
  const soTay = await doc('SO-TAY-TRIEN-KHAI.md');
  const c14 = soTay.slice(soTay.indexOf('## Chặng 14'), soTay.indexOf('\n## ', soTay.indexOf('## Chặng 14') + 5));
  const phieu = await doc('PHIEU-BIEN-TRIEN-KHAI.md');
  for (const [ten, s] of [['G3', muc(g, 'G3')], ['PHIEU-BIEN', phieu], ['SO-TAY', c14], ['KICH-BAN', await doc('KICH-BAN-DONG-HANH-TRIEN-KHAI.md')]]) {
    const dong = s.split('\n').map((d, i, a) => d + ' ' + (a[i + 1] ?? '') + ' ' + (a[i + 2] ?? '')).filter((d) => /\[ \][^\n]*bảng quyền/.test(d));
    assert.ok(dong.some((d) => /ACL/.test(d) && /chính sách/.test(d)), `${ten}: ô đối chiếu phải gồm cả chính sách quyền/ACL của bucket`);
  }
  assert.match(muc(g, 'G2'), /[Kk]hoá đọc[^\n]*s3:GetObjectVersion[^\n]*s3:ListBucketVersions|[Kk]hoá đọc[\s\S]{0,300}s3:GetObjectVersion[\s\S]{0,100}s3:ListBucketVersions/);
  const p6 = phieu.slice(phieu.indexOf('## 6.'), phieu.indexOf('\n## ', phieu.indexOf('## 6.') + 4));
  assert.match(p6, /Access Key[^|\n]*khoá ghi/i); assert.match(p6, /Access Key[^|\n]*khoá đọc/i);
});
