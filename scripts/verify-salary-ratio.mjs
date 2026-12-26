/**
 * 穷举《你的工位赚钱性价比小票》4⁵ = 1024 条作答路径，
 * 验证 5 种账单结论全部可达、每档占比 ≥ 12%、文案结构与核算规则符合约定；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-salary-ratio.mjs
 */
import assert from 'node:assert/strict';
import {
  BASE_RATIO,
  BILL_ORDER,
  KIND_LABEL,
  MAX_COST,
  MAX_REWARD,
  METRIC_ORDER,
  RESULTS,
  SALARY_CAPTION_HASHTAGS,
  SALARY_RESULT_SCIENCE,
  SALARY_SCIENCE_NOTE,
  SALARY_SHARE_URL,
  SCENES,
  ZERO_LOSS_TEXT,
  ZERO_LOSS_TIP,
  classifyRatio,
  featuresFromPicks,
  formatSignedPoints,
  getBillResult,
  getMetricScene,
  liveReceipt,
  lossTextFor,
  pointsForLevel,
  scoreSalaryRatio,
  serialForPicks,
} from '../src/lib/salary-ratio-core.ts';
import {
  BARCODE_UNITS,
  RECEIPT_PALETTE,
  barcodeBars,
  barcodeSvg,
} from '../src/lib/salary-ratio-art.ts';
import {
  SITE_CATALOG,
  getRecommendations,
  getSite,
} from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 5, '应有 5 项体感核算指标');
assert.equal(RESULTS.length, 5, '应有 5 种账单结论');
assert.equal(BASE_RATIO, 50, '性价比基准分应为 50');
assert.equal(MAX_COST, 48, '付出端满分应为 48');
assert.equal(MAX_REWARD, 48, '回报端满分应为 48');
assert.deepEqual([...METRIC_ORDER], ['commute', 'overtime', 'wear', 'salary', 'growth'], '指标顺序应与立项一致');
assert.deepEqual(
  SCENES.map((scene) => scene.title),
  ['单程通勤耗能', '每周隐性加班', '日常情绪磨损', '薪资与福利满足度', '成长与简历镀金度'],
  '5 项指标名称应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.title),
  ['神仙工位 · 建议焊死', '稳健回本打工人', '微妙平衡待观望', '情绪补贴急缺户', '用爱发电慈善家'],
  '5 种账单结论应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.id),
  [...BILL_ORDER],
  '账单结论顺序应与 BILL_ORDER 一致',
);

assert.equal(getMetricScene('commute'), SCENES[0], 'getMetricScene 应返回同一对象');
assert.equal(getBillResult('dream-spot'), RESULTS[0], 'getBillResult 应返回同一对象');
assert.equal(KIND_LABEL.cost, '付出项');
assert.equal(KIND_LABEL.reward, '回报项');

/* ---------- 5 项指标与 4 档文案校验 ---------- */
let costWeight = 0;
let rewardWeight = 0;

SCENES.forEach((scene, sceneIndex) => {
  assert.equal(scene.levels.length, 4, `${scene.title} 应为 4 档点选`);
  assert.equal(scene.weight % 3, 0, `${scene.title} 权重应能被 3 整除：${scene.weight}`);
  assert.ok(scene.code.startsWith(`SCAN 0${sceneIndex + 1}`), `扫码编号顺序不对：${scene.code}`);
  assert.ok(scene.code.length <= 26, `扫码编号过长：${scene.code}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 10, `指标标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 12 && scene.prompt.length <= 24, `指标提问长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.ok(scene.tip.length >= 20 && scene.tip.length <= 46, `回本建议长度不合规（${scene.tip.length}）：${scene.tip}`);
  if (scene.kind === 'cost') costWeight += scene.weight;
  else rewardWeight += scene.weight;

  const optionTexts = new Set();
  const optionShorts = new Set();
  scene.levels.forEach((option, index) => {
    assert.ok(option.text.length >= 8 && option.text.length <= 20, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.short.length >= 2 && option.short.length <= 7, `预览短标签长度不合规（${option.short.length}）：${option.short}`);
    assert.ok(option.note.length >= 8 && option.note.length <= 18, `选项反馈长度不合规（${option.note.length}）：${option.note}`);
    optionTexts.add(option.text);
    optionShorts.add(option.short);
    assert.equal(pointsForLevel(scene, index), (scene.weight / 3) * index, '档位分值应按权重均分');
  });
  assert.equal(optionTexts.size, 4, `${scene.title} 的 4 档文案应互不相同`);
  assert.equal(optionShorts.size, 4, `${scene.title} 的 4 个短标签应互不相同`);
  assert.equal(pointsForLevel(scene, -2), 0, '越界低档应夹到 0');
  assert.equal(pointsForLevel(scene, 99), scene.weight, '越界高档应夹到权重满分');
});

assert.equal(costWeight, MAX_COST, '付出端权重合计应等于 48');
assert.equal(rewardWeight, MAX_REWARD, '回报端权重合计应等于 48');

/* ---------- 账单结论文案校验 ---------- */
RESULTS.forEach((result, index) => {
  assert.equal(result.no, `SR-11-0${index + 1}`, `${result.title} 编号格式不对`);
  assert.ok(result.en.startsWith('THE '), `${result.title} 英文名格式不对`);
  assert.ok(result.title.length >= 5 && result.title.length <= 11, `账单结论长度不合规（${result.title.length}）：${result.title}`);
  assert.ok(result.verdict.length >= 12 && result.verdict.length <= 22, `账单判词长度不合规（${result.verdict.length}）：${result.verdict}`);
  assert.ok(result.stamp.length >= 3 && result.stamp.length <= 4, `绿章文案长度不合规：${result.stamp}`);
  assert.ok(result.range.includes('指数'), `${result.title} 应标注指数区间`);
});
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 5, '账单结论 id 应唯一');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '账单结论名称应唯一');
assert.equal(new Set(RESULTS.map((result) => result.stamp)).size, 5, '绿章文案应唯一');

/* ---------- 分值格式与实时预览校验 ---------- */
assert.equal(formatSignedPoints('cost', 0), '0');
assert.equal(formatSignedPoints('cost', 15), '−15');
assert.equal(formatSignedPoints('reward', 0), '+0');
assert.equal(formatSignedPoints('reward', 30), '+30');

const previewEmpty = liveReceipt([null, null, null, null, null]);
assert.equal(previewEmpty.answered, 0);
assert.equal(previewEmpty.lines.length, 0);
const previewPartial = liveReceipt([2, null, 1, null, null]);
assert.equal(previewPartial.answered, 2);
assert.equal(previewPartial.cost, 10 + 5);
assert.equal(previewPartial.reward, 0);
assert.equal(previewPartial.lines[0].title, '单程通勤耗能');
assert.equal(previewPartial.lines[0].pointsText, '−10');
assert.equal(previewPartial.lines[1].short, '奶茶回血');
const previewFull = liveReceipt([0, 0, 0, 3, 3]);
assert.equal(previewFull.answered, 5);
assert.equal(previewFull.cost, 0);
assert.equal(previewFull.reward, 48);
assert.deepEqual(previewFull.lines.map((line) => line.pointsText), ['0', '0', '0', '+30', '+18']);

/* ---------- 科学依据与声明校验 ---------- */
assert.ok(SALARY_SCIENCE_NOTE.includes('付出-回报失衡模型'), '科学依据应标注付出-回报失衡模型');
assert.ok(SALARY_SCIENCE_NOTE.includes('Effort-Reward Imbalance'), '科学依据应标注英文 ERI 全称');
assert.ok(SALARY_SCIENCE_NOTE.includes('ERI'), '科学依据应标注 ERI');
assert.ok(SALARY_SCIENCE_NOTE.includes('不作为医学、专业心理诊疗或财务/薪酬建议'), '科学依据应含非医学/非专业财务声明');
assert.ok(SALARY_RESULT_SCIENCE.includes('1024'), '结果页依据应写明 1024 条路径');
assert.ok(SALARY_RESULT_SCIENCE.includes('ERI'), '结果页依据应写明 ERI');
assert.ok(SALARY_CAPTION_HASHTAGS.includes('#工位性价比'), '配文话题应含工位性价比');
assert.equal(SALARY_SHARE_URL, 'https://wanqing.wang/office-lab/salary-ratio/', '分享地址应兼容 BASE_PATH');
assert.equal(RECEIPT_PALETTE.accent, '#0F766E', '主题色应为 #0F766E');
assert.equal(RECEIPT_PALETTE.ink, '#18181B', '小票炭墨应为 #18181B');
assert.equal(RECEIPT_PALETTE.green, '#16A34A', '收银印章绿应为 #16A34A');

/* ---------- 条码确定性校验 ---------- */
const barsA = barcodeBars('SR11-0327');
const barsB = barcodeBars('SR11-0327');
const barsC = barcodeBars('SR11-0328');
assert.deepEqual(barsA, barsB, '同一流水号应生成同一条码');
assert.notDeepEqual(barsA, barsC, '不同流水号应生成不同条码');
assert.ok(barsA.length >= 12, '条码竖条数量偏少');
assert.ok(barsA.every((bar, index) => bar.x >= 0 && bar.w >= 2 && bar.w <= 5 && (index === 0 || bar.x > barsA[index - 1].x)));
assert.ok(barsA.every((bar) => bar.x + bar.w <= BARCODE_UNITS), '条码不应超出绘图区');
const svgLow = barcodeSvg({ seed: 'SR11-0001', className: 'sr-barcode-svg' });
const svgHigh = barcodeSvg({ seed: 'SR11-1024', className: 'sr-barcode-svg' });
assert.ok(svgLow.startsWith('<svg') && svgLow.endsWith('</svg>'), '条码 SVG 结构不完整');
assert.ok(svgLow.includes('viewBox="0 0 160 36"'), '条码 SVG viewBox 不符合约定');
assert.notEqual(svgLow, svgHigh, '不同流水号应生成不同条码 SVG');

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const TOTAL = 4 ** SCENES.length;
assert.equal(TOTAL, 1024, '应当有 4^5 = 1024 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const serials = new Set();
const biggestLossSeen = new Set();
let zeroLossCount = 0;

for (let mask = 0; mask < TOTAL; mask += 1) {
  let cursor = mask;
  const picks = SCENES.map(() => {
    const pick = cursor % 4;
    cursor = Math.floor(cursor / 4);
    return pick;
  });

  const features = featuresFromPicks(picks);
  const score = scoreSalaryRatio(picks);

  // 逐项手算对照
  const expectedLosses = Object.fromEntries(METRIC_ORDER.map((key) => [key, 0]));
  let expectedCost = 0;
  let expectedReward = 0;
  SCENES.forEach((scene, sceneIndex) => {
    const points = pointsForLevel(scene, picks[sceneIndex]);
    if (scene.kind === 'cost') {
      expectedCost += points;
      expectedLosses[scene.key] = points;
    } else {
      expectedReward += points;
      expectedLosses[scene.key] = scene.weight - points;
    }
  });
  assert.deepEqual(features.levels, picks, '档位记录应与选择一致');
  assert.equal(features.cost, expectedCost, '付出合计不一致');
  assert.equal(features.reward, expectedReward, '回报合计不一致');
  assert.equal(features.ratio, 50 - expectedCost + expectedReward, '性价比指数公式不一致');
  assert.ok(features.ratio >= 2 && features.ratio <= 98, `性价比指数应在 2–98：${features.ratio}`);
  assert.deepEqual(features.losses, expectedLosses, '各项扣分计算不一致');

  // 最大扣分项：并列时按指标顺序取靠前者；全为 0 时为空
  let expectedKey = null;
  let expectedValue = 0;
  for (const key of METRIC_ORDER) {
    if (expectedLosses[key] > expectedValue) {
      expectedValue = expectedLosses[key];
      expectedKey = key;
    }
  }
  assert.equal(features.biggestLoss, expectedKey, '最大扣分项不一致');
  assert.equal(features.biggestLossValue, expectedValue, '最大扣分项分值不一致');

  if (expectedKey === null) {
    zeroLossCount += 1;
    assert.equal(features.biggestLossValue, 0);
    assert.equal(features.biggestLoss, null);
    assert.equal(score.biggestLossText, ZERO_LOSS_TEXT, '无扣分项文案不一致');
    assert.equal(score.tip, ZERO_LOSS_TIP, '无扣分项建议不一致');
  } else {
    biggestLossSeen.add(expectedKey);
    const scene = SCENES.find((item) => item.key === expectedKey);
    const verb = scene.kind === 'cost' ? '多耗' : '少拿';
    assert.equal(score.biggestLossText, `${scene.title} · ${verb} ${expectedValue} 分`, '最大扣分项文案不一致');
    assert.equal(score.tip, scene.tip, '回本建议应来自最大扣分项');
    assert.equal(lossTextFor(features), score.biggestLossText);
  }

  // 结论判定确定且一致
  const expectedId = classifyRatio(features.ratio);
  assert.equal(score.resultId, expectedId, 'scoreSalaryRatio 与 classifyRatio 不同源');
  assert.equal(score.result.id, expectedId, 'result 与 resultId 不一致');
  assert.equal(score.result, getBillResult(expectedId), 'result 与 getBillResult 不一致');

  // 流水号：确定性、唯一、格式固定
  assert.equal(score.serial, serialForPicks(picks), '流水号生成不一致');
  assert.match(score.serial, /^SR11-\d{4}$/, `流水号格式不对：${score.serial}`);
  serials.add(score.serial);

  counts[score.resultId] += 1;
  if (!samples[score.resultId]) {
    samples[score.resultId] = {
      picks: [...picks],
      ratio: score.ratio,
      serial: score.serial,
      tipFrom: expectedKey,
    };
  }
}

assert.equal(serials.size, TOTAL, '1024 条路径的流水号应互不重复');
assert.ok(zeroLossCount >= 1, '应存在无扣分项的满分路径');
for (const key of METRIC_ORDER) {
  assert.ok(biggestLossSeen.has(key), `指标 ${key} 从未成为最大扣分项`);
}

console.log(`总路径：${TOTAL}`);
console.log('账单结论分布：');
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
    `  ${result.no} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(2)}%)  示例：${sampleText} · ${sample ? sample.ratio : '--'} 分 · ${sample ? sample.serial : ''}`,
  );
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.12, `${result.title} 占比低于 12%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.30, `${result.title} 占比高于 30%：${count} / ${TOTAL}`);
}
assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 1024',
);

// 极值可复现：全 0 档付出 + 全 3 档回报 = 98，反向 = 2
const bestPicks = [0, 0, 0, 3, 3];
const worstPicks = [3, 3, 3, 0, 0];
const best = scoreSalaryRatio(bestPicks);
const worst = scoreSalaryRatio(worstPicks);
assert.equal(best.ratio, 98, '最优路径应为 98 分');
assert.equal(best.resultId, 'dream-spot', '最优路径应为神仙工位 · 建议焊死');
assert.equal(best.biggestLoss, null, '最优路径应无扣分项');
assert.equal(worst.ratio, 2, '最差路径应为 2 分');
assert.equal(worst.resultId, 'charity-generator', '最差路径应为用爱发电慈善家');
assert.equal(worst.biggestLoss, 'salary', '最差路径最大扣分项应为薪资与福利满足度');
assert.equal(worst.biggestLossValue, 30, '最差路径最大扣分项应为 30 分');

/* ---------- 跨测推荐轮换校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const salarySite = getSite('salary-ratio');
assert.ok(salarySite, '目录应登记 salary-ratio');
assert.equal(salarySite.title, '你的工位赚钱性价比小票');
assert.equal(salarySite.category, '天赋搞钱', '第 11 号应归入天赋搞钱');
assert.equal(salarySite.accent, '#0F766E', '第 11 号主题色应为 #0F766E');
assert.equal(salarySite.specimen, 'receipt', '第 11 号标本类型应为 receipt');
assert.equal(salarySite.isNew, true, '第 11 号应标记为新上线');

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
  // 确定性：重复调用结果一致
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

// 全站每个测试都应被推荐 2–4 次（21 × 3 = 63 个推荐位）
for (const slug of slugs) {
  assert.ok(
    recommendHits[slug] >= 2 && recommendHits[slug] <= 4,
    `${slug} 被推荐 ${recommendHits[slug]} 次，应在 2–4 次之间`,
  );
}
assert.equal(pairSeen.size, 63, '全站应有 63 个不重复的推荐关系');
assert.deepEqual(
  getRecommendations('salary-ratio', 3).map((item) => item.slug),
  ['social-battery', 'comm-style', 'friday-escape'],
  'salary-ratio 应顺时针推荐 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('salary-ratio', 2).length, 2, 'limit 参数应生效');

console.log(`跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。`);
console.log(
  `校验通过：1024 条路径、5 种账单结论全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 12%），4 档文案与流水号唯一性合规。`,
);
