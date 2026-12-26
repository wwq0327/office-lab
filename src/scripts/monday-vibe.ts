import {
  DIM_KEYS,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  bootProgressFor,
  buddyFor,
  dimsPercent,
  formatRarity,
  getVibe,
  liveForChoices,
  parseFromVibe,
  rarityPercent,
  rivalFor,
  scoreMondayVibe,
  type VibeChoices,
  type VibeId,
  type VibePicks,
} from '../lib/monday-vibe-core';
import {
  POSTER_PLATFORM_LABELS,
  buildMondayCaption,
  createMondayVibeExport,
  formatMondayDate,
  payloadFromScore,
  type MondayPosterExport,
  type MondayVibeExportPayload,
  type PosterPlatform,
} from '../lib/monday-vibe';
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

const DEFAULT_HINT = '选第一反应，别想太久。';
const DOWNLOAD_LABEL = '保存高清海报';
const COPY_LABEL = '复制配文 · 晒我的开机速度';
const INVITE_LABEL = '合拍链接';

const inviter: VibeId | null = parseFromVibe(new URLSearchParams(window.location.search).get('from'));

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('mv-start');
const quitBtn = el<HTMLButtonElement>('mv-quit');
const restartBtn = el<HTMLButtonElement>('mv-restart');
const coverInviteEl = el<HTMLElement>('mv-cover-invite');

/* ---------- 顶部复古开机进度条 BOOTING MONDAY... ---------- */
const bootPanel = el<HTMLElement>('mv-boot-panel');
const bootBar = el<HTMLElement>('mv-boot-bar');
const bootSegs = Array.from(bootBar.querySelectorAll<HTMLElement>('i'));
const valPct = el<HTMLElement>('mv-val-pct');
const valScore = el<HTMLElement>('mv-val-score');
const valLog = el<HTMLElement>('mv-val-log');
const liveVoice = el<HTMLElement>('mv-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('mv-current');
const stage = el<HTMLElement>('mv-stage');
const sceneCode = el<HTMLElement>('mv-scene-code');
const sceneTag = el<HTMLElement>('mv-scene-tag');
const sceneTitle = el<HTMLElement>('mv-scene-title');
const promptEl = el<HTMLElement>('mv-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLButtonElement>(`mv-opt-${idx}`));
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`mv-opt-text-${idx}`));
const hintEl = el<HTMLElement>('mv-hint');
const noteBtn = el<HTMLButtonElement>('mv-fb-note');
const noteText = el<HTMLElement>('mv-fb-text');
const backBtn = el<HTMLButtonElement>('mv-back');

/* ---------- 结果自检单 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('mv-card');
const serialEl = el<HTMLElement>('mv-serial');
const dateEl = el<HTMLElement>('mv-date');
const scoreOutEl = el<HTMLElement>('mv-score');
const badgeEl = el<HTMLElement>('mv-badge');
const vibeTitleEl = el<HTMLElement>('mv-vibe-title');
const modelEl = el<HTMLElement>('mv-model');
const enEl = el<HTMLElement>('mv-en');
const rarityEl = el<HTMLElement>('mv-rarity');
const rarityTicksEl = el<HTMLElement>('mv-rarity-ticks');
const rarityTicks = Array.from(rarityTicksEl.querySelectorAll<HTMLElement>('i'));
const dimEls = Object.fromEntries(DIM_KEYS.map((key) => [key, el<HTMLElement>(`mv-dim-${key}`)])) as Record<
  (typeof DIM_KEYS)[number],
  HTMLElement
>;
const dimBarEls = Object.fromEntries(
  DIM_KEYS.map((key) => [key, el<HTMLElement>(`mv-dim-bar-${key}`)]),
) as Record<(typeof DIM_KEYS)[number], HTMLElement>;
const verdictEl = el<HTMLElement>('mv-verdict');
const slackEl = el<HTMLElement>('mv-slack');
const buddyNameEl = el<HTMLElement>('mv-buddy-name');
const buddyScoreEl = el<HTMLElement>('mv-buddy-score');
const rivalNameEl = el<HTMLElement>('mv-rival-name');
const rivalScoreEl = el<HTMLElement>('mv-rival-score');

const duoSection = el<HTMLElement>('mv-duo');
const duoLineEl = el<HTMLElement>('mv-duo-line');
const duoLevelEl = el<HTMLElement>('mv-duo-level');
const duoScoreEl = el<HTMLElement>('mv-duo-score');
const duoCommentEl = el<HTMLElement>('mv-duo-comment');
const duoTipEl = el<HTMLElement>('mv-duo-tip');

const downloadBtn = el<HTMLButtonElement>('mv-download');
const downloadLabel = el<HTMLElement>('mv-download-label');
const copyBtn = el<HTMLButtonElement>('mv-copy');
const copyLabel = el<HTMLElement>('mv-copy-label');
const inviteBtn = el<HTMLButtonElement>('mv-invite');
const inviteLabel = el<HTMLElement>('mv-invite-label');
const toastEl = el<HTMLElement>('mv-toast');
const captionEl = el<HTMLElement>('mv-caption');

/* ---------- 海报预览弹窗（双平台切换） ---------- */
const posterModal = el<HTMLElement>('mv-poster-modal');
const posterImg = el<HTMLImageElement>('mv-poster-img');
const posterMeta = el<HTMLElement>('mv-poster-meta');
const posterDownload = el<HTMLAnchorElement>('mv-poster-download');
const posterTabs = Array.from(posterModal.querySelectorAll<HTMLButtonElement>('.mv-poster-tab'));
const posterCloseBtns = Array.from(posterModal.querySelectorAll<HTMLElement>('[data-mv-poster-close]'));

let index = 0;
let choices: VibeChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: MondayVibeExportPayload | null = null;
let exporting = false;
let posterOpen = false;
let posterBusy = false;
let posterPlatform: PosterPlatform = 'moments';
let posterCache: Partial<Record<PosterPlatform, MondayPosterExport>> = {};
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

/* ---------- 顶部开机进度条 + 实时开机评分 ---------- */

function logFor(answered: number): string {
  if (answered === 0) return 'POST · 等待开机键';
  if (answered >= SCENE_COUNT) return 'POST · 自检完成，正在进入桌面';
  return `POST · 已检测 ${answered} / ${SCENE_COUNT} 项`;
}

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  const pct = bootProgressFor(live.answered);
  const litCount = Math.round((pct / 100) * bootSegs.length);

  valPct.textContent = String(pct);
  bootBar.setAttribute('aria-valuenow', String(pct));
  valScore.textContent = String(live.score);
  valLog.textContent = logFor(live.answered);
  bootPanel.dataset.stage = pct >= 100 ? 'done' : pct === 0 ? 'idle' : 'booting';
  bootSegs.forEach((seg, i) => seg.classList.toggle('is-on', i < litCount));

  liveVoice.textContent =
    voice ?? (live.answered === 0 ? '开机进度 0%，等待开始自检' : `开机进度 ${pct}%，当前开机评分 ${live.score}`);
}

function pulseBoot(): void {
  if (prefersReducedMotion()) return;
  bootPanel.classList.remove('is-tick');
  void bootPanel.offsetWidth;
  bootPanel.classList.add('is-tick');
  const timer = window.setTimeout(() => bootPanel.classList.remove('is-tick'), 320);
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
    optionTexts[idx].textContent = option.text;
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `${String.fromCharCode(65 + idx)}：${option.text}${isPrev ? '，上次选择，可改选' : ''}`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent =
    prev === null ? DEFAULT_HINT : `上次选了 ${String.fromCharCode(65 + prev)} · 点任意选项可改选`;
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

/* ---------- 选择、短评过渡与返回上一题 ---------- */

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

  const nextScore = liveForChoices(choices, i + 1).score;
  renderLive(i + 1, `${option.note}。开机进度 ${bootProgressFor(i + 1)}%，当前开机评分 ${nextScore}`);
  pulseBoot();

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

function renderRarityTicks(id: VibeId): void {
  const lit = Math.max(1, Math.min(5, Math.round((25 - rarityPercent(id)) / 1.6)));
  rarityTicks.forEach((tick, i) => tick.classList.toggle('is-on', i < lit));
}

function renderResult(payload: MondayVibeExportPayload): void {
  const { score, duo } = payload;
  const { vibe, dims } = score;
  const pct = dimsPercent(dims);
  const buddy = buddyFor(vibe.id);
  const rival = rivalFor(vibe.id);

  cardEl.setAttribute('aria-label', `复古 BIOS 开机自检单：${vibe.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = payload.date;
  scoreOutEl.textContent = String(score.score);
  badgeEl.textContent = vibe.postCode;
  badgeEl.classList.toggle('is-warn', vibe.id !== 'ssd' && vibe.id !== 'coffee');
  vibeTitleEl.textContent = vibe.title;
  modelEl.textContent = vibe.model;
  enEl.textContent = vibe.en;
  rarityEl.textContent = formatRarity(vibe.id);
  renderRarityTicks(vibe.id);
  for (const key of DIM_KEYS) {
    dimEls[key].textContent = String(pct[key]);
    dimBarEls[key].style.width = `${pct[key]}%`;
  }
  verdictEl.textContent = vibe.verdict;
  slackEl.textContent = vibe.luckySlack;
  buddyNameEl.textContent = buddy.vibe.title;
  buddyScoreEl.textContent = `合拍默契 ${buddy.score}%`;
  rivalNameEl.textContent = rival.vibe.title;
  rivalScoreEl.textContent = `默契 ${rival.score}%`;

  if (duo) {
    duoSection.hidden = false;
    duoLineEl.textContent = `你 · ${vibe.title} × 对方 · ${duo.other.title}`;
    duoLevelEl.textContent = `${duo.label} · 双人开机默契度`;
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

  captionEl.textContent = buildMondayCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
  posterCache = {};
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: VibePicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  current = payloadFromScore(scoreMondayVibe(picks), formatMondayDate(new Date()), inviter);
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

function applyPoster(variant: MondayPosterExport): void {
  posterPlatform = variant.platform;
  posterImg.src = variant.dataUrl;
  posterImg.alt = `周一开机自检单海报 · ${POSTER_PLATFORM_LABELS[variant.platform]}`;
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

async function ensurePoster(platform: PosterPlatform): Promise<MondayPosterExport> {
  if (!current) throw new Error('结果尚未生成');
  const cached = posterCache[platform];
  if (cached) return cached;
  const variant = await createMondayVibeExport(current, platform);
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
    posterModal.querySelector<HTMLElement>('.mv-poster-close')?.focus();
  } catch (error) {
    console.error('周一开机自检单导出失败', error);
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
    if (!platform || platform === posterPlatform && posterModal.dataset.platform === platform) return;
    void openPoster(platform);
  });
});

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在生成自检单…';
  try {
    const variant = await ensurePoster('moments');
    triggerDownload(variant.dataUrl, variant.filename);
    await openPoster('moments');
  } catch (error) {
    console.error('周一开机自检单导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildMondayCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的周一开机速度');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = `${window.location.origin}${basePath.replace(/\/$/, '')}/monday-vibe/?from=${current.score.vibeId}`;
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁双人开机合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
});

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${getVibe(inviter).title}」发来的双人开机邀请 · 测完自动解锁双人开机合拍`;
}

renderLive(0);
renderQuestion(0);