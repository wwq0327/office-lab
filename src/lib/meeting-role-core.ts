/**
 * 《会议室存活角色图鉴》核心数据与计分 —— 第 21 号 · 社交搭子
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 科学依据（趣味化参考）：
 * - 管理学经典的贝尔宾团队角色理论（Belbin Team Roles 轻量职场版）：
 *   一个能跑起来的团队，既需要定调推进的人，也需要记录、配合与收口的人。
 * - 5 幕冗长拉齐会实景推演（00:15:00 → 00:45:00 → 01:20:00 → 01:55:00 → 02:30:00）
 *   × 每幕 4 个超真实会议反应 = 4⁵ 共 1024 条路径。
 * - 每个选项给主角色 +2 分、副角色 +1 分；总分最高的角色即你的会议存活角色，
 *   同分时按 closer → space → note → ice → nod 优先级判定，让五档分布保持均衡。
 * - 「会议存活率」40% 起步，每幕按所选反应的存活值（1–4，合计满分 20）结算，最高 100%。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type RoleId = 'nod' | 'ice' | 'note' | 'space' | 'closer';

export type MeetingSceneKey = 'called' | 'slide48' | 'offtopic' | 'anyone' | 'lunch';

export type MeetingPicks = [number, number, number, number, number];
export type MeetingChoices = Array<number | null>;

export interface MeetingOption {
  /** 选项文案，≤ 15 字 */
  text: string;
  /** 选完闪现的短评，≤ 18 字，可点击跳过 */
  note: string;
  /** 主角色：+2 分 */
  role: RoleId;
  /** 副角色：+1 分 */
  second: RoleId;
  /** 会议存活值：1–4，5 幕合计满分 20 */
  survival: 1 | 2 | 3 | 4;
}

export interface MeetingScene {
  key: MeetingSceneKey;
  /** 会议计时器时间：00:15:00 → 02:30:00 */
  clock: string;
  /** 场景编号，如 MEET 01 · 00:15:00 */
  code: string;
  /** 场景短标签 */
  tag: string;
  title: string;
  prompt: string;
  options: [MeetingOption, MeetingOption, MeetingOption, MeetingOption];
}

export interface MeetingRole {
  id: RoleId;
  model: string;
  title: string;
  en: string;
  /** 贝尔宾团队角色轻量对应 */
  belbin: string;
  /** 口头禅 / 招牌动作 */
  signature: string;
  /** 席位判词 */
  verdict: string;
  /** 拉齐会防困小锦囊 */
  tip: string;
  /** 席位编号徽标 */
  seatCode: string;
}

export interface RolePoints {
  nod: number;
  ice: number;
  note: number;
  space: number;
  closer: number;
}

export interface MeetingLive {
  answered: number;
  progress: number;
  survivalPoints: number;
  survivalRate: number;
  clock: string;
  leaderId: RoleId | null;
}

export interface MeetingScore {
  picks: MeetingPicks;
  points: RolePoints;
  roleId: RoleId;
  role: MeetingRole;
  /** 胜出角色得分（满分 15） */
  winningPoints: number;
  survivalPoints: number;
  survivalRate: number;
  survivalLabel: string;
  serial: string;
}

export const OPTION_COUNT = 4;
export const SCENE_COUNT = 5;
export const TOTAL_PATHS = OPTION_COUNT ** SCENE_COUNT;
export const MAX_SURVIVAL_POINTS = SCENE_COUNT * 4;
export const START_SURVIVAL = 40;

export const DISCLAIMER = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const MEETING_SCIENCE_NOTE =
  '科学依据：管理学经典的贝尔宾团队角色理论（Belbin Team Roles 轻量职场版）——一个能跑起来的团队，需要有人定调推进，也需要有人记录、配合和收口。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const MEETING_RESULT_SCIENCE =
  '参考贝尔宾团队角色理论（Belbin Team Roles 轻量职场版）· 5 幕冗长拉齐会实景推演 × 4 个会议反应 = 4⁵ 共 1024 条路径 · 会议不是熬时长，是角色各就各位 · 仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const MEETING_CAPTION_HASHTAGS = '#会议室生存指南 #拉齐会 #打工人开会 #工位研究所';
export const MEETING_SHARE_URL = 'https://wanqing.wang/office-lab/meeting-role/';
export const MEETING_BRAND_SHORT_URL = 'wanqing.wang/office-lab';
export const MEETING_BRAND_LINE = '工位研究所 · 会议纪要席位卡 · 第 21 号';

export const ROLE_ORDER: RoleId[] = ['nod', 'ice', 'note', 'space', 'closer'];

/** 同分时的判定优先级（让 1024 条路径的五档分布保持均衡） */
export const TIE_ORDER: RoleId[] = ['closer', 'space', 'note', 'ice', 'nod'];

export const SURVIVAL_CLOCKS = ['00:15:00', '00:45:00', '01:20:00', '01:55:00', '02:30:00'];

export const SCENES: MeetingScene[] = [
  {
    key: 'called',
    clock: '00:15:00',
    code: 'MEET 01 · 00:15:00',
    tag: '被点名发言',
    title: '老板突然点你名',
    prompt: '会刚开 15 分钟，老板抬头：“你这边有什么想法？”',
    options: [
      {
        text: '我先定个方向：三步走',
        note: '一开口，把跑偏的拉回来',
        role: 'ice',
        second: 'nod',
        survival: 4,
      },
      {
        text: '我先记一下，回头补充',
        note: '嘴上没词，笔记先顶上',
        role: 'note',
        second: 'ice',
        survival: 3,
      },
      {
        text: '对对对，我也这么觉得',
        note: '先点头，总不会出错',
        role: 'nod',
        second: 'closer',
        survival: 2,
      },
      {
        text: '啊？刚才说到哪了',
        note: '灵魂刚去楼下买咖啡',
        role: 'space',
        second: 'ice',
        survival: 1,
      },
    ],
  },
  {
    key: 'slide48',
    clock: '00:45:00',
    code: 'MEET 02 · 00:45:00',
    tag: 'PPT 第 48 页',
    title: 'PPT 翻到第 48 页',
    prompt: '一页 8 号字，密密麻麻全是“再对齐一下”。',
    options: [
      {
        text: '这页核心就一句话',
        note: '帮全场把重点拎出来',
        role: 'ice',
        second: 'note',
        survival: 3,
      },
      {
        text: '我记下这页三条待办',
        note: '别人看字，你记行动项',
        role: 'note',
        second: 'space',
        survival: 4,
      },
      {
        text: '点头，假装全都看懂',
        note: '表情认真，脑子已放空',
        role: 'nod',
        second: 'space',
        survival: 2,
      },
      {
        text: '这页先过，会后看纪要',
        note: '帮大家省下十分钟',
        role: 'closer',
        second: 'note',
        survival: 4,
      },
    ],
  },
  {
    key: 'offtopic',
    clock: '01:20:00',
    code: 'MEET 03 · 01:20:00',
    tag: '跑题辩论',
    title: '两个人跑题吵了 20 分钟',
    prompt: '为了一个按钮叫“提交”还是“确定”，两人越吵越起劲。',
    options: [
      {
        text: '要不先定个方向再聊？',
        note: '轻轻一句，把场子收回来',
        role: 'closer',
        second: 'ice',
        survival: 4,
      },
      {
        text: '我记一下双方观点',
        note: '吵归吵，纪要不能少',
        role: 'note',
        second: 'ice',
        survival: 3,
      },
      {
        text: '微笑点头，谁也不得罪',
        note: '职场端水，稳如老狗',
        role: 'nod',
        second: 'note',
        survival: 3,
      },
      {
        text: '趁机去接杯水',
        note: '人不在场，心也不在',
        role: 'space',
        second: 'ice',
        survival: 1,
      },
    ],
  },
  {
    key: 'anyone',
    clock: '01:55:00',
    code: 'MEET 04 · 01:55:00',
    tag: '还有谁补充',
    title: '老板问：还有谁要补充？',
    prompt: '老板环视一圈：“还有谁要补充吗？”空气安静了三秒。',
    options: [
      {
        text: '我补充一个关键风险',
        note: '一开口，直接切中重点',
        role: 'ice',
        second: 'nod',
        survival: 4,
      },
      {
        text: '我没什么补充（其实有）',
        note: '话到嘴边，又咽回去了',
        role: 'nod',
        second: 'note',
        survival: 2,
      },
      {
        text: '假装在认真记笔记',
        note: '笔在动，脑子在云游',
        role: 'space',
        second: 'nod',
        survival: 1,
      },
      {
        text: '我来把刚才的收个口',
        note: '三句话，帮老板收个尾',
        role: 'closer',
        second: 'nod',
        survival: 4,
      },
    ],
  },
  {
    key: 'lunch',
    clock: '02:30:00',
    code: 'MEET 05 · 02:30:00',
    tag: '饭点还在拉齐',
    title: '饭点到了，还在“再拉齐一下”',
    prompt: '12 点半，外卖已经在楼下，老板说：“我们再快速拉齐一下。”',
    options: [
      {
        text: '我先收口，细节会后对',
        note: '温柔一刀，直接散会',
        role: 'closer',
        second: 'nod',
        survival: 4,
      },
      {
        text: '我总结三条，马上散会',
        note: '给全场一个下台阶',
        role: 'ice',
        second: 'space',
        survival: 4,
      },
      {
        text: '我把行动项同步到群里',
        note: '会可以散，纪要得到',
        role: 'note',
        second: 'closer',
        survival: 3,
      },
      {
        text: '盯着外卖 App 的进度',
        note: '人还在开会，胃先下班',
        role: 'space',
        second: 'nod',
        survival: 2,
      },
    ],
  },
];

export const ROLES: MeetingRole[] = [
  {
    id: 'nod',
    model: 'MR-21-01',
    title: '疯狂点头永动机',
    en: 'NODDING PERPETUAL MOTION',
    belbin: '凝聚者 · Teamworker 轻量版',
    signature: '“对对对，我也是这么想的。”',
    verdict:
      '你的点头频率和会议时长成正比，领导每说一句你都能接上“确实”。会开完，人人都觉得你特别好配合。',
    tip: '把“点头”换成“记关键词”，每 20 分钟悄悄做一次脚趾抓地，脖子和脑子一起醒着。',
    seatCode: 'SEAT A-01',
  },
  {
    id: 'ice',
    model: 'MR-21-02',
    title: '一语破冰定调王',
    en: 'ICE-BREAKING FRAMER',
    belbin: '塑造者 · Shaper 轻量版',
    signature: '“我先定个方向。”',
    verdict:
      '别人还在等领导定调，你已经一句话把方向摆上桌。你不是爱出风头，是受不了会议原地打转。',
    tip: '开口前先喝一口水，把要说的压成三句；你一开口，全场都跟着清醒。',
    seatCode: 'SEAT A-02',
  },
  {
    id: 'note',
    model: 'MR-21-03',
    title: '隐形纪要速记师',
    en: 'INVISIBLE MINUTE-TAKER',
    belbin: '执行者 · Implementer 轻量版',
    signature: '“我记一下，会后发群里。”',
    verdict:
      '你坐在角落一声不吭，键盘却敲得比谁都快。会散了，所有人第一个来找你：刚才那个谁说的啥来着？',
    tip: '换只手写字，在纪要边缘画个小方框，记住“散会后谁负责什么”。',
    seatCode: 'SEAT B-03',
  },
  {
    id: 'space',
    model: 'MR-21-04',
    title: '灵魂出窍云游侠',
    en: 'ASTRAL WANDERER',
    belbin: '观察员 · Monitor 离线版',
    signature: '“啊？你刚才说什么？”',
    verdict:
      '会议在会议室，你在另一个宇宙。PPT 翻到第 48 页时，你已经盘算好今晚吃什么、周末去哪。',
    tip: '把手机放到视线外，双脚踩实地面，盯着 PPT 页码数到 48，灵魂就回来了。',
    seatCode: 'SEAT C-04',
  },
  {
    id: 'closer',
    model: 'MR-21-05',
    title: '温柔收口散会侠',
    en: 'GENTLE MEETING CLOSER',
    belbin: '完成者 · Completer Finisher 轻量版',
    signature: '“那今天就先这样？”',
    verdict:
      '你最见不得会议拖到饭点，总能温柔又不失体面地把话题收回来：“那今天就先这样？”散会铃都没你准。',
    tip: '会前先问清结束时间，到点前 10 分钟主动说“我来帮大家收个口”，散会即胜利。',
    seatCode: 'SEAT D-05',
  },
];

const ROLE_MAP: Record<RoleId, MeetingRole> = Object.fromEntries(
  ROLES.map((role) => [role.id, role]),
) as Record<RoleId, MeetingRole>;

export function getRole(id: RoleId): MeetingRole {
  const found = ROLE_MAP[id];
  if (!found) throw new Error(`Unknown meeting-role role: ${id}`);
  return found;
}

export function getScene(index: number): MeetingScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown meeting-role scene: ${index}`);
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

export const EMPTY_POINTS: RolePoints = { nod: 0, ice: 0, note: 0, space: 0, closer: 0 };

/** 每个选项：主角色 +2、副角色 +1 */
export function pointsForPicks(picks: ArrayLike<number | null | undefined>): RolePoints {
  const points: RolePoints = { ...EMPTY_POINTS };
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    const pick = sanitizePick(picks[scene]);
    const option = SCENES[scene]?.options[pick];
    if (!option) continue;
    points[option.role] += 2;
    if (option.second !== option.role) points[option.second] += 1;
  }
  return points;
}

export function roleFromPoints(points: RolePoints): { roleId: RoleId; winningPoints: number } {
  let best: RoleId = TIE_ORDER[0];
  let bestPoints = -1;
  for (const id of TIE_ORDER) {
    if (points[id] > bestPoints) {
      best = id;
      bestPoints = points[id];
    }
  }
  return { roleId: best, winningPoints: bestPoints };
}

/** 会议存活率 = 40% 起步 + 已选反应存活值 / 20 × 60 */
export function survivalRateFor(survivalPoints: number): number {
  const bounded = Math.max(0, Math.min(MAX_SURVIVAL_POINTS, survivalPoints));
  return clampScore(START_SURVIVAL + (bounded / MAX_SURVIVAL_POINTS) * (100 - START_SURVIVAL));
}

export function survivalLabelFor(rate: number): string {
  if (rate >= 90) return '满血散会';
  if (rate >= 80) return '体面存活';
  if (rate >= 70) return '靠外卖续命';
  if (rate >= 58) return '灵魂半离线';
  return '已提前下班';
}

export function serialForPicks(picks: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    code = code * OPTION_COUNT + sanitizePick(picks[scene]);
  }
  return `MR21-${String(code + 1).padStart(4, '0')}`;
}

export function scoreMeetingRole(picks: ArrayLike<number | null | undefined>): MeetingScore {
  const clean: MeetingPicks = [
    sanitizePick(picks[0]),
    sanitizePick(picks[1]),
    sanitizePick(picks[2]),
    sanitizePick(picks[3]),
    sanitizePick(picks[4]),
  ];
  const points = pointsForPicks(clean);
  const { roleId, winningPoints } = roleFromPoints(points);
  const survivalPoints = clean.reduce(
    (sum, pick, scene) => sum + (SCENES[scene]?.options[pick]?.survival ?? 0),
    0,
  );
  const survivalRate = survivalRateFor(survivalPoints);
  return {
    picks: clean,
    points,
    roleId,
    role: getRole(roleId),
    winningPoints,
    survivalPoints,
    survivalRate,
    survivalLabel: survivalLabelFor(survivalRate),
    serial: serialForPicks(clean),
  };
}

/** 顶部实时：计时器时钟、存活率与当前领先角色，回到上一题时自动回滚 */
export function liveForChoices(choices: MeetingChoices, limit: number): MeetingLive {
  const answered = Math.max(0, Math.min(SCENE_COUNT, limit));
  const points: RolePoints = { ...EMPTY_POINTS };
  let count = 0;
  let survivalPoints = 0;
  for (let scene = 0; scene < answered; scene += 1) {
    const pick = choices[scene];
    if (pick === null || pick === undefined) continue;
    const option = SCENES[scene]?.options[sanitizePick(pick)];
    if (!option) continue;
    points[option.role] += 2;
    if (option.second !== option.role) points[option.second] += 1;
    survivalPoints += option.survival;
    count += 1;
  }
  const clock = SCENES[Math.min(SCENE_COUNT - 1, Math.max(0, limit))]?.clock ?? SURVIVAL_CLOCKS[0];
  if (count === 0) {
    return {
      answered: 0,
      progress: 0,
      survivalPoints: 0,
      survivalRate: START_SURVIVAL,
      clock,
      leaderId: null,
    };
  }
  return {
    answered: count,
    progress: Math.round((count / SCENE_COUNT) * 100),
    survivalPoints,
    survivalRate: survivalRateFor(survivalPoints),
    clock,
    leaderId: roleFromPoints(points).roleId,
  };
}

/* ==========================================================================
   稀有度占比：穷举 4⁵ = 1024 条路径实时统计，保证与校验脚本一致
   ========================================================================== */

let rarityCache: Record<RoleId, number> | null = null;

export function rarityCounts(): Record<RoleId, number> {
  if (rarityCache) return rarityCache;
  const counts: Record<RoleId, number> = { nod: 0, ice: 0, note: 0, space: 0, closer: 0 };
  for (let code = 0; code < TOTAL_PATHS; code += 1) {
    let rest = code;
    const picks = [0, 0, 0, 0, 0];
    for (let i = SCENE_COUNT - 1; i >= 0; i -= 1) {
      picks[i] = rest % OPTION_COUNT;
      rest = Math.floor(rest / OPTION_COUNT);
    }
    counts[roleFromPoints(pointsForPicks(picks)).roleId] += 1;
  }
  rarityCache = counts;
  return counts;
}

export function rarityPercent(id: RoleId): number {
  return Math.round((rarityCounts()[id] / TOTAL_PATHS) * 1000) / 10;
}

export function formatRarity(id: RoleId): string {
  return `约 ${rarityPercent(id).toFixed(1)}% 同类`;
}

/* ==========================================================================
   双人同场开会合拍：15 组两两组合（含同型）
   ========================================================================== */

export type MatchLabel = '天生同频' | '默契搭子' | '需要磨合' | '互相消耗';

export function matchLabelFor(score: number): MatchLabel {
  if (score >= 86) return '天生同频';
  if (score >= 76) return '默契搭子';
  if (score >= 62) return '需要磨合';
  return '互相消耗';
}

export interface DuoMatchSeed {
  a: RoleId;
  b: RoleId;
  /** 同场开会默契度 %（40–96） */
  score: number;
  /** 一句神评两人同场开会画面 */
  comment: string;
  /** 1 条同场开会提示 */
  tip: string;
}

export interface DuoMatch extends DuoMatchSeed {
  label: MatchLabel;
}

export const DUO_MATCHES: DuoMatchSeed[] = [
  {
    a: 'nod',
    b: 'nod',
    score: 90,
    comment: '双点头永动机：领导每句话都有人接“确实”，会议室气氛稳得像暖场。',
    tip: '轮流当那个说真话的人，别一起把会点成大型鼓掌现场。',
  },
  {
    a: 'nod',
    b: 'ice',
    score: 78,
    comment: '一个负责定调，一个负责捧场，会议节奏顺得像彩排过。',
    tip: '定调王发言时，点头机记得补一句自己的真实想法。',
  },
  {
    a: 'nod',
    b: 'note',
    score: 82,
    comment: '一个点头，一个记录，领导最喜欢的安全牌组合。',
    tip: '纪要发出前对一下口径，别把“再议”记成“已定”。',
  },
  {
    a: 'nod',
    b: 'space',
    score: 68,
    comment: '一个在点头，一个在神游，表面看都在参会。',
    tip: '云游侠负责提醒时间，点头机负责把魂叫回来。',
  },
  {
    a: 'nod',
    b: 'closer',
    score: 84,
    comment: '一个配合到最后，一个温柔收尾，散会体验极佳。',
    tip: '收口前先确认点头机有没有还没说的意见。',
  },
  {
    a: 'ice',
    b: 'ice',
    score: 88,
    comment: '双定调王：会议前十分钟就把方向聊明白了。',
    tip: '两个人都想定调，先石头剪刀布决定谁先说。',
  },
  {
    a: 'ice',
    b: 'note',
    score: 92,
    comment: '一个抛方向，一个落纪要，会议成果直接可交付。',
    tip: '定调后立刻让纪要侠复述一遍，避免跑偏。',
  },
  {
    a: 'ice',
    b: 'space',
    score: 60,
    comment: '一个急着推进，一个正在神游，节奏差了一个时区。',
    tip: '把关键决定写在屏幕上，方便云游侠随时归队。',
  },
  {
    a: 'ice',
    b: 'closer',
    score: 90,
    comment: '一个破冰定调，一个收口散会，会议从开始到结束都体面。',
    tip: '你俩搭档记得留时间给其他人发言。',
  },
  {
    a: 'note',
    b: 'note',
    score: 86,
    comment: '双纪要侠：会后交出两份一模一样、还带颜色的纪要。',
    tip: '分一下工：一个记决定，一个记行动项。',
  },
  {
    a: 'note',
    b: 'space',
    score: 72,
    comment: '一个埋头记录，一个放空云游，意外互补。',
    tip: '云游侠贡献的灵感，记得让纪要侠落成文字。',
  },
  {
    a: 'note',
    b: 'closer',
    score: 82,
    comment: '一个记下所有细节，一个把细节收成结论。',
    tip: '收口前对一眼纪要里的待办负责人。',
  },
  {
    a: 'space',
    b: 'space',
    score: 84,
    comment: '双云游侠：会议开了两小时，你俩一起看了两小时窗外。',
    tip: '互相提醒做一次脚趾抓地，至少留一个人在会议室。',
  },
  {
    a: 'space',
    b: 'closer',
    score: 62,
    comment: '一个想立刻散会，一个还没回神，拖拽感拉满。',
    tip: '收口侠点名问一句“你还有补充吗”，云游侠立刻归队。',
  },
  {
    a: 'closer',
    b: 'closer',
    score: 88,
    comment: '双收口侠：会议永远在整点前五分钟结束。',
    tip: '别为了赶时间跳过关键结论，慢三分钟也值得。',
  },
];

function pairKey(a: RoleId, b: RoleId): string {
  return [a, b].sort().join('|');
}

const DUO_INDEX: Record<string, DuoMatchSeed> = DUO_MATCHES.reduce(
  (acc, item) => {
    acc[pairKey(item.a, item.b)] = item;
    return acc;
  },
  {} as Record<string, DuoMatchSeed>,
);

export function getDuoMatch(x: RoleId, y: RoleId): DuoMatch {
  const seed = DUO_INDEX[pairKey(x, y)];
  if (!seed) throw new Error(`Unknown meeting-role duo: ${x} × ${y}`);
  return { ...seed, label: matchLabelFor(seed.score) };
}

export interface BuddyRead {
  role: MeetingRole;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

/** 天选开会搭子：跨角色里默契最高的一位 */
export function buddyFor(id: RoleId): BuddyRead {
  const candidates = ROLE_ORDER.filter((other) => other !== id)
    .map((other) => ({ other, match: getDuoMatch(id, other) }))
    .sort((a, b) => b.match.score - a.match.score || ROLE_ORDER.indexOf(a.other) - ROLE_ORDER.indexOf(b.other));
  const top = candidates[0];
  return { role: getRole(top.other), score: top.match.score, label: top.match.label, comment: top.match.comment, tip: top.match.tip };
}

/** 会议天敌：跨角色里默契最低的一位 */
export function rivalFor(id: RoleId): BuddyRead {
  const candidates = ROLE_ORDER.filter((other) => other !== id)
    .map((other) => ({ other, match: getDuoMatch(id, other) }))
    .sort((a, b) => a.match.score - b.match.score || ROLE_ORDER.indexOf(a.other) - ROLE_ORDER.indexOf(b.other));
  const bottom = candidates[0];
  return { role: getRole(bottom.other), score: bottom.match.score, label: bottom.match.label, comment: bottom.match.comment, tip: bottom.match.tip };
}

/* ==========================================================================
   ?from= 邀请链接与配文
   ========================================================================== */

export function parseFromRole(raw: string | null | undefined): RoleId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (ROLE_ORDER as string[]).includes(value) ? (value as RoleId) : null;
}

/** 拼接邀请链接，自动兼容 GitHub Pages 子路径（BASE_PATH=/office-lab） */
export function buildInviteUrl(origin: string, basePath: string, roleId: RoleId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/meeting-role/?from=${roleId}`;
}

export interface MeetingDuoPayload {
  other: MeetingRole;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

export interface MeetingCaptionInput {
  score: MeetingScore;
  duo?: MeetingDuoPayload | null;
}

export function buildMeetingRoleCaption(input: MeetingCaptionInput): string {
  const { score, duo } = input;
  const { role } = score;
  const buddy = buddyFor(score.roleId);
  const lines = [
    `【会议室存活角色图鉴】我的会议角色是「${role.title}」（${role.model}）`,
    `会议存活率 ${score.survivalRate}% · ${score.survivalLabel} · 稀有度 ${formatRarity(score.roleId)} · ${role.belbin}`,
    `席位判词：${role.verdict}`,
    `拉齐会防困小锦囊：${role.tip}`,
    `天选开会搭子：${buddy.role.title}（默契 ${buddy.score}% · ${buddy.label}）`,
  ];
  if (duo) {
    lines.push(`双人同场开会合拍：我和「${duo.other.title}」的默契度 ${duo.score}%（${duo.label}）——${duo.comment}`);
  }
  lines.push(
    `工位研究所 · 第 21 号《会议室存活角色图鉴》👉 ${MEETING_SHARE_URL}`,
    MEETING_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}
