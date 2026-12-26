import {
  DIM_KEYS,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  dimsPercent,
  levelForIndex,
  liveForChoices,
  scoreChillIndex,
  weatherForIndex,
  type ChillChoices,
  type ChillPicks,
} from '../lib/chill-index-core';
import { waveScaleForIndex } from '../lib/chill-index-art';
import {
  buildChillCaption,
  createChillIndexExport,
  formatChillDate,
  payloadFromScore,
  type ChillIndexExportPayload,
} from '../lib/chill-index';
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
const DOWNLOAD_LABEL = '保存通行证 PNG';
const COPY_LABEL = '复制配文 · 晒我的松弛感';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('ci-start');
const quitBtn = el<HTMLButtonElement>('ci-quit');
const restartBtn = el<HTMLButtonElement>('ci-restart');

/* ---------- 顶部「松弛感晴雨表 · 呼吸波纹条」 ---------- */
const weatherPanel = el<HTMLElement>('ci-weather-panel');
const waveEl = el<HTMLElement>('ci-wave');
const indexEl = el<HTMLElement>('ci-val-index');
const levelEl = el<HTMLElement>('ci-val-level');
const progressEl = el<HTMLElement>('ci-progress');
const progressTicks = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
const liveVoice = el<HTMLElement>('ci-live-voice');

function waveLines(): SVGGElement | null {
  return waveEl.querySelector<SVGGElement>('#ci-wave-lines');
}

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('ci-current');
const stage = el<HTMLElement>('ci-stage');
const sceneCode = el<HTMLElement>('ci-scene-code');
const sceneTag = el<HTMLElement>('ci-scene-tag');
const sceneTitle = el<HTMLElement>('ci-scene-title');
const promptEl = el<HTMLElement>('ci-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLButtonElement>(`ci-opt-${idx}`));
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) => el<HTMLElement>(`ci-opt-text-${idx}`));
const hintEl = el<HTMLElement>('ci-hint');
const noteBtn = el<HTMLButtonElement>('ci-fb-note');
const noteText = el<HTMLElement>('ci-fb-text');
const backBtn = el<HTMLButtonElement>('ci-back');

/* ---------- 结果通行证 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('ci-card');
const serialEl = el<HTMLElement>('ci-serial');
const dateEl = el<HTMLElement>('ci-date');
const indexOutEl = el<HTMLElement>('ci-index');
const weatherWordEl = el<HTMLElement>('ci-weather-word');
const personaTitleEl = el<HTMLElement>('ci-title');
const modelEl = el<HTMLElement>('ci-model');
const enEl = el<HTMLElement>('ci-en');
const verdictEl = el<HTMLElement>('ci-verdict');
const tonightEl = el<HTMLElement>('ci-tonight');
const dimEls = Object.fromEntries(
  DIM_KEYS.map((key) => [key, el<HTMLElement>(`ci-dim-${key}`)]),
) as Record<(typeof DIM_KEYS)[number], HTMLElement>;
const dimBarEls = Object.fromEntries(
  DIM_KEYS.map((key) => [key, el<HTMLElement>(`ci-dim-bar-${key}`)]),
) as Record<(typeof DIM_KEYS)[number], HTMLElement>;

const downloadBtn = el<HTMLButtonElement>('ci-download');
const downloadLabel = el<HTMLElement>('ci-download-label');
const copyBtn = el<HTMLButtonElement>('ci-copy');
const copyLabel = el<HTMLElement>('ci-copy-label');
const toastEl = el<HTMLElement>('ci-toast');
const captionEl = el<HTMLElement>('ci-caption');

let index = 0;
let choices: ChillChoices = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: ChillIndexExportPayload | null = null;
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

/* ---------- 晴雨表实时渲染 ---------- */

let lastIndex: number | null = null;

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices, limit);
  indexEl.textContent = String(live.index);
  levelEl.textContent = levelForIndex(live.index);
  weatherPanel.dataset.level = weatherForIndex(live.index);

  const lines = waveLines();
  if (lines) {
    lines.style.transformOrigin = '120px 32px';
    lines.style.transform = `scaleY(${waveScaleForIndex(live.index)})`;
  }

  progressTicks.forEach((tick, i) => {
    tick.classList.toggle('is-done', i < live.answered);
    tick.classList.toggle('is-current', i === live.answered && live.answered < SCENE_COUNT);
  });

  liveVoice.textContent =
    voice ??
    (live.answered === 0 ? '松弛感晴雨表初始值' : `当前松弛感指数 ${live.index}，${levelForIndex(live.index)}`);
}

function pulseWeather(dir: number): void {
  if (prefersReducedMotion()) return;
  weatherPanel.classList.remove('is-up', 'is-down');
  void weatherPanel.offsetWidth;
  weatherPanel.classList.add(dir >= 0 ? 'is-up' : 'is-down');
  const timer = window.setTimeout(() => weatherPanel.classList.remove('is-up', 'is-down'), 360);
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
  lastIndex = liveForChoices(choices, index).index;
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
  lastIndex = null;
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

  const nextIndexValue = liveForChoices(choices, i + 1).index;
  renderLive(i + 1, `${option.note}。当前松弛感指数 ${nextIndexValue}`);
  pulseWeather(nextIndexValue - (lastIndex ?? nextIndexValue));
  lastIndex = nextIndexValue;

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
  lastIndex = liveForChoices(choices, index).index;
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: ChillIndexExportPayload): void {
  const { score, date } = payload;
  const { result, index: indexValue, dims } = score;
  const pct = dimsPercent(dims);

  cardEl.setAttribute('aria-label', `CHILL PASS 人生松弛感通行证：${result.title}`);
  serialEl.textContent = score.serial;
  dateEl.textContent = date;
  indexOutEl.textContent = String(indexValue);
  weatherWordEl.textContent = levelForIndex(indexValue);
  personaTitleEl.textContent = result.title;
  modelEl.textContent = result.model;
  enEl.textContent = result.en;
  verdictEl.textContent = result.verdict;
  tonightEl.textContent = result.tonight;
  for (const key of DIM_KEYS) {
    dimEls[key].textContent = String(pct[key]);
    dimBarEls[key].style.width = `${pct[key]}%`;
  }

  captionEl.textContent = buildChillCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks: ChillPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
    choices[5] ?? 0,
  ];
  current = payloadFromScore(scoreChillIndex(picks), formatChillDate(new Date()));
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
  downloadLabel.textContent = '正在吹干印章…';
  try {
    const { dataUrl, filename } = await createChillIndexExport(current);
    triggerDownload(dataUrl, filename);
    openPosterPreview({
      dataUrl,
      filename,
      title: `${current.score.result.title} · 人生松弛感通行证已生成`,
      hint: '已自动下载 · 手机长按图片直接存',
    });
  } catch (error) {
    console.error('CHILL PASS 导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildChillCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的松弛感');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

renderLive(0);
renderQuestion(0);