/**
 * 穷举《职场发疯文学体质鉴定》4⁵ = 1024 条离谱职场作答路径，
 * 验证 5 大文学流派全部可达、分布健康（每档 ≥ 13%）、浓度条 / 双层发疯选项 / 文学批注 / 双人合拍合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-crazy-style.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CRAZY_BRAND_LINE,
  CRAZY_BRAND_SHORT_URL,
  CRAZY_CAPTION_HASHTAGS,
  CRAZY_RESULT_SCIENCE,
  CRAZY_SCIENCE_NOTE,
  CRAZY_SHARE_URL,
  DISCLAIMER,
  DUO_MATCHES,
  MAX_VENT_POWER,
  MAX_VENT_TOTAL,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  SCHOOLS,
  SCHOOL_ORDER,
  START_SCORE,
  TIE_ORDER,
  TOTAL_PATHS,
  buddyFor,
  buildCrazyStyleCaption,
  buildInviteUrl,
  concentrationFor,
  formatRarity,
  getDuoMatch,
  getSchool,
  gradeForScore,
  liveForChoices,
  matchLabelFor,
  parseFromSchool,
  pointsForPicks,
  rarityCounts,
  rarityPercent,
  rivalFor,
  sanitizePick,
  scoreCrazyStyle,
  scoreFromPoints,
  serialForPicks,
} from '../src/lib/crazy-style-core.ts';
import { CRAZY_PALETTE, EMBLEM_GEOMETRY, SCAN_BLOCK, crazyEmblemSvg } from '../src/lib/crazy-style-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENE_COUNT, 5, '应有 5 幕离谱职场瞬间');
assert.equal(OPTION_COUNT, 4, '每幕应有 4 个双层选项');
assert.equal(OPTION_COUNT ** SCENE_COUNT, 1024, '路径总数应为 4⁵ = 1024');
assert.equal(TOTAL_PATHS, 1024);
assert.equal(SCHOOLS.length, 5, '应有 5 大文学流派');
assert.deepEqual(SCHOOL_ORDER, ['yinyang', 'muyu', 'absurd', 'resign', 'lyric']);
assert.deepEqual(TIE_ORDER, ['lyric', 'muyu', 'resign', 'yinyang', 'absurd'], '同票优先级应为 lyric → … → absurd');
assert.equal(new Set(SCENES.map((scene) => scene.key)).size, 5, '5 幕 key 不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.code)).size, 5, '5 幕编号不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 5, '5 幕标题不应重复');
assert.equal(new Set(SCHOOLS.map((school) => school.title)).size, 5, '5 大流派不应重名');
assert.equal(new Set(SCHOOLS.map((school) => school.model)).size, 5, '流派型号不应重复');
assert.deepEqual(SCHOOLS.map((school) => school.title), [
  '礼貌阴阳派大儒',
  '赛博木鱼禅宗派',
  '微笑已读荒诞派',
  '深夜草稿辞职派',
  '纯爱摸鱼抒情派',
]);
assert.deepEqual(SCHOOLS.map((school) => school.model), ['CS-19-01', 'CS-19-02', 'CS-19-03', 'CS-19-04', 'CS-19-05']);
assert.deepEqual(SCHOOLS.map((school) => school.id), SCHOOL_ORDER);
assert.equal(DISCLAIMER, '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考');
assert.ok(CRAZY_SCIENCE_NOTE.includes('积极心理学') && CRAZY_SCIENCE_NOTE.includes('幽默应对'));
assert.ok(CRAZY_SCIENCE_NOTE.includes('自嘲幽默') && CRAZY_SCIENCE_NOTE.includes('联结幽默') && CRAZY_SCIENCE_NOTE.includes('认知重构'));
assert.ok(CRAZY_RESULT_SCIENCE.includes('1024') && CRAZY_RESULT_SCIENCE.includes('仅供娱乐与自我觉察'));
assert.ok(CRAZY_SHARE_URL.startsWith('https://wanqing.wang/office-lab/crazy-style/'));
assert.equal(CRAZY_BRAND_SHORT_URL, 'wanqing.wang/office-lab');
assert.ok(CRAZY_BRAND_LINE.includes('第 19 号') && CRAZY_BRAND_LINE.includes('职场发疯文学体质鉴定'));
assert.equal(CRAZY_CAPTION_HASHTAGS.split(' ').length, 4);

for (const [index, scene] of SCENES.entries()) {
  const no = String(index + 1).padStart(2, '0');
  assert.ok(scene.code.startsWith(`SCENE ${no} · `), `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 6, `场景标签应短促：${scene.tag}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 14, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 36, `场景铺垫长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 4 个选项`);
  const surfaces = scene.options.map((option) => option.surface);
  const vents = scene.options.map((option) => option.vent);
  assert.equal(new Set(surfaces).size, OPTION_COUNT, `第 ${index + 1} 幕表面回复不应重复`);
  assert.equal(new Set(vents).size, OPTION_COUNT, `第 ${index + 1} 幕内心弹幕不应重复`);
  for (const option of scene.options) {
    assert.ok(option.surface.length >= 4 && option.surface.length <= 15, `表面回复超过 15 字（${option.surface.length}）：${option.surface}`);
    assert.ok(option.vent.length >= 4 && option.vent.length <= 15, `内心弹幕超过 15 字（${option.vent.length}）：${option.vent}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `文学批注超过 18 字（${option.note.length}）：${option.note}`);
    assert.notEqual(option.note, option.surface, `批注不应照抄表面回复：${option.note}`);
    assert.notEqual(option.note, option.vent, `批注不应照抄内心弹幕：${option.note}`);
    assert.ok(SCHOOL_ORDER.includes(option.school), `主流派非法：${option.school}`);
    assert.ok(SCHOOL_ORDER.includes(option.second), `副流派非法：${option.second}`);
    assert.notEqual(option.second, option.school, `副流派不应与主流派相同：${option.school} @ ${scene.code}`);
    assert.ok(Number.isInteger(option.ventPower) && option.ventPower >= 1 && option.ventPower <= MAX_VENT_POWER, `发疯弹幕力度应在 1–4：${option.ventPower}`);
  }
  assert.ok(new Set(scene.options.map((option) => option.ventPower)).size >= 2, `第 ${index + 1} 幕 4 个选项的弹幕力度应有层次`);
}
// 全部 20 个选项合计：每个流派都作为主/副流派被覆盖，且弹幕力度 1–4 全局齐全
const powers = new Set(SCENES.flatMap((scene) => scene.options.map((option) => option.ventPower)));
assert.deepEqual([...powers].sort(), [1, 2, 3, 4], '全局弹幕力度应覆盖 1–4 档');
for (const id of SCHOOL_ORDER) {
  const asPrimary = SCENES.flatMap((scene) => scene.options).filter((option) => option.school === id).length;
  const asSecondary = SCENES.flatMap((scene) => scene.options).filter((option) => option.second === id).length;
  assert.ok(asPrimary >= 3, `流派 ${id} 作为主流派出现次数过少：${asPrimary}`);
  assert.ok(asSecondary >= 2, `流派 ${id} 作为副流派出现次数过少：${asSecondary}`);
}

for (const school of SCHOOLS) {
  assert.ok(school.schoolLabel.length >= 6 && school.schoolLabel.length <= 15, `流派副标长度不合规：${school.schoolLabel}`);
  assert.ok(school.en.length >= 10 && school.en.length <= 34 && school.en === school.en.toUpperCase(), `英文名应为全大写：${school.en}`);
  assert.ok(school.coping.length >= 8 && school.coping.length <= 20, `幽默应对机制说明不合规：${school.coping}`);
  assert.ok(school.signature.length >= 4 && school.signature.length <= 12, `口头禅长度不合规：${school.signature}`);
  assert.ok(school.verdict.length >= 35 && school.verdict.length <= 56, `文学批注（判词）长度不合规（${school.verdict.length}）：${school.verdict}`);
  assert.ok(school.quote.length >= 16 && school.quote.length <= 30, `礼貌发疯金句超过 30 字（${school.quote.length}）：${school.quote}`);
  assert.ok(school.quoteScene.length >= 8 && school.quoteScene.length <= 22, `金句场景长度不合规：${school.quoteScene}`);
  assert.equal(school.keywords.length, 3, '每个流派应有 3 个关键词');
  assert.ok(school.keywords.every((word) => word.length >= 2 && word.length <= 6), `关键词应短促：${school.keywords.join('/')}`);
  assert.equal(getSchool(school.id).title, school.title);
}
const copingSet = new Set(SCHOOLS.map((school) => school.coping));
assert.equal(copingSet.size, 5, '5 个流派的幽默应对机制应各不相同');
for (const key of ['自嘲幽默', '联结幽默', '认知重构']) {
  assert.ok(SCHOOLS.some((school) => school.coping.includes(key)), `应覆盖积极心理学幽默应对机制：${key}`);
}

/* ---------- 计分规则 ---------- */
assert.equal(START_SCORE, 0);
assert.equal(MAX_VENT_POWER, 4);
assert.equal(MAX_VENT_TOTAL, 20);
assert.equal(concentrationFor(0), 0);
assert.equal(concentrationFor(5), 25);
assert.equal(concentrationFor(10), 50);
assert.equal(concentrationFor(20), 100);
assert.equal(concentrationFor(40), 100, '浓度读数应封顶 100');
assert.equal(concentrationFor(-3), 0, '浓度读数应托底 0');
assert.equal(gradeForScore(95), '殿堂级发疯');
assert.equal(gradeForScore(85), '殿堂级发疯');
assert.equal(gradeForScore(84), '出版级发疯');
assert.equal(gradeForScore(75), '出版级发疯');
assert.equal(gradeForScore(74), '连载级发疯');
assert.equal(gradeForScore(60), '连载级发疯');
assert.equal(gradeForScore(59), '试笔级发疯');
assert.equal(gradeForScore(40), '试笔级发疯');

// 主 +2 / 副 +1：5 幕全选首项，逐项累加核算
const single = [0, 0, 0, 0, 0];
const pointsSingle = pointsForPicks(single);
const expectedPoints = { yinyang: 0, muyu: 0, absurd: 0, resign: 0, lyric: 0 };
for (const scene of SCENES) {
  const option = scene.options[0];
  expectedPoints[option.school] += 2;
  expectedPoints[option.second] += 1;
}
assert.deepEqual(pointsSingle, expectedPoints, '每个选项应为主流派 +2、副流派 +1');
assert.equal(Object.values(pointsSingle).reduce((sum, value) => sum + value, 0), 15, '5 幕合计应为 5 × 3 = 15 分');
assert.equal(sanitizePick(-1), 0);
assert.equal(sanitizePick(9), 0);
assert.equal(sanitizePick(3), 3);
assert.equal(sanitizePick(null), 0);
assert.equal(sanitizePick(Number.NaN), 0);

// 同票裁决：TIE_ORDER = lyric → muyu → resign → yinyang → absurd
assert.equal(scoreFromPoints({ yinyang: 5, muyu: 5, absurd: 5, resign: 5, lyric: 5 }).schoolId, 'lyric');
assert.equal(scoreFromPoints({ yinyang: 5, muyu: 5, absurd: 5, resign: 5, lyric: 0 }).schoolId, 'muyu');
assert.equal(scoreFromPoints({ yinyang: 5, muyu: 0, absurd: 5, resign: 5, lyric: 0 }).schoolId, 'resign');
assert.equal(scoreFromPoints({ yinyang: 5, muyu: 0, absurd: 5, resign: 0, lyric: 0 }).schoolId, 'yinyang');
assert.equal(scoreFromPoints({ yinyang: 0, muyu: 0, absurd: 5, resign: 0, lyric: 0 }).schoolId, 'absurd');
assert.equal(scoreFromPoints({ yinyang: 15, muyu: 0, absurd: 0, resign: 0, lyric: 0 }).share, 1, '满分 15 分时主流派占比应为 1');

/* ---------- 实时浓度条 / 回滚 ---------- */
const liveZero = liveForChoices([null, null, null, null, null], 0);
assert.equal(liveZero.score, START_SCORE);
assert.equal(liveZero.progress, 0);
assert.equal(liveZero.answered, 0);
assert.equal(liveZero.leaderId, null);

for (let limit = 1; limit <= SCENE_COUNT; limit += 1) {
  const probe = [2, 0, 3, 1, 2];
  const liveProbe = liveForChoices(probe, limit);
  const fullProbe = liveForChoices([...probe.slice(0, limit), ...Array(SCENE_COUNT - limit).fill(0)], limit);
  assert.equal(liveProbe.score, fullProbe.score, `前 ${limit} 幕实时浓度应只统计已选前缀`);
  assert.equal(liveProbe.answered, limit);
  assert.equal(liveProbe.progress, Math.round((limit / SCENE_COUNT) * 100));
}

const fullPicks = [3, 1, 2, 0, 3];
// 选到第 4 幕后返回上一题（回到第 3 幕）并改选：实时读数应与新前缀一致、不残留旧选项
const rolledBack = [3, 1, null, null, null];
const liveRolled = liveForChoices(rolledBack, 2);
const livePrefix = liveForChoices([3, 1, 0, 0, 0], 2);
assert.equal(liveRolled.score, livePrefix.score, '回滚到第 2 幕后实时浓度应与前缀一致');
assert.equal(liveRolled.leaderId, livePrefix.leaderId, '回滚后领跑流派应与前缀一致');
const rePick = [3, 1, 0, null, null];
assert.equal(liveForChoices(rePick, 3).score, liveForChoices([3, 1, 0, 0, 0], 3).score, '改选后实时浓度应基于新前缀');
// 后续未答幕位残留旧值不影响前缀
assert.equal(liveForChoices([2, 0, 3, 1, 2], 2).score, liveForChoices([2, 0, 0, 0, 0], 2).score);
assert.equal(liveForChoices([2, 0, null, 1, 2], 2).score, liveForChoices([2, 0, 0, 0, 0], 2).score);

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const total = TOTAL_PATHS;
const counts = Object.fromEntries(SCHOOL_ORDER.map((id) => [id, 0]));
const serials = new Set();
const scoreHist = {};
const examples = {};
let maxVent = 0;
let minVent = 99;

for (let code = 0; code < total; code += 1) {
  let rest = code;
  const picks = [0, 0, 0, 0, 0];
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreCrazyStyle(picks);
  assert.equal(score.serial, serialForPicks(picks));
  assert.match(score.serial, /^CS19-\d{4}$/);
  serials.add(score.serial);
  assert.equal(score.schoolId, getSchool(score.schoolId).id);
  assert.equal(score.score, concentrationFor(score.ventTotal), '浓度应等于弹幕疯度合计 / 20 × 100');
  assert.ok(score.score >= 0 && score.score <= 100);
  assert.ok(score.winningPoints >= 3 && score.winningPoints <= 15, `胜出流派得分越界：${score.winningPoints}`);
  assert.ok(score.share > 0 && score.share <= 1, `主流派占比越界：${score.share}`);
  assert.equal(score.share, score.winningPoints / 15);
  // 主流派分值是全场最高（与同票优先序一致）
  for (const id of SCHOOL_ORDER) {
    assert.ok(score.points[score.schoolId] >= score.points[id], '胜出流派得分应为最高');
  }
  // 同分时 TIE_ORDER 靠前者胜出
  for (const id of SCHOOL_ORDER) {
    if (id !== score.schoolId && score.points[id] === score.points[score.schoolId]) {
      assert.ok(
        TIE_ORDER.indexOf(score.schoolId) < TIE_ORDER.indexOf(id),
        `同票时应由 TIE_ORDER 靠前者胜出：${score.schoolId} vs ${id}`,
      );
    }
  }
  counts[score.schoolId] += 1;
  scoreHist[score.score] = (scoreHist[score.score] ?? 0) + 1;
  maxVent = Math.max(maxVent, score.ventTotal);
  minVent = Math.min(minVent, score.ventTotal);
  if (!examples[score.schoolId]) examples[score.schoolId] = { picks, serial: score.serial, score: score.score };
  // 完整 5 幕实时浓度应等于最终浓度
  assert.equal(liveForChoices(picks, SCENE_COUNT).score, score.score, '完整 5 幕实时浓度应等于最终浓度');
  assert.equal(liveForChoices(picks, SCENE_COUNT).progress, 100);
}

assert.equal(serials.size, total, '1024 条路径的流水号应全部唯一');
assert.equal(serials.has('CS19-0001'), true);
assert.equal(serials.has('CS19-1024'), true);
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), total, '5 大流派合计应等于 1024');
assert.equal(maxVent, 20, '弹幕疯度合计最高应为 20');
assert.equal(minVent, 8, '弹幕疯度合计最低应为 8（对应浓度 40）');
assert.deepEqual(
  Object.keys(scoreHist).map(Number).sort((a, b) => a - b),
  [40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
  '浓度档位应为 40–100 每 5 分一档（最高 100 可达）',
);
assert.deepEqual(
  scoreHist,
  { 40: 1, 45: 8, 50: 30, 55: 72, 60: 127, 65: 176, 70: 196, 75: 176, 80: 127, 85: 72, 90: 30, 95: 8, 100: 1 },
  '浓度档位分布应呈对称钟形（40–100）',
);
assert.deepEqual(counts, { yinyang: 185, muyu: 223, absurd: 188, resign: 204, lyric: 224 }, '5 大流派命中数应与定稿分布一致');

const rarity = rarityCounts();
let minShare = 1;
let maxShare = 0;
for (const id of SCHOOL_ORDER) {
  assert.equal(rarity[id], counts[id], `rarityCounts(${id}) 应与穷举一致`);
  const share = counts[id] / total;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  assert.ok(share >= 0.13, `流派 ${id} 占比 ${(share * 100).toFixed(1)}% 低于 13%`);
  assert.equal(rarityPercent(id), Math.round(share * 1000) / 10);
  assert.equal(formatRarity(id), `约 ${rarityPercent(id).toFixed(1)}% 同类`);
  assert.ok(rarityPercent(id) >= 13, `稀有度占比应 ≥ 13%：${id}`);
}

/* ---------- 双人发疯合拍：15 组（含同型） ---------- */
assert.equal(DUO_MATCHES.length, 15, '应有 15 组双人发疯合拍（含 5 组同型）');
const pairKeys = new Set();
let selfPairs = 0;
for (const match of DUO_MATCHES) {
  assert.equal(match.pair.length, 2, '双人合拍应以 [a, b] 标注');
  const [a, b] = match.pair;
  assert.ok(SCHOOL_ORDER.includes(a) && SCHOOL_ORDER.includes(b), '双人合拍应为合法流派');
  const key = [a, b].sort().join('|');
  assert.ok(!pairKeys.has(key), `双人合拍重复：${key}`);
  pairKeys.add(key);
  if (a === b) selfPairs += 1;
  assert.ok(match.score >= 50 && match.score <= 96, `默契度应在 50–96：${match.score}`);
  assert.ok(match.comment.length >= 12 && match.comment.length <= 24, `双人批注长度不合规（${match.comment.length}）：${match.comment}`);
  assert.ok(match.tip.length >= 10 && match.tip.length <= 22, `双人提示长度不合规（${match.tip.length}）：${match.tip}`);
  assert.equal(getDuoMatch(b, a).score, match.score, '双人合拍应顺序无关（对称）');
  assert.equal(getDuoMatch(a, b).label, matchLabelFor(match.score));
}
assert.equal(selfPairs, 5, '应有 5 组同型合拍（同流派默契度应高于任意跨流派）');
assert.equal(pairKeys.size, 15, '15 组两两组合应无重复');
const bestDuo = Math.max(...DUO_MATCHES.map((match) => match.score));
const worstDuo = Math.min(...DUO_MATCHES.map((match) => match.score));
assert.ok(bestDuo >= 90, `同频最高默契应 ≥ 90：${bestDuo}`);
assert.ok(worstDuo <= 60, `最差组合应 ≤ 60：${worstDuo}`);
assert.equal(matchLabelFor(88), '天生同频');
assert.equal(matchLabelFor(80), '天生同频');
assert.equal(matchLabelFor(79), '顺手搭子');
assert.equal(matchLabelFor(70), '顺手搭子');
assert.equal(matchLabelFor(69), '需要磨合');
assert.equal(matchLabelFor(60), '需要磨合');
assert.equal(matchLabelFor(59), '互相拖慢');

const expectedBuddyRival = {
  yinyang: { buddy: ['absurd', 80], rival: ['lyric', 56] },
  muyu: { buddy: ['lyric', 82], rival: ['resign', 66] },
  absurd: { buddy: ['yinyang', 80], rival: ['resign', 68] },
  resign: { buddy: ['lyric', 72], rival: ['yinyang', 64] },
  lyric: { buddy: ['muyu', 82], rival: ['yinyang', 56] },
};
for (const id of SCHOOL_ORDER) {
  const buddy = buddyFor(id);
  const rival = rivalFor(id);
  assert.notEqual(buddy.school.id, id, '天选发疯搭子不应是自己');
  assert.notEqual(rival.school.id, id, '职场静音天敌不应是自己');
  assert.ok(buddy.score > rival.score, `天选发疯搭子默契应高于静音天敌：${id}`);
  assert.equal(buddy.school.id, expectedBuddyRival[id].buddy[0], `${id} 的天选搭子不对`);
  assert.equal(buddy.score, expectedBuddyRival[id].buddy[1], `${id} 的搭子默契不对`);
  assert.equal(rival.school.id, expectedBuddyRival[id].rival[0], `${id} 的静音天敌不对`);
  assert.equal(rival.score, expectedBuddyRival[id].rival[1], `${id} 的天敌默契不对`);
  assert.equal(buddy.label, matchLabelFor(buddy.score));
  assert.equal(rival.label, matchLabelFor(rival.score));
}

/* ---------- ?from= 邀请链接与配文 ---------- */
assert.equal(parseFromSchool('resign'), 'resign');
assert.equal(parseFromSchool(' ABSURD '), 'absurd');
assert.equal(parseFromSchool('unknown'), null);
assert.equal(parseFromSchool(null), null);
assert.equal(parseFromSchool(''), null);
assert.equal(buildInviteUrl('https://wanqing.wang', '/office-lab/', 'resign'), 'https://wanqing.wang/office-lab/crazy-style/?from=resign');
assert.equal(buildInviteUrl('https://wanqing.wang/', '/office-lab', 'yinyang'), 'https://wanqing.wang/office-lab/crazy-style/?from=yinyang');
assert.equal(buildInviteUrl('http://localhost:4321', '', 'muyu'), 'http://localhost:4321/crazy-style/?from=muyu');

const sampleScore = scoreCrazyStyle(fullPicks);
const sampleSchool = getSchool(sampleScore.schoolId);
const sampleBuddy = buddyFor(sampleScore.schoolId);
const sampleRival = rivalFor(sampleScore.schoolId);
const caption = buildCrazyStyleCaption({ score: sampleScore });
for (const must of [
  sampleSchool.title,
  `发疯文学浓度 ${sampleScore.score}/100`,
  sampleSchool.schoolLabel,
  `金句：${sampleSchool.quote}`,
  `文学批注：${sampleSchool.verdict}`,
  `天选发疯搭子：${sampleBuddy.school.title}`,
  `职场静音天敌：${sampleRival.school.title}`,
  CRAZY_SHARE_URL,
  CRAZY_CAPTION_HASHTAGS,
]) {
  assert.ok(caption.includes(must), `配文缺少内容：${must}`);
}
const duoCaption = buildCrazyStyleCaption({
  score: sampleScore,
  duo: { other: getSchool('muyu'), score: 82, label: '天生同频', comment: '神评', tip: '提示' },
});
assert.ok(duoCaption.includes('双人发疯合拍') && duoCaption.includes('赛博木鱼禅宗派') && duoCaption.includes('天生同频 82%'));

/* ---------- 配色 / 原创书签刊物印章 / 扫码区几何 ---------- */
assert.equal(CRAZY_PALETTE.accent, '#BE123C', '第 19 号主题色应为刊物绯红 #BE123C');
assert.equal(CRAZY_PALETTE.accentInk, '#9F1239');
assert.equal(CRAZY_PALETTE.accentSoft, '#FCE8EB');
assert.equal(CRAZY_PALETTE.ink, '#18181B');
assert.equal(CRAZY_PALETTE.paper, '#FAF7F2');
assert.equal(CRAZY_PALETTE.canvasBg, '#EAE2D5');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'crazy-style').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#BE123C'), '刊物绯红不应与其他测试主题色重复');
assert.equal(SCAN_BLOCK.grid, 9);
assert.equal(SCAN_BLOCK.size, 96);
assert.equal(EMBLEM_GEOMETRY.size, 120);
assert.equal(EMBLEM_GEOMETRY.ribbonLines.length, 2);
assert.equal(EMBLEM_GEOMETRY.sparks.length, 2);
assert.equal(EMBLEM_GEOMETRY.dots.length, 3);
const emblemDecorative = crazyEmblemSvg({ className: 'cs-emblem-svg' });
assert.ok(emblemDecorative.startsWith('<svg ') && emblemDecorative.includes('viewBox="0 0 120 120"'), '应生成原创书签刊物印章 SVG');
assert.ok(emblemDecorative.includes('aria-hidden="true"') && emblemDecorative.includes('class="cs-emblem-svg"'));
assert.ok((emblemDecorative.match(/<circle /g) || []).length === 2 + EMBLEM_GEOMETRY.dots.length, '双环 + 3 圆点 = 5 个圆');
assert.ok(emblemDecorative.includes('<path d="M51 27'), '印章应包含书签丝带路径');
const emblemLabeled = crazyEmblemSvg({ label: '书签刊物印章' });
assert.ok(emblemLabeled.includes('role="img"') && emblemLabeled.includes('aria-label="书签刊物印章"'));

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('crazy-style');
assert.ok(site, '目录应登记 crazy-style');
assert.equal(site.title, '职场发疯文学体质鉴定');
assert.equal(site.category, '社交搭子', '第 19 号应归入社交搭子');
assert.equal(site.accent, '#BE123C');
assert.equal(site.accentInk, '#9F1239');
assert.equal(site.accentSoft, '#FCE8EB');
assert.equal(site.specimen, 'quote', '第 19 号标本类型应为 quote');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 19 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 19 号 cta 不应过长');
assert.equal(site.zoneLabel, '隔壁 · 发疯文学编辑部');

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
  getRecommendations('crazy-style', 3).map((entry) => entry.slug),
  ['decision-lens', 'boss-decoder', 'company-fit'],
  'crazy-style 应顺时针推荐到 decision-lens 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('crazy-style', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/crazy-style.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/crazy-style.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/crazy-style.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/crazy-style.ts', import.meta.url), 'utf8');

for (const id of [
  'view-cover',
  'view-quiz',
  'view-result',
  'cs-start',
  'cs-quit',
  'cs-restart',
  'cs-cover-invite',
  'cs-live-panel',
  'cs-live-bar',
  'cs-val-pct',
  'cs-val-score',
  'cs-val-log',
  'cs-live-voice',
  'cs-current',
  'cs-stage',
  'cs-scene-code',
  'cs-scene-tag',
  'cs-scene-title',
  'cs-prompt',
  'cs-options',
  'cs-hint',
  'cs-fb-note',
  'cs-fb-text',
  'cs-back',
  'result-title',
  'cs-card',
  'cs-serial',
  'cs-date',
  'cs-score',
  'cs-badge',
  'cs-school-title',
  'cs-school-label',
  'cs-model',
  'cs-rarity',
  'cs-rarity-ticks',
  'cs-verdict',
  'cs-quote',
  'cs-quote-attr',
  'cs-quote-scene',
  'cs-copy-quote',
  'cs-copy-quote-label',
  'cs-buddy-name',
  'cs-buddy-score',
  'cs-rival-name',
  'cs-rival-score',
  'cs-duo',
  'cs-duo-line',
  'cs-duo-level',
  'cs-duo-score',
  'cs-duo-comment',
  'cs-duo-tip',
  'cs-legal',
  'cs-action-bar',
  'cs-download',
  'cs-download-label',
  'cs-invite',
  'cs-invite-label',
  'cs-copy',
  'cs-copy-label',
  'cs-toast',
  'cs-caption',
  'cs-poster-modal',
  'cs-poster-img',
  'cs-poster-meta',
  'cs-poster-download',
  'cs-tab-moments',
  'cs-tab-xhs',
]) {
  assert.ok(pageSource.includes(`id="${id}"`), `页面缺少 id="${id}"`);
}
for (const dyn of ['cs-opt-', 'cs-opt-surface-', 'cs-opt-vent-']) {
  assert.ok(pageSource.includes(`id={\`${dyn}`), `页面缺少动态 id 前缀：${dyn}`);
}
assert.ok(pageSource.includes('data-platform="moments"') && pageSource.includes('data-platform="xhs"'), '双平台切换 tab 应带 data-platform');
for (const anchor of [
  '独立文学刊物',
  'ISSUE 19',
  '发疯语录书签卡',
  '发疯文学浓度',
  '文学批注',
  '礼貌发疯金句',
  '发疯搭子',
  '静音天敌',
  '双人发疯合拍报告',
  '测完顺手测隔壁',
  '朋友圈带码',
  '小红书纯净',
  'withBase',
]) {
  assert.ok(pageSource.includes(anchor), `页面缺少关键内容：${anchor}`);
}
assert.ok(pageSource.includes('{DISCLAIMER}') && pageSource.includes('{LEGAL_DISCLAIMER}'), '页面 DOM 应完整呈现免责声明');
assert.ok(pageSource.includes('{CRAZY_SCIENCE_NOTE}') && pageSource.includes('{CRAZY_RESULT_SCIENCE}'), '页面应展示科学依据与非专业声明');
assert.ok(pageSource.includes('crazyEmblemSvg'), '页面应内联原创书签刊物印章 SVG');
assert.ok(pageSource.includes('crazy-style.css') && pageSource.includes("import '../scripts/crazy-style'"), '页面应加载专属样式与脚本');
// 手机首屏：操作条（保存书签卡 / 合拍链接）在 DOM 中排在书签卡之前
assert.ok(
  pageSource.indexOf('id="cs-action-bar"') < pageSource.indexOf('id="cs-card"'),
  '操作条应排在结果书签卡之前，保证手机首屏可见存图入口',
);

for (const wiring of [
  'liveForChoices',
  'scoreCrazyStyle',
  'gradeForScore',
  'buddyFor',
  'rivalFor',
  'renderLive',
  'renderQuestion',
  'selectChoice',
  'skipAdvance',
  'goBack',
  'createCrazyStyleExport',
  'buildCrazyCaption',
  'payloadFromScore',
  'parseFromSchool',
  'formatCrazyDate',
  'triggerDownload',
  'copyText',
  'openPoster',
  'applyPoster',
  'closePoster',
  'copyQuoteBtn',
]) {
  assert.ok(scriptSource.includes(wiring), `客户端脚本缺少接线：${wiring}`);
}
assert.ok(scriptSource.includes("'1', '2', '3', '4'") && scriptSource.includes("'a', 'b', 'c', 'd'"), '应支持 1–4 与 A–D 键盘选择');
assert.ok(scriptSource.includes("event.key === 'Backspace' || event.key === 'ArrowLeft'"), '应支持键盘返回上一题');
assert.ok(scriptSource.includes("event.key === 'Escape'"), '应支持 Escape 退出 / 关闭弹窗');
assert.ok(scriptSource.includes("from '../lib/clipboard'"), '复制应走剪贴板公共库');
assert.ok(scriptSource.includes('/crazy-style/?from='), '合拍链接应带 ?from= 且兼容 BASE_PATH');
assert.ok(scriptSource.includes('dataset.platform'), '双平台切换应回写当前平台');
assert.ok(libSource.includes('buildCrazyStyleCaption') && libSource.includes('buildCrazyCaption'), '导出模块应提供配文与一键复制配文');

assert.ok(
  styleSource.includes('--cs-accent: #be123c') &&
    styleSource.includes('--cs-paper: #faf7f2') &&
    styleSource.includes('--cs-ink: #18181b'),
  '样式应使用刊物绯红 #BE123C / 暖象牙白 #FAF7F2 / 墨黑 #18181B',
);
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');
assert.ok(styleSource.includes("grid-template-areas:\n      'card bar'\n      'card rest'"), '桌面端结果页应为书签卡 + 操作栏/配文双栏');
assert.ok(styleSource.includes("'bar'\n    'card'\n    'rest'"), '手机端结果页应把操作条排在书签卡之前');
assert.ok(/min-height:\s*(48|50|52|54|56|60|64)px/.test(styleSource), '触控热区高度应 ≥ 48px');

// 导出 / 双平台模块静态核对（浏览器专用模块，不在 Node 里执行 Canvas）
assert.ok(libSource.includes('const MAX_BYTES = 350 * 1024'), '导出体积上限应为 350KB');
assert.ok(libSource.includes('朋友圈带码') && libSource.includes('小红书纯净'), '应提供朋友圈带码 / 小红书纯净双平台');
assert.ok(libSource.includes("toDataURL('image/png')"), '应导出高清 PNG');
assert.ok(libSource.includes("toDataURL('image/jpeg'") && libSource.includes('JPEG_FALLBACKS'), 'PNG 超限时应有高清 JPEG 回退，保证 ≤ 350KB');
assert.ok(libSource.includes('drawBrandScanBlock(') && libSource.includes('品牌扫码区'), '朋友圈版应纯前端绘制品牌扫码区（无外链）');
assert.ok(libSource.includes('CRAZY_BRAND_SHORT_URL') && libSource.includes('小红书纯净版'), '小红书版应展示极简短址');
assert.ok(!/qrcode|qr-code|api\.qrserver|chart\.googleapis/i.test(libSource), '扫码区不得依赖第三方二维码库或外链');
assert.ok(libSource.includes('工位研究所-发疯文学书签卡-'), '导出文件名应带「发疯文学书签卡」');
assert.ok(libSource.includes('splitLegal') && libSource.includes('LEGAL_DISCLAIMER'), 'Canvas 应绘制完整免责声明');
assert.ok(libSource.includes('const W = 900'), 'Canvas 逻辑宽应为 900');
assert.ok(libSource.includes('duo') && libSource.includes('双人发疯合拍'), 'Canvas 应支持双人合拍信息区块');

const specimenSource = readFileSync(new URL('../src/components/SpecimenArt.astro', import.meta.url), 'utf8');
const specimenCss = readFileSync(new URL('../src/styles/specimen-art.css', import.meta.url), 'utf8');
assert.ok(specimenSource.includes("kind === 'quote'") && specimenSource.includes('crazyEmblemSvg'), '首页应接入发疯语录书签卡标本');
assert.ok(specimenCss.includes('.sa-quote'), '标本样式应包含 .sa-quote');

console.log('路径分布（共 1024 条）：');
for (const id of SCHOOL_ORDER) {
  const school = getSchool(id);
  const share = ((counts[id] / total) * 100).toFixed(1);
  console.log(`  ${school.model} ${school.title}  ${String(counts[id]).padStart(4)} 条 (${share}%)  示例：${examples[id].picks.join('')} · ${examples[id].serial} · 浓度 ${examples[id].score}`);
}
console.log(
  `浓度档位分布：${Object.keys(scoreHist)
    .map(Number)
    .sort((a, b) => a - b)
    .map((key) => `${key}:${scoreHist[key]}`)
    .join('，')}；弹幕疯度合计 ${minVent}–${maxVent}`,
);
console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：1024 条路径、5 大文学流派全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），浓度条回滚、双层发疯选项、文学批注、书签刊物印章、双人发疯合拍 15 组与免责声明合规。`,
);