import {
  DIM_KEYS,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  dimsPercent,
  levelForReady,
  liveForChoices,
  scoreSideHustle,
  type HustleChoices,
  type HustlePicks,
} from '../lib/side-hustle-core';
import { gaugeNeedleAngle } from '../lib/side-hustle-art';
import {
  buildSideHustleCaption,
  createSideHustleExport,
  formatSideHustleDate,
  payloadFromScore,
  type SideHustleExportPayload,
} from '../lib/side-hustle';
import { copyText } from '../lib/clipboard';
import { isPosterPreviewOpen, openPosterPreview, triggerDownload } from '../lib/poster-preview';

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

const DEFAULT_HINT = '选一个最像你会做的。';
const DOWNLOAD_LABEL = '保存许可证 PNG';
const COPY_LABEL = '复制配文 · 晒我的副业体质';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('sh-start');
const quitBtn = el<HTMLButtonElement>('sh-quit');
const restartBtn = el<HTMLButtonElement>('sh-restart');

/* ---------- 顶部「副业启动可行度仪表」 ---------- */
const gaugePanel = el<HTMLElement>('sh-gauge-panel');
const dialEl = el<HTMLElement>('sh-dial');
const readyEl = el<HTMLElement>('sh-val-ready');
const levelEl = el<HTMLElement>('sh-val-level');
const progressEl = el<HTMLElement>('sh-progress');
const progressTicks = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
const liveVoice = el<HTMLElement>('sh-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('sh-current');
const stage = el<HTMLElement>('sh-stage');
const sceneCode = el<HTMLElement>('sh-scene-code');
const sceneTag = el<HTMLElement>('sh-scene-tag');
const sceneTitle = el<HTMLElement>('sh-scene-title');
const promptEl = el<HTMLElement>('sh-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLButtonElement>(`sh-opt-${idx}`),
);
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLElement>(`sh-opt-text-${idx}`),
);
const hintEl = el<HTMLElement>('sh-hint');
const noteBtn = el<HTMLButtonElement>('sh-fb-note');
const noteText = el<HTMLElement>('sh-fb-text');
const backBtn = el<HTMLButtonElement>('sh-back');

/* ---------- 结果许可证 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('sh-card');
const serialEl = el<HTMLElement>('sh-serial');
const dateEl = el<HTMLElement>('sh-date');
const permitTitle = el<HTMLElement>('sh-title');
const modelEl = el<HTMLElement>('sh-model');
const enEl = el<HTMLElement>('sh-en');
const readyOutEl = el<HTMLElement>('sh-ready');
const scopeEl = el<HTMLElement>('sh-scope');
const truthEl = el<HTMLElement>('sh-truth');
const cutEl = el<HTMLElement>('sh-cut');
const trapEl = el<HTMLElement>('sh-trap');
const dimEls = Object.fromEntries(
  DIM_KEYS.map((key) => [key, el<HTMLElement>(`sh-dim-${key}`)]),
) as Record<(typeof DIM_KEYS)[number], HTMLElement>;

const downloadBtn = el<HTMLButtonElement>('sh-download');
const downloadLabel = el<HTMLElement>('sh-download-label');
const copyBtn = el<HTMLButtonElement>('sh-copy');
const copyLabel = el<HTMLElement>('sh-copy-label');
const toastEl = el<HTMLElement>('sh-toast');
const captionEl = el<HTMLElement>('sh-caption');

let index = 0;
let choices: HustleChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: SideHustleExportPayload | null = null;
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

/* ---------- 仪表实时渲染 ---------- */

let lastReady: number | null = null;

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  readyEl.textContent = String(live.ready);
  levelEl.textContent = levelForReady(live.ready);
  gaugePanel.dataset.level = live.ready <= 29 ? 'low' : live.ready <= 49 ? 'mid' : live.ready <= 69 ? 'good' : 'high';

  const arc = dialEl.querySelector<SVGPathElement>('#sh-dial-arc');
  const needle = dialEl.querySelector<SVGGElement>('#sh-dial-needle');
  if (arc) arc.setAttribute('stroke-dasharray', `${live.ready} 100`);
  if (needle) needle.style.transform = `rotate(${gaugeNeedleAngle(live.ready)}deg)`;

  progressTicks.forEach((tick, i) => {
    tick.classList.toggle('is-done', i < live.answered);
    tick.classList.toggle('is-current', i === live.answered && live.answered < SCENE_COUNT);
  });

  liveVoice.textContent =
    voice ??
    (live.answered === 0
      ? '副业启动可行度仪表初始值'
      : `当前副业启动可行度 ${live.ready}，${levelForReady(live.ready)}`);
}

function pulseGauge(dir: number): void {
  if (prefersReducedMotion()) return;
  gaugePanel.classList.remove('is-up', 'is-down');
  void gaugePanel.offsetWidth;
  gaugePanel.classList.add(dir >= 0 ? 'is-up' : 'is-down');
  const timer = window.setTimeout(() => gaugePanel.classList.remove('is-up', 'is-down'), 320);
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
  lastReady = liveForChoices(choices, index).ready;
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
  lastReady = null;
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

  renderLive(i + 1, `${option.note}。当前副业启动可行度 ${liveForChoices(choices, i + 1).ready}`);
  const nextReady = liveForChoices(choices, i + 1).ready;
  pulseGauge(nextReady - (lastReady ?? nextReady));
  lastReady = nextReady;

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
  lastReady = liveForChoices(choices, index).ready;
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: SideHustleExportPayload): void {
  const { score, date } = payload;
  const { result, ready, dims } = score;
  const pct = dimsPercent(dims);

  cardEl.setAttribute('aria-label', `轻资产副业试水许可证：${result.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = date;
  permitTitle.textContent = result.title;
  modelEl.textContent = result.model;
  enEl.textContent = result.en;
  readyOutEl.textContent = String(ready);
  scopeEl.textContent = `${result.license} ｜ ${result.scope}`;
  truthEl.textContent = result.truth;
  cutEl.textContent = result.cut;
  trapEl.textContent = result.trap;
  for (const key of DIM_KEYS) dimEls[key].textContent = String(pct[key]);

  captionEl.textContent = buildSideHustleCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: HustlePicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
    choices[5] ?? 0,
  ];
  current = payloadFromScore(scoreSideHustle(picks), formatSideHustleDate(new Date()));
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
  if (isPosterPreviewOpen()) return;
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

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在盖章出证…';
  try {
    const { dataUrl, filename } = await createSideHustleExport(current);
    triggerDownload(dataUrl, filename);
    openPosterPreview({
      dataUrl,
      filename,
      title: `${current.score.result.title} · 副业试水许可证已生成`,
      hint: '已自动下载 · 手机长按图片直接存',
    });
  } catch (error) {
    console.error('副业试水许可证导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildSideHustleCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的副业体质');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

renderLive(0);
renderQuestion(0);