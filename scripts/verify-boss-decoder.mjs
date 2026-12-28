#!/usr/bin/env node
/**
 * 校验《老板话术听译器》B 级逆袭升级：
 * - 穷举 4⁵ = 1024 条作答路径：5 种段位全部可达、路径计数与内置稀有度一致；
 * - 5 种段位两两组合（含同段位）15 组全部手写双人反画饼默契对比文案且对称；
 * - ?from= 解析、邀请链接兼容 BASE_PATH、稀有度口径与文案；
 * - 浏览器实测（390×700 / 390×844 / 320×720）：
 *   封面挑战来信不影响开测、结果首屏三快捷动作与核心结论/稀有度可见、
 *   双人对比卡解锁、邀请链接反馈、双平台海报（1080 宽、≤1600 高、≤350KB、不透明、真 QR 含 ?from=）、
 *   320px 零横向溢出、运行期零报错、免责声明保留。
 *
 * 运行：node scripts/verify-boss-decoder.mjs
 * 依赖：本地 Chrome/Chromium，python3（PIL + opencv-python）。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bossDecoder } from '../src/data/quizzes/boss-decoder.ts';
import {
  BOSS_DUO_ENTRY_COUNT,
  BOSS_DUO_PAIR_COUNT,
  BOSS_PATH_TOTAL,
  BOSS_RARITY_COUNTS,
  BOSS_RESULT_GRADES,
  BOSS_RESULT_ORDER,
  BOSS_RESULT_TITLES,
  bossRarityPercent,
  bossRarityView,
  buildBossInviteUrl,
  getBossDuo,
  getBossDuoView,
  parseFromBoss,
} from '../src/lib/boss-decoder-duo.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const quizEngineSource = readFileSync(join(root, 'src/scripts/quiz-engine.ts'), 'utf8');
const resultCardsSource = readFileSync(join(root, 'src/lib/quiz-engine/result-cards.ts'), 'utf8');
const exportCanvasSource = readFileSync(join(root, 'src/lib/quiz-engine/export-canvas.ts'), 'utf8');
const quizSource = readFileSync(join(root, 'src/data/quizzes/boss-decoder.ts'), 'utf8');
const LEGAL = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

/* ---------- 1. 5 种段位与 1024 条路径穷举 ---------- */
assert.equal(bossDecoder.results.length, 5, '应有 5 种反画饼段位');
assert.equal(BOSS_RESULT_ORDER.length, 5, '合拍表应覆盖 5 种段位');
for (const id of BOSS_RESULT_ORDER) {
  const r = bossDecoder.results.find((item) => item.id === id);
  assert.ok(r, `结果表缺少 ${id}`);
  assert.equal(BOSS_RESULT_TITLES[id], r.title, `合拍标题与结果标题不一致：${id}`);
  assert.equal(BOSS_RESULT_GRADES[id], r.grade, `合拍等级与结果等级不一致：${id}`);
}
const pathCounts = Object.fromEntries(BOSS_RESULT_ORDER.map((id) => [id, 0]));
const total = 4 ** 5;
assert.equal(total, BOSS_PATH_TOTAL, '路径总数应为 1024');
const asked = [0, 0, 0, 0, 0];
for (let code = 0; code < total; code += 1) {
  let rest = code;
  for (let i = 4; i >= 0; i -= 1) {
    asked[i] = rest % 4;
    rest = Math.floor(rest / 4);
  }
  pathCounts[bossDecoder.resolve([...asked])] += 1;
}
for (const id of BOSS_RESULT_ORDER) {
  assert.equal(pathCounts[id], BOSS_RARITY_COUNTS[id], `${id} 路径计数与内置稀有度不一致`);
  assert.ok(pathCounts[id] > 0, `${id} 不可达`);
  const pct = bossRarityPercent(id);
  assert.ok(pct > 0 && pct < 50, `${id} 占比异常：${pct}%`);
  const view = bossRarityView(id);
  assert.equal(view.percent, pct);
  assert.equal(view.percentText, `${pct.toFixed(1)}%`);
  assert.ok(view.label.includes(`${pct.toFixed(1)}%`) && view.label.includes('全站约'), `稀有度文案异常：${id}`);
  assert.ok(view.note.includes('1024') && view.note.includes('非人群抽样'), `稀有度口径缺失：${id}`);
  assert.ok(view.short.length >= 4 && view.method.includes('1024'), `稀有度短文案异常：${id}`);
  assert.ok(view.footerNote.includes(pct.toFixed(1)), `海报 footerNote 异常：${id}`);
}
const countSum = Object.values(BOSS_RARITY_COUNTS).reduce((a, b) => a + b, 0);
assert.equal(countSum, BOSS_PATH_TOTAL, '5 种段位路径计数之和应等于 1024');
assert.equal(bossRarityPercent('immune'), 0.9, 'SSS 级满级清醒路线占比应为 0.9%');
assert.equal(bossRarityView('immune').tier, '极稀有');

/* ---------- 2. 双人反画饼默契矩阵与文案 ---------- */
assert.equal(BOSS_DUO_ENTRY_COUNT, 15, '应手写全部 15 组双人对比文案');
assert.equal(BOSS_DUO_PAIR_COUNT, 15, '5 种段位两两组合（含同段位）应为 15 组');
assert.equal(parseFromBoss('immune'), 'immune');
assert.equal(parseFromBoss('  TRANSLATOR '), 'translator');
assert.equal(parseFromBoss('half-awake'), 'half-awake');
assert.equal(parseFromBoss('nope'), null);
assert.equal(parseFromBoss(null), null);
assert.equal(
  buildBossInviteUrl('https://wanqing.wang', '/office-lab', 'translator'),
  'https://wanqing.wang/office-lab/boss-decoder/?from=translator',
);
assert.equal(
  buildBossInviteUrl('https://wanqing.wang/', '/office-lab/', 'immune'),
  'https://wanqing.wang/office-lab/boss-decoder/?from=immune',
  '尾部斜杠不应产生双斜杠',
);
for (const id of BOSS_RESULT_ORDER) {
  const url = buildBossInviteUrl('https://wanqing.wang', '/office-lab', id);
  assert.equal(parseFromBoss(new URL(url).searchParams.get('from')), id, '邀请链接应能被自己解析');
}
const seenLabels = new Set();
for (const a of BOSS_RESULT_ORDER) {
  for (const b of BOSS_RESULT_ORDER) {
    const report = getBossDuo(a, b);
    assert.ok(report, `缺少双人组合：${a} × ${b}`);
    assert.ok(report.score >= 40 && report.score <= 98, `默契指数异常：${a}+${b}=${report.score}`);
    assert.ok(report.label.length >= 4, `缺少关系标签：${a}+${b}`);
    assert.ok(report.headline.length >= 5, `合拍标题过短：${a}+${b}`);
    assert.ok(report.comment.length >= 20, `合拍点评过短：${a}+${b}`);
    assert.ok(report.tip.length >= 10, `合拍建议过短：${a}+${b}`);
    assert.equal(report.myTitle, BOSS_RESULT_TITLES[a]);
    assert.equal(report.otherTitle, BOSS_RESULT_TITLES[b]);
    assert.equal(report.myGrade, BOSS_RESULT_GRADES[a]);
    assert.equal(report.otherGrade, BOSS_RESULT_GRADES[b]);
    const mirrored = getBossDuo(b, a);
    assert.equal(report.score, mirrored.score, `默契指数应对称：${a} × ${b}`);
    assert.equal(report.label, mirrored.label, `关系标签应对称：${a} × ${b}`);
    assert.equal(report.comment, mirrored.comment, `合拍点评应对称：${a} × ${b}`);
    assert.equal(report.tip, mirrored.tip, `合拍建议应对称：${a} × ${b}`);
    assert.equal(mirrored.myTitle, report.otherTitle);
    assert.equal(mirrored.otherTitle, report.myTitle);
    seenLabels.add(report.label);
  }
}
for (const label of ['联手拆饼双雄', '清醒搭子', '一个画一个吃']) {
  assert.ok(seenLabels.has(label), `双人关系标签缺少示例：${label}`);
}
assert.deepEqual(getBossDuoView('immune', 'translator'), {
  score: 93,
  label: '联手拆饼双雄',
  headline: '一个按锅盖，一个做字幕',
  comment: getBossDuo('immune', 'translator').comment,
  tip: getBossDuo('immune', 'translator').tip,
  myTitle: '反画饼满级选手',
  myGrade: 'SSS 级',
  otherTitle: '潜台词听译官',
  otherGrade: 'S 级',
});
assert.equal(getBossDuo('bad', 'immune'), null);

/* ---------- 3. 静态接线与合规检查 ---------- */
for (const token of [
  'qz-cover-invite',
  'qz-duo',
  'qz-invite',
  'data-quick-invite',
  'duo.bannerText',
  'duo.buildInviteUrl',
  'duo.getReport',
  'definition.rarity',
]) {
  assert.ok(quizEngineSource.includes(token), `quiz-engine.ts 缺少接线：${token}`);
}
for (const token of ['qz-rarity', 'p.rarity', 'qz-cert-rarity']) {
  assert.ok(resultCardsSource.includes(token), `result-cards.ts 缺少稀有度展示：${token}`);
}
for (const token of ['LEGAL_DISCLAIMER', 'p.rarity', 'from: payload.from', 'footerNote']) {
  assert.ok(exportCanvasSource.includes(token), `export-canvas.ts 缺少导出接线：${token}`);
}
for (const token of ['parseFromBoss', 'getBossDuoView', 'bossRarityView', 'buildBossInviteUrl']) {
  assert.ok(quizSource.includes(token), `boss-decoder.ts 缺少配置：${token}`);
}

/* ---------- 4. 浏览器实测 ---------- */
const harness = await launchHarness({ width: 390, height: 844 });
const sleep = (ms) => harness.sleep(ms);

async function playQuiz(choiceIndex) {
  await harness.evaluate(`document.querySelector('#qz-start').click()`);
  await sleep(160);
  for (let i = 0; i < 5; i += 1) {
    await harness.evaluate(`document.querySelector('#qz-decode').click()`);
    await sleep(140);
    await harness.evaluate(`document.querySelector('.qz-im-option[data-choice="${choiceIndex}"]').click()`);
    await sleep(140);
    await harness.evaluate(`document.querySelector('#qz-im-next').click()`);
    await sleep(180);
  }
  await sleep(450);
}

try {
  /* 4a. 封面挑战来信（390×700）+ 不影响开测 */
  await harness.setViewport(390, 700);
  await harness.goto('boss-decoder/?from=translator');
  await sleep(260);
  const cover = await harness.evaluate(`(()=>{
    const invite=document.querySelector('#qz-cover-invite');
    const start=document.querySelector('#qz-start');
    const r=start?start.getBoundingClientRect():null;
    return {
      inviteText: invite ? invite.innerText.trim() : '',
      inviteVisible: Boolean(invite && invite.getBoundingClientRect().height > 0),
      ctaTop: r ? Math.round(r.top) : null,
      ctaBottom: r ? Math.round(r.bottom) : null,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(
    cover.inviteVisible &&
      cover.inviteText.includes('反画饼段位挑战') &&
      cover.inviteText.includes('潜台词听译官') &&
      cover.inviteText.includes('谁更清醒'),
    `?from= 封面挑战来信缺失或文案不符：${cover.inviteText}`,
  );
  assert.ok(cover.ctaBottom !== null && cover.ctaBottom <= 700, `390×700 封面开始按钮越界：${cover.ctaTop}-${cover.ctaBottom}`);
  assert.ok(cover.scrollW <= cover.clientW + 1, `390 封面横向溢出：${cover.scrollW}/${cover.clientW}`);

  // 320×700 封面 + 首题无溢出
  await harness.setViewport(320, 700);
  await sleep(160);
  const cover320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(cover320.scrollW <= cover320.clientW + 1, `320 封面横向溢出：${cover320.scrollW}/${cover320.clientW}`);
  await harness.evaluate(`document.querySelector('#qz-start').click()`);
  await sleep(160);
  const quiz320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(quiz320.scrollW <= quiz320.clientW + 1, `320 首题横向溢出：${quiz320.scrollW}/${quiz320.clientW}`);

  /* 4b. 完整通关：?from=translator，全选第 3 项 → SSS 级满级清醒路线（0.9%） */
  await harness.setViewport(390, 844);
  await harness.goto('boss-decoder/?from=translator');
  await sleep(260);
  await playQuiz(2);

  const result = await harness.evaluate(`(()=>{
    const isVis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden]');};
    const rect=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height)};};
    const quick=document.querySelector('.result-quickbar');
    const duo=document.querySelector('#qz-duo');
    const rarity=document.querySelector('#qz-rarity');
    const title=document.querySelector('.qz-cert-title');
    const quickButtons=quick?[...quick.querySelectorAll('button')].map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)})):[];
    const visibleButtons=[...document.querySelectorAll('button')].filter(isVis).map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)}));
    return {
      bodyText: document.body.innerText,
      quickText: quick ? quick.innerText.replace(/\\s+/g,' ').trim() : '',
      quickButtons,
      title: rect(title),
      titleText: title ? title.innerText.trim() : '',
      duoHidden: !duo || !isVis(duo),
      duoText: duo ? duo.innerText.replace(/\\s+/g,' ').trim() : '',
      rarityText: rarity ? rarity.innerText.replace(/\\s+/g,' ').trim() : '',
      rarityRect: rect(rarity),
      caption: document.querySelector('#qz-caption')?.innerText || '',
      saveRect: rect(document.querySelector('#qz-save')),
      copyRect: rect(document.querySelector('#qz-copy')),
      inviteRect: rect(document.querySelector('#qz-invite')),
      visibleButtons,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);

  assert.equal(result.titleText, '反画饼满级选手', `通关结果应为 SSS 级满级选手，实际：${result.titleText}`);
  assert.ok(result.title && result.title.bottom <= 844, `390×844 首屏看不到核心结论：${JSON.stringify(result.title)}`);
  assert.ok(result.quickButtons.length === 3, `首屏快捷动作应为 3 个，实际 ${result.quickButtons.length}`);
  assert.ok(
    result.quickText.includes('保存海报') && result.quickText.includes('复制配文') && result.quickText.includes('邀请反画饼'),
    `首屏快捷动作文案不符：${result.quickText}`,
  );
  assert.ok(result.quickButtons.every((b) => b.bottom <= 844), `三快捷动作应位于 390×844 首屏：${JSON.stringify(result.quickButtons)}`);
  assert.ok(result.quickButtons.every((b) => b.height >= 48), `快捷动作触控热区应 ≥48px：${JSON.stringify(result.quickButtons)}`);
  assert.ok(result.saveRect && result.saveRect.height >= 48 && result.copyRect.height >= 48 && result.inviteRect.height >= 48, '结果操作按钮触控热区应 ≥48px');
  assert.equal(result.duoHidden, false, '?from= 应解锁双人反画饼默契对比卡');
  for (const token of ['联手拆饼双雄', '反画饼满级选手', '潜台词听译官', 'SSS 级', 'S 级', '93', '一个按锅盖，一个做字幕']) {
    assert.ok(result.duoText.includes(token), `双人对比卡缺少内容：${token} | ${result.duoText}`);
  }
  for (const token of ['反画饼稀有度', '极稀有', '0.9%', '满级清醒路线', '1024']) {
    assert.ok(result.rarityText.includes(token), `结果页稀有度缺少内容：${token} | ${result.rarityText}`);
  }
  assert.ok(result.rarityRect && result.rarityRect.top >= 0 && result.rarityRect.bottom <= 844, `结果页稀有度应在首屏可见：${JSON.stringify(result.rarityRect)}`);
  assert.ok(result.caption.includes('双人反画饼默契') && result.caption.includes('联手拆饼双雄') && result.caption.includes('反画饼稀有度'), '配文预览应包含双人对比与稀有度');
  assert.ok(result.bodyText.includes(LEGAL), '结果页应保留统一免责声明');
  assert.ok(result.scrollW <= result.clientW + 1, `390 结果页横向溢出：${result.scrollW}/${result.clientW}`);
  assert.ok(result.visibleButtons.filter((b) => b.width !== 0).every((b) => b.height >= 44), '可见按钮高度异常');

  // 邀请按钮：复制带 ?from=<我的结果> 的挑战链接
  await harness.evaluate(`document.querySelector('.result-quickbar [data-quick-action="invite"]').click()`);
  await sleep(420);
  const inviteFeedback = await harness.evaluate(`({
    toast: document.querySelector('#qz-toast')?.innerText || '',
    label: document.querySelector('#qz-invite-label')?.innerText || '',
  })`);
  assert.ok(
    inviteFeedback.toast.includes('/boss-decoder/?from=immune') ||
      inviteFeedback.toast.includes('反画饼挑战链接已复制'),
    `邀请按钮未触发有效反馈：${JSON.stringify(inviteFeedback)}`,
  );

  // 双平台海报导出与真 QR 解码
  await harness.evaluate(`document.querySelector('#qz-save').click()`);
  const momentsUrl = await harness.evaluate(`(async()=>{
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    for(let i=0;i<160;i++){
      const m=[...document.querySelectorAll('.poster-modal, [id$="-poster-modal"]')].find(el=>!el.hidden&&getComputedStyle(el).display!=='none');
      const im=m?m.querySelector('img'):null;
      if(im&&im.src&&im.src.startsWith('data:image')) return im.src;
      await sleep(80);
    }
    return '';
  })()`);
  const moments = decodePngDataUrl(momentsUrl);
  assert.ok(moments, '朋友圈带码海报未生成');
  assert.equal(moments.width, 1080, '带码海报宽度应为 1080');
  assert.ok(moments.height <= 1600, `带码海报高 ${moments.height} > 1600`);
  assert.ok(moments.bytes <= 350 * 1024, `带码海报 ${(moments.bytes / 1024).toFixed(1)}KB > 350KB`);
  assert.ok(checkPngOpaque(moments.buffer), '带码海报存在透明像素');
  const qr = decodeQrFromPngBuffer(moments.buffer);
  assert.equal(qr, 'https://wanqing.wang/office-lab/boss-decoder/?from=immune', `真 QR 目标异常：${qr}`);

  await harness.evaluate(`(()=>{
    const tab=[...document.querySelectorAll('[data-poster-platform="xhs"], [data-platform="xhs"]')].find(el=>el.getBoundingClientRect().width>0);
    if(tab) tab.click();
  })()`);
  const xhsUrl = await harness.evaluate(`(async()=>{
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const before=${JSON.stringify(momentsUrl)};
    for(let i=0;i<160;i++){
      const m=[...document.querySelectorAll('.poster-modal, [id$="-poster-modal"]')].find(el=>!el.hidden&&getComputedStyle(el).display!=='none');
      const im=m?m.querySelector('img'):null;
      if(im&&im.src&&im.src.startsWith('data:image')&&im.src!==before) return im.src;
      await sleep(80);
    }
    return '';
  })()`);
  const xhs = decodePngDataUrl(xhsUrl);
  assert.ok(xhs, '小红书纯净版未生成');
  assert.equal(xhs.width, 1080, '纯净版宽度应为 1080');
  assert.ok(xhs.height <= 1600, `纯净版高 ${xhs.height} > 1600`);
  assert.ok(xhs.bytes <= 350 * 1024, `纯净版 ${(xhs.bytes / 1024).toFixed(1)}KB > 350KB`);
  assert.ok(checkPngOpaque(xhs.buffer), '纯净版存在透明像素');
  await harness.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
  await sleep(240);

  // 320px 结果页零溢出
  await harness.setViewport(320, 720);
  await sleep(200);
  const res320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(res320.scrollW <= res320.clientW + 1, `320 结果页横向溢出：${res320.scrollW}/${res320.clientW}`);

  /* 4c. 无有效 from：不显示挑战来信与双人卡，稀有度仍展示 */
  await harness.setViewport(390, 844);
  await harness.goto('boss-decoder/?from=invalid');
  await sleep(240);
  const noFromCover = await harness.evaluate(`document.querySelector('#qz-cover-invite')?.innerText || ''`);
  assert.equal(noFromCover, '', '非法 ?from= 不应显示挑战来信');
  await playQuiz(0);
  const noFromResult = await harness.evaluate(`(()=>{
    const duo=document.querySelector('#qz-duo');
    const rarity=document.querySelector('#qz-rarity');
    return {
      duo: duo ? duo.innerText.trim() : '',
      rarity: rarity ? rarity.innerText.replace(/\\s+/g,' ').trim() : '',
      title: document.querySelector('.qz-cert-title')?.innerText.trim() || '',
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.equal(noFromResult.title, '画饼品鉴萌新', '全选 A 应得到 C 级画饼品鉴萌新');
  assert.equal(noFromResult.duo, '', '无有效 ?from= 时不应展示双人对比卡');
  assert.ok(noFromResult.rarity.includes('7.1%') && noFromResult.rarity.includes('1024'), `无 from 时仍应展示稀有度：${noFromResult.rarity}`);
  assert.ok(noFromResult.scrollW <= noFromResult.clientW + 1, '无 from 结果页横向溢出');

  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  console.log(
    `校验通过：5 种段位全部可达（4⁵ = 1024 条路径；${BOSS_RESULT_ORDER.map((id) => `${BOSS_RESULT_TITLES[id]} ${bossRarityPercent(id)}%`).join(' / ')}）；15 组双人反画饼默契文案手写且对称；?from= 挑战来信、双人对比卡、稀有度标签、邀请链接、三快捷首屏与双平台海报（1080 宽、≤350KB、不透明、真 QR 带 from）全部通过。`,
  );
} finally {
  await harness.close();
}
