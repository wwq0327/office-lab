import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { CANVAS_SANS, CANVAS_SERIF, createCanvas, fitFontSize, wrapLines } from './canvas-kit';
import {
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  buildChillCaption as buildChillCaptionFromScore,
  dimsPercent,
  levelForIndex,
  type ChillDimKey,
  type ChillScore,
} from './chill-index-core';
import { CHILL_PALETTE, SEAL_GEOMETRY } from './chill-index-art';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  paperTint: PAPER_TINT,
  canvasBg: CANVAS_BG,
  sunset: SUNSET,
  sunsetInk: SUNSET_INK,
  rule: RULE,
} = CHILL_PALETTE;

const W = 900;
const CARD_INSET = 24;
const M = 64;
const R = W - M;
const CW = R - M;
const HEADER_H = 122;
const INNER_FRAME_INSET = 8;

function font(weight: number, size: number): string {
  return `${weight} ${size}px ${CANVAS_SANS}`;
}

function serif(weight: number, size: number): string {
  return `${weight} ${size}px ${CANVAS_SERIF}`;
}

function trackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'left',
): number {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + tracking);
  const total = widths.reduce((sum, value) => sum + value, 0) - tracking;
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, index) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[index];
  });
  ctx.textAlign = prevAlign;
  return total;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, height / 2, width / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** 与 DOM 内联 SVG 同构的原创极简清风 / 云朵印章：双环 + 三团云朵 + 两道微风 */
function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const g = SEAL_GEOMETRY;
  const s = size / g.size;
  ctx.save();
  ctx.translate(cx - g.cx * s, cy - g.cy * s);
  ctx.scale(s, s);
  ctx.strokeStyle = ACCENT;
  ctx.fillStyle = ACCENT;
  ctx.lineWidth = g.outerW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.outerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = g.innerW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.innerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const puff of g.puffs) {
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }
  roundedRect(ctx, g.base.x, g.base.y, g.base.w, g.base.h, g.base.r);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const wind of g.winds) {
    ctx.beginPath();
    ctx.moveTo(wind.x1, wind.y1);
    ctx.quadraticCurveTo(wind.cxp, wind.cyp, wind.x2, wind.y2);
    ctx.stroke();
  }
  ctx.restore();
}

function hairline(ctx: CanvasRenderingContext2D, y: number, color: string = RULE): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
}

function sectionLabel(ctx: CanvasRenderingContext2D, label: string, en: string, baseline: number): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.6);
}

function splitLegal(): [string, string] {
  const cut = DISCLAIMER.lastIndexOf('，') + 1;
  return [DISCLAIMER.slice(0, cut), DISCLAIMER.slice(cut)];
}

export interface ChillIndexExportPayload {
  score: ChillScore;
  date: string;
}

export function formatChillDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(score: ChillScore, date: string): ChillIndexExportPayload {
  return { score, date };
}

interface ChillLayout {
  height: number;
  headerBottom: number;
  registryBase: number;
  registryRuleY: number;
  heroLabelBase: number;
  indexBase: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  rule1Y: number;
  verdictLabelBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rule2Y: number;
  dimsLabelBase: number;
  dimsNameBase: number;
  dimsValueBase: number;
  dimsBarY: number;
  rule3Y: number;
  tonightLabelBase: number;
  tonightLines: string[];
  tonightFirstBase: number;
  rule4Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaFootBase: number;
}

function computeLayout(ctx: CanvasRenderingContext2D, payload: ChillIndexExportPayload): ChillLayout {
  const { result } = payload.score;
  const headerBottom = CARD_INSET + HEADER_H;
  const registryBase = headerBottom + 32;
  const registryRuleY = registryBase + 18;

  const heroLabelBase = registryRuleY + 40;
  const indexBase = heroLabelBase + 118;
  const titleSize = fitFontSize(ctx, result.title, CW, 56, 38, (size) => serif(900, size));
  const titleBase = indexBase + 68;
  const metaBase = titleBase + 34;
  const rule1Y = metaBase + 26;

  const verdictLabelBase = rule1Y + 36;
  ctx.font = serif(800, 28);
  const verdictLines = wrapLines(ctx, result.verdict, CW, 2);
  const verdictFirstBase = verdictLabelBase + 48;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 44;
  const rule2Y = verdictLastBase + 30;

  const dimsLabelBase = rule2Y + 36;
  const dimsNameBase = dimsLabelBase + 36;
  const dimsValueBase = dimsNameBase + 48;
  const dimsBarY = dimsValueBase + 14;
  const rule3Y = dimsBarY + 34;

  const tonightLabelBase = rule3Y + 36;
  ctx.font = font(600, 23);
  const tonightLines = wrapLines(ctx, result.tonight, CW, 3);
  const tonightFirstBase = tonightLabelBase + 44;
  const tonightLastBase = tonightFirstBase + (tonightLines.length - 1) * 36;
  const rule4Y = tonightLastBase + 30;

  const legalLines = splitLegal();
  const legalFirstBase = rule4Y + 34;
  const legalSecondBase = legalFirstBase + 24;
  const metaFootBase = legalSecondBase + 30;
  const height = Math.ceil((metaFootBase + 42 + CARD_INSET) / 2) * 2;

  return {
    height,
    headerBottom,
    registryBase,
    registryRuleY,
    heroLabelBase,
    indexBase,
    titleBase,
    titleSize,
    metaBase,
    rule1Y,
    verdictLabelBase,
    verdictLines,
    verdictFirstBase,
    rule2Y,
    dimsLabelBase,
    dimsNameBase,
    dimsValueBase,
    dimsBarY,
    rule3Y,
    tonightLabelBase,
    tonightLines,
    tonightFirstBase,
    rule4Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaFootBase,
  };
}

function paintChillPass(ctx: CanvasRenderingContext2D, layout: ChillLayout, payload: ChillIndexExportPayload): void {
  const { score, date } = payload;
  const { result, index, dims, serial } = score;
  const pct = dimsPercent(dims);
  const cardX = CARD_INSET;
  const cardY = CARD_INSET;
  const cardW = W - CARD_INSET * 2;
  const cardH = layout.height - CARD_INSET * 2;

  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // 云雾纸白通行证
  ctx.save();
  ctx.shadowColor = 'rgba(31, 43, 39, 0.2)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 18);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  // 极细双线边框
  roundedRect(ctx, cardX, cardY, cardW, cardH, 18);
  ctx.strokeStyle = 'rgba(77, 124, 111, 0.62)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  roundedRect(
    ctx,
    cardX + INNER_FRAME_INSET,
    cardY + INNER_FRAME_INSET,
    cardW - INNER_FRAME_INSET * 2,
    cardH - INNER_FRAME_INSET * 2,
    12,
  );
  ctx.strokeStyle = 'rgba(77, 124, 111, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 顶部极简通行证抬头 + 清风 / 云朵印章
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(900, 30);
  const passWidth = trackedText(ctx, 'CHILL PASS', M, cardY + 64, 3.2);
  ctx.fillStyle = SUNSET;
  ctx.fillRect(M + passWidth + 14, cardY + 44, 22, 3);
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 17);
  trackedText(ctx, '人生松弛感通行证', M, cardY + 96, 1.6);

  const sealSize = 72;
  drawSeal(ctx, R - sealSize / 2 - 6, cardY + HEADER_H / 2 + 2, sealSize);

  hairline(ctx, layout.headerBottom, 'rgba(77, 124, 111, 0.3)');

  // 登记行：编号 + 签发日期
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14.5);
  ctx.fillText('编号 NO.', M, layout.registryBase);
  const noLabelWidth = ctx.measureText('编号 NO.').width;
  ctx.fillStyle = INK;
  ctx.font = font(800, 14.5);
  trackedText(ctx, serial, M + noLabelWidth + 8, layout.registryBase, 1.4);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14.5);
  ctx.fillText(`签发日期 ${date}`, R, layout.registryBase);

  hairline(ctx, layout.registryRuleY);

  // 视觉主角：超大松弛感指数 + 超大松弛感人设称号
  sectionLabel(ctx, '20+ 人生松弛感指数', 'RELAXATION INDEX', layout.heroLabelBase);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(900, 132);
  const indexText = String(index);
  ctx.fillText(indexText, M - 4, layout.indexBase);
  const indexWidth = ctx.measureText(indexText).width;

  ctx.fillStyle = MUTED;
  ctx.font = font(700, 26);
  ctx.fillText('/ 100', M + indexWidth + 4, layout.indexBase);

  ctx.textAlign = 'right';
  ctx.fillStyle = SUNSET_INK;
  ctx.font = font(800, 21);
  ctx.fillText(levelForIndex(index), R, layout.indexBase - 10);

  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = serif(900, layout.titleSize);
  ctx.fillText(result.title, M, layout.titleBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14.5);
  trackedText(ctx, `${result.model} · ${result.en}`, M + 1, layout.metaBase, 1.8);

  hairline(ctx, layout.rule1Y);

  // 一句松弛感判词
  sectionLabel(ctx, '一句松弛感判词', 'THE VERDICT', layout.verdictLabelBase);
  ctx.fillStyle = INK;
  ctx.font = serif(800, 28);
  layout.verdictLines.forEach((line, i) => ctx.fillText(line, M, layout.verdictFirstBase + i * 44));

  hairline(ctx, layout.rule2Y);

  // 四维松弛读数
  sectionLabel(ctx, '四维松弛读数', 'RELAXATION READING', layout.dimsLabelBase);
  const colW = CW / DIM_KEYS.length;
  DIM_KEYS.forEach((key: ChillDimKey, i) => {
    const x = M + colW * i;
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.font = font(650, 15);
    ctx.fillText(DIM_LABELS[key], x, layout.dimsNameBase);
    ctx.fillStyle = ACCENT_INK;
    ctx.font = font(900, 38);
    ctx.fillText(String(pct[key]), x, layout.dimsValueBase);
    const barW = Math.round(colW - 26);
    roundedRect(ctx, x, layout.dimsBarY, barW, 4, 2);
    ctx.fillStyle = 'rgba(77, 124, 111, 0.16)';
    ctx.fill();
    roundedRect(ctx, x, layout.dimsBarY, Math.max(4, Math.round((barW * pct[key]) / 100)), 4, 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();
  });

  hairline(ctx, layout.rule3Y);

  // 今晚送你的 1 件零成本松弛小事
  sectionLabel(ctx, '今晚送你的 1 件零成本松弛小事', 'TONIGHT · ZERO COST', layout.tonightLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(600, 23);
  layout.tonightLines.forEach((line, i) => ctx.fillText(line, M, layout.tonightFirstBase + i * 36));

  hairline(ctx, layout.rule4Y);

  // 免责声明 + 落款
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.font = font(600, 13.5);
  ctx.fillText('工位研究所 · 20+ 人生松弛感指数 · 第 16 号', M, layout.metaFootBase);
  void PAPER_TINT;
}

export interface ChillIndexExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createChillIndexExport(
  payload: ChillIndexExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  if (document.fonts?.ready) await document.fonts.ready;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'chill-index',
    title: '20+ 人生松弛感指数',
    platform,
    filenameBase: `工位研究所-人生松弛感通行证-${payload.score.result.model}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F2F7F4',
    marginBg: '#F2F7F4',
    paint: (ctx) => paintChillPass(ctx, layout, payload),
    footer: {
      height: 138,
      bg: '#F5F9F6',
      ink: '#173029',
      muted: '#536A63',
      accent: '#4D7C6F',
      border: '#CDDDD7',
    },
  });
}

export function buildChillCaption(payload: ChillIndexExportPayload): string {
  return buildChillCaptionFromScore(payload.score);
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const CHILL_EXPORT_FIELDS = {
  width: W,
  headerHeight: HEADER_H,
  ink: INK,
  accent: ACCENT,
  accentInk: ACCENT_INK,
  paper: PAPER,
  sunset: SUNSET,
  sunsetInk: SUNSET_INK,
} as const;