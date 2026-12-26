import {
  ACE_ACT,
  DIMENSIONS,
  SCENES,
  liveDims,
  scoreTalent,
  type ScenePicks,
  type TalentDim,
  type TalentScore,
} from '../lib/hidden-talent-core';
import { applyStarValues, type StarValues } from '../lib/hidden-talent-art';
import {
  buildTalentCaption,
  createTalentExport,
  formatTalentDate,
  type TalentExportPayload,
} from '../lib/hidden-talent';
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

const LETTERS = ['A', 'B'] as const;
const SCENE_TOTAL = SCENES.length;
const ACE_KEYS = DIMENSIONS.map((dim) => dim.key);

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('ht-start');
const quitBtn = el<HTMLButtonElement>('ht-quit');
const restartBtn = el<HTMLButtonElement>('ht-restart');

const stepCurrent = el<HTMLElement>('ht-current');
const progressEl = el<HTMLElement>('ht-progress');
const liveArt = el<HTMLElement>('ht-live-art');
const liveTag = el<HTMLElement>('ht-live-tag');
const liveValues: Record<TalentDim, HTMLElement> = {
  execution: el<HTMLElement>('ht-live-execution'),
  influence: el<HTMLElement>('ht-live-influence'),
  relationship: el<HTMLElement>('ht-live-relationship'),
  strategic: el<HTMLElement>('ht-live-strategic'),
};

const stage = el<HTMLElement>('ht-stage');
const sceneCode = el<HTMLElement>('ht-scene-code');
const sceneTitle = el<HTMLElement>('ht-scene-title');
const promptEl = el<HTMLElement>('ht-prompt');
const optionsEl = el<HTMLElement>('ht-options');
const optionButtons = [0, 1].map((i) => el<HTMLButtonElement>(`ht-opt-${i}`));
const optionTexts = [0, 1].map((i) => el<HTMLElement>(`ht-opt-text-${i}`));
const acesEl = el<HTMLElement>('ht-aces');
const aceButtons = ACE_KEYS.map((key) => {
  const btn = document.querySelector<HTMLButtonElement>(`.ht-ace[data-ace="${key}"]`);
  if (!btn) throw new Error(`Missing ace button ${key}`);
  return btn;
});
const aceCount = el<HTMLElement>('ht-ace-count');
const hintEl = el<HTMLElement>('ht-hint');
const noteEl = el<HTMLElement>('ht-note');
const noteText = el<HTMLElement>('ht-note-text');
const backBtn = el<HTMLButtonElement>('ht-back');
const confirmBtn = el<HTMLButtonElement>('ht-confirm');

const resultTitle = el<HTMLElement>('result-title');
const resultStarEl = el<HTMLElement>('ht-result-star');
const starNo = el<HTMLElement>('ht-no');
const starName = el<HTMLElement>('ht-name');
const starCombo = el<HTMLElement>('ht-combo');
const starRole = el<HTMLElement>('ht-role');
const starEn = el<HTMLElement>('ht-en');
const starVerdict = el<HTMLElement>('ht-verdict');
const starResume = el<HTMLElement>('ht-resume');
const starScene = el<HTMLElement>('ht-scene');
const starPartner = el<HTMLElement>('ht-partner');
const starPartnerNote = el<HTMLElement>('ht-partner-note');
const starBlindSpot = el<HTMLElement>('ht-blindspot');
const starDate = el<HTMLElement>('ht-date');
const starMeta = el<HTMLElement>('ht-meta');

const downloadBtn = el<HTMLButtonElement>('ht-download');
const downloadLabel = el<HTMLElement>('ht-download-label');
const copyBtn = el<HTMLButtonElement>('ht-copy');
const copyLabel = el<HTMLElement>('ht-copy-label');
const copyResumeBtn = el<HTMLButtonElement>('ht-copy-resume');
const toastEl = el<HTMLElement>('ht-toast');
const captionEl = el<HTMLElement>('ht-caption');

const DEFAULT_HINT = '选最顺手的那一个，自动翻到下一幕。';

let index = 0;
let choices: Array<0 | 1 | null> = Array<0 | 1 | null>(SCENE_TOTAL).fill(null);
let aces: TalentDim[] = [];
let locked = false;
let timers: number[] = [];
let pulseTimer: number | null = null;
let toastTimer: number | null = null;
let current: TalentExportPayload | null = null;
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

/* ---------- 顶部实时星图 ---------- */

function renderLive(pulse = false): void {
  // 只统计已确认的幕（返回上一题后，后面未重答的选择不再计入星图）
  const active = choices.map((choice, i) => (i <= index ? choice : null));
  const values: StarValues = liveDims(active);
  applyStarValues(liveArt, values);
  for (const dim of DIMENSIONS) liveValues[dim.key].textContent = String(values[dim.key]);

  const answered = active.filter((choice) => choice !== null).length;
  liveTag.textContent = answered === 0 ? '待选择' : `已点亮 ${answered}/5`;

  if (pulse && !prefersReducedMotion()) {
    liveArt.classList.remove('is-pulse');
    void liveArt.offsetWidth;
    liveArt.classList.add('is-pulse');
    if (pulseTimer !== null) window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(() => {
      liveArt.classList.remove('is-pulse');
      pulseTimer = null;
    }, 420);
  }
}

/* ---------- 进度 ---------- */

function renderProgress(): void {
  const segments = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
  let answered = 0;
  segments.forEach((segment, i) => {
    const hasAnswer = i < SCENE_TOTAL && choices[i] !== null;
    const isScene = i < SCENE_TOTAL;
    segment.classList.toggle('is-done', isScene && (i < index || (i === index && hasAnswer)));
    segment.classList.toggle('is-current', i === index);
    if (hasAnswer && i <= index) answered += 1;
  });
  progressEl.setAttribute('aria-valuenow', String(answered));
}

/* ---------- 第 6 幕：终极底牌 ---------- */

function renderAces(): void {
  aceButtons.forEach((btn) => {
    const key = btn.dataset.ace as TalentDim;
    const meta = DIMENSIONS.find((dim) => dim.key === key);
    const order = aces.indexOf(key);
    const selected = order >= 0;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    const orderEl = btn.querySelector<HTMLElement>('.ht-ace-order');
    if (orderEl) orderEl.textContent = selected ? (order === 0 ? '主底牌' : '副底牌') : '';
    if (meta) {
      const suffix = selected
        ? order === 0
          ? '（主底牌，再点取消）'
          : '（副底牌，再点取消）'
        : '';
      btn.setAttribute('aria-label', `${meta.label}绝活：${meta.ace}，${meta.aceText}${suffix}`);
    }
  });

  if (aces.length === 0) aceCount.textContent = '已选 0 / 2 · 先点的算主底牌';
  else if (aces.length === 1) aceCount.textContent = '已选 1 / 2 · 可再点一项加副底牌，也可直接确认';
  else aceCount.textContent = '已选 2 / 2 · 先点的是主底牌，再点可取消';

  hintEl.hidden = true;
  hintEl.textContent = '';
  confirmBtn.disabled = aces.length === 0;
}

function toggleAce(key: TalentDim): void {
  if (viewQuiz.hidden || index !== SCENE_TOTAL) return;
  const position = aces.indexOf(key);
  if (position >= 0) {
    aces.splice(position, 1);
    renderAces();
    return;
  }
  if (aces.length >= 2) {
    hintEl.hidden = false;
    hintEl.textContent = '已选满 2 项 · 再点一下已选的可以取消';
    return;
  }
  aces.push(key);
  renderAces();
}

/* ---------- 题目渲染 ---------- */

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  stepCurrent.textContent = String(index + 1);
  stage.classList.remove('is-entering');

  if (index < SCENE_TOTAL) {
    const scene = SCENES[index];
    const prev = choices[index];
    sceneCode.textContent = scene.code;
    sceneTitle.textContent = scene.title;
    promptEl.textContent = scene.prompt;

    optionsEl.hidden = false;
    acesEl.hidden = true;
    confirmBtn.hidden = true;
    confirmBtn.disabled = true;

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
  } else {
    sceneCode.textContent = ACE_ACT.code;
    sceneTitle.textContent = ACE_ACT.title;
    promptEl.textContent = ACE_ACT.prompt;

    optionsEl.hidden = true;
    acesEl.hidden = false;
    hintEl.hidden = true;
    hintEl.textContent = '';
    noteEl.hidden = true;
    noteEl.classList.remove('is-show');
    noteText.textContent = '';
    confirmBtn.hidden = false;
    backBtn.disabled = false;
    renderAces();
  }

  renderProgress();
  renderLive();
}

function startQuiz(): void {
  clearTimers();
  choices = Array<0 | 1 | null>(SCENE_TOTAL).fill(null);
  aces = [];
  locked = false;
  current = null;
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  choices = Array<0 | 1 | null>(SCENE_TOTAL).fill(null);
  aces = [];
  index = 0;
  locked = false;
  liveArt.classList.remove('is-pulse');
  stage.classList.remove('is-entering');
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(choice: 0 | 1): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  if (!scene) return;

  locked = true;
  choices[i] = choice;
  for (let k = i + 1; k < SCENE_TOTAL; k += 1) choices[k] = null;
  aces = [];

  optionButtons.forEach((btn, j) => {
    btn.disabled = true;
    btn.classList.remove('is-prev');
    btn.classList.toggle('is-picked', j === choice);
    btn.classList.toggle('is-out', j !== choice);
    btn.setAttribute('aria-pressed', j === choice ? 'true' : 'false');
  });

  hintEl.hidden = true;
  noteEl.hidden = false;
  noteText.textContent = scene.options[choice].note;
  noteEl.classList.remove('is-show');
  void noteEl.offsetWidth;
  noteEl.classList.add('is-show');
  backBtn.disabled = false;
  renderProgress();
  renderLive(true);

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 700 : 900;
  const timer = window.setTimeout(() => {
    const next = i + 1;
    renderQuestion(next);
    locked = false;
    if (next === SCENE_TOTAL && window.scrollY > 4) scrollTop();
    if (!reduced) {
      stage.classList.add('is-entering');
      const inTimer = window.setTimeout(() => stage.classList.remove('is-entering'), 240);
      timers.push(inTimer);
    }
  }, feedbackMs);
  timers.push(timer);
}

function goBack(): void {
  if (viewQuiz.hidden || index === 0) return;
  clearTimers();
  locked = false;
  liveArt.classList.remove('is-pulse');
  renderQuestion(index - 1);
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: TalentExportPayload): void {
  const { result, dims, date } = payload;

  starNo.textContent = result.no;
  starName.textContent = result.name;
  starCombo.textContent = result.combo;
  starRole.textContent = result.role;
  starEn.textContent = result.en;
  starVerdict.textContent = result.verdict;
  starResume.textContent = result.resume;
  starScene.textContent = result.scene;
  starPartner.textContent = result.partner.name;
  starPartnerNote.textContent = result.partner.note;
  starBlindSpot.textContent = result.blindSpot;
  starDate.textContent = `STAR MAP ${date}`;
  starMeta.textContent = `${result.no} · ${date}`;

  applyStarValues(resultStarEl, dims);
  const svg = resultStarEl.querySelector('svg');
  if (svg) {
    svg.setAttribute(
      'aria-label',
      `四维天赋星图：${DIMENSIONS.map((dim) => `${dim.label} ${dims[dim.key]}`).join('、')}`,
    );
  }

  captionEl.textContent = buildTalentCaption({ result, dims });
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
  downloadLabel.textContent = '保存星图卡 PNG';
  copyResumeBtn.textContent = '复制这句';
}

function finish(): void {
  if (aces.length === 0) return;
  clearTimers();
  locked = false;
  const picks = choices.map((choice) => choice ?? 0) as ScenePicks;
  const score: TalentScore = scoreTalent({ picks, aces: [...aces] });
  current = { result: score.result, dims: score.dims, date: formatTalentDate(new Date()) };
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
confirmBtn.addEventListener('click', finish);

optionButtons.forEach((btn, choiceIndex) => {
  btn.addEventListener('click', () => selectChoice(choiceIndex as 0 | 1));
});

aceButtons.forEach((btn) => {
  btn.addEventListener('click', () => toggleAce(btn.dataset.ace as TalentDim));
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen() || viewQuiz.hidden) return;
  if (event.key === 'Backspace' || event.key === 'b' || event.key === 'B') {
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

  if (index === SCENE_TOTAL) {
    if (['1', '2', '3', '4'].includes(key)) {
      event.preventDefault();
      toggleAce(ACE_KEYS[Number(key) - 1]);
      return;
    }
    if (event.key === 'Enter' && !confirmBtn.disabled) {
      event.preventDefault();
      finish();
    }
    return;
  }

  const letterIndex = ['a', 'b'].indexOf(key);
  if (letterIndex >= 0) {
    event.preventDefault();
    selectChoice(letterIndex as 0 | 1);
    return;
  }
  if (key === '1' || key === '2') {
    event.preventDefault();
    selectChoice((Number(key) - 1) as 0 | 1);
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
  const original = downloadLabel.textContent ?? '保存星图卡 PNG';
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在点亮星图…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的天赋星图卡已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createTalentExport(current!, platform),
    });
  } catch (error) {
    console.error('星图卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const caption = buildTalentCaption({ result: current.result, dims: current.dims });
  const ok = await copyText(caption);
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

copyResumeBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(current.result.resume);
  if (ok) {
    copyResumeBtn.textContent = '已复制 ✓';
    showToast('简历金句已复制，直接粘进简历或年终总结');
  } else {
    showToast('复制被拦了，长按上方金句手动复制吧');
  }
});

renderQuestion(0);
renderLive();
