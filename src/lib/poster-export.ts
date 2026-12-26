import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, createPosterSourceCanvas } from './canvas-kit';
import { drawQrCode } from './qr';
import { canvasToIndexedPng } from './png-quantize';

export type PosterPlatform = 'moments' | 'xhs';

export const POSTER_PLATFORMS: PosterPlatform[] = ['moments', 'xhs'];
export const POSTER_PLATFORM_LABELS: Record<PosterPlatform, string> = {
  moments: '朋友圈带码',
  xhs: '小红书纯净',
};
export const POSTER_WIDTH = 1080;
export const POSTER_MAX_HEIGHT = 1600;
export const POSTER_MAX_BYTES = 350 * 1024;
export const POSTER_SITE = 'https://wanqing.wang/office-lab';

export interface PosterVariant {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  platform: PosterPlatform;
  mime: 'image/png' | 'image/jpeg';
  scale: number;
}

export function exportBytesFromDataUrl(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const payload = dataUrl.slice(comma + 1);
  return Math.floor((payload.length * 3) / 4) - (payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0);
}

/** Canonical station URL for a quiz (optionally carrying an inviter type id). */
export function quizUrl(slug: string, from?: string | null): string {
  const clean = slug.replace(/^\/+|\/+$/g, '');
  const base = `${POSTER_SITE}/${clean}/`;
  if (!from) return base;
  return `${base}?from=${encodeURIComponent(from)}`;
}

/** Short display URL printed on the poster footer. */
export function quizShortUrl(slug: string): string {
  return `wanqing.wang/office-lab/${slug.replace(/^\/+|\/+$/g, '')}`;
}

export function platformLabel(platform: PosterPlatform): string {
  return platform === 'moments' ? '朋友圈带码' : '小红书纯净';
}

export function platformSuffix(platform: PosterPlatform): string {
  return platform === 'moments' ? '朋友圈带码' : '小红书纯净';
}

export interface PosterFooterTheme {
  /** Footer strip background; defaults to warm poster paper. */
  bg?: string;
  ink?: string;
  muted?: string;
  accent?: string;
  border?: string;
  /** Logical-height of the footer strip (default 116). */
  height?: number;
}

export interface PosterFooterOptions {
  slug: string;
  title: string;
  platform: PosterPlatform;
  from?: string | null;
  theme?: PosterFooterTheme;
  /** Optional small badge/rarity note appended to the brand line. */
  note?: string;
}

/** Split long Chinese copy at a comma close to the middle. */
function splitLegal(): [string, string] {
  const cut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  return [LEGAL_DISCLAIMER.slice(0, cut), LEGAL_DISCLAIMER.slice(cut)];
}

/** Final-output footer geometry (1080-wide canvas, never resampled). */
export const POSTER_FOOTER_PIXEL_HEIGHT = 150;

function fitOneLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  start: number,
  min: number,
  weight = 700,
  family: string = CANVAS_SANS,
): number {
  let size = start;
  while (size > min) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

/**
 * Draw the shared branded footer strip directly on the final 1080px canvas, so the
 * QR stays pixel-crisp and large enough to scan even when the source poster was fitted.
 * `coverTop` is where the opaque cover plate starts (covers any legacy footer above).
 */
export function drawPosterFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  coverTop: number,
  options: PosterFooterOptions,
): void {
  const theme = options.theme ?? {};
  const bg = theme.bg ?? '#FBF9F3';
  const ink = theme.ink ?? '#17191F';
  const muted = theme.muted ?? '#596170';
  const accent = theme.accent ?? '#2352FF';
  const border = theme.border ?? '#D8D2C5';
  const visualTop = height - POSTER_FOOTER_PIXEL_HEIGHT;
  const top = Math.max(0, Math.min(coverTop, visualTop));
  const left = 48;
  const right = width - 48;
  const isMoments = options.platform === 'moments';

  ctx.save();
  // Opaque footer plate so old footer copy never bleeds through.
  ctx.fillStyle = bg;
  ctx.fillRect(0, top, width, height - top);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, top + 0.7);
  ctx.lineTo(width, top + 0.7);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(0, top, width, 4);

  const base = visualTop;
  const qrSize = 124;
  const qrX = right - qrSize;
  const qrY = base + 6;
  const leftWidth = isMoments ? qrX - left - 26 : width - left - 336;

  // Brand + short link
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  const brandText = options.note
    ? `工位研究所 · ${options.title} · ${options.note}`
    : `工位研究所 · ${options.title}`;
  const brandSize = fitOneLine(ctx, brandText, leftWidth, 19, 13, 700, CANVAS_SERIF);
  ctx.font = `700 ${brandSize}px ${CANVAS_SERIF}`;
  ctx.fillText(brandText, left, base + 34, leftWidth);

  const shortUrl = quizShortUrl(options.slug);
  const urlSize = fitOneLine(ctx, shortUrl, leftWidth, 21, 15);
  ctx.fillStyle = accent;
  ctx.font = `700 ${urlSize}px ${CANVAS_SANS}`;
  ctx.fillText(shortUrl, left, base + 62, leftWidth);

  const [legal1, legal2] = splitLegal();
  ctx.fillStyle = muted;
  ctx.font = `600 15px ${CANVAS_SANS}`;
  ctx.fillText(legal1, left, base + 94, leftWidth);
  ctx.fillText(legal2, left, base + 118, leftWidth);

  if (isMoments) {
    // Genuine scannable QR (quiet zone included) on a crisp white tile; drawn 1:1 at 124px (3px integer modules).
    drawQrCode(ctx, quizUrl(options.slug, options.from), qrX, qrY, qrSize, {
      light: '#FFFFFF',
      dark: ink,
      quiet: 2,
      overlap: 0,
    });
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.font = `700 13px ${CANVAS_SANS}`;
    ctx.fillText('扫码开测 · 真二维码', right, base + 144);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = `800 19px ${CANVAS_SANS}`;
    ctx.fillText('小红书纯净版', right, base + 42);
    const cleanUrl = `wanqing.wang/office-lab/${options.slug}`;
    const rightUrlSize = fitOneLine(ctx, cleanUrl, 330, 23, 13);
    ctx.fillStyle = ink;
    ctx.font = `700 ${rightUrlSize}px ${CANVAS_SANS}`;
    ctx.fillText(cleanUrl, right, base + 74);
    ctx.fillStyle = muted;
    ctx.font = `600 15px ${CANVAS_SANS}`;
    ctx.fillText('工位研究所 · 测试直达链接', right, base + 101);
    ctx.fillStyle = accent;
    ctx.fillRect(right - 156, base + 113, 156, 3);
  }

  ctx.restore();
}

export interface BudgetPosterOptions {
  slug: string;
  title: string;
  platform: PosterPlatform;
  from?: string | null;
  filenameBase: string;
  logicalWidth?: number;
  logicalHeight: number;
  bg: string;
  /** Background used when aspect-fitting leaves side margins. Defaults to bg. */
  marginBg?: string;
  paint: (ctx: CanvasRenderingContext2D) => void;
  footer?: PosterFooterTheme | false;
  /** Optional rarity/口径 note appended to the footer brand line. */
  footerNote?: string;
}

/**
 * Full poster pipeline for the first 17 tests:
 * 900-wide logical source -> shared footer (real QR / clean version) -> 1080-wide PNG <= 350KB.
 * Height is capped at 1600; wider-than-2:3 sources are aspect-fitted and centered on the bg mat.
 */
export async function renderBudgetPoster(options: BudgetPosterOptions): Promise<PosterVariant> {
  if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready;
  const logicalWidth = options.logicalWidth ?? 900;
  const h = options.logicalHeight;
  const source = createPosterSourceCanvas(logicalWidth, h, (ctx) => {
    ctx.fillStyle = options.bg;
    ctx.fillRect(0, 0, logicalWidth, h);
    options.paint(ctx);
  });

  const scale = Math.min(POSTER_WIDTH / logicalWidth, POSTER_MAX_HEIGHT / h);
  const outW = POSTER_WIDTH;
  const contentW = Math.round(logicalWidth * scale);
  const contentH = Math.round(h * scale);
  const outH = Math.min(POSTER_MAX_HEIGHT, contentH);
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = outW;
  finalCanvas.height = outH;
  const ctx = finalCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  ctx.fillStyle = options.marginBg ?? options.bg;
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const offsetX = Math.round((outW - contentW) / 2);
  ctx.drawImage(source, offsetX, 0, contentW, contentH);

  if (options.footer !== false) {
    const coverHeightLogical = Math.max(116, options.footer?.height ?? 116);
    const coverTop = Math.round((h - coverHeightLogical) * scale);
    drawPosterFooter(ctx, outW, outH, coverTop, {
      slug: options.slug,
      title: options.title,
      platform: options.platform,
      from: options.from,
      theme: options.footer ?? undefined,
      note: options.footerNote,
    });
  }

  let dataUrl = '';
  let bytes = 0;
  try {
    const indexed = await canvasToIndexedPng(finalCanvas, 256);
    if (indexed && indexed.bytes < POSTER_MAX_BYTES) {
      dataUrl = indexed.dataUrl;
      bytes = indexed.bytes;
    }
  } catch (error) {
    console.warn('索引色 PNG 压缩失败，回退标准 PNG', error);
  }
  if (!dataUrl) {
    dataUrl = finalCanvas.toDataURL('image/png');
    bytes = exportBytesFromDataUrl(dataUrl);
  }
  const suffix = platformSuffix(options.platform);
  const filename = `${options.filenameBase}-${suffix}.png`;
  return {
    dataUrl,
    filename,
    width: outW,
    height: outH,
    bytes,
    platform: options.platform,
    mime: 'image/png',
    scale: Math.round(scale * 1000) / 1000,
  };
}
