import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, createCanvas, wrapLines } from './canvas-kit';
import { drawShieldBadge, SHIELD_PALETTE } from './boundary-shield-art';
import {
  BOUNDARY_CAPTION_HASHTAGS,
  BOUNDARY_DIMENSIONS,
  BOUNDARY_SHARE_URL,
  DIM_ORDER,
  getDimension,
  type BoundaryDimScores,
  type BoundaryResult,
  type DimKey,
} from './boundary-shield-core';
import {
  boundaryRarityNote,
  buildBoundaryDuoCaptionLine,
  type BoundaryDuoMatch,
} from './boundary-shield-duo';

const PAPER = '#FCFBFF';
const INK = '#1E1633';
const MUTED = '#655C7C';
const META = '#7A7390';
const RULE = '#DDD6EC';
const RULE_STRONG = '#C2B8DC';
const TRACK = '#EBE5F7';
const ACCENT = SHIELD_PALETTE.accent;
const ACCENT_INK = SHIELD_PALETTE.ink;
const ACCENT_DEEP = '#3B1580';

const W = 900;
const M = 54;
const CW = W - M * 2;
const R = W - M;

const TOP_BAR = 10;
const BOTTOM_BAR = 8;

const HEADER_RULE_Y = 108;
const HERO_TOP = 140;
const BADGE_SIZE = 168;
const BADGE_CX = R - 86;
const BADGE_CY = HERO_TOP + 88;

const ROW_GAP = 44;
const TRACK_X = M + 170;
const TRACK_R = R - 88;
const TRACK_SEG_GAP = 10;

function font(weight: number, size: number, family: string): string {
  return `${weight} ${size}px ${family}`;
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

function splitLegal(): [string, string] {
  const cut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  return [LEGAL_DISCLAIMER.slice(0, cut), LEGAL_DISCLAIMER.slice(cut)];
}

export interface BoundaryExportPayload {
  result: BoundaryResult;
  dims: BoundaryDimScores;
  defense: number;
  weakest: DimKey;
  scripts: string[];
  date: string;
}

interface ScriptPlace {
  lines: string[];
  firstBaseline: number;
  lastBaseline: number;
  separatorY: number | null;
}

interface BoundaryCardLayout {
  payload: BoundaryExportPayload;
  height: number;
  hero: {
    kickerBase: number;
    titleBase: number;
    enBase: number;
    modelBase: number;
    scoreBase: number;
    scoreLabelBase: number;
  };
  rule1Y: number;
  dims: {
    labelBase: number;
    rows: Array<{ base: number; value: number; label: string; en: string }>;
  };
  rule2Y: number;
  verdict: {
    labelBase: number;
    lines: string[];
    firstBaseline: number;
    lastBaseline: number;
  };
  rule3Y: number;
  scripts: {
    labelBase: number;
    subBase: number;
    places: ScriptPlace[];
  };
  rule4Y: number;
  legal: {
    lines: [string, string];
    firstBase: number;
    secondBase: number;
    metaBase: number;
  };
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: BoundaryExportPayload,
): BoundaryCardLayout {
  // ---------- Hero ----------
  const kickerBase = HERO_TOP + 20;
  const titleBase = kickerBase + 72;
  const enBase = titleBase + 38;
  const modelBase = enBase + 32;
  const scoreBase = BADGE_CY + BADGE_SIZE / 2 + 46;
  const scoreLabelBase = scoreBase + 24;
  const heroBottom = Math.max(scoreLabelBase + 8, modelBase + 12);
  const rule1Y = heroBottom + 24;

  // ---------- 三维边界刻度 ----------
  const dimsLabelBase = rule1Y + 40;
  const row1Base = dimsLabelBase + 52;
  const rows = DIM_ORDER.map((key, index) => {
    const dim = getDimension(key);
    return {
      base: row1Base + index * ROW_GAP,
      value: payload.dims[key],
      label: dim.label,
      en: dim.en,
    };
  });
  const row3Base = rows[rows.length - 1].base;
  const rule2Y = row3Base + 26;

  // ---------- 防线判词 ----------
  const verdictLabelBase = rule2Y + 38;
  ctx.font = font(700, 31, CANVAS_SERIF);
  const verdictLines = wrapLines(ctx, payload.result.verdict, CW - 30, 2);
  const verdictFirstBase = verdictLabelBase + 48;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 43;
  const rule3Y = verdictLastBase + 14 + 22;

  // ---------- 高情商拒绝话术 ----------
  const scriptsLabelBase = rule3Y + 40;
  const subBase = scriptsLabelBase + 26;
  let cursor = subBase + 32;
  const places: ScriptPlace[] = [];
  ctx.font = font(600, 23, CANVAS_SANS);
  payload.scripts.forEach((script, index) => {
    const lines = wrapLines(ctx, script, CW - 58, 2);
    const firstBaseline = cursor;
    const lastBaseline = firstBaseline + (lines.length - 1) * 35;
    const isLast = index === payload.scripts.length - 1;
    let separatorY: number | null = null;
    cursor = lastBaseline + 12;
    if (!isLast) {
      separatorY = cursor + 9;
      cursor = separatorY + 30;
    }
    places.push({ lines, firstBaseline, lastBaseline, separatorY });
  });
  const scriptsBottom = cursor;
  const rule4Y = scriptsBottom + 18;

  // ---------- 免责声明与落款 ----------
  const legalLines = splitLegal();
  const firstBase = rule4Y + 32;
  const secondBase = firstBase + 25;
  const metaBase = secondBase + 27;
  const height = Math.ceil((metaBase + 30) / 2) * 2;

  return {
    payload,
    height,
    hero: {
      kickerBase,
      titleBase,
      enBase,
      modelBase,
      scoreBase,
      scoreLabelBase,
    },
    rule1Y,
    dims: { labelBase: dimsLabelBase, rows },
    rule2Y,
    verdict: {
      labelBase: verdictLabelBase,
      lines: verdictLines,
      firstBaseline: verdictFirstBase,
      lastBaseline: verdictLastBase,
    },
    rule3Y,
    scripts: { labelBase: scriptsLabelBase, subBase, places },
    rule4Y,
    legal: { lines: legalLines, firstBase, secondBase, metaBase },
  };
}

function solidRule(ctx: CanvasRenderingContext2D, y: number, color: string = RULE, width = 1.4): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
}

function dashedRule(ctx: CanvasRenderingContext2D, y: number, color: string = RULE_STRONG, width = 1.5): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function sectionLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  en: string,
  baseline: number,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 18, CANVAS_SANS);
  ctx.fillText(label, M, baseline);
  const labelWidth = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13.5, CANVAS_SANS);
  trackedText(ctx, en, M + labelWidth + 14, baseline - 1, 1.6, 'left');
}

function drawDotGrid(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = 'rgba(109, 40, 217, 0.075)';
  const gap = 22;
  for (let y = 16; y < height; y += gap) {
    for (let x = 12; x < W; x += gap) {
      ctx.beginPath();
      ctx.arc(x, y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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

function paintCard(ctx: CanvasRenderingContext2D, layout: BoundaryCardLayout): void {
  const { payload, height, hero, dims, verdict, scripts, legal } = layout;
  const { result } = payload;

  // ---------- 纸面 ----------
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, height);
  drawDotGrid(ctx, height);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, W, TOP_BAR);

  // ---------- 抬头 ----------
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(900, 34, CANVAS_SERIF);
  ctx.fillText('职场边界防御说明书', M, 84);

  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 14, CANVAS_SANS);
  trackedText(ctx, 'BOUNDARY DEFENSE CARD', R, 62, 2.2, 'right');
  ctx.fillStyle = META;
  ctx.font = font(700, 14, CANVAS_SANS);
  ctx.fillText(`NO. ${result.no} · 签发 ${payload.date}`, R, 88);
  solidRule(ctx, HEADER_RULE_Y, INK, 2.5);

  // ---------- Hero ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15, CANVAS_SANS);
  trackedText(ctx, '防御称号 · DEFENSE TITLE', M, hero.kickerBase, 1.6, 'left');

  ctx.fillStyle = INK;
  ctx.font = font(900, 62, CANVAS_SERIF);
  ctx.fillText(result.title, M, hero.titleBase);
  const titleWidth = ctx.measureText(result.title).width;
  ctx.fillStyle = ACCENT;
  ctx.fillRect(M, hero.titleBase + 13, titleWidth, 6);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16, CANVAS_SANS);
  trackedText(ctx, result.en, M, hero.enBase, 1.6, 'left');

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16, CANVAS_SANS);
  ctx.fillText(result.modelLabel, M, hero.modelBase);

  drawShieldBadge(ctx, BADGE_CX, BADGE_CY, BADGE_SIZE, payload.defense);

  // 综合防御分：大数字 + / 100
  const scoreText = String(payload.defense);
  ctx.font = font(900, 50, CANVAS_SERIF);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.font = font(700, 17, CANVAS_SANS);
  const suffix = ' / 100';
  const suffixWidth = ctx.measureText(suffix).width;
  const scoreLeft = BADGE_CX - (scoreWidth + suffixWidth) / 2;
  ctx.textAlign = 'left';
  ctx.font = font(900, 50, CANVAS_SERIF);
  ctx.fillStyle = ACCENT_DEEP;
  ctx.fillText(scoreText, scoreLeft, hero.scoreBase);
  ctx.font = font(700, 17, CANVAS_SANS);
  ctx.fillStyle = MUTED;
  ctx.fillText(suffix, scoreLeft + scoreWidth, hero.scoreBase);

  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13.5, CANVAS_SANS);
  ctx.fillText('综合防御分', BADGE_CX, hero.scoreLabelBase);
  ctx.textAlign = 'left';

  // ---------- 三维边界刻度 ----------
  solidRule(ctx, layout.rule1Y);
  sectionLabel(ctx, '三维边界刻度', '3D BOUNDARIES', dims.labelBase);
  const trackW = TRACK_R - TRACK_X;
  const segW = (trackW - TRACK_SEG_GAP * 3) / 4;
  dims.rows.forEach((row) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(700, 21, CANVAS_SANS);
    ctx.fillText(row.label, M, row.base);
    const labelWidth = ctx.measureText(row.label).width;
    ctx.fillStyle = MUTED;
    ctx.font = font(700, 12.5, CANVAS_SANS);
    trackedText(ctx, row.en, M + labelWidth + 10, row.base - 1, 1.4, 'left');

    const barY = row.base - 13;
    for (let i = 0; i < 4; i += 1) {
      const x = TRACK_X + i * (segW + TRACK_SEG_GAP);
      const filled = i < row.value;
      ctx.fillStyle = filled ? ACCENT : TRACK;
      roundedRect(ctx, x, barY, segW, 10, 5);
      ctx.fill();
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = row.value === 0 ? MUTED : ACCENT_DEEP;
    ctx.font = font(700, 22, CANVAS_SANS);
    ctx.fillText(`${row.value} / 4`, R, row.base);
  });
  ctx.textAlign = 'left';

  // ---------- 防线判词 ----------
  solidRule(ctx, layout.rule2Y);
  sectionLabel(ctx, '防线判词', 'VERDICT', verdict.labelBase);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(M, verdict.firstBaseline - 26, 5, verdict.lastBaseline - verdict.firstBaseline + 36);
  ctx.fillStyle = INK;
  ctx.font = font(700, 31, CANVAS_SERIF);
  verdict.lines.forEach((line, index) => {
    ctx.fillText(line, M + 22, verdict.firstBaseline + index * 43);
  });

  // ---------- 高情商拒绝话术 ----------
  solidRule(ctx, layout.rule3Y);
  sectionLabel(ctx, '高情商拒绝话术', 'COPY & SEND', scripts.labelBase);
  const weakDim = getDimension(payload.weakest);
  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15.5, CANVAS_SANS);
  const weakFull = `薄弱防线 · ${weakDim.label}`;
  ctx.fillText(weakFull, R, scripts.labelBase);
  const weakWidth = ctx.measureText(weakFull).width;
  ctx.fillStyle = ACCENT;
  ctx.fillRect(R - weakWidth - 14, scripts.labelBase - 12, 7, 7);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(`针对你的薄弱防线「${weakDim.label}」：${weakDim.weakHint}。`, M, scripts.subBase);

  scripts.places.forEach((place, index) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = ACCENT;
    ctx.font = font(900, 22, CANVAS_SANS);
    ctx.fillText(String(index + 1).padStart(2, '0'), M, place.firstBaseline - 1);

    ctx.fillStyle = INK;
    ctx.font = font(600, 23, CANVAS_SANS);
    place.lines.forEach((line, lineIndex) => {
      ctx.fillText(line, M + 54, place.firstBaseline + lineIndex * 35);
    });

    if (place.separatorY !== null) {
      dashedRule(ctx, place.separatorY, RULE_STRONG, 1.4);
    }
  });

  // ---------- 免责声明与落款 ----------
  solidRule(ctx, layout.rule4Y);
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17, CANVAS_SANS);
  ctx.fillText(legal.lines[0], W / 2, legal.firstBase);
  ctx.fillText(legal.lines[1], W / 2, legal.secondBase);

  ctx.fillStyle = META;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(`工位研究所 · 边界防御说明书 NO. ${result.no} · 签发 ${payload.date}`, W / 2, legal.metaBase);
  ctx.textAlign = 'left';

  // 底部色条
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, height - BOTTOM_BAR, W, BOTTOM_BAR);
}

export function formatBoundaryDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export interface BoundaryCaptionInput {
  result: BoundaryResult;
  dims: BoundaryDimScores;
  defense: number;
  weakest: DimKey;
  scripts: string[];
}

export function buildBoundaryCaption(
  payload: BoundaryCaptionInput,
  duo?: BoundaryDuoMatch | null,
): string {
  const { result, dims, defense, weakest, scripts } = payload;
  const weakDim = getDimension(weakest);
  const dimLine = BOUNDARY_DIMENSIONS.map((dim) => `${dim.label} ${dims[dim.key]}/4`).join(' · ');
  const lines = [
    `【边界防御说明书】我的边界人设是「${result.title}」——${result.verdict}`,
    `综合防御分：${defense} / 100 · 薄弱防线：${weakDim.label}`,
    `三维刻度：${dimLine}`,
    `送我自己 3 句高情商拒绝话术：`,
    ...scripts.map((script, index) => `${index + 1}. ${script}`),
  ];
  if (duo) lines.push(buildBoundaryDuoCaptionLine(duo));
  lines.push(
    `工位研究所 · 第 10 号边界防御说明书，测测咱俩谁是边界搭子 👉 ${BOUNDARY_SHARE_URL}?from=${result.id}`,
    BOUNDARY_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}

export interface BoundaryExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createBoundaryExport(
  payload: BoundaryExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'boundary-shield',
    title: '职场边界感防御测试',
    platform,
    from: payload.result.id,
    footerNote: boundaryRarityNote(payload.result.id),
    filenameBase: `工位研究所-边界防御说明书-${payload.result.title}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#FCFBFF',
    marginBg: '#FCFBFF',
    paint: (ctx) => paintCard(ctx, layout),
    footer: {
      bg: '#FAF8FF',
      ink: '#1E1633',
      muted: '#655C7C',
      accent: '#6D28D9',
      border: '#DDD5F2',
    },
  });
}
