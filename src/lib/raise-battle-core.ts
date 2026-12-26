/**
 * 《加薪与谈 Offer 气场战》核心引擎：5 回合谈薪攻防 × 3 个应对 = 3^5 = 243 条路径。
 * 科学依据：哈佛谈判原则中的 BATNA（最佳替代方案）与价格锚定效应（Anchoring），
 * 拆解「底气锚定 / 证据表达 / 抗压稳场」三维气场。
 * 仅供职场趣味测评与自我觉察，不构成薪资谈判、投资理财或医学心理建议。
 */

export type PersonaKey = 'anchor' | 'data' | 'tai' | 'soft' | 'sign';

export type DimKey = 'anchor' | 'evidence' | 'composure';

export interface RaiseOption {
  /** ≤ 15 字短促真实应对 */
  text: string;
  /** ≤ 18 字轻松短评 */
  note: string;
  /** 对「谈薪气场指数」的即时增减（筹码跳动） */
  delta: number;
  /** 人设计票：主标签 3 分，可带 1 个次标签 1 分 */
  tags: Partial<Record<PersonaKey, number>>;
  /** 三维气场读数原始分（0–4） */
  dims: Record<DimKey, number>;
}

export interface RaiseScene {
  /** 回合编号，如「ROUND 01 · HR 首问」 */
  code: string;
  /** 回合小标签，如「薪资探底」 */
  tag: string;
  /** ≤ 15 字场景标题 */
  title: string;
  /** 一句场景铺垫 */
  prompt: string;
  options: [RaiseOption, RaiseOption, RaiseOption];
}

export interface RaiseResult {
  key: PersonaKey;
  /** 型号：RB-17-01 ~ RB-17-05 */
  model: string;
  /** 5 种谈薪人设称号 */
  title: string;
  en: string;
  /** 气场侧写短标签（≤ 10 字） */
  tone: string;
  /** 谈判路数一句话 */
  stance: string;
  /** 一句谈薪大实话 */
  truth: string;
  /** 可直接抄的 2 句谈薪稳场模板 */
  scripts: [string, string];
  /** 下次谈薪千万别说的一句话 */
  never: string;
}

export interface RaiseScore {
  personaKey: PersonaKey;
  persona: RaiseResult;
  /** 谈薪气场指数 0–100 */
  index: number;
  /** 三维原始分 */
  dims: Record<DimKey, number>;
  /** 流水号 RB17-0001 ~ RB17-0243（三进制编码） */
  serial: string;
  /** 归一化后的三选一作答（0–2） */
  picks: number[];
}

export interface RaiseLive {
  index: number;
  level: string;
  answered: number;
  dims: Record<DimKey, number>;
}

export interface RaisePayload {
  picks: number[];
  serial: string;
  date: string;
  score: RaiseScore;
}

export const SCENE_COUNT = 5;
export const OPTION_COUNT = 3;
export const TOTAL_PATHS = 243;
export const START_INDEX = 50;

export const DISCLAIMER =
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const SCIENCE_FRAMEWORK = '哈佛谈判原则 · BATNA（最佳替代方案）& 价格锚定效应';

export const SCIENCE_NOTE =
  '参考哈佛谈判项目（Harvard Negotiation Project）的 BATNA（最佳替代方案，Best Alternative to a Negotiated Agreement）与价格锚定效应（Anchoring Effect），把「敢不敢开价、拿什么撑腰、被压价时稳不稳」拆成「底气锚定 / 证据表达 / 抗压稳场」三维，每回合的应对都会实时写进谈薪气场指数。';

export const RESULT_SCIENCE =
  '243 条应答路径全部穷举验证：5 种谈薪人设全部可达、每档 18%–21% 均衡覆盖；谈薪气场指数区间 9–85，三维读数按各维满分线归一。';

export const SHARE_URL = 'https://wanqing.wang/office-lab/raise-battle/';

export const SHARE_HASHTAGS = ['#谈薪', '#加薪谈判', '#职场搞钱', '#工位研究所'];

export const DIM_KEYS: DimKey[] = ['anchor', 'evidence', 'composure'];

export const DIM_LABELS: Record<DimKey, string> = {
  anchor: '底气锚定',
  evidence: '证据表达',
  composure: '抗压稳场',
};

export const DIM_EN: Record<DimKey, string> = {
  anchor: 'BATNA',
  evidence: 'EVIDENCE',
  composure: 'STEADY',
};

export const DIM_HINTS: Record<DimKey, string> = {
  anchor: '敢不敢先开价、有没有退路',
  evidence: '拿成果和行情说话的能力',
  composure: '被压价、被画饼时稳不稳',
};

/** 平票裁决顺序：从「更容易松口」的一端开始，拿不准时不把人判成强势谈判官 */
export const TIE_ORDER: PersonaKey[] = ['sign', 'soft', 'tai', 'data', 'anchor'];

export const PERSONA_ORDER: PersonaKey[] = ['anchor', 'data', 'tai', 'soft', 'sign'];

export const SCENES: readonly RaiseScene[] = [
  {
    code: 'ROUND 01 · HR 首问',
    tag: '薪资探底',
    title: 'HR 问：你现在月薪多少？',
    prompt: '还没聊岗位，先让你报个底。',
    options: [
      {
        text: '先反问这个岗的预算',
        note: '先看对方底牌，再亮自己的',
        delta: 8,
        tags: { anchor: 3, data: 1 },
        dims: { anchor: 4, evidence: 1, composure: 3 },
      },
      {
        text: '报出含奖金的年包数字',
        note: '把月薪拆成年包，数字更体面',
        delta: 5,
        tags: { data: 3 },
        dims: { anchor: 2, evidence: 4, composure: 2 },
      },
      {
        text: '如实报现薪，顺口说更看重平台',
        note: '先交了底牌，后面谈涨幅少了缓冲',
        delta: -7,
        tags: { soft: 3, anchor: 1 },
        dims: { anchor: 0, evidence: 1, composure: 1 },
      },
    ],
  },
  {
    code: 'ROUND 02 · 预算卡死',
    tag: '砍价施压',
    title: '对方说：预算卡得很死',
    prompt: 'HR 皱眉：这个岗位预算真加不了。',
    options: [
      {
        text: '先问清预算的上限在哪',
        note: '问清上限，再谈怎么分这块饼',
        delta: 6,
        tags: { anchor: 3 },
        dims: { anchor: 4, evidence: 2, composure: 3 },
      },
      {
        text: '理解，那聊聊绩效怎么算',
        note: '先接住话，再悄悄换个战场',
        delta: 5,
        tags: { tai: 3, anchor: 1 },
        dims: { anchor: 2, evidence: 2, composure: 4 },
      },
      {
        text: '看对方挺诚恳，先按预算答应',
        note: '怕把机会聊崩，顺手让掉了谈判空间',
        delta: -8,
        tags: { sign: 3, data: 1 },
        dims: { anchor: 0, evidence: 0, composure: 1 },
      },
    ],
  },
  {
    code: 'ROUND 03 · 口头画饼',
    tag: '半年后调',
    title: '老板说：先干半年再调',
    prompt: '他拍拍你肩膀：明年一定给你补上。',
    options: [
      {
        text: '行，那写进邮件里确认下',
        note: '口头承诺，落成文字才算数',
        delta: 7,
        tags: { data: 3, anchor: 1 },
        dims: { anchor: 2, evidence: 4, composure: 3 },
      },
      {
        text: '画饼不吃，先问考核标准',
        note: '不接饼，先把尺子摆在桌上',
        delta: 6,
        tags: { tai: 3 },
        dims: { anchor: 3, evidence: 2, composure: 3 },
      },
      {
        text: '想着关系不错，先信这句承诺',
        note: '体面是保住了，半年后没字据难兑现',
        delta: -8,
        tags: { sign: 3, data: 1 },
        dims: { anchor: 0, evidence: 0, composure: 1 },
      },
    ],
  },
  {
    code: 'ROUND 04 · 先报期望',
    tag: '报价博弈',
    title: 'HR 让你先报期望薪资',
    prompt: '「你期望多少？」对方把笔递给了你。',
    options: [
      {
        text: '报个比目标高 15% 的数',
        note: '先立个锚，才有往下谈的空间',
        delta: 9,
        tags: { anchor: 3 },
        dims: { anchor: 4, evidence: 2, composure: 3 },
      },
      {
        text: '亮出同岗行情和我的业绩',
        note: '行情打底，业绩说话，最稳',
        delta: 7,
        tags: { data: 3, tai: 1 },
        dims: { anchor: 3, evidence: 4, composure: 2 },
      },
      {
        text: '按公司定级来，只要别太低就行',
        note: '把锚点交出去，对方自然按底线算',
        delta: -9,
        tags: { soft: 3 },
        dims: { anchor: 0, evidence: 0, composure: 0 },
      },
    ],
  },
  {
    code: 'ROUND 05 · Offer 压价',
    tag: '临门一脚',
    title: '收到的 Offer 比预期低',
    prompt: '邮件里写着：月薪比你期望少 2k。',
    options: [
      {
        text: '不急着签，先要 3 天考虑',
        note: '缓一缓，别在情绪里落笔',
        delta: 5,
        tags: { tai: 3, soft: 1 },
        dims: { anchor: 2, evidence: 1, composure: 4 },
      },
      {
        text: '懒得再折腾面试，先接下干着看',
        note: '省了眼前麻烦，入职后容易越想越亏',
        delta: -7,
        tags: { soft: 3 },
        dims: { anchor: 0, evidence: 0, composure: 1 },
      },
      {
        text: '挺喜欢这团队，当天就把字签了',
        note: '还没冷静过夜，签完才想起能再争取',
        delta: -9,
        tags: { sign: 3 },
        dims: { anchor: 0, evidence: 0, composure: 0 },
      },
    ],
  },
];

export const RESULTS: readonly RaiseResult[] = [
  {
    key: 'anchor',
    model: 'RB-17-01',
    title: '锚定稳场谈判官',
    en: 'ANCHOR NEGOTIATOR',
    tone: '敢开价 · 稳得住',
    stance: '谈判路数：先问底牌 · 敢立高锚 · 守得住底线',
    truth: '开完价还能安静喝口水等对方接话，这桌你已经赢了一半。',
    scripts: [
      '「聊具体数字前，想先了解这个岗位的预算区间，好让我的期望更贴合。」',
      '「我理解预算有边界。那我们先聊聊这个岗位最看重的三件事，再看怎么匹配？」',
    ],
    never: '别说「预算紧的话，我降一点也行」——你先松口，对方只会再压。',
  },
  {
    key: 'data',
    model: 'RB-17-02',
    title: '用数据说话实力派',
    en: 'DATA BACKER',
    tone: '有证据 · 不虚报',
    stance: '谈判路数：摆成果 · 对行情 · 给区间',
    truth: '别人靠嘴画感情牌，你直接甩出全年业绩单和市场行情表。',
    scripts: [
      '「过去一年我主导的 3 个项目把周期缩短了 20%，同岗行情在 18–22K，我的期望落在这个区间。」',
      '「我不空口要价：这是我今年的 3 项成果和下一年目标，想和您对一下岗位的价值区间。」',
    ],
    never: '别只说「我很努力、经常加班」——没有数字的辛苦，很难折现。',
  },
  {
    key: 'tai',
    model: 'RB-17-03',
    title: '绵里藏针太极手',
    en: 'VELVET TAI-CHI',
    tone: '不硬刚 · 会绕弯',
    stance: '谈判路数：先接话 · 换战场 · 留后手',
    truth: '你不拍桌子，但每句「我再想想」都把主动权攥在手里。',
    scripts: [
      '「很感谢认可，这个数字和我的预期还有点差距，方便再帮我争取下吗？签字费或调薪节点也可以聊。」',
      '「我挺有兴趣的，不过想再确认下绩效和调薪的考核方式，我们再一起看看怎么对齐。」',
    ],
    never: '别只丢一句「我再考虑下」——补上「周三前答复您」，主动权才在你手里。',
  },
  {
    key: 'soft',
    model: 'RB-17-04',
    title: '容易心软让步侠',
    en: 'SOFT CONCEDER',
    tone: '好说话 · 让得快',
    stance: '谈判路数：先共情 · 再让步 · 后悔一晚',
    truth: '你嘴上一句「都行」，心里那句「亏了」能记一整年。',
    scripts: [
      '「谢谢您坦诚，我理解预算紧张。那我想守住原来的期望，如果这次确实有限，差额能放到 3 个月后的调薪吗？」',
      '「我挺愿意加入，不过这个数字确实低于预期，想请您帮我争取一下，差 1–2K 我这边就能定。」',
    ],
    never: '别说「都行、听您的」——这五个字，等于把定价权双手奉上。',
  },
  {
    key: 'sign',
    model: 'RB-17-05',
    title: '一被夸就签字星人',
    en: 'EASY SIGNER',
    tone: '耳根软 · 手很快',
    stance: '谈判路数：被夸就笑 · 笑着就签',
    truth: '别人一句「最看好你」，你就把合同翻到签字页了。',
    scripts: [
      '「谢谢您的认可，我很想加入。给我到明天中午看完细节，没问题我马上确认。」',
      '「这个数字我再消化一下，方便把年终奖和调薪节点也写进 Offer 吗？我确认后第一时间回复。」',
    ],
    never: '别当场说「那我现在就签」——哪怕多想一晚，也别在别人夸你时落笔。',
  },
];

const RESULT_BY_KEY: Record<PersonaKey, RaiseResult> = RESULTS.reduce(
  (acc, result) => {
    acc[result.key] = result;
    return acc;
  },
  {} as Record<PersonaKey, RaiseResult>,
);

/** 各维满分线：每回合取该回合最高分再求和（底气锚定 17 / 证据表达 15 / 抗压稳场 17） */
export const DIM_CEILINGS: Record<DimKey, number> = DIM_KEYS.reduce(
  (acc, key) => {
    acc[key] = SCENES.reduce(
      (sum, scene) => sum + Math.max(...scene.options.map((option) => option.dims[key])),
      0,
    );
    return acc;
  },
  {} as Record<DimKey, number>,
);

function zeroDims(): Record<DimKey, number> {
  return { anchor: 0, evidence: 0, composure: 0 };
}

function emptyVotes(): Record<PersonaKey, number> {
  return { anchor: 0, data: 0, tai: 0, soft: 0, sign: 0 };
}

export function clampIndex(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function sanitizePick(value: unknown, sceneIndex: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) return 0;
  if (value < 0 || value >= SCENES[sceneIndex]?.options.length) return 0;
  return value;
}

export function levelForIndex(index: number): string {
  const value = clampIndex(index);
  if (value <= 29) return '底气告急';
  if (value <= 49) return '略显被动';
  if (value <= 69) return '稳住阵脚';
  return '反客为主';
}

/** 按已选题计算实时气场指数、档位与三维原始分；未答回合不计入（天然支持回滚） */
export function liveForChoices(choices: ReadonlyArray<number | null | undefined>): RaiseLive {
  let index = START_INDEX;
  let answered = 0;
  const dims = zeroDims();
  SCENES.forEach((scene, i) => {
    const pick = choices[i];
    if (typeof pick !== 'number' || !Number.isInteger(pick)) return;
    if (pick < 0 || pick >= scene.options.length) return;
    answered += 1;
    const option = scene.options[pick];
    index += option.delta;
    DIM_KEYS.forEach((key) => {
      dims[key] += option.dims[key];
    });
  });
  const clamped = clampIndex(index);
  return { index: clamped, level: levelForIndex(clamped), answered, dims };
}

export function votesForPicks(picks: readonly number[]): Record<PersonaKey, number> {
  const votes = emptyVotes();
  SCENES.forEach((scene, i) => {
    const option = scene.options[sanitizePick(picks[i], i)];
    (Object.keys(option.tags) as PersonaKey[]).forEach((key) => {
      votes[key] += option.tags[key] ?? 0;
    });
  });
  return votes;
}

export function personaForVotes(votes: Record<PersonaKey, number>): PersonaKey {
  let best = TIE_ORDER[0];
  for (const key of TIE_ORDER) {
    if (votes[key] > votes[best]) best = key;
  }
  return best;
}

export function dimsPercent(dims: Record<DimKey, number>): Record<DimKey, number> {
  return DIM_KEYS.reduce(
    (acc, key) => {
      const ceiling = DIM_CEILINGS[key] || 1;
      acc[key] = Math.min(100, Math.max(0, Math.round((dims[key] / ceiling) * 100)));
      return acc;
    },
    {} as Record<DimKey, number>,
  );
}

export function serialForPicks(picks: readonly number[]): string {
  let value = 0;
  SCENES.forEach((_, i) => {
    value = value * OPTION_COUNT + sanitizePick(picks[i], i);
  });
  return `RB17-${String(value + 1).padStart(4, '0')}`;
}

export function scoreRaiseBattle(picks: readonly number[]): RaiseScore {
  const normalized = SCENES.map((_, i) => sanitizePick(picks[i], i));
  const votes = votesForPicks(normalized);
  const personaKey = personaForVotes(votes);
  const live = liveForChoices(normalized);
  return {
    personaKey,
    persona: RESULT_BY_KEY[personaKey],
    index: live.index,
    dims: live.dims,
    serial: serialForPicks(normalized),
    picks: normalized,
  };
}