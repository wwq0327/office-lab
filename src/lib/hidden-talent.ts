import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import {
  CANVAS_SANS,
  CANVAS_SERIF,
  createCanvas,
  fitFontSize,
  wrapLines,
} from './canvas-kit';
import {
  DIMENSIONS,
  TALENT_CAPTION_HASHTAGS,
  TALENT_SHARE_URL,
  type DimScores,
  type TalentResult,
} from './hidden-talent-core';
import {
  STAR_AXES,
  STAR_CENTER,
  STAR_MAX_R,
  axisEnd,
  guideDiamond,
  starPoint,
  type StarValues,
} from './hidden-talent-art';

const NAVY_TOP = '#0B1020';
const NAVY_BOTTOM = '#182238';
const GOLD = '#E5B55C';
const GOLD_BRIGHT = '#F6D68F';
const GOLD_SOFT = '#EAD9B4';
const GOLD_DEEP = '#8A3F07';
const NIGHT_MUTED = '#A9B2C4';
const PAPER = '#FBF8F2';
const INK = '#141B2D';
const SOFT = '#3D4659';
const MUTED = '#5B6475';
const LINE = '#E4DACA';

const W = 900;
const H = 1380;
const SKY_H = 604;
const X = 60;
const R = W - 60;
const CW = R - X;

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
  return baseline + (lines.length - 1) * lineHeight;
}

/** 与 DOM 内联 SVG 同构的四维星图 */
function drawStarMap(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  scale: number,
  values: StarValues,
): void {
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale, scale);

  // faint halo
  ctx.fillStyle = 'rgba(229, 181, 92, 0.05)';
  ctx.beginPath();
  ctx.arc(STAR_CENTER, STAR_CENTER, STAR_MAX_R, 0, Math.PI * 2);
  ctx.fill();

  // guide diamonds
  for (const guideScale of [0.34, 0.66, 1]) {
    const diamond = guideDiamond(guideScale);
    ctx.strokeStyle = 'rgba(229, 181, 92, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    diamond.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.stroke();
  }

  // axes
  ctx.strokeStyle = 'rgba(229, 181, 92, 0.26)';
  ctx.lineWidth = 1;
  for (const axis of STAR_AXES) {
    const end = axisEnd(axis.key);
    ctx.beginPath();
    ctx.moveTo(STAR_CENTER, STAR_CENTER);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  // polygon
  const points = STAR_AXES.map((axis) => starPoint(axis.key, values[axis.key]));
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(229, 181, 92, 0.24)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // dots
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // center
  ctx.beginPath();
  ctx.arc(STAR_CENTER, STAR_CENTER, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(246, 214, 143, 0.6)';
  ctx.fill();

  // labels + values
  for (const axis of STAR_AXES) {
    ctx.textAlign = axis.anchor === 'middle' ? 'center' : axis.anchor;
    ctx.fillStyle = GOLD_SOFT;
    ctx.font = font(600, 15, CANVAS_SANS);
    ctx.fillText(axis.label, axis.labelX, axis.labelY);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.font = font(800, 17, CANVAS_SANS);
    ctx.fillText(String(Math.round(values[axis.key])), axis.valueX, axis.valueY);
  }

  ctx.restore();
}

function drawStarfield(ctx: CanvasRenderingContext2D): void {
  let seed = 0x51f15e;
  const next = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 86; i += 1) {
    const x = next() * W;
    const y = next() * SKY_H;
    const r = 0.35 + next() * 1.15;
    const alpha = 0.08 + next() * 0.34;
    ctx.fillStyle = next() > 0.42 ? `rgba(229, 181, 92, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // four small sparkles tucked around the star map
  const sparkles: Array<[number, number, number]> = [
    [96, 524, 6],
    [438, 138, 7],
    [470, 520, 5],
    [90, 120, 5],
  ];
  ctx.strokeStyle = 'rgba(246, 214, 143, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  for (const [sx, sy, len] of sparkles) {
    ctx.beginPath();
    ctx.moveTo(sx - len, sy);
    ctx.lineTo(sx + len, sy);
    ctx.moveTo(sx, sy - len);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  }
}

function paintTalentCard(
  ctx: CanvasRenderingContext2D,
  payload: { result: TalentResult; dims: DimScores; date: string },
): void {
  const { result, dims, date } = payload;

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // ---------- Night sky panel ----------
  const skyGradient = ctx.createLinearGradient(0, 0, 0, SKY_H);
  skyGradient.addColorStop(0, NAVY_TOP);
  skyGradient.addColorStop(1, NAVY_BOTTOM);
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, W, SKY_H);
  drawStarfield(ctx);

  // header
  ctx.fillStyle = GOLD_SOFT;
  ctx.font = font(700, 20, CANVAS_SANS);
  ctx.fillText('工位研究所 · 隐藏天赋星图卡', X, 58);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = font(700, 19, CANVAS_SANS);
  ctx.fillText(`NO. ${result.no}`, R, 58);
  ctx.textAlign = 'left';
  rule(ctx, X, 80, R, 'rgba(229, 181, 92, 0.32)', 1.5);

  // star map (same geometry as DOM SVG, uniformly scaled)
  drawStarMap(ctx, 58, 100, 1.34, dims);

  // right title block
  const TX = 500;
  const TW = R - TX;
  ctx.fillStyle = GOLD_SOFT;
  ctx.font = font(600, 20, CANVAS_SANS);
  ctx.fillText('你的主天赋', TX, 172);
  ctx.fillStyle = GOLD;
  ctx.fillRect(TX, 186, 32, 3);

  const nameSize = fitFontSize(ctx, result.name, TW, 62, 44, (size) =>
    font(800, size, CANVAS_SERIF),
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(800, nameSize, CANVAS_SERIF);
  ctx.fillText(result.name, TX, 264);

  ctx.fillStyle = GOLD;
  ctx.font = font(700, 25, CANVAS_SANS);
  ctx.fillText(result.combo, TX, 306);

  ctx.fillStyle = '#F4F1EA';
  ctx.font = font(600, 25, CANVAS_SERIF);
  const roleEnd = paragraph(ctx, result.role, TX, 366, TW, 38, 2);

  ctx.fillStyle = '#B9A67E';
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(result.en, TX, Math.min(roleEnd + 46, 520));

  // sky footer
  rule(ctx, X, 552, R, 'rgba(229, 181, 92, 0.24)', 1.5);
  ctx.fillStyle = NIGHT_MUTED;
  ctx.font = font(600, 16, CANVAS_SANS);
  ctx.fillText('5 幕直觉选择 + 1 幕终极底牌 · 四维天赋星图', X, 580);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`STAR MAP ${date}`, R, 580);
  ctx.textAlign = 'left';

  // gold seam
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, SKY_H, W, 3);

  // ---------- Ivory paper panel ----------
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, SKY_H + 3, W, H - SKY_H - 3);

  // 1. verdict
  ctx.fillStyle = GOLD_DEEP;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('一句高光判词', X, 664);
  ctx.fillStyle = INK;
  ctx.font = font(700, 36, CANVAS_SERIF);
  const verdictEnd = paragraph(ctx, result.verdict, X, 718, CW, 52, 2);
  let cursor = Math.max(verdictEnd + 34, 752);
  rule(ctx, X, cursor, R, LINE, 1.5);

  // 2. resume line
  const resumeKickerY = cursor + 44;
  ctx.fillStyle = GOLD_DEEP;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('简历 / 年终总结可以直接抄', X, resumeKickerY);

  ctx.font = font(600, 25, CANVAS_SANS);
  const resumeLines = wrapLines(ctx, result.resume, CW - 26, 3);
  const resumeFirst = resumeKickerY + 48;
  const resumeLast = resumeFirst + (resumeLines.length - 1) * 38;
  ctx.fillStyle = GOLD;
  ctx.fillRect(X, resumeFirst - 26, 4, resumeLast - resumeFirst + 36);
  ctx.fillStyle = INK;
  ctx.font = font(600, 25, CANVAS_SANS);
  resumeLines.forEach((line, index) => ctx.fillText(line, X + 24, resumeFirst + index * 38));
  cursor = resumeLast + 38;
  rule(ctx, X, cursor, R, LINE, 1.5);

  // 3. scene + partner
  const pairKickerY = cursor + 44;
  const leftX = X;
  const leftW = 356;
  const rightX = 482;
  const rightW = 358;

  ctx.fillStyle = GOLD_DEEP;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('最容易被你忽略的天赋场景', leftX, pairKickerY);
  ctx.fillText('最佳互补合伙人', rightX, pairKickerY);

  ctx.fillStyle = INK;
  ctx.font = font(600, 23, CANVAS_SANS);
  const sceneEnd = paragraph(ctx, result.scene, leftX, pairKickerY + 46, leftW, 36, 3);

  ctx.fillStyle = GOLD_DEEP;
  ctx.font = font(700, 28, CANVAS_SERIF);
  ctx.fillText(result.partner.name, rightX, pairKickerY + 48);
  ctx.fillStyle = SOFT;
  ctx.font = font(600, 22, CANVAS_SANS);
  const noteEnd = paragraph(ctx, result.partner.note, rightX, pairKickerY + 88, rightW, 34, 3);

  const pairBottom = Math.max(sceneEnd, noteEnd) + 12;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(454, pairKickerY - 20);
  ctx.lineTo(454, pairBottom);
  ctx.stroke();

  cursor = pairBottom + 28;
  rule(ctx, X, cursor, R, LINE, 1.5);

  // Disclaimer inside the poster (complete, split at the last comma)
  const legalCut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  const legalLines = [LEGAL_DISCLAIMER.slice(0, legalCut), LEGAL_DISCLAIMER.slice(legalCut)];
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17, CANVAS_SANS);
  legalLines.forEach((line, index) => ctx.fillText(line, W / 2, cursor + 38 + index * 27));

  ctx.fillStyle = '#6F7686';
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(
    `工位研究所 · 你的隐藏职场天赋 · ${result.no} · 星图点亮于 ${date}`,
    W / 2,
    cursor + 110,
  );
  ctx.textAlign = 'left';

  // bottom accent strip
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, H - 8, W, 8);
}

export function formatTalentDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildTalentCaption(payload: { result: TalentResult; dims: DimScores }): string {
  const { result, dims } = payload;
  const dimLine = DIMENSIONS.map((dim) => `${dim.label} ${dims[dim.key]}`).join(' · ');
  return [
    `我的隐藏职场天赋是「${result.name}」——${result.role}。`,
    `${result.verdict}`,
    `四维星图：${dimLine}`,
    `简历可直接抄：${result.resume}`,
    `来点亮你的天赋星图 👉 ${TALENT_SHARE_URL}`,
    TALENT_CAPTION_HASHTAGS,
  ].join('\n');
}

export interface TalentExportPayload {
  result: TalentResult;
  dims: DimScores;
  date: string;
}

export interface TalentExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createTalentExport(
  payload: TalentExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'hidden-talent',
    title: '你的隐藏职场天赋',
    platform,
    filenameBase: `工位研究所-隐藏职场天赋-${payload.result.name}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#FBF8F2',
    marginBg: '#F5EFE4',
    paint: (ctx) => paintTalentCard(ctx, payload),
    footer: {
      height: 180,
      bg: '#FBF8F2',
      ink: '#141B2D',
      muted: '#5B6475',
      accent: '#B45309',
      border: '#E5D9C2',
    },
  });
}
