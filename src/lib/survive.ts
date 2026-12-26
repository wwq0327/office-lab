import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import {
  CANVAS_SANS,
  CANVAS_SERIF,
  createCanvas,
  fitFontSize,
  wrapLines,
} from './canvas-kit';
import { LEGAL_DISCLAIMER } from '../data/catalog';

export const STAT_KEYS = ['kpi', 'spirit', 'rel'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

export const STAT_META: Array<{ key: StatKey; label: string }> = [
  { key: 'kpi', label: 'KPI' },
  { key: 'spirit', label: '精神值' },
  { key: 'rel', label: '人缘' },
];

export const INITIAL_STATS: Stats = { kpi: 58, spirit: 64, rel: 50 };
export const TOTAL_ROUNDS = 5;

export interface Choice {
  id: string;
  text: string;
  deltas: Partial<Stats>;
  result: string;
  kill?: boolean;
}

export interface Round {
  episode: number;
  slug: string;
  title: string;
  narrative: string;
  choices: Choice[];
}

export const KILL_COPY = {
  kicker: '片场紧急通知 · WRAP',
  title: '第 2 集 · 提前杀青',
  body: '你在 200 人大群回了句「那我先下班了」，还附上关机照。群里静了三秒，HR 私聊比外卖还快：「宝，方便聊聊吗？」',
  sub: '全剧终？不一定。导演说这条可以重来。',
};

export const ROUNDS: Round[] = [
  {
    episode: 1,
    slug: '周一 09:05 · 工位：打印机旁',
    title: '入职第一天，座位在打印机旁',
    narrative:
      'HR 领你到打印机旁：「风水好，离领导近。」打印机正卡纸，隔壁组为报价单吵翻天，你电脑还没联网。',
    choices: [
      {
        id: 'r1a',
        text: '戴降噪耳机，先把打印机摸熟',
        deltas: { kpi: 10, spirit: 4 },
        result: '三分钟修好卡纸，全楼都知道这坐了个能人。只是工位再没安静过。',
      },
      {
        id: 'r1b',
        text: '主动换打印纸，顺便记全组名字',
        deltas: { kpi: 2, spirit: -4, rel: 12 },
        result: '半天记住 23 个名字，也顺手接下 23 份小忙。全组都夸你人不错。',
      },
      {
        id: 'r1c',
        text: '举手问 HR：能换老板门口吗？',
        deltas: { kpi: -4, spirit: 6, rel: 4 },
        result: 'HR 愣了两秒，夸你有想法。三分钟后全组都记住了你的胆量。',
      },
    ],
  },
  {
    episode: 2,
    slug: '周五 17:59 · 200 人大群 · 距下班 60 秒',
    title: '下班前 60 秒，群里说「周末辛苦下」',
    narrative:
      '电脑刚息屏，大群弹出 @所有人：「周末辛苦大家一下，周一要用。」200 人瞬间集体离线。',
    choices: [
      {
        id: 'r2a',
        text: '先问清多小，再定周末怎么过',
        deltas: { kpi: 8, spirit: -4, rel: 2 },
        result: '就改三个字。五分钟搞定，周末和靠谱人设都保住了。',
      },
      {
        id: 'r2b',
        text: '装没看见，周一早上再回',
        deltas: { kpi: -6, spirit: 10, rel: -2 },
        result: '周末完整归你。周一回句「刚看到」，对方也只说「好的」，天没塌。',
      },
      {
        id: 'r2c',
        text: '合上电脑：「那我先下班了」',
        deltas: {},
        result: '',
        kill: true,
      },
      {
        id: 'r2d',
        text: '主动接活，顺手把框架搭好',
        deltas: { kpi: 14, spirit: -10, rel: 6 },
        result: '老板连发三个大拇指，你默默退掉了今晚的电影票。',
      },
    ],
  },
  {
    episode: 3,
    slug: '周三 10:20 · 3 号会议室 · 白板写着「对齐」',
    title: '周会甩锅，锅沿朝你滑过来了',
    narrative:
      '隔壁组长推推眼镜：「这块一直你们在跟哈，我们只是配合。」老板转头看你，空调滴水声格外清楚。',
    choices: [
      {
        id: 'r3a',
        text: '开共享文档，投出时间线和记录',
        deltas: { kpi: 10, spirit: 2, rel: -4 },
        result: '时间线清清楚楚，锅原路滑回。隔壁组长笑容僵了半秒，从此客气三分。',
      },
      {
        id: 'r3b',
        text: '先认下梳理，散会拉群写清边界',
        deltas: { kpi: 6, spirit: -6, rel: 8 },
        result: '场面接住了，规矩也立好了。累是真累，稳也是真稳。',
      },
      {
        id: 'r3c',
        text: '顺着认：「都是我们对齐不够」',
        deltas: { kpi: -2, spirit: -8, rel: 2 },
        result: '会顺利散了。回工位越想越气，键盘敲出加特林气势。',
      },
      {
        id: 'r3d',
        text: '反问：「季度奖金也归我们拿？」',
        deltas: { kpi: 2, spirit: 8, rel: -10 },
        result: '全场静了一拍，老板干咳两声宣布散会。你爽了，也进了记仇小本本。',
      },
    ],
  },
  {
    episode: 4,
    slug: '周四 15:15 · 茶水间 · 咖啡机发出哀鸣',
    title: '大瓜：公司下月搬去 30 公里外',
    narrative:
      '搭子把你拽到饮水机旁：「听说下月搬去 30 公里外的新园区，通勤单程一个半小时。」杯子停在半空。',
    choices: [
      {
        id: 'r4a',
        text: '查地图算通勤，顺手刷两页招聘',
        deltas: { spirit: 4, rel: -2 },
        result: '时间账算清了，行情也看清了。班照上，但心里不慌了。',
      },
      {
        id: 'r4b',
        text: '拉拼车群，顺便找 HR 问班车',
        deltas: { kpi: 4, spirit: 2, rel: 10 },
        result: '你成了新园区拼车群群主。还没搬，已经有人喊你「车长」。',
      },
      {
        id: 'r4c',
        text: '转给全组，提醒大家更新简历',
        deltas: { kpi: -6, spirit: 6, rel: 4 },
        result: '全组聊了一下午搬家攻略，效率归零，感情升温。',
      },
      {
        id: 'r4d',
        text: '请缨规划工位，先把靠窗的留给自己',
        deltas: { kpi: 12, spirit: -4, rel: 6 },
        result: '你画了张神仙工位图：靠窗、安静、远离老板，当然包括你自己。',
      },
    ],
  },
  {
    episode: 5,
    slug: '周五 16:40 · 部门群 · 年会还有 14 天',
    title: '年会节目还空着，30 人集体装死',
    narrative:
      '行政连发三个问号：「咱部门出啥节目？下班前得报。」三十人的群，无一人抬头。',
    choices: [
      {
        id: 'r5a',
        text: '报名，把部门日常剪成脱口秀',
        deltas: { kpi: 8, spirit: 8, rel: 10 },
        result: '年会当晚段子逗翻老板，全组第一次觉得上班也没那么苦。',
      },
      {
        id: 'r5b',
        text: '张罗最简群舞，全员露个脸',
        deltas: { kpi: 4, spirit: -2, rel: 6 },
        result: '排练三次笑场三十次。节目不完美，关系莫名近了。',
      },
      {
        id: 'r5c',
        text: '填「无人报名」，然后准点下班',
        deltas: { kpi: -6, spirit: 8, rel: -4 },
        result: '周五晚上保住了。行政叹口气，把节目改成「自愿报名」。',
      },
      {
        id: 'r5d',
        text: '举手当总导演，节目筹备一把抓',
        deltas: { kpi: 14, spirit: -12, rel: 2 },
        result: '灯光、音乐、盒饭全找你。年会还没开，你先瘦了两斤。',
      },
    ],
  },
];

export function clampStat(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function applyDeltas(stats: Stats, deltas: Partial<Stats>): Stats {
  return {
    kpi: clampStat(stats.kpi + (deltas.kpi ?? 0)),
    spirit: clampStat(stats.spirit + (deltas.spirit ?? 0)),
    rel: clampStat(stats.rel + (deltas.rel ?? 0)),
  };
}

export function describeDeltas(deltas: Partial<Stats>): string[] {
  const items: string[] = [];
  for (const meta of STAT_META) {
    const delta = deltas[meta.key] ?? 0;
    if (delta === 0) continue;
    items.push(`${meta.label} ${delta > 0 ? '+' : ''}${delta}`);
  }
  return items;
}

export interface Ending {
  id: string;
  episode: number;
  headline: string;
  role: string;
  genre: string;
  quote: string;
  writerNote: string;
  caption: string;
}

export const ENDINGS: Record<string, Ending> = {
  payday42: {
    id: 'payday42',
    episode: 42,
    headline: '年终奖到账次日，丝滑离职',
    role: '清醒的长期主义主演',
    genre: '职场爽剧 · 清醒大女主 / 大男主',
    quote: '「不是不爱这份工作，是更爱准时到账的自由。」',
    writerNote:
      '演了 42 集，没被加戏、没被剪掉，还完整领走年终奖。知道何时拼、何时谢幕，下一季去演自己的人生。',
    caption: '活到第 42 集，年终奖到账次日丝滑离职。',
  },
  credit108: {
    id: 'credit108',
    episode: 108,
    headline: '从主角演成了片尾鸣谢',
    role: '全组最佳气氛与兜底担当',
    genre: '职场群像 · 温情长剧',
    quote: '「大家都记得我，却没人说得清我负责啥。」',
    writerNote:
      '你是杀青时全组排队拥抱的人，镜头里却只剩帮别人举灯的背影。善良要有片酬，下一季把台词拿回来。',
    caption: '活到第 108 集，从主角演成了片尾鸣谢。',
  },
  overtime3: {
    id: 'overtime3',
    episode: 3,
    headline: '太能干，被加戏加到下一季',
    role: '天选牛马 · 全组唯一靠谱',
    genre: '荒诞职场 · 无限流',
    quote: '「能者多劳，原来不是一句祝福。」',
    writerNote:
      '你只演 3 集就杀青，剧组连夜加了一整季你的戏。能力是底气不是卖身契，下一季先问片酬再接活。',
    caption: '活到第 3 集，因为太能干被加到下一季。',
  },
  relic999: {
    id: 'relic999',
    episode: 999,
    headline: '公司搬走了，你还在工位镇宅',
    role: '工位镇宅之宝 · 元老级常驻',
    genre: '魔幻现实 · 都市传说',
    quote: '「流水的高管，铁打的工位。」',
    writerNote:
      '你送走四任老板、见证三次搬迁，连打印机都认你当主人。稳定是天赋，但别让工位成为你唯一看世界的地方。',
    caption: '活到第 999 集，公司搬走了我还在工位镇宅。',
  },
  runaway12: {
    id: 'runaway12',
    episode: 12,
    headline: '带工牌去旅行，回来工位没了',
    role: '潇洒脱轨 · 即兴派主演',
    genre: '公路喜剧 · 职场逃亡',
    quote: '「只请了三天假，世界就重新洗牌了。」',
    writerNote:
      '把年假过成公路片很酷，回来才发现剧本翻篇：工位没了，群还在。真正的自由，是随时有底气说走就走。',
    caption: '活到第 12 集，带工牌去旅行，回来工位没了。',
  },
  boss7: {
    id: 'boss7',
    episode: 7,
    headline: '把老板熬走，坐进他办公室',
    role: '反客为主 · 新任大反派候选人',
    genre: '职场宫斗 · 逆袭爽剧',
    quote: '「当年他给我画的饼，现在我给他发。」',
    writerNote:
      '7 集走完别人七年的路，KPI、人心、心态一样没丢。记住：坐上那把椅子，别变成下一季里别人最想熬走的人。',
    caption: '活到第 7 集，把老板熬走，坐进了他的办公室。',
  },
};

export function resolveEnding(stats: Stats): Ending {
  const { kpi, spirit, rel } = stats;
  if (kpi >= 86 && rel >= 72 && spirit >= 64) return ENDINGS.boss7;
  if (kpi < 70 && spirit >= 68) return ENDINGS.runaway12;
  if (kpi < 70) return ENDINGS.relic999;
  if (kpi >= 82 && spirit >= 62 && rel >= 64) return ENDINGS.payday42;
  if (kpi - spirit >= 20 || spirit < 58) return ENDINGS.overtime3;
  if (rel >= 72) return ENDINGS.credit108;
  if (spirit >= kpi) return ENDINGS.runaway12;
  if (spirit >= 62 && rel >= 62) return ENDINGS.payday42;
  if (rel >= kpi) return ENDINGS.credit108;
  return ENDINGS.overtime3;
}

export function buildSurviveCaption(ending: Ending, stats: Stats): string {
  return [
    `🎬 《你在公司能活过第几集？》我活到第 ${ending.episode} 集！`,
    `📺 大结局：《${ending.headline}》`,
    `🎭 角色：${ending.role}`,
    `💬 ${ending.quote}`,
    `📊 KPI ${stats.kpi} · 精神值 ${stats.spirit} · 人缘 ${stats.rel}`,
    `来片场试试你能活到第几集 👉 https://wanqing.wang/office-lab/survive-ep/`,
  ].join('\n');
}

/* ==========================================================================
   Ending poster renderer: 900 x 1100 logical pixels (2x-3x export)
   ========================================================================== */
const W = 900;
const H = 920;
const FLARE = '#DF4F26';
const INK = '#17151A';
const CREAM = '#FAF3EC';
const PEACH = '#F6C3AE';

function drawStripeBand(
  ctx: CanvasRenderingContext2D,
  y: number,
  height: number,
  stripeWidth: number,
  slant: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, W, height);
  ctx.clip();
  let index = 0;
  for (let x = -stripeWidth * 2; x < W + stripeWidth * 2; x += stripeWidth) {
    ctx.fillStyle = index % 2 === 0 ? INK : CREAM;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + stripeWidth, y);
    ctx.lineTo(x + stripeWidth - slant, y + height);
    ctx.lineTo(x - slant, y + height);
    ctx.closePath();
    ctx.fill();
    index += 1;
  }
  ctx.restore();
}

function drawPoster(ctx: CanvasRenderingContext2D, ending: Ending, stats: Stats): void {
  // Ground
  ctx.fillStyle = FLARE;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(23, 21, 26, 0.085)';
  for (let y = 20; y < H; y += 22) {
    for (let x = 20; x < W; x += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStripeBand(ctx, 0, 52, 74, 32);
  drawStripeBand(ctx, H - 26, 26, 38, 16);

  // Meta masthead
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = `700 18px ${CANVAS_SANS}`;
  ctx.fillText('工位研究所 出品 · 职场荒诞系列剧', 64, 102);
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${CANVAS_SANS}`;
  ctx.fillText(`SURVIVED ${ending.episode} EPISODES`, 836, 102);

  // Episode number lockup
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `700 32px ${CANVAS_SERIF}`;
  ctx.fillText('第', 64, 226);
  ctx.fillStyle = CREAM;
  const numSize = fitFontSize(ctx, String(ending.episode), 360, 126, 72, (size) => `700 ${size}px ${CANVAS_SERIF}`);
  ctx.font = `700 ${numSize}px ${CANVAS_SERIF}`;
  ctx.fillText(String(ending.episode), 112, 238);
  const numWidth = ctx.measureText(String(ending.episode)).width;
  ctx.fillStyle = INK;
  ctx.font = `700 32px ${CANVAS_SERIF}`;
  ctx.fillText('集', 112 + numWidth + 14, 226);

  // Survival stamp
  ctx.save();
  ctx.translate(716, 182);
  ctx.rotate((7 * Math.PI) / 180);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-106, -42, 212, 84, 10);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-98, -34, 196, 68, 7);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `700 28px ${CANVAS_SERIF}`;
  ctx.fillText('存活确认', 0, -3);
  ctx.font = `700 13px ${CANVAS_SANS}`;
  ctx.fillText(`OFFICIALLY SURVIVED · EP.${ending.episode}`, 0, 22);
  ctx.restore();

  // Headline — shrink to keep a single bold line when possible
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  const headlineSize = fitFontSize(
    ctx,
    ending.headline,
    772,
    68,
    46,
    (size) => `700 ${size}px ${CANVAS_SERIF}`,
  );
  ctx.font = `700 ${headlineSize}px ${CANVAS_SERIF}`;
  const headlineLines = wrapLines(ctx, ending.headline, 772, 2);
  const headlineTop = 344;
  headlineLines.forEach((line, index) => {
    ctx.fillText(line, 64, headlineTop + index * 80);
  });
  const headlineEnd = headlineTop + (headlineLines.length - 1) * 80;

  // Genre
  ctx.fillStyle = INK;
  ctx.font = `700 20px ${CANVAS_SANS}`;
  ctx.fillText(`类型：${ending.genre}`, 64, headlineEnd + 46);

  // Role band
  const roleY = headlineEnd + 74;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(64, roleY, 772, 78, 8);
  ctx.fill();
  ctx.fillStyle = PEACH;
  ctx.font = `700 15px ${CANVAS_SANS}`;
  ctx.fillText('角色定位', 90, roleY + 47);
  ctx.fillStyle = CREAM;
  const roleSize = fitFontSize(ctx, ending.role, 628, 26, 18, (size) => `700 ${size}px ${CANVAS_SERIF}`);
  ctx.font = `700 ${roleSize}px ${CANVAS_SERIF}`;
  ctx.fillText(ending.role, 196, roleY + 49);

  // Quote paper block
  const quoteY = roleY + 78 + 22;
  ctx.font = `700 26px ${CANVAS_SERIF}`;
  const quoteLines = wrapLines(ctx, ending.quote, 712, 2);
  const quoteH = 30 + quoteLines.length * 38 + 16;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.roundRect(64, quoteY, 772, quoteH, 10);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(64, quoteY, 7, quoteH, [10, 0, 0, 10]);
  ctx.fill();
  ctx.font = `700 26px ${CANVAS_SERIF}`;
  quoteLines.forEach((line, index) => {
    ctx.fillText(line, 94, quoteY + 46 + index * 38);
  });

  // Writer's note
  const labelY = quoteY + quoteH + 44;
  ctx.fillStyle = INK;
  ctx.font = `700 18px ${CANVAS_SANS}`;
  ctx.fillText('编剧寄语', 64, labelY);
  ctx.fillRect(64, labelY + 12, 76, 3);

  ctx.font = `500 20px ${CANVAS_SANS}`;
  const noteLines = wrapLines(ctx, ending.writerNote, 772, 3);
  noteLines.forEach((line, index) => {
    ctx.fillText(line, 64, labelY + 46 + index * 32);
  });

  // Footer anchored to the bottom
  const dividerY = H - 128;
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = 'rgba(23, 21, 26, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, dividerY);
  ctx.lineTo(836, dividerY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.font = `700 17px ${CANVAS_SANS}`;
  ctx.fillText('领衔主演：每一位还没递辞呈的打工人', 64, H - 92);
  ctx.font = `600 15px ${CANVAS_SANS}`;
  ctx.fillText(`终局数据：KPI ${stats.kpi} · 精神值 ${stats.spirit} · 人缘 ${stats.rel}`, 64, H - 62);
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${CANVAS_SANS}`;
  ctx.fillText(`工位研究所 · 第 ${ending.episode} 集`, 836, H - 92);
  ctx.font = `600 15px ${CANVAS_SANS}`;
  ctx.fillText('wanqing.wang/office-lab/survive-ep', 836, H - 62);

  // Legal disclaimer (mandatory on every exported poster)
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.fillText(LEGAL_DISCLAIMER, W / 2, H - 18);
}

export function renderSurviveCanvas(ending: Ending, stats: Stats): HTMLCanvasElement {
  return createCanvas(W, H, (ctx) => drawPoster(ctx, ending, stats));
}

export async function createSurviveExport(
  ending: Ending,
  stats: Stats,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'survive-ep',
    title: '你在公司能活过第几集？',
    platform,
    filenameBase: `你能活到第几集-第${ending.episode}集-${ending.id}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#DF4F26',
    marginBg: '#DF4F26',
    paint: (ctx) => drawPoster(ctx, ending, stats),
    footer: {
      bg: '#FBF3EA',
      ink: '#17151A',
      muted: '#5A4B4B',
      accent: '#DF4F26',
      border: '#E4C9B8',
    },
  });
}
