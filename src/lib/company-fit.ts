import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { LEGAL_DISCLAIMER } from '../data/catalog';
import {
  CANVAS_SANS,
  CANVAS_SERIF,
  createCanvas,
  drawBarcode,
  fitFontSize,
  wrapLines,
} from './canvas-kit';
import {
  CAPTION_HASHTAGS,
  DIMENSIONS,
  type DimScores,
  type FitResult,
  type FitScore,
} from './company-fit-core';

const INK = '#141322';
const INK_SOFT = '#3A3852';
const MUTED = '#5C5A78';
const LINE = '#DDDAF0';
const LINE_STRONG = '#C4C0E3';
const TRACK = '#E7E4F5';
const PAPER = '#FCFBFF';
const ACCENT = '#4F46E5';
const ACCENT_INK = '#3B32C4';

const W = 900;
const H = 1680;

function font(weight: number, size: number, family: string): string {
  return `${weight} ${size}px ${family}`;
}

function rule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string = LINE,
  width = 1.5,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function paragraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baseline: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, index) => ctx.fillText(line, x, baseline + index * lineHeight));
  return baseline + lines.length * lineHeight;
}

export function formatFitDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildCompanyFitCaption(result: FitResult, values: DimScores): string {
  return [
    `我的职场栖息地是「${result.name}」（${result.code}）。`,
    `四维适配：自主权 ${values.autonomy} · 确定性 ${values.certainty} · 协作密度 ${values.collab} · 抗不确定性 ${values.risk}`,
    `测完《大厂 / 小厂 / 自由职业适配度》，原来最适合我的土壤是这里。`,
    `你也来测测 👉 https://wanqing.wang/office-lab/company-fit/`,
    CAPTION_HASHTAGS,
  ].join('\n');
}

function paintBoardingPass(
  ctx: CanvasRenderingContext2D,
  payload: { result: FitResult; values: DimScores; date: string },
): void {
  const { result, values, date } = payload;
  const X = 76;
  const R = 824;
  const CW = R - X;

  // Paper ground + aviation accent bands
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 10, W, 10);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---------- Header ----------
  ctx.fillStyle = INK;
  ctx.font = font(700, 22, CANVAS_SANS);
  ctx.fillText('工位研究所 · 职业栖息地登机牌', X, 80);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15, CANVAS_SANS);
  ctx.fillText('BOARDING PASS · 天赋搞钱 · 职场土壤检测', X, 108);

  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText('NO.', R, 68);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 22, CANVAS_SANS);
  ctx.fillText(result.no, R, 96);
  ctx.textAlign = 'left';
  rule(ctx, X, 130, R, INK, 2);

  // ---------- Route ----------
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15, CANVAS_SANS);
  ctx.fillText('FROM · 当前工位', X, 164);
  ctx.textAlign = 'right';
  ctx.fillText('TO · 适合你的土壤', R, 164);
  ctx.textAlign = 'left';

  ctx.fillStyle = INK;
  ctx.font = font(800, 46, CANVAS_SANS);
  ctx.fillText('CUR', X, 216);
  ctx.textAlign = 'right';
  ctx.fillStyle = ACCENT_INK;
  ctx.fillText(result.code, R, 216);
  ctx.textAlign = 'left';

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 15, CANVAS_SANS);
  ctx.fillText('眼下这一站', X, 242);
  ctx.textAlign = 'right';
  ctx.fillText(result.en, R, 242);
  ctx.textAlign = 'left';

  // Dotted flight path + arrowhead
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(334, 196);
  ctx.lineTo(560, 196);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(582, 185);
  ctx.lineTo(608, 196);
  ctx.lineTo(582, 207);
  ctx.closePath();
  ctx.fill();

  // ---------- Destination ----------
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 15, CANVAS_SANS);
  ctx.fillText('目的地 · DESTINATION', X, 300);

  const nameSize = fitFontSize(ctx, result.name, CW, 104, 76, (size) =>
    font(800, size, CANVAS_SERIF),
  );
  ctx.fillStyle = INK;
  ctx.font = font(800, nameSize, CANVAS_SERIF);
  ctx.fillText(result.name, X, 412);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(600, 28, CANVAS_SERIF);
  paragraph(ctx, result.subtitle, X, 462, CW, 38, 1);

  rule(ctx, X, 494, R, LINE, 1.5);

  // ---------- 4 dimension bars ----------
  const trackX = 240;
  const trackW = 470;
  for (let i = 0; i < DIMENSIONS.length; i += 1) {
    const { key, label } = DIMENSIONS[i];
    const top = 518 + i * 64;
    const value = values[key];

    ctx.fillStyle = INK;
    ctx.font = font(700, 23, CANVAS_SANS);
    ctx.fillText(label, X, top + 26);

    ctx.fillStyle = TRACK;
    ctx.beginPath();
    ctx.roundRect(trackX, top + 10, trackW, 8, 4);
    ctx.fill();
    const fillW = Math.max(8, (trackW * value) / 100);
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.roundRect(trackX, top + 10, fillW, 8, 4);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = ACCENT_INK;
    ctx.font = font(800, 28, CANVAS_SANS);
    ctx.fillText(String(value), R, top + 28);
    ctx.textAlign = 'left';
  }
  rule(ctx, X, 772, R, LINE, 1.5);

  // ---------- Meta strip ----------
  const metaCols: Array<{ label: string; value: string }> = [
    { label: 'GATE', value: result.gate },
    { label: 'SEAT', value: result.seat },
    { label: 'CLASS', value: '适配舱' },
    { label: 'DATE', value: date },
  ];
  metaCols.forEach((item, index) => {
    const colX = X + index * 187;
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 14, CANVAS_SANS);
    ctx.fillText(item.label, colX, 804);
    ctx.fillStyle = INK;
    ctx.font = font(700, 26, CANVAS_SANS);
    ctx.fillText(item.value, colX, 840);
  });

  // Perforation
  ctx.save();
  ctx.setLineDash([8, 7]);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X, 874);
  ctx.lineTo(R, 874);
  ctx.stroke();
  ctx.restore();

  // ---------- Note 1: 一句大实话 ----------
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 18, CANVAS_SANS);
  ctx.fillText('一句大实话', X, 920);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(X, 930, 48, 3);

  ctx.fillStyle = INK;
  ctx.font = font(600, 28, CANVAS_SERIF);
  paragraph(ctx, result.truth, X, 974, CW, 44, 4);

  // ---------- Note 2: 选工作避坑提醒 ----------
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 18, CANVAS_SANS);
  ctx.fillText('选工作避坑提醒', X, 1154);

  ctx.fillStyle = INK_SOFT;
  ctx.font = font(500, 25, CANVAS_SANS);
  paragraph(ctx, result.pitfall, X, 1198, CW, 38, 3);

  // ---------- Note 3: 下次面试必问问题 ----------
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 18, CANVAS_SANS);
  ctx.fillText('下次面试必问问题', X, 1318);

  ctx.fillStyle = ACCENT;
  ctx.fillRect(X, 1334, 4, 78);

  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(600, 27, CANVAS_SERIF);
  paragraph(ctx, result.interview, X + 20, 1358, CW - 20, 42, 2);

  rule(ctx, X, 1446, R, LINE, 1.5);

  // ---------- Stub: barcode + gate ----------
  drawBarcode(ctx, X, 1468, 410, 54, `${result.code}-${date}`, INK);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 14, CANVAS_SANS);
  ctx.fillText(`${result.no} · ${result.code}`, X, 1544);

  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = font(800, 22, CANVAS_SANS);
  ctx.fillText(`GATE ${result.gate} · SEAT ${result.seat}`, R, 1488);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 16, CANVAS_SANS);
  ctx.fillText(`CLASS 适配舱 · ${date}`, R, 1520);
  ctx.fillStyle = ACCENT_INK;
  ctx.font = font(700, 18, CANVAS_SANS);
  ctx.fillText(`CUR → ${result.code}`, R, 1550);
  ctx.textAlign = 'left';

  rule(ctx, X, 1576, R, LINE, 1.5);

  // ---------- Legal disclaimer (inside the exported poster) ----------
  const legalCut = LEGAL_DISCLAIMER.lastIndexOf('，') + 1;
  const legalLines = [LEGAL_DISCLAIMER.slice(0, legalCut), LEGAL_DISCLAIMER.slice(legalCut)];
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 17, CANVAS_SANS);
  legalLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, 1612 + index * 28);
  });
  ctx.textAlign = 'left';
}

export interface CompanyFitExportPayload {
  result: FitResult;
  values: DimScores;
  date: string;
}

export interface CompanyFitExport {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export async function createCompanyFitExport(
  payload: CompanyFitExportPayload,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'company-fit',
    title: '大厂 / 小厂 / 自由职业适配度',
    platform,
    filenameBase: `工位研究所-职场土壤登机牌-${payload.result.name}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#F4F3FF',
    marginBg: '#F1F0FF',
    paint: (ctx) => paintBoardingPass(ctx, payload),
    footer: {
      height: 146,
      bg: '#F8F7FF',
      ink: '#141322',
      muted: '#5C5A78',
      accent: '#4F46E5',
      border: '#D4D1F3',
    },
  });
}

export function buildExportFromScore(
  score: FitScore,
  date: Date,
): CompanyFitExportPayload {
  return {
    result: score.result,
    values: score.values,
    date: formatFitDate(date),
  };
}
