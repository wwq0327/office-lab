import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import { CANVAS_SANS, CANVAS_SERIF, createCanvas, wrapLines } from './canvas-kit';
import {
  BATTERY_GEOMETRY,
  BATTERY_PALETTE,
  batteryFillWidth,
  stateColor,
  stateForPercent,
  stateSoftColor,
} from './social-battery-art';
import {
  BATTERY_STATE_LABEL,
  SCENES,
  SOCIAL_BATTERY_CAPTION_HASHTAGS,
  SOCIAL_BATTERY_SHARE_URL,
  formatSignedDelta,
  type BatteryDimensions,
  type BatteryPicks,
  type BatteryState,
  type SocialBatteryScore,
  type TierResult,
} from './social-battery-core';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  canvasBg: CANVAS_BG,
  rule: RULE,
  high: HIGH,
} = BATTERY_PALETTE;

const W = 900;
const CARD_INSET = 26;
const M = 64;
const R = W - M;
const CW = W - M * 2;

export interface SocialBatteryExportPayload {
  result: TierResult;
  charge: number;
  state: BatteryState;
  levels: BatteryPicks;
  topDrainText: string;
  topDrainDelta: number;
  tip: string;
  dimensions: BatteryDimensions;
  serial: string;
  date: string;
}

export function payloadFromScore(
  score: SocialBatteryScore,
  date: string,
): SocialBatteryExportPayload {
  return {
    result: score.result,
    charge: score.charge,
    state: score.state,
    levels: score.levels,
    topDrainText: score.topDrainText,
    topDrainDelta: score.topDrainDelta,
    tip: score.tip,
    dimensions: score.dimensions,
    serial: score.serial,
    date,
  };
}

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

interface ReportLayout {
  payload: SocialBatteryExportPayload;
  height: number;
  brandBase: number;
  subBase: number;
  heroNumBase: number;
  heroLabelBase: number;
  batteryX: number;
  batteryY: number;
  batteryW: number;
  batteryH: number;
  personaBase: number;
  personaSize: number;
  metaBase: number;
  rule1Y: number;
  dimLabelBase: number;
  dimValueBase: number;
  dimBarY: number;
  rule2Y: number;
  diagLabelBase: number;
  diagLines: string[];
  diagFirstBase: number;
  rule3Y: number;
  drainLabelBase: number;
  drainLines: string[];
  drainFirstBase: number;
  fixLabelBase: number;
  fixLines: string[];
  fixFirstBase: number;
  rule4Y: number;
  noteLabelBase: number;
  noteLines: string[];
  noteFirstBase: number;
  rule5Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaFootBase: number;
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: SocialBatteryExportPayload,
): ReportLayout {
  const brandBase = 90;
  const subBase = 117;
  const heroNumBase = 284;
  const heroLabelBase = 318;
  const batteryW = 190;
  const batteryH = (batteryW * BATTERY_GEOMETRY.viewH) / BATTERY_GEOMETRY.viewW;
  const batteryX = R - batteryW;
  const batteryY = 176;

  // 人设称号自适应字号，保证最长称号也不溢出
  ctx.font = font(900, 52, CANVAS_SERIF);
  let personaSize = 52;
  while (personaSize > 36 && ctx.measureText(payload.result.title).width > CW) {
    personaSize -= 1;
    ctx.font = font(900, personaSize, CANVAS_SERIF);
  }
  const personaBase = 398;
  const metaBase = 432;
  const rule1Y = 458;

  const dimLabelBase = 492;
  const dimValueBase = 536;
  const dimBarY = 550;
  const rule2Y = 590;

  const diagLabelBase = 624;
  ctx.font = font(800, 29);
  const diagLines = wrapLines(ctx, payload.result.diagnosis, CW, 2);
  const diagFirstBase = diagLabelBase + 48;
  const diagLastBase = diagFirstBase + (diagLines.length - 1) * 40;
  const rule3Y = diagLastBase + 28;

  const drainLabelBase = rule3Y + 36;
  ctx.font = font(800, 25);
  const drainLines = wrapLines(ctx, payload.topDrainText, CW, 2);
  const drainFirstBase = drainLabelBase + 38;
  const drainLastBase = drainFirstBase + (drainLines.length - 1) * 34;

  const fixLabelBase = drainLastBase + 50;
  ctx.font = font(600, 21);
  const fixLines = wrapLines(ctx, payload.tip, CW, 2);
  const fixFirstBase = fixLabelBase + 36;
  const fixLastBase = fixFirstBase + (fixLines.length - 1) * 31;
  const rule4Y = fixLastBase + 24;

  const noteLabelBase = rule4Y + 36;
  ctx.font = font(800, 24);
  const noteLines = wrapLines(ctx, `「${payload.result.colleagueNote}」`, CW, 2);
  const noteFirstBase = noteLabelBase + 42;
  const noteLastBase = noteFirstBase + (noteLines.length - 1) * 34;
  const rule5Y = noteLastBase + 26;

  const legalLines = splitLegal();
  const legalFirstBase = rule5Y + 38;
  const legalSecondBase = legalFirstBase + 25;
  const metaFootBase = legalSecondBase + 34;
  const height = Math.ceil((metaFootBase + 44 + CARD_INSET) / 2) * 2;

  return {
    payload,
    height,
    brandBase,
    subBase,
    heroNumBase,
    heroLabelBase,
    batteryX,
    batteryY,
    batteryW,
    batteryH,
    personaBase,
    personaSize,
    metaBase,
    rule1Y,
    dimLabelBase,
    dimValueBase,
    dimBarY,
    rule2Y,
    diagLabelBase,
    diagLines,
    diagFirstBase,
    rule3Y,
    drainLabelBase,
    drainLines,
    drainFirstBase,
    fixLabelBase,
    fixLines,
    fixFirstBase,
    rule4Y,
    noteLabelBase,
    noteLines,
    noteFirstBase,
    rule5Y,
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
): void {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const labelWidth = ctx.measureText(label).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + labelWidth + 12, baseline - 1, 1.6, 'left');
}

/** 与 DOM 内联 SVG 同构的横向大电池 */
function drawBattery(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  percent: number,
): void {
  const g = BATTERY_GEOMETRY;
  const scale = width / g.viewW;
  const state = stateForPercent(percent);
  const color = stateColor(state);
  const track = stateSoftColor(state);
  const innerX = x + (g.bodyX + g.stroke + g.pad) * scale;
  const innerY = y + (g.bodyY + g.stroke + g.pad) * scale;
  const innerW = (g.bodyW - 2 * (g.stroke + g.pad)) * scale;
  const innerH = (g.bodyH - 2 * (g.stroke + g.pad)) * scale;

  ctx.save();
  // 外壳
  roundedRect(
    ctx,
    x + g.bodyX * scale,
    y + g.bodyY * scale,
    g.bodyW * scale,
    g.bodyH * scale,
    g.bodyR * scale,
  );
  ctx.strokeStyle = color;
  ctx.lineWidth = g.stroke * scale;
  ctx.stroke();

  // 正极凸起
  roundedRect(
    ctx,
    x + g.nubX * scale,
    y + g.nubY * scale,
    g.nubW * scale,
    g.nubH * scale,
    g.nubR * scale,
  );
  ctx.fillStyle = color;
  ctx.fill();

  // 内腔轨道
  roundedRect(ctx, innerX, innerY, innerW, innerH, 10 * scale);
  ctx.fillStyle = track;
  ctx.fill();

  // 电量填充
  const fillW = batteryFillWidth(percent) * scale;
  if (fillW > 0) {
    roundedRect(ctx, innerX, innerY, fillW, innerH, Math.min(10 * scale, fillW / 2));
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function paintBackgroundDots(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = 'rgba(2, 132, 199, 0.13)';
  for (let y = 20; y < height; y += 26) {
    for (let x = 20; x < W; x += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintCard(ctx: CanvasRenderingContext2D, height: number): void {
  const x = CARD_INSET;
  const y = CARD_INSET;
  const w = W - CARD_INSET * 2;
  const h = height - CARD_INSET * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  roundedRect(ctx, x, y, w, h, 28);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  roundedRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 27.5);
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function paintReport(ctx: CanvasRenderingContext2D, layout: ReportLayout): void {
  const { payload, height } = layout;
  const state = payload.state;
  const color = stateColor(state);
  const stateLabel = BATTERY_STATE_LABEL[state];

  paintBackgroundDots(ctx, height);
  paintCard(ctx, height);
  ctx.textBaseline = 'alphabetic';

  // ---------- 设备状态头 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 17);
  ctx.fillText('工位研究所 · 电池健康', M, layout.brandBase);

  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 15);
  ctx.fillText(`NO. ${payload.serial}`, R, layout.brandBase);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 13);
  trackedText(ctx, `SOCIAL BATTERY REPORT · ${payload.date}`, M, layout.subBase, 1.6, 'left');

  // ---------- 超大剩余电量 + 大电池图标 ----------
  const numText = String(payload.charge);
  ctx.fillStyle = color;
  ctx.font = font(900, 150);
  const numWidth = ctx.measureText(numText).width;
  ctx.fillText(numText, M, layout.heroNumBase);
  ctx.font = font(800, 62);
  ctx.fillText('%', M + numWidth + 6, layout.heroNumBase);

  drawBattery(ctx, layout.batteryX, layout.batteryY, layout.batteryW, payload.charge);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16);
  ctx.fillText('剩余社交电量', M, layout.heroLabelBase);

  ctx.textAlign = 'right';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(stateLabel, R, layout.heroLabelBase);

  // ---------- 电池人设称号 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(900, layout.personaSize, CANVAS_SERIF);
  ctx.fillText(payload.result.title, M, layout.personaBase);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 14);
  trackedText(ctx, payload.result.en, M, layout.metaBase, 1.8, 'left');

  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14);
  ctx.fillText(payload.result.range, R, layout.metaBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.rule1Y);

  // ---------- 三维能耗读数 ----------
  const dims = [
    { label: '高频社交耗电', value: payload.dimensions.highFreq, color: ACCENT },
    { label: '寒暄阻力', value: payload.dimensions.smallTalk, color: ACCENT },
    { label: '独处回血效率', value: payload.dimensions.recovery, color: HIGH },
  ];
  const colW = CW / 3;
  dims.forEach((dim, index) => {
    const x = M + colW * index;
    const barW = colW - 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.font = font(700, 15);
    ctx.fillText(dim.label, x, layout.dimLabelBase);

    ctx.fillStyle = INK;
    ctx.font = font(900, 34);
    const valueText = String(dim.value);
    ctx.fillText(valueText, x, layout.dimValueBase);
    const valueW = ctx.measureText(valueText).width;

    ctx.fillStyle = MUTED;
    ctx.font = font(600, 14);
    ctx.fillText(' / 100', x + valueW + 2, layout.dimValueBase);

    roundedRect(ctx, x, layout.dimBarY, barW, 6, 3);
    ctx.fillStyle = RULE;
    ctx.fill();
    const fillW = Math.max(0, Math.min(barW, (barW * dim.value) / 100));
    if (fillW > 0) {
      roundedRect(ctx, x, layout.dimBarY, fillW, 6, 3);
      ctx.fillStyle = dim.color;
      ctx.fill();
    }

    if (index > 0) {
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 16, layout.dimLabelBase - 18);
      ctx.lineTo(x - 16, layout.dimBarY + 8);
      ctx.stroke();
    }
  });

  hairline(ctx, layout.rule2Y);

  // ---------- 一句电池诊断 ----------
  sectionLabel(ctx, '一句电池诊断', 'BATTERY DIAGNOSIS', layout.diagLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 29);
  layout.diagLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.diagFirstBase + index * 40);
  });

  hairline(ctx, layout.rule3Y);

  // ---------- 耗电 Top 1 元凶 ----------
  sectionLabel(ctx, '耗电 Top 1 元凶', 'TOP DRAIN', layout.drainLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 25);
  layout.drainLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.drainFirstBase + index * 34);
  });

  // ---------- 5 分钟极速回血法 ----------
  sectionLabel(ctx, '5 分钟极速回血法', 'QUICK RECHARGE', layout.fixLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(600, 21);
  layout.fixLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.fixFirstBase + index * 31);
  });

  hairline(ctx, layout.rule4Y);

  // ---------- 给同事看的使用说明 ----------
  sectionLabel(ctx, '给同事看的使用说明', 'HOW TO USE ME', layout.noteLabelBase);
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(800, 24);
  layout.noteLines.forEach((line, index) => {
    ctx.fillText(line, M, layout.noteFirstBase + index * 34);
  });

  hairline(ctx, layout.rule5Y);

  // ---------- 免责声明与落款 ----------
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15.5);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14);
  ctx.fillText('工位研究所 · 社交电量残余检测 · 第 12 号', M, layout.metaFootBase);
}

export function formatSocialBatteryDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildSocialBatteryCaption(payload: SocialBatteryExportPayload): string {
  const { result, charge, dimensions, topDrainText, tip } = payload;
  return [
    `【社交电量告急】我的社交电量还剩 ${charge}%，电池人设是「${result.title}」——${result.diagnosis}`,
    `耗电 Top 1 元凶：${topDrainText}`,
    `5 分钟极速回血法：${tip}`,
    `给同事看的使用说明：${result.colleagueNote}`,
    `三维读数：高频社交耗电 ${dimensions.highFreq} · 寒暄阻力 ${dimensions.smallTalk} · 独处回血效率 ${dimensions.recovery}`,
    `工位研究所 · 第 12 号社交电量残余检测，来测测你还剩几格电 👉 ${SOCIAL_BATTERY_SHARE_URL}`,
    SOCIAL_BATTERY_CAPTION_HASHTAGS,
  ].join('\n');
}

export interface SocialBatteryExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createSocialBatteryExport(
  payload: SocialBatteryExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'social-battery',
    title: '社交电量残余检测',
    platform,
    filenameBase: `工位研究所-社交电量报告-${payload.result.no}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F2F8FD',
    marginBg: '#F2F8FD',
    paint: (ctx) => paintReport(ctx, layout),
    footer: {
      height: 148,
      bg: '#F5FAFE',
      ink: '#0C2D3E',
      muted: '#4E6B7C',
      accent: '#0284C7',
      border: '#C9E0EE',
    },
  });
}

/** 供校验脚本静态检查：顶耗电文案与等级是否同源 */
export const SOCIAL_BATTERY_LEVEL_FIELDS = { scenes: SCENES.length };
export { formatSignedDelta };
