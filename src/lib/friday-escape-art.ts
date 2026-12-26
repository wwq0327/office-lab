/** 安全出口应急绿 × 亮橙警示点缀，与前 13 场视觉彻底区隔 */
export const ESCAPE_PALETTE = {
  accent: '#15803D',
  accentInk: '#166534',
  accentDeep: '#14532D',
  accentSoft: '#DCFCE7',
  warn: '#EA580C',
  warnSoft: '#FFEDD5',
  ink: '#111827',
  muted: '#526071',
  paper: '#FFFFFF',
  paperTint: '#F3FBF5',
  canvasBg: '#E7F6EC',
  rule: '#C8E9D2',
  ruleStrong: '#15803D',
  legal: '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考',
} as const;

export interface ExitManOptions {
  className?: string;
  decorative?: boolean;
  label?: string;
}

/** 原创极简 SVG EXIT 奔跑小人标（DOM 与 Canvas 同构几何） */
export function exitManSvg(options: ExitManOptions = {}): string {
  const { className = '', decorative = true, label = '安全出口奔跑小人' } = options;
  const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${label}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="${className}" fill="none" ${a11y}>
  <rect x="42" y="8" width="14" height="48" rx="1" stroke="currentColor" stroke-width="3" />
  <circle cx="22" cy="15" r="4.5" fill="currentColor" />
  <path d="M21 23L30 31" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" />
  <path d="M22 25L12 29M25 27L34 22" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M29 31L37 40L44 39M29 31L22 42L14 45" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M4 34H14M10 29L14 34L10 39" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;
}
