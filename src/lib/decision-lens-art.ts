/**
 * 《职场决策：直觉 vs 理性天平》配色、原创极简「同心光学镜片刻度」SVG 与品牌扫码区几何。
 * 几何同时供 DOM 内联 SVG 与 Canvas 导出海报复用，保证两处一致。
 */

export interface DecisionPalette {
  /** 主题色：深光学炭蓝 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 光学青蓝 */
  cyan: string;
  cyanInk: string;
  cyanSoft: string;
  /** 焦距琥珀 */
  amber: string;
  amberInk: string;
  amberSoft: string;
  /** 页面与纸面 */
  bg: string;
  panel: string;
  paper: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  ruleStrong: string;
  canvasBg: string;
}

export const DECISION_PALETTE: DecisionPalette = {
  accent: '#0F172A',
  accentInk: '#0F172A',
  accentSoft: '#E2E8F0',
  cyan: '#0284C7',
  cyanInk: '#0369A1',
  cyanSoft: '#E0F2FE',
  amber: '#D97706',
  amberInk: '#B45309',
  amberSoft: '#FEF3C7',
  bg: '#060C18',
  panel: '#0F1B33',
  paper: '#F4F8FC',
  ink: '#0F172A',
  inkSoft: '#334155',
  muted: '#64748B',
  rule: '#CBD5E1',
  ruleStrong: '#0F172A',
  canvasBg: '#040914',
};

/** 原创同心光学镜片刻度几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const LENS_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  ringR: 54,
  ringW: 3.6,
  innerRingR: 45.5,
  innerRingW: 1.3,
  tickCount: 24,
  majorEvery: 3,
  tickOuter: 50.2,
  tickInner: 46.6,
  majorInner: 43.2,
  lensR: 30,
  midR: 19,
  coreR: 7,
  axisOuter: 112,
  axisNear: 8,
  axisGap: 30,
  axisEnd: 90,
  cardinalDots: [
    { x: 60, y: 30 },
    { x: 90, y: 60 },
    { x: 60, y: 90 },
    { x: 30, y: 60 },
  ],
} as const;

export interface LensTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

/** 生成 24 格镜头对焦刻度线（每 3 格为长刻度） */
export function lensTicks(): LensTick[] {
  const g = LENS_GEOMETRY;
  const ticks: LensTick[] = [];
  for (let i = 0; i < g.tickCount; i += 1) {
    const angle = (i / g.tickCount) * Math.PI * 2 - Math.PI / 2;
    const major = i % g.majorEvery === 0;
    const inner = major ? g.majorInner : g.tickInner;
    ticks.push({
      x1: g.cx + Math.cos(angle) * inner,
      y1: g.cy + Math.sin(angle) * inner,
      x2: g.cx + Math.cos(angle) * g.tickOuter,
      y2: g.cy + Math.sin(angle) * g.tickOuter,
      major,
    });
  }
  return ticks;
}

export interface EmblemSvgOptions {
  className?: string;
  label?: string;
  /** 只画镜片主体（校准仪转盘用，省略外圈刻度） */
  bare?: boolean;
}

/** 原创极简同心光学镜片刻度：双环 + 24 格对焦刻度 + 三镜片 + 十字光轴（透明底，用 currentColor） */
export function decisionEmblemSvg(options: EmblemSvgOptions = {}): string {
  const { className = '', label, bare = false } = options;
  const g = LENS_GEOMETRY;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const ticks = lensTicks()
    .map(
      (tick) =>
        `<line x1="${tick.x1.toFixed(2)}" y1="${tick.y1.toFixed(2)}" x2="${tick.x2.toFixed(2)}" y2="${tick.y2.toFixed(2)}" stroke-width="${tick.major ? 2.4 : 1.4}" stroke-linecap="round"/>`,
    )
    .join('');
  const dots = g.cardinalDots
    .map((dot) => `<circle cx="${dot.x}" cy="${dot.y}" r="1.9" fill="currentColor" stroke="none"/>`)
    .join('');
  const outer = bare
    ? `<circle cx="${g.cx}" cy="${g.cy}" r="${g.innerRingR}" stroke="currentColor" stroke-width="${g.innerRingW}" opacity="0.7"/>`
    : `<circle cx="${g.cx}" cy="${g.cy}" r="${g.ringR}" stroke="currentColor" stroke-width="${g.ringW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerRingR}" stroke="currentColor" stroke-width="${g.innerRingW}" opacity="0.6"/>
  <g stroke="currentColor">${ticks}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  ${outer}
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.lensR}" stroke="currentColor" stroke-width="2"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.midR}" stroke="currentColor" stroke-width="1.4" opacity="0.72"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.coreR}" stroke="currentColor" stroke-width="1.6" opacity="0.9"/>
  <g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.85">
    <line x1="${g.axisNear}" y1="${g.cy}" x2="${g.axisGap}" y2="${g.cy}"/>
    <line x1="${g.axisEnd}" y1="${g.cy}" x2="${g.axisOuter}" y2="${g.cy}"/>
    <line x1="${g.cx}" y1="${g.axisNear}" x2="${g.cx}" y2="${g.axisGap}"/>
    <line x1="${g.cx}" y1="${g.axisEnd}" x2="${g.cx}" y2="${g.axisOuter}"/>
  </g>
  ${dots}
  <circle cx="${g.cx}" cy="${g.cy}" r="2.6" fill="currentColor" stroke="none"/>
</svg>`;
}

/** 朋友圈「品牌扫码区」几何：纯前端 Canvas 绘制，无外链、无第三方二维码库 */
export const SCAN_BLOCK = {
  grid: 9,
  finder: 3,
  quiet: 2,
  size: 96,
} as const;
