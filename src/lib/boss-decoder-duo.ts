/**
 * 老板话术听译器 · 双人反画饼默契对比、路径稀有度与邀请链接（纯前端、零后端）。
 * 路径稀有度口径：穷举 5 幕 × 4 选项共 4⁵ = 1024 条作答路径的确定性分布，
 * 用于「反画饼稀有度」自嘲，不代表真实人群抽样统计。
 */

import type { DuoReportView, RarityView } from './quiz-engine/types';

export type BossResultId = 'believer' | 'catcher' | 'half-awake' | 'translator' | 'immune';

export const BOSS_RESULT_ORDER: BossResultId[] = [
  'believer',
  'catcher',
  'half-awake',
  'translator',
  'immune',
];

export const BOSS_RESULT_TITLES: Record<BossResultId, string> = {
  believer: '画饼品鉴萌新',
  catcher: '老实接饼侠',
  'half-awake': '半醒打工人',
  translator: '潜台词听译官',
  immune: '反画饼满级选手',
};

export const BOSS_RESULT_GRADES: Record<BossResultId, string> = {
  believer: 'C 级',
  catcher: 'B 级',
  'half-awake': 'A 级',
  translator: 'S 级',
  immune: 'SSS 级',
};

export const BOSS_PATH_TOTAL = 4 ** 5;

/** Exhaustive path counts for the 5 immunity levels (sum = 1024). */
export const BOSS_RARITY_COUNTS: Record<BossResultId, number> = {
  believer: 73,
  catcher: 441,
  'half-awake': 436,
  translator: 65,
  immune: 9,
};

const BOSS_RARITY_META: Record<BossResultId, { tier: string; route: string }> = {
  believer: { tier: '小众', route: '全盘接收路线' },
  catcher: { tier: '大众', route: '老实接饼路线' },
  'half-awake': { tier: '主流', route: '半醒拉扯路线' },
  translator: { tier: '稀有', route: '听译官清醒路线' },
  immune: { tier: '极稀有', route: '满级清醒路线' },
};

export function isBossResultId(value: string | null | undefined): value is BossResultId {
  return Boolean(value) && (BOSS_RESULT_ORDER as string[]).includes(value as string);
}

export function bossRarityPercent(id: BossResultId): number {
  return Math.round((BOSS_RARITY_COUNTS[id] / BOSS_PATH_TOTAL) * 1000) / 10;
}

export function bossRarityView(id: BossResultId): RarityView {
  const percent = bossRarityPercent(id);
  const { tier, route } = BOSS_RARITY_META[id];
  return {
    tier,
    route,
    percent,
    percentText: `${percent.toFixed(1)}%`,
    label: `全站约 ${percent.toFixed(1)}% 打工人走过这条${route}`,
    note: `按 4⁵ = ${BOSS_PATH_TOTAL} 条作答路径穷举（非人群抽样）`,
    short: `${tier} ${percent.toFixed(1)}%`,
    method: `4⁵ = ${BOSS_PATH_TOTAL} 条路径`,
    footerNote: `反画饼稀有度 ${tier} ${percent.toFixed(1)}%`,
  };
}

export function parseFromBoss(raw: string | null | undefined): BossResultId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return isBossResultId(value) ? value : null;
}

export function buildBossInviteUrl(origin: string, basePath: string, id: BossResultId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/boss-decoder/?from=${id}`;
}

export type BossDuoLabel =
  | '联手拆饼双雄'
  | '清醒搭子'
  | '一个拆一个接'
  | '一个画一个吃'
  | '半醒互助组'
  | '接饼难兄难弟';

export interface BossDuoReport {
  a: BossResultId;
  b: BossResultId;
  score: number;
  label: BossDuoLabel;
  headline: string;
  comment: string;
  tip: string;
  myTitle: string;
  myGrade: string;
  otherTitle: string;
  otherGrade: string;
}

type DuoCopy = Pick<BossDuoReport, 'score' | 'label' | 'headline' | 'comment' | 'tip'>;

interface DuoEntry extends DuoCopy {
  a: BossResultId;
  b: BossResultId;
}

/** 5 种段位两两组合（含同段位）共 15 组，全部手写文案。 */
const BOSS_DUO_ENTRIES: DuoEntry[] = [
  {
    a: 'believer',
    b: 'believer',
    score: 86,
    label: '接饼难兄难弟',
    headline: '双倍感动，双倍接盘',
    comment:
      '两位品鉴萌新凑一桌，老板一句「年轻人多锻炼」你俩能感动到互发加油表情包；饼来饼往，气氛极其祥和。',
    tip: '下次先互相提醒一句：问清截止时间，再感动。',
  },
  {
    a: 'believer',
    b: 'catcher',
    score: 82,
    label: '接饼难兄难弟',
    headline: '一个全信，一个全接',
    comment:
      '一个把「很简单」当承诺，一个边点头边把活揽下；老板的饼在你俩这儿从不落空，只是都落在你们工位。',
    tip: '至少让接饼侠问一句「优先级怎么排」，能少接两成。',
  },
  {
    a: 'believer',
    b: 'half-awake',
    score: 70,
    label: '半醒互助组',
    headline: '一个感动，一个算账',
    comment:
      '萌新负责相信，半醒负责在心里算工时；你俩配合好了叫互补，配合不好叫一个敢接一个敢哭。',
    tip: '让半醒的那位替你开口问范围，别只在自己心里算账。',
  },
  {
    a: 'believer',
    b: 'translator',
    score: 58,
    label: '一个画一个吃',
    headline: '字幕还没滚完，饼已咽下',
    comment:
      '听译官刚把潜台词翻译完，萌新已经回了「好的没问题」；字幕组还在加载，饼已经消化完毕。',
    tip: '翻译完先按暂停，让听译官把反杀句递过去再回老板。',
  },
  {
    a: 'believer',
    b: 'immune',
    score: 52,
    label: '一个画一个吃',
    headline: '一个拆饼，一个捧场',
    comment:
      '满级选手把饼拆成三块，萌新把拆下来的饼又拼回去还多要了一口；一个负责清醒，一个负责给老板鼓掌。',
    tip: '拆饼的负责说，吃饼的负责点头，但点头前先看拆饼的那位一眼。',
  },
  {
    a: 'catcher',
    b: 'catcher',
    score: 80,
    label: '接饼难兄难弟',
    headline: '双倍「好的」，双倍加班',
    comment:
      '两个老实人凑一桌，老板派活像点外卖：一单接一单，备注还都写「都行」；你俩的边界线今天也在加班。',
    tip: '约好每次一人先说「我排一下优先级」，别同时说「好的」。',
  },
  {
    a: 'catcher',
    b: 'half-awake',
    score: 76,
    label: '半醒互助组',
    headline: '一个先应，一个补问',
    comment:
      '半醒的负责问两句，接饼侠负责先应下来；把那句「好的，不过……」练熟，你俩都能准点下班。',
    tip: '接话前让半醒的那位把「不过」两个字递过来。',
  },
  {
    a: 'catcher',
    b: 'translator',
    score: 73,
    label: '清醒搭子',
    headline: '一个听得出，一个敢开口',
    comment:
      '听译官负责识别「很简单」的真实工期，接饼侠负责把「好的」改成「收到，几点要」；你俩只差一个敢字。',
    tip: '让听译官把反杀句写进群公告，接饼侠每天复制一遍。',
  },
  {
    a: 'catcher',
    b: 'immune',
    score: 66,
    label: '一个拆一个接',
    headline: '拆完那半张，还是落到你手里',
    comment:
      '满级选手负责把饼拆成排期，接饼侠负责把拆完的那半张默默接下；配合好了叫分工，配合不好叫白拆。',
    tip: '拆完先分好谁做哪块，别让接饼侠又默默全接。',
  },
  {
    a: 'half-awake',
    b: 'half-awake',
    score: 87,
    label: '半醒互助组',
    headline: '双人交换眼神，双倍心算',
    comment:
      '两位半醒打工人碰头，一个算账一个犹豫；老板话音未落，你俩已经开始交换眼神：这活儿得问清楚。',
    tip: '下次别只交换眼神，派一个人把范围和节点直接发群里。',
  },
  {
    a: 'half-awake',
    b: 'translator',
    score: 89,
    label: '清醒搭子',
    headline: '一个听弦外之音，一个把话圆回来',
    comment:
      '听译官负责听出弦外之音，半醒打工人负责把话圆回来；配合下来，既不得罪老板，也不委屈自己。',
    tip: '一个唱白脸一个唱红脸可以，但截止时间得由清醒的那位定。',
  },
  {
    a: 'half-awake',
    b: 'immune',
    score: 90,
    label: '清醒搭子',
    headline: '一个按锅盖，一个递台阶',
    comment:
      '满级选手按锅盖，半醒打工人递台阶；你俩把反画饼干成了双人相声，老板还觉得你们挺配合。',
    tip: '别把半醒的那位当传声筒，偶尔也让 TA 练练当场拒绝。',
  },
  {
    a: 'translator',
    b: 'translator',
    score: 94,
    label: '清醒搭子',
    headline: '双字幕组，实时听译',
    comment:
      '两个听译官同坐，老板一句「有空看一眼」能被你俩译出三层含义，还顺手把范围写进了会议纪要。',
    tip: '偶尔关一下字幕组，不然老板咳嗽一声你们都要分析动机。',
  },
  {
    a: 'translator',
    b: 'immune',
    score: 93,
    label: '联手拆饼双雄',
    headline: '一个按锅盖，一个做字幕',
    comment:
      '一个负责按锅盖，一个负责做字幕；老板的话传到你们这桌，自动变成可执行清单和明确截止时间。',
    tip: '一个对外确认，一个对内留痕，反杀句记得抄进群公告。',
  },
  {
    a: 'immune',
    b: 'immune',
    score: 97,
    label: '联手拆饼双雄',
    headline: '饼刚出锅，锅盖已被按死',
    comment:
      '老板刚张嘴，你俩已经把范围、节点和验收人列成表；饼还没出锅就被联手拆成排期，谁也没伤和气。',
    tip: '别把老板逼到只能说「再想想」，留半句面子，饼更好拆。',
  },
];

function canonicalPair(a: BossResultId, b: BossResultId): [BossResultId, BossResultId] {
  return BOSS_RESULT_ORDER.indexOf(a) <= BOSS_RESULT_ORDER.indexOf(b) ? [a, b] : [b, a];
}

const BOSS_DUO_MAP = new Map<string, DuoEntry>(
  BOSS_DUO_ENTRIES.map((entry) => [`${entry.a}|${entry.b}`, entry]),
);

export function getBossDuo(myId: string, otherId: string): BossDuoReport | null {
  if (!isBossResultId(myId) || !isBossResultId(otherId)) return null;
  const [a, b] = canonicalPair(myId, otherId);
  const copy = BOSS_DUO_MAP.get(`${a}|${b}`);
  if (!copy) return null;
  return {
    a,
    b,
    score: copy.score,
    label: copy.label,
    headline: copy.headline,
    comment: copy.comment,
    tip: copy.tip,
    myTitle: BOSS_RESULT_TITLES[myId],
    myGrade: BOSS_RESULT_GRADES[myId],
    otherTitle: BOSS_RESULT_TITLES[otherId],
    otherGrade: BOSS_RESULT_GRADES[otherId],
  };
}

export function getBossDuoView(myId: string, otherId: string): DuoReportView | null {
  const report = getBossDuo(myId, otherId);
  if (!report) return null;
  return {
    score: report.score,
    label: report.label,
    headline: report.headline,
    comment: report.comment,
    tip: report.tip,
    myTitle: report.myTitle,
    myGrade: report.myGrade,
    otherTitle: report.otherTitle,
    otherGrade: report.otherGrade,
  };
}

/** How many canonical pairs have hand-written copy (verification uses this). */
export const BOSS_DUO_ENTRY_COUNT = BOSS_DUO_ENTRIES.length;

export const BOSS_DUO_PAIR_COUNT = BOSS_RESULT_ORDER.length * (BOSS_RESULT_ORDER.length + 1) / 2;

export function buildBossDuoCaptionLine(myId: BossResultId, otherId: BossResultId): string {
  const report = getBossDuo(myId, otherId);
  if (!report) return '';
  return `双人反画饼默契：我和「${report.otherTitle}」是「${report.label}」${report.score}%——${report.comment}`;
}

export const BOSS_DUO_INVITE_LABEL = '邀请同事测反画饼默契';
export const BOSS_DUO_INVITE_DONE_LABEL = '挑战链接已复制 ✓';
export const BOSS_DUO_INVITE_SUB_LABEL = '复制挑战链接';
export const BOSS_DUO_INVITE_TOAST = '反画饼挑战链接已复制，发给同事测完自动解锁双人默契对比';
export const BOSS_DUO_INVITE_FAIL_TOAST = '复制被拦了，请手动复制挑战链接';
export const BOSS_DUO_INVITE_NOTE =
  '双人玩法：点「邀请同事测反画饼默契」复制带 ?from= 的挑战链接，同事测完自动解锁双人反画饼默契对比卡。';
