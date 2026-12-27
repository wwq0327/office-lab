#!/usr/bin/env node
/**
 * 校验统一使用统计与热度引擎（src/lib/usage-stats.ts）：
 *  1) catalog 全部 21 个测试均配置 basePlays / order，层次 S > A > B 且数值自然不整齐；
 *  2) 本机计数增量：start / complete 写入 localStorage、同一次游玩展示只 +1、已测标记正确；
 *  3) 展示人数格式化 formatPlayCount（千分位 / k+）与边界值；
 *  4) sortCatalog 三种模式：default 保持原序、popular 按真实热度降序、newest 按上线顺序降序；
 *  5) rankRecommendations：未测过优先 + 使用次数从高到低 + 尽量跨分类 + 不推荐自己；
 *  6) 预留全球统计后端 PUBLIC_STATS_API：未配置零请求；配置后自动拉取汇总 / 上报 / 平滑合并。
 *
 * 运行：node scripts/verify-usage-stats.mjs
 */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Node 直接运行 TS 时补齐无扩展名相对导入（usage-stats.ts → ../data/catalog）
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts') && !specifier.endsWith('.js')) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});

/* ---------- 浏览器环境桩：localStorage + fetch ---------- */
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => void store.set(key, String(value)),
  removeItem: (key) => void store.delete(key),
  clear: () => store.clear(),
};

const fetchCalls = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  fetchCalls.push({ url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null });
  if (String(url).endsWith('/stats')) {
    return {
      ok: true,
      json: async () => ({
        counts: { 'work-badge': 5200, 'banwei-lab': 1200, 'boss-decoder': 900 },
      }),
    };
  }
  return { ok: true, json: async () => ({ ok: true }) };
};

const catalog = await import('../src/data/catalog.ts');
const usage = await import('../src/lib/usage-stats.ts');
const { SITE_CATALOG, getSite } = catalog;
const {
  USAGE_STORAGE_KEY,
  configureUsageApiForTests,
  formatPlayCount,
  getDisplayPlays,
  getLocalIncrements,
  getLocalRecord,
  getUsageApiBase,
  hasCompletedQuiz,
  hasStartedQuiz,
  rankRecommendations,
  recordQuizPlay,
  refreshRemoteStats,
  resetUsageRuntimeForTests,
  sortCatalog,
} = usage;

const resetAll = () => {
  store.clear();
  resetUsageRuntimeForTests();
  configureUsageApiForTests(null);
  fetchCalls.length = 0;
};

/* ==================== 1. catalog 初始基数与上线顺序 ==================== */
assert.equal(SITE_CATALOG.length, 21, 'catalog 应包含 21 个测试');
const slugs = SITE_CATALOG.map((site) => site.slug);
assert.equal(new Set(slugs).size, 21, 'slug 不应重复');

for (const site of SITE_CATALOG) {
  assert.ok(Number.isInteger(site.basePlays) && site.basePlays >= 100, `${site.slug} basePlays 应为合理正整数`);
  assert.ok(Number.isInteger(site.order) && site.order >= 1 && site.order <= 21, `${site.slug} order 应在 1–21`);
}
const orders = SITE_CATALOG.map((site) => site.order).sort((a, b) => a - b);
assert.deepEqual(orders, Array.from({ length: 21 }, (_, i) => i + 1), '上线顺序 order 应为 1..21 全排列');
const baseSet = new Set(SITE_CATALOG.map((site) => site.basePlays));
assert.equal(baseSet.size, 21, 'basePlays 应互不相同，保证排序稳定可预期');

const byTier = (tier) => SITE_CATALOG.filter((site) => site.tier === tier);
const sPlays = byTier('S').map((s) => s.basePlays);
const aPlays = byTier('A').map((s) => s.basePlays);
const bPlays = byTier('B').map((s) => s.basePlays);
assert.ok(Math.min(...sPlays) > Math.max(...aPlays), 'S 级初始热度应整体高于 A 级');
assert.ok(Math.min(...aPlays) > Math.max(...bPlays), 'A 级初始热度应整体高于 B 级');
assert.ok(Math.max(...SITE_CATALOG.map((s) => s.basePlays)) < 5000, '初始基数应自然克制，不出现假兮兮的 10 万+');
assert.ok(
  SITE_CATALOG.some((site) => site.basePlays % 100 !== 0),
  '初始基数应自然不整齐（不能清一色整百）',
);
const latest = sortCatalog(SITE_CATALOG, 'newest')[0];
assert.equal(latest.slug, 'meeting-role', '最新上线应为第 21 号会议室存活角色图鉴');
assert.equal(sortCatalog(SITE_CATALOG, 'newest').at(-1).slug, 'boss-decoder', '最早上线应为第 01 号老板话术听译器');

/* ==================== 2. formatPlayCount ==================== */
assert.equal(formatPlayCount(0), '0 人测过');
assert.equal(formatPlayCount(7), '7 人测过');
assert.equal(formatPlayCount(999), '999 人测过');
assert.equal(formatPlayCount(1000), '1,000 人测过');
assert.equal(formatPlayCount(1846), '1,846 人测过');
assert.equal(formatPlayCount(1999), '1,999 人测过');
assert.equal(formatPlayCount(2000), '2.0k+ 人测过');
assert.equal(formatPlayCount(2500), '2.5k+ 人测过');
assert.equal(formatPlayCount(9999), '9.9k+ 人测过');
assert.equal(formatPlayCount(10000), '10.0k+ 人测过');
assert.equal(formatPlayCount(12345), '12.3k+ 人测过');
assert.equal(formatPlayCount(18400), '18.4k+ 人测过');
assert.equal(formatPlayCount(1846.9), '1,846 人测过');
assert.equal(formatPlayCount(-5), '0 人测过');
assert.equal(formatPlayCount(Number.NaN), '0 人测过');
assert.equal(formatPlayCount(Number.POSITIVE_INFINITY), '0 人测过');

/* ==================== 3. 本机计数增量与持久化 ==================== */
resetAll();
assert.equal(getUsageApiBase(), '', '未配置 PUBLIC_STATS_API 时后端地址应为空');
await refreshRemoteStats();
assert.equal(fetchCalls.length, 0, '未配置 PUBLIC_STATS_API 时应零外网请求');

const workBadge = getSite('work-badge');
assert.equal(getDisplayPlays('work-badge'), workBadge.basePlays, '初始展示人数应等于 basePlays');
assert.equal(hasCompletedQuiz('work-badge'), false, '初始不应标记已测');
assert.equal(getLocalIncrements('work-badge'), 0);

// 非法 slug 不写入
assert.equal(recordQuizPlay('not-a-real-slug', 'start'), null, '未知 slug 不应记账');
assert.equal(store.has(USAGE_STORAGE_KEY), false, '未知 slug 不应触发持久化');

// 开测 +1（进入答题）
const afterStart = recordQuizPlay('work-badge', 'start');
assert.equal(afterStart.starts, 1);
assert.equal(afterStart.completions, 0);
assert.ok(!Number.isNaN(Date.parse(afterStart.lastPlayedAt)), 'lastPlayedAt 应为合法时间');
assert.equal(hasStartedQuiz('work-badge'), true);
assert.equal(hasCompletedQuiz('work-badge'), false, '仅开测不应标已测');
assert.equal(getDisplayPlays('work-badge'), workBadge.basePlays + 1, '开测后展示人数应 +1');
assert.equal(getLocalIncrements('work-badge'), 1);

// 本地持久化结构正确
const saved = JSON.parse(store.get(USAGE_STORAGE_KEY));
assert.equal(saved.version, 1);
assert.equal(saved.records['work-badge'].starts, 1);
assert.equal(saved.records['work-badge'].completions, 0);

// 完测：completions +1、标已测，但同一局展示人数仍然只 +1（不会一局 +2）
const afterComplete = recordQuizPlay('work-badge', 'complete');
assert.equal(afterComplete.starts, 1);
assert.equal(afterComplete.completions, 1);
assert.equal(hasCompletedQuiz('work-badge'), true, '完测后应标记已测');
assert.equal(getDisplayPlays('work-badge'), workBadge.basePlays + 1, '同一局完成不应重复增加展示人数');
assert.equal(JSON.parse(store.get(USAGE_STORAGE_KEY)).records['work-badge'].completions, 1);

// 第二局：重新开测 + 完测 → +2
recordQuizPlay('work-badge', 'start');
recordQuizPlay('work-badge', 'complete');
assert.equal(getLocalRecord('work-badge').starts, 2);
assert.equal(getLocalRecord('work-badge').completions, 2);
assert.equal(getDisplayPlays('work-badge'), workBadge.basePlays + 2, '第二局应再 +1');
assert.equal(getLocalIncrements('work-badge'), 2);
assert.equal(fetchCalls.length, 0, '本地模式全程零请求');

// 极少数仅记录到 complete 的情况：展示人数仍应 +1
assert.equal(recordQuizPlay('chill-index', 'complete').completions, 1);
assert.equal(getDisplayPlays('chill-index'), getSite('chill-index').basePlays + 1);
assert.equal(hasCompletedQuiz('chill-index'), true);

// 损坏的 localStorage 不应抛错（模拟刷新后内存态为空，仅存在损坏存储）
resetUsageRuntimeForTests();
store.set(USAGE_STORAGE_KEY, '{not json');
assert.equal(hasCompletedQuiz('work-badge'), false, '损坏存储应安全回退为未测状态');
assert.equal(getLocalIncrements('work-badge'), 0, '损坏存储应安全回退为空状态');
const recovered = recordQuizPlay('work-badge', 'start');
assert.equal(recovered.starts, 1);
assert.equal(recovered.completions, 0);
assert.equal(getLocalIncrements('work-badge'), 1, '损坏存储后可重新正常记账');

/* ==================== 4. sortCatalog 三种排序模式 ==================== */
resetAll();
const source = SITE_CATALOG.slice();
const defaultSorted = sortCatalog(SITE_CATALOG, 'default');
assert.deepEqual(defaultSorted.map((s) => s.slug), slugs, 'default 应保持传入顺序');
assert.notEqual(defaultSorted, SITE_CATALOG, 'sortCatalog 应返回新数组');

const popular0 = sortCatalog(SITE_CATALOG, 'popular');
const popular0Plays = popular0.map((s) => getDisplayPlays(s.slug));
for (let i = 1; i < popular0Plays.length; i += 1) {
  assert.ok(popular0Plays[i - 1] >= popular0Plays[i], 'popular 应按展示人数降序');
}
assert.notDeepEqual(popular0.map((s) => s.slug), slugs, 'popular 初始顺序应与默认编排存在差异（真实热度驱动）');

const newest = sortCatalog(SITE_CATALOG, 'newest');
for (let i = 1; i < newest.length; i += 1) {
  assert.ok(newest[i - 1].order > newest[i].order, 'newest 应按上线顺序从新到旧');
}

// 真实本机计数参与排序：给 salary-ratio 刷 500 次开测，应超过同层及部分其它测试
for (let i = 0; i < 500; i += 1) recordQuizPlay('salary-ratio', 'start');
assert.equal(getDisplayPlays('salary-ratio'), getSite('salary-ratio').basePlays + 500);
const popularAfterBoost = sortCatalog(SITE_CATALOG, 'popular');
assert.equal(popularAfterBoost[0].slug, 'work-badge', '仍应低于 S 级头牌');
const sortedPlays = popularAfterBoost.map((s) => getDisplayPlays(s.slug));
for (let i = 1; i < sortedPlays.length; i += 1) {
  assert.ok(sortedPlays[i - 1] >= sortedPlays[i], '本地计数增加后 popular 仍严格按实时人数降序');
}
const boostedRank = popularAfterBoost.findIndex((s) => s.slug === 'salary-ratio');
assert.ok(boostedRank < popular0.findIndex((s) => s.slug === 'salary-ratio'), '本机累计 +500 后排名应真实上升');
assert.ok(
  popularAfterBoost.some((s, idx) => idx > 0 && getDisplayPlays(s.slug) < getDisplayPlays('salary-ratio')),
  '被提升测试应排在若干更低热度测试之前',
);

/* ==================== 5. rankRecommendations 跨测热度推荐 ==================== */
resetAll();
const topUnplayedByCategory = (currentSlug, excludeSlugs) => {
  const current = getSite(currentSlug);
  const out = {};
  for (const category of catalog.CATEGORIES) {
    if (category === current.category) continue;
    const candidates = SITE_CATALOG.filter(
      (site) => site.category === category && site.slug !== currentSlug && !excludeSlugs.has(site.slug),
    ).sort((a, b) => getDisplayPlays(b.slug) - getDisplayPlays(a.slug));
    out[category] = candidates[0];
  }
  return out;
};

// 5a. 全新状态下：每个测试都应推荐 3 个互不重复、跨分类、且是各自分类里最热的未测测试
for (const site of SITE_CATALOG) {
  const recs = rankRecommendations(site.slug, 3);
  assert.equal(recs.length, 3, `${site.slug} 应推荐 3 个测试`);
  assert.equal(new Set(recs.map((r) => r.slug)).size, 3, `${site.slug} 推荐不应重复`);
  assert.ok(recs.every((r) => r.slug !== site.slug), `${site.slug} 不应推荐自己`);
  assert.ok(recs.every((r) => r.category !== site.category), `${site.slug} 的 3 个推荐应全部跨分类`);
  const expected = Object.values(topUnplayedByCategory(site.slug, new Set()))
    .filter(Boolean)
    .sort((a, b) => getDisplayPlays(b.slug) - getDisplayPlays(a.slug))
    .map((s) => s.slug);
  assert.deepEqual(recs.map((r) => r.slug), expected, `${site.slug} 应推荐 3 个其它分类中各自最热的测试`);
}

// 5b. 完成 banwei-lab（情绪续航头牌）与 company-fit（天赋搞钱）后：
//     boss-decoder 的推荐必须排除已测完的两款，优先推未测过的最高热度
recordQuizPlay('banwei-lab', 'complete');
recordQuizPlay('company-fit', 'complete');
const bossRecs = rankRecommendations('boss-decoder', 3);
assert.deepEqual(
  bossRecs.map((r) => r.slug),
  ['crazy-style', 'monday-vibe', 'salary-ratio'],
  '已测完的 banwei-lab / company-fit 应被排除，改推各自分类中未测且最热的测试',
);
assert.ok(!bossRecs.some((r) => r.slug === 'banwei-lab' || r.slug === 'company-fit'));
assert.ok(hasCompletedQuiz('banwei-lab') && hasCompletedQuiz('company-fit'));

// 5c. banwei-lab 自身结果页：应排除 company-fit（天赋搞钱已测），推荐 work-badge / crazy-style / salary-ratio
assert.deepEqual(
  rankRecommendations('banwei-lab', 3).map((r) => r.slug),
  ['work-badge', 'crazy-style', 'salary-ratio'],
);

// 5d. 本机给 monday-vibe 累加 300 次（1108 + 300 > 1384），它应超过 crazy-style 成为当前最热跨分类推荐
for (let i = 0; i < 300; i += 1) recordQuizPlay('monday-vibe', 'start');
assert.equal(rankRecommendations('boss-decoder', 3)[0].slug, 'monday-vibe', '本机真实计数应推动热度排名上升');

// 5e. 已测完绝大多数测试时：未测过的仍优先，不足 3 个时用已测过的按热度补位，且仍尽量跨分类
resetAll();
const allExceptTwo = slugs.filter((slug) => !['boss-decoder', 'banwei-lab', 'company-fit'].includes(slug));
for (const slug of allExceptTwo) recordQuizPlay(slug, 'complete');
const sparseRecs = rankRecommendations('boss-decoder', 3);
assert.equal(sparseRecs.length, 3);
assert.equal(new Set(sparseRecs.map((r) => r.slug)).size, 3);
assert.ok(sparseRecs.every((r) => r.slug !== 'boss-decoder'));
const unplayedFirst = sparseRecs.slice(0, 2).map((r) => r.slug).sort();
assert.deepEqual(unplayedFirst, ['banwei-lab', 'company-fit'], '未测过的 2 个测试应排在最前');
assert.ok(
  sparseRecs.every((r) => r.category !== '职场生存'),
  '即使补位已测过的测试，也应尽量跨分类（不推当前分类）',
);
assert.ok(hasCompletedQuiz(sparseRecs[2].slug), '第 3 个补位应来自已测过测试中热度最高者');

// 5f. limit 边界
assert.deepEqual(rankRecommendations('boss-decoder', 0), []);
assert.equal(rankRecommendations('unknown-slug', 3).length, 3, '未知当前测试也应返回 3 个推荐');
assert.equal(rankRecommendations('work-badge', 50).length, 20, 'limit 超过候选池时最多返回其余 20 个测试');

/* ==================== 6. PUBLIC_STATS_API 预留扩展口 ==================== */
resetAll();
configureUsageApiForTests('https://stats.example.test/');
assert.equal(getUsageApiBase(), 'https://stats.example.test', 'API 地址应去掉末尾斜杠');

const beforeRemote = getDisplayPlays('work-badge');
assert.equal(beforeRemote, getSite('work-badge').basePlays, '拉取前展示本地值');

await refreshRemoteStats();
assert.equal(fetchCalls.length, 1, '配置后应自动拉取一次全网汇总');
assert.equal(fetchCalls[0].url, 'https://stats.example.test/stats');
assert.equal(fetchCalls[0].method, 'GET');
assert.equal(getDisplayPlays('work-badge'), 5200, '远端汇总高于本地时应采用远端值');
assert.equal(
  getDisplayPlays('banwei-lab'),
  getSite('banwei-lab').basePlays,
  '远端值低于本地基数时不应让数字回退（取较大值平滑合并）',
);
assert.equal(getDisplayPlays('boss-decoder'), 900, '远端占比更高的测试显示远端值');
assert.equal(getDisplayPlays('office-animal'), getSite('office-animal').basePlays, '远端未返回的测试保持本地值');

// 本地新玩一局：若远端尚未刷新，至少保证本地 +1 不被远端旧值吞掉
recordQuizPlay('work-badge', 'start');
await Promise.resolve();
const postCall = fetchCalls.find((call) => call.method === 'POST');
assert.ok(postCall, '开测应 best-effort 上报 /play');
assert.equal(postCall.url, 'https://stats.example.test/play');
assert.equal(postCall.body.slug, 'work-badge');
assert.equal(postCall.body.event, 'start');
assert.equal(typeof postCall.body.ts, 'number');
assert.equal(getDisplayPlays('work-badge'), 5200, '远端 5200 仍高于本地基数 +1，取较大值');

// 远端统计到达后，排序应即时采用新热度：boss-decoder 被抬到 900 后应超过同层 894 的 boundary-shield 等
resetAll();
configureUsageApiForTests('https://stats.example.test');
await refreshRemoteStats();
const remotePopular = sortCatalog(SITE_CATALOG, 'popular');
assert.ok(
  remotePopular.findIndex((s) => s.slug === 'boss-decoder') <
    remotePopular.findIndex((s) => s.slug === 'salary-ratio'),
  '远端热度应参与 popular 排序',
);

// 关闭配置后恢复零请求
resetAll();
assert.equal(getUsageApiBase(), '');
await refreshRemoteStats();
assert.equal(fetchCalls.length, 0, '关闭 PUBLIC_STATS_API 后应恢复零外网请求');

globalThis.fetch = originalFetch;
console.log(
  '校验通过：21 测 basePlays/order 层次健康；本机计数（开测/完测）与已测标记正确；formatPlayCount 边界完整；sortCatalog（default/popular/newest）与 rankRecommendations（未测优先+热度+跨分类）全部通过；PUBLIC_STATS_API 未配置零请求、配置后可拉取/上报/平滑合并。',
);