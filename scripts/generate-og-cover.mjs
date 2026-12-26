/**
 * 生成全站 OG 分享封面：public/og-cover.png（首页）+ public/og/<slug>.png（21 测专属，1200×630）。
 * 纯本地渲染（系统字体 + 本地无头 Chrome），无外链依赖。
 *
 * 运行：node scripts/generate-og-cover.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_CATALOG } from '../src/data/catalog.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outDir = join(root, 'public', 'og');
const homeOut = join(root, 'public', 'og-cover.png');
mkdirSync(outDir, { recursive: true });

const GLYPHS = {
  'boss-decoder': '译',
  'work-badge': '牌',
  'banwei-lab': '检',
  'survive-ep': '剧',
  'company-fit': '航',
  'office-animal': '兽',
  'overthink-ct': '脑',
  'hidden-talent': '星',
  'work-buddy': '搭',
  'boundary-shield': '界',
  'salary-ratio': '薪',
  'social-battery': '电',
  'comm-style': '通',
  'friday-escape': '逃',
  'side-hustle': '副',
  'chill-index': '松',
  'raise-battle': '谈',
  'monday-vibe': '启',
  'crazy-style': '疯',
  'decision-lens': '衡',
  'meeting-role': '会',
};


const OG_TITLE_HTML = {
  'company-fit': '大厂 / 小厂 /<br />自由职业适配度',
  'boundary-shield': '职场边界感<br />防御测试',
  'work-buddy': '你的天选职场搭子<br />寻人启事',
  'survive-ep': '你在公司<br />能活过第几集？',
  'salary-ratio': '你的工位赚钱<br />性价比小票',
  'crazy-style': '职场发疯文学<br />体质鉴定',
  'decision-lens': '职场决策：<br />直觉 vs 理性天平',
  'meeting-role': '会议室存活<br />角色图鉴',
};

const SPECIMEN_SHAPES = {
  badge: '<rect x="34" y="18" width="112" height="84" rx="10" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="62" cy="52" r="10" fill="currentColor"/><rect x="82" y="42" width="46" height="8" rx="4" fill="currentColor"/><rect x="82" y="58" width="32" height="8" rx="4" fill="currentColor"/><rect x="54" y="82" width="72" height="8" rx="4" fill="currentColor"/>',
  lab: '<rect x="28" y="22" width="124" height="80" rx="6" fill="none" stroke="currentColor" stroke-width="6"/><path d="M46 46h56M46 62h72M46 78h40" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="126" cy="46" r="8" fill="currentColor"/>',
  clap: '<path d="M24 22h132v22H24z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M28 50h124l12 52H16z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M48 60l58 36M78 60L40 86" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  pass: '<path d="M18 36h144v72H18z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M96 36v72M18 64h44M132 64h30" stroke="currentColor" stroke-width="6" stroke-dasharray="8 6"/><path d="M52 80l12 12 24-28" stroke="currentColor" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  guide: '<circle cx="90" cy="62" r="40" fill="none" stroke="currentColor" stroke-width="6"/><path d="M60 98c10-18 50-18 60 0M90 34v-8M90 98v8M62 62H46M134 62h-16" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="106" cy="52" r="5" fill="currentColor"/>',
  ct: '<rect x="22" y="22" width="136" height="86" rx="8" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="90" cy="65" r="26" fill="none" stroke="currentColor" stroke-width="6"/><path d="M90 39v52M64 65h52" stroke="currentColor" stroke-width="4" opacity=".65"/>',
  talent: '<path d="M90 20l12 34h36l-29 22 10 36-29-22-29 22 10-36-29-22h36z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>',
  flyer: '<rect x="22" y="22" width="136" height="90" rx="4" fill="none" stroke="currentColor" stroke-width="6"/><path d="M38 44h104M38 60h72M38 76h56" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M126 76h18v20h-18z" fill="currentColor"/>',
  shield: '<path d="M90 18l56 20v34c0 32-24 52-56 62-32-10-56-30-56-62V38z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M68 64l16 16 30-34" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  receipt: '<path d="M46 18h88v102l-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M62 42h56M62 58h56M62 74h34" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  battery: '<rect x="24" y="40" width="132" height="64" rx="12" fill="none" stroke="currentColor" stroke-width="6"/><rect x="158" y="56" width="12" height="32" rx="4" fill="currentColor"/><rect x="40" y="56" width="72" height="32" rx="5" fill="currentColor"/>',
  manual: '<rect x="24" y="18" width="132" height="96" rx="6" fill="none" stroke="currentColor" stroke-width="6"/><path d="M90 18v96M24 66h132" stroke="currentColor" stroke-width="5"/><circle cx="62" cy="45" r="7" fill="currentColor"/><circle cx="118" cy="84" r="7" fill="currentColor"/>',
  exitpass: '<rect x="20" y="22" width="140" height="84" rx="4" fill="none" stroke="currentColor" stroke-width="6"/><path d="M56 44h68v40H56z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M72 66h30M92 56l12 10-12 10" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  permit: '<rect x="24" y="20" width="132" height="94" rx="4" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="126" cy="90" r="20" fill="none" stroke="currentColor" stroke-width="5"/><path d="M44 48h64M44 64h46M44 80h36" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  chillpass: '<circle cx="90" cy="66" r="42" fill="none" stroke="currentColor" stroke-width="6"/><path d="M48 66h84M66 44c10 8 10 36 0 44M114 44c-10 8-10 36 0 44" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  battlecard: '<path d="M40 30h100v94H40z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M90 44v66M60 58h60M68 92h44" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="90" cy="40" r="6" fill="currentColor"/>',
  bios: '<rect x="22" y="24" width="136" height="86" rx="8" fill="none" stroke="currentColor" stroke-width="6"/><path d="M46 52l14 12-14 12M74 78h40" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="62" y="112" width="56" height="8" rx="4" fill="currentColor"/>',
  quote: '<path d="M52 28h78v104l-39-22-39 22z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M72 54h38M72 72h38M72 90h22" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  lens: '<circle cx="90" cy="68" r="44" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="90" cy="68" r="24" fill="none" stroke="currentColor" stroke-width="5"/><path d="M90 14v108M36 68h108" stroke="currentColor" stroke-width="4" opacity=".65"/>',
  seat: '<rect x="22" y="56" width="136" height="34" rx="6" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="48" cy="40" r="12" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="132" cy="40" r="12" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="90" cy="108" r="12" fill="none" stroke="currentColor" stroke-width="5"/>',
  chat: '<path d="M26 30h128v76H86l-28 24v-24H26z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M50 56h80M50 74h52" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
};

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
const profileDir = join(workDir, 'chrome-profile');

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function isDark(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.56;
}

function titleSize(titleHtml) {
  const longest = Math.max(...titleHtml.split('<br />').map((line) => [...line.replace(/<[^>]+>/g, '')].length));
  if (longest <= 7) return 86;
  if (longest <= 9) return 76;
  if (longest <= 11) return 66;
  if (longest <= 13) return 58;
  return 52;
}

const FONT_SERIF = "'Songti SC', 'STSong', 'Source Han Serif SC', 'Noto Serif CJK SC', Georgia, serif";
const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";

function renderHomeHtml() {
  const colors = SITE_CATALOG.map((item) => item.accent);
  const swatches = colors
    .map((color, index) => `<i style="background:${color};height:${index % 4 === 0 ? 34 : 24}px"></i>`)
    .join('');
  const tiles = [
    ['职场生存', '老板话术<br />听译器', '#2352FF'],
    ['情绪续航', '班味浓度<br />化验单', '#0F8B7D'],
    ['天赋搞钱', '大厂小厂<br />适配度', '#4F46E5'],
    ['社交搭子', '职场野生<br />动物图鉴', '#D97706'],
    ['情绪续航', '周一早晨<br />开机体检', '#1E3A8A'],
    ['天赋搞钱', '决策天平<br />直觉 vs 理性', '#0F172A'],
  ]
    .map(
      ([category, title, color]) =>
        `<div class="tile"><span>${category}</span><b>${title}</b><i style="background:${color}"></i></div>`,
    )
    .join('');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /><style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{position:relative;background:#F6F7F9;color:#12161F;font-family:${FONT_SANS};-webkit-font-smoothing:antialiased}
  .frame{position:absolute;inset:34px;border:1.5px solid #DDE2EA;border-radius:18px;background:#fff;overflow:hidden;box-shadow:0 24px 60px -36px rgba(18,22,31,.35)}
  .tray{position:absolute;top:0;right:0;bottom:0;width:398px;background:#ECEFF4;border-left:1.5px solid #DDE2EA}
  .tray-grid{position:absolute;inset:44px 42px;display:grid;grid-template-columns:repeat(2,1fr);grid-auto-rows:1fr;gap:14px}
  .tile{border:1px solid #D6DCE6;border-radius:10px;background:#fff;box-shadow:0 8px 16px -12px rgba(18,22,31,.45);padding:12px 12px 10px;display:flex;flex-direction:column;justify-content:space-between}
  .tile span{font-size:13px;font-weight:700;color:#5A6475;letter-spacing:.02em}
  .tile b{font-family:${FONT_SERIF};font-size:21px;font-weight:900;line-height:1.2;color:#12161F}
  .tile i{display:block;height:6px;border-radius:3px;width:46px}
  .left{position:absolute;top:0;left:0;bottom:0;width:802px;padding:56px 58px 48px;display:flex;flex-direction:column;justify-content:space-between}
  .brand{display:flex;align-items:center;gap:14px}
  .mark{width:44px;height:44px;border-radius:10px;background:#2352FF;display:grid;place-items:center;color:#fff;font-family:${FONT_SERIF};font-weight:900;font-size:25px}
  .brand-name{font-family:${FONT_SERIF};font-size:34px;font-weight:900;letter-spacing:.04em}
  .brand-en{margin-left:auto;font-size:13px;font-weight:700;letter-spacing:.2em;color:#5A6475}
  .hero h1{font-family:${FONT_SERIF};font-size:78px;font-weight:900;line-height:1.12;letter-spacing:-.01em}
  .hero p{margin-top:18px;font-size:24px;font-weight:600;line-height:1.5;color:#404A5C}
  .hero em{font-style:normal;color:#2352FF}
  .foot{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
  .swatches{display:flex;align-items:flex-end;gap:6px;height:36px}
  .swatches i{display:block;width:11px;border-radius:2.5px;opacity:.9}
  .url{text-align:right}.url b{display:block;font-size:22px;font-weight:800;letter-spacing:.015em}.url span{display:block;margin-top:3px;font-size:14px;font-weight:600;color:#5A6475}
</style></head><body><div class="frame">
  <div class="tray"><div class="tray-grid">${tiles}</div></div>
  <div class="left">
    <div class="brand"><span class="mark">工</span><span class="brand-name">工位研究所</span><span class="brand-en">OFFICE LAB</span></div>
    <div class="hero"><h1>工位生存，<br />先测为敬。</h1><p><em>21 场</em>不正经职场趣味测试 · 测完领一张想发朋友圈的结果卡</p></div>
    <div class="foot"><div class="swatches">${swatches}</div><div class="url"><b>wanqing.wang/office-lab</b><span>本测试为职场趣味测评，仅供娱乐与自我觉察</span></div></div>
  </div>
</div></body></html>`;
}

function renderTestHtml(entry, index) {
  const glyph = GLYPHS[entry.slug] ?? entry.title.slice(0, 1);
  const shape = SPECIMEN_SHAPES[entry.specimen] ?? SPECIMEN_SHAPES.chat;
  const darkPanel = isDark(entry.accent);
  const panelInk = darkPanel ? '#FFFFFF' : '#12161F';
  const titleHtml = OG_TITLE_HTML[entry.slug] || escapeHtml(entry.title);
  const size = titleSize(titleHtml);
  const cardNo = String(index + 1).padStart(2, '0');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /><style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{position:relative;background:#F7F6F1;color:#12161F;font-family:${FONT_SANS};-webkit-font-smoothing:antialiased}
  .frame{position:absolute;inset:0;overflow:hidden;background:#F7F6F1}
  .rule{position:absolute;left:56px;right:56px;top:76px;height:1.5px;background:rgba(18,22,31,.16)}
  .brand{position:absolute;left:58px;top:31px;display:flex;align-items:center;gap:13px}
  .mark{width:36px;height:36px;border-radius:9px;background:#12161F;color:#fff;display:grid;place-items:center;font-family:${FONT_SERIF};font-weight:900;font-size:21px}
  .brand b{font-family:${FONT_SERIF};font-size:25px;font-weight:900;letter-spacing:.04em}
  .brand span.en{font-size:12px;font-weight:800;letter-spacing:.2em;color:#687080}
  .brand em{margin-left:10px;font-style:normal;font-size:13px;font-weight:700;color:${entry.accentInk};letter-spacing:.08em}
  .left{position:absolute;left:58px;top:108px;width:660px;bottom:54px;display:flex;flex-direction:column}
  .kicker{font-size:15px;font-weight:800;letter-spacing:.14em;color:${entry.accentInk};margin-bottom:14px}
  h1{font-family:${FONT_SERIF};font-size:${size}px;font-weight:900;line-height:1.08;letter-spacing:-.02em;color:#12161F;max-height:222px}
  .hook{margin-top:20px;font-size:28px;font-weight:700;line-height:1.42;color:#303744;max-width:610px}
  .spacer{flex:1}
  .meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}
  .pill{display:inline-flex;align-items:center;min-height:34px;padding:0 13px;border:1.5px solid rgba(18,22,31,.2);border-radius:999px;font-size:14px;font-weight:700;color:#2A3140;background:rgba(255,255,255,.55)}
  .pill--accent{border-color:${entry.accent};color:${entry.accentInk};background:${entry.accentSoft}}
  .url{font-size:18px;font-weight:800;letter-spacing:.01em;color:#12161F}
  .url span{margin-left:12px;font-size:13px;font-weight:600;color:#687080;letter-spacing:0}
  .panel{position:absolute;top:0;right:0;width:452px;height:630px;background:${entry.accent};overflow:hidden}
  .panel::before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.2) 1.3px, transparent 1.3px);background-size:22px 22px;opacity:${darkPanel ? 0.55 : 0.35}}
  .panel::after{content:'';position:absolute;left:-74px;top:56px;width:220px;height:520px;border:2px solid ${panelInk};opacity:.22;border-radius:999px;transform:rotate(12deg)}
  .no{position:absolute;top:34px;left:38px;font-size:14px;font-weight:800;letter-spacing:.18em;color:${panelInk};opacity:.86}
  .shape{position:absolute;top:72px;right:40px;width:150px;height:130px;color:${panelInk};opacity:.9}
  .glyph{position:absolute;left:34px;top:118px;width:384px;height:330px;display:grid;place-items:center;font-family:${FONT_SERIF};font-size:300px;font-weight:900;line-height:1;color:${panelInk};letter-spacing:-.04em}
  .panel-foot{position:absolute;left:38px;right:38px;bottom:36px;padding-top:16px;border-top:2px solid ${panelInk};color:${panelInk};display:flex;justify-content:space-between;align-items:baseline;gap:12px}
  .panel-foot b{font-size:18px;font-weight:900;letter-spacing:.06em}
  .panel-foot span{font-size:13px;font-weight:700;opacity:.82;letter-spacing:.08em}
  .corner{position:absolute;right:0;bottom:0;width:146px;height:10px;background:${panelInk};opacity:.8}
</style></head><body><div class="frame">
  <div class="brand"><span class="mark">工</span><b>工位研究所</b><span class="en">OFFICE LAB</span><em>NO. ${cardNo}</em></div>
  <div class="rule"></div>
  <div class="left">
    <div class="kicker">${escapeHtml(entry.category)} · ${escapeHtml(entry.duration)} · ${escapeHtml(entry.mechanicLabel)}</div>
    <h1>${titleHtml}</h1>
    <p class="hook">${escapeHtml(entry.hook)}</p>
    <div class="spacer"></div>
    <div class="meta">
      <span class="pill pill--accent">${escapeHtml(entry.mechanicLabel)}</span>
      <span class="pill">测完领一张想晒的结果卡</span>
    </div>
    <div class="url">wanqing.wang/office-lab/<span>不正经职场测试</span></div>
  </div>
  <div class="panel">
    <span class="no">SPECIMEN · ${cardNo} / 21</span>
    <svg class="shape" viewBox="0 0 180 140" fill="none" aria-hidden="true">${shape}</svg>
    <div class="glyph">${glyph}</div>
    <div class="panel-foot"><b>${escapeHtml(entry.specimen.toUpperCase())}</b><span>测完别忘存图</span></div>
    <div class="corner"></div>
  </div>
</div></body></html>`;
}

function shoot(html, outFile, index) {
  const htmlFile = join(workDir, `cover-${index}.html`);
  writeFileSync(htmlFile, html, 'utf8');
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
      '--virtual-time-budget=900',
      `--screenshot=${outFile}`,
      `file://${htmlFile}`,
    ],
    { stdio: 'pipe' },
  );
}

const results = [];
try {
  shoot(renderHomeHtml(), homeOut, 0);
  results.push(homeOut);
  SITE_CATALOG.forEach((entry, index) => {
    const outFile = join(outDir, `${entry.slug}.png`);
    shoot(renderTestHtml(entry, index), outFile, index + 1);
    results.push(outFile);
  });
} finally {
  rmSync(workDir, { recursive: true, force: true });
}

let failed = false;
for (const file of results) {
  const kb = statSync(file).size / 1024;
  const flag = kb > 150 ? ' ❌ >150KB' : '';
  if (kb > 150) failed = true;
  console.log(`${file.replace(`${root}/`, '')}  ${kb.toFixed(1)}KB${flag}`);
}
if (failed) process.exitCode = 1;
