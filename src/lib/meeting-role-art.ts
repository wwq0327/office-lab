/**
 * 《会议室存活角色图鉴》配色、原创极简「会议桌席位标」SVG 与品牌扫码区几何。
 * 几何同时供 DOM 内联 SVG 与 Canvas 导出海报复用，保证两处一致。
 */

export interface MeetingPalette {
  /** 主题色：会议室靛紫 */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** 荧光记号笔暖黄 */
  highlighter: string;
  highlighterInk: string;
  highlighterSoft: string;
  /** 页面与纸面 */
  bg: string;
  panel: string;
  panelAlt: string;
  paper: string;
  paperAlt: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  ruleStrong: string;
  canvasBg: string;
}

export const MEETING_PALETTE: MeetingPalette = {
  accent: '#4338CA',
  accentInk: '#3730A3',
  accentSoft: '#E0E7FF',
  highlighter: '#CA8A04',
  highlighterInk: '#A16207',
  highlighterSoft: '#FEF9C3',
  bg: '#0D0B26',
  panel: '#17143F',
  panelAlt: '#221D55',
  paper: '#FFFDF6',
  paperAlt: '#F6F2E4',
  ink: '#1E1B4B',
  inkSoft: '#3F3A6E',
  muted: '#6B6893',
  rule: '#D9D6EC',
  ruleStrong: '#4338CA',
  canvasBg: '#0A0820',
};

/** 原创极简「会议桌席位标」几何（viewBox 0 0 120 120，DOM 与 Canvas 同构） */
export const SEAT_GEOMETRY = {
  size: 120,
  cx: 60,
  cy: 60,
  ringR: 54,
  ringW: 3.4,
  innerRingR: 45.5,
  innerRingW: 1.2,
  table: { x: 33, y: 48, w: 54, h: 24, rx: 12 },
  tableLines: [
    { x1: 43, y1: 57, x2: 77, y2: 57 },
    { x1: 48, y1: 64, x2: 72, y2: 64 },
  ],
  seats: [
    { x: 26, y: 31, w: 9, h: 9, hot: false },
    { x: 55.5, y: 26, w: 9, h: 9, hot: true },
    { x: 85, y: 31, w: 9, h: 9, hot: false },
    { x: 26, y: 80, w: 9, h: 9, hot: false },
    { x: 55.5, y: 85, w: 9, h: 9, hot: false },
    { x: 85, y: 80, w: 9, h: 9, hot: false },
  ],
  /** 左上 / 右下两道记号笔高光短线 */
  marks: [
    { x1: 22, y1: 22, x2: 32, y2: 16 },
    { x1: 88, y1: 104, x2: 98, y2: 98 },
  ],
} as const;

export interface EmblemSvgOptions {
  className?: string;
  label?: string;
}

/** 原创极简会议桌席位标：双环 + 长桌 + 六把椅子 + 高亮席位 + 记号笔短线 */
export function seatEmblemSvg(options: EmblemSvgOptions = {}): string {
  const { className = '', label } = options;
  const g = SEAT_GEOMETRY;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const lines = g.tableLines
    .map((line) => `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}"/>`)
    .join('');
  const marks = g.marks
    .map(
      (mark) =>
        `<line x1="${mark.x1}" y1="${mark.y1}" x2="${mark.x2}" y2="${mark.y2}" stroke="#CA8A04" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>`,
    )
    .join('');
  const seats = g.seats
    .map(
      (seat) =>
        `<rect x="${seat.x}" y="${seat.y}" width="${seat.w}" height="${seat.h}" rx="2.2" fill="${seat.hot ? '#CA8A04' : 'none'}" stroke="currentColor" stroke-width="1.8"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="${className}" fill="none" ${a11y}>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.ringR}" stroke="currentColor" stroke-width="${g.ringW}"/>
  <circle cx="${g.cx}" cy="${g.cy}" r="${g.innerRingR}" stroke="currentColor" stroke-width="${g.innerRingW}" opacity="0.6"/>
  <rect x="${g.table.x}" y="${g.table.y}" width="${g.table.w}" height="${g.table.h}" rx="${g.table.rx}" stroke="currentColor" stroke-width="2.2"/>
  <g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.8">${lines}</g>
  ${seats}
  ${marks}
</svg>`;
}

/** 朋友圈「品牌扫码区」几何：纯前端 Canvas 绘制，无外链、无第三方二维码库 */
export const SCAN_BLOCK = {
  grid: 9,
  finder: 3,
  quiet: 2,
  size: 96,
} as const;
