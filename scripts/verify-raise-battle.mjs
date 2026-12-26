/**
 * 穷举《加薪与谈 Offer 气场战》3⁵ = 243 条谈薪应答路径，
 * 验证 5 种谈薪人设全部可达、分布健康（每档 ≥ 13%）、筹码条与流水号规则合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-raise-battle.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DIM_CEILINGS,
  DIM_EN,
  DIM_HINTS,
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  OPTION_COUNT,
  PERSONA_ORDER,
  RESULTS,
  RESULT_SCIENCE,
  SCENES,
  SCENE_COUNT,
  SCIENCE_FRAMEWORK,
  SCIENCE_NOTE,
  SHARE_HASHTAGS,
  SHARE_URL,
  START_INDEX,
  TIE_ORDER,
  TOTAL_PATHS,
  clampIndex,
  dimsPercent,
  levelForIndex,
  liveForChoices,
  personaForVotes,
  sanitizePick,
  scoreRaiseBattle,
  serialForPicks,
  votesForPicks,
} from '../src/lib/raise-battle-core.ts';
import {
  CHIP_COUNT,
  RAISE_PALETTE,
  SEAL_GEOMETRY,
  battleSealSvg,
  chipPercent,
  chipTicks,
  drawBattleSeal,
} from '../src/lib/raise-battle-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENE_COUNT, 5, '应有 5 回合谈薪攻防');
assert.equal(OPTION_COUNT, 3, '每回合应有 3 个选项');
assert.equal(TOTAL_PATHS, 243, '路径总数应为 3⁵ = 243');
assert.equal(RESULTS.length, 5, '应有 5 种谈薪人设');
assert.deepEqual(PERSONA_ORDER, ['anchor', 'data', 'tai', 'soft', 'sign']);
assert.deepEqual(TIE_ORDER, ['sign', 'soft', 'tai', 'data', 'anchor'], '平票裁决应从更易松口一端开始');
assert.equal(new Set(SCENES.map((scene) => scene.code)).size, 5, '5 回合编号不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 5, '5 回合标题不应重复');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '5 种人设称号不应重复');
assert.equal(new Set(RESULTS.map((result) => result.key)).size, 5, '5 种人设 key 不应重复');

for (const [index, scene] of SCENES.entries()) {
  const no = String(index + 1).padStart(2, '0');
  assert.ok(scene.code.startsWith(`ROUND ${no} · `), `第 ${index + 1} 回合编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 8, `回合标签过长：${scene.tag}`);
  assert.ok(scene.title.length >= 6 && scene.title.length <= 16, `回合标题长度不合规（${scene.title.length}）：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 24, `回合铺垫长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 回合应有 3 个选项`);
  const texts = scene.options.map((option) => option.text);
  assert.equal(new Set(texts).size, OPTION_COUNT, `第 ${index + 1} 回合选项文案不应重复`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 4 && option.text.length <= 15, `选项超过 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `短评超过 18 字（${option.note.length}）：${option.note}`);
    assert.notEqual(option.note, option.text, `短评不应照抄选项：${option.note}`);
    assert.ok(Number.isInteger(option.delta) && option.delta >= -12 && option.delta <= 12, `筹码增减异常：${option.delta}`);
    const tagKeys = Object.keys(option.tags);
    assert.ok(tagKeys.length >= 1 && tagKeys.length <= 2, `每个选项应有 1 个主标签（可带 1 个次标签）：${option.text}`);
    const weights = tagKeys.map((key) => option.tags[key]);
    assert.ok(tagKeys.every((key) => PERSONA_ORDER.includes(key)), `未知人设标签：${tagKeys.join(',')}`);
    assert.equal(Math.max(...weights), 3, `主标签权重应为 3：${option.text}`);
    for (const weight of weights) assert.ok(weight === 3 || weight === 1, `标签权重应为 3 或 1：${option.text}`);
    assert.deepEqual(Object.keys(option.dims).sort(), [...DIM_KEYS].sort(), `三维字段不全：${option.text}`);
    for (const key of DIM_KEYS) {
      const value = option.dims[key];
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 4, `三维分值应在 0–4：${option.text} · ${key}=${value}`);
    }
  }
  // 每回合 3 个选项的主标签应指向 3 种不同人设
  const sceneKeys = scene.options.map((option) =>
    Object.entries(option.tags).find(([, weight]) => weight === 3)[0],
  );
  assert.equal(new Set(sceneKeys).size, 3, `第 ${index + 1} 回合 3 个选项应指向 3 种不同主标签`);
}

/* ---------- 结果文案与科学依据 ---------- */
const EXPECTED_TITLES = ['锚定稳场谈判官', '用数据说话实力派', '绵里藏针太极手', '容易心软让步侠', '一被夸就签字星人'];
assert.deepEqual(RESULTS.map((result) => result.title), EXPECTED_TITLES, '5 种谈薪人设称号应与立项一致');
assert.deepEqual(RESULTS.map((result) => result.key), PERSONA_ORDER, '结果顺序应与 PERSONA_ORDER 一致');
for (const [index, result] of RESULTS.entries()) {
  assert.equal(result.model, `RB-17-0${index + 1}`, `${result.title} 型号格式不对`);
  assert.ok(result.en.length >= 6 && result.en.length <= 20, `${result.title} 英文名长度不合规`);
  assert.ok(result.tone.length >= 4 && result.tone.length <= 10, `${result.title} 气场侧写长度不合规（${result.tone.length}）`);
  assert.ok(result.stance.startsWith('谈判路数：'), `${result.title} 缺少谈判路数`);
  assert.ok(result.truth.length >= 16 && result.truth.length <= 28, `${result.title} 大实话长度不合规（${result.truth.length}）`);
  assert.equal(result.scripts.length, 2, `${result.title} 应有 2 句谈薪稳场模板`);
  for (const line of result.scripts) {
    assert.ok(line.length >= 24 && line.length <= 60, `${result.title} 模板长度不合规（${line.length}）：${line}`);
    assert.ok(line.startsWith('「') && line.endsWith('」'), `${result.title} 模板应用「」包住可直接照念的话`);
  }
  assert.notEqual(result.scripts[0], result.scripts[1], `${result.title} 两句模板不应重复`);
  assert.ok(result.never.length >= 20 && result.never.length <= 40, `${result.title} 避坑句长度不合规（${result.never.length}）`);
  assert.notEqual(result.truth, result.never);
  assert.ok(!result.scripts.includes(result.never), '避坑句不应与模板重复');
}

assert.equal(DISCLAIMER, '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考', '免责声明应逐字一致');
assert.ok(DISCLAIMER.includes('不作为医学或专业心理诊疗参考'));
assert.equal(SCIENCE_FRAMEWORK, '哈佛谈判原则 · BATNA（最佳替代方案）& 价格锚定效应');
assert.ok(SCIENCE_NOTE.includes('Harvard Negotiation Project'), '封面科学依据应标注 Harvard Negotiation Project');
assert.ok(SCIENCE_NOTE.includes('BATNA') && SCIENCE_NOTE.includes('最佳替代方案'), '封面科学依据应标注 BATNA');
assert.ok(SCIENCE_NOTE.includes('锚定效应') && SCIENCE_NOTE.includes('Anchoring'), '封面科学依据应标注价格锚定效应');
for (const dim of ['底气锚定', '证据表达', '抗压稳场']) {
  assert.ok(SCIENCE_NOTE.includes(dim), `封面科学依据缺少三维之一：${dim}`);
  assert.ok(Object.values(DIM_LABELS).includes(dim), `DIM_LABELS 缺少：${dim}`);
}
assert.ok(RESULT_SCIENCE.includes('243') && RESULT_SCIENCE.includes('5 种谈薪人设'), '结果页应标注 243 条路径与 5 种人设');
assert.ok(RESULT_SCIENCE.includes('9–85'), '结果页应标注指数区间 9–85');
assert.ok(!/诊疗|诊断|治疗/.test(SCIENCE_NOTE + RESULT_SCIENCE), '科学依据不应出现医疗诊疗表述');
assert.deepEqual(DIM_KEYS, ['anchor', 'evidence', 'composure']);
assert.deepEqual(DIM_EN, { anchor: 'BATNA', evidence: 'EVIDENCE', composure: 'STEADY' });
for (const key of DIM_KEYS) assert.ok(DIM_HINTS[key].length >= 8, `三维提示缺失：${key}`);
assert.match(SHARE_URL, /^https:\/\/wanqing\.wang\/office-lab\/raise-battle\/$/, '分享链接应带 BASE_PATH=/office-lab');
assert.equal(SHARE_HASHTAGS.length, 4);
assert.ok(SHARE_HASHTAGS.every((tag) => tag.startsWith('#')), 'hashtags 应以 # 开头');
assert.ok(SHARE_HASHTAGS.includes('#谈薪') && SHARE_HASHTAGS.includes('#工位研究所'));

/* ---------- 筹码条、档位与回滚 ---------- */
assert.equal(clampIndex(-9), 0);
assert.equal(clampIndex(140), 100);
assert.equal(clampIndex(Number.NaN), 0);
assert.equal(clampIndex(57.6), 58);
assert.equal(sanitizePick(2.9, 0), 0);
assert.equal(sanitizePick(-3, 0), 0);
assert.equal(sanitizePick(2, 0), 2);
assert.equal(sanitizePick(3, 0), 0, '越界 pick 应夹取为 0');
assert.equal(levelForIndex(9), '底气告急');
assert.equal(levelForIndex(29), '底气告急');
assert.equal(levelForIndex(30), '略显被动');
assert.equal(levelForIndex(49), '略显被动');
assert.equal(levelForIndex(50), '稳住阵脚');
assert.equal(levelForIndex(69), '稳住阵脚');
assert.equal(levelForIndex(70), '反客为主');
assert.equal(levelForIndex(85), '反客为主');

assert.equal(START_INDEX, 50, '谈薪气场应从 50 筹码起步');
assert.deepEqual(
  liveForChoices(Array(5).fill(null)),
  { index: 50, level: '稳住阵脚', answered: 0, dims: { anchor: 0, evidence: 0, composure: 0 } },
  '未作答时应为 50 分、稳住阵脚、三维 0',
);
const firstPick = SCENES[0].options[0];
assert.deepEqual(
  liveForChoices([0, null, null, null, null]),
  { index: START_INDEX + firstPick.delta, level: '稳住阵脚', answered: 1, dims: firstPick.dims },
  '选完第 1 回合应实时期望 +8 筹码（58）并累计三维',
);
assert.deepEqual(liveForChoices([1, null, null, null, null]).index, 55, '第 1 回合选 B 应跳到 55');
// 返回上一题：清掉当前回合及之后的选择后，读数回滚到已确认的前序状态
const partial = [0, 1, null, null, null];
const beforeBack = liveForChoices(partial);
assert.equal(beforeBack.answered, 2);
assert.equal(beforeBack.index, START_INDEX + SCENES[0].options[0].delta + SCENES[1].options[1].delta);
const afterBack = liveForChoices([0, null, null, null, null]);
assert.equal(afterBack.index, START_INDEX + SCENES[0].options[0].delta, '返回上一题后气场应回滚');
assert.deepEqual(afterBack.dims, SCENES[0].options[0].dims, '返回上一题后三维应回滚');
assert.equal(liveForChoices([0, null, null, null, null, 2]).answered, 1, '多余位次应被忽略');

assert.deepEqual(DIM_CEILINGS, { anchor: 17, evidence: 15, composure: 17 }, '三维满分线应由各回合最高分相加得到');
for (const key of DIM_KEYS) {
  const zero = { anchor: 0, evidence: 0, composure: 0 };
  assert.equal(dimsPercent(zero)[key], 0, `${DIM_LABELS[key]} 0 分应为 0`);
  assert.equal(dimsPercent({ ...zero, [key]: DIM_CEILINGS[key] })[key], 100, `${DIM_LABELS[key]} 满格应为 100`);
  assert.equal(dimsPercent({ ...zero, [key]: DIM_CEILINGS[key] + 6 })[key], 100, `${DIM_LABELS[key]} 超界应夹取到 100`);
}
assert.deepEqual(dimsPercent({ anchor: 8, evidence: 6, composure: 8 }), { anchor: 47, evidence: 40, composure: 47 });
assert.deepEqual(dimsPercent({ anchor: 16, evidence: 10, composure: 16 }), { anchor: 94, evidence: 67, composure: 94 });

/* ---------- 天平筹码印章与筹码条 ---------- */
assert.equal(SEAL_GEOMETRY.size, 120);
assert.equal(SEAL_GEOMETRY.cx, 60);
assert.equal(SEAL_GEOMETRY.cy, 60);
assert.equal(SEAL_GEOMETRY.outerR, 55);
assert.equal(SEAL_GEOMETRY.innerR, 47.5);
assert.equal(SEAL_GEOMETRY.beamY, 40);
assert.equal(SEAL_GEOMETRY.panX, 31);
assert.equal(SEAL_GEOMETRY.coins.length, 3, '印章底座应有 3 枚筹码');
const sealDecorative = battleSealSvg();
assert.ok(sealDecorative.includes('aria-hidden="true"'), '默认印章应对读屏隐藏');
assert.ok(sealDecorative.includes('viewBox="0 0 120 120"'));
assert.ok(sealDecorative.includes('fill="none"'), '印章根节点应 fill="none"');
assert.equal((sealDecorative.match(/<circle /g) ?? []).length, 3 + SEAL_GEOMETRY.coins.length, '双环 + 顶部圆珠 + 3 枚筹码 = 6 个圆');
assert.ok(sealDecorative.includes('r="55"') && sealDecorative.includes('r="47.5"'), '印章应为双环结构');
const sealLabeled = battleSealSvg({ className: 'x', label: '天平筹码印章' });
assert.ok(sealLabeled.includes('role="img" aria-label="天平筹码印章"'));
assert.ok(sealLabeled.includes('class="x"'));
assert.equal(typeof drawBattleSeal, 'function', 'Canvas 应复用同一套天平筹码几何');

assert.equal(CHIP_COUNT, 10, '筹码条应为 10 格');
assert.equal(chipPercent(-5), 0);
assert.equal(chipPercent(150), 100);
assert.equal(chipPercent(Number.NaN), 0);
assert.equal(chipPercent(57.4), 57);
assert.deepEqual(chipTicks(0), Array(10).fill(false), '0 分不应点亮筹码');
assert.deepEqual(chipTicks(50), [true, true, true, true, true, false, false, false, false, false], '50 分应亮 5 格');
assert.deepEqual(chipTicks(55), [true, true, true, true, true, true, false, false, false, false], '55 分应亮 6 格');
assert.deepEqual(chipTicks(100), Array(10).fill(true), '100 分应亮满 10 格');
assert.equal(chipTicks(9).filter(Boolean).length, 1, '只要超过 0 筹码，9 分也应亮起第 1 格');
assert.equal(chipTicks(85).filter(Boolean).length, 9, '85 分应亮 9 格（超过 80 刻度）');

/* ---------- 穷举 3⁵ = 243 条路径 ---------- */
const TOTAL = OPTION_COUNT ** SCENE_COUNT;
assert.equal(TOTAL, 243, '路径总数应为 243');
const counts = Object.fromEntries(PERSONA_ORDER.map((id) => [id, 0]));
const serials = new Set();
const indexRange = { min: Infinity, max: -Infinity };
const dimRange = Object.fromEntries(DIM_KEYS.map((key) => [key, { min: Infinity, max: -Infinity }]));
const samples = {};

for (let code = 0; code < TOTAL; code += 1) {
  const picks = [];
  let rest = code;
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreRaiseBattle(picks);
  assert.equal(score.personaKey, personaForVotes(votesForPicks(picks)), '人设应由票数最高者决定');
  assert.equal(score.persona.key, score.personaKey, 'persona 对象应与 personaKey 一致');
  assert.ok(score.index >= 0 && score.index <= 100, `气场指数越界：${score.index}`);
  const pct = dimsPercent(score.dims);
  for (const key of DIM_KEYS) {
    assert.ok(pct[key] >= 0 && pct[key] <= 100, `三维读数越界：${key}=${pct[key]}`);
    dimRange[key].min = Math.min(dimRange[key].min, pct[key]);
    dimRange[key].max = Math.max(dimRange[key].max, pct[key]);
  }
  indexRange.min = Math.min(indexRange.min, score.index);
  indexRange.max = Math.max(indexRange.max, score.index);
  serials.add(score.serial);
  assert.match(score.serial, /^RB17-\d{4}$/, `流水号格式不对：${score.serial}`);
  counts[score.personaKey] += 1;
  if (!samples[score.personaKey]) samples[score.personaKey] = score;
}

assert.equal(serials.size, TOTAL, '243 条路径的流水号应互不相同');
assert.ok(serials.has('RB17-0001') && serials.has('RB17-0243'), '流水号应从 RB17-0001 到 RB17-0243');
assert.equal(serialForPicks([0, 0, 0, 0, 0]), 'RB17-0001');
assert.equal(serialForPicks([2, 2, 2, 2, 2]), 'RB17-0243');
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), TOTAL, '分布总数应等于 243');
assert.deepEqual(indexRange, { min: 9, max: 85 }, '气场指数区间应为 9–85');
assert.ok(indexRange.max - indexRange.min >= 60, '气场指数应有足够区分度');

console.log(`谈薪人设分布（${TOTAL} 条路径）：`);
let minShare = 1;
let maxShare = 0;
for (const result of RESULTS) {
  const count = counts[result.key];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sample = samples[result.key];
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.13, `${result.title} 占比低于 13%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.27, `${result.title} 占比高于 27%：${count} / ${TOTAL}`);
  console.log(
    `  ${result.model} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(1)}%)  示例：${sample.picks.join('')} · 气场 ${sample.index} · ${sample.serial}`,
  );
}
console.log(
  `  占比区间：${(minShare * 100).toFixed(1)}% – ${(maxShare * 100).toFixed(1)}%；气场指数区间：${indexRange.min} – ${indexRange.max}；三维读数区间：${DIM_KEYS.map((key) => `${DIM_LABELS[key]} ${dimRange[key].min}–${dimRange[key].max}`).join('，')}`,
);

/* ---------- 关键路径抽样（封面 / 最低分 / 其余 3 档） ---------- */
const coverPath = scoreRaiseBattle([0, 0, 0, 0, 0]);
assert.equal(coverPath.personaKey, 'anchor');
assert.equal(coverPath.index, 85);
assert.equal(coverPath.serial, 'RB17-0001');
assert.deepEqual(dimsPercent(coverPath.dims), { anchor: 94, evidence: 67, composure: 94 });

const floorPath = scoreRaiseBattle([2, 2, 2, 2, 2]);
assert.equal(floorPath.personaKey, 'sign');
assert.equal(floorPath.index, 9);
assert.equal(floorPath.serial, 'RB17-0243');
assert.deepEqual(dimsPercent(floorPath.dims), { anchor: 0, evidence: 7, composure: 18 });

const dataPath = scoreRaiseBattle([0, 0, 0, 1, 0]);
assert.equal(dataPath.personaKey, 'data');
assert.equal(dataPath.index, 83);
assert.equal(dataPath.serial, 'RB17-0004');
assert.deepEqual(dimsPercent(dataPath.dims), { anchor: 88, evidence: 80, composure: 88 });

const taiPath = scoreRaiseBattle([0, 0, 1, 1, 0]);
assert.equal(taiPath.personaKey, 'tai');
assert.equal(taiPath.index, 82);
assert.equal(taiPath.serial, 'RB17-0013');
assert.deepEqual(dimsPercent(taiPath.dims), { anchor: 94, evidence: 67, composure: 88 });

const softPath = scoreRaiseBattle([0, 0, 1, 2, 1]);
assert.equal(softPath.personaKey, 'soft');
assert.equal(softPath.index, 54);
assert.equal(softPath.serial, 'RB17-0017');
assert.deepEqual(dimsPercent(softPath.dims), { anchor: 65, evidence: 33, composure: 59 });

const sampleA = scoreRaiseBattle([0, 1, 2, 0, 1]);
const sampleB = scoreRaiseBattle([0, 1, 2, 0, 0]);
assert.notEqual(sampleA.serial, sampleB.serial);
assert.equal(sampleA.picks.join(''), '01201');
assert.equal(scoreRaiseBattle([9, -2, 3, 0, 1]).picks.join(''), '00001', '越界 pick 应被夹取为 0');
assert.deepEqual(votesForPicks([0, 0, 0, 0, 0]), { anchor: 10, data: 4, tai: 3, soft: 1, sign: 0 });
// 同票时按 TIE_ORDER 偏松口一端裁决：sign 与 anchor 同为 3 票时判 sign
assert.equal(personaForVotes({ anchor: 3, data: 0, tai: 0, soft: 0, sign: 3 }), 'sign', '平票应向松口一端倾斜');
assert.equal(personaForVotes({ anchor: 0, data: 0, tai: 0, soft: 4, sign: 3 }), 'soft');

/* ---------- 配色 / 主题区隔 ---------- */
assert.equal(RAISE_PALETTE.accent, '#9A3412', '第 17 号主题色应为焦糖古铜红 #9A3412');
assert.equal(RAISE_PALETTE.deep, '#431407');
assert.equal(RAISE_PALETTE.gold, '#A16207');
assert.equal(RAISE_PALETTE.paper, '#FCF8EE');
assert.equal(RAISE_PALETTE.canvasBg, '#EFE4D0');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'raise-battle').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#9A3412'), '焦糖古铜红不应与其他测试主题色重复');

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('raise-battle');
assert.ok(site, '目录应登记 raise-battle');
assert.equal(site.title, '加薪与谈 Offer 气场战');
assert.equal(site.category, '天赋搞钱', '第 17 号应归入天赋搞钱');
assert.equal(site.accent, '#9A3412', '第 17 号主题色应为 #9A3412');
assert.equal(site.accentInk, '#7C2D12', '第 17 号辅色应为深古铜 #7C2D12');
assert.equal(site.accentSoft, '#FBE9DC');
assert.equal(site.specimen, 'battlecard', '第 17 号标本类型应为 battlecard');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 17 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 17 号 cta 不应过长');
assert.equal(site.zoneLabel, '隔壁 · 谈判桌');

const categoryCounts = Object.fromEntries(
  Array.from(new Set(SITE_CATALOG.map((item) => item.category)), (category) => [category, 0]),
);
for (const item of SITE_CATALOG) categoryCounts[item.category] += 1;
assert.deepEqual(categoryCounts, { 职场生存: 5, 情绪续航: 5, 天赋搞钱: 6, 社交搭子: 5 }, '四大分类应为 5 / 5 / 6 / 5');

const slugs = SITE_CATALOG.map((item) => item.slug);
assert.equal(new Set(slugs).size, 21, 'slug 不应重复');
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
assert.equal(Object.values(recommendHits).reduce((sum, value) => sum + value, 0), 63, '21 个测试共 63 个推荐位');
assert.equal(pairSeen.size, 63, '全站应有 63 个不重复的推荐关系');
assert.deepEqual(
  getRecommendations('raise-battle', 3).map((entry) => entry.slug),
  ['monday-vibe', 'crazy-style', 'meeting-role'],
  'raise-battle 应顺时针推荐到 monday-vibe、crazy-style、meeting-role 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('raise-battle', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/raise-battle.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/raise-battle.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/raise-battle.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/raise-battle.ts', import.meta.url), 'utf8');

for (const id of [
  'view-cover',
  'view-quiz',
  'view-result',
  'rb-start',
  'rb-quit',
  'rb-restart',
  'rb-gauge-panel',
  'rb-val-index',
  'rb-val-level',
  'rb-val-delta',
  'rb-chipbar',
  'rb-chipbar-fill',
  'rb-chipbar-marker',
  'rb-chipbar-ticks',
  'rb-progress',
  'rb-live-voice',
  'rb-current',
  'rb-stage',
  'rb-scene-code',
  'rb-scene-tag',
  'rb-scene-title',
  'rb-prompt',
  'rb-opt-0',
  'rb-opt-1',
  'rb-opt-2',
  'rb-opt-text-0',
  'rb-opt-text-2',
  'rb-hint',
  'rb-fb-note',
  'rb-fb-text',
  'rb-back',
  'rb-card',
  'rb-serial',
  'rb-date',
  'rb-index',
  'rb-tone',
  'rb-title',
  'rb-model',
  'rb-en',
  'rb-stance',
  'rb-dim-anchor',
  'rb-dim-evidence',
  'rb-dim-composure',
  'rb-truth',
  'rb-script-0',
  'rb-script-1',
  'rb-never',
  'rb-legal',
  'rb-download',
  'rb-download-label',
  'rb-copy',
  'rb-copy-label',
  'rb-copy-scripts',
  'rb-copy-scripts-label',
  'rb-toast',
  'rb-caption',
  'rb-templates-raw',
]) {
  assert.ok(
    pageSource.includes(`id="${id}"`) || pageSource.includes('id={`rb-opt-${idx}`}') || pageSource.includes('id={`rb-opt-text-${idx}`}'),
    `页面缺少 id="${id}"`,
  );
}
for (const anchor of [
  'OFFER BATTLE CARD',
  '谈薪气场战报',
  '谈薪气场指数',
  '一句谈薪大实话',
  '可直接抄的 2 句谈薪稳场模板',
  '下次谈薪千万别说的一句话',
  '测完顺手测隔壁',
  'withBase',
]) {
  assert.ok(pageSource.includes(anchor), `页面缺少关键内容：${anchor}`);
}
assert.ok(pageSource.includes('{DISCLAIMER}') && pageSource.includes('{LEGAL_DISCLAIMER}'), '页面 DOM 应完整呈现免责声明');
assert.ok(pageSource.includes('{SCIENCE_NOTE}') && pageSource.includes('{RESULT_SCIENCE}'), '页面应展示科学依据与非专业声明');
assert.ok(pageSource.includes('battleSealSvg'), '页面应内联原创天平筹码印章 SVG');
assert.ok(pageSource.includes('raise-battle.css') && pageSource.includes("import '../scripts/raise-battle'"), '页面应加载专属样式与脚本');

for (const wiring of [
  'chipTicks',
  'scoreRaiseBattle',
  'liveForChoices',
  'goBack',
  'renderLive',
  'selectChoice',
  'createRaiseBattleExport',
  'buildRaiseBattleCaption',
  'buildRaiseBattleTemplates',
  'openPosterPreview',
  'isPosterPreviewOpen',
  'triggerDownload',
  'copyText',
]) {
  assert.ok(scriptSource.includes(wiring), `客户端脚本缺少接线：${wiring}`);
}
assert.ok(scriptSource.includes("'1', '2', '3'") && scriptSource.includes("'a', 'b', 'c'"), '应支持 1–3 与 A–C 键盘选择');
assert.ok(scriptSource.includes("event.key === 'Backspace' || event.key === 'ArrowLeft'"), '应支持键盘返回上一题');
assert.ok(scriptSource.includes("event.key === 'Escape'"), '应支持 Escape 退出重测');
assert.ok(scriptSource.includes("from '../lib/clipboard'"), '复制应走剪贴板公共库');
assert.ok(libSource.includes('buildRaiseBattleCaption') && libSource.includes('SHARE_HASHTAGS'), '配文应带分享链接与 hashtags');

assert.ok(
  styleSource.includes('--rb-accent: #9a3412') && styleSource.includes('--rb-paper: #fcf8ee') && styleSource.includes('--rb-gold: #a16207'),
  '样式应使用焦糖古铜红 #9A3412 / 象牙纸白 #FCF8EE / 鎏金 #A16207',
);
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');

// 导出 / 配文模块静态核对（浏览器专用模块，不在 Node 里执行 Canvas）
assert.ok(libSource.includes('工位研究所-谈薪气场战报卡-'), '导出文件名应带「谈薪气场战报卡」');
assert.ok(libSource.includes('drawBattleSeal('), 'Canvas 应绘制同构天平筹码印章');
assert.ok(libSource.includes('splitDisclaimer') || libSource.includes('DISCLAIMER'), 'Canvas 应绘制免责声明');
assert.ok(libSource.includes('buildRaiseBattleCaption') && libSource.includes('buildRaiseBattleTemplates'), '应提供配文与模板复制');
assert.ok(libSource.includes("toDataURL('image/png')"), '应导出高清 PNG');
assert.ok(libSource.includes('const W = 900'), 'Canvas 逻辑宽应为 900（2× 导出 1800）');

const specimenSource = readFileSync(new URL('../src/components/SpecimenArt.astro', import.meta.url), 'utf8');
const specimenCss = readFileSync(new URL('../src/styles/specimen-art.css', import.meta.url), 'utf8');
assert.ok(specimenSource.includes("kind === 'battlecard'") && specimenSource.includes('battleSealSvg'), '首页应接入战报卡标本');
assert.ok(specimenCss.includes('.sa-battlecard'), '标本样式应包含 .sa-battlecard');

console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：243 条路径、5 种谈薪人设全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），筹码条回滚、天平筹码印章、谈薪模板与免责声明合规。`,
);