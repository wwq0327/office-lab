#!/usr/bin/env node
/**
 * Wave 3 专项验收脚本（8 个 A 级口碑留存款）：
 * work-buddy / salary-ratio / overthink-ct / comm-style /
 * boundary-shield / raise-battle / decision-lens / meeting-role
 *
 * 实测校验：
 * 1) 390×700 封面 CTA 首屏可见、320×700 封面零横向溢出；
 * 2) salary-ratio 选项彻底无明码分值（DOM & aria）且展示顺序打散非单调；
 * 3) 8 测全部支持 ?from=<id>：封面邀请提示、结果页双人合拍解锁、邀请按钮兼容 BASE_PATH；
 * 4) 8 测带 ?from= 完成后：390×844 首屏可见人设 + 三快捷动作（保存 / 复制 / 合拍）；
 * 5) 8 测带 ?from= 双平台海报（朋友圈带码 + 小红书纯净）：1080 宽、≤1600 高、≤350KB、不透明、真 QR 含 ?from=；
 * 6) 320px 宽结果页零横向溢出、页面运行期 0 报错。
 *
 * 运行：node scripts/verify-wave3-a-tier.mjs
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  BILL_DUO_ORDER,
  BILL_DUO_PAIR_COUNT,
  BILL_DUO_PATH_TOTAL,
  BILL_DUO_RARITY_COUNTS,
  BILL_DUO_SEEDS,
  OPTION_DISPLAY_ORDER,
  buildSalaryInviteUrl,
  getBillDuo,
  parseFromBill,
} from '../src/lib/salary-ratio-duo.ts';
import {
  OVERTHINK_DUO_ORDER,
  OVERTHINK_DUO_SEEDS,
  OVERTHINK_PAIR_COUNT,
  OVERTHINK_PATH_TOTAL,
  OVERTHINK_RARITY_COUNTS,
  buildOverthinkInviteUrl,
  getOverthinkDuo,
  parseFromOverthink,
} from '../src/lib/overthink-ct-duo.ts';
import {
  COMM_PATH_TOTAL,
  COMM_RARITY_COUNTS,
  STYLE_ORDER,
  commRarityText,
} from '../src/lib/comm-style-core.ts';
import {
  BOUNDARY_DUO_ORDER,
  BOUNDARY_DUO_SEEDS,
  BOUNDARY_PAIR_COUNT,
  BOUNDARY_PATH_TOTAL,
  BOUNDARY_RARITY_COUNTS,
  buildBoundaryInviteUrl,
  getBoundaryDuo,
  parseFromBoundary,
} from '../src/lib/boundary-shield-duo.ts';
import {
  RAISE_DUO_ORDER,
  RAISE_DUO_SEEDS,
  RAISE_PAIR_COUNT,
  RAISE_PATH_TOTAL,
  RAISE_RARITY_COUNTS,
  buildRaiseInviteUrl,
  getRaiseDuo,
  parseFromRaise,
} from '../src/lib/raise-battle-duo.ts';
import {
  checkPngOpaque,
  decodePngDataUrl,
  decodeQrFromPngBuffer,
  launchHarness,
} from './lib/cdp-harness.mjs';

/* ---------- 1. 纯逻辑单元测试（合拍矩阵 & 路径稀有度 & 选项打散） ---------- */
// salary-ratio
assert.equal(BILL_DUO_SEEDS.length, BILL_DUO_PAIR_COUNT);
assert.equal(Object.values(BILL_DUO_RARITY_COUNTS).reduce((a, b) => a + b, 0), BILL_DUO_PATH_TOTAL);
for (const a of BILL_DUO_ORDER) {
  for (const b of BILL_DUO_ORDER) {
    const duo = getBillDuo(a, b);
    assert.ok(duo.report.length >= 20 && duo.tip.length >= 12);
  }
}
for (const [key, order] of Object.entries(OPTION_DISPLAY_ORDER)) {
  assert.deepEqual([...order].sort(), [0, 1, 2, 3], `salary-ratio ${key} 展示顺序应覆盖 0–3`);
  assert.notDeepEqual(order, [0, 1, 2, 3], `salary-ratio ${key} 不应按 0→3 单调排列`);
  assert.notDeepEqual(order, [3, 2, 1, 0], `salary-ratio ${key} 不应按 3→0 单调排列`);
}
assert.equal(parseFromBill('dream-spot'), 'dream-spot');
assert.equal(parseFromBill('invalid'), null);
assert.equal(
  buildSalaryInviteUrl('https://wanqing.wang', '/office-lab/', 'charity-generator'),
  'https://wanqing.wang/office-lab/salary-ratio/?from=charity-generator',
);

// overthink-ct
assert.equal(OVERTHINK_DUO_SEEDS.length, OVERTHINK_PAIR_COUNT);
assert.equal(Object.values(OVERTHINK_RARITY_COUNTS).reduce((a, b) => a + b, 0), OVERTHINK_PATH_TOTAL);
for (const a of OVERTHINK_DUO_ORDER) {
  for (const b of OVERTHINK_DUO_ORDER) {
    const duo = getOverthinkDuo(a, b);
    assert.equal(duo.score, getOverthinkDuo(b, a).score);
    assert.ok(duo.mine.painBuddy.length >= 8 && duo.mine.reliefBuddy.length >= 8);
  }
}
assert.equal(parseFromOverthink('cloud'), 'cloud');
assert.equal(
  buildOverthinkInviteUrl('https://wanqing.wang', '/office-lab', 'decoder'),
  'https://wanqing.wang/office-lab/overthink-ct/?from=decoder',
);

// comm-style
assert.equal(Object.values(COMM_RARITY_COUNTS).reduce((a, b) => a + b, 0), COMM_PATH_TOTAL);
for (const id of STYLE_ORDER) {
  assert.ok(commRarityText(id).includes('1024'));
}

// boundary-shield
assert.equal(BOUNDARY_DUO_SEEDS.length, BOUNDARY_PAIR_COUNT);
assert.equal(Object.values(BOUNDARY_RARITY_COUNTS).reduce((a, b) => a + b, 0), BOUNDARY_PATH_TOTAL);
for (const a of BOUNDARY_DUO_ORDER) {
  for (const b of BOUNDARY_DUO_ORDER) {
    const duo = getBoundaryDuo(a, b);
    assert.equal(duo.score, getBoundaryDuo(b, a).score);
    assert.ok(duo.mine.buddy.length >= 8 && duo.mine.nemesis.length >= 8);
  }
}
assert.equal(parseFromBoundary('taichi'), 'taichi');
assert.equal(
  buildBoundaryInviteUrl('https://wanqing.wang', '/office-lab', 'gatekeeper'),
  'https://wanqing.wang/office-lab/boundary-shield/?from=gatekeeper',
);

// raise-battle
assert.equal(RAISE_DUO_SEEDS.length, RAISE_PAIR_COUNT);
assert.equal(Object.values(RAISE_RARITY_COUNTS).reduce((a, b) => a + b, 0), RAISE_PATH_TOTAL);
for (const a of RAISE_DUO_ORDER) {
  for (const b of RAISE_DUO_ORDER) {
    const duo = getRaiseDuo(a, b);
    assert.equal(duo.score, getRaiseDuo(b, a).score);
    assert.ok(duo.mine.buddy.length >= 8 && duo.mine.rival.length >= 8);
  }
}
assert.equal(parseFromRaise('anchor'), 'anchor');
assert.equal(
  buildRaiseInviteUrl('https://wanqing.wang', '/office-lab', 'data'),
  'https://wanqing.wang/office-lab/raise-battle/?from=data',
);

/* ---------- 2. 8 个 A 级浏览器端全链路验收 ---------- */
const CASES = [
  {
    slug: 'work-buddy',
    from: 'food',
    startSel: '#wb-start',
    inviteBannerSel: '#wb-cover-invite',
    personaSel: '#wb-job',
    duoSel: '#wb-duo',
    raritySel: '#wb-rarity',
    saveSel: '#wb-download',
    optSel: '.wb-option',
  },
  {
    slug: 'salary-ratio',
    from: 'dream-spot',
    startSel: '#sr-start',
    inviteBannerSel: '#sr-cover-invite',
    personaSel: '#sr-title',
    duoSel: '#sr-duo',
    raritySel: '#sr-rarity',
    saveSel: '#sr-download',
    optSel: '.sr-option',
  },
  {
    slug: 'overthink-ct',
    from: 'cloud',
    startSel: '#ct-start',
    inviteBannerSel: '#ct-cover-invite',
    personaSel: '#ct-type-name',
    duoSel: '#ct-duo',
    raritySel: '#ct-rarity',
    saveSel: '#ct-download',
    optSel: null,
  },
  {
    slug: 'comm-style',
    from: 'straight',
    startSel: '#cm-start',
    inviteBannerSel: '#cm-cover-invite',
    personaSel: '#cm-title',
    duoSel: '#cm-match',
    raritySel: '#cm-rarity',
    saveSel: '#cm-download',
    optSel: '.cm-option',
  },
  {
    slug: 'boundary-shield',
    from: 'gatekeeper',
    startSel: '#bs-start',
    inviteBannerSel: '#bs-cover-invite',
    personaSel: '#bs-title',
    duoSel: '#bs-duo',
    raritySel: '#bs-rarity',
    saveSel: '#bs-download',
    optSel: '.bs-option',
  },
  {
    slug: 'raise-battle',
    from: 'anchor',
    startSel: '#rb-start',
    inviteBannerSel: '#rb-cover-invite',
    personaSel: '#rb-title',
    duoSel: '#rb-duo',
    raritySel: '#rb-rarity',
    saveSel: '#rb-download',
    optSel: '.rb-option',
  },
  {
    slug: 'decision-lens',
    from: 'radar',
    startSel: '#dl-start',
    inviteBannerSel: '#dl-cover-invite',
    personaSel: '#dl-type-title',
    duoSel: '#dl-duo',
    raritySel: '#dl-rarity',
    saveSel: '#dl-download',
    optSel: '.dl-option',
  },
  {
    slug: 'meeting-role',
    from: 'nod',
    startSel: '#mr-start',
    inviteBannerSel: '#mr-cover-invite',
    personaSel: '#mr-role-title',
    duoSel: '#mr-duo',
    raritySel: '#mr-rarity',
    saveSel: '#mr-download',
    optSel: '.mr-option',
  },
];

const harness = await launchHarness({ width: 390, height: 700 });
const sleep = (ms) => harness.sleep(ms);
const summary = [];

try {
  for (const c of CASES) {
    // A. 390×700 封面 CTA & 邀请提示
    await harness.setViewport(390, 700);
    await harness.goto(`${c.slug}/?from=${c.from}`);
    await sleep(260);
    const cover700 = await harness.evaluate(`(()=>{
      const b=document.querySelector(${JSON.stringify(c.startSel)});
      const inv=document.querySelector(${JSON.stringify(c.inviteBannerSel)});
      const r=b?b.getBoundingClientRect():null;
      return {
        ctaTop: r?Math.round(r.top):null,
        ctaBottom: r?Math.round(r.bottom):null,
        invite: inv && !inv.hidden ? inv.innerText.trim() : '',
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      };
    })()`);
    assert.ok(
      cover700.ctaTop !== null && cover700.ctaBottom <= 700,
      `${c.slug}: 390×700 封面 CTA 未完整落在首屏内 (${cover700.ctaTop}–${cover700.ctaBottom})`,
    );
    assert.ok(cover700.invite.length >= 8, `${c.slug}: ?from=${c.from} 封面缺少邀请提示`);

    // B. 320×700 封面无溢出
    await harness.setViewport(320, 700);
    await sleep(160);
    const cover320 = await harness.evaluate(`({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    })`);
    assert.ok(
      cover320.scrollW <= cover320.clientW + 1,
      `${c.slug}: 320px 封面横向溢出 ${cover320.scrollW}/${cover320.clientW}`,
    );

    // C. 390×844 走完测试
    await harness.setViewport(390, 844);
    await sleep(140);
    await harness.evaluate(`document.querySelector(${JSON.stringify(c.startSel)}).click()`);
    await sleep(200);

    // salary-ratio 专项检查：选项不得显示任何明码分值
    let srNoPtsOk = null;
    if (c.slug === 'salary-ratio') {
      const srCheck = await harness.evaluate(`(()=>{
        const ptsNodes = document.querySelectorAll('.sr-opt-pts, [id^="sr-opt-pts"]');
        const opts = [...document.querySelectorAll('.sr-option')].map((b) => ({
          text: b.innerText.trim(),
          aria: b.getAttribute('aria-label') || '',
          level: Number(b.dataset.level),
        }));
        return { ptsCount: ptsNodes.length, opts };
      })()`);
      assert.equal(srCheck.ptsCount, 0, 'salary-ratio 选项 DOM 仍存在分值元素');
      for (const o of srCheck.opts) {
        assert.ok(!/[−+-]\d+/.test(o.text), `salary-ratio 选项文本含明码分值：${o.text}`);
        assert.ok(!/[−+-]\d+|\d+\s*分(?!钟)/.test(o.aria), `salary-ratio 选项 aria 含明码分值：${o.aria}`);
      }
      assert.notDeepEqual(
        srCheck.opts.map((o) => o.level),
        [0, 1, 2, 3],
        'salary-ratio 第 1 题选项未打散',
      );
      srNoPtsOk = true;
    }

    // 逐步答题直到结果页
    for (let step = 0; step < 30; step += 1) {
      const done = await harness.evaluate(`(()=>{
        const r = document.querySelector('#view-result');
        return r && !r.hidden;
      })()`);
      if (done) break;
      if (c.slug === 'overthink-ct') {
        await harness.evaluate(`(()=>{
          const isVis=(el)=>{if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.closest('[hidden]');};
          const chip=[...document.querySelectorAll('.ct-chip')].filter(isVis)[2];
          if(chip) chip.click();
          else {
            const b=[...document.querySelectorAll('.ct-barrage')].filter(isVis)[0];
            if(b) b.click();
          }
          const n=document.querySelector('#ct-next');
          if(n && !n.disabled) n.click();
        })()`);
        await sleep(320);
      } else {
        await harness.evaluate(`(()=>{
          const isVis=(el)=>{if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.closest('[hidden]');};
          const opt=[...document.querySelectorAll(${JSON.stringify(c.optSel + ':not([disabled])')})].filter(isVis)[0];
          if(opt) opt.click();
        })()`);
        await sleep(160);
        // 尽量点击跳过条加快流转
        await harness.evaluate(`(()=>{
          const skip=document.querySelector('#wb-note:not([hidden]), #sr-note:not([hidden]), #bs-note:not([hidden]), #cm-fb-note:not([hidden]), #rb-fb-note:not([hidden]), #dl-fb-note:not([hidden]), #mr-fb-note:not([hidden])');
          if(skip) skip.click();
        })()`);
        await sleep(220);
      }
    }
    await sleep(450);

    // D. 检查 390×844 结果首屏（人设 + 三快捷动作 + 稀有度 + 双人合拍）
    const res = await harness.evaluate(`(()=>{
      const isVis=(el)=>{if(!el)return false;const r=el.getBoundingClientRect();const s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!el.closest('[hidden]');};
      const rect=(el)=>{if(!el)return null;const r=el.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)};};
      const btns=[...document.querySelectorAll('button')].filter(isVis);
      const saveBtns=btns.filter(b=>/保存/.test(b.innerText)&&!/下载当前/.test(b.innerText)).map(rect);
      const copyBtns=btns.filter(b=>/复制配文/.test(b.innerText)).map(rect);
      const inviteBtns=btns.filter(b=>/邀请|合拍/.test(b.innerText)).map(rect);
      const persona=document.querySelector(${JSON.stringify(c.personaSel)});
      const duo=document.querySelector(${JSON.stringify(c.duoSel)});
      const rarity=document.querySelector(${JSON.stringify(c.raritySel)});
      return {
        resultVisible: !document.querySelector('#view-result').hidden,
        persona: rect(persona),
        personaText: persona ? persona.innerText.trim() : '',
        saveFirst: saveBtns.sort((a,b)=>a.bottom-b.bottom)[0] || null,
        copyFirst: copyBtns.sort((a,b)=>a.bottom-b.bottom)[0] || null,
        inviteFirst: inviteBtns.sort((a,b)=>a.bottom-b.bottom)[0] || null,
        duoVisible: Boolean(duo && !duo.hidden && duo.innerText.trim().length > 10),
        rarityText: rarity ? rarity.innerText.trim() : '',
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      };
    })()`);

    assert.equal(res.resultVisible, true, `${c.slug}: 未进入结果页`);
    assert.ok(res.persona && res.persona.bottom <= 844, `${c.slug}: 390×844 首屏看不到人设 (${JSON.stringify(res.persona)})`);
    assert.ok(res.saveFirst && res.saveFirst.bottom <= 844, `${c.slug}: 首屏看不到保存按钮 (${JSON.stringify(res.saveFirst)})`);
    assert.ok(res.copyFirst && res.copyFirst.bottom <= 844, `${c.slug}: 首屏看不到复制配文按钮 (${JSON.stringify(res.copyFirst)})`);
    assert.ok(res.inviteFirst && res.inviteFirst.bottom <= 844, `${c.slug}: 首屏看不到邀请/合拍按钮 (${JSON.stringify(res.inviteFirst)})`);
    assert.equal(res.duoVisible, true, `${c.slug}: ?from=${c.from} 未解锁双人合拍`);
    assert.ok(res.rarityText.length >= 4, `${c.slug}: 缺少稀有度/同类占比`);
    assert.ok(res.scrollW <= res.clientW + 1, `${c.slug}: 390 结果页横向溢出`);

    // E. 导出带 ?from= 的双平台海报并解码真 QR
    await harness.evaluate(`document.querySelector(${JSON.stringify(c.saveSel)}).click()`);
    const momentsUrl = await harness.evaluate(`(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      for(let i=0;i<160;i++){
        const m=[...document.querySelectorAll('.poster-modal, [id$="-poster-modal"]')].find(el=>!el.hidden&&getComputedStyle(el).display!=='none');
        const im=m?m.querySelector('img'):null;
        if(im&&im.src&&im.src.startsWith('data:image')) return im.src;
        await sleep(80);
      }
      return '';
    })()`);
    const moments = decodePngDataUrl(momentsUrl);
    assert.ok(moments, `${c.slug}: 带码海报未生成`);
    assert.equal(moments.width, 1080, `${c.slug}: 带码海报宽度应为 1080`);
    assert.ok(moments.height <= 1600, `${c.slug}: 带码海报高 ${moments.height} > 1600`);
    assert.ok(moments.bytes <= 350 * 1024, `${c.slug}: 带码海报 ${(moments.bytes / 1024).toFixed(1)}KB > 350KB`);
    assert.ok(checkPngOpaque(moments.buffer), `${c.slug}: 带码海报含透明像素`);
    const qr = decodeQrFromPngBuffer(moments.buffer);
    assert.ok(
      qr && qr.startsWith(`https://wanqing.wang/office-lab/${c.slug}/?from=`),
      `${c.slug}: 真 QR 目标异常：${qr}`,
    );

    await harness.evaluate(`(()=>{
      const tab=[...document.querySelectorAll('[data-poster-platform="xhs"], [data-platform="xhs"]')].find(el=>el.getBoundingClientRect().width>0);
      if(tab) tab.click();
    })()`);
    const xhsUrl = await harness.evaluate(`(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const before=${JSON.stringify(momentsUrl)};
      for(let i=0;i<160;i++){
        const m=[...document.querySelectorAll('.poster-modal, [id$="-poster-modal"]')].find(el=>!el.hidden&&getComputedStyle(el).display!=='none');
        const im=m?m.querySelector('img'):null;
        if(im&&im.src&&im.src.startsWith('data:image')&&im.src!==before) return im.src;
        await sleep(80);
      }
      return '';
    })()`);
    const xhs = decodePngDataUrl(xhsUrl);
    assert.ok(xhs, `${c.slug}: 小红书纯净版未生成`);
    assert.equal(xhs.width, 1080, `${c.slug}: 纯净版宽度应为 1080`);
    assert.ok(xhs.height <= 1600, `${c.slug}: 纯净版高 ${xhs.height} > 1600`);
    assert.ok(xhs.bytes <= 350 * 1024, `${c.slug}: 纯净版 ${(xhs.bytes / 1024).toFixed(1)}KB > 350KB`);
    assert.ok(checkPngOpaque(xhs.buffer), `${c.slug}: 纯净版含透明像素`);

    await harness.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
    await sleep(200);

    // F. 320px 宽结果页无溢出
    await harness.setViewport(320, 720);
    await sleep(200);
    const res320 = await harness.evaluate(`({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    })`);
    assert.ok(
      res320.scrollW <= res320.clientW + 1,
      `${c.slug}: 320px 结果页横向溢出 ${res320.scrollW}/${res320.clientW}`,
    );

    const row = {
      slug: c.slug,
      from: c.from,
      cta700: `${cover700.ctaTop}-${cover700.ctaBottom}`,
      persona: `${res.persona.top}-${res.persona.bottom} (${res.personaText})`,
      save: `${res.saveFirst.top}-${res.saveFirst.bottom}`,
      copy: `${res.copyFirst.top}-${res.copyFirst.bottom}`,
      invite: `${res.inviteFirst.top}-${res.inviteFirst.bottom}`,
      moments: `${moments.width}×${moments.height} ${(moments.bytes / 1024).toFixed(1)}KB`,
      xhs: `${xhs.width}×${xhs.height} ${(xhs.bytes / 1024).toFixed(1)}KB`,
      qr,
      overflow320: `cover+${Math.max(0, cover320.scrollW - cover320.clientW)}/res+${Math.max(0, res320.scrollW - res320.clientW)}`,
      srNoPtsOk,
    };
    summary.push(row);
    console.log(
      `✅ ${c.slug} | CTA(700) ${row.cta700} | 人设 ${row.persona} | 保存 ${row.save} 复制 ${row.copy} 合拍 ${row.invite} | 带码 ${row.moments} | 纯净 ${row.xhs} | QR=${row.qr}`,
    );
  }

  assert.equal(harness.pageErrors.length, 0, `页面运行期异常：${harness.pageErrors.join(' | ')}`);
  writeFileSync('/tmp/wave3-a-tier-metrics.json', JSON.stringify(summary, null, 2));
  console.log('\nWave 3 全部 8 个 A 级测试全链路验收通过！');
} finally {
  await harness.close();
}
