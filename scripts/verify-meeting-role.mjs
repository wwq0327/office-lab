/**
 * 穷举《会议室存活角色图鉴》4⁵ = 1024 条拉齐会作答路径，
 * 验证 5 种会议存活角色全部可达、分布健康（每档 ≥ 13%）、会议计时器 / 存活率 / 回滚 / 流水号 / 双人合拍规则合规；
 * 校验原创会议桌席位标 SVG、席位卡视觉载体、双平台导出与 DOM / CSS 关键接线；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-meeting-role.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DISCLAIMER,
  DUO_MATCHES,
  EMPTY_POINTS,
  MAX_SURVIVAL_POINTS,
  MEETING_BRAND_LINE,
  MEETING_BRAND_SHORT_URL,
  MEETING_CAPTION_HASHTAGS,
  MEETING_RESULT_SCIENCE,
  MEETING_SCIENCE_NOTE,
  MEETING_SHARE_URL,
  OPTION_COUNT,
  ROLES,
  ROLE_ORDER,
  SCENES,
  SCENE_COUNT,
  START_SURVIVAL,
  SURVIVAL_CLOCKS,
  TIE_ORDER,
  TOTAL_PATHS,
  buddyFor,
  buildInviteUrl,
  buildMeetingRoleCaption,
  formatRarity,
  getDuoMatch,
  getRole,
  liveForChoices,
  matchLabelFor,
  parseFromRole,
  pointsForPicks,
  rarityCounts,
  rarityPercent,
  rivalFor,
  roleFromPoints,
  sanitizePick,
  scoreMeetingRole,
  serialForPicks,
  survivalLabelFor,
  survivalRateFor,
} from '../src/lib/meeting-role-core.ts';
import { MEETING_PALETTE, SCAN_BLOCK, SEAT_GEOMETRY, seatEmblemSvg } from '../src/lib/meeting-role-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENE_COUNT, 5, '应有 5 幕冗长拉齐会');
assert.equal(OPTION_COUNT, 4, '每幕应有 4 个会议反应');
assert.equal(OPTION_COUNT ** SCENE_COUNT, 1024, '路径总数应为 4⁵ = 1024');
assert.equal(TOTAL_PATHS, 1024);
assert.equal(ROLES.length, 5, '应有 5 种会议存活角色');
assert.deepEqual(ROLE_ORDER, ['nod', 'ice', 'note', 'space', 'closer']);
assert.deepEqual(TIE_ORDER, ['closer', 'space', 'note', 'ice', 'nod'], '同票优先级应为 closer → … → nod');
assert.deepEqual(SURVIVAL_CLOCKS, ['00:15:00', '00:45:00', '01:20:00', '01:55:00', '02:30:00'], '顶部计时器应走 5 个会议时间刻度');
assert.equal(new Set(SCENES.map((scene) => scene.key)).size, 5, '5 幕 key 不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.clock)).size, 5, '5 幕时间刻度不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 5, '5 幕标题不应重复');
assert.equal(new Set(ROLES.map((role) => role.title)).size, 5, '5 种会议角色不应重名');
assert.equal(new Set(ROLES.map((role) => role.model)).size, 5, '角色型号不应重复');
assert.deepEqual(
  ROLES.map((role) => role.title),
  ['疯狂点头永动机', '一语破冰定调王', '隐形纪要速记师', '灵魂出窍云游侠', '温柔收口散会侠'],
);
assert.deepEqual(ROLES.map((role) => role.model), ['MR-21-01', 'MR-21-02', 'MR-21-03', 'MR-21-04', 'MR-21-05']);
assert.deepEqual(ROLES.map((role) => role.id), ROLE_ORDER);
assert.equal(DISCLAIMER, '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考');
assert.ok(MEETING_SCIENCE_NOTE.includes('贝尔宾') && MEETING_SCIENCE_NOTE.includes('Belbin'), '科学依据应提及贝尔宾团队角色理论');
assert.ok(MEETING_SCIENCE_NOTE.includes('Team Roles') && MEETING_SCIENCE_NOTE.includes('轻量职场版'));
assert.ok(MEETING_SCIENCE_NOTE.includes(DISCLAIMER), '封面科学依据应包含完整免责声明');
assert.ok(
  MEETING_RESULT_SCIENCE.includes('贝尔宾') &&
    MEETING_RESULT_SCIENCE.includes('1024') &&
    MEETING_RESULT_SCIENCE.includes('仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考'),
  '结果页科学脚注应覆盖科学依据、路径数与免责声明',
);
assert.ok(MEETING_SHARE_URL.startsWith('https://wanqing.wang/office-lab/meeting-role/'));
assert.equal(MEETING_BRAND_SHORT_URL, 'wanqing.wang/office-lab');
assert.ok(MEETING_BRAND_LINE.includes('第 21 号') && MEETING_BRAND_LINE.includes('会议纪要席位卡'));
assert.equal(MEETING_CAPTION_HASHTAGS.split(' ').length, 4);

for (const [index, scene] of SCENES.entries()) {
  const no = String(index + 1).padStart(2, '0');
  assert.equal(scene.clock, SURVIVAL_CLOCKS[index], `第 ${index + 1} 幕时间刻度应为 ${SURVIVAL_CLOCKS[index]}`);
  assert.equal(scene.code, `MEET ${no} · ${scene.clock}`, `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 10, `场景标签应短促：${scene.tag}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 16, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 36, `场景铺垫长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 4 个会议反应`);
  assert.equal(new Set(scene.options.map((option) => option.text)).size, OPTION_COUNT, `第 ${index + 1} 幕选项不应重复`);
  assert.equal(new Set(scene.options.map((option) => option.note)).size, OPTION_COUNT, `第 ${index + 1} 幕短评不应重复`);
  assert.equal(new Set(scene.options.map((option) => option.role)).size, OPTION_COUNT, `第 ${index + 1} 幕 4 个选项应对应 4 个不同主角色`);
  assert.ok(new Set(scene.options.map((option) => option.survival)).size >= 2, `第 ${index + 1} 幕 4 个选项的存活值应有层次`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 4 && option.text.length <= 15, `选项文案超过 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `选完短评超过 18 字（${option.note.length}）：${option.note}`);
    assert.ok(!option.note.includes('\n'), '短评不应换行');
    assert.ok(ROLE_ORDER.includes(option.role), `主角色非法：${option.role}`);
    assert.ok(ROLE_ORDER.includes(option.second), `副角色非法：${option.second}`);
    assert.notEqual(option.second, option.role, `副角色不应与主角色相同：${option.role} @ ${scene.code}`);
    assert.ok(Number.isInteger(option.survival) && option.survival >= 1 && option.survival <= 4, `存活值应在 1–4：${option.survival}`);
  }
}
assert.equal(new Set(SCENES.flatMap((scene) => scene.options.map((option) => option.text))).size, 20, '20 个会议反应应全局互不重复');
assert.equal(new Set(SCENES.flatMap((scene) => scene.options.map((option) => option.note))).size, 20, '20 个短评应全局互不重复');
const allOptions = SCENES.flatMap((scene) => scene.options);
assert.deepEqual([...new Set(allOptions.map((option) => option.survival))].sort(), [1, 2, 3, 4], '全局存活值应覆盖 1–4 档');
for (const id of ROLE_ORDER) {
  assert.equal(allOptions.filter((option) => option.role === id).length, 4, `角色 ${id} 应作为主角色出现 4 次`);
  assert.ok(allOptions.filter((option) => option.second === id).length >= 2, `角色 ${id} 应作为副角色出现至少 2 次`);
}

for (const role of ROLES) {
  assert.ok(role.title.length >= 4 && role.title.length <= 9, `角色称号长度不合规：${role.title}`);
  assert.ok(role.en.length >= 10 && role.en.length <= 34 && role.en === role.en.toUpperCase(), `英文名应为全大写：${role.en}`);
  assert.ok(role.belbin.length >= 10 && role.belbin.length <= 30 && /轻量版|离线版/.test(role.belbin), `贝尔宾轻量对应不合规：${role.belbin}`);
  assert.ok(role.signature.length >= 8 && role.signature.length <= 18, `口头禅长度不合规：${role.signature}`);
  assert.ok(role.verdict.length >= 32 && role.verdict.length <= 56, `席位判词长度不合规（${role.verdict.length}）：${role.verdict}`);
  assert.ok(role.tip.length >= 22 && role.tip.length <= 48, `防困小锦囊长度不合规（${role.tip.length}）：${role.tip}`);
  assert.ok(role.seatCode.startsWith('SEAT '), `席位编号格式不合规：${role.seatCode}`);
  assert.equal(getRole(role.id).title, role.title);
  assert.ok(/防困|醒|散会|归队|提醒|脚趾|踩实|换只手|喝水|结束时间|收个口/.test(role.tip), `防困小锦囊应可执行：${role.tip}`);
}
assert.equal(new Set(ROLES.map((role) => role.tip)).size, 5, '5 种防困小锦囊应各不相同');

/* ---------- 计分规则 ---------- */
assert.deepEqual(EMPTY_POINTS, { nod: 0, ice: 0, note: 0, space: 0, closer: 0 });
const pointsSingle = pointsForPicks([0, 0, 0, 0, 0]);
const expectedPoints = { nod: 0, ice: 0, note: 0, space: 0, closer: 0 };
for (const scene of SCENES) {
  const option = scene.options[0];
  expectedPoints[option.role] += 2;
  expectedPoints[option.second] += 1;
}
assert.deepEqual(pointsSingle, expectedPoints, '每个选项应为主角色 +2、副角色 +1');
assert.equal(Object.values(pointsSingle).reduce((sum, value) => sum + value, 0), 15, '5 幕合计应为 5 × 3 = 15 分');
assert.equal(sanitizePick(-1), 0);
assert.equal(sanitizePick(9), 0);
assert.equal(sanitizePick(3), 3);
assert.equal(sanitizePick(null), 0);
assert.equal(sanitizePick(Number.NaN), 0);

// 同票裁决：TIE_ORDER = closer → space → note → ice → nod
assert.equal(roleFromPoints({ nod: 5, ice: 5, note: 5, space: 5, closer: 5 }).roleId, 'closer');
assert.equal(roleFromPoints({ nod: 5, ice: 5, note: 5, space: 5, closer: 0 }).roleId, 'space');
assert.equal(roleFromPoints({ nod: 5, ice: 5, note: 5, space: 0, closer: 0 }).roleId, 'note');
assert.equal(roleFromPoints({ nod: 5, ice: 5, note: 0, space: 0, closer: 0 }).roleId, 'ice');
assert.equal(roleFromPoints({ nod: 5, ice: 0, note: 0, space: 0, closer: 0 }).roleId, 'nod');
assert.equal(roleFromPoints({ nod: 0, ice: 15, note: 0, space: 0, closer: 0 }).winningPoints, 15);

/* ---------- 会议存活率 ---------- */
assert.equal(START_SURVIVAL, 40);
assert.equal(MAX_SURVIVAL_POINTS, 20);
assert.equal(survivalRateFor(0), 40, '未作答时存活率应为 40% 起步');
assert.equal(survivalRateFor(5), 55);
assert.equal(survivalRateFor(10), 70);
assert.equal(survivalRateFor(15), 85);
assert.equal(survivalRateFor(20), 100, '全部选高存活反应应可达 100%');
assert.equal(survivalRateFor(40), 100, '存活率应封顶 100%');
assert.equal(survivalRateFor(-3), 40, '存活率应托底 40%');
assert.equal(survivalLabelFor(100), '满血散会');
assert.equal(survivalLabelFor(90), '满血散会');
assert.equal(survivalLabelFor(89), '体面存活');
assert.equal(survivalLabelFor(80), '体面存活');
assert.equal(survivalLabelFor(79), '靠外卖续命');
assert.equal(survivalLabelFor(70), '靠外卖续命');
assert.equal(survivalLabelFor(69), '灵魂半离线');
assert.equal(survivalLabelFor(58), '灵魂半离线');
assert.equal(survivalLabelFor(57), '已提前下班');
assert.equal(survivalLabelFor(40), '已提前下班');

/* ---------- 顶部会议计时器 / 存活率回滚 ---------- */
const liveZero = liveForChoices([null, null, null, null, null], 0);
assert.equal(liveZero.answered, 0);
assert.equal(liveZero.progress, 0);
assert.equal(liveZero.survivalRate, START_SURVIVAL);
assert.equal(liveZero.clock, '00:15:00');
assert.equal(liveZero.leaderId, null);

for (let limit = 1; limit <= SCENE_COUNT; limit += 1) {
  const probe = [0, 3, 1, 2, 0];
  const liveProbe = liveForChoices(probe, limit);
  const filled = liveForChoices([...probe.slice(0, limit), ...Array(SCENE_COUNT - limit).fill(0)], limit);
  assert.equal(liveProbe.survivalPoints, filled.survivalPoints, `前 ${limit} 幕实时存活值应只统计已选前缀`);
  assert.equal(liveProbe.survivalRate, filled.survivalRate, '实时存活率应只统计已选前缀');
  assert.equal(liveProbe.answered, limit);
  assert.equal(liveProbe.progress, Math.round((limit / SCENE_COUNT) * 100));
  assert.equal(liveProbe.clock, SURVIVAL_CLOCKS[Math.min(SCENE_COUNT - 1, limit)], `第 ${limit} 幕进度对应时间刻度不对`);
}

// 返回上一题：计时器与存活率都要准确回滚
const rolled = [0, 3, null, null, null];
const liveRolled = liveForChoices(rolled, 2);
const livePrefix = liveForChoices([0, 3, 0, 0, 0], 2);
assert.equal(liveRolled.survivalRate, livePrefix.survivalRate, '回滚到第 2 幕后存活率应与前缀一致');
assert.equal(liveRolled.clock, '01:20:00', '回滚到第 2 幕后计时器应回到 01:20:00 对应进度');
assert.equal(liveForChoices([0, 3, null, null, null], 1).clock, '00:45:00', '回到第 1 幕后计时器应回滚');
assert.equal(liveForChoices([0, 3, null, null, null], 1).survivalRate, survivalRateFor(SCENES[0].options[0].survival));
assert.equal(liveForChoices([0, 3, 1, 2, 0], 2).survivalRate, liveForChoices([0, 3, 0, 0, 0], 2).survivalRate);

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const total = TOTAL_PATHS;
const counts = Object.fromEntries(ROLE_ORDER.map((id) => [id, 0]));
const serials = new Set();
const examples = {};
let minSurvival = 100;
let maxSurvival = 0;

for (let code = 0; code < total; code += 1) {
  let rest = code;
  const picks = [0, 0, 0, 0, 0];
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreMeetingRole(picks);
  assert.equal(score.serial, serialForPicks(picks));
  assert.match(score.serial, /^MR21-\d{4}$/);
  serials.add(score.serial);
  assert.equal(score.roleId, getRole(score.roleId).id);
  assert.ok(score.winningPoints >= 3 && score.winningPoints <= 15, `胜出角色得分越界：${score.winningPoints}`);
  for (const id of ROLE_ORDER) {
    assert.ok(score.points[score.roleId] >= score.points[id], '胜出角色得分应为最高');
  }
  for (const id of ROLE_ORDER) {
    if (id !== score.roleId && score.points[id] === score.points[score.roleId]) {
      assert.ok(
        TIE_ORDER.indexOf(score.roleId) < TIE_ORDER.indexOf(id),
        `同票时应由 TIE_ORDER 靠前者胜出：${score.roleId} vs ${id}`,
      );
    }
  }
  const expectedSurvival = picks.reduce(
    (sum, pick, scene) => sum + SCENES[scene].options[pick].survival,
    0,
  );
  assert.equal(score.survivalPoints, expectedSurvival, '存活值应等于所选反应存活值合计');
  assert.equal(score.survivalRate, survivalRateFor(expectedSurvival));
  assert.equal(score.survivalLabel, survivalLabelFor(score.survivalRate));
  counts[score.roleId] += 1;
  minSurvival = Math.min(minSurvival, score.survivalRate);
  maxSurvival = Math.max(maxSurvival, score.survivalRate);
  if (!examples[score.roleId]) examples[score.roleId] = { picks, serial: score.serial, rate: score.survivalRate };
  const liveFull = liveForChoices(picks, SCENE_COUNT);
  assert.equal(liveFull.survivalRate, score.survivalRate, '完整 5 幕实时存活率应等于最终存活率');
  assert.equal(liveFull.leaderId, score.roleId, '完整 5 幕实时领先角色应等于最终角色');
  assert.equal(liveFull.progress, 100);
  assert.equal(liveForChoices(picks, SCENE_COUNT).clock, '02:30:00');
}

assert.equal(serials.size, total, '1024 条路径的流水号应全部唯一');
assert.equal(serials.has('MR21-0001'), true);
assert.equal(serials.has('MR21-1024'), true);
assert.equal(serialForPicks([0, 0, 0, 0, 0]), 'MR21-0001');
assert.equal(serialForPicks([3, 3, 3, 3, 3]), 'MR21-1024');
assert.equal(minSurvival, 61, '最低会议存活率应为 61%（存活值 7）');
assert.equal(maxSurvival, 100, '最高会议存活率应可达 100%');
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), total, '5 种角色合计应等于 1024');
assert.deepEqual(counts, { nod: 202, ice: 206, note: 213, space: 205, closer: 198 }, '5 种角色命中数应与定稿分布一致');

const rarity = rarityCounts();
let minShare = 1;
let maxShare = 0;
for (const id of ROLE_ORDER) {
  assert.equal(rarity[id], counts[id], `rarityCounts(${id}) 应与穷举一致`);
  const share = counts[id] / total;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  assert.ok(share >= 0.13, `角色 ${id} 占比 ${(share * 100).toFixed(1)}% 低于 13%`);
  assert.ok(share <= 0.25, `角色 ${id} 占比 ${(share * 100).toFixed(1)}% 高于 25%，分布不够均衡`);
  assert.equal(rarityPercent(id), Math.round(share * 1000) / 10);
  assert.equal(formatRarity(id), `约 ${rarityPercent(id).toFixed(1)}% 同类`);
}

/* ---------- 双人同场开会合拍：15 组（含同型） ---------- */
assert.equal(DUO_MATCHES.length, 15, '应有 15 组双人同场开会合拍（含 5 组同型）');
const pairKeys = new Set();
let selfPairs = 0;
for (const match of DUO_MATCHES) {
  assert.ok(ROLE_ORDER.includes(match.a) && ROLE_ORDER.includes(match.b), '双人合拍应为合法角色');
  const key = [match.a, match.b].sort().join('|');
  assert.ok(!pairKeys.has(key), `双人合拍重复：${key}`);
  pairKeys.add(key);
  if (match.a === match.b) selfPairs += 1;
  assert.ok(match.score >= 50 && match.score <= 96, `默契度应在 50–96：${match.score}`);
  assert.ok(match.comment.length >= 16 && match.comment.length <= 40, `双人神评长度不合规（${match.comment.length}）：${match.comment}`);
  assert.ok(match.tip.length >= 12 && match.tip.length <= 28, `双人提示长度不合规（${match.tip.length}）：${match.tip}`);
  assert.equal(getDuoMatch(match.b, match.a).score, match.score, '双人合拍应顺序无关（对称）');
  assert.equal(getDuoMatch(match.a, match.b).label, matchLabelFor(match.score));
}
assert.equal(selfPairs, 5, '应有 5 组同型合拍');
assert.equal(pairKeys.size, 15, '15 组两两组合应无重复');
assert.ok(Math.max(...DUO_MATCHES.map((match) => match.score)) >= 90, '最高默契应 ≥ 90');
assert.ok(Math.min(...DUO_MATCHES.map((match) => match.score)) <= 60, '最差组合应 ≤ 60');
assert.equal(matchLabelFor(86), '天生同频');
assert.equal(matchLabelFor(85), '默契搭子');
assert.equal(matchLabelFor(76), '默契搭子');
assert.equal(matchLabelFor(75), '需要磨合');
assert.equal(matchLabelFor(62), '需要磨合');
assert.equal(matchLabelFor(61), '互相消耗');

const expectedBuddyRival = {
  nod: { buddy: ['closer', 84], rival: ['space', 68] },
  ice: { buddy: ['note', 92], rival: ['space', 60] },
  note: { buddy: ['ice', 92], rival: ['space', 72] },
  space: { buddy: ['note', 72], rival: ['ice', 60] },
  closer: { buddy: ['ice', 90], rival: ['space', 62] },
};
for (const id of ROLE_ORDER) {
  const buddy = buddyFor(id);
  const rival = rivalFor(id);
  assert.notEqual(buddy.role.id, id, '天选开会搭子不应是自己');
  assert.notEqual(rival.role.id, id, '会议天敌不应是自己');
  assert.ok(buddy.score > rival.score, `天选开会搭子默契应高于天敌：${id}`);
  assert.equal(buddy.role.id, expectedBuddyRival[id].buddy[0], `${id} 的天选开会搭子不对`);
  assert.equal(buddy.score, expectedBuddyRival[id].buddy[1], `${id} 的搭子默契不对`);
  assert.equal(rival.role.id, expectedBuddyRival[id].rival[0], `${id} 的会议天敌不对`);
  assert.equal(rival.score, expectedBuddyRival[id].rival[1], `${id} 的天敌默契不对`);
  assert.equal(buddy.label, matchLabelFor(buddy.score));
  assert.equal(rival.label, matchLabelFor(rival.score));
}

/* ---------- ?from= 邀请链接与配文 ---------- */
assert.equal(parseFromRole('note'), 'note');
assert.equal(parseFromRole(' CLOSER '), 'closer');
assert.equal(parseFromRole('unknown'), null);
assert.equal(parseFromRole(null), null);
assert.equal(parseFromRole(''), null);
assert.equal(buildInviteUrl('https://wanqing.wang', '/office-lab/', 'note'), 'https://wanqing.wang/office-lab/meeting-role/?from=note');
assert.equal(buildInviteUrl('https://wanqing.wang/', '/office-lab', 'closer'), 'https://wanqing.wang/office-lab/meeting-role/?from=closer');
assert.equal(buildInviteUrl('http://localhost:4321', '', 'space'), 'http://localhost:4321/meeting-role/?from=space');

const samplePicks = [1, 1, 1, 1, 1];
const sampleScore = scoreMeetingRole(samplePicks);
assert.equal(sampleScore.roleId, 'note');
assert.equal(sampleScore.survivalPoints, 16);
assert.equal(sampleScore.survivalRate, 88);
assert.equal(sampleScore.survivalLabel, '体面存活');
const sampleRole = getRole(sampleScore.roleId);
const sampleBuddy = buddyFor(sampleScore.roleId);
const caption = buildMeetingRoleCaption({ score: sampleScore });
for (const must of [
  sampleRole.title,
  sampleRole.model,
  `会议存活率 ${sampleScore.survivalRate}%`,
  sampleScore.survivalLabel,
  `稀有度 ${formatRarity(sampleScore.roleId)}`,
  sampleRole.belbin,
  sampleRole.verdict,
  sampleRole.tip,
  `天选开会搭子：${sampleBuddy.role.title}`,
  MEETING_SHARE_URL,
  MEETING_CAPTION_HASHTAGS,
]) {
  assert.ok(caption.includes(must), `配文缺少内容：${must}`);
}
assert.ok(!caption.includes('双人同场开会合拍'), '未带 ?from= 时配文不应说双人');
const duoCaption = buildMeetingRoleCaption({
  score: sampleScore,
  duo: { other: getRole('ice'), score: 82, label: '默契搭子', comment: '神评', tip: '提示' },
});
assert.ok(
  duoCaption.includes('双人同场开会合拍') &&
    duoCaption.includes('一语破冰定调王') &&
    duoCaption.includes('默契度 82%') &&
    duoCaption.includes('默契搭子'),
  '双人合拍配文应包含对方角色与默契度',
);

/* ---------- 配色 / 原创会议桌席位标 / 扫码区几何 ---------- */
assert.equal(MEETING_PALETTE.accent, '#4338CA', '第 21 号主题色应为会议室靛紫 #4338CA');
assert.equal(MEETING_PALETTE.accentInk, '#3730A3');
assert.equal(MEETING_PALETTE.accentSoft, '#E0E7FF');
assert.equal(MEETING_PALETTE.highlighter, '#CA8A04', '荧光记号笔暖黄应为 #CA8A04');
assert.equal(MEETING_PALETTE.highlighterInk, '#A16207');
assert.equal(MEETING_PALETTE.highlighterSoft, '#FEF9C3');
assert.equal(MEETING_PALETTE.paper, '#FFFDF6');
assert.equal(MEETING_PALETTE.canvasBg, '#0A0820');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'meeting-role').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#4338CA'), '会议室靛紫不应与其他测试主题色重复');
assert.equal(SCAN_BLOCK.grid, 9);
assert.equal(SCAN_BLOCK.size, 96);
assert.equal(SEAT_GEOMETRY.size, 120);
assert.equal(SEAT_GEOMETRY.seats.length, 6, '会议桌席位标应有 6 把椅子');
assert.equal(SEAT_GEOMETRY.seats.filter((seat) => seat.hot).length, 1, '应高亮 1 个席位');
assert.equal(SEAT_GEOMETRY.tableLines.length, 2);
assert.equal(SEAT_GEOMETRY.marks.length, 2);
const emblemDecorative = seatEmblemSvg({ className: 'mr-emblem-svg' });
assert.ok(emblemDecorative.startsWith('<svg ') && emblemDecorative.includes('viewBox="0 0 120 120"'), '应生成原创会议桌席位标 SVG');
assert.ok(emblemDecorative.includes('aria-hidden="true"') && emblemDecorative.includes('class="mr-emblem-svg"'));
assert.equal((emblemDecorative.match(/<circle /g) || []).length, 2, '双环应有 2 个圆');
assert.equal((emblemDecorative.match(/<rect /g) || []).length, 7, '会议桌 + 6 把椅子 = 7 个矩形');
assert.ok(emblemDecorative.includes('fill="#CA8A04"'), '高亮席位应使用荧光记号笔暖黄');
assert.ok(emblemDecorative.includes('stroke-linecap="round"'), '记号笔短线应为圆头');
const emblemLabeled = seatEmblemSvg({ label: '会议桌席位标' });
assert.ok(emblemLabeled.includes('role="img"') && emblemLabeled.includes('aria-label="会议桌席位标"'));

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('meeting-role');
assert.ok(site, '目录应登记 meeting-role');
assert.equal(site.title, '会议室存活角色图鉴');
assert.equal(site.category, '社交搭子', '第 21 号应归入社交搭子');
assert.equal(site.accent, '#4338CA');
assert.equal(site.accentInk, '#3730A3');
assert.equal(site.accentSoft, '#E0E7FF');
assert.equal(site.specimen, 'seat', '第 21 号标本类型应为 seat');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 21 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 21 号 cta 不应过长');
assert.equal(site.zoneLabel, '隔壁 · 会议室观察席');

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
  getRecommendations('meeting-role', 3).map((entry) => entry.slug),
  ['boss-decoder', 'company-fit', 'banwei-lab'],
  'meeting-role 应顺时针推荐到 boss-decoder 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('meeting-role', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/meeting-role.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/meeting-role.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/meeting-role.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/meeting-role.ts', import.meta.url), 'utf8');

for (const id of [
  'mr-start',
  'mr-timer',
  'mr-clock',
  'mr-timer-bar',
  'mr-val-survival',
  'mr-val-pct',
  'mr-val-leader',
  'mr-current',
  'mr-stage',
  'mr-back',
  'mr-download',
  'mr-invite',
  'mr-card',
  'mr-survival-rate',
  'mr-survival-label',
  'mr-role-title',
  'mr-model',
  'mr-en',
  'mr-belbin',
  'mr-signature',
  'mr-rarity',
  'mr-verdict',
  'mr-tip',
  'mr-buddy-name',
  'mr-rival-name',
  'mr-duo',
  'mr-duo-score',
  'mr-copy',
  'mr-restart',
  'mr-poster-modal',
  'mr-poster-img',
  'mr-poster-meta',
  'mr-poster-download',
  'mr-tab-moments',
  'mr-tab-xhs',
]) {
  assert.ok(pageSource.includes(`id="${id}"`), `页面缺少 #${id}`);
}
for (const dyn of ['id={`mr-opt-${idx}`}', 'id={`mr-opt-text-${idx}`}']) {
  assert.ok(pageSource.includes(dyn), `页面缺少动态选项接线：${dyn}`);
}
for (const must of [
  'MEETING_SCIENCE_NOTE',
  'MEETING_RESULT_SCIENCE',
  'DISCLAIMER',
  '会议纪要席位卡',
  'MEETING SEAT CARD',
  '会议存活率',
  '拉齐会防困小锦囊',
  '天选开会搭子',
  '会议天敌',
  '双人同场开会合拍',
  '朋友圈带码',
  '小红书纯净',
]) {
  assert.ok(pageSource.includes(must), `页面应包含：${must}`);
}
assert.ok(
  pageSource.includes('description="5 幕冗长拉齐会实景推演') &&
    pageSource.includes('本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考'),
  'meta description 应包含玩法、科学依据与完整免责声明',
);

for (const wiring of [
  'SCENES',
  'liveForChoices',
  'parseFromRole',
  'scoreMeetingRole',
  'createMeetingRoleExport',
  'buildMeetingCaption',
  'payloadFromScore',
  'formatMeetingDate',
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
]) {
  assert.ok(scriptSource.includes(wiring), `客户端脚本缺少接线：${wiring}`);
}
assert.ok(scriptSource.includes("'1', '2', '3', '4'") && scriptSource.includes("'a', 'b', 'c', 'd'"), '应支持 1–4 与 A–D 键盘选择');
assert.ok(scriptSource.includes("event.key === 'Backspace' || event.key === 'ArrowLeft'"), '应支持键盘返回上一题');
assert.ok(scriptSource.includes("event.key === 'Escape'"), '应支持 Escape 退出 / 关闭弹窗');
assert.ok(scriptSource.includes("from '../lib/clipboard'"), '复制应走剪贴板公共库');
assert.ok(scriptSource.includes('/meeting-role/?from='), '合拍链接应带 ?from= 且兼容 BASE_PATH');
assert.ok(scriptSource.includes('dataset.platform'), '双平台切换应回写当前平台');
assert.ok(libSource.includes('buildMeetingRoleCaption') && libSource.includes('buildMeetingCaption'), '导出模块应提供配文与一键复制配文');

assert.ok(
  styleSource.includes('--mr-accent: #4338ca') &&
    styleSource.includes('--mr-marker: #ca8a04') &&
    styleSource.includes('--mr-paper: #fffdf6'),
  '样式应使用会议室靛紫 #4338CA / 荧光记号笔暖黄 #CA8A04 / 暖纸白 #FFFDF6',
);
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');
assert.ok(styleSource.includes("grid-template-areas:\n    'bar'\n    'card'\n    'rest'"), '手机端结果页应把操作条排在席位卡之前');
assert.ok(styleSource.includes("grid-template-areas:\n      'card bar'\n      'card rest'"), '桌面端结果页应为席位卡 + 操作栏/配文双栏');
assert.ok(/min-height:\s*(48|50|52|54|56|60|64)px/.test(styleSource), '触控热区高度应 ≥ 48px');

/* ---------- 导出 / 双平台模块静态核对（浏览器专用模块，不在 Node 里执行 Canvas） ---------- */
assert.ok(libSource.includes('const MAX_BYTES = 350 * 1024'), '导出体积上限应为 350KB');
assert.ok(libSource.includes('朋友圈带码') && libSource.includes('小红书纯净'), '应提供朋友圈带码 / 小红书纯净双平台');
assert.ok(libSource.includes("toDataURL('image/png')"), '应导出高清 PNG');
assert.ok(libSource.includes("toDataURL('image/jpeg'") && libSource.includes('JPEG_FALLBACKS'), 'PNG 超限时应有高清 JPEG 回退，保证 ≤ 350KB');
assert.ok(libSource.includes('drawBrandScanBlock(') && libSource.includes('品牌扫码区'), '朋友圈版应纯前端绘制品牌扫码区（无外链）');
assert.ok(libSource.includes('MEETING_BRAND_SHORT_URL') && libSource.includes('小红书纯净版'), '小红书版应展示极简短址');
assert.ok(!/qrcode|qr-code|api\.qrserver|chart\.googleapis/i.test(libSource), '扫码区不得依赖第三方二维码库或外链');
assert.ok(libSource.includes('工位研究所-会议纪要席位卡-'), '导出文件名应带「会议纪要席位卡」');
assert.ok(libSource.includes('splitLegal') && libSource.includes('LEGAL_DISCLAIMER'), 'Canvas 应绘制完整免责声明');
assert.ok(libSource.includes('const W = 900'), 'Canvas 逻辑宽应为 900');
assert.ok(libSource.includes('drawSeatEmblem') && libSource.includes('SEAT_GEOMETRY'), 'Canvas 应使用同源会议桌席位标几何');
assert.ok(libSource.includes('duo') && libSource.includes('双人同场开会合拍'), 'Canvas 应支持双人同场开会合拍信息区块');
assert.ok(libSource.includes('role.tip') && libSource.includes('拉齐会防困小锦囊'), 'Canvas 应绘制拉齐会防困小锦囊');

const specimenSource = readFileSync(new URL('../src/components/SpecimenArt.astro', import.meta.url), 'utf8');
const specimenCss = readFileSync(new URL('../src/styles/specimen-art.css', import.meta.url), 'utf8');
assert.ok(specimenSource.includes("kind === 'seat'") && specimenSource.includes('seatEmblemSvg'), '首页应接入会议纪要席位卡标本');
assert.ok(specimenCss.includes('.sa-seat'), '标本样式应包含 .sa-seat');

console.log('路径分布（共 1024 条）：');
for (const id of ROLE_ORDER) {
  const role = getRole(id);
  const share = ((counts[id] / total) * 100).toFixed(1);
  console.log(`  ${role.model} ${role.title}  ${String(counts[id]).padStart(4)} 条 (${share}%)  示例：${examples[id].picks.join('')} · ${examples[id].serial} · 存活率 ${examples[id].rate}%`);
}
console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：1024 条路径、5 种会议角色全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），计时器 / 存活率回滚、防困小锦囊、会议桌席位标、双人合拍 15 组与免责声明合规。`,
);
