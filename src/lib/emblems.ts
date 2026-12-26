export type ColorToken = 'ink' | 'paper' | 'accent' | 'soft' | 'stamp' | 'gold' | 'none';

interface ShapeBase {
  fill?: ColorToken;
  stroke?: ColorToken;
  sw?: number;
  dash?: string;
}

export type Shape =
  | (ShapeBase & { kind: 'circle'; x: number; y: number; r: number })
  | (ShapeBase & { kind: 'rect'; x: number; y: number; w: number; h: number; rx?: number })
  | (ShapeBase & { kind: 'line'; x1: number; y1: number; x2: number; y2: number })
  | (ShapeBase & { kind: 'path'; d: string });

export type Palette = Record<ColorToken, string>;

export const DEFAULT_PALETTE: Palette = {
  ink: '#26241F',
  paper: '#FBF7EC',
  accent: '#5F7350',
  soft: '#E7EDE2',
  stamp: '#C44232',
  gold: '#C99A3B',
  none: 'none',
};

const EMBLEMS: Record<string, Shape[]> = {
  capybara: [
    { kind: 'circle', x: 34, y: 42, r: 9, fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'circle', x: 86, y: 42, r: 9, fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'rect', x: 23, y: 36, w: 74, h: 60, rx: 29, fill: 'soft', stroke: 'ink', sw: 2.5 },
    { kind: 'rect', x: 42, y: 62, w: 36, h: 25, rx: 12, fill: 'paper', stroke: 'ink', sw: 2 },
    { kind: 'circle', x: 46, y: 56, r: 3, fill: 'ink' },
    { kind: 'circle', x: 74, y: 56, r: 3, fill: 'ink' },
    { kind: 'line', x1: 41, y1: 52, x2: 51, y2: 52, stroke: 'ink', sw: 2 },
    { kind: 'line', x1: 69, y1: 52, x2: 79, y2: 52, stroke: 'ink', sw: 2 },
    { kind: 'circle', x: 54, y: 72, r: 2.2, fill: 'ink' },
    { kind: 'circle', x: 66, y: 72, r: 2.2, fill: 'ink' },
    { kind: 'path', d: 'M55 72 Q60 77 65 72', fill: 'none', stroke: 'ink', sw: 2 },
    { kind: 'rect', x: 51, y: 25, w: 18, h: 12, rx: 5, fill: 'gold', stroke: 'ink', sw: 2 },
    { kind: 'path', d: 'M60 25 Q62 16 70 15', fill: 'none', stroke: 'ink', sw: 2 },
    { kind: 'line', x1: 20, y1: 104, x2: 100, y2: 104, stroke: 'gold', sw: 2, dash: '4 5' },
  ],
  ninja: [
    { kind: 'path', d: 'M26 88 C20 52 36 24 60 24 C84 24 100 52 94 88 Z', fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'path', d: 'M92 40 L110 32 L102 52 Z', fill: 'accent', stroke: 'ink', sw: 2 },
    { kind: 'rect', x: 33, y: 50, w: 54, h: 24, rx: 10, fill: 'paper', stroke: 'ink', sw: 2 },
    { kind: 'line', x1: 42, y1: 62, x2: 53, y2: 62, stroke: 'ink', sw: 3 },
    { kind: 'line', x1: 67, y1: 62, x2: 78, y2: 62, stroke: 'ink', sw: 3 },
    { kind: 'line', x1: 38, y1: 42, x2: 82, y2: 42, stroke: 'gold', sw: 2.5 },
    { kind: 'circle', x: 60, y: 34, r: 4, fill: 'gold', stroke: 'ink', sw: 1.5 },
    { kind: 'path', d: 'M46 96 L54 104 L74 84', fill: 'none', stroke: 'stamp', sw: 3 },
  ],
  architect: [
    { kind: 'rect', x: 18, y: 22, w: 82, h: 64, rx: 7, fill: 'paper', stroke: 'ink', sw: 2.5 },
    { kind: 'rect', x: 18, y: 22, w: 82, h: 14, rx: 5, fill: 'accent' },
    { kind: 'circle', x: 28, y: 29, r: 2.5, fill: 'paper' },
    { kind: 'circle', x: 37, y: 29, r: 2.5, fill: 'paper' },
    { kind: 'line', x1: 28, y1: 76, x2: 90, y2: 76, stroke: 'ink', sw: 2 },
    { kind: 'rect', x: 32, y: 60, w: 12, h: 16, fill: 'accent', stroke: 'ink', sw: 1.5 },
    { kind: 'rect', x: 50, y: 50, w: 12, h: 26, fill: 'gold', stroke: 'ink', sw: 1.5 },
    { kind: 'rect', x: 68, y: 42, w: 12, h: 34, fill: 'ink' },
    { kind: 'line', x1: 84, y1: 98, x2: 104, y2: 78, stroke: 'ink', sw: 4 },
    { kind: 'path', d: 'M80 102 L84 98 L88 102 Z', fill: 'gold', stroke: 'ink', sw: 1.5 },
  ],
  nodder: [
    { kind: 'path', d: 'M30 100 Q60 76 90 100 Z', fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'circle', x: 58, y: 58, r: 25, fill: 'soft', stroke: 'ink', sw: 2.5 },
    { kind: 'circle', x: 49, y: 55, r: 2.6, fill: 'ink' },
    { kind: 'circle', x: 67, y: 55, r: 2.6, fill: 'ink' },
    { kind: 'path', d: 'M48 66 Q58 74 68 66', fill: 'none', stroke: 'ink', sw: 2 },
    { kind: 'path', d: 'M24 48 Q17 58 24 68', fill: 'none', stroke: 'accent', sw: 2.5 },
    { kind: 'path', d: 'M92 48 Q99 58 92 68', fill: 'none', stroke: 'accent', sw: 2.5 },
    { kind: 'rect', x: 76, y: 20, w: 32, h: 21, rx: 9, fill: 'accent', stroke: 'ink', sw: 2 },
    { kind: 'circle', x: 92, y: 30, r: 2.2, fill: 'paper' },
  ],
  'water-artist': [
    { kind: 'circle', x: 28, y: 48, r: 4.5, fill: 'soft', stroke: 'ink', sw: 1.5 },
    { kind: 'circle', x: 94, y: 34, r: 3.5, fill: 'gold', stroke: 'ink', sw: 1.5 },
    { kind: 'line', x1: 66, y1: 37, x2: 78, y2: 16, stroke: 'ink', sw: 3 },
    { kind: 'path', d: 'M38 40 L82 40 L76 100 L44 100 Z', fill: 'paper', stroke: 'ink', sw: 2.5 },
    { kind: 'path', d: 'M42 62 L78 62 L76 98 L44 98 Z', fill: 'accent' },
    { kind: 'path', d: 'M46 72 Q54 66 62 72 Q70 78 76 72', fill: 'none', stroke: 'paper', sw: 2 },
    { kind: 'path', d: 'M46 84 Q54 78 62 84 Q70 90 76 84', fill: 'none', stroke: 'paper', sw: 2 },
    { kind: 'rect', x: 33, y: 33, w: 54, h: 9, rx: 4, fill: 'soft', stroke: 'ink', sw: 2 },
  ],
  firefighter: [
    { kind: 'path', d: 'M28 56 Q30 26 60 26 Q90 26 92 56 Z', fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'rect', x: 21, y: 53, w: 78, h: 11, rx: 5, fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'circle', x: 60, y: 42, r: 8, fill: 'gold', stroke: 'ink', sw: 2 },
    { kind: 'rect', x: 41, y: 65, w: 38, h: 30, rx: 13, fill: 'paper', stroke: 'ink', sw: 2.5 },
    { kind: 'circle', x: 52, y: 78, r: 2.5, fill: 'ink' },
    { kind: 'circle', x: 68, y: 78, r: 2.5, fill: 'ink' },
    { kind: 'line', x1: 18, y1: 76, x2: 28, y2: 80, stroke: 'stamp', sw: 2.5 },
    { kind: 'line', x1: 92, y1: 80, x2: 102, y2: 76, stroke: 'stamp', sw: 2.5 },
    { kind: 'path', d: 'M60 102 Q52 96 58 90 Q58 96 64 97 Q70 92 64 86 Q78 92 68 104 Z', fill: 'stamp' },
  ],
  assassin: [
    { kind: 'circle', x: 60, y: 60, r: 46, fill: 'none', stroke: 'gold', sw: 1.8, dash: '3 6' },
    { kind: 'path', d: 'M30 98 C24 66 35 28 60 28 C85 28 96 66 90 98 Z', fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'rect', x: 42, y: 46, w: 36, h: 27, rx: 12, fill: 'paper', stroke: 'ink', sw: 2 },
    { kind: 'circle', x: 52, y: 59, r: 2.5, fill: 'ink' },
    { kind: 'circle', x: 68, y: 59, r: 2.5, fill: 'ink' },
    { kind: 'path', d: 'M51 84 L60 89 L69 84 L69 96 L60 91 L51 96 Z', fill: 'gold', stroke: 'ink', sw: 1.5 },
  ],
  observer: [
    { kind: 'line', x1: 21, y1: 24, x2: 30, y2: 33, stroke: 'gold', sw: 2.5 },
    { kind: 'line', x1: 88, y1: 18, x2: 84, y2: 29, stroke: 'gold', sw: 2.5 },
    { kind: 'line', x1: 73, y1: 73, x2: 99, y2: 99, stroke: 'ink', sw: 7 },
    { kind: 'circle', x: 53, y: 53, r: 27, fill: 'soft', stroke: 'ink', sw: 3 },
    { kind: 'path', d: 'M34 53 Q53 35 72 53 Q53 71 34 53 Z', fill: 'paper', stroke: 'ink', sw: 2 },
    { kind: 'circle', x: 53, y: 53, r: 7.5, fill: 'accent', stroke: 'ink', sw: 1.5 },
    { kind: 'circle', x: 53, y: 53, r: 3, fill: 'ink' },
  ],
  'vibe-captain': [
    { kind: 'path', d: 'M24 60 L72 38 L72 86 L24 76 Z', fill: 'accent', stroke: 'ink', sw: 2.5 },
    { kind: 'line', x1: 42, y1: 79, x2: 36, y2: 100, stroke: 'ink', sw: 4 },
    { kind: 'rect', x: 20, y: 58, w: 9, h: 20, rx: 3, fill: 'soft', stroke: 'ink', sw: 2 },
    { kind: 'path', d: 'M82 44 Q95 62 82 80', fill: 'none', stroke: 'ink', sw: 2.5 },
    { kind: 'path', d: 'M92 34 Q108 62 92 90', fill: 'none', stroke: 'gold', sw: 2.5 },
    { kind: 'circle', x: 96, y: 22, r: 4, fill: 'stamp' },
    { kind: 'circle', x: 107, y: 48, r: 3, fill: 'gold' },
    { kind: 'rect', x: 36, y: 92, w: 12, h: 12, rx: 2, fill: 'gold', stroke: 'ink', sw: 1.5 },
  ],

};

export function getEmblem(id: string): Shape[] {
  return EMBLEMS[id] ?? EMBLEMS.capybara;
}

export function emblemSvg(id: string, accent: string, soft: string): string {
  const palette: Palette = { ...DEFAULT_PALETTE, accent, soft };
  const shapes = getEmblem(id)
    .map((shape) => {
      const fill = palette[(shape.fill ?? 'none') as ColorToken] ?? 'none';
      const stroke = shape.stroke ? palette[shape.stroke] : 'none';
      const sw = shape.sw ?? 2;
      const dash = shape.dash ? ` stroke-dasharray="${shape.dash}"` : '';
      const common = ` fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}`;
      switch (shape.kind) {
        case 'circle':
          return `<circle cx="${shape.x}" cy="${shape.y}" r="${shape.r}"${common}/>`;
        case 'rect':
          return `<rect x="${shape.x}" y="${shape.y}" width="${shape.w}" height="${shape.h}" rx="${shape.rx ?? 0}"${common}/>`;
        case 'line':
          return `<line x1="${shape.x1}" y1="${shape.y1}" x2="${shape.x2}" y2="${shape.y2}"${common}/>`;
        case 'path':
          return `<path d="${shape.d}"${common}/>`;
      }
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true">${shapes}</svg>`;
}

export function drawEmblem(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  size: number,
  accent: string,
  soft: string,
): void {
  const palette: Palette = { ...DEFAULT_PALETTE, accent, soft, none: 'transparent' };
  const scale = size / 120;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const shape of getEmblem(id)) {
    const fill = palette[(shape.fill ?? 'none') as ColorToken] ?? 'transparent';
    const stroke = shape.stroke ? palette[shape.stroke] : 'transparent';
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = shape.sw ?? 2;
    ctx.setLineDash(shape.dash ? shape.dash.split(/\s+/).map(Number) : []);

    ctx.beginPath();
    switch (shape.kind) {
      case 'circle':
        ctx.arc(shape.x, shape.y, shape.r, 0, Math.PI * 2);
        break;
      case 'rect':
        ctx.roundRect(shape.x, shape.y, shape.w, shape.h, shape.rx ?? 0);
        break;
      case 'line':
        ctx.moveTo(shape.x1, shape.y1);
        ctx.lineTo(shape.x2, shape.y2);
        break;
      case 'path':
        if (shape.fill && shape.fill !== 'none') ctx.fill(new Path2D(shape.d));
        if (shape.stroke) ctx.stroke(new Path2D(shape.d));
        break;
    }
    if (shape.kind !== 'path') {
      if (shape.fill && shape.fill !== 'none') ctx.fill();
      if (shape.stroke) ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}
