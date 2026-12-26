/**
 * 穷举《职场沟通风格诊断》4⁵ = 1024 条作答路径，
 * 验证 5 种沟通人设全部可达、每档占比 ≥ 14%、双轴结算 / 回滚 / 坐标 / 合拍组合规则符合约定；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-comm-style.mjs
 */
import assert from 'node:assert/strict';
import {
  AXIS_HIGH,
  AXIS_LOW,
  AXIS_MAX,
  AXIS_MIN,
  COMM_STYLE_CAPTION_HASHTAGS,
  COMM_STYLE_RESULT_SCIENCE,
  COMM_STYLE_SCIENCE_NOTE,
  COMM_STYLE_SHARE_URL,
  DUO_MATCHES,
  MAX_AXIS_SUM,
  MAX_OPTION_AXIS,
  NEUTRAL_AXIS,
  OPTION_COUNT,
  RESULTS,
  SCENES,
  SCENE_ORDER,
  STYLE_ORDER,
  axisForChoices,
  buildInviteUrl,
  clampAxis,
  getConflictScene,
  getDuoMatch,
  getStyleResult,
  matchLabelFor,
  parseFromStyle,
  sanitizePick,
  scoreCommStyle,
  serialForChoices,
  styleForPoint,
} from '../src/lib/comm-style-core.ts';
import { COMM_PALETTE, STYLE_ANCHORS, TKI_GEOMETRY, tkiPoint, tkiSvg } from '../src/lib/comm-style-art.ts';
import { CATEGORIES, SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 5, '应有 5 幕职场分歧');
assert.equal(OPTION_COUNT, 4, '每幕应有 4 个选项');
assert.equal(RESULTS.length, 5, '应有 5 种沟通人设');
assert.equal(MAX_OPTION_AXIS, 4, '每个选项单轴满分应为 4');
assert.equal(MAX_AXIS_SUM, 20, '5 幕单轴满分应为 20');
assert.equal(AXIS_HIGH, 60, '高分阈值应为 60');
assert.equal(AXIS_LOW, 40, '低分阈值应为 40');
assert.equal(AXIS_MIN, 0);
assert.equal(AXIS_MAX, 100);
assert.equal(NEUTRAL_AXIS, 50);
assert.deepEqual(
  [...SCENE_ORDER],
  ['scope-creep', 'blame-shift', 'meeting-clash', 'ping-pong', 'text-misread'],
  '5 幕场景顺序应与立项一致',
);
assert.deepEqual(
  SCENES.map((scene) => scene.title),
  ['需求临时加塞', '同事甩锅拖延', '会议意见撞车', '跨部门踢皮球', '线上文字误会'],
  '5 幕标题应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.title),
  ['直球破局手', '共赢翻译官', '务实折中派', '高情商润滑剂', '冷静静音侠'],
  '5 种沟通人设应与立项一致',
);
assert.deepEqual(
  RESULTS.map((result) => result.id),
  [...STYLE_ORDER],
  '沟通人设顺序应与 STYLE_ORDER 一致',
);
assert.equal(getConflictScene('scope-creep'), SCENES[0], 'getConflictScene 应返回同一对象');
assert.equal(getStyleResult('straight'), RESULTS[0], 'getStyleResult 应返回同一对象');

/* ---------- 5 幕场景与 4 档选项文案校验 ---------- */
const STYLE_AXIS = {
  straight: [4, 0],
  translator: [4, 4],
  compromiser: [2, 2],
  diplomat: [0, 4],
  silencer: [0, 0],
};
const allTexts = new Set();
const allNotes = new Set();
const styleUseCount = Object.fromEntries(STYLE_ORDER.map((id) => [id, 0]));

SCENES.forEach((scene, sceneIndex) => {
  assert.equal(scene.options.length, 4, `${scene.title} 应为 4 个选项`);
  assert.ok(scene.code.startsWith(`DIFF 0${sceneIndex + 1}`), `场景编号顺序不对：${scene.code}`);
  assert.ok(scene.code.length <= 26, `场景编号过长：${scene.code}`);
  assert.ok(scene.title.length >= 6 && scene.title.length <= 10, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 12 && scene.prompt.length <= 24, `场景提问长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.ok(scene.tag.length >= 3 && scene.tag.length <= 6, `场景标签长度不合规（${scene.tag.length}）：${scene.tag}`);

  const sceneStyles = new Set();
  const sceneTexts = new Set();
  const sceneNotes = new Set();
  scene.options.forEach((option, index) => {
    assert.ok(option.text.length >= 8 && option.text.length <= 16, `选项文案长度不合规（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 8 && option.note.length <= 18, `选项短评长度不合规（${option.note.length}）：${option.note}`);
    const [expectedA, expectedC] = STYLE_AXIS[option.style];
    assert.equal(option.assert, expectedA, `${scene.title} 选项 ${index} 立场硬度应与原型一致`);
    assert.equal(option.coop, expectedC, `${scene.title} 选项 ${index} 协作温度应与原型一致`);
    assert.ok([0, 2, 4].includes(option.assert), `立场硬度分值不合法：${option.assert}`);
    assert.ok([0, 2, 4].includes(option.coop), `协作温度分值不合法：${option.coop}`);
    sceneStyles.add(option.style);
    sceneTexts.add(option.text);
    sceneNotes.add(option.note);
    allTexts.add(option.text);
    allNotes.add(option.note);
    styleUseCount[option.style] += 1;
  });
  assert.equal(sceneStyles.size, 4, `${scene.title} 的 4 个选项应覆盖 4 种不同原型`);
  assert.equal(sceneTexts.size, 4, `${scene.title} 的 4 个选项文案应互不相同`);
  assert.equal(sceneNotes.size, 4, `${scene.title} 的 4 个选项短评应互不相同`);
  assert.equal(sanitizePick(-5), 0, '越界低档应夹到 A');
  assert.equal(sanitizePick(99), 3, '越界高档应夹到 D');
});

assert.equal(allTexts.size, 20, '20 个选项文案应全局互不重复');
assert.equal(allNotes.size, 20, '20 个选项短评应全局互不重复');
for (const id of STYLE_ORDER) {
  assert.equal(styleUseCount[id], 4, `${id} 原型应在 20 个选项中出现 4 次`);
}

/* ---------- 沟通人设文案与原型校验 ---------- */
const allRules = new Set();
RESULTS.forEach((result, index) => {
  assert.equal(result.model, `CM-13-0${index + 1}`, `${result.title} 型号格式不对`);
  assert.ok(result.en.length >= 6 && result.en.length <= 14, `${result.title} 英文名长度不合规`);
  assert.ok(result.tki.startsWith('TKI '), `${result.title} 应标注参考 TKI 原型`);
  assert.equal(result.anchor.assert, STYLE_ANCHORS[result.id].assert, `${result.title} 立场锚点不对`);
  assert.equal(result.anchor.coop, STYLE_ANCHORS[result.id].coop, `${result.title} 协作锚点不对`);
  assert.equal(styleForPoint(result.anchor.assert, result.anchor.coop), result.id, `${result.title} 锚点应归入自身`);
  assert.ok(result.plane.length >= 6 && result.plane.length <= 12, `${result.title} 平面位置文案不合规`);
  assert.ok(result.title.length >= 5 && result.title.length <= 6, `人设称号长度不合规（${result.title.length}）：${result.title}`);
  assert.ok(result.truth.length >= 16 && result.truth.length <= 26, `一句大实话长度不合规（${result.truth.length}）：${result.truth}`);
  assert.equal(result.rules.length, 3, `${result.title} 应有 3 条使用守则`);
  result.rules.forEach((rule) => {
    assert.ok(rule.length >= 10 && rule.length <= 18, `使用守则长度不合规（${rule.length}）：${rule}`);
    assert.ok(!allRules.has(rule), `使用守则重复：${rule}`);
    allRules.add(rule);
  });
  assert.ok(result.reef.length >= 18 && result.reef.length <= 28, `沟通暗礁长度不合规（${result.reef.length}）：${result.reef}`);
});
assert.equal(new Set(RESULTS.map((result) => result.id)).size, 5, '沟通人设 id 应唯一');
assert.equal(new Set(RESULTS.map((result) => result.title)).size, 5, '沟通人设名称应唯一');
assert.equal(new Set(RESULTS.map((result) => result.truth)).size, 5, '一句大实话应唯一');
assert.equal(new Set(RESULTS.map((result) => result.reef)).size, 5, '沟通暗礁应唯一');

/* ---------- 坐标 / 分类边界校验 ---------- */
assert.equal(styleForPoint(100, 0), 'straight');
assert.equal(styleForPoint(60, 40), 'straight', '60/40 边界应归入直球破局手');
assert.equal(styleForPoint(60, 60), 'translator', '60/60 边界应归入共赢翻译官');
assert.equal(styleForPoint(40, 60), 'diplomat', '40/60 边界应归入高情商润滑剂');
assert.equal(styleForPoint(40, 40), 'silencer', '40/40 边界应归入冷静静音侠');
assert.equal(styleForPoint(50, 50), 'compromiser');
assert.equal(styleForPoint(50, 60), 'compromiser', '单轴居中应归入务实折中派');
assert.equal(styleForPoint(60, 50), 'compromiser', '单轴居中应归入务实折中派');
assert.equal(styleForPoint(40, 50), 'compromiser', '单轴居中应归入务实折中派');
assert.equal(styleForPoint(50, 40), 'compromiser', '单轴居中应归入务实折中派');
assert.equal(clampAxis(-20), 0);
assert.equal(clampAxis(150), 100);
assert.equal(clampAxis(66.6), 67);

/* ---------- 实时双轴与返回上一题回滚校验 ---------- */
const samplePicks = [1, 1, 1, 1, 0];
assert.deepEqual(axisForChoices([null, null, null, null, null], 5), { assert: 50, coop: 50, answered: 0 });
assert.deepEqual(axisForChoices(samplePicks, 0), { assert: 50, coop: 50, answered: 0 });
assert.deepEqual(axisForChoices(samplePicks, 1), { assert: 50, coop: 50, answered: 1 });
assert.deepEqual(axisForChoices(samplePicks, 2), { assert: 75, coop: 75, answered: 2 });
assert.deepEqual(axisForChoices(samplePicks, 3), { assert: 83, coop: 83, answered: 3 });
assert.deepEqual(axisForChoices(samplePicks, 4), { assert: 88, coop: 88, answered: 4 });
assert.deepEqual(axisForChoices(samplePicks, 5), { assert: 90, coop: 90, answered: 5 });
// 返回上一题（缩短 limit）时应准确回滚到该题之前的状态
assert.deepEqual(axisForChoices(samplePicks, 2), { assert: 75, coop: 75, answered: 2 }, '回滚到第 3 幕前应回到 75 / 75');
assert.deepEqual(axisForChoices([2, null, null, null, null], 1), { assert: 0, coop: 100, answered: 1 });
assert.deepEqual(axisForChoices([2, null, null, null, null], 2), { assert: 0, coop: 100, answered: 1 }, '后续未作答不计入平均');

const sample = scoreCommStyle(samplePicks);
assert.equal(sample.assert, 90);
assert.equal(sample.coop, 90);
assert.equal(sample.styleId, 'translator');
assert.equal(sample.style.title, '共赢翻译官');
assert.equal(sample.serial, 'CM13-0341');
assert.equal(serialForChoices([0, 0, 0, 0, 0]), 'CM13-0001');
assert.equal(serialForChoices([3, 3, 3, 3, 3]), 'CM13-1024');

/* ---------- 科学依据、配文与配色校验 ---------- */
assert.ok(COMM_STYLE_SCIENCE_NOTE.includes('托马斯-基尔曼冲突处理模型'), '科学依据应标注 TKI');
assert.ok(COMM_STYLE_SCIENCE_NOTE.includes('立场清晰度 × 协作配合度'), '科学依据应写明双轴');
assert.ok(COMM_STYLE_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '科学依据应含非医学声明');
assert.ok(COMM_STYLE_RESULT_SCIENCE.includes('1024'), '结果页依据应写明 1024 条路径');
assert.ok(COMM_STYLE_RESULT_SCIENCE.includes('4⁵'), '结果页依据应写明 4⁵');
assert.ok(COMM_STYLE_CAPTION_HASHTAGS.includes('#职场沟通'), '配文话题应含职场沟通');
assert.equal(COMM_STYLE_SHARE_URL, 'https://wanqing.wang/office-lab/comm-style/', '分享地址应兼容 BASE_PATH');
assert.equal(COMM_PALETTE.accent, '#0369A1', '主题色应为 #0369A1');
assert.equal(COMM_PALETTE.accentInk, '#075985');
assert.equal(COMM_PALETTE.coop, '#B45309', '协作温度辅助色应为 #B45309');

/* ---------- TKI 坐标图 SVG 同构校验 ---------- */
assert.deepEqual(tkiPoint(0, 0), { x: 12, y: 188 });
assert.deepEqual(tkiPoint(100, 100), { x: 188, y: 12 });
assert.deepEqual(tkiPoint(50, 50), { x: 100, y: 100 });
assert.deepEqual(tkiPoint(-10, 150), { x: TKI_GEOMETRY.plotX, y: TKI_GEOMETRY.plotY }, '越界坐标应夹紧到平面内');
const svgSolo = tkiSvg({ assert: 100, coop: 0, className: 'cm-chart-svg' });
assert.ok(svgSolo.startsWith('<svg') && svgSolo.endsWith('</svg>'), '坐标图 SVG 结构不完整');
assert.ok(svgSolo.includes(`viewBox="0 0 ${TKI_GEOMETRY.viewW} ${TKI_GEOMETRY.viewH}"`), '坐标图 viewBox 不符合约定');
assert.ok(svgSolo.includes('aria-hidden="true"'), '装饰性坐标图应隐藏辅助技术');
assert.ok(tkiSvg({ assert: 10, coop: 10, label: 'TKI 坐标：立场 10，协作 10' }).includes('aria-label="TKI 坐标：立场 10，协作 10"'), '显式 label 应输出 aria-label');
assert.equal((svgSolo.match(new RegExp(`fill="${COMM_PALETTE.accent}"`, 'g')) ?? []).length, 1, '单人坐标图应只有 1 个主题色坐标点');
assert.equal((svgSolo.match(new RegExp(`fill="${COMM_PALETTE.coopBright}"`, 'g')) ?? []).length, 0, '单人坐标图不应出现对方坐标点');
const svgDuo = tkiSvg({
  assert: 100,
  coop: 0,
  companion: { assert: 0, coop: 100 },
});
assert.equal((svgDuo.match(new RegExp(`fill="${COMM_PALETTE.accent}"`, 'g')) ?? []).length, 1, '双人坐标图应保留我的坐标点');
assert.equal((svgDuo.match(new RegExp(`fill="${COMM_PALETTE.coopBright}"`, 'g')) ?? []).length, 1, '双人坐标图应绘制对方坐标点');

/* ---------- 双人合拍组合校验 ---------- */
assert.equal(DUO_MATCHES.length, 15, '5 种人设两两组合（含同型）应为 15 组');
const expectedPairs = new Set();
for (let i = 0; i < STYLE_ORDER.length; i += 1) {
  for (let j = i; j < STYLE_ORDER.length; j += 1) {
    expectedPairs.add(`${STYLE_ORDER[i]}|${STYLE_ORDER[j]}`);
  }
}
const seenPairs = new Set();
for (const item of DUO_MATCHES) {
  assert.ok(STYLE_ORDER.includes(item.a) && STYLE_ORDER.includes(item.b), `合拍组合人设 id 不合法：${item.a} × ${item.b}`);
  assert.ok(STYLE_ORDER.indexOf(item.a) <= STYLE_ORDER.indexOf(item.b), `合拍组合应保持规范顺序：${item.a} × ${item.b}`);
  const key = `${item.a}|${item.b}`;
  assert.ok(!seenPairs.has(key), `合拍组合重复：${key}`);
  seenPairs.add(key);
  assert.ok(Number.isInteger(item.score) && item.score >= 40 && item.score <= 96, `合拍默契度应在 40–96：${item.score}`);
  assert.ok(item.comment.length >= 16 && item.comment.length <= 40, `合拍神评长度不合规（${item.comment.length}）：${item.comment}`);
  assert.ok(item.tip.length >= 16 && item.tip.length <= 40, `合拍提示长度不合规（${item.tip.length}）：${item.tip}`);
}
assert.deepEqual(seenPairs, expectedPairs, '应覆盖全部 15 组两两组合');
assert.equal(matchLabelFor(90), '天生搭档');
assert.equal(matchLabelFor(85), '天生搭档');
assert.equal(matchLabelFor(84), '顺手好搭');
assert.equal(matchLabelFor(75), '顺手好搭');
assert.equal(matchLabelFor(74), '需要翻译');
assert.equal(matchLabelFor(65), '需要翻译');
assert.equal(matchLabelFor(64), '互补拉扯');
assert.equal(getDuoMatch('straight', 'silencer').score, 52);
assert.equal(getDuoMatch('straight', 'silencer').label, '互补拉扯');
assert.deepEqual(getDuoMatch('silencer', 'straight'), getDuoMatch('straight', 'silencer'), '合拍查询应与顺序无关');
assert.equal(getDuoMatch('straight', 'translator').score, 90);
assert.equal(getDuoMatch('translator', 'translator').score, 88);
assert.equal(getDuoMatch('compromiser', 'compromiser').score, 90);

/* ---------- ?from= 解析与专属链接校验 ---------- */
assert.equal(parseFromStyle('straight'), 'straight');
assert.equal(parseFromStyle('  TRANSLATOR '), 'translator');
assert.equal(parseFromStyle('diplomat'), 'diplomat');
assert.equal(parseFromStyle('unknown'), null, '非法 from 应忽略');
assert.equal(parseFromStyle(''), null);
assert.equal(parseFromStyle(null), null);
assert.equal(parseFromStyle(undefined), null);
assert.equal(
  buildInviteUrl('https://wanqing.wang', '/office-lab', 'straight'),
  'https://wanqing.wang/office-lab/comm-style/?from=straight',
  '专属链接应兼容 BASE_PATH=/office-lab',
);
assert.equal(
  buildInviteUrl('https://wanqing.wang/', '/office-lab/', 'diplomat'),
  'https://wanqing.wang/office-lab/comm-style/?from=diplomat',
  '尾部斜杠不应产生双斜杠',
);
assert.equal(
  buildInviteUrl('https://wanqing.wang', '/', 'silencer'),
  'https://wanqing.wang/comm-style/?from=silencer',
  '根路径构建应不带子路径',
);
for (const id of STYLE_ORDER) {
  const url = buildInviteUrl('https://wanqing.wang', '/office-lab', id);
  assert.equal(parseFromStyle(new URL(url).searchParams.get('from')), id, '专属链接应能被自己解析');
}

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const TOTAL = OPTION_COUNT ** SCENES.length;
assert.equal(TOTAL, 1024, '应当有 4^5 = 1024 条路径');

const counts = Object.fromEntries(RESULTS.map((result) => [result.id, 0]));
const samples = Object.fromEntries(RESULTS.map((result) => [result.id, null]));
const serials = new Set();

for (let mask = 0; mask < TOTAL; mask += 1) {
  let cursor = mask;
  const picks = SCENES.map(() => {
    const pick = cursor % OPTION_COUNT;
    cursor = Math.floor(cursor / OPTION_COUNT);
    return pick;
  });

  // 逐幕手算对照
  let expectAssertSum = 0;
  let expectCoopSum = 0;
  SCENES.forEach((scene, sceneIndex) => {
    const option = scene.options[picks[sceneIndex]];
    expectAssertSum += option.assert;
    expectCoopSum += option.coop;
  });
  const expectedAssert = Math.round((expectAssertSum / MAX_AXIS_SUM) * 100);
  const expectedCoop = Math.round((expectCoopSum / MAX_AXIS_SUM) * 100);

  const axis = axisForChoices(picks, SCENES.length);
  assert.deepEqual(axis, { assert: expectedAssert, coop: expectedCoop, answered: 5 }, '双轴结算不一致');

  const score = scoreCommStyle(picks);
  assert.deepEqual(score.picks, picks, '档位记录应与选择一致');
  assert.equal(score.assert, expectedAssert, '立场硬度坐标不一致');
  assert.equal(score.coop, expectedCoop, '协作温度坐标不一致');
  assert.ok(score.assert >= 0 && score.assert <= 100, `立场硬度应在 0–100：${score.assert}`);
  assert.ok(score.coop >= 0 && score.coop <= 100, `协作温度应在 0–100：${score.coop}`);

  const expectedId = styleForPoint(expectedAssert, expectedCoop);
  assert.equal(score.styleId, expectedId, 'scoreCommStyle 与 styleForPoint 不同源');
  assert.equal(score.style.id, expectedId, 'style 与 styleId 不一致');
  assert.equal(score.style, getStyleResult(expectedId), 'style 与 getStyleResult 不一致');

  assert.equal(score.serial, serialForChoices(picks), '流水号生成不一致');
  assert.match(score.serial, /^CM13-\d{4}$/, `流水号格式不对：${score.serial}`);
  serials.add(score.serial);

  counts[score.styleId] += 1;
  if (!samples[score.styleId]) {
    samples[score.styleId] = { picks: [...picks], assert: score.assert, coop: score.coop, serial: score.serial };
  }
}

assert.equal(serials.size, TOTAL, '1024 条路径的流水号应互不重复');

console.log(`总路径：${TOTAL}`);
console.log('沟通人设分布：');
let minShare = 1;
let maxShare = 0;
for (const result of RESULTS) {
  const count = counts[result.id];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sampleEntry = samples[result.id];
  const sampleText = sampleEntry ? sampleEntry.picks.map((pick) => String.fromCharCode(65 + pick)).join('') : '';
  console.log(
    `  ${result.model} ${result.title}  ${String(count).padStart(3)} 条 (${(share * 100).toFixed(2)}%)  示例：${sampleText} · (${sampleEntry ? sampleEntry.assert : '--'}, ${sampleEntry ? sampleEntry.coop : '--'}) · ${sampleEntry ? sampleEntry.serial : ''}`,
  );
  assert.ok(count > 0, `${result.title} 不可达`);
  assert.ok(share >= 0.14, `${result.title} 占比低于 14%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.32, `${result.title} 占比高于 32%：${count} / ${TOTAL}`);
}
assert.equal(
  Object.values(counts).reduce((sum, value) => sum + value, 0),
  TOTAL,
  '分布总数应等于 1024',
);

// 极值可复现：全 A = 立场 100 / 协作 20 直球破局手；全 D = 立场 0 / 协作 20 冷静静音侠
const allA = scoreCommStyle([0, 0, 0, 0, 0]);
assert.equal(allA.assert, 100);
assert.equal(allA.coop, 20);
assert.equal(allA.styleId, 'straight', '全 A 路径应为直球破局手');
assert.equal(allA.serial, 'CM13-0001');
const allD = scoreCommStyle([3, 3, 3, 3, 3]);
assert.equal(allD.assert, 0);
assert.equal(allD.coop, 20);
assert.equal(allD.styleId, 'silencer', '全 D 路径应为冷静静音侠');
assert.equal(allD.serial, 'CM13-1024');

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const commSite = getSite('comm-style');
assert.ok(commSite, '目录应登记 comm-style');
assert.equal(commSite.title, '职场沟通风格诊断');
assert.equal(commSite.category, '社交搭子', '第 13 号应归入社交搭子');
assert.equal(commSite.accent, '#0369A1', '第 13 号主题色应为 #0369A1');
assert.equal(commSite.accentInk, '#075985');
assert.equal(commSite.specimen, 'manual', '第 13 号标本类型应为 manual');
assert.equal(commSite.isNew, true, '第 13 号应标记为新上线');
assert.ok(commSite.hook.length <= 18, '第 13 号 hook 不应过长');

const categoryCounts = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
for (const site of SITE_CATALOG) categoryCounts[site.category] += 1;
assert.deepEqual(categoryCounts, { 职场生存: 5, 情绪续航: 5, 天赋搞钱: 6, 社交搭子: 5 }, '四大分类应为 5 / 5 / 6 / 5');

const slugs = SITE_CATALOG.map((site) => site.slug);
const recommendHits = Object.fromEntries(slugs.map((slug) => [slug, 0]));
const pairSeen = new Set();
for (const site of SITE_CATALOG) {
  const recs = getRecommendations(site.slug, 3);
  assert.equal(recs.length, 3, `${site.slug} 应推荐 3 个测试`);
  assert.equal(new Set(recs.map((item) => item.slug)).size, 3, `${site.slug} 的推荐不应重复`);
  assert.ok(recs.every((item) => item.slug !== site.slug), `${site.slug} 不应推荐自己`);
  assert.ok(
    recs.every((item) => item.category !== site.category),
    `${site.slug} 的 3 个推荐应全部跨分类：${recs.map((item) => item.slug).join(', ')}`,
  );
  assert.deepEqual(
    getRecommendations(site.slug, 3).map((item) => item.slug),
    recs.map((item) => item.slug),
    `${site.slug} 的推荐应确定可复现`,
  );
  recs.forEach((item) => {
    recommendHits[item.slug] += 1;
    const pair = `${site.slug}->${item.slug}`;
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
  getRecommendations('comm-style', 3).map((item) => item.slug),
  ['friday-escape', 'side-hustle', 'chill-index'],
  'comm-style 应顺时针推荐 3 个跨分类测试',
);
assert.deepEqual(
  getRecommendations('social-battery', 3).map((item) => item.slug),
  ['comm-style', 'friday-escape', 'side-hustle'],
  'social-battery 应顺时针推荐 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('comm-style', 2).length, 2, 'limit 参数应生效');

console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：1024 条路径、5 种沟通人设全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 14%），双轴回滚、双人合拍 15 组与专属链接合规。`,
);
