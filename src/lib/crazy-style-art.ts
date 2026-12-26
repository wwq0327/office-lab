/**
 * 《职场发疯文学体质鉴定》配色、原创极简「书签刊物印章」SVG 与品牌扫码区几何。
 * 几何同时供 DOM 内联 SVG 与 Canvas 导出海报复用，保证两处一致。
 */

export interface CrazyPalette {
  /** 主题色：刊物绯红 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 墨黑 */
  ink: string;
  inkSoft: string;
  /** 暖象牙白纸面 */
  paper: string;
  paperAlt: string;
  /** 画布外底：暖米纸 */
  canvasBg: string;
  /** 细分割线 / 强分割线 */
  rule: string;
  ruleStrong: string;
  muted: string;
}

export const CRAZY_PALETTE: CrazyPalette = {
  accent: '#BE123C',
  accentInk: '#9F1239',
  accentSoft: '#FCE8EB',
  ink: '#18181B',
  inkSoft: '#3F3F46',
  paper: '#FAF7F2',
  paperAlt: '#F3EDE3',
  canvasBg: '#EAE2D5',
  rule: '#D8CFC2',
  ruleStrong: '#18181B',
  muted: '#6B635B',
};

/** 原创极简「书签刊物印章」几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const EMBLEM_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  ringR: 52,
  ringW: 4,
  innerRingR: 44.5,
  innerRingW: 1.4,
  /** 书签丝带：顶部矩形 + 底部 V 形缺口 */
  ribbon: {
    left: 51,
    right: 69,
    top: 27,
    bottom: 73,
    notchTip: 64.5,
    notchX: 60,
  },
  /** 丝带上的两道刊名压纹 */
  ribbonLines: [
    { x1: 55.5, y1: 37, x2: 64.5, y2: 37 },
    { x1: 55.5, y1: 44, x2: 64.5, y2: 44 },
  ],
  /** 两侧星芒（+ 字形） */
  sparks: [
    { x: 36, y: 54, arm: 4.2 },
    { x: 84, y: 54, arm: 4.2 },
  ],
  dots: [
    { x: 42, y: 86 },
    { x: 60, y: 88 },
    { x: 78, y: 86 },
  ],
} as const;

export interface EmblemSvgOptions {
  className?: string;
  label?: string;
}

/** 原创极简书签刊物印章：双环 + 书签丝带 + 星芒（透明底，用 currentColor） */
export function crazyEmblemSvg(options: EmblemSvgOptions = {}): string {
  const { className = '', label } = options;
  const g = EMBLEM_GEOMETRY;
  const r = g.ribbon;
  const ribbonPath = `M${r.left} ${r.top} H${r.right} V${r.bottom} L${r.notchX} ${r.notchTip - 0.5} L${r.left} ${r.bottom} Z`;
  const ribbonLines = g.ribbonLines
    .map((line) => `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}"/>`)
    .join('');
  const sparks = g.sparks
    .map(
      (spark) =>
        `<line x1="${spark.x - spark.arm}" y1="${spark.y}" x2="${spark.x + spark.arm}" y2="${spark.y}"/><line x1="${spark.x}" y1="${spark.y - spark.arm}" x2="${spark.x}" y2="${spark.y + spark.arm}"/>`,
    )
    .join('');
  const dots = g.dots.map((dot) => `<circle cx="${dot.x}" cy="${dot.y}" r="1.8" fill="currentColor" stroke="none"/>`).join('');
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.ringR}" stroke="currentColor" stroke-width="${g.ringW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerRingR}" stroke="currentColor" stroke-width="${g.innerRingW}" opacity="0.6"/>
  <path d="${ribbonPath}" fill="currentColor" stroke="none"/>
  <g stroke="#FAF7F2" stroke-width="2" stroke-linecap="round">${ribbonLines}</g>
  <g stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${sparks}</g>
  ${dots}
</svg>`;
}

/** 朋友圈「品牌扫码区」几何：纯前端 Canvas 绘制，无外链、无第三方二维码库 */
export const SCAN_BLOCK = {
  grid: 9,
  finder: 3,
  quiet: 2,
  size: 96,
} as const;