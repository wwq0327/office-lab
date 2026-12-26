/**
 * 《职场沟通风格诊断》原创极简 TKI 2×2 双轴坐标图与配色。
 * 几何同时供 DOM 内联 SVG、首页标本与 Canvas 导出海报复用，保证两处一致。
 */
import type { StyleId } from './comm-style-core';

export interface CommPalette {
  /** 主题色：清冽图纸蓝 */
  accent: string;
  accentInk: string;
  accentDeep: string;
  accentSoft: string;
  /** 协作温度辅助色：琥珀 */
  coop: string;
  coopBright: string;
  coopSoft: string;
  /** 墨色与纸面 */
  ink: string;
  soft: string;
  muted: string;
  paper: string;
  paperTint: string;
  canvasBg: string;
  rule: string;
  ruleStrong: string;
  grid: string;
  gridStrong: string;
}

export const COMM_PALETTE: CommPalette = {
  accent: '#0369A1',
  accentInk: '#075985',
  accentDeep: '#0C4A6E',
  accentSoft: '#E5F2FA',
  coop: '#B45309',
  coopBright: '#D97706',
  coopSoft: '#FDF2DF',
  ink: '#0B1B2B',
  soft: '#33475B',
  muted: '#51667A',
  paper: '#FFFFFF',
  paperTint: '#F5FAFD',
  canvasBg: '#EAF4FA',
  rule: '#D5E5F0',
  ruleStrong: '#A9C6DA',
  grid: '#DCEBF5',
  gridStrong: '#BFD9EA',
};

/** 5 种人设在 TKI 平面上的参考锚点（用于小圆点标注） */
export const STYLE_ANCHORS: Record<StyleId, { assert: number; coop: number }> = {
  straight: { assert: 100, coop: 0 },
  translator: { assert: 100, coop: 100 },
  compromiser: { assert: 50, coop: 50 },
  diplomat: { assert: 0, coop: 100 },
  silencer: { assert: 0, coop: 0 },
};

/** TKI 2×2 坐标图几何（抽象 viewBox 单位，Canvas 导出按同一比例绘制） */
export const TKI_GEOMETRY = {
  viewW: 200,
  viewH: 200,
  plotX: 12,
  plotY: 12,
  plotW: 176,
  plotH: 176,
  anchorR: 2.4,
  haloR: 13,
  dotR: 5.6,
  ring: 2.2,
} as const;

export function clampAxisPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** 把 (立场硬度, 协作温度) 映射到 SVG viewBox 坐标：x 向右更硬，y 向上更暖 */
export function tkiPoint(assert: number, coop: number): { x: number; y: number } {
  const g = TKI_GEOMETRY;
  const a = clampAxisPercent(assert) / 100;
  const c = clampAxisPercent(coop) / 100;
  return {
    x: g.plotX + a * g.plotW,
    y: g.plotY + (1 - c) * g.plotH,
  };
}

export interface TkiSvgOptions {
  assert: number;
  coop: number;
  className?: string;
  /** 传入时作为 aria-label 暴露给辅助技术；默认装饰性隐藏 */
  label?: string;
  /** 双人合拍时的对方坐标点（琥珀色） */
  companion?: { assert: number; coop: number };
}

function round2(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, '');
}

/** 极简 2×2 双轴坐标定位图（DOM / 首页标本共用，Canvas 按同一几何重绘） */
export function tkiSvg(options: TkiSvgOptions): string {
  const { assert, coop, className = '', label, companion } = options;
  const g = TKI_GEOMETRY;
  const me = tkiPoint(assert, coop);
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const gridLines: string[] = [];
  for (const ratio of [0.25, 0.75]) {
    const gx = g.plotX + g.plotW * ratio;
    const gy = g.plotY + g.plotH * ratio;
    gridLines.push(
      `<line x1="${round2(gx)}" y1="${g.plotY}" x2="${round2(gx)}" y2="${g.plotY + g.plotH}" stroke="${COMM_PALETTE.grid}" stroke-width="1"/>`,
      `<line x1="${g.plotX}" y1="${round2(gy)}" x2="${g.plotX + g.plotW}" y2="${round2(gy)}" stroke="${COMM_PALETTE.grid}" stroke-width="1"/>`,
    );
  }
  const midX = g.plotX + g.plotW / 2;
  const midY = g.plotY + g.plotH / 2;
  const anchors = Object.values(STYLE_ANCHORS)
    .map((anchor) => {
      const p = tkiPoint(anchor.assert, anchor.coop);
      return `<circle cx="${round2(p.x)}" cy="${round2(p.y)}" r="${g.anchorR}" fill="${COMM_PALETTE.paper}" stroke="${COMM_PALETTE.ruleStrong}" stroke-width="1.3"/>`;
    })
    .join('');
  const companionMarkup = companion
    ? (() => {
        const other = tkiPoint(companion.assert, companion.coop);
        return `<line x1="${round2(me.x)}" y1="${round2(me.y)}" x2="${round2(other.x)}" y2="${round2(other.y)}" stroke="${COMM_PALETTE.coopBright}" stroke-width="1.6" stroke-dasharray="3 4" opacity="0.7"/>
  <circle cx="${round2(other.x)}" cy="${round2(other.y)}" r="${g.haloR}" fill="${COMM_PALETTE.coopSoft}" opacity="0.95"/>
  <circle cx="${round2(other.x)}" cy="${round2(other.y)}" r="${g.dotR}" fill="${COMM_PALETTE.coopBright}" stroke="${COMM_PALETTE.paper}" stroke-width="${g.ring}"/>`;
      })()
    : '';
  return `<svg class="${className}" viewBox="0 0 ${g.viewW} ${g.viewH}" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <rect x="${g.plotX}" y="${g.plotY}" width="${g.plotW}" height="${g.plotH}" fill="${COMM_PALETTE.paperTint}" stroke="${COMM_PALETTE.ruleStrong}" stroke-width="1.4"/>
  ${gridLines.join('\n  ')}
  <line x1="${round2(midX)}" y1="${g.plotY}" x2="${round2(midX)}" y2="${g.plotY + g.plotH}" stroke="${COMM_PALETTE.gridStrong}" stroke-width="1.2" stroke-dasharray="3 4"/>
  <line x1="${g.plotX}" y1="${round2(midY)}" x2="${g.plotX + g.plotW}" y2="${round2(midY)}" stroke="${COMM_PALETTE.gridStrong}" stroke-width="1.2" stroke-dasharray="3 4"/>
  ${anchors}
  <line x1="${g.plotX}" y1="${round2(me.y)}" x2="${round2(me.x)}" y2="${round2(me.y)}" stroke="${COMM_PALETTE.accent}" stroke-width="1.4" stroke-dasharray="2.5 3.5" opacity="0.5"/>
  <line x1="${round2(me.x)}" y1="${round2(me.y)}" x2="${round2(me.x)}" y2="${g.plotY + g.plotH}" stroke="${COMM_PALETTE.accent}" stroke-width="1.4" stroke-dasharray="2.5 3.5" opacity="0.5"/>
  ${companionMarkup}
  <circle cx="${round2(me.x)}" cy="${round2(me.y)}" r="${g.haloR}" fill="${COMM_PALETTE.accentSoft}" opacity="0.95"/>
  <circle cx="${round2(me.x)}" cy="${round2(me.y)}" r="${g.dotR}" fill="${COMM_PALETTE.accent}" stroke="${COMM_PALETTE.paper}" stroke-width="${g.ring}"/>
</svg>`;
}
