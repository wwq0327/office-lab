/**
 * 《周五 17:55 逃生模拟器》核心规则与文案
 * 参考组织心理学「工作心理脱离理论」（Psychological Detachment from Work, Sonnentag）
 * 与准点收尾边界策略；本模块仅作趣味测评框架，不构成医学或专业心理诊断。
 */

export type EndingId = 'stealth' | 'craft' | 'drama' | 'clutch' | 'caught';
export type TagId = 'stealth' | 'craft' | 'drama' | 'clutch';
export type EscapePicks = [number, number, number, number, number];
export type EscapeChoices = Array<number | null>;

export interface EscapeOption {
  /** ≤15 字短促俏皮选项 */
  text: string;
  /** ≤18 字战况播报 */
  note: string;
  /** 隐蔽值实时增减 */
  stealth: number;
  /** 推进度实时增减 */
  progress: number;
  /** 作死度：前 3 幕累计达到阈值触发 17:58 被抓回工位彩蛋 */
  risk: number;
  tags: Partial<Record<TagId, number>>;
}

export interface EscapeScene {
  time: string;
  code: string;
  title: string;
  prompt: string;
  tag: string;
  options: [EscapeOption, EscapeOption, EscapeOption];
}

export interface EscapeResult {
  id: EndingId;
  model: string;
  title: string;
  en: string;
  /** 一句逃生战报 */
  report: string;
  /** 你的周五脱身绝技 */
  skill: string;
  /** 今晚放飞建议 */
  tonight: string;
  /** 相对 18:00:00 的打卡秒数偏移 */
  stampOffset: number;
}

export interface EscapeLive {
  stealth: number;
  progress: number;
  answered: number;
  risk: number;
  clock: string;
}

export interface EscapeScore {
  picks: EscapePicks;
  caught: boolean;
  caughtAt: number | null;
  ending: EscapeResult;
  stealth: number;
  progress: number;
  clockOut: string;
  serial: string;
  tags: Record<TagId, number>;
}

export const OPTION_COUNT = 3;
export const SCENE_COUNT = 5;
export const START_STEALTH = 40;
export const EARLY_FAIL_AFTER = 3;
export const EARLY_FAIL_THRESHOLD = 4;
export const CAUGHT_STAMP = '20:47:12 加班惨案';

export const CLOCKS = ['17:55', '17:56', '17:57', '17:58', '17:59', '18:00'] as const;

export const RESULT_ORDER: EndingId[] = ['stealth', 'craft', 'drama', 'clutch', 'caught'];

export const ESCAPE_SCIENCE_NOTE =
  '参考组织心理学「工作心理脱离理论」（Psychological Detachment from Work, Sonnentag）与准点收尾边界策略：下班前把交接说清、把心理开关合上，工作才不会跟着回家。本测试仅为趣味框架，不作为医学或专业心理诊疗参考。';

export const ESCAPE_RESULT_SCIENCE =
  '依据：工作心理脱离理论（Sonnentag）· 准点收尾与心理 detach 边界策略 · 3⁵ = 243 条逃生路径 · 仅供娱乐与自我觉察';

export const ESCAPE_CAPTION_HASHTAGS = '#周五下班 #准点逃生 #职场生存 #工位研究所';
export const ESCAPE_SHARE_URL = 'https://wanqing.wang/office-lab/friday-escape/';

export const SCENES: EscapeScene[] = [
  {
    time: '17:55',
    code: 'EXIT 1755',
    tag: '收包现场',
    title: '邻座喊「顺手帮看个表」',
    prompt: '包已拉上拉链，邻座突然抬头喊你？',
    options: [
      {
        text: '发我邮箱明早看',
        note: '拉链没松，漂亮',
        stealth: 12,
        progress: 18,
        risk: 0,
        tags: { craft: 2, clutch: 1 },
      },
      {
        text: '就一眼，我看看',
        note: '一眼变一小时',
        stealth: -12,
        progress: 8,
        risk: 2,
        tags: { drama: 2 },
      },
      {
        text: '我 18:00 后在线',
        note: '温柔挂上挡箭牌',
        stealth: 14,
        progress: 16,
        risk: 0,
        tags: { stealth: 2, craft: 1 },
      },
    ],
  },
  {
    time: '17:56',
    code: 'EXIT 1756',
    tag: '走廊拐角',
    title: '迎面撞上老板',
    prompt: '走廊拐角迎面遇见老板，他笑着开口？',
    options: [
      {
        text: '您先走我回工位',
        note: '被点名复盘三分钟',
        stealth: -10,
        progress: 8,
        risk: 2,
        tags: { drama: 2 },
      },
      {
        text: '点头说辛苦啦',
        note: '擦肩而过零接触',
        stealth: 14,
        progress: 18,
        risk: 0,
        tags: { stealth: 2, clutch: 1 },
      },
      {
        text: '顺嘴汇报句进度',
        note: '老板满意，放行',
        stealth: 2,
        progress: 14,
        risk: 1,
        tags: { craft: 2 },
      },
    ],
  },
  {
    time: '17:57',
    code: 'EXIT 1757',
    tag: '消息弹窗',
    title: '「发一版下周思路」',
    prompt: '手机弹出「发一版下周思路」，怎么回？',
    options: [
      {
        text: '收到，马上发',
        note: '工位已锁定，完蛋',
        stealth: -14,
        progress: 6,
        risk: 2,
        tags: { drama: 2 },
      },
      {
        text: '周一上午 10 点给您',
        note: '把周五还给自己',
        stealth: 12,
        progress: 18,
        risk: 0,
        tags: { craft: 2, stealth: 1 },
      },
      {
        text: '静音揣回兜里',
        note: '已读？不存在的',
        stealth: 16,
        progress: 16,
        risk: 0,
        tags: { stealth: 2, clutch: 1 },
      },
    ],
  },
  {
    time: '17:58',
    code: 'EXIT 1758',
    tag: '电梯口',
    title: '撞见爱聊天的总监',
    prompt: '电梯门开了，爱聊天的总监也在里面？',
    options: [
      {
        text: '装的，手机没电了',
        note: '假装回消息，稳',
        stealth: 14,
        progress: 18,
        risk: 0,
        tags: { stealth: 2, clutch: 1 },
      },
      {
        text: '聊两句季度大计',
        note: '电梯变小型会议室',
        stealth: -12,
        progress: 12,
        risk: 0,
        tags: { drama: 2, craft: 1 },
      },
      {
        text: '按 B1 走楼梯绕行',
        note: '绕路也算撤退',
        stealth: 8,
        progress: 14,
        risk: 0,
        tags: { craft: 2, clutch: 1 },
      },
    ],
  },
  {
    time: '17:59',
    code: 'EXIT 1759',
    tag: '闸机口',
    title: '最后 10 秒，冲不冲',
    prompt: '闸机只剩 10 秒，工牌还在手上？',
    options: [
      {
        text: '刷卡、不回头',
        note: '闸机滴一声，自由',
        stealth: 12,
        progress: 20,
        risk: 0,
        tags: { stealth: 2, clutch: 1 },
      },
      {
        text: '回头补句辛苦啦',
        note: '体面，但慢了半拍',
        stealth: -4,
        progress: 16,
        risk: 0,
        tags: { craft: 2, drama: 1 },
      },
      {
        text: '卡点冲刺 18:00',
        note: '压哨过关，喘——',
        stealth: 6,
        progress: 22,
        risk: 0,
        tags: { clutch: 3 },
      },
    ],
  },
];

export const RESULTS: EscapeResult[] = [
  {
    id: 'stealth',
    model: 'FE-14-01',
    title: '丝滑隐身战神',
    en: 'SILENT EXIT',
    report: '17:59 人间蒸发，工位只剩一把椅子。',
    skill: '17:55 前收好包、关掉提醒，用「周一上午回复」把新需求轻轻挡在下班之后。',
    tonight: '今晚不回消息，先去吃那家排了很久的店。',
    stampOffset: -8,
  },
  {
    id: 'craft',
    model: 'FE-14-02',
    title: '体面收尾大师',
    en: 'CLEAN HANDOFF',
    report: '活儿收得漂亮，老板还以为你自愿多留了一分钟。',
    skill: '下班前留 3 分钟写「今日已交付 / 下周一第一件事」，交接清楚就不容易被临时抓壮丁。',
    tonight: '顺手给自己买杯喜欢的，周五晚值得一点仪式感。',
    stampOffset: 2,
  },
  {
    id: 'drama',
    model: 'FE-14-03',
    title: '影帝级演技撤退',
    en: 'SMILE & SLIP',
    report: '全程微笑点头，其实灵魂已经在闸机外。',
    skill: '被临时搭话时用「我手上有个 18:00 的死线」脱身，语气诚恳、脚步别停。',
    tonight: '到家先换双舒服的鞋，把「营业模式」正式关机。',
    stampOffset: 14,
  },
  {
    id: 'clutch',
    model: 'FE-14-04',
    title: '极限压哨卡点王',
    en: 'LAST SECOND',
    report: '闸机滴一声和 18:00 同帧，心跳比电梯还快。',
    skill: '提前把工牌握在手里、包拉链拉好，留 2 分钟物理缓冲，压哨才不会翻车。',
    tonight: '今晚什么都不用赶，慢慢走回家吹吹风。',
    stampOffset: 0,
  },
  {
    id: 'caught',
    model: 'FE-14-05',
    title: '17:58 被抓回工位烈士',
    en: 'CAUGHT AT 17:58',
    report: '「就一眼」看了 169 分钟，周五把你留在了工位。',
    skill: '17:55 后别接「顺手」「马上」「就一句」，统一换成「周一上午 first thing」当挡箭牌。',
    tonight: '今晚照样值得好好吃一顿，被抓回工位不是你的错。',
    stampOffset: 0,
  },
];

export function getResult(id: EndingId): EscapeResult {
  const found = RESULTS.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown ending: ${id}`);
  return found;
}

export function getScene(index: number): EscapeScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown scene: ${index}`);
  return found;
}

export function sanitizePick(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(OPTION_COUNT - 1, Math.max(0, Math.trunc(value)));
}

export function clampStat(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** 按已作答前缀实时结算隐蔽值 / 推进度 / 作死度；返回上一题时自动回滚 */
export function liveForChoices(choices: EscapeChoices, limit: number): EscapeLive {
  let stealthDelta = 0;
  let progressDelta = 0;
  let risk = 0;
  let answered = 0;

  for (let i = 0; i < Math.min(limit, SCENE_COUNT); i += 1) {
    const pick = choices[i];
    if (pick === null || pick === undefined) continue;
    const option = SCENES[i]?.options[sanitizePick(pick)];
    if (!option) continue;
    answered += 1;
    stealthDelta += option.stealth;
    progressDelta += option.progress;
    if (i < EARLY_FAIL_AFTER) risk += option.risk;
  }

  return {
    stealth: clampStat(START_STEALTH + stealthDelta),
    progress: clampStat(progressDelta),
    answered,
    risk,
    clock: CLOCKS[Math.min(answered, SCENE_COUNT)],
  };
}

/** 前 3 幕作死度达到阈值 → 17:58 逃生失败提前彩蛋 */
export function isEarlyCaught(choices: EscapeChoices): boolean {
  const live = liveForChoices(choices, EARLY_FAIL_AFTER);
  return live.answered >= EARLY_FAIL_AFTER && live.risk >= EARLY_FAIL_THRESHOLD;
}

/**
 * 被抓后「时间倒流」应落在哪一幕：
 * 清空该幕及之后的选择后，前序作死度必须低于阈值，保证改选安全项就能真正脱身，
 * 不会出现「只改 17:57 却还是被同一条规则抓回去」的死循环。
 */
export function rewindTargetFor(choices: EscapeChoices): number {
  let target = EARLY_FAIL_AFTER - 1;
  while (target > 0 && liveForChoices(choices, target).risk >= EARLY_FAIL_THRESHOLD) {
    target -= 1;
  }
  return target;
}

/** 243 条路径的确定性流水号 */
export function serialForPicks(picks: EscapePicks): string {
  let code = 0;
  for (const pick of picks) code = code * OPTION_COUNT + sanitizePick(pick);
  return `FE14-${String(code + 1).padStart(4, '0')}`;
}

function hashPicks(picks: EscapePicks): number {
  return picks.reduce((sum, pick, index) => sum + (pick + 1) * (index + 3) * 17, 0);
}

export function formatClockOut(offset: number, seed = 0): string {
  const jitter = seed === 0 ? 0 : (((seed % 5) + 5) % 5) - 2;
  const total = 18 * 3600 + offset + jitter;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function emptyTags(): Record<TagId, number> {
  return { stealth: 0, craft: 0, drama: 0, clutch: 0 };
}

const TIE_ORDER: TagId[] = ['clutch', 'craft', 'stealth', 'drama'];

export function scoreEscape(picks: EscapePicks): EscapeScore {
  const choices: EscapeChoices = [...picks];
  const seed = hashPicks(picks);
  const serial = serialForPicks(picks);
  const tags = emptyTags();

  for (let i = 0; i < SCENE_COUNT; i += 1) {
    const option = SCENES[i].options[sanitizePick(picks[i])];
    for (const key of Object.keys(tags) as TagId[]) {
      tags[key] += option.tags[key] ?? 0;
    }
  }

  // 17:58 提前被抓彩蛋：只结算前 3 幕，后 2 幕选择不影响失败战报
  if (isEarlyCaught(choices)) {
    const live3 = liveForChoices(choices, EARLY_FAIL_AFTER);
    return {
      picks: [...picks] as EscapePicks,
      caught: true,
      caughtAt: EARLY_FAIL_AFTER,
      ending: getResult('caught'),
      stealth: live3.stealth,
      progress: live3.progress,
      clockOut: CAUGHT_STAMP,
      serial,
      tags,
    };
  }

  const live = liveForChoices(choices, SCENE_COUNT);
  // 结局权重：标签分 + 实时状态修正（隐身高→隐身战神；体面收尾→收尾大师；
  // 隐蔽值低→影帝级演技撤退；推进度压线→极限压哨卡点王）
  const weighted: Record<TagId, number> = {
    stealth: tags.stealth + Math.round(live.stealth / 30),
    craft: tags.craft + Math.round(live.progress / 50),
    drama: tags.drama + 2 * Math.round((100 - live.stealth) / 20),
    clutch: tags.clutch + 2 * (live.progress >= 85 ? 3 : live.progress >= 75 ? 1 : 0),
  };

  let best: TagId = TIE_ORDER[0];
  for (const key of TIE_ORDER) {
    if (weighted[key] > weighted[best]) best = key;
  }

  const ending = getResult(best);
  return {
    picks: [...picks] as EscapePicks,
    caught: false,
    caughtAt: null,
    ending,
    stealth: live.stealth,
    progress: live.progress,
    clockOut: formatClockOut(ending.stampOffset, seed),
    serial,
    tags,
  };
}
