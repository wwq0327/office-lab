/**
 * 《你的天选职场搭子寻人启事》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 组织心理学职场社会支持理论（Workplace Social Support）四类支持：
 *   情绪支持（Emotional）/ 工具性支持（Instrumental）/ 信息参谋（Informational）/ 边界陪伴（Boundary）
 * - 5 幕高频工位双人场景，每幕 4 个接地气选项（4^5 = 1024 条寻搭路径）
 * - 5 种天选职场搭子：饭搭子 / 开会搭子 / 扛锅搭子 / 下班搭子 / 吐槽搭子
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type BuddyId = 'food' | 'meeting' | 'shield' | 'exit' | 'rant';

export type SupportKey = 'emotional' | 'instrumental' | 'informational' | 'boundary';

export interface SupportMeta {
  key: SupportKey;
  label: string;
  en: string;
}

/** 职场社会支持理论四类支持（参考框架） */
export const SUPPORT_DIMENSIONS: SupportMeta[] = [
  { key: 'emotional', label: '情绪支持', en: 'EMOTIONAL' },
  { key: 'instrumental', label: '工具性支持', en: 'INSTRUMENTAL' },
  { key: 'informational', label: '信息参谋', en: 'INFORMATIONAL' },
  { key: 'boundary', label: '边界陪伴', en: 'BOUNDARY' },
];

export const BUDDY_ORDER: BuddyId[] = ['food', 'meeting', 'shield', 'exit', 'rant'];

export type BuddyWeights = Partial<Record<BuddyId, number>>;
export type BuddyRaw = Record<BuddyId, number>;

export interface BuddyOption {
  /** 超接地气的搭子反应，≤ 17 字 */
  text: string;
  /** 选完闪现的轻松匹配提示，≤ 18 字 */
  note: string;
  weights: BuddyWeights;
}

export interface BuddyScene {
  id: string;
  code: string;
  title: string;
  prompt: string;
  options: [BuddyOption, BuddyOption, BuddyOption, BuddyOption];
}

export const SCENES: BuddyScene[] = [
  {
    id: 'lunch',
    code: 'SCENE 01 · 12:05 午饭铃',
    title: '中午点外卖',
    prompt: '外卖列表翻了十分钟，你最想要搭子…',
    options: [
      {
        text: '秒报三个菜名，顺手帮你凑满减',
        note: '跟 TA 吃饭，嘴和胃都被照顾好',
        weights: { food: 3, rant: 1 },
      },
      {
        text: '周边哪家新开、哪家干净全知道',
        note: '行走的周边情报站，踩雷为零',
        weights: { meeting: 3, shield: 1 },
      },
      {
        text: '直接帮你下单，还备注不要香菜',
        note: '不用动脑，张嘴就能吃上热饭',
        weights: { shield: 3, rant: 1 },
      },
      {
        text: '边吃边听你吐槽上午的会，还补刀',
        note: '饭是配菜，一起吐槽才是主菜',
        weights: { rant: 3 },
      },
    ],
  },
  {
    id: 'long-meeting',
    code: 'SCENE 02 · 14:30 长会中',
    title: '无聊长会',
    prompt: '两小时长会，老板还在念 PPT，你和搭子…',
    options: [
      {
        text: '隔空对个眼神，同时憋笑到肩膀抖',
        note: '一个眼神，就懂彼此在憋什么',
        weights: { meeting: 3, rant: 1 },
      },
      {
        text: '从桌下悄悄递来一颗糖和话梅',
        note: '开会续航，全靠 TA 的零食口袋',
        weights: { food: 3, exit: 1 },
      },
      {
        text: '老板突然点名，小声给你递答案',
        note: '天塌下来，TA 先帮你顶住',
        weights: { shield: 3 },
      },
      {
        text: '偷偷掐表：再撑 20 分钟就散会',
        note: '时间管理大师，绝不让你多熬',
        weights: { exit: 3 },
      },
    ],
  },
  {
    id: 'blame',
    code: 'SCENE 03 · 16:10 突然被 @',
    title: '突然被甩锅',
    prompt: '群里突然有人 @ 你：这事不是你负责吗？',
    options: [
      {
        text: '第一个跳出来：这段我跟他一起做的',
        note: '有人站你这边，腰杆立刻直了',
        weights: { shield: 3, food: 1 },
      },
      {
        text: '三句话把时间线捋清，还你清白',
        note: '脑子清楚，关键句句帮你留证',
        weights: { meeting: 3, shield: 1 },
      },
      {
        text: '私聊拽你：别内耗，下班请你喝奶茶',
        note: '班要下，气不能带回出租屋',
        weights: { exit: 3, meeting: 1 },
      },
      {
        text: '先陪你把对方骂五分钟，再改方案',
        note: '先帮你出气，再陪你收尾',
        weights: { rant: 3, exit: 1 },
      },
    ],
  },
  {
    id: 'last-ten',
    code: 'SCENE 04 · 17:50 下班前',
    title: '下班前 10 分钟',
    prompt: '17:50，老板在群里发「大家辛苦一下」…',
    options: [
      {
        text: '开始收拾包：电梯我先帮你按好',
        note: '到点就撤退，绝不回头看一眼',
        weights: { exit: 3, shield: 1 },
      },
      {
        text: '塞来一包零食：先垫垫，别饿着',
        note: '天大地大，先把你喂饱再说',
        weights: { food: 3, meeting: 1 },
      },
      {
        text: '打听到老板其实 18:10 就走',
        note: '一手情报，永远比老板快一步',
        weights: { meeting: 3, exit: 1 },
      },
      {
        text: '甩来一串表情包：看他演到几点',
        note: '用梗接住你的每一分烦躁',
        weights: { rant: 3, exit: 1 },
      },
    ],
  },
  {
    id: 'payday',
    code: 'SCENE 05 · 18:30 发薪日',
    title: '发完工资又受气',
    prompt: '刚发完工资，又受了点委屈，你最想找搭子…',
    options: [
      {
        text: '陪你把委屈讲成段子，笑出声',
        note: '你刚起个头，TA 就笑到拍桌',
        weights: { rant: 3 },
      },
      {
        text: '拉你去吃顿好的，边吃边吐槽',
        note: '化悲愤为食欲，TA 最在行',
        weights: { food: 3, rant: 1 },
      },
      {
        text: '提醒你：下班了，工作不配占脑子',
        note: '拽你准点出走，消息一概不回',
        weights: { exit: 3, rant: 1 },
      },
      {
        text: '帮你把委屈记小本本，下次替你顶',
        note: '你受的委屈，TA 都记在心上',
        weights: { shield: 3 },
      },
    ],
  },
];

export interface BuddyResult {
  id: BuddyId;
  no: string;
  /** 高梗型格，5 字 */
  style: string;
  /** 搭子简称，3 字 */
  job: string;
  en: string;
  supports: SupportKey[];
  supportLabel: string;
  /** 一句判词，≤ 20 字 */
  tagline: string;
  /** 认人暗号：2 条一眼认出 TA 的短句 */
  signs: [string, string];
  /** 我能回馈：1 句超甜优势 */
  give: string;
  /** 礼貌婉拒：1 句精准避雷 */
  decline: string;
}

export const RESULTS: BuddyResult[] = [
  {
    id: 'food',
    no: 'WB-09-01',
    style: '嘴严饭香型',
    job: '饭搭子',
    en: 'THE SECRET-KEEPING FOODIE',
    supports: ['instrumental', 'emotional'],
    supportLabel: '工具性支持 × 情绪支持',
    tagline: '有 TA 在，午饭和秘密都有了着落。',
    signs: ['你说「随便」时，TA 已报出三家店', '听完你的八卦，转头就自动失忆'],
    give: '你负责吐槽，我负责投喂，还能替你守口如瓶。',
    decline: '抢最后一块肉、还不肯 AA 的，先婉拒了。',
  },
  {
    id: 'meeting',
    no: 'WB-09-02',
    style: '眼神开车型',
    job: '开会搭子',
    en: 'THE EYE-CONTACT DRIVER',
    supports: ['informational'],
    supportLabel: '信息参谋',
    tagline: '有 TA 在，再长的会也能笑着熬到散场。',
    signs: ['老板讲到烂梗，TA 和你同时低头', '满屏行业黑话，TA 三秒划好重点'],
    give: '会上你尽管神游，重点我来划，笑点一起憋。',
    decline: '散会还要拉我开「会后会」的，婉拒了。',
  },
  {
    id: 'shield',
    no: 'WB-09-03',
    style: '稳场护盾型',
    job: '扛锅搭子',
    en: 'THE STEADY SHIELD',
    supports: ['instrumental'],
    supportLabel: '工具性支持',
    tagline: '有 TA 在，上班像自带一层防弹护盾。',
    signs: ['出了事第一句：别慌，我来想办法', '群里被 @，TA 总是第一个接话'],
    give: '锅来了我先顶一半，下班前绝不让你一个人扛。',
    decline: '平时嘴甜，出事就说「我也不清楚」的，婉拒了。',
  },
  {
    id: 'exit',
    no: 'WB-09-04',
    style: '准点撤退型',
    job: '下班搭子',
    en: 'THE SHARP EXIT',
    supports: ['boundary'],
    supportLabel: '边界陪伴',
    tagline: '有 TA 在，下班这件事永远不会被忘记。',
    signs: ['17:59 开始收包，盯着电梯楼层', '你还没起身，TA 已发来「走不走」'],
    give: '到点我提醒你，下班后不回消息这件事我带头。',
    decline: '嘴上喊下班，21 点还在群里发方案的，婉拒了。',
  },
  {
    id: 'rant',
    no: 'WB-09-05',
    style: '秒懂接梗型',
    job: '吐槽搭子',
    en: 'THE VIBE CATCHER',
    supports: ['emotional'],
    supportLabel: '情绪支持',
    tagline: '有 TA 在，班味再重也能笑出回声。',
    signs: ['你刚起个头，TA 已经笑到拍桌', '你只发一个句号，TA 就懂你心情'],
    give: '你的梗我全接，你的委屈我先替你骂回去。',
    decline: '我说一句，TA 回「别太敏感」的，婉拒了。',
  },
];

const RESULT_MAP: Record<BuddyId, BuddyResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<BuddyId, BuddyResult>;

export function getBuddyResult(id: BuddyId): BuddyResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown work-buddy result: ${id}`);
  return result;
}

export function buddyName(result: BuddyResult): string {
  return `${result.style} · ${result.job}`;
}

export type BuddyPicks = [number, number, number, number, number];

export function emptyBuddyRaw(): BuddyRaw {
  return { food: 0, meeting: 0, shield: 0, exit: 0, rant: 0 };
}

export function rawFromPicks(picks: BuddyPicks): BuddyRaw {
  const raw = emptyBuddyRaw();
  SCENES.forEach((scene, index) => {
    const option = scene.options[picks[index] ?? 0];
    if (!option) return;
    for (const id of BUDDY_ORDER) raw[id] += option.weights[id] ?? 0;
  });
  return raw;
}

export interface BuddyScore {
  raw: BuddyRaw;
  resultId: BuddyId;
  result: BuddyResult;
}

/** 取原始分最高者；并列时按固定顺序裁决，保证结果确定可复现 */
export function scoreBuddy(picks: BuddyPicks): BuddyScore {
  const raw = rawFromPicks(picks);
  let resultId: BuddyId = BUDDY_ORDER[0];
  for (const id of BUDDY_ORDER) {
    if (raw[id] > raw[resultId]) resultId = id;
  }
  return { raw, resultId, result: getBuddyResult(resultId) };
}

/** 结果海报底部可撕应聘纸条（4 张并排竖向小撕条） */
export const TEAR_TABS = ['直接转给 TA', '立即上岗', '长期有效', '欢迎对号入座'] as const;

export const TEAR_NOTE = '虚线可撕 · 撕一条直接转给 TA';

export const BUDDY_SCIENCE_NOTE =
  '参考组织心理学职场社会支持理论（Workplace Social Support）的四种支持类型——情绪支持、工具性支持、信息参谋、边界陪伴，做成 5 幕场景快选趣味版。非专业心理测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const BUDDY_RESULT_SCIENCE =
  '依据：5 幕高频工位场景 × 4 选 1 = 4⁵ 共 1024 条寻搭路径 · 5 种天选搭子各约 20% 均匀分布 · 参考职场社会支持理论 · 仅供娱乐与自我觉察。';

export const BUDDY_CAPTION_HASHTAGS = '#工位研究所 #天选职场搭子 #寻人启事 #社交搭子 #职场测试';

export const BUDDY_SHARE_URL = 'https://wanqing.wang/office-lab/work-buddy/';
