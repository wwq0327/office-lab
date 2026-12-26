/**
 * 穷举《精神内耗 CT 报告》4³ × 41² = 107,584 条作答路径，
 * 验证 5 种内耗分型全部可达、分布健康、四维指数与文案长度符合约定。
 *
 * 运行：node scripts/verify-overthink-ct.mjs
 */
import assert from 'node:assert/strict';
import {
  BARRAGE_ACTS,
  DIMENSIONS,
  MAX_LOAD,
  MAX_RAW,
  OVERTHINK_RESULT_SCIENCE,
  RESULTS,
  SLIDER_ACTS,
  dimsFromRaw,
  rawFromAnswers,
  scoreOverthink,
} from '../src/lib/overthink-ct-core.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SLIDER_ACTS.length, 3, '应有 3 幕脑内循环拉杆');
assert.equal(BARRAGE_ACTS.length, 2, '应有 2 幕深夜脑内弹幕');

for (const act of SLIDER_ACTS) {
  assert.equal(act.levels.length, 4, `${act.id} 应有 4 档强度`);
  assert.ok(act.code.length > 0 && act.title.length > 0 && act.prompt.length > 0);
  act.levels.forEach((level, index) => {
    assert.ok(level.short.length <= 5, `档位短标签过长：${level.short}`);
    assert.ok(level.label.length <= 6, `档位称号过长：${level.label}`);
    assert.ok(level.script.length <= 22, `脑内旁白过长（${level.script.length}）：${level.script}`);
    if (index === 0) {
      assert.equal(
        Object.values(level.weights).reduce((sum, value) => sum + (value ?? 0), 0),
        0,
        `${act.id} 最低档应为 0 权重（留出低内耗可达路径）`,
      );
      assert.equal(level.load, 0, `${act.id} 最低档负载应为 0`);
    }
  });
}

for (const act of BARRAGE_ACTS) {
  assert.equal(act.barrages.length, 6, `${act.id} 应有 6 条脑内弹幕`);
  assert.ok(act.code.length > 0 && act.title.length > 0 && act.prompt.length > 0);
  assert.equal(new Set(act.barrages.map((item) => item.id)).size, 6, `${act.id} 弹幕 id 应唯一`);
  for (const barrage of act.barrages) {
    assert.ok(barrage.text.length <= 20, `弹幕过长（${barrage.text.length}）：${barrage.text}`);
    const totalWeight = Object.values(barrage.weights).reduce((sum, value) => sum + (value ?? 0), 0);
    assert.ok(totalWeight > 0, `弹幕缺少权重：${barrage.text}`);
    assert.ok(barrage.load > 0 && barrage.load <= 8, `弹幕负载越界：${barrage.load}`);
  }
}

const resultIds = new Set(RESULTS.map((result) => result.id));
assert.equal(resultIds.size, 5, '应有 5 种内耗分型');
for (const result of RESULTS) {
  assert.ok(/^CT-07-0[1-5]$/.test(result.no), `${result.name} 报告编号格式不对`);
  assert.ok(result.name.length <= 8, `分型称号过长：${result.name}`);
  assert.ok(result.en.length > 0 && result.role.length <= 16, `${result.name} 身份短语过长`);
  assert.ok(result.verdict.length <= 26, `一句话结论过长（${result.verdict.length}）：${result.verdict}`);
  assert.ok(result.shutdown.length <= 48, `关机小动作过长（${result.shutdown.length}）：${result.shutdown}`);
  assert.ok(result.trigger.length <= 18, `内耗触发源过长（${result.trigger.length}）：${result.trigger}`);
  assert.ok(result.ritual.length <= 22, `回血小事过长（${result.ritual.length}）：${result.ritual}`);
}

for (const dim of DIMENSIONS) {
  assert.ok(MAX_RAW[dim.key] > 0, `${dim.label} 缺少可达原始分`);
}
assert.ok(MAX_LOAD > 0, '缺少内存负载上限');

/* ---------- 穷举 107,584 条路径 ---------- */
function subsetsOf(ids) {
  const combos = [];
  const walk = (start, current) => {
    if (current.length >= 1) combos.push([...current]);
    if (current.length === 3) return;
    for (let i = start; i < ids.length; i += 1) {
      current.push(ids[i]);
      walk(i + 1, current);
      current.pop();
    }
  };
  walk(0, []);
  return combos;
}

const pickSets = BARRAGE_ACTS.map((act) => subsetsOf(act.barrages.map((item) => item.id)));
const perActPicks = pickSets.map((sets) => sets.length);
assert.deepEqual(perActPicks, [41, 41], '每幕 6 选 1–3 应有 41 种组合');

const TOTAL = 4 ** SLIDER_ACTS.length * perActPicks[0] * perActPicks[1];
assert.equal(TOTAL, 107584, '应当有 4^3 × 41^2 = 107,584 条路径');
assert.ok(
  OVERTHINK_RESULT_SCIENCE.includes('107,584'),
  '结果页科学依据应写明 107,584 条脑内路径',
);

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const memoryRange = Object.fromEntries(
  RESULTS.map((result) => [result.id, { min: 100, max: 0 }]),
);
const dimRange = Object.fromEntries(
  DIMENSIONS.map((dimension) => [dimension.key, { min: 100, max: 0 }]),
);
let maxMemoryPath = 0;
let minMemoryPath = 100;
let cloudHighMemory = 0;
let highTypeLowMemory = 0;

for (let l0 = 0; l0 < 4; l0 += 1) {
  for (let l1 = 0; l1 < 4; l1 += 1) {
    for (let l2 = 0; l2 < 4; l2 += 1) {
      for (const p0 of pickSets[0]) {
        for (const p1 of pickSets[1]) {
          const answers = { levels: [l0, l1, l2], picks: [p0, p1] };
          const score = scoreOverthink(answers);
          counts[score.resultId] += 1;
          if (!samples[score.resultId]) samples[score.resultId] = answers;

          maxMemoryPath = Math.max(maxMemoryPath, score.memory);
          minMemoryPath = Math.min(minMemoryPath, score.memory);
          const memRange = memoryRange[score.resultId];
          memRange.min = Math.min(memRange.min, score.memory);
          memRange.max = Math.max(memRange.max, score.memory);
          if (score.resultId === 'cloud' && score.memory > 75) cloudHighMemory += 1;
          if (score.resultId !== 'cloud' && score.memory < 32) highTypeLowMemory += 1;

          for (const dimension of DIMENSIONS) {
            const value = score.dims[dimension.key];
            assert.ok(
              Number.isInteger(value) && value >= 10 && value <= 100,
              `反刍指数越界：${score.resultId} ${dimension.key}=${value}`,
            );
            const range = dimRange[dimension.key];
            range.min = Math.min(range.min, value);
            range.max = Math.max(range.max, value);
          }

          // 校验 dimsFromRaw / rawFromAnswers 与 scoreOverthink 同源
          const raw = rawFromAnswers(answers);
          const dims = dimsFromRaw(raw);
          assert.deepEqual(dims, score.dims, '四维指数存在不一致');
        }
      }
    }
  }
}

console.log(`总路径：${TOTAL}`);
console.log('分型分布：');
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = ((count / TOTAL) * 100).toFixed(1);
  const sample = samples[result.id];
  const levelText = sample ? sample.levels.map((level) => `L${level}`).join(' ') : '';
  const pickText = sample
    ? sample.picks.map((pick) => pick.join('/')).join(' + ')
    : '';
  console.log(
    `  ${result.no} ${result.name.padEnd(7, '　')} ${String(count).padStart(6)} 条 (${share}%)  内存 ${memoryRange[result.id].min}–${memoryRange[result.id].max}%  示例：${levelText} ｜ ${pickText}`,
  );
  assert.ok(count > 0, `${result.name} 不可达`);
  assert.ok(
    count / TOTAL >= 0.12 && count / TOTAL <= 0.32,
    `${result.name} 占比不均衡：${count} / ${TOTAL}`,
  );
}

assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 107,584',
);
assert.deepEqual(
  Object.keys(counts).sort(),
  RESULTS.map((result) => result.id).sort(),
  '分型集合不一致',
);

console.log(`内存占用范围：${minMemoryPath}% – ${maxMemoryPath}%`);
assert.ok(minMemoryPath >= 14 && maxMemoryPath <= 98, '内存占用率越界');
assert.ok(maxMemoryPath - minMemoryPath >= 60, '内存占用率区分度不足');
assert.equal(cloudHighMemory, 0, '低内耗分型不应出现高内存占用');
assert.equal(highTypeLowMemory, 0, '高内耗分型不应出现过低内存占用');

console.log('四维反刍指数范围：');
for (const dimension of DIMENSIONS) {
  console.log(
    `  ${dimension.label}：${dimRange[dimension.key].min} – ${dimRange[dimension.key].max}`,
  );
}

console.log('校验通过：107,584 条路径、5 种内耗分型全部可达，分布均在 12%–32% 健康区间，文案长度合规。');
