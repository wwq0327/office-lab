import {
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  START_SURVIVAL,
  buddyFor,
  formatRarity,
  getRole,
  liveForChoices,
  parseFromRole,
  rarityPercent,
  rivalFor,
  scoreMeetingRole,
  type MeetingChoices,
  type MeetingPicks,
  type RoleId,
} from '../lib/meeting-role-core';
import {
  POSTER_PLATFORM_LABELS,
  buildMeetingCaption,
  createMeetingRoleExport,
  formatMeetingDate,
  payloadFromScore,
  type MeetingPosterExport,
  type MeetingRoleExportPayload,
  type PosterPlatform,
} from '../lib/meeting-role';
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

const DEFAULT_HINT = '选最像你的第一反应，别想太久。';
const DOWNLOAD_LABEL = '保存高清席位卡';
const COPY_LABEL = '复制配文 · 晒我的会议角色';
const INVITE_LABEL = '合拍链接';

const inviter: RoleId | null = parseFromRole(new URLSearchParams(window.location.search).get('from'));

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('mr-start');
const quitBtn = el<HTMLButtonElement>('mr-quit');
const restartBtn = el<HTMLButtonElement>('mr-restart');
const coverInviteEl = el<HTMLElement>('mr-cover-invite');

/* ---------- 顶部实时会议计时器 ---------- */
const timerPanel = el<HTMLElement>('mr-timer');
const clockEl = el<HTMLElement>('mr-clock');
const valPct = el<HTMLElement>('mr-val-pct');
const valSurvival = el<HTMLElement>('mr-val-survival');
const valLeader = el<HTMLElement>('mr-val-leader');
const timerBar = el<HTMLElement>('mr-timer-bar');
const timerSegs = Array.from(timerBar.querySelectorAll<HTMLElement>('i'));
const liveVoice = el<HTMLElement>('mr-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('mr-current');
const stage = el<HTMLElement>('mr-stage');
const sceneCode = el<HTMLElement>('mr-scene-code');
const sceneTag = el<HTMLElement>('mr-scene-tag');
const sceneTitle = el<HTMLElement>('mr-scene-title');
const promptEl = el<HTMLElement>('mr-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLButtonElement>(`mr-opt-${idx}`));
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`mr-opt-text-${idx}`));
const hintEl = el<HTMLElement>('mr-hint');
const noteBtn = el<HTMLButtonElement>('mr-fb-note');
const noteText = el<HTMLElement>('mr-fb-text');
const backBtn = el<HTMLButtonElement>('mr-back');

/* ---------- 结果席位卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('mr-card');
const serialEl = el<HTMLElement>('mr-serial');
const dateEl = el<HTMLElement>('mr-date');
const survivalRateEl = el<HTMLElement>('mr-survival-rate');
const survivalLabelEl = el<HTMLElement>('mr-survival-label');
const roleTitleEl = el<HTMLElement>('mr-role-title');
const modelEl = el<HTMLElement>('mr-model');
const enEl = el<HTMLElement>('mr-en');
const belbinEl = el<HTMLElement>('mr-belbin');
const signatureEl = el<HTMLElement>('mr-signature');
const rarityEl = el<HTMLElement>('mr-rarity');
const rarityTicksEl = el<HTMLElement>('mr-rarity-ticks');
const rarityTicks = Array.from(rarityTicksEl.querySelectorAll<HTMLElement>('i'));
const verdictEl = el<HTMLElement>('mr-verdict');
const tipEl = el<HTMLElement>('mr-tip');
const buddyNameEl = el<HTMLElement>('mr-buddy-name');
const buddyScoreEl = el<HTMLElement>('mr-buddy-score');
const rivalNameEl = el<HTMLElement>('mr-rival-name');
const rivalScoreEl = el<HTMLElement>('mr-rival-score');

const duoSection = el<HTMLElement>('mr-duo');
const duoLineEl = el<HTMLElement>('mr-duo-line');
const duoLevelEl = el<HTMLElement>('mr-duo-level');
const duoScoreEl = el<HTMLElement>('mr-duo-score');
const duoCommentEl = el<HTMLElement>('mr-duo-comment');
const duoTipEl = el<HTMLElement>('mr-duo-tip');

const downloadBtn = el<HTMLButtonElement>('mr-download');
const downloadLabel = el<HTMLElement>('mr-download-label');
const copyBtn = el<HTMLButtonElement>('mr-copy');
const copyLabel = el<HTMLElement>('mr-copy-label');
const inviteBtn = el<HTMLButtonElement>('mr-invite');
const inviteLabel = el<HTMLElement>('mr-invite-label');
const toastEl = el<HTMLElement>('mr-toast');
const captionEl = el<HTMLElement>('mr-caption');

/* ---------- 海报预览弹窗（双平台切换） ---------- */
const posterModal = el<HTMLElement>('mr-poster-modal');
const posterImg = el<HTMLImageElement>('mr-poster-img');
const posterMeta = el<HTMLElement>('mr-poster-meta');
const posterDownload = el<HTMLAnchorElement>('mr-poster-download');
const posterTabs = Array.from(posterModal.querySelectorAll<HTMLButtonElement>('.mr-poster-tab'));
const posterCloseBtns = Array.from(posterModal.querySelectorAll<HTMLElement>('[data-mr-poster-close]'));

let index = 0;
let choices: MeetingChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: MeetingRoleExportPayload | null = null;
let exporting = false;
let posterOpen = false;
let posterBusy = false;
let posterPlatform: PosterPlatform = 'moments';
let posterCache: Partial<Record<PosterPlatform, MeetingPosterExport>> = {};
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

/* ---------- 顶部实时会议时长计时器 + 存活率 ---------- */

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  clockEl.textContent = live.clock;
  valPct.textContent = String(live.progress);
  valSurvival.textContent = String(live.survivalRate);
  valLeader.textContent = live.leaderId ? getRole(live.leaderId).title : '等待第一幕';
  timerBar.setAttribute('aria-valuenow', String(live.progress));
  timerSegs.forEach((seg, i) => seg.classList.toggle('is-on', i < live.answered));
  timerPanel.dataset.stage = live.progress >= 100 ? 'done' : live.answered === 0 ? 'idle' : 'running';
  timerPanel.dataset.clock = live.clock;

  liveVoice.textContent =
    voice ??
    (live.answered === 0
      ? `会议计时器待命，当前 ${live.clock}，存活率 ${START_SURVIVAL}%`
      : `会议已进行 ${live.clock}，存活率 ${live.survivalRate}%，当前领先角色 ${live.leaderId ? getRole(live.leaderId).title : '暂无'}`);
}

function pulseTimer(): void {
  if (prefersReducedMotion()) return;
  timerPanel.classList.remove('is-tick');
  void timerPanel.offsetWidth;
  timerPanel.classList.add('is-tick');
  const timer = window.setTimeout(() => timerPanel.classList.remove('is-tick'), 320);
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
    prev === null ? DEFAULT_HINT : `上次选了 ${String.fromCharCode(65 + prev)} · 点任意反应可改选`;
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
  renderLive(i + 1, `${option.note}。会议进行到 ${nextLive.clock}，存活率 ${nextLive.survivalRate}%`);
  pulseTimer();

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

function renderRarityTicks(id: RoleId): void {
  const lit = Math.max(1, Math.min(5, Math.round((25 - rarityPercent(id)) / 1.6)));
  rarityTicks.forEach((tick, i) => tick.classList.toggle('is-on', i < lit));
}

function renderResult(payload: MeetingRoleExportPayload): void {
  const { score, duo } = payload;
  const { role } = score;
  const buddy = buddyFor(role.id);
  const rival = rivalFor(role.id);

  cardEl.setAttribute('aria-label', `会议纪要席位卡：${role.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = payload.date;
  survivalRateEl.textContent = String(score.survivalRate);
  survivalLabelEl.textContent = score.survivalLabel;
  roleTitleEl.textContent = role.title;
  modelEl.textContent = role.model;
  enEl.textContent = role.en;
  belbinEl.textContent = role.belbin;
  signatureEl.textContent = role.signature;
  rarityEl.textContent = formatRarity(role.id);
  renderRarityTicks(role.id);
  verdictEl.textContent = role.verdict;
  tipEl.textContent = role.tip;
  buddyNameEl.textContent = buddy.role.title;
  buddyScoreEl.textContent = `默契 ${buddy.score}% · ${buddy.label}`;
  rivalNameEl.textContent = rival.role.title;
  rivalScoreEl.textContent = `默契 ${rival.score}% · ${rival.label}`;

  if (duo) {
    duoSection.hidden = false;
    duoLineEl.textContent = `你 · ${role.title} × 对方 · ${duo.other.title}`;
    duoLevelEl.textContent = `${duo.label} · 双人同场开会默契度`;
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

  captionEl.textContent = buildMeetingCaption(payload);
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
  const picks: MeetingPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  current = payloadFromScore(scoreMeetingRole(picks), formatMeetingDate(new Date()), inviter);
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

function applyPoster(variant: MeetingPosterExport): void {
  posterPlatform = variant.platform;
  posterImg.src = variant.dataUrl;
  posterImg.alt = `会议纪要席位卡海报 · ${POSTER_PLATFORM_LABELS[variant.platform]}`;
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

async function ensurePoster(platform: PosterPlatform): Promise<MeetingPosterExport> {
  if (!current) throw new Error('结果尚未生成');
  const cached = posterCache[platform];
  if (cached) return cached;
  const variant = await createMeetingRoleExport(current, platform);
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
    posterModal.querySelector<HTMLElement>('.mr-poster-close')?.focus();
  } catch (error) {
    console.error('会议纪要席位卡导出失败', error);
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
  downloadLabel.textContent = '正在生成席位卡…';
  try {
    const variant = await ensurePoster('moments');
    triggerDownload(variant.dataUrl, variant.filename);
    await openPoster('moments');
  } catch (error) {
    console.error('会议纪要席位卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildMeetingCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的会议角色');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = `${window.location.origin}${basePath.replace(/\/$/, '')}/meeting-role/?from=${current.score.roleId}`;
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁双人同场开会合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
});

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${getRole(inviter).title}」发来的同场开会邀请 · 测完自动解锁双人同场开会合拍`;
}

renderLive(0);
renderQuestion(0);
