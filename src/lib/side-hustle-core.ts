/**
 * 《副业搞钱体质测试》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 霍兰德职业兴趣理论（Holland RIASEC：Realistic / Investigative / Artistic /
 *   Social / Enterprising / Conventional）里的「兴趣—职业环境匹配」思路，以及创业倾向研究里
 *   常被引用的「先匹配兴趣，再谈投入」原则；本测试把它翻译成 6 幕下班试水模拟 × 3 个选项 =
 *   3⁶ 共 729 条路径。
 * - 轻资产副业胜任力四维：技能溢价（把已有技能变成可交付）/ 内容表达（持续输出与分发）/
 *   执行杠杆（用工具、模板、AI 放大产出）/ 风险边界（作死底线与本金保护）。
 *   每个选项在四维上各给 0–4 分，6 幕累加后按各维可达满分线换算成 0–100 读数。
 * - 5 种副业体质由 6 幕里最常出现的倾向决定：每幕 3 个选项分别指向三种不同体质，
 *   各计 3 分，票数最高者即你的副业体质；平票按 TIE_ORDER 顺序裁决。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不构成投资理财或医学心理参考。
 */

export type HustleTypeId = 'skill' | 'content' | 'curation' | 'leverage' | 'steady';

export type HustleDimKey = 'skill' | 'content' | 'leverage' | 'boundary';

export type HustleSceneKey =
  | 'two-hours'
  | 'forty-two-views'
  | 'franchise-fee'
  | 'side-gig-600'
  | 'training-camp'
  | 'two-weeks-dry';

export type HustlePicks = [number, number, number, number, number, number];
export type HustleChoices = Array<number | null>;

export interface HustleOption {
  /** 选项文案，≤ 15 字 */
  text: string;
  /** 选完闪现的轻松短评，≤ 18 字 */
  note: string;
  /** 副业启动可行度增减（可为负） */
  ready: number;
  /** 指向的副业体质（3 分）；支持多标签时按权重加分 */
  tags: Partial<Record<HustleTypeId, number>>;
  /** 轻资产副业胜任力四维（每维 0–4） */
  dims: Record<HustleDimKey, number>;
}

export interface HustleScene {
  key: HustleSceneKey;
  /** 场景编号，如 TRY 01 · 19:30 到家 */
  code: string;
  /** 场景短标签 */
  tag: string;
  title: string;
  prompt: string;
  options: [HustleOption, HustleOption, HustleOption];
}

export interface HustleResult {
  id: HustleTypeId;
  model: string;
  title: string;
  en: string;
  /** 许可类别 */
  license: string;
  /** 核准范围 */
  scope: string;
  /** 一句大实话（戳心又好笑，绝不画饼） */
  truth: string;
  /** 最适合你的 0 成本试水切口 */
  cut: string;
  /** 千万别碰的割韭菜坑 */
  trap: string;
}

export interface HustleDims {
  skill: number;
  content: number;
  leverage: number;
  boundary: number;
}

export interface HustleLive {
  ready: number;
  answered: number;
  dims: HustleDims;
}

export interface HustleScore {
  picks: HustlePicks;
  result: HustleResult;
  typeId: HustleTypeId;
  ready: number;
  dims: HustleDims;
  serial: string;
  votes: Record<HustleTypeId, number>;
}

export const OPTION_COUNT = 3;
export const SCENE_COUNT = 6;
export const START_READY = 42;
export const DIM_MAX = 4;

export const DISCLAIMER =
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不构成投资理财或医学心理参考';

export const SIDE_HUSTLE_SCIENCE_NOTE =
  '参考霍兰德 RIASEC 职业兴趣与创业倾向框架（Holland），结合轻资产副业胜任力四维（技能溢价 / 内容表达 / 执行杠杆 / 风险边界）：先看清自己的搞钱体质，再挑一个 0 成本切口下班试水。本测试为职场趣味测评，仅供娱乐与自我觉察，不构成投资理财或医学心理参考。';

export const SIDE_HUSTLE_RESULT_SCIENCE =
  '依据：霍兰德 RIASEC 职业兴趣框架（Holland）· 轻资产副业胜任力四维（技能溢价 / 内容表达 / 执行杠杆 / 风险边界）· 3⁶ = 729 条下班路径 · 仅供娱乐与自我觉察，不构成投资理财建议';

export const SIDE_HUSTLE_CAPTION_HASHTAGS = '#副业搞钱 #下班试水 #轻资产副业 #工位研究所';
export const SIDE_HUSTLE_SHARE_URL = 'https://wanqing.wang/office-lab/side-hustle/';

export const DIM_LABELS: Record<HustleDimKey, string> = {
  skill: '技能溢价',
  content: '内容表达',
  leverage: '执行杠杆',
  boundary: '风险边界',
};

export const DIM_KEYS: HustleDimKey[] = ['skill', 'content', 'leverage', 'boundary'];

/** 平票裁决顺序（与结果列表顺序一致） */
export const TIE_ORDER: HustleTypeId[] = ['skill', 'content', 'curation', 'leverage', 'steady'];

export const RESULT_ORDER: HustleTypeId[] = ['skill', 'content', 'curation', 'leverage', 'steady'];

export const OPTION_TONES = ['A', 'B', 'C'] as const;

export const SCENES: HustleScene[] = [
  {
    key: 'two-hours',
    code: 'TRY 01 · 19:30 到家',
    tag: '精力分配',
    title: '到家只剩 2 小时精力',
    prompt: '19:30 才到家，离睡觉还有 2 小时。',
    options: [
      {
        text: '开号发第一条试试水',
        note: '先发出去，再谈完美',
        ready: 8,
        tags: { content: 3 },
        dims: { skill: 0, content: 4, leverage: 1, boundary: 1 },
      },
      {
        text: '把会做的活挂上网',
        note: '技能上架，等第一单',
        ready: 8,
        tags: { skill: 3 },
        dims: { skill: 4, content: 0, leverage: 1, boundary: 1 },
      },
      {
        text: '翻翻闲置能卖点啥',
        note: '闲置先上架，不花一分钱',
        ready: 6,
        tags: { curation: 3 },
        dims: { skill: 0, content: 1, leverage: 2, boundary: 1 },
      },
    ],
  },
  {
    key: 'forty-two-views',
    code: 'TRY 02 · 42 播放',
    tag: '冷启动',
    title: '第一条内容只有 42 播放',
    prompt: '发了 3 天，播放量还停在 42。',
    options: [
      {
        text: '改标题封面再发一版',
        note: '先改一版，别急着删',
        ready: 7,
        tags: { content: 3 },
        dims: { skill: 0, content: 4, leverage: 1, boundary: 1 },
      },
      {
        text: '用工具批量剪 5 版',
        note: '工具一上，效率翻倍',
        ready: 7,
        tags: { leverage: 3 },
        dims: { skill: 1, content: 1, leverage: 4, boundary: 0 },
      },
      {
        text: '关掉后台，当没发过',
        note: '一删了之，心里清净',
        ready: -6,
        tags: { steady: 3 },
        dims: { skill: 0, content: 0, leverage: 0, boundary: 2 },
      },
    ],
  },
  {
    key: 'franchise-fee',
    code: 'TRY 03 · 3 万加盟',
    tag: '加盟诱惑',
    title: '老同学喊你交 3 万加盟费',
    prompt: '他说稳赚不赔，名额只剩今晚。',
    options: [
      {
        text: '查合同、算清回本账',
        note: '账算清了，再谈交钱',
        ready: 6,
        tags: { steady: 3 },
        dims: { skill: 0, content: 0, leverage: 1, boundary: 4 },
      },
      {
        text: '问清货源和退货率',
        note: '先摸清货源，再谈加盟',
        ready: 6,
        tags: { curation: 3 },
        dims: { skill: 0, content: 1, leverage: 1, boundary: 3 },
      },
      {
        text: '看他晒了流水，想合伙先试一笔',
        note: '熟人背书最易上头，合同得先落纸',
        ready: -14,
        tags: { leverage: 3 },
        dims: { skill: 0, content: 0, leverage: 2, boundary: 0 },
      },
    ],
  },
  {
    key: 'side-gig-600',
    code: 'TRY 04 · 600 私活',
    tag: '私活上门',
    title: '有人出 600 块找你接私活',
    prompt: '甲方说：很简单，今晚就要。',
    options: [
      {
        text: '接，先做一单试试',
        note: '600 块，也是第一笔',
        ready: 8,
        tags: { skill: 3 },
        dims: { skill: 4, content: 0, leverage: 1, boundary: 1 },
      },
      {
        text: '用 AI 模板半天交活',
        note: '工具在手，半天交活',
        ready: 8,
        tags: { leverage: 3 },
        dims: { skill: 2, content: 0, leverage: 4, boundary: 0 },
      },
      {
        text: '才 600，懒得接',
        note: '嫌少不接，继续等大单',
        ready: -4,
        tags: { steady: 3 },
        dims: { skill: 0, content: 0, leverage: 0, boundary: 3 },
      },
    ],
  },
  {
    key: 'training-camp',
    code: 'TRY 05 · 训练营广告',
    tag: '训练营广告',
    title: '刷到「月入三万训练营」',
    prompt: '9.9 元试听，正课要 6980。',
    options: [
      {
        text: '先找免费教程自学',
        note: '免费的，先学完再掏钱',
        ready: 4,
        tags: { content: 3 },
        dims: { skill: 0, content: 3, leverage: 1, boundary: 2 },
      },
      {
        text: '翻差评和退款条款',
        note: '先翻差评，再决定',
        ready: 6,
        tags: { steady: 3 },
        dims: { skill: 0, content: 0, leverage: 0, boundary: 4 },
      },
      {
        text: '觉得有老师带少走弯路，分期报名',
        note: '怕错过风口先交学费，回本得慢慢跑',
        ready: -14,
        tags: { leverage: 3 },
        dims: { skill: 0, content: 1, leverage: 2, boundary: 0 },
      },
    ],
  },
  {
    key: 'two-weeks-dry',
    code: 'TRY 06 · 两周没见钱',
    tag: '冷板凳期',
    title: '坚持两周，还没见一分钱',
    prompt: '晚上又不想动了，怎么办？',
    options: [
      {
        text: '再磨两周，把交付做硬',
        note: '手艺磨硬，回头客自来',
        ready: 7,
        tags: { skill: 3 },
        dims: { skill: 3, content: 0, leverage: 1, boundary: 1 },
      },
      {
        text: '换个更轻的选品重来',
        note: '小步换品，不压货就行',
        ready: 6,
        tags: { curation: 3 },
        dims: { skill: 0, content: 1, leverage: 2, boundary: 1 },
      },
      {
        text: '先停手，把主业稳住',
        note: '主业稳住，心里不慌',
        ready: 3,
        tags: { steady: 3 },
        dims: { skill: 1, content: 0, leverage: 0, boundary: 4 },
      },
    ],
  },
];

export const RESULTS: HustleResult[] = [
  {
    id: 'skill',
    model: 'SH-15-01',
    title: '技能变现手艺人',
    en: 'SKILL ARTISAN',
    license: '许可类别：手艺服务类',
    scope: '核准范围：模板 / 代做 / 1 对 1 小咨询',
    truth: '你会的那点「顺手」，在别人那儿叫专业。',
    cut: '把工作里最熟的一件小事写成 1 页服务说明，先 99 元接 1 单试水（如 PPT 美化、表格模板、改简历）。',
    trap: '别花几千块报「接单包就业」班，你的手艺不需要再交学费。',
  },
  {
    id: 'content',
    model: 'SH-15-02',
    title: '内容造浪表达者',
    en: 'CONTENT WAVEMAKER',
    license: '许可类别：内容创作类',
    scope: '核准范围：图文 / 短视频 / 经验分享',
    truth: '你不缺才华，缺的是把草稿点「发布」的胆子。',
    cut: '挑一个你最想吐槽的职场小话题，用手机写 1 条 300 字图文，固定每周发 3 条，连更 4 周再看数据。',
    trap: '别花几千块学「起号秘籍」，先自己免费发满 30 条再说。',
  },
  {
    id: 'curation',
    model: 'SH-15-03',
    title: '轻选品小掌柜',
    en: 'CURATOR SHOPKEEPER',
    license: '许可类别：轻选品类',
    scope: '核准范围：闲置流转 / 代发分销 / 好物清单',
    truth: '你挑东西的眼光，比你的存款更有底气。',
    cut: '先把家里 10 件闲置挂上闲鱼，顺手记下哪类最好卖，再试水无货源代发，一分钱货都别囤。',
    trap: '先交加盟费、囤一屋子货的「稳赚项目」，十有八九是割韭菜。',
  },
  {
    id: 'leverage',
    model: 'SH-15-04',
    title: '工具提效杠杆侠',
    en: 'TOOL LEVERAGER',
    license: '许可类别：工具杠杆类',
    scope: '核准范围：效率模板 / AI 工作流 / 批量交付',
    truth: '别人加班两小时，你更想问：能不能让工具干？',
    cut: '把你最近重复干过的 1 件事做成表格模板或 AI 提示词，先发给 3 个同行试用，收 9.9 元试卖。',
    trap: '别为「自动出单系统」「月入三万」训练营分期，先用免费工具跑通 1 个小需求。',
  },
  {
    id: 'steady',
    model: 'SH-15-05',
    title: '主业深耕稳健派',
    en: 'STEADY ANCHOR',
    license: '许可类别：主业保值类',
    scope: '核准范围：技能深耕 / 内部复盘 / 涨薪跳槽',
    truth: '不是不想搞钱，是更不想拿主业的安稳去赌。',
    cut: '先别急着开副业：把主业里最值钱的 1 项技能练到组内前三，再整理 3 份复盘换涨薪或跳槽底气。',
    trap: '别把「搞副业」当逃避主业的出口，也别为焦虑交任何加盟费、训练营。',
  },
];

const RESULT_MAP: Record<HustleTypeId, HustleResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<HustleTypeId, HustleResult>;

export function getHustleResult(id: HustleTypeId): HustleResult {
  const found = RESULT_MAP[id];
  if (!found) throw new Error(`Unknown side-hustle result: ${id}`);
  return found;
}

export function getScene(index: number): HustleScene {
  const found = SCENES[index];
  if (!found) throw new Error(`Unknown side-hustle scene: ${index}`);
  return found;
}

export function sanitizePick(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(OPTION_COUNT - 1, Math.max(0, Math.trunc(value)));
}

export function clampReady(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

function emptyDims(): HustleDims {
  return { skill: 0, content: 0, leverage: 0, boundary: 0 };
}

function emptyVotes(): Record<HustleTypeId, number> {
  return { skill: 0, content: 0, curation: 0, leverage: 0, steady: 0 };
}

/** 副业启动可行度档位文案 */
export function levelForReady(ready: number): string {
  if (ready <= 29) return '还在观望';
  if (ready <= 49) return '谨慎试水';
  if (ready <= 69) return '可以开张';
  return '立刻能试';
}

/**
 * 四维各自的满分线：6 幕里每幕取该维最高分再求和（即「每幕都选到该维最满的选项」能拿到的分）。
 * 四维读数 = 原始分 / 该维满分线 × 100，让每项读数都落在直观的 0–100。
 */
export const DIM_CEILINGS: Record<HustleDimKey, number> = DIM_KEYS.reduce(
  (acc, key) => {
    acc[key] = SCENES.reduce(
      (sum, scene) => sum + Math.max(...scene.options.map((option) => option.dims[key])),
      0,
    );
    return acc;
  },
  { skill: 0, content: 0, leverage: 0, boundary: 0 } as Record<HustleDimKey, number>,
);

/** 四维原始分换算成 0–100 读数（按各维可达满分线归一） */
export function dimsPercent(dims: HustleDims): Record<HustleDimKey, number> {
  const out = {} as Record<HustleDimKey, number>;
  for (const key of DIM_KEYS) {
    const ceiling = DIM_CEILINGS[key] || 1;
    out[key] = Math.min(100, Math.max(0, Math.round((dims[key] / ceiling) * 100)));
  }
  return out;
}

/** 按已作答前缀实时结算启动可行度与四维；返回上一题时自动回滚 */
export function liveForChoices(choices: HustleChoices, limit: number): HustleLive {
  let readyDelta = 0;
  let answered = 0;
  const dims = emptyDims();

  for (let i = 0; i < Math.min(limit, SCENE_COUNT); i += 1) {
    const pick = choices[i];
    if (pick === null || pick === undefined) continue;
    const option = SCENES[i]?.options[sanitizePick(pick)];
    if (!option) continue;
    answered += 1;
    readyDelta += option.ready;
    for (const key of DIM_KEYS) dims[key] += option.dims[key];
  }

  return {
    ready: clampReady(START_READY + readyDelta),
    answered,
    dims,
  };
}

/** 729 条路径的确定性流水号 */
export function serialForPicks(picks: HustlePicks): string {
  let code = 0;
  for (const pick of picks) code = code * OPTION_COUNT + sanitizePick(pick);
  return `SH15-${String(code + 1).padStart(4, '0')}`;
}

/** 单条路径的体质票数（每幕所选选项的体质权重累加） */
export function votesForPicks(picks: HustlePicks): Record<HustleTypeId, number> {
  const votes = emptyVotes();
  for (let i = 0; i < SCENE_COUNT; i += 1) {
    const option = SCENES[i].options[sanitizePick(picks[i])];
    for (const key of Object.keys(votes) as HustleTypeId[]) {
      votes[key] += option.tags[key] ?? 0;
    }
  }
  return votes;
}

export function typeForVotes(votes: Record<HustleTypeId, number>): HustleTypeId {
  let best: HustleTypeId = TIE_ORDER[0];
  for (const key of TIE_ORDER) {
    if (votes[key] > votes[best]) best = key;
  }
  return best;
}

export function scoreSideHustle(picks: HustlePicks): HustleScore {
  const clean = picks.map(sanitizePick) as HustlePicks;
  const votes = votesForPicks(clean);
  const typeId = typeForVotes(votes);
  const live = liveForChoices(clean, SCENE_COUNT);
  return {
    picks: clean,
    result: getHustleResult(typeId),
    typeId,
    ready: live.ready,
    dims: live.dims,
    serial: serialForPicks(clean),
    votes,
  };
}