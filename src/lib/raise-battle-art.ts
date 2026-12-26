/**
 * 《加薪与谈 Offer 气场战》视觉素材：焦糖古铜红 + 象牙纸白 + 鎏金刻度。
 * 包含原创极简 SVG「天平筹码印章」（DOM / Canvas 同构）与筹码条刻度工具。
 */

export const RAISE_PALETTE = {
  accent: '#9A3412',
  accentInk: '#7C2D12',
  accentSoft: '#FBE9DC',
  gold: '#A16207',
  goldBright: '#EAB308',
  goldPale: '#FDE68A',
  goldInk: '#854D0E',
  deep: '#431407',
  deepInk: '#2B0C04',
  paper: '#FCF8EE',
  paperTint: '#F5ECD9',
  canvasBg: '#EFE4D0',
  ink: '#1F140E',
  muted: '#6F5B4A',
  rule: '#D9C7A8',
  ruleStrong: 'rgba(124, 45, 18, 0.28)',
} as const;

/** 天平筹码印章几何（viewBox 120 × 120，中心 60,60） */
export const SEAL_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  outerR: 55,
  outerW: 4.6,
  innerR: 47.5,
  innerW: 1.6,
  knobY: 24.5,
  knobR: 4.2,
  beamY: 40,
  beamHalf: 32,
  beamW: 4,
  pillarBottom: 86,
  baseHalf: 17,
  baseW: 4.4,
  panX: 31,
  panY: 57,
  panHalf: 10.5,
  panDrop: 13,
  panW: 2.4,
  coins: [
    { x: 52, y: 94.5, r: 2.1 },
    { x: 60, y: 96, r: 2.5 },
    { x: 68, y: 94.5, r: 2.1 },
  ],
} as const;

export interface SealSvgOptions {
  className?: string;
  /** 提供 label 时作为有语义的 img，否则对读屏隐藏（装饰用） */
  label?: string;
}

/** 原创极简 SVG「天平筹码印章」：双环 + 天平 + 底座筹码 */
export function battleSealSvg(options: SealSvgOptions = {}): string {
  const g = SEAL_GEOMETRY;
  const cls = options.className ? ` class="${options.className}"` : '';
  const a11y = options.label ? ` role="img" aria-label="${options.label}"` : ' aria-hidden="true"';
  const leftX = g.cx - g.panX;
  const rightX = g.cx + g.panX;
  const leftBowl = `M${leftX - g.panHalf} ${g.panY} Q${leftX} ${g.panY + g.panDrop} ${leftX + g.panHalf} ${g.panY} Z`;
  const rightBowl = `M${rightX - g.panHalf} ${g.panY} Q${rightX} ${g.panY + g.panDrop} ${rightX + g.panHalf} ${g.panY} Z`;
  const coins = g.coins
    .map((coin) => `<circle cx="${coin.x}" cy="${coin.y}" r="${coin.r}" fill="currentColor"/>`)
    .join('');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.size} ${g.size}" fill="none"${cls}${a11y}>`,
    `<circle cx="${g.cx}" cy="${g.cy}" r="${g.outerR}" stroke="currentColor" stroke-width="${g.outerW}"/>`,
    `<circle cx="${g.cx}" cy="${g.cy}" r="${g.innerR}" stroke="currentColor" stroke-width="${g.innerW}"/>`,
    `<circle cx="${g.cx}" cy="${g.knobY}" r="${g.knobR}" fill="currentColor"/>`,
    `<path d="M${g.cx - g.beamHalf} ${g.beamY}H${g.cx + g.beamHalf}" stroke="currentColor" stroke-width="${g.beamW}" stroke-linecap="round"/>`,
    `<path d="M${g.cx} ${g.knobY}V${g.pillarBottom}" stroke="currentColor" stroke-width="${g.beamW}" stroke-linecap="round"/>`,
    `<path d="M${g.cx - g.baseHalf} ${g.pillarBottom}H${g.cx + g.baseHalf}" stroke="currentColor" stroke-width="${g.baseW}" stroke-linecap="round"/>`,
    `<path d="M${leftX} ${g.beamY}L${leftX - g.panHalf} ${g.panY}M${leftX} ${g.beamY}L${leftX + g.panHalf} ${g.panY}" stroke="currentColor" stroke-width="${g.panW}" stroke-linecap="round"/>`,
    `<path d="${leftBowl}" fill="currentColor"/>`,
    `<path d="M${rightX} ${g.beamY}L${rightX - g.panHalf} ${g.panY}M${rightX} ${g.beamY}L${rightX + g.panHalf} ${g.panY}" stroke="currentColor" stroke-width="${g.panW}" stroke-linecap="round"/>`,
    `<path d="${rightBowl}" fill="currentColor"/>`,
    coins,
    `</svg>`,
  ].join('');
}

/** Canvas 版「天平筹码印章」：与 battleSealSvg 同一套几何，居中绘制 */
export function drawBattleSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  const g = SEAL_GEOMETRY;
  const k = size / g.size;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.arc(0, 0, g.outerR, 0, Math.PI * 2);
  ctx.lineWidth = g.outerW;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, g.innerR, 0, Math.PI * 2);
  ctx.lineWidth = g.innerW;
  ctx.stroke();

  const rel = (value: number) => value - g.cy;
  const knobY = rel(g.knobY);
  const beamY = rel(g.beamY);
  const pillarBottom = rel(g.pillarBottom);
  const panY = rel(g.panY);

  ctx.beginPath();
  ctx.arc(0, knobY, g.knobR, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-g.beamHalf, beamY);
  ctx.lineTo(g.beamHalf, beamY);
  ctx.lineWidth = g.beamW;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, knobY);
  ctx.lineTo(0, pillarBottom);
  ctx.lineWidth = g.beamW;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-g.baseHalf, pillarBottom);
  ctx.lineTo(g.baseHalf, pillarBottom);
  ctx.lineWidth = g.baseW;
  ctx.stroke();

  for (const dir of [-1, 1]) {
    const px = dir * g.panX;
    ctx.beginPath();
    ctx.moveTo(px, beamY);
    ctx.lineTo(px - g.panHalf, panY);
    ctx.moveTo(px, beamY);
    ctx.lineTo(px + g.panHalf, panY);
    ctx.lineWidth = g.panW;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - g.panHalf, panY);
    ctx.quadraticCurveTo(px, panY + g.panDrop, px + g.panHalf, panY);
    ctx.closePath();
    ctx.fill();
  }

  for (const coin of g.coins) {
    ctx.beginPath();
    ctx.arc(rel(coin.x), rel(coin.y), coin.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** 「期望薪资筹码条」共 10 格筹码 */
export const CHIP_COUNT = 10;

export function chipPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** 每格筹码代表 10 点气场，超过该格下沿即点亮 */
export function chipTicks(value: number): boolean[] {
  const pct = chipPercent(value);
  return Array.from({ length: CHIP_COUNT }, (_, i) => pct > i * 10);
}