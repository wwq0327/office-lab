/**
 * 《你的工位赚钱性价比小票》原创热敏小票视觉零件。
 * 条码宽度序列同时供 DOM 内联 SVG 与 Canvas 导出海报复用，保证两处一致。
 */

export interface ReceiptPalette {
  /** 主题色（深青绿） */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 收银荧光绿印章 */
  green: string;
  /** 热敏小票炭墨 */
  ink: string;
  muted: string;
  paper: string;
  paperEdge: string;
  rule: string;
  ruleStrong: string;
}

export const RECEIPT_PALETTE: ReceiptPalette = {
  accent: '#0F766E',
  accentInk: '#115E59',
  accentSoft: '#DDF4EF',
  green: '#16A34A',
  ink: '#18181B',
  muted: '#57534E',
  paper: '#FFFDF7',
  paperEdge: '#EBE6DA',
  rule: '#D6D3D1',
  ruleStrong: '#A8A29E',
};

/** 条码绘图区宽度（SVG viewBox 与 Canvas 共享的抽象单位） */
export const BARCODE_UNITS = 160;
export const BARCODE_HEIGHT_UNITS = 36;

function seedState(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 2463534242;
}

export interface BarcodeBar {
  x: number;
  w: number;
}

/** 由流水号确定生成条码竖条（单位坐标，总宽 160） */
export function barcodeBars(seed: string): BarcodeBar[] {
  let state = seedState(seed);
  const next = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const bars: BarcodeBar[] = [];
  let cursor = 0;
  while (cursor < BARCODE_UNITS - 4) {
    const barWidth = 2 + Math.floor(next() * 4);
    const gap = 2 + Math.floor(next() * 4);
    if (cursor + barWidth > BARCODE_UNITS) break;
    bars.push({ x: cursor, w: barWidth });
    cursor += barWidth + gap;
  }
  return bars;
}

export interface BarcodeSvgOptions {
  seed: string;
  className?: string;
  color?: string;
}

export function barcodeSvg(options: BarcodeSvgOptions): string {
  const { seed, className = '', color = RECEIPT_PALETTE.ink } = options;
  const rects = barcodeBars(seed)
    .map(
      (bar) =>
        `<rect x="${bar.x}" y="0" width="${bar.w}" height="${BARCODE_HEIGHT_UNITS}" fill="${color}"/>`,
    )
    .join('');
  return `<svg class="${className}" viewBox="0 0 ${BARCODE_UNITS} ${BARCODE_HEIGHT_UNITS}" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}
