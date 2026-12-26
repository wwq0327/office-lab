/**
 * 穷举《周一早晨开机体检》4⁵ = 1024 条周一早高峰开机路径，
 * 验证 5 种开机状态全部可达、分布健康（每档 ≥ 13%）、开机进度条 / 四维 POST 读数 / 双人开机合拍合规；
 * 同时验证全站 21 个测试的跨测推荐轮换均匀且优先跨分类。
 *
 * 运行：node scripts/verify-monday-vibe.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DIM_CEILINGS,
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  DUO_MATCHES,
  MONDAY_BRAND_LINE,
  MONDAY_BRAND_SHORT_URL,
  MONDAY_CAPTION_HASHTAGS,
  MONDAY_RESULT_SCIENCE,
  MONDAY_SCIENCE_NOTE,
  MONDAY_SHARE_URL,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  START_SCORE,
  VIBES,
  VIBE_BANDS,
  VIBE_ORDER,
  bootProgressFor,
  buddyFor,
  buildInviteUrl,
  buildMondayVibeCaption,
  dimsPercent,
  formatRarity,
  getDuoMatch,
  getVibe,
  liveForChoices,
  matchLabelFor,
  parseFromVibe,
  rarityCounts,
  rarityPercent,
  rivalFor,
  sanitizePick,
  scoreMondayVibe,
  serialForPicks,
  vibeForScore,
} from '../src/lib/monday-vibe-core.ts';
import { BOOT_BAR, EMBLEM_GEOMETRY, MONDAY_PALETTE, SCAN_BLOCK, mondayEmblemSvg } from '../src/lib/monday-vibe-art.ts';
import { SITE_CATALOG, getRecommendations, getSite } from '../src/data/catalog.ts';

/* ---------- 结构校验 ---------- */
assert.equal(SCENE_COUNT, 5, '应有 5 幕周一早高峰');
assert.equal(OPTION_COUNT, 4, '每幕应有 4 个选项');
assert.equal(OPTION_COUNT ** SCENE_COUNT, 1024, '路径总数应为 4⁵ = 1024');
assert.equal(VIBES.length, 5, '应有 5 种周一开机状态');
assert.deepEqual(VIBE_ORDER, ['ssd', 'coffee', 'bluescreen', 'sunday', 'offline']);
assert.deepEqual(DIM_KEYS, ['inertia', 'caffeine', 'warmup', 'focus'], '四维 POST 读数顺序');
assert.deepEqual(Object.keys(DIM_LABELS), ['inertia', 'caffeine', 'warmup', 'focus']);
assert.equal(new Set(SCENES.map((scene) => scene.code)).size, 5, '5 幕编号不应重复');
assert.equal(new Set(SCENES.map((scene) => scene.title)).size, 5, '5 幕标题不应重复');
assert.equal(new Set(VIBES.map((vibe) => vibe.title)).size, 5, '5 种开机状态不应重名');
assert.equal(new Set(VIBES.map((vibe) => vibe.model)).size, 5, '型号不应重复');
assert.deepEqual(VIBES.map((vibe) => vibe.title), [
  '3 秒秒开固态人',
  '咖啡驱动热启动',
  '蓝屏边缘慢开机',
  '灵魂仍在周日体',
  '物理到岗离线机',
]);
assert.equal(new Set(VIBES.map((vibe) => vibe.postCode)).size, 5, 'POST 徽标不应重复');
assert.equal(DISCLAIMER, '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考');
assert.ok(MONDAY_SCIENCE_NOTE.includes('昼夜节律') && MONDAY_SCIENCE_NOTE.includes('Social Jetlag') && MONDAY_SCIENCE_NOTE.includes('认知唤醒'));
assert.ok(MONDAY_RESULT_SCIENCE.includes('1024') && MONDAY_RESULT_SCIENCE.includes('仅供娱乐与自我觉察'));
assert.ok(MONDAY_SHARE_URL.startsWith('https://wanqing.wang/office-lab/monday-vibe/'));
assert.equal(MONDAY_BRAND_SHORT_URL, 'wanqing.wang/office-lab');
assert.ok(MONDAY_BRAND_LINE.includes('第 18 号'));
assert.equal(MONDAY_CAPTION_HASHTAGS.split(' ').length, 4);

for (const [index, scene] of SCENES.entries()) {
  const no = String(index + 1).padStart(2, '0');
  assert.ok(scene.code.startsWith(`POST ${no} · `), `第 ${index + 1} 幕编号格式不对：${scene.code}`);
  assert.ok(scene.tag.length >= 2 && scene.tag.length <= 6, `场景标签应短促：${scene.tag}`);
  assert.ok(scene.title.length >= 4 && scene.title.length <= 14, `场景标题长度不合规：${scene.title}`);
  assert.ok(scene.prompt.length >= 8 && scene.prompt.length <= 36, `场景铺垫长度不合规（${scene.prompt.length}）：${scene.prompt}`);
  assert.ok(DIM_KEYS.includes(scene.dimFocus), `dimFocus 非法：${scene.dimFocus}`);
  assert.equal(scene.options.length, OPTION_COUNT, `第 ${index + 1} 幕应有 4 个选项`);
  const texts = scene.options.map((option) => option.text);
  assert.equal(new Set(texts).size, OPTION_COUNT, `第 ${index + 1} 幕选项文案不应重复`);
  for (const option of scene.options) {
    assert.ok(option.text.length >= 4 && option.text.length <= 15, `选项超过 15 字（${option.text.length}）：${option.text}`);
    assert.ok(option.note.length >= 4 && option.note.length <= 18, `短评超过 18 字（${option.note.length}）：${option.note}`);
    assert.notEqual(option.note, option.text, `短评不应照抄选项：${option.note}`);
    assert.ok(Number.isInteger(option.delta) && option.delta >= -12 && option.delta <= 16, `开机评分增减异常：${option.delta}`);
    for (const key of DIM_KEYS) {
      const value = option.dims[key];
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 4, `维度 ${key} 取值应为 0–4：${value}`);
    }
  }
}

for (const vibe of VIBES) {
  assert.ok(vibe.verdict.length >= 10 && vibe.verdict.length <= 34, `判词长度不合规：${vibe.verdict}`);
  assert.ok(vibe.luckySlack.length >= 14 && vibe.luckySlack.length <= 34, `摸鱼提示长度不合规：${vibe.luckySlack}`);
  assert.ok(vibe.luckySlack.startsWith('本周幸运摸鱼：'), '摸鱼提示应以「本周幸运摸鱼：」开头');
}

/* ---------- 分档边界 ---------- */
assert.deepEqual(VIBE_BANDS, {
  ssd: { min: 70, max: 100 },
  coffee: { min: 56, max: 69 },
  bluescreen: { min: 44, max: 55 },
  sunday: { min: 30, max: 43 },
  offline: { min: 0, max: 29 },
});
assert.equal(vibeForScore(0), 'offline');
assert.equal(vibeForScore(29), 'offline');
assert.equal(vibeForScore(30), 'sunday');
assert.equal(vibeForScore(43), 'sunday');
assert.equal(vibeForScore(44), 'bluescreen');
assert.equal(vibeForScore(55), 'bluescreen');
assert.equal(vibeForScore(56), 'coffee');
assert.equal(vibeForScore(69), 'coffee');
assert.equal(vibeForScore(70), 'ssd');
assert.equal(vibeForScore(100), 'ssd');

/* ---------- 四维满分线与读数 ---------- */
for (const key of DIM_KEYS) {
  let sum = 0;
  for (const scene of SCENES) sum += Math.max(...scene.options.map((option) => option.dims[key]));
  assert.equal(DIM_CEILINGS[key], sum, `维度 ${key} 的满分线应等于 5 幕最高可得之和`);
  assert.ok(sum >= 8 && sum <= 20, `维度 ${key} 满分线异常：${sum}`);
}
const maxDims = { inertia: 0, caffeine: 0, warmup: 0, focus: 0 };
const minDims = { inertia: 99, caffeine: 99, warmup: 99, focus: 99 };
for (const scene of SCENES) {
  for (const key of DIM_KEYS) {
    const values = scene.options.map((option) => option.dims[key]);
    maxDims[key] += Math.max(...values);
    minDims[key] += Math.min(...values);
  }
}
const pctZero = dimsPercent({ inertia: 0, caffeine: 0, warmup: 0, focus: 0 });
assert.deepEqual(pctZero, { inertia: 0, caffeine: 0, warmup: 0, focus: 0 }, '全 0 维度读数应为 0');
const pctFull = dimsPercent({ ...DIM_CEILINGS });
assert.deepEqual(pctFull, { inertia: 100, caffeine: 100, warmup: 100, focus: 100 }, '满分维度读数应为 100');
for (const key of DIM_KEYS) {
  const p = dimsPercent({ ...maxDims })[key];
  assert.ok(p >= 0 && p <= 100, `维度读数越界：${key}=${p}`);
  void minDims;
}

/* ---------- 实时开机评分 / 进度条 / 回滚 ---------- */
assert.equal(START_SCORE, 40);
assert.equal(bootProgressFor(0), 0);
assert.equal(bootProgressFor(1), 20);
assert.equal(bootProgressFor(3), 60);
assert.equal(bootProgressFor(5), 100);
for (let n = 0; n <= SCENE_COUNT; n += 1) {
  assert.equal(bootProgressFor(n), Math.round((n / SCENE_COUNT) * 100));
}
assert.equal(BOOT_BAR.segments, 20);
assert.equal(BOOT_BAR.max, 100);

const emptyChoices = [null, null, null, null, null];
const liveZero = liveForChoices(emptyChoices, 0);
assert.equal(liveZero.score, START_SCORE, '未开始时实时评分应等于起点 40');
assert.equal(liveZero.answered, 0);

// 选到第 3 幕后返回上一题：回滚后实时读数必须与「前 2 幕」一致
const fullPicks = [2, 3, 1, 0, 2];
const rolledBack = [2, 3, null, null, null];
const livePrefix = liveForChoices(rolledBack, 2);
const expectedPrefix = liveForChoices([fullPicks[0], fullPicks[1], 0, 0, 0], 2);
assert.equal(livePrefix.score, expectedPrefix.score, '回滚到第 2 幕后实时评分应与前缀一致');
assert.equal(livePrefix.answered, 2, '回滚后已答幕数应为 2');
// 改选后（第 2 幕换一个选项）实时分数应与新前缀一致，不残留旧选项
const changed = [2, 0, 1, null, null];
const liveChanged = liveForChoices(changed, 3);
const liveChangedDirect = liveForChoices([2, 0, 1, 0, 0], 3);
assert.equal(liveChanged.score, liveChangedDirect.score, '改选后实时评分应基于新前缀');
assert.equal(liveChanged.answered, 3);
assert.equal(liveChanged.dims.inertia, liveChangedDirect.dims.inertia);
// 回滚回到第 1 幕（index 0）后：liveForChoices(choices, 0) 应回到起点
assert.equal(liveForChoices([null, null, null, null, null], 0).score, START_SCORE);
// 后续未答幕位残留旧值不影响前缀
assert.equal(liveForChoices([2, 3, 1, 0, 2], 2).score, liveForChoices([2, 3, 0, 0, 0], 2).score);
// sanitizePick
assert.equal(sanitizePick(-1), 0);
assert.equal(sanitizePick(9), 3);
assert.equal(sanitizePick(3), 3);
assert.equal(sanitizePick(Number.NaN), 0);

/* ---------- 穷举 4⁵ = 1024 条路径 ---------- */
const total = OPTION_COUNT ** SCENE_COUNT;
const counts = Object.fromEntries(VIBE_ORDER.map((id) => [id, 0]));
const serials = new Set();
const scoreRange = Object.fromEntries(VIBE_ORDER.map((id) => [id, { min: 101, max: -1 }]));
const dimRanges = Object.fromEntries(DIM_KEYS.map((key) => [key, { min: 101, max: -1 }]));
const examples = {};
let scoreMin = 101;
let scoreMax = -1;

for (let code = 0; code < total; code += 1) {
  let rest = code;
  const picks = [0, 0, 0, 0, 0];
  for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
    picks[i] = rest % OPTION_COUNT;
    rest = Math.floor(rest / OPTION_COUNT);
  }
  const score = scoreMondayVibe(picks);
  assert.ok(score.score >= 0 && score.score <= 100, `开机评分越界：${score.score}`);
  assert.equal(score.vibeId, vibeForScore(score.score), '开机状态应与分档一致');
  assert.equal(score.vibe.id, score.vibeId);
  assert.equal(score.serial, serialForPicks(picks));
  assert.match(score.serial, /^MV18-\d{4}$/);
  serials.add(score.serial);
  counts[score.vibeId] += 1;
  scoreMin = Math.min(scoreMin, score.score);
  scoreMax = Math.max(scoreMax, score.score);
  const range = scoreRange[score.vibeId];
  range.min = Math.min(range.min, score.score);
  range.max = Math.max(range.max, score.score);
  const pct = dimsPercent(score.dims);
  for (const key of DIM_KEYS) {
    assert.ok(pct[key] >= 0 && pct[key] <= 100, `维度读数越界：${key}=${pct[key]}`);
    dimRanges[key].min = Math.min(dimRanges[key].min, pct[key]);
    dimRanges[key].max = Math.max(dimRanges[key].max, pct[key]);
  }
  if (!examples[score.vibeId]) examples[score.vibeId] = { picks, serial: score.serial, score: score.score };
  // 实时评分与完整评分一致
  assert.equal(liveForChoices(picks, SCENE_COUNT).score, score.score, '完整 5 幕实时评分应等于最终评分');
}

assert.equal(serials.size, total, '1024 条路径的流水号应全部唯一');
assert.equal(serials.has('MV18-0001'), true);
assert.equal(serials.has('MV18-1024'), true);
assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), total, '5 档合计应等于 1024');

const rarity = rarityCounts();
let minShare = 1;
let maxShare = 0;
for (const id of VIBE_ORDER) {
  assert.equal(rarity[id], counts[id], `rarityCounts(${id}) 应与穷举一致`);
  const share = counts[id] / total;
  minShare = Math.min(minShare, share);
  maxShare = Math.max(maxShare, share);
  assert.ok(share >= 0.13, `开机状态 ${id} 占比 ${(share * 100).toFixed(1)}% 低于 13%`);
  assert.equal(rarityPercent(id), Math.round(share * 1000) / 10);
  assert.equal(formatRarity(id), `约 ${rarityPercent(id).toFixed(1)}% 同类`);
  assert.ok(rarityPercent(id) >= 13, `稀有度占比应 ≥ 13%：${id}`);
}

/* ---------- 双人开机合拍：15 组（含同型） ---------- */
assert.equal(DUO_MATCHES.length, 15, '应有 15 组双人开机合拍（含 5 组同型）');
const pairKeys = new Set();
let selfPairs = 0;
for (const match of DUO_MATCHES) {
  const key = [match.a, match.b].sort().join('|');
  assert.ok(!pairKeys.has(key), `双人合拍重复：${key}`);
  pairKeys.add(key);
  assert.ok(VIBE_ORDER.includes(match.a) && VIBE_ORDER.includes(match.b), '双人合拍应为合法开机状态');
  if (match.a === match.b) selfPairs += 1;
  assert.ok(match.score >= 40 && match.score <= 96, `默契度应在 40–96：${match.score}`);
  assert.ok(match.comment.length >= 10 && match.comment.length <= 26, `双人神评过长：${match.comment}`);
  assert.ok(match.tip.length >= 10 && match.tip.length <= 28, `双人提示过长：${match.tip}`);
  assert.equal(getDuoMatch(match.b, match.a).score, match.score, '双人合拍应顺序无关（对称）');
  assert.equal(getDuoMatch(match.a, match.b).label, matchLabelFor(match.score));
}
assert.equal(selfPairs, 5, '应有 5 组同型合拍');
assert.equal(pairKeys.size, 15, '15 组两两组合应无重复');
assert.equal(matchLabelFor(88), '天生同频');
assert.equal(matchLabelFor(87), '顺手搭子');
assert.equal(matchLabelFor(78), '顺手搭子');
assert.equal(matchLabelFor(77), '需要磨合');
assert.equal(matchLabelFor(64), '需要磨合');
assert.equal(matchLabelFor(63), '互相拖慢');

for (const id of VIBE_ORDER) {
  const buddy = buddyFor(id);
  const rival = rivalFor(id);
  assert.notEqual(buddy.vibe.id, id, '天选搭子不应是自己');
  assert.notEqual(rival.vibe.id, id, '天敌不应是自己');
  assert.ok(buddy.score > rival.score, `天选搭子默契应高于天敌：${id}`);
  assert.ok(buddy.score >= 78 && rival.score <= 68, `搭子/天敌强度不清晰：${id}`);
  assert.equal(buddy.label, matchLabelFor(buddy.score));
  assert.equal(rival.label, matchLabelFor(rival.score));
  assert.ok(buddy.comment.length >= 8 && rival.tip.length >= 8);
}

/* ---------- ?from= 邀请链接与配文 ---------- */
assert.equal(parseFromVibe('sunday'), 'sunday');
assert.equal(parseFromVibe(' OFFLINE '), 'offline');
assert.equal(parseFromVibe('unknown'), null);
assert.equal(parseFromVibe(null), null);
assert.equal(parseFromVibe(''), null);
assert.equal(buildInviteUrl('https://wanqing.wang', '/office-lab/', 'sunday'), 'https://wanqing.wang/office-lab/monday-vibe/?from=sunday');
assert.equal(buildInviteUrl('https://wanqing.wang/', '/office-lab', 'ssd'), 'https://wanqing.wang/office-lab/monday-vibe/?from=ssd');
assert.equal(buildInviteUrl('http://localhost:4321', '', 'offline'), 'http://localhost:4321/monday-vibe/?from=offline');

const sampleScore = scoreMondayVibe(fullPicks);
const caption = buildMondayVibeCaption({ score: sampleScore });
for (const must of [sampleScore.vibe.title, '/ 100', 'POST 自检', '睡眠惯性', '本周幸运摸鱼提示', '天选开机搭子', sampleScore.serial, MONDAY_SHARE_URL, MONDAY_CAPTION_HASHTAGS]) {
  assert.ok(caption.includes(must), `配文缺少内容：${must}`);
}
assert.ok(caption.includes(formatRarity(sampleScore.vibeId)), '配文应包含稀有度占比');
const duoCaption = buildMondayVibeCaption({ score: sampleScore, duo: { other: getVibe('coffee'), score: 80, label: '顺手搭子', comment: '神评', tip: '提示' } });
assert.ok(duoCaption.includes('双人开机合拍') && duoCaption.includes('咖啡驱动热启动') && duoCaption.includes('默契度 80%'));

/* ---------- 配色 / 原创徽章 / 扫码区几何 ---------- */
assert.equal(MONDAY_PALETTE.accent, '#1E3A8A', '第 18 号主题色应为 BIOS 深蓝 #1E3A8A');
assert.equal(MONDAY_PALETTE.neon, '#22C55E');
assert.equal(MONDAY_PALETTE.amber, '#F59E0B');
assert.equal(MONDAY_PALETTE.screen, '#081122');
assert.equal(MONDAY_PALETTE.canvasBg, '#050B16');
const otherAccents = SITE_CATALOG.filter((item) => item.slug !== 'monday-vibe').map((item) => item.accent.toUpperCase());
assert.ok(!otherAccents.includes('#1E3A8A'), 'BIOS 深蓝不应与其他测试主题色重复');
assert.equal(SCAN_BLOCK.grid, 9);
assert.equal(SCAN_BLOCK.finder, 3);
assert.equal(EMBLEM_GEOMETRY.size, 120);
const emblemDecorative = mondayEmblemSvg({ className: 'mv-emblem-svg' });
assert.ok(emblemDecorative.startsWith('<svg ') && emblemDecorative.includes('viewBox="0 0 120 120"'), '应生成原创 CRT 显示器徽章 SVG');
assert.ok(emblemDecorative.includes('aria-hidden="true"') && emblemDecorative.includes('class="mv-emblem-svg"'));
assert.ok((emblemDecorative.match(/<circle /g) || []).length >= 3, '徽章应包含双环 + 底座圆点');
assert.ok(emblemDecorative.includes('fill="#22C55E"'), '徽章应带荧光绿电源灯');
const emblemLabeled = mondayEmblemSvg({ label: '复古显示器' });
assert.ok(emblemLabeled.includes('role="img"') && emblemLabeled.includes('aria-label="复古显示器"'));

/* ---------- 跨测推荐轮换与目录校验 ---------- */
assert.equal(SITE_CATALOG.length, 21, '目录应登记 21 个测试');
const site = getSite('monday-vibe');
assert.ok(site, '目录应登记 monday-vibe');
assert.equal(site.title, '周一早晨开机体检');
assert.equal(site.category, '情绪续航', '第 18 号应归入情绪续航');
assert.equal(site.accent, '#1E3A8A');
assert.equal(site.accentInk, '#172B66');
assert.equal(site.accentSoft, '#E4EAF8');
assert.equal(site.specimen, 'bios', '第 18 号标本类型应为 bios');
assert.equal(site.isNew, true);
assert.ok(site.hook.length <= 18, '第 18 号 hook 不应过长');
assert.ok(site.cta.length <= 10, '第 18 号 cta 不应过长');
assert.equal(site.zoneLabel, '隔壁 · 周一开机自检室');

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
  getRecommendations('monday-vibe', 3).map((entry) => entry.slug),
  ['crazy-style', 'decision-lens', 'meeting-role'],
  'monday-vibe 应顺时针推荐到 crazy-style、decision-lens、meeting-role 等 3 个跨分类测试',
);
assert.equal(getRecommendations('unknown-slug', 3).length, 0, '未知 slug 应返回空推荐');
assert.equal(getRecommendations('monday-vibe', 2).length, 2, 'limit 参数应生效');

/* ---------- 页面、脚本与样式接线（防止 DOM / 脚本 id 漂移） ---------- */
const pageSource = readFileSync(new URL('../src/pages/monday-vibe.astro', import.meta.url), 'utf8');
const scriptSource = readFileSync(new URL('../src/scripts/monday-vibe.ts', import.meta.url), 'utf8');
const styleSource = readFileSync(new URL('../src/styles/monday-vibe.css', import.meta.url), 'utf8');
const libSource = readFileSync(new URL('../src/lib/monday-vibe.ts', import.meta.url), 'utf8');

for (const id of [
  'view-cover',
  'view-quiz',
  'view-result',
  'mv-start',
  'mv-quit',
  'mv-restart',
  'mv-cover-invite',
  'mv-boot-panel',
  'mv-boot-bar',
  'mv-val-pct',
  'mv-val-score',
  'mv-val-log',
  'mv-live-voice',
  'mv-current',
  'mv-stage',
  'mv-scene-code',
  'mv-scene-tag',
  'mv-scene-title',
  'mv-prompt',
  'mv-hint',
  'mv-fb-note',
  'mv-fb-text',
  'mv-back',
  'result-title',
  'mv-card',
  'mv-serial',
  'mv-date',
  'mv-score',
  'mv-badge',
  'mv-vibe-title',
  'mv-model',
  'mv-en',
  'mv-rarity',
  'mv-rarity-ticks',
  'mv-verdict',
  'mv-slack',
  'mv-buddy-name',
  'mv-buddy-score',
  'mv-rival-name',
  'mv-rival-score',
  'mv-duo',
  'mv-duo-line',
  'mv-duo-level',
  'mv-duo-score',
  'mv-duo-comment',
  'mv-duo-tip',
  'mv-legal',
  'mv-action-bar',
  'mv-download',
  'mv-download-label',
  'mv-invite',
  'mv-invite-label',
  'mv-copy',
  'mv-copy-label',
  'mv-toast',
  'mv-caption',
  'mv-poster-modal',
  'mv-poster-img',
  'mv-poster-meta',
  'mv-poster-download',
  'mv-tab-moments',
  'mv-tab-xhs',
]) {
  assert.ok(pageSource.includes(`id="${id}"`), `页面缺少 id="${id}"`);
}
for (const dyn of ['mv-opt-', 'mv-opt-text-', 'mv-dim-', 'mv-dim-bar-']) {
  assert.ok(pageSource.includes(`id={\`${dyn}`), `页面缺少动态 id 前缀：${dyn}`);
}
for (const anchor of [
  'BOOTING MONDAY',
  'POST BOOT SCREEN',
  '周一早晨开机体检',
  '本周幸运摸鱼提示',
  '天选开机搭子',
  '周一磨人天敌',
  '双人开机合拍报告',
  '测完顺手测隔壁',
  '朋友圈带码',
  '小红书纯净',
  'withBase',
]) {
  assert.ok(pageSource.includes(anchor), `页面缺少关键内容：${anchor}`);
}
assert.ok(pageSource.includes('{DISCLAIMER}') && pageSource.includes('{LEGAL_DISCLAIMER}'), '页面 DOM 应完整呈现免责声明');
assert.ok(pageSource.includes('{MONDAY_SCIENCE_NOTE}') && pageSource.includes('{MONDAY_RESULT_SCIENCE}'), '页面应展示科学依据与非专业声明');
assert.ok(pageSource.includes('mondayEmblemSvg'), '页面应内联原创 CRT 显示器徽章 SVG');
assert.ok(pageSource.includes('monday-vibe.css') && pageSource.includes("import '../scripts/monday-vibe'"), '页面应加载专属样式与脚本');
// 手机首屏：操作条（保存海报 / 合拍链接）在 DOM 中排在自检单之前
assert.ok(
  pageSource.indexOf('id="mv-action-bar"') < pageSource.indexOf('id="mv-card"'),
  '操作条应排在结果自检单之前，保证手机首屏可见存图入口',
);

for (const wiring of [
  'liveForChoices',
  'bootProgressFor',
  'scoreMondayVibe',
  'dimsPercent',
  'renderLive',
  'renderQuestion',
  'selectChoice',
  'skipAdvance',
  'goBack',
  'createMondayVibeExport',
  'buildMondayCaption',
  'payloadFromScore',
  'parseFromVibe',
  'triggerDownload',
  'copyText',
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
assert.ok(scriptSource.includes('/monday-vibe/?from='), '合拍链接应带 ?from= 且兼容 BASE_PATH');
assert.ok(scriptSource.includes("dataset.platform = variant.platform"), '双平台切换应回写当前平台');
assert.ok(libSource.includes('buildMondayVibeCaption') && libSource.includes('buildMondayCaption'), '导出模块应提供配文与一键复制配文');

assert.ok(
  styleSource.includes('--mv-accent: #1e3a8a') &&
    styleSource.includes('--mv-neon: #22c55e') &&
    styleSource.includes('--mv-amber: #f59e0b') &&
    styleSource.includes('--mv-screen: #081122'),
  '样式应使用 BIOS 深蓝 #1E3A8A / 荧光绿 #22C55E / 琥珀 #F59E0B / 屏 #081122',
);
assert.ok(styleSource.includes('tabular-nums'), '数字读数应使用 tabular-nums');
for (const match of styleSource.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)(px|rem)/g)) {
  const px = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  assert.ok(px >= 13, `样式出现 13px 以下的小字：font-size:${match[1]}${match[2]}（${px}px）`);
}
assert.ok(!styleSource.includes('transition: all'), '禁止 transition: all');
assert.ok(styleSource.includes("grid-template-areas:\n      'card bar'\n      'card rest'"), '桌面端结果页应为自检单 + 操作栏/配文双栏');
assert.ok(styleSource.includes("'bar'\n    'card'\n    'rest'"), '手机端结果页应把操作条排在自检单之前');
assert.ok(/min-height:\s*(48|50|52|54|56)px/.test(styleSource), '触控热区高度应 ≥ 48px');

// 导出 / 双平台模块静态核对（浏览器专用模块，不在 Node 里执行 Canvas）
assert.ok(libSource.includes('const MAX_BYTES = 350 * 1024'), '导出体积上限应为 350KB');
assert.ok(libSource.includes('朋友圈带码') && libSource.includes('小红书纯净'), '应提供朋友圈带码 / 小红书纯净双平台');
assert.ok(libSource.includes("toDataURL('image/png')"), '应导出高清 PNG');
assert.ok(libSource.includes("toDataURL('image/jpeg'") && libSource.includes('JPEG_FALLBACKS'), 'PNG 超限时应有高清 JPEG 回退，保证 ≤ 350KB');
assert.ok(libSource.includes('drawBrandScanBlock(') && libSource.includes('品牌扫码区'), '朋友圈版应纯前端绘制品牌扫码区（无外链）');
assert.ok(libSource.includes('MONDAY_BRAND_SHORT_URL') && libSource.includes('小红书纯净版'), '小红书版应展示极简短址');
assert.ok(!/qrcode|qr-code|api\.qrserver|chart\.googleapis/i.test(libSource), '扫码区不得依赖第三方二维码库或外链');
assert.ok(libSource.includes('工位研究所-周一开机自检单-'), '导出文件名应带「周一开机自检单」');
assert.ok(libSource.includes('splitLegal') && libSource.includes('LEGAL_DISCLAIMER'), 'Canvas 应绘制完整免责声明');
assert.ok(libSource.includes('const W = 900'), 'Canvas 逻辑宽应为 900');

const specimenSource = readFileSync(new URL('../src/components/SpecimenArt.astro', import.meta.url), 'utf8');
const specimenCss = readFileSync(new URL('../src/styles/specimen-art.css', import.meta.url), 'utf8');
assert.ok(specimenSource.includes("kind === 'bios'") && specimenSource.includes('mondayEmblemSvg'), '首页应接入 BIOS 自检单标本');
assert.ok(specimenCss.includes('.sa-bios'), '标本样式应包含 .sa-bios');

console.log('路径分布（共 1024 条）：');
for (const id of VIBE_ORDER) {
  const vibe = getVibe(id);
  const share = ((counts[id] / total) * 100).toFixed(1);
  console.log(
    `  ${vibe.model} ${vibe.title}  ${String(counts[id]).padStart(4)} 条 (${share}%)  评分 ${scoreRange[id].min}–${scoreRange[id].max}  示例：${examples[id].picks.join('')} · ${examples[id].serial}`,
  );
}
console.log(
  `四维读数区间：${DIM_KEYS.map((key) => `${DIM_LABELS[key]} ${dimRanges[key].min}–${dimRanges[key].max}`).join('，')}；开机评分区间 ${scoreMin}–${scoreMax}`,
);
console.log('跨测推荐：21 个测试各被推荐 2–4 次、全部跨分类、63 组推荐关系无重复。');
console.log(
  `校验通过：1024 条路径、5 种周一开机状态全部可达且分布均衡（最低 ${(minShare * 100).toFixed(1)}% / 最高 ${(maxShare * 100).toFixed(1)}%，均 ≥ 13%），开机进度条回滚、四维 POST 自检读数、双人开机合拍 15 组与免责声明合规。`,
);