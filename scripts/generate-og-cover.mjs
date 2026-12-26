/**
 * 生成本站默认 Open Graph 分享封面：public/og-cover.png（1200×630）
 * 画廊白 + 品牌字标风格，纯本地渲染（系统字体 + 本地无头浏览器），无外链依赖。
 *
 * 运行：node scripts/generate-og-cover.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outFile = join(root, 'public', 'og-cover.png');

const TEST_COLORS = [
  '#2352FF', '#0F8B7D', '#DF4F26', '#4F46E5', '#D97706', '#0E7490', '#B45309',
  '#E11D48', '#6D28D9', '#0F766E', '#0284C7', '#0369A1', '#15803D', '#B45309',
  '#4D7C6F', '#9A3412', '#1E3A8A', '#BE123C', '#0F172A', '#4338CA', '#2352FF',
];

const swatches = TEST_COLORS.map(
  (color, index) => `<i style="background:${color};height:${index % 4 === 0 ? 34 : 24}px"></i>`,
).join('');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    position: relative;
    background: #F6F7F9;
    color: #12161F;
    font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    position: absolute; inset: 34px;
    border: 1.5px solid #DDE2EA;
    border-radius: 18px;
    background: #FFFFFF;
    overflow: hidden;
    box-shadow: 0 24px 60px -36px rgba(18, 22, 31, 0.35);
  }
  .tray {
    position: absolute; top: 0; right: 0; bottom: 0;
    width: 398px;
    background: #ECEFF4;
    border-left: 1.5px solid #DDE2EA;
  }
  .tray-grid {
    position: absolute; inset: 44px 42px;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 1fr;
    gap: 14px;
  }
  .tile {
    border: 1px solid #D6DCE6;
    border-radius: 10px;
    background: #FFFFFF;
    box-shadow: 0 8px 16px -12px rgba(18, 22, 31, 0.45);
    padding: 12px 12px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .tile span { font-size: 13px; font-weight: 700; color: #5A6475; letter-spacing: 0.02em; }
  .tile b { font-family: 'Songti SC', 'STSong', 'Source Han Serif SC', Georgia, serif; font-size: 21px; font-weight: 900; line-height: 1.2; color: #12161F; }
  .tile i { display: block; height: 6px; border-radius: 3px; width: 46px; }
  .left {
    position: absolute; top: 0; left: 0; bottom: 0;
    width: 802px;
    padding: 56px 58px 48px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 14px; }
  .mark {
    width: 44px; height: 44px; border-radius: 10px; background: #2352FF;
    display: grid; place-items: center; color: #fff;
    font-family: 'Songti SC', 'STSong', Georgia, serif; font-weight: 900; font-size: 25px;
  }
  .brand-name { font-family: 'Songti SC', 'STSong', 'Source Han Serif SC', Georgia, serif; font-size: 34px; font-weight: 900; letter-spacing: 0.04em; }
  .brand-en { margin-left: auto; font-size: 13px; font-weight: 700; letter-spacing: 0.2em; color: #5A6475; }
  .hero h1 {
    font-family: 'Songti SC', 'STSong', 'Source Han Serif SC', Georgia, serif;
    font-size: 78px; font-weight: 900; line-height: 1.12; letter-spacing: -0.01em;
  }
  .hero p { margin-top: 18px; font-size: 24px; font-weight: 600; line-height: 1.5; color: #404A5C; }
  .hero em { font-style: normal; color: #2352FF; }
  .foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
  .swatches { display: flex; align-items: flex-end; gap: 6px; height: 36px; }
  .swatches i { display: block; width: 11px; border-radius: 2.5px; opacity: 0.9; }
  .url { text-align: right; }
  .url b { display: block; font-size: 22px; font-weight: 800; letter-spacing: 0.015em; color: #12161F; }
  .url span { display: block; margin-top: 3px; font-size: 14px; font-weight: 600; color: #5A6475; }
</style>
</head>
<body>
  <div class="frame">
    <div class="tray">
      <div class="tray-grid">
        <div class="tile"><span>职场生存</span><b>老板话术<br />听译器</b><i style="background:#2352FF"></i></div>
        <div class="tile"><span>情绪续航</span><b>班味浓度<br />化验单</b><i style="background:#0F8B7D"></i></div>
        <div class="tile"><span>天赋搞钱</span><b>大厂小厂<br />适配度</b><i style="background:#4F46E5"></i></div>
        <div class="tile"><span>社交搭子</span><b>职场野生<br />动物图鉴</b><i style="background:#D97706"></i></div>
        <div class="tile"><span>情绪续航</span><b>周一早晨<br />开机体检</b><i style="background:#1E3A8A"></i></div>
        <div class="tile"><span>天赋搞钱</span><b>决策天平<br />直觉 vs 理性</b><i style="background:#0F172A"></i></div>
      </div>
    </div>
    <div class="left">
      <div class="brand">
        <span class="mark">工</span>
        <span class="brand-name">工位研究所</span>
        <span class="brand-en">OFFICE LAB</span>
      </div>
      <div class="hero">
        <h1>工位生存，<br />先测为敬。</h1>
        <p><em>21 场</em>不正经职场趣味测试 · 测完领一张想发朋友圈的结果卡</p>
      </div>
      <div class="foot">
        <div class="swatches">${swatches}</div>
        <div class="url">
          <b>wanqing.wang/office-lab</b>
          <span>本测试为职场趣味测评，仅供娱乐与自我觉察</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
].filter(Boolean);
const chrome = candidates.find((candidate) => existsSync(candidate));
if (!chrome) {
  console.error('未找到本地 Chrome / Chromium，可用 CHROME_PATH 指定可执行文件');
  process.exit(1);
}

const workDir = mkdtempSync(join(tmpdir(), 'office-lab-og-'));
const htmlFile = join(workDir, 'og-cover.html');
const profileDir = join(workDir, 'chrome-profile');
writeFileSync(htmlFile, html, 'utf8');
try {
  execFileSync(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profileDir}`,
      '--force-device-scale-factor=1',
      '--window-size=1200,630',
      '--virtual-time-budget=1200',
      `--screenshot=${outFile}`,
      `file://${htmlFile}`,
    ],
    { stdio: 'pipe' },
  );
  console.log(`已生成 OG 封面：${outFile}`);
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
