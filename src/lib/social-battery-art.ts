/**
 * 《社交电量残余检测》原创极简大电池视觉零件。
 * 电池几何同时供 DOM 内联 SVG、首页标本与 Canvas 导出海报复用，保证两处一致。
 */
import type { BatteryState } from './social-battery-core';

export interface BatteryPalette {
  /** 主题色：晴空电光蓝 */
  accent: string;
  accentInk: string;
  accentDeep: string;
  accentSoft: string;
  /** 语义状态色 */
  low: string;
  mid: string;
  high: string;
  lowSoft: string;
  midSoft: string;
  highSoft: string;
  /** 墨色与纸面 */
  ink: string;
  soft: string;
  muted: string;
  paper: string;
  canvasBg: string;
  rule: string;
  ruleStrong: string;
}

export const BATTERY_PALETTE: BatteryPalette = {
  accent: '#0284C7',
  accentInk: '#0369A1',
  accentDeep: '#075985',
  accentSoft: '#E0F2FE',
  low: '#DC2626',
  mid: '#0284C7',
  high: '#16A34A',
  lowSoft: '#FEE2E2',
  midSoft: '#E0F2FE',
  highSoft: '#DCFCE7',
  ink: '#0F172A',
  soft: '#334155',
  muted: '#526071',
  paper: '#FFFFFF',
  canvasBg: '#EAF5FC',
  rule: '#D8E5F0',
  ruleStrong: '#B4C9DA',
};

export function stateColor(state: BatteryState): string {
  if (state === 'low') return BATTERY_PALETTE.low;
  if (state === 'mid') return BATTERY_PALETTE.mid;
  return BATTERY_PALETTE.high;
}

export function stateSoftColor(state: BatteryState): string {
  if (state === 'low') return BATTERY_PALETTE.lowSoft;
  if (state === 'mid') return BATTERY_PALETTE.midSoft;
  return BATTERY_PALETTE.highSoft;
}

/** 与核心库 stateForCharge 同阈值：≤35 低电红、36–60 中电蓝、≥61 满电绿 */
export function stateForPercent(percent: number): BatteryState {
  const value = Math.max(0, Math.min(99, Math.round(percent)));
  if (value <= 35) return 'low';
  if (value <= 60) return 'mid';
  return 'high';
}

/** 电池绘图几何（抽象 viewBox 单位，Canvas 导出按同一比例绘制） */
export const BATTERY_GEOMETRY = {
  viewW: 156,
  viewH: 80,
  bodyX: 3,
  bodyY: 7,
  bodyW: 132,
  bodyH: 66,
  bodyR: 18,
  stroke: 5,
  pad: 7,
  nubX: 137,
  nubY: 27,
  nubW: 12,
  nubH: 26,
  nubR: 6,
} as const;

/** 电量填充宽度：按百分比映射到内腔，>0 时至少保留一小格可见电量 */
export function batteryFillWidth(percent: number): number {
  const g = BATTERY_GEOMETRY;
  const innerW = g.bodyW - 2 * (g.stroke + g.pad);
  const pct = Math.max(0, Math.min(99, Math.round(percent)));
  if (pct <= 0) return 0;
  const raw = (innerW * pct) / 100;
  return Math.max(6, Math.min(innerW, raw));
}

export interface BatterySvgOptions {
  percent: number;
  className?: string;
  /** 传入时作为 aria-label 暴露给辅助技术；默认装饰性隐藏 */
  label?: string;
}

/** 极简横向大电池图标（DOM / 首页标本共用） */
export function batterySvg(options: BatterySvgOptions): string {
  const { percent, className = '', label } = options;
  const g = BATTERY_GEOMETRY;
  const state = stateForPercent(percent);
  const color = stateColor(state);
  const track = stateSoftColor(state);
  const innerX = g.bodyX + g.stroke + g.pad;
  const innerY = g.bodyY + g.stroke + g.pad;
  const innerW = g.bodyW - 2 * (g.stroke + g.pad);
  const innerH = g.bodyH - 2 * (g.stroke + g.pad);
  const fillW = batteryFillWidth(percent);
  const fillR = Math.min(10, fillW / 2);
  const a11y = label
    ? `role="img" aria-label="${label}"`
    : 'aria-hidden="true"';
  return `<svg class="${className}" viewBox="0 0 ${g.viewW} ${g.viewH}" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <rect x="${g.bodyX}" y="${g.bodyY}" width="${g.bodyW}" height="${g.bodyH}" rx="${g.bodyR}" fill="none" stroke="${color}" stroke-width="${g.stroke}"/>
  <rect x="${g.nubX}" y="${g.nubY}" width="${g.nubW}" height="${g.nubH}" rx="${g.nubR}" fill="${color}"/>
  <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="10" fill="${track}"/>
  ${fillW > 0 ? `<rect x="${innerX}" y="${innerY}" width="${fillW.toFixed(2)}" height="${innerH}" rx="${fillR.toFixed(2)}" fill="${color}"/>` : ''}
</svg>`;
}
