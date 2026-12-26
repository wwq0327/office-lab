#!/usr/bin/env node
/**
 * Wave 4 专项验收：
 * 1) 首页三段式金字塔编排（S 5 / A 8 / B 8 默认折叠）；
 * 2) 390×844 手机首屏完整可见 S1 王牌大卡与 CTA，默认总高度 ≤ 5200px；
 * 3) 4 大分类筛选计数准确（合计 21 场），筛选时自动展开 B 级，回「全部」恢复折叠；
 * 4) B 级手动展开/收起正常；
 * 5) 首页在 320 / 390 / 768 / 1440 全宽 0 横向溢出；
 * 6) B 级体验补齐验收（boss-decoder 返回+跳过、survive-ep 返回、company-fit 返回+跳过+CTA、
 *    hidden-talent 去商标+盲点提醒、friday-escape 390×700 CTA、comm-style 320px 绝对 0 溢出）。
 *
 * 运行：node scripts/verify-wave4-home.mjs
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { launchHarness } from './lib/cdp-harness.mjs';

const harness = await launchHarness({ width: 390, height: 844 });
const sleep = (ms) => harness.sleep(ms);
const metrics = {};

try {
  /* ---------- 1. 首页 390×844 默认态 ---------- */
  await harness.goto('');
  await sleep(260);
  const home390 = await harness.evaluate(`(()=>{
    const hero = document.querySelector('.site-card--hero');
    const heroRect = hero ? hero.getBoundingClientRect() : null;
    const cta = hero?.querySelector('.site-cta')?.getBoundingClientRect() ?? null;
    const sCards = [...document.querySelectorAll('.site-card[data-tier="S"]')];
    const aCards = [...document.querySelectorAll('.site-card[data-tier="A"]')];
    const bCards = [...document.querySelectorAll('.site-card[data-tier="B"]')];
    const bBoard = document.querySelector('#b-board');
    return {
      sCount: sCards.length,
      aCount: aCards.length,
      bCount: bCards.length,
      sSlugs: sCards.map(c => c.dataset.slug),
      bHiddenDefault: Boolean(bBoard?.hidden),
      heroSlug: hero?.dataset.slug || '',
      heroTop: heroRect ? Math.round(heroRect.top) : null,
      heroBottom: heroRect ? Math.round(heroRect.bottom) : null,
      ctaBottom: cta ? Math.round(cta.bottom) : null,
      scrollH: document.documentElement.scrollHeight,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.equal(home390.sCount, 5, '王牌区应有 5 张 S 级卡片');
  assert.equal(home390.aCount, 8, '口碑精选区应有 8 张 A 级卡片');
  assert.equal(home390.bCount, 8, '实验室区应有 8 张 B 级卡片');
  assert.deepEqual(home390.sSlugs, ['work-badge', 'banwei-lab', 'office-animal', 'crazy-style', 'monday-vibe']);
  assert.equal(home390.heroSlug, 'work-badge', '首屏首推应为 work-badge（非 boss-decoder）');
  assert.equal(home390.bHiddenDefault, true, 'B 级默认应折叠');
  assert.ok(home390.heroBottom !== null && home390.heroBottom <= 844, `390×844 首屏未完整显示 S1 大卡 (bottom=${home390.heroBottom})`);
  assert.ok(home390.ctaBottom !== null && home390.ctaBottom <= 844, `390×844 首屏未显示 S1 CTA (bottom=${home390.ctaBottom})`);
  assert.ok(home390.scrollH <= 5200, `首页默认高度 ${home390.scrollH}px 超过 5200px 目标`);
  assert.equal(home390.scrollW, home390.clientW, `首页 390px 横向溢出 ${home390.scrollW}/${home390.clientW}`);

  /* ---------- 2. B 级手动展开 / 收起 ---------- */
  await harness.evaluate(`document.querySelector('#b-toggle').click()`);
  await sleep(120);
  const bExpanded = await harness.evaluate(`({
    hidden: document.querySelector('#b-board').hidden,
    expanded: document.querySelector('#b-toggle').getAttribute('aria-expanded'),
    scrollH: document.documentElement.scrollHeight,
  })`);
  assert.equal(bExpanded.hidden, false, '点击展开后应显示 B 级列表');
  assert.equal(bExpanded.expanded, 'true');
  await harness.evaluate(`document.querySelector('#b-toggle').click()`);
  await sleep(120);
  assert.equal(await harness.evaluate(`document.querySelector('#b-board').hidden`), true, '再次点击应收起 B 级');

  /* ---------- 3. 分类筛选（4 分类合计 21 场） ---------- */
  let filterTotal = 0;
  const filterCounts = {};
  for (const cat of ['职场生存', '情绪续航', '天赋搞钱', '社交搭子']) {
    await harness.evaluate(`document.querySelector('.filter-btn[data-filter="${cat}"]').click()`);
    await sleep(100);
    const st = await harness.evaluate(`(()=>{
      const vis = [...document.querySelectorAll('.site-card')].filter(c => !c.hidden && !c.closest('[hidden]'));
      const bVis = [...document.querySelectorAll('.site-card[data-tier="B"]')].filter(c => !c.hidden);
      return { count: vis.length, bCount: bVis.length, bHidden: document.querySelector('#b-board').hidden };
    })()`);
    assert.ok(st.count > 0, `分类 ${cat} 结果为空`);
    if (st.bCount > 0) assert.equal(st.bHidden, false, `按分类 ${cat} 筛选时 B 级应自动展开`);
    filterCounts[cat] = st.count;
    filterTotal += st.count;
  }
  assert.equal(filterTotal, 21, `4 大分类筛选总数应为 21，实际 ${filterTotal}`);
  await harness.evaluate(`document.querySelector('.filter-btn[data-filter="全部"]').click()`);
  await sleep(100);
  assert.equal(await harness.evaluate(`document.querySelector('#b-board').hidden`), true, '切回全部后 B 级应恢复折叠');

  /* ---------- 4. 首页四宽度（320 / 390 / 768 / 1440）绝对 0 溢出 ---------- */
  const widths = {};
  for (const [w, h] of [[320, 700], [390, 844], [768, 1024], [1440, 900]]) {
    await harness.setViewport(w, h);
    await sleep(160);
    const dim = await harness.evaluate(`({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      scrollH: document.documentElement.scrollHeight,
    })`);
    assert.equal(dim.scrollW, dim.clientW, `首页 ${w}px 横向溢出：${dim.scrollW}/${dim.clientW}`);
    widths[w] = dim;
  }
  metrics.home = { ...home390, expandedScrollH: bExpanded.scrollH, filterCounts, widths };

  /* ---------- 5. B 级 8 测补齐 + comm-style 320px 绝对 0 溢出 ---------- */
  // 5a. boss-decoder 返回上一题 + 跳过听译
  await harness.setViewport(390, 844);
  await harness.goto('boss-decoder/');
  await sleep(200);
  await harness.evaluate(`document.querySelector('#qz-start').click()`);
  await sleep(150);
  await harness.evaluate(`document.querySelector('#qz-decode').click()`);
  await sleep(30);
  await harness.evaluate(`document.querySelector('#qz-decoder').click()`);
  await sleep(120);
  assert.equal(await harness.evaluate(`document.querySelector('#qz-im-dock').hidden`), false, 'boss-decoder 点击跳过听译应立刻展示选项');
  await harness.evaluate(`document.querySelector('.qz-im-option').click()`);
  await sleep(120);
  await harness.evaluate(`document.querySelector('#qz-im-next').click()`);
  await sleep(150);
  assert.ok(await harness.evaluate(`document.querySelector('.qz-progress-label').innerText.includes('2')`), 'boss-decoder 应进入第 2 幕');
  await harness.evaluate(`document.querySelector('#qz-im-back').click()`);
  await sleep(150);
  assert.ok(await harness.evaluate(`document.querySelector('.qz-progress-label').innerText.includes('1')`), 'boss-decoder 返回上一题应回到第 1 幕');

  // 5b. survive-ep 返回上一幕
  await harness.goto('survive-ep/');
  await sleep(200);
  await harness.evaluate(`document.querySelector('#ep-start').click()`);
  await sleep(150);
  await harness.evaluate(`document.querySelectorAll('.scene-choice')[1].click()`);
  await sleep(150);
  await harness.evaluate(`document.querySelector('#ep-next').click()`);
  await sleep(150);
  assert.equal(await harness.evaluate(`document.querySelector('#ep-current').innerText`), '2', 'survive-ep 应进入第 2 集');
  await harness.evaluate(`document.querySelector('#ep-back').click()`);
  await sleep(150);
  assert.equal(await harness.evaluate(`document.querySelector('#ep-current').innerText`), '1', 'survive-ep 返回上一幕应回到第 1 集');

  // 5c. company-fit 390×700 CTA + 返回上一题 + 点击跳过
  await harness.setViewport(390, 700);
  await harness.goto('company-fit/');
  await sleep(200);
  const fitCta = await harness.evaluate(`(()=>{const r=document.querySelector('#fit-start').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)};})()`);
  assert.ok(fitCta.bottom <= 700, `company-fit 390×700 CTA 越界：${fitCta.top}-${fitCta.bottom}`);
  await harness.evaluate(`document.querySelector('#fit-start').click()`);
  await sleep(150);
  await harness.evaluate(`document.querySelector('#q-card-a').click()`);
  await sleep(60);
  await harness.evaluate(`document.querySelector('#q-comment').click()`);
  await sleep(220);
  assert.equal(await harness.evaluate(`document.querySelector('#q-current').innerText`), '2', 'company-fit 点击反馈应跳过进入第 2 题');
  await harness.evaluate(`document.querySelector('#fit-back').click()`);
  await sleep(150);
  assert.equal(await harness.evaluate(`document.querySelector('#q-current').innerText`), '1', 'company-fit 返回上一题应回到第 1 题');

  // 5d. hidden-talent 无盖洛普 + 盲点提醒
  await harness.setViewport(390, 844);
  await harness.goto('hidden-talent/');
  await sleep(200);
  const htBody = await harness.evaluate(`document.title + ' ' + document.body.innerText`);
  assert.ok(!htBody.includes('盖洛普'), 'hidden-talent 页面不应再出现「盖洛普」商标表述');
  await harness.evaluate(`document.querySelector('#ht-start').click()`);
  await sleep(180);
  for (let i = 0; i < 5; i += 1) {
    await harness.evaluate(`document.querySelector('#ht-opt-0').click()`);
    await sleep(780);
  }
  await harness.evaluate(`document.querySelector('.ht-ace').click()`);
  await sleep(100);
  await harness.evaluate(`document.querySelector('#ht-confirm').click()`);
  await sleep(250);
  const htBlind = await harness.evaluate(`document.querySelector('#ht-blindspot')?.innerText.trim() || ''`);
  assert.ok(htBlind.length >= 16, `hidden-talent 结果缺少盲点提醒：${htBlind}`);

  // 5e. friday-escape 390×700 CTA 可见
  await harness.setViewport(390, 700);
  await harness.goto('friday-escape/');
  await sleep(200);
  const feCta = await harness.evaluate(`(()=>{const r=document.querySelector('#fe-start').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)};})()`);
  assert.ok(feCta.bottom <= 700, `friday-escape 390×700 CTA 越界：${feCta.top}-${feCta.bottom}`);

  // 5f. comm-style 320px 结果页绝对 0 溢出
  await harness.setViewport(390, 844);
  await harness.goto('comm-style/?from=straight');
  await sleep(200);
  await harness.evaluate(`document.querySelector('#cm-start').click()`);
  await sleep(150);
  for (let i = 0; i < 5; i += 1) {
    await harness.evaluate(`document.querySelector('#cm-opt-0').click()`);
    await sleep(100);
    await harness.evaluate(`document.querySelector('#cm-fb-note')?.click()`);
    await sleep(150);
  }
  await sleep(250);
  await harness.setViewport(320, 700);
  await sleep(200);
  const cm320 = await harness.evaluate(`({scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth})`);
  assert.equal(cm320.scrollW, cm320.clientW, `comm-style 320px 结果页仍有溢出：${cm320.scrollW}/${cm320.clientW}`);

  assert.equal(harness.pageErrors.length, 0, `运行期异常：${harness.pageErrors.join(' | ')}`);
  metrics.bTierChecks = { fitCta, feCta, htBlind, cm320 };
  writeFileSync('/tmp/wave4-home-metrics.json', JSON.stringify(metrics, null, 2));
  console.log(
    `Wave 4 首页与 B 级验收全部通过！首页 390×844 默认高度 ${home390.scrollH}px（展开后 ${bExpanded.scrollH}px），首屏 S1 大卡 ${home390.heroTop}-${home390.heroBottom}px（CTA 底 ${home390.ctaBottom}px），320/390/768/1440 全宽 0 溢出，comm-style 320px 绝对 0 溢出。`,
  );
} finally {
  await harness.close();
}
