/**
 * 《职场边界感防御测试》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 人际心理学个人边界模型（Personal Boundaries）：渗透型 / 模糊型 / 弹性健康型 / 刚性边界
 * - 职场自我保护三维度：时间边界（Time）/ 职责边界（Duty）/ 情绪边界（Emotion）
 * - 6 幕高频真实职场越界现场，每幕 3 档防线硬度（退让 0 / 弹性 1 / 守住 2），3^6 = 729 条防御路径
 * - 5 种边界防御人设：礼貌铁壁守门员 / 柔韧太极大师 / 看人下菜边界侠 / 间歇性心软星人 / 无痛背锅海绵体
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type BoundaryId = 'gatekeeper' | 'taichi' | 'situational' | 'softheart' | 'sponge';

export type DimKey = 'time' | 'duty' | 'emotion';

/** 0 = 退让（软）/ 1 = 弹性（中）/ 2 = 守住（硬） */
export type Hardness = 0 | 1 | 2;

export interface BoundaryDimension {
  key: DimKey;
  label: string;
  en: string;
  short: string;
  /** 薄弱边界小提示，结果页与海报共用 */
  weakHint: string;
}

/** 职场自我保护三维度（参考框架） */
export const BOUNDARY_DIMENSIONS: BoundaryDimension[] = [
  { key: 'time', label: '时间边界', en: 'TIME', short: '时间', weakHint: '先守住下班和周末' },
  { key: 'duty', label: '职责边界', en: 'DUTY', short: '职责', weakHint: '别人的 KPI，先问清分工再接' },
  { key: 'emotion', label: '情绪边界', en: 'EMOTION', short: '情绪', weakHint: '“为你好”也得先问你要不要' },
];

export const DIM_ORDER: DimKey[] = ['time', 'duty', 'emotion'];

export const HARDNESS_LABEL: Record<Hardness, string> = {
  0: '退让',
  1: '弹性',
  2: '守住',
};

export const HARDNESS_ACTION: Record<Hardness, string> = {
  0: '防线往后挪了一格',
  1: '四两拨千斤，留了余地',
  2: '稳稳守住，没让出去',
};

export const BOUNDARY_ORDER: BoundaryId[] = [
  'gatekeeper',
  'taichi',
  'situational',
  'softheart',
  'sponge',
];

export interface BoundaryOption {
  /** 短促口语，≤ 16 字 */
  text: string;
  /** 选完闪现的轻松防线反馈，≤ 18 字 */
  note: string;
  hardness: Hardness;
}

export interface BoundaryScene {
  id: string;
  code: string;
  title: string;
  prompt: string;
  dim: DimKey;
  options: [BoundaryOption, BoundaryOption, BoundaryOption];
}

export const SCENES: BoundaryScene[] = [
  {
    id: 'after-work-call',
    code: 'SCENE 01 · 19:12 下班路上',
    title: '下班路上的连环 call',
    prompt: '刚挤上地铁，领导连打三个电话…',
    dim: 'time',
    options: [
      {
        text: '微信回：先看下背景，9点前答复',
        note: '先给明确时间，既不失联也留出喘息',
        hardness: 1,
      },
      {
        text: '怕耽误明早进度，先接起把急事聊完',
        note: '先把急事按下去，代价是晚饭凉了一半',
        hardness: 0,
      },
      {
        text: '手机调成静音，明早一进工位再回电',
        note: '下班时间归自己，哪怕明天得多解释句',
        hardness: 2,
      },
    ],
  },
  {
    id: 'task-dump',
    code: 'SCENE 02 · 15:40 工位边',
    title: '同事顺手甩活',
    prompt: '同事把一摞表放你桌上：“顺手帮我弄下。”',
    dim: 'duty',
    options: [
      {
        text: '手头排期已满，请按分工找对应接口',
        note: '把权责线划明白，宁可冷场也不乱接锅',
        hardness: 2,
      },
      {
        text: '我可以帮你对一眼框架，明细你来补',
        note: '留了人情也定了边界，帮多少自己说了算',
        hardness: 1,
      },
      {
        text: '看对方实在焦头烂额，顺手先接半天',
        note: '顾念平时关系接了活，排期表悄悄红了',
        hardness: 0,
      },
    ],
  },
  {
    id: 'salary-privacy',
    code: 'SCENE 03 · 12:20 茶水间',
    title: '被问工资多少',
    prompt: '茶水间里，同事凑过来：“你工资多少呀？”',
    dim: 'emotion',
    options: [
      {
        text: '气氛刚好聊到这，顺口报了大概区间',
        note: '顺着话题交了底，聊完才觉有点透风',
        hardness: 0,
      },
      {
        text: '笑着回一句：签了保密协议不太方便',
        note: '搬出制度挡住隐私，礼貌又不好再追问',
        hardness: 2,
      },
      {
        text: '反问一句：刚好够喝奶茶，你那边呢',
        note: '把问题轻巧抛回去，场面热闹但不露底',
        hardness: 1,
      },
    ],
  },
  {
    id: 'weekend-work',
    code: 'SCENE 04 · 周六 10:05 家里',
    title: '周末被叫加班',
    prompt: '周六早上，群里 @ 全体：“今天来公司一趟。”',
    dim: 'time',
    options: [
      {
        text: '我先线上看一眼，能远程就不去现场',
        note: '既没放鸽子，也没把整个周末交出去',
        hardness: 1,
      },
      {
        text: '回复周末有安排，周一早起优先办',
        note: '把休息日留给自己，周一进门再硬扛',
        hardness: 2,
      },
      {
        text: '想着早点弄完早安心，收拾包去公司',
        note: '换来群里一句辛苦，搭进去半个周六',
        hardness: 0,
      },
    ],
  },
  {
    id: 'credit-erased',
    code: 'SCENE 05 · 17:30 复盘会',
    title: '功劳被一句话抹掉',
    prompt: '会上，领导说：“这个项目是我盯出来的。”',
    dim: 'duty',
    options: [
      {
        text: '不想让气氛僵掉，先记心里会后再说',
        note: '保住了会议室体面，功劳差点被略过去',
        hardness: 0,
      },
      {
        text: '顺话补一句：我把数据口径贴群里',
        note: '借着补充细节留痕，温和但把名字写上',
        hardness: 1,
      },
      {
        text: '打开进度表：核心模块是我牵头的',
        note: '当场把贡献摊开，宁可显得直接也不隐身',
        hardness: 2,
      },
    ],
  },
  {
    id: 'for-your-own-good',
    code: 'SCENE 06 · 20:30 办公室',
    title: '“我这都是为你好”',
    prompt: '领导拍拍你：“年轻人别计较，都是为你好。”',
    dim: 'emotion',
    options: [
      {
        text: '回一句：谢谢提醒，我按自己节奏',
        note: '把话语权留在自己手里，不怕气氛略冷',
        hardness: 2,
      },
      {
        text: '怕顶嘴显得不识好歹，先点头应下来',
        note: '先稳住当下关系，代价是晚上越想越憋',
        hardness: 0,
      },
      {
        text: '接话：建议我记下了，方案我来定',
        note: '礼貌接住好意，方向盘依然攥在自己手里',
        hardness: 1,
      },
    ],
  },
];

export interface BoundaryResult {
  id: BoundaryId;
  no: string;
  /** 人设称号，7 字左右 */
  title: string;
  en: string;
  /** 对应个人边界模型 */
  modelLabel: string;
  /** 一句笑着戳心的防线判词，≤ 22 字 */
  verdict: string;
}

export const RESULTS: BoundaryResult[] = [
  {
    id: 'gatekeeper',
    no: 'BS-10-01',
    title: '礼貌铁壁守门员',
    en: 'THE POLITE GATEKEEPER',
    modelLabel: '边界模型 · 刚性边界',
    verdict: '嘴上说着「不好意思」，防线纹丝不动。',
  },
  {
    id: 'taichi',
    no: 'BS-10-02',
    title: '柔韧太极大师',
    en: 'THE FLEXIBLE TAI-CHI MASTER',
    modelLabel: '边界模型 · 弹性健康边界',
    verdict: '不硬刚也不硬吞，四两拨千斤。',
  },
  {
    id: 'situational',
    no: 'BS-10-03',
    title: '看人下菜边界侠',
    en: 'THE SITUATIONAL GUARDIAN',
    modelLabel: '边界模型 · 情境型渗透边界',
    verdict: '对谁硬、对谁软，你心里有张名单。',
  },
  {
    id: 'softheart',
    no: 'BS-10-04',
    title: '间歇性心软星人',
    en: 'THE INTERMITTENT SOFTIE',
    modelLabel: '边界模型 · 模糊边界',
    verdict: '拒绝的话到嘴边，最后变成「好吧」。',
  },
  {
    id: 'sponge',
    no: 'BS-10-05',
    title: '无痛背锅海绵体',
    en: 'THE PAINLESS BLAME SPONGE',
    modelLabel: '边界模型 · 渗透型边界',
    verdict: '谁都能捏两下，还笑着说「没事我来」。',
  },
];

const RESULT_MAP: Record<BoundaryId, BoundaryResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<BoundaryId, BoundaryResult>;

export function getBoundaryResult(id: BoundaryId): BoundaryResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown boundary-shield result: ${id}`);
  return result;
}

export function getDimension(key: DimKey): BoundaryDimension {
  const dim = BOUNDARY_DIMENSIONS.find((item) => item.key === key);
  if (!dim) throw new Error(`Unknown boundary dimension: ${key}`);
  return dim;
}

/** 针对薄弱边界的三句高情商委婉拒绝话术（可直接抄） */
export const REFUSAL_SCRIPTS: Record<DimKey, [string, string, string]> = {
  time: [
    '这个时间我手头正卡着 XX，明天上午 10 点前给你反馈行吗？',
    '下班后我消息看得慢，急事请直接打电话，不急我明早第一时间回。',
    '周末我已有安排，这部分我周一早上优先处理，可以吗？',
  ],
  duty: [
    '我这周排期已经满了，这件事我帮你对接给负责人会更稳妥。',
    '这部分不在我负责的范围里，我可以给你指个方向，落地还得你来推。',
    '我可以帮你看一眼思路，但执行和交付得由你这边来牵头哦。',
  ],
  emotion: [
    '谢谢你的关心，不过这件事我想按自己的节奏先试试。',
    '我知道你是为我好，但这个决定我想自己做，做完第一时间告诉你。',
    '这个我不太想聊，我们换个话题吧，最近那个项目后来怎么样了？',
  ],
};

export type BoundaryPicks = [number, number, number, number, number, number];

export interface BoundaryDimScores {
  time: number;
  duty: number;
  emotion: number;
}

export interface BoundaryFeatures {
  dims: BoundaryDimScores;
  total: number;
  defense: number;
  spread: number;
  flexCount: number;
  softCount: number;
  hardCount: number;
}

/** 把 0–12 的原始防线分映射到 0–100 综合防御分 */
export function defenseFromTotal(total: number): number {
  return Math.round((total / (SCENES.length * 2)) * 100);
}

export function featuresFromPicks(picks: BoundaryPicks): BoundaryFeatures {
  const dims: BoundaryDimScores = { time: 0, duty: 0, emotion: 0 };
  let softCount = 0;
  let flexCount = 0;
  let hardCount = 0;

  SCENES.forEach((scene, index) => {
    const option = scene.options[picks[index] ?? 0];
    if (!option) return;
    dims[scene.dim] += option.hardness;
    if (option.hardness === 0) softCount += 1;
    else if (option.hardness === 1) flexCount += 1;
    else hardCount += 1;
  });

  const values = DIM_ORDER.map((key) => dims[key]);
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    dims,
    total,
    defense: defenseFromTotal(total),
    spread: Math.max(...values) - Math.min(...values),
    flexCount,
    softCount,
    hardCount,
  };
}

export interface BoundaryScore extends BoundaryFeatures {
  resultId: BoundaryId;
  result: BoundaryResult;
  weakest: DimKey;
  weakestDim: BoundaryDimension;
  scripts: string[];
}

/**
 * 人设判定规则（按优先级，穷举 3^6 = 729 条路径全部可达且每档 ≥ 12%）：
 * 1. 无痛背锅海绵体：总防线分 ≤ 4（整体偏软）
 * 2. 礼貌铁壁守门员：守住 ≥ 4 次，或守住 3 次且退让 ≤ 1 次（硬得稳定）
 * 3. 看人下菜边界侠：三维极差 ≥ 3（有的维度焊死，有的维度开门）
 * 4. 柔韧太极大师：弹性应对 ≥ 3 次（不硬刚也不硬吞）
 * 5. 间歇性心软星人：其余（平时好说话，偶尔硬一次）
 */
export function classifyFeatures(features: BoundaryFeatures): BoundaryId {
  if (features.total <= 4) return 'sponge';
  if (features.hardCount >= 4 || (features.hardCount === 3 && features.softCount <= 1)) {
    return 'gatekeeper';
  }
  if (features.spread >= 3) return 'situational';
  if (features.flexCount >= 3) return 'taichi';
  return 'softheart';
}

/** 取三维中最低的一项作为薄弱边界；并列时按 时间 → 职责 → 情绪 顺序取靠前者 */
export function findWeakest(dims: BoundaryDimScores): DimKey {
  let weakest: DimKey = DIM_ORDER[0];
  for (const key of DIM_ORDER) {
    if (dims[key] < dims[weakest]) weakest = key;
  }
  return weakest;
}

export function scoreBoundary(picks: BoundaryPicks): BoundaryScore {
  const features = featuresFromPicks(picks);
  const resultId = classifyFeatures(features);
  const weakest = findWeakest(features.dims);
  return {
    ...features,
    resultId,
    result: getBoundaryResult(resultId),
    weakest,
    weakestDim: getDimension(weakest),
    scripts: [...REFUSAL_SCRIPTS[weakest]],
  };
}

/** 盾牌防线仪实时状态文案 */
export function meterStatus(answered: number, defense: number): string {
  if (answered === 0) return '等待第一幕越界现场…';
  if (defense >= 75) return '防线稳固 · 铁壁在线';
  if (defense >= 50) return '张弛有度 · 弹性在线';
  if (defense >= 25) return '防线松动 · 小心被拿捏';
  return '防线告急 · 正在被渗透';
}

export const BOUNDARY_SCIENCE_NOTE =
  '参考人际心理学中的个人边界模型（Personal Boundaries：渗透型 / 模糊型 / 弹性健康型 / 刚性边界）与职场自我保护三维度——时间边界、职责边界、情绪边界，做成 6 幕越界现场趣味版。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const BOUNDARY_RESULT_SCIENCE =
  '依据：6 幕越界现场 × 3 档盾牌应对 = 3⁶ 共 729 条防御路径 · 5 种边界人设全部可达且分布均衡 · 参考人际心理学个人边界模型 · 仅供娱乐与自我觉察。';

export const BOUNDARY_CAPTION_HASHTAGS = '#工位研究所 #职场边界感 #学会拒绝 #高情商话术 #职场测试';

export const BOUNDARY_SHARE_URL = 'https://wanqing.wang/office-lab/boundary-shield/';
