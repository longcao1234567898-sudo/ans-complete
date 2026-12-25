/* Thay cho dich-sao-luu.js trong test (xem dich-sao-luu-tam.js) */
export const THU_MUC_SAO_LUU = process.env.SAO_LUU_TAM;
export function kiemDichSaoLuu() {
  if (!THU_MUC_SAO_LUU) throw new Error('thiếu SAO_LUU_TAM');
}
