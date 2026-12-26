import {
  BOUNDARY_DIMENSIONS,
  DIM_ORDER,
  HARDNESS_LABEL,
  SCENES,
  getDimension,
  meterStatus,
  scoreBoundary,
  type BoundaryDimScores,
  type BoundaryId,
  type BoundaryPicks,
  type BoundaryScore,
} from '../lib/boundary-shield-core';
import {
  BOUNDARY_PROFILES,
  boundaryDuoHeadline,
  boundaryRarityText,
  buildBoundaryInviteUrl,
  getBoundaryDuo,
  parseFromBoundary,
  type BoundaryDuoMatch,
} from '../lib/boundary-shield-duo';
import { shieldSvg } from '../lib/boundary-shield-art';
import {
  buildBoundaryCaption,
  createBoundaryExport,
  formatBoundaryDate,
  type BoundaryExportPayload,
} from '../lib/boundary-shield';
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

function scrollTop(smooth = false): void {
  window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant' });
}

const LETTERS = ['A', 'B', 'C'] as const;
const SCENE_TOTAL = SCENES.length;
const DEFAULT_HINT = '凭第一反应选，别急着当好人。';
const DOWNLOAD_LABEL = '保存防御说明书 PNG';
const COPY_LABEL = '复制配文 · 发朋友圈立边界';
const INVITE_LABEL = '邀请同事合拍 · 测边界搭子';
const COPY_ALL_LABEL = '复制全套 3 句';
const NEUTRAL_SCORE = 50;

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');
const basePath = viewResult.dataset.base ?? '/office-lab/';

const coverInviteEl = el<HTMLElement>('bs-cover-invite');
const startBtn = el<HTMLButtonElement>('bs-start');
const quitBtn = el<HTMLButtonElement>('bs-quit');
const restartBtn = el<HTMLButtonElement>('bs-restart');

/* ---------- 盾牌防线仪 ---------- */
const stepCurrent = el<HTMLElement>('bs-current');
const defenseEl = el<HTMLElement>('bs-defense');
const meterShield = el<HTMLElement>('bs-meter-shield');
const meterMsg = el<HTMLElement>('bs-meter-msg');
const segsEl = el<HTMLElement>('bs-segs');
const segs = Array.from(segsEl.querySelectorAll<HTMLElement>('i'));
const dimFillEls = Object.fromEntries(
  BOUNDARY_DIMENSIONS.map((dim) => [dim.key, document.querySelector<HTMLElement>(`[data-dim-fill="${dim.key}"]`)]),
) as Record<(typeof DIM_ORDER)[number], HTMLElement | null>;
const dimValEls = Object.fromEntries(
  BOUNDARY_DIMENSIONS.map((dim) => [dim.key, document.querySelector<HTMLElement>(`[data-dim-val="${dim.key}"]`)]),
) as Record<(typeof DIM_ORDER)[number], HTMLElement | null>;

/* ---------- 题目 ---------- */
const stage = el<HTMLElement>('bs-stage');
const sceneCode = el<HTMLElement>('bs-scene-code');
const sceneTitle = el<HTMLElement>('bs-scene-title');
const sceneDim = el<HTMLElement>('bs-scene-dim');
const promptEl = el<HTMLElement>('bs-prompt');
const optionButtons = [0, 1, 2].map((i) => el<HTMLButtonElement>(`bs-opt-${i}`));
const optionTexts = [0, 1, 2].map((i) => el<HTMLElement>(`bs-opt-text-${i}`));
const hintEl = el<HTMLElement>('bs-hint');
const noteEl = el<HTMLElement>('bs-note');
const noteLabel = el<HTMLElement>('bs-note-label');
const noteText = el<HTMLElement>('bs-note-text');
const backBtn = el<HTMLButtonElement>('bs-back');

/* ---------- 结果卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const rarityEl = el<HTMLElement>('bs-rarity');
const cardEl = el<HTMLElement>('bs-card');
const noEls = [el<HTMLElement>('bs-no'), el<HTMLElement>('bs-meta-no')];
const dateEls = [el<HTMLElement>('bs-date'), el<HTMLElement>('bs-meta-date')];
const titleEl = el<HTMLElement>('bs-title');
const enEl = el<HTMLElement>('bs-en');
const modelEl = el<HTMLElement>('bs-model');
const badgeEl = el<HTMLElement>('bs-badge');
const scoreEl = el<HTMLElement>('bs-score');
const dimValById = Object.fromEntries(
  DIM_ORDER.map((key) => [key, el<HTMLElement>(`bs-dim-${key}`)]),
) as Record<(typeof DIM_ORDER)[number], HTMLElement>;
const dimCells = Object.fromEntries(
  DIM_ORDER.map((key) => [
    key,
    [0, 1, 2, 3].map((cell) => document.querySelector<HTMLElement>(`[data-dim-cell="${key}-${cell}"]`)),
  ]),
) as Record<(typeof DIM_ORDER)[number], Array<HTMLElement | null>>;
const verdictEl = el<HTMLElement>('bs-verdict');
const buddyEl = el<HTMLElement>('bs-buddy');
const nemesisEl = el<HTMLElement>('bs-nemesis');
const weakLabelEl = el<HTMLElement>('bs-weak-label');
const scriptsSub = el<HTMLElement>('bs-scripts-sub');
const scriptTexts = [0, 1, 2].map((i) => el<HTMLElement>(`bs-script-text-${i}`));
const copyOneBtns = [0, 1, 2].map((i) => el<HTMLButtonElement>(`bs-copy-script-${i}`));
const copyAllBtn = el<HTMLButtonElement>('bs-copy-all');

const duoEl = el<HTMLElement>('bs-duo');
const duoBadgeEl = el<HTMLElement>('bs-duo-badge');
const duoPairEl = el<HTMLElement>('bs-duo-pair');
const duoLabelEl = el<HTMLElement>('bs-duo-label');
const duoScoreEl = el<HTMLElement>('bs-duo-score');
const duoReportEl = el<HTMLElement>('bs-duo-report');
const duoTipEl = el<HTMLElement>('bs-duo-tip');

const downloadBtn = el<HTMLButtonElement>('bs-download');
const downloadLabel = el<HTMLElement>('bs-download-label');
const copyBtn = el<HTMLButtonElement>('bs-copy');
const copyLabel = el<HTMLElement>('bs-copy-label');
const inviteBtn = el<HTMLButtonElement>('bs-invite');
const inviteLabel = el<HTMLElement>('bs-invite-label');
const toastEl = el<HTMLElement>('bs-toast');
const captionEl = el<HTMLElement>('bs-caption');

const fromBoundary: BoundaryId | null = parseFromBoundary(
  new URLSearchParams(window.location.search).get('from'),
);

if (fromBoundary) {
  const other = BOUNDARY_PROFILES[fromBoundary];
  coverInviteEl.textContent = `你的同事发来边界合拍：TA 是「${other.title}」· 测完解锁你们是边界搭子还是越界天敌`;
  coverInviteEl.hidden = false;
}

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let toastTimer: number | null = null;
let scriptTimers: Array<number | null> = [null, null, null];
let copyAllTimer: number | null = null;
let current: BoundaryExportPayload | null = null;
let currentDuo: BoundaryDuoMatch | null = null;
let exporting = false;
let advanceCallback: (() => void) | null = null;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
  advanceCallback = null;
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 盾牌防线仪 ---------- */

function renderMeter(activeIndex: number | null, hitIndex: number | null = null): void {
  const pickedCount = choices.filter((choice) => choice !== null).length;
  const dims: BoundaryDimScores = { time: 0, duty: 0, emotion: 0 };
  let total = 0;

  choices.forEach((choice, i) => {
    if (choice === null) return;
    const option = SCENES[i]?.options[choice];
    if (!option) return;
    total += option.hardness;
    dims[SCENES[i].dim] += option.hardness;
  });

  const defense = pickedCount === 0 ? NEUTRAL_SCORE : Math.round((total / (pickedCount * 2)) * 100);

  defenseEl.textContent = pickedCount === 0 ? '--' : String(defense);
  meterMsg.textContent = meterStatus(pickedCount, defense);
  meterShield.innerHTML = shieldSvg({ score: defense, className: 'bs-shield-svg' });
  segsEl.setAttribute('aria-valuenow', String(pickedCount));

  segs.forEach((seg, i) => {
    const choice = choices[i];
    const hardness = choice === null || choice === undefined ? null : (SCENES[i]?.options[choice]?.hardness ?? null);
    seg.classList.toggle('is-done', hardness !== null);
    seg.classList.remove('is-soft', 'is-flex', 'is-hard');
    if (hardness !== null) {
      seg.classList.add(hardness === 0 ? 'is-soft' : hardness === 1 ? 'is-flex' : 'is-hard');
    }
    seg.classList.toggle('is-current', activeIndex === i);
    seg.classList.toggle('is-hit', hitIndex === i);
  });

  BOUNDARY_DIMENSIONS.forEach((dim) => {
    const value = dims[dim.key];
    const fill = dimFillEls[dim.key];
    const val = dimValEls[dim.key];
    if (fill) {
      fill.style.width = `${(value / 4) * 100}%`;
      fill.parentElement?.classList.toggle('is-hot', value >= 3);
    }
    if (val) val.textContent = `${value}/4`;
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
  sceneTitle.textContent = scene.title;
  sceneDim.textContent = getDimension(scene.dim).label;
  promptEl.textContent = scene.prompt;

  optionButtons.forEach((btn, i) => {
    const text = scene.options[i].text;
    optionTexts[i].textContent = text;
    const isPrev = prev === i;
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `选项 ${LETTERS[i]}：${text}${isPrev ? '（上次选择，可改选）' : ''}`,
    );
  });

  hintEl.hidden = false;
  hintEl.textContent = prev === null ? DEFAULT_HINT : `上次选了 ${LETTERS[prev]} · 点任意选项可改选`;
  noteEl.hidden = true;
  noteEl.classList.remove('is-show');
  noteText.textContent = '';
  backBtn.disabled = index === 0;

  renderMeter(index);
}

function startQuiz(): void {
  clearTimers();
  choices = Array<number | null>(SCENE_TOTAL).fill(null);
  locked = false;
  current = null;
  resetScriptCopyState();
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
  renderMeter(null);
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(choice: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  const option = scene?.options[choice];
  if (!scene || !option) return;

  locked = true;
  choices[i] = choice;
  for (let k = i + 1; k < SCENE_TOTAL; k += 1) choices[k] = null;

  optionButtons.forEach((btn, j) => {
    btn.disabled = true;
    btn.classList.remove('is-prev');
    btn.classList.toggle('is-picked', j === choice);
    btn.classList.toggle('is-out', j !== choice);
    btn.setAttribute('aria-pressed', j === choice ? 'true' : 'false');
  });

  hintEl.hidden = true;
  noteLabel.textContent = `防线动作 · ${HARDNESS_LABEL[option.hardness]}`;
  noteText.textContent = option.note;
  noteEl.hidden = false;
  noteEl.classList.remove('is-show');
  void noteEl.offsetWidth;
  noteEl.classList.add('is-show');
  backBtn.disabled = false;

  renderMeter(i, i);

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 700 : 980;
  const proceed = (): void => {
    clearTimers();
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
      const inTimer = window.setTimeout(() => stage.classList.remove('is-entering'), 240);
      timers.push(inTimer);
    }
  };
  advanceCallback = proceed;
  const timer = window.setTimeout(proceed, feedbackMs);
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

function resetScriptCopyState(): void {
  for (const timer of scriptTimers) if (timer !== null) window.clearTimeout(timer);
  scriptTimers = [null, null, null];
  if (copyAllTimer !== null) {
    window.clearTimeout(copyAllTimer);
    copyAllTimer = null;
  }
  copyOneBtns.forEach((btn) => {
    btn.textContent = '复制';
    btn.classList.remove('is-done');
    btn.disabled = false;
  });
  copyAllBtn.textContent = COPY_ALL_LABEL;
  copyAllBtn.classList.remove('is-done');
}

function renderResult(payload: BoundaryExportPayload, duo: BoundaryDuoMatch | null): void {
  const { result, dims, defense, weakest, scripts, date } = payload;
  const weakDim = getDimension(weakest);
  const profile = BOUNDARY_PROFILES[result.id];

  cardEl.setAttribute('aria-label', `职场边界防御说明书：${result.title}`);
  rarityEl.textContent = boundaryRarityText(result.id);
  noEls.forEach((node) => {
    node.textContent = result.no;
  });
  dateEls.forEach((node) => {
    node.textContent = date;
  });
  titleEl.textContent = result.title;
  enEl.textContent = result.en;
  modelEl.textContent = result.modelLabel;
  badgeEl.innerHTML = shieldSvg({ score: defense, className: 'bs-shield-svg' });
  scoreEl.textContent = String(defense);

  DIM_ORDER.forEach((key) => {
    const value = dims[key];
    dimValById[key].textContent = String(value);
    dimCells[key].forEach((cell, cellIndex) => {
      cell?.classList.toggle('is-on', cellIndex < value);
    });
  });

  verdictEl.textContent = result.verdict;
  buddyEl.textContent = profile.buddy;
  nemesisEl.textContent = profile.nemesis;
  weakLabelEl.textContent = weakDim.label;
  scriptsSub.textContent = `针对你的薄弱防线「${weakDim.label}」：${weakDim.weakHint}。`;
  scriptTexts.forEach((node, i) => {
    node.textContent = scripts[i] ?? '';
  });

  if (duo) {
    duoBadgeEl.textContent = duo.kind;
    duoPairEl.textContent = boundaryDuoHeadline(duo);
    duoLabelEl.textContent = duo.label;
    duoScoreEl.textContent = String(duo.score);
    duoReportEl.textContent = duo.report;
    duoTipEl.textContent = duo.tip;
    duoEl.hidden = false;
  } else {
    duoEl.hidden = true;
  }

  captionEl.textContent = buildBoundaryCaption({ result, dims, defense, weakest, scripts }, duo);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
  resetScriptCopyState();
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  locked = false;
  const picks: BoundaryPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
    choices[5] ?? 0,
  ];
  const score: BoundaryScore = scoreBoundary(picks);
  current = {
    result: score.result,
    dims: score.dims,
    defense: score.defense,
    weakest: score.weakest,
    scripts: score.scripts,
    date: formatBoundaryDate(new Date()),
  };
  currentDuo = fromBoundary ? getBoundaryDuo(current.result.id, fromBoundary) : null;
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
noteEl.addEventListener('click', () => {
  if (advanceCallback) advanceCallback();
});

optionButtons.forEach((btn, choiceIndex) => {
  btn.addEventListener('click', () => selectChoice(choiceIndex));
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
  const letterIndex = ['a', 'b', 'c'].indexOf(key);
  if (letterIndex >= 0) {
    event.preventDefault();
    selectChoice(letterIndex);
    return;
  }
  if (['1', '2', '3'].includes(key)) {
    event.preventDefault();
    selectChoice(Number(key) - 1);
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

copyOneBtns.forEach((btn, scriptIndex) => {
  btn.addEventListener('click', async () => {
    if (!current) return;
    const script = current.scripts[scriptIndex];
    if (!script) return;
    const ok = await copyText(script);
    if (!ok) {
      showToast('复制被拦了，手动长按上方文字复制吧');
      return;
    }
    btn.textContent = '已复制 ✓';
    btn.classList.add('is-done');
    showToast(`第 ${scriptIndex + 1} 句已复制，直接粘给那个越界的人`);
    if (scriptTimers[scriptIndex] !== null) window.clearTimeout(scriptTimers[scriptIndex] ?? undefined);
    scriptTimers[scriptIndex] = window.setTimeout(() => {
      btn.textContent = '复制';
      btn.classList.remove('is-done');
      scriptTimers[scriptIndex] = null;
    }, 2000);
  });
});

copyAllBtn.addEventListener('click', async () => {
  if (!current) return;
  const packed = current.scripts.map((script, i) => `${i + 1}. ${script}`).join('\n');
  const ok = await copyText(packed);
  if (!ok) {
    showToast('复制被拦了，手动长按逐句复制吧');
    return;
  }
  copyAllBtn.textContent = '已复制全套 ✓';
  copyAllBtn.classList.add('is-done');
  showToast('3 句话术已整套复制，存进备忘录也行');
  if (copyAllTimer !== null) window.clearTimeout(copyAllTimer);
  copyAllTimer = window.setTimeout(() => {
    copyAllBtn.textContent = COPY_ALL_LABEL;
    copyAllBtn.classList.remove('is-done');
    copyAllTimer = null;
  }, 2200);
});

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在签发说明书…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的边界防御说明书已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createBoundaryExport(current!, platform),
    });
  } catch (error) {
    console.error('边界防御说明书导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildBoundaryCaption(current, currentDuo));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，直接发朋友圈立边界');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const url = buildBoundaryInviteUrl(window.location.origin, basePath, current.result.id);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast(`合拍链接已复制，发给同事测边界搭子：${url}`);
  } else {
    showToast(`手动复制合拍链接：${url}`);
  }
});

renderMeter(null);
renderQuestion(0);
