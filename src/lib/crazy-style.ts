import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, fitFontSize, hashInt, wrapLines } from './canvas-kit';
import {
  CRAZY_BRAND_LINE,
  CRAZY_BRAND_SHORT_URL,
  DUO_MATCHES,
  SCHOOL_ORDER,
  buddyFor,
  buildCrazyStyleCaption,
  formatRarity,
  getDuoMatch,
  getSchool,
  rarityPercent,
  rivalFor,
  type CrazyDuoPayload,
  type CrazyScore,
  type SchoolId,
} from './crazy-style-core';
import { CRAZY_PALETTE, EMBLEM_GEOMETRY, SCAN_BLOCK } from './crazy-style-art';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  accentSoft: ACCENT_SOFT,
  ink: INK,
  inkSoft: INK_SOFT,
  paper: PAPER,
  canvasBg: CANVAS_BG,
  rule: RULE,
  muted: MUTED,
} = CRAZY_PALETTE;

const W = 900;
const M = 58;
const R = W - M;
const CW = R - M;
const FRAME = 18;
const BEZEL_H = 54;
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
  enColor: string = MUTED,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  const width = trackedText(ctx, label, M, baseline, 0.6);
  ctx.fillStyle = enColor;
  ctx.font = font(700, 12.5);
  trackedText(ctx, en, M + width + 14, baseline - 1, 1.5);
}

/** 原创极简书签刊物印章（与 DOM 内联 SVG 同构） */
function drawEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const g = EMBLEM_GEOMETRY;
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

  // 书签丝带（底部 V 形缺口）
  const r = g.ribbon;
  ctx.beginPath();
  ctx.moveTo(r.left, r.top);
  ctx.lineTo(r.right, r.top);
  ctx.lineTo(r.right, r.bottom);
  ctx.lineTo(r.notchX, r.notchTip);
  ctx.lineTo(r.left, r.bottom);
  ctx.closePath();
  ctx.fill();

  // 丝带压纹
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2;
  for (const line of g.ribbonLines) {
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  }

  // 两侧星芒
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  for (const spark of g.sparks) {
    ctx.beginPath();
    ctx.moveTo(spark.x - spark.arm, spark.y);
    ctx.lineTo(spark.x + spark.arm, spark.y);
    ctx.moveTo(spark.x, spark.y - spark.arm);
    ctx.lineTo(spark.x, spark.y + spark.arm);
    ctx.stroke();
  }

  // 底部三点
  ctx.fillStyle = color;
  for (const dot of g.dots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 朋友圈「品牌扫码区」：纯前端 Canvas 绘制的品牌扫码方块（非真实二维码，不依赖外链），
 * 三个定位角 + 确定性品牌模块 + 中心「工」字标。
 */
function drawBrandScanBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: string): void {
  const { grid, finder } = SCAN_BLOCK;
  roundedRect(ctx, x, y, size, size, 6);
  ctx.fillStyle = PAPER;
  ctx.fill();
  roundedRect(ctx, x, y, size, size, 6);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.stroke();

  const pad = Math.round(size * 0.11);
  const cell = (size - pad * 2) / grid;
  const inFinder = (row: number, col: number): boolean => {
    const zones = [
      { r0: 0, c0: 0 },
      { r0: 0, c0: grid - finder },
      { r0: grid - finder, c0: 0 },
    ];
    return zones.some((zone) => row >= zone.r0 && row < zone.r0 + finder && col >= zone.c0 && col < zone.c0 + finder);
  };
  const inCenter = (row: number, col: number): boolean => {
    const mid = Math.floor(grid / 2);
    return Math.abs(row - mid) <= 1 && Math.abs(col - mid) <= 1;
  };

  ctx.fillStyle = INK;
  for (let row = 0; row < grid; row += 1) {
    for (let col = 0; col < grid; col += 1) {
      const px = x + pad + col * cell;
      const py = y + pad + row * cell;
      if (inCenter(row, col)) continue;
      if (inFinder(row, col)) {
        const zoneR = row >= grid - finder ? grid - finder : 0;
        const zoneC = col >= grid - finder ? grid - finder : 0;
        const dr = row - zoneR;
        const dc = col - zoneC;
        const ring = dr === 0 || dr === finder - 1 || dc === 0 || dc === finder - 1;
        const core = dr === 1 && dc === 1;
        if (ring || core) ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
        continue;
      }
      const bit = hashInt(`${seed}:${row}:${col}`) % 100;
      if (bit < 46) ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
    }
  }

  const midSize = cell * 3;
  roundedRect(ctx, x + size / 2 - midSize / 2, y + size / 2 - midSize / 2, midSize, midSize, 3);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(900, Math.round(midSize * 0.62));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('工', x + size / 2, y + size / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

export interface CrazyStyleExportPayload {
  score: CrazyScore;
  date: string;
  /** 带 ?from= 打开并完成测试后才携带双人发疯合拍 */
  duo?: CrazyDuoPayload | null;
}

export function formatCrazyDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(score: CrazyScore, date: string, fromSchool?: SchoolId | null): CrazyStyleExportPayload {
  if (!fromSchool) return { score, date };
  const duo = getDuoMatch(score.schoolId, fromSchool);
  return {
    score,
    date,
    duo: {
      other: getSchool(fromSchool),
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
  pageTop: number;
  pageBottom: number;
  bezelH: number;
  metaBase: number;
  rule0Y: number;
  scoreLabelBase: number;
  scoreBase: number;
  titleBase: number;
  titleSize: number;
  titleMetaBase: number;
  rarityBase: number;
  rule1Y: number;
  verdictLabelBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rule2Y: number;
  quoteLabelBase: number;
  quoteLines: string[];
  quoteBoxTop: number;
  quoteFirstBase: number;
  quoteAttrBase: number;
  quoteSceneBase: number;
  quoteBoxBottom: number;
  rule3Y: number;
  buddyLabelBase: number;
  buddyLines: string[];
  buddyFirstBase: number;
  buddyBaseCount: number;
  rule4Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaLineBase: number;
  brandTop: number;
  brandBlock: number;
  brandHeight: number;
}

function computeLayout(ctx: CanvasRenderingContext2D, payload: CrazyStyleExportPayload, platform: PosterPlatform): PosterLayout {
  const { score, duo } = payload;
  const school = getSchool(score.schoolId);
  const pageTop = FRAME;
  const contentTop = pageTop + BEZEL_H + 46;

  const metaBase = contentTop;
  const rule0Y = metaBase + 18;
  const scoreLabelBase = rule0Y + 38;
  const scoreBase = scoreLabelBase + 128;
  const titleSize = fitFontSize(ctx, school.title, CW, 62, 40, (size) => serif(900, size));
  const titleBase = scoreBase + 66;
  const titleMetaBase = titleBase + 34;
  const rarityBase = titleMetaBase + 36;
  const rule1Y = rarityBase + 28;

  const verdictLabelBase = rule1Y + 36;
  ctx.font = serif(800, 26);
  const verdictLines = wrapLines(ctx, school.verdict, CW, 3);
  const verdictFirstBase = verdictLabelBase + 44;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 38;
  const rule2Y = verdictLastBase + 30;

  const quoteLabelBase = rule2Y + 36;
  const quoteInnerW = CW - 64;
  ctx.font = serif(900, 30);
  const quoteLines = wrapLines(ctx, school.quote, quoteInnerW, 3);
  const quoteBoxTop = quoteLabelBase + 20;
  const quoteFirstBase = quoteBoxTop + 48;
  const quoteLastBase = quoteFirstBase + (quoteLines.length - 1) * 44;
  const quoteAttrBase = quoteLastBase + 36;
  const quoteSceneBase = quoteAttrBase + 30;
  const quoteBoxBottom = quoteSceneBase + 22;
  const rule3Y = quoteBoxBottom + 28;

  const buddyLabelBase = rule3Y + 34;
  const buddy = buddyFor(score.schoolId);
  const rival = rivalFor(score.schoolId);
  const buddyText = `天选发疯搭子：${buddy.school.title}（合拍 ${buddy.score}%） · 职场静音天敌：${rival.school.title}（默契 ${rival.score}%）`;
  ctx.font = font(600, 21);
  const buddyBaseLines = wrapLines(ctx, buddyText, CW, 2);
  const duoLines: string[] = [];
  if (duo) {
    ctx.font = font(700, 21);
    duoLines.push(...wrapLines(ctx, `双人发疯合拍：${school.title} × ${duo.other.title} · ${duo.label} ${duo.score}%`, CW, 1));
    ctx.font = font(600, 20);
    duoLines.push(...wrapLines(ctx, `「${duo.comment}」`, CW, 1));
  }
  const buddyLines = [...buddyBaseLines, ...duoLines];
  const buddyFirstBase = buddyLabelBase + 36;
  const buddyLastBase = buddyFirstBase + (buddyLines.length - 1) * 32;
  const rule4Y = buddyLastBase + 28;

  const legalLines = splitLegal();
  const legalFirstBase = rule4Y + 32;
  const legalSecondBase = legalFirstBase + 22;
  const metaLineBase = legalSecondBase + 24;

  const brandBlock = platform === 'moments' ? 88 : 0;
  const brandHeight = platform === 'moments' ? 88 + 20 + 18 : 24 + 22;
  const brandTop = rule4Y + 24;
  const legalBottom = metaLineBase + 6;
  const brandBottom = brandTop + brandHeight;
  const pageBottom = Math.max(legalBottom, brandBottom) + 22;
  const height = Math.ceil((pageBottom + FRAME) / 2) * 2;

  return {
    height,
    pageTop,
    pageBottom,
    bezelH: BEZEL_H,
    metaBase,
    rule0Y,
    scoreLabelBase,
    scoreBase,
    titleBase,
    titleSize,
    titleMetaBase,
    rarityBase,
    rule1Y,
    verdictLabelBase,
    verdictLines,
    verdictFirstBase,
    rule2Y,
    quoteLabelBase,
    quoteLines,
    quoteBoxTop,
    quoteFirstBase,
    quoteAttrBase,
    quoteSceneBase,
    quoteBoxBottom,
    rule3Y,
    buddyLabelBase,
    buddyLines,
    buddyFirstBase,
    buddyBaseCount: buddyBaseLines.length,
    rule4Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaLineBase,
    brandTop,
    brandBlock,
    brandHeight,
  };
}

function paintPoster(
  ctx: CanvasRenderingContext2D,
  layout: PosterLayout,
  payload: CrazyStyleExportPayload,
  platform: PosterPlatform,
): void {
  const { score, date } = payload;
  const school = getSchool(score.schoolId);
  const { serial } = score;

  // 外底：暖米纸
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // 刊物内页：象牙纸 + 墨黑细框
  const pageH = layout.pageBottom - layout.pageTop;
  roundedRect(ctx, FRAME, layout.pageTop, W - FRAME * 2, pageH, 8);
  ctx.fillStyle = PAPER;
  ctx.fill();
  roundedRect(ctx, FRAME, layout.pageTop, W - FRAME * 2, pageH, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 刊头墨黑条
  ctx.save();
  roundedRect(ctx, FRAME, layout.pageTop, W - FRAME * 2, layout.bezelH, 8);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.fillRect(FRAME, layout.pageTop, W - FRAME * 2, layout.bezelH);
  ctx.restore();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(FRAME + 1, layout.pageTop + layout.bezelH - 4, W - FRAME * 2 - 2, 4);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PAPER;
  ctx.font = serif(900, 23);
  trackedText(ctx, '独立文学刊物 · 职场发疯语录', M, layout.pageTop + 35, 1.2);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = font(700, 13);
  trackedText(ctx, 'OFFICE CRAZY LITERATURE', M + 356, layout.pageTop + 34, 1.5);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDA4AF';
  ctx.font = font(800, 15);
  trackedText(ctx, 'ISSUE 19', R, layout.pageTop + 34, 1.8, 'right');

  // 期号行
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.font = font(800, 16);
  trackedText(ctx, '第 19 号 · 职场发疯文学体质鉴定', M, layout.metaBase, 0.6);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`NO. ${serial} · ${date}`, R, layout.metaBase);
  hairline(ctx, layout.rule0Y, INK);

  // 浓度分数 + 印章
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 15);
  trackedText(ctx, '发疯文学浓度', M, layout.scoreLabelBase, 1.2);
  const labelW = ctx.measureText('发疯文学浓度').width;
  ctx.fillStyle = '#A19A91';
  ctx.font = font(700, 12.5);
  trackedText(ctx, 'CRAZY LITERACY INDEX', M + labelW + 52, layout.scoreLabelBase - 1, 1.4);

  ctx.fillStyle = ACCENT;
  ctx.font = serif(900, 112);
  const scoreText = String(score.score);
  ctx.fillText(scoreText, M - 3, layout.scoreBase);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 26);
  ctx.fillText('/ 100', M + scoreWidth + 8, layout.scoreBase - 6);
  const slashWidth = ctx.measureText('/ 100').width;
  ctx.fillStyle = '#8A8178';
  ctx.font = font(700, 15);
  const powerText = `内心弹幕疯度 ${score.ventTotal} / 20 格`;
  ctx.fillText(powerText, M + scoreWidth + slashWidth + 28, layout.scoreBase - 8);

  drawEmblem(ctx, R - 46, layout.scoreBase - 52, 92, ACCENT);

  // 流派大标题
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = serif(900, layout.titleSize);
  ctx.fillText(school.title, M, layout.titleBase);

  // 型号 · 文学流派副标
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17);
  ctx.fillText(`${school.model} · ${school.schoolLabel}`, M, layout.titleMetaBase);

  // 稀有度占比 + 5 格刻度
  const rarityText = `稀有度 · ${formatRarity(school.id)}`;
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 17);
  ctx.fillText(rarityText, M, layout.rarityBase);
  const rarityW = ctx.measureText(rarityText).width;
  const lit = Math.max(1, Math.min(5, Math.round((25 - rarityPercent(school.id)) / 1.6)));
  for (let i = 0; i < 5; i += 1) {
    const bx = M + rarityW + 18 + i * 16;
    const by = layout.rarityBase - 12;
    ctx.fillStyle = i < lit ? ACCENT : 'rgba(24, 24, 27, 0.14)';
    ctx.fillRect(bx, by, 11, 11);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`ISSUE 19 / ${SCHOOL_ORDER.length} SCHOOLS`, R, layout.rarityBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.rule1Y, RULE);

  // 文学批注
  sectionLabel(ctx, '文学批注', "CRITIC'S NOTE", layout.verdictLabelBase, INK, MUTED);
  ctx.fillStyle = INK_SOFT;
  ctx.font = serif(800, 26);
  layout.verdictLines.forEach((line, i) => ctx.fillText(line, M, layout.verdictFirstBase + i * 38));

  hairline(ctx, layout.rule2Y, RULE);

  // 礼貌发疯金句（左侧绯红竖线 + 大引号）
  sectionLabel(ctx, '礼貌发疯金句 · 直接抄去发朋友圈', 'QUOTE OF THE ISSUE', layout.quoteLabelBase, ACCENT_INK, MUTED);
  const quoteBoxH = layout.quoteBoxBottom - layout.quoteBoxTop;
  roundedRect(ctx, M, layout.quoteBoxTop, CW, quoteBoxH, 4);
  ctx.fillStyle = ACCENT_SOFT;
  ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(M, layout.quoteBoxTop, 4, quoteBoxH);
  ctx.fillStyle = 'rgba(190, 18, 60, 0.42)';
  ctx.font = serif(900, 76);
  ctx.fillText('“', M + 16, layout.quoteFirstBase + 2);
  ctx.fillStyle = INK;
  ctx.font = serif(900, 30);
  layout.quoteLines.forEach((line, i) => ctx.fillText(line, M + 62, layout.quoteFirstBase + i * 44));
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 19);
  ctx.fillText(`—— ${school.title} · 口头禅${school.signature}`, M + 62, layout.quoteAttrBase);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16);
  ctx.fillText(`适合场景：${school.quoteScene}`, M + 62, layout.quoteSceneBase);

  hairline(ctx, layout.rule3Y, RULE);

  // 发疯搭子 / 静音天敌 / 双人合拍
  sectionLabel(ctx, '发疯搭子 & 静音天敌', 'BUDDY & RIVAL', layout.buddyLabelBase, INK, MUTED);
  layout.buddyLines.forEach((line, i) => {
    const isDuo = i >= layout.buddyBaseCount;
    ctx.fillStyle = isDuo ? ACCENT_INK : INK_SOFT;
    ctx.font = isDuo ? font(700, 20) : font(600, 21);
    ctx.fillText(line, M, layout.buddyFirstBase + i * 32);
  });

  hairline(ctx, layout.rule4Y, INK);

  // 页脚：免责声明 + 品牌区
  const brandX = R - layout.brandBlock;
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.fillStyle = '#8A8178';
  ctx.font = font(600, 12.5);
  ctx.fillText(CRAZY_BRAND_LINE, M, layout.metaLineBase);

  if (platform === 'moments') {
    drawBrandScanBlock(ctx, brandX, layout.brandTop, layout.brandBlock, `crazy-style:${school.id}`);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = font(800, 13);
    ctx.fillText('工位研究所 · 品牌扫码区', R, layout.brandTop + layout.brandBlock + 19);
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12);
    ctx.fillText(CRAZY_BRAND_SHORT_URL, R, layout.brandTop + layout.brandBlock + 36);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = ACCENT;
    ctx.font = font(800, 21);
    trackedText(ctx, CRAZY_BRAND_SHORT_URL, R, layout.brandTop + 22, 0.6, 'right');
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12.5);
    ctx.fillText('小红书纯净版 · 工位研究所', R, layout.brandTop + 44);
  }

}

export interface CrazyPosterExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  platform: PosterPlatform;
  scale: number;
  mime: 'image/png' | 'image/jpeg';
}

export async function createCrazyStyleExport(
  payload: CrazyStyleExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<CrazyPosterExport> {
  if (document.fonts?.ready) await document.fonts.ready;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload, platform);
  const school = getSchool(payload.score.schoolId);
  const suffix = platform === 'moments' ? '朋友圈带码' : '小红书纯净';

  let last: CrazyPosterExport | null = null;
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
      filename: `工位研究所-发疯文学书签卡-${school.model}-${suffix}.png`,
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
      filename: `工位研究所-发疯文学书签卡-${school.model}-${suffix}.jpg`,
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

export function buildCrazyCaption(payload: CrazyStyleExportPayload): string {
  return buildCrazyStyleCaption({ score: payload.score, duo: payload.duo ?? null });
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const CRAZY_EXPORT_FIELDS = {
  width: W,
  bezelHeight: BEZEL_H,
  maxBytes: MAX_BYTES,
  platformLabels: POSTER_PLATFORM_LABELS,
  platforms: POSTER_PLATFORMS,
  duoPairs: DUO_MATCHES.length,
  accent: ACCENT,
  ink: INK,
  paper: PAPER,
  canvasBg: CANVAS_BG,
} as const;