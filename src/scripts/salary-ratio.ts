import {
  KIND_LABEL,
  SCENES,
  formatSignedPoints,
  liveReceipt,
  pointsForLevel,
  scoreSalaryRatio,
  type MetricKey,
  type SalaryPicks,
} from '../lib/salary-ratio-core';
import { barcodeSvg } from '../lib/salary-ratio-art';
import {
  buildSalaryRatioCaption,
  createSalaryRatioExport,
  formatSalaryRatioDate,
  payloadFromScore,
  type SalaryExportPayload,
} from '../lib/salary-ratio';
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

const SCENE_TOTAL = SCENES.length;
const LEVEL_TOTAL = 4;
const DEFAULT_HINT = '凭第一体感选，别替老板省钱。';
const DOWNLOAD_LABEL = '保存性价比小票 PNG';
const COPY_LABEL = '复制配文 · 晒晒你的性价比';
const LIVE_EMPTY = '收银台待扫码 · 每录 1 项，小票即时多 1 行';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('sr-start');
const quitBtn = el<HTMLButtonElement>('sr-quit');
const restartBtn = el<HTMLButtonElement>('sr-restart');

/* ---------- 实时小票预览栏 ---------- */
const liveStatus = el<HTMLElement>('sr-live-status');
const liveLines = el<HTMLElement>('sr-live-lines');
const liveCost = el<HTMLElement>('sr-live-cost');
const liveReward = el<HTMLElement>('sr-live-reward');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('sr-current');
const progressEl = el<HTMLElement>('sr-progress');
const segs = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
const stage = el<HTMLElement>('sr-stage');
const sceneCode = el<HTMLElement>('sr-scene-code');
const sceneBadge = el<HTMLElement>('sr-scene-badge');
const sceneTitle = el<HTMLElement>('sr-scene-title');
const promptEl = el<HTMLElement>('sr-prompt');
const optionButtons = Array.from({ length: LEVEL_TOTAL }, (_, level) => el<HTMLButtonElement>(`sr-opt-${level}`));
const optionTexts = Array.from({ length: LEVEL_TOTAL }, (_, level) => el<HTMLElement>(`sr-opt-text-${level}`));
const optionPts = Array.from({ length: LEVEL_TOTAL }, (_, level) => el<HTMLElement>(`sr-opt-pts-${level}`));
const hintEl = el<HTMLElement>('sr-hint');
const noteEl = el<HTMLElement>('sr-note');
const noteLabel = el<HTMLElement>('sr-note-label');
const noteText = el<HTMLElement>('sr-note-text');
const backBtn = el<HTMLButtonElement>('sr-back');

/* ---------- 结果小票 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('sr-card');
const serialEls = [el<HTMLElement>('sr-serial'), el<HTMLElement>('sr-barcode-serial')];
const dateEls = [el<HTMLElement>('sr-date')];
const tagEls = Object.fromEntries(
  SCENES.map((scene) => [scene.key, el<HTMLElement>(`sr-tag-${scene.key}`)]),
) as Record<MetricKey, HTMLElement>;
const ptsEls = Object.fromEntries(
  SCENES.map((scene) => [scene.key, el<HTMLElement>(`sr-pts-${scene.key}`)]),
) as Record<MetricKey, HTMLElement>;
const costEl = el<HTMLElement>('sr-cost');
const rewardEl = el<HTMLElement>('sr-reward');
const scoreEl = el<HTMLElement>('sr-score');
const titleEl = el<HTMLElement>('sr-title');
const enEl = el<HTMLElement>('sr-en');
const verdictEl = el<HTMLElement>('sr-verdict');
const rangeEl = el<HTMLElement>('sr-range');
const stampEl = el<HTMLElement>('sr-stamp');
const lossEl = el<HTMLElement>('sr-loss');
const fixEl = el<HTMLElement>('sr-fix');
const barcodeEl = el<HTMLElement>('sr-barcode');

const downloadBtn = el<HTMLButtonElement>('sr-download');
const downloadLabel = el<HTMLElement>('sr-download-label');
const copyBtn = el<HTMLButtonElement>('sr-copy');
const copyLabel = el<HTMLElement>('sr-copy-label');
const toastEl = el<HTMLElement>('sr-toast');
const captionEl = el<HTMLElement>('sr-caption');

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let toastTimer: number | null = null;
let current: SalaryExportPayload | null = null;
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

/* ---------- 实时小票预览栏 ---------- */

function renderLive(freshIndex: number | null = null): void {
  const receipt = liveReceipt(choices);
  liveStatus.textContent =
    receipt.answered >= SCENE_TOTAL
      ? `已扫 ${receipt.answered} / ${SCENE_TOTAL} 项 · 正在出单…`
      : `已扫 ${receipt.answered} / ${SCENE_TOTAL} 项`;

  if (receipt.lines.length === 0) {
    liveLines.innerHTML = `<li class="sr-live-empty">${LIVE_EMPTY}</li>`;
  } else {
    liveLines.innerHTML = receipt.lines
      .map((line, lineIndex) => {
        const fresh = lineIndex === freshIndex ? ' is-new' : '';
        return `<li class="sr-live-line sr-live-line--${line.kind}${fresh}">
          <span class="sr-live-no">${String(lineIndex + 1).padStart(2, '0')}</span>
          <span class="sr-live-name">${line.title}</span>
          <span class="sr-live-tag">${line.short}</span>
          <span class="sr-live-lead" aria-hidden="true"></span>
          <span class="sr-live-pts">${line.pointsText}</span>
        </li>`;
      })
      .join('');
  }

  liveCost.textContent = receipt.cost === 0 ? '0' : `−${receipt.cost}`;
  liveReward.textContent = `+${receipt.reward}`;
}

/* ---------- 题目渲染 ---------- */

function renderProgress(activeIndex: number | null): void {
  const doneCount = choices.filter((choice) => choice !== null).length;
  progressEl.setAttribute('aria-valuenow', String(doneCount));
  segs.forEach((seg, i) => {
    const done = choices[i] !== null;
    seg.classList.toggle('is-done', done);
    seg.classList.toggle('is-current', activeIndex === i);
    seg.classList.toggle('is-cost', SCENES[i]?.kind === 'cost');
    seg.classList.toggle('is-reward', SCENES[i]?.kind === 'reward');
  });
}

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  stepCurrent.textContent = String(index + 1);
  stage.classList.remove('is-entering');

  const scene = SCENES[index];
  if (!scene) return;
  const prev = choices[index];

  sceneCode.textContent = scene.code;
  sceneBadge.textContent = `${KIND_LABEL[scene.kind]} · 最高 ${
    scene.kind === 'cost' ? '−' : '+'
  }${scene.weight} 分`;
  sceneBadge.classList.toggle('is-reward', scene.kind === 'reward');
  sceneTitle.textContent = scene.title;
  promptEl.textContent = scene.prompt;

  optionButtons.forEach((btn, level) => {
    const option = scene.levels[level];
    const points = pointsForLevel(scene, level);
    const isPrev = prev === level;
    optionTexts[level].textContent = option.text;
    optionPts[level].textContent = formatSignedPoints(scene.kind, points);
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.classList.toggle('sr-option--reward', scene.kind === 'reward');
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `第 ${level + 1} 档：${option.text}（${scene.kind === 'cost' ? '付出' : '回报'} ${points} 分）${
        isPrev ? '，上次选择，可改选' : ''
      }`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent = prev === null ? DEFAULT_HINT : `上次选了第 ${prev + 1} 档 · 点任意档位可改档`;
  noteEl.hidden = true;
  noteEl.classList.remove('is-show');
  noteText.textContent = '';
  backBtn.disabled = index === 0;

  renderProgress(index);
  renderLive();
}

function startQuiz(): void {
  clearTimers();
  choices = Array<number | null>(SCENE_TOTAL).fill(null);
  locked = false;
  current = null;
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  choices = Array<number | null>(SCENE_TOTAL).fill(null);
  index = 0;
  locked = false;
  stage.classList.remove('is-entering');
  renderLive();
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(level: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  const option = scene?.levels[level];
  if (!scene || !option) return;

  locked = true;
  choices[i] = level;
  for (let k = i + 1; k < SCENE_TOTAL; k += 1) choices[k] = null;

  optionButtons.forEach((btn, j) => {
    btn.disabled = true;
    btn.classList.remove('is-prev');
    btn.classList.toggle('is-picked', j === level);
    btn.classList.toggle('is-out', j !== level);
    btn.setAttribute('aria-pressed', j === level ? 'true' : 'false');
  });

  const points = pointsForLevel(scene, level);
  hintEl.hidden = true;
  noteLabel.textContent = `已录入小票 · ${scene.kind === 'cost' ? '付出' : '回报'} ${formatSignedPoints(
    scene.kind,
    points,
  )}`;
  noteText.textContent = option.note;
  noteEl.hidden = false;
  noteEl.classList.remove('is-show');
  void noteEl.offsetWidth;
  noteEl.classList.add('is-show');
  backBtn.disabled = false;

  renderProgress(i);
  renderLive(i);

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 520 : 760;
  const timer = window.setTimeout(() => {
    const next = i + 1;
    if (next >= SCENE_TOTAL) {
      finish();
      return;
    }
    renderQuestion(next);
    locked = false;
    if (window.scrollY > 4) scrollTop();
    if (!reduced) {
      stage.classList.add('is-entering');
      const inTimer = window.setTimeout(() => stage.classList.remove('is-entering'), 220);
      timers.push(inTimer);
    }
  }, feedbackMs);
  timers.push(timer);
}

function goBack(): void {
  if (viewQuiz.hidden || index === 0) return;
  clearTimers();
  locked = false;
  stage.classList.remove('is-entering');
  renderQuestion(index - 1);
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: SalaryExportPayload): void {
  const { result } = payload;

  cardEl.setAttribute('aria-label', `工位赚钱性价比小票：${result.title}`);
  serialEls.forEach((node) => {
    node.textContent = payload.serial;
  });
  dateEls.forEach((node) => {
    node.textContent = payload.date;
  });

  SCENES.forEach((scene, i) => {
    const level = payload.levels[i];
    tagEls[scene.key].textContent = scene.levels[level].short;
    ptsEls[scene.key].textContent = formatSignedPoints(scene.kind, pointsForLevel(scene, level));
  });

  costEl.textContent = payload.cost === 0 ? '0' : `−${payload.cost}`;
  rewardEl.textContent = `+${payload.reward}`;
  scoreEl.textContent = String(payload.ratio);
  titleEl.textContent = result.title;
  enEl.textContent = result.en;
  verdictEl.textContent = result.verdict;
  rangeEl.textContent = result.range;
  stampEl.textContent = result.stamp;
  stampEl.dataset.bill = result.id;
  lossEl.textContent = payload.biggestLossText;
  fixEl.textContent = payload.tip;
  barcodeEl.innerHTML = barcodeSvg({ seed: payload.serial, className: 'sr-barcode-svg' });
  captionEl.textContent = buildSalaryRatioCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  locked = false;
  const picks: SalaryPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  const score = scoreSalaryRatio(picks);
  current = payloadFromScore(score, formatSalaryRatioDate(new Date()));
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

optionButtons.forEach((btn, level) => {
  btn.addEventListener('click', () => selectChoice(level));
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
  const key = event.key.toLowerCase();
  if (['1', '2', '3', '4'].includes(key)) {
    event.preventDefault();
    selectChoice(Number(key) - 1);
    return;
  }
  const letterIndex = ['a', 'b', 'c', 'd'].indexOf(key);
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
  }, 2600);
}

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在打印小票…';
  try {
    const { dataUrl, filename } = await createSalaryRatioExport(current);
    triggerDownload(dataUrl, filename);
    openPosterPreview({
      dataUrl,
      filename,
      title: '你的工位性价比小票已出单',
      hint: '已自动下载 · 手机长按图片直接存',
    });
  } catch (error) {
    console.error('性价比小票导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildSalaryRatioCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的工位性价比');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

renderLive();
renderProgress(null);
renderQuestion(0);
