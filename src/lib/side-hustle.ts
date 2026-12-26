import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { CANVAS_SANS, createCanvas, fitFontSize, wrapLines } from './canvas-kit';
import {
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  SIDE_HUSTLE_CAPTION_HASHTAGS,
  SIDE_HUSTLE_SHARE_URL,
  dimsPercent,
  type HustleDimKey,
  type HustleScore,
} from './side-hustle-core';
import {
  SEAL_GEOMETRY,
  SIDE_HUSTLE_PALETTE,
  sealDots,
  starPolygon,
} from './side-hustle-art';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  goldBright: GOLD_BRIGHT,
  license: LICENSE,
  licenseInk: LICENSE_INK,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  paperTint: PAPER_TINT,
  canvasBg: CANVAS_BG,
  rule: RULE,
} = SIDE_HUSTLE_PALETTE;

const W = 900;
const CARD_INSET = 24;
const M = 60;
const R = W - M;
const CW = R - M;
const HEADER_H = 124;
const INNER_FRAME_INSET = 8;

function font(weight: number, size: number): string {
  return `${weight} ${size}px ${CANVAS_SANS}`;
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

/** 与 DOM 内联 SVG 同构的原创极简印章：双环 + 齿点 + 五角星 */
function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const g = SEAL_GEOMETRY;
  const s = size / g.size;
  ctx.save();
  ctx.translate(cx - (g.cx * s), cy - (g.cy * s));
  ctx.scale(s, s);
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.lineWidth = g.outerW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.outerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = g.innerW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.innerR, 0, Math.PI * 2);
  ctx.stroke();
  for (const dot of sealDots()) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const pts = starPolygon(g.cx, g.cy, g.starR, g.starInnerR, g.starPoints);
  ctx.beginPath();
  pts.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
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

function sectionLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  en: string,
  baseline: number,
  color: string = LICENSE,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.6);
}

function splitLegal(): [string, string] {
  const cut = DISCLAIMER.lastIndexOf('，') + 1;
  return [DISCLAIMER.slice(0, cut), DISCLAIMER.slice(cut)];
}

export interface SideHustleExportPayload {
  score: HustleScore;
  date: string;
}

export function formatSideHustleDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(score: HustleScore, date: string): SideHustleExportPayload {
  return { score, date };
}

interface PermitLayout {
  height: number;
  headerBottom: number;
  registryRuleY: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  scopeBase: number;
  rule1Y: number;
  truthLabelBase: number;
  truthLines: string[];
  truthFirstBase: number;
  rule2Y: number;
  cutLabelBase: number;
  cutLines: string[];
  cutFirstBase: number;
  rule3Y: number;
  trapLabelBase: number;
  trapLines: string[];
  trapFirstBase: number;
  rule4Y: number;
  dimsHeaderBase: number;
  dimsLabelBase: number;
  dimsValueBase: number;
  rule5Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaFootBase: number;
}

function computeLayout(ctx: CanvasRenderingContext2D, payload: SideHustleExportPayload): PermitLayout {
  const { result, ready } = payload.score;
  const headerBottom = CARD_INSET + HEADER_H;
  const registryBase = headerBottom + 40;
  const registryRuleY = registryBase + 20;

  const titleSize = fitFontSize(ctx, result.title, CW, 68, 40, (size) => font(900, size));
  const titleBase = registryRuleY + 84;
  const metaBase = titleBase + 36;
  const scopeBase = metaBase + 30;
  const rule1Y = scopeBase + 30;

  const truthLabelBase = rule1Y + 36;
  ctx.font = font(800, 29);
  const truthLines = wrapLines(ctx, result.truth, CW, 2);
  const truthFirstBase = truthLabelBase + 46;
  const truthLastBase = truthFirstBase + (truthLines.length - 1) * 42;
  const rule2Y = truthLastBase + 30;

  const cutLabelBase = rule2Y + 36;
  ctx.font = font(600, 22);
  const cutLines = wrapLines(ctx, result.cut, CW, 3);
  const cutFirstBase = cutLabelBase + 42;
  const cutLastBase = cutFirstBase + (cutLines.length - 1) * 34;
  const rule3Y = cutLastBase + 30;

  const trapLabelBase = rule3Y + 36;
  ctx.font = font(600, 22);
  const trapLines = wrapLines(ctx, result.trap, CW, 3);
  const trapFirstBase = trapLabelBase + 42;
  const trapLastBase = trapFirstBase + (trapLines.length - 1) * 34;
  const rule4Y = trapLastBase + 30;

  const dimsHeaderBase = rule4Y + 36;
  const dimsLabelBase = dimsHeaderBase + 42;
  const dimsValueBase = dimsLabelBase + 42;
  const rule5Y = dimsValueBase + 46;

  const legalLines = splitLegal();
  const legalFirstBase = rule5Y + 36;
  const legalSecondBase = legalFirstBase + 24;
  const metaFootBase = legalSecondBase + 32;
  const height = Math.ceil((metaFootBase + 44 + CARD_INSET) / 2) * 2;

  void ready;
  return {
    height,
    headerBottom,
    registryRuleY,
    titleBase,
    titleSize,
    metaBase,
    scopeBase,
    rule1Y,
    truthLabelBase,
    truthLines,
    truthFirstBase,
    rule2Y,
    cutLabelBase,
    cutLines,
    cutFirstBase,
    rule3Y,
    trapLabelBase,
    trapLines,
    trapFirstBase,
    rule4Y,
    dimsHeaderBase,
    dimsLabelBase,
    dimsValueBase,
    rule5Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaFootBase,
  };
}

function paintPermit(ctx: CanvasRenderingContext2D, layout: PermitLayout, payload: SideHustleExportPayload): void {
  const { score, date } = payload;
  const { result, ready, dims, serial } = score;
  const pct = dimsPercent(dims);
  const cardX = CARD_INSET;
  const cardY = CARD_INSET;
  const cardW = W - CARD_INSET * 2;
  const cardH = layout.height - CARD_INSET * 2;

  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // 纸张
  ctx.save();
  ctx.shadowColor = 'rgba(56, 42, 16, 0.22)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 8);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  // 双线执照花边：外粗内细
  roundedRect(ctx, cardX, cardY, cardW, cardH, 8);
  ctx.strokeStyle = LICENSE;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  roundedRect(
    ctx,
    cardX + INNER_FRAME_INSET,
    cardY + INNER_FRAME_INSET,
    cardW - INNER_FRAME_INSET * 2,
    cardH - INNER_FRAME_INSET * 2,
    4,
  );
  ctx.strokeStyle = 'rgba(20, 83, 45, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 顶部深绿执照抬头
  ctx.save();
  roundedRect(ctx, cardX, cardY, cardW, HEADER_H, 8);
  ctx.clip();
  ctx.fillStyle = LICENSE;
  ctx.fillRect(cardX, cardY, cardW, HEADER_H);
  ctx.fillStyle = LICENSE_INK;
  ctx.fillRect(cardX, cardY + HEADER_H - 8, cardW, 8);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFF7D6';
  ctx.font = font(900, 31);
  ctx.fillText('副业试水许可', M, cardY + 62);
  ctx.fillStyle = '#FDE68A';
  ctx.font = font(700, 14);
  trackedText(ctx, 'SIDE-HUSTLE PERMIT · 第 15 号', M + 1, cardY + 94, 1.8);

  const sealSize = 72;
  drawSeal(ctx, R - sealSize / 2 - 12, cardY + HEADER_H / 2, sealSize);

  // 登记行：编号 + 签发日期
  const registryBase = layout.headerBottom + 40;
  ctx.textAlign = 'left';
  ctx.fillStyle = LICENSE;
  ctx.font = font(800, 15);
  ctx.fillText('编号 NO.', M, registryBase);
  const noLabelWidth = ctx.measureText('编号 NO.').width;
  ctx.fillStyle = INK;
  ctx.font = font(800, 15);
  trackedText(ctx, serial, M + noLabelWidth + 8, registryBase, 1.2);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14.5);
  ctx.fillText(`签发日期 ${date}`, R, registryBase);

  hairline(ctx, layout.registryRuleY);

  // 视觉主角：超大副业体质称号
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(900, layout.titleSize);
  ctx.fillText(result.title, M, layout.titleBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(650, 16);
  ctx.fillText(`${result.model} · ${result.en}`, M, layout.metaBase);
  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16);
  ctx.fillText(`启动可行度 ${ready} / 100`, R, layout.metaBase);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14.5);
  ctx.fillText(`${result.license} ｜ ${result.scope}`, M, layout.scopeBase);

  hairline(ctx, layout.rule1Y);
  sectionLabel(ctx, '一句大实话', 'THE TRUTH', layout.truthLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(800, 29);
  layout.truthLines.forEach((line, index) => ctx.fillText(line, M, layout.truthFirstBase + index * 42));

  hairline(ctx, layout.rule2Y);
  sectionLabel(ctx, '最适合你的 0 成本试水切口', 'ZERO-COST START', layout.cutLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(600, 22);
  layout.cutLines.forEach((line, index) => ctx.fillText(line, M, layout.cutFirstBase + index * 34));

  hairline(ctx, layout.rule3Y);
  sectionLabel(ctx, '千万别碰的割韭菜坑', 'AVOID THE TRAP', layout.trapLabelBase, ACCENT);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(600, 22);
  layout.trapLines.forEach((line, index) => ctx.fillText(line, M, layout.trapFirstBase + index * 34));

  hairline(ctx, layout.rule4Y);
  sectionLabel(ctx, '四维胜任力读数', 'COMPETENCY READING', layout.dimsHeaderBase);
  const colW = CW / DIM_KEYS.length;
  DIM_KEYS.forEach((key: HustleDimKey, index) => {
    const x = M + colW * index;
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 14);
    ctx.fillText(DIM_LABELS[key], x, layout.dimsLabelBase);
    ctx.fillStyle = LICENSE;
    ctx.font = font(900, 28);
    ctx.fillText(String(pct[key]), x, layout.dimsValueBase);
  });

  hairline(ctx, layout.rule5Y);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.font = font(600, 14);
  ctx.fillText('工位研究所 · 副业搞钱体质测试 · 第 15 号', M, layout.metaFootBase);
}

export interface SideHustleExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createSideHustleExport(
  payload: SideHustleExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'side-hustle',
    title: '副业搞钱体质测试',
    platform,
    filenameBase: `工位研究所-副业试水许可证-${payload.score.result.model}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F5EFE0',
    marginBg: '#F5EFE0',
    paint: (ctx) => paintPermit(ctx, layout, payload),
    footer: {
      height: 140,
      bg: '#FCF8EC',
      ink: '#2B2414',
      muted: '#6B6048',
      accent: '#B45309',
      border: '#E2D6B8',
    },
  });
}

export function buildSideHustleCaption(payload: SideHustleExportPayload): string {
  const { score } = payload;
  const { result, ready, dims, serial } = score;
  const pct = dimsPercent(dims);
  return [
    `【副业搞钱体质测试】我的副业体质是「${result.title}」——${result.truth}`,
    `最适合我的 0 成本试水切口：${result.cut}`,
    `千万别碰的割韭菜坑：${result.trap}`,
    `启动可行度 ${ready} / 100 · 四维：${DIM_LABELS.skill} ${pct.skill} / ${DIM_LABELS.content} ${pct.content} / ${DIM_LABELS.leverage} ${pct.leverage} / ${DIM_LABELS.boundary} ${pct.boundary} · NO. ${serial}`,
    `工位研究所 · 第 15 号《副业搞钱体质测试》，来领你的副业试水许可证 👉 ${SIDE_HUSTLE_SHARE_URL}`,
    SIDE_HUSTLE_CAPTION_HASHTAGS,
  ].join('\n');
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const SIDE_HUSTLE_EXPORT_FIELDS = {
  width: W,
  headerHeight: HEADER_H,
  ink: INK,
  license: LICENSE,
  accent: ACCENT,
  paperTint: PAPER_TINT,
} as const;