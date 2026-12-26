/**
 * 《你的隐藏职场天赋 · 职场优势识别轻量版》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 职场优势识别四大领域（非官方轻量版）：
 *   执行力（Executing）/ 影响力（Influencing）/ 关系力（Relationship Building）/ 战略力（Strategic Thinking）
 * - 前 5 幕为「职场高光瞬间两难直觉选择」（A/B 均为体面优势行为，没有坏选项）
 * - 第 6 幕为「终极底牌」：从 4 项顺手绝活里按顺序勾选 1–2 项
 * 6 种高光人设 = 四维星图的 6 条边（任意两维的顶配组合）。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不构成任何医学或专业心理诊疗参考。
 */

export type TalentDim = 'execution' | 'influence' | 'relationship' | 'strategic';

export type TalentPersonaId =
  | 'architect'
  | 'kingmaker'
  | 'anchor'
  | 'oracle'
  | 'catalyst'
  | 'translator';

export type DimWeights = Partial<Record<TalentDim, number>>;
export type DimScores = Record<TalentDim, number>;

export interface DimMeta {
  key: TalentDim;
  label: string;
  short: string;
  en: string;
  /** 第 6 幕底牌绝活短标题，≤ 8 字 */
  ace: string;
  /** 底牌绝活说明，≤ 22 字 */
  aceText: string;
}

/** 顺序对齐四大优势领域：执行力 / 影响力 / 关系力 / 战略力 */
export const DIMENSIONS: DimMeta[] = [
  {
    key: 'execution',
    label: '执行力',
    short: '执行',
    en: 'EXECUTING',
    ace: '说干就干',
    aceText: '把模糊的事，拆成今天就能动手的第一步',
  },
  {
    key: 'influence',
    label: '影响力',
    short: '影响',
    en: 'INFLUENCING',
    ace: '一开口就带节奏',
    aceText: '冷场时敢先开口，把事情往前推一格',
  },
  {
    key: 'relationship',
    label: '关系力',
    short: '关系',
    en: 'RELATIONSHIP',
    ace: '一句话接住人',
    aceText: '听得懂情绪，也让人愿意把事交给你',
  },
  {
    key: 'strategic',
    label: '战略力',
    short: '战略',
    en: 'STRATEGIC',
    ace: '提前看到拐弯',
    aceText: '事情还没发生，就闻到风往哪边吹',
  },
];

export interface TalentOption {
  /** 高光瞬间里的体面优势行为，≤ 20 字 */
  text: string;
  /** 选完闪现的一句短评，≤ 16 字 */
  note: string;
  weights: DimWeights;
}

export interface TalentScene {
  id: string;
  code: string;
  title: string;
  prompt: string;
  options: [TalentOption, TalentOption];
}

export const SCENES: TalentScene[] = [
  {
    id: 'meeting',
    code: 'SCENE 01 · 周一 09:02',
    title: '早会冷场的那 10 秒',
    prompt: '周一早会，客套完突然安静，你最先会…',
    options: [
      {
        text: '先抛一个能跑的点子，把场子热起来',
        note: '冷场终结者，先动起来再说。',
        weights: { influence: 3, relationship: 1 },
      },
      {
        text: '把零散的话理成三条能走的路',
        note: '乱麻到你手里，自动排队。',
        weights: { strategic: 3, execution: 1 },
      },
    ],
  },
  {
    id: 'review',
    code: 'SCENE 02 · 周三 15:20',
    title: '需求评审卡住的那一刻',
    prompt: '需求讲到一半，发现方向不太对，你会先…',
    options: [
      {
        text: '把大目标拆成今天就能动手的第一步',
        note: '先落地一小步，再谈大计划。',
        weights: { execution: 3, strategic: 1 },
      },
      {
        text: '私下问问卡住的人：到底难在哪？',
        note: '先接住人，问题才好开口。',
        weights: { relationship: 3, strategic: 1 },
      },
    ],
  },
  {
    id: 'handoff',
    code: 'SCENE 03 · 周四 11:10',
    title: '跨部门会议互相甩锅',
    prompt: '两个部门谁也不让谁，你第一反应是…',
    options: [
      {
        text: '站起来拍板：这事我牵头，今天定人',
        note: '别人还在吵，你已经在排期。',
        weights: { execution: 3, influence: 1 },
      },
      {
        text: '听出双方都怕担责，帮他们把话翻译开',
        note: '人不吵了，事才谈得下去。',
        weights: { relationship: 2, influence: 2 },
      },
    ],
  },
  {
    id: 'newwave',
    code: 'SCENE 04 · 下周三 · 新方向',
    title: '老板抛来一个没做过的方向',
    prompt: '老板想试个没人做过的新方向，你会先…',
    options: [
      {
        text: '翻数据嗅风向，看看这事能不能成',
        note: '先看清路，再决定跑不跑。',
        weights: { strategic: 3, influence: 1 },
      },
      {
        text: '拉个群，找人先干一版试试水',
        note: '边做边学，做了才知道。',
        weights: { execution: 3, relationship: 1 },
      },
    ],
  },
  {
    id: 'retro',
    code: 'SCENE 05 · 周五 17:50',
    title: '项目复盘的高光 3 分钟',
    prompt: '项目收尾，轮到你讲两句，你会选择…',
    options: [
      {
        text: '上台把成果讲出亮点，让全场记住',
        note: '会做事，也会让成果被看见。',
        weights: { influence: 3, relationship: 1 },
      },
      {
        text: '把功劳分明白，让每个出力的人被看见',
        note: '你记得每个人的高光时刻。',
        weights: { relationship: 2, strategic: 2 },
      },
    ],
  },
];

export const ACE_ACT = {
  code: 'FINAL · 终极底牌',
  title: '终极底牌',
  prompt: '哪 1–2 件事，你做起来最不费力、还老被夸？',
  hint: '先点的算主底牌 · 最多勾 2 项 · 可返回上一题',
} as const;

export interface TalentResult {
  id: TalentPersonaId;
  no: string;
  name: string;
  en: string;
  /** 决定的二维组合 [主维, 副维]（按 执行力/影响力/关系力/战略力 顺序） */
  pair: [TalentDim, TalentDim];
  /** 命中的两维领域名，如 执行力 × 战略力 */
  combo: string;
  /** 身份短语，≤ 16 字 */
  role: string;
  /** 一句高光判词，≤ 28 字 */
  verdict: string;
  /** 简历 / 年终总结可直接抄的一句话 */
  resume: string;
  /** 最容易被你忽略的天赋场景 */
  scene: string;
  /** 温和真实的盲点提醒（打破纯夸夸感） */
  blindSpot: string;
  /** 最佳互补合伙人 */
  partner: { name: string; note: string };
}

export const RESULTS: TalentResult[] = [
  {
    id: 'architect',
    no: 'HT-08-01',
    name: '拆弹架构师',
    en: 'THE DEFUSION ARCHITECT',
    pair: ['execution', 'strategic'],
    combo: '执行力 × 战略力',
    role: '乱局里，你一眼看见第一步',
    verdict: '别人还在讨论问题，你已经把问题拆成了三步。',
    resume:
      '擅长把复杂模糊的需求拆解成可执行的步骤，在高压节点稳住节奏、按期交付结果。',
    scene: '群里消息炸锅、没人知道从哪下手时，你顺手列出的那张 1-2-3 清单。',
    blindSpot: '容易默认别人也跟得上你的拆解速度，偶尔停两秒确认大家有没有掉队。',
    partner: { name: '破局点金手', note: '你负责拆，TA 负责推，项目直接从「想想」变成「上线」。' },
  },
  {
    id: 'kingmaker',
    no: 'HT-08-02',
    name: '破局点金手',
    en: 'THE MOMENTUM MAKER',
    pair: ['execution', 'influence'],
    combo: '执行力 × 影响力',
    role: '你一开口，事情就往前动一格',
    verdict: '别人说「再想想」，你一句「那今天定」，局就破了。',
    resume:
      '擅长在关键节点推动决策落地，快速对齐资源与人心，让停在讨论里的事真正动起来。',
    scene: '跨部门踢皮球的会上，你一开口就把负责人和截止时间定下来的瞬间。',
    blindSpot: '推得太快时容易让慢热型同事觉得有压迫感，先多问一句「你那边卡点在哪」会更顺。',
    partner: { name: '静默定海针', note: '你在前面冲锋，TA 在后面兜底，越打越稳。' },
  },
  {
    id: 'anchor',
    no: 'HT-08-03',
    name: '静默定海针',
    en: 'THE QUIET ANCHOR',
    pair: ['execution', 'relationship'],
    combo: '执行力 × 关系力',
    role: '有你在，大家心里就有底',
    verdict: '你不抢话，但事情最后总会落到你手里，然后稳稳做好。',
    resume:
      '靠谱执行力与团队信任感兼具，交代的事件件有回音，也能照顾到协作方的节奏。',
    scene: '新同事第一次交活前，偷偷来问你「这样对不对」的那份依赖。',
    blindSpot: '太靠谱的代价是脏活累活总先找上你，记得把你兜住的成果也写进周报。',
    partner: { name: '局势预言家', note: '你负责稳住当下，TA 负责看清方向，合起来就是稳准。' },
  },
  {
    id: 'oracle',
    no: 'HT-08-04',
    name: '局势预言家',
    en: 'THE TREND ORACLE',
    pair: ['influence', 'strategic'],
    combo: '影响力 × 战略力',
    role: '事情还没发生，你已闻到风向',
    verdict: '你随口说的一句「后面可能会这样」，三个月后应验了。',
    resume:
      '具备敏锐的趋势判断与观点表达能力，能提前识别变化并把判断讲清楚，帮团队少走弯路。',
    scene: '复盘会上，你半年前的预警被翻出来，大家问「当时你怎么知道」。',
    blindSpot: '脑子已经跑去下一季了，容易对眼前琐碎执行失去耐心，留个搭档帮你收尾。',
    partner: { name: '拆弹架构师', note: '你负责看准方向，TA 负责把方向拆成能落地的路。' },
  },
  {
    id: 'catalyst',
    no: 'HT-08-05',
    name: '跨界催化师',
    en: 'THE CROSS-TEAM CATALYST',
    pair: ['influence', 'relationship'],
    combo: '影响力 × 关系力',
    role: '你一在场，人和人就连上了',
    verdict: '两个本来不说话的部门，因为你一顿饭坐到了一张桌上。',
    resume:
      '擅长连接不同背景的人与资源，能把话说到位、把气氛带起来，让协作从各干各的变成一起干成。',
    scene: '跨组协作没人接话时，你随口一句就把两个陌生人聊成队友的那个瞬间。',
    blindSpot: '顾着照顾全场气氛和人情时，容易透支自己电量，下班记得给自己留一段静音时间。',
    partner: { name: '人间翻译官', note: '你负责点燃气氛，TA 负责听懂弦外之音，一个热场一个暖心。' },
  },
  {
    id: 'translator',
    no: 'HT-08-06',
    name: '人间翻译官',
    en: 'THE HUMAN TRANSLATOR',
    pair: ['relationship', 'strategic'],
    combo: '关系力 × 战略力',
    role: '别人的弦外之音，你能听懂还能转述',
    verdict: '别人听的是话，你听的是「他真正在担心什么」。',
    resume:
      '共情力与洞察力兼具，能听懂各方真实诉求并转译成共识，是团队里稀缺的沟通枢纽。',
    scene: '客户和老板各说各话，只有你听出他们其实在说同一件事的那一刻。',
    blindSpot: '太擅长体谅每一方的难处，有时反而忘了先亮明自己的立场，该拍板时别犹豫。',
    partner: { name: '跨界催化师', note: '你负责听懂每个人，TA 负责把大家拉到一起，话就顺了。' },
  },
];

const RESULT_MAP: Record<TalentPersonaId, TalentResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<TalentPersonaId, TalentResult>;

export function getTalentResult(id: TalentPersonaId): TalentResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown hidden-talent result: ${id}`);
  return result;
}

/** 由二维组合生成稳定的查找键（无序） */
export function pairKey(a: TalentDim, b: TalentDim): string {
  return [a, b].sort().join('+');
}

const PAIR_TO_RESULT: Record<string, TalentPersonaId> = Object.fromEntries(
  RESULTS.map((result) => [pairKey(result.pair[0], result.pair[1]), result.id]),
);

export const DIM_ORDER: TalentDim[] = ['execution', 'influence', 'relationship', 'strategic'];

/** 底牌勾选：顺序即优先级，第 1 个是主底牌（+5），第 2 个是副底牌（+3） */
export const ACE_WEIGHTS = [5, 3] as const;

export type ScenePicks = [number, number, number, number, number];

export interface TalentAnswers {
  picks: ScenePicks;
  aces: TalentDim[];
}

export type RawScores = Record<TalentDim, number>;

export function emptyRaw(): RawScores {
  return { execution: 0, influence: 0, relationship: 0, strategic: 0 };
}

/** 每个维度的理论最大原始分（5 幕单幕取最高权重 + 底牌主位 +5） */
export const MAX_RAW: RawScores = (() => {
  const max = emptyRaw();
  for (const scene of SCENES) {
    for (const dim of DIM_ORDER) {
      max[dim] += Math.max(0, ...scene.options.map((option) => option.weights[dim] ?? 0));
    }
  }
  for (const dim of DIM_ORDER) max[dim] += ACE_WEIGHTS[0];
  return max;
})();

/** 四维天赋亮度：18–100，保证星图多边形始终可读 */
export const DIM_FLOOR = 18;

export function dimsFromRaw(raw: RawScores): DimScores {
  const dims = {} as DimScores;
  for (const dim of DIM_ORDER) {
    const ratio = Math.min(1, raw[dim] / MAX_RAW[dim]);
    dims[dim] = Math.round(DIM_FLOOR + ratio * (100 - DIM_FLOOR));
  }
  return dims;
}

/** 仅按已作答的幕计算实时四维亮度（未答的幕按 0 计，用于顶部星图实时点亮） */
export function liveDims(picks: Array<number | null>): DimScores {
  const raw = emptyRaw();
  SCENES.forEach((scene, index) => {
    const pick = picks[index];
    if (pick === null || pick === undefined) return;
    const option = scene.options[pick];
    if (!option) return;
    for (const dim of DIM_ORDER) raw[dim] += option.weights[dim] ?? 0;
  });
  return dimsFromRaw(raw);
}

export function rawFromAnswers(answers: TalentAnswers): RawScores {
  const raw = emptyRaw();
  SCENES.forEach((scene, index) => {
    const option = scene.options[answers.picks[index] ?? 0];
    if (!option) return;
    for (const dim of DIM_ORDER) raw[dim] += option.weights[dim] ?? 0;
  });
  answers.aces.slice(0, ACE_WEIGHTS.length).forEach((dim, index) => {
    raw[dim] += ACE_WEIGHTS[index];
  });
  return raw;
}

export interface TalentScore {
  raw: RawScores;
  dims: DimScores;
  /** 四维按强弱排序（含并列裁决） */
  ranking: TalentDim[];
  primary: TalentDim;
  secondary: TalentDim;
  resultId: TalentPersonaId;
  result: TalentResult;
}

/**
 * 排序规则：原始分降序；并列时先看底牌勾选顺序（主底牌 > 副底牌），
 * 仍并列再按固定维度顺序，保证结果确定可复现。
 */
export function rankDims(raw: RawScores, aces: TalentDim[] = []): TalentDim[] {
  const aceOrder = (dim: TalentDim): number => {
    const idx = aces.indexOf(dim);
    return idx < 0 ? Number.MAX_SAFE_INTEGER : idx;
  };
  return [...DIM_ORDER].sort((a, b) => {
    if (raw[b] !== raw[a]) return raw[b] - raw[a];
    const ao = aceOrder(a);
    const bo = aceOrder(b);
    if (ao !== bo) return ao - bo;
    return DIM_ORDER.indexOf(a) - DIM_ORDER.indexOf(b);
  });
}

export function scoreTalent(answers: TalentAnswers): TalentScore {
  const raw = rawFromAnswers(answers);
  const dims = dimsFromRaw(raw);
  const ranking = rankDims(raw, answers.aces);
  const [primary, secondary] = [ranking[0], ranking[1]];
  const resultId = PAIR_TO_RESULT[pairKey(primary, secondary)];
  if (!resultId) throw new Error(`No persona for pair ${primary}+${secondary}`);
  return {
    raw,
    dims,
    ranking,
    primary,
    secondary,
    resultId,
    result: getTalentResult(resultId),
  };
}

export const TALENT_SCIENCE_NOTE =
  '参考职场优势识别四大领域（非官方轻量版）——执行力、影响力、关系力、战略力，做成 6 幕轻量趣味自测。非专业人才测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const TALENT_RESULT_SCIENCE =
  '依据：5 幕高光瞬间二选一（2⁵）× 第 6 幕底牌绝活 1–2 项（16 种点选顺序）· 共 512 条天赋路径 · 四维星图按 6 条边对应 6 种高光人设 · 仅供娱乐与自我觉察。';

export const TALENT_CAPTION_HASHTAGS = '#工位研究所 #隐藏职场天赋 #优势识别轻量版 #天赋搞钱 #职场测试';

export const TALENT_SHARE_URL = 'https://wanqing.wang/office-lab/hidden-talent/';
