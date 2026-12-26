let modal: HTMLElement | null = null;
let imgEl: HTMLImageElement | null = null;
let titleEl: HTMLElement | null = null;
let hintEl: HTMLElement | null = null;
let downloadEl: HTMLAnchorElement | null = null;
let closeBtn: HTMLButtonElement | null = null;
let lastFocus: HTMLElement | null = null;

export interface PosterPreviewOptions {
  dataUrl: string;
  title: string;
  hint?: string;
  filename: string;
}

function ensureModal(): HTMLElement {
  if (modal) return modal;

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
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-poster-close]')) {
      closePosterPreview();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.hidden) {
      event.preventDefault();
      closePosterPreview();
    }
  });

  document.body.appendChild(root);
  modal = root;
  imgEl = root.querySelector('img');
  titleEl = root.querySelector('#poster-modal-title');
  hintEl = root.querySelector('.poster-modal-hint');
  downloadEl = root.querySelector('.poster-modal-btn');
  closeBtn = root.querySelector('.poster-modal-close');
  return root;
}

export function openPosterPreview(options: PosterPreviewOptions): void {
  const root = ensureModal();
  if (!imgEl || !titleEl || !hintEl || !downloadEl) return;
  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  imgEl.src = options.dataUrl;
  imgEl.alt = `${options.title}结果图`;
  titleEl.textContent = options.title;
  hintEl.textContent = options.hint ?? '已自动下载 · 手机长按图片直接存';
  downloadEl.href = options.dataUrl;
  downloadEl.download = options.filename;
  root.hidden = false;
  document.body.style.overflow = 'hidden';
  closeBtn?.focus();
}

export function closePosterPreview(): void {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && document.contains(lastFocus)) {
    lastFocus.focus();
  }
  lastFocus = null;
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
  return Boolean(modal && !modal.hidden);
}
