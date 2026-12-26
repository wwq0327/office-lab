/**
 * 《周一早晨开机体检》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 昼夜节律（Circadian Rhythm）与周末社会时差（Social Jetlag）：
 *   周末作息后移，周一早晨相当于给身体来了一次「跨时区倒时差」。
 * - 早晨认知唤醒模型：睡眠惯性（Sleep Inertia）、咖啡因依赖、情绪预热、专注启动。
 * - 5 幕周一早高峰（07:30 闹钟 / 08:15 通勤 / 09:00 工位开机 / 09:30 第一口冰美式 / 10:00 早会点名）
 *   × 4 个短促选项 = 4⁵ 共 1024 条路径。
 * - 开机评分从 40 分起步，每幕按选择增减（0–100 夹取），按落点分成 5 档开机状态：
 *   ≥70 3 秒秒开固态人 / 56–69 咖啡驱动热启动 / 44–55 蓝屏边缘慢开机 /
 *   30–43 灵魂仍在周日体 / ≤29 物理到岗离线机。
 * - 四维 POST 自检读数（睡眠惯性 / 咖啡因依赖 / 情绪预热 / 专注启动）：
 *   每个选项在四维上各给 0–4 分，5 幕累加后按各维可达满分线换算成 0–100 读数。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type VibeId = 'ssd' | 'coffee' | 'bluescreen' | 'sunday' | 'offline';

export type VibeDimKey = 'inertia' | 'caffeine' | 'warmup' | 'focus';

export type VibeSceneKey = 'alarm' | 'commute' | 'desk' | 'coffee' | 'meeting';

export type VibePicks = [number, number, number, number, number];
export type VibeChoices = Array<number | null>;

export interface VibeOption {
  /** 选项文案，≤ 15 字 */
  text: string;
  /** 选完闪现的短评，≤ 18 字，可点击跳过 */
  note: string;
  /** 对开机评分的增减（可为负） */
  delta: number;
  /** 四维 POST 自检读数（每维 0–4） */
  dims: Record<VibeDimKey, number>;
}

export interface VibeScene {
  key: VibeSceneKey;
  /** 场景编号，如 POST 01 · 07:30 闹钟 */
  code: string;
  /** 场景短标签 */
  tag: string;
  /** 这一幕主要照见哪一维 */
  dimFocus: VibeDimKey;
  title: string;
  prompt: string;
  options: [VibeOption, VibeOption, VibeOption, VibeOption];
}

export interface Vibe {
  id: VibeId;
  model: string;
  title: string;
  en: string;
  /** 开机自检判词（一句高梗自嘲，适合发朋友圈） */
  verdict: string;
  /** 本周幸运摸鱼提示 */
  luckySlack: string;
  /** 开机状态徽标文案 */
  postCode: string;
}

export interface VibeDims {
  inertia: number;
  caffeine: number;
  warmup: number;
  focus: number;
}

export interface VibeLive {
  score: number;
  answered: number;
  dims: VibeDims;
}

export interface VibeScore {
  picks: VibePicks;
  vibe: Vibe;
  vibeId: VibeId;
  score: number;
  dims: VibeDims;
  serial: string;
}

export const OPTION_COUNT = 4;
export const SCENE_COUNT = 5;
export const START_SCORE = 40;
export const DIM_MAX = 4;

export const DISCLAIMER = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const MONDAY_SCIENCE_NOTE =
  '参考昼夜节律与周末社会时差（Social Jetlag）及早晨认知唤醒模型：周一早晨的身体像一台还没完成自检的旧电脑——睡眠惯性没退、咖啡因还没接上、情绪没预热、专注没启动。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const MONDAY_RESULT_SCIENCE =
  '依据：昼夜节律 · 周末社会时差（Social Jetlag）· 早晨认知唤醒模型（睡眠惯性 / 咖啡因依赖 / 情绪预热 / 专注启动）· 5 幕周一早高峰 × 4 个选项 = 4⁵ 共 1024 条路径 · 仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const MONDAY_CAPTION_HASHTAGS = '#周一早晨 #打工人开机 #周一综合症 #工位研究所';
export const MONDAY_SHARE_URL = 'https://wanqing.wang/office-lab/monday-vibe/';
export const MONDAY_BRAND_SHORT_URL = 'wanqing.wang/office-lab';
export const MONDAY_BRAND_LINE = '工位研究所 · 周一早晨开机体检 · 第 18 号';

export const DIM_LABELS: Record<VibeDimKey, string> = {
  inertia: '睡眠惯性',
  caffeine: '咖啡因依赖',
  warmup: '情绪预热',
  focus: '专注启动',
};

export const DIM_KEYS: VibeDimKey[] = ['inertia', 'caffeine', 'warmup', 'focus'];

export const VIBE_ORDER: VibeId[] = ['ssd', 'coffee', 'bluescreen', 'sunday', 'offline'];

export const SCENES: VibeScene[] = [
  {
    key: 'alarm',
    code: 'POST 01 · 07:30 闹钟',
    tag: '闹钟',
    dimFocus: 'inertia',
    title: '闹钟第一次响',
    prompt: '07:30，周一闹钟响了第一遍。',
    options: [
      {
        text: '秒弹起来，先喊一句开机',
        note: '身体和脑子一起热启动',
        delta: 16,
        dims: { inertia: 0, caffeine: 1, warmup: 4, focus: 3 },
      },
      {
        text: '再眯五分钟，就五分钟',
        note: '五分钟后，是另一个世界',
        delta: -12,
        dims: { inertia: 4, caffeine: 0, warmup: 0, focus: 0 },
      },
      {
        text: '躺着刷十分钟手机醒神',
        note: '刷的是手机，醒的是焦虑',
        delta: -2,
        dims: { inertia: 3, caffeine: 0, warmup: 1, focus: 0 },
      },
      {
        text: '关掉闹钟，靠意志坐起来',
        note: '靠一口气完成物理开机',
        delta: 8,
        dims: { inertia: 2, caffeine: 1, warmup: 2, focus: 2 },
      },
    ],
  },
  {
    key: 'commute',
    code: 'POST 02 · 08:15 通勤',
    tag: '早高峰',
    dimFocus: 'warmup',
    title: '早高峰地铁进站',
    prompt: '08:15，地铁里挤成一张压缩饼干。',
    options: [
      {
        text: '戴耳机听歌，把脑子唤醒',
        note: '一首歌，就是开机音乐',
        delta: 12,
        dims: { inertia: 1, caffeine: 0, warmup: 4, focus: 2 },
      },
      {
        text: '闭眼补觉，坐过站也不管',
        note: '补的是觉，丢的是全勤',
        delta: -8,
        dims: { inertia: 4, caffeine: 0, warmup: 0, focus: 0 },
      },
      {
        text: '刷工作群，提前进入状态',
        note: '活还没来，心先上岗了',
        delta: 6,
        dims: { inertia: 1, caffeine: 1, warmup: 1, focus: 3 },
      },
      {
        text: '盯车窗发呆，灵魂出窍',
        note: '肉身在车厢，灵魂在放假',
        delta: -12,
        dims: { inertia: 3, caffeine: 0, warmup: 0, focus: 0 },
      },
    ],
  },
  {
    key: 'desk',
    code: 'POST 03 · 09:00 工位',
    tag: '开机键',
    dimFocus: 'focus',
    title: '按下主机开机键',
    prompt: '09:00，按下开机键，风扇先叹了口气。',
    options: [
      {
        text: '先列今日三件大事再开工',
        note: '清单写完，系统就绪',
        delta: 16,
        dims: { inertia: 0, caffeine: 1, warmup: 2, focus: 4 },
      },
      {
        text: '先打开十个网页再说',
        note: '标签页越多，脑子越乱',
        delta: -8,
        dims: { inertia: 2, caffeine: 0, warmup: 1, focus: 0 },
      },
      {
        text: '先擦桌子摆好水杯',
        note: '工位干净，开机就顺',
        delta: 8,
        dims: { inertia: 1, caffeine: 0, warmup: 3, focus: 2 },
      },
      {
        text: '对着密码框发了三分钟呆',
        note: '密码没忘，是脑子没来',
        delta: -12,
        dims: { inertia: 4, caffeine: 0, warmup: 0, focus: 0 },
      },
    ],
  },
  {
    key: 'coffee',
    code: 'POST 04 · 09:30 冰美式',
    tag: '冰美式',
    dimFocus: 'caffeine',
    title: '今天第一口冰美式',
    prompt: '09:30，冰美式下肚，大脑开始加载。',
    options: [
      {
        text: '一口闷半杯，直接超频',
        note: '咖啡因拉满，心跳也上线',
        delta: 10,
        dims: { inertia: 1, caffeine: 4, warmup: 1, focus: 2 },
      },
      {
        text: '小口慢喝，配着早餐刚好',
        note: '慢慢来，才是长久续航',
        delta: 16,
        dims: { inertia: 0, caffeine: 2, warmup: 3, focus: 3 },
      },
      {
        text: '不喝咖啡，灌一杯温水',
        note: '温水派，主打一个温启动',
        delta: 8,
        dims: { inertia: 1, caffeine: 0, warmup: 2, focus: 1 },
      },
      {
        text: '连喝两杯还是困到点头',
        note: '咖啡尽力了，困意赢了',
        delta: -12,
        dims: { inertia: 4, caffeine: 4, warmup: 0, focus: 0 },
      },
    ],
  },
  {
    key: 'meeting',
    code: 'POST 05 · 10:00 早会',
    tag: '早会点名',
    dimFocus: 'focus',
    title: '周一早会挨个点名',
    prompt: '10:00，老板点名，轮到你发言。',
    options: [
      {
        text: '三句话讲清进度，稳住全场',
        note: '准备到位，一开口就开机',
        delta: 16,
        dims: { inertia: 0, caffeine: 1, warmup: 3, focus: 4 },
      },
      {
        text: '声音洪亮，内容只有「好的」',
        note: '气势满分，内容加载中',
        delta: 6,
        dims: { inertia: 1, caffeine: 1, warmup: 3, focus: 1 },
      },
      {
        text: '脑子一空，当场卡壳三秒',
        note: '越急越空白，先深呼吸',
        delta: -8,
        dims: { inertia: 3, caffeine: 1, warmup: 0, focus: 0 },
      },
      {
        text: '假装网络卡顿，晚点再答',
        note: '网没卡，是你还没上线',
        delta: -12,
        dims: { inertia: 3, caffeine: 0, warmup: 0, focus: 1 },
      },
    ],
  },
];

export const VIBES: Vibe[] = [
  {
    id: 'ssd',
    model: 'MV-18-01',
    title: '3 秒秒开固态人',
    en: 'INSTANT SSD BOOT',
    verdict: '别人还在输密码，你已经把周一的活干完一半。',
    luckySlack: '本周幸运摸鱼：周三 15:10 去楼下买杯热饮，没人会发现。',
    postCode: 'POST OK · 3s BOOT',
  },
  {
    id: 'coffee',
    model: 'MV-18-02',
    title: '咖啡驱动热启动',
    en: 'COFFEE-POWERED BOOT',
    verdict: '系统没坏，只是需要一杯冰美式当启动电源。',
    luckySlack: '本周幸运摸鱼：周四午休多睡 15 分钟，下午反而更快。',
    postCode: 'POST OK · NEED COFFEE',
  },
  {
    id: 'bluescreen',
    model: 'MV-18-03',
    title: '蓝屏边缘慢开机',
    en: 'BSOD-ADJACENT',
    verdict: '开机八分钟，重启三次，今天也在努力稳定运行。',
    luckySlack: '本周幸运摸鱼：周二上午假装跑数据，安静放空 10 分钟。',
    postCode: 'POST WARN · SLOW BOOT',
  },
  {
    id: 'sunday',
    model: 'MV-18-04',
    title: '灵魂仍在周日体',
    en: 'SOUL STILL ON SUNDAY',
    verdict: '人在周一，魂还堵在周日被窝里，先让身体替你签个到。',
    luckySlack: '本周幸运摸鱼：周一午饭多磨蹭 10 分钟，先把魂叫回来。',
    postCode: 'POST WARN · SOUL LAGGING',
  },
  {
    id: 'offline',
    model: 'MV-18-05',
    title: '物理到岗离线机',
    en: 'BODY ONLINE, SOUL OFFLINE',
    verdict: '人已到工位，服务器显示离线：没关系，低电量也能过完今天。',
    luckySlack: '本周幸运摸鱼：周五 16:40 去接杯水，顺便等下班。',
    postCode: 'POST LOW POWER · OFFLINE',
  },
];

const VIBE_MAP: Record<VibeId, Vibe> = Object.fromEntries(
  VIBES.map((vibe) => [vibe.id, vibe]),
) as Record<VibeId, Vibe>;

const SCENE_MAP: Record<VibeSceneKey, VibeScene> = Object.fromEntries(
  SCENES.map((scene) => [scene.key, scene]),
) as Record<VibeSceneKey, VibeScene>;

export function getVibe(id: VibeId): Vibe {
  const found = VIBE_MAP[id];
  if (!found) throw new Error(`Unknown monday-vibe state: ${id}`);
  return found;
}

export function getSceneByKey(key: VibeSceneKey): VibeScene {
  const found = SCENE_MAP[key];
  if (!found) throw new Error(`Unknown monday-vibe scene: ${key}`);
  return found;
}

export function getScene(index: number): VibeScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown monday-vibe scene index: ${index}`);
  return found;
}

export function sanitizePick(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(OPTION_COUNT - 1, Math.max(0, Math.trunc(value)));
}

export function clampScore(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** 5 档开机状态的评分区间（含端点），5 档无缝覆盖 0–100 */
export const VIBE_BANDS: Record<VibeId, { min: number; max: number }> = {
  ssd: { min: 70, max: 100 },
  coffee: { min: 56, max: 69 },
  bluescreen: { min: 44, max: 55 },
  sunday: { min: 30, max: 43 },
  offline: { min: 0, max: 29 },
};

export function vibeForScore(score: number): VibeId {
  const v = clampScore(score);
  if (v >= VIBE_BANDS.ssd.min) return 'ssd';
  if (v >= VIBE_BANDS.coffee.min) return 'coffee';
  if (v >= VIBE_BANDS.bluescreen.min) return 'bluescreen';
  if (v >= VIBE_BANDS.sunday.min) return 'sunday';
  return 'offline';
}

/** 顶部复古开机进度条 BOOTING MONDAY... 0% → 100%（按已作答幕数推进） */
export function bootProgressFor(answered: number): number {
  const done = Math.min(SCENE_COUNT, Math.max(0, Math.floor(answered)));
  return Math.round((done / SCENE_COUNT) * 100);
}

function emptyDims(): VibeDims {
  return { inertia: 0, caffeine: 0, warmup: 0, focus: 0 };
}

/** 四维各维满分线：5 幕里每幕取该维最高分再求和 */
export const DIM_CEILINGS: Record<VibeDimKey, number> = DIM_KEYS.reduce(
  (acc, key) => {
    acc[key] = SCENES.reduce(
      (sum, scene) => sum + Math.max(...scene.options.map((option) => option.dims[key])),
      0,
    );
    return acc;
  },
  { inertia: 0, caffeine: 0, warmup: 0, focus: 0 } as Record<VibeDimKey, number>,
);

/** 四维原始分换算成 0–100 读数（按各维可达满分线归一） */
export function dimsPercent(dims: VibeDims): Record<VibeDimKey, number> {
  const out = {} as Record<VibeDimKey, number>;
  for (const key of DIM_KEYS) {
    const ceiling = DIM_CEILINGS[key] || 1;
    out[key] = Math.min(100, Math.max(0, Math.round((dims[key] / ceiling) * 100)));
  }
  return out;
}

/** 按已作答前缀实时结算开机评分与四维；返回上一题时自动回滚 */
export function liveForChoices(choices: VibeChoices, limit: number): VibeLive {
  let deltaSum = 0;
  let answered = 0;
  const dims = emptyDims();

  for (let i = 0; i < Math.min(limit, SCENE_COUNT); i += 1) {
    const pick = choices[i];
    if (pick === null || pick === undefined) continue;
    const option = SCENES[i]?.options[sanitizePick(pick)];
    if (!option) continue;
    answered += 1;
    deltaSum += option.delta;
    for (const key of DIM_KEYS) dims[key] += option.dims[key];
  }

  return {
    score: clampScore(START_SCORE + deltaSum),
    answered,
    dims,
  };
}

/** 1024 条路径的确定性流水号：MV18-0001 – MV18-1024 */
export function serialForPicks(picks: VibePicks): string {
  let code = 0;
  for (const pick of picks) code = code * OPTION_COUNT + sanitizePick(pick);
  return `MV18-${String(code + 1).padStart(4, '0')}`;
}

export function scoreMondayVibe(picks: VibePicks): VibeScore {
  const clean = picks.map(sanitizePick) as VibePicks;
  const live = liveForChoices(clean, SCENE_COUNT);
  const vibeId = vibeForScore(live.score);
  return {
    picks: clean,
    vibe: getVibe(vibeId),
    vibeId,
    score: live.score,
    dims: live.dims,
    serial: serialForPicks(clean),
  };
}

/* ==========================================================================
   稀有度占比：穷举 4⁵ = 1024 条路径实时统计，保证与校验脚本一致
   ========================================================================== */

let rarityCache: Record<VibeId, number> | null = null;

export function rarityCounts(): Record<VibeId, number> {
  if (rarityCache) return rarityCache;
  const counts = Object.fromEntries(VIBE_ORDER.map((id) => [id, 0])) as Record<VibeId, number>;
  for (let code = 0; code < OPTION_COUNT ** SCENE_COUNT; code += 1) {
    let rest = code;
    const picks = [0, 0, 0, 0, 0];
    for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
      picks[i] = rest % OPTION_COUNT;
      rest = Math.floor(rest / OPTION_COUNT);
    }
    counts[vibeForScore(liveForChoices(picks, SCENE_COUNT).score)] += 1;
  }
  rarityCache = counts;
  return counts;
}

/** 某一开机状态在全部路径中的占比（%，保留 1 位小数） */
export function rarityPercent(id: VibeId): number {
  const total = OPTION_COUNT ** SCENE_COUNT;
  return Math.round((rarityCounts()[id] / total) * 1000) / 10;
}

export function formatRarity(id: VibeId): string {
  return `约 ${rarityPercent(id).toFixed(1)}% 同类`;
}

/* ==========================================================================
   双人开机合拍（纯前端）：15 组两两组合（含同型）
   ========================================================================== */

export type MatchLabel = '天生同频' | '顺手搭子' | '需要磨合' | '互相拖慢';

export function matchLabelFor(score: number): MatchLabel {
  if (score >= 88) return '天生同频';
  if (score >= 78) return '顺手搭子';
  if (score >= 64) return '需要磨合';
  return '互相拖慢';
}

export interface DuoMatchSeed {
  a: VibeId;
  b: VibeId;
  /** 双人开机默契度 %（40–96） */
  score: number;
  /** 一句神评两人周一早晨画面 */
  comment: string;
  /** 1 条双人开机默契提示 */
  tip: string;
}

export interface DuoMatch extends DuoMatchSeed {
  label: MatchLabel;
}

export const DUO_MATCHES: DuoMatchSeed[] = [
  {
    a: 'ssd',
    b: 'ssd',
    score: 88,
    comment: '双固态组合：周一 9 点整，你俩已经干完半天活。',
    tip: '都别抢着把对方的活也干了，留一点给同事表现。',
  },
  {
    a: 'ssd',
    b: 'coffee',
    score: 94,
    comment: '固态配咖啡：一个秒开，一个续命，周一上午直接拉满。',
    tip: '固态人别催太急，给咖啡伙伴留出接电源的 10 分钟。',
  },
  {
    a: 'ssd',
    b: 'bluescreen',
    score: 70,
    comment: '一个已经跑完，一个还在转圈，节奏差了三档。',
    tip: '把大任务拆成小步发过去，慢开机也能稳稳跟上。',
  },
  {
    a: 'ssd',
    b: 'sunday',
    score: 62,
    comment: '你已经在冲刺，TA 的魂还堵在周日的路上。',
    tip: '上午十点前别开会，先给周日灵魂一点缓冲时间。',
  },
  {
    a: 'ssd',
    b: 'offline',
    score: 48,
    comment: '一个秒开，一个无响应，像在跟空气开早会。',
    tip: '重要消息请发两遍，并配上一杯咖啡作为唤醒信号。',
  },
  {
    a: 'coffee',
    b: 'coffee',
    score: 90,
    comment: '双咖啡驱动：上午十点，工位飘着同一款美式香。',
    tip: '第二杯改喝温水，别让心跳替你们开会。',
  },
  {
    a: 'coffee',
    b: 'bluescreen',
    score: 86,
    comment: '咖啡配蓝屏：一杯下肚，卡住的进度条又能动了。',
    tip: '咖啡要趁热递，慢开机要提前十分钟启动。',
  },
  {
    a: 'coffee',
    b: 'sunday',
    score: 74,
    comment: '一个靠咖啡醒，一个靠咖啡续命，中午才真正同频。',
    tip: '早会前先碰个杯，把「周一综合症」聊成下酒菜。',
  },
  {
    a: 'coffee',
    b: 'offline',
    score: 58,
    comment: '你递上咖啡，TA 抿一口，然后继续离线。',
    tip: '别替离线机回消息，先确认 TA 今天到底上不上线。',
  },
  {
    a: 'bluescreen',
    b: 'bluescreen',
    score: 84,
    comment: '双慢开机：你俩对视一眼，决定十点再正式上班。',
    tip: '一起列一张「今天只做三件事」清单，防止一起卡住。',
  },
  {
    a: 'bluescreen',
    b: 'sunday',
    score: 80,
    comment: '都还没完全醒，早会时互相递眼神打掩护。',
    tip: '轮流当那个先清醒的人，别一起在早会上神游。',
  },
  {
    a: 'bluescreen',
    b: 'offline',
    score: 68,
    comment: '一个慢半拍，一个没上线，急事最好别交给你俩。',
    tip: '约定一个「开机暗号」，看到暗号再一起加载。',
  },
  {
    a: 'sunday',
    b: 'sunday',
    score: 86,
    comment: '双周日灵魂：周一上午你俩负责把气氛过成周末。',
    tip: '午休一起去晒太阳，下午两点再集体魂归工位。',
  },
  {
    a: 'sunday',
    b: 'offline',
    score: 78,
    comment: '一个魂没回来，一个人没上线，工位照样坐得整整齐齐。',
    tip: '先别聊工作，互道一句「早」就算今日开机成功。',
  },
  {
    a: 'offline',
    b: 'offline',
    score: 88,
    comment: '双离线机：人都在，网都断，群里永远慢半拍回复。',
    tip: '互相提醒先回一句「收到」，别让对方以为你俩失联。',
  },
];

function pairKey(x: VibeId, y: VibeId): string {
  const ix = VIBE_ORDER.indexOf(x);
  const iy = VIBE_ORDER.indexOf(y);
  return ix <= iy ? `${x}|${y}` : `${y}|${x}`;
}

const MATCH_MAP: Record<string, DuoMatchSeed> = Object.fromEntries(
  DUO_MATCHES.map((item) => {
    const ix = VIBE_ORDER.indexOf(item.a);
    const iy = VIBE_ORDER.indexOf(item.b);
    const canonical = ix <= iy ? item : { ...item, a: item.b, b: item.a };
    return [pairKey(item.a, item.b), canonical];
  }),
);

/** 查询两人（含同型）的双人开机合拍，顺序无关 */
export function getDuoMatch(x: VibeId, y: VibeId): DuoMatch {
  const seed = MATCH_MAP[pairKey(x, y)];
  if (!seed) throw new Error(`Unknown monday-vibe duo: ${x} × ${y}`);
  return { ...seed, label: matchLabelFor(seed.score) };
}

export interface BuddyRead {
  vibe: Vibe;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

function crossDuo(id: VibeId): DuoMatch[] {
  return DUO_MATCHES.filter(
    (item) => (item.a === id && item.b !== id) || (item.b === id && item.a !== id),
  ).map((item) => ({ ...item, label: matchLabelFor(item.score) }));
}

/** 天选开机搭子：跨类型里默契度最高的一位 */
export function buddyFor(id: VibeId): BuddyRead {
  const list = crossDuo(id).sort((p, q) => q.score - p.score);
  const best = list[0];
  if (!best) throw new Error(`No buddy for ${id}`);
  const other = best.a === id ? best.b : best.a;
  return { vibe: getVibe(other), score: best.score, label: best.label, comment: best.comment, tip: best.tip };
}

/** 周一磨人天敌：跨类型里默契度最低的一位 */
export function rivalFor(id: VibeId): BuddyRead {
  const list = crossDuo(id).sort((p, q) => p.score - q.score);
  const worst = list[0];
  if (!worst) throw new Error(`No rival for ${id}`);
  const other = worst.a === id ? worst.b : worst.a;
  return { vibe: getVibe(other), score: worst.score, label: worst.label, comment: worst.comment, tip: worst.tip };
}

/* ==========================================================================
   ?from= 邀请链接与配文
   ========================================================================== */

export function parseFromVibe(raw: string | null | undefined): VibeId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (VIBE_ORDER as string[]).includes(value) ? (value as VibeId) : null;
}

/** 拼接邀请链接，自动兼容 GitHub Pages 子路径（BASE_PATH=/office-lab） */
export function buildInviteUrl(origin: string, basePath: string, vibeId: VibeId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/monday-vibe/?from=${vibeId}`;
}

export interface MondayDuoPayload {
  other: Vibe;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

export interface MondayCaptionInput {
  score: VibeScore;
  duo?: MondayDuoPayload | null;
}

export function buildMondayVibeCaption(input: MondayCaptionInput): string {
  const { score, duo } = input;
  const pct = dimsPercent(score.dims);
  const buddy = buddyFor(score.vibeId);
  const lines = [
    `【周一早晨开机体检】我的周一开机评分是 ${score.score} / 100，开机状态是「${score.vibe.title}」——${score.vibe.verdict}`,
    `POST 自检：${DIM_LABELS.inertia} ${pct.inertia} / ${DIM_LABELS.caffeine} ${pct.caffeine} / ${DIM_LABELS.warmup} ${pct.warmup} / ${DIM_LABELS.focus} ${pct.focus} · 流水号 ${score.serial} · ${formatRarity(score.vibeId)}`,
    `本周幸运摸鱼提示：${score.vibe.luckySlack.replace(/^本周幸运摸鱼：/, '')}`,
    `天选开机搭子：${buddy.vibe.title}（合拍默契 ${buddy.score}% · ${buddy.label}）`,
  ];
  if (duo) {
    lines.push(`双人开机合拍：我和「${duo.other.title}」的默契度 ${duo.score}%（${duo.label}）——${duo.comment}`);
  }
  lines.push(
    `工位研究所 · 第 18 号《周一早晨开机体检》，来测你的周一开机速度 👉 ${MONDAY_SHARE_URL}`,
    MONDAY_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}