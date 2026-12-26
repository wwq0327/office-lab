/**
 * 穷举《周五 17:55 逃生模拟器》3⁵ = 243 条作答路径，
 * 验证 5 种逃生结局全部可达、分布健康、17:58 提前被抓彩蛋与状态回滚规则合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-friday-escape.mjs
 */
import assert from 'node:assert/strict';
import {
  CLOCKS,
  EARLY_FAIL_AFTER,
  EARLY_FAIL_THRESHOLD,
  ESCAPE_CAPTION_HASHTAGS,
  ESCAPE_RESULT_SCIENCE,
  ESCAPE_SCIENCE_NOTE,
  ESCAPE_SHARE_URL,
  OPTION_COUNT,
  RESULTS,
  RESULT_ORDER,
  SCENES,
  SCENE_COUNT,
  START_STEALTH,
  CAUGHT_STAMP,
  formatClockOut,
  getResult,
  getScene,
  isEarlyCaught,
  liveForChoices,
  rewindTargetFor,
  sanitizePick,
  scoreEscape,
  serialForPicks,
} from '../src/lib/friday-escape-core.ts';
import { ESCAPE_PALETTE, exitManSvg } from '../src/lib/friday-escape-art.ts';
import { LEGAL_DISCLAIMER, SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 5, '应有 5 幕倒计时逃生');
assert.equal(OPTION_COUNT, 3, '每幕应有 3 个选项');
assert.equal(RESULTS.length, 5, '应有 5 种逃生结局');
assert.deepEqual(
  SCENES.map((scene) => scene.time),
  ['17:55', '17:56', '17:57', '17:58', '17:59'],
  '5 幕分钟刻度应与立项一致',
);
assert.deepEqual([...CLOCKS], ['17:55', '17:56', '17:57', '17:58', '17:59', '18:00']);
assert.deepEqual(
  RESULTS.map((result) => result.title),
  ['丝滑隐身战神', '体面收尾大师', '影帝级演技撤退', '极限压哨卡点王', '17:58 被抓回工位烈士'],
  '5 种逃生称号应与立项一致',
);
assert.deepEqual(RESULTS.map((result) => result.id), [...RESULT_ORDER]);
assert.equal(getScene(0), SCENES[0]);
assert.equal(getResult('caught'), RESULTS[4]);
assert.equal(START_STEALTH, 40);
assert.equal(EARLY_FAIL_AFTER, 3);
assert.equal(EARLY_FAIL_THRESHOLD, 4);

/* ---------- 文案极简约束 ---------- */
const allTexts = new Set();
const allNotes = new Set();
SCENES.forEach((scene, index) => {
  assert.equal(scene.options.length, 3, `${scene.title} 应为 3 个选项`);
  assert.equal(scene.code, `EXIT 175${index + 5}`, '场景编号顺序不对');
  assert.ok(scene.title.length >= 6 && scene.title.length <= 14, `场景标题不合规：${scene.title}`);
  assert.ok(scene.prompt.length <= 26, `场景提问过长：${scene.prompt}`);
  const sceneNotes = new Set();
  scene.options.forEach((option, optIndex) => {
    assert.ok(option.text.length > 0 && option.text.length <= 15, `选项文案超 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length > 0 && option.note.length <= 18, `战况播报超 18 字（${option.note.length}）：${option.note}`);
    assert.ok(option.stealth >= -20 && option.stealth <= 20, `隐蔽值增减不合法：${option.stealth}`);
    assert.ok(option.progress >= 0 && option.progress <= 30, `推进度增减不合法：${option.progress}`);
    assert.ok(option.risk >= 0 && option.risk <= 2, `作死度不合法：${option.risk}`);
    assert.ok(Object.keys(option.tags).length >= 1, `${scene.title} 选项 ${optIndex} 应至少带一种结局标签`);
    assert.ok(!allTexts.has(option.text), `选项文案重复：${option.text}`);
    assert.ok(!sceneNotes.has(option.note), `同幕战况播报重复：${option.note}`);
    allTexts.add(option.text);
    sceneNotes.add(option.note);
    allNotes.add(option.note);
  });
});
assert.equal(sanitizePick(-3), 0);
assert.equal(sanitizePick(9), 2);
assert.equal(sanitizePick(1.7), 1);

RESULTS.forEach((result, index) => {
  assert.equal(result.model, `FE-14-0${index + 1}`, `${result.title} 型号格式不对`);
  assert.ok(result.report.length >= 10 && result.report.length <= 30, `逃生战报长度不合规：${result.report}`);
  assert.ok(result.skill.length >= 20 && result.skill.length <= 52, `脱身绝技长度不合规：${result.skill}`);
  assert.ok(result.tonight.length >= 10 && result.tonight.length <= 28, `放飞建议长度不合规：${result.tonight}`);
});
assert.equal(new Set(RESULTS.map((item) => item.title)).size, 5);
assert.equal(new Set(RESULTS.map((item) => item.report)).size, 5);
assert.equal(new Set(RESULTS.map((item) => item.skill)).size, 5);
assert.equal(new Set(RESULTS.map((item) => item.tonight)).size, 5);

/* ---------- 科学依据、配色、SVG 与免责声明校验 ---------- */
assert.ok(ESCAPE_SCIENCE_NOTE.includes('工作心理脱离理论'), '科学依据应标注 Sonnentag 工作心理脱离理论');
assert.ok(ESCAPE_SCIENCE_NOTE.includes('Sonnentag'), '科学依据应注明学者名');
assert.ok(ESCAPE_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '科学依据应含非医学声明');
assert.ok(ESCAPE_RESULT_SCIENCE.includes('243'), '结果页依据应写明 243 条路径');
assert.ok(ESCAPE_CAPTION_HASHTAGS.includes('#周五下班'));
assert.equal(ESCAPE_SHARE_URL, 'https://wanqing.wang/office-lab/friday-escape/', '分享地址应兼容 BASE_PATH');
assert.equal(ESCAPE_PALETTE.accent, '#15803D', '主题色应为安全出口绿 #15803D');
assert.equal(ESCAPE_PALETTE.warn, '#EA580C', '警示点缀应为亮橙');
assert.equal(ESCAPE_PALETTE.legal, LEGAL_DISCLAIMER);
const svg = exitManSvg({ className: 'fe-exit-svg' });
assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), 'EXIT 奔跑小人 SVG 结构不完整');
assert.ok(svg.includes('aria-hidden="true"'), '装饰性 SVG 应隐藏辅助技术');
assert.ok(svg.includes('viewBox="0 0 64 64"'));
assert.equal(formatClockOut(2, 0), '18:00:02');
assert.equal(formatClockOut(-8, 0), '17:59:52');
assert.equal(formatClockOut(14, 0), '18:00:14');

/* ---------- 实时状态条与返回上一题回滚校验 ---------- */
const sample = [1, 1, 1, 1, 0];
assert.deepEqual(liveForChoices([null, null, null, null, null], 0), {
  stealth: 40, progress: 0, answered: 0, risk: 0, clock: '17:55',
});
assert.deepEqual(liveForChoices(sample, 1), {
  stealth: 28, progress: 8, answered: 1, risk: 2, clock: '17:56',
});
assert.deepEqual(liveForChoices(sample, 2), {
  stealth: 42, progress: 26, answered: 2, risk: 2, clock: '17:57',
});
assert.deepEqual(liveForChoices(sample, 3), {
  stealth: 54, progress: 44, answered: 3, risk: 2, clock: '17:58',
});
assert.equal(liveForChoices(sample, 3).answered, 3, '返回上一幕缩短 limit 时应准确回滚已答数与时钟');
assert.equal(liveForChoices(sample, 5).clock, '18:00');
assert.equal(liveForChoices([2, null, null, null, null], 2).answered, 1, '未作答幕不应计入');
assert.equal(isEarlyCaught([1, 0, 0, 0, 0]), true, '两个高危作死选项应触发 17:58 彩蛋');
assert.equal(isEarlyCaught([1, 0, null, null, null]), false, '前 3 幕未答完不应提前判定彩蛋');
assert.equal(isEarlyCaught([1, 0, 1, null, null]), true, '前 3 幕完成后即可判定彩蛋');
assert.equal(isEarlyCaught([1, 1, 1, 0, 0]), false, '单一作死选项不应触发彩蛋');
assert.equal(isEarlyCaught([0, 2, 0, 0, 0]), false, '轻度风险组合不应触发彩蛋');
assert.equal(isEarlyCaught([1, 2, 0, 0, 0]), true, '作死 + 轻度风险叠加应触发彩蛋');

/* ---------- 被抓后时间倒流落点：必须回到「改选就能脱身」的分钟 ---------- */
assert.equal(rewindTargetFor([1, 1, 0, null, null]), 2, '前两幕作死度 2（低于阈值）时应倒流到 17:57');
assert.equal(rewindTargetFor([1, 2, 0, null, null]), 2, '前两幕作死度 3（低于阈值）时应倒流到 17:57');
assert.equal(rewindTargetFor([1, 0, 0, null, null]), 1, '前两幕作死度已达 4 时只改 17:57 没用，应倒流到 17:56');
assert.equal(rewindTargetFor([1, 0, 1, 1, 1]), 1, '前两幕已累计 4 作死度时倒流应落在第 2 幕');
assert.equal(rewindTargetFor([1, 0, 2, 2, 2]), 1, '前两幕已累计 4 作死度时倒流应越过 17:57');
for (let a = 0; a < OPTION_COUNT; a += 1) {
  for (let b = 0; b < OPTION_COUNT; b += 1) {
    for (let c = 0; c < OPTION_COUNT; c += 1) {
      const picks = [a, b, c, 0, 0];
      if (!isEarlyCaught(picks)) continue;
      const target = rewindTargetFor(picks);
      assert.ok(target >= 0 && target <= EARLY_FAIL_AFTER - 1, `倒流落点越界：${picks}`);
      const rewound = picks.map((pick, i) => (i < target ? pick : null));
      assert.ok(
        liveForChoices(rewound, target).risk < EARLY_FAIL_THRESHOLD,
        `倒流后前序作死度仍达阈值，会陷入死循环：${picks.join('')} → 第 ${target + 1} 幕`,
      );
      // 从倒流落点选各幕作死度最低的选项，一路安全作答必须能脱身
      const safest = SCENES.map((scene) =>
        scene.options.reduce((best, opt, i) => (opt.risk < scene.options[best].risk ? i : best), 0),
      );
      const safeFollow = rewound.map((pick, i) => (i < target ? pick : safest[i]));
      assert.equal(
        isEarlyCaught(safeFollow),
        false,
        `倒流到第 ${target + 1} 幕后全选安全项仍被抓：${picks.join('')}`,
      );
    }
  }
}

/* ---------- 穷举 3⁵ = 243 条路径 ---------- */
const TOTAL = OPTION_COUNT ** SCENE_COUNT;
assert.equal(TOTAL, 243, '应当有 3^5 = 243 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const serials = new Set();
let earlyCaughtCount = 0;

for (let mask = 0; mask < TOTAL; mask += 1) {
  let cursor = mask;
  const picks = SCENES.map(() => {
    const pick = cursor % OPTION_COUNT;
    cursor = Math.floor(cursor / OPTION_COUNT);
    return pick;
  });

  let expectStealth = START_STEALTH;
  let expectProgress = 0;
  let expectRisk = 0;
  SCENES.forEach((scene, sceneIndex) => {
    const option = scene.options[picks[sceneIndex]];
    expectStealth += option.stealth;
    expectProgress += option.progress;
    if (sceneIndex < EARLY_FAIL_AFTER) expectRisk += option.risk;
  });
  const expectedEarly = expectRisk >= EARLY_FAIL_THRESHOLD;

  const score = scoreEscape(picks);
  assert.deepEqual(score.picks, picks, '档位记录应与选择一致');
  assert.equal(score.caught, expectedEarly, '提前被抓判定与手算不一致');
  assert.equal(score.caughtAt, expectedEarly ? EARLY_FAIL_AFTER : null);
  assert.equal(score.serial, serialForPicks(picks), '流水号生成不一致');
  assert.match(score.serial, /^FE14-\d{4}$/, `流水号格式不对：${score.serial}`);
  serials.add(score.serial);

  if (expectedEarly) {
    earlyCaughtCount += 1;
    assert.equal(score.ending.id, 'caught', '提前被抓彩蛋应归入烈士结局');
    assert.equal(score.clockOut, CAUGHT_STAMP);
    assert.equal(score.stealth, liveForChoices(picks, EARLY_FAIL_AFTER).stealth, '被抓战报只结算前 3 幕隐蔽值');
    assert.equal(score.progress, liveForChoices(picks, EARLY_FAIL_AFTER).progress, '被抓战报只结算前 3 幕推进度');
  } else {
    assert.equal(score.stealth, Math.min(100, Math.max(0, Math.round(expectStealth))));
    assert.equal(score.progress, Math.min(100, Math.max(0, Math.round(expectProgress))));
    assert.ok(score.clockOut >= '17:59:50' && score.clockOut <= '18:00:20', `成功打卡时间应围绕 18:00：${score.clockOut}`);
  }

  counts[score.ending.id] += 1;
  if (!samples[score.ending.id]) {
    samples[score.ending.id] = { picks: [...picks], clockOut: score.clockOut, serial: score.serial };
  }
}

assert.equal(serials.size, TOTAL, '243 条路径的流水号应互不重复');
assert.equal(earlyCaughtCount, 63, '应有 63 条路径触发 17:58 提前被抓彩蛋');

console.log(`总路径：${TOTAL}（其中 17:58 提前被抓彩蛋 ${earlyCaughtCount} 条）`);
console.log('逃生结局分布：');
let minShare = 1;
let maxShare = 0;
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sampleEntry = samples[result.id];
  const sampleText = sampleEntry ? sampleEntry.picks.map((pick) => String.fromCharCode(65 + pick)).join('') : '';
  console.log(
    `  ${result.model} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(2)}%)  示例：${sampleText} · ${sampleEntry ? sampleEntry.clockOut : ''} · ${sampleEntry ? sampleEntry.serial : ''}`,
  );
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.10, `${result.title} 占比低于 10%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.32, `${result.title} 占比高于 32%：${count} / ${TOTAL}`);
}
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), TOTAL, '分布总数应等于 243');

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const escapeSite = getSite('friday-escape');
assert.ok(escapeSite, '目录应登记 friday-escape');
assert.equal(escapeSite.title, '周五 17:55 逃生模拟器');
assert.equal(escapeSite.category, '职场生存', '第 14 号应归入职场生存');
assert.equal(escapeSite.accent, '#15803D', '第 14 号主题色应为 #15803D');
assert.equal(escapeSite.accentInk, '#166534');
assert.equal(escapeSite.specimen, 'exitpass', '第 14 号标本类型应为 exitpass');
assert.equal(escapeSite.isNew, true);
assert.ok(escapeSite.hook.length <= 18, '第 14 号 hook 不应过长');

const categoryCounts = Object.fromEntries(
  Array.from(new Set(SITE_CATALOG.map((site) => site.category)), (category) => [category, 0]),
);
for (const site of SITE_CATALOG) categoryCounts[site.category] += 1;
assert.deepEqual(categoryCounts, { 职场生存: 5, 情绪续航: 5, 天赋搞钱: 6, 社交搭子: 5 }, '四大分类应为 5 / 5 / 6 / 5');

const slugs = SITE_CATALOG.map((site) => site.slug);
const recommendHits = Object.fromEntries(slugs.map((slug) => [slug, 0]));
const pairSeen = new Set();
for (const site of SITE_CATALOG) {
  const recs = getRecommendations(site.slug, 3);
  assert.equal(recs.length, 3, `${site.slug} 应推荐 3 个测试`);
  assert.equal(new Set(recs.map((item) => item.slug)).size, 3, `${site.slug} 的推荐不应重复`);
  assert.ok(recs.every((item) => item.slug !== site.slug), `${site.slug} 不应推荐自己`);
  assert.ok(
    recs.every((item) => item.category !== site.category),
    `${site.slug} 的 3 个推荐应全部跨分类：${recs.map((item) => item.slug).join(', ')}`,
  );
  assert.deepEqual(
    getRecommendations(site.slug, 3).map((item) => item.slug),
    recs.map((item) => item.slug),
    `${site.slug} 的推荐应确定可复现`,
  );
  recs.forEach((item) => {
    recommendHits[item.slug] += 1;
    const pair = `${site.slug}->${item.slug}`;
    assert.ok(!pairSeen.has(pair), `推荐对重复：${pair}`);
    pairSeen.add(pair);
  });
}
for (const slug of slugs) {
  assert.ok(
    recommendHits[slug] >= 2 && recommendHits[slug] <= 4,
    `${slug} 被推荐 ${recommendHits[slug]} 次，应在 2–4 次之间`,
  );
}
assert.equal(pairSeen.size, 63, '全站应有 63 个不重复的推荐关系');
assert.deepEqual(
  getRecommendations('friday-escape', 3).map((item) => item.slug),
  ['side-hustle', 'chill-index', 'raise-battle'],
  'friday-escape 应顺时针推荐到 raise-battle 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');

console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：243 条路径、5 种逃生结局全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 10%），17:58 提前被抓彩蛋与回滚规则合规。`,
);
