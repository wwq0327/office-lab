/**
 * 穷举《大厂 / 小厂 / 自由职业适配度》2^8 = 256 条作答路径，
 * 验证 5 种结果全部可达、分布健康、四维刻度与文案长度符合约定。
 *
 * 运行：node scripts/verify-company-fit.mjs
 */
import assert from 'node:assert/strict';
import {
  DIMENSIONS,
  QUESTIONS,
  RESULTS,
  scoreFit,
} from '../src/lib/company-fit-core.ts';

const TOTAL = 2 ** QUESTIONS.length;
assert.equal(TOTAL, 256, '应当有 2^8 = 256 条路径');

for (const question of QUESTIONS) {
  for (const option of question.options) {
    assert.ok(option.text.length <= 18, `选项过长（${option.text.length}）：${option.text}`);
    assert.ok(option.comment.length <= 18, `短评过长（${option.comment.length}）：${option.comment}`);
  }
}

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const valueRanges = Object.fromEntries(
  DIMENSIONS.map((dimension) => [dimension.key, { min: 100, max: 0 }]),
);

for (let mask = 0; mask < TOTAL; mask += 1) {
  const choices = Array.from({ length: QUESTIONS.length }, (_, index) => (mask >> index) & 1);
  const score = scoreFit(choices);
  counts[score.resultId] += 1;
  if (!samples[score.resultId]) samples[score.resultId] = choices;

  for (const dimension of DIMENSIONS) {
    const value = score.values[dimension.key];
    assert.ok(
      Number.isInteger(value) && value >= 2 && value <= 100,
      `刻度越界：${score.resultId} ${dimension.key}=${value}`,
    );
    const range = valueRanges[dimension.key];
    range.min = Math.min(range.min, value);
    range.max = Math.max(range.max, value);
  }
}

let healthy = true;
console.log(`总路径：${TOTAL}`);
console.log('结果分布：');
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = ((count / TOTAL) * 100).toFixed(1);
  const path = (samples[result.id] ?? []).map((choice) => (choice === 0 ? 'A' : 'B')).join(' → ');
  console.log(`  ${result.code} ${result.name.padEnd(7, '　')} ${String(count).padStart(3)} 条 (${share}%)  示例：${path}`);
  if (count === 0) healthy = false;
}

for (const result of RESULTS) {
  assert.ok(counts[result.id] > 0, `${result.name} 不可达`);
  assert.ok(
    counts[result.id] / TOTAL >= 0.1,
    `${result.name} 占比过低：${counts[result.id]} / ${TOTAL}`,
  );
}

assert.ok(healthy, '存在不可达结果');
assert.deepEqual(
  Object.keys(counts).sort(),
  RESULTS.map((result) => result.id).sort(),
  '结果集合不一致',
);

console.log('四维刻度范围：');
for (const dimension of DIMENSIONS) {
  console.log(`  ${dimension.label}：${valueRanges[dimension.key].min} – ${valueRanges[dimension.key].max}`);
}
console.log('校验通过：5 种结果全部可达，分布健康，选项与短评均 ≤ 18 字。');
