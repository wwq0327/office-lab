/**
 * 《精神内耗 CT 报告》原创极简扫描环 + 脑波几何。
 * 同一份几何数据既生成 DOM 内联 SVG，也供 Canvas 导出绘制，保证同构。
 */

export const SCAN_BOX = 280;
export const SCAN_CENTER = 140;

export interface ScanRing {
  r: number;
  width: number;
  opacity: number;
  dash: string;
}

export const SCAN_RINGS: ScanRing[] = [
  { r: 120, width: 1, opacity: 0.24, dash: '' },
  { r: 94, width: 1.4, opacity: 0.38, dash: '3 6' },
  { r: 70, width: 1.6, opacity: 0.58, dash: '' },
  { r: 44, width: 2, opacity: 0.86, dash: '' },
];

export interface ScanSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** 12 条刻度 + 四向十字准星 */
export const SCAN_TICKS: ScanSegment[] = (() => {
  const ticks: ScanSegment[] = [];
  for (let i = 0; i < 12; i += 1) {
    const angle = (i * Math.PI) / 6;
    const inner = 124;
    const outer = 133;
    ticks.push({
      x1: SCAN_CENTER + Math.cos(angle) * inner,
      y1: SCAN_CENTER + Math.sin(angle) * inner,
      x2: SCAN_CENTER + Math.cos(angle) * outer,
      y2: SCAN_CENTER + Math.sin(angle) * outer,
    });
  }
  return ticks;
})();

/** 脑波折线（以扫描环中心为原点，横向 rx=72，幅度 amp=27） */
export const SCAN_WAVE: Array<[number, number]> = (() => {
  const shape: Array<[number, number]> = [
    [-1, 0.02],
    [-0.84, 0.05],
    [-0.7, 0.02],
    [-0.58, 0.12],
    [-0.46, -0.02],
    [-0.36, -0.2],
    [-0.26, -0.82],
    [-0.16, 0.52],
    [-0.08, 0.2],
    [0, 0.06],
    [0.08, 0.16],
    [0.16, -0.36],
    [0.24, -0.08],
    [0.34, 0.14],
    [0.46, 0.03],
    [0.6, -0.12],
    [0.72, 0.05],
    [0.86, 0.02],
    [1, 0],
  ];
  return shape.map(([fx, fy]) => [SCAN_CENTER + fx * 72, SCAN_CENTER + fy * 27]);
})();

/** 扇形扫描束（-90° → -30°） */
export const SCAN_SWEEP_PATH = (() => {
  const r = 120;
  const endX = SCAN_CENTER + r * Math.cos(-Math.PI / 6);
  const endY = SCAN_CENTER + r * Math.sin(-Math.PI / 6);
  return `M${SCAN_CENTER} ${SCAN_CENTER} L${SCAN_CENTER} ${SCAN_CENTER - r} A${r} ${r} 0 0 1 ${endX.toFixed(2)} ${endY.toFixed(2)} Z`;
})();

export function wavePath(): string {
  return SCAN_WAVE.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
}

export function ticksPath(): string {
  return SCAN_TICKS.map(
    (tick) => `M${tick.x1.toFixed(2)} ${tick.y1.toFixed(2)} L${tick.x2.toFixed(2)} ${tick.y2.toFixed(2)}`,
  ).join(' ');
}

export interface ScanSvgOptions {
  className?: string;
  /** 给 SVG 一个可访问性隐藏的装饰角色 */
  ariaHidden?: boolean;
}

/** 输出内联 SVG：使用 currentColor 描边，便于放进深青胶片或首页标本 */
export function scanSvg(options: ScanSvgOptions = {}): string {
  const { className = 'ct-scan-svg', ariaHidden = true } = options;
  const rings = SCAN_RINGS.map((ring) => {
    const dash = ring.dash ? ` stroke-dasharray="${ring.dash}"` : '';
    return `<circle cx="${SCAN_CENTER}" cy="${SCAN_CENTER}" r="${ring.r}" stroke-width="${ring.width}" opacity="${ring.opacity}"${dash}/>`;
  }).join('');
  return `<svg class="${className}" viewBox="0 0 ${SCAN_BOX} ${SCAN_BOX}" xmlns="http://www.w3.org/2000/svg" fill="none"${ariaHidden ? ' aria-hidden="true"' : ''}>
  <path d="${SCAN_SWEEP_PATH}" fill="currentColor" opacity="0.09"/>
  <g stroke="currentColor" stroke-linecap="round">
    ${rings}
    <path d="${ticksPath()}" stroke-width="1.4" opacity="0.62"/>
    <path d="M${SCAN_CENTER} 4V22 M${SCAN_CENTER} 258V276 M4 ${SCAN_CENTER}H22 M258 ${SCAN_CENTER}H276" stroke-width="1.6" opacity="0.48"/>
    <path d="${wavePath()}" stroke-width="2.8" stroke-linejoin="round" opacity="0.96"/>
  </g>
  <circle cx="${SCAN_CENTER}" cy="${SCAN_CENTER}" r="4" fill="currentColor"/>
  <circle cx="${SCAN_CENTER}" cy="${SCAN_CENTER}" r="10" stroke="currentColor" stroke-width="1.2" opacity="0.5" fill="none"/>
</svg>`;
}
