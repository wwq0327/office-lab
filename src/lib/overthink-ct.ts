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
  OVERTHINK_CAPTION_HASHTAGS,
  memoryMood,
  type DimScores,
  type OverthinkResult,
} from './overthink-ct-core';
import {
  buildOverthinkDuoCaptionLine,
  overthinkRarityNote,
  type OverthinkDuoMatch,
} from './overthink-ct-duo';
import {
  SCAN_CENTER,
  SCAN_RINGS,
  SCAN_SWEEP_PATH,
  SCAN_TICKS,
  SCAN_WAVE,
} from './overthink-ct-art';

const FILM_TOP = '#04242C';
const FILM_BOTTOM = '#0B4352';
const CYAN = '#67E8F9';
const CYAN_SOFT = '#A9E7F0';
const WHITE = '#FFFFFF';
const INK = '#0B2027';
const MUTED = '#647F89';
const HAIRLINE = '#CFE0E6';
const TEAL = '#0E7490';
const TEAL_INK = '#0B5C70';
const TRACK = '#DCEAEE';

const W = 900;
const H = 1448;
const FILM_H = 500;
const X = 64;
const R = W - 64;
const CW = R - X;

function font(weight: number, size: number, family: string, style = ''): string {
  return `${style ? `${style} ` : ''}${weight} ${size}px ${family}`;
}

function rule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string = HAIRLINE,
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
): void {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, baseline + index * lineHeight));
}

/** 与 DOM SVG 同构的扫描环 + 脑波：同一份几何数据绘制到 Canvas */
function drawScanRings(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const scale = size / 280;
  ctx.save();
  ctx.translate(cx - SCAN_CENTER * scale, cy - SCAN_CENTER * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = CYAN;
  ctx.fillStyle = CYAN;

  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fill(new Path2D(SCAN_SWEEP_PATH));
  ctx.restore();

  for (const ring of SCAN_RINGS) {
    ctx.save();
    ctx.globalAlpha = ring.opacity;
    ctx.lineWidth = ring.width;
    if (ring.dash) ctx.setLineDash(ring.dash.split(' ').map(Number));
    ctx.beginPath();
    ctx.arc(SCAN_CENTER, SCAN_CENTER, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const tick of SCAN_TICKS) {
    ctx.moveTo(tick.x1, tick.y1);
    ctx.lineTo(tick.x2, tick.y2);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(SCAN_CENTER, 4);
  ctx.lineTo(SCAN_CENTER, 22);
  ctx.moveTo(SCAN_CENTER, 258);
  ctx.lineTo(SCAN_CENTER, 276);
  ctx.moveTo(4, SCAN_CENTER);
  ctx.lineTo(22, SCAN_CENTER);
  ctx.moveTo(258, SCAN_CENTER);
  ctx.lineTo(276, SCAN_CENTER);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.96;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  SCAN_WAVE.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(SCAN_CENTER, SCAN_CENTER, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(SCAN_CENTER, SCAN_CENTER, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function paintReportCard(
  ctx: CanvasRenderingContext2D,
  payload: OverthinkExportPayload,
): void {
  const { result, dims, memory, date } = payload;

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // ---------- Base ----------
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, W, H);

  // ---------- Film dark window ----------
  const filmGradient = ctx.createLinearGradient(0, 0, W, FILM_H);
  filmGradient.addColorStop(0, FILM_TOP);
  filmGradient.addColorStop(1, FILM_BOTTOM);
  ctx.fillStyle = filmGradient;
  ctx.fillRect(0, 0, W, FILM_H);

  // Subtle film scanlines
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.fillStyle = WHITE;
  for (let y = 0; y < FILM_H; y += 6) ctx.fillRect(0, y, W, 2);
  ctx.restore();

  // Film perforation marks
  ctx.save();
  ctx.fillStyle = CYAN;
  ctx.globalAlpha = 0.2;
  for (let x = 30; x < W - 26; x += 34) {
    ctx.beginPath();
    ctx.roundRect(x, 12, 14, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x, FILM_H - 17, 14, 5, 2.5);
    ctx.fill();
  }
  ctx.restore();

  // Film brand row
  ctx.fillStyle = '#DFF6FA';
  ctx.font = font(700, 21, CANVAS_SANS);
  ctx.fillText('工位研究所 · 脑内影像科', X, 66);

  ctx.textAlign = 'right';
  ctx.fillStyle = CYAN;
  ctx.font = font(700, 19, CANVAS_SANS);
  ctx.fillText(`NO. ${result.no}`, R, 66);
  ctx.textAlign = 'left';
  rule(ctx, X, 86, R, 'rgba(103, 232, 249, 0.32)', 1.5);

  // CT scan rings (right side)
  drawScanRings(ctx, 706, 212, 244);

  // Memory readout
  ctx.fillStyle = CYAN_SOFT;
  ctx.font = font(600, 19, CANVAS_SANS);
  ctx.fillText('大脑内存占用率', X, 140);

  const memoryText = String(memory);
  ctx.fillStyle = WHITE;
  ctx.font = font(800, 146, CANVAS_SANS);
  ctx.fillText(memoryText, X - 4, 282);
  const memoryWidth = ctx.measureText(memoryText).width;
  ctx.fillStyle = CYAN;
  ctx.font = font(700, 46, CANVAS_SANS);
  ctx.fillText('%', X - 4 + memoryWidth + 8, 282);

  ctx.fillStyle = CYAN_SOFT;
  ctx.font = font(600, 20, CANVAS_SANS);
  ctx.fillText(memoryMood(memory), X, 326);

  ctx.fillStyle = CYAN;
  ctx.fillRect(X, 346, 36, 3);

  // Type name + role + English name (stacked, clear of the film perforations)
  const nameSize = fitFontSize(ctx, result.name, 640, 74, 54, (size) =>
    font(800, size, CANVAS_SERIF),
  );
  ctx.fillStyle = WHITE;
  ctx.font = font(800, nameSize, CANVAS_SERIF);
  ctx.fillText(result.name, X, 414);

  ctx.fillStyle = '#BFEAF2';
  ctx.font = font(500, 19, CANVAS_SANS);
  ctx.fillText(result.role, X, 448);

  ctx.fillStyle = CYAN;
  ctx.font = font(600, 15, CANVAS_SANS);
  ctx.fillText(result.en, X, 474);

  // ---------- White precision report ----------
  ctx.fillStyle = INK;
  ctx.font = font(700, 28, CANVAS_SANS);
  ctx.fillText('精神内耗 CT 报告', X, 558);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15, CANVAS_SANS);
  ctx.fillText('CT-07 · 脑内反刍断层扫描 · 5 幕脑内扫描', X, 586);

  ctx.textAlign = 'right';
  ctx.fillStyle = TEAL_INK;
  ctx.font = font(700, 18, CANVAS_SANS);
  ctx.fillText(`SCAN ${date}`, R, 558);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(`工位研究所 · ${result.no}`, R, 586);
  ctx.textAlign = 'left';
  rule(ctx, X, 608, R, HAIRLINE, 1.5);

  // 4-dim rumination bars (2 × 2)
  DIMENSIONS.forEach((dimension, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const colX = col === 0 ? X : 466;
    const colW = 370;
    const y = 648 + row * 76;
    const value = dims[dimension.key];

    ctx.fillStyle = MUTED;
    ctx.font = font(600, 19, CANVAS_SANS);
    ctx.fillText(dimension.label, colX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = font(800, 24, CANVAS_SANS);
    ctx.fillText(String(value), colX + colW, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = TRACK;
    ctx.beginPath();
    ctx.roundRect(colX, y + 14, colW, 6, 3);
    ctx.fill();
    const fillWidth = Math.max(8, (colW * value) / 100);
    const barGradient = ctx.createLinearGradient(colX, 0, colX + fillWidth, 0);
    barGradient.addColorStop(0, '#0B5C70');
    barGradient.addColorStop(1, '#22A7C4');
    ctx.fillStyle = barGradient;
    ctx.beginPath();
    ctx.roundRect(colX, y + 14, fillWidth, 6, 3);
    ctx.fill();
  });
  rule(ctx, X, 768, R, HAIRLINE, 1.5);

  // Focus 1: verdict
  ctx.fillStyle = TEAL_INK;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('CT 扫描一句话结论', X, 808);
  ctx.fillStyle = INK;
  ctx.font = font(700, 36, CANVAS_SERIF);
  paragraph(ctx, result.verdict, X, 860, CW, 52, 2);
  rule(ctx, X, 938, R, HAIRLINE, 1.5);

  // Focus 2: shutdown move
  ctx.fillStyle = TEAL_INK;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('大脑强制关机小动作', X, 978);

  ctx.font = font(600, 25, CANVAS_SANS);
  const shutLines = wrapLines(ctx, result.shutdown, CW - 22, 3);
  const shutTop = 1002;
  const shutHeight = (shutLines.length - 1) * 38 + 46;
  ctx.fillStyle = TEAL;
  ctx.fillRect(X, shutTop, 4, shutHeight);
  ctx.fillStyle = INK;
  ctx.font = font(600, 25, CANVAS_SANS);
  shutLines.forEach((line, index) => ctx.fillText(line, X + 22, 1034 + index * 38));

  const pairRuleY = 1034 + (shutLines.length - 1) * 38 + 54;
  rule(ctx, X, pairRuleY, R, HAIRLINE, 1.5);

  // Focus 3: trigger + ritual side by side
  const leftX = X;
  const leftW = 360;
  const rightX = 470;
  const rightW = 366;
  const kickerY = pairRuleY + 42;
  const bodyY = pairRuleY + 84;

  ctx.fillStyle = TEAL_INK;
  ctx.font = font(700, 16, CANVAS_SANS);
  ctx.fillText('建议远离的内耗触发源', leftX, kickerY);
  ctx.fillText('今晚宜做的回血小事', rightX, kickerY);

  ctx.fillStyle = INK;
  ctx.font = font(600, 24, CANVAS_SANS);
  paragraph(ctx, result.trigger, leftX, bodyY, leftW, 34, 2);
  paragraph(ctx, result.ritual, rightX, bodyY, rightW, 34, 2);

  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(444, kickerY - 24);
  ctx.lineTo(444, bodyY + 48);
  ctx.stroke();

  const legalRuleY = bodyY + 82;
  rule(ctx, X, legalRuleY, R, HAIRLINE, 1.5);

  // Disclaimer inside the poster (complete, split at the last comma)
  const legalCut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  const legalLines = [LEGAL_DISCLAIMER.slice(0, legalCut), LEGAL_DISCLAIMER.slice(legalCut)];
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17, CANVAS_SANS);
  legalLines.forEach((line, index) => ctx.fillText(line, W / 2, legalRuleY + 40 + index * 28));

  ctx.fillStyle = '#8399A1';
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(
    `工位研究所 · 精神内耗 CT 报告 · ${result.no} · 扫描于 ${date}`,
    W / 2,
    legalRuleY + 114,
  );
  ctx.textAlign = 'left';

  // Bottom accent strip
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, H - 8, W, 8);
}

export function formatOverthinkDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildOverthinkCaption(
  payload: {
    result: OverthinkResult;
    dims: DimScores;
    memory: number;
  },
  duo?: OverthinkDuoMatch | null,
): string {
  const { result, dims, memory } = payload;
  const dimLine = DIMENSIONS.map((dimension) => `${dimension.short} ${dims[dimension.key]}`).join(
    ' · ',
  );
  const lines = [
    `我的大脑 CT 报告出来了：「${result.name}」——${result.role}。`,
    `大脑内存占用率 ${memory}% ｜ ${result.verdict}`,
    `四维反刍指数：${dimLine}`,
    `今晚先做这件小事：${result.ritual}`,
  ];
  if (duo) lines.push(buildOverthinkDuoCaptionLine(duo));
  lines.push(
    `来给大脑扫个 CT，看看咱俩是内耗搭子还是止痛搭子 👉 https://wanqing.wang/office-lab/overthink-ct/?from=${result.id}`,
    OVERTHINK_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}

export interface OverthinkExportPayload {
  result: OverthinkResult;
  dims: DimScores;
  memory: number;
  date: string;
}

export interface OverthinkExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createOverthinkExport(
  payload: OverthinkExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'overthink-ct',
    title: '精神内耗 CT 报告',
    platform,
    from: payload.result.id,
    footerNote: overthinkRarityNote(payload.result.id),
    filenameBase: `工位研究所-精神内耗CT报告-${payload.result.name}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#F7FBFB',
    marginBg: '#EEF6F7',
    paint: (ctx) => paintReportCard(ctx, payload),
    footer: {
      height: 148,
      bg: '#F7FBFC',
      ink: '#0B2027',
      muted: '#5B737D',
      accent: '#0E7490',
      border: '#CFE0E6',
    },
  });
}
