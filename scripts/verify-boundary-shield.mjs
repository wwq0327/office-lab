/**
 * 穷举《职场边界感防御测试》3⁶ = 729 条作答路径，
 * 验证 5 种边界人设全部可达、每档占比 ≥ 12%，文案长度与结构符合约定。
 *
 * 运行：node scripts/verify-boundary-shield.mjs
 */
import assert from 'node:assert/strict';
import {
  BOUNDARY_CAPTION_HASHTAGS,
  BOUNDARY_DIMENSIONS,
  BOUNDARY_ORDER,
  BOUNDARY_RESULT_SCIENCE,
  BOUNDARY_SCIENCE_NOTE,
  BOUNDARY_SHARE_URL,
  DIM_ORDER,
  HARDNESS_LABEL,
  REFUSAL_SCRIPTS,
  RESULTS,
  SCENES,
  classifyFeatures,
  defenseFromTotal,
  featuresFromPicks,
  findWeakest,
  getBoundaryResult,
  getDimension,
  meterStatus,
  scoreBoundary,
} from '../src/lib/boundary-shield-core.ts';
import { SHIELD_CHECK_PATH, SHIELD_INNER_PATH, SHIELD_OUTER_PATH, shieldSvg } from '../src/lib/boundary-shield-art.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 6, '应有 6 幕越界现场');
assert.equal(RESULTS.length, 5, '应有 5 种边界人设');
assert.equal(BOUNDARY_DIMENSIONS.length, 3, '职场自我保护应有 3 个边界维度');
assert.deepEqual(
  BOUNDARY_DIMENSIONS.map((item) => item.label),
  ['时间边界', '职责边界', '情绪边界'],
  '三维边界名称应与立项一致',
);
assert.deepEqual([...DIM_ORDER], ['time', 'duty', 'emotion'], '维度顺序应与约定一致');
assert.deepEqual(
  RESULTS.map((result) => result.title),
  ['礼貌铁壁守门员', '柔韧太极大师', '看人下菜边界侠', '间歇性心软星人', '无痛背锅海绵体'],
  '5 种边界人设应与立项一致',
);

const sceneIds = new Set(SCENES.map((scene) => scene.id));
assert.equal(sceneIds.size, 6, '场景 id 应唯一');

const dimSceneCount = Object.fromEntries(DIM_ORDER.map((key) => [key, 0]));
const hardnessCover = [0, 1, 2];

SCENES.forEach((scene, sceneIndex) => {
  assert.equal(scene.options.length, 3, `${scene.id} 应为 3 选 1`);
  assert.ok(DIM_ORDER.includes(scene.dim), `${scene.id} 维度非法：${scene.dim}`);
  dimSceneCount[scene.dim] += 1;
  assert.ok(scene.code.length > 0 && scene.code.length <= 24, `场景编号不合规：${scene.code}`);
  assert.ok(scene.code.startsWith(`SCENE 0${sceneIndex + 1}`), `场景编号顺序不对：${scene.code}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 12, `场景标题不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 10 && scene.prompt.length <= 24, `场景提问不合规（${scene.prompt.length}）：${scene.prompt}`);

  const hardnesses = scene.options.map((option) => option.hardness).sort();
  assert.deepEqual(hardnesses, hardnessCover, `${scene.id} 的 3 个选项应恰好覆盖 退让/弹性/守住 三档`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 8 && option.text.length <= 16, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 8 && option.note.length <= 18, `选项反馈长度不合规（${option.note.length}）：${option.note}`);
    assert.ok(HARDNESS_LABEL[option.hardness], `缺少硬度标签：${option.hardness}`);
  }
});

for (const key of DIM_ORDER) {
  assert.equal(dimSceneCount[key], 2, `${key} 维度应恰好有 2 幕场景`);
}

RESULTS.forEach((result, index) => {
  assert.equal(result.id, BOUNDARY_ORDER[index], `${result.title} 顺序应与 BOUNDARY_ORDER 一致`);
  assert.equal(result.no, `BS-10-0${index + 1}`, `${result.title} 编号格式不对`);
  assert.equal(getBoundaryResult(result.id), result, 'getBoundaryResult 应返回同一对象');
  assert.ok(result.en.startsWith('THE '), `${result.title} 英文名格式不对`);
  assert.ok(result.title.length >= 5 && result.title.length <= 8, `人设称号长度不合规（${result.title.length}）：${result.title}`);
  assert.ok(result.verdict.length >= 10 && result.verdict.length <= 22, `防线判词长度不合规（${result.verdict.length}）：${result.verdict}`);
  assert.ok(result.modelLabel.includes('边界'), `${result.title} 应标注对应边界模型`);
});
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 5, '人设 id 应唯一');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '人设称号应唯一');

/* ---------- 拒绝话术校验 ---------- */
for (const key of DIM_ORDER) {
  const scripts = REFUSAL_SCRIPTS[key];
  assert.equal(scripts.length, 3, `${key} 应配发 3 句拒绝话术`);
  assert.equal(new Set(scripts).size, 3, `${key} 的 3 句拒绝话术应互不相同`);
  scripts.forEach((script) => {
    assert.ok(script.length >= 18 && script.length <= 36, `话术长度不合规（${script.length}）：${script}`);
    assert.ok(/[你您我]/.test(script), `话术应使用第一/第二人称：${script}`);
    assert.ok(script.endsWith('？') || script.endsWith('。') || script.endsWith('哦。'), `话术应以完整句号收尾：${script}`);
  });
}

/* ---------- 盾牌徽章 SVG 校验 ---------- */
const svgLow = shieldSvg({ score: 10 });
const svgHigh = shieldSvg({ score: 90 });
assert.ok(svgLow.startsWith('<svg') && svgLow.endsWith('</svg>'), '盾牌 SVG 结构不完整');
for (const path of [SHIELD_OUTER_PATH, SHIELD_INNER_PATH, SHIELD_CHECK_PATH]) {
  assert.ok(svgLow.includes(path), '盾牌 SVG 应复用统一路径数据');
}
assert.notEqual(svgLow, svgHigh, '不同防御分应生成不同液面高度的盾牌 SVG');

/* ---------- 科学依据与免责声明 ---------- */
assert.ok(BOUNDARY_SCIENCE_NOTE.includes('个人边界模型'), '科学依据应标注个人边界模型');
for (const keyword of ['渗透型', '模糊型', '弹性健康型', '刚性边界', '时间边界', '职责边界', '情绪边界']) {
  assert.ok(BOUNDARY_SCIENCE_NOTE.includes(keyword), `科学依据缺少关键词：${keyword}`);
}
assert.ok(BOUNDARY_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '科学依据应含非医学免责声明');
assert.ok(BOUNDARY_RESULT_SCIENCE.includes('729'), '结果页依据应写明 729 条防御路径');
assert.ok(BOUNDARY_CAPTION_HASHTAGS.includes('#职场边界感'), '配文话题应含职场边界感');
assert.equal(BOUNDARY_SHARE_URL, 'https://wanqing.wang/office-lab/boundary-shield/', '分享地址应兼容 BASE_PATH');

/* ---------- 实时防线仪状态 ---------- */
assert.ok(meterStatus(0, 50).includes('等待'), '未作答时防线仪应处于待命状态');
assert.notEqual(meterStatus(2, 90), meterStatus(2, 20), '不同防御分应给出不同状态文案');

/* ---------- 穷举 3⁶ = 729 条路径 ---------- */
const TOTAL = 3 ** SCENES.length;
assert.equal(TOTAL, 729, '应当有 3^6 = 729 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const weakestSamples = new Set();

for (let mask = 0; mask < TOTAL; mask += 1) {
  let cursor = mask;
  const picks = SCENES.map(() => {
    const pick = cursor % 3;
    cursor = Math.floor(cursor / 3);
    return pick;
  });

  const features = featuresFromPicks(picks);
  const score = scoreBoundary(picks);

  // 特征与逐项累加一致
  const expectedDims = { time: 0, duty: 0, emotion: 0 };
  let soft = 0;
  let flex = 0;
  let hard = 0;
  SCENES.forEach((scene, sceneIndex) => {
    const option = scene.options[picks[sceneIndex]];
    expectedDims[scene.dim] += option.hardness;
    if (option.hardness === 0) soft += 1;
    else if (option.hardness === 1) flex += 1;
    else hard += 1;
  });
  assert.deepEqual(features.dims, expectedDims, '三维分数与选项硬度累加不一致');
  assert.equal(features.softCount, soft, 'softCount 不一致');
  assert.equal(features.flexCount, flex, 'flexCount 不一致');
  assert.equal(features.hardCount, hard, 'hardCount 不一致');
  assert.equal(features.total, expectedDims.time + expectedDims.duty + expectedDims.emotion, 'total 不一致');
  assert.equal(features.defense, defenseFromTotal(features.total), 'defense 映射不一致');
  assert.ok(features.defense >= 0 && features.defense <= 100, '防御分应在 0–100');
  assert.equal(
    features.spread,
    Math.max(expectedDims.time, expectedDims.duty, expectedDims.emotion) -
      Math.min(expectedDims.time, expectedDims.duty, expectedDims.emotion),
    'spread 计算不一致',
  );

  // 人设判定确定且与分类函数一致
  const expectedId = classifyFeatures(features);
  assert.equal(score.resultId, expectedId, 'scoreBoundary 与 classifyFeatures 不同源');
  assert.equal(score.result.id, expectedId, 'result 与 resultId 不一致');
  assert.equal(score.weakest, findWeakest(features.dims), '最弱边界计算不一致');
  assert.deepEqual(score.scripts, [...REFUSAL_SCRIPTS[score.weakest]], '话术应取自最弱边界');

  counts[score.resultId] += 1;
  weakestSamples.add(`${score.weakest}:${score.resultId}`);
  if (!samples[score.resultId]) {
    samples[score.resultId] = { picks: [...picks], weakest: score.weakest };
  }
}

console.log(`总路径：${TOTAL}`);
console.log('边界人设分布：');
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
  const weakLabel = sample ? getDimension(sample.weakest).label : '';
  console.log(
    `  ${result.no} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(2)}%)  示例：${sampleText} · 薄弱：${weakLabel}`,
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

// 5 种人设 × 3 种薄弱边界至少都要出现（弱点话术具备覆盖性）
for (const result of RESULTS) {
  for (const key of DIM_ORDER) {
    assert.ok(
      weakestSamples.has(`${key}:${result.id}`),
      `${result.title} 无法搭配薄弱边界 ${key}，话术个性化覆盖不完整`,
    );
  }
}

// 防御分极值可复现：全软 = 0，全硬 = 100
const allSoft = scoreBoundary(SCENES.map((scene) => scene.options.findIndex((o) => o.hardness === 0)));
const allHard = scoreBoundary(SCENES.map((scene) => scene.options.findIndex((o) => o.hardness === 2)));
assert.equal(allSoft.resultId, 'sponge', '全退让应为无痛背锅海绵体');
assert.equal(allSoft.defense, 0, '全退让防御分应为 0');
assert.equal(allHard.resultId, 'gatekeeper', '全守住应为礼貌铁壁守门员');
assert.equal(allHard.defense, 100, '全守住防御分应为 100');

console.log(
  `校验通过：729 条路径、5 种边界人设全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 12%），三档应对与文案长度合规。`,
);
