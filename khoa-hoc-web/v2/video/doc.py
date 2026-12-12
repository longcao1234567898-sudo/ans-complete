#!/usr/bin/env python3
"""Giọng đọc lời thoại video, dùng khi không có Claude: bản tải về máy, hoặc Claude không cho đọc to.

  python3 v2/video/doc.py --giong <tệp .onnx của Piper> [số phần…] [--nghe <thư mục mô hình nhận dạng>]

Chạy sau `node v2/video/dung.js` (cần dist/video/phan-NN.json). Với mỗi phần:
  - đổi chữ khó đọc (tiếng Anh, viết tắt, ký hiệu) theo v2/video/doc-am.json; phụ đề trên trang giữ nguyên;
  - đọc từng câu bằng Piper, nối thành một tệp dist/video/phan-NN-doc.mp3, giữa hai câu có khoảng lặng;
  - ghi dist/video/phan-NN-doc.json = {giong, loi: [chữ gốc…], doan: [[giây bắt đầu, giây kết thúc]…]}.
Trang phát đúng đoạn của câu đang chạy; câu đọc chưa xong thì video chờ (cùng cách với đọc to của Claude).
`loi` giữ chữ gốc để xay.js nhận ra giọng đọc đã cũ khi lời thoại video đổi.

Vì sao một tệp cho cả phần thay vì một tệp mỗi câu: 10 tệp thay vì gần 200, dễ đăng và dễ chép.
Vì sao giọng dựng sẵn thay vì speechSynthesis của trình duyệt: máy không cài giọng tiếng Việt thì
speechSynthesis đọc bằng giọng tiếng Anh hoặc im lặng, mà người học không biết vì sao.

--nghe: cho mô hình nhận dạng tiếng Việt (sherpa-onnx, zipformer) nghe lại từng câu và so với chữ đã đưa
vào Piper; in những câu nghe ra lệch nhiều để sửa doc-am.json. Đây là cách kiểm khi không tự nghe được.

Cài: pip install piper-tts (và sherpa-onnx nếu dùng --nghe). Giọng vi_VN-vais1000-medium: dữ liệu VAIS-1000,
giấy phép CC BY 4.0, phải ghi nguồn ở nơi phát (trang phần và DOC-TRUOC.txt đã ghi).
"""
import argparse, difflib, glob, io, json, os, re, subprocess, sys, unicodedata, wave

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VD = os.path.join(GOC, 'dist', 'video')
LANG_DAU, LANG_GIUA, NOI_TRUOC, NOI_SAU = 0.25, 0.45, 0.05, 0.12   # giây


def bang_doi():
    d = json.load(open(os.path.join(os.path.dirname(__file__), 'doc-am.json'), encoding='utf-8'))['doi']
    # khớp cả từ: trước và sau không phải chữ/số (\w của Python gồm cả chữ Việt có dấu)
    return [(re.compile(r'(?<!\w)' + re.escape(a) + r'(?!\w)'), b) for a, b in d]


def doc_ra(chu, bang):
    s = unicodedata.normalize('NFC', chu).replace('“', '').replace('”', '')
    for m, b in bang:
        s = m.sub(b, s)
    # số viết thành chữ: để giọng máy tự đọc thì "6:" "7:" (số trước dấu hai chấm) nghe ra từ khác
    return re.sub(r'(?<!\w)\d{1,3}(?!\w)', lambda k: doc_so(int(k.group())), s)


def nap_giong(tep):
    try:
        from piper_tts import PiperVoice, SynthesisConfig
    except ImportError:
        from piper import PiperVoice, SynthesisConfig
    v = PiperVoice.load(tep, config_path=tep + '.json')
    return v, SynthesisConfig(length_scale=1.0)


def doc_cau(giong, cau_hinh, chu):
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        giong.synthesize_wav(chu, w, syn_config=cau_hinh)
    b.seek(0)
    with wave.open(b, 'rb') as r:
        return r.getframerate(), r.readframes(r.getnframes())


def lang(sr, giay):
    return b'\x00\x00' * int(sr * giay)


SO = 'không một hai ba bốn năm sáu bảy tám chín'.split()


def doc_so(n):
    """Số 0–999 ra chữ: cho giọng máy đọc, và để so với chữ nhận dạng được (bộ nhận dạng viết số bằng chữ)."""
    if n < 10:
        return SO[n]
    if n < 100:
        c, d = divmod(n, 10)
        dau = 'mười' if c == 1 else SO[c] + ' mươi'
        return dau + ('' if d == 0 else ' ' + ('mốt' if d == 1 and c > 1 else 'lăm' if d == 5 else SO[d]))
    t, r = divmod(n, 100)
    return SO[t] + ' trăm' + ('' if r == 0 else (' linh ' + SO[r] if r < 10 else ' ' + doc_so(r)))


def chuan(s):
    s = unicodedata.normalize('NFC', s.lower())
    s = re.sub(r'\d{1,3}', lambda m: ' ' + doc_so(int(m.group())) + ' ', s)
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\s]', ' ', s)).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('so', nargs='*', type=int)
    ap.add_argument('--giong', required=True)
    ap.add_argument('--nghe')
    a = ap.parse_args()
    if not os.path.isfile(a.giong) or not os.path.isfile(a.giong + '.json'):
        sys.exit('Không thấy tệp giọng ' + a.giong + ' (và .json đi kèm).')
    bang = bang_doi()
    giong, ch = nap_giong(a.giong)
    ten_giong = os.path.basename(a.giong).replace('.onnx', '')
    nghe = None
    if a.nghe:
        nghe = tao_tai(a.nghe)
    cac = a.so or sorted(int(re.search(r'phan-(\d+)\.json$', f).group(1)) for f in glob.glob(os.path.join(VD, 'phan-[0-9][0-9].json')))
    if not cac:
        sys.exit('Chưa có dist/video/phan-NN.json: chạy node v2/video/dung.js trước.')
    nghe_lai = []
    for so in cac:
        ten = 'phan-%02d' % so
        vd = json.load(open(os.path.join(VD, ten + '.json'), encoding='utf-8'))
        loi = vd['loi']
        sr, pcm, doan, tran = None, [], [], 0
        vi_tri = 0
        for i, c in enumerate(loi):
            noi = doc_ra(c['chu'], bang)
            r, am = doc_cau(giong, ch, noi)
            if sr is None:
                sr = r
                pcm.append(lang(sr, LANG_DAU)); vi_tri = len(pcm[0])
            bd = vi_tri / 2 / sr
            pcm.append(am); vi_tri += len(am)
            kt = vi_tri / 2 / sr
            pcm.append(lang(sr, LANG_GIUA)); vi_tri += len(lang(sr, LANG_GIUA))
            doan.append([round(max(0, bd - NOI_TRUOC), 3), round(kt + NOI_SAU, 3)])
            o = (loi[i + 1]['t'] if i + 1 < len(loi) else vd['dai']) - c['t']
            if kt - bd > o:
                tran += 1
            if nghe:
                ra = nghe(sr, lang(sr, 0.4) + am + lang(sr, 0.4))   # thiếu khoảng lặng thì bộ nhận dạng nuốt chữ cuối
                ty = difflib.SequenceMatcher(None, chuan(noi).split(), chuan(ra).split()).ratio()
                nghe_lai.append((ty, ten, i, noi, ra.lower()))
        mp3 = os.path.join(VD, ten + '-doc.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-',
                        '-c:a', 'libmp3lame', '-b:a', '40k', mp3], input=b''.join(pcm), check=True)
        json.dump({'giong': ten_giong, 'loi': [c['chu'] for c in loi], 'doan': doan},
                  open(os.path.join(VD, ten + '-doc.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        print('%s: %d câu · %.1f giây đọc · %d câu dài hơn chỗ của nó trong video (video sẽ chờ) · %d KB'
              % (ten, len(loi), vi_tri / 2 / sr, tran, os.path.getsize(mp3) // 1024))
    if nghe_lai:
        # Bộ nhận dạng tiếng Việt viết chữ viết tắt thành từ đoán mò, nên câu có phiên âm tiếng Anh luôn lệch ít nhiều;
        # đọc danh sách này để tìm chữ tiếng Việt bị nuốt, bị cắt cuối câu, hoặc phiên âm nghe ra một từ khác hẳn.
        nghe_lai.sort()
        print('nghe lại %d câu · khớp trung bình %.2f · 12 câu lệch nhất:' % (len(nghe_lai), sum(x[0] for x in nghe_lai) / len(nghe_lai)))
        for ty, ten, i, noi, ra in nghe_lai[:12]:
            print('  %s câu %d (%.2f)\n    đọc: %s\n    nghe: %s' % (ten, i, ty, noi, ra))


def tao_tai(thu_muc):
    """Trả hàm nghe(sr, pcm16) → chữ, dùng mô hình zipformer tiếng Việt của sherpa-onnx."""
    import numpy as np, sherpa_onnx
    t = lambda m: sorted(glob.glob(os.path.join(thu_muc, m)))[0]
    rec = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=t('encoder-*.onnx'), decoder=t('decoder-*.onnx'), joiner=t('joiner-*.onnx'),
        tokens=os.path.join(thu_muc, 'tokens.txt'), num_threads=4, decoding_method='greedy_search')

    def nghe(sr, pcm):
        x = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-',
                            '-ar', '16000', '-f', 's16le', '-'], input=pcm, capture_output=True).stdout
        s = rec.create_stream()
        s.accept_waveform(16000, np.frombuffer(x, dtype=np.int16).astype(np.float32) / 32768)
        rec.decode_stream(s)
        return s.result.text
    return nghe


if __name__ == '__main__':
    main()
