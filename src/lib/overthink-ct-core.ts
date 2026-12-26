/**
 * 《精神内耗 CT 报告》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 认知行为心理学（CBT）中的「思维反刍」（Rumination）与轻量「认知扭曲」维度：
 *   事后回放、脑补读心、灾难化推演、完美主义自责
 * - 前 3 幕为脑内循环频率拉杆（4 档强度），后 2 幕为深夜脑内弹幕多选（每幕 1–3 条）
 * 本测试为职场趣味自测，仅供娱乐与自我觉察，不构成任何医学或心理诊断。
 */

export type OverthinkDim = 'replay' | 'mindread' | 'catastrophe' | 'selfblame';

export type OverthinkTypeId = 'archaeologist' | 'decoder' | 'director' | 'catcher' | 'cloud';

export type DimWeights = Partial<Record<OverthinkDim, number>>;

export interface DimMeta {
  key: OverthinkDim;
  label: string;
  short: string;
}

export const DIMENSIONS: DimMeta[] = [
  { key: 'replay', label: '事后回放度', short: '回放' },
  { key: 'mindread', label: '脑补读心术', short: '读心' },
  { key: 'catastrophe', label: '灾难化推演', short: '灾难' },
  { key: 'selfblame', label: '完美主义自责', short: '自责' },
];

export interface SliderLevel {
  /** 4 档拉杆的短标签，≤ 5 字 */
  short: string;
  /** 4 档完整称号，如 循环播放 */
  label: string;
  /** 当前档位的脑内旁白，≤ 22 字 */
  script: string;
  weights: DimWeights;
  /** 实时「大脑内存占用」负载，0–8 */
  load: number;
}

export interface SliderAct {
  id: string;
  code: string;
  title: string;
  prompt: string;
  levels: [SliderLevel, SliderLevel, SliderLevel, SliderLevel];
}

export interface BarrageOption {
  id: string;
  /** 深夜脑内 OS 弹幕，≤ 20 字 */
  text: string;
  weights: DimWeights;
  load: number;
}

export interface BarrageAct {
  id: string;
  code: string;
  title: string;
  prompt: string;
  barrages: BarrageOption[];
}

export interface OverthinkResult {
  id: OverthinkTypeId;
  no: string;
  name: string;
  en: string;
  /** 分型一句话身份，≤ 16 字 */
  role: string;
  /** CT 扫描一句话结论 */
  verdict: string;
  /** 大脑强制关机小动作（具体、马上能做的 CBT 小技巧） */
  shutdown: string;
  /** 建议远离的内耗触发源 */
  trigger: string;
  /** 今晚宜做的回血小事 */
  ritual: string;
}

export const SLIDER_ACTS: SliderAct[] = [
  {
    id: 'sent',
    code: 'ACT 01 · 18:42',
    title: '发错消息后的第 3 分钟',
    prompt: '把吐槽错发到了工作群，你的大脑正在…',
    levels: [
      {
        short: '已关机',
        label: '已关机',
        script: '撤回、道歉、继续干活，没往心里去。',
        weights: {},
        load: 0,
      },
      {
        short: '闪回',
        label: '偶尔闪回',
        script: '刚才那条，大家应该没细看吧？',
        weights: { replay: 2, selfblame: 1 },
        load: 2,
      },
      {
        short: '循环',
        label: '循环播放',
        script: '又被我复盘了一遍，脚趾开始抠地。',
        weights: { replay: 4, selfblame: 2, mindread: 1 },
        load: 5,
      },
      {
        short: '4K 重映',
        label: '4K 重映',
        script: '撤回也没用，他们肯定已经截图了。',
        weights: { replay: 6, selfblame: 3, mindread: 2, catastrophe: 1 },
        load: 8,
      },
    ],
  },
  {
    id: 'read',
    code: 'ACT 02 · 周五 18:47',
    title: '领导只回了一个「嗯」',
    prompt: '周报发出去两小时，领导只回了一个「嗯」，你…',
    levels: [
      {
        short: '已关机',
        label: '已关机',
        script: '回了就行，关电脑下班。',
        weights: {},
        load: 0,
      },
      {
        short: '闪回',
        label: '偶尔闪回',
        script: '「嗯」是哪种语气？再等等看。',
        weights: { mindread: 2, catastrophe: 1 },
        load: 2,
      },
      {
        short: '循环',
        label: '循环播放',
        script: '是不是嫌我周报写得不够好？',
        weights: { mindread: 4, catastrophe: 2, selfblame: 1 },
        load: 5,
      },
      {
        short: '4K 重映',
        label: '4K 重映',
        script: '完了，周一是不是要找我谈话。',
        weights: { mindread: 6, catastrophe: 3, selfblame: 2, replay: 1 },
        load: 8,
      },
    ],
  },
  {
    id: 'meet',
    code: 'ACT 03 · 周三 10:30',
    title: '会议说卡壳的那 5 秒',
    prompt: '周会上讲到一半突然忘词，你的大脑…',
    levels: [
      {
        short: '已关机',
        label: '已关机',
        script: '忘词很正常，喝口水接着讲。',
        weights: {},
        load: 0,
      },
      {
        short: '闪回',
        label: '偶尔闪回',
        script: '刚才卡了一下，有点小尴尬。',
        weights: { selfblame: 2, replay: 1 },
        load: 2,
      },
      {
        short: '循环',
        label: '循环播放',
        script: '大家是不是觉得我很不专业？',
        weights: { selfblame: 4, mindread: 2, catastrophe: 1 },
        load: 5,
      },
      {
        short: '4K 重映',
        label: '4K 重映',
        script: '完了，年终评价这下肯定凉了。',
        weights: { selfblame: 6, catastrophe: 3, mindread: 2, replay: 2 },
        load: 8,
      },
    ],
  },
];

export const BARRAGE_ACTS: BarrageAct[] = [
  {
    id: 'midnight',
    code: 'ACT 04 · 00:47',
    title: '睡前回放剧场',
    prompt: '凌晨 00:47，哪几条脑内弹幕最戳你？',
    barrages: [
      {
        id: 'm1',
        text: '他刚才那句「嗯」是不是生气了',
        weights: { mindread: 4, catastrophe: 1 },
        load: 5,
      },
      {
        id: 'm2',
        text: '我是不是表现得太菜了',
        weights: { selfblame: 4, replay: 1 },
        load: 5,
      },
      {
        id: 'm3',
        text: '早知道就不该那么说',
        weights: { replay: 4, selfblame: 1 },
        load: 5,
      },
      {
        id: 'm4',
        text: '明天会不会被叫去谈话',
        weights: { catastrophe: 4, mindread: 1 },
        load: 5,
      },
      {
        id: 'm5',
        text: '别人是不是都觉得我不行',
        weights: { mindread: 3, selfblame: 2 },
        load: 5,
      },
      {
        id: 'm6',
        text: '三年前那件糗事又冒出来了',
        weights: { replay: 4, mindread: 1 },
        load: 5,
      },
    ],
  },
  {
    id: 'preview',
    code: 'ACT 05 · 01:30',
    title: '明日灾难预演',
    prompt: '凌晨 01:30，大脑还在循环播放哪些弹幕？',
    barrages: [
      {
        id: 'p1',
        text: '明天的汇报肯定要翻车',
        weights: { catastrophe: 4, selfblame: 1 },
        load: 5,
      },
      {
        id: 'p2',
        text: '万一被当众指出错误怎么办',
        weights: { catastrophe: 3, mindread: 1, selfblame: 1 },
        load: 5,
      },
      {
        id: 'p3',
        text: '我是不是根本不适合这份工作',
        weights: { selfblame: 4, catastrophe: 1 },
        load: 5,
      },
      {
        id: 'p4',
        text: '他们是不是在背后议论我',
        weights: { mindread: 4, catastrophe: 1 },
        load: 5,
      },
      {
        id: 'p5',
        text: '要是当时换个说法就好了',
        weights: { replay: 4, selfblame: 1 },
        load: 5,
      },
      {
        id: 'p6',
        text: '这件事我肯定做不好',
        weights: { selfblame: 4, catastrophe: 1 },
        load: 5,
      },
    ],
  },
];

export const RESULTS: OverthinkResult[] = [
  {
    id: 'archaeologist',
    no: 'CT-07-01',
    name: '深夜考古学家',
    en: 'MIDNIGHT ARCHAEOLOGIST',
    role: '把旧聊天记录挖出来再埋回去',
    verdict: '别人早睡了，你还在替白天的自己写检讨。',
    shutdown: '把脑内回放写成 3 行：发生了什么 / 我担心什么 / 事实是什么，写完就关灯。',
    trigger: '凌晨还在上滑的聊天记录',
    ritual: '洗把热水脸，手机放到够不着的地方充电',
  },
  {
    id: 'decoder',
    no: 'CT-07-02',
    name: '标点符号破译员',
    en: 'PUNCTUATION DECODER',
    role: '一个「嗯」字，能翻译出八种语气',
    verdict: '对方只发一个字，你的脑内字幕已经滚出三行。',
    shutdown: '把「他是不是生气了」改写成「他可能只是累了」，再做 3 轮 4-7-8 呼吸。',
    trigger: '只回一个字的对话框',
    ritual: '听一首不用看歌词的歌，让脑子放空',
  },
  {
    id: 'director',
    no: 'CT-07-03',
    name: '预演灾难总导演',
    en: 'DISASTER DIRECTOR',
    role: '明天的剧情，今晚已经拍完三季',
    verdict: '事还没发生，你已经在心里杀青三季了。',
    shutdown: '问自己三连：最坏会怎样？概率多大？真发生第一步做什么？写完去接杯水。',
    trigger: '睡前刷到的行业坏消息',
    ritual: '把明天要做的事写成 3 条清单，然后合上本子',
  },
  {
    id: 'catcher',
    no: 'CT-07-04',
    name: '高敏细节捕手',
    en: 'DETAIL CATCHER',
    role: '把每句话都逐帧拉片十遍',
    verdict: '别人随口一句，你的大脑已经逐帧拉片十遍。',
    shutdown: '把「我表现得太菜」换成「这次哪一点能改」，只写 1 条，写不出来就是脑补。',
    trigger: '深夜突然弹出的工作群消息',
    ritual: '夸自己一句今天具体做成的小事，然后早点睡',
  },
  {
    id: 'cloud',
    no: 'CT-07-05',
    name: '温柔防弹云朵',
    en: 'GENTLE BULLETPROOF CLOUD',
    role: '自带关机键，到点就放过自己',
    verdict: '别人还在复盘十年前，你已经翻身睡着了。',
    shutdown: '把这份松弛存个档：夸自己一句具体的，再约身边的考古学家明天下楼走 10 分钟。',
    trigger: '把别人的焦虑当成自己的 KPI',
    ritual: '准点关掉工作消息，吃一顿不看手机的饭',
  },
];

const RESULT_MAP: Record<string, OverthinkResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
);

export function getOverthinkResult(id: OverthinkTypeId): OverthinkResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown overthink-ct result: ${id}`);
  return result;
}

/** 前 3 幕拉杆的 4 档强度档位（0–3） */
export type SliderChoices = [number, number, number];
/** 后 2 幕弹幕选择（每幕 1–3 条，存弹幕 id） */
export type BarragePicks = [string[], string[]];

export interface OverthinkAnswers {
  levels: SliderChoices;
  picks: BarragePicks;
}

export type DimScores = Record<OverthinkDim, number>;

export interface OverthinkScore {
  raw: Record<OverthinkDim, number>;
  dims: DimScores;
  /** 大脑内存占用率 %（14–98） */
  memory: number;
  overall: number;
  peak: OverthinkDim;
  resultId: OverthinkTypeId;
  result: OverthinkResult;
}

export function emptyRaw(): Record<OverthinkDim, number> {
  return { replay: 0, mindread: 0, catastrophe: 0, selfblame: 0 };
}

/** 每个维度的理论最大原始分，用于把四维归一到 0–100 的反刍指数 */
export const MAX_RAW: Record<OverthinkDim, number> = (() => {
  const max: Record<OverthinkDim, number> = { replay: 0, mindread: 0, catastrophe: 0, selfblame: 0 };
  const addMax = (levels: Array<DimWeights>) => {
    for (const dim of Object.keys(max) as OverthinkDim[]) {
      max[dim] += Math.max(0, ...levels.map((w) => w[dim] ?? 0));
    }
  };
  for (const act of SLIDER_ACTS) {
    addMax(act.levels.map((level) => level.weights));
  }
  for (const act of BARRAGE_ACTS) {
    // 多选最多 3 条：取单幕中权重最高的 3 条累加
    const topThree = (dim: OverthinkDim) =>
      act.barrages
        .map((item) => item.weights[dim] ?? 0)
        .sort((a, b) => b - a)
        .slice(0, 3)
        .reduce((sum, value) => sum + value, 0);
    for (const dim of Object.keys(max) as OverthinkDim[]) {
      max[dim] += topThree(dim);
    }
  }
  return max;
})();

export const MAX_LOAD: number = (() => {
  const sliderMax = SLIDER_ACTS.reduce((sum, act) => sum + Math.max(...act.levels.map((l) => l.load)), 0);
  const barrageMax = BARRAGE_ACTS.reduce((sum, act) => {
    return (
      sum +
      act.barrages
        .map((b) => b.load)
        .sort((a, b) => b - a)
        .slice(0, 3)
        .reduce((acc, value) => acc + value, 0)
    );
  }, 0);
  return sliderMax + barrageMax;
})();

export function rawFromAnswers(answers: OverthinkAnswers): Record<OverthinkDim, number> {
  const raw = emptyRaw();
  SLIDER_ACTS.forEach((act, actIndex) => {
    const level = act.levels[answers.levels[actIndex] ?? 0];
    if (!level) return;
    for (const dim of Object.keys(raw) as OverthinkDim[]) {
      raw[dim] += level.weights[dim] ?? 0;
    }
  });
  BARRAGE_ACTS.forEach((act, actIndex) => {
    const picked = new Set(answers.picks[actIndex] ?? []);
    for (const barrage of act.barrages) {
      if (!picked.has(barrage.id)) continue;
      for (const dim of Object.keys(raw) as OverthinkDim[]) {
        raw[dim] += barrage.weights[dim] ?? 0;
      }
    }
  });
  return raw;
}

export function loadFromAnswers(answers: OverthinkAnswers): number {
  let load = 0;
  SLIDER_ACTS.forEach((act, actIndex) => {
    const level = act.levels[answers.levels[actIndex] ?? 0];
    load += level?.load ?? 0;
  });
  BARRAGE_ACTS.forEach((act, actIndex) => {
    const picked = new Set(answers.picks[actIndex] ?? []);
    for (const barrage of act.barrages) {
      if (picked.has(barrage.id)) load += barrage.load;
    }
  });
  return load;
}

/** 大脑内存占用率：随拉杆档位与勾选弹幕实时变化 */
export function memoryFromLoad(load: number): number {
  return Math.min(98, Math.max(14, Math.round(14 + (load / MAX_LOAD) * 84)));
}

export function memoryFromAnswers(answers: OverthinkAnswers): number {
  return memoryFromLoad(loadFromAnswers(answers));
}

/** 反刍指数：每个维度 10–100，保留原始分差异 */
export function dimsFromRaw(raw: Record<OverthinkDim, number>): DimScores {
  const dims = {} as DimScores;
  for (const { key } of DIMENSIONS) {
    const ratio = Math.min(1, raw[key] / MAX_RAW[key]);
    dims[key] = Math.round(10 + ratio * 90);
  }
  return dims;
}

export const CLOUD_PEAK_THRESHOLD = 52;

const PEAK_ORDER: OverthinkDim[] = ['replay', 'mindread', 'catastrophe', 'selfblame'];

const DIM_TO_TYPE: Record<OverthinkDim, OverthinkTypeId> = {
  replay: 'archaeologist',
  mindread: 'decoder',
  catastrophe: 'director',
  selfblame: 'catcher',
};

export function classifyDims(dims: DimScores): { peak: OverthinkDim; resultId: OverthinkTypeId } {
  let peak: OverthinkDim = PEAK_ORDER[0];
  let peakValue = -1;
  for (const dim of PEAK_ORDER) {
    if (dims[dim] > peakValue) {
      peakValue = dims[dim];
      peak = dim;
    }
  }
  if (peakValue < CLOUD_PEAK_THRESHOLD) {
    return { peak, resultId: 'cloud' };
  }
  return { peak, resultId: DIM_TO_TYPE[peak] };
}

export function scoreOverthink(answers: OverthinkAnswers): OverthinkScore {
  const raw = rawFromAnswers(answers);
  const dims = dimsFromRaw(raw);
  const overall =
    (dims.replay + dims.mindread + dims.catastrophe + dims.selfblame) / DIMENSIONS.length;
  const { peak, resultId } = classifyDims(dims);
  return {
    raw,
    dims,
    memory: memoryFromAnswers(answers),
    overall,
    peak,
    resultId,
    result: getOverthinkResult(resultId),
  };
}

export function memoryMood(memory: number): string {
  if (memory < 34) return '内存宽裕 · 后台很安静';
  if (memory < 58) return '略有占用 · 偶尔弹个窗';
  if (memory < 80) return '内存吃紧 · 后台循环播放';
  return '内存告急 · 建议立刻关机';
}

export const OVERTHINK_SCIENCE_NOTE =
  '参考认知行为心理学（CBT）的思维反刍与认知扭曲轻量维度：事后回放、脑补读心、灾难化推演、完美主义自责。趣味自测，非专业心理测量，不作为医学或心理诊疗参考。';

export const OVERTHINK_RESULT_SCIENCE =
  '依据：3 幕脑内循环拉杆（4³）× 2 幕深夜弹幕多选（每幕勾选 1 至 3 条，41²）· 共 107,584 条脑内路径 · 仅供娱乐与自我觉察。';

export const OVERTHINK_CAPTION_HASHTAGS = '#工位研究所 #精神内耗CT报告 #情绪续航 #职场测试';
