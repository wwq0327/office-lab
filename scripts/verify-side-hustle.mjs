/**
 * 穷举《副业搞钱体质测试》3⁶ = 729 条下班试水路径，
 * 验证 5 种副业体质全部可达、分布健康（每档 ≥ 13%）、仪表回滚与流水号规则合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-side-hustle.mjs
 */
import assert from 'node:assert/strict';
import {
  DIM_KEYS,
  DIM_LABELS,
  DIM_CEILINGS,
  DISCLAIMER,
  OPTION_COUNT,
  RESULTS,
  RESULT_ORDER,
  SCENES,
  SCENE_COUNT,
  SIDE_HUSTLE_CAPTION_HASHTAGS,
  SIDE_HUSTLE_RESULT_SCIENCE,
  SIDE_HUSTLE_SCIENCE_NOTE,
  SIDE_HUSTLE_SHARE_URL,
  START_READY,
  TIE_ORDER,
  clampReady,
  dimsPercent,
  getHustleResult,
  getScene,
  levelForReady,
  liveForChoices,
  sanitizePick,
  scoreSideHustle,
  serialForPicks,
  typeForVotes,
  votesForPicks,
} from '../src/lib/side-hustle-core.ts';
import {
  GAUGE_GEOMETRY,
  SEAL_GEOMETRY,
  SIDE_HUSTLE_PALETTE,
  gaugeDialSvg,
  gaugeNeedleAngle,
  permitSealSvg,
  sealDots,
  starPolygon,
} from '../src/lib/side-hustle-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 6, '应有 6 幕下班试水');
assert.equal(OPTION_COUNT, 3, '每幕应有 3 个选项');
assert.equal(RESULTS.length, 5, '应有 5 种副业体质');
assert.deepEqual(SCENE_COUNT, 6);
assert.deepEqual(RESULT_ORDER, ['skill', 'content', 'curation', 'leverage', 'steady']);
assert.deepEqual(TIE_ORDER, RESULT_ORDER, '平票裁决顺序应与结果顺序一致');
assert.equal(new Set(SCENES.map((scene) => scene.key)).size, 6, '6 幕 key 不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 6, '6 幕标题不应重复');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '5 种体质称号不应重复');

for (const [index, scene] of SCENES.entries()) {
  assert.ok(scene.code.startsWith(`TRY 0${index + 1} · `), `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 8, `场景标签过长：${scene.tag}`);
  assert.ok(scene.title.length >= 6 && scene.title.length <= 14, `场景标题长度不合规（${scene.title.length}）：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 24, `场景提示长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 3 个选项`);
  const texts = scene.options.map((option) => option.text);
  assert.equal(new Set(texts).size, OPTION_COUNT, `第 ${index + 1} 幕选项文案不应重复`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 4 && option.text.length <= 15, `选项超过 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `短评超过 18 字（${option.note.length}）：${option.note}`);
    assert.notEqual(option.note, option.text, `短评不应照抄选项：${option.note}`);
    assert.ok(Number.isInteger(option.ready) && option.ready >= -20 && option.ready <= 12, `ready 增量异常：${option.ready}`);
    const tagKeys = Object.keys(option.tags);
    assert.equal(tagKeys.length, 1, `每个选项应只指向 1 种主副业体质，便于 729 路径均衡：${option.text}`);
    assert.ok(RESULT_ORDER.includes(tagKeys[0]), `未知体质标签：${tagKeys[0]}`);
    assert.equal(option.tags[tagKeys[0]], 3, `主标签权重应为 3：${option.text}`);
    assert.deepEqual(Object.keys(option.dims).sort(), [...DIM_KEYS].sort(), `四维字段不全：${option.text}`);
    for (const key of DIM_KEYS) {
      const value = option.dims[key];
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 4, `四维分值应在 0–4：${option.text} · ${key}=${value}`);
    }
  }
  // 每幕 3 个选项应指向 3 种不同体质
  const sceneTypes = scene.options.map((option) => Object.keys(option.tags)[0]);
  assert.equal(new Set(sceneTypes).size, 3, `第 ${index + 1} 幕 3 个选项应指向 3 种不同体质`);
}

/* ---------- 结果文案与科学依据 ---------- */
const EXPECTED_TITLES = ['技能变现手艺人', '内容造浪表达者', '轻选品小掌柜', '工具提效杠杆侠', '主业深耕稳健派'];
assert.deepEqual(RESULTS.map((result) => result.title), EXPECTED_TITLES, '5 种副业体质称号应与立项一致');
for (const [index, result] of RESULTS.entries()) {
  assert.equal(result.model, `SH-15-0${index + 1}`, `${result.title} 型号格式不对`);
  assert.ok(result.en.length >= 6 && result.en.length <= 20, `${result.title} 英文名长度不合规`);
  assert.ok(result.license.startsWith('许可类别：'), `${result.title} 缺少许可类别`);
  assert.ok(result.scope.startsWith('核准范围：'), `${result.title} 缺少核准范围`);
  assert.ok(result.truth.length >= 12 && result.truth.length <= 26, `${result.title} 大实话长度不合规（${result.truth.length}）`);
  assert.ok(result.cut.length >= 30 && result.cut.length <= 58, `${result.title} 试水切口长度不合规（${result.cut.length}）`);
  assert.ok(result.trap.length >= 16 && result.trap.length <= 40, `${result.title} 防坑提醒长度不合规（${result.trap.length}）`);
  assert.notEqual(result.truth, result.cut);
  assert.notEqual(result.cut, result.trap);
  assert.equal(getHustleResult(result.id).title, result.title);
  assert.equal(getScene(index).key, SCENES[index].key);
}

assert.equal(
  DISCLAIMER,
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不构成投资理财或医学心理参考',
  '免责声明应与立项文案逐字一致',
);
assert.ok(DISCLAIMER.includes('不构成投资理财') && DISCLAIMER.includes('医学心理参考'));
assert.ok(SIDE_HUSTLE_SCIENCE_NOTE.includes('霍兰德') && SIDE_HUSTLE_SCIENCE_NOTE.includes('RIASEC'), '封面科学依据应标注霍兰德 RIASEC');
for (const dim of ['技能溢价', '内容表达', '执行杠杆', '风险边界']) {
  assert.ok(SIDE_HUSTLE_SCIENCE_NOTE.includes(dim), `封面科学依据缺少四维之一：${dim}`);
  assert.ok(SIDE_HUSTLE_RESULT_SCIENCE.includes(dim), `结果页科学依据缺少四维之一：${dim}`);
  assert.ok(Object.values(DIM_LABELS).includes(dim), `DIM_LABELS 缺少：${dim}`);
}
assert.ok(SIDE_HUSTLE_SCIENCE_NOTE.includes('不构成投资理财'), '封面科学依据应标注不构成投资理财建议');
assert.ok(SIDE_HUSTLE_RESULT_SCIENCE.includes('729'), '结果页科学依据应标注 729 条路径');
assert.ok(SIDE_HUSTLE_RESULT_SCIENCE.includes('不构成投资理财'), '结果页科学依据应标注不构成投资理财建议');
assert.match(SIDE_HUSTLE_SHARE_URL, /^https:\/\/wanqing\.wang\/office-lab\/side-hustle\/$/, '分享链接应带 BASE_PATH=/office-lab');
assert.ok(SIDE_HUSTLE_CAPTION_HASHTAGS.startsWith('#') && SIDE_HUSTLE_CAPTION_HASHTAGS.split(' ').length === 4);

/* ---------- 仪表、档位与回滚 ---------- */
assert.equal(clampReady(-9), 0);
assert.equal(clampReady(140), 100);
assert.equal(sanitizePick(2.9), 2);
assert.equal(sanitizePick(-3), 0);
assert.equal(sanitizePick(Number.NaN), 0);
assert.equal(levelForReady(10), '还在观望');
assert.equal(levelForReady(30), '谨慎试水');
assert.equal(levelForReady(50), '可以开张');
assert.equal(levelForReady(70), '立刻能试');

assert.deepEqual(
  liveForChoices(Array(6).fill(null), 6),
  { ready: START_READY, answered: 0, dims: { skill: 0, content: 0, leverage: 0, boundary: 0 } },
  '未作答时仪表应为初始值 42 分、四维 0',
);
const firstPick = SCENES[0].options[0];
assert.deepEqual(
  liveForChoices([0, null, null, null, null, null], 1),
  { ready: START_READY + firstPick.ready, answered: 1, dims: firstPick.dims },
  '选完第 1 幕后可行度应实时增加并累计四维',
);
// 返回上一题：清掉当前题及之后的选择后，读数回滚到上一题的状态
const partial = [0, 1, null, null, null, null];
const beforeBack = liveForChoices(partial, 2);
assert.equal(beforeBack.answered, 2);
assert.equal(beforeBack.ready, START_READY + SCENES[0].options[0].ready + SCENES[1].options[1].ready);
const afterBack = liveForChoices([0, null, null, null, null, null], 1);
assert.equal(afterBack.ready, START_READY + SCENES[0].options[0].ready, '返回上一题后可行度应回滚');
assert.deepEqual(afterBack.dims, SCENES[0].options[0].dims, '返回上一题后四维应回滚');
// 初始分与极值：42 起步，最低被割韭菜路径触底，最高路径 < 100
assert.ok(START_READY >= 30 && START_READY <= 50, '初始可行度应在合理区间');
assert.deepEqual(DIM_CEILINGS, { skill: 12, content: 13, leverage: 16, boundary: 18 }, '四维满分线应与 6 幕选项的可得最高分一致');
for (const key of DIM_KEYS) {
  assert.equal(dimsPercent({ ...{ skill: 0, content: 0, leverage: 0, boundary: 0 }, [key]: DIM_CEILINGS[key] })[key], 100, `${DIM_LABELS[key]} 满格应为 100`);
  assert.equal(dimsPercent({ skill: 0, content: 0, leverage: 0, boundary: 0 })[key], 0, `${DIM_LABELS[key]} 0 分应为 0`);
  assert.equal(dimsPercent({ ...{ skill: 0, content: 0, leverage: 0, boundary: 0 }, [key]: DIM_CEILINGS[key] + 4 })[key], 100, `${DIM_LABELS[key]} 超界应夹取到 100`);
}
assert.deepEqual(dimsPercent({ skill: 6, content: 0, leverage: 8, boundary: 9 }), { skill: 50, content: 0, leverage: 50, boundary: 50 });

/* ---------- 表盘与印章 SVG ---------- */
assert.equal(SEAL_GEOMETRY.starPoints, 5);
assert.equal(sealDots().length, 24, '印章齿点应为 24 颗');
assert.equal(starPolygon(60, 60, 21, 8.8, 5).length, 10, '五角星应有 10 个顶点');
assert.ok(permitSealSvg({ className: 'x', label: '副业试水印章' }).includes('aria-label="副业试水印章"'));
assert.ok(permitSealSvg().includes('aria-hidden="true"'));
assert.equal(gaugeNeedleAngle(0), -90);
assert.equal(gaugeNeedleAngle(50), 0);
assert.equal(gaugeNeedleAngle(100), 90);
assert.equal(GAUGE_GEOMETRY.ticks.length, 5);
const dialMid = gaugeDialSvg({ value: 64, className: 'g' });
assert.ok(dialMid.includes('stroke-dasharray="64 100"'), '仪表进度弧应按可行度绘制');
assert.ok(dialMid.includes('rotate(25.2deg)'), `指针角度不对：${dialMid.match(/rotate\([^)]+\)/)}`);
assert.ok(dialMid.includes('id="sh-dial-arc"') && dialMid.includes('id="sh-dial-needle"'));
assert.ok(gaugeDialSvg({ value: 160 }).includes('stroke-dasharray="100 100"'), '超界值应被夹取到 100');
assert.ok(gaugeDialSvg({ value: -5 }).includes('stroke-dasharray="0 100"'), '负值应被夹取到 0');

/* ---------- 穷举 3⁶ = 729 条路径 ---------- */
const TOTAL = OPTION_COUNT ** SCENE_COUNT;
assert.equal(TOTAL, 729, '路径总数应为 729');
const counts = Object.fromEntries(RESULT_ORDER.map((id) => [id, 0]));
const serials = new Set();
const readyRange = { min: Infinity, max: -Infinity };
const dimRange = Object.fromEntries(DIM_KEYS.map((key) => [key, { min: Infinity, max: -Infinity }]));
const samples = {};

for (let code = 0; code < TOTAL; code += 1) {
  const picks = [];
  let rest = code;
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreSideHustle(picks);
  assert.equal(score.typeId, typeForVotes(score.votes), '体质应由票数最高者决定');
  assert.ok(score.ready >= 0 && score.ready <= 100, `可行度越界：${score.ready}`);
  const pct = dimsPercent(score.dims);
  for (const key of DIM_KEYS) {
    assert.ok(pct[key] >= 0 && pct[key] <= 100, `四维读数越界：${key}=${pct[key]}`);
    dimRange[key].min = Math.min(dimRange[key].min, pct[key]);
    dimRange[key].max = Math.max(dimRange[key].max, pct[key]);
  }
  readyRange.min = Math.min(readyRange.min, score.ready);
  readyRange.max = Math.max(readyRange.max, score.ready);
  serials.add(score.serial);
  assert.match(score.serial, /^SH15-\d{4}$/, `流水号格式不对：${score.serial}`);
  counts[score.typeId] += 1;
  if (!samples[score.typeId]) samples[score.typeId] = score;
}

assert.equal(serials.size, TOTAL, '729 条路径的流水号应互不相同');
assert.ok(serials.has('SH15-0001') && serials.has('SH15-0729'), '流水号应从 SH15-0001 到 SH15-0729');
assert.equal(serialForPicks([0, 0, 0, 0, 0, 0]), 'SH15-0001');
assert.equal(serialForPicks([2, 2, 2, 2, 2, 2]), 'SH15-0729');
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), TOTAL, '分布总数应等于 729');
assert.ok(readyRange.min >= 0 && readyRange.max <= 100);
assert.ok(readyRange.max - readyRange.min >= 40, '可行度应有足够区分度（最高最低至少差 40 分）');

console.log(`副业搞钱体质分布（${TOTAL} 条路径）：`);
let minShare = 1;
let maxShare = 0;
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sample = samples[result.id];
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.13, `${result.title} 占比低于 13%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.27, `${result.title} 占比高于 27%：${count} / ${TOTAL}`);
  console.log(
    `  ${result.model} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(1)}%)  示例：${sample.picks.join('')} · 可行度 ${sample.ready} · ${sample.serial}`,
  );
}
console.log(
  `  占比区间：${(minShare * 100).toFixed(1)}% – ${(maxShare * 100).toFixed(1)}%；可行度区间：${readyRange.min} – ${readyRange.max}；四维读数区间：${DIM_KEYS.map((key) => `${DIM_LABELS[key]} ${dimRange[key].min}–${dimRange[key].max}`).join('，')}`,
);

// 每个选项在任何一题中改动，只会影响该题之后的作答（返回上一题时后续选择清空）
const sampleA = scoreSideHustle([0, 1, 2, 0, 1, 2]);
const sampleB = scoreSideHustle([0, 1, 2, 0, 1, 1]);
assert.notEqual(sampleA.serial, sampleB.serial);
assert.equal(sampleA.picks.join(''), '012012');
assert.equal(scoreSideHustle([9, -2, 3, 0, 1, 1]).picks.join(''), '202011', '越界 pick 应被夹取');
assert.deepEqual(votesForPicks([0, 0, 0, 0, 0, 0]), { skill: 6, content: 9, curation: 0, leverage: 0, steady: 3 });
assert.equal(scoreSideHustle([1, 0, 0, 0, 0, 0]).typeId, 'skill', '封面示例路径应落在技能变现手艺人');

// 两个「割韭菜陷阱」都选：可行度应明显偏低且落在谨慎/观望档
const trapScore = scoreSideHustle([2, 2, 2, 2, 2, 2]);
assert.ok(trapScore.ready <= 30, `两处陷阱全踩可行度应偏低：${trapScore.ready}`);

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('side-hustle');
assert.ok(site, '目录应登记 side-hustle');
assert.equal(site.title, '副业搞钱体质测试');
assert.equal(site.category, '天赋搞钱', '第 15 号应归入天赋搞钱');
assert.equal(site.accent, '#B45309', '第 15 号主题色应为 #B45309');
assert.equal(site.accentInk, '#14532D', '第 15 号辅色应为复古执照深绿 #14532D');
assert.equal(site.accentSoft, '#F6EED8');
assert.equal(site.specimen, 'permit', '第 15 号标本类型应为 permit');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 15 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 15 号 cta 不应过长');

// 配色与主题区隔：深绿 + 琥珀金
assert.equal(SIDE_HUSTLE_PALETTE.accent, '#B45309');
assert.equal(SIDE_HUSTLE_PALETTE.gold, '#CA8A04');
assert.equal(SIDE_HUSTLE_PALETTE.license, '#14532D');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'side-hustle').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#14532D'), '执照深绿不应与其他测试主题色重复');

const categoryCounts = Object.fromEntries(
  Array.from(new Set(SITE_CATALOG.map((item) => item.category)), (category) => [category, 0]),
);
for (const item of SITE_CATALOG) categoryCounts[item.category] += 1;
assert.deepEqual(categoryCounts, { 职场生存: 5, 情绪续航: 5, 天赋搞钱: 6, 社交搭子: 5 }, '四大分类应为 5 / 5 / 6 / 5');

const slugs = SITE_CATALOG.map((item) => item.slug);
const recommendHits = Object.fromEntries(slugs.map((slug) => [slug, 0]));
const pairSeen = new Set();
for (const item of SITE_CATALOG) {
  const recs = getRecommendations(item.slug, 3);
  assert.equal(recs.length, 3, `${item.slug} 应推荐 3 个测试`);
  assert.equal(new Set(recs.map((entry) => entry.slug)).size, 3, `${item.slug} 的推荐不应重复`);
  assert.ok(recs.every((entry) => entry.slug !== item.slug), `${item.slug} 不应推荐自己`);
  assert.ok(
    recs.every((entry) => entry.category !== item.category),
    `${item.slug} 的 3 个推荐应全部跨分类：${recs.map((entry) => entry.slug).join(', ')}`,
  );
  assert.deepEqual(
    getRecommendations(item.slug, 3).map((entry) => entry.slug),
    recs.map((entry) => entry.slug),
    `${item.slug} 的推荐应确定可复现`,
  );
  recs.forEach((entry) => {
    recommendHits[entry.slug] += 1;
    const pair = `${item.slug}->${entry.slug}`;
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
  getRecommendations('side-hustle', 3).map((entry) => entry.slug),
  ['chill-index', 'monday-vibe', 'crazy-style'],
  'side-hustle 应顺时针推荐到 chill-index 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');

console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：729 条路径、5 种副业体质全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），仪表回滚、四维读数与免责声明合规。`,
);