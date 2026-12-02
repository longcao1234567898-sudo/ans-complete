#!/usr/bin/env bash
# BẬT LẠI BẢN SAO KIỂM TẢI sau khi máy thử khởi động lại (CSDL, cấu hình trên đĩa giữ nguyên):
# /etc/hosts, MySQL (nhân 2), Nginx (nhân 0-1), máy giả dịch vụ ngoài (nhân 3), hai máy chủ (nhân 0-1).
# Chỉ dùng trên máy đã dựng bằng kiem-tai/dung-ban-sao.sh.
set -u
KT="$(cd "$(dirname "$0")" && pwd)"
KQ="${KET_QUA:-/var/tmp/hop-thu-kiem-tai}"; mkdir -p "$KQ/log"
[ -f /etc/hop-thu/.ban-sao-kiem-tai ] || { echo "❌ Máy này không phải bản sao kiểm tải (thiếu /etc/hop-thu/.ban-sao-kiem-tai). Dừng."; exit 1; }

if ! grep -q "Ban sao kiem tai" /etc/hosts; then
  cat >> /etc/hosts <<'H'
# --- Ban sao kiem tai (kiem-tai/) — xoa khoi nay khi bo may ---
127.0.0.1 chanh-hiep.test www.chanh-hiep.test api.chanh-hiep.test canbo-api.chanh-hiep.test
127.0.0.2 challenges.cloudflare.com api.speedsms.vn rest.esms.vn generativelanguage.googleapis.com api.open-meteo.com api.met.no translate.google.com translate.googleapis.com api.cloudinary.com res.cloudinary.com fcm.googleapis.com updates.push.services.mozilla.com web.push.apple.com
H
fi
pgrep -x mysqld >/dev/null || (service mysql start >/dev/null 2>&1 || true)
for i in $(seq 1 30); do mysqladmin ping >/dev/null 2>&1 && break; sleep 1; done
taskset -a -cp 2 "$(pidof mysqld)" >/dev/null 2>&1 || true
pgrep -f "may-gia.mjs" >/dev/null || (cd "$KT" && env -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy setsid taskset -c 3 node may-gia.mjs >> "$KQ/log/may-gia.log" 2>&1 &)
pgrep -f "chay-may-chu.sh cong-khai" >/dev/null || (setsid bash "$KT/chay-may-chu.sh" cong-khai >/dev/null 2>&1 &)
pgrep -f "chay-may-chu.sh can-bo" >/dev/null || (setsid bash "$KT/chay-may-chu.sh" can-bo >/dev/null 2>&1 &)
if [ -f /etc/nginx/snippets/hop-thu-header.conf ]; then pgrep -f "nginx: master" >/dev/null || nginx; fi
[ "${1:-}" = "--chi-tien-trinh" ] && { sleep 3; exit 0; }
for i in $(seq 1 30); do ss -ltn | grep -q "127.0.0.1:4000 " && ss -ltn | grep -q "127.0.0.1:4001 " && break; sleep 1; done
c() { curl -s --noproxy '*' --cacert /etc/hop-thu/ca-ban-sao.pem "$@"; }
echo "công khai: $(c https://api.chanh-hiep.test/api/health | head -c 90)"
echo "cán bộ:    $(c https://canbo-api.chanh-hiep.test/api/health | head -c 90)"
echo "giao diện: $(c -o /dev/null -w '%{http_code}' https://www.chanh-hiep.test/)"
echo "máy giả:   $(curl -s --noproxy '*' http://127.0.0.2:9999/thong-ke | head -c 60)"
