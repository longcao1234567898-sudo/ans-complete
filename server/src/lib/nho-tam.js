/**
 * NHỚ TẠM KẾT QUẢ TÍNH NẶNG — có hạn dùng và GỘP các yêu cầu đến cùng lúc
 * ============================================================================
 *
 * VÌ SAO CÓ (P145, ND-126, ND-128): các trang công khai như số liệu trang chủ
 * và bản đồ an ninh đếm trên cả bảng tin. Đo tải P141: bảng ~25.000 tin thì
 * mỗi lần đếm 400–500 ms, và khi bộ nhớ đệm cũ vừa hết hạn, MỌI yêu cầu đến
 * trong lúc đang đếm đều tự đếm lại — hàng chục câu nặng chồng lên nhau, MySQL
 * bận 100%, kéo chậm cả việc gửi tin tố giác.
 *
 * Ở đây: trong hạn dùng thì trả kết quả đã nhớ; hết hạn thì CHỈ MỘT lần tính
 * chạy, các yêu cầu đến trong lúc đó chờ chung kết quả của lần tính ấy.
 *
 * Đánh đổi đã chấp nhận: số liệu cũ tối đa `hanMs`. Chỉ dùng cho số liệu tổng
 * hợp công khai — KHÔNG dùng cho thứ gì phân quyền theo người xem.
 *
 * Lần tính lỗi thì KHÔNG nhớ lỗi: các yêu cầu đang chờ cùng nhận lỗi đó, yêu
 * cầu sau tính lại. Giá trị trả về dùng chung cho mọi người gọi — người gọi
 * không được sửa nó.
 */

/**
 * @param {{ hanMs: number, toiDa?: number, bayGio?: () => number }} tuyChon
 *   hanMs  — kết quả dùng được bao lâu
 *   toiDa  — số khoá giữ cùng lúc (khoá cũ nhất bị bỏ trước), chặn phình bộ nhớ
 *   bayGio — đồng hồ, chỉ đổi trong test
 * @returns {{ lay: (khoa: string, tinh: () => Promise<any>) => Promise<any>, xoa: () => void }}
 */
export function taoNhoTam({ hanMs, toiDa = 100, bayGio = Date.now }) {
  if (!(hanMs > 0)) throw new Error('taoNhoTam: hanMs phải là số dương');
  const daNho = new Map();     // khoá -> { luc, giaTri }
  const dangTinh = new Map();  // khoá -> Promise của lần tính đang chạy

  async function lay(khoa, tinh) {
    const co = daNho.get(khoa);
    if (co && bayGio() - co.luc < hanMs) return co.giaTri;

    const dang = dangTinh.get(khoa);
    if (dang) return dang;

    const lan = (async () => {
      try {
        const giaTri = await tinh();
        daNho.delete(khoa);                 // đưa xuống cuối thứ tự chèn
        daNho.set(khoa, { luc: bayGio(), giaTri });
        while (daNho.size > toiDa) daNho.delete(daNho.keys().next().value);
        return giaTri;
      } finally {
        dangTinh.delete(khoa);
      }
    })();
    dangTinh.set(khoa, lan);
    return lan;
  }

  return {
    lay,
    xoa() { daNho.clear(); },
  };
}
