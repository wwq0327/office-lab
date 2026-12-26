import { drawEmblem } from './emblems';
import { splitStampLines, statEntries, topStat, type BadgeLayout } from './badge-layouts';
import { STAT_LABELS, type MatchResult } from './quiz';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { badgeRarityPercent, type BadgeDuoTypeId } from './work-badge-duo';

const W = 900;
const H = 1456;
const BADGE_PATH_TOTAL_LABEL = '104.9 万';

const SERIF = '"Songti SC", "STSong", "Source Han Serif SC", "Noto Serif CJK SC", Georgia, serif';
const SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';

const INK = '#1E1D1A';
const INK_SOFT = '#3A3731';
const MUTED = '#6A655A';
const PAPER = '#F3EFE6';
const CARD = '#FDFBF6';
const LINE = '#DDD6C7';
const GRID_LINE = 'rgba(30, 29, 26, 0.22)';
const STAMP = '#C23B2B';
const GOLD = '#B98D3B';

const LAYOUT_FILE_LABEL: Record<BadgeLayout, string> = {
  editorial: '大字封面',
  spec: '精密铭牌',
  quote: '金句手账',
};

export interface ExportPayload {
  nickname: string;
  date: string;
  result: MatchResult;
  layout: BadgeLayout;
}

export type BadgeExport = PosterVariant;

function hashText(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function hashHex(text: string): string {
  return hashText(text).toString(16).toUpperCase().padStart(8, '0');
}

function mixHex(from: string, to: string, amount: number): string {
  const parse = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const a = parse(from);
  const b = parse(to);
  const mixed = a.map((value, index) => Math.round(value * (1 - amount) + b[index] * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of Array.from(text)) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const candidate = line + ch;
    const closing = '，。、；：？！）》」』）”'.includes(ch);
    if (ctx.measureText(candidate).width > maxWidth && line && !closing) {
      const lastChar = line.slice(-1);
      if ('（《「『【“'.includes(lastChar) && line.length > 1) {
        lines.push(line.slice(0, -1));
        line = lastChar + ch;
      } else {
        lines.push(line);
        line = ch;
      }
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  let tail = kept[maxLines - 1];
  while (tail.length > 1 && ctx.measureText(`${tail}…`).width > maxWidth) {
    tail = tail.slice(0, -1);
  }
  kept[maxLines - 1] = `${tail}…`;
  return kept;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontFor: (size: number) => string,
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontFor(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  seed: string,
  color: string,
): void {
  let state = hashText(seed) || 12345;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  ctx.fillStyle = color;
  let cursor = x;
  while (cursor < x + width - 4) {
    const barWidth = 2 + Math.floor(next() * 4);
    const gap = 2 + Math.floor(next() * 4);
    if (cursor + barWidth > x + width) break;
    ctx.fillRect(cursor, y, barWidth, height);
    cursor += barWidth + gap;
  }
}

function strokeLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string = LINE,
  width = 1.5,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawCenteredSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  fontSize: number,
  weight: number | string,
  family: string,
  color: string,
  spacing: number,
): void {
  ctx.save();
  ctx.font = `${weight} ${fontSize}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let cursor = centerX - total / 2;
  chars.forEach((ch, index) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[index] + spacing;
  });
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  options: { radius: number; dots: boolean; cardFill?: string },
): void {
  // Paper ground
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(106, 101, 90, 0.13)';
  for (let y = 18; y < H; y += 24) {
    for (let x = 18; x < W; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  let state = 20261225;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 950; i += 1) {
    ctx.fillStyle = `rgba(30, 29, 26, ${0.01 + rand() * 0.018})`;
    ctx.fillRect(rand() * W, rand() * H, 1.35, 1.35);
  }

  // Card
  ctx.save();
  ctx.shadowColor = 'rgba(30, 29, 26, 0.15)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = options.cardFill ?? CARD;
  ctx.beginPath();
  ctx.roundRect(46, 46, 808, 1364, options.radius);
  ctx.fill();
  ctx.restore();

  if (options.dots) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(46, 46, 808, 1364, options.radius);
    ctx.clip();
    ctx.fillStyle = 'rgba(106, 101, 90, 0.1)';
    for (let y = 64; y < 1410; y += 22) {
      for (let x = 64; x < 854; x += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(46, 46, 808, 1364, options.radius);
  ctx.stroke();

  // Paper footnote under the card
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(
    '工位研究所 · 打工人出厂设置 · wanqing.wang/office-lab/work-badge · 仅供自嘲娱乐',
    W / 2,
    1438,
    860,
  );
}

function drawSlot(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(390, 82, 120, 21, 10.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(30, 29, 26, 0.14)';
  ctx.beginPath();
  ctx.roundRect(396, 88, 108, 11, 5.5);
  ctx.fill();
  for (const rx of [338, 562]) {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(rx, 92.5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  personalityId: string,
  cx: number,
  cy: number,
  radius: number,
  emblemSize: number,
  accent: string,
  tint: string,
): void {
  ctx.save();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CARD;
  ctx.lineWidth = Math.max(3, radius * 0.11);
  ctx.beginPath();
  ctx.arc(cx, cy, radius - Math.max(1.5, radius * 0.055), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawEmblem(ctx, personalityId, cx - emblemSize / 2, cy - emblemSize / 2, emblemSize, accent, CARD);
}

function drawRoundStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  stampText: string,
): void {
  const [line1, line2] = splitStampLines(stampText);
  const longest = Math.max(Array.from(line1).length, Array.from(line2).length);
  const fontSize = longest >= 4 ? radius * 0.42 : radius * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-14 * Math.PI) / 180);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = 'rgba(253, 251, 246, 0.84)';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = STAMP;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = STAMP;
  ctx.font = `700 ${fontSize}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 0, -radius * 0.2, radius * 1.5);
  ctx.fillText(line2, 0, radius * 0.12, radius * 1.5);
  ctx.font = `700 ${Math.max(13, radius * 0.3)}px ${SANS}`;
  ctx.fillText('QC · PASS', 0, radius * 0.58, radius * 1.35);
  ctx.restore();
}

function drawSquareStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  stampText: string,
): void {
  const [line1, line2] = splitStampLines(stampText);
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-7 * Math.PI) / 180);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(251, 248, 241, 0.88)';
  ctx.fillRect(-half, -half, size, size);
  ctx.strokeStyle = STAMP;
  ctx.lineWidth = 4;
  ctx.strokeRect(-half, -half, size, size);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);
  ctx.fillStyle = STAMP;
  ctx.font = `700 24px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 0, -12, size - 26);
  ctx.fillText(line2, 0, 14, size - 26);
  ctx.font = `700 15px ${SANS}`;
  ctx.fillText('QC PASS', 0, 36);
  ctx.restore();
}

/* ==========================================================================
   Layout 1: editorial · 大字封面
   ========================================================================== */
function renderEditorial(ctx: CanvasRenderingContext2D, payload: ExportPayload): void {
  const { personality: p, stats, confidence } = payload.result;
  const accent = p.color;
  const tint = p.tint;
  const serial = hashHex(`${p.code}${payload.nickname}`);
  const dateDot = payload.date.replaceAll('-', '.');

  drawGround(ctx, { radius: 26, dots: true });
  drawSlot(ctx);

  // Masthead
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = `700 27px ${SANS}`;
  ctx.fillText('打工人出厂设置', 102, 148);
  ctx.fillStyle = MUTED;
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText('EMPLOYEE CERTIFICATE', 102, 176);

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = `700 26px ${SANS}`;
  ctx.fillText(p.code, 798, 148);
  ctx.fillStyle = STAMP;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText('检验合格 · 已签发', 798, 176);

  // Identity row (quiet) + avatar right
  drawAvatar(ctx, p.id, 756, 236, 44, 60, accent, tint);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText('持卡人 / CARDHOLDER', 102, 214);

  const nameSize = fitFontSize(ctx, payload.nickname, 520, 34, 22, (s) => `700 ${s}px ${SERIF}`);
  ctx.fillStyle = INK;
  ctx.font = `700 ${nameSize}px ${SERIF}`;
  ctx.fillText(payload.nickname, 102, 254, 560);

  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText(`${p.department} · ${p.rank}`, 102, 292, 600);

  // Hero title
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(102, 314, 46, 6, 3);
  ctx.fill();

  const titleSize = fitFontSize(ctx, p.title, 696, 68, 42, (s) => `700 ${s}px ${SERIF}`);
  ctx.fillStyle = INK;
  ctx.font = `700 ${titleSize}px ${SERIF}`;
  ctx.fillText(p.title, 100, 402, 704);

  ctx.fillStyle = MUTED;
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText(p.en, 102, 442);

  // Quote: accent bar + large serif
  let y = 464;
  strokeLine(ctx, 102, y, 798, y);
  y += 24;
  ctx.font = `700 39px ${SERIF}`;
  const qLines = wrapLines(ctx, `“${p.verdict}”`, 640, 3);
  const qLH = 54;
  const qH = qLines.length * qLH - 8;
  ctx.fillStyle = accent;
  ctx.fillRect(102, y, 7, qH);
  ctx.fillStyle = INK;
  ctx.font = `700 39px ${SERIF}`;
  qLines.forEach((line, index) => {
    ctx.fillText(line, 130, y + 38 + index * qLH);
  });
  y = y + qH + 28;

  // Specs: 2 x 2 large-number matrix
  strokeLine(ctx, 102, y, 798, y);
  y += 36;
  ctx.fillStyle = MUTED;
  ctx.font = `700 24px ${SANS}`;
  ctx.fillText('出厂参数 · SPECS', 102, y);
  const matrixTop = y + 12;
  const colX = [102, 456];
  const cellW = 320;
  STAT_LABELS.forEach((stat, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const top = matrixTop + row * 92;
    const cx = colX[col];
    const value = stats[stat.key];
    const valueText = String(value);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = `800 68px ${SANS}`;
    ctx.fillText(valueText, cx, top + 58);
    const valueWidth = ctx.measureText(valueText).width;
    ctx.fillStyle = MUTED;
    ctx.font = `650 24px ${SANS}`;
    ctx.fillText(stat.label, cx + valueWidth + 12, top + 56);
    ctx.fillStyle = '#E3DCCD';
    ctx.beginPath();
    ctx.roundRect(cx, top + 74, cellW, 4, 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(cx, top + 74, Math.max(8, (cellW * value) / 100), 4, 2);
    ctx.fill();
  });
  y = matrixTop + 92 + 78 + 16;
  strokeLine(ctx, 102, y, 798, y);
  y += 32;

  // HR note
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('HR 机密备注', 102, y);
  y += 38;
  ctx.fillStyle = INK;
  ctx.font = `500 30px ${SANS}`;
  const hrLines = wrapLines(ctx, p.hrNote, 696, 3);
  hrLines.forEach((line, index) => {
    ctx.fillText(line, 102, y + index * 42);
  });
  y += (hrLines.length - 1) * 42 + 26;
  strokeLine(ctx, 102, y, 798, y);
  y += 32;

  // Prescription
  ctx.fillStyle = STAMP;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('今日续航处方', 102, y);
  y += 38;
  ctx.fillStyle = INK;
  ctx.font = `500 30px ${SANS}`;
  const prLines = wrapLines(ctx, p.prescription, 696, 3);
  prLines.forEach((line, index) => {
    ctx.fillText(line, 102, y + index * 42);
  });
  y += (prLines.length - 1) * 42 + 26;
  strokeLine(ctx, 102, y, 798, y);
  y += 32;

  // Social radar: frameless two columns
  ctx.fillStyle = MUTED;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('天选搭子', 102, y);
  ctx.fillText('职场天敌', 456, y);
  y += 30;
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 25px ${SANS}`;
  const partnerLines = wrapLines(ctx, p.partner, 330, 3);
  const nemesisLines = wrapLines(ctx, p.nemesis, 330, 3);
  partnerLines.forEach((line, index) => {
    ctx.fillText(line, 102, y + index * 35);
  });
  nemesisLines.forEach((line, index) => {
    ctx.fillText(line, 456, y + index * 35);
  });
  const radarRows = Math.max(partnerLines.length, nemesisLines.length);
  y += (radarRows - 1) * 35 + 28;
  strokeLine(ctx, 102, y, 798, y);

  // Footer
  drawBarcode(ctx, 102, y + 18, 96, 36, `${p.code}-${payload.nickname}`, INK);
  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(`NO. ${serial}`, 102, y + 78);
  ctx.fillText(`签发 ${dateDot}`, 420, y + 38);
  ctx.fillText(`契合度 ${confidence}%`, 420, y + 72);

  drawRoundStamp(ctx, 756, Math.min(y + 70, 1336), 42, p.stampText);
}

/* ==========================================================================
   Layout 2: spec · 精密铭牌
   ========================================================================== */
function renderSpec(ctx: CanvasRenderingContext2D, payload: ExportPayload): void {
  const { personality: p, stats, confidence } = payload.result;
  const accent = p.color;
  const tint = p.tint;
  const serial = hashHex(`${p.code}${payload.nickname}`);
  const dateDot = payload.date.replaceAll('-', '.');

  drawGround(ctx, { radius: 8, dots: false, cardFill: '#FBF8F1' });
  drawSlot(ctx);

  // Top meta strip
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = `700 27px ${SANS}`;
  ctx.fillText('打工人出厂设置', 102, 148);
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = `700 25px ${SANS}`;
  ctx.fillText(p.code, 798, 148);
  strokeLine(ctx, 48, 166, 852, 166, INK, 1.5);

  // Dark reversed hero
  ctx.fillStyle = INK;
  ctx.fillRect(48, 166, 804, 168);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(253, 251, 246, 0.62)';
  ctx.font = `600 23px ${SANS}`;
  ctx.fillText('出厂人格 · MODEL', 102, 210);

  const titleSize = fitFontSize(ctx, p.title, 500, 54, 38, (s) => `700 ${s}px ${SERIF}`);
  ctx.fillStyle = CARD;
  ctx.font = `700 ${titleSize}px ${SERIF}`;
  ctx.fillText(p.title, 102, 272, 505);
  ctx.fillStyle = 'rgba(253, 251, 246, 0.6)';
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(p.en, 102, 306, 500);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F2DCAE';
  ctx.font = `800 74px ${SANS}`;
  ctx.fillText(`${confidence}%`, 798, 268);
  ctx.fillStyle = 'rgba(253, 251, 246, 0.72)';
  ctx.font = `600 23px ${SANS}`;
  ctx.fillText('契合度 · MATCH', 798, 306);

  // Identity / verdict grid
  const gridTop = 334;
  const gridBottom = 510;
  const splitX = 336;
  strokeLine(ctx, splitX, gridTop, splitX, gridBottom, GRID_LINE, 1.5);
  strokeLine(ctx, 48, gridBottom, 852, gridBottom, GRID_LINE, 1.5);

  drawAvatar(ctx, p.id, 110, 380, 28, 38, accent, tint);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText('持卡人', 150, 364);

  ctx.fillStyle = INK;
  ctx.font = `700 32px ${SERIF}`;
  if (ctx.measureText(payload.nickname).width <= 172) {
    ctx.fillText(payload.nickname, 150, 398);
  } else {
    ctx.font = `700 22px ${SERIF}`;
    const nameLines = wrapLines(ctx, payload.nickname, 172, 2);
    nameLines.forEach((line, index) => {
      ctx.fillText(line, 150, 394 + index * 27);
    });
  }

  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 23px ${SANS}`;
  const deptLines = wrapLines(ctx, `${p.department} · ${p.rank}`, 232, 2);
  deptLines.forEach((line, index) => {
    ctx.fillText(line, 78, 446 + index * 32);
  });

  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText('出厂判词 · VERDICT', 370, 362);
  ctx.fillStyle = INK;
  ctx.font = `700 31px ${SERIF}`;
  const qLines = wrapLines(ctx, `“${p.verdict}”`, 452, 3);
  qLines.forEach((line, index) => {
    ctx.fillText(line, 370, 404 + index * 43);
  });

  // Specs with 10-block scales
  ctx.fillStyle = MUTED;
  ctx.font = `700 24px ${SANS}`;
  ctx.fillText('出厂规格 · SPECIFICATIONS', 102, 541);
  strokeLine(ctx, 48, 554, 852, 554, LINE, 1.2);

  const statRowH = 54;
  STAT_LABELS.forEach((stat, index) => {
    const top = 554 + index * statRowH;
    const mid = top + statRowH / 2;
    if (index > 0) strokeLine(ctx, 48, top, 852, top, LINE, 1.2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.font = `700 27px ${SANS}`;
    ctx.fillText(stat.label, 102, mid);
    const filled = Math.max(1, Math.min(10, Math.round(stats[stat.key] / 10)));
    for (let block = 0; block < 10; block += 1) {
      ctx.fillStyle = block < filled ? accent : '#E6DFD1';
      ctx.fillRect(352 + block * 19, mid - 8, 15, 16);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = `800 32px ${SANS}`;
    ctx.fillText(String(stats[stat.key]), 798, mid + 1);
  });
  ctx.textBaseline = 'alphabetic';

  const rowsTop = 554 + 4 * statRowH;
  strokeLine(ctx, 48, rowsTop, 852, rowsTop, INK, 1.5);

  // Table rows: narrow label column (26%) + body
  const labelSplit = 102 + 181;
  const rowDefs: { label: string; value: string }[] = [
    { label: 'HR 机密备注', value: p.hrNote },
    { label: '今日续航处方', value: p.prescription },
    { label: '天选搭子', value: p.partner },
    { label: '职场天敌', value: p.nemesis },
  ];
  let rowY = rowsTop;
  rowDefs.forEach((row, index) => {
    const lines = wrapLines(ctx, row.value, 490, 3);
    const firstBaseline = rowY + 43;
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.font = `650 24px ${SANS}`;
    ctx.fillText(row.label, 102, firstBaseline - 4, 165);
    ctx.fillStyle = INK;
    ctx.font = `500 29px ${SANS}`;
    lines.forEach((line, lineIndex) => {
      ctx.fillText(line, 299, firstBaseline + lineIndex * 41);
    });
    const rowBottom = firstBaseline + (lines.length - 1) * 41 + 20;
    if (index < rowDefs.length - 1) {
      strokeLine(ctx, 48, rowBottom, 852, rowBottom, LINE, 1.2);
    }
    rowY = rowBottom;
  });
  strokeLine(ctx, labelSplit, rowsTop, labelSplit, rowY, GRID_LINE, 1.2);
  strokeLine(ctx, 48, rowY, 852, rowY, INK, 1.5);

  // Footer
  drawBarcode(ctx, 102, rowY + 22, 180, 42, `${p.code}-${payload.nickname}`, INK);
  ctx.fillStyle = MUTED;
  ctx.font = `600 23px ${SANS}`;
  ctx.fillText(`NO. ${serial}`, 102, rowY + 92);

  ctx.fillStyle = MUTED;
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText('签发日期', 336, rowY + 38);
  ctx.fillText('人格契合', 336, rowY + 68);
  ctx.fillText('档案编号', 336, rowY + 98);
  ctx.fillStyle = INK;
  ctx.font = `700 23px ${SANS}`;
  ctx.fillText(dateDot, 426, rowY + 38);
  ctx.fillText(`${confidence}%`, 426, rowY + 68);
  ctx.fillText(p.code, 426, rowY + 98);

  drawSquareStamp(ctx, 748, 1334, 112, p.stampText);
}

/* ==========================================================================
   Layout 3: quote · 金句手账
   ========================================================================== */
function renderQuote(ctx: CanvasRenderingContext2D, payload: ExportPayload): void {
  const { personality: p, confidence } = payload.result;
  const accent = p.color;
  const tint = p.tint;
  const accentDeep = mixHex(accent, INK, 0.24);
  const serial = hashHex(`${p.code}${payload.nickname}`);
  const dateDot = payload.date.replaceAll('-', '.');

  drawGround(ctx, { radius: 26, dots: true });
  drawSlot(ctx);

  // Masthead
  drawCenteredSpaced(ctx, `打工人出厂设置 · ${p.code}`, 450, 144, 22, 600, SANS, MUTED, 1.5);

  // Centered emblem with ring
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(450, 246, 66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(450, 180, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawAvatar(ctx, p.id, 450, 246, 50, 68, accent, tint);

  // Title with open tracking
  const titleSize = fitFontSize(ctx, p.title, 640, 54, 36, (s) => `700 ${s}px ${SERIF}`);
  const titleSpacing = titleSize >= 48 ? 6 : 4;
  drawCenteredSpaced(ctx, p.title, 450, 390, titleSize, 700, SERIF, INK, titleSpacing);
  drawCenteredSpaced(ctx, p.en, 450, 430, 23, 600, SANS, MUTED, 3);

  const identSize = fitFontSize(
    ctx,
    `${payload.nickname} · ${p.department} · ${p.rank}`,
    696,
    26,
    22,
    (s) => `500 ${s}px ${SANS}`,
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 ${identSize}px ${SANS}`;
  ctx.fillText(`${payload.nickname} · ${p.department} · ${p.rank}`, 450, 468, 700);

  // Quote stage: full-bleed tint band
  let y = 500;
  const quoteSizes = [38, 35, 32, 29];
  let qSize = quoteSizes[0];
  let qLines: string[] = [];
  for (const size of quoteSizes) {
    ctx.font = `700 ${size}px ${SERIF}`;
    const lines = wrapLines(ctx, `“${p.verdict}”`, 640, 9);
    qSize = size;
    qLines = lines;
    if (lines.length <= 2) break;
  }
  const qLH = Math.round(qSize * 1.38);
  const stageH = Math.max(150, qLines.length * qLH + 44);
  ctx.fillStyle = tint;
  ctx.fillRect(48, y, 804, stageH);
  ctx.fillStyle = INK;
  ctx.font = `700 ${qSize}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const firstCenterY = y + stageH / 2 - ((qLines.length - 1) * qLH) / 2;
  qLines.forEach((line, index) => {
    ctx.fillText(line, 450, firstCenterY + index * qLH);
  });
  ctx.textBaseline = 'alphabetic';
  y += stageH + 30;

  // Signature stat + three quiet stat columns
  const star = topStat(payload.result);
  const rest = statEntries(payload.result).filter((entry) => entry.index !== star.index);
  const numSize = 92;
  ctx.font = `800 ${numSize}px ${SANS}`;
  const numWidth = ctx.measureText(String(star.value)).width;
  ctx.font = `700 32px ${SANS}`;
  const labelWidth = ctx.measureText(star.label).width;
  ctx.font = `500 22px ${SANS}`;
  const subWidth = ctx.measureText('最高分项 · 招牌指标').width;
  const starTextWidth = Math.max(labelWidth, subWidth);
  const starGap = 18;
  const starStartX = 450 - (numWidth + starGap + starTextWidth) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = `800 ${numSize}px ${SANS}`;
  ctx.fillText(String(star.value), starStartX, y + 76);
  ctx.fillStyle = INK;
  ctx.font = `700 32px ${SANS}`;
  ctx.fillText(star.label, starStartX + numWidth + starGap, y + 52);
  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText('最高分项 · 招牌指标', starStartX + numWidth + starGap, y + 84);
  y += 106;

  strokeLine(ctx, 102, y, 798, y, LINE, 1.5);
  const colW = 696 / 3;
  rest.forEach((entry, index) => {
    const centerX = 102 + colW * (index + 0.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `800 44px ${SANS}`;
    ctx.fillText(String(entry.value), centerX, y + 40);
    ctx.fillStyle = MUTED;
    ctx.font = `500 23px ${SANS}`;
    ctx.fillText(entry.label, centerX, y + 74);
  });
  strokeLine(ctx, 334, y + 6, 334, y + 66, LINE, 1.2);
  strokeLine(ctx, 566, y + 6, 566, y + 66, LINE, 1.2);
  y += 86 + 26;
  strokeLine(ctx, 102, y, 798, y, LINE, 1.5);
  y += 16;

  // HR note: primary body
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('HR 机密备注', 102, y + 24);
  ctx.fillStyle = INK;
  ctx.font = `500 30px ${SANS}`;
  const hrLines = wrapLines(ctx, p.hrNote, 696, 3);
  const hrStart = y + 62;
  hrLines.forEach((line, index) => {
    ctx.fillText(line, 102, hrStart + index * 42);
  });
  y = hrStart + (hrLines.length - 1) * 42 + 30;

  // Prescription: accent short rule + warm serif line
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(102, y + 4, 40, 4, 2);
  ctx.fill();
  ctx.fillStyle = accentDeep;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('今日续航处方', 102, y + 40);
  ctx.font = `600 31px ${SERIF}`;
  const prLines = wrapLines(ctx, p.prescription, 696, 3);
  const prStart = y + 80;
  prLines.forEach((line, index) => {
    ctx.fillText(line, 102, prStart + index * 46);
  });
  y = prStart + (prLines.length - 1) * 46 + 26;

  // Partner / nemesis: light two-column roster
  strokeLine(ctx, 102, y, 798, y, LINE, 1.5);
  y += 24;
  ctx.fillStyle = MUTED;
  ctx.font = `600 23px ${SANS}`;
  ctx.fillText('天选搭子', 102, y);
  ctx.fillText('职场天敌', 432, y);
  y += 28;
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 24px ${SANS}`;
  const partnerLines = wrapLines(ctx, p.partner, 300, 2);
  const nemesisLines = wrapLines(ctx, p.nemesis, 240, 3);
  partnerLines.forEach((line, index) => {
    ctx.fillText(line, 102, y + index * 34);
  });
  nemesisLines.forEach((line, index) => {
    ctx.fillText(line, 432, y + index * 34);
  });
  const fieldRows = Math.max(partnerLines.length, nemesisLines.length);
  const fieldBottom = y + (fieldRows - 1) * 34;

  // Footer
  const footLineY = Math.max(1280, fieldBottom + 28);
  strokeLine(ctx, 102, footLineY, 690, footLineY, LINE, 1.5);
  drawBarcode(ctx, 102, footLineY + 14, 110, 26, `${p.code}-${payload.nickname}`, INK);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(`NO. ${serial}`, 228, footLineY + 38);
  ctx.textAlign = 'right';
  ctx.fillText(`签发 ${dateDot} · 契合度 ${confidence}%`, 690, footLineY + 38);

  drawRoundStamp(ctx, 752, 1336, 44, p.stampText);
}

export function renderBadgeCanvas(payload: ExportPayload): HTMLCanvasElement {
  const dpr = Math.min(3, Math.max(2, Math.round(window.devicePixelRatio || 2)));
  const canvas = document.createElement('canvas');
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  ctx.scale(dpr, dpr);
  if (payload.layout === 'spec') {
    renderSpec(ctx, payload);
  } else if (payload.layout === 'quote') {
    renderQuote(ctx, payload);
  } else {
    renderEditorial(ctx, payload);
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText(LEGAL_DISCLAIMER, W / 2, H - 22);
  ctx.restore();
  return canvas;
}

export async function createBadgeExport(
  payload: ExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<BadgeExport> {
  const safeName = payload.nickname.replace(/[\\/:*?"<>|]/g, '').slice(0, 16) || '匿名打工人';
  const filenameBase = `打工人出厂设置-${safeName}-${payload.result.personality.code}-${LAYOUT_FILE_LABEL[payload.layout]}`;
  const typeId = payload.result.personality.id as BadgeDuoTypeId;
  const rarityNote = `稀有度 ${badgeRarityPercent(typeId).toFixed(1)}%（${BADGE_PATH_TOTAL_LABEL}条路径口径）`;
  return renderBudgetPoster({
    slug: 'work-badge',
    title: '打工人出厂设置',
    platform,
    from: typeId,
    filenameBase,
    footerNote: rarityNote,
    logicalWidth: W,
    // Extra 84px keeps the footer clear of the badge card's bottom border (card ends at 1410).
    logicalHeight: H + 86,
    bg: '#F3EFE6',
    marginBg: '#F3EFE6',
    paint: (ctx) => {
      if (payload.layout === 'spec') renderSpec(ctx, payload);
      else if (payload.layout === 'quote') renderQuote(ctx, payload);
      else renderEditorial(ctx, payload);
    },
    footer: {
      height: 126,
      bg: '#FBF8F1',
      ink: '#1E1D1A',
      muted: '#6A655A',
      accent: payload.result.personality.color,
      border: '#DDD6C7',
    },
  });
}
