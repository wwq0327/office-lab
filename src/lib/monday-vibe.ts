import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, fitFontSize, hashInt, wrapLines } from './canvas-kit';
import {
  DIM_KEYS,
  DIM_LABELS,
  MONDAY_BRAND_LINE,
  MONDAY_BRAND_SHORT_URL,
  VIBE_ORDER,
  buddyFor,
  buildMondayVibeCaption,
  dimsPercent,
  formatRarity,
  getDuoMatch,
  getVibe,
  rarityPercent,
  rivalFor,
  type MondayDuoPayload,
  type VibeDimKey,
  type VibeId,
  type VibeScore,
} from './monday-vibe-core';
import { EMBLEM_GEOMETRY, MONDAY_PALETTE, SCAN_BLOCK } from './monday-vibe-art';

const {
  accent: ACCENT,
  neon: NEON,
  amber: AMBER,
  screen: SCREEN,
  panel: PANEL,
  screenInk: SCREEN_INK,
  screenMuted: SCREEN_MUTED,
  rule: RULE,
  canvasBg: CANVAS_BG,
} = MONDAY_PALETTE;

const W = 900;
const M = 58;
const R = W - M;
const CW = R - M;
const PANEL_INSET = 16;
const BEZEL_H = 52;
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
  color: string = SCREEN_INK,
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(700, 12.5);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.5);
}

/** 原创极简复古 CRT 显示器 / 电源徽章（与 DOM 内联 SVG 同构） */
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
  ctx.lineWidth = 3;
  roundedRect(ctx, g.body.x, g.body.y, g.body.w, g.body.h, g.body.rx);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1.6;
  roundedRect(ctx, g.screen.x, g.screen.y, g.screen.w, g.screen.h, g.screen.rx);
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 2.4;
  for (const line of g.promptLines) {
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  }
  ctx.fillStyle = NEON;
  ctx.fillRect(g.led.x, g.led.y, g.led.size, g.led.size);
  ctx.fillStyle = color;
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(g.stand.x1, g.stand.y1);
  ctx.lineTo(g.stand.x2, g.stand.y2);
  ctx.moveTo(g.standB.x1, g.standB.y1);
  ctx.lineTo(g.standB.x2, g.standB.y2);
  ctx.stroke();
  ctx.restore();
  roundedRect(ctx, g.base.x, g.base.y, g.base.w, g.base.h, g.base.rx);
  ctx.fill();
  for (const dot of g.dots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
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
  ctx.fillStyle = '#F3F6FC';
  ctx.fill();
  roundedRect(ctx, x, y, size, size, 8);
  ctx.strokeStyle = NEON;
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

  ctx.fillStyle = '#0B1B36';
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      const px = x + pad + c * cell;
      const py = y + pad + r * cell;
      if (inCenter(r, c)) continue;
      if (inFinder(r, c)) {
        // 3×3 定位角：外圈 + 中心实心方块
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

  // 中心品牌字标
  const midSize = cell * 3;
  roundedRect(ctx, x + size / 2 - midSize / 2, y + size / 2 - midSize / 2, midSize, midSize, 4);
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

export interface MondayVibeExportPayload {
  score: VibeScore;
  date: string;
  /** 带 ?from= 打开并完成测试后才携带双人开机合拍 */
  duo?: MondayDuoPayload | null;
}

export function formatMondayDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(
  score: VibeScore,
  date: string,
  fromVibe?: VibeId | null,
): MondayVibeExportPayload {
  if (!fromVibe) return { score, date };
  const duo = getDuoMatch(score.vibeId, fromVibe);
  return {
    score,
    date,
    duo: {
      other: getVibe(fromVibe),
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
  scoreBase: number;
  titleBase: number;
  titleSize: number;
  rarityBase: number;
  rule1Y: number;
  dimsLabelBase: number;
  dimsNameBase: number;
  dimsValBase: number;
  dimsBarY: number;
  rule2Y: number;
  verdictLabelBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rule3Y: number;
  slackLabelBase: number;
  slackLines: string[];
  slackFirstBase: number;
  slackBoxTop: number;
  slackBoxBottom: number;
  rule4Y: number;
  buddyLabelBase: number;
  buddyLines: string[];
  buddyFirstBase: number;
  rule5Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaBase: number;
  buddyBaseCount: number;
  brandTop: number;
  brandBlock: number;
  brandHeight: number;
  panelH: number;
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: MondayVibeExportPayload,
  platform: PosterPlatform,
): PosterLayout {
  const { score, duo } = payload;
  const { vibe } = score;
  const bezelH = BEZEL_H;
  const contentTop = PANEL_INSET + bezelH + 40;

  ctx.font = font(900, 116);
  const scoreBase = contentTop + 142;
  const titleSize = fitFontSize(ctx, vibe.title, CW, 62, 40, (size) => serif(900, size));
  const titleBase = scoreBase + 64;
  const rarityBase = titleBase + 34;
  const rule1Y = rarityBase + 26;

  const dimsLabelBase = rule1Y + 34;
  const dimsNameBase = dimsLabelBase + 30;
  const dimsValBase = dimsNameBase + 44;
  const dimsBarY = dimsValBase + 12;
  const rule2Y = dimsBarY + 28;

  const verdictLabelBase = rule2Y + 34;
  ctx.font = serif(800, 26);
  const verdictLines = wrapLines(ctx, vibe.verdict, CW, 2);
  const verdictFirstBase = verdictLabelBase + 44;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 38;
  const rule3Y = verdictLastBase + 28;

  const slackLabelBase = rule3Y + 34;
  const slackText = vibe.luckySlack;
  ctx.font = font(600, 22);
  const slackLines = wrapLines(ctx, slackText, CW - 40, 2);
  const slackBoxTop = slackLabelBase + 14;
  const slackFirstBase = slackBoxTop + 34;
  const slackBoxBottom = slackFirstBase + (slackLines.length - 1) * 34 + 18;
  const rule4Y = slackBoxBottom + 26;

  const buddyLabelBase = rule4Y + 32;
  const buddy = buddyFor(score.vibeId);
  const rival = rivalFor(score.vibeId);
  const buddyText = `天选开机搭子：${buddy.vibe.title}（合拍默契 ${buddy.score}%） · 周一磨人天敌：${rival.vibe.title}（${rival.score}%）`;
  ctx.font = font(600, 21);
  const buddyLines = wrapLines(ctx, buddyText, CW, 2);
  const extraDuoLines: string[] = [];
  if (duo) {
    ctx.font = font(700, 21);
    extraDuoLines.push(...wrapLines(ctx, `双人开机合拍：你 × ${duo.other.title} · 默契度 ${duo.score}%（${duo.label}）`, CW, 1));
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
  const metaBase = legalSecondBase + 24;

  const brandBlock = platform === 'moments' ? 88 : 0;
  const brandHeight = platform === 'moments' ? 88 + 20 + 18 : 24 + 22;
  const brandTop = rule5Y + 24;
  const legalBottom = metaBase + 6;
  const brandBottom = brandTop + brandHeight;
  const panelH = Math.max(legalBottom, brandBottom) + 22 + PANEL_INSET;
  const height = Math.ceil((panelH + 20) / 2) * 2;

  return {
    height,
    bezelH,
    contentTop,
    scoreBase,
    titleBase,
    titleSize,
    rarityBase,
    rule1Y,
    dimsLabelBase,
    dimsNameBase,
    dimsValBase,
    dimsBarY,
    rule2Y,
    verdictLabelBase,
    verdictLines,
    verdictFirstBase,
    rule3Y,
    slackLabelBase,
    slackLines,
    slackFirstBase,
    slackBoxTop,
    slackBoxBottom,
    rule4Y,
    buddyLabelBase,
    buddyLines: allBuddyLines,
    buddyFirstBase,
    rule5Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaBase,
    buddyBaseCount: buddyLines.length,
    brandTop,
    brandBlock,
    brandHeight,
    panelH,
  };
}

function paintPoster(
  ctx: CanvasRenderingContext2D,
  layout: PosterLayout,
  payload: MondayVibeExportPayload,
  platform: PosterPlatform,
): void {
  const { score, date } = payload;
  const { vibe, dims, serial } = score;
  const pct = dimsPercent(dims);
  const px = PANEL_INSET;
  const py = PANEL_INSET;
  const pw = W - PANEL_INSET * 2;
  const ph = layout.panelH - PANEL_INSET * 2;

  // 外底
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // CRT 自检屏幕
  roundedRect(ctx, px, py, pw, ph, 14);
  ctx.fillStyle = SCREEN;
  ctx.fill();
  roundedRect(ctx, px, py, pw, ph, 14);
  ctx.strokeStyle = '#2B4C86';
  ctx.lineWidth = 2;
  ctx.stroke();
  // 屏幕内细线
  roundedRect(ctx, px + 6, py + 6, pw - 12, ph - 12, 10);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 顶部 BIOS 状态条
  ctx.save();
  roundedRect(ctx, px, py, pw, layout.bezelH, 14);
  ctx.clip();
  ctx.fillStyle = PANEL;
  ctx.fillRect(px, py, pw, layout.bezelH);
  ctx.restore();
  ctx.fillStyle = 'rgba(59, 130, 246, 0.34)';
  ctx.fillRect(px, py + layout.bezelH - 1.5, pw, 1.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = NEON;
  ctx.font = font(900, 17);
  const brandText = 'WEIGONG BIOS v18.0';
  trackedText(ctx, brandText, M, py + 33, 1.8);
  const brandW = ctx.measureText(brandText).width + 1.8 * brandText.length;

  // 右侧开机日志（右对齐），先量宽度，保证不与左侧品牌 / 中间副标题重叠
  ctx.textAlign = 'right';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(800, 14);
  const logText = `BOOT LOG ${serial} · ${date}`;
  ctx.fillText(logText, R, py + 33);
  const logW = ctx.measureText(logText).width;

  // 中间副标题：仅在左右两侧留白足够时绘制
  ctx.textAlign = 'left';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(700, 13.5);
  const subText = '周一早高峰 · POST BOOT SCREEN';
  const subTrack = 1.2;
  const subW = ctx.measureText(subText).width + subTrack * subText.length;
  const subX = M + brandW + 26;
  if (subX + subW <= R - logW - 30) {
    trackedText(ctx, subText, subX, py + 33, subTrack);
  }
  // 日志前的小电源灯（紧贴日志左侧，不压文字）
  ctx.fillStyle = NEON;
  ctx.fillRect(R - logW - 18, py + 14, 8, 8);

  // 抬头行
  ctx.textAlign = 'left';
  ctx.fillStyle = SCREEN_INK;
  ctx.font = serif(900, 28);
  ctx.fillText('周一早晨开机体检', M, layout.contentTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(700, 13.5);
  trackedText(ctx, `ISSUE 18 · ${vibe.model}`, R, layout.contentTop - 2, 1.6, 'right');

  // 视觉主角：超大开机评分 + 超大开机状态
  ctx.textAlign = 'left';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(800, 15);
  ctx.fillText('周一开机评分 / BOOT SCORE', M, layout.scoreBase - 104);

  ctx.fillStyle = NEON;
  ctx.font = font(900, 116);
  const scoreText = String(score.score);
  ctx.fillText(scoreText, M - 3, layout.scoreBase);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(800, 26);
  ctx.fillText('/ 100', M + scoreWidth + 6, layout.scoreBase - 6);

  // 状态徽标（右上）
  const isWarn = vibe.id === 'bluescreen' || vibe.id === 'sunday' || vibe.id === 'offline';
  const badgeColor = isWarn ? AMBER : NEON;
  ctx.font = font(900, 16);
  const badgeText = vibe.postCode;
  const badgeW = ctx.measureText(badgeText).width + 32;
  roundedRect(ctx, R - badgeW, layout.scoreBase - 106, badgeW, 32, 6);
  ctx.fillStyle = 'rgba(8, 17, 34, 0.6)';
  ctx.fill();
  roundedRect(ctx, R - badgeW, layout.scoreBase - 106, badgeW, 32, 6);
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = badgeColor;
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, R - badgeW / 2, layout.scoreBase - 85);
  ctx.textAlign = 'right';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`${vibe.model} · ${vibe.en}`, R, layout.titleBase - 14);

  ctx.textAlign = 'left';
  ctx.fillStyle = SCREEN_INK;
  ctx.font = serif(900, layout.titleSize);
  ctx.fillText(vibe.title, M, layout.titleBase);

  // 稀有度占比
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 17);
  ctx.fillText(`稀有度 · ${formatRarity(vibe.id)}`, M, layout.rarityBase);
  const rarityTextW = ctx.measureText(`稀有度 · ${formatRarity(vibe.id)}`).width;
  // 5 格稀有度刻度：占比越低亮得越多
  const pctValue = rarityPercent(vibe.id);
  const lit = Math.max(1, Math.min(5, Math.round((25 - pctValue) / 1.6)));
  for (let i = 0; i < 5; i += 1) {
    const bx = M + rarityTextW + 18 + i * 16;
    const by = layout.rarityBase - 12;
    ctx.fillStyle = i < lit ? AMBER : 'rgba(147, 167, 199, 0.24)';
    ctx.fillRect(bx, by, 11, 11);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`ISSUE 18 / ${VIBE_ORDER.length} STATES`, R, layout.rarityBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.rule1Y, 'rgba(59, 130, 246, 0.34)');

  // 四维 POST 自检读数
  sectionLabel(ctx, 'POST 自检读数', 'HARDWARE CHECK', layout.dimsLabelBase, NEON);
  const colW = CW / DIM_KEYS.length;
  DIM_KEYS.forEach((key: VibeDimKey, i) => {
    const x = M + colW * i;
    ctx.textAlign = 'left';
    ctx.fillStyle = SCREEN_MUTED;
    ctx.font = font(700, 15);
    ctx.fillText(DIM_LABELS[key], x, layout.dimsNameBase);
    ctx.fillStyle = SCREEN_INK;
    ctx.font = font(900, 36);
    ctx.fillText(String(pct[key]), x, layout.dimsValBase);
    const barW = Math.round(colW - 26);
    roundedRect(ctx, x, layout.dimsBarY, barW, 5, 2.5);
    ctx.fillStyle = 'rgba(147, 167, 199, 0.22)';
    ctx.fill();
    roundedRect(ctx, x, layout.dimsBarY, Math.max(5, Math.round((barW * pct[key]) / 100)), 5, 2.5);
    ctx.fillStyle = key === 'inertia' || key === 'caffeine' ? AMBER : NEON;
    ctx.fill();
  });

  hairline(ctx, layout.rule2Y, 'rgba(59, 130, 246, 0.34)');

  // 开机自检判词
  sectionLabel(ctx, '开机自检判词', 'BIOS DIAGNOSIS', layout.verdictLabelBase, NEON);
  ctx.fillStyle = SCREEN_INK;
  ctx.font = serif(800, 26);
  layout.verdictLines.forEach((line, i) => ctx.fillText(line, M, layout.verdictFirstBase + i * 38));

  hairline(ctx, layout.rule3Y, 'rgba(59, 130, 246, 0.34)');

  // 本周幸运摸鱼提示
  sectionLabel(ctx, '本周幸运摸鱼提示', 'LUCKY SLACK', layout.slackLabelBase, AMBER);
  ctx.save();
  roundedRect(ctx, M, layout.slackBoxTop, CW, layout.slackBoxBottom - layout.slackBoxTop, 4);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
  ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.fillRect(M, layout.slackBoxTop, 4, layout.slackBoxBottom - layout.slackBoxTop);
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.font = font(700, 22);
  layout.slackLines.forEach((line, i) => {
    ctx.fillText(i === 0 ? `> ${line}` : `  ${line}`, M + 20, layout.slackFirstBase + i * 34);
  });

  hairline(ctx, layout.rule4Y, 'rgba(59, 130, 246, 0.34)');

  // 搭子 / 天敌 / 双人合拍
  sectionLabel(ctx, '天选开机搭子', 'BUDDY & RIVAL', layout.buddyLabelBase, NEON);
  layout.buddyLines.forEach((line, i) => {
    const isDuoLine = i >= layout.buddyBaseCount;
    ctx.fillStyle = isDuoLine ? AMBER : SCREEN_INK;
    ctx.font = isDuoLine ? font(700, 20) : font(600, 21);
    ctx.fillText(line, M, layout.buddyFirstBase + i * 32);
  });

  hairline(ctx, layout.rule5Y, 'rgba(59, 130, 246, 0.34)');

  // 页脚：免责声明 + 平台品牌区
  const brandX = R - layout.brandBlock;
  ctx.textAlign = 'left';
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(600, 13.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.fillStyle = SCREEN_MUTED;
  ctx.font = font(600, 12.5);
  ctx.fillText(MONDAY_BRAND_LINE, M, layout.metaBase);

  if (platform === 'moments') {
    drawBrandScanBlock(ctx, brandX, layout.brandTop, layout.brandBlock, `monday-vibe:${vibe.id}`);
    ctx.textAlign = 'right';
    ctx.fillStyle = SCREEN_INK;
    ctx.font = font(800, 13);
    ctx.fillText('工位研究所 · 品牌扫码区', R, layout.brandTop + layout.brandBlock + 19);
    ctx.fillStyle = SCREEN_MUTED;
    ctx.font = font(600, 12);
    ctx.fillText(MONDAY_BRAND_SHORT_URL, R, layout.brandTop + layout.brandBlock + 36);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = NEON;
    ctx.font = font(800, 21);
    trackedText(ctx, MONDAY_BRAND_SHORT_URL, R, layout.brandTop + 22, 0.6, 'right');
    ctx.fillStyle = SCREEN_MUTED;
    ctx.font = font(600, 12.5);
    ctx.fillText('小红书纯净版 · 工位研究所', R, layout.brandTop + 44);
  }

  // 复古显示器徽章：与 DOM 自检单同构，放在右上状态徽标下方、超大称号右侧的留白处
  drawEmblem(ctx, R - 38, layout.scoreBase - 30, 72, NEON);
}

export interface MondayPosterExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  platform: PosterPlatform;
  scale: number;
  mime: 'image/png' | 'image/jpeg';
}

export async function createMondayVibeExport(
  payload: MondayVibeExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<MondayPosterExport> {
  if (document.fonts?.ready) await document.fonts.ready;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload, platform);

  let last: MondayPosterExport | null = null;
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
    const suffix = platform === 'moments' ? '朋友圈带码' : '小红书纯净';
    last = {
      dataUrl,
      filename: `工位研究所-周一开机自检单-${payload.score.vibe.model}-${suffix}.png`,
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
  const suffix = platform === 'moments' ? '朋友圈带码' : '小红书纯净';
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
      filename: `工位研究所-周一开机自检单-${payload.score.vibe.model}-${suffix}.jpg`,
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

export function buildMondayCaption(payload: MondayVibeExportPayload): string {
  return buildMondayVibeCaption({ score: payload.score, duo: payload.duo ?? null });
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const MONDAY_EXPORT_FIELDS = {
  width: W,
  bezelHeight: BEZEL_H,
  maxBytes: MAX_BYTES,
  platformLabels: POSTER_PLATFORM_LABELS,
  accent: ACCENT,
  neon: NEON,
  amber: AMBER,
  screen: SCREEN,
  canvasBg: CANVAS_BG,
} as const;