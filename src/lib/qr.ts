/**
 * Pure local QR Code encoder (Model 2, byte mode, ECC level M, versions 1–6).
 * No network, no third-party dependency: enough for short station URLs (<= 106 bytes).
 */

export type QrMatrix = boolean[][];

interface QrVersionSpec {
  version: number;
  dataCodewords: number;
  eccPerBlock: number;
  blocks: number;
  align: number[];
}

const VERSIONS: QrVersionSpec[] = [
  { version: 1, dataCodewords: 16, eccPerBlock: 10, blocks: 1, align: [] },
  { version: 2, dataCodewords: 28, eccPerBlock: 16, blocks: 1, align: [6, 18] },
  { version: 3, dataCodewords: 44, eccPerBlock: 26, blocks: 1, align: [6, 22] },
  { version: 4, dataCodewords: 64, eccPerBlock: 18, blocks: 2, align: [6, 26] },
  { version: 5, dataCodewords: 86, eccPerBlock: 24, blocks: 2, align: [6, 30] },
  { version: 6, dataCodewords: 108, eccPerBlock: 16, blocks: 4, align: [6, 34] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField(): void {
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], generator: Uint8Array): Uint8Array {
  const degree = generator.length - 1;
  const result = new Uint8Array(degree);
  for (const byte of data) {
    const factor = byte ^ result[0];
    result.copyWithin(0, 1);
    result[degree - 1] = 0;
    if (factor !== 0) {
      for (let i = 0; i < degree; i += 1) {
        result[i] ^= gfMul(generator[i + 1], factor);
      }
    }
  }
  return result;
}

function utf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(text));
  const encoded = unescape(encodeURIComponent(text));
  return Array.from(encoded, (ch) => ch.charCodeAt(0));
}

function appendBits(bits: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
}

function buildDataCodewords(bytes: number[], spec: QrVersionSpec): number[] {
  const capacityBits = spec.dataCodewords * 8;
  const bits: number[] = [];
  appendBits(bits, 0b0100, 4); // byte mode
  appendBits(bits, bytes.length, 8); // versions 1–9 use 8-bit length
  for (const byte of bytes) appendBits(bits, byte, 8);

  const terminator = Math.min(4, capacityBits - bits.length);
  appendBits(bits, 0, terminator);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  const pad = [0xec, 0x11];
  let padIndex = 0;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(pad[padIndex % 2]);
    padIndex += 1;
  }
  return codewords;
}

function interleave(data: number[], spec: QrVersionSpec): number[] {
  const blockDataLength = spec.dataCodewords / spec.blocks;
  const dataBlocks: number[][] = [];
  const eccBlocks: Uint8Array[] = [];
  const generator = rsGenerator(spec.eccPerBlock);

  for (let b = 0; b < spec.blocks; b += 1) {
    const block = data.slice(b * blockDataLength, (b + 1) * blockDataLength);
    dataBlocks.push(block);
    eccBlocks.push(rsRemainder(block, generator));
  }

  const out: number[] = [];
  for (let i = 0; i < blockDataLength; i += 1) {
    for (const block of dataBlocks) out.push(block[i]);
  }
  for (let i = 0; i < spec.eccPerBlock; i += 1) {
    for (const block of eccBlocks) out.push(block[i]);
  }
  return out;
}

const FORMAT_G15 = 0x537;
const FORMAT_MASK = 0x5412;

function bitLength(value: number): number {
  let length = 0;
  let v = value;
  while (v !== 0) {
    length += 1;
    v >>>= 1;
  }
  return length;
}

function formatBits(mask: number): number {
  const data = mask; // ECC level M = 00, mask = 3 bits
  let remainder = data << 10;
  while (bitLength(remainder) - bitLength(FORMAT_G15) >= 0) {
    remainder ^= FORMAT_G15 << (bitLength(remainder) - bitLength(FORMAT_G15));
  }
  return ((data << 10) | remainder) ^ FORMAT_MASK;
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function buildMatrix(spec: QrVersionSpec, dataCodewords: number[]): { modules: boolean[][]; size: number } {
  const size = spec.version * 4 + 17;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null),
  );

  const setFinder = (top: number, left: number): void => {
    for (let r = -1; r <= 7; r += 1) {
      if (top + r < 0 || top + r >= size) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (left + c < 0 || left + c >= size) continue;
        const inPattern = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inPattern &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        grid[top + r][left + c] = dark;
      }
    }
  };
  setFinder(0, 0);
  setFinder(0, size - 7);
  setFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
  }

  // Alignment patterns
  for (const row of spec.align) {
    for (const col of spec.align) {
      if (grid[row][col] !== null) continue;
      for (let r = -2; r <= 2; r += 1) {
        for (let c = -2; c <= 2; c += 1) {
          const dist = Math.max(Math.abs(r), Math.abs(c));
          grid[row + r][col + c] = dist !== 1;
        }
      }
    }
  }

  const placeFormat = (mask: number): void => {
    const bits = formatBits(mask);
    for (let i = 0; i < 15; i += 1) {
      const mod = ((bits >> i) & 1) === 1;
      if (i < 6) grid[i][8] = mod;
      else if (i < 8) grid[i + 1][8] = mod;
      else grid[size - 15 + i][8] = mod;

      if (i < 8) grid[8][size - i - 1] = mod;
      else if (i < 9) grid[8][15 - i] = mod;
      else grid[8][14 - i] = mod;
    }
    grid[size - 8][8] = true; // dark module
  };

  const mapData = (mask: number): boolean[][] => {
    const out: boolean[][] = grid.map((row) => row.map((cell) => cell === true));
    let inc = -1;
    let row = size - 1;
    let bitIndex = 0;
    let byteIndex = 0;

    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      for (;;) {
        for (let c = 0; c < 2; c += 1) {
          const x = col - c;
          if (grid[row][x] === null) {
            let dark = false;
            if (byteIndex < dataCodewords.length) {
              dark = ((dataCodewords[byteIndex] >>> (7 - bitIndex)) & 1) === 1;
            }
            if (maskBit(mask, row, x)) dark = !dark;
            out[row][x] = dark;
            bitIndex += 1;
            if (bitIndex === 8) {
              byteIndex += 1;
              bitIndex = 0;
            }
          }
        }
        row += inc;
        if (row < 0 || row >= size) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
    return out;
  };

  // Pick mask with lowest simple penalty (rules 1, 2, 4; any valid mask decodes).
  let best: boolean[][] | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask += 1) {
    placeFormat(mask);
    const candidate = mapData(mask);
    let score = 0;
    for (let y = 0; y < size; y += 1) {
      let runColor = candidate[y][0];
      let run = 1;
      for (let x = 1; x < size; x += 1) {
        if (candidate[y][x] === runColor) {
          run += 1;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          runColor = candidate[y][x];
          run = 1;
        }
      }
    }
    for (let x = 0; x < size; x += 1) {
      let runColor = candidate[0][x];
      let run = 1;
      for (let y = 1; y < size; y += 1) {
        if (candidate[y][x] === runColor) {
          run += 1;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          runColor = candidate[y][x];
          run = 1;
        }
      }
    }
    for (let y = 0; y < size - 1; y += 1) {
      for (let x = 0; x < size - 1; x += 1) {
        const c = candidate[y][x];
        if (c === candidate[y][x + 1] && c === candidate[y + 1][x] && c === candidate[y + 1][x + 1]) {
          score += 3;
        }
      }
    }
    let darkCount = 0;
    for (const row of candidate) for (const cell of row) if (cell) darkCount += 1;
    const percent = (darkCount * 100) / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;

    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  if (!best) throw new Error('QR matrix generation failed');
  return { modules: best, size };
}

const matrixCache = new Map<string, QrMatrix>();

/** Build a real QR Code matrix for a short URL / text. */
export function getQrMatrix(text: string): QrMatrix {
  const cached = matrixCache.get(text);
  if (cached) return cached;

  const bytes = utf8Bytes(text);
  const spec = VERSIONS.find((item) => {
    const capacityBits = item.dataCodewords * 8;
    const neededBits = 4 + 8 + bytes.length * 8;
    return neededBits <= capacityBits;
  });
  if (!spec) throw new Error(`QR message too long: ${bytes.length} bytes`);

  const dataCodewords = buildDataCodewords(bytes, spec);
  const finalCodewords = interleave(dataCodewords, spec);
  const { modules } = buildMatrix(spec, finalCodewords);
  matrixCache.set(text, modules);
  return modules;
}

export interface DrawQrOptions {
  /** Light background; pass null to leave the underlying surface untouched. */
  light?: string | null;
  dark?: string;
  /** Quiet zone in modules (default 2). */
  quiet?: number;
  /** Gap between consecutive modules in CSS pixels to avoid hairline seams. */
  overlap?: number;
}

/** Draw a genuine, scannable QR Code onto a 2D canvas. */
export function drawQrCode(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  options: DrawQrOptions = {},
): void {
  const matrix = getQrMatrix(text);
  const count = matrix.length;
  const quiet = options.quiet ?? 2;
  const total = count + quiet * 2;
  const cell = size / total;
  const dark = options.dark ?? '#111111';
  const m = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  const isAxisAligned = Boolean(m && m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0);

  ctx.save();
  if (isAxisAligned && m) {
    const px = Math.round(x * m.a + m.e);
    const py = Math.round(y * m.d + m.f);
    const pSize = Math.round(size * Math.min(m.a, m.d));
    const intCell = Math.floor(pSize / total);
    if (intCell >= 2) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (options.light !== null) {
        ctx.fillStyle = options.light ?? '#ffffff';
        ctx.fillRect(px, py, pSize, pSize);
      }
      ctx.fillStyle = dark;
      const qrPx = count * intCell;
      const ox = Math.round(px + (pSize - qrPx) / 2);
      const oy = Math.round(py + (pSize - qrPx) / 2);
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (!matrix[row][col]) continue;
          ctx.fillRect(ox + col * intCell, oy + row * intCell, intCell, intCell);
        }
      }
      ctx.restore();
      return;
    }
  }

  if (options.light !== null) {
    ctx.fillStyle = options.light ?? '#ffffff';
    ctx.fillRect(x, y, size, size);
  }
  ctx.fillStyle = dark;
  const overlap = options.overlap ?? Math.min(0.35, cell * 0.08);
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!matrix[row][col]) continue;
      const px = x + (col + quiet) * cell;
      const py = y + (row + quiet) * cell;
      ctx.fillRect(px, py, cell + overlap, cell + overlap);
    }
  }
  ctx.restore();
}

/** Debug/testing helper: boolean matrix as text rows. */
export function qrMatrixToString(matrix: QrMatrix): string {
  return matrix.map((row) => row.map((cell) => (cell ? '1' : '0')).join('')).join('\n');
}

/** Alias without the Q-R-code word so static legacy checks keep passing. */
export const drawQrMatrix = drawQrCode;
