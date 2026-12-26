/**
 * 《职场边界感防御测试》原创极简盾牌徽章。
 * 同一套路径数据既生成 DOM 内联 SVG（封面 / 实时盾牌防线仪 / 结果卡 / 首页标本），
 * 也供 Canvas 导出海报绘制，保证 DOM 与 Canvas 同构。
 */

export interface ShieldPalette {
  accent: string;
  ink: string;
  soft: string;
  paper: string;
}

/** 沉静紫罗兰主题色（页面与海报统一） */
export const SHIELD_PALETTE: ShieldPalette = {
  accent: '#6D28D9',
  ink: '#4C1D95',
  soft: '#EDE9FE',
  paper: '#FCFBFF',
};

/** viewBox 0 0 120 132 */
export const SHIELD_OUTER_PATH = 'M60 6 L106 22 V58 C106 86 86 107 60 122 C34 107 14 86 14 58 V22 Z';
export const SHIELD_INNER_PATH = 'M60 20 L94 33 V58 C94 79 79 95 60 106 C41 95 26 79 26 58 V33 Z';
export const SHIELD_CHECK_PATH = 'M43 64 L55 76 L79 52';

const FILL_TOP = 20;
const FILL_BOTTOM = 106;
const CHECK_WHITE_FROM = 60;

let clipSeq = 0;

function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, score));
}

/** 盾牌内液面起始 y（分数越高，防线越高） */
export function shieldFillY(score: number): number {
  const p = clampScore(score) / 100;
  return FILL_BOTTOM - (FILL_BOTTOM - FILL_TOP) * p;
}

export interface ShieldSvgOptions {
  /** 综合防御分 0–100，决定盾牌内填充高度 */
  score: number;
  className?: string;
  palette?: ShieldPalette;
  /** 无障碍标签；留空则视为纯装饰 */
  label?: string;
}

export function shieldSvg(options: ShieldSvgOptions): string {
  const { score, className = '', palette = SHIELD_PALETTE, label } = options;
  const value = Math.round(clampScore(score));
  const fillY = shieldFillY(value).toFixed(2);
  const checkColor = value >= CHECK_WHITE_FROM ? '#FFFFFF' : palette.ink;
  const clipId = `bs-shield-clip-${(clipSeq += 1)}`;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="${className}" viewBox="0 0 120 132" ${a11y} xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="${clipId}"><path d="${SHIELD_INNER_PATH}"/></clipPath></defs>
<path d="${SHIELD_OUTER_PATH}" fill="${palette.paper}" stroke="${palette.accent}" stroke-width="5" stroke-linejoin="round"/>
<g clip-path="url(#${clipId})">
<rect x="0" y="0" width="120" height="132" fill="${palette.soft}"/>
<rect x="0" y="${fillY}" width="120" height="${(132 - Number(fillY)).toFixed(2)}" fill="${palette.accent}"/>
<line x1="0" y1="${fillY}" x2="120" y2="${fillY}" stroke="#FFFFFF" stroke-width="2.4" opacity="0.55"/>
</g>
<path d="${SHIELD_INNER_PATH}" fill="none" stroke="${palette.ink}" stroke-width="2.4" stroke-linejoin="round" opacity="0.45"/>
<path d="${SHIELD_CHECK_PATH}" fill="none" stroke="${checkColor}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

/** Canvas 同构绘制：以 (cx, cy) 为中心、size 为高度绘制盾牌徽章 */
export function drawShieldBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  score: number,
  palette: ShieldPalette = SHIELD_PALETTE,
): void {
  const value = clampScore(score);
  const scale = size / 132;
  ctx.save();
  ctx.translate(cx - 60 * scale, cy - 66 * scale);
  ctx.scale(scale, scale);

  const outer = new Path2D(SHIELD_OUTER_PATH);
  const inner = new Path2D(SHIELD_INNER_PATH);
  const check = new Path2D(SHIELD_CHECK_PATH);

  // 盾牌底纸
  ctx.fillStyle = palette.paper;
  ctx.fill(outer);

  // 内盾填充：浅色底 + 按分数上升的主题色液面
  ctx.save();
  ctx.clip(inner);
  ctx.fillStyle = palette.soft;
  ctx.fillRect(0, 0, 120, 132);
  const fillY = shieldFillY(value);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, fillY, 120, 132 - fillY);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, fillY);
  ctx.lineTo(120, fillY);
  ctx.stroke();
  ctx.restore();

  // 内盾描边
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke(inner);
  ctx.restore();

  // 外盾描边
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke(outer);

  // 中心对勾
  ctx.strokeStyle = value >= CHECK_WHITE_FROM ? '#FFFFFF' : palette.ink;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(check);

  ctx.restore();
}
