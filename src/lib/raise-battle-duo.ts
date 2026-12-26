/**
 * 《加薪与谈 Offer 气场战》双人「谈薪搭子 / 最怕遇上的谈判对手」合拍 + 路径稀有度口径。
 * - 5 种谈薪人设两两组合（含同型）= 15 组手写双人合拍；
 * - 同类占比按 3⁵ = 243 条谈薪路径穷举实测，明确标注非真实人群抽样；
 * - 邀请链接兼容 BASE_PATH，带 ?from=<persona>，海报真 QR 与邀请按钮共用。
 */
import type { PersonaKey } from './raise-battle-core';

export const RAISE_DUO_ORDER: PersonaKey[] = ['anchor', 'data', 'tai', 'soft', 'sign'];

export const RAISE_PATH_TOTAL = 243;
export const RAISE_PAIR_COUNT = 15;

/** 3⁵ = 243 条谈薪路径穷举实测 */
export const RAISE_RARITY_COUNTS: Record<PersonaKey, number> = {
  anchor: 49,
  data: 50,
  tai: 48,
  soft: 48,
  sign: 48,
};

export interface RaiseDuoProfile {
  key: PersonaKey;
  title: string;
  short: string;
  buddy: string;
  rival: string;
}

export const RAISE_PROFILES: Record<PersonaKey, RaiseDuoProfile> = {
  anchor: {
    key: 'anchor',
    title: '锚定稳场谈判官',
    short: '稳场谈判官',
    buddy: '用数据说话实力派（你负责立高锚，TA 负责摆业绩证据，双杀谈判桌）',
    rival: '笑眯眯说「我们看重长期成长」却死咬预算上限的资深 HR',
  },
  data: {
    key: 'data',
    title: '用数据说话实力派',
    short: '数据实力派',
    buddy: '锚定稳场谈判官（你把业绩表拉满，TA 帮你把开价气场再抬一格）',
    rival: '不看产出只谈「团队整体氛围和情怀」的画饼型面试官',
  },
  tai: {
    key: 'tai',
    title: '绵里藏针太极手',
    short: '太极谈判手',
    buddy: '用数据说话实力派（你负责绕开硬碰硬，TA 负责用硬数字一锤定音）',
    rival: '限时催签「今天不确认明天名额就给别人」的急单型 HR',
  },
  soft: {
    key: 'soft',
    title: '容易心软让步侠',
    short: '心软让步侠',
    buddy: '锚定稳场谈判官（谈薪前让 TA 陪你演练两遍，守住底线不松口）',
    rival: '一上来就叹气哭穷「今年大环境大家都难」的共情压价高手',
  },
  sign: {
    key: 'sign',
    title: '一被夸就签字星人',
    short: '秒签字星人',
    buddy: '绵里藏针太极手（提醒你被夸完先要 24 小时冷静期再落笔）',
    rival: '嘴甜夸你「全场最惊艳」然后顺手把月薪砍两千的笑面 HR',
  },
};

export function raiseRarityPercent(key: PersonaKey): number {
  return Math.round((RAISE_RARITY_COUNTS[key] / RAISE_PATH_TOTAL) * 1000) / 10;
}

export function raiseRarityText(key: PersonaKey): string {
  const pct = raiseRarityPercent(key).toFixed(1);
  return `同类占比 ${pct}% · 按 3⁵ = 243 条谈薪路径实测（非人群抽样）`;
}

export function raiseRarityNote(key: PersonaKey): string {
  return `同类占比 ${raiseRarityPercent(key).toFixed(1)}%`;
}

export function parseFromRaise(raw: string | null | undefined): PersonaKey | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (RAISE_DUO_ORDER as string[]).includes(value) ? (value as PersonaKey) : null;
}

export function buildRaiseInviteUrl(origin: string, basePath: string, key: PersonaKey): string {
  const cleanBase = `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const prefix = cleanBase === '/' ? '' : cleanBase;
  return `${origin.replace(/\/+$/, '')}${prefix}/raise-battle/?from=${key}`;
}

interface RaiseDuoSeed {
  a: PersonaKey;
  b: PersonaKey;
  score: number;
  kind: '王牌谈薪搭子' | '强强对垒' | '军师带飞' | '先别签字组';
  label: string;
  report: string;
  tip: string;
}

export const RAISE_DUO_SEEDS: RaiseDuoSeed[] = [
  {
    a: 'anchor',
    b: 'anchor',
    score: 91,
    kind: '强强对垒',
    label: '双高锚气场天花板',
    report: '你们俩坐上同一张谈判桌，谁也不肯先亮底牌，沉默三秒都能压出 20% 议价空间。',
    tip: '互当模拟面试官练一次压价回合，顺便互相核对同岗真实薪资区间。',
  },
  {
    a: 'anchor',
    b: 'data',
    score: 97,
    kind: '王牌谈薪搭子',
    label: '开价气场 × 业绩证据王炸',
    report: '一个敢先报高锚接住沉默，一个能掏出全年数据和行情对标，HR 看了都得认真重新算预算。',
    tip: '谈薪前花 10 分钟碰头：数据派列三条硬成绩，锚定派帮忙定开价区间。',
  },
  {
    a: 'anchor',
    b: 'tai',
    score: 93,
    kind: '王牌谈薪搭子',
    label: '定底线 × 换战场的神搭档',
    report: '锚定派守住月薪底线，太极手顺手把签字费、调薪节点和绩效口径全聊到位。',
    tip: '遇到月薪真卡死时，直接抄太极手的「换包不降总价」打法。',
  },
  {
    a: 'anchor',
    b: 'soft',
    score: 90,
    kind: '军师带飞',
    label: '最强底气充电宝已上线',
    report: '让步侠总怕报价太高吓跑对方，旁边有个稳场谈判官当军师，能帮你多守住至少一档涨幅。',
    tip: '发期望数字前先截图给锚定派把关，别自己提前把价格砍低 15%。',
  },
  {
    a: 'anchor',
    b: 'sign',
    score: 92,
    kind: '军师带飞',
    label: '冷静护法按住签字笔',
    report: '一被夸就想当场签字时，锚定派一句「先拿书面 Offer 看一晚」直接值回一年奶茶钱。',
    tip: '收到口头 Offer 先给锚定派打个 3 分钟电话，聊完再回 HR。',
  },
  {
    a: 'data',
    b: 'data',
    score: 94,
    kind: '王牌谈薪搭子',
    label: '硬核行情数据库双排',
    report: '两个靠业绩和市场价说话的人凑一起，能把行业薪资倒背如流，谁也别想给你们画空饼。',
    tip: '聊完数字记得多练一句停顿——别因为怕冷场自己先往下解释。',
  },
  {
    a: 'data',
    b: 'tai',
    score: 95,
    kind: '王牌谈薪搭子',
    label: '理性证据 × 丝滑话术局',
    report: '数据派的硬成绩配上太极手的体面转折，既让老板觉得舒服，又把加薪理由钉得死死的。',
    tip: '把成绩单写进邮件，再用太极手的口吻约 1 对 1，成功率最高。',
  },
  {
    a: 'data',
    b: 'soft',
    score: 88,
    kind: '军师带飞',
    label: '拿成绩单替你壮胆',
    report: '心软让步往往是因为心里没底，让数据派帮你把今年干成的事算成数字，底气立刻上来。',
    tip: '谈薪前写一张 3 条成果小抄放桌上，紧张时低头照念就不容易松口。',
  },
  {
    a: 'data',
    b: 'sign',
    score: 89,
    kind: '军师带飞',
    label: '把情怀翻译成真实年包',
    report: 'HR 刚夸完你潜力无限，数据派立刻帮你算出税后到手差了多少，瞬间从感动里清醒。',
    tip: '签字前让数据派帮你核对一遍：月薪、年终、绩效基数和调薪周期。',
  },
  {
    a: 'tai',
    b: 'tai',
    score: 87,
    kind: '强强对垒',
    label: '双太极体面拉锯局',
    report: '你们都极擅长笑着把主动权攥在手里，不拍桌子也能把条件一项项磨下来。',
    tip: '拉扯到最后一轮时，记得给出清晰底价和答复截止日，别拖丢节奏。',
  },
  {
    a: 'tai',
    b: 'soft',
    score: 86,
    kind: '军师带飞',
    label: '温柔但能守住钱袋子',
    report: '让步侠学不来硬刚没关系，太极手的「先认可再争取」最贴合你的性格，照念不尴尬。',
    tip: '把「都行」换成「这个数字离我预期还差一点，方便再帮我争取下吗」。',
  },
  {
    a: 'tai',
    b: 'sign',
    score: 90,
    kind: '军师带飞',
    label: '先缓三天再落笔同盟',
    report: '太极手最擅长制造体面的缓冲期，专治一被夸就热血上头当场答应的后遗症。',
    tip: '记住这句护身符：「非常感谢认可，我明天下班前把确认意见发您。」',
  },
  {
    a: 'soft',
    b: 'soft',
    score: 78,
    kind: '先别签字组',
    label: '两位太替公司省预算的难友',
    report: '你们都太会共情对方难处，谈着谈着反而替 HR 操心预算——难怪每次谈完晚上睡不着。',
    tip: '下次谈薪前互相定个最低线，没到这个数绝不替对方找台阶。',
  },
  {
    a: 'soft',
    b: 'sign',
    score: 74,
    kind: '先别签字组',
    label: 'HR 最爱的梦中情候选人',
    report: '一个怕尴尬容易让步，一个被夸两句就想落笔，你俩合体简直是招聘部的年度锦鲤。',
    tip: '约法三章：收到 Offer 必须先放 24 小时，期间互相念一遍结果页的 2 句模板。',
  },
  {
    a: 'sign',
    b: 'sign',
    score: 76,
    kind: '先别签字组',
    label: '秒签字双人警戒组',
    report: '俩人都是吃软不吃硬的体面打工人，别人夸一句「很看好你」，心里的底价立刻打八折。',
    tip: '把笔先锁抽屉里：凡是口头承诺的调薪和奖金，没写进邮件一律不算数。',
  },
];

export interface RaiseDuoMatch {
  mine: RaiseDuoProfile;
  other: RaiseDuoProfile;
  same: boolean;
  score: number;
  kind: RaiseDuoSeed['kind'];
  label: string;
  report: string;
  tip: string;
}

function pairKey(a: PersonaKey, b: PersonaKey): string {
  const ia = RAISE_DUO_ORDER.indexOf(a);
  const ib = RAISE_DUO_ORDER.indexOf(b);
  return ia <= ib ? `${a}+${b}` : `${b}+${a}`;
}

const DUO_MAP = new Map<string, RaiseDuoSeed>(
  RAISE_DUO_SEEDS.map((seed) => [pairKey(seed.a, seed.b), seed]),
);

export function getRaiseDuo(mineKey: PersonaKey, otherKey: PersonaKey): RaiseDuoMatch {
  const seed = DUO_MAP.get(pairKey(mineKey, otherKey));
  if (!seed) throw new Error(`Missing raise duo: ${mineKey}+${otherKey}`);
  return {
    mine: RAISE_PROFILES[mineKey],
    other: RAISE_PROFILES[otherKey],
    same: mineKey === otherKey,
    score: seed.score,
    kind: seed.kind,
    label: seed.label,
    report: seed.report,
    tip: seed.tip,
  };
}

export function raiseDuoHeadline(duo: RaiseDuoMatch): string {
  if (duo.same) return `你们都是「${duo.mine.title}」，谈薪路数如出一辙`;
  return `你是「${duo.mine.title}」，邀请你的是「${duo.other.title}」`;
}

export function buildRaiseDuoCaptionLine(duo: RaiseDuoMatch): string {
  return `和「${duo.other.title}」的谈薪合拍：${duo.label} ${duo.score}%（${duo.kind}）—— ${duo.report}`;
}
