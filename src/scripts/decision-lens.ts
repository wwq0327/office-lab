import {
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  buddyFor,
  formatRarity,
  getType,
  liveForChoices,
  parseFromType,
  rarityPercent,
  rivalFor,
  scoreDecisionLens,
  type DecisionChoices,
  type DecisionPicks,
  type DecisionTypeId,
} from '../lib/decision-lens-core';
import {
  POSTER_PLATFORM_LABELS,
  buildDecisionCaption,
  createDecisionLensExport,
  formatDecisionDate,
  payloadFromScore,
  type DecisionLensExportPayload,
  type DecisionPosterExport,
  type PosterPlatform,
} from '../lib/decision-lens';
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
const DEFAULT_FOCUS = '双核对焦 · 等待第一幕';
const DOWNLOAD_LABEL = '保存高清海报';
const COPY_LABEL = '复制配文 · 晒我的决策人格';
const INVITE_LABEL = '合拍链接';

const inviter: DecisionTypeId | null = parseFromType(new URLSearchParams(window.location.search).get('from'));

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('dl-start');
const quitBtn = el<HTMLButtonElement>('dl-quit');
const restartBtn = el<HTMLButtonElement>('dl-restart');
const coverInviteEl = el<HTMLElement>('dl-cover-invite');

/* ---------- 顶部实时光学焦距校准仪 ---------- */
const calibrator = el<HTMLElement>('dl-calibrator');
const calNeedle = el<HTMLElement>('dl-cal-needle');
const valIntuition = el<HTMLElement>('dl-val-intuition');
const valRational = el<HTMLElement>('dl-val-rational');
const valFocus = el<HTMLElement>('dl-val-focus');
const calBarIntuition = el<HTMLElement>('dl-cal-bar-intuition');
const calBarRational = el<HTMLElement>('dl-cal-bar-rational');
const liveVoice = el<HTMLElement>('dl-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('dl-current');
const stage = el<HTMLElement>('dl-stage');
const sceneCode = el<HTMLElement>('dl-scene-code');
const sceneTag = el<HTMLElement>('dl-scene-tag');
const sceneTitle = el<HTMLElement>('dl-scene-title');
const promptEl = el<HTMLElement>('dl-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLButtonElement>(`dl-opt-${idx}`));
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`dl-opt-text-${idx}`));
const optionScales = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`dl-opt-scale-${idx}`));
const hintEl = el<HTMLElement>('dl-hint');
const noteBtn = el<HTMLButtonElement>('dl-fb-note');
const noteText = el<HTMLElement>('dl-fb-text');
const backBtn = el<HTMLButtonElement>('dl-back');

/* ---------- 结果报告卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('dl-card');
const serialEl = el<HTMLElement>('dl-serial');
const dateEl = el<HTMLElement>('dl-date');
const ratioIntuitionEl = el<HTMLElement>('dl-ratio-intuition');
const ratioRationalEl = el<HTMLElement>('dl-ratio-rational');
const focusBadgeEl = el<HTMLElement>('dl-focus-badge');
const typeTitleEl = el<HTMLElement>('dl-type-title');
const modelEl = el<HTMLElement>('dl-model');
const enEl = el<HTMLElement>('dl-en');
const lensCodeEl = el<HTMLElement>('dl-lens-code');
const rarityEl = el<HTMLElement>('dl-rarity');
const rarityTicksEl = el<HTMLElement>('dl-rarity-ticks');
const rarityTicks = Array.from(rarityTicksEl.querySelectorAll<HTMLElement>('i'));
const countIntuitionEl = el<HTMLElement>('dl-count-intuition');
const countDualEl = el<HTMLElement>('dl-count-dual');
const countRationalEl = el<HTMLElement>('dl-count-rational');
const segIntuition = el<HTMLElement>('dl-seg-intuition');
const segDual = el<HTMLElement>('dl-seg-dual');
const segRational = el<HTMLElement>('dl-seg-rational');
const verdictEl = el<HTMLElement>('dl-verdict');
const blindSpotEl = el<HTMLElement>('dl-blindspot');
const checklistEl = el<HTMLElement>('dl-checklist');
const buddyNameEl = el<HTMLElement>('dl-buddy-name');
const buddyScoreEl = el<HTMLElement>('dl-buddy-score');
const rivalNameEl = el<HTMLElement>('dl-rival-name');
const rivalScoreEl = el<HTMLElement>('dl-rival-score');

const duoSection = el<HTMLElement>('dl-duo');
const duoLineEl = el<HTMLElement>('dl-duo-line');
const duoLevelEl = el<HTMLElement>('dl-duo-level');
const duoScoreEl = el<HTMLElement>('dl-duo-score');
const duoCommentEl = el<HTMLElement>('dl-duo-comment');
const duoTipEl = el<HTMLElement>('dl-duo-tip');

const downloadBtn = el<HTMLButtonElement>('dl-download');
const downloadLabel = el<HTMLElement>('dl-download-label');
const copyBtn = el<HTMLButtonElement>('dl-copy');
const copyLabel = el<HTMLElement>('dl-copy-label');
const inviteBtn = el<HTMLButtonElement>('dl-invite');
const inviteLabel = el<HTMLElement>('dl-invite-label');
const toastEl = el<HTMLElement>('dl-toast');
const captionEl = el<HTMLElement>('dl-caption');

/* ---------- 海报预览弹窗（双平台切换） ---------- */
const posterModal = el<HTMLElement>('dl-poster-modal');
const posterImg = el<HTMLImageElement>('dl-poster-img');
const posterMeta = el<HTMLElement>('dl-poster-meta');
const posterDownload = el<HTMLAnchorElement>('dl-poster-download');
const posterTabs = Array.from(posterModal.querySelectorAll<HTMLButtonElement>('.dl-poster-tab'));
const posterCloseBtns = Array.from(posterModal.querySelectorAll<HTMLElement>('[data-dl-poster-close]'));

let index = 0;
let choices: DecisionChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: DecisionLensExportPayload | null = null;
let exporting = false;
let posterOpen = false;
let posterBusy = false;
let posterPlatform: PosterPlatform = 'moments';
let posterCache: Partial<Record<PosterPlatform, DecisionPosterExport>> = {};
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

/* ---------- 顶部实时光学焦距校准仪 ---------- */

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  const waiting = live.answered === 0;
  const intuition = waiting ? 50 : live.intuitionPct;
  const rational = waiting ? 50 : live.rationalPct;
  const angle = waiting ? 0 : live.needleAngle;
  const focus = waiting ? DEFAULT_FOCUS : `${live.focus} · 已校准 ${live.answered} / ${SCENE_COUNT} 幕`;

  valIntuition.textContent = String(intuition);
  valRational.textContent = String(rational);
  valFocus.textContent = focus;
  calNeedle.style.setProperty('--dl-angle', `${angle}deg`);
  calibrator.style.setProperty('--dl-intuition', `${intuition}%`);
  calBarIntuition.style.width = `${intuition}%`;
  calBarRational.style.width = `${rational}%`;
  calibrator.dataset.focus = waiting ? 'waiting' : intuition >= 67 ? 'intuition' : intuition <= 33 ? 'rational' : 'dual';
  calibrator.dataset.stage = live.progress >= 100 ? 'done' : live.answered === 0 ? 'idle' : 'calibrating';

  liveVoice.textContent =
    voice ?? (waiting ? '焦距校准仪待命，等待第一幕选择' : `当前直觉 ${intuition}%，理性 ${rational}%，${live.focus}`);
}

function pulseCalibrator(): void {
  if (prefersReducedMotion()) return;
  calibrator.classList.remove('is-tick');
  void calibrator.offsetWidth;
  calibrator.classList.add('is-tick');
  const timer = window.setTimeout(() => calibrator.classList.remove('is-tick'), 320);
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
    optionScales[idx].textContent = option.scale;
    btn.dataset.level = String(option.level);
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `${String.fromCharCode(65 + idx)}：${option.scale}，${option.text}${isPrev ? '，上次选择，可改选' : ''}`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent =
    prev === null ? DEFAULT_HINT : `上次选了 ${String.fromCharCode(65 + prev)} · 点任意刻度可改选`;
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

  const nextLive = liveForChoices(choices, i + 1);
  renderLive(i + 1, `${option.note}。直觉 ${nextLive.intuitionPct}%，理性 ${nextLive.rationalPct}%`);
  pulseCalibrator();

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

function renderRarityTicks(id: DecisionTypeId): void {
  const lit = Math.max(1, Math.min(5, Math.round((25 - rarityPercent(id)) / 1.6)));
  rarityTicks.forEach((tick, i) => tick.classList.toggle('is-on', i < lit));
}

function renderResult(payload: DecisionLensExportPayload): void {
  const { score, duo } = payload;
  const { type, counts } = score;
  const buddy = buddyFor(type.id);
  const rival = rivalFor(type.id);

  cardEl.setAttribute('aria-label', `光学镜片校准报告卡：${type.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = payload.date;
  ratioIntuitionEl.textContent = String(score.intuitionPct);
  ratioRationalEl.textContent = String(score.rationalPct);
  focusBadgeEl.textContent = score.focus;
  focusBadgeEl.dataset.focus = score.intuitionPct >= 67 ? 'intuition' : score.intuitionPct <= 33 ? 'rational' : 'dual';
  typeTitleEl.textContent = type.title;
  modelEl.textContent = type.model;
  enEl.textContent = type.en;
  lensCodeEl.textContent = type.lensCode;
  rarityEl.textContent = formatRarity(type.id);
  renderRarityTicks(type.id);
  countIntuitionEl.textContent = `${counts.intuition} 次`;
  countDualEl.textContent = `${counts.dual} 次`;
  countRationalEl.textContent = `${counts.rational} 次`;
  segIntuition.style.width = `${(counts.intuition / SCENE_COUNT) * 100}%`;
  segDual.style.width = `${(counts.dual / SCENE_COUNT) * 100}%`;
  segRational.style.width = `${(counts.rational / SCENE_COUNT) * 100}%`;
  verdictEl.textContent = type.verdict;
  blindSpotEl.textContent = type.blindSpot;
  checklistEl.textContent = type.checklist;
  buddyNameEl.textContent = buddy.type.title;
  buddyScoreEl.textContent = `默契 ${buddy.score}% · ${buddy.label}`;
  rivalNameEl.textContent = rival.type.title;
  rivalScoreEl.textContent = `默契 ${rival.score}% · ${rival.label}`;

  if (duo) {
    duoSection.hidden = false;
    duoLineEl.textContent = `你 · ${type.title} × 对方 · ${duo.other.title}`;
    duoLevelEl.textContent = `${duo.label} · 双人决策默契度`;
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

  captionEl.textContent = buildDecisionCaption(payload);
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
  const picks: DecisionPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
    choices[5] ?? 0,
  ];
  current = payloadFromScore(scoreDecisionLens(picks), formatDecisionDate(new Date()), inviter);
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
  if (['1', '2', '3'].includes(event.key)) {
    event.preventDefault();
    selectChoice(Number(event.key) - 1);
    return;
  }
  const letterIndex = ['a', 'b', 'c'].indexOf(event.key.toLowerCase());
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

function applyPoster(variant: DecisionPosterExport): void {
  posterPlatform = variant.platform;
  posterImg.src = variant.dataUrl;
  posterImg.alt = `决策镜片校准报告卡海报 · ${POSTER_PLATFORM_LABELS[variant.platform]}`;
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

async function ensurePoster(platform: PosterPlatform): Promise<DecisionPosterExport> {
  if (!current) throw new Error('结果尚未生成');
  const cached = posterCache[platform];
  if (cached) return cached;
  const variant = await createDecisionLensExport(current, platform);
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
    posterModal.querySelector<HTMLElement>('.dl-poster-close')?.focus();
  } catch (error) {
    console.error('决策镜片校准报告卡导出失败', error);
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
  downloadLabel.textContent = '正在生成报告卡…';
  try {
    const variant = await ensurePoster('moments');
    triggerDownload(variant.dataUrl, variant.filename);
    await openPoster('moments');
  } catch (error) {
    console.error('决策镜片校准报告卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildDecisionCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的决策人格');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = `${window.location.origin}${basePath.replace(/\/$/, '')}/decision-lens/?from=${current.score.typeId}`;
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁双人决策搭档合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
});

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${getType(inviter).title}」发来的双人决策邀请 · 测完自动解锁双人决策搭档合拍`;
}

renderLive(0);
renderQuestion(0);
