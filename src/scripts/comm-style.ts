import {
  SCENES,
  axisForChoices,
  buildInviteUrl,
  commRarityText,
  getStyleResult,
  parseFromStyle,
  scoreCommStyle,
  type CommPicks,
  type StyleId,
} from '../lib/comm-style-core';
import { tkiSvg } from '../lib/comm-style-art';
import {
  buildCommStyleCaption,
  createCommStyleExport,
  formatCommStyleDate,
  payloadFromScore,
  type CommStyleExportPayload,
} from '../lib/comm-style';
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

const SCENE_TOTAL = SCENES.length;
const OPTION_TOTAL = 4;
const DEFAULT_HINT = '选第一反应，别想太久。';
const DOWNLOAD_LABEL = '保存说明书 PNG';
const COPY_LABEL = '复制配文 · 发「沟通说明书」';
const INVITE_LABEL = '邀请同事测合拍 · 复制专属链接';

const inviter: StyleId | null = parseFromStyle(new URLSearchParams(window.location.search).get('from'));

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('cm-start');
const quitBtn = el<HTMLButtonElement>('cm-quit');
const restartBtn = el<HTMLButtonElement>('cm-restart');
const coverInviteEl = el<HTMLElement>('cm-cover-invite');

/* ---------- 顶部实时双轴 ---------- */
const liveRead = el<HTMLElement>('cm-live-read');
const liveVoice = el<HTMLElement>('cm-live-voice');
const barAssert = el<HTMLElement>('cm-bar-assert');
const barCoop = el<HTMLElement>('cm-bar-coop');
const fillAssert = el<HTMLElement>('cm-fill-assert');
const fillCoop = el<HTMLElement>('cm-fill-coop');
const valAssert = el<HTMLElement>('cm-val-assert');
const valCoop = el<HTMLElement>('cm-val-coop');
const progressEl = el<HTMLElement>('cm-progress');
const segs = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('cm-current');
const stage = el<HTMLElement>('cm-stage');
const sceneCode = el<HTMLElement>('cm-scene-code');
const sceneTag = el<HTMLElement>('cm-scene-tag');
const sceneTitle = el<HTMLElement>('cm-scene-title');
const promptEl = el<HTMLElement>('cm-prompt');
const optionButtons = Array.from({ length: OPTION_TOTAL }, (_, idx) =>
  el<HTMLButtonElement>(`cm-opt-${idx}`),
);
const optionTexts = Array.from({ length: OPTION_TOTAL }, (_, idx) =>
  el<HTMLElement>(`cm-opt-text-${idx}`),
);
const hintEl = el<HTMLElement>('cm-hint');
const noteBtn = el<HTMLButtonElement>('cm-fb-note');
const noteText = el<HTMLElement>('cm-fb-text');
const backBtn = el<HTMLButtonElement>('cm-back');

/* ---------- 结果说明书 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const rarityEl = el<HTMLElement>('cm-rarity');
const cardEl = el<HTMLElement>('cm-card');
const serialEl = el<HTMLElement>('cm-serial');
const dateEl = el<HTMLElement>('cm-date');
const modelEl = el<HTMLElement>('cm-model');
const enEl = el<HTMLElement>('cm-en');
const titleEl = el<HTMLElement>('cm-title');
const tkiEl = el<HTMLElement>('cm-tki');
const chartEl = el<HTMLElement>('cm-chart');
const chartPlot = el<HTMLElement>('cm-chart-plot');
const chartRead = el<HTMLElement>('cm-chart-read');
const truthEl = el<HTMLElement>('cm-truth');
const ruleEls = [0, 1, 2].map((idx) => el<HTMLElement>(`cm-rule-${idx}`));
const reefEl = el<HTMLElement>('cm-reef');
const matchEl = el<HTMLElement>('cm-match');
const matchDuo = el<HTMLElement>('cm-match-duo');
const matchLevel = el<HTMLElement>('cm-match-level');
const matchScore = el<HTMLElement>('cm-match-score');
const matchComment = el<HTMLElement>('cm-match-comment');
const matchTip = el<HTMLElement>('cm-match-tip');

const downloadBtn = el<HTMLButtonElement>('cm-download');
const downloadLabel = el<HTMLElement>('cm-download-label');
const copyBtn = el<HTMLButtonElement>('cm-copy');
const copyLabel = el<HTMLElement>('cm-copy-label');
const inviteBtn = el<HTMLButtonElement>('cm-invite');
const inviteLabel = el<HTMLElement>('cm-invite-label');
const toastEl = el<HTMLElement>('cm-toast');
const captionEl = el<HTMLElement>('cm-caption');

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: CommStyleExportPayload | null = null;
let exporting = false;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 顶部实时双轴渲染 ---------- */

function renderLive(limit: number, voice?: string): void {
  const axis = axisForChoices(choices, limit);
  fillAssert.style.width = `${axis.assert}%`;
  fillCoop.style.width = `${axis.coop}%`;
  barAssert.setAttribute('aria-valuenow', String(axis.assert));
  barCoop.setAttribute('aria-valuenow', String(axis.coop));
  valAssert.textContent = String(axis.assert);
  valCoop.textContent = String(axis.coop);
  liveRead.textContent = `立场 ${axis.assert} · 协作 ${axis.coop}`;
  liveVoice.textContent =
    voice ?? (axis.answered === 0 ? '尚未作答，双轴处于中性位置' : `立场硬度 ${axis.assert}，协作温度 ${axis.coop}`);
}

function renderProgress(answered: number, activeIndex: number | null): void {
  progressEl.setAttribute('aria-valuenow', String(answered));
  segs.forEach((seg, i) => {
    seg.classList.toggle('is-done', i < answered);
    seg.classList.toggle('is-current', activeIndex !== null && i === activeIndex);
  });
}

/* ---------- 题目渲染 ---------- */

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  stepCurrent.textContent = String(index + 1);
  stage.classList.remove('is-entering');

  const scene = SCENES[index];
  if (!scene) return;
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
  renderProgress(index, index);
}

function startQuiz(): void {
  clearTimers();
  advanceFn = null;
  choices = Array<number | null>(SCENE_TOTAL).fill(null);
  locked = false;
  current = null;
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  advanceFn = null;
  choices = Array<number | null>(SCENE_TOTAL).fill(null);
  index = 0;
  locked = false;
  stage.classList.remove('is-entering');
  renderLive(0);
  renderProgress(0, null);
  showView('cover');
  scrollTop();
}

/* ---------- 选择、闪现短评、跳过过渡与返回上一题 ---------- */

function selectChoice(level: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  const option = scene?.options[level];
  if (!scene || !option) return;

  locked = true;
  choices[i] = level;
  for (let k = i + 1; k < SCENE_TOTAL; k += 1) choices[k] = null;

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
  renderProgress(i + 1, null);
  const axis = axisForChoices(choices, i + 1);
  liveVoice.textContent = `${option.note}。立场硬度 ${axis.assert}，协作温度 ${axis.coop}`;

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 520 : 820;
  const next = i + 1;

  advanceFn = () => {
    if (next >= SCENE_TOTAL) {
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
  // 返回上一幕时 renderQuestion 会按前缀重新结算双轴，当前幕旧选择自动回滚
  renderQuestion(index - 1);
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: CommStyleExportPayload): void {
  const { style, match } = payload;
  cardEl.setAttribute('aria-label', `职场沟通说明书：${style.title}`);
  rarityEl.textContent = commRarityText(style.id);
  serialEl.textContent = payload.serial;
  dateEl.textContent = payload.date;
  modelEl.textContent = style.model;
  enEl.textContent = style.en;
  titleEl.textContent = style.title;
  tkiEl.textContent = `${style.plane} · ${style.tki}`;
  chartPlot.innerHTML = tkiSvg({
    assert: payload.assert,
    coop: payload.coop,
    className: 'cm-chart-svg',
    companion: match ? match.other.anchor : undefined,
  });
  chartEl.setAttribute(
    'aria-label',
    `TKI 沟通坐标图：立场硬度 ${payload.assert}，协作温度 ${payload.coop}${
      match ? `；对方参考坐标：立场 ${match.other.anchor.assert}，协作 ${match.other.anchor.coop}` : ''
    }`,
  );
  chartRead.textContent = `立场 ${payload.assert} · 协作 ${payload.coop}`;
  truthEl.textContent = style.truth;
  ruleEls.forEach((node, idx) => {
    node.textContent = style.rules[idx];
  });
  reefEl.textContent = style.reef;

  if (match) {
    matchEl.hidden = false;
    matchDuo.textContent = `你 · ${style.title} × 对方 · ${match.other.title}`;
    matchLevel.textContent = match.label;
    matchScore.textContent = String(match.score);
    matchComment.textContent = match.comment;
    matchTip.textContent = match.tip;
  } else {
    matchEl.hidden = true;
    matchDuo.textContent = '';
    matchLevel.textContent = '';
    matchScore.textContent = '';
    matchComment.textContent = '';
    matchTip.textContent = '';
  }

  captionEl.textContent = buildCommStyleCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: CommPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  const score = scoreCommStyle(picks);
  current = payloadFromScore(score, formatCommStyleDate(new Date()), inviter);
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

optionButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => selectChoice(idx));
});

noteBtn.addEventListener('click', () => {
  if (!viewQuiz.hidden && locked) skipAdvance();
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen() || viewQuiz.hidden) return;
  if (event.key === 'Backspace' || event.key === 'ArrowLeft') {
    event.preventDefault();
    if (!backBtn.disabled) goBack();
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    quitToCover();
    return;
  }
  if (locked) return;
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

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在生成说明书…';
  try {
    await downloadAndOpenDualPoster({
      title: current.match ? '你的职场沟通说明书已生成（含双人合拍）' : '你的职场沟通说明书已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createCommStyleExport(current!, platform),
    });
  } catch (error) {
    console.error('职场沟通说明书导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildCommStyleCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去发「沟通说明书」');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const basePath = import.meta.env.BASE_URL ?? '/';
  const url = buildInviteUrl(window.location.origin, basePath, current.style.id);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '专属合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁合拍报告');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
});

if (inviter) {
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${getStyleResult(inviter).title}」发来的合拍邀请 · 测完自动解锁双人合拍报告`;
}

renderLive(0);
renderProgress(0, null);
renderQuestion(0);
