#!/usr/bin/env node
/**
 * 校验《班味浓度化验单》Wave 2 升级：
 * - 返回上一项保留滑块/多选值、提交过场可点击跳过；
 * - ?from=<diagnosisCode> 双人「班味合拍」21 组文案（15+ 手写）与邀请链接；
 * - 同类占比口径（40.96 万条常见作答路径）与去医学化命名；
 * - 390×844 首屏可见核心化验结论 + 保存/复制/邀请合拍；
 * - 朋友圈带码 / 小红书纯净海报实际导出：1080 宽、≤1600 高、≤350KB、不透明、真 QR 带 ?from=。
 *
 * 运行：node scripts/verify-banwei-lab.mjs
 * 依赖：本地 Chrome/Chromium，python3（PIL + opencv-python）。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BANWEI_CODE_ORDER,
  BANWEI_DUO_PAIR_COUNT,
  BANWEI_DUO_TITLES,
  BANWEI_PATH_TOTAL,
  BANWEI_RARITY_COUNTS,
  banweiRarityLabel,
  buildBanweiInviteUrl,
  getBanweiDuo,
  parseFromBanwei,
} from '../src/lib/banwei-duo.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pageSource = readFileSync(join(root, 'src/pages/banwei-lab.astro'), 'utf8');
const scriptSource = readFileSync(join(root, 'src/scripts/banwei.ts'), 'utf8');
const libSource = readFileSync(join(root, 'src/lib/banwei.ts'), 'utf8');

/* ---------- 1. 文案与口径静态校验 ---------- */
assert.equal(BANWEI_CODE_ORDER.length, 6, '应有 6 个化验结论');
assert.equal(BANWEI_DUO_PAIR_COUNT, 21, '双人班味合拍应覆盖 6×6 含同型共 21 组');
assert.ok(BANWEI_DUO_PAIR_COUNT >= 15, '手写合拍文案应至少 15 组');
const sum = Object.values(BANWEI_RARITY_COUNTS).reduce((a, b) => a + b, 0);
assert.equal(sum, BANWEI_PATH_TOTAL, '路径计数之和应等于 409,600');
assert.equal(BANWEI_PATH_TOTAL, 5 * 5 * 64 * 64 * 4, '路径口径应为 5×5×64×64×4');
for (const code of BANWEI_CODE_ORDER) {
  assert.ok(BANWEI_RARITY_COUNTS[code] > 0, `${code} 应可达`);
  assert.ok(banweiRarityLabel(code).includes('同类占比约'), `${code} 缺同类占比标签`);
  assert.ok(!/晚期|综合征|爆表|重度超标/.test(BANWEI_DUO_TITLES[code]), `命名仍含医学化措辞：${code}`);
}
assert.equal(parseFromBanwei('bw-02'), 'BW-02');
assert.equal(parseFromBanwei('BW-02'), 'BW-02');
assert.equal(parseFromBanwei('BW-99'), null);
assert.equal(
  buildBanweiInviteUrl('https://wanqing.wang', '/office-lab', 'BW-03'),
  'https://wanqing.wang/office-lab/banwei-lab/?from=BW-03',
);
for (const a of BANWEI_CODE_ORDER) {
  for (const b of BANWEI_CODE_ORDER) {
    const report = getBanweiDuo(a, b);
    assert.ok(report.score >= 40 && report.score <= 100, `合拍分异常：${a}+${b}`);
    assert.ok(report.comment.length >= 16, `合拍文案过短：${a}+${b}`);
    assert.ok(report.tip.length >= 8, `搭子提示过短：${a}+${b}`);
    assert.ok(report.headline.length >= 4, `合拍标题过短：${a}+${b}`);
  }
}
assert.ok(!/晚期|综合征|爆表|重度超标/.test(libSource), '导出/数据模块仍含医学化命名旧词');
for (const token of ['bw-back', 'bw-skip', 'parseFromBanwei', 'buildBanweiInviteUrl', 'getBanweiDuo']) {
  assert.ok(scriptSource.includes(token), `banwei.ts 缺少接线：${token}`);
}
for (const token of ['bw-cover-invite', 'bw-back', 'bw-skip', 'bw-rarity', 'bw-duo-result', 'data-quick-invite']) {
  assert.ok(pageSource.includes(token), `banwei-lab.astro 缺少元素：${token}`);
}
assert.ok(libSource.includes('from: result.diagnosis.code'), '海报真 QR 应携带 from 诊断编码');
assert.ok(libSource.includes('footerNote'), '海报页脚应展示同类占比口径');

/* ---------- 2. 浏览器走查：返回保留、跳过、合拍、首屏、导出 ---------- */
const harness = await launchHarness({ width: 390, height: 844 });
try {
  await harness.goto('banwei-lab/?from=BW-01');
  await harness.sleep(320);
  const banner = await harness.evaluate(`document.querySelector('#bw-cover-invite')?.innerText || ''`);
  assert.ok(banner.includes('班味过敏星人') && banner.includes('班味合拍'), `封面缺少邀请提示：${banner}`);

  // Step 1: slider set 37 -> step 2
  await harness.evaluate(`document.querySelector('#bw-start').click()`);
  await harness.sleep(200);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-back').disabled`), true, '第 1 项返回按钮应禁用');
  await harness.evaluate(`(()=>{const r=document.querySelector('#bw-range');r.value='37';r.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#bw-next').click();})()`);
  await harness.sleep(220);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '02');
  // Back to step 1: slider value must be retained
  await harness.evaluate(`document.querySelector('#bw-back').click()`);
  await harness.sleep(200);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '01');
  assert.equal(await harness.evaluate(`document.querySelector('#bw-range').value`), '37', '返回上一项后滑块值应保留');
  await harness.evaluate(`document.querySelector('#bw-next').click()`);
  await harness.sleep(220);
  // Step 2: check 2 boxes -> step 3
  await harness.evaluate(`(()=>{const c=document.querySelectorAll('.bw-check');c[0].click();c[2].click();document.querySelector('#bw-next').click();})()`);
  await harness.sleep(220);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '03');
  // Back to step 2 -> selections retained
  await harness.evaluate(`document.querySelector('#bw-back').click()`);
  await harness.sleep(200);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '02');
  assert.equal(await harness.evaluate(`document.querySelectorAll('.bw-check input:checked').length`), 2, '返回上一项后多选值应保留');
  await harness.evaluate(`document.querySelector('#bw-next').click()`);
  await harness.sleep(180);
  await harness.evaluate(`document.querySelector('#bw-next').click()`);
  await harness.sleep(200);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '04');
  // Step 4: check one -> step 5
  await harness.evaluate(`(()=>{document.querySelector('.bw-check').click();document.querySelector('#bw-next').click();})()`);
  await harness.sleep(220);
  assert.equal(await harness.evaluate(`document.querySelector('#bw-step').innerText`), '05');
  // Step 5: choose reaction -> skip overlay
  await harness.evaluate(`document.querySelectorAll('.bw-react')[1].click()`);
  await harness.sleep(80);
  const skipState = await harness.evaluate(`(()=>{const s=document.querySelector('#bw-skip');return {hidden:s.hidden,text:s.innerText};})()`);
  assert.equal(skipState.hidden, false, '提交化验应出现跳过按钮');
  assert.ok(skipState.text.includes('跳过'), '跳过按钮文案应明确');
  await harness.evaluate(`document.querySelector('#bw-skip').click()`);
  await harness.sleep(480);
  assert.equal(await harness.evaluate(`document.querySelector('#view-result').hidden`), false, '点击跳过应立即出化验单');

  const first = await harness.evaluate(`(()=>{
    const rect=(sel)=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)}};
    const quick=document.querySelector('.result-quickbar');
    const body=document.querySelector('#bw-sheet')?.innerText||'';
    return {
      conc:rect('#bw-conc'), diag:rect('#bw-diag-name'),
      quickText:quick?quick.innerText.replace(/\\s+/g,' '):'',
      quickButtons:[...(quick?quick.querySelectorAll('button'):[])].map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...(()=>{const r=b.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)}})()})),
      rarity:document.querySelector('#bw-rarity')?.innerText||'',
      sheetRarity:document.querySelector('#bw-sheet-rarity')?.innerText||'',
      duoHidden:document.querySelector('#bw-duo-result')?.hidden,
      duoText:document.querySelector('#bw-duo-result')?.innerText.replace(/\\s+/g,' ')||'',
      grade:document.querySelector('#bw-diag-grade')?.innerText||'',
      code:document.querySelector('#bw-diag-code')?.innerText||'',
      diagName:document.querySelector('#bw-diag-name')?.innerText||'',
      sheetText:body,
      scrollW:document.documentElement.scrollWidth, clientW:document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(first.conc && first.conc.bottom <= 844, '390×844 首屏应看到班味浓度核心数字');
  assert.ok(first.diag && first.diag.bottom <= 844, '390×844 首屏应看到化验结论人设名');
  assert.equal(first.quickButtons.length, 3, '首屏动作条应有保存/复制/邀请合拍 3 个按钮');
  assert.ok(first.quickText.includes('保存海报') && first.quickText.includes('复制配文') && first.quickText.includes('邀请合拍'));
  assert.ok(first.quickButtons.every((b) => b.bottom <= 844), '首屏保存/复制/邀请按钮必须完整可见');
  assert.ok(first.rarity.includes('40.96 万') && first.rarity.includes('非真实人群抽样'), '同类占比需写清口径');
  assert.ok(first.sheetRarity.includes('40.96 万'), '化验单正文应展示同类占比口径');
  assert.ok(!first.duoHidden && first.duoText.includes('班味合拍') && first.duoText.includes('班味过敏星人'), '?from 未解锁班味合拍');
  assert.ok(first.grade.startsWith('班味程度：') && first.code.startsWith('检验编码 '), '化验单标签应弱化医学措辞');
  assert.ok(!/晚期|综合征|爆表|重度超标/.test(first.sheetText), '结果页仍出现旧医学化命名');
  assert.ok(first.scrollW <= first.clientW + 1, '390 宽不应横向溢出');
  const resultCode = first.code.replace(/^检验编码\s*/, '').trim();
  assert.ok(/^BW-0[1-6]$/.test(resultCode), `检验编码解析失败：${first.code}`);

  // Invite link feedback
  await harness.evaluate(`document.querySelector('.result-quickbar [data-quick-action="invite"]').click()`);
  await harness.sleep(420);
  const toast = await harness.evaluate(`document.querySelector('#bw-toast')?.innerText || ''`);
  assert.ok(
    toast.includes('合拍链接') || toast.includes(`/banwei-lab/?from=${resultCode}`),
    `邀请合拍未触发有效反馈：${toast}`,
  );

  // Export moments + xhs
  await harness.evaluate(`document.querySelector('#bw-download').click()`);
  const momentsUrl = await harness.evaluate(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<120;i++){const im=document.querySelector('.poster-modal:not([hidden]) img');if(im&&im.src&&im.src.startsWith('data:image'))return im.src;await sleep(80);}return '';})()`);
  const moments = decodePngDataUrl(momentsUrl);
  assert.ok(moments, '朋友圈带码海报未生成');
  assert.equal(moments.width, 1080);
  assert.ok(moments.height <= 1600, `带码海报高 ${moments.height} 超过 1600`);
  assert.ok(moments.bytes <= 350 * 1024, `带码海报 ${(moments.bytes / 1024).toFixed(1)}KB 超过 350KB`);
  assert.ok(checkPngOpaque(moments.buffer), '带码海报存在透明像素');
  const qr = decodeQrFromPngBuffer(moments.buffer);
  assert.equal(qr, `https://wanqing.wang/office-lab/banwei-lab/?from=${resultCode}`, '带码 QR 应指向带 from 的班味合拍');

  await harness.evaluate(`document.querySelector('.poster-modal:not([hidden]) [data-poster-platform="xhs"]').click()`);
  const xhsUrl = await harness.evaluate(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const before=document.querySelector('.poster-modal:not([hidden]) img').src;for(let i=0;i<120;i++){const im=document.querySelector('.poster-modal:not([hidden]) img');if(im&&im.src&&im.src!==before)return im.src;await sleep(80);}return '';})()`);
  const xhs = decodePngDataUrl(xhsUrl);
  assert.ok(xhs, '小红书纯净海报未生成');
  assert.equal(xhs.width, 1080);
  assert.ok(xhs.height <= 1600);
  assert.ok(xhs.bytes <= 350 * 1024, `纯净海报 ${(xhs.bytes / 1024).toFixed(1)}KB 超过 350KB`);
  assert.ok(checkPngOpaque(xhs.buffer), '纯净海报存在透明像素');

  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  console.log(
    `校验通过：返回上一项保留值/提交跳过生效；6 型 21 组班味合拍（>=15 组手写）与 ?from 解锁正常；同类占比口径清晰；390×844 首屏可见核心结论 + 保存/复制/邀请合拍；带码海报 ${(moments.bytes / 1024).toFixed(1)}KB、纯净海报 ${(xhs.bytes / 1024).toFixed(1)}KB（1080 宽、不透明、真 QR → from=${resultCode}）。`,
  );
} finally {
  await harness.close();
}
