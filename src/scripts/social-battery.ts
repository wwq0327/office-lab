import {
  BATTERY_STATE_LABEL,
  SCENES,
  chargeForChoices,
  formatSignedDelta,
  scoreSocialBattery,
  stateForCharge,
  type BatteryPicks,
  type SocialBatteryScore,
} from '../lib/social-battery-core';
import { batterySvg, stateColor } from '../lib/social-battery-art';
import {
  buildSocialBatteryCaption,
  createSocialBatteryExport,
  formatSocialBatteryDate,
  payloadFromScore,
  type SocialBatteryExportPayload,
} from '../lib/social-battery';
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
const OPTION_TOTAL = 3;
const DEFAULT_HINT = '凭第一体感选，别算太精。';
const DOWNLOAD_LABEL = '保存电量报告 PNG';
const COPY_LABEL = '复制配文 · 发「电量告急」';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('sb-start');
const quitBtn = el<HTMLButtonElement>('sb-quit');
const restartBtn = el<HTMLButtonElement>('sb-restart');

/* ---------- 顶部实时电池 ---------- */
const liveEl = el<HTMLElement>('sb-live');
const livePercent = el<HTMLElement>('sb-live-percent');
const liveFill = el<HTMLElement>('sb-live-fill');
const liveBar = el<HTMLElement>('sb-live-bar');
const liveState = el<HTMLElement>('sb-live-state');
const liveFloat = el<HTMLElement>('sb-live-float');
const liveVoice = el<HTMLElement>('sb-live-voice');
const progressEl = el<HTMLElement>('sb-progress');
const segs = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('sb-current');
const stage = el<HTMLElement>('sb-stage');
const sceneCode = el<HTMLElement>('sb-scene-code');
const sceneBadge = el<HTMLElement>('sb-scene-badge');
const sceneTitle = el<HTMLElement>('sb-scene-title');
const promptEl = el<HTMLElement>('sb-prompt');
const optionButtons = Array.from({ length: OPTION_TOTAL }, (_, level) =>
  el<HTMLButtonElement>(`sb-opt-${level}`),
);
const optionTexts = Array.from({ length: OPTION_TOTAL }, (_, level) =>
  el<HTMLElement>(`sb-opt-text-${level}`),
);
const optionDeltas = Array.from({ length: OPTION_TOTAL }, (_, level) =>
  el<HTMLElement>(`sb-opt-delta-${level}`),
);
const hintEl = el<HTMLElement>('sb-hint');
const noteEl = el<HTMLElement>('sb-fb-note');
const noteLabel = el<HTMLElement>('sb-fb-label');
const noteText = el<HTMLElement>('sb-fb-text');
const backBtn = el<HTMLButtonElement>('sb-back');

/* ---------- 结果报告卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const cardEl = el<HTMLElement>('sb-card');
const serialEl = el<HTMLElement>('sb-serial');
const dateEl = el<HTMLElement>('sb-date');
const percentEl = el<HTMLElement>('sb-percent');
const stateLabelEl = el<HTMLElement>('sb-state-label');
const batteryBox = el<HTMLElement>('sb-battery');
const titleEl = el<HTMLElement>('sb-title');
const enEl = el<HTMLElement>('sb-en');
const rangeEl = el<HTMLElement>('sb-range');
const dimEls = {
  highFreq: el<HTMLElement>('sb-dim-high-freq'),
  smallTalk: el<HTMLElement>('sb-dim-small-talk'),
  recovery: el<HTMLElement>('sb-dim-recovery'),
};
const barEls = {
  highFreq: el<HTMLElement>('sb-bar-high-freq'),
  smallTalk: el<HTMLElement>('sb-bar-small-talk'),
  recovery: el<HTMLElement>('sb-bar-recovery'),
};
const diagnosisEl = el<HTMLElement>('sb-diagnosis');
const topEl = el<HTMLElement>('sb-top');
const tipEl = el<HTMLElement>('sb-tip');
const colleagueEl = el<HTMLElement>('sb-colleague-note');

const downloadBtn = el<HTMLButtonElement>('sb-download');
const downloadLabel = el<HTMLElement>('sb-download-label');
const copyBtn = el<HTMLButtonElement>('sb-copy');
const copyLabel = el<HTMLElement>('sb-copy-label');
const toastEl = el<HTMLElement>('sb-toast');
const captionEl = el<HTMLElement>('sb-caption');

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let toastTimer: number | null = null;
let current: SocialBatteryExportPayload | null = null;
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

/* ---------- 顶部实时电池渲染 ---------- */

function renderBattery(limit: number, floatDelta?: number): void {
  const charge = chargeForChoices(choices, limit);
  const state = stateForCharge(charge);

  livePercent.textContent = String(charge);
  liveFill.style.width = `${Math.max(0, Math.min(100, charge))}%`;
  liveBar.setAttribute('aria-valuenow', String(charge));
  liveState.textContent = BATTERY_STATE_LABEL[state];
  liveEl.classList.remove('is-low', 'is-mid', 'is-high');
  liveEl.classList.add(`is-${state}`);

  if (floatDelta !== undefined) {
    const text = formatSignedDelta(floatDelta);
    liveFloat.textContent = text;
    liveFloat.classList.remove('is-show', 'is-drain', 'is-charge');
    liveFloat.classList.add(floatDelta > 0 ? 'is-charge' : 'is-drain');
    void liveFloat.offsetWidth;
    liveFloat.classList.add('is-show');
    liveVoice.textContent = `社交电量 ${text}，当前 ${charge}%，${BATTERY_STATE_LABEL[state]}`;
  } else {
    liveFloat.classList.remove('is-show');
    liveFloat.textContent = '';
  }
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
  sceneBadge.textContent = `${scene.dimLabel}场景`;
  sceneTitle.textContent = scene.title;
  promptEl.textContent = scene.prompt;

  optionButtons.forEach((btn, level) => {
    const option = scene.options[level];
    const deltaText = formatSignedDelta(option.delta);
    const isPrev = prev === level;
    optionTexts[level].textContent = option.text;
    optionDeltas[level].textContent = deltaText;
    optionDeltas[level].classList.toggle('is-charge', option.delta > 0);
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `${String.fromCharCode(65 + level)}：${option.text}（社交电量 ${deltaText}）${
        isPrev ? '，上次选择，可改选' : ''
      }`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent = prev === null ? DEFAULT_HINT : `上次选了 ${String.fromCharCode(65 + prev)} · 点任意选项可改选`;
  noteEl.hidden = true;
  noteEl.classList.remove('is-show');
  noteText.textContent = '';
  backBtn.disabled = index === 0;

  renderBattery(index);
  renderProgress(index, index);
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
  renderBattery(0);
  renderProgress(0, null);
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(level: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  const option = scene?.options[level];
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

  const deltaText = formatSignedDelta(option.delta);
  hintEl.hidden = true;
  noteLabel.textContent = `已记录 · 社交电量 ${deltaText}`;
  noteText.textContent = option.note;
  noteEl.hidden = false;
  noteEl.classList.remove('is-show');
  void noteEl.offsetWidth;
  noteEl.classList.add('is-show');
  backBtn.disabled = i === 0;

  renderBattery(i + 1, option.delta);
  renderProgress(i + 1, null);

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
  // 返回上一幕时 renderQuestion 会按前缀重新结算电量，当前幕旧选择自动回滚
  renderQuestion(index - 1);
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: SocialBatteryExportPayload): void {
  const { result, state } = payload;
  cardEl.setAttribute('aria-label', `社交电量健康报告：${result.title}`);
  cardEl.style.setProperty('--sb-state', stateColor(state));
  serialEl.textContent = payload.serial;
  dateEl.textContent = payload.date;
  percentEl.textContent = String(payload.charge);
  stateLabelEl.textContent = BATTERY_STATE_LABEL[state];
  batteryBox.innerHTML = batterySvg({ percent: payload.charge, className: 'sb-battery-svg' });
  titleEl.textContent = result.title;
  enEl.textContent = result.en;
  rangeEl.textContent = result.range;

  dimEls.highFreq.textContent = String(payload.dimensions.highFreq);
  dimEls.smallTalk.textContent = String(payload.dimensions.smallTalk);
  dimEls.recovery.textContent = String(payload.dimensions.recovery);
  barEls.highFreq.style.width = `${payload.dimensions.highFreq}%`;
  barEls.smallTalk.style.width = `${payload.dimensions.smallTalk}%`;
  barEls.recovery.style.width = `${payload.dimensions.recovery}%`;

  diagnosisEl.textContent = result.diagnosis;
  topEl.textContent = payload.topDrainText;
  tipEl.textContent = payload.tip;
  colleagueEl.textContent = `「${result.colleagueNote}」`;
  captionEl.textContent = buildSocialBatteryCaption(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  locked = false;
  const picks: BatteryPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
    choices[5] ?? 0,
  ];
  const score: SocialBatteryScore = scoreSocialBattery(picks);
  current = payloadFromScore(score, formatSocialBatteryDate(new Date()));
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
  if (['1', '2', '3'].includes(key)) {
    event.preventDefault();
    selectChoice(Number(key) - 1);
    return;
  }
  const letterIndex = ['a', 'b', 'c'].indexOf(key);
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
  downloadLabel.textContent = '正在生成报告…';
  try {
    const { dataUrl, filename } = await createSocialBatteryExport(current);
    triggerDownload(dataUrl, filename);
    openPosterPreview({
      dataUrl,
      filename,
      title: '你的社交电量报告已生成',
      hint: '已自动下载 · 手机长按图片直接存',
    });
  } catch (error) {
    console.error('社交电量报告导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildSocialBatteryCaption(current));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去发「电量告急」');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

renderBattery(0);
renderProgress(0, null);
renderQuestion(0);
