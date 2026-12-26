/**
 * 《20+ 人生松弛感指数》配色、原创极简 SVG 清风 / 云朵印章与「松弛感晴雨表 · 呼吸波纹条」。
 * 几何同时供 DOM 内联 SVG、首页标本与 Canvas 导出海报复用，保证两处一致。
 */

export interface ChillPalette {
  /** 主题色：鼠尾草清风绿 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 暖日落杏 */
  sunset: string;
  sunsetInk: string;
  sunsetSoft: string;
  /** 云雾纸白与墨色 */
  paper: string;
  paperTint: string;
  canvasBg: string;
  ink: string;
  muted: string;
  rule: string;
  ruleStrong: string;
}

export const CHILL_PALETTE: ChillPalette = {
  accent: '#4D7C6F',
  accentInk: '#375F54',
  accentSoft: '#E3EEE9',
  sunset: '#D97757',
  sunsetInk: '#A84E30',
  sunsetSoft: '#FBEAE1',
  paper: '#F7FAF8',
  paperTint: '#EDF4F0',
  canvasBg: '#DCE9E2',
  ink: '#1F2B27',
  muted: '#5C6E67',
  rule: '#C9D9D1',
  ruleStrong: 'rgba(77, 124, 111, 0.28)',
};

/** 原创极简 SVG 清风云朵印章几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const SEAL_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  outerR: 55,
  outerW: 4.5,
  innerR: 46.5,
  innerW: 1.6,
  puffs: [
    { x: 48.5, y: 55.5, r: 10.5 },
    { x: 61, y: 50, r: 13.5 },
    { x: 74, y: 56, r: 9.5 },
  ],
  base: { x: 41, y: 55, w: 41, h: 12, r: 6 },
  winds: [
    { x1: 39, y1: 79, cxp: 53, cyp: 73.5, x2: 67, y2: 79 },
    { x1: 52, y1: 88, cxp: 67, cyp: 82.5, x2: 82, y2: 88 },
  ],
} as const;

function round2(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, '');
}

/** 呼吸波纹条 SVG 几何（viewBox 0 0 240 64） */
export const WAVE_GEOMETRY = {
  viewW: 240,
  viewH: 64,
  baseline: 32,
  step: 4,
} as const;

/** 波纹起伏幅度系数：指数越高，呼吸波纹越平缓；越紧绷，起伏越大 */
export function waveScaleForIndex(value: number): number {
  const v = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return Math.round((1.35 - 0.95 * (v / 100)) * 100) / 100;
}

function sinePath(amplitude: number, wavelength: number, phase: number): string {
  const g = WAVE_GEOMETRY;
  const pts: string[] = [];
  for (let x = 0; x <= g.viewW; x += g.step) {
    const y = g.baseline + amplitude * Math.sin(((x + phase) / wavelength) * Math.PI * 2);
    pts.push(`${x === 0 ? 'M' : 'L'}${round2(x)} ${round2(y)}`);
  }
  return pts.join(' ');
}

export interface WaveSvgOptions {
  /** 0–100 的松弛感指数 */
  value: number;
  className?: string;
  label?: string;
}

/** 松弛感晴雨表 · 呼吸波纹条：三层柔和正弦波，起伏随指数平滑缩放 */
export function waveSvg(options: WaveSvgOptions): string {
  const { value, className = '', label } = options;
  const scale = waveScaleForIndex(value);
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WAVE_GEOMETRY.viewW} ${WAVE_GEOMETRY.viewH}" class="${className}" fill="none" ${a11y}>
  <g id="ci-wave-lines" class="ci-wave-lines" style="transform-origin:120px 32px;transform:scaleY(${scale})">
    <path d="${sinePath(11, 140, 0)}" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.28"/>
    <path d="${sinePath(11, 140, 46)}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity="0.5"/>
    <path id="ci-wave-main" d="${sinePath(12.5, 170, 20)}" stroke="#D97757" stroke-width="3" stroke-linecap="round"/>
  </g>
</svg>`;
}

export interface SealSvgOptions {
  className?: string;
  label?: string;
}

/** 原创极简 SVG 清风 / 云朵印章：双环 + 三团云朵 + 两道微风（透明底，用 currentColor） */
export function chillSealSvg(options: SealSvgOptions = {}): string {
  const { className = '', label } = options;
  const g = SEAL_GEOMETRY;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const puffs = g.puffs
    .map((puff) => `<circle cx="${puff.x}" cy="${puff.y}" r="${puff.r}"/>`)
    .join('');
  const winds = g.winds
    .map(
      (wind) =>
        `<path d="M${wind.x1} ${wind.y1} Q${wind.cxp} ${wind.cyp} ${wind.x2} ${wind.y2}" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
    )
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.outerR}" stroke="currentColor" stroke-width="${g.outerW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerR}" stroke="currentColor" stroke-width="${g.innerW}" opacity="0.72"/>
  <g fill="currentColor">${puffs}<rect x="${g.base.x}" y="${g.base.y}" width="${g.base.w}" height="${g.base.h}" rx="${g.base.r}"/></g>
  ${winds}
</svg>`;
}