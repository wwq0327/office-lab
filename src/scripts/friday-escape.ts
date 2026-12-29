import {
  EARLY_FAIL_AFTER,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  isEarlyCaught,
  liveForChoices,
  rewindTargetFor,
  scoreEscape,
  type EscapeChoices,
  type EscapePicks,
} from '../lib/friday-escape-core';
import {
  buildEscapeCaption,
  createEscapeExport,
  formatEscapeDate,
  payloadFromEscapeScore,
  type EscapeExportPayload,
} from '../lib/friday-escape';
import {
  FRIDAY_DUO_INVITE_DONE_LABEL,
  FRIDAY_DUO_INVITE_FAIL_TOAST,
  FRIDAY_DUO_INVITE_LABEL,
  FRIDAY_DUO_INVITE_TOAST,
  FRIDAY_DUO_TAUNT_DONE_LABEL,
  FRIDAY_DUO_TAUNT_FAIL_TOAST,
  FRIDAY_DUO_TAUNT_LABEL,
  FRIDAY_DUO_TAUNT_TOAST,
  buildFridayBannerText,
  buildFridayGroupTaunt,
  buildFridayInviteUrl,
  parseFromFriday,
  type FridayEndingId,
} from '../lib/friday-escape-duo';
import {
  getFridayEasterState,
  parseFridayEasterMode,
} from '../lib/friday-escape-easter';
import { copyText } from '../lib/clipboard';
import { isPosterPreviewOpen, downloadAndOpenDualPoster, openPosterPreview, triggerDownload } from '../lib/poster-preview';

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
const DOWNLOAD_LABEL = '保存通行证 PNG';
const COPY_LABEL = '复制配文 · 发「逃生战报」';

const params = new URLSearchParams(window.location.search);
const inviter: FridayEndingId | null = parseFromFriday(params.get('from'));
const fridayMode = parseFridayEasterMode(params.get('friday'));
const fridayPreviewStart = Date.now();

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewCaught = el<HTMLElement>('view-caught');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('fe-start');
const quitBtn = el<HTMLButtonElement>('fe-quit');
const restartBtn = el<HTMLButtonElement>('fe-restart');
const rewindBtn = el<HTMLButtonElement>('fe-rewind');
const rewindLabel = el<HTMLElement>('fe-rewind-label');
const claimBtn = el<HTMLButtonElement>('fe-claim');

/* ---------- 顶部打卡钟与状态条 ---------- */
const clockPanel = el<HTMLElement>('fe-clock-panel');
const clockTime = el<HTMLElement>('fe-clock-time');
const clockRemain = el<HTMLElement>('fe-clock-remain');
const clockTicks = Array.from(el<HTMLElement>('fe-clock-ticks').querySelectorAll<HTMLElement>('i'));
const liveVoice = el<HTMLElement>('fe-live-voice');
const barStealth = el<HTMLElement>('fe-bar-stealth');
const barProgress = el<HTMLElement>('fe-bar-progress');
const fillStealth = el<HTMLElement>('fe-fill-stealth');
const fillProgress = el<HTMLElement>('fe-fill-progress');
const valStealth = el<HTMLElement>('fe-val-stealth');
const valProgress = el<HTMLElement>('fe-val-progress');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('fe-current');
const stepTime = el<HTMLElement>('fe-step-time');
const stage = el<HTMLElement>('fe-stage');
const sceneCode = el<HTMLElement>('fe-scene-code');
const sceneTag = el<HTMLElement>('fe-scene-tag');
const sceneTitle = el<HTMLElement>('fe-scene-title');
const promptEl = el<HTMLElement>('fe-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLButtonElement>(`fe-opt-${idx}`),
);
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLElement>(`fe-opt-text-${idx}`),
);
const hintEl = el<HTMLElement>('fe-hint');
const noteBtn = el<HTMLButtonElement>('fe-fb-note');
const noteText = el<HTMLElement>('fe-fb-text');
const backBtn = el<HTMLButtonElement>('fe-back');

/* ---------- 结果通行证 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('fe-card');
const barTitle = el<HTMLElement>('fe-bar-title');
const serialEl = el<HTMLElement>('fe-serial');
const dateEl = el<HTMLElement>('fe-date');
const stampLabel = el<HTMLElement>('fe-stamp-label');
const stampEl = el<HTMLElement>('fe-stamp');
const heroTitle = el<HTMLElement>('fe-hero-title');
const heroMeta = el<HTMLElement>('fe-hero-meta');
const reportEl = el<HTMLElement>('fe-report');
const skillEl = el<HTMLElement>('fe-skill');
const tonightEl = el<HTMLElement>('fe-tonight');

const downloadBtn = el<HTMLButtonElement>('fe-download');
const downloadLabel = el<HTMLElement>('fe-download-label');
const copyBtn = el<HTMLButtonElement>('fe-copy');
const copyLabel = el<HTMLElement>('fe-copy-label');
const inviteBtn = el<HTMLButtonElement>('fe-invite');
const inviteLabel = el<HTMLElement>('fe-invite-label');
const tauntBtn = el<HTMLButtonElement>('fe-taunt');
const tauntLabel = el<HTMLElement>('fe-taunt-label');
const toastEl = el<HTMLElement>('fe-toast');
const captionEl = el<HTMLElement>('fe-caption');

/* ---------- 周五逃生搭子 / 彩蛋 ---------- */
const coverInviteEl = el<HTMLElement>('fe-cover-invite');
const fridayEggEl = el<HTMLElement>('fe-friday-egg');
const fridayBadgeEl = el<HTMLElement>('fe-friday-badge');
const fridayMoodEl = el<HTMLElement>('fe-friday-mood');
const fridayCountLabelEl = el<HTMLElement>('fe-friday-count-label');
const fridayCountdownEl = el<HTMLElement>('fe-friday-countdown');
const fridayLightEl = el<HTMLElement>('fe-friday-light');
const duoSection = el<HTMLElement>('fe-duo');
const duoKindEl = el<HTMLElement>('fe-duo-kind');
const duoTitleEl = el<HTMLElement>('fe-duo-title');
const duoMyTitleEl = el<HTMLElement>('fe-duo-my-title');
const duoOtherTitleEl = el<HTMLElement>('fe-duo-other-title');
const duoLabelEl = el<HTMLElement>('fe-duo-label');
const duoScoreEl = el<HTMLElement>('fe-duo-score');
const duoCommentEl = el<HTMLElement>('fe-duo-comment');
const duoTipEl = el<HTMLElement>('fe-duo-tip');

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = buildFridayBannerText(inviter);
}

let index = 0;
let choices: EscapeChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: EscapeExportPayload | null = null;
let exporting = false;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
}

function showView(name: 'cover' | 'quiz' | 'caught' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewCaught.hidden = name !== 'caught';
  viewResult.hidden = name !== 'result';
}

/* ---------- 打卡钟与实时状态条渲染 ---------- */

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  clockTime.textContent = live.clock;
  clockRemain.textContent =
    live.clock === '18:00' ? '已到 18:00 · 逃生窗口关闭' : `距 18:00 还有 ${5 - live.answered} 分钟`;
  fillStealth.style.width = `${live.stealth}%`;
  fillProgress.style.width = `${live.progress}%`;
  barStealth.setAttribute('aria-valuenow', String(live.stealth));
  barProgress.setAttribute('aria-valuenow', String(live.progress));
  valStealth.textContent = String(live.stealth);
  valProgress.textContent = String(live.progress);
  clockTicks.forEach((tick, i) => {
    tick.classList.toggle('is-done', i < live.answered);
    tick.classList.toggle('is-current', i === live.answered);
  });
  liveVoice.textContent =
    voice ?? (live.answered === 0 ? '倒计时 17:55，尚未作答' : `当前 ${live.clock}，隐蔽值 ${live.stealth}，推进度 ${live.progress}`);
}

function pulseClock(): void {
  if (prefersReducedMotion()) return;
  clockPanel.classList.remove('is-tick');
  void clockPanel.offsetWidth;
  clockPanel.classList.add('is-tick');
  const timer = window.setTimeout(() => clockPanel.classList.remove('is-tick'), 240);
  timers.push(timer);
}

/* ---------- 题目渲染 ---------- */

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  stepCurrent.textContent = String(index + 1);
  stepTime.textContent = SCENES[index].time;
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

/* ---------- 选择、战况播报、跳过过渡与返回上一题 ---------- */

function showCaught(): void {
  clearTimers();
  advanceFn = null;
  locked = false;
  renderLive(EARLY_FAIL_AFTER);
  const target = rewindTargetFor(choices);
  rewindLabel.textContent = `时间倒流 ${EARLY_FAIL_AFTER - target} 分钟 · 重选 ${SCENES[target].time}`;
  showView('caught');
  scrollTop();
  rewindBtn.focus({ preventScroll: true });
}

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

  renderLive(i + 1);
  pulseClock();
  const live = liveForChoices(choices, i + 1);
  liveVoice.textContent = `${option.note}。当前 ${live.clock}，隐蔽值 ${live.stealth}，推进度 ${live.progress}`;

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 520 : 820;
  const next = i + 1;

  advanceFn = () => {
    if (next >= SCENE_COUNT) {
      finish();
      return;
    }
    if (next === EARLY_FAIL_AFTER && isEarlyCaught(choices)) {
      showCaught();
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

function rewindFromCaught(): void {
  if (viewCaught.hidden) return;
  clearTimers();
  advanceFn = null;
  locked = false;
  const target = rewindTargetFor(choices);
  choices = choices.map((_, i) => (i < target ? choices[i] : null));
  renderQuestion(target);
  showView('quiz');
  scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: EscapeExportPayload): void {
  const { score, date } = payload;
  const { ending, caught } = score;
  cardEl.classList.toggle('is-caught', caught);
  cardEl.setAttribute('aria-label', `周五准点逃生通行证：${ending.title}`);
  barTitle.textContent = caught ? 'EXIT · 周五逃生失败战报' : 'EXIT · 周五准点逃生通行证';
  serialEl.textContent = score.serial;
  dateEl.textContent = date;
  stampLabel.textContent = caught ? '最终打卡时间 · OVERTIME' : '成功打卡时间 · CLOCK-OUT';
  stampEl.textContent = score.clockOut;
  heroTitle.textContent = ending.title;
  heroMeta.textContent = `${ending.model} · ${ending.en} · 隐蔽值 ${score.stealth} / 推进度 ${score.progress}`;
  reportEl.textContent = ending.report;
  skillEl.textContent = ending.skill;
  tonightEl.textContent = ending.tonight;

  const duo = payload.duo ?? null;
  if (duo) {
    duoSection.hidden = false;
    duoSection.dataset.kind = duo.kind;
    duoKindEl.textContent = duo.kindLabel;
    duoKindEl.classList.toggle('is-same', duo.kind === 'same');
    duoTitleEl.textContent = duo.headline;
    duoMyTitleEl.textContent = score.ending.title;
    duoOtherTitleEl.textContent = duo.other.title;
    duoLabelEl.textContent = `${duo.label} · 逃生同步率`;
    duoScoreEl.textContent = String(duo.score);
    duoCommentEl.textContent = duo.comment;
    duoTipEl.textContent = duo.tip;
  } else {
    duoSection.hidden = true;
    delete duoSection.dataset.kind;
    duoKindEl.textContent = '';
    duoKindEl.classList.remove('is-same');
    duoTitleEl.textContent = '';
    duoMyTitleEl.textContent = '';
    duoOtherTitleEl.textContent = '';
    duoLabelEl.textContent = '';
    duoScoreEl.textContent = '';
    duoCommentEl.textContent = '';
    duoTipEl.textContent = '';
  }

  captionEl.textContent = buildEscapeCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
  inviteLabel.textContent = FRIDAY_DUO_INVITE_LABEL;
  tauntLabel.textContent = FRIDAY_DUO_TAUNT_LABEL;
}

function finish(): void {
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: EscapePicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  const score = scoreEscape(picks);
  current = payloadFromEscapeScore(score, formatEscapeDate(new Date()), inviter);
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
rewindBtn.addEventListener('click', rewindFromCaught);
claimBtn.addEventListener('click', finish);

optionButtons.forEach((btn, idx) => btn.addEventListener('click', () => selectChoice(idx)));

noteBtn.addEventListener('click', () => {
  if (!viewQuiz.hidden && locked) skipAdvance();
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen()) return;
  if (event.key === 'Backspace' || event.key === 'ArrowLeft') {
    if (!viewCaught.hidden) {
      event.preventDefault();
      rewindFromCaught();
      return;
    }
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

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在生成通行证…';
  try {
    await downloadAndOpenDualPoster({
      title: current.score.caught ? '你的逃生失败战报卡已生成' : '你的周五逃生通行证已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createEscapeExport(current!, platform),
    });
  } catch (error) {
    console.error('周五逃生通行证导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildEscapeCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去发「逃生战报」');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = buildFridayInviteUrl(window.location.origin, basePath, current.score.ending.id);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = FRIDAY_DUO_INVITE_DONE_LABEL;
    showToast(FRIDAY_DUO_INVITE_TOAST);
  } else {
    showToast(`${FRIDAY_DUO_INVITE_FAIL_TOAST}：${url}`);
  }
  window.setTimeout(() => {
    inviteLabel.textContent = FRIDAY_DUO_INVITE_LABEL;
  }, 2400);
});

tauntBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const text = buildFridayGroupTaunt(
    current.score.ending.id,
    window.location.origin,
    basePath,
  );
  const ok = await copyText(text);
  if (ok) {
    tauntLabel.textContent = FRIDAY_DUO_TAUNT_DONE_LABEL;
    showToast(FRIDAY_DUO_TAUNT_TOAST);
  } else {
    showToast(FRIDAY_DUO_TAUNT_FAIL_TOAST);
  }
  window.setTimeout(() => {
    tauntLabel.textContent = FRIDAY_DUO_TAUNT_LABEL;
  }, 2400);
});

/* ---------- 周五下午限定彩蛋：本地时间 + ?friday=1 预览 ---------- */
function renderFridayEaster(): void {
  const state = getFridayEasterState(new Date(), {
    mode: fridayMode,
    previewElapsedMs: fridayMode === 'on' ? Date.now() - fridayPreviewStart : 0,
  });
  if (state.active) {
    fridayEggEl.hidden = false;
    fridayEggEl.dataset.phase = state.phase;
    if (state.preview) fridayEggEl.dataset.preview = '1';
    else delete fridayEggEl.dataset.preview;
    fridayBadgeEl.textContent = state.badge;
    fridayMoodEl.textContent = state.mood;
    fridayCountLabelEl.textContent = state.countdownLabel;
    fridayCountdownEl.textContent = state.countdownText;
    fridayLightEl.hidden = true;
    fridayLightEl.textContent = '';
  } else {
    fridayEggEl.hidden = true;
    delete fridayEggEl.dataset.phase;
    delete fridayEggEl.dataset.preview;
    fridayLightEl.hidden = !state.lightNote;
    fridayLightEl.textContent = state.lightNote;
  }
}

renderFridayEaster();
window.setInterval(renderFridayEaster, 1000);

renderLive(0);
renderQuestion(0);
