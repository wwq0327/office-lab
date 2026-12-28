import type { PosterPlatform, PosterVariant } from './poster-export';
import { POSTER_PLATFORM_LABELS } from './poster-export';

/* ==========================================================================
   Basic single-image modal (legacy fallback)
   ========================================================================== */
let basicModal: HTMLElement | null = null;
let basicImg: HTMLImageElement | null = null;
let basicTitle: HTMLElement | null = null;
let basicHint: HTMLElement | null = null;
let basicDownload: HTMLAnchorElement | null = null;
let basicClose: HTMLButtonElement | null = null;
let basicLastFocus: HTMLElement | null = null;

export interface PosterPreviewOptions {
  dataUrl: string;
  title: string;
  hint?: string;
  filename: string;
}

function ensureBasicModal(): HTMLElement {
  if (basicModal) return basicModal;
  const root = document.createElement('div');
  root.className = 'poster-modal';
  root.hidden = true;
  root.innerHTML = `
    <div class="poster-modal-backdrop" data-poster-close></div>
    <div class="poster-modal-panel" role="dialog" aria-modal="true" aria-labelledby="poster-modal-title">
      <div class="poster-modal-head">
        <div>
          <h3 id="poster-modal-title"></h3>
          <p class="poster-modal-hint"></p>
        </div>
        <button class="poster-modal-close" type="button" data-poster-close aria-label="关闭预览">×</button>
      </div>
      <div class="poster-modal-body">
        <img alt="" decoding="async" />
      </div>
      <div class="poster-modal-foot">
        <a class="poster-modal-btn" download>再下载一次 PNG</a>
        <button class="poster-modal-btn poster-modal-btn--ghost" type="button" data-poster-close>完成</button>
      </div>
    </div>
  `;
  root.addEventListener('click', (event) => {
    if ((event.target as HTMLElement | null)?.closest('[data-poster-close]')) closeBasicModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && basicModal && !basicModal.hidden) {
      event.preventDefault();
      closeBasicModal();
    }
  });
  document.body.appendChild(root);
  basicModal = root;
  basicImg = root.querySelector('img');
  basicTitle = root.querySelector('#poster-modal-title');
  basicHint = root.querySelector('.poster-modal-hint');
  basicDownload = root.querySelector('.poster-modal-btn');
  basicClose = root.querySelector('.poster-modal-close');
  return root;
}

function closeBasicModal(): void {
  if (!basicModal || basicModal.hidden) return;
  basicModal.hidden = true;
  document.body.style.overflow = '';
  if (basicLastFocus && document.contains(basicLastFocus)) basicLastFocus.focus();
  basicLastFocus = null;
}

function openPosterPreviewBasic(options: PosterPreviewOptions): void {
  const root = ensureBasicModal();
  if (!basicImg || !basicTitle || !basicHint || !basicDownload) return;
  basicLastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  basicImg.src = options.dataUrl;
  basicImg.alt = `${options.title}结果图`;
  basicTitle.textContent = options.title;
  basicHint.textContent = options.hint ?? '已自动下载 · 手机长按图片直接存';
  basicDownload.href = options.dataUrl;
  basicDownload.download = options.filename;
  root.hidden = false;
  document.body.style.overflow = 'hidden';
  basicClose?.focus();
}

/* ==========================================================================
   Shared dual-platform modal: 朋友圈带码 (real QR) / 小红书纯净 (clean)
   ========================================================================== */
let dualModal: HTMLElement | null = null;
let dualImg: HTMLImageElement | null = null;
let dualTitle: HTMLElement | null = null;
let dualHint: HTMLElement | null = null;
let dualMeta: HTMLElement | null = null;
let dualDownload: HTMLAnchorElement | null = null;
let dualTabs: HTMLButtonElement[] = [];
let dualLastFocus: HTMLElement | null = null;
let dualBusy = false;

interface DualState {
  title: string;
  build: (platform: PosterPlatform) => Promise<PosterVariant>;
  variants: Partial<Record<PosterPlatform, PosterVariant>>;
  active: PosterPlatform;
}

let dualState: DualState | null = null;

export interface DualPosterPreviewOptions {
  title: string;
  hint?: string;
  initial: PosterVariant;
  build: (platform: PosterPlatform) => Promise<PosterVariant>;
}

function formatVariantMeta(variant: PosterVariant): string {
  const kb = Math.max(1, Math.round(variant.bytes / 1024));
  return `当前：${POSTER_PLATFORM_LABELS[variant.platform]} · 约 ${kb} KB · ${variant.width}×${variant.height} · 长按图片直接保存`;
}

function applyDualVariant(variant: PosterVariant): void {
  if (!dualModal || !dualImg || !dualMeta || !dualDownload) return;
  dualImg.src = variant.dataUrl;
  dualImg.alt = `${dualModal.querySelector('#poster-modal-title')?.textContent ?? '测试'}结果图（${POSTER_PLATFORM_LABELS[variant.platform]}）`;
  dualImg.dataset.platform = variant.platform;
  dualImg.dataset.bytes = String(variant.bytes);
  dualMeta.textContent = formatVariantMeta(variant);
  dualDownload.href = variant.dataUrl;
  dualDownload.download = variant.filename;
  dualModal.dataset.platform = variant.platform;
  dualModal.dataset.bytes = String(variant.bytes);
  dualTabs.forEach((tab) => {
    const active = tab.dataset.posterPlatform === variant.platform;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function ensureDualModal(): HTMLElement {
  if (dualModal) return dualModal;
  const root = document.createElement('div');
  root.className = 'poster-modal poster-modal--dual';
  root.hidden = true;
  root.innerHTML = `
    <div class="poster-modal-backdrop" data-poster-dual-close></div>
    <div class="poster-modal-panel" role="dialog" aria-modal="true" aria-labelledby="poster-dual-title">
      <div class="poster-modal-head">
        <div>
          <h3 id="poster-dual-title"></h3>
          <p class="poster-modal-hint"></p>
        </div>
        <button class="poster-modal-close" type="button" data-poster-dual-close aria-label="关闭预览">×</button>
      </div>
      <div class="poster-modal-tabs" role="tablist" aria-label="海报平台版本">
        <button class="poster-modal-tab is-active" type="button" role="tab" aria-selected="true" data-poster-platform="moments">${POSTER_PLATFORM_LABELS.moments}</button>
        <button class="poster-modal-tab" type="button" role="tab" aria-selected="false" data-poster-platform="xhs">${POSTER_PLATFORM_LABELS.xhs}</button>
      </div>
      <div class="poster-modal-body">
        <img alt="" decoding="async" />
      </div>
      <p class="poster-modal-meta" aria-live="polite"></p>
      <div class="poster-modal-foot">
        <a class="poster-modal-btn" download>下载当前版本</a>
        <button class="poster-modal-btn poster-modal-btn--ghost" type="button" data-poster-dual-close>完成</button>
      </div>
    </div>
  `;
  root.addEventListener('click', (event) => {
    if ((event.target as HTMLElement | null)?.closest('[data-poster-dual-close]')) closeDualModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dualModal && !dualModal.hidden) {
      event.preventDefault();
      closeDualModal();
    }
  });
  document.body.appendChild(root);
  dualModal = root;
  dualImg = root.querySelector('img');
  dualTitle = root.querySelector('#poster-dual-title');
  dualHint = root.querySelector('.poster-modal-hint');
  dualMeta = root.querySelector('.poster-modal-meta');
  dualDownload = root.querySelector('.poster-modal-btn');
  dualTabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-poster-platform]'));

  dualTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const platform = tab.dataset.posterPlatform as PosterPlatform | undefined;
      if (!platform || !dualState || dualBusy || platform === dualState.active) return;
      const state = dualState;
      dualBusy = true;
      dualTabs.forEach((node) => {
        node.disabled = true;
      });
      if (dualMeta) dualMeta.textContent = `正在生成${POSTER_PLATFORM_LABELS[platform]}版本…`;
      void (async () => {
        try {
          const variant = state.variants[platform] ?? (await state.build(platform));
          state.variants[platform] = variant;
          state.active = platform;
          applyDualVariant(variant);
        } catch (error) {
          console.error('海报版本切换失败', error);
          if (dualMeta) dualMeta.textContent = '这个版本生成失败，请再试一次';
        } finally {
          dualBusy = false;
          dualTabs.forEach((node) => {
            node.disabled = false;
          });
        }
      })();
    });
  });
  return root;
}

function closeDualModal(): void {
  if (!dualModal || dualModal.hidden) return;
  dualModal.hidden = true;
  document.body.style.overflow = '';
  if (dualLastFocus && document.contains(dualLastFocus)) dualLastFocus.focus();
  dualLastFocus = null;
}

export function openDualPosterPreview(options: DualPosterPreviewOptions): void {
  const root = ensureDualModal();
  if (!dualTitle || !dualHint) return;
  dualLastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  dualState = {
    title: options.title,
    build: options.build,
    variants: { [options.initial.platform]: options.initial },
    active: options.initial.platform,
  };
  dualTitle.textContent = options.title;
  dualHint.textContent = options.hint ?? '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存';
  applyDualVariant(options.initial);
  root.hidden = false;
  document.body.style.overflow = 'hidden';
  root.querySelector<HTMLElement>('.poster-modal-close')?.focus();
}

export interface DownloadAndOpenOptions {
  title: string;
  hint?: string;
  build: (platform: PosterPlatform) => Promise<PosterVariant>;
}

/** Generate the default moments poster, download it, then open the shared dual-platform modal. */
export async function downloadAndOpenDualPoster(options: DownloadAndOpenOptions): Promise<PosterVariant> {
  const initial = await options.build('moments');
  triggerDownload(initial.dataUrl, initial.filename);
  openDualPosterPreview({
    title: options.title,
    hint: options.hint,
    initial,
    build: options.build,
  });
  return initial;
}

/** Backwards-compatible single-image entry used by any remaining caller. */
export function openPosterPreview(options: PosterPreviewOptions): void {
  openPosterPreviewBasic(options);
}

export function triggerDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function isPosterPreviewOpen(): boolean {
  return Boolean(
    (dualModal && !dualModal.hidden) || (basicModal && !basicModal.hidden),
  );
}

/* ==========================================================================
   Result experience: shared quick action bar + folded science note
   ========================================================================== */

const SAVE_SELECTOR =
  'button#btn-download, button#qz-save, button[id$="-download"]';
const COPY_SELECTOR =
  '#btn-copy-caption, #qz-copy, #bw-copy, #ep-copy, #fit-copy, #an-copy, #ct-copy, #ht-copy, #wb-copy, #bs-copy, #sr-copy, #sb-copy, #cm-copy, #fe-copy, #sh-copy, #ci-copy, #rb-copy, #mv-copy, #cs-copy, #dl-copy, #mr-copy';
const INVITE_SELECTOR = 'button[data-quick-invite]';

function isElementVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
  if (el.closest('[hidden]')) return false;
  return true;
}

function findVisibleButton(selector: string): HTMLButtonElement | null {
  const nodes = Array.from(document.querySelectorAll<HTMLButtonElement>(selector));
  return nodes.find((node) => isElementVisible(node)) ?? null;
}

let resultDomSetup = false;

function foldScienceNotes(): void {
  const notes = Array.from(document.querySelectorAll<HTMLElement>('p[class*="result-science"]'));
  for (const note of notes) {
    if (note.closest('details.result-science-fold')) continue;
    const section = note.closest<HTMLElement>('section, #quiz-app');
    if (!section) continue;
    const layout = section.querySelector<HTMLElement>('[class*="result-layout"], .result-layout');
    const details = document.createElement('details');
    details.className = 'result-science-fold';
    const summary = document.createElement('summary');
    summary.textContent = '测评依据与说明';
    details.appendChild(summary);
    const body = document.createElement('div');
    body.className = 'result-science-fold-body';
    note.replaceWith(details);
    body.appendChild(note);
    details.appendChild(body);
    if (layout && layout.parentElement === section) {
      layout.insertAdjacentElement('afterend', details);
    } else {
      section.appendChild(details);
    }
  }
}

function syncResultQuickbar(): void {
  const saveBtn = findVisibleButton(SAVE_SELECTOR);
  const copyBtn = findVisibleButton(COPY_SELECTOR);
  const inviteBtn = findVisibleButton(INVITE_SELECTOR);
  if (!saveBtn && !copyBtn && !inviteBtn) return;

  const container = (saveBtn ?? copyBtn ?? inviteBtn)?.closest<HTMLElement>('section, #quiz-app');
  if (!container) return;

  const saveNear = Boolean(saveBtn && saveBtn.getBoundingClientRect().top <= 240);
  const copyNear = Boolean(copyBtn && copyBtn.getBoundingClientRect().top <= 240);
  const inviteNear = Boolean(inviteBtn && inviteBtn.getBoundingClientRect().top <= 240);
  const needSave = Boolean(saveBtn) && !saveNear;
  const needCopy = Boolean(copyBtn) && !copyNear;
  const needInvite = Boolean(inviteBtn) && !inviteNear;
  if (!needSave && !needCopy && !needInvite) return;

  let bar = container.querySelector<HTMLElement>(':scope > .result-quickbar');
  if (bar) {
    const hasSave = Boolean(bar.querySelector('[data-quick-action="save"]'));
    const hasCopy = Boolean(bar.querySelector('[data-quick-action="copy"]'));
    const hasInvite = Boolean(bar.querySelector('[data-quick-action="invite"]'));
    if (
      (needSave && !hasSave) ||
      (needCopy && !hasCopy) ||
      (needInvite && !hasInvite)
    ) {
      bar.remove();
    } else {
      return;
    }
  }

  bar = document.createElement('div');
  bar.className = 'result-quickbar';
  bar.dataset.resultQuickbar = 'true';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '结果快捷操作');

  if (needSave && saveBtn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'result-quickbar-btn result-quickbar-btn--primary';
    btn.dataset.quickAction = 'save';
    btn.innerHTML = '<span>保存海报</span><span class="result-quickbar-sub">双平台 · PNG</span>';
    btn.addEventListener('click', () => saveBtn.click());
    bar.appendChild(btn);
  }
  if (needCopy && copyBtn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'result-quickbar-btn result-quickbar-btn--outline';
    btn.dataset.quickAction = 'copy';
    btn.textContent = '复制配文';
    btn.addEventListener('click', () => copyBtn.click());
    bar.appendChild(btn);
  }
  if (needInvite && inviteBtn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'result-quickbar-btn result-quickbar-btn--outline';
    btn.dataset.quickAction = 'invite';
    btn.textContent = inviteBtn.dataset.quickLabel || '邀请合拍';
    btn.addEventListener('click', () => inviteBtn.click());
    bar.appendChild(btn);
  }
  if (bar.children.length === 3) bar.classList.add('result-quickbar--triple');
  if (bar.children.length === 1) bar.classList.add('result-quickbar--single');
  container.prepend(bar);
}

function scheduleResultSync(): void {
  if (typeof window === 'undefined') return;
  window.requestAnimationFrame(() => {
    foldScienceNotes();
    syncResultQuickbar();
  });
}

/** Auto-install the shared result quickbar and collapsed methodology notes on this page. */
export function installResultExperience(): void {
  if (resultDomSetup || typeof document === 'undefined') return;
  resultDomSetup = true;
  const run = (): void => {
    scheduleResultSync();
  };
  run();
  const observer = new MutationObserver(() => run());
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'class', 'style'],
  });
  window.addEventListener('resize', run);
  window.addEventListener('load', run);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installResultExperience, { once: true });
  } else {
    installResultExperience();
  }
}
