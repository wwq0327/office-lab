/**
 * 《职场决策：直觉 vs 理性天平》核心数据与计分 —— 第 20 号 · 天赋搞钱
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 科学依据（趣味化参考）：
 * - 诺贝尔经济学奖得主丹尼尔·卡尼曼（Daniel Kahneman）的双系统思维理论：
 *   System 1 直觉快思考（快、自动、省力）vs System 2 理性慢思考（慢、费力、需要刻意启动）。
 * - 职场常见认知偏差：沉没成本（Sunk Cost）、损失厌恶（Loss Aversion）、锚定效应（Anchoring）。
 * - 6 组 20+ 职场关键抉择 × 每幕 3 档刻度（直觉拍板 ↔ 双核权衡 ↔ 理性拆解）= 3⁶ 共 729 条路径。
 *   每幕 d0 = 直觉 +2、d1 = 双核 +1、d2 = 理性 +0，直觉配比 = 直觉得分 ÷ 12；
 *   依「直觉得分 S = 2a + b」与双核次数 b 划分 5 种决策人格：
 *   S ≥ 8 → 雷达直觉狙击手；S ≤ 4 → 冷血表格精算师；中间段见 decisionTypeForPicks。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type DecisionTypeId = 'radar' | 'actuary' | 'switcher' | 'oscillate' | 'doer';

export type DecisionSceneKey = 'quit' | 'project' | 'stop-loss' | 'gear' | 'boss' | 'track';

export type DecisionPicks = [number, number, number, number, number, number];
export type DecisionChoices = Array<number | null>;

export type DecisionScaleLabel = '直觉拍板' | '双核权衡' | '理性拆解';

export interface DecisionOption {
  /** 选项文案，≤ 15 字 */
  text: string;
  /** 选完闪现的短评，≤ 18 字，可点击跳过 */
  note: string;
  /** 刻度标签 */
  scale: DecisionScaleLabel;
  /** 刻度档位：0 直觉拍板 / 1 双核权衡 / 2 理性拆解 */
  level: 0 | 1 | 2;
}

export interface DecisionScene {
  key: DecisionSceneKey;
  /** 场景编号，如 DEC 01 · 裸辞 vs 骑驴找马 */
  code: string;
  /** 场景短标签 */
  tag: string;
  title: string;
  prompt: string;
  options: [DecisionOption, DecisionOption, DecisionOption];
}

export interface DecisionType {
  id: DecisionTypeId;
  model: string;
  title: string;
  en: string;
  /** 焦距标签 */
  focus: string;
  /** 镜片校准判词 */
  verdict: string;
  /** 认知偏差盲区 */
  blindSpot: string;
  /** 1 条针对盲区的防认知偏差决策清单 */
  checklist: string;
  /** 镜片规格徽标 */
  lensCode: string;
}

export interface DecisionCounts {
  /** 直觉拍板次数 */
  intuition: number;
  /** 双核权衡次数 */
  dual: number;
  /** 理性拆解次数 */
  rational: number;
}

export interface DecisionLive {
  answered: number;
  progress: number;
  intuitionPct: number;
  rationalPct: number;
  focus: string;
  needleAngle: number;
  counts: DecisionCounts;
}

export interface DecisionScore {
  picks: DecisionPicks;
  type: DecisionType;
  typeId: DecisionTypeId;
  intuitionPct: number;
  rationalPct: number;
  focus: string;
  counts: DecisionCounts;
  serial: string;
}

export const OPTION_COUNT = 3;
export const SCENE_COUNT = 6;
export const TOTAL_PATHS = OPTION_COUNT ** SCENE_COUNT;
export const MAX_INTUITION_POINTS = SCENE_COUNT * 2;

export const DISCLAIMER = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const DECISION_SCIENCE_NOTE =
  '科学依据：诺贝尔经济学奖得主丹尼尔·卡尼曼的双系统思维理论（System 1 直觉快思考 vs System 2 理性慢思考）与职场认知偏差（沉没成本 / 损失厌恶 / 锚定效应）。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const DECISION_RESULT_SCIENCE =
  '依据：卡尼曼双系统思维理论（System 1 直觉快思考 vs System 2 理性慢思考）· 职场认知偏差（沉没成本 / 损失厌恶 / 锚定效应）· 6 组职场关键抉择 × 3 档刻度 = 3⁶ 共 729 条路径 · 仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const DECISION_CAPTION_HASHTAGS = '#职场决策 #直觉与理性 #选择困难症 #工位研究所';
export const DECISION_SHARE_URL = 'https://wanqing.wang/office-lab/decision-lens/';
export const DECISION_BRAND_SHORT_URL = 'wanqing.wang/office-lab';
export const DECISION_BRAND_LINE = '工位研究所 · 职场决策：直觉 vs 理性天平 · 第 20 号';

export const SCALE_LABELS: DecisionScaleLabel[] = ['直觉拍板', '双核权衡', '理性拆解'];
export const SCALE_HINTS: Record<0 | 1 | 2, string> = {
  0: '先凭第一反应拍板',
  1: '直觉理性都听一听',
  2: '拉表格把账算清楚',
};

export const TYPE_ORDER: DecisionTypeId[] = ['radar', 'actuary', 'switcher', 'oscillate', 'doer'];

export const SCENES: DecisionScene[] = [
  {
    key: 'quit',
    code: 'DEC 01 · 裸辞 vs 骑驴找马',
    tag: '裸辞',
    title: '想摔键盘，要不要裸辞？',
    prompt: '周日晚，想到明天上班就窒息，简历还停在第一行。',
    options: [
      {
        text: '不爽就辞，先歇两周',
        note: '先救自己，再想下一步',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '先投简历，看行情再定',
        note: '骑驴找马，不把路走死',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '算清存款，列时间表',
        note: '把退路算成一张表再走',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
  {
    key: 'project',
    code: 'DEC 02 · 高风险新项目',
    tag: '新项目',
    title: '新项目看着悬，接不接？',
    prompt: '预算不明、人手没影，老板眼里却全是期待。',
    options: [
      {
        text: '有意思，先接了再说',
        note: '先干起来，边做边找路',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '先问清资源再上桌',
        note: '把能给的牌都摊开再决定',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '拉一张风险收益表',
        note: '把最坏结果写下来再签',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
  {
    key: 'stop-loss',
    code: 'DEC 03 · 方向错了',
    tag: '止损',
    title: '方向错了，止损还是死磕？',
    prompt: '项目跑了三个月发现方向偏了，团队都在等一句话。',
    options: [
      {
        text: '感觉不对，立刻收手',
        note: '直觉先拉响警报',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '再给两周，设止损线',
        note: '设好期限，再给直觉机会',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '复盘数据，别管沉没成本',
        note: '过去的时间，不该继续加价',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
  {
    key: 'gear',
    code: 'DEC 04 · 买效率装备',
    tag: '效率装备',
    title: '半个月工资，买效率装备？',
    prompt: '键盘、显示器、升降桌，在购物车里躺了很久。',
    options: [
      {
        text: '下单，顺手才高效',
        note: '先用起来，再判断值不值',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '先试用两周再决定',
        note: '把「想买」和「常用」分开',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '算回本周期，值才买',
        note: '折成时薪，算清回本天数',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
  {
    key: 'boss',
    code: 'DEC 05 · 好老板还是高薪',
    tag: '选老板',
    title: '高薪难搞领导，还是低薪好师父？',
    prompt: '两家都发了 Offer：钱差一截，带你的人差更多。',
    options: [
      {
        text: '跟感觉走，选愿意教的',
        note: '第一直觉：我想跟着这个人',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '两边多聊一轮再定',
        note: '把待遇和相处都摆上桌',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '按三年收益表来选',
        note: '把薪水、成长、老板折现',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
  {
    key: 'track',
    code: 'DEC 06 · 眼前还是赛道',
    tag: '跳槽',
    title: '涨薪一般，但新赛道很新，跳吗？',
    prompt: '新机会眼前少两千，可整个行业像刚亮灯的街。',
    options: [
      {
        text: '看眼前，工资落袋为安',
        note: '钱到手，心里才踏实',
        scale: '直觉拍板',
        level: 0,
      },
      {
        text: '两边都算，给个综合分',
        note: '把眼前和未来放一张表',
        scale: '双核权衡',
        level: 1,
      },
      {
        text: '拉五年曲线，押赛道复利',
        note: '用五年后的自己反推今天',
        scale: '理性拆解',
        level: 2,
      },
    ],
  },
];

export const TYPES: DecisionType[] = [
  {
    id: 'radar',
    model: 'DL-20-01',
    title: '雷达直觉狙击手',
    en: 'RADAR INTUITION SNIPER',
    focus: '直觉焦段 · 0.3 秒对焦',
    verdict:
      '别人还在列 Excel，你的第一反应已经瞄准答案。直觉不是蒙，是你脑子里那台跑了很多年的雷达。',
    blindSpot: '过度自信 · 确认偏误',
    checklist: '拍板前先找 1 个反方理由：如果今天从零开始，我还会选它吗？',
    lensCode: 'F/1.4 · SHARP',
  },
  {
    id: 'actuary',
    model: 'DL-20-02',
    title: '冷血表格精算师',
    en: 'COLD TABULATION ACTUARY',
    focus: '理性焦段 · 全画幅解析',
    verdict:
      '你不是不敢拍板，是不愿意在信息不够时拍板。每个选择都要过一遍表格、公式和三年后的自己。',
    blindSpot: '分析瘫痪 · 沉没成本',
    checklist: '设一个决策截止时间：到点必须选，先选能回滚的那条路。',
    lensCode: 'F/8 · PRECISE',
  },
  {
    id: 'switcher',
    model: 'DL-20-03',
    title: '双核动态切换侠',
    en: 'DUAL-CORE SWITCHER',
    focus: '双核对焦 · 自动切换',
    verdict:
      '该直觉时敢拍板，该算账时肯坐下。你不是没有立场，是能在两套系统之间自由换挡。',
    blindSpot: '决策疲劳 · 选项过载',
    checklist: '把选择分成「可回滚」和「不可回滚」：可回滚的 5 分钟拍板，不可回滚的才慢算。',
    lensCode: 'F/4 · DYNAMIC',
  },
  {
    id: 'oscillate',
    model: 'DL-20-04',
    title: '反复横跳纠结体',
    en: 'OSCILLATING WRESTLER',
    focus: '焦距漂移 · 来回找焦点',
    verdict:
      '直觉说走，理性说再等等；你也想快刀斩乱麻，只是每次刀举起来都想再算一遍。',
    blindSpot: '损失厌恶 · 锚定效应',
    checklist: '把「怕失去的」和「想得到的」各写一行，只看哪个更让你后悔不选。',
    lensCode: 'F/2.8 · HUNTING',
  },
  {
    id: 'doer',
    model: 'DL-20-05',
    title: '先干再说实验家',
    en: 'ACT-FIRST EXPERIMENTER',
    focus: '广角焦段 · 边做边调',
    verdict:
      '想再多不如先迈半步，你相信答案长在行动里。试错成本可控，但记得偶尔抬头看看方向。',
    blindSpot: '确认偏误 · 沉没成本',
    checklist: '动手前写一句可验证的假设，外加一个「何时该停」的止损点。',
    lensCode: 'F/5.6 · ACT NOW',
  },
];

const TYPE_MAP: Record<DecisionTypeId, DecisionType> = Object.fromEntries(
  TYPES.map((type) => [type.id, type]),
) as Record<DecisionTypeId, DecisionType>;

export function getType(id: DecisionTypeId): DecisionType {
  const found = TYPE_MAP[id];
  if (!found) throw new Error(`Unknown decision-lens type: ${id}`);
  return found;
}

export function getScene(index: number): DecisionScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown decision-lens scene: ${index}`);
  return found;
}

export function sanitizePick(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const idx = Math.trunc(value);
  return idx >= 0 && idx < OPTION_COUNT ? idx : 0;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function countsForPicks(picks: ArrayLike<number | null | undefined>): DecisionCounts {
  const counts: DecisionCounts = { intuition: 0, dual: 0, rational: 0 };
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    const level = sanitizePick(picks[scene]);
    if (level === 0) counts.intuition += 1;
    else if (level === 1) counts.dual += 1;
    else counts.rational += 1;
  }
  return counts;
}

/** 直觉配比：每幕 直觉 +2 / 双核 +1 / 理性 +0，满分 12 分 */
export function intuitionPercent(counts: DecisionCounts): number {
  const points = counts.intuition * 2 + counts.dual;
  return clampScore((points / MAX_INTUITION_POINTS) * 100);
}

export function focusForPercent(intuitionPct: number): string {
  if (intuitionPct >= 67) return '直觉焦段';
  if (intuitionPct <= 33) return '理性焦段';
  return '双核对焦';
}

/** 校准仪指针偏转角：50% 居中，直觉越强越向右偏（-55° ~ +55°） */
export function needleAngleFor(intuitionPct: number): number {
  const angle = (clampScore(intuitionPct) - 50) * 1.1;
  return Math.round(Math.max(-55, Math.min(55, angle)) * 10) / 10;
}

/**
 * 5 种决策人格判定：
 * - 直觉得分 S = 2a + b；S ≥ 8 直觉狙击手；S ≤ 4 表格精算师；
 * - 中间段：双核次数 b ≥ 3 → 双核动态切换侠；
 * - b = 1 且直觉与理性都至少 2 次 → 反复横跳纠结体；
 * - 其余（三档混着用，如 2/2/2 或 3/0/3）→ 先干再说实验家。
 */
export function typeForPicks(picks: ArrayLike<number | null | undefined>): DecisionTypeId {
  const { intuition: a, dual: b, rational: c } = countsForPicks(picks);
  const s = 2 * a + b;
  if (s >= 8) return 'radar';
  if (s <= 4) return 'actuary';
  if (b >= 3) return 'switcher';
  if (b === 1 && a >= 2 && c >= 2) return 'oscillate';
  return 'doer';
}

/** 已作答前缀的实时校准仪读数；返回上一题时自动回滚 */
export function liveForChoices(choices: DecisionChoices, limit: number): DecisionLive {
  const answered = Math.max(0, Math.min(SCENE_COUNT, limit));
  const counts: DecisionCounts = { intuition: 0, dual: 0, rational: 0 };
  let done = 0;
  for (let scene = 0; scene < answered; scene += 1) {
    const pick = choices[scene];
    if (pick === null || pick === undefined) continue;
    const level = sanitizePick(pick);
    if (level === 0) counts.intuition += 1;
    else if (level === 1) counts.dual += 1;
    else counts.rational += 1;
    done += 1;
  }
  const intuitionPct = intuitionPercent(counts);
  return {
    answered: done,
    progress: Math.round((done / SCENE_COUNT) * 100),
    intuitionPct,
    rationalPct: 100 - intuitionPct,
    focus: focusForPercent(intuitionPct),
    needleAngle: needleAngleFor(intuitionPct),
    counts,
  };
}

/** 729 条路径的确定性流水号：DL20-0001 – DL20-0729 */
export function serialForPicks(picks: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    code = code * OPTION_COUNT + sanitizePick(picks[scene]);
  }
  return `DL20-${String(code + 1).padStart(4, '0')}`;
}

export function scoreDecisionLens(picks: ArrayLike<number | null | undefined>): DecisionScore {
  const clean: DecisionPicks = [
    sanitizePick(picks[0]),
    sanitizePick(picks[1]),
    sanitizePick(picks[2]),
    sanitizePick(picks[3]),
    sanitizePick(picks[4]),
    sanitizePick(picks[5]),
  ];
  const counts = countsForPicks(clean);
  const intuitionPct = intuitionPercent(counts);
  const typeId = typeForPicks(clean);
  return {
    picks: clean,
    type: getType(typeId),
    typeId,
    intuitionPct,
    rationalPct: 100 - intuitionPct,
    focus: focusForPercent(intuitionPct),
    counts,
    serial: serialForPicks(clean),
  };
}

/* ==========================================================================
   稀有度占比：穷举 3⁶ = 729 条路径实时统计，保证与校验脚本一致
   ========================================================================== */

let rarityCache: Record<DecisionTypeId, number> | null = null;

export function rarityCounts(): Record<DecisionTypeId, number> {
  if (rarityCache) return rarityCache;
  const counts = Object.fromEntries(TYPE_ORDER.map((id) => [id, 0])) as Record<DecisionTypeId, number>;
  for (let code = 0; code < TOTAL_PATHS; code += 1) {
    let rest = code;
    const picks = [0, 0, 0, 0, 0, 0];
    for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
      picks[i] = rest % OPTION_COUNT;
      rest = Math.floor(rest / OPTION_COUNT);
    }
    counts[typeForPicks(picks)] += 1;
  }
  rarityCache = counts;
  return counts;
}

export function rarityPercent(id: DecisionTypeId): number {
  return Math.round((rarityCounts()[id] / TOTAL_PATHS) * 1000) / 10;
}

export function formatRarity(id: DecisionTypeId): string {
  return `约 ${rarityPercent(id).toFixed(1)}% 同类`;
}

/* ==========================================================================
   双人决策搭档合拍：15 组两两组合（含同型）
   ========================================================================== */

export type MatchLabel = '天生同频' | '顺手搭档' | '需要磨合' | '互相拉扯';

export function matchLabelFor(score: number): MatchLabel {
  if (score >= 86) return '天生同频';
  if (score >= 76) return '顺手搭档';
  if (score >= 62) return '需要磨合';
  return '互相拉扯';
}

export interface DuoMatchSeed {
  a: DecisionTypeId;
  b: DecisionTypeId;
  /** 双人决策默契度 %（40–96） */
  score: number;
  /** 一句神评两人搭档画面 */
  comment: string;
  /** 1 条双人搭档提示 */
  tip: string;
}

export interface DuoMatch extends DuoMatchSeed {
  label: MatchLabel;
}

export const DUO_MATCHES: DuoMatchSeed[] = [
  {
    a: 'radar',
    b: 'radar',
    score: 90,
    comment: '双雷达组合：两个第一反应都很准，就是谁也不肯先算账。',
    tip: '重大决定前石头剪刀布，输的那个负责拉一张表。',
  },
  {
    a: 'radar',
    b: 'actuary',
    score: 86,
    comment: '一个凭感觉开枪，一个拿表格验靶，组合起来意外地准。',
    tip: '先让直觉说答案，再让精算师算一遍最坏结果。',
  },
  {
    a: 'radar',
    b: 'switcher',
    score: 84,
    comment: '一个先冲，一个帮看路，快慢刚好互补。',
    tip: '直觉拍板后，让切换侠负责留一条回头路。',
  },
  {
    a: 'radar',
    b: 'oscillate',
    score: 60,
    comment: '一个秒选，一个反悔，拍完板还要再演三集。',
    tip: '约定好：谁先拍板谁请奶茶，别让纠结拖成连续剧。',
  },
  {
    a: 'radar',
    b: 'doer',
    score: 82,
    comment: '两个都是先干派，执行拉满，记得留个人看方向。',
    tip: '一起开干前，花五分钟写下「什么时候该停」。',
  },
  {
    a: 'actuary',
    b: 'actuary',
    score: 88,
    comment: '双精算师：表格能对到小数点后两位，方案可能还在讨论。',
    tip: '给讨论设个闹钟，时间一到就选回滚成本最低的那个。',
  },
  {
    a: 'actuary',
    b: 'switcher',
    score: 92,
    comment: '一个算得细，一个切得快，理性双核直接满配。',
    tip: '精算师负责兜底，切换侠负责在截止前拍板。',
  },
  {
    a: 'actuary',
    b: 'oscillate',
    score: 68,
    comment: '越算越纠结，两个人在表格里反复横跳。',
    tip: '只保留最关键的 3 个指标，其余的先合上。',
  },
  {
    a: 'actuary',
    b: 'doer',
    score: 58,
    comment: '一个还在算回本，一个已经下单了。',
    tip: '大额支出让精算师先过目，小成本试错交给实验家。',
  },
  {
    a: 'switcher',
    b: 'switcher',
    score: 90,
    comment: '双切换侠：一个负责想，一个负责试，节奏丝滑。',
    tip: '别两个人都等对方拍板，轮流当当天的主决策人。',
  },
  {
    a: 'switcher',
    b: 'oscillate',
    score: 72,
    comment: '能切也能跳，最后常靠抛硬币定案。',
    tip: '把选项减到两个，再抛一次硬币看自己希望哪面朝上。',
  },
  {
    a: 'switcher',
    b: 'doer',
    score: 84,
    comment: '一个帮踩刹车，一个帮忙点火，配合刚好。',
    tip: '先让实验家跑个小样，再由切换侠决定要不要加码。',
  },
  {
    a: 'oscillate',
    b: 'oscillate',
    score: 86,
    comment: '双纠结体：从午饭吃什么能聊到人生规划。',
    tip: '用小决定练手：午饭 3 分钟内定，别给大脑加戏。',
  },
  {
    a: 'oscillate',
    b: 'doer',
    score: 70,
    comment: '一个说再想想，一个已经开干，拉扯感十足。',
    tip: '让实验家先做可回滚的小尝试，纠结体负责验收。',
  },
  {
    a: 'doer',
    b: 'doer',
    score: 88,
    comment: '双行动派：先干起来再说，错了再一起改。',
    tip: '每干完一步就抬头对一次方向，别一起冲过头。',
  },
];

function pairKey(x: DecisionTypeId, y: DecisionTypeId): string {
  const ix = TYPE_ORDER.indexOf(x);
  const iy = TYPE_ORDER.indexOf(y);
  return ix <= iy ? `${x}|${y}` : `${y}|${x}`;
}

const MATCH_MAP: Record<string, DuoMatchSeed> = Object.fromEntries(
  DUO_MATCHES.map((item) => {
    const ix = TYPE_ORDER.indexOf(item.a);
    const iy = TYPE_ORDER.indexOf(item.b);
    const canonical = ix <= iy ? item : { ...item, a: item.b, b: item.a };
    return [pairKey(item.a, item.b), canonical];
  }),
);

export function getDuoMatch(x: DecisionTypeId, y: DecisionTypeId): DuoMatch {
  const seed = MATCH_MAP[pairKey(x, y)];
  if (!seed) throw new Error(`Unknown decision-lens duo: ${x} × ${y}`);
  return { ...seed, label: matchLabelFor(seed.score) };
}

export interface BuddyRead {
  type: DecisionType;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

function crossDuo(id: DecisionTypeId): DuoMatch[] {
  return DUO_MATCHES.filter(
    (item) => (item.a === id && item.b !== id) || (item.b === id && item.a !== id),
  ).map((item) => ({ ...item, label: matchLabelFor(item.score) }));
}

/** 天选决策搭子：跨类型里默契度最高的一位 */
export function buddyFor(id: DecisionTypeId): BuddyRead {
  const list = crossDuo(id).sort((p, q) => q.score - p.score);
  const best = list[0];
  if (!best) throw new Error(`No buddy for ${id}`);
  const other = best.a === id ? best.b : best.a;
  return { type: getType(other), score: best.score, label: best.label, comment: best.comment, tip: best.tip };
}

/** 决策天敌：跨类型里默契度最低的一位 */
export function rivalFor(id: DecisionTypeId): BuddyRead {
  const list = crossDuo(id).sort((p, q) => p.score - q.score);
  const worst = list[0];
  if (!worst) throw new Error(`No rival for ${id}`);
  const other = worst.a === id ? worst.b : worst.a;
  return { type: getType(other), score: worst.score, label: worst.label, comment: worst.comment, tip: worst.tip };
}

/* ==========================================================================
   ?from= 邀请链接与配文
   ========================================================================== */

export function parseFromType(raw: string | null | undefined): DecisionTypeId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (TYPE_ORDER as string[]).includes(value) ? (value as DecisionTypeId) : null;
}

/** 拼接邀请链接，自动兼容 GitHub Pages 子路径（BASE_PATH=/office-lab） */
export function buildInviteUrl(origin: string, basePath: string, typeId: DecisionTypeId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/decision-lens/?from=${typeId}`;
}

export interface DecisionDuoPayload {
  other: DecisionType;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

export interface DecisionCaptionInput {
  score: DecisionScore;
  duo?: DecisionDuoPayload | null;
}

export function buildDecisionLensCaption(input: DecisionCaptionInput): string {
  const { score, duo } = input;
  const { type, counts } = score;
  const buddy = buddyFor(score.typeId);
  const lines = [
    `【职场决策：直觉 vs 理性天平】我的决策人格是「${type.title}」（${type.model}）`,
    `直觉 ${score.intuitionPct}% · 理性 ${score.rationalPct}% · 刻度：直觉拍板 ${counts.intuition} 次 / 双核权衡 ${counts.dual} 次 / 理性拆解 ${counts.rational} 次 · 稀有度 ${formatRarity(score.typeId)}`,
    `镜片校准判词：${type.verdict}`,
    `盲区预警：${type.blindSpot}｜防偏差清单：${type.checklist}`,
    `天选决策搭子：${buddy.type.title}（默契 ${buddy.score}% · ${buddy.label}）`,
  ];
  if (duo) {
    lines.push(`双人决策搭档合拍：我和「${duo.other.title}」的默契度 ${duo.score}%（${duo.label}）——${duo.comment}`);
  }
  lines.push(
    `工位研究所 · 第 20 号《职场决策：直觉 vs 理性天平》👉 ${DECISION_SHARE_URL}`,
    DECISION_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}
