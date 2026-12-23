const THAY = new URL('./dich-sao-luu-thay.js', import.meta.url).href;

export async function resolve(chiDinh, nguCanh, tiepTheo) {
  if (chiDinh === './dich-sao-luu.js' && nguCanh.parentURL?.endsWith('/scripts-sao-luu.js')) {
    return { url: THAY, shortCircuit: true };
  }
  return tiepTheo(chiDinh, nguCanh);
}
