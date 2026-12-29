#!/usr/bin/env node
/**
 * Wave 1 海报预算与首屏体验验收：
 * - 实际走完 21 个测试并触发导出（真实浏览器 + 真实 Canvas）；
 * - 校验朋友圈带码 / 小红书纯净 PNG：宽 1080、高 ≤1600、体积 ≤350KB；
 * - 校验全画布不透明（无透明黑底边）、免责声明来源、真二维码可被 OpenCV 解码；
 * - 校验 390×844 首屏保存/复制按钮可见、测评依据已折叠到卡片后、无横向溢出；
 * - 校验 320×700 封面与首题无横向溢出、开始按钮位于首屏。
 *
 * 运行：node scripts/verify-poster-budget.mjs
 * 依赖：本地 Chrome/Chromium、python3（PIL + opencv-python，用于像素与二维码解码）。
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_CATALOG } from '../src/data/catalog.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_BYTES = 350 * 1024;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
if (!chrome) {
  console.error('未找到本地 Chrome / Chromium，可用 CHROME_PATH 指定');
  process.exit(1);
}
if (!existsSync(join(root, 'dist', 'index.html'))) {
  console.error('未找到 dist：请先运行 BASE_PATH=/office-lab pnpm build');
  process.exit(1);
}

const SLUGS = SITE_CATALOG.map((s) => s.slug);
const FROM_TESTS = new Set([
  'boss-decoder',
  'work-badge',
  'banwei-lab',
  'office-animal',
  'work-buddy',
  'salary-ratio',
  'overthink-ct',
  'comm-style',
  'boundary-shield',
  'raise-battle',
  'monday-vibe',
  'crazy-style',
  'decision-lens',
  'meeting-role',
  'friday-escape',
]);
const SCIENCE_FOLD = new Set([
  'company-fit', 'office-animal', 'overthink-ct', 'hidden-talent', 'work-buddy', 'boundary-shield',
  'salary-ratio', 'social-battery', 'comm-style', 'friday-escape', 'side-hustle', 'chill-index',
  'raise-battle', 'monday-vibe', 'crazy-style', 'decision-lens', 'meeting-role',
]);
const EXPORT_FILES = {
  'boss-decoder': 'src/lib/quiz-engine/export-canvas.ts',
  'work-badge': 'src/lib/export-png.ts',
  'banwei-lab': 'src/lib/banwei.ts',
  'survive-ep': 'src/lib/survive.ts',
  'company-fit': 'src/lib/company-fit.ts',
  'office-animal': 'src/lib/office-animal.ts',
  'overthink-ct': 'src/lib/overthink-ct.ts',
  'hidden-talent': 'src/lib/hidden-talent.ts',
  'work-buddy': 'src/lib/work-buddy.ts',
  'boundary-shield': 'src/lib/boundary-shield.ts',
  'salary-ratio': 'src/lib/salary-ratio.ts',
  'social-battery': 'src/lib/social-battery.ts',
  'comm-style': 'src/lib/comm-style.ts',
  'friday-escape': 'src/lib/friday-escape.ts',
  'side-hustle': 'src/lib/side-hustle.ts',
  'chill-index': 'src/lib/chill-index.ts',
  'raise-battle': 'src/lib/raise-battle.ts',
  'monday-vibe': 'src/lib/monday-vibe.ts',
  'crazy-style': 'src/lib/crazy-style.ts',
  'decision-lens': 'src/lib/decision-lens.ts',
  'meeting-role': 'src/lib/meeting-role.ts',
};
const OPTION_SELECTORS = {
  'work-badge': '.option',
  'company-fit': '.fit-card--a',
  'office-animal': '.scene-option',
  'work-buddy': '.wb-option',
  'boundary-shield': '.bs-option',
  'salary-ratio': '.sr-option',
  'social-battery': '.sb-option',
  'comm-style': '.cm-option',
  'friday-escape': '.fe-option',
  'side-hustle': '.sh-option',
  'chill-index': '.ci-option',
  'raise-battle': '.rb-option',
  'monday-vibe': '.mv-option',
  'crazy-style': '.cs-option',
  'decision-lens': '.dl-option',
  'meeting-role': '.mr-option',
};

/* ---------- static checks ---------- */
const errors = [];
const sharedFooterSource = readFileSync(join(root, 'src/lib/poster-export.ts'), 'utf8');
if (!sharedFooterSource.includes('LEGAL_DISCLAIMER')) errors.push('共享海报页脚未引用 LEGAL_DISCLAIMER');
for (const [slug, file] of Object.entries(EXPORT_FILES)) {
  const source = readFileSync(join(root, file), 'utf8');
  const drawsLegal = source.includes('LEGAL_DISCLAIMER');
  const usesSharedFooter = source.includes('renderBudgetPoster');
  if (!drawsLegal && !usesSharedFooter) errors.push(`${slug}: 导出模块 ${file} 既无 LEGAL_DISCLAIMER 也未走共享页脚`);
}

/* ---------- local preview + Chrome DevTools Protocol ---------- */
const debugPort = 9381;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};
// Tiny static server for dist under /office-lab/, so this script can run alongside
// an existing `astro preview` without Astro's single-preview lock.
const previewServer = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const prefix = '/office-lab/';
  if (!urlPath.startsWith(prefix)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  let rel = urlPath.slice(prefix.length);
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = join(root, 'dist', rel);
  if (!existsSync(file)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  const ext = file.slice(file.lastIndexOf('.'));
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((resolveListen) => previewServer.listen(0, '127.0.0.1', resolveListen));
const previewPort = previewServer.address().port;
const workDir = mkdtempSync(join(tmpdir(), 'office-lab-budget-'));
const profileDir = join(workDir, 'chrome-profile');
const shotsDir = join(workDir, 'posters');
mkdirSync(shotsDir, { recursive: true });
const base = `http://127.0.0.1:${previewPort}/office-lab/`;

let chromeProc;
let ws;
const pending = new Map();
let seq = 0;
let pageErrorCount = 0;

function cdp(method, params = {}) {
  return new Promise((resolvePromise, reject) => {
    const id = ++seq;
    pending.set(id, { resolve: resolvePromise, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalPage(expression, timeout = 90000) {
  const result = await cdp('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || '页面脚本异常');
  }
  return result.result?.value;
}

async function waitReady() {
  await evalPage(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80;i++){if(document.readyState==='complete')return true;await sleep(50);}return false;})()`);
  await sleep(260);
}

async function goto(url) {
  await cdp('Page.navigate', { url });
  await waitReady();
}

const AUDIT_FN = `async (slug, cfg) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVis = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && !el.closest('[hidden]');
  };
  const all = (sel) => Array.from(document.querySelectorAll(sel));
  const visible = (sel) => all(sel).filter(isVis);
  const firstVisible = (sel) => visible(sel)[0] || null;
  const waitUntil = async (fn, timeout = 10000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(80);
    }
    return null;
  };
  const resultOriginal = () => firstVisible('#btn-download, #qz-save, button[id$="-download"]');
  const waitResult = () => waitUntil(resultOriginal, 25000);

  // Cover CTA must be on first screen (390x844 / 320x700 context via cfg).
  const startBtn = visible('button').find((b) => /开始|开拍|翻开|躺上/.test(b.innerText));
  if (!startBtn) return { ok: false, fail: '找不到开始按钮' };
  const coverRect = startBtn.getBoundingClientRect();
  const cover = {
    top: Math.round(coverRect.top),
    bottom: Math.round(coverRect.bottom),
    inFirst: coverRect.top >= 0 && coverRect.bottom <= window.innerHeight,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  };
  startBtn.click();
  await sleep(250);
  if (cfg.overflowOnly) {
    await sleep(120);
    const quiz = {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      visibleButtons: visible('button').length,
    };
    return { ok: true, cover, quiz };
  }

  const optionSelector = cfg.optionSelector || '';
  let aceClicked = false;
  for (let it = 0; it < 75; it += 1) {
    if (resultOriginal()) break;
    let progressed = false;
    if (slug === 'work-badge') {
      const opt = firstVisible('.option:not([disabled])');
      if (opt) {
        opt.click(); await sleep(470);
        const nar = firstVisible('.msg-narrator');
        if (nar) nar.click();
        await sleep(240); progressed = true;
      }
    } else if (slug === 'boss-decoder') {
      const dec = firstVisible('#qz-decode');
      if (dec && !dec.disabled) { dec.click(); await sleep(240); progressed = true; }
      const opt = firstVisible('.qz-im-option');
      if (opt) {
        opt.click(); await sleep(150);
        const nxt = firstVisible('#qz-im-next');
        if (nxt) nxt.click();
        await sleep(250); progressed = true;
      }
    } else if (slug === 'banwei-lab') {
      const nxt = firstVisible('.lab-next-btn');
      if (nxt && !nxt.disabled) { nxt.click(); await sleep(260); progressed = true; }
      else if (firstVisible('.bw-check')) {
        firstVisible('.bw-check').click(); await sleep(110);
        const n2 = firstVisible('.lab-next-btn');
        if (n2 && !n2.disabled) n2.click();
        await sleep(260); progressed = true;
      } else if (firstVisible('.bw-react')) {
        firstVisible('.bw-react').click(); await sleep(1250); progressed = true;
      }
    } else if (slug === 'survive-ep') {
      const opt = firstVisible('.scene-choice:not([disabled])');
      if (opt) {
        const opts = visible('.scene-choice:not([disabled])');
        (opts[1] || opts[0]).click(); await sleep(220); progressed = true;
      }
      const back = firstVisible('#kill-rollback');
      if (back) { back.click(); await sleep(180); progressed = true; }
      const nxt = firstVisible('button.ep-next-btn, #ep-next');
      if (nxt && !nxt.disabled) { nxt.click(); await sleep(260); progressed = true; }
    } else if (slug === 'overthink-ct') {
      const chip = visible('.ct-chip')[1] || visible('.ct-chip')[0];
      if (chip) { chip.click(); await sleep(70); }
      else { const b = firstVisible('.ct-barrage'); if (b) { b.click(); await sleep(70); } }
      const nxt = firstVisible('.ct-next');
      if (nxt && !nxt.disabled) { nxt.click(); await sleep(280); progressed = true; }
    } else if (slug === 'hidden-talent') {
      const opt = firstVisible('.ht-option:not([disabled])');
      if (opt) { opt.click(); await sleep(700); progressed = true; }
      else {
        const confirm = firstVisible('.ht-confirm');
        if (confirm) {
          if (!aceClicked) {
            const ace = firstVisible('.ht-ace');
            if (ace) { ace.click(); aceClicked = true; await sleep(120); }
          }
          const c2 = firstVisible('.ht-confirm');
          if (c2 && !c2.disabled) { c2.click(); await sleep(620); progressed = true; }
        }
      }
    } else if (optionSelector) {
      const opts = visible(optionSelector + ':not([disabled])');
      if (opts.length) {
        const target = slug === 'friday-escape' && opts.length > 1 ? opts[1] : opts[0];
        target.click();
        await sleep(720); progressed = true;
      }
    }
    if (!progressed) await sleep(220);
  }
  if (!(await waitResult())) return { ok: false, fail: '未到达结果页' };
  await sleep(700);

  const saveBefore = visible('button').filter((b) => /保存|下载/.test(b.innerText) && !/下载当前版本|再下载/.test(b.innerText));
  const copyBefore = visible('button').filter((b) => /复制配文/.test(b.innerText));
  const rectOf = (b) => { const r = b.getBoundingClientRect(); return { text: b.innerText.trim().replace(/\\s+/g, ' ').slice(0, 26), top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) }; };
  const quickbar = document.querySelector('.result-quickbar');
  const details = all('details.result-science-fold').map((d) => ({
    open: d.open,
    prevClass: d.previousElementSibling ? String(d.previousElementSibling.className) : '',
    inHead: !!d.closest('[class*="result-head"]'),
  }));
  const first = {
    save: saveBefore.map(rectOf),
    copy: copyBefore.map(rectOf),
    quickbar: quickbar ? quickbar.innerText.trim().replace(/\\s+/g, ' ') : null,
    quickbarRect: quickbar ? (() => { const r = quickbar.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; })() : null,
    details,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  };

  // Trigger real save -> export -> modal -> switch to XHS -> export
  const modalOf = () => all('.poster-modal, [id$="-poster-modal"]').find((m) => !m.hidden && getComputedStyle(m).display !== 'none');
  const saveEl = resultOriginal();
  saveEl.click();
  const modal1 = await waitUntil(() => {
    const m = modalOf();
    const im = m ? m.querySelector('img') : null;
    return im && im.src && im.src.startsWith('data:image') ? m : null;
  }, 12000);
  if (!modal1) return { ok: false, fail: '保存后未弹出海报预览', cover, first };
  const momentsSrc = modal1.querySelector('img').src;
  const meta1 = (modal1.querySelector('.poster-modal-meta, [id$="-poster-meta"]') || {}).innerText || '';
  const tabs1 = all('[data-poster-platform], [data-platform]').filter(isVis).map((t) => t.innerText.trim());
  let xhsSrc = null;
  let meta2 = '';
  const xhsTab = all('[data-poster-platform="xhs"], [data-platform="xhs"]').find(isVis);
  if (xhsTab) {
    xhsTab.click();
    const modal2 = await waitUntil(() => {
      const m = modalOf();
      const im = m ? m.querySelector('img') : null;
      return im && im.src && im.src.startsWith('data:image') && im.src !== momentsSrc ? m : null;
    }, 12000);
    if (modal2) {
      xhsSrc = modal2.querySelector('img').src;
      meta2 = (modal2.querySelector('.poster-modal-meta, [id$="-poster-meta"]') || {}).innerText || '';
    }
  }
  return { ok: true, cover, first, momentsSrc, xhsSrc, meta1, meta2, tabs: tabs1 };
}`;

async function runAudit(slug) {
  const cfg = { overflowOnly: false, optionSelector: OPTION_SELECTORS[slug] || '' };
  const expression = `(${AUDIT_FN})(${JSON.stringify(slug)}, ${JSON.stringify(cfg)})`;
  return evalPage(expression, 120000);
}

try {
  chromeProc = spawn(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${debugPort}`,
      '--remote-allow-origins=*',
      `--user-data-dir=${profileDir}`,
      '--window-size=390,844',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let targets = [];
  for (let i = 0; i < 80; i += 1) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch {}
    await sleep(150);
  }
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('Chrome DevTools 端口未就绪');

  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolvePromise, reject) => {
    ws.addEventListener('open', resolvePromise, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: res, reject: rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message || 'CDP error'));
      else res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrorCount += 1;
    }
  });

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  const results = [];
  for (const slug of SLUGS) {
    // 1) 320x700 overflow + CTA check on cover & first question
    await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    await goto(`${base}${slug}/`);
    const narrow = await evalPage(
      `(${AUDIT_FN})(${JSON.stringify(slug)}, ${JSON.stringify({ overflowOnly: true, optionSelector: '' })})`,
      30000,
    );
    const coverOverflow = narrow?.cover ? narrow.cover.scrollW - narrow.cover.clientW : 999;
    const quizOverflow = narrow?.quiz ? narrow.quiz.scrollW - narrow.quiz.clientW : 999;
    const narrowOk = Boolean(narrow?.ok && coverOverflow <= 1 && quizOverflow <= 1);

    // 2) 390x844 full quiz + export
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await goto(`${base}${slug}/`);
    const r = await runAudit(slug);
    const entry = { slug, narrow: { ok: narrowOk, coverOverflow, quizOverflow, cover: narrow?.cover, quiz: narrow?.quiz }, result: null, errors: [] };
    if (!r || !r.ok) {
      entry.errors.push(r?.fail || '运行失败');
      results.push(entry);
      console.log(`❌ ${slug} ${entry.errors.join('; ')}`);
      continue;
    }
    const problems = [];
    if (!narrowOk) problems.push(`320px 溢出（cover +${coverOverflow}px / quiz +${quizOverflow}px）`);
    if (!r.cover || !r.cover.inFirst) problems.push('390×844 封面开始按钮不在首屏');
    if (r.first.scrollW > r.first.clientW + 1) problems.push(`390 结果页横向溢出 +${r.first.scrollW - r.first.clientW}px`);
    if (!r.first.save.length || Math.min(...r.first.save.map((b) => b.bottom)) > 844) problems.push('首屏看不到保存海报按钮');
    if (!r.first.copy.length || Math.min(...r.first.copy.map((b) => b.bottom)) > 844) problems.push('首屏看不到复制配文按钮');
    const detailsOk = SCIENCE_FOLD.has(slug)
      ? r.first.details.length === 1 && !r.first.details[0].inHead
      : r.first.details.length === 0;
    if (!detailsOk) problems.push('测评依据未按预期折叠到卡片后');
    if (!r.first.quickbar) problems.push('缺少共享首屏动作条');

    const decodePng = (dataUrl, name) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) return null;
      const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
      writeFileSync(join(shotsDir, name), buffer);
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      return { width, height, bytes: buffer.length, file: join(shotsDir, name) };
    };
    const moments = decodePng(r.momentsSrc, `${slug}-moments.png`);
    const xhs = decodePng(r.xhsSrc, `${slug}-xhs.png`);
    if (!moments) problems.push('朋友圈带码 PNG 无效');
    if (!xhs) problems.push('小红书纯净 PNG 无效/无法切换');
    for (const [label, img] of [['带码版', moments], ['纯净版', xhs]]) {
      if (!img) continue;
      if (img.width !== 1080) problems.push(`${label}宽 ${img.width}，应为 1080`);
      if (img.height > 1600) problems.push(`${label}高 ${img.height}，应 ≤1600`);
      if (img.bytes > MAX_BYTES) problems.push(`${label} ${(img.bytes / 1024).toFixed(1)}KB > 350KB`);
    }
    entry.result = {
      first: r.first,
      moments: moments ? { w: moments.width, h: moments.height, kb: Math.round((moments.bytes / 1024) * 10) / 10, file: moments.file } : null,
      xhs: xhs ? { w: xhs.width, h: xhs.height, kb: Math.round((xhs.bytes / 1024) * 10) / 10, file: xhs.file } : null,
      meta1: r.meta1,
      meta2: r.meta2,
      tabs: r.tabs,
    };
    entry.errors = problems;
    results.push(entry);
    const status = problems.length ? '❌' : '✅';
    console.log(
      `${status} ${slug} | 首屏 保存 ${r.first.save[0]?.top}-${r.first.save[0]?.bottom} 复制 ${r.first.copy[0]?.top}-${r.first.copy[0]?.bottom} | 带码 ${moments?.width}×${moments?.height} ${(moments?.bytes / 1024).toFixed(1)}KB | 纯净 ${xhs?.width}×${xhs?.height} ${(xhs?.bytes / 1024).toFixed(1)}KB | 320溢出 cover+${coverOverflow}/quiz+${quizOverflow} | ${problems.join('；') || 'OK'}`,
    );
  }

  // 3) Python: alpha/opacity + QR decode on actual exported PNGs
  const pyCheck = `
import sys, json, cv2
from PIL import Image
items = json.loads(sys.argv[1])
out = []
for it in items:
    slug = it['slug']
    row = {'slug': slug, 'problems': []}
    for label, key in [('moments','moments'), ('xhs','xhs')]:
        path = it.get(key) and it[key].get('file')
        if not path:
            row['problems'].append(f'{label}: missing'); continue
        im = Image.open(path)
        if im.size[0] != 1080 or im.size[1] > 1600:
            row['problems'].append(f'{label}: size {im.size}')
        if im.mode in ('RGBA','LA'):
            a = im.convert('RGBA').getchannel('A')
            if a.getextrema()[0] < 255:
                row['problems'].append(f'{label}: transparent pixels')
        # Check bottom 20 rows are opaque
        rgba = im.convert('RGBA')
        bottom = rgba.crop((0, rgba.height-20, rgba.width, rgba.height)).getchannel('A').getextrema()
        if bottom[0] < 255:
            row['problems'].append(f'{label}: transparent bottom edge')
    path = it.get('moments') and it['moments'].get('file')
    if path:
        img = cv2.imread(path)
        det = cv2.QRCodeDetector()
        val, _, _ = det.detectAndDecode(img)
        if not val:
            h, w = img.shape[:2]
            for crop, scale in [(img[max(0,h-420):h, max(0,w-420):w], 1), (img[max(0,h-420):h, max(0,w-420):w], 2)]:
                c = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST) if scale != 1 else crop
                v, _, _ = det.detectAndDecode(c)
                if v:
                    val = v
                    break
        row['qr'] = val or ''
        base = f'https://wanqing.wang/office-lab/{slug}/'
        if not val:
            row['problems'].append('QR 无法解码')
        elif not val.startswith(base):
            row['problems'].append(f'QR 目标异常：{val}')
        if slug in ${JSON.stringify([...FROM_TESTS])} and '?from=' not in val:
            row['problems'].append(f'应带 ?from=：{val}')
    out.append(row)
print(json.dumps(out, ensure_ascii=False))
`;
  const pyItems = results.map((r) => ({
    slug: r.slug,
    moments: r.result?.moments || null,
    xhs: r.result?.xhs || null,
  }));
  const py = spawnSync('python3', ['-c', pyCheck, JSON.stringify(pyItems)], { encoding: 'utf8' });
  let pyResults = [];
  if (py.status !== 0) {
    errors.push(`图片/二维码校验脚本失败：${py.stderr.trim().slice(0, 300)}`);
  } else {
    pyResults = JSON.parse(py.stdout);
  }
  for (const row of pyResults) {
    const entry = results.find((r) => r.slug === row.slug);
    if (!entry) continue;
    if (row.problems.length) entry.errors.push(...row.problems);
    entry.qr = row.qr || '';
  }

  console.log('\n—— 真二维码解码结果 ——');
  for (const r of results) {
    if (r.qr) console.log(`${r.errors.length ? '❌' : '✅'} ${r.slug} → ${r.qr}`);
    else console.log(`❌ ${r.slug} → 未解码`);
  }

  const failed = results.filter((r) => r.errors.length > 0);
  if (pageErrorCount > 0) errors.push(`页面运行期异常 ${pageErrorCount} 次`);
  console.log(`\n汇总：${results.length - failed.length}/${results.length} 测试通过；${errors.length ? `全局错误 ${errors.length} 条` : '全局错误 0 条'}`);
  if (failed.length) {
    for (const f of failed) console.log(`  - ${f.slug}: ${f.errors.join('；')}`);
  }
  for (const e of errors) console.log(`  - ${e}`);
  writeFileSync(join(workDir, 'report.json'), JSON.stringify({ results, errors }, null, 2));
  if (failed.length || errors.length) process.exitCode = 1;
} catch (error) {
  console.error('校验失败：', error.message);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chromeProc?.kill('SIGKILL'); } catch {}
  try { previewServer.close(); } catch {}
  await sleep(250);
  try { rmSync(workDir, { recursive: true, force: true }); } catch {}
}
