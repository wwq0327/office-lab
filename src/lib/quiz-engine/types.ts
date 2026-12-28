import type { Category, EngineId, ResultCardStyle } from '../../data/catalog';

export interface QuizMeta {
  slug: string;
  title: string;
  hook: string;
  intro: string;
  category: Category;
  accent: string;
  accentInk: string;
  accentSoft: string;
  mechanicLabel: string;
  duration: string;
  cardStyle: ResultCardStyle;
  engine: EngineId;
  /** 封面上的三枚短说明 */
  howTo: string[];
  coverNote: string;
  /** 计分依据说明（行为科学参考，非专业心理测量） */
  scienceNote: string;
  /** 结果页标题与导出按钮文案 */
  resultHeading: string;
  saveLabel: string;
  /** 结果卡证书抬头 */
  certificateTitle: string;
  certificateEn: string;
  certificateOrg: string;
  certificateLead: string;
}

export interface ResultStat {
  label: string;
  value: string;
  note?: string;
}

export interface ResultProfile {
  id: string;
  code: string;
  /** 免疫等级，如 C 级 / SSS 级 */
  grade: string;
  title: string;
  subtitle: string;
  description: string;
  stats: ResultStat[];
  stamp: string;
  tipLabel: string;
  tipLines: string[];
  caption: string;
}

export interface ImMessage {
  from: 'boss' | 'system';
  text: string;
}

export interface ImChoice {
  text: string;
  reaction: string;
  /** 建设性自我倡导（把范围 / 时间 / 资源说清楚） */
  scores: { boundary: number; tact: number };
  /** 照单全收型回应，用于统计「接饼次数」 */
  passive?: boolean;
}

export interface ImScene {
  id: string;
  time: string;
  sender: string;
  senderMeta: string;
  avatar: string;
  kind: 'dm' | 'group';
  messages: ImMessage[];
  /** 听译机高亮的关键词 */
  highlight: string;
  /** 破译后的「人话翻译」 */
  subtext: string;
  /** 听译备注：解释这类话术的套路 */
  decodeNote: string;
  /** 画饼指数 0-100 */
  pieLevel: number;
  choices: ImChoice[];
}

export interface DuoReportView {
  score: number;
  label: string;
  headline: string;
  comment: string;
  tip: string;
  myTitle: string;
  myGrade: string;
  otherTitle: string;
  otherGrade: string;
}

/** 纯前端 ?from= 双人对比配置（可选，由具体测试注入） */
export interface DuoConfig {
  parseFrom(raw: string | null | undefined): string | null;
  buildInviteUrl(origin: string, basePath: string, resultId: string): string;
  getReport(myId: string, otherId: string): DuoReportView | null;
  getTitle(id: string): string;
  bannerText(otherTitle: string): string;
  inviteLabel: string;
  inviteDoneLabel: string;
  inviteSubLabel: string;
  quickInviteLabel: string;
  inviteToast: string;
  inviteFailToast: string;
  inviteNote: string;
  kicker: string;
  myRoleLabel: string;
  otherRoleLabel: string;
  scoreSuffix: string;
  tipLabel: string;
  privacyNote: string;
  captionPrefix: string;
}

/** 确定性路径稀有度展示信息 */
export interface RarityView {
  tier: string;
  route: string;
  percent: number;
  percentText: string;
  label: string;
  note: string;
  short: string;
  method: string;
  footerNote: string;
}

export interface ImQuiz {
  engine: 'im';
  meta: QuizMeta;
  results: ResultProfile[];
  scenes: ImScene[];
  resolve(answers: number[]): string;
  /** 用真实作答行为回填证书上的三项指标（边界 / 周旋 / 接饼次数） */
  decorate?(answers: number[], result: ResultProfile): ResultProfile;
  /** 双人反画饼默契对比（?from= 纯前端） */
  duo?: DuoConfig;
  /** 路径稀有度（按作答路径穷举口径） */
  rarity?: (resultId: string) => RarityView | null;
}

export type QuizDefinition = ImQuiz;

export interface ExportPayload {
  meta: QuizMeta;
  result: ResultProfile;
  date: string;
  rarity?: RarityView | null;
  /** 海报二维码携带的邀请结果 id（默认取 result.id） */
  from?: string | null;
}
