import {
  DIM_KEYS,
  OPTION_COUNT,
  SCENES,
  SCENE_COUNT,
  dimsPercent,
  levelForIndex,
  liveForChoices,
  scoreRaiseBattle,
  type PersonaKey,
} from '../lib/raise-battle-core';
import {
  RAISE_PROFILES,
  buildRaiseInviteUrl,
  getRaiseDuo,
  parseFromRaise,
  raiseDuoHeadline,
  raiseRarityText,
  type RaiseDuoMatch,
} from '../lib/raise-battle-duo';
import { chipTicks } from '../lib/raise-battle-art';
import {
  buildRaiseBattleCaption,
  buildRaiseBattleTemplates,
  createRaiseBattleExport,
  formatRaiseBattleDate,
  payloadFromScore,
  type RaiseBattleExportPayload,
} from '../lib/raise-battle';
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

const DEFAULT_HINT = '选一个最像你会做的。';
const DOWNLOAD_LABEL = '保存战报卡 PNG';
const COPY_LABEL = '复制配文 · 晒我的谈薪气场';
const INVITE_LABEL = '邀请同事合拍 · 找谈薪军师';
const SCRIPTS_LABEL = '复制 2 句谈薪稳场模板';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');
const basePath = viewResult.dataset.base ?? '/office-lab/';

const coverInviteEl = el<HTMLElement>('rb-cover-invite');
const startBtn = el<HTMLButtonElement>('rb-start');
const quitBtn = el<HTMLButtonElement>('rb-quit');
const restartBtn = el<HTMLButtonElement>('rb-restart');

/* ---------- 顶部「谈薪气场与期望薪资筹码条」 ---------- */
const gaugePanel = el<HTMLElement>('rb-gauge-panel');
const indexEl = el<HTMLElement>('rb-val-index');
const levelEl = el<HTMLElement>('rb-val-level');
const deltaEl = el<HTMLElement>('rb-val-delta');
const chipFill = el<HTMLElement>('rb-chipbar-fill');
const chipMarker = el<HTMLElement>('rb-chipbar-marker');
const chipTicksEls = Array.from(el<HTMLElement>('rb-chipbar-ticks').querySelectorAll<HTMLElement>('i'));
const progressEl = el<HTMLElement>('rb-progress');
const progressTicks = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));
const liveVoice = el<HTMLElement>('rb-live-voice');

/* ---------- 题目 ---------- */
const stepCurrent = el<HTMLElement>('rb-current');
const stage = el<HTMLElement>('rb-stage');
const sceneCode = el<HTMLElement>('rb-scene-code');
const sceneTag = el<HTMLElement>('rb-scene-tag');
const sceneTitle = el<HTMLElement>('rb-scene-title');
const promptEl = el<HTMLElement>('rb-prompt');
const optionButtons = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLButtonElement>(`rb-opt-${idx}`),
);
const optionTexts = Array.from({ length: OPTION_COUNT }, (_, idx) =>
  el<HTMLElement>(`rb-opt-text-${idx}`),
);
const hintEl = el<HTMLElement>('rb-hint');
const noteBtn = el<HTMLButtonElement>('rb-fb-note');
const noteText = el<HTMLElement>('rb-fb-text');
const backBtn = el<HTMLButtonElement>('rb-back');

/* ---------- 结果战报卡 ---------- */
const resultTitle = el<HTMLElement>('result-title');
const rarityEl = el<HTMLElement>('rb-rarity');
const cardEl = el<HTMLElement>('rb-card');
const serialEl = el<HTMLElement>('rb-serial');
const dateEl = el<HTMLElement>('rb-date');
const indexOutEl = el<HTMLElement>('rb-index');
const toneEl = el<HTMLElement>('rb-tone');
const personaTitleEl = el<HTMLElement>('rb-title');
const modelEl = el<HTMLElement>('rb-model');
const enEl = el<HTMLElement>('rb-en');
const stanceEl = el<HTMLElement>('rb-stance');
const truthEl = el<HTMLElement>('rb-truth');
const scriptEls = [el<HTMLElement>('rb-script-0'), el<HTMLElement>('rb-script-1')];
const neverEl = el<HTMLElement>('rb-never');
const buddyEl = el<HTMLElement>('rb-buddy');
const rivalEl = el<HTMLElement>('rb-rival');
const dimEls = Object.fromEntries(
  DIM_KEYS.map((key) => [key, el<HTMLElement>(`rb-dim-${key}`)]),
) as Record<(typeof DIM_KEYS)[number], HTMLElement>;
const templatesRawEl = el<HTMLElement>('rb-templates-raw');

const duoEl = el<HTMLElement>('rb-duo');
const duoBadgeEl = el<HTMLElement>('rb-duo-badge');
const duoPairEl = el<HTMLElement>('rb-duo-pair');
const duoLabelEl = el<HTMLElement>('rb-duo-label');
const duoScoreEl = el<HTMLElement>('rb-duo-score');
const duoReportEl = el<HTMLElement>('rb-duo-report');
const duoTipEl = el<HTMLElement>('rb-duo-tip');

const downloadBtn = el<HTMLButtonElement>('rb-download');
const downloadLabel = el<HTMLElement>('rb-download-label');
const copyBtn = el<HTMLButtonElement>('rb-copy');
const copyLabel = el<HTMLElement>('rb-copy-label');
const inviteBtn = el<HTMLButtonElement>('rb-invite');
const inviteLabel = el<HTMLElement>('rb-invite-label');
const copyScriptsBtn = el<HTMLButtonElement>('rb-copy-scripts');
const copyScriptsLabel = el<HTMLElement>('rb-copy-scripts-label');
const toastEl = el<HTMLElement>('rb-toast');
const captionEl = el<HTMLElement>('rb-caption');

const fromRaise: PersonaKey | null = parseFromRaise(
  new URLSearchParams(window.location.search).get('from'),
);

if (fromRaise) {
  const other = RAISE_PROFILES[fromRaise];
  coverInviteEl.textContent = `你的同事发来谈薪合拍：TA 是「${other.title}」· 测完解锁你们的谈判桌默契`;
  coverInviteEl.hidden = false;
}

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_COUNT).fill(null);
let locked = false;
let timers: number[] = [];
let advanceFn: (() => void) | null = null;
let toastTimer: number | null = null;
let current: RaiseBattleExportPayload | null = null;
let currentDuo: RaiseDuoMatch | null = null;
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

/* ---------- 筹码条实时渲染 ---------- */

let lastIndex: number | null = null;

function renderLive(limit: number, voice?: string): void {
  const live = liveForChoices(choices.slice(0, limit));
  indexEl.textContent = String(live.index);
  levelEl.textContent = levelForIndex(live.index);
  gaugePanel.dataset.level =
    live.index <= 29 ? 'low' : live.index <= 49 ? 'mid' : live.index <= 69 ? 'good' : 'high';

  chipFill.style.width = `${live.index}%`;
  chipMarker.style.left = `${live.index}%`;
  chipTicks(live.index).forEach((on, i) => {
    chipTicksEls[i]?.classList.toggle('is-on', on);
  });

  progressTicks.forEach((tick, i) => {
    tick.classList.toggle('is-done', i < live.answered);
    tick.classList.toggle('is-current', i === live.answered && live.answered < SCENE_COUNT);
  });

  liveVoice.textContent =
    voice ?? (live.answered === 0 ? '谈薪气场指数初始值' : `当前谈薪气场指数 ${live.index}`);
}

function pulseGauge(dir: number): void {
  if (prefersReducedMotion()) return;
  gaugePanel.classList.remove('is-up', 'is-down');
  void gaugePanel.offsetWidth;
  gaugePanel.classList.add(dir >= 0 ? 'is-up' : 'is-down');
  const timer = window.setTimeout(() => gaugePanel.classList.remove('is-up', 'is-down'), 360);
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

  deltaEl.textContent = prev === null ? '起步筹码' : '可改选';
  deltaEl.classList.remove('is-up', 'is-down');

  renderLive(index);
  lastIndex = liveForChoices(choices.slice(0, index)).index;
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

  const nextLive = liveForChoices(choices.slice(0, i + 1));
  deltaEl.textContent = `${option.delta > 0 ? '+' : ''}${option.delta} 筹码`;
  deltaEl.classList.toggle('is-up', option.delta > 0);
  deltaEl.classList.toggle('is-down', option.delta < 0);

  renderLive(i + 1, `${option.note}。当前谈薪气场指数 ${nextLive.index}`);
  pulseGauge(nextLive.index - (lastIndex ?? nextLive.index));
  lastIndex = nextLive.index;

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
  lastIndex = liveForChoices(choices.slice(0, index)).index;
  if (window.scrollY > 4) scrollTop();
}

/* ---------- 结果渲染 ---------- */

function renderResult(payload: RaiseBattleExportPayload, duo: RaiseDuoMatch | null): void {
  const { score, date } = payload;
  const { persona, index: aura, dims } = score;
  const pct = dimsPercent(dims);
  const profile = RAISE_PROFILES[persona.key];

  cardEl.setAttribute('aria-label', `谈薪气场战报卡：${persona.title}`);
  rarityEl.textContent = raiseRarityText(persona.key);
  serialEl.textContent = score.serial;
  dateEl.textContent = date;
  indexOutEl.textContent = String(aura);
  toneEl.textContent = persona.tone;
  personaTitleEl.textContent = persona.title;
  modelEl.textContent = persona.model;
  enEl.textContent = persona.en;
  stanceEl.textContent = persona.stance;
  truthEl.textContent = persona.truth;
  scriptEls[0].textContent = persona.scripts[0];
  scriptEls[1].textContent = persona.scripts[1];
  neverEl.textContent = persona.never;
  buddyEl.textContent = profile.buddy;
  rivalEl.textContent = profile.rival;
  for (const key of DIM_KEYS) dimEls[key].textContent = String(pct[key]);

  if (duo) {
    duoBadgeEl.textContent = duo.kind;
    duoPairEl.textContent = raiseDuoHeadline(duo);
    duoLabelEl.textContent = duo.label;
    duoScoreEl.textContent = String(duo.score);
    duoReportEl.textContent = duo.report;
    duoTipEl.textContent = duo.tip;
    duoEl.hidden = false;
  } else {
    duoEl.hidden = true;
  }

  captionEl.textContent = buildRaiseBattleCaption(payload, duo);
  templatesRawEl.textContent = buildRaiseBattleTemplates(payload);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
  copyScriptsLabel.textContent = SCRIPTS_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
}

function finish(): void {
  clearTimers();
  advanceFn = null;
  locked = false;
  const picks = Array.from({ length: SCENE_COUNT }, (_, i) => choices[i] ?? 0);
  current = payloadFromScore(scoreRaiseBattle(picks), formatRaiseBattleDate(new Date()));
  currentDuo = fromRaise ? getRaiseDuo(current.score.personaKey, fromRaise) : null;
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
  downloadLabel.textContent = '正在落槌盖章…';
  try {
    await downloadAndOpenDualPoster({
      title: `${current.score.persona.title} · 谈薪气场战报卡已生成`,
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createRaiseBattleExport(current!, platform),
    });
  } catch (error) {
    console.error('谈薪气场战报卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildRaiseBattleCaption(current, currentDuo));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，去晒你的谈薪气场');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const url = buildRaiseInviteUrl(window.location.origin, basePath, current.score.personaKey);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast(`合拍链接已复制，发给同事测谈薪搭子：${url}`);
  } else {
    showToast(`手动复制合拍链接：${url}`);
  }
});

copyScriptsBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildRaiseBattleTemplates(current));
  if (ok) {
    copyScriptsLabel.textContent = '已复制 ✓';
    showToast('2 句模板到手，下次谈薪照着说');
  } else {
    showToast('复制被拦了，选中卡片里的模板手动复制吧');
  }
});

renderLive(0);
renderQuestion(0);