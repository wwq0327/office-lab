/**
 * 《周一早晨开机体检》配色、原创复古电脑电源 / CRT 显示器徽章与 BIOS 扫描区块几何。
 * 几何同时供 DOM 内联 SVG 与 Canvas 导出海报复用，保证两处一致。
 */

export interface MondayPalette {
  /** 主题色：经典 BIOS 深蓝 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 荧光绿：POST OK / 进度条 */
  neon: string;
  neonInk: string;
  neonSoft: string;
  /** 琥珀警报 */
  amber: string;
  amberInk: string;
  amberSoft: string;
  /** 屏幕与纸面 */
  screen: string;
  panel: string;
  panelAlt: string;
  paper: string;
  ink: string;
  screenInk: string;
  screenMuted: string;
  rule: string;
  ruleStrong: string;
  canvasBg: string;
}

export const MONDAY_PALETTE: MondayPalette = {
  accent: '#1E3A8A',
  accentInk: '#1E3A8A',
  accentSoft: '#E4EAF8',
  neon: '#22C55E',
  neonInk: '#15803D',
  neonSoft: '#DCFCE7',
  amber: '#F59E0B',
  amberInk: '#B45309',
  amberSoft: '#FEF3C7',
  screen: '#081122',
  panel: '#0C1B36',
  panelAlt: '#10264A',
  paper: '#F3F6FC',
  ink: '#0F1B33',
  screenInk: '#EAF2FF',
  screenMuted: '#93A7C7',
  rule: '#25457F',
  ruleStrong: 'rgba(59, 130, 246, 0.38)',
  canvasBg: '#050B16',
};

/** 顶部复古开机进度条：20 格方块 + 0% → 100% */
export const BOOT_BAR = {
  segments: 20,
  max: 100,
} as const;

/** 原创极简复古 CRT 显示器 / 电源徽章几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const EMBLEM_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  ringR: 52,
  ringW: 4,
  innerRingR: 44.5,
  innerRingW: 1.4,
  body: { x: 26, y: 30, w: 68, h: 44, rx: 7 },
  screen: { x: 34, y: 37, w: 52, h: 29, rx: 3 },
  promptLines: [
    { x1: 40, y1: 47, x2: 58, y2: 47 },
    { x1: 40, y1: 55, x2: 50, y2: 55 },
  ],
  led: { x: 79.5, y: 56, size: 4.5 },
  stand: { x1: 48, y1: 74, x2: 48, y2: 82 },
  standB: { x1: 72, y1: 74, x2: 72, y2: 82 },
  base: { x: 42, y: 82, w: 36, h: 5, rx: 2.5 },
  dots: [
    { x: 27, y: 90 },
    { x: 60, y: 93 },
    { x: 93, y: 90 },
  ],
} as const;

export interface EmblemSvgOptions {
  className?: string;
  label?: string;
}

/** 原创极简复古 CRT 显示器 / 电源徽章：双环 + 显示器 + BIOS 提示符（透明底，用 currentColor） */
export function mondayEmblemSvg(options: EmblemSvgOptions = {}): string {
  const { className = '', label } = options;
  const g = EMBLEM_GEOMETRY;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const prompts = g.promptLines
    .map((line) => `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}"/>`)
    .join('');
  const dots = g.dots.map((dot) => `<circle cx="${dot.x}" cy="${dot.y}" r="1.6" fill="currentColor" stroke="none"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.ringR}" stroke="currentColor" stroke-width="${g.ringW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerRingR}" stroke="currentColor" stroke-width="${g.innerRingW}" opacity="0.6"/>
  <rect x="${g.body.x}" y="${g.body.y}" width="${g.body.w}" height="${g.body.h}" rx="${g.body.rx}" stroke="currentColor" stroke-width="3"/>
  <rect x="${g.screen.x}" y="${g.screen.y}" width="${g.screen.w}" height="${g.screen.h}" rx="${g.screen.rx}" stroke="currentColor" stroke-width="1.6" opacity="0.75"/>
  <g stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${prompts}</g>
  <rect x="${g.led.x}" y="${g.led.y}" width="${g.led.size}" height="${g.led.size}" fill="#22C55E" stroke="none"/>
  <line x1="${g.stand.x1}" y1="${g.stand.y1}" x2="${g.stand.x2}" y2="${g.stand.y2}" stroke="currentColor" stroke-width="1.8" opacity="0.7"/>
  <line x1="${g.standB.x1}" y1="${g.standB.y1}" x2="${g.standB.x2}" y2="${g.standB.y2}" stroke="currentColor" stroke-width="1.8" opacity="0.7"/>
  <rect x="${g.base.x}" y="${g.base.y}" width="${g.base.w}" height="${g.base.h}" rx="${g.base.rx}" fill="currentColor"/>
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