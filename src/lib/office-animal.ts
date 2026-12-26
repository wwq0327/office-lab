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
  ANIMAL_CAPTION_HASHTAGS,
  METRIC_LABELS,
  type AnimalResult,
} from './office-animal-core';
import { drawAnimalArt } from './office-animal-art';
import { animalRarityNote } from './office-animal-duo';

const PAPER = '#FBF6EC';
const PAPER_DEEP = '#F3E7D0';
const INK = '#2B2118';
const SOFT = '#4A3B2C';
const MUTED = '#7A6A55';
const LINE = '#E1D3B8';
const LINE_STRONG = '#CDBB9B';
const AMBER = '#D97706';
const AMBER_INK = '#B45309';
const TRACK = '#EADCC3';

const W = 900;
const H = 1640;

function font(weight: number, size: number, family: string, style = ''): string {
  return `${style ? `${style} ` : ''}${weight} ${size}px ${family}`;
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
): void {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, baseline + index * lineHeight));
}

export function formatAnimalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildAnimalCaption(result: AnimalResult): string {
  return [
    `我的职场野生动物是「${result.name}」${result.latin}——${result.role}。`,
    `生态判词：${result.verdict}`,
    `生态指数：摸鱼隐蔽 ${result.metrics.stealth} · 团战续航 ${result.metrics.stamina} · 情绪稳态 ${result.metrics.calm}`,
    `天选搭子：${result.buddy.name} ｜ 工位天敌：${result.rival}`,
    `来测测你是什么工位动物 👉 https://wanqing.wang/office-lab/office-animal/`,
    ANIMAL_CAPTION_HASHTAGS,
  ].join('\n');
}

function paintSpecimenCard(
  ctx: CanvasRenderingContext2D,
  payload: { result: AnimalResult; date: string },
): void {
  const { result, date } = payload;
  const X = 72;
  const R = 828;
  const CW = R - X;

  // ---------- Museum paper + frame ----------
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = AMBER;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 10, W, 10);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22.5, 22.5, W - 45, H - 45);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---------- Header ----------
  ctx.fillStyle = INK;
  ctx.font = font(700, 23, CANVAS_SANS);
  ctx.fillText('工位研究所 · 职场野生动物图鉴', X, 82);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText('FIELD GUIDE TO OFFICE FAUNA · 社交搭子 · 职场趣味测评', X, 110);

  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13, CANVAS_SANS);
  ctx.fillText('SPECIMEN NO.', R, 74);
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 24, CANVAS_SANS);
  ctx.fillText(result.no, R, 104);
  ctx.textAlign = 'left';
  rule(ctx, X, 128, R, INK, 2);

  // ---------- Hero: plate + title block ----------
  ctx.fillStyle = PAPER_DEEP;
  ctx.beginPath();
  ctx.roundRect(84, 158, 276, 326, 138);
  ctx.fill();
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(84, 158, 276, 326, 138);
  ctx.stroke();

  drawAnimalArt(ctx, result.id, 96, 168, 252);

  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13, CANVAS_SANS);
  ctx.fillText(`PLATE ${result.plate} · 图版 ${result.plate}`, 222, 468);
  ctx.textAlign = 'left';

  // Right title block
  ctx.fillStyle = AMBER;
  ctx.fillRect(408, 176, 42, 4);
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 24, CANVAS_SANS);
  ctx.fillText(result.role, 408, 222);

  const nameSize = fitFontSize(ctx, result.name, 412, 84, 56, (size) =>
    font(800, size, CANVAS_SERIF),
  );
  ctx.fillStyle = INK;
  ctx.font = font(800, nameSize, CANVAS_SERIF);
  ctx.fillText(result.name, 408, 318);

  ctx.fillStyle = AMBER_INK;
  ctx.font = font(600, 28, CANVAS_SERIF, 'italic');
  ctx.fillText(result.latin, 408, 364);

  ctx.fillStyle = SOFT;
  ctx.font = font(500, 22, CANVAS_SANS);
  paragraph(ctx, result.tagline, 408, 416, 420, 34, 2);

  rule(ctx, X, 516, R, INK, 2);

  // ---------- Focus 1: 生态判词 ----------
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('生态判词 · FIELD VERDICT', X, 556);

  ctx.fillStyle = INK;
  ctx.font = font(600, 36, CANVAS_SERIF);
  paragraph(ctx, result.verdict, X, 614, CW, 54, 2);

  rule(ctx, X, 700, R, LINE_STRONG, 1.5);

  // ---------- Focus 2a: 栖息档案 ----------
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('栖息档案 · HABITAT', X, 742);

  const habitatRows: Array<{ label: string; value: string; y: number }> = [
    { label: '活跃时段', value: result.hours, y: 784 },
    { label: '领地习惯', value: result.territory, y: 842 },
  ];
  for (const row of habitatRows) {
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 14, CANVAS_SANS);
    ctx.fillText(row.label, X, row.y);
    ctx.fillStyle = INK;
    ctx.font = font(500, 22, CANVAS_SANS);
    paragraph(ctx, row.value, X + 96, row.y, CW - 96, 32, 2);
  }

  // ---------- Focus 2b: 生态指数 ----------
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('生态指数 · FIELD METRICS', X, 922);

  const colW = 236;
  METRIC_LABELS.forEach((metric, index) => {
    const colX = X + index * 258;
    const value = result.metrics[metric.key];
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 16, CANVAS_SANS);
    ctx.fillText(metric.label, colX, 962);

    ctx.fillStyle = INK;
    ctx.font = font(800, 64, CANVAS_SANS);
    ctx.fillText(String(value), colX, 1030);
    const numWidth = ctx.measureText(String(value)).width;
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 16, CANVAS_SANS);
    ctx.fillText('/100', colX + numWidth + 8, 1030);

    ctx.fillStyle = TRACK;
    ctx.beginPath();
    ctx.roundRect(colX, 1050, colW, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.roundRect(colX, 1050, Math.max(10, (colW * value) / 100), 5, 2.5);
    ctx.fill();
  });

  rule(ctx, X, 1096, R, LINE_STRONG, 1.5);

  // ---------- Focus 3: 社交裂变钩子 ----------
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('天选动物搭子 · 建议直接 @TA 来测', X, 1138);

  ctx.fillStyle = INK;
  ctx.font = font(700, 40, CANVAS_SERIF);
  ctx.fillText(result.buddy.name, X, 1192);

  ctx.fillStyle = SOFT;
  ctx.font = font(500, 22, CANVAS_SANS);
  paragraph(ctx, result.buddy.note, X, 1228, CW, 32, 2);

  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('工位天敌 · NATURAL RIVAL', X, 1288);

  ctx.fillStyle = INK;
  ctx.font = font(600, 24, CANVAS_SANS);
  paragraph(ctx, result.rival, X, 1328, CW, 34, 2);

  // Feed guide with amber quote bar
  ctx.fillStyle = AMBER;
  ctx.fillRect(X, 1378, 4, 92);
  ctx.fillStyle = AMBER_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('投喂指南 · HOW TO FEED', X + 22, 1398);
  ctx.fillStyle = INK;
  ctx.font = font(600, 25, CANVAS_SERIF);
  paragraph(ctx, result.feed, X + 22, 1436, CW - 22, 38, 2);

  rule(ctx, X, 1514, R, LINE_STRONG, 1.5);

  // ---------- Disclaimer inside the poster ----------
  const legalCut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  const legalLines = [LEGAL_DISCLAIMER.slice(0, legalCut), LEGAL_DISCLAIMER.slice(legalCut)];
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15, CANVAS_SANS);
  legalLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, 1548 + index * 26);
  });

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13, CANVAS_SANS);
  ctx.fillText(`工位研究所 · 职场野生动物图鉴 · ${result.no} · 观察于 ${date}`, W / 2, 1604);
  ctx.textAlign = 'left';
}

export interface OfficeAnimalExportPayload {
  result: AnimalResult;
  date: string;
}

export interface OfficeAnimalExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createOfficeAnimalExport(
  payload: OfficeAnimalExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'office-animal',
    title: '职场野生动物图鉴',
    platform,
    from: payload.result.id,
    footerNote: animalRarityNote(payload.result.id),
    filenameBase: `工位研究所-职场野生动物图鉴-${payload.result.name}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#FBF6EC',
    marginBg: '#F7EFDF',
    paint: (ctx) => paintSpecimenCard(ctx, payload),
    footer: {
      height: 144,
      bg: '#FBF6EC',
      ink: '#2B2118',
      muted: '#7A6A55',
      accent: '#D97706',
      border: '#E5D5BA',
    },
  });
}
