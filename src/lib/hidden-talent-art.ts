/**
 * 《你的隐藏职场天赋》原创四维星图几何。
 * 同一份几何数据既生成 DOM 内联 SVG（开场 / 实时星图 / 结果卡 / 首页标本），
 * 也供 Canvas 导出海报绘制，保证 DOM 与 Canvas 同构。
 */

export type StarDim = 'execution' | 'influence' | 'relationship' | 'strategic';
export type StarValues = Record<StarDim, number>;

export const STAR_BOX = 300;
export const STAR_CENTER = 150;
/** 亮度 100 时的顶点半径 */
export const STAR_MAX_R = 92;
/** 亮度 0 时的顶点半径（保留小菱形，星图始终可读） */
export const STAR_MIN_R = 24;

export interface StarAxis {
  key: StarDim;
  label: string;
  /** 角度：-90 正上，0 正右，90 正下，180 正左 */
  angle: number;
  labelX: number;
  labelY: number;
  valueX: number;
  valueY: number;
  anchor: 'middle' | 'start' | 'end';
}

/** 四维轴：上战略、右影响、下执行、左关系 */
export const STAR_AXES: StarAxis[] = [
  {
    key: 'strategic',
    label: '战略力',
    angle: -90,
    labelX: 150,
    labelY: 22,
    valueX: 150,
    valueY: 41,
    anchor: 'middle',
  },
  {
    key: 'influence',
    label: '影响力',
    angle: 0,
    labelX: 293,
    labelY: 144,
    valueX: 293,
    valueY: 163,
    anchor: 'end',
  },
  {
    key: 'execution',
    label: '执行力',
    angle: 90,
    labelX: 150,
    labelY: 288,
    valueX: 150,
    valueY: 268,
    anchor: 'middle',
  },
  {
    key: 'relationship',
    label: '关系力',
    angle: 180,
    labelX: 7,
    labelY: 144,
    valueX: 7,
    valueY: 163,
    anchor: 'start',
  },
];

function clampValue(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function starRadius(value: number): number {
  return STAR_MIN_R + (clampValue(value) / 100) * (STAR_MAX_R - STAR_MIN_R);
}

export function starPoint(key: StarDim, value: number): { x: number; y: number } {
  const axis = STAR_AXES.find((item) => item.key === key);
  if (!axis) throw new Error(`Unknown star axis: ${key}`);
  const rad = (axis.angle * Math.PI) / 180;
  const r = starRadius(value);
  return {
    x: STAR_CENTER + Math.cos(rad) * r,
    y: STAR_CENTER + Math.sin(rad) * r,
  };
}

export function formatCoord(value: number): string {
  return value.toFixed(2);
}

export function starPolygonPoints(values: Partial<StarValues> = {}): string {
  return STAR_AXES.map((axis) => {
    const point = starPoint(axis.key, values[axis.key] ?? 0);
    return `${formatCoord(point.x)},${formatCoord(point.y)}`;
  }).join(' ');
}

/** 菱形刻度环（按最大半径的比例） */
export const STAR_GUIDE_SCALES = [0.34, 0.66, 1] as const;

export function guideDiamond(scale: number): Array<{ x: number; y: number }> {
  const r = STAR_MAX_R * scale;
  return [
    { x: STAR_CENTER, y: STAR_CENTER - r },
    { x: STAR_CENTER + r, y: STAR_CENTER },
    { x: STAR_CENTER, y: STAR_CENTER + r },
    { x: STAR_CENTER - r, y: STAR_CENTER },
  ];
}

export function guideDiamondPoints(scale: number): string {
  return guideDiamond(scale)
    .map((point) => `${formatCoord(point.x)},${formatCoord(point.y)}`)
    .join(' ');
}

export function axisEnd(key: StarDim): { x: number; y: number } {
  const axis = STAR_AXES.find((item) => item.key === key);
  if (!axis) throw new Error(`Unknown star axis: ${key}`);
  const rad = (axis.angle * Math.PI) / 180;
  return {
    x: STAR_CENTER + Math.cos(rad) * STAR_MAX_R,
    y: STAR_CENTER + Math.sin(rad) * STAR_MAX_R,
  };
}

/** 浏览器端把最新四维亮度写回 DOM 星图（多边形、顶点、数值） */
export function applyStarValues(root: ParentNode, values: StarValues): void {
  const shape = root.querySelector<SVGPolygonElement>('[data-star-shape]');
  if (shape) shape.setAttribute('points', starPolygonPoints(values));
  for (const axis of STAR_AXES) {
    const value = Math.round(clampValue(values[axis.key] ?? 0));
    const dot = root.querySelector<SVGCircleElement>(`[data-star-dot="${axis.key}"]`);
    if (dot) {
      const point = starPoint(axis.key, value);
      dot.setAttribute('cx', formatCoord(point.x));
      dot.setAttribute('cy', formatCoord(point.y));
    }
    const text = root.querySelector<SVGTextElement>(`[data-star-value="${axis.key}"]`);
    if (text) text.textContent = String(value);
  }
}

export interface StarSvgOptions {
  className?: string;
  values?: Partial<StarValues>;
  /** 是否绘制四维标签与数值（小尺寸标本可关掉） */
  showLabels?: boolean;
  /** 纯装饰（aria-hidden） */
  decorative?: boolean;
  ariaLabel?: string;
}

/**
 * 输出内联 SVG 四维星图。
 * data-star-shape / data-star-dot / data-star-value 供浏览器端实时更新。
 */
export function starSvg(options: StarSvgOptions = {}): string {
  const {
    className = 'ht-star-svg',
    values = {},
    showLabels = true,
    decorative = false,
    ariaLabel = '四维天赋星图：战略力、影响力、执行力、关系力',
  } = options;

  const guides = STAR_GUIDE_SCALES.map(
    (scale) =>
      `<polygon points="${guideDiamondPoints(scale)}" fill="none" stroke="rgba(229,181,92,0.2)" stroke-width="1"/>`,
  ).join('');

  const axes = STAR_AXES.map((axis) => {
    const end = axisEnd(axis.key);
    return `<line x1="${STAR_CENTER}" y1="${STAR_CENTER}" x2="${formatCoord(end.x)}" y2="${formatCoord(end.y)}" stroke="rgba(229,181,92,0.26)" stroke-width="1"/>`;
  }).join('');

  const dots = STAR_AXES.map((axis) => {
    const point = starPoint(axis.key, values[axis.key] ?? 0);
    return `<circle data-star-dot="${axis.key}" cx="${formatCoord(point.x)}" cy="${formatCoord(point.y)}" r="4.4" fill="#F6D68F" stroke="#111827" stroke-width="1.6"/>`;
  }).join('');

  const labels = showLabels
    ? STAR_AXES.map((axis) => {
        const value = Math.round(clampValue(values[axis.key] ?? 0));
        return [
          `<text data-star-label="${axis.key}" x="${axis.labelX}" y="${axis.labelY}" text-anchor="${axis.anchor}" font-size="15" font-weight="600" fill="#EAD9B4">${axis.label}</text>`,
          `<text data-star-value="${axis.key}" x="${axis.valueX}" y="${axis.valueY}" text-anchor="${axis.anchor}" font-size="17" font-weight="800" fill="#F3D08A">${value}</text>`,
        ].join('');
      }).join('')
    : '';

  const a11y = decorative
    ? 'aria-hidden="true"'
    : `role="img" aria-label="${ariaLabel}"`;

  return [
    `<svg class="${className}" viewBox="0 0 ${STAR_BOX} ${STAR_BOX}" xmlns="http://www.w3.org/2000/svg" ${a11y}>`,
    `<circle cx="${STAR_CENTER}" cy="${STAR_CENTER}" r="${STAR_MAX_R}" fill="rgba(229,181,92,0.05)"/>`,
    guides,
    axes,
    `<polygon data-star-shape points="${starPolygonPoints(values)}" fill="rgba(229,181,92,0.24)" stroke="#E5B55C" stroke-width="2.2" stroke-linejoin="round"/>`,
    dots,
    `<circle cx="${STAR_CENTER}" cy="${STAR_CENTER}" r="2" fill="rgba(246,214,143,0.6)"/>`,
    labels,
    '</svg>',
  ].join('');
}
