import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, createCanvas, wrapLines } from './canvas-kit';
import {
  BUDDY_CAPTION_HASHTAGS,
  BUDDY_SHARE_URL,
  TEAR_NOTE,
  TEAR_TABS,
  buddyName,
  type BuddyResult,
} from './work-buddy-core';
import { drawStamp } from './work-buddy-art';
import { buddyRarityNote } from './work-buddy-duo';

const PAPER = '#FCF6EA';
const INK = '#1B1416';
const SOFT = '#45383B';
const MUTED = '#6B5A5E';
const RULE = '#D9C7AE';
const RULE_STRONG = '#C6B195';
const LINE_DASH = '#BFA98C';
const ACCENT = '#E11D48';
const ACCENT_INK = '#BE123C';
const ACCENT_DEEP = '#9F1239';

const W = 900;
const M = 54;
const CW = W - M * 2;
const R = W - M;

const TOP_BAR = 10;
const BOTTOM_BAR = 8;
const HEAD_TOP = 40;
const HEAD_H = 88;
const DIVIDER_X = M + 318;
const STAMP_BOX = 264;

const TEAR_STRIP_H = 196;

function font(weight: number, size: number, family: string): string {
  return `${weight} ${size}px ${family}`;
}

/** 手动字距文本（用于英文小标签，避免依赖 ctx.letterSpacing） */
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
  const first = LEGAL_DISCLAIMER.slice(0, cut);
  const second = LEGAL_DISCLAIMER.slice(cut);
  return [first, second];
}

interface SignPlace {
  lines: string[];
  firstBaseline: number;
}

interface BuddyCardLayout {
  result: BuddyResult;
  date: string;
  height: number;
  hero: {
    kickerBase: number;
    styleBase: number;
    jobBase: number;
    taglines: string[];
    taglineBase: number;
    supportBase: number;
    stampCx: number;
    stampCy: number;
  };
  rule1Y: number;
  signs: {
    labelBase: number;
    places: SignPlace[];
  };
  rule2Y: number;
  give: {
    labelBase: number;
    lines: string[];
    firstBaseline: number;
    lastBaseline: number;
  };
  rule3Y: number;
  decline: {
    labelBase: number;
    lines: string[];
    firstBaseline: number;
    lastBaseline: number;
  };
  tear: {
    topDashY: number;
    noteBase: number;
    stripsTop: number;
    stripsBottom: number;
  };
  legal: {
    lines: [string, string];
    firstBase: number;
    secondBase: number;
    metaBase: number;
  };
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  result: BuddyResult,
  date: string,
): BuddyCardLayout {
  // ---------- Hero ----------
  const headBottom = HEAD_TOP + HEAD_H;
  const heroTop = headBottom + 28;
  const kickerBase = heroTop + 16;
  const styleBase = kickerBase + 68;
  const jobBase = styleBase + 102;
  const taglineBase = jobBase + 54;

  ctx.font = font(600, 24, CANVAS_SANS);
  const taglines = wrapLines(ctx, result.tagline, 474, 2);
  const taglineLast = taglineBase + (taglines.length - 1) * 34;
  const supportBase = taglineLast + 38;

  const stampCy = heroTop + 134;
  const heroBottom = Math.max(supportBase + 12, stampCy + STAMP_BOX / 2 + 2, jobBase + 18);
  const rule1Y = heroBottom + 22;

  // ---------- 认人暗号 ----------
  const s1LabelBase = rule1Y + 44;
  ctx.font = font(600, 29, CANVAS_SANS);
  const signBlocks = result.signs.map((sign) => wrapLines(ctx, sign, CW - 36, 2));
  let signCursor = s1LabelBase + 44;
  const places: SignPlace[] = [];
  signBlocks.forEach((lines, index) => {
    places.push({ lines, firstBaseline: signCursor });
    signCursor += lines.length * 40 + (index < signBlocks.length - 1 ? 8 : 0);
  });
  const lastSign = places[places.length - 1];
  const s1LastBaseline = lastSign.firstBaseline + (lastSign.lines.length - 1) * 40;
  const rule2Y = s1LastBaseline + 12 + 18;

  // ---------- 我能回馈 ----------
  const s2LabelBase = rule2Y + 42;
  ctx.font = font(700, 31, CANVAS_SERIF);
  const giveLines = wrapLines(ctx, result.give, CW - 26, 2);
  const giveFirstBase = s2LabelBase + 50;
  const giveLastBase = giveFirstBase + (giveLines.length - 1) * 44;
  const rule3Y = giveLastBase + 12 + 20;

  // ---------- 礼貌婉拒 ----------
  const s3LabelBase = rule3Y + 40;
  ctx.font = font(600, 24, CANVAS_SANS);
  const declineLines = wrapLines(ctx, result.decline, CW, 2);
  const declineFirstBase = s3LabelBase + 42;
  const declineLastBase = declineFirstBase + (declineLines.length - 1) * 34;
  const topDashY = declineLastBase + 12 + 24;

  // ---------- 可撕纸条 ----------
  const noteBase = topDashY + 26;
  const stripsTop = noteBase + 16;
  const stripsBottom = stripsTop + TEAR_STRIP_H;

  // ---------- 免责声明与落款 ----------
  const legalLines = splitLegal();
  const firstBase = stripsBottom + 34;
  const secondBase = firstBase + 25;
  const metaBase = secondBase + 28;
  const height = Math.ceil((metaBase + 32) / 2) * 2;

  return {
    result,
    date,
    height,
    hero: {
      kickerBase,
      styleBase,
      jobBase,
      taglines,
      taglineBase,
      supportBase,
      stampCx: R - 134,
      stampCy,
    },
    rule1Y,
    signs: { labelBase: s1LabelBase, places },
    rule2Y,
    give: {
      labelBase: s2LabelBase,
      lines: giveLines,
      firstBaseline: giveFirstBase,
      lastBaseline: giveLastBase,
    },
    rule3Y,
    decline: {
      labelBase: s3LabelBase,
      lines: declineLines,
      firstBaseline: declineFirstBase,
      lastBaseline: declineLastBase,
    },
    tear: { topDashY, noteBase, stripsTop, stripsBottom },
    legal: {
      lines: legalLines,
      firstBase,
      secondBase,
      metaBase,
    },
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

function dashedRule(
  ctx: CanvasRenderingContext2D,
  y: number,
  color: string = RULE_STRONG,
  width = 1.6,
): void {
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
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 18, CANVAS_SANS);
  ctx.fillText(label, M, baseline);
  const labelWidth = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13.5, CANVAS_SANS);
  trackedText(ctx, en, M + labelWidth + 14, baseline - 1, 1.6, 'left');
}

function drawPaperSpeckles(ctx: CanvasRenderingContext2D, height: number): void {
  let seed = 0x5eed09;
  const next = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 170; i += 1) {
    const x = next() * W;
    const y = next() * height;
    const r = 0.5 + next() * 0.9;
    ctx.fillStyle = `rgba(120, 92, 64, ${0.04 + next() * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBuddyCard(ctx: CanvasRenderingContext2D, layout: BuddyCardLayout): void {
  const { result, date, height } = layout;
  const { hero, signs, give, decline, tear, legal } = layout;

  // ---------- Paper ----------
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, height);
  drawPaperSpeckles(ctx, height);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, W, TOP_BAR);

  // ---------- Header frame ----------
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.setLineDash([]);
  ctx.strokeRect(M, HEAD_TOP, CW, HEAD_H);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(M + 6, HEAD_TOP + 6, CW - 12, HEAD_H - 12);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(DIVIDER_X, HEAD_TOP + 6);
  ctx.lineTo(DIVIDER_X, HEAD_TOP + HEAD_H - 6);
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = font(900, 44, CANVAS_SERIF);
  ctx.textAlign = 'center';
  ctx.fillText('寻搭启事', (M + 6 + DIVIDER_X) / 2, HEAD_TOP + 60);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 19, CANVAS_SANS);
  trackedText(ctx, 'OFFICE BUDDY WANTED', DIVIDER_X + 22, HEAD_TOP + 38, 2.4, 'left');
  ctx.fillStyle = ACCENT_DEEP;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText(`NO. ${result.no} · 签发 ${date}`, DIVIDER_X + 22, HEAD_TOP + 66);

  // ---------- Hero ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15.5, CANVAS_SANS);
  trackedText(ctx, '寻找对象 · WANTED', M, hero.kickerBase, 1.4, 'left');

  ctx.fillStyle = INK;
  ctx.font = font(800, 56, CANVAS_SERIF);
  ctx.fillText(result.style, M, hero.styleBase);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(900, 94, CANVAS_SERIF);
  ctx.fillText(result.job, M, hero.jobBase);
  const jobWidth = ctx.measureText(result.job).width;
  ctx.fillStyle = ACCENT;
  ctx.fillRect(M, hero.jobBase + 10, jobWidth + 10, 9);

  ctx.fillStyle = SOFT;
  ctx.font = font(600, 24, CANVAS_SANS);
  hero.taglines.forEach((line, index) => {
    ctx.fillText(line, M, hero.taglineBase + index * 34);
  });

  ctx.font = font(600, 16, CANVAS_SANS);
  ctx.fillStyle = MUTED;
  const supportPrefix = '社会支持类型 · ';
  ctx.fillText(supportPrefix, M, hero.supportBase);
  const prefixWidth = ctx.measureText(supportPrefix).width;
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16, CANVAS_SANS);
  ctx.fillText(result.supportLabel, M + prefixWidth, hero.supportBase);

  drawStamp(ctx, result.id, hero.stampCx, hero.stampCy, STAMP_BOX, ACCENT, -0.1);

  // ---------- 认人暗号 ----------
  solidRule(ctx, layout.rule1Y);
  sectionLabel(ctx, '认人暗号', 'HOW TO SPOT TA', signs.labelBase);
  signs.places.forEach((place) => {
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(M + 1, place.firstBaseline - 10);
    ctx.lineTo(M + 19, place.firstBaseline - 10);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = font(600, 29, CANVAS_SANS);
    place.lines.forEach((line, index) => {
      ctx.fillText(line, M + 34, place.firstBaseline + index * 40);
    });
  });

  // ---------- 我能回馈 ----------
  solidRule(ctx, layout.rule2Y);
  sectionLabel(ctx, '我能回馈', 'MY OFFER', give.labelBase);
  const barTop = give.firstBaseline - 29;
  const barBottom = give.lastBaseline + 9;
  ctx.fillStyle = ACCENT;
  ctx.fillRect(M, barTop, 5, barBottom - barTop);
  ctx.fillStyle = INK;
  ctx.font = font(700, 31, CANVAS_SERIF);
  give.lines.forEach((line, index) => {
    ctx.fillText(line, M + 24, give.firstBaseline + index * 44);
  });

  // ---------- 礼貌婉拒 ----------
  dashedRule(ctx, layout.rule3Y, RULE, 1.4);
  sectionLabel(ctx, '礼貌婉拒', 'NOT A MATCH', decline.labelBase);
  ctx.fillStyle = SOFT;
  ctx.font = font(600, 24, CANVAS_SANS);
  decline.lines.forEach((line, index) => {
    ctx.fillText(line, M, decline.firstBaseline + index * 34);
  });

  // ---------- 可撕应聘纸条区 ----------
  dashedRule(ctx, tear.topDashY, RULE_STRONG, 1.6);

  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 14, CANVAS_SANS);
  ctx.fillText(TEAR_NOTE, W / 2, tear.noteBase);

  const stripW = CW / 4;
  // 上下横向虚线
  dashedRule(ctx, tear.stripsTop, RULE_STRONG, 1.6);
  dashedRule(ctx, tear.stripsBottom, RULE_STRONG, 1.6);
  // 竖向撕裂虚线
  ctx.strokeStyle = LINE_DASH;
  ctx.lineWidth = 1.5;
  for (let k = 1; k < 4; k += 1) {
    const x = M + stripW * k;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, tear.stripsTop + 4);
    ctx.lineTo(x, tear.stripsBottom - 4);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 每张撕条：菱形标记 + 竖排文字
  TEAR_TABS.forEach((tab, index) => {
    const cx = M + stripW * index + stripW / 2;
    const markY = tear.stripsTop + 22;
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, markY - 6);
    ctx.lineTo(cx + 6, markY);
    ctx.lineTo(cx, markY + 6);
    ctx.lineTo(cx - 6, markY);
    ctx.closePath();
    ctx.stroke();

    const chars = Array.from(tab);
    const glyphs = chars.map((ch) => (ch === ' ' ? 12 : 24));
    const total = glyphs.reduce((sum, value) => sum + value, 0);
    const zoneTop = tear.stripsTop + 36;
    const zoneH = TEAR_STRIP_H - 44;
    let cy = zoneTop + (zoneH - total) / 2;
    ctx.fillStyle = INK;
    ctx.font = font(700, 24, CANVAS_SERIF);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chars.forEach((ch, i) => {
      const h = glyphs[i];
      if (ch !== ' ') ctx.fillText(ch, cx, cy + h / 2);
      cy += h;
    });
    ctx.textBaseline = 'alphabetic';
  });

  // ---------- 免责声明与落款 ----------
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17, CANVAS_SANS);
  ctx.fillText(legal.lines[0], W / 2, legal.firstBase);
  ctx.fillText(legal.lines[1], W / 2, legal.secondBase);

  ctx.fillStyle = '#7A676A';
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(`工位研究所 · 寻搭启事 NO. ${result.no} · 签发 ${date}`, W / 2, legal.metaBase);
  ctx.textAlign = 'left';

  // 底部色条
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, height - BOTTOM_BAR, W, BOTTOM_BAR);
}

export function formatBuddyDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildBuddyCaption(result: BuddyResult, duoLine?: string | null): string {
  const lines = [
    `【寻搭启事】我的天选职场搭子是「${buddyName(result)}」——${result.tagline}`,
    `认人暗号：${result.signs[0]}；${result.signs[1]}`,
    `我能回馈：${result.give}`,
    `礼貌婉拒：${result.decline}`,
  ];
  if (duoLine) lines.push(duoLine);
  lines.push(`工位研究所 · 第 09 号寻搭启事，直接转给 TA 对号入座 👉 ${BUDDY_SHARE_URL}`);
  lines.push(BUDDY_CAPTION_HASHTAGS);
  return lines.join('\n');
}

export interface BuddyExportPayload {
  result: BuddyResult;
  date: string;
}

export interface BuddyExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createBuddyExport(
  payload: BuddyExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload.result, payload.date);
  return renderBudgetPoster({
    slug: 'work-buddy',
    title: '天选职场搭子寻人启事',
    platform,
    from: payload.result.id,
    footerNote: buddyRarityNote(payload.result.id),
    filenameBase: `工位研究所-寻搭启事-${payload.result.style}-${payload.result.job}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#FCF6EA',
    marginBg: '#FCF6EA',
    paint: (ctx) => paintBuddyCard(ctx, layout),
    footer: {
      bg: '#FCF6EA',
      ink: '#1B1416',
      muted: '#6B5A5E',
      accent: '#E11D48',
      border: '#E8D4C8',
    },
  });
}
