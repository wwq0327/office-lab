/**
 * 《你的工位赚钱性价比小票》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 劳动心理学付出-回报失衡模型（Effort-Reward Imbalance, ERI）：
 *   当付出（通勤 / 隐性加班 / 情绪磨损）长期高于回报（薪资福利 / 成长镀金），
 *   人会出现「不划算」的失衡感。本测试把这套框架做成 5 项体感核算。
 * - 5 项指标 × 4 档核算 = 4⁵ 共 1024 条账单路径
 * - 付出端共 ≤ 48 分（通勤 15 / 隐性加班 18 / 情绪磨损 15）
 * - 回报端共 ≤ 48 分（薪资福利 30 / 成长镀金 18）
 * - 综合性价比指数 = 50 − 付出 + 回报，落在 2–98 分
 * - 5 种账单结论：神仙工位 · 建议焊死 / 稳健回本打工人 / 微妙平衡待观望 /
 *   情绪补贴急缺户 / 用爱发电慈善家
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学、专业心理诊疗或财务/薪酬建议。
 */

export type BillId =
  | 'dream-spot'
  | 'steady-earner'
  | 'delicate-balance'
  | 'emotional-subsidy'
  | 'charity-generator';

export type MetricKey = 'commute' | 'overtime' | 'wear' | 'salary' | 'growth';

export type MetricKind = 'cost' | 'reward';

export type Level = 0 | 1 | 2 | 3;

export type SalaryPicks = [number, number, number, number, number];

export interface MetricOption {
  /** 问卷选项完整文案，≤ 20 字 */
  text: string;
  /** 小票预览与结果明细里的短标签，≤ 7 字 */
  short: string;
  /** 选完闪现的轻松反馈，≤ 18 字 */
  note: string;
}

export interface MetricScene {
  key: MetricKey;
  /** 扫码编号，如 SCAN 01 · 出门到打卡 */
  code: string;
  title: string;
  prompt: string;
  kind: MetricKind;
  /** 该项满分权重，必须能被 3 整除（4 档 → 0 / 1/3 / 2/3 / 满分） */
  weight: number;
  levels: [MetricOption, MetricOption, MetricOption, MetricOption];
  /** 该项成为「本单最大扣分项」时的立刻回本小建议 */
  tip: string;
}

export const SCENES: MetricScene[] = [
  {
    key: 'commute',
    code: 'SCAN 01 · 出门到打卡',
    title: '单程通勤耗能',
    prompt: '每天从家门口到工位，一路上要耗掉多少电？',
    kind: 'cost',
    weight: 15,
    levels: [
      { text: '出小区就到，步行 10 分钟', short: '步行可达', note: '通勤耗能几乎为零，羡慕了' },
      { text: '地铁 1–2 站，单程 30 分钟内', short: '半小时内', note: '通勤还算轻量，完全能忍' },
      { text: '单程 45–60 分钟，还得换乘', short: '要换乘', note: '每天两趟，电量先掉两格' },
      { text: '单程 1 小时起，跨城上班', short: '跨城通勤', note: '通勤直接吃掉你半天电量' },
    ],
    tip: '把通勤设成「只听不做」时段：地铁上不点工作群，每周试 1 天错峰出门。',
  },
  {
    key: 'overtime',
    code: 'SCAN 02 · 下班之后',
    title: '每周隐性加班',
    prompt: '除了打卡表上的工时，你每周还隐形加班多久？',
    kind: 'cost',
    weight: 18,
    levels: [
      { text: '到点就走，下班群消息免打扰', short: '准点闪人', note: '准点下班，隐形加班为零' },
      { text: '偶尔晚走半小时，周末基本不找', short: '偶尔晚走', note: '偶尔晚走，还在可回血范围' },
      { text: '每周白干 5 小时，消息随叫随到', short: '白干 5 小时', note: '隐形加班上线，钱包没跟着涨' },
      { text: '周末也在回消息，白干 10 小时+', short: '周末在线', note: '全天候待命，时薪又被摊薄' },
    ],
    tip: '今晚就设一个「截单闹钟」：下班前 15 分钟发完当日进度，到点不接新需求。',
  },
  {
    key: 'wear',
    code: 'SCAN 03 · 情绪电量',
    title: '日常情绪磨损',
    prompt: '这份工作每天会消耗你多少情绪电量？',
    kind: 'cost',
    weight: 15,
    levels: [
      { text: '上班能说人话，下班心情不掉线', short: '情绪稳定', note: '情绪电量满格，班味很淡' },
      { text: '偶尔被气到，喝杯奶茶就回血', short: '奶茶回血', note: '小磨损，一杯奶茶能修好' },
      { text: '每天想辞职 3 次，周日就犯愁', short: '天天想辞', note: '情绪磨损偏高，缺口有点大' },
      { text: '班味腌入味，梦里还在回工作消息', short: '班味入骨', note: '情绪磨损拉满，急需补贴' },
    ],
    tip: '给情绪备个「找零盒」：下班路上写 3 行吐槽再删掉，别把班味带回家。',
  },
  {
    key: 'salary',
    code: 'SCAN 04 · 发薪日到账',
    title: '薪资与福利满足度',
    prompt: '每月发薪日看到那个数字，你的真实感受是？',
    kind: 'reward',
    weight: 30,
    levels: [
      { text: '工资只够活着，福利全靠想象', short: '只够活着', note: '现金回报偏低，先别谈理想' },
      { text: '勉强够花，五险一金按时有', short: '勉强够花', note: '回报刚够温饱，稳但不够甜' },
      { text: '高于同行一点，年终奖看得到', short: '略高于同行', note: '薪资在线上，回本感不错' },
      { text: '钱给到位，补贴福利也齐活', short: '钱到位了', note: '现金回报到位，这单很值' },
    ],
    tip: '把本季度能量化的成果记成 3 条账单，下次 1 对 1 直接拿着聊调薪或补贴。',
  },
  {
    key: 'growth',
    code: 'SCAN 05 · 简历镀金',
    title: '成长与简历镀金度',
    prompt: '干完这一年，你的简历能多写几行硬货？',
    kind: 'reward',
    weight: 18,
    levels: [
      { text: '每天重复打杂，简历一年没更新', short: '原地踏步', note: '简历没长进，只涨了工龄' },
      { text: '能学到点新东西，但不多', short: '略有长进', note: '成长慢半拍，也算有点镀金' },
      { text: '项目能写进简历，能力肉眼可见在涨', short: '简历能写', note: '成长看得见，简历有料可写' },
      { text: '一年顶三年，跳槽都更有底气', short: '一年顶三年', note: '成长拉满，下家都替你留灯' },
    ],
    tip: '每月挑 1 件能写进简历的项目，用 30 分钟补齐「我做了什么 + 结果数字」。',
  },
];

export const METRIC_ORDER: MetricKey[] = ['commute', 'overtime', 'wear', 'salary', 'growth'];

export const KIND_LABEL: Record<MetricKind, string> = {
  cost: '付出项',
  reward: '回报项',
};

const SCENE_MAP: Record<MetricKey, MetricScene> = Object.fromEntries(
  SCENES.map((scene) => [scene.key, scene]),
) as Record<MetricKey, MetricScene>;

export function getMetricScene(key: MetricKey): MetricScene {
  const scene = SCENE_MAP[key];
  if (!scene) throw new Error(`Unknown salary-ratio metric: ${key}`);
  return scene;
}

export interface BillResult {
  id: BillId;
  no: string;
  /** 高梗账单结论 */
  title: string;
  en: string;
  /** 结果卡荧光绿印章短词 */
  stamp: string;
  /** 对应性价比指数区间 */
  range: string;
  /** 一句笑着戳心的账单判词，≤ 22 字 */
  verdict: string;
}

export const RESULTS: BillResult[] = [
  {
    id: 'dream-spot',
    no: 'SR-11-01',
    title: '神仙工位 · 建议焊死',
    en: 'THE DREAM DESK',
    stamp: '建议焊死',
    range: '账单区间 · 指数 65–98',
    verdict: '钱到位、成长在线，这工位建议直接焊死。',
  },
  {
    id: 'steady-earner',
    no: 'SR-11-02',
    title: '稳健回本打工人',
    en: 'THE STEADY EARNER',
    stamp: '回本达标',
    range: '账单区间 · 指数 54–64',
    verdict: '付出有回报，偶尔累点但账面不亏。',
  },
  {
    id: 'delicate-balance',
    no: 'SR-11-03',
    title: '微妙平衡待观望',
    en: 'THE FINE BALANCE',
    stamp: '待观望',
    range: '账单区间 · 指数 44–53',
    verdict: '有得有失，性价比卡在及格线上观望。',
  },
  {
    id: 'emotional-subsidy',
    no: 'SR-11-04',
    title: '情绪补贴急缺户',
    en: 'THE EMOTIONAL SUBSIDY',
    stamp: '急需补贴',
    range: '账单区间 · 指数 34–43',
    verdict: '情绪磨损跑赢工资，急需一笔精神补贴。',
  },
  {
    id: 'charity-generator',
    no: 'SR-11-05',
    title: '用爱发电慈善家',
    en: 'THE LOVE-POWERED CHARITY',
    stamp: '用爱发电',
    range: '账单区间 · 指数 2–33',
    verdict: '用爱发电撑全场，先给自己涨点电费吧。',
  },
];

export const BILL_ORDER: BillId[] = RESULTS.map((result) => result.id);

const RESULT_MAP: Record<BillId, BillResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<BillId, BillResult>;

export function getBillResult(id: BillId): BillResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown salary-ratio result: ${id}`);
  return result;
}

/** 付出端满分、回报端满分（各 48 分），保证指数对称落在 2–98 */
export const BASE_RATIO = 50;
export const MAX_COST = 48;
export const MAX_REWARD = 48;

export function pointsForLevel(scene: MetricScene, rawLevel: number): number {
  const level = Math.min(3, Math.max(0, Math.trunc(rawLevel)));
  return Math.round((scene.weight * level) / 3);
}

/** 小票明细分值：付出项记负数，回报项记正数 */
export function formatSignedPoints(kind: MetricKind, points: number): string {
  if (kind === 'cost') return points === 0 ? '0' : `−${points}`;
  return `+${points}`;
}

export function sanitizeLevel(raw: number | null | undefined): Level {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return 0;
  return Math.min(3, Math.max(0, Math.trunc(raw))) as Level;
}

export interface SalaryFeatures {
  levels: [Level, Level, Level, Level, Level];
  cost: number;
  reward: number;
  ratio: number;
  losses: Record<MetricKey, number>;
  biggestLoss: MetricKey | null;
  biggestLossValue: number;
}

export function featuresFromPicks(picks: ArrayLike<number | null | undefined>): SalaryFeatures {
  const levels = SCENES.map((_, i) => sanitizeLevel(picks[i])) as [Level, Level, Level, Level, Level];
  const losses: Record<MetricKey, number> = {
    commute: 0,
    overtime: 0,
    wear: 0,
    salary: 0,
    growth: 0,
  };
  let cost = 0;
  let reward = 0;

  SCENES.forEach((scene, i) => {
    const points = pointsForLevel(scene, levels[i]);
    if (scene.kind === 'cost') {
      cost += points;
      // 付出项：花出去的每一分都是本可省下的扣分
      losses[scene.key] = points;
    } else {
      reward += points;
      // 回报项：没拿满的部分就是本单扣分
      losses[scene.key] = scene.weight - points;
    }
  });

  let biggestLoss: MetricKey | null = null;
  let biggestLossValue = 0;
  for (const scene of SCENES) {
    if (losses[scene.key] > biggestLossValue) {
      biggestLossValue = losses[scene.key];
      biggestLoss = scene.key;
    }
  }

  return {
    levels,
    cost,
    reward,
    ratio: BASE_RATIO - cost + reward,
    losses,
    biggestLoss: biggestLossValue > 0 ? biggestLoss : null,
    biggestLossValue: biggestLossValue > 0 ? biggestLossValue : 0,
  };
}

/**
 * 账单结论判定（按性价比指数分 5 档，穷举 4⁵ = 1024 条路径全部可达且每档 ≥ 12%）：
 * - ≥ 65 神仙工位 · 建议焊死
 * - 54–64 稳健回本打工人
 * - 44–53 微妙平衡待观望
 * - 34–43 情绪补贴急缺户
 * - ≤ 33 用爱发电慈善家
 */
export function classifyRatio(ratio: number): BillId {
  if (ratio >= 65) return 'dream-spot';
  if (ratio >= 54) return 'steady-earner';
  if (ratio >= 44) return 'delicate-balance';
  if (ratio >= 34) return 'emotional-subsidy';
  return 'charity-generator';
}

/** 小票流水号：把 5 档选择按 4 进制编码成 0001–1024，同一份答案永远同一张流水 */
export function serialForPicks(picks: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let i = 0; i < SCENES.length; i += 1) {
    code = code * 4 + sanitizeLevel(picks[i]);
  }
  return `SR11-${String(code + 1).padStart(4, '0')}`;
}

export const ZERO_LOSS_TIP = '这单几乎没有扣分项，唯一建议：把这张小票收好，别让老板看见。';
export const ZERO_LOSS_TEXT = '本单无明显扣分项';

export function lossTextFor(features: Pick<SalaryFeatures, 'biggestLoss' | 'biggestLossValue'>): string {
  if (!features.biggestLoss || features.biggestLossValue <= 0) return ZERO_LOSS_TEXT;
  const scene = getMetricScene(features.biggestLoss);
  const verb = scene.kind === 'cost' ? '多耗' : '少拿';
  return `${scene.title} · ${verb} ${features.biggestLossValue} 分`;
}

export interface SalaryScore extends SalaryFeatures {
  resultId: BillId;
  result: BillResult;
  serial: string;
  biggestLossText: string;
  tip: string;
}

export function scoreSalaryRatio(picks: ArrayLike<number | null | undefined>): SalaryScore {
  const features = featuresFromPicks(picks);
  const resultId = classifyRatio(features.ratio);
  const scene = features.biggestLoss ? getMetricScene(features.biggestLoss) : null;
  return {
    ...features,
    resultId,
    result: getBillResult(resultId),
    serial: serialForPicks(features.levels),
    biggestLossText: lossTextFor(features),
    tip: scene ? scene.tip : ZERO_LOSS_TIP,
  };
}

export interface PreviewLine {
  key: MetricKey;
  title: string;
  short: string;
  kind: MetricKind;
  points: number;
  pointsText: string;
}

export interface LiveReceipt {
  answered: number;
  cost: number;
  reward: number;
  lines: PreviewLine[];
}

/** 顶部实时小票预览栏：只汇总已录入的项，按录入顺序逐行出现 */
export function liveReceipt(choices: ArrayLike<number | null | undefined>): LiveReceipt {
  const lines: PreviewLine[] = [];
  let cost = 0;
  let reward = 0;

  SCENES.forEach((scene, i) => {
    const raw = choices[i];
    if (raw === null || raw === undefined) return;
    const level = sanitizeLevel(raw);
    const points = pointsForLevel(scene, level);
    if (scene.kind === 'cost') cost += points;
    else reward += points;
    lines.push({
      key: scene.key,
      title: scene.title,
      short: scene.levels[level].short,
      kind: scene.kind,
      points,
      pointsText: formatSignedPoints(scene.kind, points),
    });
  });

  return { answered: lines.length, cost, reward, lines };
}

export const SALARY_SCIENCE_NOTE =
  '参考劳动心理学中的付出-回报失衡模型（Effort-Reward Imbalance, ERI）：把通勤耗能、隐性加班、情绪磨损与薪资福利、成长镀金做成 5 项趣味核算。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学、专业心理诊疗或财务/薪酬建议。';

export const SALARY_RESULT_SCIENCE =
  '依据：5 项体感指标 × 4 档核算 = 4⁵ 共 1024 条账单路径 · 5 种账单结论全部可达且分布均衡 · 参考付出-回报失衡模型（ERI）· 仅供娱乐与自我觉察，不构成专业财务建议。';

export const SALARY_CAPTION_HASHTAGS = '#工位研究所 #工位性价比 #打工人日常 #职场测试 #薪资';

export const SALARY_SHARE_URL = 'https://wanqing.wang/office-lab/salary-ratio/';
