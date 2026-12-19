const fs = require('fs');

// ===== 1) 图片转 base64 =====
const toB64 = f =>
  fs.existsSync(f) ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : '';

const out = `// 自动生成，请勿手改
self.MAIN_PNG_B64  = '${toB64('main.png')}';
self.MAIN1_PNG_B64 = '${toB64('main1.png')}';
self.JIB_PNG_B64   = '${toB64('jib.png')}';
self.JIB1_PNG_B64  = '${toB64('jib1.png')}';
`;

fs.writeFileSync('img-fallback.js', out, 'utf8');

// ===== 2) sw.js 版本号 +0.1 =====
const swPath = 'sw.js';
let sw = fs.readFileSync(swPath, 'utf8');
const before = sw;

sw = sw.replace(
  /const CACHE = 'diaobi-v(\d+)\.(\d+)(?:\.(\d+))?';/,
  (m, major, minor) => {
    // ★★★ 这里就是 +0.1 的位置 ★★★
    const nextMinor = Number(minor) + 1;
    return `const CACHE = 'diaobi-v${major}.${nextMinor}.0';`;
  }
);

if (sw === before) {
  console.warn('⚠️ 未匹配到 CACHE 版本号，请检查 sw.js 格式');
}

fs.writeFileSync(swPath, sw, 'utf8');

console.log('✅ img-fallback.js updated');
console.log('✅ sw.js cache version +0.1');