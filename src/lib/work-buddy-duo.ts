/**
 * 《天选职场搭子寻人启事》双人合拍 + 同类占比口径。
 * - 5 种搭子两两组合（含同款）= 15 组，全部手写「我们合不合」关系报告与合拍指数；
 * - 同类占比按 4⁵ = 1024 条寻搭路径穷举实测，不是人群抽样；
 * - 邀请链接兼容 BASE_PATH，带 ?from=<buddyId>，海报真 QR 与邀请按钮共用。
 */
import type { BuddyId } from './work-buddy-core';

export const BUDDY_DUO_ORDER: BuddyId[] = ['food', 'meeting', 'shield', 'exit', 'rant'];

export const BUDDY_DUO_PATH_TOTAL = 1024;
export const BUDDY_DUO_PAIR_COUNT = 15;

/** 4⁵ = 1024 条路径穷举实测（与 verify-work-buddy-duo 一致） */
export const BUDDY_DUO_RARITY_COUNTS: Record<BuddyId, number> = {
  food: 204,
  meeting: 205,
  shield: 205,
  exit: 204,
  rant: 206,
};

/** 与 work-buddy-core 的 RESULTS 保持一致（verify-work-buddy-duo 逐项比对） */
export const BUDDY_DUO_PROFILES: Record<BuddyId, { style: string; job: string; tagline: string }> = {
  food: { style: '嘴严饭香型', job: '饭搭子', tagline: '有 TA 在，午饭和秘密都有了着落。' },
  meeting: { style: '眼神开车型', job: '开会搭子', tagline: '有 TA 在，再长的会也能笑着熬到散场。' },
  shield: { style: '稳场护盾型', job: '扛锅搭子', tagline: '有 TA 在，上班像自带一层防弹护盾。' },
  exit: { style: '准点撤退型', job: '下班搭子', tagline: '有 TA 在，下班这件事永远不会被忘记。' },
  rant: { style: '秒懂接梗型', job: '吐槽搭子', tagline: '有 TA 在，班味再重也能笑出回声。' },
};

export const BUDDY_DUO_TITLES: Record<BuddyId, string> = Object.fromEntries(
  BUDDY_DUO_ORDER.map((id) => [id, `${BUDDY_DUO_PROFILES[id].style} · ${BUDDY_DUO_PROFILES[id].job}`]),
) as Record<BuddyId, string>;

export function buddyRarityPercent(id: BuddyId): number {
  return Math.round((BUDDY_DUO_RARITY_COUNTS[id] / BUDDY_DUO_PATH_TOTAL) * 1000) / 10;
}

/** 结果页展示口径：同类占比 + 路径来源，避免被误读成真实人群抽样 */
export function buddyRarityText(id: BuddyId): string {
  const pct = buddyRarityPercent(id).toFixed(1);
  return `同类占比 ${pct}% · 按 4⁵ = 1024 条寻搭路径实测（非人群抽样）`;
}

/** 海报页脚短口径（仅一行，随品牌行自适应字号） */
export function buddyRarityNote(id: BuddyId): string {
  return `同类占比 ${buddyRarityPercent(id).toFixed(1)}%`;
}

export function parseFromBuddy(raw: string | null | undefined): BuddyId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (BUDDY_DUO_ORDER as string[]).includes(value) ? (value as BuddyId) : null;
}

export function buildBuddyInviteUrl(origin: string, basePath: string, id: BuddyId): string {
  const cleanBase = `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const prefix = cleanBase === '/' ? '' : cleanBase;
  return `${origin.replace(/\/+$/, '')}${prefix}/work-buddy/?from=${id}`;
}

export type BuddyDuoLabel =
  | '干饭同盟'
  | '续命后勤组'
  | '投喂护盾组'
  | '到点冲食堂'
  | '边吃边骂解压局'
  | '眼神暗号特工队'
  | '会上放风会后兜底'
  | '散会冲刺组'
  | '黑话翻译+接梗王'
  | '双盾合璧'
  | '一个扛一个拉'
  | '情绪回收站'
  | '准点撤退双子星'
  | '下班路上嘴替组'
  | '梗不过夜双排';

interface BuddyDuoSeed {
  a: BuddyId;
  b: BuddyId;
  score: number;
  label: BuddyDuoLabel;
  report: string;
  best: string;
  risk: string;
  tip: string;
}

/** 15 组两两手写关系报告（a、b 按 BUDDY_ORDER 先后，读取时自动对称） */
export const BUDDY_DUO_SEEDS: BuddyDuoSeed[] = [
  {
    a: 'food',
    b: 'food',
    score: 96,
    label: '干饭同盟',
    report: '两个饭搭子凑一桌，午饭再也不用纠结，秘密还能互相托管。',
    best: '11:50 互相对个眼神，三秒定好今天吃哪家',
    risk: '最后一块肉上桌，友谊要接受一次考验',
    tip: '点菜前先约好：好吃对半分，难吃一起骂',
  },
  {
    a: 'food',
    b: 'meeting',
    score: 82,
    label: '续命后勤组',
    report: '开会搭子负责划重点，饭搭子负责把你从会议室续回人间。',
    best: '长会散场，一个报重点，一个报食堂还剩什么',
    risk: '会拖到 12 点半，饭搭子饿到开始瞪人',
    tip: '上午先定好午饭暗号，散会即冲，谁也别拖',
  },
  {
    a: 'food',
    b: 'shield',
    score: 80,
    label: '投喂护盾组',
    report: '一个在前头扛事，一个在工位留好热饭，安全感是双份的。',
    best: '扛完事回来，桌上那份还没凉的午饭',
    risk: '饭搭子替你出头时，容易把饭桌上的事说漏',
    tip: '秘密只进饭桌，锅只留在会议室',
  },
  {
    a: 'food',
    b: 'exit',
    score: 88,
    label: '到点冲食堂',
    report: '下班搭子负责看表，饭搭子负责看店，17:59 就能把人带出门。',
    best: '17:59 收包，18:01 已经坐在小馆子里',
    risk: '饭搭子一聊嗨，下班搭子错过最后一班电梯',
    tip: '先吃饭再吐槽，散场时间听下班搭子的',
  },
  {
    a: 'food',
    b: 'rant',
    score: 91,
    label: '边吃边骂解压局',
    report: '吐槽搭子负责出气，饭搭子负责投喂，一顿饭冲掉半身班味。',
    best: '午休躲进楼梯间，一个开骂一个递奶茶',
    risk: '骂得太投入，午休结束两人都不想回工位',
    tip: '定个 20 分钟闹钟：骂完这波、吃完这碗就回',
  },
  {
    a: 'meeting',
    b: 'meeting',
    score: 95,
    label: '眼神暗号特工队',
    report: '两个开会搭子坐一排，光靠眉毛就能开完一场会外小会。',
    best: '老板讲到烂梗的瞬间，两人同时低头憋笑',
    risk: '暗号太默契，被点名时两个人一起卡壳',
    tip: '散会互相看一眼：重点谁记、纪要谁写，当场分好',
  },
  {
    a: 'meeting',
    b: 'shield',
    score: 84,
    label: '会上放风会后兜底',
    report: '开会搭子负责听懂，扛锅搭子负责兜住，你说漏嘴也有人接。',
    best: '你话说岔了，TA 一句「我再补充一下」就圆回来',
    risk: '开会搭子话一多，扛锅搭子容易顺手把锅也接了',
    tip: '会前对一遍口径，会后道一声谢，下次还好使',
  },
  {
    a: 'meeting',
    b: 'exit',
    score: 86,
    label: '散会冲刺组',
    report: '一个想赶紧散会，一个想准点下班，凑一起能把会的长度砍一半。',
    best: '眼看要拖堂，两人轮流看表和看门口',
    risk: '会一多，下班搭子先走，开会搭子被留下记纪要',
    tip: '开会搭子负责提「这个会后同步」，下班搭子等你一起走',
  },
  {
    a: 'meeting',
    b: 'rant',
    score: 89,
    label: '黑话翻译+接梗王',
    report: '开会搭子把黑话翻成人话，吐槽搭子再把人话变成梗。',
    best: '从会议室出来那段走廊，三句话把一场会吐槽完',
    risk: '笑得太大声，被刚散会的领导撞个正着',
    tip: '吐槽留到电梯里，门一关再开麦',
  },
  {
    a: 'shield',
    b: 'shield',
    score: 93,
    label: '双盾合璧',
    report: '两个扛锅搭子碰头，事来了先对半分，谁也不让谁一个人扛。',
    best: '临时加活时，两人同时说「我来」，然后真的一人一半',
    risk: '两个人都硬扛，最后一起加班到末班车',
    tip: '先分工：谁对外扛、谁对内补，别两个人都冲上去',
  },
  {
    a: 'shield',
    b: 'exit',
    score: 76,
    label: '一个扛一个拉',
    report: '扛锅搭子总想再顶一下，下班搭子只想把你准时拎走，拉扯但互补。',
    best: '下班搭子一句「明天再弄」，把你从工位拽起来',
    risk: '扛锅搭子上头，下班搭子在楼下等到没脾气',
    tip: '约好硬截止：到点先撤，事情明天再扛',
  },
  {
    a: 'shield',
    b: 'rant',
    score: 87,
    label: '情绪回收站',
    report: '扛锅搭子把事扛下来，吐槽搭子把气骂出去，情绪有地方安放。',
    best: '扛完事回到工位，吐槽搭子已经替你开好骂',
    risk: '一个憋着不说累，一个急得直跺椅子',
    tip: '扛锅搭子先说一句「我有点累」，剩下交给吐槽搭子',
  },
  {
    a: 'exit',
    b: 'exit',
    score: 97,
    label: '准点撤退双子星',
    report: '两个下班搭子组队，17:59 的电梯永远有你俩的位置。',
    best: '17:59 同时合上电脑，一个按电梯一个望风',
    risk: '被临时叫住时两人都跑得飞快，留谁都不好',
    tip: '跑之前回头看一眼：有没有同事真的需要搭把手',
  },
  {
    a: 'exit',
    b: 'rant',
    score: 90,
    label: '下班路上嘴替组',
    report: '下班搭子负责准点开溜，吐槽搭子负责一路骂回家，班味清零。',
    best: '出了公司门左转，一人一句把这天的委屈骂完',
    risk: '吐槽搭子越骂越上头，下班搭子错过地铁口',
    tip: '在地铁闸机前收尾：今天到这，明天再骂',
  },
  {
    a: 'rant',
    b: 'rant',
    score: 94,
    label: '梗不过夜双排',
    report: '两个吐槽搭子对上频率，一个起头另一个就笑，班味根本沾不上身。',
    best: '你只发一个句号，TA 已经回了三条语音',
    risk: '两个人笑点都太低，午休笑到隔壁来敲门',
    tip: '吐槽归吐槽，真遇上事了也记得问一句「还好吗」',
  },
];

export interface BuddyDuoPerson {
  id: BuddyId;
  style: string;
  job: string;
  tagline: string;
}

export interface BuddyDuoMatch {
  a: BuddyDuoPerson;
  b: BuddyDuoPerson;
  same: boolean;
  score: number;
  label: BuddyDuoLabel;
  report: string;
  best: string;
  risk: string;
  tip: string;
}

function personOf(id: BuddyId): BuddyDuoPerson {
  const profile = BUDDY_DUO_PROFILES[id];
  if (!profile) throw new Error(`Unknown buddy duo id: ${id}`);
  return { id, ...profile };
}

function pairKey(x: BuddyId, y: BuddyId): string {
  const i = BUDDY_DUO_ORDER.indexOf(x);
  const j = BUDDY_DUO_ORDER.indexOf(y);
  return i <= j ? `${x}+${y}` : `${y}+${x}`;
}

const DUO_MAP: Map<string, BuddyDuoSeed> = new Map(
  BUDDY_DUO_SEEDS.map((seed) => [pairKey(seed.a, seed.b), seed]),
);

/** 读取双人合拍；mine 是「我」，other 是「邀请人」，文案与分数自动对称 */
export function getBuddyDuo(mine: BuddyId, other: BuddyId): BuddyDuoMatch {
  const seed = DUO_MAP.get(pairKey(mine, other));
  if (!seed) throw new Error(`Missing buddy duo: ${mine}+${other}`);
  return {
    a: personOf(mine),
    b: personOf(other),
    same: mine === other,
    score: seed.score,
    label: seed.label,
    report: seed.report,
    best: seed.best,
    risk: seed.risk,
    tip: seed.tip,
  };
}

/** 邀请人视角的一句话（封面 / 合拍区标题共用） */
export function buddyDuoHeadline(duo: BuddyDuoMatch): string {
  if (duo.same) return `你们都是「${BUDDY_DUO_TITLES[duo.a.id]}」，同款搭子双排`;
  return `你是「${BUDDY_DUO_TITLES[duo.a.id]}」，邀请你的是「${BUDDY_DUO_TITLES[duo.b.id]}」`;
}

/** 配文里的双人合拍一句（无可炫耀时不加） */
export function buildBuddyDuoCaptionLine(duo: BuddyDuoMatch): string {
  return `和${duo.b.style}·${duo.b.job}的双人搭子合拍：${duo.label} ${duo.score}% —— ${duo.report}`;
}