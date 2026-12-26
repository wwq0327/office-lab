/**
 * 《20+ 人生松弛感指数》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 积极心理学中的心理弹性（Psychological Resilience）与工作-生活边界管理
 *   （Boundary Management / Psychological Detachment from Work）：
 *   下班后能否从工作中抽离、对失误的容错度、情绪回弹速度、以及对当下生活的投入，
 *   共同决定一个人「松不松得下来」。
 * - 6 幕 20+ 打工人最容易一秒紧绷的日常小事 × 4 个短促轻松选项 = 4⁶ 共 4096 条路径。
 * - 松弛感指数从起点 64 分出发，每幕按选择增减（0–100 夹取），
 *   再按指数落点分成 5 档松弛感人设（每档占全部路径的 18.7%–21.7%）：
 *   ≥73 自带柔光云朵体 / 69–72 准点切换生活家 / 65–68 嘴上焦虑手很稳 /
 *   61–64 间歇性紧绷弹簧 / ≤60 全天候待机小陀螺。
 * - 四维松弛读数（下班断联 / 容错度 / 情绪回弹 / 活在当下）：每个选项在四维上各给 0–4 分，
 *   6 幕累加后按各维可达满分线换算成 0–100 读数。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type PersonaId = 'cloud' | 'switcher' | 'steady' | 'spring' | 'spinner';

export type ChillDimKey = 'detach' | 'tolerance' | 'rebound' | 'presence';

export type ChillSceneKey = 'red-dot' | 'typo' | 'promotion' | 'rainy-weekend' | 'no-praise' | 'bedtime-todos';

export type ChillPicks = [number, number, number, number, number, number];
export type ChillChoices = Array<number | null>;

export interface ChillOption {
  /** 选项文案，≤ 15 字 */
  text: string;
  /** 选完闪现的温柔俏皮短评，≤ 18 字 */
  note: string;
  /** 对松弛感指数的增减（可为负） */
  delta: number;
  /** 四维松弛读数（每维 0–4） */
  dims: Record<ChillDimKey, number>;
}

export interface ChillScene {
  key: ChillSceneKey;
  /** 场景编号，如 CHILL 01 · 周六 10:24 */
  code: string;
  /** 场景短标签 */
  tag: string;
  /** 这一幕主要照见哪一维 */
  dimFocus: ChillDimKey;
  title: string;
  prompt: string;
  options: [ChillOption, ChillOption, ChillOption, ChillOption];
}

export interface ChillPersona {
  id: PersonaId;
  model: string;
  title: string;
  en: string;
  /** 一句松弛感判词（笑着被接住，适合发朋友圈 / 小红书） */
  verdict: string;
  /** 今晚送你的 1 件零成本松弛小事 */
  tonight: string;
}

export interface ChillDims {
  detach: number;
  tolerance: number;
  rebound: number;
  presence: number;
}

export interface ChillLive {
  index: number;
  answered: number;
  dims: ChillDims;
}

export interface ChillScore {
  picks: ChillPicks;
  result: ChillPersona;
  personaId: PersonaId;
  index: number;
  dims: ChillDims;
  serial: string;
}

export const OPTION_COUNT = 4;
export const SCENE_COUNT = 6;
export const START_INDEX = 64;
export const DIM_MAX = 4;

export const DISCLAIMER = '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const CHILL_SCIENCE_NOTE =
  '参考积极心理学中的心理弹性（Psychological Resilience）与工作-生活边界脱离（Boundary Management）：拆解「下班断联 / 容错度 / 情绪回弹 / 活在当下」四维——下班后能否从工作中抽离、对失误的容错度、情绪回弹速度与活在当下的能力。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const CHILL_RESULT_SCIENCE =
  '依据：积极心理学 · 心理弹性（Psychological Resilience）与工作-生活边界脱离（Boundary Management）· 四维：下班断联 / 容错度 / 情绪回弹 / 活在当下 · 4⁶ = 4096 条紧绷瞬间路径 · 仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const CHILL_CAPTION_HASHTAGS = '#人生松弛感 #打工人松弛感 #心理弹性 #工位研究所';
export const CHILL_SHARE_URL = 'https://wanqing.wang/office-lab/chill-index/';

export const DIM_LABELS: Record<ChillDimKey, string> = {
  detach: '下班断联',
  tolerance: '容错度',
  rebound: '情绪回弹',
  presence: '活在当下',
};

export const DIM_KEYS: ChillDimKey[] = ['detach', 'tolerance', 'rebound', 'presence'];

export const PERSONA_ORDER: PersonaId[] = ['cloud', 'switcher', 'steady', 'spring', 'spinner'];

export const SCENES: ChillScene[] = [
  {
    key: 'red-dot',
    code: 'CHILL 01 · 周六 10:24',
    tag: '周末红点',
    dimFocus: 'detach',
    title: '周末工作群 99+ 红点',
    prompt: '周六早上一睁眼，工作群已经 99+。',
    options: [
      {
        text: '只扫一眼标题，不回消息',
        note: '看一眼就行，今天不上岗',
        delta: 2,
        dims: { detach: 3, tolerance: 2, rebound: 2, presence: 2 },
      },
      {
        text: '立刻回「收到」，再躺回去',
        note: '回了收到，周末也像打了卡',
        delta: -3,
        dims: { detach: 0, tolerance: 1, rebound: 1, presence: 0 },
      },
      {
        text: '把群设免打扰，下午再看',
        note: '红点留着吧，周末归你',
        delta: 4,
        dims: { detach: 4, tolerance: 2, rebound: 3, presence: 3 },
      },
      {
        text: '点开逐条看完，手痒想回',
        note: '看完更累，红点还在长',
        delta: 0,
        dims: { detach: 1, tolerance: 2, rebound: 2, presence: 1 },
      },
    ],
  },
  {
    key: 'typo',
    code: 'CHILL 02 · 16:40 刚发送',
    tag: '错字惊魂',
    dimFocus: 'tolerance',
    title: '发出去的图有个错字',
    prompt: '海报刚发进群，才发现有个错别字。',
    options: [
      {
        text: '心里咯噔一下，先干点别的',
        note: '先晾一会儿，心就不慌了',
        delta: 1,
        dims: { detach: 2, tolerance: 2, rebound: 2, presence: 2 },
      },
      {
        text: '删了重发，连发三个抱歉',
        note: '重发三遍，反而更像大事',
        delta: -1,
        dims: { detach: 1, tolerance: 1, rebound: 1, presence: 1 },
      },
      {
        text: '截图更正，配一句请以此为准',
        note: '一句更正，比秒删更体面',
        delta: 5,
        dims: { detach: 3, tolerance: 4, rebound: 3, presence: 3 },
      },
      {
        text: '反复重发，越改心里越慌',
        note: '一个字而已，别罚自己熬夜',
        delta: -4,
        dims: { detach: 0, tolerance: 0, rebound: 1, presence: 0 },
      },
    ],
  },
  {
    key: 'promotion',
    code: 'CHILL 03 · 23:10 刷朋友圈',
    tag: '同龄人升职',
    dimFocus: 'presence',
    title: '刷到同龄人晒升职',
    prompt: '深夜刷到同届同学升职加薪的朋友圈。',
    options: [
      {
        text: '越看越清醒，爬起来改简历',
        note: '凌晨的简历，多半是赌气',
        delta: -1,
        dims: { detach: 1, tolerance: 2, rebound: 1, presence: 1 },
      },
      {
        text: '真心夸一句，再睡自己的觉',
        note: '夸完就翻篇，各走各的路',
        delta: 2,
        dims: { detach: 2, tolerance: 2, rebound: 2, presence: 3 },
      },
      {
        text: '翻他三年前的朋友圈对比',
        note: '他的三年，也有你没看见的',
        delta: -3,
        dims: { detach: 0, tolerance: 1, rebound: 1, presence: 0 },
      },
      {
        text: '点个赞，关掉去敷面膜',
        note: '别人的进度条，不是你的表',
        delta: 3,
        dims: { detach: 3, tolerance: 2, rebound: 3, presence: 4 },
      },
    ],
  },
  {
    key: 'rainy-weekend',
    code: 'CHILL 04 · 周日 08:30 下雨',
    tag: '周末泡汤',
    dimFocus: 'presence',
    title: '计划好的周末临时下雨',
    prompt: '露营计划泡汤，窗外的雨下个不停。',
    options: [
      {
        text: '翻出囤了三周的剧，今天看',
        note: '追剧一天，也不算浪费',
        delta: 1,
        dims: { detach: 2, tolerance: 2, rebound: 2, presence: 2 },
      },
      {
        text: '盯着窗外刷天气预报，越看越可惜',
        note: '雨会停，别让好心情先淋湿',
        delta: -4,
        dims: { detach: 0, tolerance: 1, rebound: 0, presence: 0 },
      },
      {
        text: '干脆点顿想吃的外卖，改室内局',
        note: '计划改道，雨声还能加分',
        delta: 4,
        dims: { detach: 3, tolerance: 3, rebound: 3, presence: 4 },
      },
      {
        text: '边抱怨边改去商场逛半天',
        note: '雨没停，心情先放晴也行',
        delta: 0,
        dims: { detach: 1, tolerance: 2, rebound: 1, presence: 1 },
      },
    ],
  },
  {
    key: 'no-praise',
    code: 'CHILL 05 · 18:20 点击发送',
    tag: '安静收场',
    dimFocus: 'rebound',
    title: '熬夜交的稿没人夸',
    prompt: '精心做的方案发进群，一片安静。',
    options: [
      {
        text: '隔五分钟刷一次群，等回音',
        note: '群里安静，不代表你不行',
        delta: -1,
        dims: { detach: 0, tolerance: 1, rebound: 1, presence: 0 },
      },
      {
        text: '按时交差就行，下班顺路买杯奶茶',
        note: '没人鼓掌，照样准点收工',
        delta: 5,
        dims: { detach: 3, tolerance: 3, rebound: 4, presence: 3 },
      },
      {
        text: '反复点开文档复查，怕哪里没写清',
        note: '没被夸，不等于没做好',
        delta: -3,
        dims: { detach: 1, tolerance: 0, rebound: 0, presence: 0 },
      },
      {
        text: '发一句「有需要再改」，翻篇',
        note: '把话题递回去，就去吃饭',
        delta: 2,
        dims: { detach: 2, tolerance: 2, rebound: 3, presence: 2 },
      },
    ],
  },
  {
    key: 'bedtime-todos',
    code: 'CHILL 06 · 23:52 关灯之后',
    tag: '睡前待办',
    dimFocus: 'detach',
    title: '睡前想起明天待办',
    prompt: '灯都关了，脑子突然弹出一长串待办。',
    options: [
      {
        text: '做三次深呼吸，把注意力收回',
        note: '数到三，把事留给明天',
        delta: 1,
        dims: { detach: 2, tolerance: 2, rebound: 3, presence: 2 },
      },
      {
        text: '打开电脑，现在就把活干了',
        note: '半夜干的活，明天还得改',
        delta: -4,
        dims: { detach: 0, tolerance: 1, rebound: 1, presence: 0 },
      },
      {
        text: '摸黑记在便签，明天再说',
        note: '写下来就够了，脑子下班',
        delta: 4,
        dims: { detach: 4, tolerance: 3, rebound: 3, presence: 3 },
      },
      {
        text: '把待办在脑子里列了三遍',
        note: '列得再全，也得等天亮',
        delta: -1,
        dims: { detach: 1, tolerance: 1, rebound: 1, presence: 0 },
      },
    ],
  },
];

export const PERSONAS: ChillPersona[] = [
  {
    id: 'cloud',
    model: 'CH-16-01',
    title: '自带柔光云朵体',
    en: 'SOFT CLOUD',
    verdict: '你不是慢半拍，你是把日子过成了自己的节奏。',
    tonight: '今晚泡一杯热茶，把手机屏幕朝下放 10 分钟，只听窗外的声音。',
  },
  {
    id: 'switcher',
    model: 'CH-16-02',
    title: '准点切换生活家',
    en: 'CLOCK-OUT SWITCHER',
    verdict: '工位灯一关，你就准时切回自己的生活频道。',
    tonight: '睡前写 3 行「明天再说」清单，写完合上本子，不再点开工作群。',
  },
  {
    id: 'steady',
    model: 'CH-16-03',
    title: '嘴上焦虑手很稳',
    en: 'STEADY HANDS',
    verdict: '嘴上说着完蛋了，手上却总能稳稳把事做完。',
    tonight: '挑一件小到可笑的事奖励自己：加个荷包蛋、换首喜欢的歌，认真享受 5 分钟。',
  },
  {
    id: 'spring',
    model: 'CH-16-04',
    title: '间歇性紧绷弹簧',
    en: 'COILED SPRING',
    verdict: '平时松弛得像个气球，一遇事就弹起来，弹完还能落回原地。',
    tonight: '睡前做 4 次慢呼吸：吸气 4 秒、呼气 6 秒，把紧绷的弹簧慢慢放回原位。',
  },
  {
    id: 'spinner',
    model: 'CH-16-05',
    title: '全天候待机小陀螺',
    en: 'ALWAYS-ON SPINNER',
    verdict: '身体已经下班了，脑子还在工位上替你值班。',
    tonight: '把明天最担心的一件事写在纸上，折好放进抽屉，告诉自己：明早 9 点再想。',
  },
];

const PERSONA_MAP: Record<PersonaId, ChillPersona> = Object.fromEntries(
  PERSONAS.map((persona) => [persona.id, persona]),
) as Record<PersonaId, ChillPersona>;

export function getPersona(id: PersonaId): ChillPersona {
  const found = PERSONA_MAP[id];
  if (!found) throw new Error(`Unknown chill persona: ${id}`);
  return found;
}

export function getScene(index: number): ChillScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown chill scene: ${index}`);
  return found;
}

export function sanitizePick(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(OPTION_COUNT - 1, Math.max(0, Math.trunc(value)));
}

export function clampIndex(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** 5 档松弛感人设的指数区间（含端点） */
export const PERSONA_BANDS: Record<PersonaId, { min: number; max: number }> = {
  cloud: { min: 73, max: 100 },
  switcher: { min: 69, max: 72 },
  steady: { min: 65, max: 68 },
  spring: { min: 61, max: 64 },
  spinner: { min: 0, max: 60 },
};

/** 按松弛感指数落点判定人设 */
export function personaForIndex(index: number): PersonaId {
  const v = clampIndex(index);
  if (v >= PERSONA_BANDS.cloud.min) return 'cloud';
  if (v >= PERSONA_BANDS.switcher.min) return 'switcher';
  if (v >= PERSONA_BANDS.steady.min) return 'steady';
  if (v >= PERSONA_BANDS.spring.min) return 'spring';
  return 'spinner';
}

export type WeatherKey = 'sunny' | 'breeze' | 'cloudy' | 'rainy';

/** 顶部「松弛感晴雨表」的天气档位 */
export function weatherForIndex(index: number): WeatherKey {
  const v = clampIndex(index);
  if (v >= 73) return 'sunny';
  if (v >= 65) return 'breeze';
  if (v >= 61) return 'cloudy';
  return 'rainy';
}

/** 晴雨表文案（随指数实时变化） */
export function levelForIndex(index: number): string {
  const v = clampIndex(index);
  if (v >= 73) return '晴朗 · 松弛';
  if (v >= 65) return '微风 · 舒展';
  if (v >= 61) return '多云 · 微绷';
  return '转雨 · 待放晴';
}

function emptyDims(): ChillDims {
  return { detach: 0, tolerance: 0, rebound: 0, presence: 0 };
}

/**
 * 四维各自的满分线：6 幕里每幕取该维最高分再求和（即「每幕都选到该维最满的选项」能拿到的分）。
 * 四维读数 = 原始分 / 该维满分线 × 100，让每项读数都落在直观的 0–100。
 */
export const DIM_CEILINGS: Record<ChillDimKey, number> = DIM_KEYS.reduce(
  (acc, key) => {
    acc[key] = SCENES.reduce(
      (sum, scene) => sum + Math.max(...scene.options.map((option) => option.dims[key])),
      0,
    );
    return acc;
  },
  { detach: 0, tolerance: 0, rebound: 0, presence: 0 } as Record<ChillDimKey, number>,
);

/** 四维原始分换算成 0–100 读数（按各维可达满分线归一） */
export function dimsPercent(dims: ChillDims): Record<ChillDimKey, number> {
  const out = {} as Record<ChillDimKey, number>;
  for (const key of DIM_KEYS) {
    const ceiling = DIM_CEILINGS[key] || 1;
    out[key] = Math.min(100, Math.max(0, Math.round((dims[key] / ceiling) * 100)));
  }
  return out;
}

/** 按已作答前缀实时结算松弛感指数与四维；返回上一题时自动回滚 */
export function liveForChoices(choices: ChillChoices, limit: number): ChillLive {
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
    index: clampIndex(START_INDEX + deltaSum),
    answered,
    dims,
  };
}

/** 4096 条路径的确定性流水号：CH16-0001 – CH16-4096 */
export function serialForPicks(picks: ChillPicks): string {
  let code = 0;
  for (const pick of picks) code = code * OPTION_COUNT + sanitizePick(pick);
  return `CH16-${String(code + 1).padStart(4, '0')}`;
}

export function scoreChillIndex(picks: ChillPicks): ChillScore {
  const clean = picks.map(sanitizePick) as ChillPicks;
  const live = liveForChoices(clean, SCENE_COUNT);
  const personaId = personaForIndex(live.index);
  return {
    picks: clean,
    result: getPersona(personaId),
    personaId,
    index: live.index,
    dims: live.dims,
    serial: serialForPicks(clean),
  };
}

/** 一键复制配文：指数 + 人设 + 判词 + 四维读数 + 今晚小事 + 分享链接 */
export function buildChillCaption(score: ChillScore): string {
  const { result, index, dims, serial } = score;
  const pct = dimsPercent(dims);
  return [
    `【20+ 人生松弛感指数】我的松弛感指数是 ${index} / 100，人设是「${result.title}」——${result.verdict}`,
    `四维松弛读数：${DIM_LABELS.detach} ${pct.detach} / ${DIM_LABELS.tolerance} ${pct.tolerance} / ${DIM_LABELS.rebound} ${pct.rebound} / ${DIM_LABELS.presence} ${pct.presence} · NO. ${serial}`,
    `今晚送我的零成本松弛小事：${result.tonight}`,
    `工位研究所 · 第 16 号《20+ 人生松弛感指数》，来领你的 CHILL PASS 👉 ${CHILL_SHARE_URL}`,
    CHILL_CAPTION_HASHTAGS,
  ].join('\n');
}