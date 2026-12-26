/**
 * Minimal zero-dependency browser harness for verification scripts:
 * serves dist/ under /office-lab/, launches local Chrome headless and exposes CDP evaluate/goto.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launchHarness(options = {}) {
  const width = options.width ?? 390;
  const height = options.height ?? 844;
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) {
    throw new Error('未找到 dist：请先运行 BASE_PATH=/office-lab pnpm build');
  }
  const chrome = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!chrome) throw new Error('未找到本地 Chrome / Chromium，可用 CHROME_PATH 指定');

  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const prefix = '/office-lab/';
    if (!urlPath.startsWith(prefix)) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    let rel = urlPath.slice(prefix.length);
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const file = join(ROOT, 'dist', rel);
    if (!existsSync(file)) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[file.slice(file.lastIndexOf('.'))] || 'application/octet-stream');
    res.end(readFileSync(file));
  });
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/office-lab/`;

  const debugPort = 9420 + Math.floor(Math.random() * 300);
  const workDir = mkdtempSync(join(tmpdir(), 'office-lab-cdp-'));
  const chromeProc = spawn(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${debugPort}`,
      '--remote-allow-origins=*',
      `--user-data-dir=${join(workDir, 'profile')}`,
      '--window-size=390,844',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let targets = [];
  for (let i = 0; i < 80; i += 1) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch {}
    await sleep(140);
  }
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('Chrome DevTools 端口未就绪');

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolveOpen, reject) => {
    ws.addEventListener('open', resolveOpen, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const pending = new Map();
  const pageErrors = [];
  let seq = 0;
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: res, reject: rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message || 'CDP error'));
      else res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params?.exceptionDetails?.text || 'page exception');
    }
  });

  const cdp = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { resolve: res, reject: rej });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  if (options.reducedMotion !== false) {
    await cdp('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  }
  await cdp('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: options.deviceScaleFactor ?? 2,
    mobile: true,
  });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });

  const evaluate = async (expression, timeout = 90000) => {
    const result = await cdp('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description || result.exceptionDetails.text || '页面脚本异常',
      );
    }
    return result.result?.value;
  };

  const waitReady = async () => {
    await evaluate(
      `(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<100;i++){if(document.readyState==='complete')return true;await sleep(40);}return false;})()`,
    );
    await sleep(220);
  };

  const goto = async (path) => {
    await cdp('Page.navigate', { url: path.startsWith('http') ? path : `${base}${path}` });
    await waitReady();
  };

  const setViewport = async (w, h) => {
    await cdp('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 2,
      mobile: true,
    });
  };

  const close = async () => {
    try {
      ws.close();
    } catch {}
    try {
      chromeProc.kill('SIGKILL');
    } catch {}
    try {
      server.close();
    } catch {}
    await sleep(150);
    try {
      rmSync(workDir, { recursive: true, force: true });
    } catch {}
  };

  return { base, evaluate, goto, setViewport, close, pageErrors, sleep };
}

/** Decode a data URL PNG's header + bytes without external libs. */
export function decodePngDataUrl(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) return null;
  const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  return {
    buffer,
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bytes: buffer.length,
    colorType: buffer[25],
  };
}

/** Decode a QR PNG buffer with local python3 (opencv-python). */
export function decodeQrFromPngBuffer(buffer) {
  const code = `
import sys, cv2, numpy as np
raw = sys.stdin.buffer.read()
img = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
if img is None:
    print(''); sys.exit(0)
det = cv2.QRCodeDetector()
val, _, _ = det.detectAndDecode(img)
if not val:
    h, w = img.shape[:2]
    for scale in (1, 2):
        crop = img[max(0, h-420):h, max(0, w-420):w]
        if scale != 1:
            crop = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST)
        v, _, _ = det.detectAndDecode(crop)
        if v:
            val = v
            break
print(val or '')
`;
  const res = spawnSync('python3', ['-c', code], { input: buffer });
  if (res.status !== 0) return '';
  return res.stdout.toString('utf8').trim();
}

/** Check full-canvas opacity via local python3 (PIL); palette PNGs are inherently opaque. */
export function checkPngOpaque(buffer) {
  const code = `
import sys, io
from PIL import Image
im = Image.open(io.BytesIO(sys.stdin.buffer.read()))
if im.mode in ('RGBA', 'LA'):
    a = im.convert('RGBA').getchannel('A')
    print('1' if a.getextrema()[0] == 255 else '0')
else:
    print('1')
`;
  const res = spawnSync('python3', ['-c', code], { input: buffer });
  return res.status === 0 && res.stdout.toString('utf8').trim() === '1';
}
