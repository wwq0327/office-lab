/**
 * 工位研究所 · 统一使用统计与热度引擎
 * ---------------------------------------------------------------------------
 * 纯静态零故障设计：
 *  - 默认 100% 本地运行（localStorage），不发起任何外网请求，大陆 / 微信内秒开；
 *  - 显示热度 = basePlays（catalog 初始基数）+ 本机真实开测 / 完测增量；
 *  - 预留可选环境变量 PUBLIC_STATS_API（如 https://stats.example.com）：
 *      配置后自动 GET `${api}/stats` 拉取全网汇总计数（形如 { "counts": { slug: number } }
 *      或直接 { slug: number }），每次开测 / 完测再 best-effort POST `${api}/play`
 *      上报 { slug, event, ts }；接口不可用时静默回退为纯本地计数，绝不影响答题。
 *  - 未配置 PUBLIC_STATS_API 时零网络请求。
 */
import { SITE_CATALOG, getSite, type SiteEntry } from '../data/catalog';

export type SortMode = 'default' | 'popular' | 'newest';

export type QuizPlayEvent = 'start' | 'complete';

export interface UsageRecord {
  /** 本机真实开测次数（进入答题即 +1） */
  starts: number;
  /** 本机真实完测次数（出结果即 +1） */
  completions: number;
  /** 最后游玩时间（ISO 字符串） */
  lastPlayedAt: string;
}

export interface UsageStatsState {
  version: 1;
  records: Record<string, UsageRecord>;
}

export const USAGE_STORAGE_KEY = 'office-lab:usage-stats:v1';
/** 统计数据变化（本机记录 / 远端汇总到达）时在 window 上派发的事件 */
export const USAGE_STATS_EVENT = 'office-lab:usage-stats-updated';

const listeners = new Set<() => void>();
let memoryState: UsageStatsState = createEmptyState();
let remoteCounts: Record<string, number> = {};
let remoteInFlight: Promise<void> | null = null;
let remoteApiOverride: string | null = null;

function createEmptyState(): UsageStatsState {
  return { version: 1, records: {} };
}

function toSafeCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

function sanitizeRecord(raw: unknown): UsageRecord {
  if (!raw || typeof raw !== 'object') {
    return { starts: 0, completions: 0, lastPlayedAt: '' };
  }
  const item = raw as Partial<Record<keyof UsageRecord, unknown>>;
  return {
    starts: toSafeCount(item.starts),
    completions: toSafeCount(item.completions),
    lastPlayedAt: typeof item.lastPlayedAt === 'string' ? item.lastPlayedAt : '',
  };
}

function parseState(raw: string): UsageStatsState | null {
  try {
    const parsed = JSON.parse(raw) as { records?: Record<string, unknown> } | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.records || typeof parsed.records !== 'object') {
      return null;
    }
    const records: Record<string, UsageRecord> = {};
    for (const [slug, value] of Object.entries(parsed.records)) {
      if (!slug) continue;
      records[slug] = sanitizeRecord(value);
    }
    return { version: 1, records };
  } catch {
    return null;
  }
}

function readState(): UsageStatsState {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(USAGE_STORAGE_KEY);
      if (raw) {
        const parsed = parseState(raw);
        if (parsed) return parsed;
      }
    }
  } catch {
    /* 隐私模式 / 存储被禁用时走内存兜底 */
  }
  return {
    version: 1,
    records: Object.fromEntries(
      Object.entries(memoryState.records).map(([slug, rec]) => [slug, { ...rec }]),
    ),
  };
}

function writeState(state: UsageStatsState): void {
  memoryState = {
    version: 1,
    records: Object.fromEntries(
      Object.entries(state.records).map(([slug, rec]) => [slug, { ...rec }]),
    ),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    /* 写入失败保留内存态，不阻塞答题 */
  }
}

function emitChange(): void {
  if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(USAGE_STATS_EVENT));
  }
}

/** 预留的全球统计后端地址；未配置返回空字符串（零外网请求） */
export function getUsageApiBase(): string {
  if (remoteApiOverride !== null) return remoteApiOverride;
  let env: Record<string, string | undefined> = {};
  try {
    env = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}) as Record<
      string,
      string | undefined
    >;
  } catch {
    env = {};
  }
  const raw = typeof env.PUBLIC_STATS_API === 'string' ? env.PUBLIC_STATS_API.trim() : '';
  return raw.replace(/\/+$/, '');
}

/** 测试辅助：显式指定 / 关闭远端 API（不影响构建期 PUBLIC_STATS_API） */
export function configureUsageApiForTests(apiBase: string | null): void {
  remoteApiOverride = apiBase === null ? null : apiBase.replace(/\/+$/, '');
}

/** 测试辅助：清空内存态与远端快照（不清 localStorage，由测试自行管理） */
export function resetUsageRuntimeForTests(): void {
  memoryState = createEmptyState();
  remoteCounts = {};
  remoteInFlight = null;
  listeners.clear();
}

function normalizeRemotePayload(payload: unknown): Record<string, number> | null {
  if (!payload || typeof payload !== 'object') return null;
  const source = payload as { counts?: unknown };
  const table = source.counts && typeof source.counts === 'object' ? source.counts : payload;
  if (!table || typeof table !== 'object' || Array.isArray(table)) return null;
  const out: Record<string, number> = {};
  let accepted = 0;
  for (const [slug, value] of Object.entries(table as Record<string, unknown>)) {
    if (!slug) continue;
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n) || n < 0) continue;
    out[slug] = Math.floor(n);
    accepted += 1;
  }
  return accepted > 0 ? out : null;
}

/**
 * 配置了 PUBLIC_STATS_API 时异步拉取全网汇总计数并平滑合并；
 * 未配置时立即返回，不发任何请求。
 */
export function refreshRemoteStats(): Promise<void> {
  const api = getUsageApiBase();
  if (!api || typeof fetch !== 'function') return Promise.resolve();
  if (remoteInFlight) return remoteInFlight;
  remoteInFlight = (async () => {
    try {
      const res = await fetch(`${api}/stats`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data: unknown = await res.json();
      const counts = normalizeRemotePayload(data);
      if (counts) {
        remoteCounts = { ...remoteCounts, ...counts };
        emitChange();
      }
    } catch {
      /* 后端不可达时静默降级为本地计数 */
    } finally {
      remoteInFlight = null;
    }
  })();
  return remoteInFlight;
}

function reportRemotePlay(slug: string, event: QuizPlayEvent): void {
  const api = getUsageApiBase();
  if (!api || typeof fetch !== 'function') return;
  try {
    const request = fetch(`${api}/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, event, ts: Date.now() }),
      keepalive: true,
    });
    if (request && typeof request.catch === 'function') request.catch(() => {});
  } catch {
    /* 上报失败不影响本地记录 */
  }
}

/** 本机记录（只读副本） */
export function getLocalRecord(slug: string): UsageRecord {
  const state = readState();
  return { ...(state.records[slug] ?? { starts: 0, completions: 0, lastPlayedAt: '' }) };
}

/** 本机真实增量：开测与完测取较大值，保证同一次游玩只 +1，且完测一定计入 */
export function getLocalIncrements(slug: string): number {
  const record = getLocalRecord(slug);
  return Math.max(record.starts, record.completions);
}

/**
 * 记录一次真实游玩事件并持久化到 localStorage：
 *  - 'start'：进入答题即 starts +1，并标记本机玩过；
 *  - 'complete'：出结果即 completions +1，并标记「已测」。
 */
export function recordQuizPlay(slug: string, event: QuizPlayEvent = 'start'): UsageRecord | null {
  if (!slug || !getSite(slug)) return null;
  const state = readState();
  const prev = state.records[slug] ?? { starts: 0, completions: 0, lastPlayedAt: '' };
  const next: UsageRecord = {
    starts: prev.starts + (event === 'start' ? 1 : 0),
    completions: prev.completions + (event === 'complete' ? 1 : 0),
    lastPlayedAt: new Date().toISOString(),
  };
  state.records[slug] = next;
  writeState(state);
  reportRemotePlay(slug, event);
  emitChange();
  return { ...next };
}

/**
 * 展示用「XX 人测过」人数：
 *  - 默认 = basePlays + 本机增量；
 *  - 配置 PUBLIC_STATS_API 且已拿到该 slug 的远端汇总值时，取远端值与本地值较大者
 *    （远端为全网总量，下限保护保证自己刚测完的 +1 立即可见、数字不回退）。
 */
export function getDisplayPlays(slug: string): number {
  const base = getSite(slug)?.basePlays ?? 0;
  const localTotal = base + getLocalIncrements(slug);
  const remote = remoteCounts[slug];
  if (typeof remote === 'number' && Number.isFinite(remote)) {
    return Math.max(localTotal, Math.floor(remote));
  }
  return localTotal;
}

/** 千分位整数格式化（不依赖运行环境 locale） */
function formatThousands(value: number): string {
  return String(Math.max(0, Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 人数文案：1,846 人测过 / 2.5k+ 人测过
 * 2000 以下保留千分位精确数（真实可核），2000 及以上用向下取整的 k+ 约数，避免假大空的大数字。
 */
export const PLAY_COUNT_COMPACT_THRESHOLD = 2000;

export function formatPlayCount(n: number): string {
  const safe = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  if (safe >= PLAY_COUNT_COMPACT_THRESHOLD) {
    const k = Math.floor(safe / 100) / 10;
    return `${k.toFixed(1)}k+ 人测过`;
  }
  return `${formatThousands(safe)} 人测过`;
}

/** 本机是否已经测完过该测试 */
export function hasCompletedQuiz(slug: string): boolean {
  return getLocalRecord(slug).completions > 0;
}

/** 本机是否已经开测过（用于兼容旧逻辑） */
export function hasStartedQuiz(slug: string): boolean {
  return getLocalRecord(slug).starts > 0;
}

/** 本机已测完的 slug 列表 */
export function getCompletedSlugs(): string[] {
  const state = readState();
  return Object.keys(state.records).filter((slug) => (state.records[slug]?.completions ?? 0) > 0);
}

/**
 * 目录排序（纯函数，不修改入参）：
 *  - 'default'：保持传入顺序（首页金字塔默认编排）；
 *  - 'popular'：按 getDisplayPlays 从高到低，平局按 basePlays / order / slug 稳定兜底；
 *  - 'newest'：按上线顺序 order 从新到旧。
 */
export function sortCatalog(items: readonly SiteEntry[], mode: SortMode = 'default'): SiteEntry[] {
  const list = items.slice();
  if (mode === 'default') return list;
  if (mode === 'newest') {
    return list.sort(
      (a, b) =>
        b.order - a.order ||
        b.basePlays - a.basePlays ||
        a.slug.localeCompare(b.slug),
    );
  }
  return list.sort(
    (a, b) =>
      getDisplayPlays(b.slug) - getDisplayPlays(a.slug) ||
      b.basePlays - a.basePlays ||
      b.order - a.order ||
      a.slug.localeCompare(b.slug),
  );
}

/**
 * 跨测推荐动态排序（纯函数）：
 *  1) 未测过优先（本机已测完的排到后面 / 不足 3 个时才补位）；
 *  2) 使用次数（热度）从高到低；
 *  3) 尽量跨分类：优先从当前测试未覆盖的分类里挑最热的一款，凑满 3 个不同分类。
 */
export function rankRecommendations(currentSlug: string, limit = 3): SiteEntry[] {
  if (limit <= 0) return [];
  const current = getSite(currentSlug);
  const pool = SITE_CATALOG.filter((site) => site.slug !== currentSlug);
  const unplayed = pool.filter((site) => !hasCompletedQuiz(site.slug));
  const played = pool.filter((site) => hasCompletedQuiz(site.slug));

  const picked: SiteEntry[] = [];
  const usedCategories = new Set<string>(current ? [current.category] : []);
  const currentCategory = current?.category ?? '';

  const pickFrom = (source: SiteEntry[], count: number): void => {
    const remaining = source
      .slice()
      .sort(
        (a, b) =>
          getDisplayPlays(b.slug) - getDisplayPlays(a.slug) ||
          b.basePlays - a.basePlays ||
          b.order - a.order ||
          a.slug.localeCompare(b.slug),
      );
    while (picked.length < limit && remaining.length > 0 && count > 0) {
      // 第一优先：跨当前分类，且是尚未推荐过的分类里最热的
      let index = remaining.findIndex((site) => site.category !== currentCategory && !usedCategories.has(site.category));
      // 第二优先：至少跨当前分类，热度最高
      if (index < 0) index = remaining.findIndex((site) => site.category !== currentCategory);
      // 兜底：任意未测过的按热度最高
      if (index < 0) index = 0;
      const [site] = remaining.splice(index, 1);
      picked.push(site);
      usedCategories.add(site.category);
      count -= 1;
    }
  };

  pickFrom(unplayed, limit);
  if (picked.length < limit) pickFrom(played, limit - picked.length);
  return picked;
}

/** 订阅统计数据变化（本机记录变化或远端汇总到达）；返回取消订阅函数 */
export function onUsageStatsChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (): void => {
    try {
      listener();
    } catch {
      /* ignore */
    }
  };
  listeners.add(handler);
  window.addEventListener(USAGE_STATS_EVENT, handler);
  return () => {
    listeners.delete(handler);
    window.removeEventListener(USAGE_STATS_EVENT, handler);
  };
}