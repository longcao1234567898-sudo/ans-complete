#!/usr/bin/env node
'use strict';
/* Tải 4 thư viện trang học cần vào dist/thu-vien/ (không commit 5 MB thư viện vào kho).
   Chạy một lần sau khi clone, trước node v2/xay.js:  node v2/lay-thu-vien.js

   Vì sao có băm SHA-256 cố định: trang học nạp các tệp này bằng <script>, chạy với toàn quyền
   trong trang. Gói trên npm mà khác đi (bị thay, bị đăng lại) thì DỪNG, không lặng lẽ chép bản lạ
   vào (fail-safe). Muốn nâng phiên bản: đổi `goi`, chạy với DOI_BAM=1 để in băm mới, đọc kỹ rồi chép vào. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const RA = path.join(__dirname, '..', 'dist', 'thu-vien');
const DS = [
  { goi: 'react@18.3.1', tep: 'package/umd/react.development.js', ten: 'react.js',
    bam: '28348fef6cb0ed8b2ceeb22deaf824428fd13875d84c73d38f77dd216fc24e7f' },
  { goi: 'react-dom@18.3.1', tep: 'package/umd/react-dom.development.js', ten: 'react-dom.js',
    bam: 'f9044a5e9c39db8bb1a204dff924e526ec0a621e695bb69de1035811be8709e4' },
  { goi: '@babel/standalone@7.29.17', tep: 'package/babel.min.js', ten: 'babel.js',
    bam: 'b147e2e26cd3a6aab12c5eb05de7856c90220eba3f48c9c89452c4a3ce58c2a7' },
  { goi: 'sql.js@1.17.0', tep: 'package/dist/sql-wasm-inline.js', ten: 'sql.js',
    bam: 'b2e4d04078fbf750e1d8d4b5b1a6e8e704aa770b88ff2a9a424838ba4ae95259' },
];

const bam = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(RA, { recursive: true });
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'thu-vien-'));
let hong = 0;
try {
  for (const x of DS) {
    const dich = path.join(RA, x.ten);
    if (fs.existsSync(dich) && bam(dich) === x.bam) { console.log('✓ có sẵn', x.ten); continue; }
    const tgz = execFileSync('npm', ['pack', x.goi, '--silent', '--pack-destination', tam], { encoding: 'utf8' }).trim().split('\n').pop();
    const thu = path.join(tam, x.ten + '.d');
    fs.mkdirSync(thu);
    execFileSync('tar', ['xzf', path.join(tam, tgz), '-C', thu, x.tep]);
    const nguon = path.join(thu, x.tep);
    const thuc = bam(nguon);
    if (thuc !== x.bam) {
      hong++;
      console.log(`✖ ${x.goi} ${x.tep}: băm ${thuc} khác băm đã ghi. KHÔNG chép.`);
      if (process.env.DOI_BAM) console.log('  (DOI_BAM) băm mới:', thuc);
      continue;
    }
    fs.copyFileSync(nguon, dich);
    console.log('✓ đã tải', x.ten, `(${x.goi})`);
  }
} finally {
  fs.rmSync(tam, { recursive: true, force: true });
}
process.exit(hong ? 1 : 0);
