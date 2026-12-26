import {
  BARRAGE_ACTS,
  DIMENSIONS,
  SLIDER_ACTS,
  memoryFromAnswers,
  memoryMood,
  scoreOverthink,
  type DimScores,
  type OverthinkResult,
  type OverthinkTypeId,
} from '../lib/overthink-ct-core';
import {
  OVERTHINK_PROFILES,
  buildOverthinkInviteUrl,
  getOverthinkDuo,
  overthinkDuoHeadline,
  overthinkRarityText,
  parseFromOverthink,
  type OverthinkDuoMatch,
} from '../lib/overthink-ct-duo';
import {
  buildOverthinkCaption,
  createOverthinkExport,
  formatOverthinkDate,
} from '../lib/overthink-ct';
import { copyText } from '../lib/clipboard';
import { isPosterPreviewOpen, downloadAndOpenDualPoster } from '../lib/poster-preview';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollTop(): void {
  window.scrollTo({ top: 0, behavior: 'auto' });
}

const TOTAL = SLIDER_ACTS.length + BARRAGE_ACTS.length;

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');
const basePath = viewResult.dataset.base ?? '/office-lab/';

const coverInviteEl = el<HTMLElement>('ct-cover-invite');
const startBtn = el<HTMLButtonElement>('ct-start');
const quitBtn = el<HTMLButtonElement>('ct-quit');
const restartBtn = el<HTMLButtonElement>('ct-restart');

const currentEl = el<HTMLElement>('ct-current');
const progressEl = el<HTMLElement>('ct-progress');
const liveMemoryEl = el<HTMLElement>('ct-live-memory');
const liveTrackEl = el<HTMLElement>('ct-live-track');
const liveBarEl = el<HTMLElement>('ct-live-bar');
const liveMoodEl = el<HTMLElement>('ct-live-mood');

const actCodeEl = el<HTMLElement>('ct-act-code');
const actTitleEl = el<HTMLElement>('ct-act-title');
const actPromptEl = el<HTMLElement>('ct-act-prompt');

const sliderPanel = el<HTMLElement>('ct-slider-panel');
const levelTagEl = el<HTMLElement>('ct-level-tag');
const levelNameEl = el<HTMLElement>('ct-level-name');
const levelScriptEl = el<HTMLElement>('ct-level-script');
const rangeEl = el<HTMLInputElement>('ct-range');
const chipButtons = Array.from(
  el<HTMLElement>('ct-level-chips').querySelectorAll<HTMLButtonElement>('.ct-chip'),
);

const barragePanel = el<HTMLElement>('ct-barrage-panel');
const barrageListEl = el<HTMLElement>('ct-barrage-list');
const barrageCountEl = el<HTMLElement>('ct-barrage-count');
const barrageHintEl = el<HTMLElement>('ct-barrage-hint');

const backBtn = el<HTMLButtonElement>('ct-back');
const nextBtn = el<HTMLButtonElement>('ct-next');
const nextLabelEl = el<HTMLElement>('ct-next-label');
const navTipEl = el<HTMLElement>('ct-nav-tip');
const scanningEl = el<HTMLElement>('ct-scanning');
const scanSkipBtn = el<HTMLButtonElement>('ct-scan-skip');

const resultTitle = el<HTMLElement>('ct-result-title');
const rarityEl = el<HTMLElement>('ct-rarity');
const filmNo = el<HTMLElement>('ct-no');
const filmMemory = el<HTMLElement>('ct-memory');
const filmMood = el<HTMLElement>('ct-mood');
const filmName = el<HTMLElement>('ct-type-name');
const filmQuote = el<HTMLElement>('ct-film-quote');
const filmRole = el<HTMLElement>('ct-role');
const filmEn = el<HTMLElement>('ct-type-en');
const filmDate = el<HTMLElement>('ct-film-date');
const reportDate = el<HTMLElement>('ct-report-date');
const verdictEl = el<HTMLElement>('ct-verdict');
const shutdownEl = el<HTMLElement>('ct-shutdown');
const triggerEl = el<HTMLElement>('ct-trigger');
const ritualEl = el<HTMLElement>('ct-ritual');
const painBuddyEl = el<HTMLElement>('ct-pain-buddy');
const reliefBuddyEl = el<HTMLElement>('ct-relief-buddy');

const duoEl = el<HTMLElement>('ct-duo');
const duoBadgeEl = el<HTMLElement>('ct-duo-badge');
const duoPairEl = el<HTMLElement>('ct-duo-pair');
const duoLabelEl = el<HTMLElement>('ct-duo-label');
const duoScoreEl = el<HTMLElement>('ct-duo-score');
const duoReportEl = el<HTMLElement>('ct-duo-report');
const duoTipEl = el<HTMLElement>('ct-duo-tip');

const downloadBtn = el<HTMLButtonElement>('ct-download');
const downloadLabel = el<HTMLElement>('ct-download-label');
const copyBtn = el<HTMLButtonElement>('ct-copy');
const copyLabel = el<HTMLElement>('ct-copy-label');
const inviteBtn = el<HTMLButtonElement>('ct-invite');
const inviteLabel = el<HTMLElement>('ct-invite-label');
const toastEl = el<HTMLElement>('ct-toast');
const captionEl = el<HTMLElement>('ct-caption');

const fromOverthink: OverthinkTypeId | null = parseFromOverthink(
  new URLSearchParams(window.location.search).get('from'),
);

if (fromOverthink) {
  const other = OVERTHINK_PROFILES[fromOverthink];
  coverInviteEl.textContent = `你的同事发来脑内 CT：TA 是「${other.name}」· 测完解锁你们是内耗搭子还是止痛搭子`;
  coverInviteEl.hidden = false;
}

interface ResultPayload {
  result: OverthinkResult;
  dims: DimScores;
  memory: number;
  date: string;
}

let actIndex = 0;
let levels: [number, number, number] = [1, 1, 1];
let picks: [string[], string[]] = [[], []];
let barrageButtons: HTMLButtonElement[] = [];
let hintTimer: number | null = null;
let scanTimer: number | null = null;
let toastTimer: number | null = null;
let current: ResultPayload | null = null;
let currentDuo: OverthinkDuoMatch | null = null;
let exporting = false;

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

function clearHintTimer(): void {
  if (hintTimer !== null) {
    window.clearTimeout(hintTimer);
    hintTimer = null;
  }
  barrageHintEl.classList.remove('is-warn');
}

/* ---------- 实时内存监控 ---------- */

function updateLiveMemory(): void {
  const memory = memoryFromAnswers({ levels, picks });
  liveMemoryEl.textContent = String(memory);
  liveBarEl.style.width = `${memory}%`;
  liveTrackEl.setAttribute('aria-valuenow', String(memory));
  liveMoodEl.textContent = memoryMood(memory);
}

/* ---------- 进度 ---------- */

function renderProgress(): void {
  const segments = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
  segments.forEach((segment, i) => {
    segment.classList.toggle('is-done', i < actIndex);
    segment.classList.toggle('is-current', i === actIndex);
  });
  progressEl.setAttribute('aria-valuenow', String(actIndex + 1));
}

/* ---------- 幕 1–3：拉杆 ---------- */

function renderSliderLevel(value: number): void {
  const act = SLIDER_ACTS[actIndex];
  if (!act) return;
  const level = act.levels[value];
  if (!level) return;

  levelTagEl.textContent = `第 ${value} 档`;
  levelNameEl.textContent = level.label;
  levelScriptEl.textContent = level.script;
  levelTagEl.dataset.level = String(value);
  rangeEl.value = String(value);
  rangeEl.setAttribute('aria-valuetext', `第 ${value} 档 ${level.label}：${level.script}`);

  chipButtons.forEach((chip, index) => {
    const active = index === value;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setSliderLevel(value: number): void {
  if (actIndex >= SLIDER_ACTS.length) return;
  const clamped = Math.min(3, Math.max(0, Math.round(value)));
  levels[actIndex] = clamped;
  renderSliderLevel(clamped);
  updateLiveMemory();
}

/* ---------- 幕 4–5：弹幕多选 ---------- */

function setBarragePressed(button: HTMLButtonElement, pressed: boolean): void {
  button.classList.toggle('is-picked', pressed);
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
}

function updateBarrageState(): void {
  if (actIndex < SLIDER_ACTS.length) return;
  const picked = picks[actIndex - SLIDER_ACTS.length];
  if (!picked) return;

  const pickedSet = new Set(picked);
  for (const button of barrageButtons) {
    setBarragePressed(button, pickedSet.has(button.dataset.barrage ?? ''));
  }

  barrageCountEl.textContent = `已勾选 ${picked.length} / 3`;
  if (picked.length === 0) {
    barrageHintEl.textContent = '至少勾 1 条，最多 3 条';
  } else if (picked.length < 3) {
    barrageHintEl.textContent = `还可以再勾 ${3 - picked.length} 条`;
  } else {
    barrageHintEl.textContent = '勾满 3 条，点已选的可以取消';
  }
  nextBtn.disabled = picked.length === 0;
  updateLiveMemory();
}

function showBarrageHint(message: string): void {
  clearHintTimer();
  barrageHintEl.textContent = message;
  barrageHintEl.classList.add('is-warn');
  hintTimer = window.setTimeout(() => {
    hintTimer = null;
    barrageHintEl.classList.remove('is-warn');
    updateBarrageState();
  }, 1800);
}

function toggleBarrage(id: string): void {
  if (actIndex < SLIDER_ACTS.length) return;
  const picked = picks[actIndex - SLIDER_ACTS.length];
  if (!picked) return;
  const existing = picked.indexOf(id);
  if (existing >= 0) {
    picked.splice(existing, 1);
    clearHintTimer();
    updateBarrageState();
    return;
  }
  if (picked.length >= 3) {
    showBarrageHint('最多勾 3 条，给大脑留点内存');
    const button = barrageButtons.find((item) => item.dataset.barrage === id);
    if (button && !prefersReducedMotion()) {
      button.classList.remove('is-bump');
      void button.offsetWidth;
      button.classList.add('is-bump');
    }
    return;
  }
  clearHintTimer();
  picked.push(id);
  updateBarrageState();
}

function renderBarrageAct(): void {
  const act = BARRAGE_ACTS[actIndex - SLIDER_ACTS.length];
  if (!act) return;
  barrageListEl.replaceChildren();
  barrageButtons = act.barrages.map((barrage, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ct-barrage';
    button.dataset.barrage = barrage.id;
    button.setAttribute('aria-pressed', 'false');

    const tag = document.createElement('span');
    tag.className = 'ct-barrage-tag';
    tag.setAttribute('aria-hidden', 'true');
    tag.textContent = String(index + 1);

    const check = document.createElement('span');
    check.className = 'ct-barrage-check';
    check.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'ct-barrage-text';
    text.textContent = barrage.text;

    button.append(tag, text, check);
    button.addEventListener('click', () => toggleBarrage(barrage.id));
    barrageListEl.appendChild(button);
    return button;
  });
  updateBarrageState();
}

/* ---------- 幕渲染 ---------- */

function renderAct(): void {
  clearHintTimer();
  const isSlider = actIndex < SLIDER_ACTS.length;
  currentEl.textContent = String(actIndex + 1);
  renderProgress();

  if (isSlider) {
    const act = SLIDER_ACTS[actIndex];
    actCodeEl.textContent = act.code;
    actTitleEl.textContent = act.title;
    actPromptEl.textContent = act.prompt;
    sliderPanel.hidden = false;
    barragePanel.hidden = true;
    renderSliderLevel(levels[actIndex]);
    nextLabelEl.textContent = '下一幕';
    nextBtn.disabled = false;
    navTipEl.textContent = '拖动或点选 4 档循环强度，实时看大脑内存变化';
  } else {
    const act = BARRAGE_ACTS[actIndex - SLIDER_ACTS.length];
    actCodeEl.textContent = act.code;
    actTitleEl.textContent = act.title;
    actPromptEl.textContent = act.prompt;
    sliderPanel.hidden = true;
    barragePanel.hidden = false;
    renderBarrageAct();
    nextLabelEl.textContent = actIndex === TOTAL - 1 ? '生成我的 CT 报告' : '下一幕';
    navTipEl.textContent =
      actIndex === TOTAL - 1
        ? '选好最戳你的 1–3 条，出你的脑内 CT 胶片'
        : '勾选 1–3 条最戳你的深夜脑内弹幕';
  }

  backBtn.disabled = actIndex === 0;
  updateLiveMemory();
}

function clearScanTimer(): void {
  if (scanTimer !== null) {
    window.clearTimeout(scanTimer);
    scanTimer = null;
  }
  scanningEl.hidden = true;
}

function startQuiz(): void {
  clearScanTimer();
  levels = [1, 1, 1];
  picks = [[], []];
  actIndex = 0;
  current = null;
  currentDuo = null;
  showView('quiz');
  renderAct();
  scrollTop();
}

function quitToCover(): void {
  clearHintTimer();
  clearScanTimer();
  levels = [1, 1, 1];
  picks = [[], []];
  actIndex = 0;
  showView('cover');
  scrollTop();
}

function goNext(): void {
  if (viewQuiz.hidden || scanTimer !== null) return;
  if (actIndex < TOTAL - 1) {
    if (actIndex >= SLIDER_ACTS.length) {
      const picked = picks[actIndex - SLIDER_ACTS.length];
      if (!picked || picked.length === 0) return;
    }
    actIndex += 1;
    renderAct();
    scrollTop();
    return;
  }
  const finalPicked = picks[1];
  if (!finalPicked || finalPicked.length === 0) return;
  if (prefersReducedMotion()) {
    finish();
    return;
  }
  scanningEl.hidden = false;
  nextBtn.disabled = true;
  scanTimer = window.setTimeout(() => {
    clearScanTimer();
    finish();
  }, 560);
}

function goBack(): void {
  if (viewQuiz.hidden || actIndex === 0 || scanTimer !== null) return;
  actIndex -= 1;
  renderAct();
  scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: ResultPayload, duo: OverthinkDuoMatch | null): void {
  const { result, dims, memory, date } = payload;
  const profile = OVERTHINK_PROFILES[result.id];

  rarityEl.textContent = overthinkRarityText(result.id);
  filmNo.textContent = result.no;
  filmMemory.textContent = String(memory);
  filmMood.textContent = memoryMood(memory);
  filmName.textContent = result.name;
  filmQuote.textContent = result.verdict;
  filmRole.textContent = result.role;
  filmEn.textContent = result.en;
  filmDate.textContent = `SCAN ${date}`;
  reportDate.textContent = `SCAN ${date}`;
  verdictEl.textContent = result.verdict;
  shutdownEl.textContent = result.shutdown;
  triggerEl.textContent = result.trigger;
  ritualEl.textContent = result.ritual;
  painBuddyEl.textContent = profile.painBuddy;
  reliefBuddyEl.textContent = profile.reliefBuddy;

  DIMENSIONS.forEach((dimension) => {
    const value = dims[dimension.key];
    const valueEl = document.getElementById(`ct-dim-${dimension.key}`);
    if (valueEl) valueEl.textContent = String(value);
    const barEl = document.getElementById(`ct-dim-bar-${dimension.key}`);
    if (barEl) barEl.style.width = `${value}%`;
  });

  if (duo) {
    duoBadgeEl.textContent = duo.kind;
    duoPairEl.textContent = overthinkDuoHeadline(duo);
    duoLabelEl.textContent = duo.label;
    duoScoreEl.textContent = String(duo.score);
    duoReportEl.textContent = duo.report;
    duoTipEl.textContent = duo.tip;
    duoEl.hidden = false;
  } else {
    duoEl.hidden = true;
  }

  captionEl.textContent = buildOverthinkCaption({ result, dims, memory }, duo);
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
  inviteLabel.textContent = '邀请同事合拍 · 找找你的止痛搭子';
  downloadLabel.textContent = '保存 CT 报告 PNG';
}

function finish(): void {
  clearScanTimer();
  const score = scoreOverthink({ levels, picks });
  current = {
    result: score.result,
    dims: score.dims,
    memory: score.memory,
    date: formatOverthinkDate(new Date()),
  };
  currentDuo = fromOverthink ? getOverthinkDuo(current.result.id, fromOverthink) : null;
  renderResult(current, currentDuo);
  showView('result');
  scrollTop();
  resultTitle.focus({ preventScroll: true });
}

/* ---------- 事件 ---------- */

startBtn.addEventListener('click', startQuiz);
quitBtn.addEventListener('click', quitToCover);
restartBtn.addEventListener('click', startQuiz);
backBtn.addEventListener('click', goBack);
nextBtn.addEventListener('click', goNext);
scanSkipBtn.addEventListener('click', () => {
  if (scanTimer !== null) finish();
});
scanningEl.addEventListener('click', () => {
  if (scanTimer !== null) finish();
});

rangeEl.addEventListener('input', () => {
  setSliderLevel(Number(rangeEl.value));
});

chipButtons.forEach((chip, index) => {
  chip.addEventListener('click', () => setSliderLevel(index));
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen() || viewQuiz.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    quitToCover();
    return;
  }
  if (event.key === 'Backspace') {
    event.preventDefault();
    goBack();
    return;
  }
  if (actIndex < SLIDER_ACTS.length) {
    if (['1', '2', '3', '4'].includes(event.key)) {
      event.preventDefault();
      setSliderLevel(Number(event.key) - 1);
    }
    return;
  }
  if (event.key >= '1' && event.key <= '6') {
    const act = BARRAGE_ACTS[actIndex - SLIDER_ACTS.length];
    const barrage = act.barrages[Number(event.key) - 1];
    if (barrage) {
      event.preventDefault();
      toggleBarrage(barrage.id);
    }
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
  const original = downloadLabel.textContent ?? '保存 CT 报告 PNG';
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在出片…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的脑内 CT 报告已出片',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createOverthinkExport(current!, platform),
    });
  } catch (error) {
    console.error('CT 报告导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const caption = buildOverthinkCaption(
    {
      result: current.result,
      dims: current.dims,
      memory: current.memory,
    },
    currentDuo,
  );
  const ok = await copyText(caption);
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const url = buildOverthinkInviteUrl(window.location.origin, basePath, current.result.id);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast(`合拍链接已复制，发给同事看看谁给谁止痛：${url}`);
  } else {
    showToast(`手动复制合拍链接：${url}`);
  }
});

renderAct();
