import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, fitFontSize, hashInt, wrapLines } from './canvas-kit';
import {
  DECISION_BRAND_LINE,
  DECISION_BRAND_SHORT_URL,
  TYPE_ORDER,
  buddyFor,
  buildDecisionLensCaption,
  formatRarity,
  getDuoMatch,
  getType,
  rarityPercent,
  rivalFor,
  type DecisionDuoPayload,
  type DecisionScore,
  type DecisionTypeId,
} from './decision-lens-core';
import { DECISION_PALETTE, LENS_GEOMETRY, SCAN_BLOCK, lensTicks } from './decision-lens-art';

const {
  accent: ACCENT,
  cyan: CYAN,
  amber: AMBER,
  paper: PAPER,
  ink: INK,
  inkSoft: INK_SOFT,
  muted: MUTED,
  rule: RULE,
  canvasBg: CANVAS_BG,
} = DECISION_PALETTE;

const W = 900;
const M = 58;
const R = W - M;
const CW = R - M;
const PANEL_INSET = 18;
const BEZEL_H = 56;
const MAX_BYTES = 350 * 1024;
const RENDER_SCALES = [1.2, 1.0, 0.86] as const;
/** PNG 在低缩放仍超出 350KB 时的 JPEG 回退档（画质优先，逐档降级） */
const JPEG_FALLBACKS = [
  { scale: 1.2, quality: 0.92 },
  { scale: 1.0, quality: 0.92 },
  { scale: 0.86, quality: 0.86 },
] as const;

export type PosterPlatform = 'moments' | 'xhs';

export const POSTER_PLATFORMS: PosterPlatform[] = ['moments', 'xhs'];

export const POSTER_PLATFORM_LABELS: Record<PosterPlatform, string> = {
  moments: '朋友圈带码',
  xhs: '小红书纯净',
};

export const POSTER_MAX_BYTES = MAX_BYTES;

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
  color: string = INK,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 12.5);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.5);
}

/** 原创极简同心光学镜片刻度（与 DOM 内联 SVG 同构） */
function drawEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const g = LENS_GEOMETRY;
  const s = size / g.size;
  ctx.save();
  ctx.translate(cx - g.cx * s, cy - g.cy * s);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = g.ringW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = g.innerRingW;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.innerRingR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const tick of lensTicks()) {
    ctx.lineWidth = tick.major ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(tick.x1, tick.y1);
    ctx.lineTo(tick.x2, tick.y2);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.lensR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.midR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.coreR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(g.axisNear, g.cy);
  ctx.lineTo(g.axisGap, g.cy);
  ctx.moveTo(g.axisEnd, g.cy);
  ctx.lineTo(g.axisOuter, g.cy);
  ctx.moveTo(g.cx, g.axisNear);
  ctx.lineTo(g.cx, g.axisGap);
  ctx.moveTo(g.cx, g.axisEnd);
  ctx.lineTo(g.cx, g.axisOuter);
  ctx.stroke();
  ctx.restore();
  for (const dot of g.cardinalDots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 朋友圈「品牌扫码区」：纯前端 Canvas 绘制的品牌扫码方块（非真实二维码，不依赖外链），
 * 三个定位角 + 确定性品牌模块 + 中心「工」字标。
 */
function drawBrandScanBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seed: string,
): void {
  const { grid, finder } = SCAN_BLOCK;
  roundedRect(ctx, x, y, size, size, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  roundedRect(ctx, x, y, size, size, 8);
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.stroke();

  const pad = Math.round(size * 0.11);
  const cell = (size - pad * 2) / grid;
  const inFinder = (r: number, c: number): boolean => {
    const zones = [
      { r0: 0, c0: 0 },
      { r0: 0, c0: grid - finder },
      { r0: grid - finder, c0: 0 },
    ];
    return zones.some((zone) => r >= zone.r0 && r < zone.r0 + finder && c >= zone.c0 && c < zone.c0 + finder);
  };
  const inCenter = (r: number, c: number): boolean => {
    const mid = Math.floor(grid / 2);
    return Math.abs(r - mid) <= 1 && Math.abs(c - mid) <= 1;
  };

  ctx.fillStyle = ACCENT;
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      const px = x + pad + c * cell;
      const py = y + pad + r * cell;
      if (inCenter(r, c)) continue;
      if (inFinder(r, c)) {
        const zoneR = r >= grid - finder ? grid - finder : 0;
        const zoneC = c >= grid - finder ? grid - finder : 0;
        const dr = r - zoneR;
        const dc = c - zoneC;
        const ring = dr === 0 || dr === finder - 1 || dc === 0 || dc === finder - 1;
        const core = dr === 1 && dc === 1;
        if (ring || core) ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
        continue;
      }
      const bit = hashInt(`${seed}:${r}:${c}`) % 100;
      if (bit < 46) ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
    }
  }

  const midSize = cell * 3;
  roundedRect(ctx, x + size / 2 - midSize / 2, y + size / 2 - midSize / 2, midSize, midSize, 4);
  ctx.fillStyle = CYAN;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(900, Math.round(midSize * 0.62));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('工', x + size / 2, y + size / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

export interface DecisionLensExportPayload {
  score: DecisionScore;
  date: string;
  /** 带 ?from= 打开并完成测试后才携带双人决策搭档合拍 */
  duo?: DecisionDuoPayload | null;
}

export function formatDecisionDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(
  score: DecisionScore,
  date: string,
  fromType?: DecisionTypeId | null,
): DecisionLensExportPayload {
  if (!fromType) return { score, date };
  const duo = getDuoMatch(score.typeId, fromType);
  return {
    score,
    date,
    duo: {
      other: getType(fromType),
      score: duo.score,
      label: duo.label,
      comment: duo.comment,
      tip: duo.tip,
    },
  };
}

export function exportBytesFromDataUrl(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const base64 = dataUrl.slice(comma + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function splitLegal(): [string, string] {
  const cut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  return [LEGAL_DISCLAIMER.slice(0, cut), LEGAL_DISCLAIMER.slice(cut)];
}

interface PosterLayout {
  height: number;
  bezelH: number;
  contentTop: number;
  ratioBase: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  rarityBase: number;
  rule1Y: number;
  scaleLabelBase: number;
  scaleBarY: number;
  scaleLegendBase: number;
  rule2Y: number;
  verdictLabelBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rule3Y: number;
  biasLabelBase: number;
  biasBase: number;
  checklistLines: string[];
  checklistFirstBase: number;
  rule4Y: number;
  buddyLabelBase: number;
  buddyLines: string[];
  buddyFirstBase: number;
  buddyBaseCount: number;
  rule5Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaBaseFoot: number;
  brandTop: number;
  brandBlock: number;
  brandHeight: number;
  panelH: number;
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: DecisionLensExportPayload,
  platform: PosterPlatform,
): PosterLayout {
  const { score, duo } = payload;
  const { type } = score;
  const bezelH = BEZEL_H;
  const contentTop = PANEL_INSET + bezelH + 34;
  const ratioBase = contentTop + 126;

  const titleSize = fitFontSize(ctx, type.title, CW - 120, 62, 40, (size) => serif(900, size));
  const titleBase = ratioBase + 74;
  const metaBase = titleBase + 32;
  const rarityBase = metaBase + 30;
  const rule1Y = rarityBase + 26;

  const scaleLabelBase = rule1Y + 34;
  const scaleBarY = scaleLabelBase + 16;
  const scaleLegendBase = scaleBarY + 40;
  const rule2Y = scaleLegendBase + 26;

  const verdictLabelBase = rule2Y + 34;
  ctx.font = serif(800, 26);
  const verdictLines = wrapLines(ctx, type.verdict, CW, 2);
  const verdictFirstBase = verdictLabelBase + 44;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 38;
  const rule3Y = verdictLastBase + 28;

  const biasLabelBase = rule3Y + 34;
  const biasBase = biasLabelBase + 34;
  ctx.font = font(600, 21);
  const checklistLines = wrapLines(ctx, type.checklist, CW, 2);
  const checklistFirstBase = biasBase + 34;
  const checklistLastBase = checklistFirstBase + (checklistLines.length - 1) * 32;
  const rule4Y = checklistLastBase + 26;

  const buddyLabelBase = rule4Y + 32;
  const buddy = buddyFor(score.typeId);
  const rival = rivalFor(score.typeId);
  const buddyText = `天选决策搭子：${buddy.type.title}（默契 ${buddy.score}% · ${buddy.label}） · 决策天敌：${rival.type.title}（${rival.score}% · ${rival.label}）`;
  ctx.font = font(600, 21);
  const buddyLines = wrapLines(ctx, buddyText, CW, 2);
  const extraDuoLines: string[] = [];
  if (duo) {
    ctx.font = font(700, 21);
    extraDuoLines.push(
      ...wrapLines(ctx, `双人决策搭档合拍：你 × ${duo.other.title} · 默契度 ${duo.score}%（${duo.label}）`, CW, 1),
    );
    ctx.font = font(600, 20);
    extraDuoLines.push(...wrapLines(ctx, `「${duo.comment}」`, CW, 1));
  }
  const buddyFirstBase = buddyLabelBase + 34;
  const allBuddyLines = [...buddyLines, ...extraDuoLines];
  const buddyLastBase = buddyFirstBase + (allBuddyLines.length - 1) * 32;
  const rule5Y = buddyLastBase + 26;

  const legalLines = splitLegal();
  const legalFirstBase = rule5Y + 30;
  const legalSecondBase = legalFirstBase + 22;
  const metaBaseFoot = legalSecondBase + 24;

  const brandTop = rule5Y + 24;
  const brandBlock = platform === 'moments' ? 88 : 0;
  const brandHeight = platform === 'moments' ? 88 + 20 + 18 : 24 + 22;
  const legalBottom = metaBaseFoot + 6;
  const brandBottom = brandTop + brandHeight;
  const panelH = Math.max(legalBottom, brandBottom) + 22 + PANEL_INSET;
  const height = Math.ceil((panelH + 20) / 2) * 2;

  return {
    height,
    bezelH,
    contentTop,
    ratioBase,
    titleBase,
    titleSize,
    metaBase,
    rarityBase,
    rule1Y,
    scaleLabelBase,
    scaleBarY,
    scaleLegendBase,
    rule2Y,
    verdictLabelBase,
    verdictLines,
    verdictFirstBase,
    rule3Y,
    biasLabelBase,
    biasBase,
    checklistLines,
    checklistFirstBase,
    rule4Y,
    buddyLabelBase,
    buddyLines: allBuddyLines,
    buddyFirstBase,
    buddyBaseCount: buddyLines.length,
    rule5Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaBaseFoot,
    brandTop,
    brandBlock,
    brandHeight,
    panelH,
  };
}

function paintPoster(
  ctx: CanvasRenderingContext2D,
  layout: PosterLayout,
  payload: DecisionLensExportPayload,
  platform: PosterPlatform,
): void {
  const { score, date } = payload;
  const { type, counts, intuitionPct, rationalPct, serial } = score;
  const px = PANEL_INSET;
  const py = PANEL_INSET;
  const pw = W - PANEL_INSET * 2;
  const ph = layout.panelH - PANEL_INSET * 2;

  // 外底
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // 光学报告纸卡
  roundedRect(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = PAPER;
  ctx.fill();
  roundedRect(ctx, px, py, pw, ph, 16);
  ctx.strokeStyle = '#D7E1EC';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 顶部深炭蓝标头
  ctx.save();
  roundedRect(ctx, px, py, pw, layout.bezelH, 16);
  ctx.clip();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(px, py, pw, layout.bezelH);
  ctx.restore();
  ctx.fillStyle = CYAN;
  ctx.fillRect(px, py + layout.bezelH - 3, pw, 3);

  // 标头：品牌 + 编号 + 日期
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = serif(900, 24);
  ctx.fillText('光学镜片校准报告卡', M, py + 36);
  ctx.fillStyle = CYAN;
  ctx.font = font(800, 13);
  trackedText(ctx, 'DECISION LENS SPEC · 第 20 号', M + 224, py + 34, 1.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = font(800, 13.5);
  ctx.fillText(`NO. ${serial} · ${date}`, R, py + 35);
  ctx.textAlign = 'left';

  // 抬头行
  ctx.textAlign = 'left';
  ctx.fillStyle = CYAN;
  ctx.font = font(800, 16);
  ctx.fillText('职场决策：直觉 vs 理性天平', M, layout.contentTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13.5);
  trackedText(ctx, `ISSUE 20 · ${type.model} · ${type.lensCode}`, R, layout.contentTop - 1, 1.4, 'right');

  // 视觉主角：超大直觉 / 理性配比
  const base = layout.ratioBase;
  let cursor = M;
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER;
  ctx.font = font(900, 22);
  ctx.fillText('直觉', cursor, base - 62);
  cursor += ctx.measureText('直觉').width + 10;
  ctx.fillStyle = AMBER;
  ctx.font = font(900, 94);
  const intText = String(intuitionPct);
  ctx.fillText(intText, cursor - 2, base);
  cursor += ctx.measureText(intText).width + 2;
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 26);
  ctx.fillText('%', cursor, base - 6);
  cursor += ctx.measureText('%').width + 14;
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 34);
  ctx.fillText('·', cursor, base - 34);
  cursor += ctx.measureText('·').width + 12;
  ctx.fillStyle = CYAN;
  ctx.font = font(900, 22);
  ctx.fillText('理性', cursor, base - 62);
  cursor += ctx.measureText('理性').width + 10;
  ctx.fillStyle = CYAN;
  ctx.font = font(900, 94);
  const ratText = String(rationalPct);
  ctx.fillText(ratText, cursor - 2, base);
  cursor += ctx.measureText(ratText).width + 2;
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 26);
  ctx.fillText('%', cursor, base - 6);

  // 人格称号
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = serif(900, layout.titleSize);
  ctx.fillText(type.title, M, layout.titleBase);
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 16);
  ctx.fillText(`${type.model} · ${type.en}`, M, layout.metaBase);

  // 稀有度占比
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 17);
  const rarityLabel = `稀有度 · ${formatRarity(type.id)}`;
  ctx.fillText(rarityLabel, M, layout.rarityBase);
  const rarityTextW = ctx.measureText(rarityLabel).width;
  const pctValue = rarityPercent(type.id);
  const lit = Math.max(1, Math.min(5, Math.round((25 - pctValue) / 1.6)));
  for (let i = 0; i < 5; i += 1) {
    const bx = M + rarityTextW + 18 + i * 16;
    const by = layout.rarityBase - 12;
    ctx.fillStyle = i < lit ? AMBER : 'rgba(100, 116, 139, 0.24)';
    ctx.fillRect(bx, by, 11, 11);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`${type.focus} · ${TYPE_ORDER.length} 种决策人格`, R, layout.rarityBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.rule1Y, '#CBD5E1');

  // 刻度分布：直觉拍板 / 双核权衡 / 理性拆解
  sectionLabel(ctx, '刻度分布', 'SCALE BREAKDOWN', layout.scaleLabelBase, INK);
  const barW = CW;
  const total = 6;
  const segments: Array<{ count: number; color: string; label: string }> = [
    { count: counts.intuition, color: AMBER, label: `直觉拍板 ${counts.intuition} 次` },
    { count: counts.dual, color: CYAN, label: `双核权衡 ${counts.dual} 次` },
    { count: counts.rational, color: ACCENT, label: `理性拆解 ${counts.rational} 次` },
  ];
  let segX = M;
  for (const seg of segments) {
    const segW = (seg.count / total) * barW;
    if (segW <= 0) continue;
    roundedRect(ctx, segX, layout.scaleBarY, Math.max(4, segW - 4), 12, 4);
    ctx.fillStyle = seg.color;
    ctx.fill();
    segX += segW;
  }
  let legendX = M;
  ctx.font = font(700, 15);
  for (const seg of segments) {
    ctx.fillStyle = seg.color;
    ctx.fillRect(legendX, layout.scaleLegendBase - 10, 9, 9);
    ctx.fillStyle = INK_SOFT;
    ctx.fillText(seg.label, legendX + 14, layout.scaleLegendBase);
    legendX += ctx.measureText(seg.label).width + 40;
  }

  hairline(ctx, layout.rule2Y, '#CBD5E1');

  // 镜片校准判词
  sectionLabel(ctx, '镜片校准判词', 'LENS VERDICT', layout.verdictLabelBase, CYAN);
  ctx.fillStyle = INK;
  ctx.font = serif(800, 26);
  layout.verdictLines.forEach((line, i) => ctx.fillText(line, M, layout.verdictFirstBase + i * 38));

  hairline(ctx, layout.rule3Y, '#CBD5E1');

  // 盲区预警 + 防偏差决策清单
  sectionLabel(ctx, '盲区预警 · 防偏差清单', 'BIAS CHECK', layout.biasLabelBase, AMBER);
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 21);
  ctx.fillText(`盲区：${type.blindSpot}`, M, layout.biasBase);
  ctx.fillStyle = INK;
  ctx.font = font(600, 21);
  layout.checklistLines.forEach((line, i) =>
    ctx.fillText(i === 0 ? `决策清单：${line}` : line, M, layout.checklistFirstBase + i * 32),
  );

  hairline(ctx, layout.rule4Y, '#CBD5E1');

  // 决策搭子 / 天敌 / 双人合拍
  sectionLabel(ctx, '天选决策搭子', 'BUDDY & RIVAL', layout.buddyLabelBase, CYAN);
  layout.buddyLines.forEach((line, i) => {
    const isDuoLine = i >= layout.buddyBaseCount;
    ctx.fillStyle = isDuoLine ? CYAN : INK;
    ctx.font = isDuoLine ? font(700, 20) : font(600, 21);
    ctx.fillText(line, M, layout.buddyFirstBase + i * 32);
  });

  hairline(ctx, layout.rule5Y, '#CBD5E1');

  // 页脚：免责声明 + 平台品牌区
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.font = font(600, 12.5);
  ctx.fillText(DECISION_BRAND_LINE, M, layout.metaBaseFoot);

  if (platform === 'moments') {
    const brandX = R - layout.brandBlock;
    drawBrandScanBlock(ctx, brandX, layout.brandTop, layout.brandBlock, `decision-lens:${type.id}`);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = font(800, 13);
    ctx.fillText('工位研究所 · 品牌扫码区', R, layout.brandTop + layout.brandBlock + 19);
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12);
    ctx.fillText(DECISION_BRAND_SHORT_URL, R, layout.brandTop + layout.brandBlock + 36);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = CYAN;
    ctx.font = font(800, 21);
    trackedText(ctx, DECISION_BRAND_SHORT_URL, R, layout.brandTop + 22, 0.6, 'right');
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12.5);
    ctx.fillText('小红书纯净版 · 工位研究所', R, layout.brandTop + 44);
  }

  // 同心光学镜片徽章（放在配比右侧留白）
  drawEmblem(ctx, R - 58, base - 40, 112, CYAN);
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 12.5);
  ctx.fillText(type.lensCode, R - 58, base + 34);
  ctx.textAlign = 'left';
}

export interface DecisionPosterExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  platform: PosterPlatform;
  scale: number;
  mime: 'image/png' | 'image/jpeg';
}

export async function createDecisionLensExport(
  payload: DecisionLensExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<DecisionPosterExport> {
  if (document.fonts?.ready) await document.fonts.ready;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload, platform);
  const suffix = platform === 'moments' ? '朋友圈带码' : '小红书纯净';

  let last: DecisionPosterExport | null = null;
  for (const scale of RENDER_SCALES) {
    const canvas = document.createElement('canvas');
    const width = Math.round(W * scale);
    const height = Math.round(layout.height * scale);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D 不可用');
    ctx.scale(scale, scale);
    paintPoster(ctx, layout, payload, platform);
    const dataUrl = canvas.toDataURL('image/png');
    const bytes = exportBytesFromDataUrl(dataUrl);
    last = {
      dataUrl,
      filename: `工位研究所-决策镜片校准报告卡-${payload.score.type.model}-${suffix}.png`,
      width,
      height,
      bytes,
      platform,
      scale,
      mime: 'image/png',
    };
    if (bytes <= MAX_BYTES) return last;
  }
  /* PNG 全部超限：回退到高清 JPEG（保持 1080 宽，质量 0.92 起逐档降低） */
  for (const step of JPEG_FALLBACKS) {
    const canvas = document.createElement('canvas');
    const width = Math.round(W * step.scale);
    const height = Math.round(layout.height * step.scale);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D 不可用');
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, width, height);
    ctx.scale(step.scale, step.scale);
    paintPoster(ctx, layout, payload, platform);
    const dataUrl = canvas.toDataURL('image/jpeg', step.quality);
    const bytes = exportBytesFromDataUrl(dataUrl);
    last = {
      dataUrl,
      filename: `工位研究所-决策镜片校准报告卡-${payload.score.type.model}-${suffix}.jpg`,
      width,
      height,
      bytes,
      platform,
      scale: step.scale,
      mime: 'image/jpeg',
    };
    if (bytes <= MAX_BYTES) return last;
  }
  if (!last) throw new Error('海报生成失败');
  return last;
}

export function buildDecisionCaption(payload: DecisionLensExportPayload): string {
  return buildDecisionLensCaption({ score: payload.score, duo: payload.duo ?? null });
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const DECISION_EXPORT_FIELDS = {
  width: W,
  bezelHeight: BEZEL_H,
  maxBytes: MAX_BYTES,
  platformLabels: POSTER_PLATFORM_LABELS,
  accent: ACCENT,
  cyan: CYAN,
  amber: AMBER,
  paper: PAPER,
  canvasBg: CANVAS_BG,
} as const;
