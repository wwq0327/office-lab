import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { CANVAS_SANS, createCanvas, fitFontSize, wrapLines } from './canvas-kit';
import {
  DIM_KEYS,
  DIM_LABELS,
  DISCLAIMER,
  SHARE_HASHTAGS,
  SHARE_URL,
  dimsPercent,
  type DimKey,
  type RaiseResult,
  type RaiseScore,
} from './raise-battle-core';
import { RAISE_PALETTE, drawBattleSeal } from './raise-battle-art';
import {
  buildRaiseDuoCaptionLine,
  raiseRarityNote,
  type RaiseDuoMatch,
} from './raise-battle-duo';

const {
  accent: ACCENT,
  accentInk: ACCENT_INK,
  goldBright: GOLD_BRIGHT,
  goldPale: GOLD_PALE,
  goldInk: GOLD_INK,
  deep: DEEP,
  deepInk: DEEP_INK,
  ink: INK,
  muted: MUTED,
  paper: PAPER,
  canvasBg: CANVAS_BG,
  rule: RULE,
  ruleStrong: RULE_STRONG,
} = RAISE_PALETTE;

const W = 900;
const CARD_INSET = 24;
const M = 60;
const R = W - M;
const CW = R - M;
const HEADER_H = 124;
const INNER_FRAME_INSET = 8;
const BAR_STRIPE = 7;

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

/** 顶部圆角、底部直角的抬头条 */
function topRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, height / 2, width / 2);
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
}

function hairline(ctx: CanvasRenderingContext2D, y: number, color: string = RULE): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(R, y);
  ctx.stroke();
  ctx.restore();
}

function sectionLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  en: string,
  baseline: number,
  color: string = DEEP,
): void {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = font(800, 16);
  ctx.fillText(label, M, baseline);
  const width = ctx.measureText(label).width;
  ctx.fillStyle = GOLD_INK;
  ctx.font = font(700, 13);
  trackedText(ctx, en, M + width + 12, baseline - 1, 1.6);
  ctx.restore();
}

function splitLegal(): [string, string] {
  const cut = DISCLAIMER.lastIndexOf('，') + 1;
  return [DISCLAIMER.slice(0, cut), DISCLAIMER.slice(cut)];
}

export interface RaiseBattleExportPayload {
  score: RaiseScore;
  date: string;
}

export function formatRaiseBattleDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function payloadFromScore(score: RaiseScore, date: string): RaiseBattleExportPayload {
  return { score, date };
}

interface BattleLayout {
  height: number;
  headerBottom: number;
  registryBase: number;
  registryRuleY: number;
  heroLabelBase: number;
  indexBase: number;
  indexSize: number;
  titleBase: number;
  titleSize: number;
  metaBase: number;
  stanceBase: number;
  rule1Y: number;
  dimsHeaderBase: number;
  dimsLabelBase: number;
  dimsValueBase: number;
  dimsCols: number[];
  rule2Y: number;
  truthLabelBase: number;
  truthLines: string[];
  truthFirstBase: number;
  truthStep: number;
  rule3Y: number;
  scriptsLabelBase: number;
  scriptTextX: number;
  scriptWidth: number;
  scriptLines: [string[], string[]];
  scriptFirstBases: [number, number];
  scriptLastBases: [number, number];
  scriptStep: number;
  scriptsDividerY: number;
  rule4Y: number;
  neverLabelBase: number;
  neverLines: string[];
  neverFirstBase: number;
  neverStep: number;
  rule5Y: number;
  legalLines: [string, string];
  legalFirstBase: number;
  legalSecondBase: number;
  metaFootBase: number;
}

function measuringContext(): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  return ctx;
}

function computeLayout(
  ctx: CanvasRenderingContext2D,
  payload: RaiseBattleExportPayload,
): BattleLayout {
  const { persona: result, dims, serial } = payload.score;
  const headerBottom = CARD_INSET + HEADER_H;
  const registryBase = headerBottom + 34;
  const registryRuleY = headerBottom + 54;

  const heroLabelBase = registryRuleY + 32;
  const indexSize = 96;
  const indexBase = heroLabelBase + 92;
  const titleSize = fitFontSize(ctx, result.title, CW, 68, 40, (size) => font(900, size));
  const titleBase = indexBase + 76;
  const metaBase = titleBase + 30;
  const stanceBase = metaBase + 30;
  const rule1Y = stanceBase + 26;

  const dimsHeaderBase = rule1Y + 34;
  const dimsLabelBase = dimsHeaderBase + 40;
  const dimsValueBase = dimsLabelBase + 44;
  const dimsCols = [0, 1, 2].map((i) => M + (CW / 3) * i);
  const rule2Y = dimsValueBase + 46;

  const truthLabelBase = rule2Y + 34;
  ctx.font = font(800, 30);
  const truthLines = wrapLines(ctx, result.truth, CW, 2);
  const truthStep = 46;
  const truthFirstBase = truthLabelBase + 48;
  const truthLastBase = truthFirstBase + (truthLines.length - 1) * truthStep;
  const rule3Y = truthLastBase + 26;

  const scriptsLabelBase = rule3Y + 36;
  const scriptTextX = M + 44;
  const scriptWidth = R - scriptTextX;
  const scriptStep = 36;
  ctx.font = font(600, 22);
  const scriptLines: [string[], string[]] = [
    wrapLines(ctx, result.scripts[0], scriptWidth, 3),
    wrapLines(ctx, result.scripts[1], scriptWidth, 3),
  ];
  const scriptFirst0 = scriptsLabelBase + 44;
  const scriptLast0 = scriptFirst0 + (scriptLines[0].length - 1) * scriptStep;
  const scriptsDividerY = scriptLast0 + 24;
  const scriptFirst1 = scriptsDividerY + 36;
  const scriptLast1 = scriptFirst1 + (scriptLines[1].length - 1) * scriptStep;
  const rule4Y = scriptLast1 + 28;

  const neverLabelBase = rule4Y + 34;
  ctx.font = font(700, 24);
  const neverLines = wrapLines(ctx, result.never, CW, 2);
  const neverStep = 38;
  const neverFirstBase = neverLabelBase + 46;
  const neverLastBase = neverFirstBase + (neverLines.length - 1) * neverStep;
  const rule5Y = neverLastBase + 28;

  const legalLines = splitLegal();
  const legalFirstBase = rule5Y + 32;
  const legalSecondBase = legalFirstBase + 24;
  const metaFootBase = legalSecondBase + 30;
  const cardBottom = metaFootBase + 26;
  const height = cardBottom + CARD_INSET;

  // 让 TS 知道这些字段都被消费，避免误报
  void serial;
  void dims;
  void DIM_KEYS;

  return {
    height,
    headerBottom,
    registryBase,
    registryRuleY,
    heroLabelBase,
    indexBase,
    indexSize,
    titleBase,
    titleSize,
    metaBase,
    stanceBase,
    rule1Y,
    dimsHeaderBase,
    dimsLabelBase,
    dimsValueBase,
    dimsCols,
    rule2Y,
    truthLabelBase,
    truthLines,
    truthFirstBase,
    truthStep,
    rule3Y,
    scriptsLabelBase,
    scriptTextX,
    scriptWidth,
    scriptLines,
    scriptFirstBases: [scriptFirst0, scriptFirst1],
    scriptLastBases: [scriptLast0, scriptLast1],
    scriptStep,
    scriptsDividerY,
    rule4Y,
    neverLabelBase,
    neverLines,
    neverFirstBase,
    neverStep,
    rule5Y,
    legalLines,
    legalFirstBase,
    legalSecondBase,
    metaFootBase,
  };
}

function paintPoster(
  ctx: CanvasRenderingContext2D,
  payload: RaiseBattleExportPayload,
  layout: BattleLayout,
): void {
  const { score, date } = payload;
  const { persona: result, index, serial } = score;
  const pct = dimsPercent(score.dims);

  // 画布底色 + 纸张卡片
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, W, layout.height);

  ctx.save();
  ctx.shadowColor = 'rgba(67, 20, 7, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundedRect(ctx, CARD_INSET, CARD_INSET, W - CARD_INSET * 2, layout.height - CARD_INSET * 2, 14);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  // 双线边框：外框深胡桃 + 内框细古铜
  roundedRect(ctx, CARD_INSET, CARD_INSET, W - CARD_INSET * 2, layout.height - CARD_INSET * 2, 14);
  ctx.strokeStyle = DEEP;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  roundedRect(
    ctx,
    CARD_INSET + INNER_FRAME_INSET,
    CARD_INSET + INNER_FRAME_INSET,
    W - (CARD_INSET + INNER_FRAME_INSET) * 2,
    layout.height - (CARD_INSET + INNER_FRAME_INSET) * 2,
    9,
  );
  ctx.strokeStyle = RULE_STRONG;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 顶部深胡桃战报头
  ctx.save();
  topRoundedRect(ctx, CARD_INSET, CARD_INSET, W - CARD_INSET * 2, HEADER_H, 13);
  ctx.fillStyle = DEEP;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = DEEP_INK;
  ctx.fillRect(CARD_INSET, layout.headerBottom - BAR_STRIPE, W - CARD_INSET * 2, BAR_STRIPE);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFF7E6';
  ctx.font = font(900, 32);
  ctx.fillText('谈薪气场战报', M, CARD_INSET + 58);

  ctx.fillStyle = GOLD_PALE;
  ctx.font = font(700, 14);
  trackedText(ctx, 'OFFER BATTLE CARD · 第 17 号', M, CARD_INSET + 88, 2);

  drawBattleSeal(ctx, R - 46, CARD_INSET + 58, 76, GOLD_BRIGHT);

  // 登记行：编号 + 日期
  ctx.font = font(700, 15);
  ctx.fillStyle = MUTED;
  const noPrefix = '编号 NO. ';
  ctx.fillText(noPrefix, M, layout.registryBase);
  const noPrefixW = ctx.measureText(noPrefix).width;
  ctx.fillStyle = DEEP;
  ctx.font = font(800, 15);
  ctx.fillText(serial, M + noPrefixW, layout.registryBase);

  ctx.textAlign = 'right';
  ctx.font = font(700, 15);
  ctx.fillStyle = MUTED;
  ctx.fillText(`战报日期 ${date}`, R, layout.registryBase);
  ctx.textAlign = 'left';

  hairline(ctx, layout.registryRuleY);

  // 主角区：谈薪气场指数 + 人设称号
  ctx.fillStyle = DEEP;
  ctx.font = font(800, 17);
  ctx.fillText('谈薪气场指数', M, layout.heroLabelBase);
  const labelW = ctx.measureText('谈薪气场指数').width;
  ctx.fillStyle = GOLD_INK;
  ctx.font = font(700, 13);
  trackedText(ctx, 'RAISE AURA INDEX', M + labelW + 12, layout.heroLabelBase - 1, 1.6);

  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT;
  ctx.font = font(800, 16);
  ctx.fillText(result.tone, R, layout.heroLabelBase);
  ctx.textAlign = 'left';

  ctx.fillStyle = ACCENT;
  ctx.font = font(900, layout.indexSize);
  const indexText = String(index);
  ctx.fillText(indexText, M, layout.indexBase);
  const indexW = ctx.measureText(indexText).width;
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 26);
  ctx.fillText('/ 100', M + indexW + 14, layout.indexBase - 6);

  ctx.fillStyle = INK;
  ctx.font = font(900, layout.titleSize);
  ctx.fillText(result.title, M, layout.titleBase);

  ctx.fillStyle = GOLD_INK;
  ctx.font = font(700, 15);
  trackedText(ctx, `${result.model} · ${result.en}`, M, layout.metaBase, 1.4);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(600, 18);
  ctx.fillText(result.stance, M, layout.stanceBase);

  hairline(ctx, layout.rule1Y);

  // 三维气场读数
  sectionLabel(ctx, '三维气场读数', 'AURA READING', layout.dimsHeaderBase);
  DIM_KEYS.forEach((key: DimKey, i) => {
    const x = layout.dimsCols[i];
    ctx.fillStyle = MUTED;
    ctx.font = font(700, 15);
    ctx.fillText(DIM_LABELS[key], x, layout.dimsLabelBase);
    ctx.fillStyle = DEEP;
    ctx.font = font(900, 32);
    ctx.fillText(String(pct[key]), x, layout.dimsValueBase);
  });

  hairline(ctx, layout.rule2Y);

  // 一句谈薪大实话
  sectionLabel(ctx, '一句谈薪大实话', 'THE TRUTH', layout.truthLabelBase);
  ctx.fillStyle = INK;
  ctx.font = font(800, 30);
  layout.truthLines.forEach((line, i) => {
    ctx.fillText(line, M, layout.truthFirstBase + i * layout.truthStep);
  });

  hairline(ctx, layout.rule3Y);

  // 可直接抄的 2 句谈薪稳场模板
  sectionLabel(ctx, '可直接抄的 2 句谈薪稳场模板', 'COPY-PASTE LINES', layout.scriptsLabelBase);
  [0, 1].forEach((itemIndex) => {
    const firstBase = layout.scriptFirstBases[itemIndex];
    ctx.fillStyle = GOLD_INK;
    ctx.font = font(800, 17);
    ctx.fillText(`0${itemIndex + 1}`, M, firstBase - 1);
    ctx.fillStyle = INK;
    ctx.font = font(600, 22);
    layout.scriptLines[itemIndex].forEach((line, i) => {
      ctx.fillText(line, layout.scriptTextX, firstBase + i * layout.scriptStep);
    });
  });
  ctx.save();
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(layout.scriptTextX, layout.scriptsDividerY);
  ctx.lineTo(R, layout.scriptsDividerY);
  ctx.stroke();
  ctx.restore();

  hairline(ctx, layout.rule4Y);

  // 下次谈薪千万别说的一句话
  sectionLabel(ctx, '下次谈薪千万别说的一句话', 'NEVER SAY THIS', layout.neverLabelBase, ACCENT);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 24);
  layout.neverLines.forEach((line, i) => {
    ctx.fillText(line, M, layout.neverFirstBase + i * layout.neverStep);
  });

  hairline(ctx, layout.rule5Y);

  // 克制的免责声明 + 落款
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15);
  ctx.fillText(layout.legalLines[0], M, layout.legalFirstBase);
  ctx.fillText(layout.legalLines[1], M, layout.legalSecondBase);

  ctx.font = font(600, 13);
  trackedText(ctx, '工位研究所 · 加薪与谈 Offer 气场战 · 第 17 号', M, layout.metaFootBase, 0.8);
}

export interface RaiseBattleExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

// 由 renderBudgetPoster 统一执行 toDataURL('image/png') 的 1080 宽 PNG 导出
export async function createRaiseBattleExport(
  payload: RaiseBattleExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas 2D 不可用');
  const layout = computeLayout(measureCtx, payload);
  return renderBudgetPoster({
    slug: 'raise-battle',
    title: '加薪与谈 Offer 气场战',
    platform,
    from: payload.score.personaKey,
    footerNote: raiseRarityNote(payload.score.personaKey),
    filenameBase: `工位研究所-谈薪气场战报卡-${payload.score.persona.model}`,
    logicalWidth: W,
    logicalHeight: layout.height,
    bg: '#F7F1E7',
    marginBg: '#F7F1E7',
    paint: (ctx) => paintPoster(ctx, payload, layout),
    footer: {
      bg: '#FCF8EE',
      ink: '#3A1B10',
      muted: '#6D574B',
      accent: '#9A3412',
      border: '#E3D2BC',
    },
  });
}

/** 供校验脚本静态检查：画布宽度、抬头高度与配色同源 */
export const RAISE_BATTLE_EXPORT_FIELDS = {
  width: W,
  headerHeight: HEADER_H,
  barStripe: BAR_STRIPE,
  ink: INK,
  accent: ACCENT,
  accentInk: ACCENT_INK,
  deep: DEEP,
  goldBright: GOLD_BRIGHT,
  paper: PAPER,
  canvasBg: CANVAS_BG,
} as const;

export function buildRaiseBattleTemplates(payload: RaiseBattleExportPayload): string {
  const { persona: result } = payload.score;
  return `${result.scripts[0]}\n${result.scripts[1]}`;
}

export function buildRaiseBattleCaption(
  payload: RaiseBattleExportPayload,
  duo?: RaiseDuoMatch | null,
): string {
  const { score } = payload;
  const { persona: result, index, serial, dims } = score;
  const pct = dimsPercent(dims);
  const lines = [
    `【加薪与谈 Offer 气场战】我的谈薪气场是「${result.title}」——${result.truth}`,
    `谈薪气场指数 ${index} / 100 · 底气锚定 ${pct.anchor} / 证据表达 ${pct.evidence} / 抗压稳场 ${pct.composure} · NO. ${serial}`,
    `下次谈薪千万别说：${result.never}`,
    '可直接抄的 2 句谈薪稳场模板：',
    `01 ${result.scripts[0]}`,
    `02 ${result.scripts[1]}`,
  ];
  if (duo) lines.push(buildRaiseDuoCaptionLine(duo));
  lines.push(
    `工位研究所 · 第 17 号《加薪与谈 Offer 气场战》，来合拍测测谁是你的谈薪搭子 👉 ${SHARE_URL}?from=${result.key}`,
    SHARE_HASHTAGS.join(' '),
  );
  return lines.join('\n');
}

/** 仅用于校验：把结果数组收窄为可读类型 */
export type { RaiseResult };