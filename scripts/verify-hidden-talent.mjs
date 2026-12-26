/**
 * 穷举《你的隐藏职场天赋 · 盖洛普轻量版》2⁵ × 16 = 512 条作答路径，
 * 验证 6 种高光人设全部可达、分布健康、四维星图与文案长度符合约定。
 *
 * 运行：node scripts/verify-hidden-talent.mjs
 */
import assert from 'node:assert/strict';
import {
  ACE_ACT,
  ACE_WEIGHTS,
  DIMENSIONS,
  DIM_FLOOR,
  DIM_ORDER,
  MAX_RAW,
  RESULTS,
  SCENES,
  TALENT_RESULT_SCIENCE,
  TALENT_SCIENCE_NOTE,
  dimsFromRaw,
  liveDims,
  pairKey,
  rawFromAnswers,
  scoreTalent,
} from '../src/lib/hidden-talent-core.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 5, '应有 5 幕高光瞬间二选一');
assert.equal(DIMENSIONS.length, 4, '应有 4 个优势领域');
assert.equal(new Set(DIMENSIONS.map((dim) => dim.key)).size, 4, '四维 key 应唯一');
assert.equal(new Set(DIMENSIONS.map((dim) => dim.label)).size, 4, '四维 label 应唯一');
assert.deepEqual(
  DIMENSIONS.map((dim) => dim.label),
  ['执行力', '影响力', '关系力', '战略力'],
  '四维顺序应对齐盖洛普四大领域',
);

for (const dim of DIMENSIONS) {
  assert.ok(dim.ace.length >= 4 && dim.ace.length <= 8, `底牌绝活标题过长：${dim.ace}`);
  assert.ok(
    dim.aceText.length >= 10 && dim.aceText.length <= 22,
    `底牌绝活说明过长（${dim.aceText.length}）：${dim.aceText}`,
  );
}

const totalWeight = Object.fromEntries(DIM_ORDER.map((dim) => [dim, 0]));

for (const scene of SCENES) {
  assert.equal(scene.options.length, 2, `${scene.id} 应为 A/B 两难直觉选择`);
  assert.ok(scene.code.length > 0 && scene.title.length > 0 && scene.prompt.length > 0);
  assert.ok(scene.code.length <= 26, `场景编号过长：${scene.code}`);
  assert.ok(scene.title.length <= 14, `场景标题过长：${scene.title}`);
  assert.ok(scene.prompt.length <= 24, `场景提问过长：${scene.prompt}`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 8 && option.text.length <= 20, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 6 && option.note.length <= 16, `选项短评长度不合规（${option.note.length}）：${option.note}`);
    let sum = 0;
    for (const [dim, weight] of Object.entries(option.weights)) {
      assert.ok(DIM_ORDER.includes(dim), `未知维度：${dim}`);
      assert.ok(Number.isInteger(weight) && weight > 0 && weight <= 3, `权重越界：${dim}=${weight}`);
      sum += weight;
      totalWeight[dim] += weight;
    }
    assert.ok(sum > 0, `选项缺少权重：${option.text}`);
  }
}

for (const dim of DIM_ORDER) {
  assert.equal(totalWeight[dim], 10, `${dim} 总权重应均衡为 10，实际 ${totalWeight[dim]}`);
  assert.ok(MAX_RAW[dim] > 0, `${dim} 缺少可达原始分`);
}
assert.deepEqual([...ACE_WEIGHTS], [5, 3], '底牌权重应为主 +5 / 副 +3');
assert.ok(ACE_ACT.code.length > 0 && ACE_ACT.title.length > 0 && ACE_ACT.prompt.length > 0);

const resultNames = new Set(RESULTS.map((result) => result.name));
const pairKeys = new Set(RESULTS.map((result) => pairKey(result.pair[0], result.pair[1])));
assert.equal(RESULTS.length, 6, '应有 6 种高光人设');
assert.equal(resultNames.size, 6, '人设名称应唯一');
assert.equal(pairKeys.size, 6, '6 种人设应一一对应四维星图的 6 条边');
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 6, '人设 id 应唯一');

RESULTS.forEach((result, index) => {
  assert.equal(result.no, `HT-08-0${index + 1}`, `${result.name} 编号格式不对`);
  assert.ok(result.pair[0] !== result.pair[1], `${result.name} 的二维组合不能相同`);
  assert.ok(pairKey(...result.pair), `${result.name} 缺少组合键`);
  const pairLabels = DIM_ORDER.filter((dim) => result.pair.includes(dim)).map(
    (dim) => DIMENSIONS.find((item) => item.key === dim)?.label,
  );
  assert.equal(result.combo, pairLabels.join(' × '), `${result.name} 领域组合文案不一致`);
  assert.ok(result.name.length >= 4 && result.name.length <= 6, `人设名过长：${result.name}`);
  assert.ok(result.en.startsWith('THE '), `${result.name} 英文名格式不对`);
  assert.ok(result.role.length <= 16, `身份短语过长（${result.role.length}）：${result.role}`);
  assert.ok(result.verdict.length <= 28, `高光判词过长（${result.verdict.length}）：${result.verdict}`);
  assert.ok(result.resume.length >= 28 && result.resume.length <= 46, `简历金句长度不合规（${result.resume.length}）：${result.resume}`);
  assert.ok(result.scene.length >= 18 && result.scene.length <= 36, `天赋场景长度不合规（${result.scene.length}）：${result.scene}`);
  assert.ok(resultNames.has(result.partner.name), `${result.name} 的互补合伙人不是已知人设`);
  assert.notEqual(result.partner.name, result.name, `${result.name} 的互补合伙人不能是自己`);
  assert.ok(result.partner.note.length >= 14 && result.partner.note.length <= 30, `合伙人说明长度不合规（${result.partner.note.length}）：${result.partner.note}`);
  assert.ok(result.blindSpot && result.blindSpot.length >= 16 && result.blindSpot.length <= 44, `盲点提醒长度不合规：${result.blindSpot}`);
});

assert.ok(TALENT_SCIENCE_NOTE.includes('四大领域') && !TALENT_SCIENCE_NOTE.includes('盖洛普'), '科学依据应去掉第三方商标表述并写明四大领域');
assert.ok(TALENT_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '科学依据应含免责声明');
assert.ok(TALENT_RESULT_SCIENCE.includes('512'), '结果页依据应写明 512 条天赋路径');

/* ---------- 穷举 512 条路径 ---------- */
const acePlans = [];
for (let i = 0; i < DIM_ORDER.length; i += 1) {
  acePlans.push([DIM_ORDER[i]]);
  for (let j = 0; j < DIM_ORDER.length; j += 1) {
    if (i !== j) acePlans.push([DIM_ORDER[i], DIM_ORDER[j]]);
  }
}
assert.equal(acePlans.length, 16, '底牌应有 4 单勾 + 12 有序双勾 = 16 种');

const TOTAL = 2 ** SCENES.length * acePlans.length;
assert.equal(TOTAL, 512, '应当有 2^5 × 16 = 512 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const dimRange = Object.fromEntries(DIM_ORDER.map((dim) => [dim, { min: 100, max: 0 }]));
const singleAceCounts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));

for (let mask = 0; mask < 2 ** SCENES.length; mask += 1) {
  const picks = SCENES.map((_, index) => (mask >> index) & 1);
  for (const aces of acePlans) {
    const answers = { picks, aces };
    const score = scoreTalent(answers);
    counts[score.resultId] += 1;
    if (aces.length === 1) singleAceCounts[score.resultId] += 1;
    if (!samples[score.resultId]) samples[score.resultId] = { picks: [...picks], aces: [...aces] };

    const result = score.result;
    assert.equal(score.resultId, result.id, 'resultId 与 result 不一致');
    assert.ok(
      result.pair.includes(score.primary) && result.pair.includes(score.secondary),
      `${result.name} 与排序前二维度不一致`,
    );
    assert.equal(
      pairKey(score.primary, score.secondary),
      pairKey(result.pair[0], result.pair[1]),
      `${result.name} 组合键不一致`,
    );
    assert.notEqual(score.primary, score.secondary, '主副维度不能相同');

    // 校验 rawFromAnswers / dimsFromRaw 与 scoreTalent 同源
    const raw = rawFromAnswers(answers);
    assert.deepEqual(raw, score.raw, '原始分不一致');
    assert.deepEqual(dimsFromRaw(raw), score.dims, '四维亮度不一致');

    for (const dim of DIM_ORDER) {
      const value = score.dims[dim];
      assert.ok(
        Number.isInteger(value) && value >= DIM_FLOOR && value <= 100,
        `四维亮度越界：${score.resultId} ${dim}=${value}`,
      );
      const range = dimRange[dim];
      range.min = Math.min(range.min, value);
      range.max = Math.max(range.max, value);
    }
  }
}

console.log(`总路径：${TOTAL}`);
console.log('人设分布：');
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = ((count / TOTAL) * 100).toFixed(1);
  const sample = samples[result.id];
  const sampleText = sample
    ? `${sample.picks.map((pick) => (pick === 0 ? 'A' : 'B')).join('')} ｜ 底牌 ${sample.aces.join(' → ')}`
    : '';
  console.log(
    `  ${result.no} ${result.name}  ${String(count).padStart(4)} 条 (${share}%)  单勾底牌 ${String(singleAceCounts[result.id]).padStart(3)} 条  示例：${sampleText}`,
  );
  assert.ok(count > 0, `${result.name} 不可达`);
  assert.ok(
    count / TOTAL >= 0.12 && count / TOTAL <= 0.24,
    `${result.name} 占比不均衡：${count} / ${TOTAL}`,
  );
  assert.ok(singleAceCounts[result.id] > 0, `${result.name} 在只勾 1 项底牌时不可达`);
}

assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 512',
);

console.log('四维亮度范围：');
for (const dim of DIM_ORDER) {
  const meta = DIMENSIONS.find((item) => item.key === dim);
  console.log(`  ${meta?.label}：${dimRange[dim].min} – ${dimRange[dim].max}`);
  assert.equal(dimRange[dim].max, 100, `${meta?.label} 应可达到 100 满格`);
  assert.ok(dimRange[dim].max - dimRange[dim].min >= 50, `${meta?.label} 区分度不足`);
}

/* ---------- 实时星图 liveDims ---------- */
const blank = liveDims([null, null, null, null, null]);
assert.deepEqual(blank, dimsFromRaw({ execution: 0, influence: 0, relationship: 0, strategic: 0 }));
const partial = liveDims([0, null, null, null, null]);
assert.ok(partial.influence > blank.influence, '选 A 后影响力应实时点亮');
assert.ok(partial.execution === blank.execution, '未涉及的维度不应变化');

console.log('校验通过：512 条路径、6 种高光人设全部可达（含单勾底牌），分布均在 12%–24% 健康区间，文案长度合规。');
