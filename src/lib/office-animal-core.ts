/**
 * 《职场野生动物图鉴》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 荣格行为原型（Jungian Archetypes）：人格中反复出现的行为模式与角色意象
 * - 职场能量 / 协作角色模型：稳定锚点、警觉观察、夜行深度思考、
 *   高能执行、慢节律深耕、社交互助六类工位生态位
 * 本测试为趣味投射，不作心理诊断。
 */

export type AnimalId = 'capybara' | 'meerkat' | 'owl' | 'collie' | 'sloth' | 'raccoon';

export type AnimalWeights = Partial<Record<AnimalId, number>>;

export interface AnimalOption {
  text: string;
  /** 选完立刻弹出一句「生态观察员手记」，≤ 20 字 */
  note: string;
  weights: AnimalWeights;
}

export interface AnimalScene {
  id: string;
  /** 情景时间戳，如 MON 08:58 */
  code: string;
  /** 情景短标题，如 周一早会开麦前 30 秒 */
  title: string;
  prompt: string;
  options: [AnimalOption, AnimalOption, AnimalOption, AnimalOption];
}

export type MetricKey = 'stealth' | 'stamina' | 'calm';

export interface AnimalMetrics {
  stealth: number;
  stamina: number;
  calm: number;
}

export interface AnimalResult {
  id: AnimalId;
  /** 图鉴标本编号 */
  no: string;
  /** 图版序号 */
  plate: string;
  name: string;
  latin: string;
  role: string;
  tagline: string;
  /** 第一焦点：生态判词 */
  verdict: string;
  /** 第二焦点：栖息档案 */
  hours: string;
  territory: string;
  metrics: AnimalMetrics;
  /** 第三焦点：社交裂变钩子 */
  buddy: { id: AnimalId; name: string; note: string };
  rival: string;
  feed: string;
}

export const ANIMALS: AnimalId[] = ['capybara', 'meerkat', 'owl', 'collie', 'sloth', 'raccoon'];

export const METRIC_LABELS: Array<{ key: MetricKey; label: string }> = [
  { key: 'stealth', label: '摸鱼隐蔽' },
  { key: 'stamina', label: '团战续航' },
  { key: 'calm', label: '情绪稳态' },
];

export const SCENES: AnimalScene[] = [
  {
    id: 's1',
    code: 'MON 08:58',
    title: '周一早会开麦前 30 秒',
    prompt: '离开麦还有 30 秒，你正在…',
    options: [
      {
        text: '先喝口温水，开麦再说',
        note: '天塌了，也等水咽下去。',
        weights: { capybara: 3, sloth: 1 },
      },
      {
        text: '竖耳扫一圈谁没开摄像头',
        note: '全组动静，尽在掌握。',
        weights: { meerkat: 3, raccoon: 1 },
      },
      {
        text: '眼神待机，灵魂还没上班',
        note: '白天省电，晚上满格。',
        weights: { owl: 3, sloth: 1 },
      },
      {
        text: '把发言要点又顺了一遍',
        note: '连开场白都排练过了。',
        weights: { collie: 3, meerkat: 1 },
      },
    ],
  },
  {
    id: 's2',
    code: 'TUE 15:10',
    title: '茶水间偶遇总监',
    prompt: '接水时撞见总监，你…',
    options: [
      {
        text: '慢慢接满一杯温水，不急着走',
        note: '急什么，水还没开呢。',
        weights: { sloth: 3, capybara: 1 },
      },
      {
        text: '顺手摸两块茶点，寒暄两句',
        note: '嘴上问好，手没空着。',
        weights: { raccoon: 3, meerkat: 1 },
      },
      {
        text: '笑着问一句：您先接？',
        note: '礼数到位，情绪稳如钟。',
        weights: { capybara: 3, sloth: 1 },
      },
      {
        text: '三句话汇报完最近进展',
        note: '茶水间也能开进度会。',
        weights: { collie: 3, owl: 1 },
      },
    ],
  },
  {
    id: 's3',
    code: 'WED 09:40',
    title: '群里 @所有人 甩来急活',
    prompt: '急活砸下来，你的第一反应…',
    options: [
      {
        text: '先回收到，傍晚再开脑',
        note: '白天先记下，晚上再发光。',
        weights: { owl: 3, sloth: 1 },
      },
      {
        text: '先翻聊天记录，看谁在甩锅',
        note: '风向不对，先蹲个前情。',
        weights: { meerkat: 3, raccoon: 1 },
      },
      {
        text: '先看有没有奶茶补贴',
        note: '没点甜头，很难启动。',
        weights: { raccoon: 3, meerkat: 1 },
      },
      {
        text: '深吸一口气，按流程慢慢来',
        note: '越催越慢，稳字当头。',
        weights: { sloth: 3, capybara: 1 },
      },
    ],
  },
  {
    id: 's4',
    code: 'THU 11:40',
    title: '外卖群突然安静',
    prompt: '中午吃啥没人说话，你…',
    options: [
      {
        text: '发起接龙，把满减算明白',
        note: '点个外卖也要排最优解。',
        weights: { collie: 3, raccoon: 1 },
      },
      {
        text: '吃什么都行，跟着大家点',
        note: '不挑食，是顶级情绪稳定。',
        weights: { capybara: 3, sloth: 1 },
      },
      {
        text: '悄悄换一家，发现新菜单',
        note: '摸鱼的本质，是信息灵通。',
        weights: { raccoon: 3, meerkat: 1 },
      },
      {
        text: '等下午饿了再说，先忙完',
        note: '饭点随缘，节奏随心。',
        weights: { owl: 3, collie: 1 },
      },
    ],
  },
  {
    id: 's5',
    code: 'FRI 17:20',
    title: '周五傍晚突然下暴雨',
    prompt: '下班前暴雨封门，你…',
    options: [
      {
        text: '不挤了，等雨小一点再走',
        note: '反正都等了，不差这十分。',
        weights: { sloth: 3, capybara: 1 },
      },
      {
        text: '趁大家堵门口，把收尾做完',
        note: '雨停之前，还能交一版。',
        weights: { collie: 4, owl: 1 },
      },
      {
        text: '刷一眼路况，规划哪条不堵',
        note: '情报在手，不走冤枉路。',
        weights: { meerkat: 3, raccoon: 1 },
      },
      {
        text: '点杯热饮，顺便看看夜宵',
        note: '困在楼里，也要吃得开心。',
        weights: { raccoon: 4, capybara: 1 },
      },
    ],
  },
  {
    id: 's6',
    code: 'SAT 21:30',
    title: '朋友问周末在干嘛',
    prompt: '周末朋友问你在干嘛，你回…',
    options: [
      {
        text: '睡到自然醒，晒太阳发呆',
        note: '充电方式：什么都不干。',
        weights: { capybara: 3, sloth: 1 },
      },
      {
        text: '白天没动静，晚上突然来劲',
        note: '夜生活，从十点开始。',
        weights: { owl: 3, raccoon: 1 },
      },
      {
        text: '慢慢做顿饭，把节奏放下来',
        note: '慢工，出好汤。',
        weights: { sloth: 3, capybara: 1 },
      },
      {
        text: '刷完朋友圈，谁去哪都知道',
        note: '人在家里，风云尽知。',
        weights: { meerkat: 3, owl: 1 },
      },
    ],
  },
];

export const RESULTS: AnimalResult[] = [
  {
    id: 'capybara',
    no: 'OA-06-01',
    plate: '01',
    name: '工位水豚',
    latin: 'Capybara Officinalis',
    role: '情绪稳态大师',
    tagline: '天塌下来，先喝口温水。',
    verdict: '天塌下来先喝口温水。你也有脾气，只是算过账：发出来也改不了需求。',
    hours: '全天恒温在线，10:45 和 15:00 是「已读乱回」高峰',
    territory: '谁的工位都能坐，谁的锅都能先接住再放下',
    metrics: { stealth: 62, stamina: 88, calm: 98 },
    buddy: { id: 'collie', name: '卷王边牧', note: '它负责往前冲，你负责稳住全组情绪。' },
    rival: '情绪黑洞型同事（一开口就吸走你的电）',
    feed: '一杯温水，加一句「不急，先吃口饭」，它就能继续稳住全场。',
  },
  {
    id: 'meerkat',
    no: 'OA-06-02',
    plate: '02',
    name: '警觉狐獴',
    latin: 'Suricata Vigilans',
    role: '八卦与风向雷达',
    tagline: '工位站起来看一眼，全懂。',
    verdict: '工位站起来看一眼，全懂。别人还在等通知，你已经提前半小时拿到风向。',
    hours: '09:55 与 16:20，消息红点出现后的第 1 秒准时上线',
    territory: '工位靠过道，抬头就能扫到全组动态',
    metrics: { stealth: 45, stamina: 58, calm: 66 },
    buddy: { id: 'raccoon', name: '摸鱼小浣熊', note: '一个打听风向，一个发现外卖，情报闭环。' },
    rival: '拉群后再没人说话的静默会议',
    feed: '透露一点独家风声，它立刻把你划进自己人。',
  },
  {
    id: 'owl',
    no: 'OA-06-03',
    plate: '03',
    name: '深夜猫头鹰',
    latin: 'Strix Nocturna',
    role: '夜行深度思考者',
    tagline: '白天省电模式，傍晚六点开机。',
    verdict: '白天你只是在场，晚上你才正式开始上班。',
    hours: '14:00 前省电待机，18:00 后大脑满格',
    territory: '降噪耳机一戴，世界与我无关',
    metrics: { stealth: 78, stamina: 52, calm: 70 },
    buddy: { id: 'sloth', name: '慢充树懒', note: '一个夜里爆肝，一个白天稳住，接力刚刚好。' },
    rival: '早上八点准时拉齐的晨会',
    feed: '下午三点前别谈正事，傍晚递杯冰美式什么都好说。',
  },
  {
    id: 'collie',
    no: 'OA-06-04',
    plate: '04',
    name: '卷王边牧',
    latin: 'Collie Perpetuus',
    role: '高能执行者',
    tagline: '嘴上说摆烂，表格排到下一季度。',
    verdict: '嘴上说着摆烂，身体却把下季度计划做完了。',
    hours: '全天在线，尤其活跃于「我来做个表」的瞬间',
    territory: '桌面像样板间，待办清单按颜色分类',
    metrics: { stealth: 28, stamina: 95, calm: 60 },
    buddy: { id: 'raccoon', name: '摸鱼小浣熊', note: '你负责把表格排完，它负责提醒你该吃饭了。' },
    rival: '临时插单，外加一句「不急，今天要」',
    feed: '给它一个明确目标，再说一句「只有你能搞定」。',
  },
  {
    id: 'sloth',
    no: 'OA-06-05',
    plate: '05',
    name: '慢充树懒',
    latin: 'Bradypus Serenus',
    role: '慢节律深耕者',
    tagline: '拒绝无效内卷，慢半拍但每步都稳。',
    verdict: '你走得慢，但每一步都踩在点上，省下的返工时间够别人追两集剧。',
    hours: '10:30 缓慢启动，15:30 进入心流',
    territory: '桌面留白，抽屉常备蒸汽眼罩',
    metrics: { stealth: 84, stamina: 66, calm: 86 },
    buddy: { id: 'collie', name: '卷王边牧', note: '它替你踩油门，你替它踩刹车。' },
    rival: '五分钟一催的进度播报',
    feed: '提前一天把事讲清楚，别在中午前催它。',
  },
  {
    id: 'raccoon',
    no: 'OA-06-06',
    plate: '06',
    name: '摸鱼小浣熊',
    latin: 'Procyon Furtiva',
    role: '摸鱼情报员',
    tagline: '看起来在认真洗文件，其实在挑晚饭外卖。',
    verdict: '鼠标一直在动，屏幕里却全是外卖菜单。',
    hours: '11:00 开始看菜单，17:00 开始看下班',
    territory: '浏览器 17 个标签页：3 个工作，14 个外卖',
    metrics: { stealth: 96, stamina: 48, calm: 74 },
    buddy: { id: 'meerkat', name: '警觉狐獴', note: '你俩联手，全公司的八卦和外卖都逃不掉。' },
    rival: '突然弹出的屏幕共享',
    feed: '共享一份外卖红包，它立刻帮你搞定表格。',
  },
];

const RESULT_MAP: Record<string, AnimalResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
);

export function getAnimalResult(id: AnimalId): AnimalResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown office-animal result: ${id}`);
  return result;
}

export function emptyScores(): Record<AnimalId, number> {
  return { capybara: 0, meerkat: 0, owl: 0, collie: 0, sloth: 0, raccoon: 0 };
}

export function rawScores(choices: number[]): Record<AnimalId, number> {
  const scores = emptyScores();
  choices.forEach((choice, index) => {
    const option = SCENES[index]?.options[choice];
    if (!option) return;
    for (const id of ANIMALS) {
      scores[id] += option.weights[id] ?? 0;
    }
  });
  return scores;
}

/** 平票时的固定偏好顺序（仅影响极少数边界路径） */
const TIE_ORDER: AnimalId[] = ['capybara', 'owl', 'collie', 'sloth', 'meerkat', 'raccoon'];

export function classifyScores(scores: Record<AnimalId, number>): AnimalId {
  let best: AnimalId = TIE_ORDER[0];
  let bestScore = -1;
  for (const id of TIE_ORDER) {
    if (scores[id] > bestScore) {
      best = id;
      bestScore = scores[id];
    }
  }
  return best;
}

export interface AnimalScore {
  raw: Record<AnimalId, number>;
  resultId: AnimalId;
  result: AnimalResult;
}

export function scoreAnimal(choices: number[]): AnimalScore {
  const raw = rawScores(choices);
  const resultId = classifyScores(raw);
  return { raw, resultId, result: getAnimalResult(resultId) };
}

export const ANIMAL_SCIENCE_NOTE =
  '参考荣格行为原型与职场能量 / 协作角色模型：稳定锚点、警觉观察、夜行深思、高能执行、慢节律深耕、社交互助。趣味投射，非专业心理测量。';

export const ANIMAL_RESULT_SCIENCE =
  '依据：6 幕工位情景 × 荣格行为原型与职场协作角色模型，共 4^6 = 4096 条观察路径 · 仅供娱乐与自我觉察。';

export const ANIMAL_CAPTION_HASHTAGS = '#工位研究所 #职场野生动物图鉴 #职场测试 #社交搭子';
