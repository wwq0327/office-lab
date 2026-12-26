import { renderBudgetPoster, type PosterPlatform, type PosterVariant } from './poster-export';
import { banweiRarityNote, type BanweiCode } from './banwei-duo';
import {
  CANVAS_SANS,
  CANVAS_SERIF,
  clampNumber,
  createCanvas,
  drawBarcode,
  fitFontSize,
  hashInt,
  round1,
  wrapLines,
} from './canvas-kit';
import { LEGAL_DISCLAIMER } from '../data/catalog';

export interface SliderQuestion {
  key: 'crash' | 'spike';
  label: string;
  title: string;
  hint: string;
  lowLabel: string;
  highLabel: string;
  defaultValue: number;
}

export interface MultiQuestion {
  key: 'symptoms' | 'coping';
  label: string;
  title: string;
  hint: string;
  options: string[];
}

export interface ReactionOption {
  id: number;
  text: string;
  score: number;
}

export const SLIDER_QUESTIONS: Record<'crash' | 'spike', SliderQuestion> = {
  crash: {
    key: 'crash',
    label: '检测项一 · 晨间应激',
    title: '周一早 7:30，闹钟响到第三遍。崩溃值多少？',
    hint: '拖一下，凭第一感觉停。',
    lowLabel: '毫无波澜',
    highLabel: '当场裂开',
    defaultValue: 52,
  },
  spike: {
    key: 'spike',
    label: '检测项三 · 下班前应激',
    title: '周五 17:58，老板发来「在吗」。心率飙到多少？',
    hint: '别想，手比脑子先给出数。',
    lowLabel: '稳如老狗',
    highLabel: '原地升天',
    defaultValue: 56,
  },
};

export const SYMPTOMS_QUESTION: MultiQuestion = {
  key: 'symptoms',
  label: '检测项二 · 班味症状',
  title: '最近一周，这些「班味症状」你中了几条？',
  hint: '可多选，中一条就勾。',
  options: [
    '张口就是「好的收到」，周末也改不掉',
    '微信一响，肩颈先绷紧',
    '看到「在吗」，心跳自动加速',
    '聊天总蹦出「对齐、抓手、闭环」',
    '周日晚上就开始为周一犯困',
    '下班路上还在复盘哪句没回好',
  ],
};

export const COPING_QUESTION: MultiQuestion = {
  key: 'coping',
  label: '检测项四 · 带薪回血',
  title: '在工位上，你偷偷用过哪些回血招？',
  hint: '可多选，做过就算。',
  options: [
    '带薪接水，顺便刷完半篇帖子',
    '耳机一戴，假装在听播客',
    '表格永远开在屏幕左下角护身',
    '下午三点准时发起奶茶拼单',
    '和搭子隔空互发表情包吐槽',
    '午休绕楼走十分钟放个风',
  ],
};

export const REACTION_QUESTION = {
  label: '检测项五 · 快问快答',
  title: '茶水间有人说「组织可能要调整」，你先？',
  hint: '点一下，立刻出化验单。',
  options: [
    { id: 0, text: '装没事，回工位默默更新简历', score: 26 },
    { id: 1, text: '拉搭子盘三条线索和部门预算', score: 66 },
    { id: 2, text: '关我啥事，先想中午吃啥', score: 8 },
    { id: 3, text: '失眠一整晚，连刷四篇行业分析', score: 90 },
  ] as ReactionOption[],
};

export const STEP_COUNT = 5;
const STEP_KINDS = ['crash', 'symptoms', 'spike', 'coping', 'reaction'] as const;
export type StepKind = (typeof STEP_KINDS)[number];
export const STEP_KINDS_LIST = STEP_KINDS;

export interface BanweiAnswers {
  crash: number;
  spike: number;
  symptoms: number[];
  coping: number[];
  reaction: number;
}

export function describeCrash(value: number): string {
  if (value <= 24) return '甚至有点期待上班';
  if (value <= 49) return '只是不想起床';
  if (value <= 74) return '灵魂还在被窝';
  return '闹钟一响，人先碎了';
}

export function describeSpike(value: number): string {
  if (value <= 24) return '稳如老狗，毫无波澜';
  if (value <= 49) return '只是挑了挑眉';
  if (value <= 74) return '心跳漏了一拍';
  return '血压心率一起上天';
}

export interface BanweiDiagnosis {
  code: string;
  name: string;
  grade: string;
  stamp: string;
  summary: string;
  advice: string;
  caption: string;
}

const DIAGNOSES: BanweiDiagnosis[] = [
  {
    code: 'BW-01',
    name: '班味过敏星人',
    grade: '轻微 · 易感',
    stamp: '班味易感',
    summary: '一闻到办公室空气就想跑。好消息：还没被腌入味。',
    advice:
      '嗅觉还很灵，这是天赋。Dr. 下班处方：继续保持下班就摘工牌，少替别人的情绪加班，一旦脱口而出「我们对齐一下」，立刻下楼晒十分钟太阳。',
    caption: '对班味过敏是天赋，请保持下班失联。',
  },
  {
    code: 'BW-02',
    name: '班味轻度携带者',
    grade: '轻度',
    stamp: '轻度班味',
    summary: '只有周一早和周五晚冒点味，睡两觉就散了。',
    advice:
      '目前可逆，周末睡饱基本能缓过来。Dr. 下班处方：工作提醒调静音，吃饭把手机反扣，每周认真做一件和 KPI 完全无关的事。',
    caption: '周末睡饱两觉，班味基本能缓过来。',
  },
  {
    code: 'BW-03',
    name: '班味中度上头',
    grade: '中度',
    stamp: '中度上头',
    summary: '班味钻进了口头禅，还好下班后你认得自己。',
    advice:
      '班味开始入侵语言系统，但还没占领生活。Dr. 下班处方：每天留一段「已读不回」的合法时间，午休离开工位走两步。你的价值，不等于响应速度。',
    caption: '每天留点已读不回的时间，午休去走两步。',
  },
  {
    code: 'BW-04',
    name: '班味深度入味',
    grade: '偏重',
    stamp: '深度入味',
    summary: '张口对齐、闭口闭环，周末回消息比上班还快。',
    advice:
      '班味已经在工位常驻，但还没搬进你的生活。Dr. 下班处方：今晚起下班群设免打扰，周末至少半天不碰红点；咖啡减半，睡眠加满，班味才肯退潮。',
    caption: '今晚就设免打扰，周末半天不看红点。',
  },
  {
    code: 'BW-05',
    name: '班味焊在工位',
    grade: '重度',
    stamp: '焊在工位',
    summary: '工牌像长在脖子上，连说梦话都在同步进度。',
    advice:
      '肩颈发紧、周日犯愁、看到红点就心跳加速，都在提醒你该歇口气了。Dr. 下班处方：本周留一天不碰电脑。工作永远做得完，人只有一个，先把自己放回第一位。',
    caption: '本周留一天不碰电脑，先把自己放回第一位。',
  },
  {
    code: 'BW-06',
    name: '行走的工牌 · 班味满格',
    grade: '满格',
    stamp: '班味满格',
    summary: '班味腌进骨子里，工牌快和你完成光合作用了。',
    advice:
      '满格了，但能测出来说明你还没被完全同化。Dr. 下班处方：今晚准点关机，吃热饭洗热水澡，工牌锁进抽屉最深处。明天太阳照常升起，你不用再做全公司最懂事的人。',
    caption: '今晚准点关机，别再做全公司最懂事的人。',
  },
];

export interface BanweiIndicator {
  key: string;
  name: string;
  unit: string;
  value: string;
  ref: string;
  arrow: '↑' | '↓';
  tone: 'high' | 'low';
}

export interface BanweiResult {
  concentration: number;
  diagnosis: BanweiDiagnosis;
  summary: string;
  indicators: BanweiIndicator[];
  date: string;
  reportNo: string;
}

export function pickDiagnosis(concentration: number): BanweiDiagnosis {
  if (concentration < 30) return DIAGNOSES[0];
  if (concentration < 48) return DIAGNOSES[1];
  if (concentration < 64) return DIAGNOSES[2];
  if (concentration < 78) return DIAGNOSES[3];
  if (concentration < 89) return DIAGNOSES[4];
  return DIAGNOSES[5];
}

function fraction(seed: number, salt: string): number {
  return (hashInt(`${seed}:${salt}`) % 1000) / 1000;
}

export function buildBanweiResult(answers: BanweiAnswers, date: string): BanweiResult {
  const sCount = answers.symptoms.length;
  const kCount = answers.coping.length;
  const reaction = REACTION_QUESTION.options[answers.reaction] ?? REACTION_QUESTION.options[0];

  const seed = hashInt(
    JSON.stringify({
      crash: answers.crash,
      spike: answers.spike,
      symptoms: [...answers.symptoms].sort((a, b) => a - b),
      coping: [...answers.coping].sort((a, b) => a - b),
      reaction: answers.reaction,
    }),
  );

  const raw =
    answers.crash * 0.22 +
    answers.spike * 0.24 +
    (sCount / 6) * 100 * 0.22 +
    reaction.score * 0.28 -
    (kCount / 6) * 100 * 0.04;
  const concentration = round1(clampNumber(raw + fraction(seed, 'j') * 0.8, 1, 98.9));
  const diagnosis = pickDiagnosis(concentration);

  const reflex = round1(26.5 + concentration * 0.42 + fraction(seed, 'a') * 2.2);
  const crashIdx = round1(40.8 + answers.crash * 0.3 + fraction(seed, 'b') * 1.2);
  const recover = round1(31.0 + answers.spike * 0.34 + fraction(seed, 'c') * 1.6);
  const guilt =
    kCount <= 3
      ? round1(16.4 + (3 - kCount) * 2.6 + fraction(seed, 'd') * 0.8)
      : round1(3.4 - (kCount - 4) * 0.55 + fraction(seed, 'd') * 0.3);
  const guiltHigh = kCount <= 3;

  const indicators: BanweiIndicator[] = [
    {
      key: 'reflex',
      name: '「收到」条件反射',
      unit: '次/日',
      value: reflex.toFixed(1),
      ref: '0-25',
      arrow: '↑',
      tone: 'high',
    },
    {
      key: 'crash',
      name: '周一晨间崩溃指数',
      unit: '分',
      value: crashIdx.toFixed(1),
      ref: '0-40',
      arrow: '↑',
      tone: 'high',
    },
    {
      key: 'recover',
      name: '下班回魂时长',
      unit: '分钟',
      value: recover.toFixed(1),
      ref: '0-30',
      arrow: '↑',
      tone: 'high',
    },
    {
      key: 'guilt',
      name: '摸鱼愧疚值',
      unit: 'μmol/L',
      value: guilt.toFixed(1),
      ref: '4.0-16.0',
      arrow: guiltHigh ? '↑' : '↓',
      tone: guiltHigh ? 'high' : 'low',
    },
  ];

  const reportNo = `BW-${date.replaceAll('-', '')}-${String((seed % 9000) + 1000)}`;
  return { concentration, diagnosis, summary: diagnosis.summary, indicators, date, reportNo };
}

export function buildBanweiCaption(result: BanweiResult): string {
  const d = result.diagnosis;
  return [
    `🩺 班味浓度：${result.concentration.toFixed(1)}%（${d.name}）`,
    `📋 指标：${result.indicators.map((item) => `${item.name} ${item.value} ${item.arrow}`).join('｜')}`,
    `💊 医嘱：${d.caption}`,
    `来测测你的班味浓度 👉 https://wanqing.wang/office-lab/banwei-lab/`,
  ].join('\n');
}

/* ==========================================================================
   Lab report PNG renderer: 900 x 1240 logical pixels (2x-3x export)
   ========================================================================== */
const W = 900;
const H = 1250;
const TEAL = '#0F8B7D';
const TEAL_INK = '#0B7569';
const INK = '#0E2320';
const MUTED = '#4F6A65';
const ALERT = '#B93A27';
const LINE = '#BFDAD4';

function drawPoster(ctx: CanvasRenderingContext2D, result: BanweiResult): void {
  // Bench background
  ctx.fillStyle = '#E6F0EE';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(15, 139, 125, 0.16)';
  for (let y = 18; y < H; y += 26) {
    for (let x = 18; x < W; x += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Paper sheet with soft shadow
  ctx.save();
  ctx.shadowColor = 'rgba(10, 50, 46, 0.18)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FCFEFD';
  ctx.beginPath();
  ctx.roundRect(48, 40, 804, 1170, 18);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(48, 40, 804, 1170, 18);
  ctx.clip();
  ctx.fillStyle = TEAL;
  ctx.fillRect(48, 40, 804, 12);
  ctx.restore();

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(48, 40, 804, 1170, 18);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Header
  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 15px ${CANVAS_SANS}`;
  ctx.fillText('职场卫生检验科 · 工位研究所', 88, 100);

  ctx.fillStyle = INK;
  ctx.font = `700 40px ${CANVAS_SERIF}`;
  ctx.fillText('班味浓度检验报告单', 88, 152);

  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.fillText('检验编号', 812, 92);
  ctx.fillStyle = INK;
  ctx.font = `700 18px ${CANVAS_SANS}`;
  ctx.fillText(result.reportNo, 812, 118);
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${CANVAS_SANS}`;
  ctx.fillText(`报告日期  ${result.date.replaceAll('-', '.')}`, 812, 144);

  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, 176);
  ctx.lineTo(812, 176);
  ctx.stroke();
  ctx.restore();

  // Patient row
  const cols: Array<[number, string, string]> = [
    [88, '受检人', '打工人样本'],
    [332, '样本类型', '即时对话样本'],
    [568, '检验项目', '班味浓度定量测定'],
  ];
  for (const [x, label, value] of cols) {
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.font = `600 13px ${CANVAS_SANS}`;
    ctx.fillText(label, x, 206);
    ctx.fillStyle = INK;
    ctx.font = `700 17px ${CANVAS_SANS}`;
    ctx.fillText(value, x, 230);
  }

  // Main concentration panel
  ctx.fillStyle = '#E8F5F2';
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(88, 254, 724, 172, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.roundRect(88, 254, 8, 172, [12, 0, 0, 12]);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 15px ${CANVAS_SANS}`;
  ctx.fillText('班味浓度', 116, 292);
  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 90px ${CANVAS_SANS}`;
  ctx.fillText(`${result.concentration.toFixed(1)}%`, 116, 378);
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${CANVAS_SANS}`;
  ctx.fillText('参考区间 0.0% - 30.0%', 116, 406);

  ctx.fillStyle = MUTED;
  ctx.font = `700 13px ${CANVAS_SANS}`;
  ctx.fillText('检验结论', 512, 292);

  const nameSize = fitFontSize(
    ctx,
    result.diagnosis.name,
    296,
    34,
    22,
    (size) => `700 ${size}px ${CANVAS_SERIF}`,
  );
  ctx.fillStyle = INK;
  ctx.font = `700 ${nameSize}px ${CANVAS_SERIF}`;
  ctx.fillText(result.diagnosis.name, 512, 338);

  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 16px ${CANVAS_SANS}`;
  ctx.fillText(`班味程度：${result.diagnosis.grade}`, 512, 368);
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${CANVAS_SANS}`;
  ctx.fillText(`检验编码  ${result.diagnosis.code}`, 512, 394);

  // Summary line
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${CANVAS_SANS}`;
  const summaryLines = wrapLines(ctx, result.summary, 724, 1);
  ctx.fillText(summaryLines[0] ?? result.summary, 88, 460);

  // Indicators table
  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 14px ${CANVAS_SANS}`;
  ctx.fillText('检验指标 · LAB INDICATORS', 88, 496);

  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('指标名称', 100, 518);
  ctx.textAlign = 'right';
  ctx.fillText('测定值', 592, 518);
  ctx.textAlign = 'left';
  ctx.fillText('提示', 606, 518);
  ctx.textAlign = 'right';
  ctx.fillText('参考范围', 800, 518);

  result.indicators.forEach((item, index) => {
    const top = 526 + index * 52;
    if (index % 2 === 0) {
      ctx.fillStyle = '#F1F9F7';
      ctx.beginPath();
      ctx.roundRect(88, top, 724, 46, 9);
      ctx.fill();
    }
    const baseline = top + 30;
    const flagColor = item.tone === 'high' ? ALERT : TEAL_INK;

    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = `700 16.5px ${CANVAS_SANS}`;
    ctx.fillText(`${item.name}（${item.unit}）`, 100, baseline, 440);

    ctx.textAlign = 'right';
    ctx.fillStyle = flagColor;
    ctx.font = `700 19px ${CANVAS_SANS}`;
    ctx.fillText(item.value, 592, baseline);

    ctx.textAlign = 'left';
    ctx.font = `700 19px ${CANVAS_SANS}`;
    ctx.fillText(item.arrow, 606, baseline);

    ctx.textAlign = 'right';
    ctx.fillStyle = MUTED;
    ctx.font = `600 14px ${CANVAS_SANS}`;
    ctx.fillText(item.ref, 800, baseline);
  });

  // Doctor's orders
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 14px ${CANVAS_SANS}`;
  ctx.fillText('Dr. 下班保命医嘱', 88, 766);

  ctx.fillStyle = '#F6FBFA';
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(88, 780, 724, 138, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.roundRect(88, 780, 5, 138, [12, 0, 0, 12]);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.font = `500 17.5px ${CANVAS_SANS}`;
  const adviceLines = wrapLines(ctx, result.diagnosis.advice, 668, 4);
  adviceLines.forEach((line, index) => {
    ctx.fillText(line, 114, 820 + index * 31);
  });

  ctx.fillStyle = TEAL_INK;
  ctx.font = `700 14px ${CANVAS_SANS}`;
  ctx.fillText('主检医师：Dr. 下班（工位研究所检验科）', 114, 898);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.fillText(`签发日期  ${result.date.replaceAll('-', '.')}`, 788, 898);

  // Footer
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, 944);
  ctx.lineTo(812, 944);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.fillText('本报告仅供打工人自嘲娱乐，不作为请假、离职或工伤认定依据。', 88, 972);
  ctx.fillText('工位研究所 · 班味浓度化验单 · wanqing.wang/office-lab/banwei-lab', 88, 994);

  drawBarcode(ctx, 88, 1018, 230, 46, result.reportNo, INK);
  ctx.fillStyle = MUTED;
  ctx.font = `700 14px ${CANVAS_SANS}`;
  ctx.fillText(`样本编号  ${result.reportNo}`, 88, 1090);

  // Round lab stamp
  ctx.save();
  ctx.translate(716, 1064);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(252, 254, 253, 0.82)';
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = TEAL_INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 21px ${CANVAS_SERIF}`;
  ctx.fillText(result.diagnosis.stamp, 0, -14, 96);
  ctx.font = `700 13px ${CANVAS_SANS}`;
  ctx.fillText('建议复检', 0, 10);
  ctx.font = `600 11px ${CANVAS_SANS}`;
  ctx.fillText('职场卫生检验科', 0, 32);
  ctx.restore();

  // Legal disclaimer (mandatory on every exported poster)
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${CANVAS_SANS}`;
  ctx.fillText(LEGAL_DISCLAIMER, 88, 1172);
}

export function renderBanweiCanvas(result: BanweiResult): HTMLCanvasElement {
  return createCanvas(W, H, (ctx) => drawPoster(ctx, result));
}

export async function createBanweiExport(
  result: BanweiResult,
  platform: PosterPlatform = 'moments',
): Promise<PosterVariant> {
  return renderBudgetPoster({
    slug: 'banwei-lab',
    title: '班味浓度化验单',
    platform,
    from: result.diagnosis.code,
    footerNote: banweiRarityNote(result.diagnosis.code as BanweiCode),
    filenameBase: `班味浓度化验单-${result.concentration.toFixed(1)}%-${result.diagnosis.code}`,
    logicalWidth: W,
    logicalHeight: H,
    bg: '#F5FAF8',
    marginBg: '#F5FAF8',
    paint: (ctx) => drawPoster(ctx, result),
    footer: {
      bg: '#F3F8F6',
      ink: '#0B2B28',
      muted: '#4F6B67',
      accent: '#0F8B7D',
      border: '#CFE3DF',
    },
  });
}
