import {
  METRIC_LABELS,
  SCENES,
  scoreAnimal,
  type AnimalResult,
} from '../lib/office-animal-core';
import { animalSvg } from '../lib/office-animal-art';
import {
  buildAnimalCaption,
  createOfficeAnimalExport,
  formatAnimalDate,
} from '../lib/office-animal';
import { copyText } from '../lib/clipboard';
import {
  ANIMAL_TITLES,
  animalRarityLabel,
  buildAnimalDuoCaptionLine,
  buildAnimalInviteUrl,
  getAnimalDuo,
  parseFromAnimal,
} from '../lib/office-animal-duo';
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

const LETTERS = ['A', 'B', 'C', 'D'] as const;
const TOTAL = SCENES.length;

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('an-start');
const quitBtn = el<HTMLButtonElement>('an-quit');
const restartBtn = el<HTMLButtonElement>('an-restart');

const sceneCurrent = el<HTMLElement>('scene-current');
const sceneProgress = el<HTMLElement>('scene-progress');
const sceneStage = el<HTMLElement>('scene-stage');
const sceneCode = el<HTMLElement>('scene-code');
const sceneTitle = el<HTMLElement>('scene-title');
const scenePrompt = el<HTMLElement>('scene-prompt');
const sceneHint = el<HTMLElement>('scene-hint');
const sceneNote = el<HTMLElement>('scene-note');
const sceneNoteText = el<HTMLElement>('scene-note-text');
const backBtn = el<HTMLButtonElement>('scene-back');

const optionButtons = [0, 1, 2, 3].map((i) => el<HTMLButtonElement>(`scene-opt-${i}`));

const resultTitle = el<HTMLElement>('result-title');
const specNo = el<HTMLElement>('spec-no');
const specArt = el<HTMLElement>('spec-art');
const specPlateNo = el<HTMLElement>('spec-plate-no');
const specRole = el<HTMLElement>('spec-role');
const specName = el<HTMLElement>('spec-name');
const specLatin = el<HTMLElement>('spec-latin');
const specTagline = el<HTMLElement>('spec-tagline');
const specVerdict = el<HTMLElement>('spec-verdict');
const specHours = el<HTMLElement>('spec-hours');
const specTerritory = el<HTMLElement>('spec-territory');
const specBuddy = el<HTMLElement>('spec-buddy');
const specBuddyNote = el<HTMLElement>('spec-buddy-note');
const specRival = el<HTMLElement>('spec-rival');
const specFeed = el<HTMLElement>('spec-feed');
const specMeta = el<HTMLElement>('spec-meta');

const downloadBtn = el<HTMLButtonElement>('an-download');
const downloadLabel = el<HTMLElement>('an-download-label');
const copyBtn = el<HTMLButtonElement>('an-copy');
const copyLabel = el<HTMLElement>('an-copy-label');
const toastEl = el<HTMLElement>('an-toast');
const captionEl = el<HTMLElement>('an-caption');
const inviteBtn = el<HTMLButtonElement>('an-invite');
const inviteLabel = el<HTMLElement>('an-invite-label');
const coverInviteEl = el<HTMLElement>('an-cover-invite');
const resultRarityEl = el<HTMLElement>('an-rarity');
const specRarityEl = el<HTMLElement>('spec-rarity');
const duoPillEl = el<HTMLElement>('an-duo-pill');
const duoResultEl = el<HTMLElement>('an-duo-result');
const duoTitleEl = el<HTMLElement>('an-duo-title');
const duoScoreEl = el<HTMLElement>('an-duo-score');
const duoCommentEl = el<HTMLElement>('an-duo-comment');
const duoRelationEl = el<HTMLElement>('an-duo-relation');
const duoTipEl = el<HTMLElement>('an-duo-tip');
const inviter = parseFromAnimal(new URLSearchParams(window.location.search).get('from'));

let index = 0;
let choices: Array<number | null> = Array<number | null>(TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let feedbackTimer: number | null = null;
let toastTimer: number | null = null;
let current: { result: AnimalResult; date: string } | null = null;
let exporting = false;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
  feedbackTimer = null;
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 进度 ---------- */

function renderProgress(): void {
  const segments = Array.from(sceneProgress.querySelectorAll<HTMLElement>('i'));
  let answered = 0;
  segments.forEach((segment, i) => {
    const hasAnswer = choices[i] !== null;
    if (hasAnswer) answered += 1;
    segment.classList.toggle('is-done', i < index || (i === index && hasAnswer));
    segment.classList.toggle('is-current', i === index && !hasAnswer);
  });
  sceneProgress.setAttribute('aria-valuenow', String(answered));
}

/* ---------- 场景渲染 ---------- */

function renderQuestion(nextIndex: number): void {
  index = nextIndex;
  const scene = SCENES[index];
  const prev = choices[index];

  sceneCurrent.textContent = String(index + 1);
  sceneCode.textContent = scene.code;
  sceneTitle.textContent = scene.title;
  scenePrompt.textContent = scene.prompt;

  optionButtons.forEach((btn, choiceIndex) => {
    const text = scene.options[choiceIndex].text;
    const isPrev = prev === choiceIndex;
    btn.disabled = false;
    btn.classList.remove('is-picked', 'is-out');
    btn.classList.toggle('is-prev', isPrev);
    btn.setAttribute('aria-pressed', isPrev ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      `选项 ${LETTERS[choiceIndex]}：${text}${isPrev ? '（上次选择，可改选）' : ''}`,
    );
    const textEl = btn.querySelector<HTMLElement>('.scene-opt-text');
    if (textEl) textEl.textContent = text;
  });

  sceneHint.hidden = false;
  sceneHint.textContent =
    prev === null ? '选一幕最像你的反应，自动翻到下一幕。' : `上次选了 ${LETTERS[prev]} · 点任意选项可改选`;
  sceneNote.hidden = true;
  sceneNote.classList.remove('is-show');
  sceneNoteText.textContent = '';

  backBtn.disabled = index === 0 && prev === null;
  sceneStage.classList.remove('is-leaving', 'is-entering');
  renderProgress();
}

function startQuiz(): void {
  clearTimers();
  choices = Array<number | null>(TOTAL).fill(null);
  locked = false;
  current = null;
  renderQuestion(0);
  showView('quiz');
  scrollTop();
}

function quitToCover(): void {
  clearTimers();
  choices = Array<number | null>(TOTAL).fill(null);
  index = 0;
  locked = false;
  sceneNote.hidden = true;
  sceneNote.classList.remove('is-show');
  sceneStage.classList.remove('is-leaving', 'is-entering');
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(choice: number): void {
  if (locked || viewQuiz.hidden) return;
  const i = index;
  const scene = SCENES[i];
  if (!scene) return;

  locked = true;
  choices[i] = choice;
  for (let k = i + 1; k < TOTAL; k += 1) choices[k] = null;

  optionButtons.forEach((btn, j) => {
    btn.disabled = true;
    btn.classList.remove('is-prev');
    btn.classList.toggle('is-picked', j === choice);
    btn.classList.toggle('is-out', j !== choice);
    btn.setAttribute('aria-pressed', j === choice ? 'true' : 'false');
  });

  sceneHint.hidden = true;
  sceneNote.hidden = false;
  sceneNoteText.textContent = scene.options[choice].note;
  sceneNote.classList.remove('is-show');
  void sceneNote.offsetWidth;
  sceneNote.classList.add('is-show');
  backBtn.disabled = false;
  renderProgress();

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 700 : 860;
  if (feedbackTimer !== null) window.clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(() => {
    feedbackTimer = null;
    advanceFromFeedback(i, reduced);
  }, feedbackMs);
  timers.push(feedbackTimer);
}

function advanceFromFeedback(i: number, reduced: boolean): void {
  if (!locked || index !== i) return;
  feedbackTimer = null;
  sceneNote.hidden = true;
  sceneNote.classList.remove('is-show');
  if (i >= TOTAL - 1) {
    finish();
    return;
  }
  renderQuestion(i + 1);
  locked = false;
  if (!reduced) {
    sceneStage.classList.add('is-entering');
    const inTimer = window.setTimeout(() => {
      sceneStage.classList.remove('is-entering');
    }, 240);
    timers.push(inTimer);
  }
}

function skipFeedback(): void {
  if (!locked || feedbackTimer === null) return;
  window.clearTimeout(feedbackTimer);
  advanceFromFeedback(index, prefersReducedMotion());
}

function goBack(): void {
  if (viewQuiz.hidden) return;
  const hadChoice = choices[index] !== null;
  if (index === 0 && !hadChoice) return;

  clearTimers();
  locked = false;

  if (index > 0) {
    renderQuestion(index - 1);
    return;
  }

  choices = Array<number | null>(TOTAL).fill(null);
  renderQuestion(0);
}

/* ---------- 结果渲染 ---------- */

function currentCaption(): string {
  if (!current) return '';
  const base = buildAnimalCaption(current.result);
  if (!inviter) return base;
  return `${base}\n${buildAnimalDuoCaptionLine(current.result.id, inviter)}`;
}

function renderAnimalDuo(result: AnimalResult): void {
  if (!inviter) {
    duoPillEl.hidden = true;
    duoResultEl.hidden = true;
    return;
  }
  const report = getAnimalDuo(result.id, inviter);
  const otherTitle = ANIMAL_TITLES[inviter];
  duoPillEl.hidden = false;
  duoPillEl.textContent = `与「${otherTitle}」工位生态合拍 ${report.score}% · ${report.label}`;
  duoResultEl.hidden = false;
  duoTitleEl.textContent = `你 × ${otherTitle}：${report.headline}`;
  duoScoreEl.textContent = `生态合拍指数 ${report.score}% · ${report.label}`;
  duoCommentEl.textContent = report.comment;
  duoRelationEl.textContent = `你的天选动物搭子：${result.buddy.name}（${result.buddy.note}）｜你的工位天敌：${result.rival}`;
  duoTipEl.textContent = `观察员建议：${report.tip}`;
}

function renderCoverInvite(): void {
  if (!inviter) {
    coverInviteEl.hidden = true;
    return;
  }
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${ANIMAL_TITLES[inviter]}」发来的工位生态合拍邀请 · 测完自动解锁双人图鉴报告`;
}

function renderResult(payload: { result: AnimalResult; date: string }): void {
  const { result, date } = payload;

  specNo.textContent = result.no;
  specArt.innerHTML = animalSvg(result.id);
  specPlateNo.textContent = result.plate;
  specRole.textContent = result.role;
  specName.textContent = result.name;
  specLatin.textContent = result.latin;
  specTagline.textContent = result.tagline;
  specVerdict.textContent = result.verdict;
  specHours.textContent = result.hours;
  specTerritory.textContent = result.territory;
  specBuddy.textContent = result.buddy.name;
  specBuddyNote.textContent = result.buddy.note;
  specRival.textContent = result.rival;
  specFeed.textContent = result.feed;
  specMeta.textContent = `OBSERVED ${date} · ${result.no}`;

  METRIC_LABELS.forEach(({ key }) => {
    const value = result.metrics[key];
    const valueEl = document.getElementById(`metric-${key}`);
    if (valueEl) valueEl.textContent = String(value);
    const barEl = document.getElementById(`metric-bar-${key}`);
    if (barEl) barEl.style.width = `${value}%`;
  });

  resultRarityEl.textContent = `${animalRarityLabel(result.id)}（4,096 条作答路径口径，非真实人群抽样）`;
  specRarityEl.textContent = `${animalRarityLabel(result.id)} · 4096 路径口径`;
  captionEl.textContent = currentCaption();
  renderAnimalDuo(result);
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
  inviteLabel.textContent = '邀请同事测合拍';
  downloadLabel.textContent = '保存图鉴卡 PNG';
}

function finish(): void {
  clearTimers();
  locked = false;
  const finalChoices = choices.map((choice) => choice ?? 0);
  const score = scoreAnimal(finalChoices);
  current = { result: score.result, date: formatAnimalDate(new Date()) };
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
sceneNote.addEventListener('click', skipFeedback);
sceneNote.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    skipFeedback();
  }
});
renderCoverInvite();

optionButtons.forEach((btn, choiceIndex) => {
  btn.addEventListener('click', () => selectChoice(choiceIndex));
});

inviteBtn.addEventListener('click', async () => {
  if (!current) {
    showToast('先测完 6 幕观察，才有你的动物合拍链接');
    return;
  }
  const url = buildAnimalInviteUrl(
    window.location.origin,
    import.meta.env.BASE_URL ?? '/',
    current.result.id,
  );
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁工位生态合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
  window.setTimeout(() => {
    inviteLabel.textContent = '邀请同事测合拍';
  }, 2200);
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
  const letterIndex = LETTERS.findIndex((letter) => letter.toLowerCase() === key);
  if (letterIndex >= 0) {
    event.preventDefault();
    selectChoice(letterIndex);
    return;
  }
  if (['1', '2', '3', '4'].includes(key)) {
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

downloadBtn.addEventListener('click', async () => {
  if (!current || exporting) return;
  exporting = true;
  const original = downloadLabel.textContent ?? '保存图鉴卡 PNG';
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在制卡…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的图鉴卡已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createOfficeAnimalExport(current!, platform),
    });
  } catch (error) {
    console.error('图鉴卡导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(currentCaption());
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

renderQuestion(0);
