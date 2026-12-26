/**
 * 《职场沟通风格诊断》核心数据与计分
 * 纯函数、零依赖：可在浏览器、Canvas 导出与 Node 校验脚本中共用。
 *
 * 参考框架：
 * - 组织行为学经典的托马斯-基尔曼冲突处理模型（TKI：Thomas-Kilmann Conflict Mode Instrument）
 *   用「立场清晰度（Assertiveness / 立场硬度）× 协作配合度（Cooperativeness / 协作温度）」
 *   两个维度描述 5 种冲突沟通风格：竞争 / 协作 / 折中 / 迁就 / 回避。
 *   本测试把它翻译成 5 幕职场分歧沙盘 × 4 个选项 = 4⁵ 共 1024 条路径。
 * - 每个选项在两条轴上分别给出 0 / 2 / 4 分，5 幕合计 0–20 分，换算成 0–100 坐标：
 *   立场硬度 ≥ 60 视为「高」、≤ 40 视为「低」、其余为「中」；协作温度同理。
 *   高立场 + 低协作 → 直球破局手；高立场 + 高协作 → 共赢翻译官；
 *   中等 + 中等（或任一轴居中）→ 务实折中派；低立场 + 高协作 → 高情商润滑剂；
 *   低立场 + 低协作 → 冷静静音侠。
 * 本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。
 */

export type StyleId = 'straight' | 'translator' | 'compromiser' | 'diplomat' | 'silencer';

export type SceneKey = 'scope-creep' | 'blame-shift' | 'meeting-clash' | 'ping-pong' | 'text-misread';

export type ChoiceIndex = 0 | 1 | 2 | 3;

export type CommPicks = [number, number, number, number, number];

export interface SceneOption {
  /** 选项文案，≤ 16 字 */
  text: string;
  /** 选完闪现的轻松短评，≤ 18 字 */
  note: string;
  /** 立场硬度得分：0 / 2 / 4 */
  assert: number;
  /** 协作温度得分：0 / 2 / 4 */
  coop: number;
  /** 该选项对应的 TKI 原型 */
  style: StyleId;
}

export interface ConflictScene {
  key: SceneKey;
  /** 场景编号，如 DIFF 01 · 需求加塞 */
  code: string;
  title: string;
  prompt: string;
  /** 场景短标签，出现在题目徽标 */
  tag: string;
  options: [SceneOption, SceneOption, SceneOption, SceneOption];
}

export const SCENES: ConflictScene[] = [
  {
    key: 'scope-creep',
    code: 'DIFF 01 · 需求加塞',
    title: '需求临时加塞',
    prompt: '周五下班前，领导临时塞来一版新需求。',
    tag: '临时加塞',
    options: [
      {
        text: '直接回：排期满了，下周再排',
        note: '立场亮明，但语气有点硬',
        assert: 4,
        coop: 0,
        style: 'straight',
      },
      {
        text: '先问清优先级，再砍一半范围',
        note: '排期和人情，各让一步',
        assert: 2,
        coop: 2,
        style: 'compromiser',
      },
      {
        text: '先应下，晚上自己默默加班',
        note: '好说话，委屈自己扛',
        assert: 0,
        coop: 4,
        style: 'diplomat',
      },
      {
        text: '假装没看见，周一再说',
        note: '拖一拖，当需求自己消失',
        assert: 0,
        coop: 0,
        style: 'silencer',
      },
    ],
  },
  {
    key: 'blame-shift',
    code: 'DIFF 02 · 甩锅拖延',
    title: '同事甩锅拖延',
    prompt: '项目延期，会上同事说这块一直是你负责。',
    tag: '甩锅现场',
    options: [
      {
        text: '当场摆证据：记录都在群里',
        note: '证据在手，锅原路退回',
        assert: 4,
        coop: 0,
        style: 'straight',
      },
      {
        text: '先一起救火，会后一起复盘',
        note: '先保交付，再把账算清',
        assert: 4,
        coop: 4,
        style: 'translator',
      },
      {
        text: '各做一半，先把交付保住',
        note: '谁也别全背，公平分摊',
        assert: 2,
        coop: 2,
        style: 'compromiser',
      },
      {
        text: '算了不争，默默把锅接了',
        note: '锅背了，气也自己咽下',
        assert: 0,
        coop: 0,
        style: 'silencer',
      },
    ],
  },
  {
    key: 'meeting-clash',
    code: 'DIFF 03 · 观点撞车',
    title: '会议意见撞车',
    prompt: '会上你刚讲完方案，同事当面就开怼。',
    tag: '当场开怼',
    options: [
      {
        text: '当场顶回去：你行你上',
        note: '气场赢了，关系悬了',
        assert: 4,
        coop: 0,
        style: 'straight',
      },
      {
        text: '先接住他的点，再补我的方案',
        note: '不硬碰，把分歧变方案',
        assert: 4,
        coop: 4,
        style: 'translator',
      },
      {
        text: '各取一半，拼个折中版本',
        note: '先过会，再慢慢优化',
        assert: 2,
        coop: 2,
        style: 'compromiser',
      },
      {
        text: '笑一笑：听你的，我配合',
        note: '气氛保住了，想法没了',
        assert: 0,
        coop: 4,
        style: 'diplomat',
      },
    ],
  },
  {
    key: 'ping-pong',
    code: 'DIFF 04 · 跨部踢球',
    title: '跨部门踢皮球',
    prompt: '跨部门对接，对方一句「这不归我们管」。',
    tag: '踢皮球',
    options: [
      {
        text: '拉双方老板一起把边界定死',
        note: '效率很高，场面有点大',
        assert: 4,
        coop: 0,
        style: 'straight',
      },
      {
        text: '拉对方一起对齐目标和分工',
        note: '把球变成共同目标',
        assert: 4,
        coop: 4,
        style: 'translator',
      },
      {
        text: '自己多跑两步，把活先干了',
        note: '活干了，功劳不一定在',
        assert: 0,
        coop: 4,
        style: 'diplomat',
      },
      {
        text: '先放一放，等他们自己想起来',
        note: '等来的可能是一口大锅',
        assert: 0,
        coop: 0,
        style: 'silencer',
      },
    ],
  },
  {
    key: 'text-misread',
    code: 'DIFF 05 · 文字误会',
    title: '线上文字误会',
    prompt: '你回的「好的」被同事理解成敷衍。',
    tag: '已读误会',
    options: [
      {
        text: '补一句解释，再约十分钟对齐',
        note: '把误会摊开，当面说清',
        assert: 4,
        coop: 4,
        style: 'translator',
      },
      {
        text: '补个表情包，把语气找回来',
        note: '气氛缓和，意思也到了',
        assert: 2,
        coop: 2,
        style: 'compromiser',
      },
      {
        text: '马上道歉：是我没说清楚',
        note: '先低头，把关系放第一',
        assert: 0,
        coop: 4,
        style: 'diplomat',
      },
      {
        text: '撤回重发，以后只回收到',
        note: '少说少错，干脆少说话',
        assert: 0,
        coop: 0,
        style: 'silencer',
      },
    ],
  },
];

export const SCENE_ORDER: SceneKey[] = SCENES.map((scene) => scene.key);

export const OPTION_COUNT = 4;
export const MAX_OPTION_AXIS = 4;
export const MAX_AXIS_SUM = SCENES.length * MAX_OPTION_AXIS;
/** 高/低分界：坐标 ≥ 60 为高，≤ 40 为低，其余为中 */
export const AXIS_HIGH = 60;
export const AXIS_LOW = 40;
export const AXIS_MIN = 0;
export const AXIS_MAX = 100;
export const NEUTRAL_AXIS = 50;

const SCENE_MAP: Record<SceneKey, ConflictScene> = Object.fromEntries(
  SCENES.map((scene) => [scene.key, scene]),
) as Record<SceneKey, ConflictScene>;

export function getConflictScene(key: SceneKey): ConflictScene {
  const scene = SCENE_MAP[key];
  if (!scene) throw new Error(`Unknown comm-style scene: ${key}`);
  return scene;
}

export function sanitizePick(raw: number | null | undefined): ChoiceIndex {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return 0;
  return Math.min(OPTION_COUNT - 1, Math.max(0, Math.trunc(raw))) as ChoiceIndex;
}

export function clampAxis(value: number): number {
  if (!Number.isFinite(value)) return AXIS_MIN;
  return Math.min(AXIS_MAX, Math.max(AXIS_MIN, Math.round(value)));
}

export interface AxisReading {
  /** 立场硬度 0–100 */
  assert: number;
  /** 协作温度 0–100 */
  coop: number;
  /** 已作答幕数 */
  answered: number;
}

/**
 * 前 limit 幕的实时双轴读数：
 * - 按已作答的幕数取平均（每幕满分 4 分），换算到 0–100；
 * - 一幕都没答时返回中性 50 / 50；
 * - limit 小于已作答长度时可精确回滚（返回上一题）。
 */
export function axisForChoices(
  choices: ArrayLike<number | null | undefined>,
  limit: number = SCENES.length,
): AxisReading {
  const upto = Math.max(0, Math.min(SCENES.length, Math.trunc(limit)));
  let assertSum = 0;
  let coopSum = 0;
  let answered = 0;
  for (let i = 0; i < upto; i += 1) {
    const raw = choices[i];
    if (raw === null || raw === undefined || !Number.isFinite(raw)) continue;
    const option = SCENES[i].options[sanitizePick(raw)];
    assertSum += option.assert;
    coopSum += option.coop;
    answered += 1;
  }
  if (answered === 0) {
    return { assert: NEUTRAL_AXIS, coop: NEUTRAL_AXIS, answered: 0 };
  }
  const full = answered * MAX_OPTION_AXIS;
  return {
    assert: clampAxis((assertSum / full) * 100),
    coop: clampAxis((coopSum / full) * 100),
    answered,
  };
}

/** TKI 平面定位：高/低阈值 60 / 40，其余情况归入务实折中派 */
export function styleForPoint(assert: number, coop: number): StyleId {
  const aHigh = assert >= AXIS_HIGH;
  const aLow = assert <= AXIS_LOW;
  const cHigh = coop >= AXIS_HIGH;
  const cLow = coop <= AXIS_LOW;
  if (aHigh && cHigh) return 'translator';
  if (aHigh && cLow) return 'straight';
  if (aLow && cHigh) return 'diplomat';
  if (aLow && cLow) return 'silencer';
  return 'compromiser';
}

export interface StyleResult {
  id: StyleId;
  /** 说明书型号，同时用作导出文件名 */
  model: string;
  /** 超大沟通人设称号 */
  title: string;
  en: string;
  /** 参考 TKI 原型名称 */
  tki: string;
  /** 平面位置描述 */
  plane: string;
  anchor: { assert: number; coop: number };
  /** 一句大实话 */
  truth: string;
  /** 跟我协作的 3 条使用守则 */
  rules: [string, string, string];
  /** 最容易踩的沟通暗礁 */
  reef: string;
}

export const RESULTS: StyleResult[] = [
  {
    id: 'straight',
    model: 'CM-13-01',
    title: '直球破局手',
    en: 'COMPETING',
    tki: 'TKI 竞争型',
    plane: '高立场 · 低协作',
    anchor: { assert: 100, coop: 0 },
    truth: '有话直说别绕弯，结论先甩桌上，情绪等会儿再聊。',
    rules: [
      '有事直说结论，别只发一句在吗',
      '反对请带方案，别只说我不同意',
      '别让我猜潜台词，我是真听不懂',
    ],
    reef: '直球很省时间，但记得给对方留个台阶，事会更顺。',
  },
  {
    id: 'translator',
    model: 'CM-13-02',
    title: '共赢翻译官',
    en: 'COLLABORATING',
    tki: 'TKI 协作型',
    plane: '高立场 · 高协作',
    anchor: { assert: 100, coop: 100 },
    truth: '既要事情办成，也要大家舒服，你是会议室的同声传译。',
    rules: [
      '有分歧请摆上桌，我陪你找双赢',
      '别让我替你做决定，把底线说清',
      '直接讲真实需求，我接得住',
    ],
    reef: '别把所有分歧都扛成自己的 KPI，有些会本来就不必开。',
  },
  {
    id: 'compromiser',
    model: 'CM-13-03',
    title: '务实折中派',
    en: 'COMPROMISING',
    tki: 'TKI 折中型',
    plane: '中等立场 · 中等协作',
    anchor: { assert: 50, coop: 50 },
    truth: '不求全赢，但求能推进，各退一步先把事情定下来。',
    rules: [
      '给我两个选项，别逼我当场站队',
      '先对齐截止时间，再谈理想方案',
      '别翻旧账，我们只聊下一步怎么走',
    ],
    reef: '退让能省时间，但踩到你的底线时，记得把话摆上桌。',
  },
  {
    id: 'diplomat',
    model: 'CM-13-04',
    title: '高情商润滑剂',
    en: 'ACCOMMODATING',
    tki: 'TKI 迁就型',
    plane: '低立场 · 高协作',
    anchor: { assert: 0, coop: 100 },
    truth: '宁愿自己多扛一点，也舍不得让场面冷下来。',
    rules: [
      '别让我猜你生没生气，直接告诉我',
      '请把要求说具体，我其实很好商量',
      '偶尔也问问我，真正想要的是什么',
    ],
    reef: '好说话不等于没意见，下次先说「我想想」，别总说都行。',
  },
  {
    id: 'silencer',
    model: 'CM-13-05',
    title: '冷静静音侠',
    en: 'AVOIDING',
    tki: 'TKI 回避型',
    plane: '低立场 · 低协作',
    anchor: { assert: 0, coop: 0 },
    truth: '心里早有主意，只是懒得在群里打字扯皮，先静音观察。',
    rules: [
      '急事请直接给截止时间，别连发十条',
      '先发文字说清重点，我会认真看完',
      '给我一点消化时间，别催我当场表态',
    ],
    reef: '沉默常被默认同意，重要的事至少回一句「晚点答复」。',
  },
];

export const STYLE_ORDER: StyleId[] = RESULTS.map((result) => result.id);

const RESULT_MAP: Record<StyleId, StyleResult> = Object.fromEntries(
  RESULTS.map((result) => [result.id, result]),
) as Record<StyleId, StyleResult>;

export function getStyleResult(id: StyleId): StyleResult {
  const result = RESULT_MAP[id];
  if (!result) throw new Error(`Unknown comm-style result: ${id}`);
  return result;
}

/** 从 URL 查询参数解析邀请人风格；非法值一律忽略 */
export function parseFromStyle(raw: string | null | undefined): StyleId | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase();
  return (STYLE_ORDER as string[]).includes(value) ? (value as StyleId) : null;
}

/** 拼接邀请链接，自动兼容 GitHub Pages 子路径（BASE_PATH=/office-lab） */
export function buildInviteUrl(origin: string, basePath: string, styleId: StyleId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const base = basePath.replace(/\/+$/, '');
  return `${cleanOrigin}${base}/comm-style/?from=${styleId}`;
}

/* ==========================================================================
   双人沟通合拍报告（纯前端）：15 组两两组合（含同型）
   ========================================================================== */

export type MatchLabel = '天生搭档' | '顺手好搭' | '需要翻译' | '互补拉扯';

export function matchLabelFor(score: number): MatchLabel {
  if (score >= 85) return '天生搭档';
  if (score >= 75) return '顺手好搭';
  if (score >= 65) return '需要翻译';
  return '互补拉扯';
}

export interface DuoMatchSeed {
  a: StyleId;
  b: StyleId;
  /** 合拍默契度 %（40–96） */
  score: number;
  /** 一句神评两人搭档画面 */
  comment: string;
  /** 1 条两人避坑默契提示 */
  tip: string;
}

export interface DuoMatch extends DuoMatchSeed {
  label: MatchLabel;
}

export const DUO_MATCHES: DuoMatchSeed[] = [
  {
    a: 'straight',
    b: 'straight',
    score: 84,
    comment: '双直球组合：三句话定完方案，会议时长直接砍半。',
    tip: '都少抢一句「你先听我说完」，配合能再顺一倍。',
  },
  {
    a: 'straight',
    b: 'translator',
    score: 90,
    comment: '直球配翻译：一个把话挑明，一个把话递软，效率拉满。',
    tip: '直球开口前先看翻译官一眼，翻译官别替他全圆回来。',
  },
  {
    a: 'straight',
    b: 'compromiser',
    score: 78,
    comment: '直球配折中：一个想痛快拍板，一个想找个平衡点。',
    tip: '先一起定好底线，再谈折中，能省一半来回拉扯。',
  },
  {
    a: 'straight',
    b: 'diplomat',
    score: 70,
    comment: '直球配润滑：一个踩油门，一个踩刹车，路倒没跑偏。',
    tip: '直球别把润滑剂的好说话当同意，多问一句真实想法。',
  },
  {
    a: 'straight',
    b: 'silencer',
    score: 52,
    comment: '直球配静音：一个追问到底，一个已读不回，容易急出火。',
    tip: '直球改用书面约时间，静音侠至少给个明确答复期限。',
  },
  {
    a: 'translator',
    b: 'translator',
    score: 88,
    comment: '双翻译官：火气还没升温，就被你俩翻译成共同方案。',
    tip: '记得留个人拍板，别把一致对齐成无限会议。',
  },
  {
    a: 'translator',
    b: 'compromiser',
    score: 86,
    comment: '翻译官配折中：一个找双赢，一个找台阶，分歧好落地。',
    tip: '别为了照顾所有人拖太久，给方案定个截止时间。',
  },
  {
    a: 'translator',
    b: 'diplomat',
    score: 84,
    comment: '翻译官配润滑：一个顾事，一个顾人，会议室最舒服的一对。',
    tip: '润滑剂别把委屈憋成内伤，翻译官多问一句你想要什么。',
  },
  {
    a: 'translator',
    b: 'silencer',
    score: 60,
    comment: '翻译官配静音：一个搭好舞台，一个在台下安静看戏。',
    tip: '先约好发言规则，给静音侠留个书面表达的入口。',
  },
  {
    a: 'compromiser',
    b: 'compromiser',
    score: 90,
    comment: '双折中派：各退一步的速度极快，方案落地像滑滑梯。',
    tip: '偶尔也要争一次最优解，别总是停在及格线上。',
  },
  {
    a: 'compromiser',
    b: 'diplomat',
    score: 82,
    comment: '折中派配润滑：一个退半步，一个退一步，气氛从不掉线。',
    tip: '都太好说话容易没人拍板，记得把决定写进群里。',
  },
  {
    a: 'compromiser',
    b: 'silencer',
    score: 64,
    comment: '折中派配静音侠：一个负责推进，一个负责安静旁观。',
    tip: '折中前先问静音侠的意见，别顺手替他一起折中。',
  },
  {
    a: 'diplomat',
    b: 'diplomat',
    score: 88,
    comment: '双润滑剂：气氛永远在线，谁都不好意思先提要求。',
    tip: '该开口时先开口，别让客气耽误了截止时间。',
  },
  {
    a: 'diplomat',
    b: 'silencer',
    score: 74,
    comment: '润滑剂配静音侠：一个端着热茶，一个缩在角落，互不打扰。',
    tip: '润滑剂别硬拉静音侠寒暄，静音侠收到消息回个表情。',
  },
  {
    a: 'silencer',
    b: 'silencer',
    score: 83,
    comment: '双静音侠：群里安静如鸡，心里戏已经演到第八集。',
    tip: '约好每件事都要有回音，哪怕只回一句「收到」。',
  },
];

function pairKey(x: StyleId, y: StyleId): string {
  const ix = STYLE_ORDER.indexOf(x);
  const iy = STYLE_ORDER.indexOf(y);
  return ix <= iy ? `${x}|${y}` : `${y}|${x}`;
}

const MATCH_MAP: Record<string, DuoMatchSeed> = Object.fromEntries(
  DUO_MATCHES.map((item) => {
    const ix = STYLE_ORDER.indexOf(item.a);
    const iy = STYLE_ORDER.indexOf(item.b);
    const canonical = ix <= iy ? item : { ...item, a: item.b, b: item.a };
    return [pairKey(item.a, item.b), canonical];
  }),
);

/** 查询两人（含同型）的合拍报告，顺序无关 */
export function getDuoMatch(x: StyleId, y: StyleId): DuoMatch {
  const seed = MATCH_MAP[pairKey(x, y)];
  if (!seed) throw new Error(`Unknown comm-style duo: ${x} × ${y}`);
  return { ...seed, label: matchLabelFor(seed.score) };
}

/* ==========================================================================
   流水号与总评分
   ========================================================================== */

/** 流水号：把 5 幕选择按 4 进制编码成 0001–1024，同一份答案永远同一份说明书 */
export function serialForChoices(choices: ArrayLike<number | null | undefined>): string {
  let code = 0;
  for (let i = 0; i < SCENES.length; i += 1) {
    code = code * OPTION_COUNT + sanitizePick(choices[i]);
  }
  return `CM13-${String(code + 1).padStart(4, '0')}`;
}

export interface CommStyleScore {
  picks: CommPicks;
  assert: number;
  coop: number;
  styleId: StyleId;
  style: StyleResult;
  serial: string;
}

export function scoreCommStyle(choices: ArrayLike<number | null | undefined>): CommStyleScore {
  const picks = SCENES.map((_, i) => sanitizePick(choices[i])) as CommPicks;
  const axis = axisForChoices(picks, SCENES.length);
  const styleId = styleForPoint(axis.assert, axis.coop);
  return {
    picks,
    assert: axis.assert,
    coop: axis.coop,
    styleId,
    style: getStyleResult(styleId),
    serial: serialForChoices(picks),
  };
}

export const COMM_PATH_TOTAL = 1024;

/** 4⁵ = 1024 条沟通沙盘路径穷举实测 */
export const COMM_RARITY_COUNTS: Record<StyleId, number> = {
  straight: 179,
  translator: 179,
  compromiser: 308,
  diplomat: 179,
  silencer: 179,
};

export function commRarityPercent(id: StyleId): number {
  return Math.round((COMM_RARITY_COUNTS[id] / COMM_PATH_TOTAL) * 1000) / 10;
}

export function commRarityText(id: StyleId): string {
  return `同类占比 ${commRarityPercent(id).toFixed(1)}% · 按 4⁵ = 1024 条分歧路径实测（非人群抽样）`;
}

export function commRarityNote(id: StyleId): string {
  return `同类占比 ${commRarityPercent(id).toFixed(1)}%`;
}

export const COMM_STYLE_SCIENCE_NOTE =
  '参考组织行为学经典的托马斯-基尔曼冲突处理模型（TKI：立场清晰度 × 协作配合度），将 5 种经典冲突沟通风格转化为 20+ 打工人秒懂的 5 种职场沟通人设。本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。';

export const COMM_STYLE_RESULT_SCIENCE =
  '依据：5 幕职场分歧 × 4 个选项 = 4⁵ 共 1024 条路径 · 5 种沟通人设全部可达且分布均衡 · 参考托马斯-基尔曼冲突处理模型（TKI：立场清晰度 × 协作配合度）· 仅供娱乐与自我觉察。';

export const COMM_STYLE_CAPTION_HASHTAGS = '#工位研究所 #职场沟通 #打工人日常 #职场测试 #沟通说明书';

export const COMM_STYLE_SHARE_URL = 'https://wanqing.wang/office-lab/comm-style/';
