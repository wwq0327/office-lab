/**
 * 工位研究所 · 全站统一客户端统计挂载脚本
 * ---------------------------------------------------------------------------
 * 在 BaseLayout 中全站引入一次，21 个测试页无需逐个改造：
 *  1) 自动感知「进入答题（start）→ 出结果（complete）」并调用 recordQuizPlay()，
 *     同一局只计一次，重启算新一局；
 *  2) 增强结果页底部跨测推荐：按「未测过优先 + 使用次数（热度）从高到低 + 尽量跨分类」
 *     动态渲染 3 张推荐卡，并同步展示「XX 人测过」；
 *  3) 配置了 PUBLIC_STATS_API 时自动拉取全网汇总并平滑刷新，未配置时零外网请求。
 */
import {
  formatPlayCount,
  getDisplayPlays,
  onUsageStatsChange,
  rankRecommendations,
  recordQuizPlay,
  refreshRemoteStats,
} from '../lib/usage-stats';
import type { SiteEntry } from '../data/catalog';

type Phase = 'cover' | 'quiz' | 'result';

const body = document.body;
const slug = body?.dataset.usageSlug ?? '';

if (slug) {
  const base = ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/').replace(/\/$/, '');

  /* ==================== 1. 答题阶段感知与真实计数 ==================== */

  let phase: Phase = 'cover';
  let roundStartRecorded = false;
  let roundCompleteRecorded = false;

  const isShown = (el: HTMLElement | null): boolean =>
    Boolean(el && !el.hidden && el.getClientRects().length > 0);

  const detectPhase = (): Phase => {
    const qzRoot = document.getElementById('quiz-app');
    if (qzRoot) {
      if (qzRoot.querySelector('.qz-result')) return 'result';
      if (qzRoot.querySelector('.qz-quiz')) return 'quiz';
      return 'cover';
    }
    const resultEl = document.getElementById('view-result');
    if (isShown(resultEl)) return 'result';
    const quizEl = document.getElementById('view-quiz');
    if (isShown(quizEl)) return 'quiz';
    return 'cover';
  };

  const handlePhase = (next: Phase): void => {
    const prev = phase;
    if (next === prev) return;
    phase = next;

    if (next === 'quiz') {
      if (prev !== 'quiz') {
        // 从封面或结果页重新进入答题 = 新的一局
        roundStartRecorded = false;
        roundCompleteRecorded = false;
      }
      if (!roundStartRecorded) {
        roundStartRecorded = true;
        recordQuizPlay(slug, 'start');
      }
      return;
    }

    if (next === 'result') {
      if (!roundCompleteRecorded) {
        roundCompleteRecorded = true;
        recordQuizPlay(slug, 'complete');
      }
      renderRecommendations();
      return;
    }

    // 回到封面：结束本局标记，下次进答题重新计一局
    roundStartRecorded = false;
    roundCompleteRecorded = false;
  };

  let checkScheduled = false;
  const scheduleCheck = (): void => {
    if (checkScheduled) return;
    checkScheduled = true;
    queueMicrotask(() => {
      checkScheduled = false;
      handlePhase(detectPhase());
    });
  };

  /* ==================== 2. 跨测推荐动态渲染 ==================== */

  const makeAnchor = (site: SiteEntry): HTMLAnchorElement => {
    const anchor = document.createElement('a');
    anchor.href = `${base}/${site.slug}/`;
    anchor.dataset.crossSlug = site.slug;
    anchor.style.setProperty('--zone', site.accent);
    anchor.style.setProperty('--zone-ink', site.accentInk);
    anchor.style.setProperty('--zone-deep', site.accentInk);
    anchor.style.setProperty('--zone-soft', site.accentSoft);
    return anchor;
  };

  const span = (className: string, text?: string): HTMLSpanElement => {
    const el = document.createElement('span');
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const buildCrossCard = (site: SiteEntry): HTMLAnchorElement => {
    const anchor = makeAnchor(site);
    anchor.className = 'cross-card';
    anchor.append(
      span('cross-zone', site.zoneLabel),
      span('cross-name', site.title),
      span('cross-line', `${site.hook}。`),
      span('cross-plays', formatPlayCount(getDisplayPlays(site.slug))),
    );
    const cta = span('cross-cta', `${site.cta} `);
    const arrow = span('', '→');
    arrow.setAttribute('aria-hidden', 'true');
    cta.append(arrow);
    anchor.append(cta);
    return anchor;
  };

  const buildQzCrossCard = (site: SiteEntry): HTMLAnchorElement => {
    const anchor = makeAnchor(site);
    anchor.className = 'qz-cross-card';

    const zone = span('qz-cross-zone', site.zoneLabel);
    const name = document.createElement('strong');
    name.className = 'qz-cross-name';
    name.textContent = site.title;
    const hook = span('qz-cross-hook', `${site.hook}。`);

    const meta = span('qz-cross-meta');
    const info = span('qz-cross-info');
    info.append(span('qz-cross-plays', formatPlayCount(getDisplayPlays(site.slug))));
    const dot = span('qz-cross-dot', '·');
    dot.setAttribute('aria-hidden', 'true');
    info.append(dot, span('qz-cross-duration', site.duration));
    const cta = span('qz-cross-cta', `${site.cta} `);
    const arrow = span('', '→');
    arrow.setAttribute('aria-hidden', 'true');
    cta.append(arrow);
    meta.append(info, cta);

    anchor.append(zone, name, hook, meta);
    return anchor;
  };

  const renderRecommendations = (): void => {
    const picks = rankRecommendations(slug, 3);

    const crossGrid = document.querySelector<HTMLElement>('.cross-grid');
    if (crossGrid) {
      crossGrid.replaceChildren(...picks.map((site) => buildCrossCard(site)));
    }

    const qzGrid = document.querySelector<HTMLElement>('.qz-cross-grid');
    if (qzGrid) {
      qzGrid.replaceChildren(...picks.map((site) => buildQzCrossCard(site)));
    }
  };

  /* ==================== 3. 启动：初检 + 监听 + 远端汇总 ==================== */

  const boot = (): void => {
    phase = detectPhase();

    const observer = new MutationObserver(() => {
      scheduleCheck();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden', 'class', 'style'],
    });

    // 初次进入若直接处于答题 / 结果态（极少数直达场景）也要正确计数
    if (phase === 'quiz' && !roundStartRecorded) {
      roundStartRecorded = true;
      recordQuizPlay(slug, 'start');
    } else if (phase === 'result' && !roundCompleteRecorded) {
      roundCompleteRecorded = true;
      recordQuizPlay(slug, 'complete');
    }

    // 返回已测页时也先把底部推荐按当前热度与未测优先重排
    renderRecommendations();

    // 远端汇总到达后刷新推荐卡人数与顺序（未配置 PUBLIC_STATS_API 时无任何请求）
    void refreshRemoteStats();
    onUsageStatsChange(() => {
      if (detectPhase() === 'result') renderRecommendations();
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}