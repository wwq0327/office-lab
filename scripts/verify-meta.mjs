#!/usr/bin/env node
/**
 * 校验 22 页专属 OG 封面：
 * - 首页保留 /office-lab/og-cover.png；
 * - 21 个测试页各自使用 /office-lab/og/<slug>.png（互不重复）；
 * - 22 张图均存在、为 1200×630 PNG 且单张 ≤150KB；
 * - og:title / og:description 每页存在且带免责声明。
 *
 * 运行前先构建：BASE_PATH=/office-lab pnpm build
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_CATALOG } from '../src/data/catalog.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
assert(existsSync(dist), '未找到 dist：请先运行 BASE_PATH=/office-lab pnpm build');

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
}

function pngSize(file) {
  const buf = readFileSync(file);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') throw new Error(`不是 PNG：${file}`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

function meta(html, attr, key) {
  const re = new RegExp(`<meta[^>]+${attr}="${key}"[^>]+content="([^"]*)"`, 'i');
  return re.exec(html)?.[1] ?? '';
}

const LEGAL = '仅供娱乐与自我觉察';

const homeHtml = readFileSync(join(dist, 'index.html'), 'utf8');
const homeImage = meta(homeHtml, 'property', 'og:image');
assert(homeImage === 'https://wanqing.wang/office-lab/og-cover.png', `首页 OG 图应保留 og-cover.png，实际：${homeImage}`);
const homeFile = join(root, 'public', 'og-cover.png');
const homePng = pngSize(homeFile);
assert(homePng.width === 1200 && homePng.height === 630, `首页 OG 尺寸应为 1200×630，实际 ${homePng.width}×${homePng.height}`);

const seenImages = new Set([homeImage]);
const missingFiles = [];
for (const entry of SITE_CATALOG) {
  const pageFile = join(dist, entry.slug, 'index.html');
  assert(existsSync(pageFile), `缺少构建页面：${entry.slug}/index.html`);
  const html = readFileSync(pageFile, 'utf8');
  const image = meta(html, 'property', 'og:image');
  const title = meta(html, 'property', 'og:title');
  const description = meta(html, 'property', 'og:description');
  const twitterImage = meta(html, 'name', 'twitter:image');
  const expected = `https://wanqing.wang/office-lab/og/${entry.slug}.png`;

  assert(image === expected, `${entry.slug} 的 og:image 应为 ${expected}，实际：${image || '(空)'}`);
  assert(twitterImage === expected, `${entry.slug} 的 twitter:image 应与 og:image 一致`);
  assert(title.length >= 6 && title.includes('工位研究所'), `${entry.slug} og:title 缺失或不完整`);
  assert(description.length >= 30, `${entry.slug} og:description 过短`);
  assert(description.includes(LEGAL), `${entry.slug} og:description 缺少趣味测评免责声明`);
  assert(!seenImages.has(image), `${entry.slug} 的 og:image 与其他页面重复：${image}`);
  seenImages.add(image);

  const ogFile = join(root, 'public', 'og', `${entry.slug}.png`);
  if (!existsSync(ogFile)) {
    missingFiles.push(entry.slug);
    continue;
  }
  const png = pngSize(ogFile);
  const kb = png.bytes / 1024;
  assert(png.width === 1200 && png.height === 630, `${entry.slug} OG 应为 1200×630，实际 ${png.width}×${png.height}`);
  assert(kb <= 150, `${entry.slug} OG 体积 ${kb.toFixed(1)}KB 超过 150KB`);
}

assert(missingFiles.length === 0, `缺少专属 OG 图：${missingFiles.join(', ')}`);

const ogFiles = readdirSync(join(root, 'public', 'og')).filter((name) => name.endsWith('.png'));
assert(ogFiles.length === SITE_CATALOG.length, `public/og 应有 ${SITE_CATALOG.length} 张图，实际 ${ogFiles.length}`);
for (const file of ogFiles) {
  const kb = statSync(join(root, 'public', 'og', file)).size / 1024;
  assert(kb <= 150, `public/og/${file} 体积 ${kb.toFixed(1)}KB 超过 150KB`);
}

assert(!process.exitCode, 'OG 校验未通过');
console.log(`校验通过：首页 + ${SITE_CATALOG.length} 个测试共 22 页 OG 元数据完整；21 张专属 OG 图均为 1200×630、≤150KB，且互不重复。`);
