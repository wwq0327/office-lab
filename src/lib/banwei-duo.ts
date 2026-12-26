/**
 * 班味浓度化验单 · 双人「班味合拍」与同类路径占比（纯前端，零后端）。
 * 同类占比口径：滑块取 0/25/50/75/100 五档 × 2 项多选全子集 × 4 种快问，
 * 共 409,600 条常见作答路径的确定性分布，用于趣味自嘲，不代表真实人群抽样。
 */

export type BanweiCode = 'BW-01' | 'BW-02' | 'BW-03' | 'BW-04' | 'BW-05' | 'BW-06';

export const BANWEI_CODE_ORDER: BanweiCode[] = [
  'BW-01',
  'BW-02',
  'BW-03',
  'BW-04',
  'BW-05',
  'BW-06',
];

export const BANWEI_DUO_TITLES: Record<BanweiCode, string> = {
  'BW-01': '班味过敏星人',
  'BW-02': '班味轻度携带者',
  'BW-03': '班味中度上头',
  'BW-04': '班味深度入味',
  'BW-05': '班味焊在工位',
  'BW-06': '行走的工牌 · 班味满格',
};

export const BANWEI_PATH_TOTAL = 409600;

export const BANWEI_RARITY_COUNTS: Record<BanweiCode, number> = {
  'BW-01': 65664,
  'BW-02': 162000,
  'BW-03': 131227,
  'BW-04': 44502,
  'BW-05': 6104,
  'BW-06': 103,
};

export function isBanweiCode(value: string | null | undefined): value is BanweiCode {
  return Boolean(value) && (BANWEI_CODE_ORDER as string[]).includes(value as string);
}

export function parseFromBanwei(raw: string | null | undefined): BanweiCode | null {
  if (!raw) return null;
  const value = raw.trim().toUpperCase();
  return isBanweiCode(value) ? value : null;
}

export function banweiRarityPercent(code: BanweiCode): number {
  return Math.round((BANWEI_RARITY_COUNTS[code] / BANWEI_PATH_TOTAL) * 1000) / 10;
}

/** Compact percentage label (0.03% kept two decimals when < 0.1). */
export function banweiRarityPercentText(code: BanweiCode): string {
  const pct = (BANWEI_RARITY_COUNTS[code] / BANWEI_PATH_TOTAL) * 100;
  return pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1);
}

export function banweiRarityLabel(code: BanweiCode): string {
  return `同类占比约 ${banweiRarityPercentText(code)}%`;
}

export function banweiRarityNote(code: BanweiCode): string {
  return `同类约 ${banweiRarityPercentText(code)}%（40.96 万条常见作答路径口径）`;
}

export function buildBanweiInviteUrl(origin: string, basePath: string, code: BanweiCode): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/banwei-lab/?from=${code}`;
}

export type BanweiDuoLabel = '同味相投' | '顺手同频' | '需要磨合' | '互相拉扯';

export interface BanweiDuoReport {
  a: BanweiCode;
  b: BanweiCode;
  other: BanweiCode;
  score: number;
  label: BanweiDuoLabel;
  headline: string;
  comment: string;
  tip: string;
}

type DuoCopy = Omit<BanweiDuoReport, 'a' | 'b' | 'other'>;

function key(a: BanweiCode, b: BanweiCode): string {
  return [a, b].sort().join('+');
}

const DUO_COPY: Record<string, DuoCopy> = {
  'BW-01+BW-01': {
    score: 98,
    label: '同味相投',
    headline: '双人净化舱',
    comment: '两个过敏星人凑一起，下班第一件事互相检查谁还带着工牌；你俩的工位空气都清新两度。',
    tip: '别一起吐槽到忘了打卡，也别一起把群消息静音到周一。',
  },
  'BW-01+BW-02': {
    score: 91,
    label: '同味相投',
    headline: '一个易感，一个轻症',
    comment: '过敏星人负责拉响警报，轻度携带者负责说“还好吧”；你俩可以互相把班味挡在茶水间外。',
    tip: '周末约饭别聊工作，给彼此留一点无班味时间。',
  },
  'BW-01+BW-03': {
    score: 74,
    label: '需要磨合',
    headline: '一个想跑，一个上头',
    comment: '一个闻到班味就想跑，一个张嘴就是“对齐一下”；过敏星人负责翻译成人话，中度上头负责记得下班。',
    tip: '约个共同的下班闹钟，谁先喊“对齐”谁请奶茶。',
  },
  'BW-01+BW-04': {
    score: 55,
    label: '互相拉扯',
    headline: '两个时区的同事',
    comment: '过敏星人嫌对方周末回消息太快，深度入味嫌对方下班失联太彻底；你俩的群聊像隔着两个时区。',
    tip: '先约法三章周末免打扰，工作消息只发重点。',
  },
  'BW-01+BW-05': {
    score: 48,
    label: '互相拉扯',
    headline: '摘工牌与焊工牌',
    comment: '一个拼命摘工牌，一个工牌焊在脖子上；每天最大的分歧是“周末要不要看群”。',
    tip: '别急着纠正对方，先一起准点吃顿不看手机的饭。',
  },
  'BW-01+BW-06': {
    score: 42,
    label: '互相拉扯',
    headline: '新人照镜子现场',
    comment: '过敏星人看到满格工牌只想报警，满格工牌看对方像看刚入职的自己；互相提醒，也互相别嫌弃。',
    tip: '满格那位负责教业务，过敏那位负责提醒他下班。',
  },
  'BW-02+BW-02': {
    score: 94,
    label: '同味相投',
    headline: '双倍轻度快乐',
    comment: '两个轻度携带者凑一起，周一互相问一句“你也困？”周五同时消失；班味刚刚好，快乐不打折。',
    tip: '可以一起吐槽，但别一起把“收到”拖到第二天。',
  },
  'BW-02+BW-03': {
    score: 86,
    label: '同味相投',
    headline: '一张一弛，工位刚好',
    comment: '轻度携带者负责把话题从 OKR 拉回午饭，中度上头负责在关键时刻提醒进度；一个松弛，一个托底。',
    tip: '开会前让轻度那位先定个准点结束时间。',
  },
  'BW-02+BW-04': {
    score: 68,
    label: '需要磨合',
    headline: '周末已读不回教学现场',
    comment: '一个还能睡两觉缓过来，一个周末秒回消息；轻度携带者需要教对方“已读不回不是失礼”。',
    tip: '先从周末半天不看群开始练习。',
  },
  'BW-02+BW-05': {
    score: 52,
    label: '互相拉扯',
    headline: '两个周末',
    comment: '轻度携带者周末睡到自然醒，焊在工位那位已经发了三条周报；你俩隔着一条“请勿打扰”的河。',
    tip: '让焊在工位的人学一句“我周一再处理”。',
  },
  'BW-02+BW-06': {
    score: 44,
    label: '互相拉扯',
    headline: '刚沾味 vs 已入味',
    comment: '一个刚沾点班味，一个已经满格；轻度携带者看着对方，默默把工牌往包里塞了塞。',
    tip: '别被满格那位带跑，先一起守住周末。',
  },
  'BW-03+BW-03': {
    score: 90,
    label: '同味相投',
    headline: '口头禅自动对齐',
    comment: '两个中度上头坐一起，“闭环”“抓手”“对齐”自动接龙；午休时又同时清醒过来，决定先点奶茶。',
    tip: '每天互相提醒一次：说人话，少说黑话。',
  },
  'BW-03+BW-04': {
    score: 80,
    label: '顺手同频',
    headline: '一个说清楚，一个做完',
    comment: '中度上头负责把事说明白，深度入味负责把事做完；只要别在周五晚上七点还在拉齐，你们就是黄金搭子。',
    tip: '把“再对齐一下”改成“还有哪件没定”，会议能短一半。',
  },
  'BW-03+BW-05': {
    score: 61,
    label: '需要磨合',
    headline: '找回自己 vs 再弄五分钟',
    comment: '中度上头还知道下班要找回自己，焊在工位那位已经和椅子长在一起；一个负责拉，一个负责“再弄五分钟”。',
    tip: '下班时直接走到对方工位旁边等，比发消息有用。',
  },
  'BW-03+BW-06': {
    score: 50,
    label: '互相拉扯',
    headline: '入门与满格',
    comment: '中度上头看满格工牌满眼心疼，满格工牌看对方觉得“你还没入门”；建议先从一起准点吃午饭开始。',
    tip: '少比较浓度，多交流怎么把工牌摘下来。',
  },
  'BW-04+BW-04': {
    score: 88,
    label: '同味相投',
    headline: '深度入味双人组',
    comment: '两个深度入味凑一块，开会不用建群，一个眼神就知道“这需求又要改”；班味浓，但默契也是真的。',
    tip: '太懂彼此也会一起卷过头，记得轮流当那个先走的人。',
  },
  'BW-04+BW-05': {
    score: 78,
    label: '顺手同频',
    headline: '一个干完，一个守好',
    comment: '深度入味负责把活干完，焊在工位负责把工位守好；你俩的加班夜宵都能凑出满减。',
    tip: '凑满减可以，别凑出“全组最后一个走”的奖杯。',
  },
  'BW-04+BW-06': {
    score: 62,
    label: '需要磨合',
    headline: '下班生活 vs 公司钉子户',
    comment: '深度入味还有下班生活，满格工牌已经和公司长在一起；一个负责提醒吃饭，一个负责提醒交周报。',
    tip: '让满格那位跟着你准点走一次，你会发现天没塌。',
  },
  'BW-05+BW-05': {
    score: 84,
    label: '同味相投',
    headline: '整层楼最晚熄的灯',
    comment: '两个焊在工位的人坐一起，整层楼最晚熄的灯就是你们；只不过一个在赶工，一个在等对方一起走。',
    tip: '互相设一个“最晚 19:00”的下班闹钟，谁超时谁请酸奶。',
  },
  'BW-05+BW-06': {
    score: 76,
    label: '顺手同频',
    headline: '工位钉子户与工位本体',
    comment: '一个以工位为家，一个干脆成了工位的一部分；你俩配合项目推进飞快，就是记得偶尔抬头看看窗外。',
    tip: '午饭别在工位吃，下楼走十分钟也算下班。',
  },
  'BW-06+BW-06': {
    score: 80,
    label: '顺手同频',
    headline: '镜像公司',
    comment: '两个满格工牌坐一起，公司像开了镜像模式；你俩连叹气都能同频，连外卖都点同一家。',
    tip: '互相监督准点关机吧，班味再满，也要留一格给自己。',
  },
};

export function getBanweiDuo(a: BanweiCode, b: BanweiCode): BanweiDuoReport {
  const copy = DUO_COPY[key(a, b)];
  if (!copy) throw new Error(`Missing banwei duo copy for ${a} + ${b}`);
  return { a, b, other: b, ...copy };
}

export function buildBanweiDuoCaptionLine(myCode: BanweiCode, otherCode: BanweiCode): string {
  const report = getBanweiDuo(myCode, otherCode);
  return `双人班味合拍：我和「${BANWEI_DUO_TITLES[otherCode]}」是「${report.headline}」${report.score}%（${report.label}）——${report.comment}`;
}

export const BANWEI_DUO_PAIR_COUNT = Object.keys(DUO_COPY).length;
