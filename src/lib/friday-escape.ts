import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, createCanvas, fitFontSize, wrapLines } from './canvas-kit';
import { ESCAPE_PALETTE } from './friday-escape-art';
import { ESCAPE_CAPTION_HASHTAGS, ESCAPE_SHARE_URL, type EscapeScore } from './friday-escape-core';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  warn: WARN,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  canvasBg: CANVAS_BG,
  rule: RULE,
  ruleStrong: RULE_STRONG,
} = ESCAPE_PALETTE;

const W = 900;
const CARD_INSET = 24;
const M = 60;
const R = W - M;
const CW = R - M;
const BAR_H = 118;

function font(weight: number, size: number): string {
  return `${weight} ${size}px ${CANVAS_SANS}`;
}

function trackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + tracking);
  let cursor = x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, index) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[index];
  });
  ctx.textAlign = prevAlign;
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

/** 与 DOM 内联 SVG 完全同构的原创 EXIT 奔跑小人 */
function drawExitMan(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 8, 14, 48);
  ctx.beginPath();
  ctx.arc(22, 15, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(21, 23);
  ctx.lineTo(30, 31);
  ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 25);
  ctx.lineTo(12, 29);
  ctx.moveTo(25, 27);
  ctx.lineTo(34, 22);
  ctx.stroke();
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(29, 31);
  ctx.lineTo(37, 40);
  ctx.lineTo(44, 39);
  ctx.moveTo(29, 31);
  ctx.lineTo(22, 42);
  ctx.lineTo(14, 45);
  ctx.stroke();
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(4, 34);
  ctx.lineTo(14, 34);
  ctx.moveTo(10, 29);
  ctx.lineTo(14, 34);
  ctx.lineTo(10, 39);
  ctx.stroke();
  ctx.restore();
}

function hairline(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1.5;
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
  color: string = ACCENT_INK,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.6);
}

function splitLegal(): [string, string] {
  const cut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  return [LEGAL_DISCLAIMER.slice(0, cut), LEGAL_DISCLAIMER.slice(cut)];
}

export interface EscapeExportPayload {
  score: EscapeScore;
  date: string;
}

interface PassLayout {
  height: number;
  stampBase: number;
  stampSize: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  rule1Y: number;
  reportLabelBase: number;
  reportLines: string[];
  reportFirstBase: number;
  rule2Y: number;
  skillLabelBase: number;
  skillLines: string[];
  skillFirstBase: number;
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

function computeLayout(ctx: CanvasRenderingContext2D, payload: EscapeExportPayload): PassLayout {
  const { ending, clockOut, caught } = payload.score;
  const barBottom = CARD_INSET + BAR_H;

  const stampBase = barBottom + 122;
  const stampSize = fitFontSize(
    ctx,
    clockOut,
    CW,
    caught ? 52 : 76,
    caught ? 36 : 56,
    (size) => font(900, size),
  );
  const titleSize = fitFontSize(ctx, ending.title, CW, 54, 36, (size) => font(900, size));
  const titleBase = stampBase + 76;
  const metaBase = titleBase + 34;

  const rule1Y = metaBase + 32;
  const reportLabelBase = rule1Y + 36;
  ctx.font = font(800, 28);
  const reportLines = wrapLines(ctx, ending.report, CW, 2);
  const reportFirstBase = reportLabelBase + 46;
  const reportLastBase = reportFirstBase + (reportLines.length - 1) * 40;
  const rule2Y = reportLastBase + 28;

  const skillLabelBase = rule2Y + 36;
  ctx.font = font(600, 22);
  const skillLines = wrapLines(ctx, ending.skill, CW, 3);
  const skillFirstBase = skillLabelBase + 40;
  const skillLastBase = skillFirstBase + (skillLines.length - 1) * 34;
  const rule3Y = skillLastBase + 28;

  const tonightLabelBase = rule3Y + 36;
  ctx.font = font(600, 22);
  const tonightLines = wrapLines(ctx, ending.tonight, CW, 2);
  const tonightFirstBase = tonightLabelBase + 40;
  const tonightLastBase = tonightFirstBase + (tonightLines.length - 1) * 34;
  const rule4Y = tonightLastBase + 30;

  const legalLines = splitLegal();
  const legalFirstBase = rule4Y + 36;
  const legalSecondBase = legalFirstBase + 24;
  const metaFootBase = legalSecondBase + 32;
  const height = Math.ceil((metaFootBase + 44 + CARD_INSET) / 2) * 2;

  return {
    height,
    stampBase,
    stampSize,
    titleBase,
    titleSize,
    metaBase,
    rule1Y,
    reportLabelBase,
    reportLines,
    reportFirstBase,
    rule2Y,
    skillLabelBase,
    skillLines,
    skillFirstBase,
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

function paintPass(ctx: CanvasRenderingContext2D, layout: PassLayout, payload: EscapeExportPayload): void {
  const { score, date } = payload;
  const { ending, clockOut, caught, stealth, progress, serial } = score;
  const cardH = layout.height - CARD_INSET * 2;

  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  ctx.save();
  ctx.shadowColor = 'rgba(15, 45, 25, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 9;
  roundedRect(ctx, CARD_INSET, CARD_INSET, W - CARD_INSET * 2, cardH, 10);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  roundedRect(ctx, CARD_INSET + 0.75, CARD_INSET + 0.75, W - CARD_INSET * 2 - 1.5, cardH - 1.5, 9.5);
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  // ---------- 安全出口绿横条 + 奔跑小人 ----------
  ctx.save();
  roundedRect(ctx, CARD_INSET, CARD_INSET, W - CARD_INSET * 2, BAR_H, 10);
  ctx.clip();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(CARD_INSET, CARD_INSET, W - CARD_INSET * 2, BAR_H);
  ctx.restore();

  drawExitMan(ctx, M, CARD_INSET + 28, 62, '#FFFFFF');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(900, 25);
  ctx.fillText(caught ? 'EXIT · 周五逃生失败战报' : 'EXIT · 周五准点逃生通行证', M + 82, CARD_INSET + 58);
  ctx.font = font(700, 13);
  trackedText(ctx, `FRIDAY ESCAPE PASS · 第 14 号 · ${date}`, M + 82, CARD_INSET + 84, 1.4);
  ctx.textAlign = 'right';
  ctx.font = font(800, 16);
  ctx.fillText(`NO. ${serial}`, R, CARD_INSET + 58);

  // ---------- 超大成功打卡时间 ----------
  const barBottom = CARD_INSET + BAR_H;
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15);
  trackedText(ctx, caught ? '最终打卡时间 · OVERTIME' : '成功打卡时间 · CLOCK-OUT', M, barBottom + 42, 1.6);
  ctx.fillStyle = caught ? WARN : INK;
  ctx.font = font(900, layout.stampSize);
  ctx.fillText(clockOut, M, layout.stampBase);

  // ---------- 绝对主角：逃生称号 ----------
  ctx.fillStyle = INK;
  ctx.font = font(900, layout.titleSize);
  ctx.fillText(ending.title, M, layout.titleBase);
  ctx.fillStyle = MUTED;
  ctx.font = font(650, 16);
  ctx.fillText(
    `${ending.model} · ${ending.en} · 隐蔽值 ${stealth} / 推进度 ${progress}`,
    M,
    layout.metaBase,
  );

  hairline(ctx, layout.rule1Y);
  sectionLabel(ctx, '一句逃生战报', 'FIELD REPORT', layout.reportLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(800, 28);
  layout.reportLines.forEach((line, index) => ctx.fillText(line, M, layout.reportFirstBase + index * 40));

  hairline(ctx, layout.rule2Y);
  sectionLabel(ctx, '你的周五脱身绝技', 'EXIT SKILL', layout.skillLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(600, 22);
  layout.skillLines.forEach((line, index) => ctx.fillText(line, M, layout.skillFirstBase + index * 34));

  hairline(ctx, layout.rule3Y);
  sectionLabel(ctx, '今晚放飞建议', 'TONIGHT', layout.tonightLabelBase);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(600, 22);
  layout.tonightLines.forEach((line, index) => ctx.fillText(line, M, layout.tonightFirstBase + index * 34));

  // ---------- 免责声明 ----------
  hairline(ctx, layout.rule4Y);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.font = font(600, 14);
  ctx.fillText('工位研究所 · 周五 17:55 逃生模拟器 · 第 14 号', M, layout.metaFootBase);
}

export function formatEscapeDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromEscapeScore(score: EscapeScore, date: string): EscapeExportPayload {
  return { score, date };
}

export function buildEscapeCaption(payload: EscapeExportPayload): string {
  const { ending, clockOut, stealth, progress, serial, caught } = payload.score;
  return [
    `【周五 17:55 逃生${caught ? '失败战报' : '通行证'}】我的逃生称号是「${ending.title}」——${ending.report}`,
    `打卡时间：${clockOut} · 隐蔽值 ${stealth} / 推进度 ${progress} · NO. ${serial}`,
    `周五脱身绝技：${ending.skill}`,
    `今晚放飞建议：${ending.tonight}`,
    `工位研究所 · 第 14 号《周五 17:55 逃生模拟器》，来抢你的逃生通道 👉 ${ESCAPE_SHARE_URL}`,
    ESCAPE_CAPTION_HASHTAGS,
  ].join('\n');
}

export interface EscapeExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createEscapeExport(
  payload: EscapeExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'friday-escape',
    title: '周五 17:55 逃生模拟器',
    platform,
    filenameBase: `工位研究所-周五逃生通行证-${payload.score.ending.model}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F2F8F3',
    marginBg: '#F2F8F3',
    paint: (ctx) => paintPass(ctx, layout, payload),
    footer: {
      height: 140,
      bg: '#F5FAF6',
      ink: '#102819',
      muted: '#54665B',
      accent: '#15803D',
      border: '#C9DECF',
    },
  });
}

/** 供校验脚本静态检查：核心配色与几何同源 */
export const ESCAPE_EXPORT_FIELDS = { width: W, barHeight: BAR_H, accent: ACCENT, warn: WARN, ruleStrong: RULE_STRONG };
