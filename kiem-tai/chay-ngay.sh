#!/usr/bin/env bash
# MỘT "NGÀY" GIẢ LẬP trên bản sao: qua nửa đêm (trần SMS/ngày của hệ thống về 0) -> chạy bộ sinh
# tải -> kiểm toàn vẹn CSDL. Chạy lại bao nhiêu lần cũng được, CSDL lớn dần như dùng thật.
#   bash kiem-tai/chay-ngay.sh <ten> [tham số cho sinh-tai.mjs...]
#   bash kiem-tai/chay-ngay.sh ngay-1 --dan-so 80000 --gio 0-24 --phut 48 --ty-le-tinh 0.1
set -u
KT="$(cd "$(dirname "$0")" && pwd)"
[ -f /etc/hop-thu/.ban-sao-kiem-tai ] || { echo "❌ Không phải bản sao kiểm tải. Dừng."; exit 1; }
ten="$1"; shift
# Nửa đêm của ngày giả lập: khoá trần ngày gắn với NGÀY THẬT nên chạy nhiều ngày giả lập trong một
# ngày thật phải tự đặt lại — chỉ khoá trần ngày, không đụng mọi bộ đếm khác
mysql hop_thu_an_ninh_so -e "DELETE FROM dem_gioi_han WHERE khoa LIKE 'tran-ngay:%'"
curl -s --noproxy '*' -X POST http://127.0.0.2:9999/cau-hinh -d '{"datLaiDem":true,"datLaiNgay":true}' > /dev/null
moc=$(date -u +%Y-%m-%dT%H:%M:%S)
echo "== $ten bắt đầu $moc"
taskset -c 3 node "$KT/sinh-tai.mjs" --ten "$ten" "$@"
echo "== máy giả: $(curl -s --noproxy '*' http://127.0.0.2:9999/thong-ke | head -c 600)"
echo "== toàn vẹn:"
node "$KT/kiem-sau-ngay.mjs" "$moc" "$ten"
