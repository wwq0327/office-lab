/**
 * 职场野生动物图鉴 · 工位生态合拍（15 组）与路径稀有度。
 * 稀有度口径：穷举 4^6 = 4096 条作答路径的确定性分布，用于趣味自嘲，不代表真实人群抽样。
 */
import type { AnimalId } from './office-animal-core';

export const ANIMAL_RARITY_COUNTS: Record<AnimalId, number> = {
  capybara: 806,
  meerkat: 593,
  owl: 664,
  collie: 622,
  sloth: 703,
  raccoon: 708,
};

export const ANIMAL_PATH_TOTAL = 4096;

export const ANIMAL_TITLES: Record<AnimalId, string> = {
  capybara: '工位水豚',
  meerkat: '警觉狐獴',
  owl: '深夜猫头鹰',
  collie: '卷王边牧',
  sloth: '慢充树懒',
  raccoon: '摸鱼小浣熊',
};

export function isAnimalId(value: string | null | undefined): value is AnimalId {
  return typeof value === 'string' && value in ANIMAL_TITLES;
}

export function parseFromAnimal(raw: string | null | undefined): AnimalId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return isAnimalId(value) ? value : null;
}

export function animalRarityPercent(id: AnimalId): number {
  return Math.round((ANIMAL_RARITY_COUNTS[id] / ANIMAL_PATH_TOTAL) * 1000) / 10;
}

export function animalRarityLabel(id: AnimalId): string {
  return `路径占比约 ${animalRarityPercent(id).toFixed(1)}% 同类`;
}

export function animalRarityNote(id: AnimalId): string {
  return `稀有度 ${animalRarityPercent(id).toFixed(1)}%（${ANIMAL_PATH_TOTAL} 条路径口径）`;
}

export function buildAnimalInviteUrl(origin: string, basePath: string, id: AnimalId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/office-animal/?from=${id}`;
}

export type AnimalDuoLabel = '天生同岗' | '顺手搭子' | '需要磨合' | '互相拉扯';

export interface AnimalDuoReport {
  a: AnimalId;
  b: AnimalId;
  score: number;
  label: AnimalDuoLabel;
  headline: string;
  comment: string;
  tip: string;
}

type DuoCopy = Omit<AnimalDuoReport, 'a' | 'b'>;

function pairKey(a: AnimalId, b: AnimalId): string {
  return [a, b].sort().join('+');
}

const DUO_COPY: Record<string, DuoCopy> = {
  'capybara+meerkat': {
    score: 82,
    label: '顺手搭子',
    headline: '一个稳场，一个放哨',
    comment: '水豚负责不动如山，狐獴负责眼观六路；你俩坐一排，全组的风吹草动都逃不过。',
    tip: '狐獴负责听，水豚负责别让 TA 听太多。',
  },
  'capybara+owl': {
    score: 79,
    label: '顺手搭子',
    headline: '白天你稳，晚上 TA 醒',
    comment: '水豚白天稳定输出，猫头鹰傍晚开始发光；交接班顺滑得像 24 小时便利店。',
    tip: '重要会议尽量排在下午四点前。',
  },
  'capybara+collie': {
    score: 92,
    label: '天生同岗',
    headline: '你踩油门，我踩刹车',
    comment: '边牧把计划排到下一季度，水豚负责提醒“先喝口水”；一个冲锋，一个稳住心率。',
    tip: '别让水豚替边牧把活也干了。',
  },
  'capybara+sloth': {
    score: 94,
    label: '天生同岗',
    headline: '低耗电双人组',
    comment: '一个恒温，一个慢充；你俩凑一起，工位像开了省电模式，天塌了也要先喝口温水。',
    tip: '偶尔互相推一把，不然一件事能排到下周。',
  },
  'capybara+raccoon': {
    score: 81,
    label: '顺手搭子',
    headline: '稳场与加餐',
    comment: '水豚稳住情绪，小浣熊负责发现新外卖；一个负责活着，一个负责吃得开心。',
    tip: '别在开会前十分钟讨论吃什么。',
  },
  'meerkat+owl': {
    score: 68,
    label: '需要磨合',
    headline: '白班雷达与夜班电台',
    comment: '狐獴白天捕捉风向，猫头鹰晚上深度复盘；你俩的消息记录拼起来就是全组编年史。',
    tip: '晚上十点后别给狐獴发“在吗”。',
  },
  'collie+meerkat': {
    score: 85,
    label: '顺手搭子',
    headline: '情报 + 执行',
    comment: '狐獴刚打听到风向，边牧的表格已经排好了；一个收集信息，一个马上落地。',
    tip: '情报先核实再排期，避免全组百米冲刺。',
  },
  'meerkat+sloth': {
    score: 72,
    label: '需要磨合',
    headline: '急性子情报员与慢充树懒',
    comment: '狐獴一句“听说要调整”，树懒还在研究午饭；一个跑在风向前，一个活在自己的时区。',
    tip: '给树懒发消息时标注“今天要不要动”。',
  },
  'meerkat+raccoon': {
    score: 89,
    label: '天生同岗',
    headline: '情报与外卖双网',
    comment: '一个盯八卦，一个盯菜单；全公司的瓜和满减，都在你俩掌握之中。',
    tip: '别把八卦聊成了会议纪要。',
  },
  'collie+owl': {
    score: 80,
    label: '顺手搭子',
    headline: '夜班大脑与日班发动机',
    comment: '猫头鹰晚上把逻辑想透，边牧早上直接开干；接力刚好，就是别在夜里改需求。',
    tip: '给猫头鹰留一条“明早再看也行”的消息。',
  },
  'owl+sloth': {
    score: 91,
    label: '天生同岗',
    headline: '夜猫子与慢充',
    comment: '一个傍晚开机，一个全天省电；你俩的工位像两个不同时区的充电桩。',
    tip: '别在上午十点前约树懒讨论复杂问题。',
  },
  'owl+raccoon': {
    score: 77,
    label: '顺手搭子',
    headline: '夜行档案员与白班情报员',
    comment: '猫头鹰夜里写复盘，小浣熊顺手把外卖和八卦补齐；图鉴里最会过夜生活的两位。',
    tip: '记得把“今晚一定早睡”写进待办。',
  },
  'collie+sloth': {
    score: 88,
    label: '天生同岗',
    headline: '油门与刹车',
    comment: '边牧把表格排到下一季度，树懒负责提醒“慢慢来比较快”；一个拉满，一个稳住。',
    tip: '设定共同截止线，别让油门和刹车同时踩到底。',
  },
  'collie+raccoon': {
    score: 84,
    label: '顺手搭子',
    headline: '表格狂魔与外卖侦探',
    comment: '边牧把待办排得明明白白，小浣熊负责在 17:00 准时提醒你该吃饭。',
    tip: '任务清单里也加一条“准点吃饭”。',
  },
  'raccoon+sloth': {
    score: 86,
    label: '顺手搭子',
    headline: '慢充与加餐',
    comment: '树懒负责慢工出细活，小浣熊负责发现新店和满减；你俩的工位是办公室最松弛的角落。',
    tip: '外卖到了记得叫树懒，不然会凉。',
  },
};

const SAME_COPY: Record<AnimalId, DuoCopy> = {
  capybara: {
    score: 96,
    label: '天生同岗',
    headline: '双倍恒温，双倍省电',
    comment: '两只水豚坐一起，工位自动进入恒温模式：天塌了先喝水，需求改了先眨眼。',
    tip: '别互相等对方开口，不然一件事能静音到下班。',
  },
  meerkat: {
    score: 93,
    label: '天生同岗',
    headline: '双机位雷达',
    comment: '两只狐獴坐一排，左翼右翼全是情报站；谁从走廊经过、谁手里拿着文件，你俩全知道。',
    tip: '八卦互通可以，别把猜测传成通知。',
  },
  owl: {
    score: 94,
    label: '天生同岗',
    headline: '双倍夜行深度思考',
    comment: '两只猫头鹰白天一起省电，傍晚一起满格；全组下班后，你俩的工位还亮着两盏灯。',
    tip: '约定一个最晚收工时间，别把夜猫子熬成通宵猫头鹰。',
  },
  collie: {
    score: 95,
    label: '天生同岗',
    headline: '双倍计划表',
    comment: '两只卷王边牧碰头，待办清单自动长出子任务；一个排今天，一个已经排到下季度。',
    tip: '互相按一下暂停键，别把全组都卷进你们的表格。',
  },
  sloth: {
    score: 92,
    label: '天生同岗',
    headline: '双倍慢充',
    comment: '两只树懒坐一起，节奏慢得刚刚好；别人急得转圈，你俩还在认真研究中午吃什么。',
    tip: '偶尔对一下截止时间，别一起把“马上”过成下周。',
  },
  raccoon: {
    score: 91,
    label: '天生同岗',
    headline: '双倍外卖情报',
    comment: '两只小浣熊凑一块，全公司的外卖红包和下午茶拼单都逃不过；工位像开了美食频道。',
    tip: '别在老板路过时同时打开外卖软件。',
  },
};

export function getAnimalDuo(a: AnimalId, b: AnimalId): AnimalDuoReport {
  const copy = a === b ? SAME_COPY[a] : DUO_COPY[pairKey(a, b)];
  if (!copy) throw new Error(`Missing animal duo copy for ${a} + ${b}`);
  return { a, b, ...copy };
}

export function buildAnimalDuoCaptionLine(myId: AnimalId, otherId: AnimalId): string {
  const report = getAnimalDuo(myId, otherId);
  return `工位生态合拍：我和「${ANIMAL_TITLES[otherId]}」是「${report.headline}」${report.score}%（${report.label}）——${report.comment}`;
}

export const ANIMAL_DUO_CROSS_PAIR_COUNT = Object.keys(DUO_COPY).length;
