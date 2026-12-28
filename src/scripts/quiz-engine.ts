import { getQuiz } from '../data/quizzes';
import { LEGAL_DISCLAIMER, getRecommendations, getSite } from '../data/catalog';
import { formatPlayCount } from '../lib/usage-stats';
import { withBase } from '../lib/url';
import { copyText } from '../lib/clipboard';
import { downloadAndOpenDualPoster, openPosterPreview, triggerDownload } from '../lib/poster-preview';
import { CARD_STYLE_LABEL, renderResultCard } from '../lib/quiz-engine/result-cards';
import { createQuizExport } from '../lib/quiz-engine/export-canvas';
import type { ExportPayload, ImQuiz, ResultProfile } from '../lib/quiz-engine/types';

const KEYS = ['A', 'B', 'C', 'D'];
const DECODE_MS = 720;
const app = document.getElementById('quiz-app');
const slug = app?.dataset.slug ?? '';
const quiz = getQuiz(slug);
const site = getSite(slug);

if (app && quiz && site) {
  initQuiz(app, quiz);
}

function todayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollTop(smooth = false): void {
  window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
}

function markHighlight(text: string, highlight: string): string {
  if (!highlight) return text;
  const index = text.indexOf(highlight);
  if (index < 0) return text;
  return `${text.slice(0, index)}<mark class="qz-im-mark">${highlight}</mark>${text.slice(index + highlight.length)}`;
}

function waveBars(count: number): string {
  const heights = [10, 22, 14, 28, 18, 34, 16, 26, 12, 30, 20, 14, 24, 10];
  return Array.from({ length: count }, (_, index) => `<i style="--h:${heights[index % heights.length]}px"></i>`).join('');
}

function initQuiz(root: HTMLElement, definition: ImQuiz): void {
  const { meta } = definition;
  root.style.setProperty('--qz-accent', meta.accent);
  root.style.setProperty('--qz-accent-ink', meta.accentInk);
  root.style.setProperty('--qz-accent-soft', meta.accentSoft);
  root.dataset.engine = definition.engine;
  root.dataset.cardStyle = meta.cardStyle;

  const duo = definition.duo;
  const inviterId = duo ? duo.parseFrom(new URLSearchParams(window.location.search).get('from')) : null;
  const inviterTitle = inviterId && duo ? duo.getTitle(inviterId) : '';

  let token = 0;

  function paint(html: string): void {
    root.innerHTML = html;
  }

  function quizHead(label: string, current: number, total: number): string {
    const pct = Math.round((current / total) * 100);
    return `
      <header class="qz-quiz-head">
        <span class="qz-progress-label">${label}</span>
        <button class="qz-text-btn" type="button" data-quit>返回封面</button>
      </header>
      <div class="qz-progress" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${current}"><i style="width:${pct}%"></i></div>
    `;
  }

  function bindQuit(): void {
    root.querySelectorAll<HTMLButtonElement>('[data-quit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        token += 1;
        renderCover();
        scrollTop();
      });
    });
  }

  /* ---------- Cover ---------- */
  function renderCover(): void {
    const total = definition.scenes.length;
    paint(`
      <section class="qz-view qz-cover">
        <div class="qz-cover-main">
          <p class="qz-cover-meta">${meta.category} · ${meta.mechanicLabel} · ${meta.duration}</p>
          <h1 class="qz-cover-title">${meta.title}</h1>
          <p class="qz-cover-hook">${meta.hook}</p>
          <p class="qz-cover-intro">${meta.intro}</p>
          ${inviterId && duo ? `<p class="qz-cover-invite" id="qz-cover-invite">${duo.bannerText(inviterTitle)}</p>` : ''}
          <button class="qz-btn qz-btn--primary qz-cover-start" id="qz-start" type="button">
            <span>开始听译</span>
            <span class="qz-btn-arrow" aria-hidden="true">→</span>
          </button>
          <p class="qz-cover-note">${meta.coverNote}</p>
          <ul class="qz-cover-how">
            ${meta.howTo.map((item) => `<li>${item}</li>`).join('')}
          </ul>
          <p class="qz-cover-science">${meta.scienceNote}</p>
        </div>
        <aside class="qz-cover-sheet" aria-hidden="true">
          <div class="qz-sheet-top">
            <span>工位研究所 · 听译任务单</span>
            <span>${meta.mechanicLabel}</span>
          </div>
          <div class="qz-sheet-count">
            <strong>${total}</strong>
            <span>幕</span>
          </div>
          <dl class="qz-sheet-rows">
            <div><dt>分类</dt><dd>${meta.category}</dd></div>
            <div><dt>玩法</dt><dd>${meta.mechanicLabel}</dd></div>
            <div><dt>耗时</dt><dd>${meta.duration}</dd></div>
            <div><dt>结果卡</dt><dd>${CARD_STYLE_LABEL[meta.cardStyle]}</dd></div>
          </dl>
          <p class="qz-sheet-note">纯本地运行 · 不上传答案</p>
        </aside>
      </section>
    `);
    document.getElementById('qz-start')?.addEventListener('click', () => {
      token += 1;
      startIm(definition);
      scrollTop();
    });
  }

  /* ---------- IM + 听译机 engine ---------- */
  function startIm(q: ImQuiz): void {
    const answers: number[] = [];
    let sceneIndex = 0;
    let decoded = false;
    let decoding = false;
    let locked = false;
    let decodeTimer: number | null = null;

    const render = (): void => {
      const scene = q.scenes[sceneIndex];
      if (!scene) return;
      const total = q.scenes.length;
      const isLast = sceneIndex === total - 1;
      decoded = false;
      decoding = false;
      locked = false;

      paint(`
        <section class="qz-view qz-quiz qz-im">
          ${quizHead(`第 <b>${sceneIndex + 1}</b> / ${total} 幕`, sceneIndex, total)}
          <div class="qz-im-window">
            <div class="qz-im-bar">
              <span class="qz-im-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="qz-im-app">${scene.kind === 'group' ? '工作大群' : '私聊窗口'}</span>
              <span class="qz-im-time">${scene.time}</span>
            </div>
            <div class="qz-im-contact">
              <span class="qz-im-avatar" aria-hidden="true">${scene.avatar}</span>
              <div class="qz-im-contact-info">
                <strong>${scene.sender}</strong>
                <span>${scene.senderMeta}</span>
              </div>
            </div>
            <div class="qz-im-thread" id="qz-im-thread" aria-live="polite">
              ${scene.messages
                .map((msg) =>
                  msg.from === 'system'
                    ? `<p class="qz-im-system">${msg.text}</p>`
                    : `<div class="qz-im-row qz-im-row--boss">
                         <span class="qz-im-bubble">${markHighlight(msg.text, scene.highlight)}</span>
                       </div>`,
                )
                .join('')}
            </div>

            <div class="qz-decoder" id="qz-decoder" data-state="idle">
              <div class="qz-decoder-head">
                <span class="qz-decoder-name"><i class="qz-decoder-led" aria-hidden="true"></i>老板话术听译机</span>
                <span class="qz-decoder-status" id="qz-decoder-status">待听译</span>
              </div>
              <div class="qz-decoder-screen" id="qz-decoder-screen" aria-live="polite">
                <p class="qz-decoder-idle">这条消息听着不太对劲。点一下听译，看看人话是什么。</p>
              </div>
              <button class="qz-btn qz-btn--primary qz-decode-btn" id="qz-decode" type="button">
                <span id="qz-decode-label">听译这条消息</span>
                <span class="qz-btn-arrow" aria-hidden="true">→</span>
              </button>
            </div>

            <div class="qz-im-dock" id="qz-im-dock" hidden>
              <p class="qz-im-dock-label">潜台词听懂了，现在怎么回？</p>
              <div class="qz-im-options" id="qz-im-options">
                ${scene.choices
                  .map(
                    (choice, index) => `
                  <button class="qz-im-option" type="button" data-choice="${index}">
                    <span class="qz-opt-key" aria-hidden="true">${KEYS[index]}</span>
                    <span>${choice.text}</span>
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>
          </div>
          <div class="qz-quiz-foot">
            <button class="qz-text-btn" id="qz-im-back" type="button" ${sceneIndex === 0 ? 'disabled' : ''}>← 返回上一题</button>
            <span class="qz-quiz-hint" id="qz-im-hint">先点上方「听译这条消息」，破译老板的潜台词</span>
            <button class="qz-btn qz-btn--primary" id="qz-im-next" type="button" hidden>
              ${isLast ? '生成免疫证书 →' : '下一幕 →'}
            </button>
          </div>
        </section>
      `);
      bindQuit();

      const decoder = root.querySelector<HTMLElement>('#qz-decoder');
      const decoderScreen = root.querySelector<HTMLElement>('#qz-decoder-screen');
      const decoderStatus = root.querySelector<HTMLElement>('#qz-decoder-status');
      const decodeBtn = root.querySelector<HTMLButtonElement>('#qz-decode');
      const decodeLabel = root.querySelector<HTMLElement>('#qz-decode-label');
      const dock = root.querySelector<HTMLElement>('#qz-im-dock');
      const threadEl = root.querySelector<HTMLElement>('#qz-im-thread');
      const hintEl = root.querySelector<HTMLElement>('#qz-im-hint');
      const backBtn = root.querySelector<HTMLButtonElement>('#qz-im-back');
      const nextBtn = root.querySelector<HTMLButtonElement>('#qz-im-next');
      const myToken = token;

      const finishDecode = (): void => {
        if (myToken !== token || decoded) return;
        if (decodeTimer !== null) {
          window.clearTimeout(decodeTimer);
          decodeTimer = null;
        }
        decoding = false;
        decoded = true;
        decoder?.setAttribute('data-state', 'done');
        if (decoderStatus) decoderStatus.textContent = '已破译';
        if (decoderScreen) {
          decoderScreen.innerHTML = `
            <div class="qz-decoder-reveal">
              <p class="qz-decoder-result-label">人话翻译</p>
              <p class="qz-decoder-sub">${scene.subtext}</p>
              <div class="qz-decoder-meter">
                <div class="qz-decoder-meter-top">
                  <span>画饼指数</span>
                  <strong>${scene.pieLevel}<small>/100</small></strong>
                </div>
                <div class="qz-decoder-bar" aria-hidden="true"><i style="width:${scene.pieLevel}%"></i></div>
              </div>
              <p class="qz-decoder-note">${scene.decodeNote}</p>
            </div>
          `;
        }
        if (decodeBtn) decodeBtn.hidden = true;
        if (dock) dock.hidden = false;
        if (hintEl) hintEl.textContent = '选一句最像你的回复';
        root.querySelector<HTMLButtonElement>('.qz-im-option')?.focus({ preventScroll: true });
      };

      decodeBtn?.addEventListener('click', () => {
        if (decoded || decoding) return;
        decoding = true;
        decoder?.setAttribute('data-state', 'decoding');
        if (decoderStatus) decoderStatus.textContent = '听译中（点此跳过）';
        if (decoderScreen) {
          decoderScreen.innerHTML = `
            <div class="qz-decoder-loading">
              <p>正在听译老板潜台词…（轻点跳过）</p>
              <div class="qz-wave" aria-hidden="true">${waveBars(12)}</div>
            </div>
          `;
        }
        if (decodeBtn) decodeBtn.disabled = true;
        if (decodeLabel) decodeLabel.textContent = '正在听译…';

        decodeTimer = window.setTimeout(finishDecode, prefersReducedMotion() ? 60 : DECODE_MS);
      });

      decoder?.addEventListener('click', () => {
        if (decoding && !decoded) finishDecode();
      });

      backBtn?.addEventListener('click', () => {
        if (sceneIndex === 0) return;
        if (decodeTimer !== null) {
          window.clearTimeout(decodeTimer);
          decodeTimer = null;
        }
        if (locked) answers.pop();
        answers.pop();
        sceneIndex -= 1;
        render();
        scrollTop();
      });

      const optionsEl = root.querySelector<HTMLElement>('#qz-im-options');
      optionsEl?.addEventListener('click', (event) => {
        const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.qz-im-option');
        if (!btn || locked || !decoded) return;
        const index = Number(btn.dataset.choice);
        const choice = scene.choices[index];
        if (!choice) return;
        locked = true;
        answers.push(index);

        optionsEl.querySelectorAll<HTMLButtonElement>('.qz-im-option').forEach((option) => {
          option.disabled = true;
          option.classList.toggle('is-picked', option === btn);
        });

        if (threadEl) {
          const selfRow = document.createElement('div');
          selfRow.className = 'qz-im-row qz-im-row--self qz-im-row--enter';
          selfRow.innerHTML = `<span class="qz-im-bubble">${choice.text}</span>`;
          threadEl.appendChild(selfRow);

          const reactionRow = document.createElement('div');
          reactionRow.className = 'qz-im-row qz-im-row--reaction qz-im-row--enter';
          reactionRow.style.cursor = 'pointer';
          reactionRow.innerHTML = `
            <span class="qz-im-reaction-tag">即时反应 · 点此跳过 →</span>
            <span class="qz-im-bubble">${choice.reaction}</span>
          `;
          reactionRow.addEventListener('click', () => nextBtn?.click());
          threadEl.appendChild(reactionRow);
          threadEl.scrollTop = threadEl.scrollHeight;
        }
        if (hintEl) hintEl.textContent = '反应收到，继续下一幕';
        if (nextBtn) {
          nextBtn.hidden = false;
          nextBtn.focus({ preventScroll: true });
        }
      });

      nextBtn?.addEventListener('click', () => {
        if (!locked || !decoded) return;
        if (sceneIndex === q.scenes.length - 1) {
          showResult(q.resolve(answers), answers);
          return;
        }
        if (decodeTimer !== null) {
          window.clearTimeout(decodeTimer);
          decodeTimer = null;
        }
        sceneIndex += 1;
        render();
        scrollTop();
      });
    };

    render();
  }

  /* ---------- Result view ---------- */
  function showResult(resultId: string, answers: number[]): void {
    const base = definition.results.find((item) => item.id === resultId) ?? definition.results[0];
    const result: ResultProfile = definition.decorate ? definition.decorate(answers, base) : base;
    const date = todayString();
    const rarity = definition.rarity ? definition.rarity(base.id) : null;
    const duoReport = duo && inviterId ? duo.getReport(base.id, inviterId) : null;
    const payload: ExportPayload = { meta, result, date, rarity, from: result.id };
    const cardHtml = renderResultCard(payload);
    const recs = getRecommendations(meta.slug, 3);

    const captionExtras: string[] = [];
    if (duoReport && duo) {
      captionExtras.push(
        `${duo.captionPrefix}：我和「${duoReport.otherTitle}」是「${duoReport.label}」${duoReport.score}%——${duoReport.comment}`,
      );
    }
    if (rarity) {
      captionExtras.push(`反画饼稀有度：${rarity.tier} ${rarity.percentText}（${rarity.label}）`);
    }
    let captionText = result.caption;
    if (captionExtras.length) {
      const tagIndex = captionText.indexOf('#');
      captionText =
        tagIndex < 0
          ? [captionText, ...captionExtras].join('\n')
          : [captionText.slice(0, tagIndex).trimEnd(), ...captionExtras, captionText.slice(tagIndex)].join(
              '\n',
            );
    }

    const duoHtml =
      duo && duoReport
        ? `
        <section class="qz-duo" id="qz-duo" aria-labelledby="qz-duo-title">
          <header class="qz-duo-head">
            <p class="qz-duo-kicker">${duo.kicker}</p>
            <h3 class="qz-duo-title" id="qz-duo-title">${duoReport.headline}</h3>
          </header>
          <div class="qz-duo-compare">
            <div class="qz-duo-side qz-duo-side--me">
              <span class="qz-duo-role">${duo.myRoleLabel}</span>
              <strong>${duoReport.myTitle}</strong>
              <em>${duoReport.myGrade}</em>
            </div>
            <span class="qz-duo-vs" aria-hidden="true">×</span>
            <div class="qz-duo-side qz-duo-side--other">
              <span class="qz-duo-role">${duo.otherRoleLabel}</span>
              <strong>${duoReport.otherTitle}</strong>
              <em>${duoReport.otherGrade}</em>
            </div>
          </div>
          <div class="qz-duo-score-row">
            <span class="qz-duo-label">${duoReport.label} · ${duo.scoreSuffix}</span>
            <p class="qz-duo-score"><b>${duoReport.score}</b><span>%</span></p>
          </div>
          <p class="qz-duo-comment">${duoReport.comment}</p>
          <p class="qz-duo-tip"><b>${duo.tipLabel}</b><span>${duoReport.tip}</span></p>
          <p class="qz-duo-note">${duo.privacyNote}</p>
        </section>`
        : '';

    paint(`
      <section class="qz-view qz-result">
        <header class="qz-result-head">
          <p class="qz-result-kicker">${meta.title} · 证书已签发</p>
          <h2 class="qz-result-title">${meta.resultHeading}</h2>
        </header>
        <div class="qz-result-grid">
          <div class="qz-card-stage" id="qz-card-stage">${cardHtml}</div>
          <aside class="qz-result-aside">
            <div class="qz-action-stack">
              <button id="qz-save" class="qz-btn qz-btn--primary" type="button">
                <span id="qz-save-label">${meta.saveLabel}</span>
                <span class="qz-btn-sub">高清</span>
              </button>
              <button id="qz-copy" class="qz-btn qz-btn--outline" type="button">
                <span id="qz-copy-label">复制配文</span>
                <span class="qz-btn-sub">朋友圈 / 小红书</span>
              </button>
              ${
                duo
                  ? `<button id="qz-invite" class="qz-btn qz-btn--outline" type="button" data-quick-invite data-quick-label="${duo.quickInviteLabel}">
                <span id="qz-invite-label">${duo.inviteLabel}</span>
                <span class="qz-btn-sub">${duo.inviteSubLabel}</span>
              </button>`
                  : ''
              }
              <button id="qz-restart" class="qz-btn qz-btn--ghost" type="button">再测一次</button>
            </div>
            <div class="qz-toast" id="qz-toast" role="status" aria-live="polite" hidden></div>
            ${duo ? `<p class="qz-invite-note">${duo.inviteNote}</p>` : ''}
            <p class="qz-caption-label">配文预览</p>
            <p class="qz-caption" id="qz-caption">${captionText}</p>
            <p class="qz-result-note">${meta.scienceNote}</p>
            <p class="qz-result-note">结果与图片均在本地生成，不上传任何数据。</p>
          </aside>
        </div>
        ${duoHtml}
        <section class="qz-cross" aria-labelledby="qz-cross-title">
          <h3 class="qz-cross-title" id="qz-cross-title">测完顺手再测一个</h3>
          <div class="qz-cross-grid">
            ${recs
              .map(
                (rec) => `
              <a class="qz-cross-card" data-cross-slug="${rec.slug}" href="${withBase(`/${rec.slug}/`)}" style="--zone:${rec.accent};--zone-ink:${rec.accentInk};--zone-soft:${rec.accentSoft}">
                <span class="qz-cross-zone">${rec.zoneLabel}</span>
                <strong class="qz-cross-name">${rec.title}</strong>
                <span class="qz-cross-hook">${rec.hook}。</span>
                <span class="qz-cross-meta">
                  <span class="qz-cross-info">
                    <span class="qz-cross-plays" data-plays-for="${rec.slug}">${formatPlayCount(rec.basePlays)}</span>
                    <span class="qz-cross-dot" aria-hidden="true">·</span>
                    <span class="qz-cross-duration">${rec.duration}</span>
                  </span>
                  <span class="qz-cross-cta">${rec.cta} <span aria-hidden="true">→</span></span>
                </span>
              </a>`,
              )
              .join('')}
          </div>
        </section>
        <p class="qz-disclaimer">${LEGAL_DISCLAIMER}</p>
      </section>
    `);
    scrollTop(true);

    const toast = root.querySelector<HTMLElement>('#qz-toast');
    let toastTimer: number | null = null;
    const showToast = (text: string): void => {
      if (!toast) return;
      toast.textContent = text;
      toast.hidden = false;
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, 2200);
    };

    const saveBtn = root.querySelector<HTMLButtonElement>('#qz-save');
    const saveLabel = root.querySelector<HTMLElement>('#qz-save-label');
    saveBtn?.addEventListener('click', async () => {
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      if (saveLabel) saveLabel.textContent = '正在生成高清证书…';
      try {
        await downloadAndOpenDualPoster({
          title: `${result.title} · 免疫证书`,
          hint: '已自动下载朋友圈带码版 · 可切换小红书纯净版 · 手机长按图片直接存',
          build: (platform) => createQuizExport(payload, platform),
        });
      } catch {
        showToast('生成失败，请再试一次');
      } finally {
        saveBtn.disabled = false;
        if (saveLabel) saveLabel.textContent = meta.saveLabel;
      }
    });

    const copyBtn = root.querySelector<HTMLButtonElement>('#qz-copy');
    const copyLabel = root.querySelector<HTMLElement>('#qz-copy-label');
    copyBtn?.addEventListener('click', async () => {
      const ok = await copyText(captionText);
      if (ok) {
        if (copyLabel) copyLabel.textContent = '已复制配文';
        showToast('配文已复制，去发朋友圈吧');
      } else {
        showToast('复制失败，请长按下方配文手动复制');
      }
      window.setTimeout(() => {
        if (copyLabel) copyLabel.textContent = '复制配文';
      }, 2000);
    });

    const inviteBtn = root.querySelector<HTMLButtonElement>('#qz-invite');
    const inviteLabel = root.querySelector<HTMLElement>('#qz-invite-label');
    inviteBtn?.addEventListener('click', async () => {
      if (!duo) return;
      const basePath = import.meta.env.BASE_URL ?? '/';
      const url = duo.buildInviteUrl(window.location.origin, basePath, result.id);
      const ok = await copyText(url);
      if (ok) {
        if (inviteLabel) inviteLabel.textContent = duo.inviteDoneLabel;
        showToast(duo.inviteToast);
      } else {
        showToast(`${duo.inviteFailToast}：${url}`);
      }
      window.setTimeout(() => {
        if (inviteLabel) inviteLabel.textContent = duo.inviteLabel;
      }, 2200);
    });

    root.querySelector<HTMLButtonElement>('#qz-restart')?.addEventListener('click', () => {
      token += 1;
      startIm(definition);
      scrollTop();
    });
  }

  renderCover();
}
