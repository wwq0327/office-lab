import {
  QUESTIONS,
  barcodeSvg,
  leanOf,
  scoreFit,
  tiltFromChoices,
  type DimensionKey,
} from '../lib/company-fit-core';
import {
  buildCompanyFitCaption,
  createCompanyFitExport,
  formatFitDate,
  type CompanyFitExportPayload,
} from '../lib/company-fit';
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
  window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
}

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('fit-start');
const backBtn = el<HTMLButtonElement>('fit-back');
const quitBtn = el<HTMLButtonElement>('fit-quit');
const restartBtn = el<HTMLButtonElement>('fit-restart');

const qCurrent = el<HTMLElement>('q-current');
const qPrompt = el<HTMLElement>('q-prompt');
const qCardA = el<HTMLButtonElement>('q-card-a');
const qCardB = el<HTMLButtonElement>('q-card-b');
const qTextA = el<HTMLElement>('q-text-a');
const qTextB = el<HTMLElement>('q-text-b');
const qComment = el<HTMLElement>('q-comment');
const qStage = el<HTMLElement>('q-stage');
const qProgress = el<HTMLElement>('q-progress');
const pair = el<HTMLElement>('fit-pair');
const scale = el<HTMLElement>('fit-scale');
const scaleRead = el<HTMLElement>('scale-read');

const resultTitle = el<HTMLElement>('result-title');
const passNo = el<HTMLElement>('pass-no');
const passCode = el<HTMLElement>('pass-code');
const passEn = el<HTMLElement>('pass-en');
const passName = el<HTMLElement>('pass-name');
const passSub = el<HTMLElement>('pass-sub');
const passGate = el<HTMLElement>('pass-gate');
const passSeat = el<HTMLElement>('pass-seat');
const passDate = el<HTMLElement>('pass-date');
const passTruth = el<HTMLElement>('pass-truth');
const passPitfall = el<HTMLElement>('pass-pitfall');
const passQuestion = el<HTMLElement>('pass-question');
const passBarcode = el<HTMLElement>('pass-barcode');
const passStubCode = el<HTMLElement>('pass-stub-code');
const passStubDate = el<HTMLElement>('pass-stub-date');
const passDims = el<HTMLElement>('pass-dims');

const downloadBtn = el<HTMLButtonElement>('fit-download');
const downloadLabel = el<HTMLElement>('fit-download-label');
const copyBtn = el<HTMLButtonElement>('fit-copy');
const copyLabel = el<HTMLElement>('fit-copy-label');
const toastEl = el<HTMLElement>('fit-toast');
const captionEl = el<HTMLElement>('fit-caption');

const TOTAL = QUESTIONS.length;

let answers: number[] = [];
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: CompanyFitExportPayload | null = null;
let exporting = false;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
  advanceFn = null;
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 土壤天平 ---------- */

function updateScale(partial: number[]): void {
  const tilt = tiltFromChoices(partial);
  const angle = Number((tilt * 24).toFixed(1));
  scale.style.setProperty('--tilt', `${angle}deg`);
  scale.style.setProperty('--tilt-inv', `${-angle}deg`);
  const lean = leanOf(tilt);
  scale.dataset.lean = lean;
  scaleRead.textContent = `土壤天平：${lean}`;
}

/* ---------- 进度 ---------- */

function renderProgress(answeredCount: number): void {
  const segments = Array.from(qProgress.querySelectorAll<HTMLElement>('i'));
  segments.forEach((segment, index) => {
    segment.classList.toggle('is-done', index < answeredCount);
    segment.classList.toggle('is-current', index === answeredCount);
  });
  qProgress.setAttribute('aria-valuenow', String(answeredCount));
}

/* ---------- 题目渲染 ---------- */

function renderQuestion(index: number): void {
  const question = QUESTIONS[index];
  qCurrent.textContent = String(index + 1);
  qPrompt.textContent = question.prompt;
  qTextA.textContent = question.options[0].text;
  qTextB.textContent = question.options[1].text;

  const cards: Array<[HTMLButtonElement, string, string]> = [
    [qCardA, 'A', question.options[0].text],
    [qCardB, 'B', question.options[1].text],
  ];
  for (const [card, letter, text] of cards) {
    card.disabled = false;
    card.classList.remove('is-picked', 'is-out');
    card.setAttribute('aria-pressed', 'false');
    card.setAttribute('aria-label', `选项 ${letter}：${text}`);
  }

  qComment.textContent = '';
  qComment.classList.remove('is-show');
  pair.classList.remove('is-swipe-a', 'is-swipe-b');
  qStage.classList.remove('is-leaving', 'is-entering');
  backBtn.disabled = index === 0;

  renderProgress(index);
  updateScale(answers.slice(0, index));
}

function startQuiz(): void {
  clearTimers();
  answers = [];
  locked = false;
  current = null;
  pair.classList.remove('is-swipe-a', 'is-swipe-b');
  qStage.classList.remove('is-leaving', 'is-entering');
  updateScale([]);
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  answers = [];
  locked = false;
  pair.classList.remove('is-swipe-a', 'is-swipe-b');
  qStage.classList.remove('is-leaving', 'is-entering');
  qComment.classList.remove('is-show');
  updateScale([]);
  showView('cover');
  scrollTop();
}

/* ---------- 选择与流转 ---------- */

function selectChoice(choice: number): void {
  if (locked || viewQuiz.hidden) return;
  const index = answers.length;
  if (index >= TOTAL) return;

  locked = true;
  answers.push(choice);
  updateScale(answers);

  const question = QUESTIONS[index];
  const cards: HTMLButtonElement[] = [qCardA, qCardB];
  cards.forEach((card, cardIndex) => {
    const picked = cardIndex === choice;
    card.disabled = true;
    card.classList.toggle('is-picked', picked);
    card.classList.toggle('is-out', !picked);
    card.setAttribute('aria-pressed', picked ? 'true' : 'false');
  });
  pair.classList.remove('is-swipe-a', 'is-swipe-b');

  qComment.textContent = `${question.options[choice].comment}（点此跳过 →）`;
  qComment.classList.add('is-show');
  qComment.style.cursor = 'pointer';
  backBtn.disabled = false;

  const reduced = prefersReducedMotion();
  const flashMs = reduced ? 280 : 620;
  const switchMs = reduced ? 0 : 160;

  const proceed = (): void => {
    clearTimers();
    if (answers.length >= TOTAL) {
      finish();
      return;
    }
    qStage.classList.add('is-leaving');
    const outTimer = window.setTimeout(() => {
      renderQuestion(answers.length);
      qStage.classList.add('is-entering');
      const inTimer = window.setTimeout(
        () => {
          qStage.classList.remove('is-entering');
          locked = false;
        },
        reduced ? 0 : 220,
      );
      timers.push(inTimer);
    }, switchMs);
    timers.push(outTimer);
  };
  advanceFn = proceed;
  const flashTimer = window.setTimeout(proceed, flashMs);
  timers.push(flashTimer);
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: CompanyFitExportPayload): void {
  const { result, values, date } = payload;
  passNo.textContent = result.no;
  passCode.textContent = result.code;
  passEn.textContent = result.en;
  passName.textContent = result.name;
  passSub.textContent = result.subtitle;
  passTruth.textContent = result.truth;
  passPitfall.textContent = result.pitfall;
  passQuestion.textContent = result.interview;
  passGate.textContent = result.gate;
  passSeat.textContent = result.seat;
  passDate.textContent = date;
  passBarcode.innerHTML = barcodeSvg(`${result.code}-${date}`, 44);
  passStubCode.textContent = `${result.code} · GATE ${result.gate} · SEAT ${result.seat}`;
  passStubDate.textContent = `CUR → ${result.code} · ${date}`;

  passDims.querySelectorAll<HTMLElement>('.pass-dim').forEach((row) => {
    const key = row.dataset.dim as DimensionKey | undefined;
    if (!key) return;
    const value = values[key];
    const fill = row.querySelector<HTMLElement>('.pass-dim-track i');
    const number = row.querySelector<HTMLElement>('b');
    if (fill) fill.style.width = `${value}%`;
    if (number) number.textContent = String(value);
  });

  captionEl.textContent = buildCompanyFitCaption(result, values);
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
}

function finish(): void {
  clearTimers();
  const score = scoreFit(answers);
  current = {
    result: score.result,
    values: score.values,
    date: formatFitDate(new Date()),
  };
  renderResult(current);
  showView('result');
  scrollTop();
  resultTitle.focus({ preventScroll: true });
}

/* ---------- 事件 ---------- */

startBtn.addEventListener('click', startQuiz);
backBtn.addEventListener('click', () => {
  if (viewQuiz.hidden || answers.length === 0) return;
  clearTimers();
  if (locked) answers.pop();
  else answers.pop();
  locked = false;
  renderQuestion(answers.length);
});
qComment.addEventListener('click', () => {
  if (advanceFn) advanceFn();
});
quitBtn.addEventListener('click', quitToCover);
restartBtn.addEventListener('click', startQuiz);

qCardA.addEventListener('click', () => selectChoice(0));
qCardB.addEventListener('click', () => selectChoice(1));

/* 可选左右轻划：向左选 A，向右选 B */
let drag: { id: number; x: number; y: number; axis: 'x' | 'y' | null } | null = null;

pair.addEventListener('pointerdown', (event) => {
  if (locked || viewQuiz.hidden) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
});

pair.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
    drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  }
  if (drag.axis !== 'x') return;
  pair.classList.toggle('is-swipe-a', dx <= -18);
  pair.classList.toggle('is-swipe-b', dx >= 18);
});

function endDrag(event: PointerEvent, cancelled: boolean): void {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  pair.classList.remove('is-swipe-a', 'is-swipe-b');
  drag = null;
  if (cancelled) return;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
    selectChoice(dx < 0 ? 0 : 1);
  }
}

pair.addEventListener('pointerup', (event) => endDrag(event, false));
pair.addEventListener('pointercancel', (event) => endDrag(event, true));

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen() || viewQuiz.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    quitToCover();
    return;
  }
  if (locked) return;
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A' || event.key === '1') {
    event.preventDefault();
    selectChoice(0);
  } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D' || event.key === '2') {
    event.preventDefault();
    selectChoice(1);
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
  const original = downloadLabel.textContent ?? '保存登机牌 PNG';
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在出票…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的职场登机牌已出票',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createCompanyFitExport(current!, platform),
    });
  } catch (error) {
    console.error('登机牌导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const caption = buildCompanyFitCaption(current.result, current.values);
  const ok = await copyText(caption);
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

updateScale([]);
renderProgress(0);
