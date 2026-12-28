import { LEGAL_DISCLAIMER, type ResultCardStyle } from '../../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, fitFontSize, wrapLines } from '../canvas-kit';
import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from '../poster-export';
import type { ExportPayload } from './types';

const INK = '#12161F';
const INK_SOFT = '#3B4558';
const MUTED = '#5A6475';
const LINE = '#DDE2EA';
const PAPER = '#FDFDFE';

type Paint = (ctx: CanvasRenderingContext2D, p: ExportPayload) => void;

function font(weight: number, size: number, family: string): string {
  return `${weight} ${size}px ${family}`;
}

function rule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string = LINE,
  width = 1.5,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function paragraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baseline: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, baseline + index * lineHeight));
  return baseline + lines.length * lineHeight;
}

function paragraphCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baseline: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, centerX, baseline + index * lineHeight));
  return baseline + lines.length * lineHeight;
}

function drawGradeSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  grade: string,
  accentInk: string,
  accentSoft: string,
): void {
  const letters = grade.replace(/\s*级$/, '');
  const size = 112;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.07);
  ctx.fillStyle = accentSoft;
  ctx.strokeStyle = accentInk;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accentInk;
  ctx.textAlign = 'center';
  ctx.font = font(800, letters.length >= 3 ? 38 : 46, CANVAS_SERIF);
  ctx.fillText(letters, 0, 10);
  ctx.font = font(700, 19, CANVAS_SANS);
  ctx.fillText('免疫', 0, 40);
  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  color: string,
  bg: string,
  fontSize = 32,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.11);
  ctx.font = font(700, fontSize, CANVAS_SERIF);
  const textWidth = ctx.measureText(text).width;
  const w = Math.max(156, textWidth + 52);
  const h = fontSize + 38;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, 0, fontSize * 0.36);
  ctx.restore();
}

/* ==========================================================================
   editorial / 职场反画饼免疫证书
   ========================================================================== */
const paintCertificate: Paint = (ctx, p) => {
  const { meta, result, date } = p;
  const W = 900;
  const H = 1580;
  const X = 96;
  const R = W - X;
  const width = R - X;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = meta.accent;
  ctx.fillRect(0, 0, W, 18);

  // Double frame
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Header
  ctx.textAlign = 'left';
  ctx.fillStyle = meta.accentInk;
  ctx.font = font(700, 25, CANVAS_SANS);
  ctx.fillText(meta.certificateOrg, X, 122);
  ctx.fillStyle = '#7A8496';
  ctx.font = font(600, 19, CANVAS_SANS);
  ctx.fillText(meta.certificateEn, X, 154);
  ctx.textAlign = 'right';
  ctx.fillStyle = meta.accentInk;
  ctx.font = font(700, 25, CANVAS_SANS);
  ctx.fillText(`NO. ${result.code}`, R, 122);
  ctx.textAlign = 'left';

  // Document title
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(800, 56, CANVAS_SERIF);
  ctx.fillText(meta.certificateTitle, W / 2, 252);
  ctx.textAlign = 'left';
  rule(ctx, X, 286, R, INK, 2);
  rule(ctx, X, 293, R, meta.accent, 1.2);

  // Lead
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 25, CANVAS_SANS);
  paragraphCentered(ctx, meta.certificateLead, W / 2, 338, width, 36, 2);
  ctx.textAlign = 'left';

  // Grade seal (right) + result block (left)
  const sealCx = R - 56;
  const sealCy = 452;
  const mainWidth = width - 136;
  drawGradeSeal(ctx, sealCx, sealCy, result.grade, meta.accentInk, meta.accentSoft);

  ctx.fillStyle = meta.accentInk;
  ctx.font = font(700, 25, CANVAS_SANS);
  ctx.fillText(`免疫等级 · ${result.grade}`, X, 404);

  const titleSize = fitFontSize(ctx, result.title, mainWidth, 86, 62, (size) =>
    font(800, size, CANVAS_SERIF),
  );
  ctx.font = font(800, titleSize, CANVAS_SERIF);
  const titleLines = wrapLines(ctx, result.title, mainWidth, 2);
  const titleLineHeight = Math.round(titleSize * 1.08);
  let y = 480;
  ctx.fillStyle = INK;
  ctx.font = font(800, titleSize, CANVAS_SERIF);
  titleLines.forEach((line, index) => {
    ctx.fillText(line, X, y + index * titleLineHeight);
  });
  y += (titleLines.length - 1) * titleLineHeight + 62;

  ctx.fillStyle = meta.accentInk;
  ctx.font = font(600, 35, CANVAS_SERIF);
  const subLines = wrapLines(ctx, result.subtitle, mainWidth, 2);
  subLines.forEach((line, index) => {
    ctx.fillText(line, X, y + index * 48);
  });
  y += (subLines.length - 1) * 48 + 48 + 16;

  // Description
  ctx.fillStyle = INK_SOFT;
  ctx.font = font(500, 28, CANVAS_SANS);
  y = Math.max(y, 604);
  y = paragraph(ctx, result.description, X, y, width, 44, 3) + 18;

  // Stats
  const rowH = 76;
  rule(ctx, X, y, R, LINE, 1.5);
  for (const stat of result.stats) {
    const labelBase = y + 34;
    ctx.fillStyle = INK_SOFT;
    ctx.font = font(700, 26, CANVAS_SANS);
    ctx.fillText(stat.label, X, labelBase);
    if (stat.note) {
      ctx.fillStyle = MUTED;
      ctx.font = font(500, 20, CANVAS_SANS);
      ctx.fillText(stat.note, X, labelBase + 27);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = meta.accentInk;
    ctx.font = font(800, 38, CANVAS_SANS);
    ctx.fillText(stat.value, R, y + 48);
    ctx.textAlign = 'left';
    y += rowH;
    rule(ctx, X, y, R, LINE, 1.5);
  }
  y += 38;

  // Tip
  ctx.fillStyle = meta.accentInk;
  ctx.font = font(700, 24, CANVAS_SANS);
  ctx.fillText(result.tipLabel, X, y);
  y += 24;
  rule(ctx, X, y, R, meta.accent, 3);
  y += 52;
  ctx.fillStyle = INK;
  ctx.font = font(600, 34, CANVAS_SERIF);
  y = paragraph(ctx, result.tipLines[0] ?? '', X, y, width, 48, 3) + 12;
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 21, CANVAS_SANS);
  ctx.fillText('不卑不亢，不伤和气，可直接复制发送。', X, y);

  // Rarity badge (deterministic path share, same copy as DOM card)
  if (p.rarity) {
    const pillTop = Math.min(y + 24, 1330 - 56);
    const pillText = `反画饼稀有度 · ${p.rarity.tier} ${p.rarity.percentText}`;
    ctx.font = font(700, 23, CANVAS_SANS);
    const pillWidth = Math.min(width, ctx.measureText(pillText).width + 44);
    ctx.fillStyle = meta.accentSoft;
    ctx.beginPath();
    ctx.roundRect(X, pillTop, pillWidth, 40, 20);
    ctx.fill();
    ctx.strokeStyle = meta.accentInk;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = meta.accentInk;
    ctx.textAlign = 'left';
    ctx.fillText(pillText, X + 22, pillTop + 28);
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 19, CANVAS_SANS);
    ctx.textAlign = 'right';
    ctx.fillText(p.rarity.method, R, pillTop + 28);
    ctx.textAlign = 'left';
  }

  // Footer
  const footLine = 1330;
  rule(ctx, X, footLine, R, LINE, 1.5);
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 23, CANVAS_SANS);
  ctx.fillText(`签发日期：${date}`, X, footLine + 48);
  ctx.fillText('签发单位：工位研究所 · 仅供娱乐', X, footLine + 84);
  drawStamp(ctx, 752, footLine + 58, result.stamp, meta.accentInk, PAPER, 32);

  // Legal disclaimer (mandatory on every exported poster)
  const legalCut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  const legalLines = [LEGAL_DISCLAIMER.slice(0, legalCut), LEGAL_DISCLAIMER.slice(legalCut)];
  rule(ctx, X, 1452, R, LINE, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 21, CANVAS_SANS);
  legalLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, 1484 + index * 30);
  });
  ctx.textAlign = 'left';
};

const PAINTERS: Record<ResultCardStyle, { width: number; height: number; paint: Paint }> = {
  editorial: { width: 900, height: 1580, paint: paintCertificate },
};

export type QuizExport = PosterVariant;

export async function createQuizExport(
  payload: ExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<QuizExport> {
  const spec = PAINTERS[payload.meta.cardStyle] ?? PAINTERS.editorial;
  const safe = (text: string) => text.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 24);
  const filenameBase = `工位研究所-${safe(payload.meta.title)}-${safe(payload.result.title)}-免疫证书`;
  return renderBudgetPoster({
    slug: payload.meta.slug,
    title: payload.meta.title,
    platform,
    from: payload.from ?? payload.result.id,
    footerNote: payload.rarity?.footerNote,
    filenameBase,
    logicalWidth: spec.width,
    logicalHeight: spec.height,
    bg: '#F7F9FC',
    marginBg: '#F7F9FC',
    paint: (ctx) => spec.paint(ctx, payload),
    footer: {
      bg: '#FBFBF8',
      ink: '#12161F',
      muted: '#5A6475',
      accent: payload.meta.accent,
      border: '#D8DEE8',
    },
  });
}
