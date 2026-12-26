import {
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  buddyFor,
  formatRarity,
  getSchool,
  gradeForScore,
  liveForChoices,
  parseFromSchool,
  rarityPercent,
  rivalFor,
  scoreCrazyStyle,
  type CrazyChoices,
  type CrazyPicks,
  type SchoolId,
} from '../lib/crazy-style-core';
import {
  POSTER_PLATFORM_LABELS,
  buildCrazyCaption,
  createCrazyStyleExport,
  formatCrazyDate,
  payloadFromScore,
  type CrazyPosterExport,
  type CrazyStyleExportPayload,
  type PosterPlatform,
} from '../lib/crazy-style';
import { copyText } from '../lib/clipboard';
import { triggerDownload } from '../lib/poster-preview';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollTop(smooth = false): void {
  window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant' });
}

const DEFAULT_HINT = '选第一反应，别替自己圆场。';
const DOWNLOAD_LABEL = '保存高清书签卡';
const COPY_LABEL = '复制配文 · 晒我的发疯流派';
const QUOTE_LABEL = '一键复制这句发疯金句';
const INVITE_LABEL = '再测一位搭子';

const inviter: SchoolId | null = parseFromSchool(new URLSearchParams(window.location.search).get('from'));

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('cs-start');
const quitBtn = el<HTMLButtonElement>('cs-quit');
const restartBtn = el<HTMLButtonElement>('cs-restart');
const coverInviteEl = el<HTMLElement>('cs-cover-invite');

/* ---------- 顶部「发疯文学正在连载」实时浓度条 ---------- */
const livePanel = el<HTMLElement>('cs-live-panel');
const liveBar = el<HTMLElement>('cs-live-bar');
const liveSegs = Array.from(liveBar.querySelectorAll<HTMLElement>('i'));
const valPct = el<HTMLElement>('cs-val-pct');
const valScore = el<HTMLElement>('cs-val-score');
const valLog = el<HTMLElement>('cs-val-log');
const liveVoice = el<HTMLElement>('cs-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('cs-current');
const stage = el<HTMLElement>('cs-stage');
const sceneCode = el<HTMLElement>('cs-scene-code');
const sceneTag = el<HTMLElement>('cs-scene-tag');
const sceneTitle = el<HTMLElement>('cs-scene-title');
const promptEl = el<HTMLElement>('cs-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLButtonElement>(`cs-opt-${idx}`));
const optionSurfaces = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`cs-opt-surface-${idx}`));
const optionVents = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`cs-opt-vent-${idx}`));
const hintEl = el<HTMLElement>('cs-hint');
const noteBtn = el<HTMLButtonElement>('cs-fb-note');
const noteText = el<HTMLElement>('cs-fb-text');
const backBtn = el<HTMLButtonElement>('cs-back');

/* ---------- 结果书签卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('cs-card');
const serialEl = el<HTMLElement>('cs-serial');
const dateEl = el<HTMLElement>('cs-date');
const scoreOutEl = el<HTMLElement>('cs-score');
const badgeEl = el<HTMLElement>('cs-badge');
const schoolTitleEl = el<HTMLElement>('cs-school-title');
const modelEl = el<HTMLElement>('cs-model');
const schoolLabelEl = el<HTMLElement>('cs-school-label');
const rarityEl = el<HTMLElement>('cs-rarity');
const rarityTicksEl = el<HTMLElement>('cs-rarity-ticks');
const rarityTicks = Array.from(rarityTicksEl.querySelectorAll<HTMLElement>('i'));
const verdictEl = el<HTMLElement>('cs-verdict');
const quoteEl = el<HTMLElement>('cs-quote');
const quoteAttrEl = el<HTMLElement>('cs-quote-attr');
const quoteSceneEl = el<HTMLElement>('cs-quote-scene');
const copyQuoteBtn = el<HTMLButtonElement>('cs-copy-quote');
const copyQuoteLabel = el<HTMLElement>('cs-copy-quote-label');
const copyQuoteQuickBtn = el<HTMLButtonElement>('cs-copy-quote-quick');
const copyQuoteQuickLabel = el<HTMLElement>('cs-copy-quote-quick-label');
const buddyNameEl = el<HTMLElement>('cs-buddy-name');
const buddyScoreEl = el<HTMLElement>('cs-buddy-score');
const rivalNameEl = el<HTMLElement>('cs-rival-name');
const rivalScoreEl = el<HTMLElement>('cs-rival-score');

const duoSection = el<HTMLElement>('cs-duo');
const duoLineEl = el<HTMLElement>('cs-duo-line');
const duoLevelEl = el<HTMLElement>('cs-duo-level');
const duoScoreEl = el<HTMLElement>('cs-duo-score');
const duoCommentEl = el<HTMLElement>('cs-duo-comment');
const duoTipEl = el<HTMLElement>('cs-duo-tip');

const downloadBtn = el<HTMLButtonElement>('cs-download');
const downloadLabel = el<HTMLElement>('cs-download-label');
const copyBtn = el<HTMLButtonElement>('cs-copy');
const copyLabel = el<HTMLElement>('cs-copy-label');
const inviteBtn = el<HTMLButtonElement>('cs-invite');
const inviteLabel = el<HTMLElement>('cs-invite-label');
const toastEl = el<HTMLElement>('cs-toast');
const captionEl = el<HTMLElement>('cs-caption');

/* ---------- 海报预览弹窗（双平台切换） ---------- */
const posterModal = el<HTMLElement>('cs-poster-modal');
const posterImg = el<HTMLImageElement>('cs-poster-img');
const posterMeta = el<HTMLElement>('cs-poster-meta');
const posterDownload = el<HTMLAnchorElement>('cs-poster-download');
const posterTabs = Array.from(posterModal.querySelectorAll<HTMLButtonElement>('.cs-poster-tab'));
const posterCloseBtns = Array.from(posterModal.querySelectorAll<HTMLElement>('[data-cs-poster-close]'));

let index = 0;
let choices: CrazyChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: CrazyStyleExportPayload | null = null;
let exporting = false;
let posterOpen = false;
let posterBusy = false;
let posterPlatform: PosterPlatform = 'moments';
let posterCache: Partial<Record<PosterPlatform, CrazyPosterExport>> = {};
let lastFocus: HTMLElement | null = null;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 顶部实时浓度条 ---------- */

function logFor(answered: number): string {
  if (answered === 0) return '连载 · 等待第一幕';
  if (answered >= SCENE_COUNT) return '连载 · 5 幕已完稿，正在付印';
  return `连载 · 已写完 ${answered} / ${SCENE_COUNT} 幕`;
}

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  const pct = live.progress;
  const litCount = live.answered;

  valPct.textContent = String(pct);
  liveBar.setAttribute('aria-valuenow', String(pct));
  valScore.textContent = String(live.score);
  valLog.textContent = logFor(live.answered);
  livePanel.dataset.stage = pct >= 100 ? 'done' : pct === 0 ? 'idle' : 'writing';
  liveSegs.forEach((seg, i) => seg.classList.toggle('is-on', i < litCount));

  liveVoice.textContent =
    voice ?? (live.answered === 0 ? '发疯文学连载 0%，等待第一幕' : `连载进度 ${pct}%，当前发疯浓度 ${live.score}`);
}

function pulseLive(): void {
  if (prefersReducedMotion()) return;
  livePanel.classList.remove('is-tick');
  void livePanel.offsetWidth;
  livePanel.classList.add('is-tick');
  const timer = window.setTimeout(() => livePanel.classList.remove('is-tick'), 340);
  timers.push(timer);
}

/* ---------- 题目渲染 ---------- */

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  stepCurrent.textContent = String(index + 1);
  stage.classList.remove('is-entering');

  const scene = SCENES[index];
  const prev = choices[index];

  sceneCode.textContent = scene.code;
  sceneTag.textContent = scene.tag;
  sceneTitle.textContent = scene.title;
  promptEl.textContent = scene.prompt;

  optionButtons.forEach((btn, idx) => {
    const option = scene.options[idx];
    const isPrev = prev === idx;
    optionSurfaces[idx].textContent = option.surface;
    optionVents[idx].textContent = `（${option.vent}）`;
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `${String.fromCharCode(65 + idx)}：${option.surface}（内心：${option.vent}）${isPrev ? '，上次选择，可改选' : ''}`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent = prev === null ? DEFAULT_HINT : `上次选了 ${String.fromCharCode(65 + prev)} · 点任意选项可改选`;
  noteBtn.hidden = true;
  noteBtn.classList.remove('is-show');
  noteText.textContent = '';
  backBtn.disabled = index === 0;

  renderLive(index);
}

function startQuiz(): void {
  clearTimers();
  advanceFn = null;
  choices = Array<number | null>(SCENE_COUNT).fill(null);
  index = 0;
  locked = false;
  current = null;
  posterCache = {};
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  advanceFn = null;
  choices = Array<number | null>(SCENE_COUNT).fill(null);
  index = 0;
  locked = false;
  stage.classList.remove('is-entering');
  renderLive(0);
  showView('cover');
  scrollTop();
}

/* ---------- 选择、文学批注过渡与返回上一题 ---------- */

function selectChoice(level: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_COUNT) return;
  const i = index;
  const option = SCENES[i]?.options[level];
  if (!option) return;

  locked = true;
  choices[i] = level;
  for (let k = i + 1; k < SCENE_COUNT; k += 1) choices[k] = null;

  optionButtons.forEach((btn, idx) => {
    btn.disabled = true;
    btn.classList.remove('is-prev');
    btn.classList.toggle('is-picked', idx === level);
    btn.classList.toggle('is-out', idx !== level);
    btn.setAttribute('aria-pressed', idx === level ? 'true' : 'false');
  });

  hintEl.hidden = true;
  noteText.textContent = option.note;
  noteBtn.hidden = false;
  noteBtn.classList.remove('is-show');
  void noteBtn.offsetWidth;
  noteBtn.classList.add('is-show');
  backBtn.disabled = i === 0;

  const nextLive = liveForChoices(choices, i + 1);
  renderLive(i + 1, `${option.note}。连载进度 ${nextLive.progress}%，当前发疯浓度 ${nextLive.score}`);
  pulseLive();

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 560 : 900;
  const next = i + 1;

  advanceFn = () => {
    if (next >= SCENE_COUNT) {
      finish();
      return;
    }
    locked = false;
    renderQuestion(next);
    if (window.scrollY > 4) scrollTop();
    if (!reduced) {
      stage.classList.add('is-entering');
      const inTimer = window.setTimeout(() => stage.classList.remove('is-entering'), 220);
      timers.push(inTimer);
    }
  };

  const timer = window.setTimeout(() => {
    const fn = advanceFn;
    advanceFn = null;
    fn?.();
  }, feedbackMs);
  timers.push(timer);
}

function skipAdvance(): void {
  if (!advanceFn) return;
  const fn = advanceFn;
  advanceFn = null;
  clearTimers();
  fn();
}

function goBack(): void {
  if (viewQuiz.hidden || index === 0) return;
  clearTimers();
  advanceFn = null;
  locked = false;
  stage.classList.remove('is-entering');
  choices[index] = null;
  for (let k = index + 1; k < SCENE_COUNT; k += 1) choices[k] = null;
  renderQuestion(index - 1);
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderRarityTicks(id: SchoolId): void {
  const lit = Math.max(1, Math.min(5, Math.round((25 - rarityPercent(id)) / 1.6)));
  rarityTicks.forEach((tick, i) => tick.classList.toggle('is-on', i < lit));
}

function renderResult(payload: CrazyStyleExportPayload): void {
  const { score, duo } = payload;
  const school = getSchool(score.schoolId);
  const buddy = buddyFor(score.schoolId);
  const rival = rivalFor(score.schoolId);

  cardEl.setAttribute('aria-label', `职场发疯语录书签卡：${school.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = payload.date;
  scoreOutEl.textContent = String(score.score);
  badgeEl.textContent = gradeForScore(score.score);
  schoolTitleEl.textContent = school.title;
  modelEl.textContent = school.model;
  schoolLabelEl.textContent = school.schoolLabel;
  rarityEl.textContent = formatRarity(score.schoolId);
  renderRarityTicks(score.schoolId);
  verdictEl.textContent = school.verdict;
  quoteEl.textContent = `“${school.quote}”`;
  quoteAttrEl.textContent = `—— ${school.title} · 口头禅“${school.signature.replace(/^“|”$/g, '')}”`;
  quoteSceneEl.textContent = `适合场景：${school.quoteScene}`;
  buddyNameEl.textContent = buddy.school.title;
  buddyScoreEl.textContent = `合拍 ${buddy.score}% · ${buddy.label}`;
  rivalNameEl.textContent = rival.school.title;
  rivalScoreEl.textContent = `默契 ${rival.score}% · ${rival.label}`;

  if (duo) {
    duoSection.hidden = false;
    duoLineEl.textContent = `你 · ${school.title} × 对方 · ${duo.other.title}`;
    duoLevelEl.textContent = `${duo.label} · 双人发疯默契度`;
    duoScoreEl.textContent = String(duo.score);
    duoCommentEl.textContent = duo.comment;
    duoTipEl.textContent = duo.tip;
  } else {
    duoSection.hidden = true;
    duoLineEl.textContent = '';
    duoLevelEl.textContent = '';
    duoScoreEl.textContent = '';
    duoCommentEl.textContent = '';
    duoTipEl.textContent = '';
  }

  captionEl.textContent = buildCrazyCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  copyQuoteLabel.textContent = QUOTE_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
  posterCache = {};
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: CrazyPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  current = payloadFromScore(scoreCrazyStyle(picks), formatCrazyDate(new Date()), inviter);
  renderResult(current);
  showView('result');
  scrollTop();
  resultTitle.focus({ preventScroll: true });
}

/* ---------- 事件 ---------- */

startBtn.addEventListener('click', startQuiz);
quitBtn.addEventListener('click', quitToCover);
restartBtn.addEventListener('click', startQuiz);
backBtn.addEventListener('click', goBack);

optionButtons.forEach((btn, idx) => btn.addEventListener('click', () => selectChoice(idx)));

noteBtn.addEventListener('click', () => {
  if (!viewQuiz.hidden && locked) skipAdvance();
});

document.addEventListener('keydown', (event) => {
  if (posterOpen) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePoster();
    }
    return;
  }
  if (event.key === 'Backspace' || event.key === 'ArrowLeft') {
    if (!viewQuiz.hidden && !backBtn.disabled) {
      event.preventDefault();
      goBack();
    }
    return;
  }
  if (event.key === 'Escape' && !viewQuiz.hidden) {
    event.preventDefault();
    quitToCover();
    return;
  }
  if (viewQuiz.hidden || locked) return;
  if (['1', '2', '3', '4'].includes(event.key)) {
    event.preventDefault();
    selectChoice(Number(event.key) - 1);
    return;
  }
  const letterIndex = ['a', 'b', 'c', 'd'].indexOf(event.key.toLowerCase());
  if (letterIndex >= 0) {
    event.preventDefault();
    selectChoice(letterIndex);
  }
});

function showToast(message: string): void {
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
    toastTimer = null;
  }, 3200);
}

/* ---------- 海报导出与双平台预览弹窗 ---------- */

function applyPoster(variant: CrazyPosterExport): void {
  posterPlatform = variant.platform;
  posterImg.src = variant.dataUrl;
  posterImg.alt = `职场发疯语录书签卡海报 · ${POSTER_PLATFORM_LABELS[variant.platform]}`;
  posterImg.dataset.platform = variant.platform;
  posterImg.dataset.bytes = String(variant.bytes);
  posterDownload.href = variant.dataUrl;
  posterDownload.download = variant.filename;
  const kb = Math.max(1, Math.round(variant.bytes / 1024));
  posterMeta.textContent = `当前：${POSTER_PLATFORM_LABELS[variant.platform]} · 约 ${kb} KB · ${variant.width}×${variant.height} · 长按图片保存`;
  posterModal.dataset.platform = variant.platform;
  posterModal.dataset.bytes = String(variant.bytes);
  posterTabs.forEach((tab) => {
    const active = tab.dataset.platform === variant.platform;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

async function ensurePoster(platform: PosterPlatform): Promise<CrazyPosterExport> {
  if (!current) throw new Error('结果尚未生成');
  const cached = posterCache[platform];
  if (cached) return cached;
  const variant = await createCrazyStyleExport(current, platform);
  posterCache[platform] = variant;
  return variant;
}

async function openPoster(platform: PosterPlatform): Promise<void> {
  if (posterBusy) return;
  posterBusy = true;
  try {
    const variant = await ensurePoster(platform);
    applyPoster(variant);
    if (!posterOpen) {
      lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      posterModal.hidden = false;
      posterOpen = true;
      document.body.style.overflow = 'hidden';
    }
    posterModal.querySelector<HTMLElement>('.cs-poster-close')?.focus();
  } catch (error) {
    console.error('发疯书签卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    posterBusy = false;
  }
}

function closePoster(): void {
  if (!posterOpen) return;
  posterOpen = false;
  posterModal.hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  lastFocus = null;
}

posterCloseBtns.forEach((node) =>
  node.addEventListener('click', (event) => {
    event.preventDefault();
    closePoster();
  }),
);

posterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const platform = tab.dataset.platform as PosterPlatform | undefined;
    if (!platform || (platform === posterPlatform && posterModal.dataset.platform === platform)) return;
    void openPoster(platform);
  });
});

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在生成书签卡…';
  try {
    const variant = await ensurePoster('moments');
    triggerDownload(variant.dataUrl, variant.filename);
    await openPoster('moments');
  } catch (error) {
    console.error('发疯书签卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildCrazyCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的发疯流派');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

async function copyQuote(labelEl?: HTMLElement | null): Promise<void> {
  if (!current) return;
  const school = getSchool(current.score.schoolId);
  const ok = await copyText(school.quote);
  if (ok) {
    copyQuoteLabel.textContent = '金句已复制 ✓';
    if (labelEl) labelEl.textContent = '金句已复制 ✓';
    showToast('金句到手，去发朋友圈');
  } else {
    showToast('复制被拦了，长按金句手动复制吧');
  }
  window.setTimeout(() => {
    copyQuoteLabel.textContent = QUOTE_LABEL;
    if (labelEl) labelEl.textContent = '一键复制发疯金句';
  }, 2000);
}

copyQuoteBtn.addEventListener('click', () => {
  void copyQuote(copyQuoteLabel);
});

copyQuoteQuickBtn.addEventListener('click', () => {
  void copyQuote(copyQuoteQuickLabel);
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = `${window.location.origin}${basePath.replace(/\/$/, '')}/crazy-style/?from=${current.score.schoolId}`;
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁双人发疯合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
});

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${getSchool(inviter).title}」发来的双人发疯邀请 · 测完自动解锁双人发疯合拍`;
}

renderLive(0);
renderQuestion(0);