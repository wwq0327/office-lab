/**
 * 《你的工位赚钱性价比小票》双人「工位性价比对比」+ 同类占比口径。
 * - 5 种账单结论两两组合（含同款）= 15 组手写「谁更回本 / 谁在贴钱做慈善」双人对比；
 * - 同类占比按 4⁵ = 1024 条账单路径穷举实测，明确标注非真实人群抽样；
 * - 邀请链接兼容 BASE_PATH，带 ?from=<resultId>，海报真 QR 与邀请按钮共用。
 */
import type { BillId, Level, MetricKey } from './salary-ratio-core';

export const BILL_DUO_ORDER: BillId[] = [
  'dream-spot',
  'steady-earner',
  'delicate-balance',
  'emotional-subsidy',
  'charity-generator',
];

export const BILL_DUO_PATH_TOTAL = 1024;
export const BILL_DUO_PAIR_COUNT = 15;

/** 4⁵ = 1024 条路径穷举实测 */
export const BILL_DUO_RARITY_COUNTS: Record<BillId, number> = {
  'dream-spot': 215,
  'steady-earner': 221,
  'delicate-balance': 229,
  'emotional-subsidy': 189,
  'charity-generator': 170,
};

/**
 * 选项展示顺序（自然打散，打破「差→好」固定排序，避免用户按位置刷分；
 * 点击槽位时仍映射回真实 level 计分）。
 */
export const OPTION_DISPLAY_ORDER: Record<MetricKey, [Level, Level, Level, Level]> = {
  commute: [2, 0, 3, 1],
  overtime: [1, 3, 0, 2],
  wear: [3, 1, 2, 0],
  salary: [2, 0, 3, 1],
  growth: [1, 3, 0, 2],
};

export const BILL_DUO_PROFILES: Record<BillId, { title: string; short: string; stamp: string; tier: number }> = {
  'dream-spot': { title: '神仙工位 · 建议焊死', short: '神仙工位', stamp: '建议焊死', tier: 5 },
  'steady-earner': { title: '稳健回本打工人', short: '稳健回本', stamp: '回本达标', tier: 4 },
  'delicate-balance': { title: '微妙平衡待观望', short: '微妙平衡', stamp: '待观望', tier: 3 },
  'emotional-subsidy': { title: '情绪补贴急缺户', short: '急缺情绪补贴', stamp: '急需补贴', tier: 2 },
  'charity-generator': { title: '用爱发电慈善家', short: '用爱发电', stamp: '用爱发电', tier: 1 },
};

export function billRarityPercent(id: BillId): number {
  return Math.round((BILL_DUO_RARITY_COUNTS[id] / BILL_DUO_PATH_TOTAL) * 1000) / 10;
}

export function billRarityText(id: BillId): string {
  const pct = billRarityPercent(id).toFixed(1);
  return `同类占比 ${pct}% · 按 4⁵ = 1024 条账单路径实测（非人群抽样）`;
}

export function billRarityNote(id: BillId): string {
  return `同类占比 ${billRarityPercent(id).toFixed(1)}%`;
}

export function parseFromBill(raw: string | null | undefined): BillId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (BILL_DUO_ORDER as string[]).includes(value) ? (value as BillId) : null;
}

export function buildSalaryInviteUrl(origin: string, basePath: string, id: BillId): string {
  const cleanBase = `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const prefix = cleanBase === '/' ? '' : cleanBase;
  return `${origin.replace(/\/+$/, '')}${prefix}/salary-ratio/?from=${id}`;
}

interface BillDuoSeed {
  /** 靠前（回本更高或同档）的一方 */
  high: BillId;
  /** 靠后（更偏贴钱/同档）的一方 */
  low: BillId;
  gapLabel: string;
  title: string;
  /** 当我是 high 方时的评语 */
  reportHigh: string;
  /** 当我是 low 方时的评语 */
  reportLow: string;
  /** 两人同档时的评语 */
  reportSame?: string;
  /** 互助/饭桌建议 */
  tip: string;
}

/** 15 组两两手写「谁更回本 / 谁在贴钱做慈善」双人对账 */
export const BILL_DUO_SEEDS: BillDuoSeed[] = [
  {
    high: 'dream-spot',
    low: 'dream-spot',
    gapLabel: '双神仙焊死',
    title: '两张让人眼红的满血小票',
    reportHigh: '你们俩的工位账面都漂亮得像假单，建议约饭低调庆祝，别在茶水间大声晒。',
    reportLow: '你们俩的工位账面都漂亮得像假单，建议约饭低调庆祝，别在茶水间大声晒。',
    reportSame: '你们俩的工位账面都漂亮得像假单，建议约饭低调庆祝，别在茶水间大声晒。',
    tip: '互相打听下各自团队还缺不缺人，好坑位要内部流通。',
  },
  {
    high: 'dream-spot',
    low: 'steady-earner',
    gapLabel: '稳赢半个身位',
    title: '一个焊死工位，一个稳稳回本',
    reportHigh: '你比 TA 多赚出一截爽感，这顿午饭你来挑馆子，顺手把避坑经验分 TA 一点。',
    reportLow: 'TA 已经进了神仙工位区，你也稳在回本线之上，离焊死只差一次调薪或减负。',
    tip: '对账重点：问问 TA 是怎么把隐性加班压下去的。',
  },
  {
    high: 'dream-spot',
    low: 'delicate-balance',
    gapLabel: '回本领先一档',
    title: '你在数回报，TA 在算要不要忍',
    reportHigh: '你把工位跑成了高回报模型，TA 还在及格线左右摇摆，别光晒图，请 TA 喝杯热的。',
    reportLow: 'TA 已经在神仙工位躺稳，你还在微妙平衡里拉扯：先盯住你小票里最大的扣分项。',
    tip: '喝杯奶茶复盘一次：到底是通勤吃掉利润，还是薪资没跟上。',
  },
  {
    high: 'dream-spot',
    low: 'emotional-subsidy',
    gapLabel: '温差有点大',
    title: '神仙工位遇上情绪透支户',
    reportHigh: '你这边账面盈余，TA 那边情绪正在冒烟——这顿你请客，算给老友发精神补贴。',
    reportLow: 'TA 在神仙工位吃香喝辣，你在用情绪给公司贴钱，今晚让 TA 负责听你吐槽一小时。',
    tip: '别拿高分刺激对方，把「下班免打扰」的实操方法借给 TA。',
  },
  {
    high: 'dream-spot',
    low: 'charity-generator',
    gapLabel: '贫富差距拉满',
    title: '焊死赢家 vs 贴钱慈善家',
    reportHigh: '你已经回本到想焊死工位，TA 却在给老板做慈善——快把你的内推码和薪资谈法发 TA。',
    reportLow: 'TA 的工位像印钞机，你的工位像公益捐款箱：别光羡慕，先借 TA 的简历和思路抄作业。',
    tip: '慈善家立刻停损一件事：今晚准点关电脑，剩下的明天再说。',
  },
  {
    high: 'steady-earner',
    low: 'steady-earner',
    gapLabel: '回本同盟',
    title: '两张都不算亏的体面账单',
    reportHigh: '你们都在稳健回本区：钱和成长至少占一样，累是有点累，但月底看账面还不至于拍桌。',
    reportLow: '你们都在稳健回本区：钱和成长至少占一样，累是有点累，但月底看账面还不至于拍桌。',
    reportSame: '你们都在稳健回本区：钱和成长至少占一样，累是有点累，但月底看账面还不至于拍桌。',
    tip: '各自挑出最大扣分项，下个月比比谁先把那栏压低一档。',
  },
  {
    high: 'steady-earner',
    low: 'delicate-balance',
    gapLabel: '略胜一筹',
    title: '一个稳稳回本，一个卡线观望',
    reportHigh: '你的账面比 TA 多一层安全垫，TA 现在正处在「干着别扭、走又可惜」的十字路口。',
    reportLow: 'TA 比你更早站稳回本线，你还在收支打平区徘徊：看看你们哪一项分差最大。',
    tip: '把两张小票并排一对照，最值钱的改动往往就藏在分差最大的那行。',
  },
  {
    high: 'steady-earner',
    low: 'emotional-subsidy',
    gapLabel: '你稳 TA 累',
    title: '稳健回本遇上急缺情绪补贴',
    reportHigh: '你这边收支还能打正，TA 已经被日常情绪磨得见底，下班拉 TA 吃顿好的回回血。',
    reportLow: 'TA 还能稳健回本，你的利润全被情绪磨损吞了——该给自己的心情设一道止损线。',
    tip: '约个周五下班局，只聊美食和八卦，谁提工作谁买单。',
  },
  {
    high: 'steady-earner',
    low: 'charity-generator',
    gapLabel: '回本 vs 做慈善',
    title: '一个正常赚钱，一个贴钱干活',
    reportHigh: '你拿的是合理报酬，TA 快干成免费义工了——帮 TA 算算真实时薪，劝 TA 别再硬扛。',
    reportLow: '对比 TA 的稳健账单，你确实在替公司省太多预算了：先停掉最没回报的隐性加班。',
    tip: '帮慈善家做一次 15 分钟简历体检，看看市场价到底是多少。',
  },
  {
    high: 'delicate-balance',
    low: 'delicate-balance',
    gapLabel: '难兄难弟',
    title: '两位卡在及格线上的观望选手',
    reportHigh: '你们都在「走不舍得、留又不爽」的微妙区打转，彼此是全公司最懂对方纠结的人。',
    reportLow: '你们都在「走不舍得、留又不爽」的微妙区打转，彼此是全公司最懂对方纠结的人。',
    reportSame: '你们都在「走不舍得、留又不爽」的微妙区打转，彼此是全公司最懂对方纠结的人。',
    tip: '定个 90 天观察期：要么把回报往上拉一档，要么把付出往下砍一档。',
  },
  {
    high: 'delicate-balance',
    low: 'emotional-subsidy',
    gapLabel: '半斤对八两',
    title: '一个还在观望，一个快要冒烟',
    reportHigh: '你勉强维持收支平衡，TA 已经在情绪亏空边缘试探——记得在群里替 TA 挡挡火。',
    reportLow: 'TA 至少还能卡住及格线，你的情绪账本已经亮红灯了，今晚先给自己批一小时放空假。',
    tip: '互相分享一句最管用的「礼貌推活」话术，立刻省下 2 小时电量。',
  },
  {
    high: 'delicate-balance',
    low: 'charity-generator',
    gapLabel: '一个打平一个亏',
    title: '观望选手拉住用爱发电队友',
    reportHigh: '你这边好歹收支接近打平，TA 已经贴钱干成慈善家了：赶紧把 TA 从周末加班里拽出来。',
    reportLow: 'TA 还在观望区喘口气，你已经快把电全免费送出去了——别再把「不好意思」折现给老板。',
    tip: '本周立个小目标：至少准点走三天，把时薪先拉回及格线。',
  },
  {
    high: 'emotional-subsidy',
    low: 'emotional-subsidy',
    gapLabel: '同款缺补贴',
    title: '两位急需精神补贴的难友',
    reportHigh: '两张小票都在喊「钱没多给，气没少受」，恭喜找到全网最懂你班味的互相投喂搭子。',
    reportLow: '两张小票都在喊「钱没多给，气没少受」，恭喜找到全网最懂你班味的互相投喂搭子。',
    reportSame: '两张小票都在喊「钱没多给，气没少受」，恭喜找到全网最懂你班味的互相投喂搭子。',
    tip: '建个两人小群专门吐槽，情绪倒出去，工资袋才显得没那么薄。',
  },
  {
    high: 'emotional-subsidy',
    low: 'charity-generator',
    gapLabel: '慈善互助组',
    title: '情绪亏空遇上纯爱发电',
    reportHigh: '你也缺情绪补贴，但 TA 已经连本带利在贴钱做慈善——你俩抱团先去吃顿碳水压压惊。',
    reportLow: 'TA 只是情绪有点亏，你是付出和回报双头承压：先把「免费加的班」砍掉一半再说。',
    tip: '两张小票叠在一起看：你们最该立刻谈的不是理想，是休假和边界。',
  },
  {
    high: 'charity-generator',
    low: 'charity-generator',
    gapLabel: '双人公益站',
    title: '两位给公司省预算的慈善搭子',
    reportHigh: '两张用爱发电小票凑一桌，老板看了都要感动落泪——今天谁也别加班，先去吃顿好的回血。',
    reportLow: '两张用爱发电小票凑一桌，老板看了都要感动落泪——今天谁也别加班，先去吃顿好的回血。',
    reportSame: '两张用爱发电小票凑一桌，老板看了都要感动落泪——今天谁也别加班，先去吃顿好的回血。',
    tip: '互相监督两件事：到点关消息、把今年成果写成简历硬货。',
  },
];

export interface BillDuoMatch {
  mine: { id: BillId; title: string; short: string; stamp: string; tier: number };
  other: { id: BillId; title: string; short: string; stamp: string; tier: number };
  same: boolean;
  /** 'mine' = 我更回本, 'other' = 对方更回本, 'tie' = 同档打平 */
  winner: 'mine' | 'other' | 'tie';
  winnerBadge: string;
  gapLabel: string;
  title: string;
  report: string;
  tip: string;
}

function pairKey(a: BillId, b: BillId): string {
  const ia = BILL_DUO_ORDER.indexOf(a);
  const ib = BILL_DUO_ORDER.indexOf(b);
  return ia <= ib ? `${a}+${b}` : `${b}+${a}`;
}

const DUO_MAP = new Map<string, BillDuoSeed>(
  BILL_DUO_SEEDS.map((seed) => [pairKey(seed.high, seed.low), seed]),
);

export function getBillDuo(mineId: BillId, otherId: BillId): BillDuoMatch {
  const seed = DUO_MAP.get(pairKey(mineId, otherId));
  if (!seed) throw new Error(`Missing salary duo: ${mineId}+${otherId}`);
  const mine = { id: mineId, ...BILL_DUO_PROFILES[mineId] };
  const other = { id: otherId, ...BILL_DUO_PROFILES[otherId] };
  const same = mineId === otherId;
  const winner: 'mine' | 'other' | 'tie' = same
    ? 'tie'
    : mine.tier > other.tier
      ? 'mine'
      : 'other';
  const winnerBadge =
    winner === 'mine'
      ? '你更回本'
      : winner === 'other'
        ? 'TA 更回本 · 你在贴钱'
        : '同档工位账单';
  const report = same
    ? (seed.reportSame ?? seed.reportHigh)
    : winner === 'mine'
      ? seed.reportHigh
      : seed.reportLow;
  return {
    mine,
    other,
    same,
    winner,
    winnerBadge,
    gapLabel: seed.gapLabel,
    title: seed.title,
    report,
    tip: seed.tip,
  };
}

export function billDuoHeadline(duo: BillDuoMatch): string {
  if (duo.same) return `你和 TA 都是「${duo.mine.title}」`;
  return `你是「${duo.mine.short}」，邀请你的是「${duo.other.short}」`;
}

export function buildBillDuoCaptionLine(duo: BillDuoMatch): string {
  return `和「${duo.other.title}」对账结果：${duo.winnerBadge}（${duo.gapLabel}）—— ${duo.report}`;
}
