/**
 * 穷举《职场野生动物图鉴》4^6 = 4096 条作答路径，
 * 验证 6 种职场野生动物全部可达、分布健康、文案长度符合约定。
 *
 * 运行：node scripts/verify-office-animal.mjs
 */
import assert from 'node:assert/strict';
import {
  ANIMALS,
  METRIC_LABELS,
  RESULTS,
  SCENES,
  rawScores,
  scoreAnimal,
} from '../src/lib/office-animal-core.ts';

const TOTAL = 4 ** SCENES.length;
assert.equal(SCENES.length, 6, '应有 6 幕工位观察');
assert.equal(TOTAL, 4096, '应当有 4^6 = 4096 条路径');

for (const scene of SCENES) {
  assert.equal(scene.options.length, 4, `${scene.id} 应有 4 个选项`);
  assert.ok(scene.code.length > 0 && scene.title.length > 0 && scene.prompt.length > 0);
  for (const option of scene.options) {
    assert.ok(option.text.length <= 18, `选项过长（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length <= 20, `观察员手记过长（${option.note.length}）：${option.note}`);
    const totalWeight = Object.values(option.weights).reduce((sum, value) => sum + (value ?? 0), 0);
    assert.ok(totalWeight > 0, `选项缺少权重：${option.text}`);
  }
}

const resultIds = new Set(RESULTS.map((result) => result.id));
assert.deepEqual([...resultIds].sort(), [...ANIMALS].sort(), '结果集合与动物列表不一致');

for (const result of RESULTS) {
  assert.ok(result.no.startsWith('OA-06-'), `${result.name} 标本编号格式不对`);
  assert.ok(result.latin.split(' ').length === 2, `${result.name} 拉丁学名应为两段`);
  assert.ok(result.verdict.length > 0 && result.hours.length > 0 && result.territory.length > 0);
  assert.ok(result.buddy.id !== result.id, `${result.name} 的搭子不应是自己`);
  assert.ok(resultIds.has(result.buddy.id), `${result.name} 的搭子不存在`);
  assert.ok(result.rival.length > 0 && result.feed.length > 0);
  for (const { key, label } of METRIC_LABELS) {
    const value = result.metrics[key];
    assert.ok(Number.isInteger(value) && value >= 0 && value <= 100, `${result.name} ${label} 越界：${value}`);
  }
}

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
let tiePaths = 0;

for (let mask = 0; mask < TOTAL; mask += 1) {
  let rest = mask;
  const choices = Array.from({ length: SCENES.length }, () => {
    const choice = rest % 4;
    rest = Math.floor(rest / 4);
    return choice;
  });
  const raw = rawScores(choices);
  const max = Math.max(...Object.values(raw));
  if (ANIMALS.filter((id) => raw[id] === max).length > 1) tiePaths += 1;

  const score = scoreAnimal(choices);
  counts[score.resultId] += 1;
  if (!samples[score.resultId]) samples[score.resultId] = choices;
}

console.log(`总路径：${TOTAL}（平票路径 ${tiePaths} 条，按固定偏好顺序裁决）`);
console.log('结果分布：');
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = ((count / TOTAL) * 100).toFixed(1);
  const path = (samples[result.id] ?? []).map((choice) => 'ABCD'[choice]).join(' → ');
  console.log(`  ${result.no} ${result.name.padEnd(5, '　')} ${String(count).padStart(4)} 条 (${share}%)  示例：${path}`);
  assert.ok(count > 0, `${result.name} 不可达`);
  assert.ok(
    count / TOTAL >= 0.1 && count / TOTAL <= 0.25,
    `${result.name} 占比不均衡：${count} / ${TOTAL}`,
  );
}

assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 4096',
);

console.log('校验通过：4096 条路径、6 种动物全部可达，分布均在 10%–25% 健康区间，选项与手记字数合规。');
