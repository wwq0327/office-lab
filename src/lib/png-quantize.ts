/**
 * Client-side palette PNG encoder (median-cut, <=256 colors, opaque indexed PNG).
 * Keeps 1080px posters crisp while cutting PNG weight roughly in half versus 24-bit canvas PNG.
 * Uses the browser's native CompressionStream('deflate'); falls back to null if unavailable.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

interface HistEntry {
  key: number;
  r: number;
  g: number;
  b: number;
  count: number;
}

interface ColorBox {
  entries: HistEntry[];
  count: number;
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
}

function makeBox(entries: HistEntry[]): ColorBox {
  let rMin = 255;
  let rMax = 0;
  let gMin = 255;
  let gMax = 0;
  let bMin = 255;
  let bMax = 0;
  let count = 0;
  for (const e of entries) {
    if (e.r < rMin) rMin = e.r;
    if (e.r > rMax) rMax = e.r;
    if (e.g < gMin) gMin = e.g;
    if (e.g > gMax) gMax = e.g;
    if (e.b < bMin) bMin = e.b;
    if (e.b > bMax) bMax = e.b;
    count += e.count;
  }
  return { entries, count, rMin, rMax, gMin, gMax, bMin, bMax };
}

function buildPalette(data: Uint8ClampedArray, maxColors: number): { palette: number[][]; lookup: Uint16Array } {
  const counts = new Uint32Array(32768);
  const rSum = new Float64Array(32768);
  const gSum = new Float64Array(32768);
  const bSum = new Float64Array(32768);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    counts[key] += 1;
    rSum[key] += r;
    gSum[key] += g;
    bSum[key] += b;
  }

  const initial: HistEntry[] = [];
  for (let key = 0; key < 32768; key += 1) {
    const count = counts[key];
    if (count === 0) continue;
    initial.push({
      key,
      r: rSum[key] / count,
      g: gSum[key] / count,
      b: bSum[key] / count,
      count,
    });
  }

  const boxes: ColorBox[] = [makeBox(initial)];
  while (boxes.length < maxColors) {
    let target = -1;
    let bestScore = 0;
    let bestAxis: 'r' | 'g' | 'b' = 'r';
    for (let i = 0; i < boxes.length; i += 1) {
      const box = boxes[i];
      if (box.entries.length < 2) continue;
      const rr = box.rMax - box.rMin;
      const rg = box.gMax - box.gMin;
      const rb = box.bMax - box.bMin;
      // Prefer splitting large, heavily populated boxes.
      const score = Math.max(rr, rg, rb) * Math.log2(box.count + 2);
      if (score > bestScore) {
        bestScore = score;
        target = i;
        bestAxis = rr >= rg && rr >= rb ? 'r' : rg >= rb ? 'g' : 'b';
      }
    }
    if (target < 0 || bestScore <= 0) break;

    const box = boxes[target];
    const sorted = box.entries.slice().sort((a, b) => a[bestAxis] - b[bestAxis]);
    let acc = 0;
    let split = 1;
    for (let i = 0; i < sorted.length - 1; i += 1) {
      acc += sorted[i].count;
      split = i + 1;
      if (acc >= box.count / 2) break;
    }
    const left = sorted.slice(0, split);
    const right = sorted.slice(split);
    if (left.length === 0 || right.length === 0) {
      box.entries = [];
      continue;
    }
    boxes.splice(target, 1, makeBox(left), makeBox(right));
  }

  const palette: number[][] = [];
  const lookup = new Uint16Array(32768);
  for (const box of boxes) {
    if (box.entries.length === 0) continue;
    const index = palette.length;
    if (index >= maxColors) break;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (const e of box.entries) {
      r += e.r * e.count;
      g += e.g * e.count;
      b += e.b * e.count;
      count += e.count;
      lookup[e.key] = index;
    }
    palette.push([Math.round(r / count), Math.round(g / count), Math.round(b / count)]);
  }
  for (let key = 0; key < 32768; key += 1) {
    if (counts[key] === 0) continue;
    // Any bucket folded into a skipped empty box falls back to nearest existing index (0).
    if (lookup[key] >= palette.length) lookup[key] = 0;
  }
  return { palette, lookup };
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/** Quantize a canvas to an opaque 256-color indexed PNG data URL. */
export async function canvasToIndexedPng(
  canvas: HTMLCanvasElement,
  maxColors = 256,
): Promise<{ dataUrl: string; bytes: number; colors: number } | null> {
  if (typeof CompressionStream === 'undefined' || typeof Response === 'undefined') return null;
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const { palette, lookup } = buildPalette(data, maxColors);
  if (palette.length === 0) return null;

  // Opaque index plane + adaptive row filters (None / Sub / Up) for compact deflate output.
  const bpp = 1;
  const stride = width;
  const raw = new Uint8Array((stride + 1) * height);
  let prev = new Uint8Array(stride);
  let current = new Uint8Array(stride);
  const noneRow = new Uint8Array(stride);
  const subRow = new Uint8Array(stride);
  const upRow = new Uint8Array(stride);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      const i = rowStart + x * 4;
      const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
      current[x] = lookup[key];
    }
    let noneScore = 0;
    let subScore = 0;
    let upScore = 0;
    for (let x = 0; x < stride; x += 1) {
      const value = current[x];
      noneRow[x] = value;
      const left = x >= bpp ? current[x - bpp] : 0;
      subRow[x] = (value - left) & 0xff;
      upRow[x] = (value - prev[x]) & 0xff;
      noneScore += value < 128 ? value : 256 - value;
      const sv = subRow[x];
      subScore += sv < 128 ? sv : 256 - sv;
      const uv = upRow[x];
      upScore += uv < 128 ? uv : 256 - uv;
    }
    let filter = 0;
    let outRow = noneRow;
    let bestScore = noneScore;
    if (subScore < bestScore) {
      filter = 1;
      outRow = subRow;
      bestScore = subScore;
    }
    if (upScore < bestScore) {
      filter = 2;
      outRow = upRow;
    }
    const base = y * (stride + 1);
    raw[base] = filter;
    raw.set(outRow, base + 1);
    const swap = prev;
    prev = current;
    current = swap;
  }

  const compressed = new Uint8Array(
    await new Response(
      new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate')),
    ).arrayBuffer(),
  );

  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, width);
  iv.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // indexed color
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const plte = new Uint8Array(palette.length * 3);
  palette.forEach(([r, g, b], i) => {
    plte[i * 3] = r;
    plte[i * 3 + 1] = g;
    plte[i * 3 + 2] = b;
  });

  const chunks = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('IDAT', compressed),
    chunk('IEND', new Uint8Array(0)),
  ];
  let total = 0;
  for (const c of chunks) total += c.length;
  const png = new Uint8Array(total);
  let cursor = 0;
  for (const c of chunks) {
    png.set(c, cursor);
    cursor += c.length;
  }

  let binary = '';
  const block = 0x8000;
  for (let i = 0; i < png.length; i += block) {
    binary += String.fromCharCode(...png.subarray(i, i + block));
  }
  return {
    dataUrl: `data:image/png;base64,${btoa(binary)}`,
    bytes: png.length,
    colors: palette.length,
  };
}
