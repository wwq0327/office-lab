export const CANVAS_SERIF =
  '"Songti SC", "STSong", "Source Han Serif SC", "Noto Serif CJK SC", Georgia, serif';
export const CANVAS_SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';

export function hashInt(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Wrap CJK / Latin copy to a pixel width, keeping closing punctuation attached. */
export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of Array.from(text)) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const candidate = line + ch;
    const closing = '，。、；：？！）》」』）”'.includes(ch);
    if (ctx.measureText(candidate).width > maxWidth && line && !closing) {
      lines.push(line);
      line = ch;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  let tail = kept[maxLines - 1];
  while (tail.length > 1 && ctx.measureText(`${tail}…`).width > maxWidth) {
    tail = tail.slice(0, -1);
  }
  kept[maxLines - 1] = `${tail}…`;
  return kept;
}

/** Fit a single line of copy by shrinking the font size within a range. */
export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontFor: (size: number) => string,
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontFor(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

export function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  seed: string,
  color: string,
): void {
  let state = hashInt(seed) || 12345;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  ctx.fillStyle = color;
  let cursor = x;
  while (cursor < x + width - 4) {
    const barWidth = 2 + Math.floor(next() * 4);
    const gap = 2 + Math.floor(next() * 4);
    if (cursor + barWidth > x + width) break;
    ctx.fillRect(cursor, y, barWidth, height);
    cursor += barWidth + gap;
  }
}

/** Render at 1x logical pixels: shared poster pipeline handles 1080 output + budget. */
export function createPosterSourceCanvas(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  paint(ctx);
  return canvas;
}

/** Export a canvas as a PNG data URL with 2x-3x supersampling. */
export function createCanvas(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const dpr = Math.min(3, Math.max(2, Math.round(window.devicePixelRatio || 2)));
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  ctx.scale(dpr, dpr);
  paint(ctx);
  return canvas;
}
