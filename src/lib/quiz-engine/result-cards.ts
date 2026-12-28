import { LEGAL_DISCLAIMER, type ResultCardStyle } from '../../data/catalog';
import type { ExportPayload } from './types';

export const CARD_STYLE_LABEL: Record<ResultCardStyle, string> = {
  editorial: '免疫证书',
};

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderResultCard(p: ExportPayload): string {
  const { meta, result, date } = p;
  const style = `--qz-accent:${meta.accent};--qz-accent-ink:${meta.accentInk};--qz-accent-soft:${meta.accentSoft}`;
  return `
    <article class="qz-card qz-card--editorial qz-cert" data-card-style="${meta.cardStyle}" style="${style}">
      <div class="qz-cert-frame">
        <header class="qz-cert-top">
          <div>
            <p class="qz-cert-org">${esc(meta.certificateOrg)}</p>
            <p class="qz-cert-en">${esc(meta.certificateEn)}</p>
          </div>
          <span class="qz-cert-code">NO. ${esc(result.code)}</span>
        </header>

        <h3 class="qz-cert-doc">${esc(meta.certificateTitle)}</h3>
        <p class="qz-cert-lead">${esc(meta.certificateLead)}</p>

        <div class="qz-cert-result">
          <div class="qz-cert-result-main">
            <p class="qz-cert-kicker">免疫等级 · ${esc(result.grade)}</p>
            <p class="qz-cert-title">${esc(result.title)}</p>
            <p class="qz-cert-sub">${esc(result.subtitle)}</p>
          </div>
          <div class="qz-cert-grade" aria-label="免疫等级 ${esc(result.grade)}">
            <span>${esc(result.grade.replace(/\s*级$/, ''))}</span>
            <small>免疫</small>
          </div>
        </div>

        <p class="qz-cert-desc">${esc(result.description)}</p>

        ${p.rarity
          ? `<div class="qz-cert-rarity" id="qz-rarity">
          <div class="qz-cert-rarity-head">
            <span class="qz-cert-rarity-tag">反画饼稀有度</span>
            <strong>${esc(p.rarity.tier)} · ${esc(p.rarity.percentText)}</strong>
          </div>
          <p class="qz-cert-rarity-line">${esc(p.rarity.label)}</p>
          <p class="qz-cert-rarity-note">${esc(p.rarity.note)}</p>
        </div>`
          : ''}

        <dl class="qz-cert-stats">
          ${result.stats
            .map(
              (stat) => `
            <div class="qz-cert-stat">
              <dt>
                <span>${esc(stat.label)}</span>
                ${stat.note ? `<small>${esc(stat.note)}</small>` : ''}
              </dt>
              <dd>${esc(stat.value)}</dd>
            </div>`,
            )
            .join('')}
        </dl>

        <section class="qz-cert-tip">
          <p class="qz-cert-tip-label">${esc(result.tipLabel)}</p>
          <blockquote class="qz-cert-quote">${esc(result.tipLines[0] ?? '')}</blockquote>
          <p class="qz-cert-tip-note">不卑不亢，不伤和气，可直接复制发送。</p>
        </section>

        <footer class="qz-cert-foot">
          <div class="qz-cert-foot-meta">
            <span>签发日期：${esc(date)}</span>
            <span>签发单位：工位研究所 · 仅供娱乐</span>
          </div>
          <span class="qz-cert-stamp">${esc(result.stamp)}</span>
        </footer>
        <p class="qz-cert-legal">${esc(LEGAL_DISCLAIMER)}</p>
      </div>
    </article>
  `;
}
