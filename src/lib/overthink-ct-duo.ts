/**
 * 《精神内耗 CT 报告》双人内耗合拍 + 内耗搭子/止痛搭子 + 路径稀有度口径。
 * - 5 种内耗分型两两组合（含同型）= 15 组全部手写双人合拍；
 * - 每型配套「内耗搭子（容易一起熬夜加戏）」与「止痛搭子（能把你拉回现实）」；
 * - 同类占比按 4³ × 41² = 107,584 条脑内路径穷举实测，明确标注非真实人群抽样。
 */
import type { OverthinkTypeId } from './overthink-ct-core';

export const OVERTHINK_DUO_ORDER: OverthinkTypeId[] = [
  'archaeologist',
  'decoder',
  'director',
  'catcher',
  'cloud',
];

export const OVERTHINK_PATH_TOTAL = 107584;
export const OVERTHINK_PAIR_COUNT = 15;

/** 4³ × 41² = 107,584 条路径穷举实测 */
export const OVERTHINK_RARITY_COUNTS: Record<OverthinkTypeId, number> = {
  archaeologist: 21458,
  decoder: 25553,
  director: 20982,
  catcher: 22070,
  cloud: 17521,
};

export interface OverthinkDuoProfile {
  id: OverthinkTypeId;
  name: string;
  short: string;
  /** 内耗搭子（最容易一起把小事聊到凌晨两点） */
  painBuddy: string;
  /** 止痛搭子（一句大实话帮你给大脑拔电源） */
  reliefBuddy: string;
}

export const OVERTHINK_PROFILES: Record<OverthinkTypeId, OverthinkDuoProfile> = {
  archaeologist: {
    id: 'archaeologist',
    name: '深夜考古学家',
    short: '考古学家',
    painBuddy: '高敏细节捕手（两人合体能把一句废话复盘到天亮）',
    reliefBuddy: '温柔防弹云朵（一句「早翻篇了」直接合上你的历史记录）',
  },
  decoder: {
    id: 'decoder',
    name: '标点符号破译员',
    short: '标点破译员',
    painBuddy: '预演灾难总导演（你刚解读完一个「嗯」，TA 已经拍完三季续集）',
    reliefBuddy: '温柔防弹云朵（提醒你：对方可能只是单手打字没来得及加表情）',
  },
  director: {
    id: 'director',
    name: '预演灾难总导演',
    short: '灾难总导演',
    painBuddy: '标点符号破译员（一个递线索一个写剧本，半小时拍出年度悬疑片）',
    reliefBuddy: '温柔防弹云朵（递一杯热茶：先睡，明天真塌了咱俩再一起扛）',
  },
  catcher: {
    id: 'catcher',
    name: '高敏细节捕手',
    short: '细节捕手',
    painBuddy: '深夜考古学家（一个找细节一个挖旧账，内存双双干到 99%）',
    reliefBuddy: '温柔防弹云朵（把你从逐帧拉片里拽出来：大家其实都在看自己手机）',
  },
  cloud: {
    id: 'cloud',
    name: '温柔防弹云朵',
    short: '防弹云朵',
    painBuddy: '预演灾难总导演（偶尔被 TA 拉进剧场，但你看完三分钟就能关电视）',
    reliefBuddy: '同款温柔防弹云朵（两朵云互相确认：准点下班天塌不下来）',
  },
};

export function overthinkRarityPercent(id: OverthinkTypeId): number {
  return Math.round((OVERTHINK_RARITY_COUNTS[id] / OVERTHINK_PATH_TOTAL) * 1000) / 10;
}

export function overthinkRarityText(id: OverthinkTypeId): string {
  const pct = overthinkRarityPercent(id).toFixed(1);
  return `同类占比 ${pct}% · 按 107,584 条脑内路径实测（非人群抽样）`;
}

export function overthinkRarityNote(id: OverthinkTypeId): string {
  return `同类占比 ${overthinkRarityPercent(id).toFixed(1)}%`;
}

export function parseFromOverthink(raw: string | null | undefined): OverthinkTypeId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (OVERTHINK_DUO_ORDER as string[]).includes(value) ? (value as OverthinkTypeId) : null;
}

export function buildOverthinkInviteUrl(origin: string, basePath: string, id: OverthinkTypeId): string {
  const cleanBase = `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  const prefix = cleanBase === '/' ? '' : cleanBase;
  return `${origin.replace(/\/+$/, '')}${prefix}/overthink-ct/?from=${id}`;
}

interface OverthinkDuoSeed {
  a: OverthinkTypeId;
  b: OverthinkTypeId;
  score: number;
  kind: '内耗同频' | '止痛绝配' | '加戏双排' | '互补降噪';
  label: string;
  report: string;
  tip: string;
}

/** 15 组两两手写双人内耗合拍 */
export const OVERTHINK_DUO_SEEDS: OverthinkDuoSeed[] = [
  {
    a: 'archaeologist',
    b: 'archaeologist',
    score: 88,
    kind: '内耗同频',
    label: '凌晨两点联合考古队',
    report: '你们俩一聊天就容易互相翻旧账，把上周的尴尬事挖出来重新擦亮，痛并好笑。',
    tip: '睡前互发一条「今日已结案」，谁再往上翻聊天记录谁请明早咖啡。',
  },
  {
    a: 'archaeologist',
    b: 'decoder',
    score: 84,
    kind: '加戏双排',
    label: '旧账翻新 + 语气翻译机',
    report: '你负责把三天前的截图找出来，TA 负责逐个标点做语气鉴定，效率堪比刑侦剧。',
    tip: '限定讨论 5 分钟，倒计时一响立刻切回美食和周末话题。',
  },
  {
    a: 'archaeologist',
    b: 'director',
    score: 81,
    kind: '加戏双排',
    label: '回忆杀对接末日片',
    report: '你刚复盘完今天的口误，TA 已经顺着推演出下季度的离职剧情，脑内片单极度丰富。',
    tip: '把担心写成一句「最坏也不过如此」，一起笑出声就能消掉一半内存。',
  },
  {
    a: 'archaeologist',
    b: 'catcher',
    score: 86,
    kind: '内耗同频',
    label: '逐帧拉片深度病友',
    report: '一个爱翻过去，一个紧盯细节，凑一起能把五秒钟的会议冷场拆成八百字影评。',
    tip: '互相提醒一句：别人此刻也在纠结自己，真没空盯着你那两秒。',
  },
  {
    a: 'archaeologist',
    b: 'cloud',
    score: 96,
    kind: '止痛绝配',
    label: '考古学家遇上人形止痛片',
    report: '你刚准备把旧聊天记录滑到半年前，TA 一句「翻篇了，先喝口水」就能帮你按停回放键。',
    tip: '内耗上头时直接找 TA 报备三句话，听完 TA 的大实话就去睡觉。',
  },
  {
    a: 'decoder',
    b: 'decoder',
    score: 87,
    kind: '内耗同频',
    label: '标点符号互译研究院',
    report: '你们俩互相发消息都习惯多打两个波浪号和表情包，生怕一个句号让对方失眠。',
    tip: '跟对方约定「我们之间发一个嗯只代表收到，不代表生气」。',
  },
  {
    a: 'decoder',
    b: 'director',
    score: 79,
    kind: '加戏双排',
    label: '微表情编剧 × 灾难导演',
    report: '一个从「好的。」里听出杀气，一个立刻剪出三季职场生存危机，互相喂料停不下来。',
    tip: '想太多时一起去问当事人的明确结论，用 1 条事实终结 100 条猜想。',
  },
  {
    a: 'decoder',
    b: 'catcher',
    score: 85,
    kind: '内耗同频',
    label: '高敏雷达双天线',
    report: '你们对气氛和语气的敏锐度拉满，平时极懂体贴对方，一焦虑也容易互相传染。',
    tip: '每天下班互夸一件今天做对的小事，把高敏用来收集好信号。',
  },
  {
    a: 'decoder',
    b: 'cloud',
    score: 95,
    kind: '止痛绝配',
    label: '读心术遇上直球降噪器',
    report: '你对着一个「哦」字心跳加速，TA 一眼看穿：对方多半在地铁上单手打字，瞬间止痛。',
    tip: '下次被已读或单字回复卡住，截图给 TA 做 10 秒降噪翻译。',
  },
  {
    a: 'director',
    b: 'director',
    score: 82,
    kind: '内耗同频',
    label: '双导演紧急预案组',
    report: '俩人凑一桌能把还没发生的项目翻车演练十遍，好处是真出事时你们反而是最冷静的。',
    tip: '只留一个「Plan B」，把剩下的九种脑内剧本直接拖进回收站。',
  },
  {
    a: 'director',
    b: 'catcher',
    score: 83,
    kind: '加戏双排',
    label: '完美主义风控二人组',
    report: '一个怕细节出纰漏，一个怕全局翻大车，合作干活极靠谱，就是俩人都太难松口气。',
    tip: '交完活立刻约一杯奶茶当「结项仪式」，告诉大脑这事已经翻页。',
  },
  {
    a: 'director',
    b: 'cloud',
    score: 97,
    kind: '止痛绝配',
    label: '灾难导演的专属灭霸云',
    report: '你刚拍到明天汇报崩盘的结局，TA 轻飘飘一句「真崩了也就改一版」，直接清空 60% 内存。',
    tip: '把 TA 设成你的「睡前止痛专线」，开拍第二季前先听 TA 讲两句人话。',
  },
  {
    a: 'catcher',
    b: 'catcher',
    score: 89,
    kind: '内耗同频',
    label: '细节控互相打气站',
    report: '你们都对自己要求太高，总觉得还能再改一版，好在最懂彼此的认真和委屈。',
    tip: '互相给对方发一张「80 分通关券」：今天做到这里已经很够了。',
  },
  {
    a: 'catcher',
    b: 'cloud',
    score: 94,
    kind: '止痛绝配',
    label: '细节捕手 × 松弛充电宝',
    report: '你容易把小失误放大成个人否定，TA 最擅长把事和人拆开，让你体面地放过自己。',
    tip: '自我怀疑冒头时问 TA 一句「这事真有我想得那么严重吗」。',
  },
  {
    a: 'cloud',
    b: 'cloud',
    score: 98,
    kind: '互补降噪',
    label: '双倍防弹松弛联盟',
    report: '两台自带自动清理内存的大脑凑到一起，工作照样认真做，但绝不替昨天免费熬夜。',
    tip: '记得偶尔分点松弛感给工位旁边眉头紧锁的同事。',
  },
];

export interface OverthinkDuoMatch {
  mine: OverthinkDuoProfile;
  other: OverthinkDuoProfile;
  same: boolean;
  score: number;
  kind: OverthinkDuoSeed['kind'];
  label: string;
  report: string;
  tip: string;
}

function pairKey(a: OverthinkTypeId, b: OverthinkTypeId): string {
  const ia = OVERTHINK_DUO_ORDER.indexOf(a);
  const ib = OVERTHINK_DUO_ORDER.indexOf(b);
  return ia <= ib ? `${a}+${b}` : `${b}+${a}`;
}

const DUO_MAP = new Map<string, OverthinkDuoSeed>(
  OVERTHINK_DUO_SEEDS.map((seed) => [pairKey(seed.a, seed.b), seed]),
);

export function getOverthinkDuo(mineId: OverthinkTypeId, otherId: OverthinkTypeId): OverthinkDuoMatch {
  const seed = DUO_MAP.get(pairKey(mineId, otherId));
  if (!seed) throw new Error(`Missing overthink duo: ${mineId}+${otherId}`);
  return {
    mine: OVERTHINK_PROFILES[mineId],
    other: OVERTHINK_PROFILES[otherId],
    same: mineId === otherId,
    score: seed.score,
    kind: seed.kind,
    label: seed.label,
    report: seed.report,
    tip: seed.tip,
  };
}

export function overthinkDuoHeadline(duo: OverthinkDuoMatch): string {
  if (duo.same) return `你们都是「${duo.mine.name}」，脑内频率直接撞车`;
  return `你是「${duo.mine.name}」，邀请你的是「${duo.other.name}」`;
}

export function buildOverthinkDuoCaptionLine(duo: OverthinkDuoMatch): string {
  return `和「${duo.other.name}」的内耗合拍：${duo.label} ${duo.score}%（${duo.kind}）—— ${duo.report}`;
}
