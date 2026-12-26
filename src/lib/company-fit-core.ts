/**
 * 《大厂 / 小厂 / 自由职业适配度》核心数据与计分
 * 纯函数、零依赖：可在浏览器与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 霍兰德职业环境匹配（RIASEC）：人与职业环境的适配度影响满意度与稳定性
 * - 工作特征模型 / 组织行为学四维：自主权 Autonomy、结构确定性 Structure、
 *   协作强度 Collaboration、风险偏好 Risk Tolerance
 */

export type DimensionKey = 'autonomy' | 'certainty' | 'collab' | 'risk';

export type DimScores = Record<DimensionKey, number>;

export interface FitWeights {
  autonomy: number;
  certainty: number;
  collab: number;
  risk: number;
}

export interface FitOption {
  text: string;
  /** 选完闪现的一句短评，≤ 18 字 */
  comment: string;
  weights: FitWeights;
}

export interface FitQuestion {
  id: string;
  prompt: string;
  options: [FitOption, FitOption];
}

export interface FitResult {
  id: string;
  no: string;
  /** 3 位航空代码 */
  code: string;
  en: string;
  name: string;
  subtitle: string;
  /** 一句大实话 */
  truth: string;
  /** 选工作避坑提醒 */
  pitfall: string;
  /** 下次面试必问问题 */
  interview: string;
  gate: string;
  seat: string;
  stamp: string;
}

export const DIMENSIONS: Array<{ key: DimensionKey; label: string }> = [
  { key: 'autonomy', label: '自主权' },
  { key: 'certainty', label: '确定性' },
  { key: 'collab', label: '协作密度' },
  { key: 'risk', label: '抗不确定性' },
];

export const QUESTIONS: FitQuestion[] = [
  {
    id: 'q1',
    prompt: '两种节奏，选一个',
    options: [
      {
        text: '流程规范，但要写 3 份审批',
        comment: '稳字当头，审批当健身。',
        weights: { autonomy: -1, certainty: 2, collab: 1, risk: -2 },
      },
      {
        text: '老板拍板快，但需求天天变',
        comment: '刺激，心脏先做热身。',
        weights: { autonomy: 1, certainty: -2, collab: 0, risk: 2 },
      },
    ],
  },
  {
    id: 'q2',
    prompt: '入行头一年，你选',
    options: [
      {
        text: '有人带，路径写得清清楚楚',
        comment: '有人带，少走三年弯路。',
        weights: { autonomy: -2, certainty: 2, collab: 1, risk: -1 },
      },
      {
        text: '没人管，自己摸出门道',
        comment: '野路子，也是路。',
        weights: { autonomy: 2, certainty: -2, collab: -1, risk: 2 },
      },
    ],
  },
  {
    id: 'q3',
    prompt: '你的下班时间',
    options: [
      {
        text: '朝九晚六，周末不被打扰',
        comment: '下班自由，才是真自由。',
        weights: { autonomy: -1, certainty: 2, collab: 0, risk: -1 },
      },
      {
        text: '时间自己排，活干完就行',
        comment: '时间归你，自律也归你。',
        weights: { autonomy: 2, certainty: -1, collab: 0, risk: 1 },
      },
    ],
  },
  {
    id: 'q4',
    prompt: '一个想法冒出来',
    options: [
      {
        text: '先开会，大家讨论三小时',
        comment: '会开完了，事还没开始。',
        weights: { autonomy: -1, certainty: 0, collab: 2, risk: 0 },
      },
      {
        text: '自己先做，做完再同步',
        comment: '先干为敬，结果说话。',
        weights: { autonomy: 2, certainty: 0, collab: -2, risk: 0 },
      },
    ],
  },
  {
    id: 'q5',
    prompt: '发薪日，你选',
    options: [
      {
        text: '工资稳，涨幅慢但月月准时',
        comment: '稳稳的幸福，也很香。',
        weights: { autonomy: -1, certainty: 2, collab: 0, risk: -2 },
      },
      {
        text: '底薪低，浮动大成了翻倍',
        comment: '赌一把，赢了直接翻倍。',
        weights: { autonomy: 2, certainty: -2, collab: 0, risk: 2 },
      },
    ],
  },
  {
    id: 'q6',
    prompt: '第一份工作',
    options: [
      {
        text: '大平台背书，简历自带光',
        comment: '光环加持，跳槽好使。',
        weights: { autonomy: -2, certainty: 2, collab: 1, risk: -2 },
      },
      {
        text: '小团队 0 到 1，活你说了算',
        comment: '从 0 到 1，全是你的。',
        weights: { autonomy: 2, certainty: -2, collab: 1, risk: 2 },
      },
    ],
  },
  {
    id: 'q7',
    prompt: '你的同事关系',
    options: [
      {
        text: '随叫随到，一起熬夜攻坚',
        comment: '队友在，加班也没那么苦。',
        weights: { autonomy: -1, certainty: 0, collab: 3, risk: 0 },
      },
      {
        text: '各自交付，微信少响为妙',
        comment: '安静，是打工人的奢侈品。',
        weights: { autonomy: 2, certainty: 0, collab: -3, risk: 0 },
      },
    ],
  },
  {
    id: 'q8',
    prompt: '三年后的你',
    options: [
      {
        text: '升总监或专家，路线清晰',
        comment: '路线图已画好，往前走。',
        weights: { autonomy: -1, certainty: 2, collab: 1, risk: -1 },
      },
      {
        text: '不上班，也能自己赚到钱',
        comment: '不上班也有钱，谁不想。',
        weights: { autonomy: 2, certainty: -2, collab: -1, risk: 2 },
      },
    ],
  },
];

export const RESULTS: FitResult[] = [
  {
    id: 'big-tech',
    no: 'CF-05-01',
    code: 'BIG',
    en: 'BIG-TECH HUB',
    name: '规范大厂枢纽',
    subtitle: '规范给你安全感，平台替你抬身价。',
    truth:
      '你不是不敢野，是知道稳着走更快。规则清楚、资源齐全、路径明白，你在体系里反而更容易打出漂亮仗。别被「螺丝钉」三个字吓到，你擅长把一颗齿轮做到发光。',
    pitfall:
      '别只看公司招牌：先问清你进的业务线是核心业务还是边缘支持，边缘岗位的光环，跳槽时未必有人认。',
    interview: '「这个岗位所在的业务线，今年在公司里是重点投入，还是维持现状？」',
    gate: 'A1',
    seat: '1A',
    stamp: '适配登机',
  },
  {
    id: 'hot-startup',
    no: 'CF-05-02',
    code: 'SME',
    en: 'HIGH-ENERGY STARTUP',
    name: '高能小厂前线',
    subtitle: '节奏快、边界糊，但每一仗都算你的。',
    truth:
      '你怕的不是忙，是使不上劲。人少、事多、反馈快，正好让你的想法当天落地。只要跟对人、做对事，小厂的乱对你来说不是消耗，是加速带。',
    pitfall:
      '别被期权和「一起改变世界」冲昏头：先看现金流还能撑几个月，再看直属老板愿不愿意真放权。',
    interview: '「我入职后第一个独立负责的项目是什么？做成什么样算成功？」',
    gate: 'B2',
    seat: '2B',
    stamp: '适配登机',
  },
  {
    id: 'freelance',
    no: 'CF-05-03',
    code: 'FRE',
    en: 'FREELANCE HARBOR',
    name: '轻资产自由港',
    subtitle: '工位背着走，收入自己说了算。',
    truth:
      '你受不了的不是工作，是被安排。能独立交付、自己排期，你反而更自律。自由职业不是躺平，是把中间那层抽成，换成你自己的名字。',
    pitfall:
      '先攒够 6 个月生活费再谈裸辞接单；副业没跑到稳定月收入之前，别急着把自由当全职。',
    interview: '「这个岗位是看结果交付，还是更看重日常在岗？每周需要固定到岗几天？」',
    gate: 'C3',
    seat: '3C',
    stamp: '适配登机',
  },
  {
    id: 'retreat-oasis',
    no: 'CF-05-04',
    code: 'OAS',
    en: 'RETREAT OASIS',
    name: '外企养老绿洲',
    subtitle: '边界清清楚楚，下班干干净净。',
    truth:
      '你要的是体面、稳定和不被打扰的下班时间。流程成熟、福利完整、尊重边界的环境，比「拼一把」的小厂更养你。这不是没野心，是特别会挑土壤。',
    pitfall:
      '外企和外企差别很大：面试时问清是核心业务还是区域支持岗，以及近两年团队有没有收缩计划。',
    interview: '「团队过去一年做过组织调整吗？这个岗位是新增编制，还是替补？」',
    gate: 'D4',
    seat: '4D',
    stamp: '适配登机',
  },
  {
    id: 'slash-dual',
    no: 'CF-05-05',
    code: 'DUO',
    en: 'DUAL-TRACK STATION',
    name: '斜杠双轨航站',
    subtitle: '主线稳稳交社保，副线偷偷长翅膀。',
    truth:
      '你不想 all in，也不想被绑死。一份确定性中上的主业托底，再拿下班和周末试自己的事，是现阶段最适合你的双轨节奏。先跑起来，再决定哪条轨变主线。',
    pitfall:
      '别在主业还没站稳时高调搞副业：先确认劳动合同和竞业条款，再决定副业能不能露脸。',
    interview: '「这个岗位的工作强度和加班频率大概怎样？下班后的时间稳定吗？」',
    gate: 'E5',
    seat: '5E',
    stamp: '适配登机',
  },
];

const RESULT_MAP: Record<string, FitResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
);

export function getFitResult(id: string): FitResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown company-fit result: ${id}`);
  return result;
}

/* ---------- 计分：8 题 × 4 维 ---------- */

export function rawScores(choices: number[]): DimScores {
  const raw: DimScores = { autonomy: 0, certainty: 0, collab: 0, risk: 0 };
  choices.forEach((choice, index) => {
    const option = QUESTIONS[index]?.options[choice];
    if (!option) return;
    raw.autonomy += option.weights.autonomy;
    raw.certainty += option.weights.certainty;
    raw.collab += option.weights.collab;
    raw.risk += option.weights.risk;
  });
  return raw;
}

/** 天平倾向值：正数偏「野」（自由/小厂），负数偏「稳」（大厂/外企） */
export function wildOf(raw: DimScores): number {
  return raw.risk + raw.autonomy - raw.certainty;
}

const DIM_STATS: Record<DimensionKey, { mean: number; std: number }> = (() => {
  const stats = {} as Record<DimensionKey, { mean: number; std: number }>;
  for (const { key } of DIMENSIONS) {
    let mean = 0;
    let variance = 0;
    for (const question of QUESTIONS) {
      const a = question.options[0].weights[key];
      const b = question.options[1].weights[key];
      mean += (a + b) / 2;
      variance += ((a - b) / 2) ** 2;
    }
    stats[key] = { mean, std: Math.sqrt(variance) || 1 };
  }
  return stats;
})();

/** 把原始分映射成 0–100 的刻度值（50 为 256 条路径的均值） */
export function displayValue(raw: number, key: DimensionKey): number {
  const { mean, std } = DIM_STATS[key];
  const value = Math.round(50 + ((raw - mean) / std) * 18);
  return Math.max(2, Math.min(100, value));
}

export type FitResultId =
  | 'big-tech'
  | 'hot-startup'
  | 'freelance'
  | 'retreat-oasis'
  | 'slash-dual';

/**
 * 分类规则（经 256 条路径穷举校准）：
 * - 偏野（wild >= 6）：协作高 → 高能小厂；协作低 → 轻资产自由
 * - 偏稳（wild <= -4）：协作高 → 规范大厂；协作低 → 外企养老
 * - 中间带：斜杠双轨
 */
export function classifyRaw(raw: DimScores): FitResultId {
  const wild = wildOf(raw);
  if (wild >= 6) return raw.collab >= 1 ? 'hot-startup' : 'freelance';
  if (wild <= -4) return raw.collab >= 3 ? 'big-tech' : 'retreat-oasis';
  return 'slash-dual';
}

export interface FitScore {
  raw: DimScores;
  values: DimScores;
  wild: number;
  tilt: number;
  resultId: FitResultId;
  result: FitResult;
}

export function scoreFit(choices: number[]): FitScore {
  const raw = rawScores(choices);
  const wild = wildOf(raw);
  const values = {} as DimScores;
  for (const { key } of DIMENSIONS) {
    values[key] = displayValue(raw[key], key);
  }
  const resultId = classifyRaw(raw);
  return {
    raw,
    values,
    wild,
    tilt: Math.max(-1, Math.min(1, wild / 26)),
    resultId,
    result: getFitResult(resultId),
  };
}

/** 答题过程中（含未答完）的实时天平倾斜值，-1（稳）～ +1（野） */
export function tiltFromChoices(partial: number[]): number {
  const wild = wildOf(rawScores(partial));
  return Math.max(-1, Math.min(1, wild / 26));
}

export function leanOf(tilt: number): string {
  if (tilt <= -0.15) return '偏稳';
  if (tilt >= 0.15) return '偏野';
  return '摆平中';
}

/* ---------- 条形码（DOM SVG 与 Canvas 共用同一序列） ---------- */

export function barcodeSvg(seed: string, height = 42): string {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  state >>>= 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let cursor = 0;
  const rects: string[] = [];
  while (cursor < 300) {
    const barWidth = 2 + Math.floor(next() * 4);
    const gap = 2 + Math.floor(next() * 4);
    rects.push(`<rect x="${cursor}" y="0" width="${barWidth}" height="${height}"/>`);
    cursor += barWidth + gap;
  }
  return `<svg viewBox="0 0 ${cursor} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${rects.join('')}</svg>`;
}

export const FIT_SCIENCE_NOTE =
  '参考霍兰德职业环境匹配（RIASEC）与工作特征模型：自主权、结构确定性、协作强度、风险偏好。趣味自测，非专业心理测量。';

export const FIT_RESULT_SCIENCE =
  '计分参考：霍兰德 RIASEC 职业环境匹配 × 工作特征模型（自主权 / 确定性 / 协作密度 / 抗不确定性）· 仅供娱乐与自我觉察。';

export const CAPTION_HASHTAGS = '#工位研究所 #职场土壤 #大厂小厂自由职业';
