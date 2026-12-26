/**
 * 《社交电量残余检测》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 人格心理学中的唤醒水平与社交能耗模型（内外向能量消耗与独处恢复机制）：
 *   高频社交、持续寒暄与被迫互动会持续消耗社交电量，
 *   独处、设边界与安静恢复则帮助回血。本测试把这三项体感指标做成 6 幕社交能耗检测。
 * - 6 幕职场社交瞬间 × 3 档反应 = 3⁶ 共 729 条耗电路径
 * - 初始社交电量 90%，每幕按选择实时扣电或微充，电量始终夹在 0–99%
 * - 5 种电池人设：
 *   0–15% 灵魂已开飞行模式 / 16–35% 强撑微笑省电侠 / 36–60% 精准控电平衡机 /
 *   61–80% 自带移动充电机 / 81–99% 社牛快充永动机
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type TierId = 'airplane' | 'saver' | 'balancer' | 'charger' | 'engine';

export type SceneKey =
  | 'elevator'
  | 'sync-meeting'
  | 'headphones'
  | 'icebreak'
  | 'lunch'
  | 'carpool';

export type SceneDim = 'high-freq' | 'small-talk';

export type BatteryState = 'low' | 'mid' | 'high';

export type ChoiceLevel = 0 | 1 | 2;

export type BatteryPicks = [number, number, number, number, number, number];

export interface SceneOption {
  /** 选项文案，≤ 22 字 */
  text: string;
  /** 元凶 / 预览用短标签，≤ 6 字 */
  tag: string;
  /** 本选项对电量的实时影响（负数扣电，正数微充） */
  delta: number;
  /** 选完闪现的轻松反馈，≤ 18 字 */
  note: string;
}

export interface DrainScene {
  key: SceneKey;
  /** 场景编号，如 DRAIN 01 · 电梯 30 秒 */
  code: string;
  title: string;
  prompt: string;
  dim: SceneDim;
  /** 场景所属体感维度标签 */
  dimLabel: string;
  options: [SceneOption, SceneOption, SceneOption];
  /** 成为「耗电 Top 1 元凶」时的 5 分钟极速回血法 */
  tip: string;
}

export const INITIAL_CHARGE = 90;
export const MIN_CHARGE = 0;
export const MAX_CHARGE = 99;

export const SCENES: DrainScene[] = [
  {
    key: 'elevator',
    code: 'DRAIN 01 · 电梯 30 秒',
    title: '电梯与领导独处 30 秒',
    prompt: '电梯门一关，30 秒静得能听见心跳。',
    dim: 'small-talk',
    dimLabel: '寒暄阻力',
    options: [
      {
        text: '刷手机假装在处理大事',
        tag: '装忙',
        delta: -10,
        note: '假装很忙，其实更紧张',
      },
      {
        text: '大方问好，把安静当默契',
        tag: '淡定问好',
        delta: 8,
        note: '不硬聊，反而省下一格电',
      },
      {
        text: '怕太冷场，主动聊起天气和周末安排',
        tag: '硬聊一路',
        delta: -20,
        note: '三十秒像过了半小时',
      },
    ],
    tip: '下次只问一句「几楼」，把沉默留给楼层数字。',
  },
  {
    key: 'sync-meeting',
    code: 'DRAIN 02 · 两小时拉齐会',
    title: '2 小时拉齐会',
    prompt: '两小时对齐会，信息量没多少，社交量拉满。',
    dim: 'high-freq',
    dimLabel: '高频社交',
    options: [
      {
        text: '全程开麦，积极接话带节奏',
        tag: '全程开麦',
        delta: -24,
        note: '两小时下来，电量掉穿地心',
      },
      {
        text: '点头附和，偶尔在群里回个 1',
        tag: '点头附和',
        delta: -4,
        note: '低耗电模式，撑到散会',
      },
      {
        text: '只记关键词，会后看纪要',
        tag: '会后看纪要',
        delta: 10,
        note: '少说多记，电量悄悄回血',
      },
    ],
    tip: '把会议切成两段：前半段只听，后半段用 3 句话给结论。',
  },
  {
    key: 'headphones',
    code: 'DRAIN 03 · 耳机刚戴上',
    title: '刚戴耳机被搭话',
    prompt: '耳机刚戴好，同事的「在吗」就飘过来了。',
    dim: 'small-talk',
    dimLabel: '寒暄阻力',
    options: [
      {
        text: '怕对方觉得冷淡，立刻摘耳机聊起来',
        tag: '秒摘耳机',
        delta: -26,
        note: '耳朵摘了，电也一下掉没',
      },
      {
        text: '先听两句，再礼貌回应',
        tag: '先听两句',
        delta: -3,
        note: '礼貌在线，耗电很低',
      },
      {
        text: '指指耳机，示意稍后回你',
        tag: '稍后回你',
        delta: 10,
        note: '边界清楚，电量还涨一点',
      },
    ],
    tip: '先指耳机再点头，说「我听完这句，两分钟后找你」。',
  },
  {
    key: 'icebreak',
    code: 'DRAIN 04 · 新群破冰',
    title: '新群破冰自我介绍',
    prompt: '新群 99+ 消息，终于轮到你自我介绍。',
    dim: 'high-freq',
    dimLabel: '高频社交',
    options: [
      {
        text: '认真写三段式自我介绍小作文',
        tag: '三段小作文',
        delta: -24,
        note: '写完想撤回，电量也见底',
      },
      {
        text: '发个表情包配一句话',
        tag: '表情包+一句',
        delta: -6,
        note: '轻量亮相，半格电的事',
      },
      {
        text: '复制标准模板，10 秒交差',
        tag: '模板交差',
        delta: 8,
        note: '够用就行，省电又体面',
      },
    ],
    tip: '破冰只交三样：名字、岗位、一句「有活喊我」。',
  },
  {
    key: 'lunch',
    code: 'DRAIN 05 · 午休时间',
    title: '午休被迫社交',
    prompt: '同事热情喊你一起吃，你只想安静扒两口饭。',
    dim: 'small-talk',
    dimLabel: '寒暄阻力',
    options: [
      {
        text: '不好意思扫兴，笑着陪聊完整个午休',
        tag: '硬撑陪聊',
        delta: -22,
        note: '饭吃完了，电也耗没了',
      },
      {
        text: '边吃边听，偶尔点点头',
        tag: '边吃边听',
        delta: -3,
        note: '半只耳朵上班，耗电不高',
      },
      {
        text: '吃两口就撤：我先眯十分钟',
        tag: '先眯十分钟',
        delta: 10,
        note: '午休回血，电量居然涨了',
      },
    ],
    tip: '午休前先声明一句「我只眯 15 分钟」，戴眼罩就是免打扰。',
  },
  {
    key: 'carpool',
    code: 'DRAIN 06 · 下班拼车',
    title: '下班顺路拼车',
    prompt: '下班顺路拼车，车厢安静得能听见导航。',
    dim: 'high-freq',
    dimLabel: '高频社交',
    options: [
      {
        text: '怕空气太安静，一路主动找话题接梗',
        tag: '死撑不冷场',
        delta: -28,
        note: '下车嗓子干了，电也清零',
      },
      {
        text: '聊两句就靠窗闭目养神',
        tag: '闭目养神',
        delta: 8,
        note: '闭眼不尴尬，电量回一格',
      },
      {
        text: '戴耳机看窗外，装没听见',
        tag: '耳机看窗外',
        delta: -8,
        note: '人是静了，心里还在转',
      },
    ],
    tip: '上车先说「我先闭会儿眼」，耳机一戴，下车满血。',
  },
];

export const SCENE_ORDER: SceneKey[] = SCENES.map((scene) => scene.key);

export const DIM_LABEL: Record<SceneDim, string> = {
  'high-freq': '高频社交耗电',
  'small-talk': '寒暄阻力',
};

export const BATTERY_STATE_LABEL: Record<BatteryState, string> = {
  low: '低电量警告',
  mid: '中电运行稳定',
  high: '电量健康充足',
};

const SCENE_MAP: Record<SceneKey, DrainScene> = Object.fromEntries(
  SCENES.map((scene) => [scene.key, scene]),
) as Record<SceneKey, DrainScene>;

export function getDrainScene(key: SceneKey): DrainScene {
  const scene = SCENE_MAP[key];
  if (!scene) throw new Error(`Unknown social-battery scene: ${key}`);
  return scene;
}

export function sanitizePick(raw: number | null | undefined): ChoiceLevel {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return 0;
  return Math.min(2, Math.max(0, Math.trunc(raw))) as ChoiceLevel;
}

export function clampCharge(value: number): number {
  if (!Number.isFinite(value)) return MIN_CHARGE;
  return Math.min(MAX_CHARGE, Math.max(MIN_CHARGE, Math.round(value)));
}

/** 从初始 90% 开始逐幕结算电量（每步夹在 0–99%），limit 表示已结算到第几幕（不含） */
export function chargeForChoices(
  choices: ArrayLike<number | null | undefined>,
  limit: number = SCENES.length,
): number {
  let charge = INITIAL_CHARGE;
  const upto = Math.max(0, Math.min(SCENES.length, Math.trunc(limit)));
  for (let i = 0; i < upto; i += 1) {
    const raw = choices[i];
    if (raw === null || raw === undefined || !Number.isFinite(raw)) continue;
    const level = sanitizePick(raw);
    charge = clampCharge(charge + SCENES[i].options[level].delta);
  }
  return charge;
}

/** 单幕选项的实时电量变化（供脚本与预览复用） */
export function deltaForPick(scene: DrainScene, rawLevel: number): number {
  return scene.options[sanitizePick(rawLevel)].delta;
}

export function formatSignedDelta(delta: number): string {
  if (delta > 0) return `+${delta}%`;
  if (delta < 0) return `−${Math.abs(delta)}%`;
  return '0%';
}

export function stateForCharge(charge: number): BatteryState {
  if (charge <= 35) return 'low';
  if (charge <= 60) return 'mid';
  return 'high';
}

export function classifyCharge(charge: number): TierId {
  if (charge <= 15) return 'airplane';
  if (charge <= 35) return 'saver';
  if (charge <= 60) return 'balancer';
  if (charge <= 80) return 'charger';
  return 'engine';
}

export interface TierResult {
  id: TierId;
  no: string;
  /** 超大电池人设称号 */
  title: string;
  en: string;
  /** 电量区间 */
  range: string;
  min: number;
  max: number;
  /** 一句电池诊断，笑着一秒想截图 */
  diagnosis: string;
  /** 给同事看的使用说明 */
  colleagueNote: string;
}

export const RESULTS: TierResult[] = [
  {
    id: 'airplane',
    no: 'SB-12-01',
    title: '灵魂已开飞行模式',
    en: 'AIRPLANE MODE',
    range: '电量区间 · 0–15%',
    min: 0,
    max: 15,
    diagnosis: '不是不会聊，是电池已经替你把社交开关关了。',
    colleagueNote: '今日电量告急：有事请发文字，别发「在吗」。',
  },
  {
    id: 'saver',
    no: 'SB-12-02',
    title: '强撑微笑省电侠',
    en: 'POLITE POWER-SAVER',
    range: '电量区间 · 16–35%',
    min: 16,
    max: 35,
    diagnosis: '嘴上「没事哈」，电量其实只剩最后一格硬撑。',
    colleagueNote: '还能回消息，但请一次说完，别分十条发。',
  },
  {
    id: 'balancer',
    no: 'SB-12-03',
    title: '精准控电平衡机',
    en: 'THE BALANCER',
    range: '电量区间 · 36–60%',
    min: 36,
    max: 60,
    diagnosis: '该聊聊、该撤撤，社交电量花得比工资还精准。',
    colleagueNote: '工作时间内随时能聊，下班后请自动留言。',
  },
  {
    id: 'charger',
    no: 'SB-12-04',
    title: '自带移动充电机',
    en: 'MOBILE CHARGER',
    range: '电量区间 · 61–80%',
    min: 61,
    max: 80,
    diagnosis: '别人社交掉电，你聊两句还能顺手给别人续上。',
    colleagueNote: '放心来找我聊，但记得带杯咖啡一起续命。',
  },
  {
    id: 'engine',
    no: 'SB-12-05',
    title: '社牛快充永动机',
    en: 'SOCIAL TURBO',
    range: '电量区间 · 81–99%',
    min: 81,
    max: 99,
    diagnosis: '场子一冷你就自动开机，社交对你像是快充。',
    colleagueNote: '欢迎拉我进群，但晚十点后也请让我飞行一下。',
  },
];

export const TIER_ORDER: TierId[] = RESULTS.map((result) => result.id);

const RESULT_MAP: Record<TierId, TierResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<TierId, TierResult>;

export function getTierResult(id: TierId): TierResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown social-battery result: ${id}`);
  return result;
}

/** 两项耗电维度各自理论最大扣电：高频社交 76 / 寒暄阻力 68 */
export const MAX_DIM_DRAIN: Record<SceneDim, number> = SCENES.reduce(
  (acc, scene) => {
    acc[scene.dim] += Math.max(...scene.options.map((option) => Math.max(0, -option.delta)));
    return acc;
  },
  { 'high-freq': 0, 'small-talk': 0 } as Record<SceneDim, number>,
);

/** 独处回血效率理论最大微充：6 幕全选回血选项 = 54 */
export const MAX_RECOVERY = SCENES.reduce(
  (sum, scene) => sum + Math.max(...scene.options.map((option) => Math.max(0, option.delta))),
  0,
);

export interface BatteryDimensions {
  /** 0–100，越高代表高频社交场景耗电越狠 */
  highFreq: number;
  /** 0–100，越高代表寒暄越费劲 */
  smallTalk: number;
  /** 0–100，越高代表独处回血越快 */
  recovery: number;
}

export interface BatteryFeatures {
  levels: BatteryPicks;
  charge: number;
  state: BatteryState;
  drains: Record<SceneKey, number>;
  topDrain: SceneKey | null;
  topDrainValue: number;
  topDrainDelta: number;
  dimensions: BatteryDimensions;
}

function drainPercent(total: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((total / max) * 100)));
}

export function featuresFromChoices(choices: ArrayLike<number | null | undefined>): BatteryFeatures {
  const levels = SCENES.map((_, i) => sanitizePick(choices[i])) as BatteryPicks;
  const drains: Record<SceneKey, number> = {
    elevator: 0,
    'sync-meeting': 0,
    headphones: 0,
    icebreak: 0,
    lunch: 0,
    carpool: 0,
  };
  let charge = INITIAL_CHARGE;
  let topDrain: SceneKey | null = null;
  let topDrainValue = 0;
  let topDrainDelta = 0;
  let dimHighFreqDrain = 0;
  let dimSmallTalkDrain = 0;
  let recoveryGain = 0;

  SCENES.forEach((scene, i) => {
    const level = levels[i];
    const option = scene.options[level];
    charge = clampCharge(charge + option.delta);
    const drain = Math.max(0, -option.delta);
    drains[scene.key] = drain;
    if (drain > 0) {
      if (scene.dim === 'high-freq') dimHighFreqDrain += drain;
      else dimSmallTalkDrain += drain;
    }
    if (option.delta > 0) recoveryGain += option.delta;
    if (drain > topDrainValue) {
      topDrainValue = drain;
      topDrain = scene.key;
      topDrainDelta = option.delta;
    }
  });

  return {
    levels,
    charge,
    state: stateForCharge(charge),
    drains,
    topDrain: topDrainValue > 0 ? topDrain : null,
    topDrainValue,
    topDrainDelta,
    dimensions: {
      highFreq: drainPercent(dimHighFreqDrain, MAX_DIM_DRAIN['high-freq']),
      smallTalk: drainPercent(dimSmallTalkDrain, MAX_DIM_DRAIN['small-talk']),
      recovery: drainPercent(recoveryGain, MAX_RECOVERY),
    },
  };
}

export const ZERO_DRAIN_TEXT = '全程都在回血，今天没有耗电元凶';
export const ZERO_DRAIN_TIP = '电量保住了，分一点给总在硬撑的同事吧。';

export function topDrainTextFor(
  features: Pick<BatteryFeatures, 'topDrain' | 'topDrainValue' | 'levels'>,
): string {
  if (!features.topDrain || features.topDrainValue <= 0) return ZERO_DRAIN_TEXT;
  const scene = getDrainScene(features.topDrain);
  const option = scene.options[features.levels[SCENES.indexOf(scene)]];
  return `${scene.title} · ${option.tag}（−${features.topDrainValue}%）`;
}

/** 电池流水号：把 6 档选择按 3 进制编码成 0001–0729，同一份答案永远同一份报告 */
export function serialForChoices(choices: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let i = 0; i < SCENES.length; i += 1) {
    code = code * 3 + sanitizePick(choices[i]);
  }
  return `SB12-${String(code + 1).padStart(4, '0')}`;
}

export interface SocialBatteryScore extends BatteryFeatures {
  resultId: TierId;
  result: TierResult;
  serial: string;
  topDrainText: string;
  tip: string;
}

export function scoreSocialBattery(
  choices: ArrayLike<number | null | undefined>,
): SocialBatteryScore {
  const features = featuresFromChoices(choices);
  const resultId = classifyCharge(features.charge);
  const scene = features.topDrain ? getDrainScene(features.topDrain) : null;
  return {
    ...features,
    resultId,
    result: getTierResult(resultId),
    serial: serialForChoices(features.levels),
    topDrainText: topDrainTextFor(features),
    tip: scene ? scene.tip : ZERO_DRAIN_TIP,
  };
}

export const SOCIAL_BATTERY_SCIENCE_NOTE =
  '参考人格心理学中的唤醒水平与社交能耗模型（内外向能量消耗与独处恢复机制）：把高频社交耗电、寒暄阻力、独处回血效率做成 6 幕趣味检测。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const SOCIAL_BATTERY_RESULT_SCIENCE =
  '依据：6 幕社交瞬间 × 3 档反应 = 3⁶ 共 729 条耗电路径 · 5 种电池人设全部可达且分布均衡 · 参考唤醒水平与社交能耗模型（内外向能量消耗与独处恢复机制）· 仅供娱乐与自我觉察。';

export const SOCIAL_BATTERY_CAPTION_HASHTAGS = '#工位研究所 #社交电量 #打工人日常 #职场测试 #电量告急';

export const SOCIAL_BATTERY_SHARE_URL = 'https://wanqing.wang/office-lab/social-battery/';
