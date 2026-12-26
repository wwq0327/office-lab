import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, createCanvas, fitFontSize, wrapLines } from './canvas-kit';
import { COMM_PALETTE, TKI_GEOMETRY, tkiPoint } from './comm-style-art';
import {
  COMM_STYLE_CAPTION_HASHTAGS,
  COMM_STYLE_SHARE_URL,
  STYLE_ORDER,
  commRarityNote,
  getDuoMatch,
  getStyleResult,
  type CommStyleScore,
  type DuoMatch,
  type MatchLabel,
  type StyleId,
  type StyleResult,
} from './comm-style-core';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  coop: COOP,
  coopBright: COOP_BRIGHT,
  ink: INK,
  soft: SOFT,
  muted: MUTED,
  paper: PAPER,
  paperTint: PAPER_TINT,
  canvasBg: CANVAS_BG,
  rule: RULE,
  ruleStrong: RULE_STRONG,
  grid: GRID,
  gridStrong: GRID_STRONG,
} = COMM_PALETTE;

const W = 900;
const CARD_INSET = 24;
const M = 60;
const R = W - M;
const CW = R - M;
const PLOT_SIZE = 190;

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

function splitLegal(): [string, string] {
  const cut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  return [LEGAL_DISCLAIMER.slice(0, cut), LEGAL_DISCLAIMER.slice(cut)];
}

export interface DuoMatchPayload {
  other: StyleResult;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

export interface CommStyleExportPayload {
  style: StyleResult;
  assert: number;
  coop: number;
  serial: string;
  date: string;
  /** 带 ?from= 打开并完成测试后才携带双人合拍报告 */
  match?: DuoMatchPayload;
}

export function payloadFromScore(
  score: CommStyleScore,
  date: string,
  fromStyle?: StyleId | null,
): CommStyleExportPayload {
  const base: CommStyleExportPayload = {
    style: score.style,
    assert: score.assert,
    coop: score.coop,
    serial: score.serial,
    date,
  };
  if (!fromStyle) return base;
  const duo: DuoMatch = getDuoMatch(score.styleId, fromStyle);
  return {
    ...base,
    match: {
      other: getStyleResult(fromStyle),
      score: duo.score,
      label: duo.label,
      comment: duo.comment,
      tip: duo.tip,
    },
  };
}

interface ManualLayout {
  height: number;
  brandBase: number;
  subBase: number;
  modelBase: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  plotX: number;
  plotY: number;
  plotBottom: number;
  plotRight: number;
  rule1Y: number;
  truthLabelBase: number;
  truthLines: string[];
  truthFirstBase: number;
  rule2Y: number;
  rulesLabelBase: number;
  rulesFirstBase: number;
  rulesRowGap: number;
  rule3Y: number;
  reefLabelBase: number;
  reefLines: string[];
  reefFirstBase: number;
  rule4Y: number;
  hasMatch: boolean;
  matchLabelBase: number;
  duoText: string;
  duoBase: number;
  matchSubBase: number;
  matchScoreBase: number;
  matchCommentLines: string[];
  matchCommentFirstBase: number;
  matchTipLabelBase: number;
  matchTipLines: string[];
  matchTipFirstBase: number;
  rule5Y: number;
  footerRuleY: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaFootBase: number;
}

function computeLayout(ctx: CanvasRenderingContext2D, payload: CommStyleExportPayload): ManualLayout {
  const brandBase = 86;
  const subBase = 113;

  const plotX = R - PLOT_SIZE;
  const plotY = 146;
  const plotBottom = plotY + PLOT_SIZE;
  const plotRight = R;

  const leftWidth = plotX - M - 28;
  const modelBase = 168;
  ctx.font = font(800, 16);
  let titleSize = fitFontSize(ctx, payload.style.title, leftWidth, 64, 40, (size) => font(900, size));
  const titleBase = 250;
  const metaBase = 288;

  const rule1Y = plotBottom + 64;

  const truthLabelBase = rule1Y + 36;
  ctx.font = font(800, 29);
  const truthLines = wrapLines(ctx, payload.style.truth, CW, 2);
  const truthFirstBase = truthLabelBase + 46;
  const truthLastBase = truthFirstBase + (truthLines.length - 1) * 40;
  const rule2Y = truthLastBase + 28;

  const rulesLabelBase = rule2Y + 36;
  const rulesFirstBase = rulesLabelBase + 50;
  const rulesRowGap = 46;
  const rule3Y = rulesFirstBase + 2 * rulesRowGap + 26;

  const reefLabelBase = rule3Y + 36;
  ctx.font = font(600, 23);
  const reefLines = wrapLines(ctx, payload.style.reef, CW, 2);
  const reefFirstBase = reefLabelBase + 40;
  const reefLastBase = reefFirstBase + (reefLines.length - 1) * 35;
  const rule4Y = reefLastBase + 28;

  const hasMatch = Boolean(payload.match);
  let matchLabelBase = rule4Y;
  let duoText = '';
  let duoBase = rule4Y;
  let matchSubBase = rule4Y;
  let matchScoreBase = rule4Y;
  let matchCommentLines: string[] = [];
  let matchCommentFirstBase = rule4Y;
  let matchTipLabelBase = rule4Y;
  let matchTipLines: string[] = [];
  let matchTipFirstBase = rule4Y;
  let rule5Y = rule4Y;

  if (payload.match) {
    const match = payload.match;
    matchLabelBase = rule4Y + 36;
    duoText = `你 · ${payload.style.title} × 对方 · ${match.other.title}`;
    ctx.font = font(800, 27);
    fitFontSize(ctx, duoText, CW, 27, 20, (size) => font(800, size));
    duoBase = matchLabelBase + 46;
    matchSubBase = duoBase + 36;
    matchScoreBase = matchSubBase + 10;
    matchCommentFirstBase = matchSubBase + 56;
    ctx.font = font(700, 23);
    matchCommentLines = wrapLines(ctx, match.comment, CW, 2);
    const commentLastBase = matchCommentFirstBase + (matchCommentLines.length - 1) * 34;
    matchTipLabelBase = commentLastBase + 36;
    matchTipFirstBase = matchTipLabelBase + 32;
    ctx.font = font(600, 20);
    matchTipLines = wrapLines(ctx, match.tip, CW, 2);
    const tipLastBase = matchTipFirstBase + (matchTipLines.length - 1) * 30;
    rule5Y = tipLastBase + 26;
  }

  const footerRuleY = hasMatch ? rule5Y : rule4Y;
  const legalLines = splitLegal();
  const legalFirstBase = footerRuleY + 36;
  const legalSecondBase = legalFirstBase + 24;
  const metaFootBase = legalSecondBase + 32;
  const height = Math.ceil((metaFootBase + 44 + CARD_INSET) / 2) * 2;

  return {
    height,
    brandBase,
    subBase,
    modelBase,
    titleBase,
    titleSize,
    metaBase,
    plotX,
    plotY,
    plotBottom,
    plotRight,
    rule1Y,
    truthLabelBase,
    truthLines,
    truthFirstBase,
    rule2Y,
    rulesLabelBase,
    rulesFirstBase,
    rulesRowGap,
    rule3Y,
    reefLabelBase,
    reefLines,
    reefFirstBase,
    rule4Y,
    hasMatch,
    matchLabelBase,
    duoText,
    duoBase,
    matchSubBase,
    matchScoreBase,
    matchCommentLines,
    matchCommentFirstBase,
    matchTipLabelBase,
    matchTipLines,
    matchTipFirstBase,
    rule5Y,
    footerRuleY,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaFootBase,
  };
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
  const labelWidth = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + labelWidth + 12, baseline - 1, 1.6, 'left');
}

function paintBackgroundGrid(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, height);
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) {
    ctx.strokeStyle = x % 120 === 0 ? 'rgba(3, 105, 161, 0.12)' : 'rgba(3, 105, 161, 0.06)';
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 24) {
    ctx.strokeStyle = y % 120 === 0 ? 'rgba(3, 105, 161, 0.12)' : 'rgba(3, 105, 161, 0.06)';
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
}

function paintCard(ctx: CanvasRenderingContext2D, height: number): void {
  const x = CARD_INSET;
  const y = CARD_INSET;
  const w = W - CARD_INSET * 2;
  const h = height - CARD_INSET * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(11, 27, 43, 0.14)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 9;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  roundedRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 9.5);
  ctx.strokeStyle = RULE_STRONG;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** 与 DOM 内联 SVG 同构的 TKI 2×2 坐标图 */
function drawTkiPlot(
  ctx: CanvasRenderingContext2D,
  plotX: number,
  plotY: number,
  plotSize: number,
  payload: CommStyleExportPayload,
): void {
  const g = TKI_GEOMETRY;
  const scale = plotSize / g.viewW;
  const me = tkiPoint(payload.assert, payload.coop);
  const midX = g.plotX + g.plotW / 2;
  const midY = g.plotY + g.plotH / 2;

  ctx.save();
  ctx.translate(plotX, plotY);
  ctx.scale(scale, scale);

  // 底板与外框
  ctx.fillStyle = PAPER_TINT;
  ctx.fillRect(g.plotX, g.plotY, g.plotW, g.plotH);
  ctx.strokeStyle = RULE_STRONG;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(g.plotX, g.plotY, g.plotW, g.plotH);

  // 25% / 75% 细网格
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  for (const ratio of [0.25, 0.75]) {
    const gx = g.plotX + g.plotW * ratio;
    const gy = g.plotY + g.plotH * ratio;
    ctx.beginPath();
    ctx.moveTo(gx, g.plotY);
    ctx.lineTo(gx, g.plotY + g.plotH);
    ctx.moveTo(g.plotX, gy);
    ctx.lineTo(g.plotX + g.plotW, gy);
    ctx.stroke();
  }

  // 中线虚线
  ctx.strokeStyle = GRID_STRONG;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(midX, g.plotY);
  ctx.lineTo(midX, g.plotY + g.plotH);
  ctx.moveTo(g.plotX, midY);
  ctx.lineTo(g.plotX + g.plotW, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // 5 个原型锚点
  for (const anchor of STYLE_ORDER) {
    const style = getStyleResult(anchor);
    const point = tkiPoint(style.anchor.assert, style.anchor.coop);
    ctx.beginPath();
    ctx.arc(point.x, point.y, g.anchorR, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = RULE_STRONG;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // 我的坐标引导虚线
  ctx.strokeStyle = ACCENT;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([2.5, 3.5]);
  ctx.beginPath();
  ctx.moveTo(g.plotX, me.y);
  ctx.lineTo(me.x, me.y);
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(me.x, g.plotY + g.plotH);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // 双人合拍：对方坐标点与连线
  if (payload.match) {
    const otherStyle = payload.match.other;
    const other = tkiPoint(otherStyle.anchor.assert, otherStyle.anchor.coop);
    ctx.strokeStyle = COOP_BRIGHT;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(me.x, me.y);
    ctx.lineTo(other.x, other.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.arc(other.x, other.y, g.haloR, 0, Math.PI * 2);
    ctx.fillStyle = COMM_PALETTE.coopSoft;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(other.x, other.y, g.dotR, 0, Math.PI * 2);
    ctx.fillStyle = COOP_BRIGHT;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = g.ring;
    ctx.stroke();
  }

  // 我的坐标点
  ctx.beginPath();
  ctx.arc(me.x, me.y, g.haloR, 0, Math.PI * 2);
  ctx.fillStyle = COMM_PALETTE.accentSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(me.x, me.y, g.dotR, 0, Math.PI * 2);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = g.ring;
  ctx.stroke();

  ctx.restore();
}

function paintManual(ctx: CanvasRenderingContext2D, layout: ManualLayout, payload: CommStyleExportPayload): void {
  const { style } = payload;
  paintBackgroundGrid(ctx, layout.height);
  paintCard(ctx, layout.height);
  ctx.textBaseline = 'alphabetic';

  // ---------- 说明书抬头 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 17);
  ctx.fillText('工位研究所 · 职场沟通说明书', M, layout.brandBase);

  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15);
  ctx.fillText(`NO. ${payload.serial}`, R, layout.brandBase);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, `COMMUNICATION MANUAL · ${payload.date}`, M, layout.subBase, 1.6, 'left');

  // ---------- 型号 / 超大称号 / 定位 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16);
  trackedText(ctx, `${style.model} · ${style.en}`, M, layout.modelBase, 1.6, 'left');

  ctx.fillStyle = INK;
  ctx.font = font(900, layout.titleSize);
  ctx.fillText(style.title, M, layout.titleBase);

  ctx.fillStyle = SOFT;
  ctx.font = font(650, 17);
  ctx.fillText(`${style.plane} · ${style.tki}`, M, layout.metaBase);

  // ---------- TKI 2×2 坐标图 ----------
  drawTkiPlot(ctx, layout.plotX, layout.plotY, PLOT_SIZE, payload);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 15);
  ctx.fillText('协作温度 ↑', layout.plotX, layout.plotY - 10);

  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 15);
  ctx.fillText('立场硬度 →', layout.plotRight, layout.plotBottom + 22);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 15);
  ctx.fillText(`立场 ${payload.assert} · 协作 ${payload.coop}`, layout.plotRight, layout.plotBottom + 44);

  hairline(ctx, layout.rule1Y);

  // ---------- 一句大实话 ----------
  sectionLabel(ctx, '一句大实话', 'THE TRUTH', layout.truthLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 29);
  layout.truthLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.truthFirstBase + index * 40);
  });

  hairline(ctx, layout.rule2Y);

  // ---------- 跟我协作的 3 条使用守则 ----------
  sectionLabel(ctx, '跟我协作的 3 条使用守则', 'HOW TO USE ME', layout.rulesLabelBase);
  style.rules.forEach((rule, index) => {
    const base = layout.rulesFirstBase + index * layout.rulesRowGap;
    ctx.textAlign = 'left';
    ctx.fillStyle = ACCENT_INK;
    ctx.font = font(800, 16);
    ctx.fillText(`0${index + 1}`, M, base - 2);
    ctx.fillStyle = INK;
    ctx.font = font(700, 25);
    ctx.fillText(rule, M + 56, base);
    if (index < style.rules.length - 1) {
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(M + 56, base + 15);
      ctx.lineTo(R, base + 15);
      ctx.stroke();
    }
  });

  hairline(ctx, layout.rule3Y);

  // ---------- 最容易踩的沟通暗礁 ----------
  sectionLabel(ctx, '最容易踩的沟通暗礁', 'WATCH OUT', layout.reefLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = SOFT;
  ctx.font = font(600, 23);
  layout.reefLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.reefFirstBase + index * 35);
  });

  // ---------- 双人沟通合拍报告（可选） ----------
  if (payload.match && layout.hasMatch) {
    const match = payload.match;
    hairline(ctx, layout.rule4Y);
    sectionLabel(ctx, '双人沟通合拍报告', 'DUO MATCH', layout.matchLabelBase, COOP);

    const duoSize = fitFontSize(ctx, layout.duoText, CW, 27, 20, (size) => font(800, size));
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(800, duoSize);
    ctx.fillText(layout.duoText, M, layout.duoBase);

    ctx.fillStyle = COOP;
    ctx.font = font(700, 17);
    ctx.fillText(`${match.label} · 沟通默契度`, M, layout.matchSubBase);

    ctx.textAlign = 'right';
    ctx.fillStyle = COOP_BRIGHT;
    ctx.font = font(900, 58);
    ctx.fillText(`${match.score}%`, R, layout.matchScoreBase);

    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(700, 23);
    layout.matchCommentLines.forEach((line, index) => {
      ctx.fillText(line, M, layout.matchCommentFirstBase + index * 34);
    });

    ctx.fillStyle = COOP;
    ctx.font = font(800, 16);
    ctx.fillText('避坑默契提示', M, layout.matchTipLabelBase);

    ctx.fillStyle = SOFT;
    ctx.font = font(600, 20);
    layout.matchTipLines.forEach((line, index) => {
      ctx.fillText(line, M, layout.matchTipFirstBase + index * 30);
    });
  }

  // ---------- 免责声明与落款 ----------
  hairline(ctx, layout.footerRuleY);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14);
  ctx.fillText('工位研究所 · 职场沟通风格诊断 · 第 13 号', M, layout.metaFootBase);
}

export function formatCommStyleDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildCommStyleCaption(payload: CommStyleExportPayload): string {
  const { style, assert, coop, match } = payload;
  const lines = [
    `【职场沟通说明书】我的沟通人设是「${style.title}」——${style.truth}`,
    `沟通坐标：立场硬度 ${assert} · 协作温度 ${coop}（${style.plane}）`,
    '跟我协作的 3 条使用守则：',
    ...style.rules.map((rule, index) => `${index + 1}. ${rule}`),
    `最容易踩的沟通暗礁：${style.reef}`,
  ];
  if (match) {
    lines.push(
      `双人合拍：我和「${match.other.title}」默契度 ${match.score}%（${match.label}）——${match.comment}`,
      `避坑默契提示：${match.tip}`,
    );
  }
  lines.push(
    `工位研究所 · 第 13 号职场沟通风格诊断，来测测你的沟通说明书 👉 ${COMM_STYLE_SHARE_URL}`,
    COMM_STYLE_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}

export interface CommStyleExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createCommStyleExport(
  payload: CommStyleExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'comm-style',
    title: '职场沟通风格诊断',
    platform,
    from: payload.style.id,
    footerNote: commRarityNote(payload.style.id),
    filenameBase: `工位研究所-职场沟通说明书-${payload.style.model}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F4F9FC',
    marginBg: '#F4F9FC',
    paint: (ctx) => paintManual(ctx, layout, payload),
    footer: {
      height: 140,
      bg: '#F6FAFD',
      ink: '#0B2A3A',
      muted: '#4E6470',
      accent: '#0369A1',
      border: '#CCDDE8',
    },
  });
}

/** 供校验脚本静态检查：Canvas 几何常量与核心库同源 */
export const COMM_STYLE_ART_FIELDS = { plotSize: PLOT_SIZE, accent: ACCENT, coop: COOP };
