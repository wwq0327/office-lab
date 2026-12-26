import { emblemSvg } from '../lib/emblems';
import { isBadgeLayout, renderBadgeMarkup, type BadgeLayout } from '../lib/badge-layouts';
import { createBadgeExport } from '../lib/export-png';
import {
  BADGE_DUO_TITLES,
  badgeRarityLabel,
  buildBadgeDuoCaptionLine,
  buildBadgeInviteUrl,
  getBadgeDuo,
  parseFromBadge,
  type BadgeDuoTypeId,
} from '../lib/work-badge-duo';
import { isPosterPreviewOpen, downloadAndOpenDualPoster, openPosterPreview, triggerDownload } from '../lib/poster-preview';
import {
  DIMENSIONS,
  PERSONALITIES,
  QUESTIONS,
  buildShareCaption,
  matchPersonality,
  type ChatMessage,
  type MatchResult,
  type Question,
} from '../lib/quiz';

const DEFAULT_NICKNAME = '匿名打工人';
const PREVIEW_NICKNAME = '王二';
const PREVIEW_CONFIDENCE = 87;
const DOWNLOAD_HTML = '<span>保存高清工牌 PNG</span><span class="btn-sub">高清</span>';
const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;
const VOICE_BARS = [6, 12, 17, 9, 14, 19, 8, 13, 16, 10, 18, 12, 7, 15, 11, 17, 9, 6];
const CHANNEL_LABELS: Record<Question['channelType'], string> = {
  dm: '私聊窗口',
  group: '工作大群',
  meeting: '会议室直连',
  notice: '系统推送',
};

const TYPING_DELAY_MS = 100;
const REACTION_SHOW_MS = 340;
const REACTION_HOLD_MS = 1050;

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

const viewCover = el<HTMLElement>('view-cover');
const viewQuiz = el<HTMLElement>('view-quiz');
const viewResult = el<HTMLElement>('view-result');
const nicknameInput = el<HTMLInputElement>('nickname');
const progressTrack = el<HTMLElement>('progress-track');
const imShell = el<HTMLElement>('im-shell');
const imThread = el<HTMLElement>('im-thread');
const imDockLabel = el<HTMLElement>('im-dock-label');
const qOptions = el<HTMLElement>('q-options');
const btnPrev = el<HTMLButtonElement>('btn-prev');
const btnDownload = el<HTMLButtonElement>('btn-download');
const btnCopyCaption = el<HTMLButtonElement>('btn-copy-caption');
const copyCaptionLabel = el<HTMLElement>('copy-caption-label');
const copyCaptionSub = el<HTMLElement>('copy-caption-sub');
const captionPreview = el<HTMLElement>('caption-preview');
const copyToast = el<HTMLElement>('copy-toast');
const galleryModal = el<HTMLElement>('gallery-modal');
const nameModal = el<HTMLElement>('name-modal');
const nicknameEdit = el<HTMLInputElement>('nickname-edit');

let nickname = DEFAULT_NICKNAME;
let answers: number[] = [];
let current = 0;
let result: MatchResult | null = null;
let badgeLayout: BadgeLayout = 'editorial';
const testDate = todayString();
const layoutSwitch = el<HTMLElement>('layout-switch');
const resultBadge = el<HTMLElement>('result-badge');
const coverInviteEl = el<HTMLElement>('wb-cover-invite');
const resultRarityEl = el<HTMLElement>('result-rarity');
const duoPillEl = el<HTMLElement>('duo-pill');
const duoResultEl = el<HTMLElement>('duo-result');
const duoResultTitle = el<HTMLElement>('duo-result-title');
const duoResultScore = el<HTMLElement>('duo-result-score');
const duoResultComment = el<HTMLElement>('duo-result-comment');
const duoResultTip = el<HTMLElement>('duo-result-tip');
const btnInviteDuo = el<HTMLButtonElement>('btn-invite-duo');
const inviteDuoLabel = el<HTMLElement>('invite-duo-label');
const initialParams = new URLSearchParams(window.location.search);
const inviter = parseFromBadge(initialParams.get('from'));

let reacting = false;
let reactionShown = false;
let typingTimer: number | null = null;
let reactionTimer: number | null = null;
let advanceTimer: number | null = null;
let toastTimer: number | null = null;

for (let i = 0; i < QUESTIONS.length; i += 1) {
  const seg = document.createElement('span');
  seg.className = 'progress-seg';
  progressTrack.appendChild(seg);
}

function clearQuizTimers(): void {
  if (typingTimer !== null) {
    window.clearTimeout(typingTimer);
    typingTimer = null;
  }
  if (reactionTimer !== null) {
    window.clearTimeout(reactionTimer);
    reactionTimer = null;
  }
  if (advanceTimer !== null) {
    window.clearTimeout(advanceTimer);
    advanceTimer = null;
  }
}

function showView(view: 'cover' | 'quiz' | 'result', instant = false): void {
  viewCover.hidden = view !== 'cover';
  viewQuiz.hidden = view !== 'quiz';
  viewResult.hidden = view !== 'result';
  viewCover.classList.toggle('is-active', view === 'cover');
  viewQuiz.classList.toggle('is-active', view === 'quiz');
  viewResult.classList.toggle('is-active', view === 'result');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function createSenderLine(sender: string, roleTag?: string): HTMLElement {
  const line = document.createElement('div');
  line.className = 'msg-sender';
  const name = document.createElement('span');
  name.textContent = sender;
  line.appendChild(name);
  if (roleTag) {
    const tag = document.createElement('span');
    tag.className = 'msg-role-tag';
    tag.textContent = roleTag;
    line.appendChild(tag);
  }
  return line;
}

function createMessageNode(message: ChatMessage): HTMLElement {
  if (message.kind === 'system') {
    const row = document.createElement('div');
    row.className = 'msg-row msg-row-system';
    const pill = document.createElement('div');
    pill.className = 'msg-system';
    pill.textContent = message.text;
    row.appendChild(pill);
    return row;
  }

  const row = document.createElement('div');
  row.className = 'msg-row';
  row.appendChild(createSenderLine(message.sender, message.kind === 'text' ? message.roleTag : undefined));

  if (message.kind === 'text') {
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = message.text;
    row.appendChild(bubble);
    return row;
  }

  if (message.kind === 'mention') {
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble msg-bubble-mention';
    const tag = document.createElement('span');
    tag.className = 'mention-tag';
    tag.textContent = message.mentionLabel;
    bubble.append(tag, document.createTextNode(message.text));
    row.appendChild(bubble);
    return row;
  }

  if (message.kind === 'voice') {
    const wrap = document.createElement('div');
    wrap.className = 'msg-voice-wrap';

    const bar = document.createElement('div');
    bar.className = 'msg-voice-bar';

    const play = document.createElement('span');
    play.className = 'voice-play';
    play.setAttribute('aria-hidden', 'true');

    const waves = document.createElement('span');
    waves.className = 'voice-waves';
    waves.setAttribute('aria-hidden', 'true');
    VOICE_BARS.forEach((h) => {
      const stick = document.createElement('i');
      stick.style.height = `${h}px`;
      waves.appendChild(stick);
    });

    const duration = document.createElement('span');
    duration.className = 'voice-duration';
    duration.textContent = message.duration;

    bar.append(play, waves, duration);
    if (message.unread) {
      const dot = document.createElement('span');
      dot.className = 'voice-unread-dot';
      dot.setAttribute('aria-hidden', 'true');
      bar.appendChild(dot);
    }

    const transcript = document.createElement('div');
    transcript.className = 'voice-transcript';
    transcript.textContent = message.transcript;

    wrap.append(bar, transcript);
    row.appendChild(wrap);
    return row;
  }

  if (message.kind === 'file') {
    const card = document.createElement('div');
    card.className = 'msg-file-card';

    const ext = document.createElement('div');
    ext.className = 'file-ext-badge';
    ext.textContent = message.fileExt;

    const info = document.createElement('div');
    info.className = 'file-info';
    const name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = message.fileName;
    const meta = document.createElement('div');
    meta.className = 'file-meta';
    meta.textContent = message.fileMeta;
    info.append(name, meta);

    card.append(ext, info);
    row.appendChild(card);
    return row;
  }

  // calendar invite card
  const card = document.createElement('div');
  card.className = 'msg-cal-card';

  const chip = document.createElement('div');
  chip.className = 'cal-date-chip';
  const month = document.createElement('span');
  month.textContent = message.monthLabel;
  const day = document.createElement('strong');
  day.textContent = message.dayLabel;
  chip.append(month, day);

  const info = document.createElement('div');
  info.className = 'cal-info';
  const title = document.createElement('div');
  title.className = 'cal-title';
  title.textContent = message.title;
  const schedule = document.createElement('div');
  schedule.className = 'cal-schedule';
  schedule.textContent = message.schedule;
  const meta = document.createElement('div');
  meta.className = 'cal-meta';
  meta.textContent = message.meta;
  info.append(title, schedule, meta);

  card.append(chip, info);
  row.appendChild(card);
  return row;
}

function renderQuestion(index: number): void {
  clearQuizTimers();
  reacting = false;
  reactionShown = false;
  imShell.classList.remove('is-reacting');

  const question = QUESTIONS[index];
  el<HTMLElement>('step-current').textContent = String(index + 1).padStart(2, '0');
  el<HTMLElement>('q-status-tag').textContent = question.statusTag;
  el<HTMLElement>('q-time').textContent = question.time;

  const unreadEl = el<HTMLElement>('q-unread');
  if (question.unread) {
    unreadEl.textContent = question.unread;
    unreadEl.hidden = false;
  } else {
    unreadEl.hidden = true;
  }

  const avatar = el<HTMLElement>('q-avatar');
  avatar.textContent = question.avatarText;
  avatar.style.background = question.avatarTone;
  el<HTMLElement>('q-channel-name').textContent = question.channelName;
  el<HTMLElement>('q-channel-meta').textContent = question.channelMeta;
  el<HTMLElement>('q-channel-badge').textContent = CHANNEL_LABELS[question.channelType];

  Array.from(progressTrack.children).forEach((node, i) => {
    node.classList.toggle('is-done', i < index);
    node.classList.toggle('is-current', i === index);
  });

  imThread.replaceChildren();
  question.messages.forEach((msg) => {
    imThread.appendChild(createMessageNode(msg));
  });

  imDockLabel.textContent = '选一个你的反应';
  qOptions.replaceChildren();
  question.options.forEach((option, optionIndex) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'option';
    if (answers[index] === optionIndex) button.classList.add('is-selected');
    button.setAttribute('aria-label', `${OPTION_KEYS[optionIndex]}：${option.text}`);

    const key = document.createElement('span');
    key.className = 'option-key';
    key.textContent = OPTION_KEYS[optionIndex];

    const body = document.createElement('span');
    const text = document.createElement('span');
    text.className = 'option-text';
    text.textContent = option.text;
    const os = document.createElement('span');
    os.className = 'option-os';
    os.textContent = `内心 OS：${option.os}`;
    body.append(text, os);

    button.append(key, body);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      choose(optionIndex);
    });
    qOptions.appendChild(button);
  });

  btnPrev.textContent = index === 0 ? '← 返回封面' : '← 上一幕';
  imShell.style.animation = 'none';
  void imShell.offsetWidth;
  imShell.style.animation = '';
  showView('quiz');
}

function proceedNext(): void {
  clearQuizTimers();
  reacting = false;
  reactionShown = false;
  imShell.classList.remove('is-reacting');
  if (current < QUESTIONS.length - 1) {
    current += 1;
    renderQuestion(current);
  } else {
    finish();
  }
}

function choose(optionIndex: number): void {
  if (reacting) return;
  const question = QUESTIONS[current];
  const option = question?.options[optionIndex];
  if (!question || !option) return;

  reacting = true;
  reactionShown = false;
  answers[current] = optionIndex;
  imShell.classList.add('is-reacting');
  imDockLabel.textContent = '已发出 · 等待反馈…';

  Array.from(qOptions.children).forEach((node, i) => {
    node.classList.toggle('is-selected', i === optionIndex);
    if (node instanceof HTMLButtonElement) node.disabled = true;
  });

  // 1. 立即发出己方气泡
  const outRow = document.createElement('div');
  outRow.className = 'msg-row msg-row-out';
  const outBubble = document.createElement('div');
  outBubble.className = option.isAction ? 'msg-bubble-out msg-bubble-action' : 'msg-bubble-out';
  outBubble.textContent = option.replyBubble;
  const receipt = document.createElement('div');
  receipt.className = 'msg-receipt';
  receipt.textContent = option.isAction ? '已执行' : '已读';
  outRow.append(outBubble, receipt);
  imThread.appendChild(outRow);

  // 2. 0.1s 出现“正在输入…”
  const typingRow = document.createElement('div');
  typingRow.className = 'msg-row';
  const typingBubble = document.createElement('div');
  typingBubble.className = 'msg-typing';
  const dots = document.createElement('span');
  dots.className = 'typing-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
  const typingText = document.createElement('span');
  typingText.textContent = option.reaction.replyFrom
    ? `${option.reaction.replyFrom} 正在输入…`
    : '系统正在记录心率…';
  typingBubble.append(dots, typingText);
  typingRow.appendChild(typingBubble);

  typingTimer = window.setTimeout(() => {
    typingTimer = null;
    imThread.appendChild(typingRow);
  }, TYPING_DELAY_MS);

  // 3. 0.34s 替换为实时回复 + 系统旁白卡
  reactionTimer = window.setTimeout(() => {
    reactionTimer = null;
    typingRow.remove();
    reactionShown = true;
    imDockLabel.textContent = '反馈到了 · 轻点进下一幕 →';

    if (option.reaction.replyText && option.reaction.replyFrom) {
      const replyRow = document.createElement('div');
      replyRow.className = 'msg-row';
      replyRow.appendChild(createSenderLine(option.reaction.replyFrom));
      const replyBubble = document.createElement('div');
      replyBubble.className = 'msg-bubble';
      replyBubble.textContent = option.reaction.replyText;
      replyRow.appendChild(replyBubble);
      imThread.appendChild(replyRow);
    }

    const narratorCard = document.createElement('div');
    narratorCard.className = 'msg-narrator';
    narratorCard.style.setProperty('--reaction-ms', `${REACTION_HOLD_MS}ms`);

    const head = document.createElement('div');
    head.className = 'narrator-head';
    const tag = document.createElement('span');
    tag.className = 'narrator-tag';
    tag.textContent = `● 旁白 · ${option.reaction.moodTag}`;
    const skip = document.createElement('span');
    skip.className = 'narrator-skip';
    skip.textContent = current === QUESTIONS.length - 1 ? '跳过反馈 · 轻点领工牌 →' : '跳过反馈 · 轻点下一幕 →';
    head.append(tag, skip);

    const text = document.createElement('p');
    text.className = 'narrator-text';
    text.textContent = option.reaction.narrator;

    const bar = document.createElement('div');
    bar.className = 'narrator-bar';
    const barFill = document.createElement('span');
    barFill.className = 'narrator-bar-fill';
    bar.appendChild(barFill);

    narratorCard.append(head, text, bar);
    imThread.appendChild(narratorCard);

    advanceTimer = window.setTimeout(() => {
      advanceTimer = null;
      proceedNext();
    }, REACTION_HOLD_MS);
  }, REACTION_SHOW_MS);
}

function startQuiz(): void {
  nickname = nicknameInput.value.trim() || DEFAULT_NICKNAME;
  answers = [];
  current = 0;
  renderQuestion(0);
}

function finish(): void {
  result = matchPersonality(answers);
  renderResult();
  showView('result');
}

function updateLayoutTabs(): void {
  layoutSwitch.querySelectorAll<HTMLButtonElement>('.layout-tab').forEach((tab) => {
    tab.setAttribute('aria-pressed', String(tab.dataset.layout === badgeLayout));
  });
}

function renderBadge(): void {
  if (!result) return;
  resultBadge.dataset.layout = badgeLayout;
  resultBadge.innerHTML = renderBadgeMarkup(badgeLayout, {
    nickname,
    date: testDate,
    result,
  }).html;
}

function applyLayout(next: BadgeLayout, syncUrl = true): void {
  if (!isBadgeLayout(next)) return;
  badgeLayout = next;
  updateLayoutTabs();
  renderBadge();
  if (syncUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('layout', next);
    window.history.replaceState(null, '', url);
  }
}

function currentCaption(): string {
  if (!result) return '';
  const id = result.personality.id as BadgeDuoTypeId;
  const base = `${buildShareCaption(nickname, result)}\n📊 稀有度：${badgeRarityLabel(id)}（1,048,576 条路径口径）`;
  if (!inviter) return base;
  return `${base}\n${buildBadgeDuoCaptionLine(id, inviter)}`;
}

function renderRarityAndDuo(): void {
  if (!result) return;
  const id = result.personality.id as BadgeDuoTypeId;
  resultRarityEl.textContent = `稀有度 · ${badgeRarityLabel(id)}（按 1,048,576 条作答路径口径）`;
  if (!inviter) {
    duoPillEl.hidden = true;
    duoResultEl.hidden = true;
    return;
  }
  const report = getBadgeDuo(id, inviter);
  const otherTitle = BADGE_DUO_TITLES[inviter];
  duoPillEl.hidden = false;
  duoPillEl.textContent = `与「${otherTitle}」合拍 ${report.score}% · ${report.label}`;
  duoResultEl.hidden = false;
  duoResultTitle.textContent = `你 × ${otherTitle}：${report.headline}`;
  duoResultScore.textContent = `合拍指数 ${report.score}% · ${report.label}`;
  duoResultComment.textContent = report.comment;
  duoResultTip.textContent = `相处提示：${report.tip}`;
}

function renderResultIdentity(): void {
  if (!result) return;
  renderBadge();
  captionPreview.textContent = currentCaption();
}

function buildPreviewResult(): MatchResult {
  const p = PERSONALITIES.find((item) => item.id === 'capybara') ?? PERSONALITIES[0];
  return {
    personality: p,
    scores: { ...p.profile },
    stats: { ...p.stats },
    confidence: PREVIEW_CONFIDENCE,
  };
}

function renderResult(): void {
  if (!result) return;
  const p = result.personality;
  const resultView = el<HTMLElement>('view-result');
  resultView.style.setProperty('--accent', p.color);
  resultView.style.setProperty('--tint', p.tint);
  resultBadge.style.setProperty('--accent', p.color);
  resultBadge.style.setProperty('--tint', p.tint);

  el<HTMLElement>('result-code').textContent = p.code;
  updateLayoutTabs();
  renderResultIdentity();
  renderRarityAndDuo();

  const dimEl = el<HTMLElement>('dimension-summary');
  dimEl.replaceChildren();
  const title = document.createElement('div');
  title.className = 'dimension-summary-title';
  title.textContent = `隐藏属性 · 契合度 ${result!.confidence}%`;
  const chips = document.createElement('div');
  chips.className = 'dimension-chips';
  (Object.keys(DIMENSIONS) as (keyof typeof DIMENSIONS)[]).forEach((key) => {
    const chip = document.createElement('div');
    chip.className = 'dimension-chip';
    const label = document.createElement('span');
    label.textContent = DIMENSIONS[key];
    const value = document.createElement('strong');
    value.textContent = String(result!.scores[key]);
    chip.append(label, value);
    chips.appendChild(chip);
  });
  dimEl.append(title, chips);

  copyToast.hidden = true;
  renderGallery();
}

function renderGallery(): void {
  const grid = el<HTMLElement>('gallery-grid');
  grid.replaceChildren();
  const currentId = result?.personality.id;
  for (const p of PERSONALITIES) {
    const item = document.createElement('div');
    item.className = 'gallery-item';
    if (p.id === currentId) item.classList.add('is-current');

    const top = document.createElement('div');
    top.className = 'gallery-item-top';
    const icon = document.createElement('div');
    icon.innerHTML = emblemSvg(p.id, p.color, p.tint);
    const ident = document.createElement('div');
    const code = document.createElement('div');
    code.className = 'gallery-code';
    code.textContent = p.code;
    const title = document.createElement('div');
    title.className = 'gallery-title';
    title.textContent = p.title;
    const dept = document.createElement('div');
    dept.className = 'gallery-dept';
    dept.textContent = `${p.department} · ${p.rank}`;
    ident.append(code, title, dept);
    top.append(icon, ident);

    const verdict = document.createElement('p');
    verdict.className = 'gallery-verdict';
    verdict.textContent = p.verdict;

    const metaRow = document.createElement('div');
    metaRow.className = 'gallery-meta-row';
    const stampTag = document.createElement('span');
    stampTag.className = 'gallery-stamp';
    stampTag.textContent = p.stampText;
    metaRow.appendChild(stampTag);

    if (p.id === currentId) {
      const tag = document.createElement('span');
      tag.className = 'gallery-current-tag';
      tag.textContent = '当前工牌';
      metaRow.appendChild(tag);
    }

    item.append(top, verdict, metaRow);
    grid.appendChild(item);
  }
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

function showCopyToast(message: string): void {
  copyToast.textContent = message;
  copyToast.hidden = false;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    copyToast.hidden = true;
    copyCaptionLabel.textContent = '复制配文';
    copyCaptionSub.textContent = '自带梗';
  }, 2600);
}

function openModal(modal: HTMLElement): void {
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModals(): void {
  galleryModal.hidden = true;
  nameModal.hidden = true;
  document.body.style.overflow = '';
}

function setupTilt(): void {
  const stage = el<HTMLElement>('badge-stage');
  const badge = el<HTMLElement>('result-badge');
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  stage.addEventListener('pointermove', (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('.layout-switch')) {
      badge.style.transform = '';
      return;
    }
    const rect = badge.getBoundingClientRect();
    const rx = (event.clientX - rect.left) / rect.width;
    const ry = (event.clientY - rect.top) / rect.height;
    const x = rx - 0.5;
    const y = ry - 0.5;
    badge.style.setProperty('--mx', `${Math.round(rx * 100)}%`);
    badge.style.setProperty('--my', `${Math.round(ry * 100)}%`);
    badge.style.transform = `perspective(1000px) rotateY(${x * 9}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
  });
  stage.addEventListener('pointerleave', () => {
    badge.style.transform = '';
    badge.style.removeProperty('--mx');
    badge.style.removeProperty('--my');
  });
}

el<HTMLButtonElement>('btn-start').addEventListener('click', startQuiz);
nicknameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') startQuiz();
});

imShell.addEventListener('click', () => {
  if (reacting && reactionShown) {
    proceedNext();
  }
});

btnPrev.addEventListener('click', () => {
  clearQuizTimers();
  reacting = false;
  reactionShown = false;
  imShell.classList.remove('is-reacting');
  if (current > 0) {
    current -= 1;
    renderQuestion(current);
  } else {
    showView('cover');
  }
});

el<HTMLButtonElement>('btn-quit').addEventListener('click', () => {
  clearQuizTimers();
  reacting = false;
  reactionShown = false;
  showView('cover');
});

btnDownload.addEventListener('click', async () => {
  if (!result) return;
  btnDownload.disabled = true;
  btnDownload.textContent = '正在印制工牌…';
  try {
    await downloadAndOpenDualPoster({
      title: '你的工牌印好了',
      hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
      build: (platform) => createBadgeExport({
      nickname,
      date: testDate,
      result: result!,
      layout: badgeLayout,
    }, platform),
    });
  } catch (error) {
    console.error('工牌导出失败', error);
    window.alert('导出失败，换浏览器或再试一次');
  } finally {
    btnDownload.disabled = false;
    btnDownload.innerHTML = DOWNLOAD_HTML;
  }
});

btnCopyCaption.addEventListener('click', async () => {
  if (!result) return;
  const copied = await copyText(currentCaption());
  if (copied) {
    copyCaptionLabel.textContent = '已复制 ✓';
    copyCaptionSub.textContent = '去发图';
    showCopyToast('配文到手，配图发出去吧');
  } else {
    showCopyToast('复制被拦了，手动选中上方配文吧');
  }
});

btnInviteDuo.addEventListener('click', async () => {
  if (!result) {
    showCopyToast('先测完这一轮，才有你的专属合拍链接');
    return;
  }
  const url = buildBadgeInviteUrl(
    window.location.origin,
    import.meta.env.BASE_URL ?? '/',
    result.personality.id as BadgeDuoTypeId,
  );
  const copied = await copyText(url);
  if (copied) {
    inviteDuoLabel.textContent = '合拍链接已复制 ✓';
    showCopyToast('合拍链接已复制，发给同事测完自动解锁双人合拍');
  } else {
    showCopyToast(`复制被拦了，手动复制：${url}`);
  }
  window.setTimeout(() => {
    inviteDuoLabel.textContent = '邀请同事测合拍';
  }, 2200);
});

el<HTMLButtonElement>('btn-edit-name').addEventListener('click', () => {
  nicknameEdit.value = nickname === DEFAULT_NICKNAME ? '' : nickname;
  openModal(nameModal);
  nicknameEdit.focus();
});

el<HTMLButtonElement>('btn-name-save').addEventListener('click', () => {
  nickname = nicknameEdit.value.trim() || DEFAULT_NICKNAME;
  nicknameInput.value = nickname === DEFAULT_NICKNAME ? '' : nickname;
  renderResultIdentity();
  closeModals();
});

nicknameEdit.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') el<HTMLButtonElement>('btn-name-save').click();
});

el<HTMLButtonElement>('btn-gallery').addEventListener('click', () => {
  openModal(galleryModal);
});

el<HTMLButtonElement>('btn-restart').addEventListener('click', () => {
  answers = [];
  current = 0;
  result = null;
  nickname = nicknameInput.value.trim() || DEFAULT_NICKNAME;
  nicknameEdit.value = '';
  btnDownload.innerHTML = DOWNLOAD_HTML;
  renderQuestion(0);
});

document.querySelectorAll<HTMLElement>('[data-close]').forEach((node) => {
  node.addEventListener('click', closeModals);
});

document.addEventListener('keydown', (event) => {
  if (isPosterPreviewOpen()) return;
  if (!galleryModal.hidden || !nameModal.hidden) {
    if (event.key === 'Escape') closeModals();
    return;
  }
  if (viewQuiz.hidden) return;
  if (reacting) {
    if (reactionShown && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight')) {
      event.preventDefault();
      proceedNext();
    } else if (event.key === 'ArrowLeft' || event.key === 'Backspace') {
      event.preventDefault();
      btnPrev.click();
    }
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'Backspace') {
    event.preventDefault();
    btnPrev.click();
    return;
  }
  const key = event.key.toUpperCase();
  const index = OPTION_KEYS.indexOf(key as (typeof OPTION_KEYS)[number]);
  const numeric = Number(event.key);
  const pick = index >= 0 ? index : numeric >= 1 && numeric <= 4 ? numeric - 1 : -1;
  if (pick >= 0) {
    event.preventDefault();
    choose(pick);
  }
});

layoutSwitch.querySelectorAll<HTMLButtonElement>('.layout-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const next = tab.dataset.layout;
    if (isBadgeLayout(next ?? null)) applyLayout(next as BadgeLayout);
  });
});

setupTilt();

function renderCoverInvite(): void {
  if (!inviter) {
    coverInviteEl.hidden = true;
    return;
  }
  coverInviteEl.hidden = false;
  coverInviteEl.textContent = `收到「${BADGE_DUO_TITLES[inviter]}」发来的工场合拍邀请 · 测完自动解锁双人合拍报告`;
}

renderCoverInvite();

const initialLayout = initialParams.get('layout');
if (isBadgeLayout(initialLayout)) badgeLayout = initialLayout;

if (initialParams.get('preview') === 'result') {
  nickname = PREVIEW_NICKNAME;
  answers = [];
  current = 0;
  result = buildPreviewResult();
  nicknameInput.value = '';
  renderResult();
  showView('result', true);
}
