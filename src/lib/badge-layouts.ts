import { emblemSvg } from './emblems';
import { STAT_LABELS, type MatchResult } from './quiz';

export type BadgeLayout = 'editorial' | 'spec' | 'quote';

export const BADGE_LAYOUTS: { id: BadgeLayout; label: string }[] = [
  { id: 'editorial', label: '大字封面' },
  { id: 'spec', label: '精密铭牌' },
  { id: 'quote', label: '金句手账' },
];

export function isBadgeLayout(value: string | null): value is BadgeLayout {
  return value === 'editorial' || value === 'spec' || value === 'quote';
}

export interface BadgeData {
  nickname: string;
  date: string;
  result: MatchResult;
}

export interface BadgeRender {
  html: string;
}

export function shortHash(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function splitStampLines(stampText: string): [string, string] {
  const parenIndex = stampText.indexOf('(');
  if (parenIndex > 0) {
    return [stampText.slice(0, parenIndex), stampText.slice(parenIndex)];
  }
  const chars = Array.from(stampText);
  const mid = Math.ceil(chars.length / 2);
  return [chars.slice(0, mid).join(''), chars.slice(mid).join('')];
}

export function statEntries(result: MatchResult) {
  return STAT_LABELS.map((stat, index) => ({
    index,
    key: stat.key,
    label: stat.label,
    hint: stat.hint,
    value: result.stats[stat.key],
  }));
}

export function topStat(result: MatchResult) {
  let best = statEntries(result)[0];
  for (const entry of statEntries(result)) {
    if (entry.value > best.value) best = entry;
  }
  return best;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function serialNumber(nickname: string, code: string): string {
  return `NO. ${shortHash(`${code}${nickname}`)}`;
}

function emblemHtml(result: MatchResult): string {
  const p = result.personality;
  return emblemSvg(p.id, p.color, '#FDFBF6');
}

function stampHtml(stampText: string, variant: BadgeLayout): string {
  const [line1, line2] = splitStampLines(stampText);
  return `<div class="badge-stamp badge-stamp--${variant}" aria-hidden="true">${escapeHtml(line1)}<br />${escapeHtml(line2)}</div>`;
}

function renderEditorial(data: BadgeData): string {
  const { nickname, date, result } = data;
  const p = result.personality;
  const stats = statEntries(result);
  const dateDot = date.replaceAll('-', '.');
  const serial = serialNumber(nickname, p.code);
  return `
    <div class="badge-slot" aria-hidden="true"></div>
    <div class="badge-inner ed">
      <div class="ed-top">
        <div class="ed-brand">打工人出厂设置<span>EMPLOYEE CERTIFICATE</span></div>
        <div class="ed-serial">${escapeHtml(p.code)}<span>检验合格</span></div>
      </div>

      <div class="ed-ident">
        <div class="ed-ident-text">
          <div class="ed-holder"><span>持卡人</span><strong>${escapeHtml(nickname)}</strong></div>
          <div class="ed-dept">${escapeHtml(p.department)} · ${escapeHtml(p.rank)}</div>
        </div>
        <div class="ed-avatar">${emblemHtml(result)}</div>
      </div>

      <h3 class="ed-title">${escapeHtml(p.title)}</h3>
      <div class="ed-en">${escapeHtml(p.en)}</div>

      <blockquote class="ed-quote">
        <p>“${escapeHtml(p.verdict)}”</p>
      </blockquote>

      <section class="ed-specs" aria-label="出厂参数">
        <div class="ed-eyebrow">出厂参数 · SPECS</div>
        <div class="ed-stats">
          ${stats
            .map(
              (stat) => `<div class="ed-stat" title="${escapeHtml(stat.hint)}">
            <div class="ed-stat-top"><span class="ed-stat-val">${stat.value}</span><span class="ed-stat-name">${escapeHtml(stat.label)}</span></div>
            <span class="ed-stat-track" aria-hidden="true"><i style="width:${stat.value}%"></i></span>
          </div>`,
            )
            .join('\n')}
        </div>
      </section>

      <section class="ed-dossier">
        <div class="ed-block">
          <div class="ed-block-label">HR 机密备注</div>
          <p class="ed-block-text">${escapeHtml(p.hrNote)}</p>
        </div>
        <div class="ed-block ed-block-presc">
          <div class="ed-block-label">今日续航处方</div>
          <p class="ed-block-text">${escapeHtml(p.prescription)}</p>
        </div>
      </section>

      <section class="ed-radar">
        <div class="ed-radar-col">
          <div class="ed-radar-label">天选搭子</div>
          <p>${escapeHtml(p.partner)}</p>
        </div>
        <div class="ed-radar-col">
          <div class="ed-radar-label">职场天敌</div>
          <p>${escapeHtml(p.nemesis)}</p>
        </div>
      </section>

      <div class="ed-foot">
        <div class="ed-foot-left">
          <span class="barcode" aria-hidden="true"></span>
          <span class="ed-foot-code">${serial}</span>
        </div>
        <div class="ed-foot-meta">
          <span>签发 ${escapeHtml(dateDot)}</span>
          <span>契合度 <strong>${result.confidence}%</strong></span>
        </div>
      </div>
    </div>
    ${stampHtml(p.stampText, 'editorial')}
  `;
}

function renderSpec(data: BadgeData): string {
  const { nickname, date, result } = data;
  const p = result.personality;
  const stats = statEntries(result);
  const dateDot = date.replaceAll('-', '.');
  const serial = serialNumber(nickname, p.code);
  const rows: { label: string; value: string }[] = [
    { label: 'HR 机密备注', value: p.hrNote },
    { label: '今日续航处方', value: p.prescription },
    { label: '天选搭子', value: p.partner },
    { label: '职场天敌', value: p.nemesis },
  ];
  return `
    <div class="badge-slot" aria-hidden="true"></div>
    <div class="badge-inner sp">
      <div class="sp-meta">
        <span class="sp-brand">打工人出厂设置</span>
        <span class="sp-code">${escapeHtml(p.code)}</span>
      </div>

      <header class="sp-hero">
        <div class="sp-hero-main">
          <div class="sp-hero-kicker">出厂人格 · MODEL</div>
          <h3 class="sp-hero-title">${escapeHtml(p.title)}</h3>
          <div class="sp-hero-en">${escapeHtml(p.en)}</div>
        </div>
        <div class="sp-hero-score">
          <span class="sp-score-val">${result.confidence}<small>%</small></span>
          <span class="sp-score-label">契合度</span>
        </div>
      </header>

      <div class="sp-grid">
        <div class="sp-id">
          <div class="sp-avatar">${emblemHtml(result)}</div>
          <div class="sp-holder">持卡人</div>
          <div class="sp-name">${escapeHtml(nickname)}</div>
          <div class="sp-dept">${escapeHtml(p.department)} · ${escapeHtml(p.rank)}</div>
        </div>
        <div class="sp-quote">
          <div class="sp-quote-kicker">出厂判词 · VERDICT</div>
          <p>“${escapeHtml(p.verdict)}”</p>
        </div>
      </div>

      <div class="sp-stat-head">出厂规格 · SPECIFICATIONS</div>
      <div class="sp-stats">
        ${stats
          .map((stat) => {
            const filled = Math.max(1, Math.min(10, Math.round(stat.value / 10)));
            const segs = Array.from({ length: 10 }, (_, i) => `<i class="${i < filled ? 'is-on' : ''}"></i>`).join('');
            return `<div class="sp-stat" title="${escapeHtml(stat.hint)}">
            <span class="sp-stat-name">${escapeHtml(stat.label)}</span>
            <span class="sp-scale" aria-hidden="true">${segs}</span>
            <span class="sp-stat-val">${stat.value}</span>
          </div>`;
          })
          .join('\n')}
      </div>

      <dl class="sp-rows">
        ${rows
          .map(
            (row) => `<div class="sp-row">
            <dt>${escapeHtml(row.label)}</dt>
            <dd>${escapeHtml(row.value)}</dd>
          </div>`,
          )
          .join('\n')}
      </dl>

      <div class="sp-foot">
        <div class="sp-foot-left">
          <span class="barcode" aria-hidden="true"></span>
          <span class="sp-foot-code">${serial}</span>
        </div>
        <div class="sp-foot-meta">
          <span>签发</span>
          <strong>${escapeHtml(dateDot)}</strong>
        </div>
        <div class="sp-foot-meta">
          <span>检验</span>
          <strong>QC PASS</strong>
        </div>
      </div>
    </div>
    ${stampHtml(p.stampText, 'spec')}
  `;
}

function renderQuote(data: BadgeData): string {
  const { nickname, date, result } = data;
  const p = result.personality;
  const entries = statEntries(result);
  const star = topStat(result);
  const rest = entries.filter((entry) => entry.index !== star.index);
  const dateDot = date.replaceAll('-', '.');
  const serial = serialNumber(nickname, p.code);
  return `
    <div class="badge-slot" aria-hidden="true"></div>
    <div class="badge-inner qt">
      <div class="qt-top">打工人出厂设置 · ${escapeHtml(p.code)}</div>

      <header class="qt-head">
        <div class="qt-avatar-wrap">
          <div class="qt-avatar">${emblemHtml(result)}</div>
        </div>
        <h3 class="qt-title">${escapeHtml(p.title)}</h3>
        <div class="qt-en">${escapeHtml(p.en)}</div>
        <div class="qt-ident">${escapeHtml(nickname)} · ${escapeHtml(p.department)} · ${escapeHtml(p.rank)}</div>
      </header>

      <blockquote class="qt-stage">
        <p>“${escapeHtml(p.verdict)}”</p>
      </blockquote>

      <section class="qt-metrics" aria-label="出厂参数">
        <div class="qt-star">
          <span class="qt-star-val">${star.value}</span>
          <span class="qt-star-text">
            <strong>${escapeHtml(star.label)}</strong>
            <em>最高分项 · 招牌指标</em>
          </span>
        </div>
        <div class="qt-rest">
          ${rest
            .map(
              (stat) => `<div class="qt-rest-item" title="${escapeHtml(stat.hint)}">
            <strong>${stat.value}</strong>
            <span>${escapeHtml(stat.label)}</span>
          </div>`,
            )
            .join('\n')}
        </div>
      </section>

      <section class="qt-notes">
        <div class="qt-note">
          <div class="qt-label">HR 机密备注</div>
          <p class="qt-note-main">${escapeHtml(p.hrNote)}</p>
        </div>
        <div class="qt-presc">
          <span class="qt-deco" aria-hidden="true"></span>
          <div class="qt-label qt-label-accent">今日续航处方</div>
          <p class="qt-presc-text">${escapeHtml(p.prescription)}</p>
        </div>
      </section>

      <section class="qt-fields">
        <div>
          <span class="qt-field-label">天选搭子</span>
          <p>${escapeHtml(p.partner)}</p>
        </div>
        <div>
          <span class="qt-field-label">职场天敌</span>
          <p>${escapeHtml(p.nemesis)}</p>
        </div>
      </section>

      <div class="qt-foot">
        <div class="qt-foot-left">
          <span class="barcode" aria-hidden="true"></span>
          <span>${serial}</span>
        </div>
        <div class="qt-foot-meta">签发 ${escapeHtml(dateDot)} · 契合 ${result.confidence}%</div>
      </div>
    </div>
    ${stampHtml(p.stampText, 'quote')}
  `;
}

export function renderBadgeMarkup(layout: BadgeLayout, data: BadgeData): BadgeRender {
  const html =
    layout === 'spec' ? renderSpec(data) : layout === 'quote' ? renderQuote(data) : renderEditorial(data);
  return { html };
}
