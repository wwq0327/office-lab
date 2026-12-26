/**
 * 穷举《社交电量残余检测》3⁶ = 729 条作答路径，
 * 验证 5 种电池人设全部可达、每档占比 ≥ 12%、电量结算 / 元凶 / 三维读数规则符合约定；
 * 同时验证全站 16 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-social-battery.mjs
 */
import assert from 'node:assert/strict';
import {
  BATTERY_STATE_LABEL,
  DIM_LABEL,
  INITIAL_CHARGE,
  MAX_CHARGE,
  MIN_CHARGE,
  MAX_DIM_DRAIN,
  MAX_RECOVERY,
  RESULTS,
  SCENES,
  SCENE_ORDER,
  SOCIAL_BATTERY_CAPTION_HASHTAGS,
  SOCIAL_BATTERY_RESULT_SCIENCE,
  SOCIAL_BATTERY_SCIENCE_NOTE,
  SOCIAL_BATTERY_SHARE_URL,
  TIER_ORDER,
  ZERO_DRAIN_TEXT,
  ZERO_DRAIN_TIP,
  chargeForChoices,
  clampCharge,
  classifyCharge,
  deltaForPick,
  featuresFromChoices,
  formatSignedDelta,
  getDrainScene,
  getTierResult,
  sanitizePick,
  scoreSocialBattery,
  serialForChoices,
  stateForCharge,
  topDrainTextFor,
} from '../src/lib/social-battery-core.ts';
import {
  BATTERY_GEOMETRY,
  BATTERY_PALETTE,
  batteryFillWidth,
  batterySvg,
  stateColor,
} from '../src/lib/social-battery-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 6, '应有 6 幕社交耗电瞬间');
assert.equal(RESULTS.length, 5, '应有 5 种电池人设');
assert.equal(INITIAL_CHARGE, 90, '初始社交电量应为 90%');
assert.equal(MIN_CHARGE, 0, '电量下限应为 0%');
assert.equal(MAX_CHARGE, 99, '电量上限应为 99%');
assert.deepEqual(
  [...SCENE_ORDER],
  ['elevator', 'sync-meeting', 'headphones', 'icebreak', 'lunch', 'carpool'],
  '6 幕场景顺序应与立项一致',
);
assert.deepEqual(
  SCENES.map((scene) => scene.title),
  ['电梯与领导独处 30 秒', '2 小时拉齐会', '刚戴耳机被搭话', '新群破冰自我介绍', '午休被迫社交', '下班顺路拼车'],
  '6 幕标题应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.title),
  ['灵魂已开飞行模式', '强撑微笑省电侠', '精准控电平衡机', '自带移动充电机', '社牛快充永动机'],
  '5 种电池人设应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.id),
  [...TIER_ORDER],
  '电池人设顺序应与 TIER_ORDER 一致',
);
assert.equal(getDrainScene('elevator'), SCENES[0], 'getDrainScene 应返回同一对象');
assert.equal(getTierResult('airplane'), RESULTS[0], 'getTierResult 应返回同一对象');
assert.equal(DIM_LABEL['high-freq'], '高频社交耗电');
assert.equal(DIM_LABEL['small-talk'], '寒暄阻力');
assert.equal(BATTERY_STATE_LABEL.low, '低电量警告');
assert.equal(BATTERY_STATE_LABEL.mid, '中电运行稳定');
assert.equal(BATTERY_STATE_LABEL.high, '电量健康充足');

/* ---------- 6 幕场景与 3 档选项文案校验 ---------- */
SCENES.forEach((scene, sceneIndex) => {
  assert.equal(scene.options.length, 3, `${scene.title} 应为 3 个选项`);
  assert.ok(scene.code.startsWith(`DRAIN 0${sceneIndex + 1}`), `场景编号顺序不对：${scene.code}`);
  assert.ok(scene.code.length <= 26, `场景编号过长：${scene.code}`);
  assert.ok(scene.title.length >= 6 && scene.title.length <= 14, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 12 && scene.prompt.length <= 26, `场景提问长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.ok(scene.tip.length >= 20 && scene.tip.length <= 46, `回血法长度不合规（${scene.tip.length}）：${scene.tip}`);
  assert.ok(['high-freq', 'small-talk'].includes(scene.dim), `场景维度不合法：${scene.dim}`);
  assert.ok(scene.dimLabel.length >= 4 && scene.dimLabel.length <= 8, `场景维度标签不合规：${scene.dimLabel}`);

  const texts = new Set();
  const tags = new Set();
  const deltas = new Set();
  scene.options.forEach((option, index) => {
    assert.ok(option.text.length >= 8 && option.text.length <= 22, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.tag.length >= 2 && option.tag.length <= 6, `选项短标签长度不合规（${option.tag.length}）：${option.tag}`);
    assert.ok(option.note.length >= 8 && option.note.length <= 18, `选项反馈长度不合规（${option.note.length}）：${option.note}`);
    assert.ok(Number.isInteger(option.delta), `电量变化应为整数：${option.delta}`);
    assert.ok(option.delta >= -28 && option.delta <= 10, `电量变化幅度不合规：${option.delta}`);
    assert.notEqual(option.delta, 0, `建议每幕保留明确扣电或回血：${option.delta}`);
    texts.add(option.text);
    tags.add(option.tag);
    deltas.add(option.delta);
    assert.equal(deltaForPick(scene, index), option.delta, '选项电量变化应可读取');
  });
  assert.equal(texts.size, 3, `${scene.title} 的 3 个选项文案应互不相同`);
  assert.equal(tags.size, 3, `${scene.title} 的 3 个短标签应互不相同`);
  assert.equal(deltas.size, 3, `${scene.title} 的 3 个电量变化应互不相同`);
  assert.equal(deltaForPick(scene, -5), scene.options[0].delta, '越界低档应夹到 A');
  assert.equal(deltaForPick(scene, 99), scene.options[2].delta, '越界高档应夹到 C');
});

assert.equal(MAX_DIM_DRAIN['high-freq'], 76, '高频社交最大扣电应为 76');
assert.equal(MAX_DIM_DRAIN['small-talk'], 68, '寒暄阻力最大扣电应为 68');
assert.equal(MAX_RECOVERY, 54, '独处回血最大微充应为 54');

/* ---------- 电池人设文案与区间校验 ---------- */
const rangeBounds = [
  [0, 15],
  [16, 35],
  [36, 60],
  [61, 80],
  [81, 99],
];
RESULTS.forEach((result, index) => {
  assert.equal(result.no, `SB-12-0${index + 1}`, `${result.title} 编号格式不对`);
  assert.ok(result.en.length >= 8 && result.en.length <= 24, `${result.title} 英文名长度不合规`);
  assert.equal(result.min, rangeBounds[index][0], `${result.title} 区间下限不对`);
  assert.equal(result.max, rangeBounds[index][1], `${result.title} 区间上限不对`);
  assert.ok(result.range.includes(`${result.min}–${result.max}%`), `${result.title} 区间文案不对`);
  assert.ok(result.title.length >= 6 && result.title.length <= 9, `人设称号长度不合规（${result.title.length}）：${result.title}`);
  assert.ok(result.diagnosis.length >= 14 && result.diagnosis.length <= 24, `电池诊断长度不合规（${result.diagnosis.length}）：${result.diagnosis}`);
  assert.ok(result.colleagueNote.length >= 16 && result.colleagueNote.length <= 24, `同事说明长度不合规（${result.colleagueNote.length}）：${result.colleagueNote}`);
});
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 5, '电池人设 id 应唯一');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '电池人设名称应唯一');
assert.equal(new Set(RESULTS.map((result) => result.diagnosis)).size, 5, '电池诊断应唯一');
assert.equal(new Set(RESULTS.map((result) => result.colleagueNote)).size, 5, '同事说明应唯一');

/* ---------- 区间 / 状态 / 文案格式校验 ---------- */
assert.equal(classifyCharge(0), 'airplane');
assert.equal(classifyCharge(15), 'airplane');
assert.equal(classifyCharge(16), 'saver');
assert.equal(classifyCharge(35), 'saver');
assert.equal(classifyCharge(36), 'balancer');
assert.equal(classifyCharge(60), 'balancer');
assert.equal(classifyCharge(61), 'charger');
assert.equal(classifyCharge(80), 'charger');
assert.equal(classifyCharge(81), 'engine');
assert.equal(classifyCharge(99), 'engine');
assert.equal(stateForCharge(0), 'low');
assert.equal(stateForCharge(35), 'low');
assert.equal(stateForCharge(36), 'mid');
assert.equal(stateForCharge(60), 'mid');
assert.equal(stateForCharge(61), 'high');
assert.equal(stateForCharge(99), 'high');
assert.equal(clampCharge(-20), 0, '电量应夹到 0');
assert.equal(clampCharge(150), 99, '电量应夹到 99');
assert.equal(sanitizePick(-1), 0);
assert.equal(sanitizePick(9), 2);
assert.equal(formatSignedDelta(-20), '−20%');
assert.equal(formatSignedDelta(10), '+10%');
assert.equal(formatSignedDelta(0), '0%');

/* ---------- 电量逐幕结算与回滚校验 ---------- */
const samplePicks = [2, 1, 1, 1, 1, 2];
assert.equal(chargeForChoices(samplePicks, 0), 90, '第 0 幕前应为初始 90%');
assert.equal(chargeForChoices(samplePicks, 1), 70, '电梯硬聊后应为 70%');
assert.equal(chargeForChoices(samplePicks, 2), 66, '拉齐会点头后应为 66%');
assert.equal(chargeForChoices(samplePicks, 3), 63, '耳机先听后应为 63%');
assert.equal(chargeForChoices(samplePicks, 4), 57, '破冰表情包后应为 57%');
assert.equal(chargeForChoices(samplePicks, 5), 54, '午休边听后应为 54%');
assert.equal(chargeForChoices(samplePicks, 6), 46, '拼车戴耳机后应为 46%');
// 返回上一题（缩短 limit）时应准确回滚到该题之前的状态
assert.equal(chargeForChoices(samplePicks, 5), 54, '回滚到第 6 幕前应回到 54%');
assert.equal(chargeForChoices(samplePicks, 2), 66, '回滚到第 3 幕前应回到 66%');
assert.equal(chargeForChoices([null, null, null, null, null, null], 6), 90, '未作答时应保持初始电量');
assert.equal(chargeForChoices([2, 0, 0, 0, 0, 0], 6), 0, '连续重耗电应夹在 0%');
assert.equal(chargeForChoices([1, 2, 2, 2, 2, 1], 6), 99, '连续回血应封顶 99%');
// 中途触底后回血：按顺序每步夹紧
assert.equal(chargeForChoices([2, 0, 0, 0, 2, 2], 6), 2, '触底后回血再扣电应按顺序结算');
assert.equal(chargeForChoices([2, 0, 0, 0, 2, 1], 6), 18, '触底后连续回血应按顺序结算');

/* ---------- 科学依据、配文与配色校验 ---------- */
assert.ok(SOCIAL_BATTERY_SCIENCE_NOTE.includes('唤醒水平与社交能耗模型'), '科学依据应标注唤醒水平与社交能耗模型');
assert.ok(SOCIAL_BATTERY_SCIENCE_NOTE.includes('内外向能量消耗与独处恢复机制'), '科学依据应标注内外向能耗机制');
assert.ok(SOCIAL_BATTERY_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '科学依据应含非医学声明');
assert.ok(SOCIAL_BATTERY_RESULT_SCIENCE.includes('729'), '结果页依据应写明 729 条路径');
assert.ok(SOCIAL_BATTERY_RESULT_SCIENCE.includes('3⁶'), '结果页依据应写明 3⁶');
assert.ok(SOCIAL_BATTERY_CAPTION_HASHTAGS.includes('#社交电量'), '配文话题应含社交电量');
assert.equal(SOCIAL_BATTERY_SHARE_URL, 'https://wanqing.wang/office-lab/social-battery/', '分享地址应兼容 BASE_PATH');
assert.equal(BATTERY_PALETTE.accent, '#0284C7', '主题色应为 #0284C7');
assert.equal(BATTERY_PALETTE.low, '#DC2626', '低电红应为 #DC2626');
assert.equal(BATTERY_PALETTE.high, '#16A34A', '满电绿应为 #16A34A');
assert.equal(stateColor('low'), '#DC2626');
assert.equal(stateColor('mid'), '#0284C7');
assert.equal(stateColor('high'), '#16A34A');

/* ---------- 大电池 SVG 同构校验 ---------- */
const svgLow = batterySvg({ percent: 12, className: 'sb-battery-svg' });
const svgMid = batterySvg({ percent: 48, className: 'sb-battery-svg' });
const svgHigh = batterySvg({ percent: 92, className: 'sb-battery-svg' });
const svgZero = batterySvg({ percent: 0, className: 'sb-battery-svg' });
assert.ok(svgLow.startsWith('<svg') && svgLow.endsWith('</svg>'), '电池 SVG 结构不完整');
assert.ok(svgLow.includes(`viewBox="0 0 ${BATTERY_GEOMETRY.viewW} ${BATTERY_GEOMETRY.viewH}"`), '电池 SVG viewBox 不符合约定');
assert.ok(svgLow.includes('#DC2626'), '12% 电池应为低电红');
assert.ok(svgMid.includes('#0284C7'), '48% 电池应为中电蓝');
assert.ok(svgHigh.includes('#16A34A'), '92% 电池应为满电绿');
assert.ok(svgLow.includes('aria-hidden="true"'), '装饰性电池图标应隐藏辅助技术');
assert.ok(batterySvg({ percent: 50, label: '50%' }).includes('aria-label="50%"'), '显式 label 应输出 aria-label');
assert.equal(batteryFillWidth(0), 0, '0% 电量填充应为 0');
assert.ok(batteryFillWidth(1) >= 6, '非零低电量应保留可见小格');
const innerW = BATTERY_GEOMETRY.bodyW - 2 * (BATTERY_GEOMETRY.stroke + BATTERY_GEOMETRY.pad);
assert.ok(batteryFillWidth(99) <= innerW, '99% 电量不应溢出内腔');
assert.ok(!svgZero.includes('rx="' + Math.min(10, 0) + '" fill="#DC2626"'), '0% 不应绘制填充');
assert.ok(svgZero.includes('#FEE2E2'), '0% 电池应保留浅红轨道');

/* ---------- 穷举 3⁶ = 729 条路径 ---------- */
const TOTAL = 3 ** SCENES.length;
assert.equal(TOTAL, 729, '应当有 3^6 = 729 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const serials = new Set();
const topDrainSeen = new Set();
let zeroDrainCount = 0;

for (let mask = 0; mask < TOTAL; mask += 1) {
  let cursor = mask;
  const picks = SCENES.map(() => {
    const pick = cursor % 3;
    cursor = Math.floor(cursor / 3);
    return pick;
  });

  const features = featuresFromChoices(picks);
  const score = scoreSocialBattery(picks);

  // 逐幕手算对照（每步夹在 0–99%）
  const expectedDrains = Object.fromEntries(SCENE_ORDER.map((key) => [key, 0]));
  const expectedDims = { highFreq: 0, smallTalk: 0, recovery: 0 };
  let expectedCharge = INITIAL_CHARGE;
  let expectedTopKey = null;
  let expectedTopValue = 0;
  SCENES.forEach((scene, sceneIndex) => {
    const option = scene.options[picks[sceneIndex]];
    expectedCharge = Math.max(0, Math.min(99, expectedCharge + option.delta));
    const drain = Math.max(0, -option.delta);
    expectedDrains[scene.key] = drain;
    if (drain > 0) {
      if (scene.dim === 'high-freq') expectedDims.highFreq += drain;
      else expectedDims.smallTalk += drain;
    }
    if (option.delta > 0) expectedDims.recovery += option.delta;
    if (drain > expectedTopValue) {
      expectedTopValue = drain;
      expectedTopKey = scene.key;
    }
  });

  assert.deepEqual(features.levels, picks, '档位记录应与选择一致');
  assert.equal(features.charge, expectedCharge, '电量结算不一致');
  assert.ok(features.charge >= 0 && features.charge <= 99, `电量应在 0–99：${features.charge}`);
  assert.equal(features.state, stateForCharge(expectedCharge), '电量状态不一致');
  assert.deepEqual(features.drains, expectedDrains, '各幕扣电计算不一致');
  const expectedDimsNormalized = {
    highFreq: Math.round((expectedDims.highFreq / MAX_DIM_DRAIN['high-freq']) * 100),
    smallTalk: Math.round((expectedDims.smallTalk / MAX_DIM_DRAIN['small-talk']) * 100),
    recovery: Math.round((expectedDims.recovery / MAX_RECOVERY) * 100),
  };
  assert.deepEqual(features.dimensions, expectedDimsNormalized, '三维读数不一致');
  for (const value of Object.values(features.dimensions)) {
    assert.ok(value >= 0 && value <= 100, `三维读数应在 0–100：${value}`);
  }

  if (expectedTopValue <= 0) {
    zeroDrainCount += 1;
    assert.equal(features.topDrain, null);
    assert.equal(features.topDrainValue, 0);
    assert.equal(features.topDrainDelta, 0);
    assert.equal(score.topDrainText, ZERO_DRAIN_TEXT, '无耗电元凶文案不一致');
    assert.equal(score.tip, ZERO_DRAIN_TIP, '无耗电元凶回血法不一致');
  } else {
    assert.equal(features.topDrain, expectedTopKey, 'Top 1 元凶不一致');
    assert.equal(features.topDrainValue, expectedTopValue, 'Top 1 元凶分值不一致');
    const scene = SCENES.find((item) => item.key === expectedTopKey);
    const option = scene.options[picks[SCENES.indexOf(scene)]];
    assert.equal(features.topDrainDelta, option.delta, 'Top 1 元凶电量变化不一致');
    assert.equal(score.topDrainText, `${scene.title} · ${option.tag}（−${expectedTopValue}%）`, '元凶文案不一致');
    assert.equal(score.tip, scene.tip, '回血法应来自 Top 1 元凶');
    assert.equal(topDrainTextFor(features), score.topDrainText);
    topDrainSeen.add(expectedTopKey);
  }

  // 人设判定确定且与区间一致
  const expectedId = classifyCharge(features.charge);
  assert.equal(score.resultId, expectedId, 'scoreSocialBattery 与 classifyCharge 不同源');
  assert.equal(score.result.id, expectedId, 'result 与 resultId 不一致');
  assert.equal(score.result, getTierResult(expectedId), 'result 与 getTierResult 不一致');
  assert.ok(
    features.charge >= score.result.min && features.charge <= score.result.max,
    `${score.result.title} 电量落在区间外：${features.charge}`,
  );

  // 流水号：确定性、唯一、格式固定
  assert.equal(score.serial, serialForChoices(picks), '流水号生成不一致');
  assert.match(score.serial, /^SB12-\d{4}$/, `流水号格式不对：${score.serial}`);
  serials.add(score.serial);

  counts[score.resultId] += 1;
  if (!samples[score.resultId]) {
    samples[score.resultId] = {
      picks: [...picks],
      charge: score.charge,
      serial: score.serial,
      topDrain: score.topDrain,
    };
  }
}

assert.equal(serials.size, TOTAL, '729 条路径的流水号应互不重复');
assert.ok(zeroDrainCount >= 1, '应存在全程回血、无耗电元凶的路径');
for (const key of SCENE_ORDER) {
  assert.ok(topDrainSeen.has(key), `场景 ${key} 从未成为耗电 Top 1 元凶`);
}

console.log(`总路径：${TOTAL}`);
console.log('电池人设分布：');
let minShare = 1;
let maxShare = 0;
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sample = samples[result.id];
  const sampleText = sample
    ? sample.picks.map((pick) => String.fromCharCode(65 + pick)).join('')
    : '';
  console.log(
    `  ${result.no} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(2)}%)  示例：${sampleText} · ${sample ? sample.charge : '--'}% · ${sample ? sample.serial : ''}`,
  );
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.12, `${result.title} 占比低于 12%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.30, `${result.title} 占比高于 30%：${count} / ${TOTAL}`);
}
assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 729',
);

// 极值可复现：全回血 = 99% 社牛快充永动机且无元凶；全重耗电 = 0% 灵魂已开飞行模式
const bestPicks = [1, 2, 2, 2, 2, 1];
const worstPicks = [2, 0, 0, 0, 0, 0];
const best = scoreSocialBattery(bestPicks);
const worst = scoreSocialBattery(worstPicks);
assert.equal(best.charge, 99, '最优路径应为 99%');
assert.equal(best.resultId, 'engine', '最优路径应为社牛快充永动机');
assert.equal(best.topDrain, null, '最优路径应无耗电元凶');
assert.equal(best.dimensions.recovery, 100, '最优路径独处回血应为 100');
assert.equal(worst.charge, 0, '最差路径应为 0%');
assert.equal(worst.resultId, 'airplane', '最差路径应为灵魂已开飞行模式');
assert.equal(worst.topDrain, 'carpool', '最差路径 Top 1 元凶应为下班顺路拼车');
assert.equal(worst.topDrainValue, 28, '最差路径 Top 1 应扣 28%');
assert.equal(worst.dimensions.highFreq, 100, '最差路径高频社交耗电应为 100');
assert.equal(worst.dimensions.smallTalk, 100, '最差路径寒暄阻力应为 100');
assert.equal(worst.dimensions.recovery, 0, '最差路径独处回血应为 0');

// 封面样例：46% 精准控电平衡机
const sample = scoreSocialBattery(samplePicks);
assert.equal(sample.charge, 46, '样例电量应为 46%');
assert.equal(sample.resultId, 'balancer', '样例应为精准控电平衡机');
assert.equal(sample.topDrain, 'elevator', '样例 Top 1 元凶应为电梯硬聊');
assert.equal(sample.topDrainText, '电梯与领导独处 30 秒 · 硬聊一路（−20%）');
assert.equal(sample.serial, 'SB12-0609');

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 16, '目录应登记 16 个测试');
const batterySite = getSite('social-battery');
assert.ok(batterySite, '目录应登记 social-battery');
assert.equal(batterySite.title, '社交电量残余检测');
assert.equal(batterySite.category, '情绪续航', '第 12 号应归入情绪续航');
assert.equal(batterySite.accent, '#0284C7', '第 12 号主题色应为 #0284C7');
assert.equal(batterySite.specimen, 'battery', '第 12 号标本类型应为 battery');
assert.equal(batterySite.isNew, true, '第 12 号应标记为新上线');
assert.ok(batterySite.hook.length <= 18, '第 12 号 hook 不应过长');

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
assert.equal(pairSeen.size, 48, '全站应有 48 个不重复的推荐关系');
assert.deepEqual(
  getRecommendations('social-battery', 3).map((item) => item.slug),
  ['comm-style', 'friday-escape', 'side-hustle'],
  'social-battery 应顺时针推荐 3 个跨分类测试',
);
assert.equal(SITE_CATALOG.filter((site) => site.category === '情绪续航').length, 4, '情绪续航应共有 4 场测试');

console.log('跨测推荐：16 个测试各被推荐 2–4 次、全部跨分类、48 组推荐关系无重复。');
console.log(
  `校验通过：729 条路径、5 种电池人设全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 12%），电量回滚与三维读数合规。`,
);
