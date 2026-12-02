#!/usr/bin/env bash
# Giả đơn vị systemd B8 cho bản sao (máy thử không có systemd): tài khoản hệ thống riêng,
# EnvironmentFile, NODE_ENV=production, môi trường sạch (env -i), Restart=always sau 5 giây.
# Thêm cho bản sao: ghim CPU 0,1 (giả máy Viettel 2 vCPU), tin CA cục bộ của máy giả.
#   bash kiem-tai/chay-may-chu.sh cong-khai | can-bo
ten="${1:-}"
case "$ten" in
  cong-khai) user=hopthu-ck; tep=src/may-chu-cong-khai.js ;;
  can-bo)    user=hopthu-cb; tep=src/may-chu-can-bo.js ;;
  *) echo "Dùng: $0 cong-khai|can-bo"; exit 1 ;;
esac
KQ="${KET_QUA:-/var/tmp/hop-thu-kiem-tai}"; mkdir -p "$KQ/log"
LOG="$KQ/log/$ten.log"
while true; do
  echo "=== khoi dong $(date -Is) ===" >> "$LOG"
  (
    cd /opt/hop-thu/server || exit 1
    bien=()
    while IFS= read -r dong; do
      [[ "$dong" =~ ^[A-Z_][A-Z0-9_]*= ]] && bien+=("$dong")
    done < "/etc/hop-thu/$ten.env"
    exec env -i PATH=/usr/bin:/bin "${bien[@]}" NODE_ENV=production NODE_EXTRA_CA_CERTS=/etc/hop-thu/ca-ban-sao.pem \
      taskset -c 0,1 setpriv --reuid="$user" --regid="$user" --init-groups /usr/bin/node "$tep"
  ) >> "$LOG" 2>&1
  echo "=== thoat ma $? luc $(date -Is) — chay lai sau 5 s ===" >> "$LOG"
  sleep 5
done
