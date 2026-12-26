/**
 * 穷举《你的天选职场搭子寻人启事》4⁵ = 1024 条作答路径，
 * 验证 5 种天选搭子全部可达、分布健康，文案长度与结构符合约定。
 *
 * 运行：node scripts/verify-work-buddy.mjs
 */
import assert from 'node:assert/strict';
import {
  BUDDY_CAPTION_HASHTAGS,
  BUDDY_ORDER,
  BUDDY_RESULT_SCIENCE,
  BUDDY_SCIENCE_NOTE,
  BUDDY_SHARE_URL,
  RESULTS,
  SCENES,
  SUPPORT_DIMENSIONS,
  TEAR_NOTE,
  TEAR_TABS,
  buddyName,
  emptyBuddyRaw,
  getBuddyResult,
  rawFromPicks,
  scoreBuddy,
} from '../src/lib/work-buddy-core.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 5, '应有 5 幕工位双人场景');
assert.equal(RESULTS.length, 5, '应有 5 种天选职场搭子');
assert.equal(SUPPORT_DIMENSIONS.length, 4, '职场社会支持理论应有 4 类支持');
assert.deepEqual(
  SUPPORT_DIMENSIONS.map((item) => item.label),
  ['情绪支持', '工具性支持', '信息参谋', '边界陪伴'],
  '四类支持名称应与职场社会支持理论一致',
);

const sceneIds = new Set(SCENES.map((scene) => scene.id));
assert.equal(sceneIds.size, 5, '场景 id 应唯一');

const primaryCounts = Object.fromEntries(BUDDY_ORDER.map((id) => [id, 0]));
const primaryByScene = [];

SCENES.forEach((scene, sceneIndex) => {
  assert.equal(scene.options.length, 4, `${scene.id} 应为 4 选 1`);
  assert.ok(scene.code.length > 0 && scene.code.length <= 24, `场景编号不合规：${scene.code}`);
  assert.ok(scene.title.length >= 3 && scene.title.length <= 10, `场景标题不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 10 && scene.prompt.length <= 24, `场景提问过长（${scene.prompt.length}）：${scene.prompt}`);
  assert.ok(scene.code.startsWith(`SCENE 0${sceneIndex + 1}`), `场景编号顺序不对：${scene.code}`);

  const primaries = [];
  for (const option of scene.options) {
    assert.ok(option.text.length >= 10 && option.text.length <= 17, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 8 && option.note.length <= 18, `匹配提示长度不合规（${option.note.length}）：${option.note}`);
    let primary = null;
    let sum = 0;
    for (const [id, weight] of Object.entries(option.weights)) {
      assert.ok(BUDDY_ORDER.includes(id), `未知搭子类型：${id}`);
      assert.ok(Number.isInteger(weight) && weight >= 1 && weight <= 3, `权重越界：${id}=${weight}`);
      sum += weight;
      if (weight === 3) primary = id;
    }
    assert.ok(sum >= 3 && sum <= 4, `单个选项权重应为主 3 + 副 1：${option.text}`);
    assert.ok(primary, `选项缺少主权重 3：${option.text}`);
    primaries.push(primary);
    primaryCounts[primary] += 1;
  }
  assert.equal(new Set(primaries).size, 4, `${scene.id} 的 4 个选项应指向 4 种不同主类型`);
  primaryByScene.push(primaries);
});

// 每种搭子应作为主选项出现 4 次（恰好缺席 1 幕），保证场景公平
for (const id of BUDDY_ORDER) {
  assert.equal(primaryCounts[id], 4, `${id} 主选项应出现 4 次，实际 ${primaryCounts[id]}`);
}

const expectedNames = [
  '嘴严饭香型 · 饭搭子',
  '眼神开车型 · 开会搭子',
  '稳场护盾型 · 扛锅搭子',
  '准点撤退型 · 下班搭子',
  '秒懂接梗型 · 吐槽搭子',
];
assert.deepEqual(
  RESULTS.map((result) => buddyName(result)),
  expectedNames,
  '5 种天选搭子标题应与立项一致',
);
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 5, '搭子 id 应唯一');
assert.equal(new Set(RESULTS.map((result) => result.style)).size, 5, '型格应唯一');
assert.equal(new Set(RESULTS.map((result) => result.job)).size, 5, '搭子简称应唯一');

RESULTS.forEach((result, index) => {
  assert.equal(result.id, BUDDY_ORDER[index], `${result.style} 顺序应与 BUDDY_ORDER 一致`);
  assert.equal(result.no, `WB-09-0${index + 1}`, `${result.style} 编号格式不对`);
  assert.equal(buddyName(result), `${result.style} · ${result.job}`, `${result.style} 完整标题不一致`);
  assert.equal(getBuddyResult(result.id), result, 'getBuddyResult 应返回同一对象');
  assert.ok(result.en.startsWith('THE '), `${result.style} 英文名格式不对`);
  assert.ok(result.supports.length > 0, `${result.style} 缺少社会支持类型`);
  for (const key of result.supports) {
    assert.ok(
      SUPPORT_DIMENSIONS.some((item) => item.key === key),
      `${result.style} 含未知支持类型：${key}`,
    );
  }
  const labels = result.supports.map((key) => SUPPORT_DIMENSIONS.find((item) => item.key === key)?.label);
  assert.equal(result.supportLabel, labels.join(' × '), `${result.style} 支持类型文案不一致`);
  assert.ok(result.tagline.length >= 10 && result.tagline.length <= 20, `判词长度不合规（${result.tagline.length}）：${result.tagline}`);
  assert.equal(result.signs.length, 2, `${result.style} 应有 2 条认人暗号`);
  result.signs.forEach((sign) => {
    assert.ok(sign.length >= 10 && sign.length <= 18, `认人暗号长度不合规（${sign.length}）：${sign}`);
  });
  assert.ok(result.give.length >= 12 && result.give.length <= 24, `我能回馈长度不合规（${result.give.length}）：${result.give}`);
  assert.ok(result.decline.length >= 12 && result.decline.length <= 26, `礼貌婉拒长度不合规（${result.decline.length}）：${result.decline}`);
});

assert.deepEqual([...TEAR_TABS], ['直接转给 TA', '立即上岗', '长期有效', '欢迎对号入座'], '可撕纸条文案不一致');
assert.ok(TEAR_NOTE.includes('虚线可撕') && TEAR_NOTE.includes('转给 TA'), '可撕区提示应说明虚线可撕与转发');

/* ---------- 科学依据与免责声明 ---------- */
assert.ok(BUDDY_SCIENCE_NOTE.includes('职场社会支持理论'), '科学依据应标注职场社会支持理论');
for (const label of ['情绪支持', '工具性支持', '信息参谋', '边界陪伴']) {
  assert.ok(BUDDY_SCIENCE_NOTE.includes(label), `科学依据缺少支持类型：${label}`);
}
assert.ok(
  BUDDY_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'),
  '科学依据应含非医学免责声明',
);
assert.ok(BUDDY_RESULT_SCIENCE.includes('1024'), '结果页依据应写明 1024 条寻搭路径');
assert.ok(BUDDY_CAPTION_HASHTAGS.includes('#寻人启事'), '配文话题应含寻人启事');
assert.equal(BUDDY_SHARE_URL, 'https://wanqing.wang/office-lab/work-buddy/', '分享地址应兼容 BASE_PATH');

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const TOTAL = 4 ** SCENES.length;
assert.equal(TOTAL, 1024, '应当有 4^5 = 1024 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const optionWin = SCENES.map(() => [false, false, false, false]);

for (let mask = 0; mask < TOTAL; mask += 1) {
  const picks = [0, 1, 2, 3, 4].map((sceneIndex) => (mask >> (sceneIndex * 2)) & 3);
  const score = scoreBuddy(picks);
  counts[score.resultId] += 1;
  if (!samples[score.resultId]) {
    samples[score.resultId] = [...picks];
  }

  // 原始分应与选项权重逐项累加一致
  const expectedRaw = emptyBuddyRaw();
  SCENES.forEach((scene, sceneIndex) => {
    const option = scene.options[picks[sceneIndex]];
    for (const id of BUDDY_ORDER) expectedRaw[id] += option.weights[id] ?? 0;
  });
  assert.deepEqual(score.raw, expectedRaw, '原始分与权重累加不一致');
  assert.deepEqual(rawFromPicks(picks), expectedRaw, 'rawFromPicks 与 scoreBuddy 不同源');
  assert.equal(score.result.id, score.resultId, 'result 与 resultId 不一致');

  // 胜出者必须是原始分最高者（并列时取 BUDDY_ORDER 靠前者）
  const bestRaw = Math.max(...BUDDY_ORDER.map((id) => score.raw[id]));
  assert.equal(score.raw[score.resultId], bestRaw, '胜出者不是最高原始分');
  for (const id of BUDDY_ORDER) {
    if (score.raw[id] === bestRaw && BUDDY_ORDER.indexOf(id) < BUDDY_ORDER.indexOf(score.resultId)) {
      assert.fail(`并列裁决顺序错误：${score.resultId} 应先让位给 ${id}`);
    }
  }

  // 记录每个选项是否真正能带出它的主类型
  picks.forEach((choice, sceneIndex) => {
    const primary = primaryByScene[sceneIndex][choice];
    if (primary === score.resultId) optionWin[sceneIndex][choice] = true;
  });
}

console.log(`总路径：${TOTAL}`);
console.log('天选搭子分布：');
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = ((count / TOTAL) * 100).toFixed(2);
  const sample = samples[result.id];
  const sampleText = sample
    ? sample.map((pick) => String.fromCharCode(65 + pick)).join('')
    : '';
  console.log(
    `  ${result.no} ${buddyName(result)}  ${String(count).padStart(4)} 条 (${share}%)  示例：${sampleText}`,
  );
  assert.ok(count > 0, `${buddyName(result)} 不可达`);
  assert.ok(
    count / TOTAL >= 0.14,
    `${buddyName(result)} 占比低于 14%：${count} / ${TOTAL}`,
  );
  assert.ok(
    count / TOTAL <= 0.26,
    `${buddyName(result)} 占比高于 26%：${count} / ${TOTAL}`,
  );
}

assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 1024',
);

const shares = RESULTS.map((result) => counts[result.id] / TOTAL);
assert.ok(Math.max(...shares) - Math.min(...shares) <= 0.05, '5 种搭子分布极差应不超过 5%');
assert.ok(Math.abs(Math.max(...shares) - 0.2) <= 0.03, '5 种搭子应接近均匀分布（各约 20%）');

// 每个选项都应能真正把对应主类型送上结果，不存在纯陪跑选项
optionWin.forEach((row, sceneIndex) => {
  row.forEach((won, optionIndex) => {
    assert.ok(
      won,
      `SCENE 0${sceneIndex + 1} 选项 ${String.fromCharCode(65 + optionIndex)} 无法带出其主类型`,
    );
  });
});

console.log('校验通过：1024 条路径、5 种天选搭子全部可达且分布均衡（各约 20%），无陪跑选项，文案长度与科学依据合规。');
