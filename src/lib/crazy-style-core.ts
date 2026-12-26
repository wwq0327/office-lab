/**
 * 《职场发疯文学体质鉴定》核心数据与计分 —— 第 19 号 · 社交搭子
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 科学依据（趣味化参考）：
 * - 积极心理学中的幽默应对机制（Humor Coping，Martin 等）：自嘲幽默（Self-enhancing）、
 *   联结幽默（Affiliative）、认知重构（Reframing / 把离谱翻译成段子）是打工人缓冲压力的常见方式。
 * - 本测试把它翻译成 5 幕离谱职场瞬间 × 4 个「表面礼貌回复 + 括号内心发疯弹幕」双层选项
 *   = 4⁵ 共 1024 条路径；每个选项给主流派 +2 分、副流派 +1 分，5 幕合计 15 分。
 *   得分最高的流派即你的「发疯文学流派」，同分时按 抒情 → 木鱼 → 辞职 → 阴阳 → 荒诞 优先级判定。
 * - 「发疯文学浓度」0–100 = 每幕所选内心弹幕的疯度（1–4 格）合计 ÷ 20 × 100，5 幕走满实时累加。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type SchoolId = 'yinyang' | 'muyu' | 'absurd' | 'resign' | 'lyric';

export type SceneKey = 'group-at' | 'praise' | 'meeting-bs' | 'questionable' | 'goodnight';

export type CrazyPicks = [number, number, number, number, number];
export type CrazyChoices = Array<number | null>;

export interface CrazyOption {
  /** 表面礼貌回复：≤ 15 字 */
  surface: string;
  /** 括号内心发疯弹幕：≤ 15 字（展示时自动加括号） */
  vent: string;
  /** 选完闪现的文学批注：≤ 18 字，点一下可跳过 */
  note: string;
  /** 主流派：+2 分 */
  school: SchoolId;
  /** 副流派：+1 分 */
  second: SchoolId;
  /** 内心弹幕疯度 1–4 格：决定「发疯文学浓度」 */
  ventPower: 1 | 2 | 3 | 4;
}

export interface CrazyScene {
  key: SceneKey;
  /** 场景编号，如 SCENE 01 · 09:02 群里 @ 全体 */
  code: string;
  /** 场景短标签 */
  tag: string;
  title: string;
  prompt: string;
  options: [CrazyOption, CrazyOption, CrazyOption, CrazyOption];
}

export const SCENE_COUNT = 5;
export const OPTION_COUNT = 4;
/** 浓度起点（未答）= 0；每幕内心弹幕疯度 1–4 格，合计 20 格 = 100 */
export const START_SCORE = 0;
export const MAX_VENT_POWER = 4;
export const MAX_VENT_TOTAL = SCENE_COUNT * MAX_VENT_POWER;

export const DISCLAIMER = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const CRAZY_SCIENCE_NOTE =
  '科学依据：积极心理学幽默应对机制（Humor Coping）——自嘲幽默、联结幽默与认知重构：把离谱写下来、说出口、笑出来，都是打工人给情绪换气的方式。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const CRAZY_RESULT_SCIENCE =
  '参考积极心理学幽默应对机制（Humor Coping）：自嘲幽默、联结幽默与认知重构 · 5 幕离谱职场瞬间 × 4 个双层选项 = 4⁵ 共 1024 条路径 · 发疯文学不是失控，而是把压力翻译成段子的一次换气 · 仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const CRAZY_CAPTION_HASHTAGS = '#职场发疯文学 #打工人精神状态 #礼貌发疯 #工位研究所';
export const CRAZY_SHARE_URL = 'https://wanqing.wang/office-lab/crazy-style/';
export const CRAZY_BRAND_SHORT_URL = 'wanqing.wang/office-lab';
export const CRAZY_BRAND_LINE = '工位研究所 · 职场发疯文学体质鉴定 · 第 19 号';

export const SCHOOL_ORDER: SchoolId[] = ['yinyang', 'muyu', 'absurd', 'resign', 'lyric'];

/** 同分时的判定优先级（用于让 1024 条路径的五档分布保持均衡） */
export const TIE_ORDER: SchoolId[] = ['lyric', 'muyu', 'resign', 'yinyang', 'absurd'];

export const SCENES: CrazyScene[] = [
  {
    key: 'group-at',
    code: 'SCENE 01 · 09:02 群里 @ 全体',
    tag: '周末加班',
    title: '周六早上被 @ 全体',
    prompt: '周六 9 点，群里 @ 全体：“今天先出个初稿哈。”',
    options: [
      {
        surface: '收到，我先搭个框架',
        vent: '辞职信第 1 稿已保存',
        note: '手在回收到，心在写辞呈',
        school: 'resign',
        second: 'yinyang',
        ventPower: 3,
      },
      {
        surface: '好的，辛苦您周末盯群',
        vent: '夸您敬业，我没说反话',
        note: '礼貌是刀鞘，刀还在',
        school: 'yinyang',
        second: 'absurd',
        ventPower: 4,
      },
      {
        surface: '好，我尽快处理',
        vent: '功德 +1，怨气 -1',
        note: '先敲三下，再开电脑',
        school: 'muyu',
        second: 'lyric',
        ventPower: 2,
      },
      {
        surface: '在晒太阳，晚点回哈',
        vent: '阳光比 KPI 暖多了',
        note: '班要上，太阳也要晒',
        school: 'lyric',
        second: 'absurd',
        ventPower: 1,
      },
    ],
  },
  {
    key: 'praise',
    code: 'SCENE 02 · 15:40 走廊偶遇',
    tag: '画饼夸奖',
    title: '领导夸你“能者多劳”',
    prompt: '领导拍拍你肩：“这事还得你，能者多劳嘛。”',
    options: [
      {
        surface: '您说得对，我试试',
        vent: '能者多劳，多劳多得吗',
        note: '饼画得挺圆，我先接着',
        school: 'absurd',
        second: 'muyu',
        ventPower: 3,
      },
      {
        surface: '谢谢领导信任，我记下了',
        vent: '记在小本本第三页了',
        note: '记下了，是真的记下了',
        school: 'yinyang',
        second: 'resign',
        ventPower: 3,
      },
      {
        surface: '好，我今晚加个班',
        vent: '工资条：那我先睡了',
        note: '嘴上答应，草稿箱又厚了',
        school: 'resign',
        second: 'absurd',
        ventPower: 4,
      },
      {
        surface: '我尽量，不保证哈',
        vent: '摸鱼是打工人的光合作用',
        note: '先保住自己的光合作用',
        school: 'lyric',
        second: 'muyu',
        ventPower: 2,
      },
    ],
  },
  {
    key: 'meeting-bs',
    code: 'SCENE 03 · 10:15 周会',
    tag: '需求反复',
    title: '需求第 8 次改回第 1 版',
    prompt: '会上产品说：“还是用回第一版吧，感觉更对。”',
    options: [
      {
        surface: '好的，第 1 版我来还原',
        vent: '兜了一圈，回到解放前',
        note: '职场是圆，你永远在第一版',
        school: 'absurd',
        second: 'yinyang',
        ventPower: 3,
      },
      {
        surface: '没问题，马上改回来',
        vent: '木鱼敲烂，功德圆满',
        note: '改吧，反正功德在涨',
        school: 'muyu',
        second: 'absurd',
        ventPower: 2,
      },
      {
        surface: '还是您的直觉最准',
        vent: '下次第 9 版也靠您了',
        note: '夸得越诚恳，越像记账',
        school: 'yinyang',
        second: 'resign',
        ventPower: 4,
      },
      {
        surface: '好嘞，我喝口水再改',
        vent: '改稿费没有，改命可以',
        note: '先喝水，再改命',
        school: 'lyric',
        second: 'muyu',
        ventPower: 3,
      },
    ],
  },
  {
    key: 'questionable',
    code: 'SCENE 04 · 16:20 线上事故',
    tag: '当众甩锅',
    title: '同事当众问“这锅是你吧”',
    prompt: '线上出事故，大家围着看日志，有人转头问你：“这块不是你做的吗？”',
    options: [
      {
        surface: '是我做的，不过我留了记录',
        vent: '记录在群里，您慢慢翻',
        note: '笑着甩回一页聊天记录',
        school: 'yinyang',
        second: 'absurd',
        ventPower: 4,
      },
      {
        surface: '先别急，我看看日志',
        vent: '先记下，辞职信加一段',
        note: '一边救火，一边写离场感言',
        school: 'resign',
        second: 'muyu',
        ventPower: 3,
      },
      {
        surface: '一起查查吧，别慌',
        vent: '锅来锅往，功德无量',
        note: '情绪稳定得像古寺钟声',
        school: 'muyu',
        second: 'lyric',
        ventPower: 2,
      },
      {
        surface: '哈哈，那我要火了吗',
        vent: '火的是线上，不是我',
        note: '荒诞现场，先笑为敬',
        school: 'absurd',
        second: 'resign',
        ventPower: 3,
      },
    ],
  },
  {
    key: 'goodnight',
    code: 'SCENE 05 · 23:47 被窝里',
    tag: '深夜 emo',
    title: '躺下才想起周报没写',
    prompt: '晚上 11 点 47 分，刚躺下，想起明天一早要交周报。',
    options: [
      {
        surface: '明天早点起来写',
        vent: '第 9 稿辞职信，动笔',
        note: '人在被窝，脑在离职',
        school: 'resign',
        second: 'lyric',
        ventPower: 3,
      },
      {
        surface: '先睡，明天再说',
        vent: '木鱼一敲，周报随缘',
        note: '功德 +1，焦虑 -1',
        school: 'muyu',
        second: 'resign',
        ventPower: 1,
      },
      {
        surface: '写，写个 500 字小作文',
        vent: '周报？我都不知道我干了啥',
        note: '写周报比写小说还真情实感',
        school: 'absurd',
        second: 'yinyang',
        ventPower: 4,
      },
      {
        surface: '明天再写，今晚先睡',
        vent: '月亮替我把周报写了',
        note: '今晚的月色，比周报好看',
        school: 'lyric',
        second: 'yinyang',
        ventPower: 2,
      },
    ],
  },
];

export interface School {
  id: SchoolId;
  /** 型号编号 CS-19-01 .. CS-19-05 */
  model: string;
  title: string;
  /** 文学流派副标 */
  schoolLabel: string;
  en: string;
  /** 对应幽默应对机制 */
  coping: string;
  /** 口头禅 / 招牌句式（≤ 16 字） */
  signature: string;
  /** 文学批注 / 判词（约 35–45 字） */
  verdict: string;
  /** 礼貌发疯金句：可直接复制发朋友圈（≤ 30 字） */
  quote: string;
  /** 金句使用场景说明（≤ 22 字） */
  quoteScene: string;
  /** 三个关键词 */
  keywords: [string, string, string];
}

export const SCHOOLS: School[] = [
  {
    id: 'yinyang',
    model: 'CS-19-01',
    title: '礼貌阴阳派大儒',
    schoolLabel: '儒林外史 · 礼尚往来体',
    en: 'POLITE SNARK · THE SCHOLAR',
    coping: '认知重构 · 礼貌克制的反击式幽默',
    signature: '“好的，辛苦您了。”',
    verdict: '你从不说重话，只是把每个“好的”都写成了文言文的刀。别人听的是客气，你记的是账本，一笔不落。',
    quote: '好的，辛苦您周末亲自盯群，这份敬业我记在小本本上了。',
    quoteScene: '发在同事可见的朋友圈，配一张咖啡图',
    keywords: ['客气', '记账', '绵里藏针'],
  },
  {
    id: 'muyu',
    model: 'CS-19-02',
    title: '赛博木鱼禅宗派',
    schoolLabel: '禅宗公案 · 电子木鱼体',
    en: 'CYBER MUYU · ZEN MASTER',
    coping: '自嘲幽默 · 抽离式情绪降压',
    signature: '“功德 +1。”',
    verdict: '别人被气到失眠，你被气到开悟。情绪来了先敲三下电子木鱼：功德在涨，怨气在退，工位就是你的禅房。',
    quote: '今日功德 +1，怨气 -1，工位即禅房，周报即修行。',
    quoteScene: '开完冗长会议后，淡淡地发一条',
    keywords: ['佛系', '抽离', '情绪稳定'],
  },
  {
    id: 'absurd',
    model: 'CS-19-03',
    title: '微笑已读荒诞派',
    schoolLabel: '荒诞派戏剧 · 已读不回体',
    en: 'SMILE & ABSURD · THE PLAYWRIGHT',
    coping: '认知重构 · 把离谱当剧本看',
    signature: '“哈哈，是吗。”',
    verdict: '你早就看透世界是个草台班子，于是选择坐在台下微笑看戏。荒诞的事到你嘴边，都成了免费的脱口秀素材。',
    quote: '没关系，世界是个草台班子，我只是刚好演到最好笑的一幕。',
    quoteScene: '需求第 8 次改回第 1 版时发',
    keywords: ['看戏', '脑洞', '自嘲'],
  },
  {
    id: 'resign',
    model: 'CS-19-04',
    title: '深夜草稿辞职派',
    schoolLabel: '深夜文学 · 草稿箱独白体',
    en: 'MIDNIGHT DRAFT · THE NOVELIST',
    coping: '自嘲幽默 · 宣泄式写作疗愈',
    signature: '“第 9 稿了。”',
    verdict: '你的辞职信草稿箱比周报还厚，文笔也比周报好得多。但每天九点，你依然准时出现，一边打卡一边续写下一章。',
    quote: '辞职信写到第 9 稿了，明天先交周报，后天再交它。',
    quoteScene: '周日晚上睡不着时，仅自己可见后改公开',
    keywords: ['脑内离职', '文笔好', '照常打卡'],
  },
  {
    id: 'lyric',
    model: 'CS-19-05',
    title: '纯爱摸鱼抒情派',
    schoolLabel: '抒情散文 · 带薪赏云体',
    en: 'SLACK IN LOVE · THE LYRICIST',
    coping: '联结幽默 · 审美升华式自我照顾',
    signature: '“今天的云很好看。”',
    verdict: '你不是在摸鱼，你是在给工位做光合作用。别人摸鱼心虚，你摸鱼摸出了散文：茶水间的光、窗外的云、带薪的五分钟。',
    quote: '班是要上的，云也是要看的，带薪的日落一年只有三百来次。',
    quoteScene: '下班前窗外晚霞正好，顺手发一条',
    keywords: ['带薪看云', '松弛', '生活感'],
  },
];

export const SCHOOL_MAP: Record<SchoolId, School> = SCHOOLS.reduce(
  (acc, school) => {
    acc[school.id] = school;
    return acc;
  },
  {} as Record<SchoolId, School>,
);

export function getSchool(id: SchoolId): School {
  return SCHOOL_MAP[id];
}

export function getScene(index: number): CrazyScene {
  return SCENES[Math.max(0, Math.min(SCENE_COUNT - 1, index))];
}

export function sanitizePick(raw: number | null | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  const idx = Math.trunc(raw);
  return idx >= 0 && idx < OPTION_COUNT ? idx : 0;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export interface SchoolPoints {
  yinyang: number;
  muyu: number;
  absurd: number;
  resign: number;
  lyric: number;
}

export const EMPTY_POINTS: SchoolPoints = { yinyang: 0, muyu: 0, absurd: 0, resign: 0, lyric: 0 };

/** 每个选项：主流派 +2、副流派 +1 */
export function pointsForPicks(picks: ArrayLike<number | null | undefined>): SchoolPoints {
  const points: SchoolPoints = { ...EMPTY_POINTS };
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    const pick = sanitizePick(picks[scene]);
    const option = SCENES[scene]?.options[pick];
    if (!option) continue;
    points[option.school] += 2;
    if (option.second !== option.school) points[option.second] += 1;
  }
  return points;
}

export interface CrazyScore {
  picks: CrazyPicks;
  points: SchoolPoints;
  /** 胜出流派得分（满分 15） */
  winningPoints: number;
  /** 主流派占比（0–1，胜出分 / 15） */
  share: number;
  /** 内心弹幕疯度合计（满分 20） */
  ventTotal: number;
  /** 0–100 发疯文学浓度 */
  score: number;
  schoolId: SchoolId;
  serial: string;
}

export function scoreFromPoints(points: SchoolPoints): { schoolId: SchoolId; winningPoints: number; share: number } {
  let best: SchoolId = TIE_ORDER[0];
  let bestPoints = -1;
  for (const id of TIE_ORDER) {
    if (points[id] > bestPoints) {
      best = id;
      bestPoints = points[id];
    }
  }
  return { schoolId: best, winningPoints: bestPoints, share: bestPoints / (SCENE_COUNT * 3) };
}

/** 发疯文学浓度 = 内心弹幕疯度合计 / 20 × 100（0–100） */
export function concentrationFor(ventTotal: number): number {
  return clampScore((ventTotal / MAX_VENT_TOTAL) * 100);
}

export function serialForPicks(picks: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let scene = 0; scene < SCENE_COUNT; scene += 1) {
    code = code * OPTION_COUNT + sanitizePick(picks[scene]);
  }
  return `CS19-${String(code + 1).padStart(4, '0')}`;
}

export function scoreCrazyStyle(picks: ArrayLike<number | null | undefined>): CrazyScore {
  const clean: CrazyPicks = [
    sanitizePick(picks[0]),
    sanitizePick(picks[1]),
    sanitizePick(picks[2]),
    sanitizePick(picks[3]),
    sanitizePick(picks[4]),
  ];
  const points = pointsForPicks(clean);
  const outcome = scoreFromPoints(points);
  const ventTotal = clean.reduce((sum, pick, scene) => sum + (SCENES[scene]?.options[pick]?.ventPower ?? 0), 0);
  return { picks: clean, points, ...outcome, ventTotal, score: concentrationFor(ventTotal), serial: serialForPicks(clean) };
}

export interface CrazyLive {
  answered: number;
  score: number;
  progress: number;
  leaderId: SchoolId | null;
}

/** 顶部「连载中」实时浓度：只统计前 limit 幕已选答案 */
export function liveForChoices(choices: CrazyChoices, limit: number): CrazyLive {
  const answered = Math.max(0, Math.min(SCENE_COUNT, limit));
  const points: SchoolPoints = { ...EMPTY_POINTS };
  let count = 0;
  let ventSum = 0;
  for (let scene = 0; scene < answered; scene += 1) {
    const pick = choices[scene];
    if (pick === null || pick === undefined) continue;
    const option = SCENES[scene]?.options[sanitizePick(pick)];
    if (!option) continue;
    points[option.school] += 2;
    if (option.second !== option.school) points[option.second] += 1;
    ventSum += option.ventPower;
    count += 1;
  }
  const progress = Math.round((count / SCENE_COUNT) * 100);
  if (count === 0) return { answered: 0, score: START_SCORE, progress: 0, leaderId: null };
  const outcome = scoreFromPoints(points);
  return { answered: count, score: concentrationFor(ventSum), progress, leaderId: outcome.schoolId };
}

/** 穷举 4⁵ = 1024 条路径，统计各流派命中数（供稀有度占比与校验脚本使用） */
export function rarityCounts(): Record<SchoolId, number> {
  const counts: Record<SchoolId, number> = { yinyang: 0, muyu: 0, absurd: 0, resign: 0, lyric: 0 };
  for (let a = 0; a < OPTION_COUNT; a += 1) {
    for (let b = 0; b < OPTION_COUNT; b += 1) {
      for (let c = 0; c < OPTION_COUNT; c += 1) {
        for (let d = 0; d < OPTION_COUNT; d += 1) {
          for (let e = 0; e < OPTION_COUNT; e += 1) {
            const result = scoreCrazyStyle([a, b, c, d, e]);
            counts[result.schoolId] += 1;
          }
        }
      }
    }
  }
  return counts;
}

export const TOTAL_PATHS = OPTION_COUNT ** SCENE_COUNT;

export function rarityPercent(id: SchoolId): number {
  const counts = rarityCounts();
  return Math.round((counts[id] / TOTAL_PATHS) * 1000) / 10;
}

export function formatRarity(id: SchoolId): string {
  return `约 ${rarityPercent(id).toFixed(1)}% 同类`;
}

/** 发疯浓度评语（结果卡右上角稿件状态徽标） */
export function gradeForScore(score: number): string {
  if (score >= 85) return '殿堂级发疯';
  if (score >= 75) return '出版级发疯';
  if (score >= 60) return '连载级发疯';
  return '试笔级发疯';
}

/* ==========================================================================
   双人合拍：15 组（含同型）× 默契度 / 标签 / 双人批注 / 双人发疯提示
   ========================================================================== */
export type MatchLabel = '天生同频' | '顺手搭子' | '需要磨合' | '互相拖慢';

export function matchLabelFor(score: number): MatchLabel {
  if (score >= 80) return '天生同频';
  if (score >= 70) return '顺手搭子';
  if (score >= 60) return '需要磨合';
  return '互相拖慢';
}

export interface DuoMatchSeed {
  pair: [SchoolId, SchoolId];
  score: number;
  comment: string;
  tip: string;
}

export interface DuoMatch extends DuoMatchSeed {
  label: MatchLabel;
}

export const DUO_MATCHES: DuoMatchSeed[] = [
  {
    pair: ['yinyang', 'yinyang'],
    score: 86,
    comment: '两个人互相阴阳，会议室自动降温三度。',
    tip: '吵不起来，因为都在笑眯眯地记账。',
  },
  {
    pair: ['yinyang', 'muyu'],
    score: 74,
    comment: '一个出刀，一个收刀，收尾出奇体面。',
    tip: '大儒负责当嘴替，禅宗负责善后。',
  },
  {
    pair: ['yinyang', 'absurd'],
    score: 80,
    comment: '一个绕弯，一个拆台，节目效果直接拉满。',
    tip: '别让荒诞派替你回领导消息。',
  },
  {
    pair: ['yinyang', 'resign'],
    score: 64,
    comment: '一个笑着记账，一个半夜写辞职信。',
    tip: '大儒白天的账，别留到深夜再算。',
  },
  {
    pair: ['yinyang', 'lyric'],
    score: 56,
    comment: '一个在算账，一个在看云，频道差了大半格。',
    tip: '摸鱼时差有点大，约饭比约活靠谱。',
  },
  {
    pair: ['muyu', 'muyu'],
    score: 90,
    comment: '两个木鱼一起敲，整排工位秒变禅房。',
    tip: '一起摸鱼前，先对好周报口径。',
  },
  {
    pair: ['muyu', 'absurd'],
    score: 78,
    comment: '一个已读不回，一个回得离谱，意外合拍。',
    tip: '荒诞派发言时，禅宗负责圆场。',
  },
  {
    pair: ['muyu', 'resign'],
    score: 66,
    comment: '一个说随缘，一个辞职信已写到第 9 稿。',
    tip: '让禅宗劝劝深夜草稿派，早点睡。',
  },
  {
    pair: ['muyu', 'lyric'],
    score: 82,
    comment: '一个敲木鱼，一个看云，天生慢半拍二人组。',
    tip: '适合结伴去茶水间放空五分钟。',
  },
  {
    pair: ['absurd', 'absurd'],
    score: 88,
    comment: '同一个草台班子，就你俩戏最多。',
    tip: '一起吐槽可以，一起回消息不行。',
  },
  {
    pair: ['absurd', 'resign'],
    score: 68,
    comment: '一个在台下看戏，一个已经想下台。',
    tip: '荒诞派多递一个台阶，草稿派早安一晚。',
  },
  {
    pair: ['absurd', 'lyric'],
    score: 76,
    comment: '一个把上班当段子，一个把上班当散文。',
    tip: '喝奶茶时合体，写周报时各自美丽。',
  },
  {
    pair: ['resign', 'resign'],
    score: 92,
    comment: '凌晨两点互发辞职信，早上九点互道早安。',
    tip: '谁先交离职申请，记得回来拉对方一把。',
  },
  {
    pair: ['resign', 'lyric'],
    score: 72,
    comment: '一个在脑内离职，一个在工位光合作用。',
    tip: '让抒情派带草稿派，去晒五分钟太阳。',
  },
  {
    pair: ['lyric', 'lyric'],
    score: 84,
    comment: '两个人一起带薪看云，效率归零心情晴朗。',
    tip: '摸鱼可以，记得给对方留个岗哨。',
  },
];

function pairKey(a: SchoolId, b: SchoolId): string {
  return [a, b].sort().join('|');
}

const DUO_INDEX: Record<string, DuoMatchSeed> = DUO_MATCHES.reduce(
  (acc, item) => {
    acc[pairKey(item.pair[0], item.pair[1])] = item;
    return acc;
  },
  {} as Record<string, DuoMatchSeed>,
);

export function getDuoMatch(x: SchoolId, y: SchoolId): DuoMatch {
  const seed = DUO_INDEX[pairKey(x, y)];
  if (!seed) {
    return { pair: [x, y], score: 60, label: matchLabelFor(60), comment: '两位流派不同，但都挺会给自己找台阶。', tip: '互相报一句今日功德，再一起下班。' };
  }
  return { ...seed, label: matchLabelFor(seed.score) };
}

export interface BuddyRead {
  /** 搭子（最高默契）/ 天敌（最低默契）流派 */
  school: School;
  score: number;
  label: MatchLabel;
}

/** 天选发疯搭子：与其它 4 个流派中默契最高者（不含同型） */
export function buddyFor(id: SchoolId): BuddyRead {
  const candidates = SCHOOL_ORDER.filter((other) => other !== id)
    .map((other) => ({ other, match: getDuoMatch(id, other) }))
    .sort((a, b) => b.match.score - a.match.score || SCHOOL_ORDER.indexOf(a.other) - SCHOOL_ORDER.indexOf(b.other));
  const top = candidates[0];
  return { school: getSchool(top.other), score: top.match.score, label: top.match.label };
}

/** 职场静音天敌：与其它 4 个流派中默契最低者（不含同型） */
export function rivalFor(id: SchoolId): BuddyRead {
  const candidates = SCHOOL_ORDER.filter((other) => other !== id)
    .map((other) => ({ other, match: getDuoMatch(id, other) }))
    .sort((a, b) => a.match.score - b.match.score || SCHOOL_ORDER.indexOf(a.other) - SCHOOL_ORDER.indexOf(b.other));
  const bottom = candidates[0];
  return { school: getSchool(bottom.other), score: bottom.match.score, label: bottom.match.label };
}

export function parseFromSchool(raw: string | null | undefined): SchoolId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (SCHOOL_ORDER as string[]).includes(value) ? (value as SchoolId) : null;
}

export function buildInviteUrl(origin: string, basePath: string, schoolId: SchoolId): string {
  const base = basePath.replace(/\/+$/, '');
  return `${origin.replace(/\/+$/, '')}${base}/crazy-style/?from=${schoolId}`;
}

/* ==========================================================================
   配文（复制到朋友圈 / 小红书）
   ========================================================================== */
export interface CrazyDuoPayload {
  other: School;
  score: number;
  label: MatchLabel;
  comment: string;
  tip: string;
}

export interface CrazyCaptionInput {
  score: CrazyScore;
  duo?: CrazyDuoPayload | null;
}

export function buildCrazyStyleCaption(input: CrazyCaptionInput): string {
  const { score, duo } = input;
  const school = getSchool(score.schoolId);
  const buddy = buddyFor(score.schoolId);
  const rival = rivalFor(score.schoolId);
  const lines = [
    `我的职场发疯文学流派：${school.title}`,
    `发疯文学浓度 ${score.score}/100 · ${school.schoolLabel}`,
    `金句：${school.quote}`,
    `文学批注：${school.verdict}`,
    `天选发疯搭子：${buddy.school.title}（合拍 ${buddy.score}%）`,
    `职场静音天敌：${rival.school.title}（默契 ${rival.score}%）`,
  ];
  if (duo) {
    lines.push(`双人发疯合拍：${school.title} × ${duo.other.title} · ${duo.label} ${duo.score}%`);
  }
  lines.push(`你是哪种发疯流派？来测：${CRAZY_SHARE_URL}`);
  lines.push(CRAZY_CAPTION_HASHTAGS);
  return lines.join('\n');
}