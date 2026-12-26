import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, createCanvas, wrapLines } from './canvas-kit';
import { billRarityNote, buildBillDuoCaptionLine, type BillDuoMatch } from './salary-ratio-duo';
import {
  BARCODE_UNITS,
  RECEIPT_PALETTE,
  barcodeBars,
} from './salary-ratio-art';
import {
  SALARY_CAPTION_HASHTAGS,
  SALARY_SHARE_URL,
  SCENES,
  formatSignedPoints,
  pointsForLevel,
  type BillResult,
  type Level,
  type MetricKey,
  type MetricKind,
  type MetricScene,
  type SalaryScore,
} from './salary-ratio-core';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  green: GREEN,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  paperEdge: PAPER_EDGE,
  rule: RULE,
  ruleStrong: RULE_STRONG,
} = RECEIPT_PALETTE;

const W = 900;
const M = 60;
const R = W - M;
const CW = W - M * 2;

const TOOTH_W = 25;
const TOOTH_H = 14;

const BARCODE_W = 320;
const BARCODE_H = 58;

function font(weight: number, size: number, family: string = CANVAS_SANS): string {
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

export interface SalaryExportPayload {
  result: BillResult;
  ratio: number;
  cost: number;
  reward: number;
  levels: [Level, Level, Level, Level, Level];
  biggestLoss: MetricKey | null;
  biggestLossValue: number;
  biggestLossText: string;
  tip: string;
  serial: string;
  date: string;
}

export function payloadFromScore(score: SalaryScore, date: string): SalaryExportPayload {
  return {
    result: score.result,
    ratio: score.ratio,
    cost: score.cost,
    reward: score.reward,
    levels: score.levels,
    biggestLoss: score.biggestLoss,
    biggestLossValue: score.biggestLossValue,
    biggestLossText: score.biggestLossText,
    tip: score.tip,
    serial: score.serial,
    date,
  };
}

interface ItemRow {
  scene: MetricScene;
  short: string;
  kind: MetricKind;
  pointsText: string;
  base: number;
}

interface SalaryReceiptLayout {
  payload: SalaryExportPayload;
  height: number;
  storeBase: number;
  enBase: number;
  metaBase: number;
  rule1Y: number;
  colHeadBase: number;
  rows: ItemRow[];
  rule2Y: number;
  total1Base: number;
  total2Base: number;
  doubleY: number;
  verdictLabelBase: number;
  scoreBase: number;
  verdictTitleBase: number;
  verdictEnBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rangeBase: number;
  rule3Y: number;
  lossLabelBase: number;
  lossBase: number;
  fixLabelBase: number;
  fixLines: string[];
  fixFirstBase: number;
  rule4Y: number;
  barcodeTop: number;
  barcodeTextBase: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaBase2: number;
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: SalaryExportPayload,
): SalaryReceiptLayout {
  // ---------- 抬头 ----------
  const storeBase = 70;
  const enBase = 98;
  const metaBase = 134;
  const rule1Y = 160;
  const colHeadBase = 188;

  // ---------- 5 项收支明细 ----------
  const rowStart = 204;
  const rowGap = 56;
  const rows: ItemRow[] = SCENES.map((scene, index) => {
    const level = payload.levels[index];
    const points = pointsForLevel(scene, level);
    return {
      scene,
      short: scene.levels[level].short,
      kind: scene.kind,
      pointsText: formatSignedPoints(scene.kind, points),
      base: rowStart + index * rowGap + 28,
    };
  });
  const rule2Y = rowStart + SCENES.length * rowGap + 2;
  const total1Base = rule2Y + 34;
  const total2Base = total1Base + 30;
  const doubleY = total2Base + 18;

  // ---------- 综合性价比指数 + 账单结论 ----------
  const verdictLabelBase = doubleY + 46;
  const scoreBase = verdictLabelBase + 128;
  const verdictTitleBase = scoreBase + 70;
  const verdictEnBase = verdictTitleBase + 30;

  ctx.font = font(600, 21);
  const verdictLines = wrapLines(ctx, payload.result.verdict, CW - 80, 2);
  const verdictFirstBase = verdictEnBase + 38;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 31;
  const rangeBase = verdictLastBase + 30;
  const rule3Y = rangeBase + 26;

  // ---------- 最大扣分项 + 立刻回本小建议 ----------
  const lossLabelBase = rule3Y + 40;
  const lossBase = lossLabelBase + 36;
  const fixLabelBase = lossBase + 52;
  ctx.font = font(600, 21);
  const fixLines = wrapLines(ctx, payload.tip, CW, 2);
  const fixFirstBase = fixLabelBase + 36;
  const fixLastBase = fixFirstBase + (fixLines.length - 1) * 31;
  const rule4Y = fixLastBase + 20;

  // ---------- 条码 + 免责声明 ----------
  const barcodeTop = rule4Y + 36;
  const barcodeTextBase = barcodeTop + BARCODE_H + 28;
  const legalLines = splitLegal();
  const legalFirstBase = barcodeTextBase + 36;
  const legalSecondBase = legalFirstBase + 25;
  const metaBase2 = legalSecondBase + 30;
  const height = Math.ceil((metaBase2 + 34 + TOOTH_H) / 2) * 2;

  return {
    payload,
    height,
    storeBase,
    enBase,
    metaBase,
    rule1Y,
    colHeadBase,
    rows,
    rule2Y,
    total1Base,
    total2Base,
    doubleY,
    verdictLabelBase,
    scoreBase,
    verdictTitleBase,
    verdictEnBase,
    verdictLines,
    verdictFirstBase,
    rangeBase,
    rule3Y,
    lossLabelBase,
    lossBase,
    fixLabelBase,
    fixLines,
    fixFirstBase,
    rule4Y,
    barcodeTop,
    barcodeTextBase,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaBase2,
  };
}

/** 热敏小票锯齿上下边缘：整张纸就是一个带锯齿的裁切多边形 */
function fillReceiptPaper(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, TOOTH_H);
  for (let x = 0; x < W; x += TOOTH_W) {
    ctx.lineTo(x + TOOTH_W / 2, 0);
    ctx.lineTo(x + TOOTH_W, TOOTH_H);
  }
  ctx.lineTo(W, height - TOOTH_H);
  for (let x = W; x > 0; x -= TOOTH_W) {
    ctx.lineTo(x - TOOTH_W / 2, height);
    ctx.lineTo(x - TOOTH_W, height - TOOTH_H);
  }
  ctx.closePath();
  ctx.shadowColor = 'rgba(24, 24, 27, 0.16)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  // 纸边两道极细裁切参考线
  ctx.strokeStyle = PAPER_EDGE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0.6, TOOTH_H);
  ctx.lineTo(0.6, height - TOOTH_H);
  ctx.moveTo(W - 0.6, TOOTH_H);
  ctx.lineTo(W - 0.6, height - TOOTH_H);
  ctx.stroke();
}

function solidRule(ctx: CanvasRenderingContext2D, y: number, color: string = RULE_STRONG, width = 1.6): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
}

function dashedRule(
  ctx: CanvasRenderingContext2D,
  y: number,
  color: string = RULE_STRONG,
  width = 1.8,
  dash: [number, number] = [8, 7],
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function doubleRule(ctx: CanvasRenderingContext2D, y: number): void {
  dashedRule(ctx, y, INK, 2, [8, 6]);
  dashedRule(ctx, y + 7, INK, 2, [8, 6]);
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
  ctx.font = font(800, 18);
  ctx.fillText(label, M, baseline);
  const labelWidth = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + labelWidth + 14, baseline - 1, 1.8, 'left');
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.font = font(800, 22);
  const textWidth = ctx.measureText(text).width;
  const w = textWidth + 32;
  const h = 46;
  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 4;
  roundedRect(ctx, -w / 2, -h / 2, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = GREEN;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function paintReceipt(ctx: CanvasRenderingContext2D, layout: SalaryReceiptLayout): void {
  const { payload, height } = layout;
  const { result } = payload;

  // 浅薄荷桌面底色：避免透明 PNG 在部分相册里把锯齿边显示成黑块
  ctx.fillStyle = '#EDF3F0';
  ctx.fillRect(0, 0, W, height);
  fillReceiptPaper(ctx, height);
  ctx.textBaseline = 'alphabetic';

  // ---------- 小票抬头 ----------
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(900, 33);
  ctx.fillText('工位研究所 · 性价比核算处', W / 2, layout.storeBase);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 14);
  trackedText(ctx, 'WORKPLACE VALUE RECEIPT', W / 2, layout.enBase, 3.2, 'center');

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(
    `流水号 NO. ${payload.serial} · 核算日期 ${payload.date}`,
    W / 2,
    layout.metaBase,
  );

  dashedRule(ctx, layout.rule1Y, RULE_STRONG, 1.8, [7, 6]);

  // 列头
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, '核算项目 / 档位', M, layout.colHeadBase, 1.4, 'left');
  ctx.textAlign = 'right';
  trackedText(ctx, '分值', R, layout.colHeadBase, 1.4, 'right');
  ctx.textAlign = 'left';

  // ---------- 5 项明细 ----------
  layout.rows.forEach((row) => {
    const { scene, short, kind, pointsText, base } = row;
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(700, 23);
    ctx.fillText(scene.title, M, base);
    const nameWidth = ctx.measureText(scene.title).width;

    const tag = `（${short}）`;
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 16);
    ctx.fillText(tag, M + nameWidth + 2, base);
    const tagWidth = ctx.measureText(tag).width;

    ctx.font = font(800, 25);
    const ptsWidth = ctx.measureText(pointsText).width;

    const leaderStart = M + nameWidth + tagWidth + 16;
    const leaderEnd = R - ptsWidth - 14;
    if (leaderEnd > leaderStart + 10) {
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 2;
      ctx.setLineDash([1, 6]);
      ctx.beginPath();
      ctx.moveTo(leaderStart, base - 6);
      ctx.lineTo(leaderEnd, base - 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = kind === 'reward' ? ACCENT_INK : INK;
    ctx.fillText(pointsText, R, base);
    ctx.textAlign = 'left';
  });

  solidRule(ctx, layout.rule2Y, RULE, 1.4);

  // ---------- 合计 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16.5);
  ctx.fillText('付出合计 · 通勤 / 加班 / 情绪', M, layout.total1Base);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = font(800, 21);
  ctx.fillText(payload.cost === 0 ? '0' : `−${payload.cost}`, R, layout.total1Base);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16.5);
  ctx.fillText('回报合计 · 薪资 / 成长', M, layout.total2Base);
  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 21);
  ctx.fillText(`+${payload.reward}`, R, layout.total2Base);
  ctx.textAlign = 'left';

  doubleRule(ctx, layout.doubleY);

  // ---------- 综合性价比指数 + 结论 ----------
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 14.5);
  trackedText(ctx, '综合性价比指数 · VALUE RATIO', W / 2, layout.verdictLabelBase, 2.2, 'center');

  const scoreText = String(payload.ratio);
  ctx.font = font(900, 132);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.font = font(700, 34);
  const suffixWidth = ctx.measureText(' 分').width;
  const scoreLeft = W / 2 - (scoreWidth + suffixWidth) / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(900, 132);
  ctx.fillText(scoreText, scoreLeft, layout.scoreBase);
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 34);
  ctx.fillText(' 分', scoreLeft + scoreWidth, layout.scoreBase);

  // 指数下划线
  const barWidth = Math.min(250, scoreWidth + suffixWidth);
  ctx.fillStyle = ACCENT;
  roundedRect(ctx, W / 2 - barWidth / 2, layout.scoreBase + 14, barWidth, 7, 3.5);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(900, 40);
  ctx.fillText(result.title, W / 2, layout.verdictTitleBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14);
  trackedText(ctx, result.en, W / 2, layout.verdictEnBase, 2.6, 'center');

  ctx.fillStyle = INK;
  ctx.font = font(600, 21);
  layout.verdictLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, layout.verdictFirstBase + index * 31);
  });

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14.5);
  ctx.fillText(result.range, W / 2, layout.rangeBase);
  ctx.textAlign = 'left';

  // 收银荧光绿印章
  drawStamp(ctx, result.stamp, R - 76, layout.verdictTitleBase - 18, -8);

  dashedRule(ctx, layout.rule3Y, RULE_STRONG, 1.8, [7, 6]);

  // ---------- 本单最大扣分项 ----------
  sectionLabel(ctx, '本单最大扣分项', 'TOP DEDUCTION', layout.lossLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(700, 25);
  ctx.fillText(payload.biggestLossText, M, layout.lossBase);

  // ---------- 立刻回本小建议 ----------
  sectionLabel(ctx, '立刻回本小建议', 'QUICK FIX', layout.fixLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(600, 21);
  layout.fixLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.fixFirstBase + index * 31);
  });

  dashedRule(ctx, layout.rule4Y, RULE_STRONG, 1.8, [7, 6]);

  // ---------- 条码 ----------
  const barcodeX = (W - BARCODE_W) / 2;
  const scaleX = BARCODE_W / BARCODE_UNITS;
  ctx.fillStyle = INK;
  for (const bar of barcodeBars(payload.serial)) {
    ctx.fillRect(barcodeX + bar.x * scaleX, layout.barcodeTop, bar.w * scaleX, BARCODE_H);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14.5);
  ctx.fillText(
    `${payload.serial} · 工位研究所 · 性价比核算处`,
    W / 2,
    layout.barcodeTextBase,
  );

  // ---------- 免责声明与落款 ----------
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], W / 2, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], W / 2, layout.legalSecondBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13.5);
  ctx.fillText('工位研究所 · 你的工位赚钱性价比小票 · 第 11 号', W / 2, layout.metaBase2);
  ctx.textAlign = 'left';
}

export function formatSalaryRatioDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildSalaryRatioCaption(
  payload: SalaryExportPayload,
  duo?: BillDuoMatch | null,
): string {
  const { result, ratio, cost, reward, levels, biggestLossText, tip } = payload;
  const details = SCENES.map((scene, index) => {
    const points = pointsForLevel(scene, levels[index]);
    return `${scene.title} ${formatSignedPoints(scene.kind, points)}`;
  }).join(' · ');
  const lines = [
    `【工位性价比小票】我的账单结论是「${result.title}」——${result.verdict}`,
    `综合性价比指数：${ratio} 分（付出 ${cost === 0 ? '0' : `−${cost}`} / 回报 +${reward}）`,
    `核算明细：${details}`,
    `本单最大扣分项：${biggestLossText}`,
    `立刻回本小建议：${tip}`,
  ];
  if (duo) lines.push(buildBillDuoCaptionLine(duo));
  lines.push(
    `工位研究所 · 第 11 号工位性价比小票，来算算你的工位值不值 👉 ${SALARY_SHARE_URL}?from=${result.id}`,
    SALARY_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}

export interface SalaryExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createSalaryRatioExport(
  payload: SalaryExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'salary-ratio',
    title: '你的工位赚钱性价比小票',
    platform,
    from: payload.result.id,
    footerNote: billRarityNote(payload.result.id),
    filenameBase: `工位研究所-工位性价比小票-${payload.result.no}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#EDF3F0',
    marginBg: '#EDF3F0',
    paint: (ctx) => paintReceipt(ctx, layout),
    footer: {
      bg: '#F3F8F6',
      ink: '#102B27',
      muted: '#4F6762',
      accent: '#0F766E',
      border: '#CBDDD7',
    },
  });
}
