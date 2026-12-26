import { SCENES, scoreBuddy, type BuddyId, type BuddyPicks, type BuddyScore } from '../lib/work-buddy-core';
import { stampSvg } from '../lib/work-buddy-art';
import {
  buildBuddyCaption,
  createBuddyExport,
  formatBuddyDate,
  type BuddyExportPayload,
} from '../lib/work-buddy';
import {
  BUDDY_DUO_TITLES,
  buddyDuoHeadline,
  buddyRarityText,
  buildBuddyDuoCaptionLine,
  buildBuddyInviteUrl,
  getBuddyDuo,
  parseFromBuddy,
  type BuddyDuoMatch,
} from '../lib/work-buddy-duo';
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

const LETTERS = ['A', 'B', 'C', 'D'] as const;
const SCENE_TOTAL = SCENES.length;
const DEFAULT_HINT = '凭第一反应选，别替 TA 想太多。';
const RADAR_IDLE = '等待第一格工位信号…';
const DOWNLOAD_LABEL = '保存寻搭启事 PNG';
const COPY_LABEL = '复制配文 · 发群里捞搭子';

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const startBtn = el<HTMLButtonElement>('wb-start');
const quitBtn = el<HTMLButtonElement>('wb-quit');
const restartBtn = el<HTMLButtonElement>('wb-restart');

const stepCurrent = el<HTMLElement>('wb-current');
const progressEl = el<HTMLElement>('wb-progress');
const countEl = el<HTMLElement>('wb-count');
const radarMsg = el<HTMLElement>('wb-radar-msg');
const radarSegments = Array.from(progressEl.querySelectorAll<HTMLElement>('i'));

const stage = el<HTMLElement>('wb-stage');
const sceneCode = el<HTMLElement>('wb-scene-code');
const sceneTitle = el<HTMLElement>('wb-scene-title');
const promptEl = el<HTMLElement>('wb-prompt');
const optionButtons = [0, 1, 2, 3].map((i) => el<HTMLButtonElement>(`wb-opt-${i}`));
const optionTexts = [0, 1, 2, 3].map((i) => el<HTMLElement>(`wb-opt-text-${i}`));
const hintEl = el<HTMLElement>('wb-hint');
const noteEl = el<HTMLElement>('wb-note');
const noteText = el<HTMLElement>('wb-note-text');
const backBtn = el<HTMLButtonElement>('wb-back');

const resultTitle = el<HTMLElement>('result-title');
const flyerEl = el<HTMLElement>('wb-flyer');
const buddyNo = el<HTMLElement>('wb-no');
const metaNo = el<HTMLElement>('wb-meta-no');
const dateEls = [el<HTMLElement>('wb-date'), el<HTMLElement>('wb-meta-date')];
const buddyStyle = el<HTMLElement>('wb-style');
const buddyJob = el<HTMLElement>('wb-job');
const buddyTagline = el<HTMLElement>('wb-tagline');
const buddySupport = el<HTMLElement>('wb-support');
const buddyStamp = el<HTMLElement>('wb-stamp');
const signEls = [el<HTMLElement>('wb-sign-0'), el<HTMLElement>('wb-sign-1')];
const giveEl = el<HTMLElement>('wb-give');
const declineEl = el<HTMLElement>('wb-decline');

const downloadBtn = el<HTMLButtonElement>('wb-download');
const downloadLabel = el<HTMLElement>('wb-download-label');
const copyBtn = el<HTMLButtonElement>('wb-copy');
const copyLabel = el<HTMLElement>('wb-copy-label');
const inviteBtn = el<HTMLButtonElement>('wb-invite');
const inviteLabel = el<HTMLElement>('wb-invite-label');
const toastEl = el<HTMLElement>('wb-toast');
const captionEl = el<HTMLElement>('wb-caption');

const coverInvite = el<HTMLElement>('wb-cover-invite');
const rarityEl = el<HTMLElement>('wb-rarity');
const duoSection = el<HTMLElement>('wb-duo');
const duoTitle = el<HTMLElement>('wb-duo-title');
const duoMeName = el<HTMLElement>('wb-duo-me-name');
const duoMeLine = el<HTMLElement>('wb-duo-me-line');
const duoOtherTag = el<HTMLElement>('wb-duo-other-tag');
const duoOtherName = el<HTMLElement>('wb-duo-other-name');
const duoOtherLine = el<HTMLElement>('wb-duo-other-line');
const duoIndex = el<HTMLElement>('wb-duo-index');
const duoIndexLevel = el<HTMLElement>('wb-duo-index-level');
const duoReport = el<HTMLElement>('wb-duo-report');
const duoBest = el<HTMLElement>('wb-duo-best');
const duoRisk = el<HTMLElement>('wb-duo-risk');
const duoTip = el<HTMLElement>('wb-duo-tip');

const INVITE_LABEL = '邀请 TA 测合拍 · 复制专属链接';
/** 邀请人型号（?from=<buddyId>），非法或缺省时为 null */
let inviter: BuddyId | null = parseFromBuddy(new URLSearchParams(window.location.search).get('from'));
let inviteTimer: number | null = null;
const INVITE_HINT = '合拍链接已复制，甩给那位「对号入座」的同事吧';
const NO_DUO_HINT = '邀请链接已复制，对方测完就能解锁你们的双人合拍';

let index = 0;
let choices: Array<number | null> = Array<number | null>(SCENE_TOTAL).fill(null);
let locked = false;
let timers: number[] = [];
let toastTimer: number | null = null;
let current: BuddyExportPayload | null = null;
let exporting = false;
/** 当前题目「选完反馈」期间可点击跳过，立即进入下一幕 */
let pendingAdvance: (() => void) | null = null;

function clearTimers(): void {
  for (const timer of timers) window.clearTimeout(timer);
  timers = [];
  pendingAdvance = null;
}

function showView(name: 'cover' | 'quiz' | 'result'): void {
  viewCover.hidden = name !== 'cover';
  viewQuiz.hidden = name !== 'quiz';
  viewResult.hidden = name !== 'result';
}

/* ---------- 搭子雷达 ---------- */

function renderRadar(captured: number, activeIndex: number | null, hitIndex: number | null = null): void {
  radarSegments.forEach((seg, i) => {
    seg.classList.toggle('is-done', i < captured);
    seg.classList.toggle('is-current', activeIndex === i);
    seg.classList.toggle('is-hit', hitIndex === i);
  });
  countEl.textContent = String(captured);
  progressEl.setAttribute('aria-valuenow', String(captured));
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

  const captured = choices.slice(0, index).filter((choice) => choice !== null).length;
  renderRadar(captured, index);
  radarMsg.textContent = captured === 0 ? RADAR_IDLE : `已捕获 ${captured} / ${SCENE_TOTAL} 格工位信号…`;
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
  radarMsg.textContent = RADAR_IDLE;
  renderRadar(0, null);
  showView('cover');
  scrollTop();
}

/* ---------- 选择、自动流转与返回上一题 ---------- */

function selectChoice(choice: number): void {
  if (locked || viewQuiz.hidden || index >= SCENE_TOTAL) return;
  const i = index;
  const scene = SCENES[i];
  if (!scene) return;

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
  noteEl.hidden = false;
  noteText.textContent = scene.options[choice].note;
  noteEl.classList.remove('is-show');
  void noteEl.offsetWidth;
  noteEl.classList.add('is-show');
  backBtn.disabled = false;

  renderRadar(i + 1, i, i);
  radarMsg.textContent =
    i + 1 === SCENE_TOTAL
      ? '信号集齐，正在锁定你的天选搭子…'
      : `第 ${i + 1} 格信号已捕获，继续扫描…`;

  const reduced = prefersReducedMotion();
  const feedbackMs = reduced ? 700 : 980;
  const advance = (): void => {
    pendingAdvance = null;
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
  pendingAdvance = advance;
  const timer = window.setTimeout(advance, feedbackMs);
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

function renderResult(payload: BuddyExportPayload): void {
  const { result, date } = payload;

  flyerEl.setAttribute('aria-label', `寻搭启事：${result.style} · ${result.job}`);
  buddyNo.textContent = result.no;
  metaNo.textContent = result.no;
  dateEls.forEach((node) => {
    node.textContent = date;
  });
  buddyStyle.textContent = result.style;
  buddyJob.textContent = result.job;
  buddyTagline.textContent = result.tagline;
  buddySupport.textContent = result.supportLabel;
  signEls[0].textContent = result.signs[0];
  signEls[1].textContent = result.signs[1];
  giveEl.textContent = result.give;
  declineEl.textContent = result.decline;
  buddyStamp.innerHTML = stampSvg(result.id, { className: 'wb-stamp-svg' });

  rarityEl.textContent = buddyRarityText(result.id);

  const duo = inviter ? renderDuo(result.id, inviter) : null;
  captionEl.textContent = buildBuddyCaption(result, duo ? buildBuddyDuoCaptionLine(duo) : null);
  toastEl.hidden = true;
  copyLabel.textContent = COPY_LABEL;
  downloadLabel.textContent = DOWNLOAD_LABEL;
  inviteLabel.textContent = INVITE_LABEL;
}

/* ---------- 双人合拍报告 ---------- */

function renderDuo(mine: BuddyId, other: BuddyId): BuddyDuoMatch {
  const duo = getBuddyDuo(mine, other);
  duoSection.hidden = false;
  duoTitle.textContent = buddyDuoHeadline(duo);
  duoMeName.textContent = BUDDY_DUO_TITLES[duo.a.id];
  duoMeLine.textContent = duo.a.tagline;
  duoOtherTag.textContent = duo.same ? '同款搭子' : '邀请人';
  duoOtherName.textContent = BUDDY_DUO_TITLES[duo.b.id];
  duoOtherLine.textContent = duo.b.tagline;
  duoIndex.textContent = String(duo.score);
  duoIndexLevel.textContent = duo.label;
  duoReport.textContent = duo.report;
  duoBest.textContent = duo.best;
  duoRisk.textContent = duo.risk;
  duoTip.textContent = duo.tip;
  duoSection.dataset.same = duo.same ? 'true' : 'false';
  return duo;
}

function renderCoverInvite(): void {
  if (!inviter) {
    coverInvite.hidden = true;
    return;
  }
  coverInvite.textContent = `「${BUDDY_DUO_TITLES[inviter]}」发来一张寻搭启事：测完看你们合不合，解锁双人搭子合拍与合拍指数。`;
  coverInvite.hidden = false;
}

function finish(): void {
  if (choices.some((choice) => choice === null)) return;
  clearTimers();
  locked = false;
  const picks: BuddyPicks = [
    choices[0] ?? 0,
    choices[1] ?? 0,
    choices[2] ?? 0,
    choices[3] ?? 0,
    choices[4] ?? 0,
  ];
  const score: BuddyScore = scoreBuddy(picks);
  current = { result: score.result, date: formatBuddyDate(new Date()) };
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
  const letterIndex = ['a', 'b', 'c', 'd'].indexOf(key);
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
  const original = downloadLabel.textContent ?? DOWNLOAD_LABEL;
  downloadBtn.disabled = true;
  downloadLabel.textContent = '正在张贴寻人启事…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的寻搭启事已生成',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createBuddyExport(current!, platform),
    });
  } catch (error) {
    console.error('寻搭启事导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    exporting = false;
    downloadBtn.disabled = false;
    downloadLabel.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!current) return;
  const ok = await copyText(buildBuddyCaption(current.result, currentDuoLine()));
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，直接发群里捞搭子');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

function currentDuoLine(): string | null {
  if (!current || !inviter) return null;
  return buildBuddyDuoCaptionLine(getBuddyDuo(current.result.id, inviter));
}

function inviteUrlFor(id: BuddyId): string {
  return buildBuddyInviteUrl(window.location.origin, import.meta.env.BASE_URL, id);
}

inviteBtn.addEventListener('click', async () => {
  if (!current) return;
  const url = inviteUrlFor(current.result.id);
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast(inviter ? INVITE_HINT : NO_DUO_HINT);
  } else {
    inviteLabel.textContent = url.replace(/^https?:\/\//, '');
    showToast(`复制被拦了，手动复制：${url}`);
  }
  if (inviteTimer !== null) window.clearTimeout(inviteTimer);
  inviteTimer = window.setTimeout(() => {
    inviteLabel.textContent = INVITE_LABEL;
    inviteTimer = null;
  }, 2800);
});

/* 选完反馈期间点一下即可跳过，立即进入下一幕 / 出结果 */
noteEl.addEventListener('click', () => {
  if (!locked || !pendingAdvance) return;
  const advance = pendingAdvance;
  clearTimers();
  locked = false;
  advance();
});

renderCoverInvite();
renderQuestion(0);
