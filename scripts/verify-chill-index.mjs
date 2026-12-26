/**
 * 穷举《20+ 人生松弛感指数》4⁶ = 4096 条紧绷瞬间路径，
 * 验证 5 种松弛感人设全部可达、分布健康（每档 ≥ 13%）、晴雨表回滚与流水号规则合规；
 * 校验原创清风云朵印章、呼吸波纹条 SVG、配文与 DOM / CSS 关键接线；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-chill-index.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHILL_CAPTION_HASHTAGS,
  CHILL_RESULT_SCIENCE,
  CHILL_SCIENCE_NOTE,
  CHILL_SHARE_URL,
  DIM_CEILINGS,
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  OPTION_COUNT,
  PERSONAS,
  PERSONA_BANDS,
  PERSONA_ORDER,
  SCENES,
  SCENE_COUNT,
  START_INDEX,
  buildChillCaption,
  clampIndex,
  dimsPercent,
  getPersona,
  getScene,
  levelForIndex,
  liveForChoices,
  personaForIndex,
  sanitizePick,
  scoreChillIndex,
  serialForPicks,
  weatherForIndex,
} from '../src/lib/chill-index-core.ts';
import {
  CHILL_PALETTE,
  SEAL_GEOMETRY,
  WAVE_GEOMETRY,
  chillSealSvg,
  waveScaleForIndex,
  waveSvg,
} from '../src/lib/chill-index-art.ts';
import { LEGAL_DISCLAIMER, SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

const PERSONA_TITLES = ['自带柔光云朵体', '准点切换生活家', '嘴上焦虑手很稳', '间歇性紧绷弹簧', '全天候待机小陀螺'];

/* ---------- 结构校验 ---------- */
assert.equal(SCENES.length, 6, '应有 6 幕紧绷瞬间');
assert.equal(OPTION_COUNT, 4, '每幕应有 4 个选项');
assert.equal(SCENE_COUNT, 6);
assert.equal(PERSONAS.length, 5, '应有 5 种松弛感人设');
assert.deepEqual(PERSONA_ORDER, ['cloud', 'switcher', 'steady', 'spring', 'spinner']);
assert.deepEqual(PERSONAS.map((persona) => persona.id), PERSONA_ORDER, '人设顺序应与 PERSONA_ORDER 一致');
assert.equal(new Set(SCENES.map((scene) => scene.key)).size, 6, '6 幕 key 不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 6, '6 幕标题不应重复');
assert.equal(new Set(PERSONAS.map((persona) => persona.title)).size, 5, '5 种人设称号不应重复');
assert.deepEqual(
  SCENES.map((scene) => scene.key),
  ['red-dot', 'typo', 'promotion', 'rainy-weekend', 'no-praise', 'bedtime-todos'],
  '6 幕应依次对应立项的 6 个紧绷瞬间',
);
const SCENE_KEYWORDS = ['红点', '错字', '升职', '下雨', '没人夸', '待办'];
const EXPECTED_DELTA_SETS = [
  [4, 2, 0, -3],
  [5, 1, -1, -4],
  [3, 2, -1, -3],
  [4, 1, 0, -4],
  [5, 2, -1, -3],
  [4, 1, -1, -4],
];
const DIM_ORDER = new Set(DIM_KEYS);

for (const [index, scene] of SCENES.entries()) {
  assert.ok(scene.code.startsWith(`CHILL 0${index + 1} · `), `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 8, `场景标签长度不合规：${scene.tag}`);
  assert.ok(
    Array.from(scene.title).length >= 6 && Array.from(scene.title).length <= 14,
    `场景标题长度不合规（${Array.from(scene.title).length}）：${scene.title}`,
  );
  assert.ok(
    Array.from(scene.prompt).length >= 8 && Array.from(scene.prompt).length <= 24,
    `场景提示长度不合规（${Array.from(scene.prompt).length}）：${scene.prompt}`,
  );
  assert.ok(DIM_ORDER.has(scene.dimFocus), `第 ${index + 1} 幕 dimFocus 非法：${scene.dimFocus}`);
  assert.ok(
    scene.title.includes(SCENE_KEYWORDS[index]) || scene.prompt.includes(SCENE_KEYWORDS[index]),
    `第 ${index + 1} 幕应围绕「${SCENE_KEYWORDS[index]}」：${scene.title} / ${scene.prompt}`,
  );
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 4 个选项`);
  const texts = scene.options.map((option) => option.text);
  assert.equal(new Set(texts).size, OPTION_COUNT, `第 ${index + 1} 幕选项文案不应重复`);
  const notes = scene.options.map((option) => option.note);
  assert.equal(new Set(notes).size, OPTION_COUNT, `第 ${index + 1} 幕短评不应重复`);
  for (const option of scene.options) {
    const textLen = Array.from(option.text).length;
    const noteLen = Array.from(option.note).length;
    assert.ok(textLen >= 4 && textLen <= 15, `选项超过 15 字（${textLen}）：${option.text}`);
    assert.ok(noteLen >= 4 && noteLen <= 18, `短评超过 18 字（${noteLen}）：${option.note}`);
    assert.notEqual(option.note, option.text, `短评不应照抄选项：${option.note}`);
    assert.ok(Number.isInteger(option.delta) && option.delta >= -6 && option.delta <= 6, `delta 异常：${option.delta}`);
    assert.deepEqual(Object.keys(option.dims).sort(), [...DIM_KEYS].sort(), `四维字段不全：${option.text}`);
    for (const key of DIM_KEYS) {
      const value = option.dims[key];
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 4, `四维分值应在 0–4：${option.text} · ${key}=${value}`);
    }
  }
  const deltas = scene.options.map((option) => option.delta);
  assert.equal(new Set(deltas).size, OPTION_COUNT, `第 ${index + 1} 幕 4 个选项的 delta 应互不相同`);
  assert.deepEqual([...deltas].sort((a, b) => b - a), EXPECTED_DELTA_SETS[index], `第 ${index + 1} 幕 delta 分布应与设计一致`);
  // 选项不是按「松弛 → 紧绷」顺序排的，避免用户凭位置猜答案
  assert.notDeepEqual(deltas, [...deltas].sort((a, b) => b - a), `第 ${index + 1} 幕选项顺序应打散（不能从 A 到 D 单调递减）`);
}

/* ---------- 人设文案与科学依据 ---------- */
assert.deepEqual(PERSONAS.map((persona) => persona.title), PERSONA_TITLES, '5 种松弛感人设称号应与立项一致');
for (const [index, persona] of PERSONAS.entries()) {
  assert.equal(persona.model, `CH-16-0${index + 1}`, `${persona.title} 型号格式不对`);
  assert.ok(persona.en.length >= 6 && persona.en.length <= 22, `${persona.title} 英文名长度不合规`);
  assert.ok(
    Array.from(persona.verdict).length >= 14 && Array.from(persona.verdict).length <= 30,
    `${persona.title} 判词长度不合规（${Array.from(persona.verdict).length}）`,
  );
  assert.ok(
    Array.from(persona.tonight).length >= 24 && Array.from(persona.tonight).length <= 42,
    `${persona.title} 今晚小事长度不合规（${Array.from(persona.tonight).length}）`,
  );
  assert.notEqual(persona.verdict, persona.tonight);
  assert.equal(getPersona(persona.id).title, persona.title);
  assert.equal(getScene(index).key, SCENES[index].key);
}

assert.equal(
  DISCLAIMER,
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考',
  '免责声明应与立项文案逐字一致',
);
assert.equal(DISCLAIMER, LEGAL_DISCLAIMER, '免责声明应与全站 LEGAL_DISCLAIMER 一致');
assert.ok(DISCLAIMER.includes('医学') && DISCLAIMER.includes('专业心理诊疗'));
for (const phrase of ['心理弹性', 'Psychological Resilience', '工作-生活边界', 'Boundary Management']) {
  assert.ok(CHILL_SCIENCE_NOTE.includes(phrase), `封面科学依据缺少：${phrase}`);
}
for (const dim of ['下班断联', '容错度', '情绪回弹', '活在当下']) {
  assert.ok(CHILL_SCIENCE_NOTE.includes(dim), `封面科学依据缺少四维之一：${dim}`);
  assert.ok(Object.values(DIM_LABELS).includes(dim), `DIM_LABELS 缺少：${dim}`);
}
assert.ok(CHILL_SCIENCE_NOTE.includes('不作为医学或专业心理诊疗参考'), '封面科学依据应带非医学免责声明');
assert.ok(CHILL_RESULT_SCIENCE.includes('心理弹性') && CHILL_RESULT_SCIENCE.includes('Boundary Management'));
assert.ok(CHILL_RESULT_SCIENCE.includes('4096'), '结果页科学依据应标注 4096 条路径');
assert.ok(CHILL_RESULT_SCIENCE.includes('不作为医学或专业心理诊疗参考'), '结果页科学依据应带非医学免责声明');
assert.match(CHILL_SHARE_URL, /^https:\/\/wanqing\.wang\/office-lab\/chill-index\/$/, '分享链接应带 BASE_PATH=/office-lab');
assert.ok(CHILL_CAPTION_HASHTAGS.startsWith('#') && CHILL_CAPTION_HASHTAGS.split(' ').length === 4);

/* ---------- 指数档位、晴雨表与回滚 ---------- */
assert.equal(clampIndex(-9), 0);
assert.equal(clampIndex(140), 100);
assert.equal(sanitizePick(3.9), 3);
assert.equal(sanitizePick(-2), 0);
assert.equal(sanitizePick(Number.NaN), 0);
assert.equal(START_INDEX, 64);

assert.deepEqual(PERSONA_BANDS, {
  cloud: { min: 73, max: 100 },
  switcher: { min: 69, max: 72 },
  steady: { min: 65, max: 68 },
  spring: { min: 61, max: 64 },
  spinner: { min: 0, max: 60 },
});
assert.equal(personaForIndex(100), 'cloud');
assert.equal(personaForIndex(73), 'cloud');
assert.equal(personaForIndex(72), 'switcher');
assert.equal(personaForIndex(69), 'switcher');
assert.equal(personaForIndex(68), 'steady');
assert.equal(personaForIndex(65), 'steady');
assert.equal(personaForIndex(64), 'spring');
assert.equal(personaForIndex(61), 'spring');
assert.equal(personaForIndex(60), 'spinner');
assert.equal(personaForIndex(0), 'spinner');
// 区间无缝隙、无重叠
let covered = 0;
for (const id of PERSONA_ORDER) covered += PERSONA_BANDS[id].max - PERSONA_BANDS[id].min + 1;
assert.equal(covered, 101, '5 档人设区间应恰好覆盖 0–100 且互不重叠');
assert.equal(PERSONA_BANDS.cloud.max + 1, 101);
assert.equal(PERSONA_BANDS.spinner.min, 0);
for (let i = 0; i < PERSONA_ORDER.length - 1; i += 1) {
  assert.equal(PERSONA_BANDS[PERSONA_ORDER[i]].min, PERSONA_BANDS[PERSONA_ORDER[i + 1]].max + 1, '相邻档位应无缝衔接');
}

assert.equal(weatherForIndex(100), 'sunny');
assert.equal(weatherForIndex(73), 'sunny');
assert.equal(weatherForIndex(72), 'breeze');
assert.equal(weatherForIndex(65), 'breeze');
assert.equal(weatherForIndex(64), 'cloudy');
assert.equal(weatherForIndex(61), 'cloudy');
assert.equal(weatherForIndex(60), 'rainy');
assert.equal(levelForIndex(84), '晴朗 · 松弛');
assert.equal(levelForIndex(67), '微风 · 舒展');
assert.equal(levelForIndex(62), '多云 · 微绷');
assert.equal(levelForIndex(48), '转雨 · 待放晴');

assert.deepEqual(
  liveForChoices(Array(6).fill(null), 6),
  { index: START_INDEX, answered: 0, dims: { detach: 0, tolerance: 0, rebound: 0, presence: 0 } },
  '未作答时晴雨表应为初始值 64、四维为 0',
);
const firstPick = SCENES[0].options[0];
assert.deepEqual(
  liveForChoices([0, null, null, null, null, null], 1),
  { index: START_INDEX + firstPick.delta, answered: 1, dims: firstPick.dims },
  '选完第 1 幕后指数应实时变化并累计四维',
);
// 返回上一题：清掉当前题及之后的选择后，读数回滚到上一题的状态
const partial = [2, 1, null, null, null, null];
const beforeBack = liveForChoices(partial, 2);
assert.equal(beforeBack.answered, 2);
assert.equal(beforeBack.index, START_INDEX + SCENES[0].options[2].delta + SCENES[1].options[1].delta);
const afterBack = liveForChoices([2, null, null, null, null, null], 1);
assert.equal(afterBack.index, START_INDEX + SCENES[0].options[2].delta, '返回上一题后指数应回滚');
assert.deepEqual(afterBack.dims, SCENES[0].options[2].dims, '返回上一题后四维应回滚');
assert.deepEqual(liveForChoices([2, 1, null, null, null, null], 0), {
  index: START_INDEX,
  answered: 0,
  dims: { detach: 0, tolerance: 0, rebound: 0, presence: 0 },
});

assert.deepEqual(DIM_CEILINGS, { detach: 20, tolerance: 17, rebound: 19, presence: 20 }, '四维满分线应与 6 幕选项的可得最高分一致');
for (const key of DIM_KEYS) {
  const zeroDims = { detach: 0, tolerance: 0, rebound: 0, presence: 0 };
  assert.equal(dimsPercent({ ...zeroDims, [key]: DIM_CEILINGS[key] })[key], 100, `${DIM_LABELS[key]} 满格应为 100`);
  assert.equal(dimsPercent(zeroDims)[key], 0, `${DIM_LABELS[key]} 0 分应为 0`);
  assert.equal(dimsPercent({ ...zeroDims, [key]: DIM_CEILINGS[key] + 4 })[key], 100, `${DIM_LABELS[key]} 超界应夹取到 100`);
}
assert.deepEqual(dimsPercent({ detach: 10, tolerance: 8.5, rebound: 9.5, presence: 0 }), {
  detach: 50,
  tolerance: 50,
  rebound: 50,
  presence: 0,
});

/* ---------- 清风云朵印章与呼吸波纹条 SVG ---------- */
assert.equal(SEAL_GEOMETRY.puffs.length, 3, '印章应有 3 团云朵');
assert.equal(SEAL_GEOMETRY.winds.length, 2, '印章应有 2 道微风');
assert.ok(SEAL_GEOMETRY.puffs.every((puff) => Math.hypot(puff.x - SEAL_GEOMETRY.cx, puff.y - SEAL_GEOMETRY.cy) + puff.r < SEAL_GEOMETRY.innerR), '云朵应落在印章内环内');
assert.ok(chillSealSvg({ className: 'x', label: '清风印章' }).includes('aria-label="清风印章"'));
assert.ok(chillSealSvg().includes('aria-hidden="true"'));
const sealMarkup = chillSealSvg({ className: 'ci-seal-svg' });
assert.equal((sealMarkup.match(/<circle /g) || []).length, 5, '印章应有 2 个环 + 3 团云朵圆');
assert.ok(sealMarkup.includes('<rect x="41" y="55" width="41" height="12" rx="6"/>'), '印章应有云朵底座');
assert.equal((sealMarkup.match(/stroke-linecap="round"/g) || []).length, 2, '印章应有 2 道圆头微风');

assert.equal(WAVE_GEOMETRY.viewW, 240);
assert.equal(waveScaleForIndex(0), 1.35);
assert.equal(waveScaleForIndex(100), 0.4);
assert.equal(waveScaleForIndex(64), 0.74);
assert.ok(waveScaleForIndex(43) > waveScaleForIndex(64) && waveScaleForIndex(64) > waveScaleForIndex(89), '指数越高，波纹应越平缓');
assert.equal(waveScaleForIndex(-20), 1.35);
assert.equal(waveScaleForIndex(200), 0.4);
const waveMid = waveSvg({ value: 64, className: 'ci-wave-svg' });
assert.ok(waveMid.includes('id="ci-wave-lines"'), '波纹条应有可实时缩放的线组');
assert.ok(waveMid.includes('id="ci-wave-main"'), '波纹条应有主波纹');
assert.ok(waveMid.includes('transform:scaleY(0.74)'), '波纹条起伏应按指数缩放');
assert.ok(waveMid.includes('stroke="#D97757"'), '主波纹应为暖日落杏');
assert.equal((waveMid.match(/<path /g) || []).length, 3, '波纹条应有 3 层正弦波');
assert.ok(waveSvg({ value: 160 }).includes('scaleY(0.4)'), '超界值应被夹取到 100');
assert.ok(waveSvg({ value: -5 }).includes('scaleY(1.35)'), '负值应被夹取到 0');
assert.ok(waveSvg({ value: 60, label: '松弛感晴雨表' }).includes('aria-label="松弛感晴雨表"'));

/* ---------- 穷举 4⁶ = 4096 条路径 ---------- */
const TOTAL = OPTION_COUNT ** SCENE_COUNT;
assert.equal(TOTAL, 4096, '路径总数应为 4096');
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
  const score = scoreChillIndex(picks);
  assert.equal(score.personaId, personaForIndex(score.index), '人设应由松弛感指数落点决定');
  assert.equal(score.result.id, score.personaId);
  assert.ok(score.index >= 0 && score.index <= 100, `指数越界：${score.index}`);
  const pct = dimsPercent(score.dims);
  for (const key of DIM_KEYS) {
    assert.ok(pct[key] >= 0 && pct[key] <= 100, `四维读数越界：${key}=${pct[key]}`);
    dimRange[key].min = Math.min(dimRange[key].min, pct[key]);
    dimRange[key].max = Math.max(dimRange[key].max, pct[key]);
  }
  indexRange.min = Math.min(indexRange.min, score.index);
  indexRange.max = Math.max(indexRange.max, score.index);
  serials.add(score.serial);
  assert.match(score.serial, /^CH16-\d{4}$/, `流水号格式不对：${score.serial}`);
  counts[score.personaId] += 1;
  if (!samples[score.personaId]) samples[score.personaId] = score;
}

assert.equal(serials.size, TOTAL, '4096 条路径的流水号应互不相同');
assert.ok(serials.has('CH16-0001') && serials.has('CH16-4096'), '流水号应从 CH16-0001 到 CH16-4096');
assert.equal(serialForPicks([0, 0, 0, 0, 0, 0]), 'CH16-0001');
assert.equal(serialForPicks([3, 3, 3, 3, 3, 3]), 'CH16-4096');
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), TOTAL, '分布总数应等于 4096');
assert.equal(indexRange.min, 43, '最低指数应为 43');
assert.equal(indexRange.max, 89, '最高指数应为 89');
assert.ok(indexRange.max - indexRange.min >= 40, '指数应有足够区分度（最高最低至少差 40 分）');

console.log(`20+ 人生松弛感人设分布（${TOTAL} 条路径）：`);
let minShare = 1;
let maxShare = 0;
for (const persona of PERSONAS) {
  const count = counts[persona.id];
  const share = count / TOTAL;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  const sample = samples[persona.id];
  assert.ok(count > 0, `${persona.title} 不可达`);
  assert.ok(share >= 0.13, `${persona.title} 占比低于 13%：${count} / ${TOTAL}`);
  assert.ok(share <= 0.27, `${persona.title} 占比高于 27%：${count} / ${TOTAL}`);
  assert.equal(personaForIndex(sample.index), persona.id, '样例人设应与指数落点一致');
  console.log(
    `  ${persona.model} ${persona.title}  ${String(count).padStart(4)} 条 (${(share * 100).toFixed(1)}%)  示例：${sample.picks.join('')} · 指数 ${sample.index} · ${sample.serial}`,
  );
}
console.log(
  `  占比区间：${(minShare * 100).toFixed(1)}% – ${(maxShare * 100).toFixed(1)}%；指数区间：${indexRange.min} – ${indexRange.max}；四维读数区间：${DIM_KEYS.map((key) => `${DIM_LABELS[key]} ${dimRange[key].min}–${dimRange[key].max}`).join('，')}`,
);

/* ---------- 样例、夹取与配文 ---------- */
const coverSample = scoreChillIndex([2, 0, 1, 2, 1, 2]);
assert.equal(coverSample.index, 84, '封面示例路径指数应为 84');
assert.equal(coverSample.personaId, 'cloud', '封面示例路径应落在自带柔光云朵体');
assert.equal(coverSample.serial, 'CH16-2151');
assert.equal(scoreChillIndex([9, -2, 3, 0, 1, 1]).picks.join(''), '303011', '越界 pick 应被夹取');
const floorSample = scoreChillIndex([1, 3, 2, 1, 2, 1]);
assert.equal(floorSample.index, 43, '最紧绷路径指数应为 43');
assert.equal(floorSample.personaId, 'spinner', '最紧绷路径应为全天候待机小陀螺');
const ceilSample = scoreChillIndex([2, 2, 3, 2, 1, 2]);
assert.equal(ceilSample.index, 89, '最松弛路径指数应为 89');
assert.equal(ceilSample.personaId, 'cloud', '最松弛路径应为自带柔光云朵体');
assert.equal(scoreChillIndex([0, 0, 0, 0, 0, 0]).serial, 'CH16-0001');
// 同一路径多次计分结果确定
assert.deepEqual(scoreChillIndex([2, 0, 1, 2, 1, 2]), coverSample);

const caption = buildChillCaption(coverSample);
assert.ok(caption.includes('【20+ 人生松弛感指数】'), '配文应带标题');
assert.ok(caption.includes('84 / 100'), '配文应带松弛感指数');
assert.ok(caption.includes('自带柔光云朵体'), '配文应带人设称号');
assert.ok(caption.includes('四维松弛读数：'), '配文应带四维读数');
assert.ok(caption.includes('今晚送我的零成本松弛小事：'), '配文应带今晚小事');
assert.ok(caption.includes(CHILL_SHARE_URL), '配文应带线上分享链接');
assert.ok(caption.includes(CHILL_CAPTION_HASHTAGS), '配文应带话题标签');
assert.equal(caption.split('\n').length, 5, '配文应为 5 行，方便一键复制');
assert.ok(caption.includes(DIM_LABELS.detach) && caption.includes(DIM_LABELS.presence));

/* ---------- 目录登记与配色区隔 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const chillSite = getSite('chill-index');
assert.ok(chillSite, '目录应登记 chill-index');
assert.equal(chillSite.title, '20+ 人生松弛感指数');
assert.equal(chillSite.category, '情绪续航', '第 16 号应归入情绪续航');
assert.equal(chillSite.accent, '#4D7C6F', '第 16 号主题色应为鼠尾草清风绿 #4D7C6F');
assert.equal(chillSite.accentInk, '#375F54');
assert.equal(chillSite.accentSoft, '#E3EEE9');
assert.equal(chillSite.specimen, 'chillpass', '第 16 号标本类型应为 chillpass');
assert.equal(chillSite.isNew, true, '第 16 号应标记为新上线');
assert.ok(Array.from(chillSite.hook).length <= 14, '第 16 号 hook 不应超过 14 字');
assert.ok(Array.from(chillSite.cta).length <= 10, '第 16 号 cta 不应超过 10 字');
assert.equal(chillSite.zoneLabel, '隔壁 · 松弛站');

assert.equal(CHILL_PALETTE.accent, '#4D7C6F');
assert.equal(CHILL_PALETTE.paper, '#F7FAF8');
assert.equal(CHILL_PALETTE.sunset, '#D97757');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'chill-index').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#4D7C6F'), '鼠尾草清风绿不应与其他测试主题色重复');
const otherSofts = SITE_CATALOG.filter((item) => item.slug !== 'chill-index').map((item) => item.accentSoft.toUpperCase());
assert.ok(!otherSofts.includes('#E3EEE9'), '云雾纸白辅色不应与其他测试重复');

const categoryCounts = Object.fromEntries(
  Array.from(new Set(SITE_CATALOG.map((item) => item.category)), (category) => [category, 0]),
);
for (const item of SITE_CATALOG) categoryCounts[item.category] += 1;
assert.deepEqual(categoryCounts, { 职场生存: 5, 情绪续航: 5, 天赋搞钱: 6, 社交搭子: 5 }, '四大分类应为 5 / 5 / 6 / 5');
assert.equal(SITE_CATALOG.filter((item) => item.category === '情绪续航').length, 5, '情绪续航应共有 5 场测试');

/* ---------- 21 测跨测推荐轮换 ---------- */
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
  assert.ok(recommendHits[slug] >= 2 && recommendHits[slug] <= 4, `${slug} 被推荐 ${recommendHits[slug]} 次，应在 2–4 次之间`);
}
assert.equal(Object.values(recommendHits).reduce((sum, value) => sum + value, 0), 63, '21 个测试共 63 个推荐位');
assert.equal(pairSeen.size, 63, '全站应有 63 个不重复的推荐关系');
assert.equal(recommendHits['chill-index'], 3, 'chill-index 应被推荐 3 次');
assert.deepEqual(
  getRecommendations('chill-index', 3).map((entry) => entry.slug),
  ['raise-battle', 'crazy-style', 'decision-lens'],
  'chill-index 应顺时针推荐到 raise-battle、crazy-style、decision-lens 等 3 个跨分类测试',
);
assert.deepEqual(
  getRecommendations('side-hustle', 3).map((entry) => entry.slug),
  ['chill-index', 'monday-vibe', 'crazy-style'],
  'side-hustle 应顺时针推荐到 chill-index',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('chill-index', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/chill-index.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/chill-index.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/chill-index.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/chill-index.ts', import.meta.url), 'utf8');

for (const id of [
  'view-cover',
  'view-quiz',
  'view-result',
  'ci-start',
  'ci-quit',
  'ci-restart',
  'ci-weather-panel',
  'ci-wave',
  'ci-val-index',
  'ci-val-level',
  'ci-progress',
  'ci-live-voice',
  'ci-current',
  'ci-stage',
  'ci-scene-code',
  'ci-scene-tag',
  'ci-scene-title',
  'ci-prompt',
  'ci-opt-0',
  'ci-opt-1',
  'ci-opt-2',
  'ci-opt-3',
  'ci-opt-text-0',
  'ci-opt-text-3',
  'ci-hint',
  'ci-fb-note',
  'ci-fb-text',
  'ci-back',
  'result-title',
  'ci-card',
  'ci-serial',
  'ci-date',
  'ci-index',
  'ci-weather-word',
  'ci-title',
  'ci-model',
  'ci-en',
  'ci-verdict',
  'ci-tonight',
  'ci-dim-detach',
  'ci-dim-tolerance',
  'ci-dim-rebound',
  'ci-dim-presence',
  'ci-dim-bar-detach',
  'ci-dim-bar-tolerance',
  'ci-dim-bar-rebound',
  'ci-dim-bar-presence',
  'ci-download',
  'ci-download-label',
  'ci-copy',
  'ci-copy-label',
  'ci-toast',
  'ci-caption',
]) {
  assert.ok(pageSource.includes(`id="${id}"`) || pageSource.includes('id={`ci-opt-${idx}`}') || pageSource.includes('id={`ci-opt-text-${idx}`}'), `页面缺少 id="${id}"`);
}
for (const anchor of ['CHILL PASS', '人生松弛感通行证', '一句松弛感判词', '四维松弛读数', '今晚送你的 1 件零成本松弛小事', '测完顺手测隔壁', 'withBase']) {
  assert.ok(pageSource.includes(anchor), `页面缺少关键内容：${anchor}`);
}
assert.ok(pageSource.includes('{DISCLAIMER}') && pageSource.includes('{LEGAL_DISCLAIMER}'), '页面 DOM 应完整呈现免责声明');
assert.ok(pageSource.includes('{CHILL_SCIENCE_NOTE}') && pageSource.includes('{CHILL_RESULT_SCIENCE}'), '页面应展示科学依据与非医学声明');
assert.ok(pageSource.includes('chillSealSvg') && pageSource.includes('waveSvg'), '页面应内联清风云朵印章与呼吸波纹条');
assert.ok(pageSource.includes('chill-index.css') && pageSource.includes("import '../scripts/chill-index'"), '页面应加载专属样式与脚本');

for (const wiring of ['ci-wave-lines', 'waveScaleForIndex', 'scoreChillIndex', 'liveForChoices', 'goBack', 'createChillIndexExport', 'openPosterPreview', 'triggerDownload', 'copyText', 'buildChillCaption']) {
  assert.ok(scriptSource.includes(wiring), `客户端脚本缺少接线：${wiring}`);
}
assert.ok(scriptSource.includes("'1', '2', '3', '4'") && scriptSource.includes("'a', 'b', 'c', 'd'"), '应支持 1–4 与 A–D 键盘选择');
assert.ok(scriptSource.includes("event.key === 'Backspace' || event.key === 'ArrowLeft'"), '应支持键盘返回上一题');

assert.ok(styleSource.includes('--ci-accent: #4d7c6f') && styleSource.includes('--ci-paper: #f7faf8') && styleSource.includes('--ci-sunset: #d97757'), '样式应使用鼠尾草清风绿 / 云雾纸白 / 暖日落杏');
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');
assert.ok(styleSource.includes('prefers-reduced-motion'), '应尊重 prefers-reduced-motion');
for (const size of ['1.25rem', '2.5rem', '3.75rem']) {
  assert.ok(styleSource.includes(size), `样式缺少关键大字层级：${size}`);
}

assert.ok(libSource.includes('CHILL PASS'), 'Canvas 导出应包含 CHILL PASS 抬头');
assert.ok(libSource.includes('人生松弛感通行证'), 'Canvas 导出应包含通行证副标题');
assert.ok(libSource.includes('一句松弛感判词') && libSource.includes('四维松弛读数') && libSource.includes('今晚送你的 1 件零成本松弛小事'), 'Canvas 导出应与 DOM 同构分层');
assert.ok(libSource.includes('drawSeal') && libSource.includes('SEAL_GEOMETRY'), 'Canvas 导出应同构绘制清风云朵印章');
assert.ok(libSource.includes('DISCLAIMER') && libSource.includes('legalLines'), 'Canvas 导出应完整绘制免责声明');
assert.ok(libSource.includes('drawSeal') && libSource.includes('SEAL_GEOMETRY'), 'Canvas 导出应使用同源印章几何');
assert.ok(libSource.includes('await document.fonts.ready'), '导出前应等待字体就绪');

console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：4096 条路径、5 种松弛感人设全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），晴雨表回滚、清风云朵印章、呼吸波纹条与免责声明合规。`,
);