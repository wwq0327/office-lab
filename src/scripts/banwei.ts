import {
  COPING_QUESTION,
  REACTION_QUESTION,
  SLIDER_QUESTIONS,
  STEP_KINDS_LIST,
  SYMPTOMS_QUESTION,
  buildBanweiCaption,
  buildBanweiResult,
  createBanweiExport,
  describeCrash,
  describeSpike,
  type BanweiAnswers,
  type BanweiResult,
} from '../lib/banwei';
import { copyText, scrollToTop } from '../lib/clipboard';
import { downloadAndOpenDualPoster, openPosterPreview, triggerDownload } from '../lib/poster-preview';
import {
  BANWEI_DUO_TITLES,
  banweiRarityLabel,
  banweiRarityNote,
  buildBanweiDuoCaptionLine,
  buildBanweiInviteUrl,
  getBanweiDuo,
  parseFromBanwei,
  type BanweiCode,
} from '../lib/banwei-duo';

const LETTERS = ['A', 'B', 'C', 'D'];
const SUBMIT_DELAY_MS = 900;

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`缺少元素 #${id}`);
  return node as T;
}

function todayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const viewIntro = el<HTMLElement>('view-intro');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');
const stepEl = el<HTMLElement>('bw-step');
const progressEl = el<HTMLElement>('bw-progress');
const qLabel = el<HTMLElement>('bw-q-label');
const qTitle = el<HTMLElement>('bw-q-title');
const qHint = el<HTMLElement>('bw-q-hint');
const qBody = el<HTMLElement>('bw-q-body');
const qCode = el<HTMLElement>('bw-q-code');
const nextBtn = el<HTMLButtonElement>('bw-next');
const nextLabel = el<HTMLElement>('bw-next-label');
const downloadBtn = el<HTMLButtonElement>('bw-download');
const copyBtn = el<HTMLButtonElement>('bw-copy');
const copyLabel = el<HTMLElement>('bw-copy-label');
const toastEl = el<HTMLElement>('bw-toast');
const backBtn = el<HTMLButtonElement>('bw-back');
const skipBtn = el<HTMLButtonElement>('bw-skip');
const inviteBtn = el<HTMLButtonElement>('bw-invite');
const inviteLabel = el<HTMLElement>('bw-invite-label');
const coverInviteEl = el<HTMLElement>('bw-cover-invite');
const resultRarityEl = el<HTMLElement>('bw-rarity');
const sheetRarityEl = el<HTMLElement>('bw-sheet-rarity');
const duoPillEl = el<HTMLElement>('bw-duo-pill');
const duoResultEl = el<HTMLElement>('bw-duo-result');
const duoTitleEl = el<HTMLElement>('bw-duo-title');
const duoScoreEl = el<HTMLElement>('bw-duo-score');
const duoCommentEl = el<HTMLElement>('bw-duo-comment');
const duoTipEl = el<HTMLElement>('bw-duo-tip');
const inviter = parseFromBanwei(new URLSearchParams(window.location.search).get('from'));

const state: BanweiAnswers = {
  crash: SLIDER_QUESTIONS.crash.defaultValue,
  spike: SLIDER_QUESTIONS.spike.defaultValue,
  symptoms: [],
  coping: [],
  reaction: -1,
};

let step = 0;
let submitting = false;
let submitTimer: number | null = null;
let toastTimer: number | null = null;
let result: BanweiResult | null = null;

for (let i = 0; i < STEP_KINDS_LIST.length; i += 1) {
  const seg = document.createElement('span');
  progressEl.appendChild(seg);
}

function clearSubmitTimer(): void {
  if (submitTimer !== null) {
    window.clearTimeout(submitTimer);
    submitTimer = null;
  }
}

function showView(view: 'intro' | 'quiz' | 'result'): void {
  viewIntro.hidden = view !== 'intro';
  viewQuiz.hidden = view !== 'quiz';
  viewResult.hidden = view !== 'result';
  scrollToTop();
}

function resetAnswers(): void {
  state.crash = SLIDER_QUESTIONS.crash.defaultValue;
  state.spike = SLIDER_QUESTIONS.spike.defaultValue;
  state.symptoms = [];
  state.coping = [];
  state.reaction = -1;
  step = 0;
  submitting = false;
  skipBtn.hidden = true;
}

function startQuiz(): void {
  clearSubmitTimer();
  resetAnswers();
  renderStep(0);
}

function syncNext(): void {
  const kind = STEP_KINDS_LIST[step];
  if (kind === 'reaction') {
    nextBtn.hidden = true;
    return;
  }
  nextBtn.hidden = false;
  if (kind === 'symptoms' || kind === 'coping') {
    const count = state[kind].length;
    nextBtn.disabled = count === 0;
    nextLabel.textContent =
      count === 0 ? '至少勾 1 项' : step === 3 ? '下一步，最后一项' : '下一项';
  } else {
    nextBtn.disabled = false;
    nextLabel.textContent = '就这个数，下一项';
  }
}

function renderSlider(kind: 'crash' | 'spike'): void {
  const q = SLIDER_QUESTIONS[kind];
  const initial = state[kind];
  qBody.innerHTML = `
    <div class="bw-slider">
      <div class="bw-slider-readout">
        <span class="bw-slider-num">
          <strong id="bw-slider-value">${initial}</strong><span>/ 100</span>
        </span>
        <span class="bw-slider-desc" id="bw-slider-desc"></span>
      </div>
      <div class="bw-range-wrap">
        <input
          id="bw-range"
          class="bw-range"
          type="range"
          min="0"
          max="100"
          step="1"
          value="${initial}"
          aria-labelledby="bw-q-title"
          aria-describedby="bw-slider-desc"
          style="--pct: ${initial}%"
        />
      </div>
      <div class="bw-range-ends">
        <span>0 · ${q.lowLabel}</span>
        <span>100 · ${q.highLabel}</span>
      </div>
    </div>
  `;

  const range = qBody.querySelector<HTMLInputElement>('#bw-range');
  const valueEl = qBody.querySelector<HTMLElement>('#bw-slider-value');
  const descEl = qBody.querySelector<HTMLElement>('#bw-slider-desc');
  if (!range || !valueEl || !descEl) return;

  const sync = () => {
    const value = Number(range.value);
    state[kind] = value;
    valueEl.textContent = String(value);
    descEl.textContent = kind === 'crash' ? describeCrash(value) : describeSpike(value);
    range.style.setProperty('--pct', `${value}%`);
  };
  range.addEventListener('input', sync);
  sync();
}

function renderMulti(kind: 'symptoms' | 'coping'): void {
  const q = kind === 'symptoms' ? SYMPTOMS_QUESTION : COPING_QUESTION;
  const selected = new Set(state[kind]);

  const options = q.options
    .map(
      (text, index) => `
      <label class="bw-check">
        <input type="checkbox" class="sr-only" value="${index}" ${selected.has(index) ? 'checked' : ''} />
        <span class="bw-check-mark" aria-hidden="true"></span>
        <span class="bw-check-text">${text}</span>
      </label>`,
    )
    .join('');

  qBody.innerHTML = `
    <div class="bw-checks" role="group" aria-labelledby="bw-q-title">${options}</div>
    <p class="bw-check-count" id="bw-check-count" aria-live="polite"></p>
  `;

  const countEl = qBody.querySelector<HTMLElement>('#bw-check-count');
  if (!countEl) return;

  const sync = () => {
    const picked: number[] = [];
    qBody.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach((input) => {
      if (input.checked) picked.push(Number(input.value));
    });
    picked.sort((a, b) => a - b);
    state[kind] = picked;
    countEl.textContent = picked.length === 0 ? '已勾选 0 项' : `已勾选 ${picked.length} 项`;
    syncNext();
  };

  qBody.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach((input) => {
    input.addEventListener('change', sync);
  });
  sync();
}

function renderReaction(): void {
  const options = REACTION_QUESTION.options
    .map(
      (option, index) => `
      <button type="button" class="bw-react" data-id="${option.id}" aria-pressed="false">
        <span class="bw-react-key" aria-hidden="true">${LETTERS[index] ?? ''}</span>
        <span class="bw-react-text">${option.text}</span>
      </button>`,
    )
    .join('');

  qBody.innerHTML = `<div class="bw-reacts" role="group" aria-labelledby="bw-q-title">${options}</div>`;

  const group = qBody.querySelector<HTMLElement>('.bw-reacts');
  if (!group) return;

  qBody.querySelectorAll<HTMLButtonElement>('.bw-react').forEach((button) => {
    button.addEventListener('click', () => {
      if (submitting) return;
      submitting = true;
      state.reaction = Number(button.dataset.id ?? 0);
      group.classList.add('is-locked');
      qBody.querySelectorAll<HTMLButtonElement>('.bw-react').forEach((node) => {
        node.disabled = true;
        node.setAttribute('aria-pressed', node === button ? 'true' : 'false');
      });
      button.classList.add('is-selected');
      qHint.textContent = '正在出化验单… 点这里或下方按钮可跳过等待';
      nextBtn.hidden = true;
      skipBtn.hidden = false;
      backBtn.disabled = false;
      clearSubmitTimer();
      submitTimer = window.setTimeout(() => {
        submitTimer = null;
        finish();
      }, SUBMIT_DELAY_MS);
    });
  });
}

function renderStep(index: number): void {
  clearSubmitTimer();
  submitting = false;
  skipBtn.hidden = true;
  nextBtn.hidden = false;
  step = index;
  backBtn.disabled = index === 0;
  const kind = STEP_KINDS_LIST[index];

  stepEl.textContent = String(index + 1).padStart(2, '0');
  qCode.textContent = `ITEM 0${index + 1}`;
  Array.from(progressEl.children).forEach((node, i) => {
    node.classList.toggle('is-done', i < index);
    node.classList.toggle('is-current', i === index);
  });

  if (kind === 'crash' || kind === 'spike') {
    const q = SLIDER_QUESTIONS[kind];
    qLabel.textContent = q.label;
    qTitle.textContent = q.title;
    qHint.textContent = q.hint;
    renderSlider(kind);
  } else if (kind === 'symptoms' || kind === 'coping') {
    const q = kind === 'symptoms' ? SYMPTOMS_QUESTION : COPING_QUESTION;
    qLabel.textContent = q.label;
    qTitle.textContent = q.title;
    qHint.textContent = q.hint;
    renderMulti(kind);
  } else {
    qLabel.textContent = REACTION_QUESTION.label;
    qTitle.textContent = REACTION_QUESTION.title;
    qHint.textContent = REACTION_QUESTION.hint;
    renderReaction();
  }

  syncNext();
  showView('quiz');
}

function goNext(): void {
  if (nextBtn.disabled) return;
  if (step < STEP_KINDS_LIST.length - 1) {
    renderStep(step + 1);
  } else {
    finish();
  }
}

function skipSubmit(): void {
  if (!submitting) return;
  finish();
}

function goBack(): void {
  clearSubmitTimer();
  submitting = false;
  skipBtn.hidden = true;
  if (step <= 0) {
    showView('intro');
    return;
  }
  renderStep(step - 1);
}

function finish(): void {
  clearSubmitTimer();
  skipBtn.hidden = true;
  if (state.reaction < 0) return;
  submitting = false;
  result = buildBanweiResult(
    {
      crash: state.crash,
      spike: state.spike,
      symptoms: [...state.symptoms],
      coping: [...state.coping],
      reaction: state.reaction,
    },
    todayString(),
  );
  renderResult(result);
  showView('result');
}

function renderIndicators(current: BanweiResult): void {
  const list = el<HTMLElement>('bw-indicators');
  list.replaceChildren();

  const head = document.createElement('div');
  head.className = 'ind-head';
  ['指标名称', '测定值', '提示', '参考范围'].forEach((text) => {
    const cell = document.createElement('span');
    cell.textContent = text;
    head.appendChild(cell);
  });
  list.appendChild(head);

  current.indicators.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'ind-row';

    const name = document.createElement('span');
    name.className = 'ind-name';
    name.textContent = `${item.name}（${item.unit}）`;

    const value = document.createElement('strong');
    value.className = `ind-value is-${item.tone}`;
    value.textContent = item.value;

    const arrow = document.createElement('span');
    arrow.className = `ind-arrow is-${item.tone}`;
    arrow.textContent = item.arrow;
    arrow.setAttribute('aria-label', item.tone === 'high' ? '偏高' : '偏低');

    const ref = document.createElement('span');
    ref.className = 'ind-ref';
    ref.textContent = item.ref;

    row.append(name, value, arrow, ref);
    list.appendChild(row);
  });
}

function currentCaption(): string {
  if (!result) return '';
  const base = buildBanweiCaption(result);
  if (!inviter) return base;
  return `${base}\n${buildBanweiDuoCaptionLine(result.diagnosis.code as BanweiCode, inviter)}`;
}

function renderBanweiDuo(current: BanweiResult): void {
  if (!inviter) {
    duoPillEl.hidden = true;
    duoResultEl.hidden = true;
    return;
  }
  const code = current.diagnosis.code as BanweiCode;
  const report = getBanweiDuo(code, inviter);
  const otherTitle = BANWEI_DUO_TITLES[inviter];
  duoPillEl.hidden = false;
  duoPillEl.textContent = `与「${otherTitle}」班味合拍 ${report.score}% · ${report.label}`;
  duoResultEl.hidden = false;
  duoTitleEl.textContent = `你 × ${otherTitle}：${report.headline}`;
  duoScoreEl.textContent = `班味合拍指数 ${report.score}% · ${report.label}`;
  duoCommentEl.textContent = report.comment;
  duoTipEl.textContent = `搭子提示：${report.tip}`;
}

function renderCoverInvite(): void {
  if (!inviter) {
    coverInviteEl.hidden = true;
    return;
  }
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${BANWEI_DUO_TITLES[inviter]}」发来的班味合拍邀请 · 测完自动解锁双人合拍报告`;
}

function renderResult(current: BanweiResult): void {
  const dotted = current.date.replaceAll('-', '.');
  const code = current.diagnosis.code as BanweiCode;
  el<HTMLElement>('bw-report-no').textContent = current.reportNo;
  el<HTMLElement>('bw-date').textContent = dotted;
  el<HTMLElement>('bw-conc').textContent = `${current.concentration.toFixed(1)}%`;
  el<HTMLElement>('bw-diag-name').textContent = current.diagnosis.name;
  el<HTMLElement>('bw-diag-grade').textContent = `班味程度：${current.diagnosis.grade}`;
  el<HTMLElement>('bw-diag-code').textContent = `检验编码 ${current.diagnosis.code}`;
  el<HTMLElement>('bw-summary').textContent = current.summary;
  el<HTMLElement>('bw-advice').textContent = current.diagnosis.advice;
  el<HTMLElement>('bw-sign-date').textContent = dotted;
  el<HTMLElement>('bw-stamp-line1').textContent = current.diagnosis.stamp;
  el<HTMLElement>('bw-sample-no').textContent = current.reportNo;
  el<HTMLElement>('bw-caption').textContent = currentCaption();
  resultRarityEl.textContent = `${banweiRarityLabel(code)}（40.96 万条常见作答路径口径，非真实人群抽样）`;
  sheetRarityEl.textContent = `${banweiRarityLabel(code)} · 40.96 万路径口径`;
  renderBanweiDuo(current);
  renderIndicators(current);
  toastEl.hidden = true;
  copyLabel.textContent = '复制配文';
  inviteLabel.textContent = '邀请同事测合拍';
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

el<HTMLButtonElement>('bw-start').addEventListener('click', startQuiz);

el<HTMLButtonElement>('bw-quit').addEventListener('click', () => {
  clearSubmitTimer();
  submitting = false;
  showView('intro');
});

nextBtn.addEventListener('click', goNext);
backBtn.addEventListener('click', goBack);
skipBtn.addEventListener('click', skipSubmit);
qHint.addEventListener('click', () => {
  if (submitting) skipSubmit();
});

renderCoverInvite();

el<HTMLButtonElement>('bw-restart').addEventListener('click', startQuiz);

downloadBtn.addEventListener('click', async () => {
  if (!result || downloadBtn.disabled) return;
  const label = downloadBtn.querySelector('span');
  const original = label?.textContent ?? '保存化验单 PNG';
  downloadBtn.disabled = true;
  if (label) label.textContent = '正在出化验单…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的化验单出炉了',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createBanweiExport(result!, platform),
    });
  } catch (error) {
    console.error('化验单导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    downloadBtn.disabled = false;
    if (label) label.textContent = original;
  }
});

inviteBtn.addEventListener('click', async () => {
  if (!result) return;
  const url = buildBanweiInviteUrl(
    window.location.origin,
    import.meta.env.BASE_URL ?? '/',
    result.diagnosis.code as BanweiCode,
  );
  const ok = await copyText(url);
  if (ok) {
    inviteLabel.textContent = '合拍链接已复制 ✓';
    showToast('合拍链接已复制，发给同事测完自动解锁双人班味合拍');
  } else {
    showToast(`复制被拦了，手动复制：${url}`);
  }
  window.setTimeout(() => {
    inviteLabel.textContent = '邀请同事测合拍';
  }, 2200);
});

copyBtn.addEventListener('click', async () => {
  if (!result) return;
  const caption = currentCaption();
  const ok = await copyText(caption);
  if (ok) {
    copyLabel.textContent = '已复制 ✓';
    showToast('配文到手，配图发出去吧');
  } else {
    showToast('复制被拦了，手动选中上方配文吧');
  }
});
