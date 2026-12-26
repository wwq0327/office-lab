/**
 * 穷举《职场决策：直觉 vs 理性天平》3⁶ = 729 条职场抉择路径，
 * 验证 5 种决策人格全部可达、分布健康（每档 ≥ 13%）、刻度比值 / 回滚 / 流水号 / 双人合拍规则合规；
 * 校验原创同心光学镜片刻度 SVG、动态焦距校准仪、双平台导出与 DOM / CSS 关键接线；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-decision-lens.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DECISION_BRAND_LINE,
  DECISION_BRAND_SHORT_URL,
  DECISION_CAPTION_HASHTAGS,
  DECISION_RESULT_SCIENCE,
  DECISION_SCIENCE_NOTE,
  DECISION_SHARE_URL,
  DISCLAIMER,
  DUO_MATCHES,
  MAX_INTUITION_POINTS,
  OPTION_COUNT,
  SCALE_LABELS,
  SCENES,
  SCENE_COUNT,
  TYPES,
  TYPE_ORDER,
  TOTAL_PATHS,
  buddyFor,
  buildDecisionLensCaption,
  buildInviteUrl,
  countsForPicks,
  focusForPercent,
  formatRarity,
  getDuoMatch,
  getType,
  intuitionPercent,
  liveForChoices,
  matchLabelFor,
  needleAngleFor,
  parseFromType,
  rarityCounts,
  rarityPercent,
  rivalFor,
  sanitizePick,
  scoreDecisionLens,
  serialForPicks,
  typeForPicks,
} from '../src/lib/decision-lens-core.ts';
import { DECISION_PALETTE, LENS_GEOMETRY, SCAN_BLOCK, decisionEmblemSvg, lensTicks } from '../src/lib/decision-lens-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENE_COUNT, 6, '应有 6 组职场关键抉择');
assert.equal(OPTION_COUNT, 3, '每幕应有 3 档刻度选项');
assert.equal(OPTION_COUNT ** SCENE_COUNT, 729, '路径总数应为 3⁶ = 729');
assert.equal(TOTAL_PATHS, 729);
assert.equal(MAX_INTUITION_POINTS, 12);
assert.equal(TYPES.length, 5, '应有 5 种决策人格');
assert.deepEqual(TYPE_ORDER, ['radar', 'actuary', 'switcher', 'oscillate', 'doer']);
assert.deepEqual(SCALE_LABELS, ['直觉拍板', '双核权衡', '理性拆解']);
assert.equal(new Set(SCENES.map((scene) => scene.key)).size, 6, '6 幕 key 不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.code)).size, 6, '6 幕编号不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 6, '6 幕标题不应重复');
assert.equal(new Set(TYPES.map((type) => type.title)).size, 5, '5 种决策人格不应重名');
assert.equal(new Set(TYPES.map((type) => type.model)).size, 5, '人格型号不应重复');
assert.deepEqual(
  TYPES.map((type) => type.title),
  ['雷达直觉狙击手', '冷血表格精算师', '双核动态切换侠', '反复横跳纠结体', '先干再说实验家'],
);
assert.deepEqual(TYPES.map((type) => type.model), ['DL-20-01', 'DL-20-02', 'DL-20-03', 'DL-20-04', 'DL-20-05']);
assert.deepEqual(TYPES.map((type) => type.id), TYPE_ORDER);
assert.equal(DISCLAIMER, '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考');
for (const key of ['双系统思维', 'System 1', 'System 2', '沉没成本', '损失厌恶', '锚定效应']) {
  assert.ok(DECISION_SCIENCE_NOTE.includes(key), `科学依据应覆盖：${key}`);
}
for (const key of ['双系统思维', '沉没成本', '损失厌恶', '锚定效应', '729', '仅供娱乐与自我觉察']) {
  assert.ok(DECISION_RESULT_SCIENCE.includes(key), `结果页科学脚注应覆盖：${key}`);
}
assert.ok(DECISION_SCIENCE_NOTE.includes(DISCLAIMER), '封面科学依据应包含完整免责声明');
assert.ok(DECISION_RESULT_SCIENCE.includes('仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考'), '结果页科学脚注应包含完整免责声明');
assert.ok(DECISION_SHARE_URL.startsWith('https://wanqing.wang/office-lab/decision-lens/'));
assert.equal(DECISION_BRAND_SHORT_URL, 'wanqing.wang/office-lab');
assert.ok(DECISION_BRAND_LINE.includes('第 20 号') && DECISION_BRAND_LINE.includes('职场决策：直觉 vs 理性天平'));
assert.equal(DECISION_CAPTION_HASHTAGS.split(' ').length, 4);

for (const [index, scene] of SCENES.entries()) {
  const no = String(index + 1).padStart(2, '0');
  assert.ok(scene.code.startsWith(`DEC ${no} · `), `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 6, `场景标签应短促：${scene.tag}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 16, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 36, `场景铺垫长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 3 档刻度选项`);
  assert.deepEqual(scene.options.map((option) => option.level), [0, 1, 2], '每幕应按直觉 → 双核 → 理性三档排列');
  assert.deepEqual(scene.options.map((option) => option.scale), SCALE_LABELS, '每幕刻度标签应依次为直觉拍板 / 双核权衡 / 理性拆解');
  assert.equal(new Set(scene.options.map((option) => option.text)).size, OPTION_COUNT, `第 ${index + 1} 幕选项不应重复`);
  assert.equal(new Set(scene.options.map((option) => option.note)).size, OPTION_COUNT, `第 ${index + 1} 幕短评不应重复`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 4 && option.text.length <= 15, `选项文案超过 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `选完短评超过 18 字（${option.note.length}）：${option.note}`);
    assert.ok(!option.note.includes('\n'), '短评不应换行');
  }
}
assert.equal(new Set(SCENES.flatMap((scene) => scene.options.map((option) => option.text))).size, 18, '18 个选项文案应全局互不重复');
assert.equal(new Set(SCENES.flatMap((scene) => scene.options.map((option) => option.note))).size, 18, '18 个选项短评应全局互不重复');

for (const type of TYPES) {
  assert.ok(type.title.length >= 4 && type.title.length <= 9, `人格称号长度不合规：${type.title}`);
  assert.ok(type.en.length >= 10 && type.en.length <= 34 && type.en === type.en.toUpperCase(), `英文名应为全大写：${type.en}`);
  assert.ok(type.focus.length >= 8 && type.focus.length <= 18, `焦距标签长度不合规：${type.focus}`);
  assert.ok(type.verdict.length >= 30 && type.verdict.length <= 60, `镜片校准判词长度不合规（${type.verdict.length}）：${type.verdict}`);
  assert.ok(type.blindSpot.length >= 6 && type.blindSpot.length <= 18, `盲区描述长度不合规：${type.blindSpot}`);
  assert.ok(type.checklist.length >= 20 && type.checklist.length <= 45, `防偏差决策清单长度不合规（${type.checklist.length}）：${type.checklist}`);
  assert.ok(type.lensCode.length >= 8 && type.lensCode.length <= 18, `镜片规格徽标长度不合规：${type.lensCode}`);
  assert.equal(getType(type.id).title, type.title);
  assert.ok(
    /[①②③]|如果|先|设|把|写|只|拍板|动手|选择/.test(type.checklist),
    `决策清单应可执行：${type.checklist}`,
  );
}
assert.equal(new Set(TYPES.map((type) => type.blindSpot)).size, 5, '5 种人格的盲区预警应各有侧重');

/* ---------- 计分规则 ---------- */
assert.deepEqual(countsForPicks([0, 0, 0, 0, 0, 0]), { intuition: 6, dual: 0, rational: 0 });
assert.deepEqual(countsForPicks([1, 1, 1, 1, 1, 1]), { intuition: 0, dual: 6, rational: 0 });
assert.deepEqual(countsForPicks([2, 2, 2, 2, 2, 2]), { intuition: 0, dual: 0, rational: 6 });
assert.equal(intuitionPercent({ intuition: 6, dual: 0, rational: 0 }), 100);
assert.equal(intuitionPercent({ intuition: 0, dual: 6, rational: 0 }), 50);
assert.equal(intuitionPercent({ intuition: 0, dual: 0, rational: 6 }), 0);
assert.equal(intuitionPercent({ intuition: 3, dual: 2, rational: 1 }), 67);
assert.equal(intuitionPercent({ intuition: 2, dual: 2, rational: 2 }), 50);
assert.equal(intuitionPercent({ intuition: 3, dual: 3, rational: 0 }), 75);
assert.equal(focusForPercent(100), '直觉焦段');
assert.equal(focusForPercent(67), '直觉焦段');
assert.equal(focusForPercent(66), '双核对焦');
assert.equal(focusForPercent(34), '双核对焦');
assert.equal(focusForPercent(33), '理性焦段');
assert.equal(focusForPercent(0), '理性焦段');
assert.equal(needleAngleFor(50), 0);
assert.equal(needleAngleFor(100), 55);
assert.equal(needleAngleFor(0), -55);
assert.equal(needleAngleFor(75), 27.5);
assert.equal(needleAngleFor(120), 55, '指针角度应封顶');
assert.equal(needleAngleFor(-20), -55, '指针角度应托底');
assert.equal(sanitizePick(-1), 0);
assert.equal(sanitizePick(9), 0);
assert.equal(sanitizePick(2), 2);
assert.equal(sanitizePick(null), 0);
assert.equal(sanitizePick(Number.NaN), 0);

assert.equal(typeForPicks([0, 0, 0, 0, 0, 0]), 'radar');
assert.equal(typeForPicks([0, 0, 0, 0, 0, 1]), 'radar');
assert.equal(typeForPicks([2, 2, 2, 2, 2, 2]), 'actuary');
assert.equal(typeForPicks([2, 2, 2, 2, 2, 1]), 'actuary');
assert.equal(typeForPicks([1, 1, 1, 1, 1, 1]), 'switcher');
assert.equal(typeForPicks([0, 1, 1, 1, 2, 2]), 'switcher');
assert.equal(typeForPicks([0, 0, 2, 2, 2, 1]), 'oscillate');
assert.equal(typeForPicks([0, 0, 1, 1, 2, 2]), 'doer');
assert.equal(typeForPicks([0, 0, 0, 2, 2, 2]), 'doer');

/* ---------- 实时校准仪 / 回滚 ---------- */
const liveZero = liveForChoices([null, null, null, null, null, null], 0);
assert.equal(liveZero.answered, 0);
assert.equal(liveZero.progress, 0);
assert.equal(liveZero.intuitionPct, 0);
assert.equal(liveZero.rationalPct, 100);
assert.equal(liveZero.focus, '理性焦段');

for (let limit = 1; limit <= SCENE_COUNT; limit += 1) {
  const probe = [0, 2, 1, 0, 2, 1];
  const liveProbe = liveForChoices(probe, limit);
  const filled = liveForChoices([...probe.slice(0, limit), ...Array(SCENE_COUNT - limit).fill(0)], limit);
  assert.equal(liveProbe.intuitionPct, filled.intuitionPct, `前 ${limit} 幕实时配比应只统计已选前缀`);
  assert.equal(liveProbe.needleAngle, filled.needleAngle, '指针角度应与实时配比一致');
  assert.equal(liveProbe.answered, limit);
  assert.equal(liveProbe.progress, Math.round((limit / SCENE_COUNT) * 100));
  assert.equal(liveProbe.intuitionPct + liveProbe.rationalPct, 100);
  assert.equal(liveProbe.focus, focusForPercent(liveProbe.intuitionPct));
}

// 返回上一题并改选：实时读数应准确回滚到新前缀，不残留旧选项
const rolledBack = [0, 2, null, null, null, null];
const liveRolled = liveForChoices(rolledBack, 2);
const livePrefix = liveForChoices([0, 2, 0, 0, 0, 0], 2);
assert.equal(liveRolled.intuitionPct, livePrefix.intuitionPct, '回滚到第 2 幕后实时配比应与前缀一致');
assert.equal(liveRolled.needleAngle, livePrefix.needleAngle, '回滚后校准仪指针应回到前缀位置');
assert.equal(liveForChoices([0, 2, 2, null, null, null], 3).intuitionPct, liveForChoices([0, 2, 2, 0, 0, 0], 3).intuitionPct);
assert.equal(liveForChoices([0, 2, 1, 0, 2, 1], 2).intuitionPct, liveForChoices([0, 2, 0, 0, 0, 0], 2).intuitionPct);

/* ---------- 穷举 3⁶ = 729 条路径 ---------- */
const total = TOTAL_PATHS;
const counts = Object.fromEntries(TYPE_ORDER.map((id) => [id, 0]));
const serials = new Set();
const ratioHist = {};
const examples = {};
let minRatio = 100;
let maxRatio = 0;

for (let code = 0; code < total; code += 1) {
  let rest = code;
  const picks = [0, 0, 0, 0, 0, 0];
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreDecisionLens(picks);
  assert.equal(score.serial, serialForPicks(picks));
  assert.match(score.serial, /^DL20-\d{4}$/);
  serials.add(score.serial);
  assert.equal(score.type.id, score.typeId);
  assert.equal(score.typeId, typeForPicks(picks), '最高分人格应与判定函数一致');
  assert.equal(score.intuitionPct + score.rationalPct, 100, '直觉 + 理性配比应为 100%');
  assert.equal(score.intuitionPct, Math.round((((countsForPicks(picks).intuition * 2) + countsForPicks(picks).dual) / 12) * 100));
  assert.equal(score.focus, focusForPercent(score.intuitionPct));
  assert.ok(score.intuitionPct >= 0 && score.intuitionPct <= 100);
  assert.ok(score.counts.intuition + score.counts.dual + score.counts.rational === SCENE_COUNT);
  counts[score.typeId] += 1;
  ratioHist[score.intuitionPct] = (ratioHist[score.intuitionPct] ?? 0) + 1;
  minRatio = Math.min(minRatio, score.intuitionPct);
  maxRatio = Math.max(maxRatio, score.intuitionPct);
  if (!examples[score.typeId]) examples[score.typeId] = { picks, serial: score.serial, ratio: `${score.intuitionPct}/${score.rationalPct}` };
  const liveFull = liveForChoices(picks, SCENE_COUNT);
  assert.equal(liveFull.intuitionPct, score.intuitionPct, '完整 6 幕实时配比应等于最终配比');
  assert.equal(liveFull.progress, 100);
  assert.equal(liveFull.answered, SCENE_COUNT);
}

assert.equal(serials.size, total, '729 条路径的流水号应全部唯一');
assert.equal(serials.has('DL20-0001'), true);
assert.equal(serials.has('DL20-0729'), true);
assert.equal(serialForPicks([0, 0, 0, 0, 0, 0]), 'DL20-0001');
assert.equal(serialForPicks([2, 2, 2, 2, 2, 2]), 'DL20-0729');
assert.equal(minRatio, 0, '直觉配比最低应可达 0%');
assert.equal(maxRatio, 100, '直觉配比最高应可达 100%');
assert.deepEqual(
  Object.keys(ratioHist).map(Number).sort((a, b) => a - b),
  [0, 8, 17, 25, 33, 42, 50, 58, 67, 75, 83, 92, 100],
  '直觉配比档位应为 0–100% 的 13 个刻度',
);
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), total, '5 种人格合计应等于 729');
assert.deepEqual(counts, { radar: 168, actuary: 168, switcher: 163, oscillate: 120, doer: 110 }, '5 种人格命中数应与定稿分布一致');

const rarity = rarityCounts();
let minShare = 1;
let maxShare = 0;
for (const id of TYPE_ORDER) {
  assert.equal(rarity[id], counts[id], `rarityCounts(${id}) 应与穷举一致`);
  const share = counts[id] / total;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  assert.ok(share >= 0.13, `人格 ${id} 占比 ${(share * 100).toFixed(1)}% 低于 13%`);
  assert.ok(share <= 0.25, `人格 ${id} 占比 ${(share * 100).toFixed(1)}% 高于 25%，分布不够均衡`);
  assert.equal(rarityPercent(id), Math.round(share * 1000) / 10);
  assert.equal(formatRarity(id), `约 ${rarityPercent(id).toFixed(1)}% 同类`);
}

/* ---------- 双人决策搭档合拍：15 组（含同型） ---------- */
assert.equal(DUO_MATCHES.length, 15, '应有 15 组双人决策搭档合拍（含 5 组同型）');
const pairKeys = new Set();
let selfPairs = 0;
for (const match of DUO_MATCHES) {
  assert.ok(TYPE_ORDER.includes(match.a) && TYPE_ORDER.includes(match.b), '双人合拍应为合法人格');
  const key = [match.a, match.b].sort().join('|');
  assert.ok(!pairKeys.has(key), `双人合拍重复：${key}`);
  pairKeys.add(key);
  if (match.a === match.b) selfPairs += 1;
  assert.ok(match.score >= 50 && match.score <= 96, `默契度应在 50–96：${match.score}`);
  assert.ok(match.comment.length >= 14 && match.comment.length <= 32, `双人神评长度不合规（${match.comment.length}）：${match.comment}`);
  assert.ok(match.tip.length >= 12 && match.tip.length <= 26, `双人提示长度不合规（${match.tip.length}）：${match.tip}`);
  assert.equal(getDuoMatch(match.b, match.a).score, match.score, '双人合拍应顺序无关（对称）');
  assert.equal(getDuoMatch(match.a, match.b).label, matchLabelFor(match.score));
}
assert.equal(selfPairs, 5, '应有 5 组同型合拍');
assert.equal(pairKeys.size, 15, '15 组两两组合应无重复');
assert.ok(Math.max(...DUO_MATCHES.map((match) => match.score)) >= 90, '最高默契应 ≥ 90');
assert.ok(Math.min(...DUO_MATCHES.map((match) => match.score)) <= 60, '最差组合应 ≤ 60');
assert.equal(matchLabelFor(88), '天生同频');
assert.equal(matchLabelFor(86), '天生同频');
assert.equal(matchLabelFor(85), '顺手搭档');
assert.equal(matchLabelFor(76), '顺手搭档');
assert.equal(matchLabelFor(75), '需要磨合');
assert.equal(matchLabelFor(62), '需要磨合');
assert.equal(matchLabelFor(61), '互相拉扯');

const expectedBuddyRival = {
  radar: { buddy: ['actuary', 86], rival: ['oscillate', 60] },
  actuary: { buddy: ['switcher', 92], rival: ['doer', 58] },
  switcher: { buddy: ['actuary', 92], rival: ['oscillate', 72] },
  oscillate: { buddy: ['switcher', 72], rival: ['radar', 60] },
  doer: { buddy: ['switcher', 84], rival: ['actuary', 58] },
};
for (const id of TYPE_ORDER) {
  const buddy = buddyFor(id);
  const rival = rivalFor(id);
  assert.notEqual(buddy.type.id, id, '天选决策搭子不应是自己');
  assert.notEqual(rival.type.id, id, '决策天敌不应是自己');
  assert.ok(buddy.score > rival.score, `天选决策搭子默契应高于天敌：${id}`);
  assert.equal(buddy.type.id, expectedBuddyRival[id].buddy[0], `${id} 的天选搭子不对`);
  assert.equal(buddy.score, expectedBuddyRival[id].buddy[1], `${id} 的搭子默契不对`);
  assert.equal(rival.type.id, expectedBuddyRival[id].rival[0], `${id} 的决策天敌不对`);
  assert.equal(rival.score, expectedBuddyRival[id].rival[1], `${id} 的天敌默契不对`);
  assert.equal(buddy.label, matchLabelFor(buddy.score));
  assert.equal(rival.label, matchLabelFor(rival.score));
}

/* ---------- ?from= 邀请链接与配文 ---------- */
assert.equal(parseFromType('radar'), 'radar');
assert.equal(parseFromType(' ACTUARY '), 'actuary');
assert.equal(parseFromType('unknown'), null);
assert.equal(parseFromType(null), null);
assert.equal(parseFromType(''), null);
assert.equal(buildInviteUrl('https://wanqing.wang', '/office-lab/', 'radar'), 'https://wanqing.wang/office-lab/decision-lens/?from=radar');
assert.equal(buildInviteUrl('https://wanqing.wang/', '/office-lab', 'doer'), 'https://wanqing.wang/office-lab/decision-lens/?from=doer');
assert.equal(buildInviteUrl('http://localhost:4321', '', 'switcher'), 'http://localhost:4321/decision-lens/?from=switcher');

const samplePicks = [0, 0, 0, 1, 1, 1];
const sampleScore = scoreDecisionLens(samplePicks);
assert.equal(sampleScore.typeId, 'radar');
assert.equal(sampleScore.intuitionPct, 75);
assert.equal(sampleScore.rationalPct, 25);
const sampleType = getType(sampleScore.typeId);
const sampleBuddy = buddyFor(sampleScore.typeId);
const caption = buildDecisionLensCaption({ score: sampleScore });
for (const must of [
  sampleType.title,
  sampleType.model,
  `直觉 ${sampleScore.intuitionPct}%`,
  `理性 ${sampleScore.rationalPct}%`,
  `稀有度 ${formatRarity(sampleScore.typeId)}`,
  sampleType.verdict,
  `盲区预警：${sampleType.blindSpot}`,
  sampleType.checklist,
  `天选决策搭子：${sampleBuddy.type.title}`,
  DECISION_SHARE_URL,
  DECISION_CAPTION_HASHTAGS,
]) {
  assert.ok(caption.includes(must), `配文缺少内容：${must}`);
}
assert.ok(!caption.includes('双人决策搭档合拍'), '未带 ?from= 时配文不应说双人');
const duoCaption = buildDecisionLensCaption({
  score: sampleScore,
  duo: { other: getType('doer'), score: 82, label: '顺手搭档', comment: '神评', tip: '提示' },
});
assert.ok(
  duoCaption.includes('双人决策搭档合拍') &&
    duoCaption.includes('先干再说实验家') &&
    duoCaption.includes('默契度 82%') &&
    duoCaption.includes('顺手搭档'),
  '双人合拍配文应包含对方人格与默契度',
);

/* ---------- 配色 / 原创同心光学镜片刻度 / 扫码区几何 ---------- */
assert.equal(DECISION_PALETTE.accent, '#0F172A', '第 20 号主题色应为深光学炭蓝 #0F172A');
assert.equal(DECISION_PALETTE.accentInk, '#0F172A');
assert.equal(DECISION_PALETTE.accentSoft, '#E2E8F0');
assert.equal(DECISION_PALETTE.cyan, '#0284C7', '光学青蓝应为 #0284C7');
assert.equal(DECISION_PALETTE.cyanInk, '#0369A1');
assert.equal(DECISION_PALETTE.cyanSoft, '#E0F2FE');
assert.equal(DECISION_PALETTE.amber, '#D97706', '焦距琥珀应为 #D97706');
assert.equal(DECISION_PALETTE.amberInk, '#B45309');
assert.equal(DECISION_PALETTE.amberSoft, '#FEF3C7');
assert.equal(DECISION_PALETTE.paper, '#F4F8FC');
assert.equal(DECISION_PALETTE.canvasBg, '#040914');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'decision-lens').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#0F172A'), '深光学炭蓝不应与其他测试主题色重复');
assert.equal(SCAN_BLOCK.grid, 9);
assert.equal(SCAN_BLOCK.size, 96);
assert.equal(LENS_GEOMETRY.size, 120);
assert.equal(LENS_GEOMETRY.tickCount, 24);
assert.equal(LENS_GEOMETRY.majorEvery, 3);
assert.equal(LENS_GEOMETRY.cardinalDots.length, 4);
const ticks = lensTicks();
assert.equal(ticks.length, 24, '镜片刻度应为 24 格');
assert.equal(ticks.filter((tick) => tick.major).length, 8, '每 3 格一条长刻度，共 8 条');
assert.ok(ticks.every((tick) => Number.isFinite(tick.x1) && Number.isFinite(tick.y2)));
const emblemDecorative = decisionEmblemSvg({ className: 'dl-emblem-svg' });
assert.ok(emblemDecorative.startsWith('<svg ') && emblemDecorative.includes('viewBox="0 0 120 120"'), '应生成原创同心光学镜片刻度 SVG');
assert.ok(emblemDecorative.includes('aria-hidden="true"') && emblemDecorative.includes('class="dl-emblem-svg"'));
assert.ok((emblemDecorative.match(/<circle /g) || []).length >= 8, '应包含同心镜片双环 + 同心圆 + 四向点 + 中心点');
assert.ok((emblemDecorative.match(/<line /g) || []).length >= 24 + 4, '应包含 24 格刻度与十字光轴');
const emblemLabeled = decisionEmblemSvg({ label: '光学镜片刻度' });
assert.ok(emblemLabeled.includes('role="img"') && emblemLabeled.includes('aria-label="光学镜片刻度"'));
const emblemBare = decisionEmblemSvg({ bare: true });
assert.ok(!emblemBare.includes('stroke-width="3.6"'), 'bare 模式应省略外圈刻度');

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('decision-lens');
assert.ok(site, '目录应登记 decision-lens');
assert.equal(site.title, '职场决策：直觉 vs 理性天平');
assert.equal(site.category, '天赋搞钱', '第 20 号应归入天赋搞钱');
assert.equal(site.accent, '#0F172A');
assert.equal(site.accentInk, '#0F172A');
assert.equal(site.accentSoft, '#E2E8F0');
assert.equal(site.specimen, 'lens', '第 20 号标本类型应为 lens');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 20 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 20 号 cta 不应过长');
assert.equal(site.zoneLabel, '隔壁 · 决策光学室');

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
  assert.ok(recommendHits[slug] >= 2 && recommendHits[slug] <= 4, `${slug} 被推荐 ${recommendHits[slug]} 次，应在 2–4 次之间`);
}
assert.equal(Object.values(recommendHits).reduce((sum, value) => sum + value, 0), 63, '21 个测试共 63 个推荐位');
assert.equal(pairSeen.size, 63, '全站应有 63 个不重复的推荐关系');
assert.deepEqual(
  getRecommendations('decision-lens', 3).map((entry) => entry.slug),
  ['meeting-role', 'boss-decoder', 'banwei-lab'],
  'decision-lens 应顺时针推荐到 meeting-role 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('decision-lens', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/decision-lens.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/decision-lens.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/decision-lens.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/decision-lens.ts', import.meta.url), 'utf8');

for (const id of [
  'dl-start',
  'dl-calibrator',
  'dl-cal-needle',
  'dl-val-intuition',
  'dl-val-rational',
  'dl-val-focus',
  'dl-current',
  'dl-stage',
  'dl-back',
  'dl-download',
  'dl-invite',
  'dl-card',
  'dl-ratio-intuition',
  'dl-ratio-rational',
  'dl-focus-badge',
  'dl-type-title',
  'dl-rarity',
  'dl-verdict',
  'dl-blindspot',
  'dl-checklist',
  'dl-buddy-name',
  'dl-rival-name',
  'dl-duo',
  'dl-duo-score',
  'dl-copy',
  'dl-restart',
  'dl-poster-modal',
  'dl-poster-img',
  'dl-poster-meta',
  'dl-poster-download',
  'dl-tab-moments',
  'dl-tab-xhs',
]) {
  assert.ok(pageSource.includes(`id="${id}"`), `页面缺少 #${id}`);
}
for (const dyn of ['id={`dl-opt-${idx}`}', 'id={`dl-opt-text-${idx}`}', 'id={`dl-opt-scale-${idx}`}']) {
  assert.ok(pageSource.includes(dyn), `页面缺少动态选项接线：${dyn}`);
}
for (const must of [
  'DECISION_SCIENCE_NOTE',
  'DECISION_RESULT_SCIENCE',
  'DISCLAIMER',
  '光学镜片校准报告卡',
  'DECISION LENS SPEC',
  '直觉拍板',
  '双核权衡',
  '理性拆解',
  '光学焦距校准仪',
  '盲区预警 · 防偏差清单',
  '天选决策搭子',
  '决策天敌',
  '双人决策搭档合拍',
  '朋友圈带码',
  '小红书纯净',
]) {
  assert.ok(pageSource.includes(must), `页面应包含：${must}`);
}
assert.ok(pageSource.includes('description="6 组 20+ 职场关键抉择') && pageSource.includes('本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考'), 'meta description 应包含玩法、科学依据与完整免责声明');

for (const wiring of [
  'SCENES',
  'liveForChoices',
  'parseFromType',
  'scoreDecisionLens',
  'createDecisionLensExport',
  'buildDecisionCaption',
  'payloadFromScore',
  'formatDecisionDate',
  'triggerDownload',
  'copyText',
  'renderLive',
  'renderQuestion',
  'selectChoice',
  'skipAdvance',
  'goBack',
  'openPoster',
  'applyPoster',
  'closePoster',
  "'--dl-angle'",
]) {
  assert.ok(scriptSource.includes(wiring), `客户端脚本缺少接线：${wiring}`);
}
assert.ok(scriptSource.includes("'1', '2', '3'") && scriptSource.includes("'a', 'b', 'c'"), '应支持 1–3 与 A–C 键盘选择');
assert.ok(scriptSource.includes("event.key === 'Backspace' || event.key === 'ArrowLeft'"), '应支持键盘返回上一题');
assert.ok(scriptSource.includes("event.key === 'Escape'"), '应支持 Escape 退出 / 关闭弹窗');
assert.ok(scriptSource.includes("from '../lib/clipboard'"), '复制应走剪贴板公共库');
assert.ok(scriptSource.includes('/decision-lens/?from='), '合拍链接应带 ?from= 且兼容 BASE_PATH');
assert.ok(scriptSource.includes('dataset.platform'), '双平台切换应回写当前平台');
assert.ok(libSource.includes('buildDecisionLensCaption') && libSource.includes('buildDecisionCaption'), '导出模块应提供配文与一键复制配文');

assert.ok(
  styleSource.includes('--dl-accent: #0f172a') &&
    styleSource.includes('--dl-cyan: #0284c7') &&
    styleSource.includes('--dl-amber: #d97706') &&
    styleSource.includes('--dl-paper: #f4f8fc'),
  '样式应使用深光学炭蓝 #0F172A / 光学青蓝 #0284C7 / 焦距琥珀 #D97706',
);
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');
assert.ok(styleSource.includes("grid-template-areas:\n    'bar'\n    'card'\n    'rest'"), '手机端结果页应把操作条排在报告卡之前');
assert.ok(styleSource.includes("grid-template-areas:\n      'card bar'\n      'card rest'"), '桌面端结果页应为报告卡 + 操作栏/配文双栏');
assert.ok(/min-height:\s*(48|50|52|54|56|60|64)px/.test(styleSource), '触控热区高度应 ≥ 48px');

/* ---------- 导出 / 双平台模块静态核对（浏览器专用模块，不在 Node 里执行 Canvas） ---------- */
assert.ok(libSource.includes('const MAX_BYTES = 350 * 1024'), '导出体积上限应为 350KB');
assert.ok(libSource.includes('朋友圈带码') && libSource.includes('小红书纯净'), '应提供朋友圈带码 / 小红书纯净双平台');
assert.ok(libSource.includes("toDataURL('image/png')"), '应导出高清 PNG');
assert.ok(libSource.includes("toDataURL('image/jpeg'") && libSource.includes('JPEG_FALLBACKS'), 'PNG 超限时应有高清 JPEG 回退，保证 ≤ 350KB');
assert.ok(libSource.includes('drawBrandScanBlock(') && libSource.includes('品牌扫码区'), '朋友圈版应纯前端绘制品牌扫码区（无外链）');
assert.ok(libSource.includes('DECISION_BRAND_SHORT_URL') && libSource.includes('小红书纯净版'), '小红书版应展示极简短址');
assert.ok(!/qrcode|qr-code|api\.qrserver|chart\.googleapis/i.test(libSource), '扫码区不得依赖第三方二维码库或外链');
assert.ok(libSource.includes('工位研究所-决策镜片校准报告卡-'), '导出文件名应带「决策镜片校准报告卡」');
assert.ok(libSource.includes('splitLegal') && libSource.includes('LEGAL_DISCLAIMER'), 'Canvas 应绘制完整免责声明');
assert.ok(libSource.includes('const W = 900'), 'Canvas 逻辑宽应为 900');
assert.ok(libSource.includes('drawEmblem') && libSource.includes('lensTicks'), 'Canvas 应使用同源同心光学镜片几何');
assert.ok(libSource.includes('duo') && libSource.includes('双人决策搭档合拍'), 'Canvas 应支持双人合拍信息区块');
assert.ok(libSource.includes('盲区') && libSource.includes('decision-lens') && libSource.includes('type.checklist'), 'Canvas 应绘制盲区预警与防偏差清单');

const specimenSource = readFileSync(new URL('../src/components/SpecimenArt.astro', import.meta.url), 'utf8');
const specimenCss = readFileSync(new URL('../src/styles/specimen-art.css', import.meta.url), 'utf8');
assert.ok(specimenSource.includes("kind === 'lens'") && specimenSource.includes('decisionEmblemSvg'), '首页应接入光学镜片校准报告卡标本');
assert.ok(specimenCss.includes('.sa-lens'), '标本样式应包含 .sa-lens');

console.log('路径分布（共 729 条）：');
for (const id of TYPE_ORDER) {
  const type = getType(id);
  const share = ((counts[id] / total) * 100).toFixed(1);
  console.log(`  ${type.model} ${type.title}  ${String(counts[id]).padStart(3)} 条 (${share}%)  示例：${examples[id].picks.join('')} · ${examples[id].serial} · 直觉/理性 ${examples[id].ratio}`);
}
console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：729 条路径、5 种决策人格全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），校准仪回滚、盲区清单、同心光学镜片印章、双人合拍 15 组与免责声明合规。`,
);
