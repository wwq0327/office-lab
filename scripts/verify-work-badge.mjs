#!/usr/bin/env node
/**
 * 校验《打工人出厂设置》Wave 2 升级：
 * - 穷举 10×4 = 1,048,576 条路径：9 型全部可达、占比与内置稀有度一致；
 * - 9 型两两合拍（含同型）全部有文案，至少 15 组手写精准对比（实际 36/36 手写）；
 * - ?from=<typeId> 合拍报告、邀请链接、结果首屏三快捷动作与首屏工牌；
 * - 3 套版式海报实际导出：1080 宽、≤1600 高、≤350KB、不透明、真 QR 带 ?from=。
 *
 * 运行：node scripts/verify-work-badge.mjs
 * 依赖：本地 Chrome/Chromium，python3（PIL + opencv-python）。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PERSONALITIES, QUESTIONS, matchPersonality } from '../src/lib/quiz.ts';
import {
  BADGE_DUO_ORDER,
  BADGE_DUO_TITLES,
  BADGE_PATH_TOTAL,
  BADGE_RARITY_COUNTS,
  badgeDuoOverrideCount,
  badgeRarityPercent,
  buildBadgeInviteUrl,
  getBadgeDuo,
  parseFromBadge,
} from '../src/lib/work-badge-duo.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pageSource = readFileSync(join(root, 'src/pages/work-badge.astro'), 'utf8');
const scriptSource = readFileSync(join(root, 'src/scripts/app.ts'), 'utf8');
const exportSource = readFileSync(join(root, 'src/lib/export-png.ts'), 'utf8');

/* ---------- 1. 9 型可达与路径占比 ---------- */
assert.equal(PERSONALITIES.length, 9, '应有 9 种出厂人格');
assert.equal(BADGE_DUO_ORDER.length, 9, '合拍表应覆盖 9 型');
for (const id of BADGE_DUO_ORDER) {
  const p = PERSONALITIES.find((item) => item.id === id);
  assert.ok(p, `人格表缺少 ${id}`);
  assert.equal(BADGE_DUO_TITLES[id], p.title, `合拍标题与人格标题不一致：${id}`);
}
const pathCounts = Object.fromEntries(BADGE_DUO_ORDER.map((id) => [id, 0]));
const total = 4 ** QUESTIONS.length;
assert.equal(total, BADGE_PATH_TOTAL, '路径总数应为 1,048,576');
const answers = Array(QUESTIONS.length).fill(0);
for (let code = 0; code < total; code += 1) {
  let rest = code;
  for (let i = QUESTIONS.length - 1; i >= 0; i -= 1) {
    answers[i] = rest % 4;
    rest = Math.floor(rest / 4);
  }
  pathCounts[matchPersonality(answers).personality.id] += 1;
}
for (const id of BADGE_DUO_ORDER) {
  assert.equal(pathCounts[id], BADGE_RARITY_COUNTS[id], `${id} 路径计数与内置稀有度不一致`);
  assert.ok(pathCounts[id] > 0, `${id} 不可达`);
  const pct = badgeRarityPercent(id);
  assert.ok(pct >= 8 && pct <= 16, `${id} 占比异常：${pct}%`);
}
const countSum = Object.values(BADGE_RARITY_COUNTS).reduce((a, b) => a + b, 0);
assert.equal(countSum, BADGE_PATH_TOTAL, '9 型路径计数之和应等于 1,048,576');

/* ---------- 2. 合拍矩阵与文案 ---------- */
assert.ok(badgeDuoOverrideCount() >= 15, `手写精准对比仅 ${badgeDuoOverrideCount()} 组，应 ≥ 15`);
assert.equal(parseFromBadge('capybara'), 'capybara');
assert.equal(parseFromBadge('CAPYBARA'), 'capybara');
assert.equal(parseFromBadge('nope'), null);
assert.equal(
  buildBadgeInviteUrl('https://wanqing.wang', '/office-lab', 'architect'),
  'https://wanqing.wang/office-lab/work-badge/?from=architect',
);
for (const a of BADGE_DUO_ORDER) {
  for (const b of BADGE_DUO_ORDER) {
    const report = getBadgeDuo(a, b);
    assert.ok(report.score >= 40 && report.score <= 98, `合拍分异常：${a}+${b}=${report.score}`);
    assert.ok(report.label.length >= 4, `缺少合拍标签：${a}+${b}`);
    assert.ok(report.comment.length >= 18, `合拍文案过短：${a}+${b}`);
    assert.ok(report.tip.length >= 8, `相处提示过短：${a}+${b}`);
    assert.ok(report.headline.length >= 4, `合拍标题过短：${a}+${b}`);
  }
}
// 对称性
assert.equal(getBadgeDuo('capybara', 'architect').comment, getBadgeDuo('architect', 'capybara').comment);

/* ---------- 3. 页面前端接线 ---------- */
for (const token of ['parseFromBadge', 'buildBadgeInviteUrl', 'getBadgeDuo', 'renderRarityAndDuo']) {
  assert.ok(scriptSource.includes(token), `app.ts 缺少接线：${token}`);
}
for (const token of ['wb-cover-invite', 'result-rarity', 'duo-result', 'btn-invite-duo', 'data-quick-invite']) {
  assert.ok(pageSource.includes(token), `work-badge.astro 缺少元素：${token}`);
}
assert.ok(
  pageSource.indexOf('id="result-badge"') < pageSource.indexOf('id="layout-switch"'),
  '版式切换应收拢到工牌之后，不抢首屏',
);
assert.ok(exportSource.includes('from: typeId') && exportSource.includes('footerNote'), '导出海报应携带 from 与稀有度口径');

/* ---------- 4. 浏览器实测：合拍 + 首屏 + 3 版式海报 ---------- */
const harness = await launchHarness({ width: 390, height: 844 });
try {
  await harness.goto('work-badge/?preview=result&from=capybara');
  await harness.sleep(650);
  const first = await harness.evaluate(`(()=>{
    const isVis=(e)=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden]')};
    const rect=(e)=>{const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)}};
    const quick=document.querySelector('.result-quickbar');
    const badge=document.querySelector('#result-badge');
    const layout=document.querySelector('#layout-switch');
    const duo=document.querySelector('#duo-result');
    return {
      quickText: quick?quick.innerText.replace(/\\s+/g,' '):'',
      quickButtons:[...(quick?quick.querySelectorAll('button'):[])].map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)})),
      badge: badge?rect(badge):null,
      layout: layout?rect(layout):null,
      duoHidden: duo?duo.hidden:true,
      duoText: duo?duo.innerText.replace(/\\s+/g,' '):'',
      rarity: document.querySelector('#result-rarity')?.innerText||'',
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(first.quickButtons.length === 3, `首屏动作条应有 3 个按钮，实际 ${first.quickButtons.length}`);
  assert.ok(first.quickText.includes('保存海报') && first.quickText.includes('复制配文') && first.quickText.includes('邀请合拍'));
  assert.ok(first.quickButtons.every((b) => b.bottom <= 844), '保存/复制/邀请按钮必须位于 390×844 首屏');
  assert.ok(first.badge && first.badge.top < 844, '首屏必须看到工牌主视觉');
  assert.ok(first.layout && first.layout.top > first.badge.top, '版式切换应在工牌之后');
  assert.ok(!first.duoHidden && first.duoText.includes('合拍') && first.duoText.includes('情绪稳定水豚'), '?from= 未解锁双人合拍');
  assert.ok(first.rarity.includes('1,048,576') && first.rarity.includes('路径'), '结果页应展示路径口径稀有度');
  assert.ok(first.scrollW <= first.clientW + 1, '390 宽不应横向溢出');

  // 邀请链接按钮：复制成功或回退提示中必须出现带 from 的专属链接
  await harness.evaluate(`document.querySelector('.result-quickbar [data-quick-action="invite"]').click()`);
  await harness.sleep(450);
  const toastText = await harness.evaluate(`document.querySelector('#copy-toast')?.innerText || ''`);
  assert.ok(
    toastText.includes('合拍链接') || toastText.includes('/work-badge/?from=capybara'),
    `邀请合拍未触发有效反馈：${toastText}`,
  );

  // 3 套版式全部实际导出
  const layouts = [
    ['editorial', '大字封面'],
    ['spec', '精密铭牌'],
    ['quote', '金句手账'],
  ];
  for (const [layout, label] of layouts) {
    await harness.evaluate(`document.querySelector('.layout-tab[data-layout="${layout}"]').click()`);
    await harness.sleep(260);
    const layoutState = await harness.evaluate(`document.querySelector('#result-badge').dataset.layout`);
    assert.equal(layoutState, layout, `版式切换失败：${label}`);
    await harness.evaluate(`document.querySelector('#btn-download').click()`);
    const dataUrl = await harness.evaluate(`(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      for(let i=0;i<120;i++){
        const m=document.querySelector('.poster-modal:not([hidden])');
        const im=m?m.querySelector('img'):null;
        if(im&&im.src&&im.src.startsWith('data:image')) return im.src;
        await sleep(80);
      }
      return '';
    })()`);
    assert.ok(dataUrl, `${label} 未弹出海报`);
    const png = decodePngDataUrl(dataUrl);
    assert.ok(png, `${label} PNG 数据无效`);
    assert.equal(png.width, 1080, `${label} 应为 1080 宽`);
    assert.ok(png.height <= 1600, `${label} 高 ${png.height} 超过 1600`);
    assert.ok(png.bytes <= 350 * 1024, `${label} ${(png.bytes / 1024).toFixed(1)}KB 超过 350KB`);
    assert.ok(checkPngOpaque(png.buffer), `${label} 海报存在透明像素`);
    if (layout === 'editorial') {
      const qr = decodeQrFromPngBuffer(png.buffer);
      assert.equal(qr, 'https://wanqing.wang/office-lab/work-badge/?from=capybara', '朋友圈带码应指向带 ?from 的工牌测试');
      // 切换小红书纯净版
      await harness.evaluate(`document.querySelector('.poster-modal:not([hidden]) [data-poster-platform="xhs"]').click()`);
      const xhsUrl = await harness.evaluate(`(async()=>{
        const sleep=ms=>new Promise(r=>setTimeout(r,ms));
        const before=document.querySelector('.poster-modal:not([hidden]) img').src;
        for(let i=0;i<120;i++){
          const im=document.querySelector('.poster-modal:not([hidden]) img');
          if(im&&im.src&&im.src!==before) return im.src;
          await sleep(80);
        }
        return '';
      })()`);
      const xhs = decodePngDataUrl(xhsUrl);
      assert.ok(xhs, '小红书纯净版未生成');
      assert.equal(xhs.width, 1080);
      assert.ok(xhs.bytes <= 350 * 1024, `小红书纯净版 ${(xhs.bytes / 1024).toFixed(1)}KB 超过 350KB`);
      assert.ok(checkPngOpaque(xhs.buffer), '小红书纯净版存在透明像素');
    }
    await harness.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
    await harness.sleep(300);
  }
  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  console.log(
    `校验通过：9 型路径全部可达（4^10 = 1,048,576 条，占比 ${BADGE_DUO_ORDER.map((id) => `${BADGE_DUO_TITLES[id]} ${badgeRarityPercent(id)}%`).join(' / ')}）；${badgeDuoOverrideCount()} 组跨型合拍均有手写文案；?from 合拍、邀请链接、三快捷首屏与 3 版式海报（1080 宽、≤350KB、不透明、真 QR 带 from）全部通过。`,
  );
} finally {
  await harness.close();
}
