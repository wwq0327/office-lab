#!/usr/bin/env node
/**
 * 校验《天选职场搭子寻人启事》Wave 3 升级：
 * - 4⁵ = 1024 条路径穷举：同类占比口径与内置计数一致；
 * - ?from=<buddyId> 15 组手写「我们合不合」双人合拍（5 型两两含同款）；邀请链接兼容 BASE_PATH；
 * - 选项反馈点击即跳过；封面邀请提示；结果首屏人设 + 三快捷动作（保存 / 复制 / 邀请合拍）；
 * - 带 ?from= 海报实际导出：1080 宽、≤1600 高、≤350KB、不透明、真 QR 指向带 from 的寻搭启事。
 *
 * 运行：node scripts/verify-work-buddy-duo.mjs
 * 依赖：本地 Chrome/Chromium，python3（PIL + opencv-python）。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUDDY_ORDER, RESULTS, SCENES, scoreBuddy } from '../src/lib/work-buddy-core.ts';
import {
  BUDDY_DUO_ORDER,
  BUDDY_DUO_PAIR_COUNT,
  BUDDY_DUO_PATH_TOTAL,
  BUDDY_DUO_PROFILES,
  BUDDY_DUO_RARITY_COUNTS,
  BUDDY_DUO_SEEDS,
  BUDDY_DUO_TITLES,
  buddyDuoHeadline,
  buddyRarityNote,
  buddyRarityPercent,
  buddyRarityText,
  buildBuddyDuoCaptionLine,
  buildBuddyInviteUrl,
  getBuddyDuo,
  parseFromBuddy,
} from '../src/lib/work-buddy-duo.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pageSource = readFileSync(join(root, 'src/pages/work-buddy.astro'), 'utf8');
const scriptSource = readFileSync(join(root, 'src/scripts/work-buddy.ts'), 'utf8');
const exportSource = readFileSync(join(root, 'src/lib/work-buddy.ts'), 'utf8');

/* ---------- 1. 路径口径 ---------- */
assert.deepEqual([...BUDDY_DUO_ORDER], [...BUDDY_ORDER], '合拍类型顺序应与核心一致');
for (const result of RESULTS) {
  const profile = BUDDY_DUO_PROFILES[result.id];
  assert.ok(profile, `合拍档案缺少 ${result.id}`);
  assert.equal(profile.style, result.style, `合拍档案型格不一致：${result.id}`);
  assert.equal(profile.job, result.job, `合拍档案简称不一致：${result.id}`);
  assert.equal(profile.tagline, result.tagline, `合拍档案判词不一致：${result.id}`);
  assert.equal(BUDDY_DUO_TITLES[result.id], `${result.style} · ${result.job}`, '合拍标题应与寻搭人设一致');
}
assert.equal(SCENES.length, 5, '应有 5 幕');
assert.equal(BUDDY_DUO_PATH_TOTAL, 4 ** SCENES.length, '路径总数应为 4⁵ = 1024');
const counts = Object.fromEntries(BUDDY_ORDER.map((id) => [id, 0]));
for (let code = 0; code < BUDDY_DUO_PATH_TOTAL; code += 1) {
  let rest = code;
  const picks = SCENES.map((scene) => {
    const option = rest % scene.options.length;
    rest = Math.floor(rest / scene.options.length);
    return option;
  });
  counts[scoreBuddy(picks).resultId] += 1;
}
for (const id of BUDDY_ORDER) {
  assert.equal(counts[id], BUDDY_DUO_RARITY_COUNTS[id], `${id} 路径计数与内置口径不一致`);
  assert.ok(buddyRarityText(id).includes(buddyRarityPercent(id).toFixed(1)), `${id} 缺同类占比`);
  assert.ok(buddyRarityText(id).includes('1024 条寻搭路径'), `${id} 口径应写明 1024 条路径`);
  assert.ok(buddyRarityText(id).includes('非人群抽样'), `${id} 口径应避免被误读为人群抽样`);
  assert.ok(buddyRarityNote(id).length <= 16, `${id} 海报页脚口径过长`);
}

/* ---------- 2. 15 组双人合拍 ---------- */
assert.equal(BUDDY_DUO_SEEDS.length, BUDDY_DUO_PAIR_COUNT, '应有 15 组手写合拍');
const seen = new Set();
for (const seed of BUDDY_DUO_SEEDS) {
  const key = [seed.a, seed.b].sort().join('+');
  assert.ok(!seen.has(key), `合拍组重复：${key}`);
  seen.add(key);
  assert.ok(BUDDY_DUO_TITLES[seed.a] && BUDDY_DUO_TITLES[seed.b], `合拍组类型非法：${key}`);
  assert.ok(seed.score >= 70 && seed.score <= 99, `合拍指数异常：${key}=${seed.score}`);
  assert.ok(seed.label.length >= 4 && seed.label.length <= 9, `关系称号长度异常：${seed.label}`);
  assert.ok(seed.report.length >= 18 && seed.report.length <= 34, `关系报告长度异常（${seed.report.length}）：${seed.report}`);
  assert.ok(seed.best.length >= 12 && seed.best.length <= 28, `最搭时刻长度异常（${seed.best.length}）：${seed.best}`);
  assert.ok(seed.risk.length >= 10 && seed.risk.length <= 26, `翻车预警长度异常（${seed.risk.length}）：${seed.risk}`);
  assert.ok(seed.tip.length >= 12 && seed.tip.length <= 28, `相处建议长度异常（${seed.tip.length}）：${seed.tip}`);
}
assert.equal(seen.size, 15, '应覆盖 5 型两两含同款共 15 组');
for (const a of BUDDY_ORDER) {
  for (const b of BUDDY_ORDER) {
    const duo = getBuddyDuo(a, b);
    const mirror = getBuddyDuo(b, a);
    assert.equal(duo.score, mirror.score, '合拍指数应对称');
    assert.equal(duo.report, mirror.report, '合拍报告应对称');
    assert.equal(duo.same, a === b, '同款判定错误');
    assert.ok(buddyDuoHeadline(duo).length >= 10, '合拍标题过短');
    assert.ok(buildBuddyDuoCaptionLine(duo).includes(duo.label), '配文应包含合拍关系称号');
  }
}
assert.equal(parseFromBuddy('food'), 'food');
assert.equal(parseFromBuddy('EXIT'), 'exit');
assert.equal(parseFromBuddy('nope'), null);
assert.equal(parseFromBuddy(null), null);
assert.equal(
  buildBuddyInviteUrl('https://wanqing.wang', '/office-lab', 'shield'),
  'https://wanqing.wang/office-lab/work-buddy/?from=shield',
);
assert.equal(
  buildBuddyInviteUrl('https://wanqing.wang', '/office-lab/', 'rant'),
  'https://wanqing.wang/office-lab/work-buddy/?from=rant',
);

/* ---------- 3. 前端接线 ---------- */
for (const token of ['parseFromBuddy', 'buildBuddyInviteUrl', 'getBuddyDuo', 'buddyRarityText', 'wb-note']) {
  assert.ok(scriptSource.includes(token), `work-buddy.ts 缺少接线：${token}`);
}
for (const token of [
  'wb-cover-invite',
  'wb-rarity',
  'wb-duo',
  'wb-invite',
  'data-quick-invite',
  'wb-note-skip',
]) {
  assert.ok(pageSource.includes(token), `work-buddy.astro 缺少元素：${token}`);
}
assert.ok(
  exportSource.includes('from: payload.result.id') && exportSource.includes('footerNote'),
  '海报真 QR 应携带 from，页脚应带同类占比口径',
);

/* ---------- 4. 浏览器实测 ---------- */
const harness = await launchHarness({ width: 390, height: 844 });
const sleep = (ms) => harness.sleep(ms);
const rectFn = `const rect=(sel)=>{const e=typeof sel==='string'?document.querySelector(sel):sel;if(!e)return null;const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)}};`;
try {
  await harness.goto('work-buddy/?from=food');
  await sleep(320);
  const cover = await harness.evaluate(`(()=>{${rectFn}
    const invite=document.querySelector('#wb-cover-invite');
    const start=document.querySelector('#wb-start');
    return {
      invite: invite && !invite.hidden ? invite.innerText : '',
      start: start?rect(start):null,
      scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(cover.invite.includes('嘴严饭香型') && cover.invite.includes('合拍'), `封面缺少邀请提示：${cover.invite}`);
  assert.ok(cover.scrollW <= cover.clientW + 1, '封面 390 宽不应横向溢出');

  // 开始 → 第 1 幕：选项反馈可点击跳过
  await harness.evaluate(`document.querySelector('#wb-start').click()`);
  await sleep(180);
  assert.equal(await harness.evaluate(`document.querySelector('#view-quiz').hidden`), false, '未进入答题');
  await harness.evaluate(`document.querySelector('#wb-opt-0').click()`);
  await sleep(60);
  const noteState = await harness.evaluate(`(()=>{const n=document.querySelector('#wb-note');return {hidden:n.hidden,text:n.innerText.replace(/\\s+/g,' '),skip:!!n.querySelector('.wb-note-skip')};})()`);
  assert.equal(noteState.hidden, false, '选择后应出现雷达反馈');
  assert.ok(noteState.skip && noteState.text.includes('跳过'), '反馈区应提示可点击跳过');
  await harness.evaluate(`document.querySelector('#wb-note').click()`);
  await sleep(120);
  assert.equal(await harness.evaluate(`document.querySelector('#wb-current').innerText`), '2', '点击反馈应立刻进入下一幕');

  // 剩余 4 幕：等待自然流转（reduced motion 下 700ms）
  for (let step = 2; step <= 5; step += 1) {
    await sleep(160);
    await harness.evaluate(`document.querySelector('#wb-opt-0').click()`);
    await sleep(880);
  }
  await sleep(420);
  assert.equal(await harness.evaluate(`document.querySelector('#view-result').hidden`), false, '答完 5 幕应出结果');

  const first = await harness.evaluate(`(()=>{${rectFn}
    const quick=document.querySelector('.result-quickbar');
    return {
      job: rect('#wb-job'), style: rect('#wb-style'),
      quickText: quick?quick.innerText.replace(/\\s+/g,' '):'',
      quickButtons: [...(quick?quick.querySelectorAll('button'):[])].map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)})),
      no: document.querySelector('#wb-no')?.innerText||'',
      rarity: document.querySelector('#wb-rarity')?.innerText||'',
      duoHidden: document.querySelector('#wb-duo')?.hidden,
      duoText: document.querySelector('#wb-duo')?.innerText.replace(/\\s+/g,' ')||'',
      duoScore: document.querySelector('#wb-duo-index')?.innerText||'',
      inviteVisible: !!document.querySelector('#wb-invite[data-quick-invite]'),
      scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(first.job && first.job.bottom <= 844, '390×844 首屏应看到搭子人设（3 字简称）');
  assert.ok(first.style && first.style.bottom <= 844, '390×844 首屏应看到搭子型格');
  assert.equal(first.quickButtons.length, 3, `首屏动作条应有 3 个按钮，实际 ${first.quickButtons.length}`);
  assert.ok(first.quickText.includes('保存海报') && first.quickText.includes('复制配文') && first.quickText.includes('邀请合拍'));
  assert.ok(first.quickButtons.every((b) => b.bottom <= 844), '三快捷按钮必须完整位于 390×844 首屏');
  assert.ok(first.rarity.includes('同类占比') && first.rarity.includes('1024'), '结果页缺少同类占比口径');
  assert.ok(!first.duoHidden && first.duoText.includes('我们合不合') && first.duoText.includes('嘴严饭香型'), '?from= 未解锁双人合拍');
  assert.ok(first.duoText.includes('合拍指数') && /^\d+$/.test(first.duoScore), '双人合拍缺少合拍指数');
  assert.ok(first.inviteVisible, '邀请按钮应带 data-quick-invite');
  assert.ok(first.scrollW <= first.clientW + 1, '结果页 390 宽不应横向溢出');
  const resultId = await harness.evaluate(`(()=>{const s=document.querySelector('#wb-style').innerText+document.querySelector('#wb-job').innerText;return s})()`);
  const expectId = { '嘴严饭香型饭搭子': 'food', '眼神开车型开会搭子': 'meeting', '稳场护盾型扛锅搭子': 'shield', '准点撤退型下班搭子': 'exit', '秒懂接梗型吐槽搭子': 'rant' }[resultId];
  assert.ok(expectId, `结果人设解析失败：${resultId}`);

  // 邀请合拍：点动作条 → 反馈中出现带 from 的专属链接
  await harness.evaluate(`document.querySelector('.result-quickbar [data-quick-action="invite"]').click()`);
  await sleep(420);
  const toast = await harness.evaluate(`document.querySelector('#wb-toast')?.innerText || ''`);
  const expectUrl = `https://wanqing.wang/office-lab/work-buddy/?from=${expectId}`;
  assert.ok(
    toast.includes('合拍链接') || toast.includes(`/work-buddy/?from=${expectId}`) || toast.includes(expectUrl),
    `邀请合拍未触发有效反馈：${toast}`,
  );

  // 海报（带 ?from=）双平台实测
  await harness.evaluate(`document.querySelector('#wb-download').click()`);
  const momentsUrl = await harness.evaluate(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<160;i++){const im=document.querySelector('.poster-modal:not([hidden]) img');if(im&&im.src&&im.src.startsWith('data:image'))return im.src;await sleep(80);}return '';})()`);
  const moments = decodePngDataUrl(momentsUrl);
  assert.ok(moments, '朋友圈带码海报未生成');
  assert.equal(moments.width, 1080, '带码海报应为 1080 宽');
  assert.ok(moments.height <= 1600, `带码海报高 ${moments.height} 超过 1600`);
  assert.ok(moments.bytes <= 350 * 1024, `带码海报 ${(moments.bytes / 1024).toFixed(1)}KB 超过 350KB`);
  assert.ok(checkPngOpaque(moments.buffer), '带码海报存在透明像素');
  const qr = decodeQrFromPngBuffer(moments.buffer);
  assert.equal(qr, expectUrl, '带码 QR 应指向带 from 的寻搭启事');

  await harness.evaluate(`document.querySelector('.poster-modal:not([hidden]) [data-poster-platform="xhs"]').click()`);
  const xhsUrl = await harness.evaluate(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const before=document.querySelector('.poster-modal:not([hidden]) img').src;for(let i=0;i<160;i++){const im=document.querySelector('.poster-modal:not([hidden]) img');if(im&&im.src&&im.src!==before)return im.src;await sleep(80);}return '';})()`);
  const xhs = decodePngDataUrl(xhsUrl);
  assert.ok(xhs, '小红书纯净版未生成');
  assert.equal(xhs.width, 1080);
  assert.ok(xhs.height <= 1600, `纯净版高 ${xhs.height} 超过 1600`);
  assert.ok(xhs.bytes <= 350 * 1024, `纯净版 ${(xhs.bytes / 1024).toFixed(1)}KB 超过 350KB`);
  assert.ok(checkPngOpaque(xhs.buffer), '纯净版存在透明像素');
  await harness.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
  await sleep(250);

  // 320px 窄屏无横向溢出
  await harness.setViewport(320, 720);
  await sleep(260);
  const narrow = await harness.evaluate(`({scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth})`);
  assert.ok(narrow.scrollW <= narrow.clientW + 1, `320 宽结果页横向溢出：${narrow.scrollW}/${narrow.clientW}`);

  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  console.log(
    `校验通过：15 组双人搭子合拍（含同款）与 ?from 解锁正常；封面邀请提示 + 选项反馈点击跳过生效；390×844 首屏可见人设与三快捷动作；带码海报 ${(moments.bytes / 1024).toFixed(1)}KB（${moments.width}×${moments.height}）、纯净版 ${(xhs.bytes / 1024).toFixed(1)}KB，真 QR → from=${expectId}。`,
  );
} finally {
  await harness.close();
}