/**
 * 《副业搞钱体质测试》配色、原创极简 SVG 印章与「副业启动可行度仪表」表盘。
 * 几何同时供 DOM 内联 SVG、首页标本与 Canvas 导出海报复用，保证两处一致。
 */

export interface SideHustlePalette {
  /** 主题色：琥珀棕 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 琥珀金 */
  gold: string;
  goldBright: string;
  /** 复古执照深绿 */
  license: string;
  licenseInk: string;
  licenseSoft: string;
  /** 墨色与纸张 */
  ink: string;
  muted: string;
  paper: string;
  paperTint: string;
  canvasBg: string;
  rule: string;
  ruleStrong: string;
}

export const SIDE_HUSTLE_PALETTE: SideHustlePalette = {
  accent: '#B45309',
  accentInk: '#92400E',
  accentSoft: '#FBEED0',
  gold: '#CA8A04',
  goldBright: '#FACC15',
  license: '#14532D',
  licenseInk: '#0F3D22',
  licenseSoft: '#DCEFE2',
  ink: '#1C1917',
  muted: '#6B5E4E',
  paper: '#FFFDF4',
  paperTint: '#F7F1DF',
  canvasBg: '#EFE7D2',
  rule: '#D9CEB2',
  ruleStrong: '#14532D',
};

/** 原创极简 SVG 印章几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const SEAL_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  outerR: 55,
  outerW: 4.5,
  innerR: 47,
  innerW: 1.8,
  dotRingR: 40,
  starR: 21,
  starInnerR: 8.8,
  starPoints: 5,
} as const;

/** 副业启动可行度仪表几何（viewBox 0 0 200 118，半圆 180°） */
export const GAUGE_GEOMETRY = {
  viewW: 200,
  viewH: 118,
  cx: 100,
  cy: 106,
  r: 82,
  tickInner: 67,
  tickOuter: 77,
  needleR: 58,
  needleW: 5,
  hubR: 7.5,
  /** 刻度值：0 / 25 / 50 / 75 / 100 */
  ticks: [0, 25, 50, 75, 100] as const,
} as const;

function round2(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, '');
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** 表盘角度（度）：0 → 左端 180°，100 → 右端 0° */
function polar(cx: number, cy: number, radius: number, value: number): { x: number; y: number } {
  const theta = Math.PI * (1 - clampPercent(value) / 100);
  return { x: cx + radius * Math.cos(theta), y: cy - radius * Math.sin(theta) };
}

/** 指针旋转角（度）：值 0 指左（-90°），值 100 指右（+90°） */
export function gaugeNeedleAngle(value: number): number {
  return -90 + clampPercent(value) * 1.8;
}

/** 五角星顶点（Canvas 与 SVG 共用） */
export function starPolygon(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  rotationDeg = -90,
): Array<[number, number]> {
  const result: Array<[number, number]> = [];
  const total = points * 2;
  for (let i = 0; i < total; i += 1) {
    const radius = i % 2 === 0 ? outerR : innerR;
    const angle = ((rotationDeg + (i * 360) / total) * Math.PI) / 180;
    result.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return result;
}

function starPathD(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts = starPolygon(cx, cy, outerR, innerR, SEAL_GEOMETRY.starPoints);
  return `${pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${round2(x)} ${round2(y)}`).join(' ')} Z`;
}

/** 印章一圈小圆点（模拟钢印齿边） */
export function sealDots(): Array<{ x: number; y: number }> {
  const g = SEAL_GEOMETRY;
  const dots: Array<{ x: number; y: number }> = [];
  const count = 24;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    dots.push({
      x: g.cx + g.dotRingR * Math.cos(angle),
      y: g.cy + g.dotRingR * Math.sin(angle),
    });
  }
  return dots;
}

export interface SealSvgOptions {
  className?: string;
  label?: string;
}

/** 原创极简 SVG 印章：双环 + 齿点 + 五角星（透明底，直接用 currentColor） */
export function permitSealSvg(options: SealSvgOptions = {}): string {
  const { className = '', label } = options;
  const g = SEAL_GEOMETRY;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const dots = sealDots()
    .map((dot) => `<circle cx="${round2(dot.x)}" cy="${round2(dot.y)}" r="1.5" fill="currentColor"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.outerR}" stroke="currentColor" stroke-width="${g.outerW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerR}" stroke="currentColor" stroke-width="${g.innerW}"/>
  ${dots}
  <path d="${starPathD(g.cx, g.cy, g.starR, g.starInnerR)}" fill="currentColor"/>
</svg>`;
}

export interface GaugeDialOptions {
  /** 0–100 的副业启动可行度 */
  value: number;
  className?: string;
  /** 传入时作为 aria-label；默认装饰性隐藏（数字读数在 HTML 里） */
  label?: string;
}

/** 半圆表盘：底轨 + 金色进度弧 + 刻度 + 指针（供 DOM 初始渲染与实时更新复用） */
export function gaugeDialSvg(options: GaugeDialOptions): string {
  const { value, className = '', label } = options;
  const g = GAUGE_GEOMETRY;
  const v = clampPercent(value);
  const start = polar(g.cx, g.cy, g.r, 0);
  const end = polar(g.cx, g.cy, g.r, 100);
  const arcD = `M${round2(start.x)} ${round2(start.y)} A${g.r} ${g.r} 0 0 1 ${round2(end.x)} ${round2(end.y)}`;
  const ticks = g.ticks
    .map((tick) => {
      const inner = polar(g.cx, g.cy, g.tickInner, tick);
      const outer = polar(g.cx, g.cy, g.tickOuter, tick);
      return `<line x1="${round2(inner.x)}" y1="${round2(inner.y)}" x2="${round2(outer.x)}" y2="${round2(outer.y)}" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`;
    })
    .join('');
  const angle = gaugeNeedleAngle(v);
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.viewW} ${g.viewH}" class="${className}" fill="none" ${a11y}>
  <path d="${arcD}" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity="0.22"/>
  <path id="sh-dial-arc" d="${arcD}" pathLength="100" stroke="#FACC15" stroke-width="10" stroke-linecap="round" stroke-dasharray="${round2(v)} 100"/>
  ${ticks}
  <g id="sh-dial-needle" class="sh-dial-needle" style="transform-origin:${g.cx}px ${g.cy}px;transform:rotate(${round2(angle)}deg)">
    <line x1="${g.cx}" y1="${g.cy}" x2="${g.cx}" y2="${g.cy - g.needleR}" stroke="#FFF7D6" stroke-width="${g.needleW}" stroke-linecap="round"/>
  </g>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.hubR}" fill="#FACC15"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="2.6" fill="#14532D"/>
</svg>`;
}