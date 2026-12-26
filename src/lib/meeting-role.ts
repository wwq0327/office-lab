import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, fitFontSize, hashInt, wrapLines } from './canvas-kit';
import {
  MEETING_BRAND_LINE,
  MEETING_BRAND_SHORT_URL,
  ROLE_ORDER,
  buddyFor,
  buildMeetingRoleCaption,
  formatRarity,
  getDuoMatch,
  getRole,
  rarityPercent,
  rivalFor,
  type MeetingDuoPayload,
  type MeetingScore,
  type RoleId,
} from './meeting-role-core';
import { MEETING_PALETTE, SCAN_BLOCK, SEAT_GEOMETRY } from './meeting-role-art';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  highlighter: MARKER,
  highlighterInk: MARKER_INK,
  paper: PAPER,
  ink: INK,
  muted: MUTED,
  rule: RULE,
  canvasBg: CANVAS_BG,
} = MEETING_PALETTE;

const W = 900;
const M = 58;
const R = W - M;
const CW = R - M;
const PANEL_INSET = 18;
const BEZEL_H = 60;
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

/** 原创极简会议桌席位标（与 DOM 内联 SVG 同构） */
function drawSeatEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const g = SEAT_GEOMETRY;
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
  ctx.lineWidth = 2.2;
  roundedRect(ctx, g.table.x, g.table.y, g.table.w, g.table.h, g.table.rx);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 1.5;
  for (const line of g.tableLines) {
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  }
  ctx.restore();
  for (const seat of g.seats) {
    roundedRect(ctx, seat.x, seat.y, seat.w, seat.h, 2.2);
    if (seat.hot) {
      ctx.fillStyle = MARKER;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.strokeStyle = MARKER;
  ctx.lineWidth = 3.2;
  for (const mark of g.marks) {
    ctx.beginPath();
    ctx.moveTo(mark.x1, mark.y1);
    ctx.lineTo(mark.x2, mark.y2);
    ctx.stroke();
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
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  roundedRect(ctx, x, y, size, size, 8);
  ctx.strokeStyle = ACCENT;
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

  ctx.fillStyle = INK;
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

export interface MeetingRoleExportPayload {
  score: MeetingScore;
  date: string;
  /** 带 ?from= 打开并完成测试后才携带双人同场开会合拍 */
  duo?: MeetingDuoPayload | null;
}

export function formatMeetingDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(
  score: MeetingScore,
  date: string,
  fromRole?: RoleId | null,
): MeetingRoleExportPayload {
  if (!fromRole) return { score, date };
  const duo = getDuoMatch(score.roleId, fromRole);
  return {
    score,
    date,
    duo: {
      other: getRole(fromRole),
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
  heroLabelBase: number;
  heroBase: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  signatureBase: number;
  rarityBase: number;
  rule1Y: number;
  verdictLabelBase: number;
  verdictLines: string[];
  verdictFirstBase: number;
  rule2Y: number;
  tipLabelBase: number;
  tipBoxTop: number;
  tipLines: string[];
  tipFirstBase: number;
  tipBoxBottom: number;
  rule3Y: number;
  buddyLabelBase: number;
  buddyLines: string[];
  buddyFirstBase: number;
  buddyBaseCount: number;
  rule4Y: number;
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
  payload: MeetingRoleExportPayload,
  platform: PosterPlatform,
): PosterLayout {
  const { score, duo } = payload;
  const { role } = score;
  const bezelH = BEZEL_H;
  const contentTop = PANEL_INSET + bezelH + 34;
  const heroLabelBase = contentTop + 34;
  const heroBase = heroLabelBase + 98;

  const titleSize = fitFontSize(ctx, role.title, CW - 126, 64, 40, (size) => serif(900, size));
  const titleBase = heroBase + 66;
  const metaBase = titleBase + 30;
  const signatureBase = metaBase + 27;
  const rarityBase = signatureBase + 28;
  const rule1Y = rarityBase + 24;

  const verdictLabelBase = rule1Y + 34;
  ctx.font = serif(700, 25);
  const verdictLines = wrapLines(ctx, role.verdict, CW, 3);
  const verdictFirstBase = verdictLabelBase + 44;
  const verdictLastBase = verdictFirstBase + (verdictLines.length - 1) * 37;
  const rule2Y = verdictLastBase + 26;

  const tipLabelBase = rule2Y + 34;
  ctx.font = font(600, 21);
  const tipText = role.tip.replace(/^防困锦囊：/, '');
  const tipLines = wrapLines(ctx, tipText, CW - 40, 2);
  const tipBoxTop = tipLabelBase + 14;
  const tipFirstBase = tipBoxTop + 34;
  const tipBoxBottom = tipFirstBase + (tipLines.length - 1) * 32 + 18;
  const rule3Y = tipBoxBottom + 26;

  const buddyLabelBase = rule3Y + 32;
  const buddy = buddyFor(score.roleId);
  const rival = rivalFor(score.roleId);
  const buddyText = `天选开会搭子：${buddy.role.title}（默契 ${buddy.score}% · ${buddy.label}） · 会议天敌：${rival.role.title}（${rival.score}% · ${rival.label}）`;
  ctx.font = font(600, 21);
  const buddyLines = wrapLines(ctx, buddyText, CW, 2);
  const extraDuoLines: string[] = [];
  if (duo) {
    ctx.font = font(700, 21);
    extraDuoLines.push(
      ...wrapLines(ctx, `双人同场开会合拍：你 × ${duo.other.title} · 默契度 ${duo.score}%（${duo.label}）`, CW, 1),
    );
    ctx.font = font(600, 20);
    extraDuoLines.push(...wrapLines(ctx, `「${duo.comment}」`, CW, 1));
  }
  const buddyFirstBase = buddyLabelBase + 34;
  const allBuddyLines = [...buddyLines, ...extraDuoLines];
  const buddyLastBase = buddyFirstBase + (allBuddyLines.length - 1) * 32;
  const rule4Y = buddyLastBase + 26;

  const legalLines = splitLegal();
  const legalFirstBase = rule4Y + 30;
  const legalSecondBase = legalFirstBase + 22;
  const metaBaseFoot = legalSecondBase + 24;

  const brandTop = rule4Y + 24;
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
    heroLabelBase,
    heroBase,
    titleBase,
    titleSize,
    metaBase,
    signatureBase,
    rarityBase,
    rule1Y,
    verdictLabelBase,
    verdictLines,
    verdictFirstBase,
    rule2Y,
    tipLabelBase,
    tipBoxTop,
    tipLines,
    tipFirstBase,
    tipBoxBottom,
    rule3Y,
    buddyLabelBase,
    buddyLines: allBuddyLines,
    buddyFirstBase,
    buddyBaseCount: buddyLines.length,
    rule4Y,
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
  payload: MeetingRoleExportPayload,
  platform: PosterPlatform,
): void {
  const { score, date } = payload;
  const { role, survivalRate, survivalLabel, serial } = score;
  const px = PANEL_INSET;
  const py = PANEL_INSET;
  const pw = W - PANEL_INSET * 2;
  const ph = layout.panelH - PANEL_INSET * 2;

  // 外底
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  // 暖纸席位卡
  roundedRect(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = PAPER;
  ctx.fill();
  roundedRect(ctx, px, py, pw, ph, 16);
  ctx.strokeStyle = '#DAD4C2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 顶部靛紫标头
  const grad = ctx.createLinearGradient(px, py, px + pw, py);
  grad.addColorStop(0, ACCENT_INK);
  grad.addColorStop(1, ACCENT);
  ctx.save();
  roundedRect(ctx, px, py, pw, layout.bezelH, 16);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, pw, layout.bezelH);
  ctx.restore();
  ctx.fillStyle = MARKER;
  ctx.fillRect(px, py + layout.bezelH - 4, pw, 4);

  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = serif(900, 24);
  ctx.fillText('会议纪要席位卡', M, py + 38);
  ctx.fillStyle = '#FDE68A';
  ctx.font = font(800, 13);
  trackedText(ctx, 'MEETING SEAT CARD · 第 21 号', M + 200, py + 36, 1.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#C7D2FE';
  ctx.font = font(800, 13.5);
  ctx.fillText(`NO. ${serial} · ${date}`, R, py + 37);
  ctx.textAlign = 'left';

  // 抬头行 + 徽标
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16);
  ctx.fillText('会议室存活角色图鉴', M, layout.contentTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13.5);
  trackedText(ctx, `ISSUE 21 · ${role.model} · ${role.seatCode}`, R, layout.contentTop - 1, 1.4, 'right');

  // 存活率大数字
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 15);
  ctx.fillText('会议存活率 / SURVIVAL RATE', M, layout.heroLabelBase);
  const rateText = String(survivalRate);
  ctx.fillStyle = ACCENT;
  ctx.font = font(900, 104);
  ctx.fillText(rateText, M - 3, layout.heroBase);
  const rateW = ctx.measureText(rateText).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(800, 27);
  ctx.fillText('%', M + rateW + 4, layout.heroBase - 6);

  // 存活状态徽标（右上）
  const badgeText = survivalLabel;
  ctx.font = font(900, 17);
  const badgeW = ctx.measureText(badgeText).width + 30;
  roundedRect(ctx, R - badgeW, layout.contentTop - 20, badgeW, 30, 5);
  ctx.fillStyle = '#FEF9C3';
  ctx.fill();
  roundedRect(ctx, R - badgeW, layout.contentTop - 20, badgeW, 30, 5);
  ctx.strokeStyle = MARKER;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = MARKER_INK;
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, R - badgeW / 2, layout.contentTop + 1);
  ctx.textAlign = 'left';

  // 角色称号
  ctx.fillStyle = INK;
  ctx.font = serif(900, layout.titleSize);
  ctx.fillText(role.title, M, layout.titleBase);
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 16);
  ctx.fillText(`${role.model} · ${role.en}`, M, layout.metaBase);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 17);
  ctx.fillText(`口头禅：${role.signature}`, M, layout.signatureBase);

  // 稀有度占比
  ctx.fillStyle = MARKER_INK;
  ctx.font = font(800, 17);
  const rarityLabel = `稀有度 · ${formatRarity(role.id)}`;
  ctx.fillText(rarityLabel, M, layout.rarityBase);
  const rarityTextW = ctx.measureText(rarityLabel).width;
  const pctValue = rarityPercent(role.id);
  const lit = Math.max(1, Math.min(5, Math.round((25 - pctValue) / 1.6)));
  for (let i = 0; i < 5; i += 1) {
    const bx = M + rarityTextW + 18 + i * 16;
    const by = layout.rarityBase - 12;
    ctx.fillStyle = i < lit ? MARKER : 'rgba(107, 104, 147, 0.24)';
    ctx.fillRect(bx, by, 11, 11);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14);
  ctx.fillText(`${role.belbin} · ${ROLE_ORDER.length} 种会议角色`, R, layout.rarityBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.rule1Y, '#E2DDCC');

  // 席位判词
  sectionLabel(ctx, '席位判词', 'SEAT VERDICT', layout.verdictLabelBase, ACCENT_INK);
  ctx.fillStyle = INK;
  ctx.font = serif(700, 25);
  layout.verdictLines.forEach((line, i) => ctx.fillText(line, M, layout.verdictFirstBase + i * 37));

  hairline(ctx, layout.rule2Y, '#E2DDCC');

  // 拉齐会防困小锦囊
  sectionLabel(ctx, '拉齐会防困小锦囊', 'ANTI-SLEEP TIP', layout.tipLabelBase, MARKER_INK);
  ctx.save();
  roundedRect(ctx, M, layout.tipBoxTop, CW, layout.tipBoxBottom - layout.tipBoxTop, 4);
  ctx.fillStyle = 'rgba(202, 138, 4, 0.14)';
  ctx.fill();
  ctx.fillStyle = MARKER;
  ctx.fillRect(M, layout.tipBoxTop, 4, layout.tipBoxBottom - layout.tipBoxTop);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = font(600, 21);
  layout.tipLines.forEach((line, i) => ctx.fillText(line, M + 20, layout.tipFirstBase + i * 32));

  hairline(ctx, layout.rule3Y, '#E2DDCC');

  // 开会搭子 / 天敌 / 双人合拍
  sectionLabel(ctx, '天选开会搭子', 'BUDDY & RIVAL', layout.buddyLabelBase, ACCENT_INK);
  layout.buddyLines.forEach((line, i) => {
    const isDuoLine = i >= layout.buddyBaseCount;
    ctx.fillStyle = isDuoLine ? ACCENT_INK : INK;
    ctx.font = isDuoLine ? font(700, 20) : font(600, 21);
    ctx.fillText(line, M, layout.buddyFirstBase + i * 32);
  });

  hairline(ctx, layout.rule4Y, '#E2DDCC');

  // 页脚：免责声明 + 平台品牌区
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 13.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);
  ctx.font = font(600, 12.5);
  ctx.fillText(MEETING_BRAND_LINE, M, layout.metaBaseFoot);

  if (platform === 'moments') {
    const brandX = R - layout.brandBlock;
    drawBrandScanBlock(ctx, brandX, layout.brandTop, layout.brandBlock, `meeting-role:${role.id}`);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = font(800, 13);
    ctx.fillText('工位研究所 · 品牌扫码区', R, layout.brandTop + layout.brandBlock + 19);
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12);
    ctx.fillText(MEETING_BRAND_SHORT_URL, R, layout.brandTop + layout.brandBlock + 36);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = ACCENT;
    ctx.font = font(800, 21);
    trackedText(ctx, MEETING_BRAND_SHORT_URL, R, layout.brandTop + 22, 0.6, 'right');
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 12.5);
    ctx.fillText('小红书纯净版 · 工位研究所', R, layout.brandTop + 44);
  }

  // 席位标徽章（放在存活率右侧留白）
  drawSeatEmblem(ctx, R - 58, layout.heroBase - 42, 114, ACCENT);
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 12.5);
  ctx.fillText(role.seatCode, R - 58, layout.heroBase + 34);
  ctx.textAlign = 'left';
}

export interface MeetingPosterExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  platform: PosterPlatform;
  scale: number;
  mime: 'image/png' | 'image/jpeg';
}

export async function createMeetingRoleExport(
  payload: MeetingRoleExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<MeetingPosterExport> {
  if (document.fonts?.ready) await document.fonts.ready;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload, platform);
  const suffix = platform === 'moments' ? '朋友圈带码' : '小红书纯净';

  let last: MeetingPosterExport | null = null;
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
      filename: `工位研究所-会议纪要席位卡-${payload.score.role.model}-${suffix}.png`,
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
      filename: `工位研究所-会议纪要席位卡-${payload.score.role.model}-${suffix}.jpg`,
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

export function buildMeetingCaption(payload: MeetingRoleExportPayload): string {
  return buildMeetingRoleCaption({ score: payload.score, duo: payload.duo ?? null });
}

/** 供校验脚本静态检查：核心配色与画布几何同源 */
export const MEETING_EXPORT_FIELDS = {
  width: W,
  bezelHeight: BEZEL_H,
  maxBytes: MAX_BYTES,
  platformLabels: POSTER_PLATFORM_LABELS,
  accent: ACCENT,
  highlighter: MARKER,
  paper: PAPER,
  ink: INK,
  canvasBg: CANVAS_BG,
} as const;
