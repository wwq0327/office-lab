/**
 * 穷举《周五 17:55 逃生模拟器》3⁵ = 243 条作答路径，
 * 验证 5 种逃生结局全部可达、分布健康、17:58 提前被抓彩蛋与状态回滚规则合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-friday-escape.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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
import {
  FRIDAY_DUO_DIFFERENT_LABEL,
  FRIDAY_DUO_ENTRY_COUNT,
  FRIDAY_DUO_PAIR_COUNT,
  FRIDAY_DUO_SAME_LABEL,
  FRIDAY_GROUP_TAUNTS,
  FRIDAY_INVITER_TAUNTS,
  FRIDAY_RESULT_ORDER,
  FRIDAY_RESULT_TITLES,
  buildFridayBannerText,
  buildFridayGroupTaunt,
  buildFridayInviteUrl,
  getFridayDuo,
  parseFromFriday,
} from '../src/lib/friday-escape-duo.ts';
import {
  FRIDAY_EASTER_BADGE,
  formatFridayCountdown,
  getFridayEasterState,
  parseFridayEasterMode,
} from '../src/lib/friday-escape-easter.ts';
import { buildEscapeCaption, payloadFromEscapeScore } from '../src/lib/friday-escape-share.ts';
import { LEGAL_DISCLAIMER, SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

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
console.log(
  `校验通过：243 条路径、5 种逃生结局全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 10%），17:58 提前被抓彩蛋与回滚规则合规。`,
);

/* ---------- 双人逃生搭子 15 组对比与文案校验 ---------- */
assert.equal(FRIDAY_RESULT_ORDER.length, 5, '双人对比表应覆盖 5 种逃生结局');
for (const id of FRIDAY_RESULT_ORDER) {
  assert.equal(FRIDAY_RESULT_TITLES[id], getResult(id).title, `双人对比标题与结局不一致：${id}`);
  assert.ok(FRIDAY_INVITER_TAUNTS[id].length >= 14, `邀请挑衅文案过短：${id}`);
}
assert.equal(FRIDAY_DUO_ENTRY_COUNT, 15, '应手写全部 15 组双人逃生对比文案');
assert.equal(FRIDAY_DUO_PAIR_COUNT, 15, '5 种结局两两组合（含同款）应为 15 组');
assert.equal(parseFromFriday('stealth'), 'stealth');
assert.equal(parseFromFriday('  CLUTCH '), 'clutch');
assert.equal(parseFromFriday('caught'), 'caught');
assert.equal(parseFromFriday('stealth|craft'), null, '非法拼接值应静默忽略');
assert.equal(parseFromFriday('caught2'), null);
assert.equal(parseFromFriday(''), null);
assert.equal(parseFromFriday(null), null);
assert.equal(
  buildFridayInviteUrl('https://wanqing.wang', '/office-lab', 'stealth'),
  'https://wanqing.wang/office-lab/friday-escape/?from=stealth',
);
assert.equal(
  buildFridayInviteUrl('https://wanqing.wang/', '/office-lab/', 'caught'),
  'https://wanqing.wang/office-lab/friday-escape/?from=caught',
  '尾部斜杠不应产生双斜杠',
);
for (const id of FRIDAY_RESULT_ORDER) {
  const url = buildFridayInviteUrl('https://wanqing.wang', '/office-lab', id);
  assert.equal(parseFromFriday(new URL(url).searchParams.get('from')), id, '邀请链接应能被自己解析');
  const banner = buildFridayBannerText(id);
  assert.ok(banner.includes('逃生搭子来信') && banner.includes(FRIDAY_RESULT_TITLES[id]) && banner.includes(FRIDAY_INVITER_TAUNTS[id]), `来信文案不完整：${id}`);
  const taunt = buildFridayGroupTaunt(id, 'https://wanqing.wang/', '/office-lab/');
  assert.ok(taunt.includes('周五 17:55 逃生擂台') && taunt.includes(FRIDAY_GROUP_TAUNTS[id]), `群挑衅文案不完整：${id}`);
  assert.ok(taunt.includes(`/office-lab/friday-escape/?from=${id}`), `群挑衅文案缺邀请链接：${id}`);
}

const duoLabels = new Set();
const comments = new Set();
const tips = new Set();
const headlines = new Set();
const kindCounts = { same: 0, different: 0 };
for (const a of FRIDAY_RESULT_ORDER) {
  for (const b of FRIDAY_RESULT_ORDER) {
    const report = getFridayDuo(a, b);
    assert.ok(report, `缺少双人组合：${a} × ${b}`);
    const isSame = a === b;
    assert.equal(report.kind, isSame ? 'same' : 'different', `同款/不同流派判定错误：${a} × ${b}`);
    assert.equal(report.kindLabel, isSame ? FRIDAY_DUO_SAME_LABEL : FRIDAY_DUO_DIFFERENT_LABEL);
    assert.ok(report.score >= 40 && report.score <= 98, `同步率异常：${a}+${b}=${report.score}`);
    assert.ok(report.label.length >= 4, `关系标签过短：${a}+${b}`);
    assert.ok(report.headline.length >= 8, `合拍标题过短：${a}+${b}`);
    assert.ok(report.comment.length >= 36, `毒舌点评过短：${a}+${b}`);
    assert.ok(report.tip.length >= 14, `组队建议过短：${a}+${b}`);
    assert.equal(report.myTitle, FRIDAY_RESULT_TITLES[a]);
    assert.equal(report.otherTitle, FRIDAY_RESULT_TITLES[b]);
    const mirrored = getFridayDuo(b, a);
    assert.equal(report.score, mirrored.score, `同步率应对称：${a} × ${b}`);
    assert.equal(report.kind, mirrored.kind, `同款/不同流派判定应对称：${a} × ${b}`);
    assert.equal(report.label, mirrored.label, `关系标签应对称：${a} × ${b}`);
    assert.equal(report.headline, mirrored.headline, `合拍标题应对称：${a} × ${b}`);
    assert.equal(report.comment, mirrored.comment, `点评应对称：${a} × ${b}`);
    assert.equal(report.tip, mirrored.tip, `建议应对称：${a} × ${b}`);
    assert.equal(mirrored.myTitle, report.otherTitle);
    assert.equal(mirrored.otherTitle, report.myTitle);
    if (a === b) kindCounts.same += 1;
    else kindCounts.different += 1;
    if (a <= b) {
      duoLabels.add(report.label);
      comments.add(report.comment);
      tips.add(report.tip);
      headlines.add(report.headline);
    }
  }
}
assert.deepEqual(kindCounts, { same: 5, different: 20 }, '25 个有序组合中应为 5 组同款、20 组不同流派（去重后 5 / 10）');
assert.equal(duoLabels.size, 15, '15 组关系标签应各不相同');
assert.equal(comments.size, 15, '15 组点评应手写且不重复');
assert.equal(tips.size, 15, '15 组组队建议应手写且不重复');
assert.equal(headlines.size, 15, '15 组合拍标题应不重复');
const sameReport = getFridayDuo('drama', 'drama');
assert.equal(sameReport.kindLabel, '同款逃生搭子');
assert.equal(sameReport.label, '影帝影后对戏组');
assert.equal(sameReport.score, 90);
const diffReport = getFridayDuo('drama', 'caught');
assert.equal(diffReport.kindLabel, '不同流派组合');
assert.equal(diffReport.label, '入戏太深没谢幕');
assert.equal(diffReport.score, 58);
assert.equal(getFridayDuo('bad', 'stealth'), null);

/* ---------- 配文与海报 from 接线 ---------- */
const dramaScore = scoreEscape([1, 1, 1, 1, 1]);
assert.equal(dramaScore.ending.id, 'drama', '全选 B 应为影帝级演技撤退');
const samePayload = payloadFromEscapeScore(dramaScore, '2026.12.25', 'drama');
assert.equal(samePayload.duo.kind, 'same');
assert.equal(samePayload.duo.kindLabel, '同款逃生搭子');
assert.equal(samePayload.duo.other.title, '影帝级演技撤退');
assert.equal(samePayload.duo.score, 90);
const sameCaption = buildEscapeCaption(samePayload);
assert.ok(sameCaption.includes('双人逃生对比') && sameCaption.includes('同款逃生搭子') && sameCaption.includes('90%'), '配文应含双人逃生对比');
const diffPayload = payloadFromEscapeScore(dramaScore, '2026.12.25', 'caught');
assert.equal(diffPayload.duo.kind, 'different');
assert.equal(diffPayload.duo.kindLabel, '不同流派组合');
assert.equal(diffPayload.duo.other.title, '17:58 被抓回工位烈士');
assert.ok(buildEscapeCaption(diffPayload).includes('入戏太深没谢幕'));
const noFromPayload = payloadFromEscapeScore(dramaScore, '2026.12.25');
assert.equal(noFromPayload.duo, undefined, '无 from 时不应携带双人对比');
assert.ok(!buildEscapeCaption(noFromPayload).includes('双人逃生对比'));

/* ---------- 静态接线检查 ---------- */
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pageSource = readFileSync(join(root, 'src/pages/friday-escape.astro'), 'utf8');
const scriptSource = readFileSync(join(root, 'src/scripts/friday-escape.ts'), 'utf8');
const exportSource = readFileSync(join(root, 'src/lib/friday-escape.ts'), 'utf8');
const posterBudgetSource = readFileSync(join(root, 'scripts/verify-poster-budget.mjs'), 'utf8');
for (const token of [
  'fe-friday-egg',
  'fe-friday-light',
  'fe-cover-invite',
  'fe-invite',
  'fe-taunt',
  'fe-duo',
  'data-quick-invite',
  'FRIDAY_EASTER_BADGE',
]) {
  assert.ok(pageSource.includes(token), `friday-escape.astro 缺少接线：${token}`);
}
for (const token of [
  'parseFromFriday',
  'buildFridayInviteUrl',
  'buildFridayGroupTaunt',
  'buildFridayBannerText',
  'getFridayEasterState',
  'parseFridayEasterMode',
  'payloadFromEscapeScore(score, formatEscapeDate(new Date()), inviter)',
  'fe-friday-egg',
  'fe-duo',
]) {
  assert.ok(scriptSource.includes(token), `friday-escape.ts 缺少接线：${token}`);
}
for (const token of ['from: payload.score.ending.id', 'LEGAL_DISCLAIMER', 'EscapeExportPayload']) {
  assert.ok(exportSource.includes(token), `friday-escape.ts 导出缺少接线：${token}`);
}
assert.ok(posterBudgetSource.includes("'friday-escape'"), 'verify-poster-budget 应覆盖 friday-escape 的 ?from= 二维码校验');

/* ---------- 周五下午限定彩蛋规则校验 ---------- */
const fri = (h, m, sec = 0) => new Date(2026, 11, 25, h, m, sec);
const tue = new Date(2026, 11, 29, 10, 0, 0);
const sat = new Date(2026, 11, 26, 10, 0, 0);
assert.equal(fri(17, 0).getDay(), 5, '测试基准日 2026-12-25 应为周五');
assert.equal(tue.getDay(), 2, '测试基准日 2026-12-29 应为周二');
assert.equal(parseFridayEasterMode('1'), 'on');
assert.equal(parseFridayEasterMode('true'), 'on');
assert.equal(parseFridayEasterMode('0'), 'off');
assert.equal(parseFridayEasterMode(null), 'auto');
assert.equal(parseFridayEasterMode('whatever'), 'auto');
assert.equal(formatFridayCountdown(14100), '03:55:00');
assert.equal(formatFridayCountdown(180), '03:00');
assert.equal(formatFridayCountdown(0), '00:00');

const friBefore = getFridayEasterState(fri(14, 0, 0));
assert.equal(friBefore.active, true, '周五 14:00 应进入彩蛋');
assert.equal(friBefore.phase, 'before');
assert.equal(friBefore.badge, '周五限定 · 真实逃生演习进行中');
assert.equal(friBefore.countdownLabel, '距 17:55 下班冲刺');
assert.equal(friBefore.countdownText, '03:55:00');
const fri1459 = getFridayEasterState(fri(13, 59, 59));
assert.equal(fri1459.active, false, '周五 13:59:59 不应触发彩蛋');
assert.ok(fri1459.lightNote.includes('周五限定演习 14:00 开始'), `周五早间轻声提示异常：${fri1459.lightNote}`);

const sprint = getFridayEasterState(fri(17, 0, 0));
assert.equal(sprint.active, true);
assert.equal(sprint.phase, 'sprint');
assert.equal(sprint.countdownLabel, '距 17:55 下班冲刺');
assert.equal(sprint.countdownText, '55:00');
assert.ok(sprint.mood.includes('17 点冲刺时段'), '冲刺时段心境文案缺失');
const sprintLast = getFridayEasterState(fri(17, 54, 59));
assert.equal(sprintLast.phase, 'sprint');
assert.equal(sprintLast.countdownText, '00:01');

const lastcall = getFridayEasterState(fri(17, 55, 0));
assert.equal(lastcall.phase, 'lastcall');
assert.equal(lastcall.countdownLabel, '距 18:00 关机');
assert.equal(lastcall.countdownText, '05:00');
const lastcall57 = getFridayEasterState(fri(17, 57, 0));
assert.equal(lastcall57.phase, 'lastcall');
assert.equal(lastcall57.countdownText, '03:00');
assert.ok(lastcall57.mood.includes('17:55 已到'), '临门冲刺文案缺失');
const lastcall59 = getFridayEasterState(fri(17, 59, 59));
assert.equal(lastcall59.countdownText, '00:01');

const closing = getFridayEasterState(fri(18, 0, 0));
assert.equal(closing.active, true, '18:00 后仍在 14:00–19:00 彩蛋窗口内');
assert.equal(closing.phase, 'closing');
assert.equal(closing.countdownLabel, '距 18:30 收尾');
assert.equal(closing.countdownText, '30:00');
const after = getFridayEasterState(fri(18, 30, 0));
assert.equal(after.active, true);
assert.equal(after.phase, 'after');
assert.equal(after.countdownLabel, '距演习收尾');
assert.equal(after.countdownText, '30:00');
assert.equal(getFridayEasterState(fri(18, 59, 59)).countdownText, '00:01');
const friEnd = getFridayEasterState(fri(19, 0, 0));
assert.equal(friEnd.active, false, '周五 19:00 应关闭彩蛋');
assert.ok(friEnd.lightNote.includes('本周演习已结束'), `周五晚间轻声提示异常：${friEnd.lightNote}`);

const tueState = getFridayEasterState(tue);
assert.equal(tueState.active, false, '非周五不应展示彩蛋主条');
assert.equal(tueState.lightNote, '距下个周五 17:55 还有 3 天', `非周五轻声提示异常：${tueState.lightNote}`);
const satState = getFridayEasterState(sat);
assert.equal(satState.lightNote, '距下个周五 17:55 还有 6 天', `周六轻声提示异常：${satState.lightNote}`);

const preview = getFridayEasterState(tue, { mode: 'on', previewElapsedMs: 0 });
assert.equal(preview.active, true, '?friday=1 应强制展示彩蛋预览');
assert.equal(preview.preview, true);
assert.equal(preview.phase, 'lastcall');
assert.equal(preview.clockText, '17:57');
assert.equal(preview.countdownLabel, '距 18:00 关机');
assert.equal(preview.countdownText, '03:00');
assert.equal(getFridayEasterState(tue, { mode: 'on', previewElapsedMs: 60000 }).countdownText, '02:00');
assert.equal(getFridayEasterState(fri(17, 57), { mode: 'off' }).active, false, '?friday=0 应强制关闭彩蛋');

/* ---------- 浏览器实测：?from= 对比态 / 周五彩蛋 / 海报真 QR / 零溢出 ---------- */
const harness = await launchHarness({ width: 390, height: 700 });
const sleep = (ms) => harness.sleep(ms);

async function playEscape(choiceIndex = 1) {
  await harness.evaluate(`document.querySelector('#fe-start').click()`);
  await sleep(140);
  for (let i = 0; i < 5; i += 1) {
    await harness.evaluate(`document.querySelector('#fe-opt-${choiceIndex}').click()`);
    await sleep(90);
    const skipped = await harness.evaluate(`(()=>{const n=document.querySelector('#fe-fb-note'); if(n && !n.hidden){n.click(); return true;} return false;})()`);
    await sleep(skipped ? 220 : 640);
  }
  await sleep(420);
}

try {
  /* A. 封面：?from=drama + ?friday=1 彩蛋预览（390×700 首屏） */
  await harness.setViewport(390, 700);
  await harness.goto('friday-escape/?from=drama&friday=1');
  await sleep(280);
  const cover = await harness.evaluate(`(()=>{
    const invite=document.querySelector('#fe-cover-invite');
    const egg=document.querySelector('#fe-friday-egg');
    const start=document.querySelector('#fe-start');
    const r=start?start.getBoundingClientRect():null;
    return {
      inviteText: invite ? invite.innerText.trim() : '',
      inviteVisible: Boolean(invite && invite.getBoundingClientRect().height > 0),
      eggVisible: Boolean(egg && !egg.hidden && egg.getBoundingClientRect().height > 0),
      eggText: egg ? egg.innerText.replace(/\\s+/g,' ').trim() : '',
      eggPreview: egg ? egg.dataset.preview || '' : '',
      eggPhase: egg ? egg.dataset.phase || '' : '',
      badge: document.querySelector('#fe-friday-badge')?.innerText.trim() || '',
      countLabel: document.querySelector('#fe-friday-count-label')?.innerText.trim() || '',
      countdown: document.querySelector('#fe-friday-countdown')?.innerText.trim() || '',
      ctaBottom: r ? Math.round(r.bottom) : null,
      lightVisible: Boolean(document.querySelector('#fe-friday-light') && !document.querySelector('#fe-friday-light').hidden),
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.ok(
    cover.inviteVisible &&
      cover.inviteText.includes('逃生搭子来信') &&
      cover.inviteText.includes('影帝级演技撤退') &&
      cover.inviteText.includes('敢来比比谁演技更稳'),
    `?from= 封面逃生搭子来信缺失或文案不符：${cover.inviteText}`,
  );
  assert.ok(cover.eggVisible && cover.eggPreview === '1' && cover.eggPhase === 'lastcall', `周五彩蛋预览未展示：${JSON.stringify(cover)}`);
  assert.ok(cover.badge.includes('周五限定 · 真实逃生演习进行中'), `周五彩蛋徽章缺失：${cover.badge}`);
  assert.ok(cover.eggText.includes('距 18:00 关机'), `周五彩蛋倒计时提示缺失：${cover.eggText}`);
  assert.match(cover.countdown, /^0[23]:\d{2}$/, `周五彩蛋倒计时格式异常：${cover.countdown}`);
  assert.equal(cover.lightVisible, false, '彩蛋激活时不应同时显示非周五轻声提示');
  assert.ok(cover.ctaBottom !== null && cover.ctaBottom <= 700, `390×700 封面开始按钮越界：${cover.ctaBottom}`);
  assert.ok(cover.scrollW <= cover.clientW + 1, `390 封面横向溢出：${cover.scrollW}/${cover.clientW}`);

  /* A2. 320×700 封面与首题无溢出 */
  await harness.setViewport(320, 700);
  await sleep(160);
  const cover320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(cover320.scrollW <= cover320.clientW + 1, `320 封面横向溢出：${cover320.scrollW}/${cover320.clientW}`);
  await harness.evaluate(`document.querySelector('#fe-start').click()`);
  await sleep(160);
  const quiz320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(quiz320.scrollW <= quiz320.clientW + 1, `320 首题横向溢出：${quiz320.scrollW}/${quiz320.clientW}`);

  /* B. 完整通关：?from=drama&friday=1，全选 B → 同款影帝影后组合 */
  await harness.setViewport(390, 844);
  await harness.goto('friday-escape/?from=drama&friday=1');
  await sleep(280);
  await playEscape(1);
  const result = await harness.evaluate(`(()=>{
    const isVis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden]');};
    const rect=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height)};};
    const quick=document.querySelector('.result-quickbar');
    const duo=document.querySelector('#fe-duo');
    const egg=document.querySelector('#fe-friday-egg');
    const quickButtons=quick?[...quick.querySelectorAll('button')].map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)})):[];
    const visibleButtons=[...document.querySelectorAll('button')].filter(isVis).map(b=>({text:b.innerText.replace(/\\s+/g,' ').trim(),...rect(b)}));
    return {
      bodyText: document.body.innerText,
      heroTitle: document.querySelector('#fe-hero-title')?.innerText.trim() || '',
      titleRect: rect(document.querySelector('#fe-hero-title')),
      quickText: quick ? quick.innerText.replace(/\\s+/g,' ').trim() : '',
      quickButtons,
      duoHidden: !duo || !isVis(duo),
      duoText: duo ? duo.innerText.replace(/\\s+/g,' ').trim() : '',
      duoKind: document.querySelector('#fe-duo-kind')?.innerText.trim() || '',
      eggVisible: Boolean(egg && !egg.hidden && isVis(egg)),
      eggText: egg ? egg.innerText.replace(/\\s+/g,' ').trim() : '',
      caption: document.querySelector('#fe-caption')?.innerText || '',
      saveRect: rect(document.querySelector('#fe-download')),
      copyRect: rect(document.querySelector('#fe-copy')),
      inviteRect: rect(document.querySelector('#fe-invite')),
      tauntRect: rect(document.querySelector('#fe-taunt')),
      visibleButtons,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);

  assert.equal(result.heroTitle, '影帝级演技撤退', `全选 B 通关结果应为影帝级演技撤退，实际：${result.heroTitle}`);
  assert.ok(result.titleRect && result.titleRect.bottom <= 844, `390×844 首屏看不到核心结论：${JSON.stringify(result.titleRect)}`);
  assert.ok(result.quickButtons.length === 3, `首屏快捷动作应为 3 个，实际 ${result.quickButtons.length}`);
  assert.ok(
    result.quickText.includes('保存海报') && result.quickText.includes('复制配文') && result.quickText.includes('邀请逃生搭子'),
    `首屏快捷动作文案不符：${result.quickText}`,
  );
  assert.ok(result.quickButtons.every((b) => b.bottom <= 844), `三快捷动作应位于 390×844 首屏：${JSON.stringify(result.quickButtons)}`);
  assert.ok(result.quickButtons.every((b) => b.height >= 48), `快捷动作触控热区应 ≥48px：${JSON.stringify(result.quickButtons)}`);
  assert.ok(
    result.saveRect && result.saveRect.height >= 48 &&
      result.copyRect && result.copyRect.height >= 48 &&
      result.inviteRect && result.inviteRect.height >= 48 &&
      result.tauntRect && result.tauntRect.height >= 48,
    '结果操作按钮触控热区应 ≥48px',
  );
  assert.equal(result.duoHidden, false, '?from= 应解锁周五逃生搭子对比卡');
  assert.equal(result.duoKind, '同款逃生搭子', `同款组合标签异常：${result.duoKind}`);
  for (const token of ['周五逃生搭子对比卡', '同款逃生搭子', '影帝影后对戏组', '双人微笑点头，灵魂双双离场', '影帝级演技撤退', '89', '90', '逃生同步率', '组队逃生建议']) {
    const expected = token === '89' ? null : token;
    if (!expected) continue;
    assert.ok(result.duoText.includes(token), `双人对比卡缺少内容：${token} | ${result.duoText}`);
  }
  assert.ok(result.eggVisible && result.eggText.includes('周五限定 · 真实逃生演习进行中'), '结果页应继续展示周五彩蛋提示条');
  assert.ok(result.caption.includes('双人逃生对比') && result.caption.includes('同款逃生搭子') && result.caption.includes('90%'), '配文预览应包含双人对比');
  assert.ok(result.bodyText.includes(LEGAL_DISCLAIMER), '结果页应保留统一免责声明');
  assert.ok(result.scrollW <= result.clientW + 1, `390 结果页横向溢出：${result.scrollW}/${result.clientW}`);
  assert.ok(result.visibleButtons.filter((b) => b.width !== 0).every((b) => b.height >= 44), '可见按钮高度异常');

  // 邀请链接与周五群挑衅文案复制反馈
  await harness.evaluate(`(()=>{ window.__copied=''; const fake={writeText:async(t)=>{window.__copied=t;}}; try{Object.defineProperty(navigator,'clipboard',{value:fake,configurable:true});}catch(e){try{navigator.clipboard.writeText=fake.writeText;}catch(e2){}} })()`);
  await harness.evaluate(`document.querySelector('#fe-invite').click()`);
  await sleep(360);
  const inviteFeedback = await harness.evaluate(`({
    copied: window.__copied || '',
    label: document.querySelector('#fe-invite-label')?.innerText || '',
    toast: document.querySelector('#fe-toast')?.innerText || '',
    toastHidden: document.querySelector('#fe-toast')?.hidden ?? true,
  })`);
  assert.ok(
    inviteFeedback.label.includes('已复制') || inviteFeedback.toast.includes('逃生搭子链接已复制'),
    `邀请按钮未触发有效反馈：${JSON.stringify(inviteFeedback)}`,
  );
  assert.ok(!inviteFeedback.toastHidden && inviteFeedback.toast.includes('逃生搭子链接已复制'), `邀请提示条未展示：${JSON.stringify(inviteFeedback)}`);
  if (inviteFeedback.copied) {
    assert.ok(
      inviteFeedback.copied.endsWith('/office-lab/friday-escape/?from=drama'),
      `邀请链接应为带 ?from=drama 的当前结果链接：${inviteFeedback.copied}`,
    );
  }
  await harness.evaluate(`document.querySelector('#fe-taunt').click()`);
  await sleep(360);
  const tauntFeedback = await harness.evaluate(`({
    copied: window.__copied || '',
    label: document.querySelector('#fe-taunt-label')?.innerText || '',
    toast: document.querySelector('#fe-toast')?.innerText || '',
  })`);
  assert.ok(
    tauntFeedback.label.includes('已复制') || tauntFeedback.toast.includes('挑衅文案已复制'),
    `群挑衅按钮未触发有效反馈：${JSON.stringify(tauntFeedback)}`,
  );
  if (tauntFeedback.copied) {
    assert.ok(
      tauntFeedback.copied.includes('周五 17:55 逃生擂台') &&
        tauntFeedback.copied.includes('影帝级演技撤退') &&
        tauntFeedback.copied.includes('/office-lab/friday-escape/?from=drama'),
      `群挑衅文案内容不完整：${tauntFeedback.copied}`,
    );
  }

  // 双平台海报导出与真 QR 解码（QR 必须带 ?from=<我的结果>）
  await harness.evaluate(`document.querySelector('#fe-download').click()`);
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
  assert.equal(qr, 'https://wanqing.wang/office-lab/friday-escape/?from=drama', `真 QR 目标异常：${qr}`);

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

  // 320 结果页零溢出
  await harness.setViewport(320, 720);
  await sleep(200);
  const res320 = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(res320.scrollW <= res320.clientW + 1, `320 结果页横向溢出：${res320.scrollW}/${res320.clientW}`);

  /* C. ?from=caught&friday=0：不同流派组合 + 非彩蛋时段极轻提示 */
  await harness.setViewport(390, 844);
  await harness.goto('friday-escape/?from=caught&friday=0');
  await sleep(280);
  const offCover = await harness.evaluate(`({
    eggHidden: document.querySelector('#fe-friday-egg')?.hidden ?? false,
    lightText: document.querySelector('#fe-friday-light')?.innerText.trim() || '',
    lightVisible: Boolean(document.querySelector('#fe-friday-light') && !document.querySelector('#fe-friday-light').hidden),
    inviteVisible: Boolean(document.querySelector('#fe-cover-invite') && document.querySelector('#fe-cover-invite').getBoundingClientRect().height > 0),
  })`);
  assert.equal(offCover.eggHidden, true, '?friday=0 不应展示周五彩蛋');
  assert.ok(offCover.lightVisible && offCover.lightText.includes('距下个周五 17:55 还有'), `非彩蛋时段应展示极轻的距下个周五提示：${offCover.lightText}`);
  assert.equal(offCover.inviteVisible, true, '?from=caught 应展示逃生搭子来信');
  await playEscape(1);
  const diffResult = await harness.evaluate(`(()=>{
    const duo=document.querySelector('#fe-duo');
    const isVis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&!e.closest('[hidden]');};
    return {
      duoHidden: !duo || !isVis(duo),
      duoText: duo ? duo.innerText.replace(/\\s+/g,' ').trim() : '',
      duoKind: document.querySelector('#fe-duo-kind')?.innerText.trim() || '',
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.equal(diffResult.duoHidden, false, '不同流派组合应展示双人对比卡');
  assert.equal(diffResult.duoKind, '不同流派组合');
  for (const token of ['入戏太深没谢幕', '影帝级演技撤退', '17:58 被抓回工位烈士', '58', '组队逃生建议']) {
    assert.ok(diffResult.duoText.includes(token), `不同流派对比卡缺少内容：${token} | ${diffResult.duoText}`);
  }
  assert.ok(diffResult.scrollW <= diffResult.clientW + 1, '不同流派结果页横向溢出');

  /* D. 非法 ?from= 静默忽略：不显示来信与双人卡 */
  await harness.goto('friday-escape/?from=invalid&friday=0');
  await sleep(260);
  const badCover = await harness.evaluate(`({
    inviteHidden: document.querySelector('#fe-cover-invite')?.hidden ?? false,
    inviteText: document.querySelector('#fe-cover-invite')?.innerText.trim() || '',
  })`);
  assert.equal(badCover.inviteHidden, true, '非法 ?from= 不应显示逃生搭子来信');
  assert.equal(badCover.inviteText, '', '非法 ?from= 不应残留文案');
  await playEscape(1);
  const badResult = await harness.evaluate(`(()=>{
    const duo=document.querySelector('#fe-duo');
    return {
      duoHidden: !duo || duo.hidden,
      duoTitle: document.querySelector('#fe-duo-title')?.innerText.trim() || '',
      duoDynamic: ['#fe-duo-title', '#fe-duo-other-title', '#fe-duo-comment', '#fe-duo-tip']
        .map((sel) => document.querySelector(sel)?.innerText.trim() || '')
        .join(''),
      bodyText: document.body.innerText,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    };
  })()`);
  assert.equal(badResult.duoHidden, true, '非法 ?from= 不应展示双人对比卡');
  assert.equal(badResult.duoTitle, '', '非法 ?from= 不应残留双人对比标题');
  assert.equal(badResult.duoDynamic, '', '非法 ?from= 不应残留双人对比动态内容');
  assert.ok(!badResult.bodyText.includes('逃生同步率'), '非法 ?from= 不应出现逃生同步率文案');
  assert.ok(badResult.bodyText.includes(LEGAL_DISCLAIMER), '无 from 结果页应保留统一免责声明');
  assert.ok(badResult.scrollW <= badResult.clientW + 1, '无 from 结果页横向溢出');

  /* E. 桌面端 1280px：结果页与封面均无横向溢出 */
  await harness.setViewport(1280, 900);
  await sleep(200);
  const desktopResult = await harness.evaluate(`({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  })`);
  assert.ok(desktopResult.scrollW <= desktopResult.clientW + 1, `1280 结果页横向溢出：${desktopResult.scrollW}/${desktopResult.clientW}`);
  await harness.goto('friday-escape/?from=drama&friday=1');
  await sleep(260);
  const desktopCover = await harness.evaluate(`(()=>{
    const egg=document.querySelector('#fe-friday-egg');
    const invite=document.querySelector('#fe-cover-invite');
    return {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      eggVisible: Boolean(egg && !egg.hidden && egg.getBoundingClientRect().height > 0),
      inviteVisible: Boolean(invite && invite.getBoundingClientRect().height > 0),
    };
  })()`);
  assert.ok(desktopCover.scrollW <= desktopCover.clientW + 1, `1280 封面横向溢出：${desktopCover.scrollW}/${desktopCover.clientW}`);
  assert.ok(desktopCover.eggVisible && desktopCover.inviteVisible, '桌面端应同时展示周五彩蛋与逃生搭子来信');

  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  console.log(
    '校验通过：15 组周五逃生搭子对比手写且对称（5 组同款逃生搭子 / 10 组不同流派组合），?from= 来信、双人对比卡、邀请链接与周五群挑衅文案复制、双平台海报真 QR 带 from、周五 14:00–19:00 彩蛋与 ?friday=1 预览、非法 from 静默忽略、390/320 零溢出与免责声明全部通过。',
  );
} finally {
  await harness.close();
}
