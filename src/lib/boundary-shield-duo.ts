/**
 * 《职场边界感防御测试》双人「边界搭子 / 越界天敌」合拍 + 路径稀有度口径。
 * - 5 种边界人设两两组合（含同型）= 15 组手写双人合拍；
 * - 同类占比按 3⁶ = 729 条防御路径穷举实测，明确标注非真实人群抽样；
 * - 邀请链接兼容 BASE_PATH，带 ?from=<typeId>，海报真 QR 与邀请按钮共用。
 */
import type { BoundaryId } from './boundary-shield-core';

export const BOUNDARY_DUO_ORDER: BoundaryId[] = [
  'gatekeeper',
  'taichi',
  'situational',
  'softheart',
  'sponge',
];

export const BOUNDARY_PATH_TOTAL = 729;
export const BOUNDARY_PAIR_COUNT = 15;

/** 3⁶ = 729 条防御路径穷举实测 */
export const BOUNDARY_RARITY_COUNTS: Record<BoundaryId, number> = {
  gatekeeper: 153,
  taichi: 154,
  situational: 138,
  softheart: 116,
  sponge: 168,
};

export interface BoundaryDuoProfile {
  id: BoundaryId;
  title: string;
  short: string;
  buddy: string;
  nemesis: string;
}

export const BOUNDARY_PROFILES: Record<BoundaryId, BoundaryDuoProfile> = {
  gatekeeper: {
    id: 'gatekeeper',
    title: '礼貌铁壁守门员',
    short: '铁壁守门员',
    buddy: '柔韧太极大师（你负责定规矩，TA 负责把气氛聊暖）',
    nemesis: '习惯顺手甩活又不写需求的「口头派单王」',
  },
  taichi: {
    id: 'taichi',
    title: '柔韧太极大师',
    short: '太极大师',
    buddy: '礼貌铁壁守门员（一柔一刚，工位方圆三米零越界）',
    nemesis: '假装听不懂委婉拒绝、非要逼你正面摊牌的人',
  },
  situational: {
    id: 'situational',
    title: '看人下菜边界侠',
    short: '边界侠',
    buddy: '柔韧太极大师（帮你把熟人局里的那点心软稳稳接住）',
    nemesis: '总拿「咱俩这么熟」来打折你下班时间的老熟人',
  },
  softheart: {
    id: 'softheart',
    title: '间歇性心软星人',
    short: '心软星人',
    buddy: '礼貌铁壁守门员（你刚要答应，TA 在桌下踩你一脚替你说不）',
    nemesis: '一句「只有你能帮我了」就能让你把周末交出去的人',
  },
  sponge: {
    id: 'sponge',
    title: '无痛背锅海绵体',
    short: '背锅海绵体',
    buddy: '礼貌铁壁守门员（手把手教你把别人的锅原路退回）',
    nemesis: '最爱在群里随口说「你顺手弄一下」的甩锅选手',
  },
};

export function boundaryRarityPercent(id: BoundaryId): number {
  return Math.round((BOUNDARY_RARITY_COUNTS[id] / BOUNDARY_PATH_TOTAL) * 1000) / 10;
}

export function boundaryRarityText(id: BoundaryId): string {
  const pct = boundaryRarityPercent(id).toFixed(1);
  return `同类占比 ${pct}% · 按 3⁶ = 729 条防御路径实测（非人群抽样）`;
}

export function boundaryRarityNote(id: BoundaryId): string {
  return `同类占比 ${boundaryRarityPercent(id).toFixed(1)}%`;
}

export function parseFromBoundary(raw: string | null | undefined): BoundaryId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (BOUNDARY_DUO_ORDER as string[]).includes(value) ? (value as BoundaryId) : null;
}

export function buildBoundaryInviteUrl(origin: string, basePath: string, id: BoundaryId): string {
  const cleanBase = `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const prefix = cleanBase === '/' ? '' : cleanBase;
  return `${origin.replace(/\/+$/, '')}${prefix}/boundary-shield/?from=${id}`;
}

interface BoundaryDuoSeed {
  a: BoundaryId;
  b: BoundaryId;
  score: number;
  kind: '边界搭子' | '护盾师徒' | '防线共振' | '需要磨合';
  label: string;
  report: string;
  tip: string;
}

export const BOUNDARY_DUO_SEEDS: BoundaryDuoSeed[] = [
  {
    a: 'gatekeeper',
    b: 'gatekeeper',
    score: 92,
    kind: '防线共振',
    label: '双铁壁零废话同盟',
    report: '你们俩合作极爽：权责一开始就写明白，下班互不打扰，谁也不占谁一分钟便宜。',
    tip: '偶尔加一句「今天辛苦了」，效率高之余也更有并肩作战的温度。',
  },
  {
    a: 'gatekeeper',
    b: 'taichi',
    score: 96,
    kind: '边界搭子',
    label: '一刚一柔防线天花板',
    report: '一个负责把底线钉在墙上，一个负责笑着把球递回去，外人根本找不到缝隙钻。',
    tip: '跨部门拉扯时派太极先上，实在推不掉再由铁壁出面收尾。',
  },
  {
    a: 'gatekeeper',
    b: 'situational',
    score: 85,
    kind: '边界搭子',
    label: '定规矩的 × 看场合的',
    report: '铁壁帮你把原则立住，边界侠帮你读懂会议室风向，搭配干活几乎不吃暗亏。',
    tip: '熟人找上门时，让铁壁替你做一次客观排期把关。',
  },
  {
    a: 'gatekeeper',
    b: 'softheart',
    score: 90,
    kind: '护盾师徒',
    label: '铁壁护法 × 心软队友',
    report: '心软星人一到嘴边就变成「好吧」，旁边坐个铁壁同事简直自带一键拒绝外挂。',
    tip: '下次被临时塞活，先发消息给铁壁帮你想一句拒绝模板再回复。',
  },
  {
    a: 'gatekeeper',
    b: 'sponge',
    score: 93,
    kind: '护盾师徒',
    label: '最缺的保镖已经就位',
    report: '海绵体总习惯把委屈自己咽，铁壁一眼就能看出哪口锅根本不该你背，直接替你拦下。',
    tip: '跟铁壁借一句口头禅「我先看排期再回复」，今晚就能少接一件杂活。',
  },
  {
    a: 'taichi',
    b: 'taichi',
    score: 94,
    kind: '边界搭子',
    label: '双太极体面推手局',
    report: '俩人都能笑着把不合理需求化于无形，一起开会像看高手过招，气氛舒服又不吃亏。',
    tip: '太委婉遇上装傻的人时，记得把截止时间和分工落在文字里。',
  },
  {
    a: 'taichi',
    b: 'situational',
    score: 89,
    kind: '边界搭子',
    label: '高情商审时度势二人组',
    report: '你们都懂什么局该给面子、什么局该守底线，互相当参谋能避开九成职场暗坑。',
    tip: '给彼此定一条「不打折底线」：哪怕再熟，周末和健康也别拿来换人情。',
  },
  {
    a: 'taichi',
    b: 'softheart',
    score: 88,
    kind: '护盾师徒',
    label: '温柔拒绝教学现场',
    report: '心软星人最怕把话说硬伤和气，太极大师刚好擅长既不撕破脸也不委屈自己。',
    tip: '把太极常用的「我可以帮前半段，收尾交给你」抄进收藏夹。',
  },
  {
    a: 'taichi',
    b: 'sponge',
    score: 91,
    kind: '护盾师徒',
    label: '四两拨千斤反甩锅队',
    report: '海绵体不用一上来就硬刚，跟着太极学「先把球温和抛回去」，阻力最小见效最快。',
    tip: '每周一起复盘一次「这周成功推掉的小事」，防线越练越顺手。',
  },
  {
    a: 'situational',
    b: 'situational',
    score: 84,
    kind: '防线共振',
    label: '双名单默契观察员',
    report: '你们心里各自有一张「谁值得帮、谁该划清」的账本，眼神一对就知道这活接不接。',
    tip: '小心对领导或熟人过度透支，账本记得定期更新。',
  },
  {
    a: 'situational',
    b: 'softheart',
    score: 80,
    kind: '边界搭子',
    label: '半硬半软互助组',
    report: '一个看人下菜、一个容易心软，碰到同一位难缠同事时，正好互相壮胆立规矩。',
    tip: '回复前先默念三秒「我现在答应，下班会不会后悔」。',
  },
  {
    a: 'situational',
    b: 'sponge',
    score: 82,
    kind: '护盾师徒',
    label: '先分清对象再说好',
    report: '边界侠最擅长教海绵体把「值得帮的同事」和「纯甩锅的人」一眼分开。',
    tip: '把你的好脾气只留给会双向奔赴的人，其余一律按流程走。',
  },
  {
    a: 'softheart',
    b: 'softheart',
    score: 79,
    kind: '防线共振',
    label: '两位嘴硬心软好同事',
    report: '你们都嘴上说着「下次一定拒绝」，真到现场又怕对方难堪——彼此是最懂的难友。',
    tip: '互相给对方当「挡箭牌」：不好意思推时就说「我正和搭子赶紧急排期」。',
  },
  {
    a: 'softheart',
    b: 'sponge',
    score: 74,
    kind: '需要磨合',
    label: '小心双双变成背锅侠',
    report: '俩人凑一块最善良也最容易被顺手派活，一不小心就一起加班把别人的表做完了。',
    tip: '立个死规矩：每天下班前互查一次，今天有没有多接不属于自己的活。',
  },
  {
    a: 'sponge',
    b: 'sponge',
    score: 72,
    kind: '需要磨合',
    label: '双海绵抱团进化局',
    report: '两个太好说话的人坐一起，谁也不忍心麻烦对方，却都容易被外人顺手拿捏。',
    tip: '今天开始互相练习：先用结果页那 3 句模板，一人发出去一句就算通关。',
  },
];

export interface BoundaryDuoMatch {
  mine: BoundaryDuoProfile;
  other: BoundaryDuoProfile;
  same: boolean;
  score: number;
  kind: BoundaryDuoSeed['kind'];
  label: string;
  report: string;
  tip: string;
}

function pairKey(a: BoundaryId, b: BoundaryId): string {
  const ia = BOUNDARY_DUO_ORDER.indexOf(a);
  const ib = BOUNDARY_DUO_ORDER.indexOf(b);
  return ia <= ib ? `${a}+${b}` : `${b}+${a}`;
}

const DUO_MAP = new Map<string, BoundaryDuoSeed>(
  BOUNDARY_DUO_SEEDS.map((seed) => [pairKey(seed.a, seed.b), seed]),
);

export function getBoundaryDuo(mineId: BoundaryId, otherId: BoundaryId): BoundaryDuoMatch {
  const seed = DUO_MAP.get(pairKey(mineId, otherId));
  if (!seed) throw new Error(`Missing boundary duo: ${mineId}+${otherId}`);
  return {
    mine: BOUNDARY_PROFILES[mineId],
    other: BOUNDARY_PROFILES[otherId],
    same: mineId === otherId,
    score: seed.score,
    kind: seed.kind,
    label: seed.label,
    report: seed.report,
    tip: seed.tip,
  };
}

export function boundaryDuoHeadline(duo: BoundaryDuoMatch): string {
  if (duo.same) return `你们都是「${duo.mine.title}」，防线硬度直接同频`;
  return `你是「${duo.mine.title}」，邀请你的是「${duo.other.title}」`;
}

export function buildBoundaryDuoCaptionLine(duo: BoundaryDuoMatch): string {
  return `和「${duo.other.title}」的边界合拍：${duo.label} ${duo.score}%（${duo.kind}）—— ${duo.report}`;
}
