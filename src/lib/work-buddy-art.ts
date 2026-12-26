/**
 * 《你的天选职场搭子寻人启事》原创极简双人互动剪影印章。
 * 同一份图元数据既生成 DOM 内联 SVG（开场 / 结果卡 / 首页标本），
 * 也供 Canvas 导出海报绘制，保证 DOM 与 Canvas 同构。
 */

import type { BuddyId } from './work-buddy-core';

export type StampId = BuddyId | 'unknown';

export type StampPrimitive =
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      mode: 'fill' | 'stroke';
      width?: number;
      dash?: number[];
    }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number; dash?: number[] }
  | {
      kind: 'arc';
      cx: number;
      cy: number;
      r: number;
      /** 角度：0° 正右，顺时针增加（y 轴向下） */
      start: number;
      end: number;
      width: number;
      dash?: number[];
    };

const head = (cx: number, cy: number, r = 10): StampPrimitive => ({
  kind: 'circle',
  cx,
  cy,
  r,
  mode: 'stroke',
  width: 4.5,
});
const dot = (cx: number, cy: number, r = 2.3): StampPrimitive => ({
  kind: 'circle',
  cx,
  cy,
  r,
  mode: 'fill',
});
const limb = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width = 5.5,
  dash?: number[],
): StampPrimitive => ({
  kind: 'line',
  x1,
  y1,
  x2,
  y2,
  width,
  ...(dash ? { dash } : {}),
});
const arc = (cx: number, cy: number, r: number, start: number, end: number, width: number): StampPrimitive => ({
  kind: 'arc',
  cx,
  cy,
  r,
  start,
  end,
  width,
});

/** 印章外圈 + 内圈点线，所有印章共用 */
function frame(): StampPrimitive[] {
  return [
    { kind: 'circle', cx: 100, cy: 100, r: 92, mode: 'stroke', width: 4.6 },
    { kind: 'circle', cx: 100, cy: 100, r: 81, mode: 'stroke', width: 1.6, dash: [1.6, 5.2] },
  ];
}

const PICTOGRAMS: Record<StampId, StampPrimitive[]> = {
  // 开场：两个小人 + 一个问号（等 TA 对号入座）
  unknown: [
    head(56, 114, 9.5),
    limb(56, 129, 56, 156, 13),
    limb(56, 156, 50, 169, 5.5),
    limb(56, 156, 62, 169, 5.5),
    limb(62, 134, 78, 124, 5.5),
    head(144, 114, 9.5),
    limb(144, 129, 144, 156, 13),
    limb(144, 156, 138, 169, 5.5),
    limb(144, 156, 150, 169, 5.5),
    limb(138, 134, 122, 124, 5.5),
    arc(100, 78, 14, 200, 380, 7.5),
    limb(113.16, 82.79, 100, 100, 7.5),
    dot(100, 113, 4.2),
  ],

  // 饭搭子：两人围着一碗冒热气的饭，筷子已就位
  food: [
    head(58, 82, 9.5),
    limb(58, 96, 58, 146, 13),
    limb(66, 110, 90, 126, 5.5),
    head(142, 82, 9.5),
    limb(142, 96, 142, 146, 13),
    limb(134, 110, 110, 126, 5.5),
    limb(44, 150, 156, 150, 6),
    limb(60, 150, 60, 164, 5),
    limb(140, 150, 140, 164, 5),
    arc(100, 131, 19, 0, 180, 6),
    limb(81, 131, 119, 131, 5),
    limb(92, 122, 89, 111, 4),
    limb(100, 120, 100, 108, 4),
    limb(108, 122, 111, 111, 4),
    limb(118, 127, 146, 108, 3.5),
    limb(120, 132, 148, 114, 3.5),
  ],

  // 开会搭子：长桌后并排坐，两只眼睛隔空对上
  meeting: [
    limb(76, 42, 124, 42, 4.5),
    limb(76, 42, 76, 56, 4),
    limb(124, 42, 124, 56, 4),
    limb(76, 56, 124, 56, 4),
    limb(88, 49, 112, 49, 3.5),
    head(72, 94, 11),
    dot(76, 92, 2.1),
    dot(83, 92, 2.1),
    limb(82, 92, 118, 92, 2.2, [3.5, 5]),
    head(128, 94, 11),
    dot(117, 92, 2.1),
    dot(124, 92, 2.1),
    limb(72, 114, 72, 140, 20),
    limb(128, 114, 128, 140, 20),
    limb(64, 126, 52, 144, 5.5),
    limb(136, 126, 148, 144, 5.5),
    limb(40, 148, 160, 148, 6),
    limb(56, 148, 56, 164, 5),
    limb(144, 148, 144, 164, 5),
  ],

  // 扛锅搭子：两人同撑一把大伞，谁也不用独自淋雨
  shield: [
    arc(100, 86, 46, 180, 360, 8.5),
    limb(100, 28, 100, 42, 5.5),
    limb(56, 86, 144, 86, 4.5),
    limb(100, 86, 100, 134, 5),
    arc(94, 134, 6, 0, 180, 5),
    head(78, 118, 8.5),
    limb(78, 130, 78, 152, 12),
    limb(78, 152, 72, 164, 5.5),
    limb(78, 152, 84, 164, 5.5),
    limb(84, 136, 97, 130, 5),
    head(122, 118, 8.5),
    limb(122, 130, 122, 152, 12),
    limb(122, 152, 116, 164, 5.5),
    limb(122, 152, 128, 164, 5.5),
    limb(116, 136, 103, 130, 5),
  ],

  // 下班搭子：表针指向 6 点，两个人一前一后冲向门口箭头
  exit: [
    { kind: 'circle', cx: 58, cy: 64, r: 19, mode: 'stroke', width: 5 },
    limb(58, 64, 58, 78, 4),
    limb(58, 64, 58, 52, 4),
    dot(58, 64, 2.6),
    limb(138, 52, 138, 142, 6),
    limb(138, 52, 164, 52, 6),
    limb(138, 142, 160, 142, 5),
    limb(144, 100, 166, 100, 6),
    limb(157, 91, 166, 100, 6),
    limb(157, 109, 166, 100, 6),
    head(68, 102, 9),
    limb(66, 116, 62, 140, 13),
    limb(62, 140, 50, 156, 6),
    limb(62, 140, 74, 154, 6),
    limb(66, 124, 84, 130, 5),
    head(98, 110, 9),
    limb(96, 124, 92, 146, 13),
    limb(92, 146, 80, 160, 6),
    limb(92, 146, 104, 156, 6),
    limb(96, 130, 114, 134, 5),
  ],

  // 吐槽搭子：两个人笑到弯腰，头顶的对话框一个「!」一个「…」
  rant: [
    { kind: 'circle', cx: 66, cy: 54, r: 15, mode: 'stroke', width: 4.5 },
    limb(74, 66, 81, 74, 4),
    limb(66, 45, 66, 56, 4),
    dot(66, 62, 2.4),
    { kind: 'circle', cx: 134, cy: 54, r: 15, mode: 'stroke', width: 4.5 },
    limb(126, 66, 119, 74, 4),
    dot(127, 54, 2.2),
    dot(134, 54, 2.2),
    dot(141, 54, 2.2),
    limb(100, 74, 100, 82, 3.5),
    limb(90, 77, 95, 82, 3.5),
    limb(110, 77, 105, 82, 3.5),
    head(64, 98, 10),
    limb(60, 114, 56, 140, 15),
    limb(56, 140, 48, 154, 6),
    limb(56, 140, 66, 153, 6),
    limb(68, 122, 88, 128, 5.5),
    head(136, 98, 10),
    limb(140, 114, 144, 140, 15),
    limb(144, 140, 152, 154, 6),
    limb(144, 140, 134, 153, 6),
    limb(132, 122, 112, 128, 5.5),
  ],
};

function dashAttr(dash?: number[]): string {
  return dash ? ` stroke-dasharray="${dash.join(' ')}"` : '';
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const [sx, sy] = polar(cx, cy, r, start);
  const [ex, ey] = polar(cx, cy, r, end);
  const large = Math.abs(end - start) > 180 ? 1 : 0;
  const sweep = end >= start ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${large} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

/** 取某枚印章的图元列表（外圈 + 图案） */
export function stampPrimitives(id: StampId): StampPrimitive[] {
  const pictogram = PICTOGRAMS[id] ?? PICTOGRAMS.unknown;
  return [...frame(), ...pictogram];
}

export interface StampSvgOptions {
  className?: string;
  /** 纯装饰（aria-hidden） */
  decorative?: boolean;
  ariaLabel?: string;
}

/** 输出内联 SVG 印章（stroke / fill 均用 currentColor，跟随文字色） */
export function stampSvg(id: StampId, options: StampSvgOptions = {}): string {
  const {
    className = 'wb-stamp-svg',
    decorative = true,
    ariaLabel = '双人互动剪影印章',
  } = options;

  const body = stampPrimitives(id)
    .map((p) => {
      if (p.kind === 'circle') {
        if (p.mode === 'fill') {
          return `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="currentColor"/>`;
        }
        return `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="none" stroke="currentColor" stroke-width="${p.width ?? 4}" stroke-linecap="round"${dashAttr(p.dash)}/>`;
      }
      if (p.kind === 'line') {
        return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="currentColor" stroke-width="${p.width}" stroke-linecap="round"${dashAttr(p.dash)}/>`;
      }
      return `<path d="${arcPath(p.cx, p.cy, p.r, p.start, p.end)}" fill="none" stroke="currentColor" stroke-width="${p.width}" stroke-linecap="round"${dashAttr(p.dash)}/>`;
    })
    .join('');

  const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${ariaLabel}"`;
  return `<svg class="${className}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" ${a11y}>${body}</svg>`;
}

/**
 * Canvas 同构绘制印章：与 stampSvg 共用同一份图元。
 * cx / cy 为印章圆心像素坐标，boxSize 为印章外框边长（200 坐标系等比缩放）。
 */
export function drawStamp(
  ctx: CanvasRenderingContext2D,
  id: StampId,
  cx: number,
  cy: number,
  boxSize: number,
  color: string,
  rotation = -0.1,
): void {
  const scale = boxSize / 200;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-100, -100);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of stampPrimitives(id)) {
    if (p.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      if (p.mode === 'fill') {
        ctx.fill();
      } else {
        ctx.setLineDash(p.dash ?? []);
        ctx.lineWidth = p.width ?? 4;
        ctx.stroke();
      }
    } else if (p.kind === 'line') {
      ctx.setLineDash(p.dash ?? []);
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.stroke();
    } else {
      ctx.setLineDash(p.dash ?? []);
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, (p.start * Math.PI) / 180, (p.end * Math.PI) / 180, false);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}
