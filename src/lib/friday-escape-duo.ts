/**
 * 《周五 17:55 逃生模拟器》· 纯前端 ?from= 周五逃生搭子对比（零后端）。
 * 5 种逃生结局两两组合（含同款）共 15 组，全部手写文案，顺序无关、结果对称。
 */

import { RESULT_ORDER, type EndingId } from './friday-escape-core.ts';

export type FridayEndingId = EndingId;
export type FridayDuoKind = 'same' | 'different';

export const FRIDAY_RESULT_ORDER: FridayEndingId[] = RESULT_ORDER;

export const FRIDAY_RESULT_TITLES: Record<FridayEndingId, string> = {
  stealth: '丝滑隐身战神',
  craft: '体面收尾大师',
  drama: '影帝级演技撤退',
  clutch: '极限压哨卡点王',
  caught: '17:58 被抓回工位烈士',
};

export function isFridayEndingId(value: string | null | undefined): value is FridayEndingId {
  return Boolean(value) && (FRIDAY_RESULT_ORDER as string[]).includes(value as string);
}

/** 严格白名单解析 ?from=，非法值一律静默忽略 */
export function parseFromFriday(raw: string | null | undefined): FridayEndingId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return isFridayEndingId(value) ? value : null;
}

/** 拼接邀请链接，兼容 GitHub Pages 子路径（BASE_PATH=/office-lab） */
export function buildFridayInviteUrl(origin: string, basePath: string, id: FridayEndingId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/friday-escape/?from=${id}`;
}

/** 对方测出的逃生人设 + 一句挑衅/呼唤，用于封面「逃生搭子来信」 */
export const FRIDAY_INVITER_TAUNTS: Record<FridayEndingId, string> = {
  stealth: '「我先溜了，17:59 工位只剩一把椅子，你几点能走？」',
  craft: '「我交接都写完了，18:00:02 准时打卡，猜猜你几点能关电脑？」',
  drama: '「我全程微笑已经到闸机外了，敢来比比谁演技更稳吗？」',
  clutch: '「我 18:00 整压哨刷卡，差一秒都算加班，你行不行？」',
  caught: '「我 17:58 就被抓回工位了，来测测你能不能比我更早脱身。」',
};

export function buildFridayBannerText(inviterId: FridayEndingId): string {
  return `逃生搭子来信：对方测出了「${FRIDAY_RESULT_TITLES[inviterId]}」——${FRIDAY_INVITER_TAUNTS[inviterId]}`;
}

export const FRIDAY_DUO_SAME_LABEL = '同款逃生搭子';
export const FRIDAY_DUO_DIFFERENT_LABEL = '不同流派组合';

export interface FridayDuoReport {
  a: FridayEndingId;
  b: FridayEndingId;
  kind: FridayDuoKind;
  kindLabel: string;
  score: number;
  label: string;
  headline: string;
  comment: string;
  tip: string;
  myTitle: string;
  otherTitle: string;
}

interface FridayDuoEntry {
  a: FridayEndingId;
  b: FridayEndingId;
  score: number;
  label: string;
  headline: string;
  comment: string;
  tip: string;
}

/** 5 种结局两两组合（含同款）共 15 组，全部手写文案 */
const FRIDAY_DUO_ENTRIES: FridayDuoEntry[] = [
  {
    a: 'stealth',
    b: 'stealth',
    score: 96,
    label: '双隐身搭子',
    headline: '17:59 工位只剩两把空椅子',
    comment:
      '两个隐身战神凑一起，17:55 一到包已收好、消息已静音，保安还没抬头你俩已经出了闸机；老板回头看了一眼工位，一度以为今天部门团建。',
    tip: '一人负责看表、一人负责挡电梯门，别同时溜到把工位灯忘关。',
  },
  {
    a: 'stealth',
    b: 'craft',
    score: 91,
    label: '体面隐身同盟',
    headline: '一个先蒸发，一个留好交接',
    comment:
      '隐身战神负责 17:59 人间蒸发，收尾大师负责把「今日已交付 / 周一第一件事」写得明明白白；老板挑不出毛病，你俩也都没多留一分钟。',
    tip: '让收尾大师把交接发群里，隐身战神负责掐点提醒「该关电脑了」。',
  },
  {
    a: 'stealth',
    b: 'drama',
    score: 85,
    label: '一个真撤一个演撤',
    headline: '真走的人已到地铁，演的人还在找台阶',
    comment:
      '隐身战神靠静音和路线规划无声离场，影帝撤退靠微笑和点头稳住全场；一个真消失，一个还在演，但终点都是闸机外那阵晚风。',
    tip: '影帝别入戏太深，关键时刻跟隐身战神对个暗号就撤。',
  },
  {
    a: 'stealth',
    b: 'clutch',
    score: 89,
    label: '先溜带压哨',
    headline: '一个提前出站，一个 18:00 整踩点',
    comment:
      '隐身战神 17:59 就没了影，卡点王偏要等闸机滴声和 18:00 同帧；一个走得毫无声息，一个走得心跳加速，反正谁也没加班。',
    tip: '卡点王把工牌提前挂脖子上，别让先溜的那位在楼下等你太久。',
  },
  {
    a: 'stealth',
    b: 'caught',
    score: 46,
    label: '一个蒸发一个返场',
    headline: '你已在地铁口，TA 还在工位看表',
    comment:
      '隐身战神 17:59 成功蒸发，被抓烈士 17:58 又被拽回工位「就看一眼」；同一个办公室，两种周五晚上，差距比电梯和楼梯还大。',
    tip: '让隐身战神把「周一上午 first thing」焊进烈士的快捷回复里。',
  },
  {
    a: 'craft',
    b: 'craft',
    score: 93,
    label: '双优等生收尾组',
    headline: '双份交接，双份体面',
    comment:
      '两个收尾大师同坐，17:55 开始写交接清单，18:00 一过准时起身；老板收到的不是问题，而是「已交付 + 下周计划」，想留人都找不到理由。',
    tip: '收尾归收尾，别把周五下午过成周报冲刺，留 5 分钟给彼此催下班。',
  },
  {
    a: 'craft',
    b: 'drama',
    score: 82,
    label: '嘴上体面手上快',
    headline: '一个交接漂亮，一个演技在线',
    comment:
      '收尾大师把活儿收得干干净净，影帝撤退把「我马上走」演得情真意切；一个用文档挡活，一个用微笑挡人，老板都不好意思临时加码。',
    tip: '影帝负责拖住寒暄，收尾大师负责顺势收尾，别把交接聊成复盘会。',
  },
  {
    a: 'craft',
    b: 'clutch',
    score: 86,
    label: '交接稳压哨准',
    headline: '交接写到 17:59，闸机冲在 18:00',
    comment:
      '收尾大师坚持把最后一行交付说明写完，卡点王负责盯住闸机倒计时；你俩把「体面」和「准时」分头做到极致，就是容易在电梯口碰头。',
    tip: '提前 2 分钟合上电脑，别让交接文档吃掉压哨的黄金 60 秒。',
  },
  {
    a: 'craft',
    b: 'caught',
    score: 55,
    label: '一封交接信的落空',
    headline: '你写好了交接，TA 已被留下',
    comment:
      '收尾大师把活儿理得明明白白准备走人，被抓烈士却因为那句「就一眼」提前回到工位；一个在出口等你，一个在群里回「马上马上」。',
    tip: '收尾大师把交接模板直接发给烈士，下次先套模板再决定帮不帮。',
  },
  {
    a: 'drama',
    b: 'drama',
    score: 90,
    label: '影帝影后对戏组',
    headline: '双人微笑点头，灵魂双双离场',
    comment:
      '两位影帝同场，脸上都是「辛苦了您先请」，心里都在默念「闸机在哪层」；走廊遇老板也能双双全身而退，演技好到老板以为大家都很爱公司。',
    tip: '对戏别超过三句寒暄，不然容易从表演变成真聊工作。',
  },
  {
    a: 'drama',
    b: 'clutch',
    score: 80,
    label: '演技派撞上卡点王',
    headline: '一边笑容满面，一边盯着秒针',
    comment:
      '影帝撤退忙着用「手上有个 18:00 死线」敷衍寒暄，卡点王在旁边看表看到眼睛发直；一个负责把场面演圆，一个负责把时间卡死。',
    tip: '让影帝先开路，卡点王别为了等一句客套话把压哨拖成翻车。',
  },
  {
    a: 'drama',
    b: 'caught',
    score: 58,
    label: '入戏太深没谢幕',
    headline: '微笑点头点成了「好的我来做」',
    comment:
      '影帝撤退本来只想礼貌周旋，结果那句「我手上有个 18:00 死线」没来得及说出口，就被同款剧情拉回工位；演技在线，台词没跟上。',
    tip: '把脱身台词提前背熟，微笑可以给，工位不能回。',
  },
  {
    a: 'clutch',
    b: 'clutch',
    score: 94,
    label: '压哨双子星',
    headline: '两部电梯，同一秒滴声',
    comment:
      '两个压哨王凑一起，17:59 还在数闸机秒数，18:00 整同时滴声过关；心跳快得像双人竞速，但谁也没多待一秒，后勤看了都想鼓掌。',
    tip: '错峰排队，别俩人抢同一个闸机口，留 30 秒物理缓冲。',
  },
  {
    a: 'clutch',
    b: 'caught',
    score: 52,
    label: '一个踩点一个被点名',
    headline: '秒表都掐好了，人却被留在工位',
    comment:
      '卡点王把工牌握在手里算准最后一秒，被抓烈士却在 17:58 被一句「就一眼」按回椅子；一个冲线成功，一个替全组演示了什么叫加班预警。',
    tip: '卡点王路过工位时拍一下烈士肩膀，比十句「快走」都管用。',
  },
  {
    a: 'caught',
    b: 'caught',
    score: 88,
    label: '17:58 难兄难弟',
    headline: '双份「就一眼」，双份 20:47 打卡',
    comment:
      '两个被抓烈士坐成一排，一个帮看表、一个帮发思路，抬头一看已经 20:47；周五的晚霞很好看，可惜你俩都是从工位窗户看的。',
    tip: '下次互相监督：17:55 后统一回复「周一上午 10 点给您」，谁先答应当场请奶茶。',
  },
];

function pairKey(a: FridayEndingId, b: FridayEndingId): string {
  const ia = FRIDAY_RESULT_ORDER.indexOf(a);
  const ib = FRIDAY_RESULT_ORDER.indexOf(b);
  return ia <= ib ? `${a}|${b}` : `${b}|${a}`;
}

const FRIDAY_DUO_MAP = new Map<string, FridayDuoEntry>(
  FRIDAY_DUO_ENTRIES.map((entry) => [pairKey(entry.a, entry.b), entry]),
);

export function getFridayDuo(myId: string, otherId: string): FridayDuoReport | null {
  if (!isFridayEndingId(myId) || !isFridayEndingId(otherId)) return null;
  const entry = FRIDAY_DUO_MAP.get(pairKey(myId, otherId));
  if (!entry) return null;
  const same = entry.a === entry.b;
  return {
    a: entry.a,
    b: entry.b,
    kind: same ? 'same' : 'different',
    kindLabel: same ? FRIDAY_DUO_SAME_LABEL : FRIDAY_DUO_DIFFERENT_LABEL,
    score: entry.score,
    label: entry.label,
    headline: entry.headline,
    comment: entry.comment,
    tip: entry.tip,
    myTitle: FRIDAY_RESULT_TITLES[myId],
    otherTitle: FRIDAY_RESULT_TITLES[otherId],
  };
}

export const FRIDAY_DUO_ENTRY_COUNT = FRIDAY_DUO_ENTRIES.length;
export const FRIDAY_DUO_PAIR_COUNT =
  (FRIDAY_RESULT_ORDER.length * (FRIDAY_RESULT_ORDER.length + 1)) / 2;

export const FRIDAY_DUO_INVITE_LABEL = '邀请逃生搭子对比';
export const FRIDAY_DUO_INVITE_DONE_LABEL = '逃生搭子链接已复制 ✓';
export const FRIDAY_DUO_INVITE_SUB_LABEL = '带 ?from= 链接';
export const FRIDAY_DUO_INVITE_TOAST =
  '逃生搭子链接已复制，发给同事测完自动解锁「周五逃生搭子对比卡」';
export const FRIDAY_DUO_INVITE_FAIL_TOAST = '复制被拦了，请手动复制邀请链接';
export const FRIDAY_DUO_INVITE_NOTE =
  '双人玩法：点「邀请逃生搭子对比」复制带 ?from= 的链接，同事打开测完自动解锁「周五逃生搭子对比卡」。';

export const FRIDAY_DUO_TAUNT_LABEL = '复制周五群挑衅文案';
export const FRIDAY_DUO_TAUNT_DONE_LABEL = '挑衅文案已复制 ✓';
export const FRIDAY_DUO_TAUNT_TOAST = '周五群挑衅文案已复制，甩进群里等搭子上钩';
export const FRIDAY_DUO_TAUNT_FAIL_TOAST = '复制被拦了，请手动复制挑衅文案';

/** 每个结局一句手写群挑衅，挂在链接前面 */
export const FRIDAY_GROUP_TAUNTS: Record<FridayEndingId, string> = {
  stealth: '17:59 已人间蒸发，工位只剩一把椅子，谁敢来比比谁下班更丝滑？',
  craft: '交接写得明明白白，18:00 准时关机，谁敢来挑战我的收尾速度？',
  drama: '全程微笑点头，灵魂已经到闸门，谁来跟我飙一场周五逃生戏？',
  clutch: '18:00 整压哨刷卡，差一秒都算加班，谁来跟我比比谁更卡点？',
  caught: '17:58 就被一句「就一眼」按回工位，有谁比我更惨？快来测测你敢不敢应战。',
};

export function buildFridayGroupTaunt(
  myId: FridayEndingId,
  origin: string,
  basePath: string,
): string {
  const url = buildFridayInviteUrl(origin, basePath, myId);
  return `【周五 17:55 逃生擂台】我测出「${FRIDAY_RESULT_TITLES[myId]}」——${FRIDAY_GROUP_TAUNTS[myId]} 测完自动解锁双人逃生对比 👉 ${url}`;
}
