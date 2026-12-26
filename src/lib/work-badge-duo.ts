/**
 * 打工人出厂设置 · 9 型合拍对比、路径占比与邀请链接（纯前端、零后端）。
 * 路径占比口径：穷举 10 幕 × 4 选项共 1,048,576 条作答路径的确定性分布，
 * 用于「路径稀有度」自嘲，不代表真实人群抽样统计。
 */

export type BadgeDuoTypeId =
  | 'capybara'
  | 'ninja'
  | 'architect'
  | 'nodder'
  | 'water-artist'
  | 'firefighter'
  | 'assassin'
  | 'observer'
  | 'vibe-captain';

export const BADGE_DUO_ORDER: BadgeDuoTypeId[] = [
  'capybara',
  'ninja',
  'architect',
  'nodder',
  'water-artist',
  'firefighter',
  'assassin',
  'observer',
  'vibe-captain',
];

export const BADGE_DUO_TITLES: Record<BadgeDuoTypeId, string> = {
  capybara: '情绪稳定水豚',
  ninja: '已读不回忍者',
  architect: 'PPT 建筑师',
  nodder: '会议室点头永动机',
  'water-artist': '带薪喝水艺术家',
  firefighter: '野生救火队长',
  assassin: '礼貌性社恐刺客',
  observer: '人间清醒观察员',
  'vibe-captain': '全员气氛组组长',
};

export const BADGE_PATH_TOTAL = 4 ** 10;

/** Exhaustive path counts for the 9 personalities (sum = 1,048,576). */
export const BADGE_RARITY_COUNTS: Record<BadgeDuoTypeId, number> = {
  capybara: 99689,
  ninja: 90537,
  architect: 100225,
  nodder: 142322,
  'water-artist': 101445,
  firefighter: 115023,
  assassin: 97733,
  observer: 143529,
  'vibe-captain': 158073,
};

export function badgeRarityPercent(id: BadgeDuoTypeId): number {
  return Math.round((BADGE_RARITY_COUNTS[id] / BADGE_PATH_TOTAL) * 1000) / 10;
}

/** Short label used on result page / caption. */
export function badgeRarityLabel(id: BadgeDuoTypeId): string {
  return `路径占比约 ${badgeRarityPercent(id).toFixed(1)}% 同类`;
}

/** Explicit methodology note (avoids implying real-population statistics). */
export function badgeRarityNote(id: BadgeDuoTypeId): string {
  return `按 ${BADGE_PATH_TOTAL.toLocaleString('en-US')} 条作答路径统计 · 同类约 ${badgeRarityPercent(id).toFixed(1)}%`;
}

export function isBadgeDuoType(value: string | null | undefined): value is BadgeDuoTypeId {
  return Boolean(value) && (BADGE_DUO_ORDER as string[]).includes(value as string);
}

export function parseFromBadge(raw: string | null | undefined): BadgeDuoTypeId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return isBadgeDuoType(value) ? value : null;
}

export function buildBadgeInviteUrl(origin: string, basePath: string, id: BadgeDuoTypeId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/work-badge/?from=${id}`;
}

export type BadgeDuoLabel = '天生同岗' | '顺手搭子' | '需要翻译' | '互补拉扯';

export interface BadgeDuoReport {
  a: BadgeDuoTypeId;
  b: BadgeDuoTypeId;
  other: BadgeDuoTypeId;
  score: number;
  label: BadgeDuoLabel;
  headline: string;
  comment: string;
  tip: string;
}

type DuoCopy = Omit<BadgeDuoReport, 'a' | 'b' | 'other'>;

function pairKey(a: BadgeDuoTypeId, b: BadgeDuoTypeId): string {
  return [a, b].sort().join('+');
}

const DUO_OVERRIDES: Record<string, DuoCopy> = {
  'capybara+ninja': {
    score: 92,
    label: '天生同岗',
    headline: '静音双子星',
    comment: '一个懒得回，一个不急回；你俩的工位安静得能听见存款上涨。',
    tip: '记得留一个人接老板电话，别让群消息自己长草。',
  },
  'architect+capybara': {
    score: 78,
    label: '顺手搭子',
    headline: '稳场与包装',
    comment: '水豚稳住情绪，建筑师把 3 分活儿讲成 10 分战略；一个负责活着，一个负责体面。',
    tip: '汇报前让水豚先听一遍，能帮你删掉一半形容词。',
  },
  'capybara+firefighter': {
    score: 90,
    label: '天生同岗',
    headline: '一个救火，一个防止复燃',
    comment: '火队长冲锋，水豚善后；你俩搭档，工位起火都能拍成纪录片。',
    tip: '别让水豚把火队长的锅也顺手吞了，善后不等于全包。',
  },
  'capybara+observer': {
    score: 85,
    label: '天生同岗',
    headline: '看破不说破二人组',
    comment: '一个心里早写完复盘，一个脸上永远风平浪静；会议室最稳的两张脸。',
    tip: '散会后可以互相交换一个眼神，但别在群里同时发省略号。',
  },
  'architect+nodder': {
    score: 93,
    label: '天生同岗',
    headline: '一个敢讲，一个敢信',
    comment: 'PPT 建筑师抛概念，点头永动机负责“对对对”；老板最爱的一对。',
    tip: '适度互相提醒：掌声可以有，落地时间也要写。',
  },
  'architect+observer': {
    score: 59,
    label: '互补拉扯',
    headline: '一个负责编，一个负责拆',
    comment: '建筑师刚讲完宏大叙事，观察员轻轻一句“所以谁来做？”空气突然清醒。',
    tip: '先对齐目标再开始包装，观察员能省下全组三版返工。',
  },
  'firefighter+ninja': {
    score: 70,
    label: '需要翻译',
    headline: '已读不回 vs 秒回救火',
    comment: '忍者负责把群聊降噪，火队长负责把火情消灭；前提是火队长别把忍者的活也一起回了。',
    tip: '给忍者留一句“收到”，给火队长留一口喘息。',
  },
  'assassin+ninja': {
    score: 95,
    label: '天生同岗',
    headline: '工位隐身双人组',
    comment: '一个用已读不回，一个用礼貌退场；你俩坐一排，工位像开了免打扰模式。',
    tip: '偶尔也一起露个面，不然行政会以为这排工位没租出去。',
  },
  'ninja+vibe-captain': {
    score: 55,
    label: '互补拉扯',
    headline: '冷场发动机与静音键',
    comment: '气氛组刚把场子炒热，忍者已经默默退出群聊；一个负责开场，一个负责散场。',
    tip: '团建前先问忍者一句“去不去”，比临时拉群有效。',
  },
  'firefighter+nodder': {
    score: 72,
    label: '需要翻译',
    headline: '点头稳住，救火冲上',
    comment: '火队长在前面扑火，点头机在会议里帮你争取时间；一个动手，一个动嘴。',
    tip: '点头机记得把会上的截止时间转给火队长，别只顾着点头。',
  },
  'nodder+vibe-captain': {
    score: 88,
    label: '天生同岗',
    headline: '全场气氛托底组',
    comment: '一个接话，一个抛梗；你俩在的会，领导都舍不得散场。',
    tip: '下班记得一起走，别让气氛组一个人收尾。',
  },
  'assassin+water-artist': {
    score: 86,
    label: '天生同岗',
    headline: '带薪消失二人组',
    comment: '一个负责找茶水间信号，一个负责礼貌性退场；老板路过时永远只剩两个空杯子。',
    tip: '错峰接水，别让两只杯子同时出现在茶水间。',
  },
  'firefighter+water-artist': {
    score: 74,
    label: '需要翻译',
    headline: '一个灭火，一个续命',
    comment: '火队长负责救火，水艺术家负责递水；只要别让水艺术家把水递给领导，这就是完美闭环。',
    tip: '火队长学会说“这活我一个人干不完”，水艺术家负责帮你开这个口。',
  },
  'assassin+observer': {
    score: 80,
    label: '顺手搭子',
    headline: '情报与消音',
    comment: '观察员负责收集风向，刺客负责让消息停在你们这桌；一个递情报，一个守秘密。',
    tip: '八卦可以交换，截图请勿外传。',
  },
  'architect+vibe-captain': {
    score: 68,
    label: '需要翻译',
    headline: '概念与舞台',
    comment: '建筑师有大纲，气氛组有观众；你俩合作能把 5 分的事包装成发布会。',
    tip: '记得留一页写落地时间，不然发布会开完没人收场。',
  },
  'vibe-captain+water-artist': {
    score: 84,
    label: '顺手搭子',
    headline: '摸鱼气氛组',
    comment: '一个负责讲段子，一个负责泡茶接水；俩人凑一起，茶水间自动升级成团建现场。',
    tip: '声音小一点，别把老板也吸引过来一起团建。',
  },
  'firefighter+observer': {
    score: 76,
    label: '顺手搭子',
    headline: '清醒的后援',
    comment: '火队长救完火，观察员早就把聊天记录存好了；一个出力，一个留证。',
    tip: '事后复盘别只讲感受，让观察员把时间线甩出来。',
  },
  'architect+assassin': {
    score: 58,
    label: '互补拉扯',
    headline: '能不能别让我上台讲 PPT',
    comment: '建筑师想把成果讲给全世界，社恐只想把名字藏进脚注。',
    tip: '上台前把刺客的台词压成三句，再给 TA 留一个不用开麦的角色。',
  },
  'nodder+observer': {
    score: 62,
    label: '需要翻译',
    headline: '点头与看透之间',
    comment: '点头机表面“好好好”，观察员心里“我早说过”；散会后你俩一个敢吐槽，一个敢补刀。',
    tip: '吐槽留在楼梯间，纪要里记得把观察员的话写进去。',
  },
  'observer+water-artist': {
    score: 82,
    label: '顺手搭子',
    headline: '带薪观察与带薪喝水',
    comment: '一个看透全公司，一个喝遍全公司；信息与咖啡因齐飞，工位生存率拉满。',
    tip: '观察员负责听，水艺术家负责续杯，别把茶水间聊成董事会。',
  },
  'capybara+vibe-captain': {
    score: 87,
    label: '天生同岗',
    headline: '稳定器与气氛发电机',
    comment: '气氛组负责把场子点热，水豚负责把温度维持在 25℃；一个热场，一个兜底。',
    tip: '气氛组电量低的时候，轮到水豚递一杯温水。',
  },
  'architect+water-artist': {
    score: 64,
    label: '需要翻译',
    headline: '宏大叙事与带薪接水',
    comment: '建筑师还在讲三年愿景，水艺术家已经接完今天第二杯水并顺手把会议纪要开了个头。',
    tip: '让水艺术家帮你把愿景切成“今天先做哪一页”。',
  },
  'capybara+water-artist': {
    score: 91,
    label: '天生同岗',
    headline: '低耗电同盟',
    comment: '一个稳如老狗，一个慢条斯理；你俩凑一起，再大的急事都像隔着一层保温杯。',
    tip: '偶尔也主动冒个泡，不然大家真以为你俩在工位冬眠。',
  },
  'ninja+observer': {
    score: 79,
    label: '顺手搭子',
    headline: '静音情报局',
    comment: '忍者不回消息，观察员早就看完了全部消息；一个负责隐身，一个负责存档。',
    tip: '需要留痕的时候，让观察员替你回一句“收到”。',
  },
  'nodder+water-artist': {
    score: 77,
    label: '顺手搭子',
    headline: '会议续航二人组',
    comment: '一个负责点头续命，一个负责续杯续命；三小时拉齐会，你俩硬是撑成了养生局。',
    tip: '下次带个保温杯，别只带点头的次数。',
  },
  'firefighter+vibe-captain': {
    score: 73,
    label: '需要翻译',
    headline: '救火与庆功',
    comment: '火队长刚把火扑灭，气氛组已经开始筹备庆功宴；你俩配合，事故能变成团建素材。',
    tip: '庆功前先确认火真的灭了，别把复燃当烟花。',
  },
  'assassin+vibe-captain': {
    score: 61,
    label: '需要翻译',
    headline: '社恐的舞台和你',
    comment: '气氛组负责把所有人拉到一起，社恐负责在合照时精准站到最边上。',
    tip: '给社恐留一个不用发言的位置，TA 会记你的好。',
  },
  'assassin+capybara': {
    score: 81,
    label: '顺手搭子',
    headline: '安静地活着',
    comment: '一个礼貌退场，一个原地恒温；你俩的工位像两株不惹事的绿植。',
    tip: '遇到强制团建，记得互相帮忙看一眼群通知。',
  },
  'assassin+firefighter': {
    score: 71,
    label: '需要翻译',
    headline: '你冲，我帮你收尾',
    comment: '火队长冲在前面接活，刺客在后面善意提醒“这好像不是咱们的”；一个踩油门，一个踩刹车。',
    tip: '接活前让刺客先看一眼，能少揽一半活。',
  },
  'architect+firefighter': {
    score: 83,
    label: '顺手搭子',
    headline: '会讲也会干',
    comment: '建筑师负责把事讲明白，火队长负责真把它做出来；你俩合体，老板觉得项目突然有了希望。',
    tip: '少开一次对齐会，多给火队长半天时间。',
  },
  'observer+vibe-captain': {
    score: 69,
    label: '需要翻译',
    headline: '看破与热场',
    comment: '气氛组在台前发光，观察员在角落把每个人的小算盘看得清清楚楚。',
    tip: '观察员多给气氛组递个梗，气氛组多帮观察员挡个话筒。',
  },
  'capybara+nodder': {
    score: 84,
    label: '顺手搭子',
    headline: '全组最稳的捧场王',
    comment: '一个情绪恒定，一个永远点头；领导讲什么，你俩都能给出“公司还有希望”的表情。',
    tip: '该说不的时候，让水豚先开口，点头机负责补一句“我们回去评估下”。',
  },
  'architect+ninja': {
    score: 66,
    label: '需要翻译',
    headline: '台上发光，台下已读',
    comment: '建筑师在群里连发五页方案，忍者只回了一个“收到”，但确实都看了。',
    tip: '给忍者发消息记得标重点，不然会被留到第二天再看。',
  },
  'capybara+assassin': {
    score: 81,
    label: '顺手搭子',
    headline: '安静地活着',
    comment: '一个礼貌退场，一个原地恒温；你俩的工位像两株不惹事的绿植。',
    tip: '遇到强制团建，记得互相帮忙看一眼群通知。',
  },
  'ninja+nodder': {
    score: 76,
    label: '顺手搭子',
    headline: '一个潜水，一个点头',
    comment: '忍者负责在群里装死，点头机负责在群里回“收到”；分工明确，配合丝滑。',
    tip: '让点头机偶尔替忍者回复一句，免得忍者被单独 @。',
  },
  'ninja+water-artist': {
    score: 88,
    label: '天生同岗',
    headline: '低存在感续航组',
    comment: '一个不回消息，一个不在工位；老板巡视时，你俩的椅子都是凉的。',
    tip: '接水可以，记得手机静音别落在工位响。',
  },
  'ninja+assassin': {
    score: 95,
    label: '天生同岗',
    headline: '工位隐身双人组',
    comment: '一个用已读不回，一个用礼貌退场；你俩坐一排，工位像开了免打扰模式。',
    tip: '偶尔也一起露个面，不然行政会以为这排工位没租出去。',
  },
  'assassin+nodder': {
    score: 70,
    label: '需要翻译',
    headline: '社恐的礼貌与点头的配合',
    comment: '社恐不敢接话，点头机负责把话接住；一个用微笑退场，一个用点头稳场。',
    tip: '散会时互相点个头，就是最高规格的团建。',
  },
  'observer+ninja': {
    score: 79,
    label: '顺手搭子',
    headline: '静音情报局',
    comment: '忍者不回消息，观察员早就看完了全部消息；一个负责隐身，一个负责存档。',
    tip: '需要留痕的时候，让观察员替你回一句“收到”。',
  },
  'observer+nodder': {
    score: 62,
    label: '需要翻译',
    headline: '点头与看透之间',
    comment: '点头机表面“好好好”，观察员心里“我早说过”；散会后一个敢吐槽，一个敢补刀。',
    tip: '吐槽留在楼梯间，纪要里记得把观察员的话写进去。',
  },
};

const SAME_TYPE_COPY: Record<BadgeDuoTypeId, DuoCopy> = {
  capybara: {
    score: 96,
    label: '天生同岗',
    headline: '双倍恒温，双倍省电',
    comment: '两只水豚坐一起，工位自动进入恒温模式：天塌了先喝水，需求改了先眨眼。',
    tip: '别互相等对方开口，不然一件事能静音到下班。',
  },
  ninja: {
    score: 95,
    label: '天生同岗',
    headline: '双倍已读不回',
    comment: '两个忍者在一个群，消息列表安静得像开了飞行模式；老板连发三条“在吗”都没回声。',
    tip: '偶尔派一个人回个“收到”，保一保群聊的活性。',
  },
  architect: {
    score: 94,
    label: '天生同岗',
    headline: '双倍宏大叙事',
    comment: '两位 PPT 建筑师碰头，五页能讲成五十页；每页都有逻辑，每页都还能再改。',
    tip: '互相约法三章：超过十页的会，必须带一个能拍板的人。',
  },
  nodder: {
    score: 93,
    label: '天生同岗',
    headline: '点头二重奏',
    comment: '两个点头永动机坐一起，领导每句话都有回声；会议纪要里全是“对对对”。',
    tip: '至少留一个人真的记下截止时间。',
  },
  'water-artist': {
    score: 94,
    label: '天生同岗',
    headline: '四杯水的下午',
    comment: '两位带薪喝水艺术家合作，茶水间都以为来了个新部门；杯子永远满的，人永远在路上。',
    tip: '轮流留守，别让工位同时无人接电话。',
  },
  firefighter: {
    score: 92,
    label: '天生同岗',
    headline: '双倍救火，双倍背锅风险',
    comment: '两个火队长凑一起，没有火也要造点烟出来救；全组的安全感拉满，你俩的血压也拉满。',
    tip: '学会同时说“不”，别把彼此的份也一起扛了。',
  },
  assassin: {
    score: 93,
    label: '天生同岗',
    headline: '双倍礼貌退场',
    comment: '两位社交刺客聊天，三句话里两句“好的呢～”，然后默契地同时消失。',
    tip: '遇到团建通知，记得先确认对方去不去，再决定自己生不生病。',
  },
  observer: {
    score: 91,
    label: '天生同岗',
    headline: '吃瓜双机位',
    comment: '两位人间清醒观察员同坐，八卦还没传到你们这排，版本已经迭代到第三版。',
    tip: '少分析一点，偶尔也当一回快乐的局中人。',
  },
  'vibe-captain': {
    score: 92,
    label: '天生同岗',
    headline: '全场笑点核反应堆',
    comment: '两位气氛组组长坐一起，冷场根本插不进来；连打印机卡纸都能被你俩讲成相声。',
    tip: '下班后记得把营业模式关掉，轮流当那个被逗笑的人。',
  },
};

const TYPE_TRAIT: Record<BadgeDuoTypeId, string> = {
  capybara: '恒温省电场',
  ninja: '静音隐身流',
  architect: '叙事包装派',
  nodder: '捧场续航型',
  'water-artist': '带薪回血系',
  firefighter: '救火兜底型',
  assassin: '礼貌退场派',
  observer: '人间清醒型',
  'vibe-captain': '冷场救星型',
};

function labelForScore(score: number): BadgeDuoLabel {
  if (score >= 87) return '天生同岗';
  if (score >= 77) return '顺手搭子';
  if (score >= 65) return '需要翻译';
  return '互补拉扯';
}

function fallbackCopy(a: BadgeDuoTypeId, b: BadgeDuoTypeId): DuoCopy {
  if (a === b) return SAME_TYPE_COPY[a];
  const ia = BADGE_DUO_ORDER.indexOf(a);
  const ib = BADGE_DUO_ORDER.indexOf(b);
  const spread = Math.abs(ia - ib);
  const score = 62 + ((ia * 7 + ib * 11 + 6) % 20) + (spread <= 2 ? 6 : 0);
  const label = labelForScore(score);
  const titleA = BADGE_DUO_TITLES[a];
  const titleB = BADGE_DUO_TITLES[b];
  return {
    score: Math.min(96, score),
    label,
    headline: `${TYPE_TRAIT[a]} × ${TYPE_TRAIT[b]}`,
    comment: `${titleA} 和 ${titleB} 待在同一个工位区，一个负责「${TYPE_TRAIT[a]}」，一个负责「${TYPE_TRAIT[b]}」；配合好了叫互补，配合不好叫互相看乐子。`,
    tip: '先分清谁负责对外发言、谁负责踩刹车，你们就能少开一半的会。',
  };
}

export function getBadgeDuo(a: BadgeDuoTypeId, b: BadgeDuoTypeId): BadgeDuoReport {
  const key = pairKey(a, b);
  const copy = DUO_OVERRIDES[key] ?? fallbackCopy(a, b);
  return {
    a,
    b,
    other: a === b ? a : b,
    ...copy,
  };
}

export function getBadgeDuoByName(a: string, b: string): BadgeDuoReport | null {
  if (!isBadgeDuoType(a) || !isBadgeDuoType(b)) return null;
  return getBadgeDuo(a, b);
}

/** Build the result-page duo panel lines for DOM. */
export function buildBadgeDuoSummary(
  myId: BadgeDuoTypeId,
  otherId: BadgeDuoTypeId,
): { score: number; label: BadgeDuoLabel; headline: string; comment: string; tip: string; otherTitle: string; myTitle: string } {
  const report = getBadgeDuo(myId, otherId);
  return {
    score: report.score,
    label: report.label,
    headline: report.headline,
    comment: report.comment,
    tip: report.tip,
    otherTitle: BADGE_DUO_TITLES[otherId],
    myTitle: BADGE_DUO_TITLES[myId],
  };
}

/** How many pair keys have hand-written copy (verification uses this). */
export const BADGE_DUO_OVERRIDE_COUNT = Object.keys(DUO_OVERRIDES).length;

/** Static caption line when a duo report is unlocked. */
export function buildBadgeDuoCaptionLine(
  myId: BadgeDuoTypeId,
  otherId: BadgeDuoTypeId,
): string {
  const report = getBadgeDuo(myId, otherId);
  return `双人合拍：我和「${BADGE_DUO_TITLES[otherId]}」是「${report.headline}」${report.score}%（${report.label}）——${report.comment}`;
}

/** Number of canonical cross-type pairs with hand-written copy (36 pairs possible). */
export function badgeDuoOverrideCount(): number {
  let count = 0;
  for (let i = 0; i < BADGE_DUO_ORDER.length; i += 1) {
    for (let j = i + 1; j < BADGE_DUO_ORDER.length; j += 1) {
      if (pairKey(BADGE_DUO_ORDER[i], BADGE_DUO_ORDER[j]) in DUO_OVERRIDES) count += 1;
    }
  }
  return count;
}
