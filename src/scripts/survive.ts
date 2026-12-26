import {
  INITIAL_STATS,
  KILL_COPY,
  ROUNDS,
  STAT_META,
  TOTAL_ROUNDS,
  applyDeltas,
  buildSurviveCaption,
  createSurviveExport,
  describeDeltas,
  resolveEnding,
  type Choice,
  type Ending,
  type Stats,
} from '../lib/survive';
import { copyText, scrollToTop } from '../lib/clipboard';
import { isPosterPreviewOpen, downloadAndOpenDualPoster, openPosterPreview, triggerDownload } from '../lib/poster-preview';

const LETTERS = ['A', 'B', 'C', 'D'];

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`缺少元素 #${id}`);
  return node as T;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const viewIntro = el<HTMLElement>('view-intro');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');

const epCurrent = el<HTMLElement>('ep-current');
const sceneSlug = el<HTMLElement>('scene-slug');
const sceneTitle = el<HTMLElement>('scene-title');
const sceneNarrative = el<HTMLElement>('scene-narrative');
const sceneChoices = el<HTMLElement>('scene-choices');
const sceneResult = el<HTMLElement>('scene-result');
const sceneDeltas = el<HTMLElement>('scene-deltas');
const sceneResultText = el<HTMLElement>('scene-result-text');
const nextBtn = el<HTMLButtonElement>('ep-next');
const nextLabel = el<HTMLElement>('ep-next-label');
const backBtn = el<HTMLButtonElement>('ep-back');
const killRollbackBtn = el<HTMLButtonElement>('kill-rollback');
const killOverlay = el<HTMLElement>('wrap-overlay');
const downloadBtn = el<HTMLButtonElement>('ep-download');
const copyBtn = el<HTMLButtonElement>('ep-copy');
const copyLabel = el<HTMLElement>('ep-copy-label');
const toastEl = el<HTMLElement>('ep-toast');

let stats: Stats = { ...INITIAL_STATS };
let displayed: Stats = { ...INITIAL_STATS };
let statsHistory: Stats[] = [];
let roundIndex = 0;
let locked = false;
let killOpen = false;
let ending: Ending | null = null;
let resultStats: Stats | null = null;
let statFrame: number | null = null;
let toastTimer: number | null = null;

function setStatNumbers(values: Stats): void {
  for (const meta of STAT_META) {
    const node = document.getElementById(`stat-${meta.key}`);
    if (node) node.textContent = String(values[meta.key]);
  }
}

function setStatFills(values: Stats): void {
  for (const meta of STAT_META) {
    const node = document.getElementById(`fill-${meta.key}`);
    if (node) node.style.width = `${values[meta.key]}%`;
  }
}

function animateStats(next: Stats): void {
  if (statFrame !== null) {
    window.cancelAnimationFrame(statFrame);
    statFrame = null;
  }
  setStatFills(next);

  if (prefersReducedMotion()) {
    displayed = { ...next };
    setStatNumbers(displayed);
    return;
  }

  const from = { ...displayed };
  const start = performance.now();
  const duration = 420;

  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    for (const meta of STAT_META) {
      displayed[meta.key] = Math.round(from[meta.key] + (next[meta.key] - from[meta.key]) * eased);
    }
    setStatNumbers(displayed);
    if (t < 1) {
      statFrame = window.requestAnimationFrame(tick);
    } else {
      statFrame = null;
      displayed = { ...next };
      setStatNumbers(displayed);
    }
  };
  statFrame = window.requestAnimationFrame(tick);
}

function showView(view: 'intro' | 'quiz' | 'result'): void {
  viewIntro.hidden = view !== 'intro';
  viewQuiz.hidden = view !== 'quiz';
  viewResult.hidden = view !== 'result';
  scrollToTop();
}

function openKill(): void {
  locked = true;
  killOpen = true;
  killOverlay.hidden = false;
  document.body.style.overflow = 'hidden';
  killRollbackBtn.focus();
}

function closeKill(): void {
  killOpen = false;
  killOverlay.hidden = true;
  document.body.style.overflow = '';
}

function renderChoices(roundIdx: number): void {
  const round = ROUNDS[roundIdx];
  sceneChoices.replaceChildren();
  round.choices.forEach((choice, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-choice';
    button.dataset.choiceId = choice.id;

    const key = document.createElement('span');
    key.className = 'choice-key';
    key.setAttribute('aria-hidden', 'true');
    key.textContent = LETTERS[index] ?? String(index + 1);

    const text = document.createElement('span');
    text.className = 'choice-text';
    text.textContent = choice.text;

    button.append(key, text);
    button.addEventListener('click', () => choose(choice, button));
    sceneChoices.appendChild(button);
  });
}

function renderRound(index: number, focusFirstChoice = false): void {
  roundIndex = index;
  locked = false;
  const round = ROUNDS[index];

  epCurrent.textContent = String(round.episode);
  sceneSlug.textContent = round.slug;
  sceneTitle.textContent = round.title;
  sceneNarrative.textContent = round.narrative;
  sceneResult.hidden = true;
  sceneResultText.textContent = '';
  sceneDeltas.replaceChildren();
  nextBtn.hidden = false;
  backBtn.disabled = index === 0;
  renderChoices(index);
  showView('quiz');

  if (focusFirstChoice) {
    sceneChoices.querySelector<HTMLButtonElement>('.scene-choice')?.focus({ preventScroll: true });
  }
}

function choose(choice: Choice, button: HTMLButtonElement): void {
  if (locked) return;

  if (choice.kill) {
    openKill();
    return;
  }

  locked = true;
  const buttons = Array.from(sceneChoices.querySelectorAll<HTMLButtonElement>('.scene-choice'));
  buttons.forEach((node) => {
    node.disabled = true;
    node.classList.add(node === button ? 'is-selected' : 'is-dimmed');
    node.setAttribute('aria-pressed', node === button ? 'true' : 'false');
  });

  statsHistory[roundIndex] = { ...stats };
  const next = applyDeltas(stats, choice.deltas);
  animateStats(next);
  stats = next;

  sceneDeltas.replaceChildren();
  describeDeltas(choice.deltas).forEach((text) => {
    const item = document.createElement('span');
    item.className = `delta-item ${text.includes('+') ? 'is-up' : 'is-down'}`;
    item.textContent = text.includes('+') ? `↑ ${text}` : `↓ ${text}`;
    sceneDeltas.appendChild(item);
  });
  sceneResultText.textContent = choice.result;
  sceneResult.hidden = false;
  nextLabel.textContent =
    roundIndex === TOTAL_ROUNDS - 1 ? '看我的大结局' : `下一集：第 ${ROUNDS[roundIndex + 1].episode} 集`;

  window.requestAnimationFrame(() => {
    nextBtn.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
    nextBtn.focus({ preventScroll: true });
  });
}

function rollbackFromKill(): void {
  if (!killOpen) return;
  closeKill();
  renderRound(roundIndex, true);
}

function startShow(): void {
  if (statFrame !== null) {
    window.cancelAnimationFrame(statFrame);
    statFrame = null;
  }
  closeKill();
  stats = { ...INITIAL_STATS };
  displayed = { ...INITIAL_STATS };
  statsHistory = [];
  ending = null;
  resultStats = null;
  setStatNumbers(displayed);
  setStatFills(displayed);
  renderRound(0);
}

function finish(): void {
  ending = resolveEnding(stats);
  resultStats = { ...stats };
  renderResult(ending, resultStats);
  showView('result');
}

function renderResult(currentEnding: Ending, finalStats: Stats): void {
  el<HTMLElement>('ep-number').textContent = String(currentEnding.episode);
  el<HTMLElement>('ep-number-en').textContent = String(currentEnding.episode);
  el<HTMLElement>('ep-headline').textContent = currentEnding.headline;
  el<HTMLElement>('ep-genre').textContent = `类型：${currentEnding.genre}`;
  el<HTMLElement>('ep-role').textContent = currentEnding.role;
  el<HTMLElement>('ep-quote').textContent = currentEnding.quote;
  el<HTMLElement>('ep-writer-note').textContent = currentEnding.writerNote;
  el<HTMLElement>('ep-credits-ep').textContent = `工位研究所 · 第 ${currentEnding.episode} 集`;
  el<HTMLElement>('final-kpi').textContent = String(finalStats.kpi);
  el<HTMLElement>('final-spirit').textContent = String(finalStats.spirit);
  el<HTMLElement>('final-rel').textContent = String(finalStats.rel);
  el<HTMLElement>('ep-caption').textContent = buildSurviveCaption(currentEnding, finalStats);
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
}

function showToast(message: string): void {
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
    toastTimer = null;
  }, 2600);
}

el<HTMLButtonElement>('ep-start').addEventListener('click', startShow);

el<HTMLButtonElement>('ep-quit').addEventListener('click', () => {
  showView('intro');
});

backBtn.addEventListener('click', () => {
  if (roundIndex === 0) return;
  const target = roundIndex - 1;
  const restored = statsHistory[target] ?? { ...INITIAL_STATS };
  statsHistory = statsHistory.slice(0, target);
  stats = { ...restored };
  displayed = { ...restored };
  setStatNumbers(displayed);
  setStatFills(displayed);
  renderRound(target, true);
});

nextBtn.addEventListener('click', () => {
  if (roundIndex < TOTAL_ROUNDS - 1) {
    renderRound(roundIndex + 1);
  } else {
    finish();
  }
});

killRollbackBtn.addEventListener('click', rollbackFromKill);
el<HTMLButtonElement>('kill-restart').addEventListener('click', startShow);

el<HTMLElement>('wrap-overlay').querySelectorAll<HTMLElement>('[data-wrap-close]').forEach((node) => {
  node.addEventListener('click', rollbackFromKill);
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen()) return;
  if (event.key === 'Escape' && killOpen) {
    event.preventDefault();
    rollbackFromKill();
  }
});

el<HTMLButtonElement>('ep-restart').addEventListener('click', startShow);

downloadBtn.addEventListener('click', async () => {
  if (!ending || !resultStats || downloadBtn.disabled) return;
  const label = downloadBtn.querySelector('span');
  const original = label?.textContent ?? '保存定档海报 PNG';
  downloadBtn.disabled = true;
  if (label) label.textContent = '正在冲印海报…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的定档海报出炉了',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createSurviveExport(ending!, resultStats!, platform),
    });
  } catch (error) {
    console.error('海报导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    downloadBtn.disabled = false;
    if (label) label.textContent = original;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!ending || !resultStats) return;
  const caption = buildSurviveCaption(ending, resultStats);
  const ok = await copyText(caption);
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});

// Fill the early-wrap easter egg copy from the shared script data.
el<HTMLElement>('wrap-kicker').textContent = KILL_COPY.kicker;
el<HTMLElement>('wrap-title').textContent = KILL_COPY.title;
el<HTMLElement>('wrap-body').textContent = KILL_COPY.body;
el<HTMLElement>('wrap-sub').textContent = KILL_COPY.sub;

setStatNumbers(displayed);
setStatFills(displayed);
