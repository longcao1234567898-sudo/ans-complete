#!/usr/bin/env bash
# ============================================================================
#  DỰNG BẢN SAO KIỂM TẢI — chạy MỘT LẦN trên một MÁY THỬ BỎ ĐI ĐƯỢC (Ubuntu 24.04, root)
# ============================================================================
#
#  ⛔ KHÔNG BAO GIỜ chạy trên máy Viettel thật. Kịch bản:
#     - trỏ tên miền Cloudflare, SpeedSMS, Google, Cloudinary về MÁY GIẢ (127.0.0.2) trong /etc/hosts
#       -> máy thật mà chạy là mất chống máy tự động, mất gửi mã SMS, mất trợ lý AI;
#     - tạo CSDL mới, ghi đè cấu hình Nginx.
#     Vì vậy kịch bản tự DỪNG nếu thấy dấu hiệu máy thật (đơn vị systemd hop-thu-*, hoặc
#     /etc/hop-thu đã có mà không phải do kịch bản này tạo), và bắt khai XAC_NHAN_MAY_THU=co.
#
#  Dựng giống hướng dẫn triển khai (docs/HUONG-DAN-TRIEN-KHAI.md) ở mọi chỗ ảnh hưởng tới tải:
#  MySQL 8 đủ schema + mọi tệp nâng cấp, tài khoản CSDL riêng của ứng dụng (ND-082), hai máy
#  chủ production dưới hai tài khoản hệ thống (B5, B8), Nginx đúng khối B9 + tệp deploy/nginx
#  (F5) có HTTPS, giao diện dựng bằng chính deploy/dung-giao-dien.sh (F4).
#  Khác máy thật (có chủ đích, ghi trong kiem-tai/README.md): dịch vụ ngoài là máy giả; HTTPS
#  dùng CA cục bộ; ghim CPU để giả máy Viettel 2 vCPU (nhân 0-1), MySQL riêng (nhân 2) như vDBS.
#
#  XAC_NHAN_MAY_THU=co bash kiem-tai/dung-ban-sao.sh
# ============================================================================
set -euo pipefail
GOC="$(cd "$(dirname "$0")/.." && pwd)"
KT="$GOC/kiem-tai"
DAU=/etc/hop-thu/.ban-sao-kiem-tai
dung() { echo "❌ $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || dung "Chạy bằng root."
[ "${XAC_NHAN_MAY_THU:-}" = "co" ] || dung "Đặt XAC_NHAN_MAY_THU=co để xác nhận đây là máy thử bỏ đi được (đọc đầu tệp)."
ls /etc/systemd/system/hop-thu-*.service >/dev/null 2>&1 && dung "Có đơn vị systemd hop-thu-* — đây có vẻ là MÁY THẬT. Dừng."
if [ -d /etc/hop-thu ] && [ ! -f "$DAU" ]; then dung "/etc/hop-thu đã có mà không phải bản sao kiểm tải — có vẻ là MÁY THẬT. Dừng."; fi
[ "$(nproc)" -ge 4 ] || echo "⚠️  Máy có $(nproc) nhân (<4): không ghim CPU tách được máy chủ / CSDL / bộ sinh tải — số đo kém tin cậy."

echo "▶ 1. Cài phần mềm"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq mysql-server nginx libnss3-tools openssl curl >/dev/null
command -v node >/dev/null || dung "Thiếu Node.js 22 (B5)."
[ -x /usr/bin/node ] || ln -sfn "$(command -v node)" /usr/bin/node

mkdir -p /etc/hop-thu && touch "$DAU"
echo "▶ 2. MySQL (gần một kho vDBS nhỏ)"
cat > /etc/mysql/mysql.conf.d/zz-kiem-tai.cnf <<'EOF'
[mysqld]
innodb_buffer_pool_size = 1G
max_connections = 200
EOF
service mysql restart >/dev/null 2>&1 || service mysql start
for i in $(seq 1 30); do mysqladmin ping >/dev/null 2>&1 && break; sleep 1; done
if mysql -N -e "SHOW DATABASES LIKE 'hop_thu_an_ninh_so'" | grep -q . && [ "${LAM_LAI_CSDL:-}" != "co" ]; then
  echo "   CSDL đã có — giữ nguyên (LAM_LAI_CSDL=co để dựng lại từ đầu)"
else
  mysql -e "DROP DATABASE IF EXISTS hop_thu_an_ninh_so; CREATE DATABASE hop_thu_an_ninh_so CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  mysql hop_thu_an_ninh_so < "$GOC/database/TRON_BO_DATABASE_V5.sql" > /dev/null
  for f in $(ls "$GOC"/database/nang_cap_v*.sql | sed -E 's/.*nang_cap_v([0-9]+)\.sql/\1/' | sort -n); do
    [ "$f" -ge 6 ] && mysql hop_thu_an_ninh_so < "$GOC/database/nang_cap_v$f.sql" > /dev/null
  done
  mysql hop_thu_an_ninh_so < "$GOC/database/thiet_lap_chanh_hiep.sql" > /dev/null
fi
[ "$(mysql -N hop_thu_an_ninh_so -e 'SELECT HEX(SUBSTRING(name,2,1)) FROM categories WHERE id = 1')" = "E1BB91" ] || dung "Chữ có dấu trong CSDL bị vỡ (README mục 3)."

echo "▶ 3. Khoá, tài khoản CSDL riêng, tệp cấu hình hai máy chủ (B7)"
if [ ! -f /etc/hop-thu/cong-khai.env ]; then
  MK_DB=$(openssl rand -hex 20)
  mysql -e "DROP USER IF EXISTS 'hop_thu_ung_dung'@'localhost'; CREATE USER 'hop_thu_ung_dung'@'localhost' IDENTIFIED BY '$MK_DB'; GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON hop_thu_an_ninh_so.* TO 'hop_thu_ung_dung'@'localhost';"
  CLOUD=$(grep -E '^VITE_CLOUDINARY_CLOUD_NAME=' "$GOC/.env.production" | cut -d= -f2- || true)
  VAPID=$(cd "$GOC/server" && node scripts/tao-khoa-vapid.js 2>/dev/null | grep -E '^VAPID_(PUBLIC|PRIVATE)_KEY=')
  chung="HOST=127.0.0.1
DB_HOST=localhost
DB_PORT=3306
DB_USER=hop_thu_ung_dung
DB_PASSWORD=$MK_DB
DB_NAME=hop_thu_an_ninh_so
JWT_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -hex 32)
HASH_PEPPER=$(openssl rand -hex 32)
CORS_ORIGIN=https://www.chanh-hiep.test
TURNSTILE_SECRET_KEY=ban-sao-kiem-tai-khong-phai-khoa-that
CLOUDINARY_CLOUD_NAME=${CLOUD:-ban-sao}
$VAPID
VAPID_SUBJECT=mailto:ban-sao@chanh-hiep.test
KENH_XAC_MINH_SDT=speedsms
SPEEDSMS_ACCESS_TOKEN=ban-sao-kiem-tai-khong-phai-token-that
XAC_MINH_SDT_BAT_BUOC=1
XAC_MINH_TRAN_NGAY=500"
  printf 'PORT=4000\n%s\nCLIENT_URL=https://www.chanh-hiep.test\nGEMINI_API_KEY=ban-sao-kiem-tai\nGEMINI_MODEL=gemini-2.5-flash\nGEMINI_CHAT_MODEL=gemini-2.5-flash\nBAT_XAC_THUC_EMAIL=false\n' "$chung" > /etc/hop-thu/cong-khai.env
  printf 'ADMIN_PORT=4001\n%s\nADMIN_CORS_ORIGIN=\nADMIN_ALLOWED_IPS=\nCLOUDINARY_API_KEY=ban-sao\nCLOUDINARY_API_SECRET=ban-sao-khong-phai-bi-mat-that\nTRICH_CHU_OCR=\n' "$chung" > /etc/hop-thu/can-bo.env
  chmod 600 /etc/hop-thu/*.env
fi
printf 'VITE_API_URL=https://api.chanh-hiep.test\nVITE_ADMIN_API_URL=https://canbo-api.chanh-hiep.test\n' > /etc/hop-thu/giao-dien.env

echo "▶ 4. Chứng chỉ (CA cục bộ) cho trang và cho máy giả"
cd /etc/hop-thu
if [ ! -f ca-ban-sao.pem ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 60 -subj "/CN=Ban sao kiem tai CA" -keyout ca-ban-sao.key -out ca-ban-sao.pem >/dev/null 2>&1
  cap() {
    openssl req -newkey rsa:2048 -nodes -subj "/CN=$1" -keyout "$1.key" -out "$1.csr" >/dev/null 2>&1
    printf 'subjectAltName=%s\nextendedKeyUsage=serverAuth\n' "$2" > "$1.ext"
    openssl x509 -req -in "$1.csr" -CA ca-ban-sao.pem -CAkey ca-ban-sao.key -CAcreateserial -days 60 -extfile "$1.ext" -out "$1.pem" >/dev/null 2>&1
    rm -f "$1.csr" "$1.ext"
  }
  cap tls-trang "DNS:chanh-hiep.test,DNS:*.chanh-hiep.test"
  cap tls-ngoai "DNS:challenges.cloudflare.com,DNS:api.speedsms.vn,DNS:rest.esms.vn,DNS:generativelanguage.googleapis.com,DNS:api.open-meteo.com,DNS:api.met.no,DNS:translate.google.com,DNS:translate.googleapis.com,DNS:api.cloudinary.com,DNS:res.cloudinary.com,DNS:fcm.googleapis.com,DNS:updates.push.services.mozilla.com,DNS:web.push.apple.com"
  chmod 600 ./*.key; chmod 644 ./*.pem
fi
cd "$GOC"
mkdir -p "$HOME/.pki/nssdb"
[ -f "$HOME/.pki/nssdb/cert9.db" ] || certutil -d "sql:$HOME/.pki/nssdb" -N --empty-password < /dev/null
certutil -d "sql:$HOME/.pki/nssdb" -L | grep -q ban-sao-kiem-tai \
  || certutil -d "sql:$HOME/.pki/nssdb" -A -t "C,," -n ban-sao-kiem-tai -i /etc/hop-thu/ca-ban-sao.pem < /dev/null

echo "▶ 5. Tài khoản hệ thống cho hai máy chủ (B5), mã nguồn ở /opt/hop-thu"
id hopthu-ck >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-ck
id hopthu-cb >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin hopthu-cb
[ -e /opt/hop-thu ] || ln -sfn "$GOC" /opt/hop-thu
(cd "$GOC/server" && [ -d node_modules ] || npm ci --no-audit --no-fund >/dev/null)

echo "▶ 6. Nginx: đúng khối B9 của tài liệu + deploy/nginx (F5), thêm HTTPS như certbot thêm"
python3 - "$GOC" <<'PY'
import re, sys
goc = sys.argv[1]
doc = open(f'{goc}/docs/HUONG-DAN-TRIEN-KHAI.md', encoding='utf-8').read()
b9 = doc[doc.index('### B9. Nginx và HTTPS'):doc.index('### B9b.')]
khoi = re.search(r"```nginx\n(.*?)```", b9, re.S).group(1)
gd = open(f'{goc}/deploy/nginx/hop-thu-giao-dien.conf', encoding='utf-8').read()
def tls(s):
    s = s.replace('ten-mien.vn', 'chanh-hiep.test')
    # 127.0.0.1 thay vì mọi địa chỉ: máy giả đã nghe 127.0.0.2:443
    s = s.replace('    listen 80;\n', '    listen 127.0.0.1:443 ssl;\n    ssl_certificate /etc/hop-thu/tls-trang.pem;\n'
                  '    ssl_certificate_key /etc/hop-thu/tls-trang.key;\n    ssl_protocols TLSv1.2 TLSv1.3;\n    ssl_session_cache shared:SSL:10m;\n')
    return s
open('/etc/nginx/sites-available/hop-thu', 'w').write(tls(khoi) + """
server {
    listen 127.0.0.1:80 default_server;
    server_name _;
    server_tokens off;
    return 301 https://$host$request_uri;
}
""")
open('/etc/nginx/sites-available/hop-thu-giao-dien', 'w').write(tls(gd))
PY
ln -sfn /etc/nginx/sites-available/hop-thu /etc/nginx/sites-enabled/hop-thu
ln -sfn /etc/nginx/sites-available/hop-thu-giao-dien /etc/nginx/sites-enabled/hop-thu-giao-dien
rm -f /etc/nginx/sites-enabled/default
# Máy Viettel 2 vCPU: worker_processes auto = 2; ghim vào nhân 0,1.
grep -q worker_cpu_affinity /etc/nginx/nginx.conf || sed -i 's/^worker_processes .*/worker_processes 2;\nworker_cpu_affinity 01 10;/' /etc/nginx/nginx.conf
# worker_connections đúng như B9 của HUONG-DAN-TRIEN-KHAI.md (ND-129) — giữ hai chỗ giống nhau
sed -i 's/^\(\s*\)worker_connections .*/\1worker_connections 4096;/' /etc/nginx/nginx.conf
grep -q '^worker_rlimit_nofile' /etc/nginx/nginx.conf || sed -i '/^worker_processes/a worker_rlimit_nofile 8192;' /etc/nginx/nginx.conf

echo "▶ 7. /etc/hosts, máy giả, hai máy chủ, Nginx"
bash "$KT/bat-lai.sh" --chi-tien-trinh

echo "▶ 8. Dựng giao diện bằng chính deploy/dung-giao-dien.sh (F4)"
SHIM=$(mktemp -d)
printf '#!/usr/bin/env bash\nif [ "$1" = reload ] && [ "$2" = nginx ]; then nginx -s reload 2>/dev/null || nginx; exit $?; fi\n' > "$SHIM/systemctl"
chmod +x "$SHIM/systemctl"
PATH="$SHIM:$PATH" bash "$GOC/deploy/dung-giao-dien.sh" | tail -2
rm -rf "$SHIM"

echo "▶ 9. Tài khoản cán bộ thử (mật khẩu ngẫu nhiên, chỉ root đọc)"
MK_CB_TEP=/etc/hop-thu/ban-sao-mat-khau-can-bo
[ -f "$MK_CB_TEP" ] || { printf 'Thu-%s#Kt9\n' "$(openssl rand -hex 8)" > "$MK_CB_TEP"; chmod 600 "$MK_CB_TEP"; }
MK_CB=$(cat "$MK_CB_TEP")
(
  cd "$GOC/server"; set -a; . /etc/hop-thu/can-bo.env; set +a; export NODE_ENV=production
  node scripts-them-can-bo.js qt.admin "$MK_CB" "Quản trị bản sao" admin >/dev/null
  node scripts-them-can-bo.js ld.truong "$MK_CB" "Lãnh đạo bản sao" manager >/dev/null
  node scripts-them-can-bo.js ld.pho "$MK_CB" "Phó bản sao" manager >/dev/null
  for i in $(seq 1 12); do node scripts-them-can-bo.js "cb.thu$i" "$MK_CB" "Cán bộ thử $i" handler $(( (i - 1) % 4 + 1 )) >/dev/null; done
)

echo "▶ 10. Danh sách tệp một lượt vào trang lần đầu (bộ sinh tải tải y như trình duyệt)"
KQ="${KET_QUA:-/var/tmp/hop-thu-kiem-tai}"; mkdir -p "$KQ"
node "$KT/trinh-duyet/do-tai-trang.cjs" || echo "⚠️  Không đo được (thiếu Playwright?) — bộ sinh tải chỉ tải index.html cho khách lần đầu"

echo "✅ Xong. Chạy một ngày: bash kiem-tai/chay-ngay.sh ngay-1 --dan-so 80000 --gio 0-24 --phut 48"
