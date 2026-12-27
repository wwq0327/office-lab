export type Category = '职场生存' | '情绪续航' | '天赋搞钱' | '社交搭子';

export type Tier = 'S' | 'A' | 'B';

export type EngineId = 'im';

export type ResultCardStyle = 'editorial';

export type SpecimenKind =
  | 'badge'
  | 'lab'
  | 'clap'
  | 'chat'
  | 'pass'
  | 'guide'
  | 'ct'
  | 'talent'
  | 'flyer'
  | 'shield'
  | 'receipt'
  | 'battery'
  | 'manual'
  | 'exitpass'
  | 'permit'
  | 'chillpass'
  | 'battlecard'
  | 'bios'
  | 'quote'
  | 'lens'
  | 'seat';

export interface SiteEntry {
  slug: string;
  title: string;
  /** ≤ 14 字轻松短句，首页卡片与跨测导流共用 */
  hook: string;
  category: Category;
  accent: string;
  accentInk: string;
  accentSoft: string;
  mechanicLabel: string;
  duration: string;
  specimen: SpecimenKind;
  tier: Tier;
  /** 初始热度基数（全站初始「XX 人测过」= basePlays + 本机真实计数 / 远端汇总） */
  basePlays: number;
  /** 上线顺序（1 = 最早上线；越大越新，用于「最新上线」排序） */
  order: number;
  featured: boolean;
  cta: string;
  zoneLabel: string;
  /** 旧站（/work-badge/、/banwei-lab/、/survive-ep/）没有新引擎字段 */
  engine?: EngineId;
  cardStyle?: ResultCardStyle;
  /** 新上线测试，跨测导流优先展示 */
  isNew?: boolean;
}

export const CATEGORIES: Category[] = ['职场生存', '情绪续航', '天赋搞钱', '社交搭子'];

export const SITE_CATALOG: SiteEntry[] = [
  {
    slug: 'boss-decoder',
    title: '老板话术听译器',
    hook: '老板每句话，都带潜台词',
    category: '职场生存',
    accent: '#2352FF',
    accentInk: '#1B3FCB',
    accentSoft: '#E8EDFF',
    mechanicLabel: '消息听译',
    duration: '约 45 秒',
    specimen: 'chat',
    tier: 'B',
    basePlays: 574,
    order: 1,
    featured: false,
    cta: '立即听译',
    zoneLabel: '隔壁 · 听译室',
    engine: 'im',
    cardStyle: 'editorial',
  },
  {
    slug: 'work-badge',
    title: '打工人出厂设置',
    hook: '10 条消息，测出厂人格',
    category: '职场生存',
    accent: '#2352FF',
    accentInk: '#1B3FCB',
    accentSoft: '#E8EDFF',
    mechanicLabel: '消息弹窗',
    duration: '约 60 秒',
    specimen: 'badge',
    tier: 'S',
    basePlays: 1846,
    order: 2,
    featured: true,
    cta: '去领工牌',
    zoneLabel: '隔壁 · 工牌科',
  },
  {
    slug: 'banwei-lab',
    title: '班味浓度化验单',
    hook: '拉两下滑块，测班味几级',
    category: '情绪续航',
    accent: '#0F8B7D',
    accentInk: '#0B6F64',
    accentSoft: '#E2F3F0',
    mechanicLabel: '滑块化验',
    duration: '约 45 秒',
    specimen: 'lab',
    tier: 'S',
    basePlays: 1527,
    order: 3,
    featured: false,
    cta: '去验班味',
    zoneLabel: '隔壁 · 化验室',
  },
  {
    slug: 'survive-ep',
    title: '你在公司能活过第几集？',
    hook: '5 回合荒诞冒险，看你撑几集',
    category: '职场生存',
    accent: '#DF4F26',
    accentInk: '#B93B17',
    accentSoft: '#FCEBE5',
    mechanicLabel: '剧情冒险',
    duration: '约 50 秒',
    specimen: 'clap',
    tier: 'B',
    basePlays: 386,
    order: 4,
    featured: false,
    cta: '进片场开拍',
    zoneLabel: '隔壁 · 片场',
  },
  {
    slug: 'company-fit',
    title: '大厂 / 小厂 / 自由职业适配度',
    hook: '8 组二选一，测职场土壤',
    category: '天赋搞钱',
    accent: '#4F46E5',
    accentInk: '#3B32C4',
    accentSoft: '#ECEAFF',
    mechanicLabel: '极速二选一',
    duration: '约 35 秒',
    specimen: 'pass',
    tier: 'B',
    basePlays: 521,
    order: 5,
    featured: false,
    cta: '去测适配度',
    zoneLabel: '隔壁 · 登机口',
    isNew: true,
  },
  {
    slug: 'office-animal',
    title: '职场野生动物图鉴',
    hook: '6 幕工位观察，测你是什么动物',
    category: '社交搭子',
    accent: '#D97706',
    accentInk: '#B45309',
    accentSoft: '#FBE8C8',
    mechanicLabel: '情景投射',
    duration: '约 50 秒',
    specimen: 'guide',
    tier: 'S',
    basePlays: 1219,
    order: 6,
    featured: false,
    cta: '进图鉴观察',
    zoneLabel: '隔壁 · 标本馆',
    isNew: true,
  },
  {
    slug: 'overthink-ct',
    title: '精神内耗 CT 报告',
    hook: '5 幕扫描，测你的内耗分型',
    category: '情绪续航',
    accent: '#0E7490',
    accentInk: '#0B5C70',
    accentSoft: '#DFF3F7',
    mechanicLabel: '脑内扫描',
    duration: '约 45 秒',
    specimen: 'ct',
    tier: 'A',
    basePlays: 968,
    order: 7,
    featured: false,
    cta: '去扫脑内耗',
    zoneLabel: '隔壁 · 影像科',
    isNew: true,
  },
  {
    slug: 'hidden-talent',
    title: '你的隐藏职场天赋',
    hook: '6 幕直觉选择，测隐藏天赋',
    category: '天赋搞钱',
    accent: '#B45309',
    accentInk: '#8A3F07',
    accentSoft: '#F5E6CF',
    mechanicLabel: '直觉选择',
    duration: '约 45 秒',
    specimen: 'talent',
    tier: 'B',
    basePlays: 341,
    order: 8,
    featured: false,
    cta: '去点亮天赋',
    zoneLabel: '隔壁 · 天赋室',
    isNew: true,
  },
  {
    slug: 'work-buddy',
    title: '你的天选职场搭子寻人启事',
    hook: '5 幕快选，贴榜找天选搭子',
    category: '社交搭子',
    accent: '#E11D48',
    accentInk: '#BE123C',
    accentSoft: '#FDE7EC',
    mechanicLabel: '情景快选',
    duration: '约 40 秒',
    specimen: 'flyer',
    tier: 'A',
    basePlays: 1073,
    order: 9,
    featured: false,
    cta: '去贴寻人启事',
    zoneLabel: '隔壁 · 布告栏',
    isNew: true,
  },
  {
    slug: 'boundary-shield',
    title: '职场边界感防御测试',
    hook: '6 幕越界现场，测边界防线',
    category: '职场生存',
    accent: '#6D28D9',
    accentInk: '#5B21B6',
    accentSoft: '#EDE9FE',
    mechanicLabel: '情景防御',
    duration: '约 45 秒',
    specimen: 'shield',
    tier: 'A',
    basePlays: 894,
    order: 10,
    featured: false,
    cta: '去测边界防线',
    zoneLabel: '隔壁 · 防线站',
    isNew: true,
  },
  {
    slug: 'salary-ratio',
    title: '你的工位赚钱性价比小票',
    hook: '5 项扫码，打印回本小票',
    category: '天赋搞钱',
    accent: '#0F766E',
    accentInk: '#115E59',
    accentSoft: '#DDF4EF',
    mechanicLabel: '扫码核算',
    duration: '约 45 秒',
    specimen: 'receipt',
    tier: 'A',
    basePlays: 837,
    order: 11,
    featured: false,
    cta: '去打印小票',
    zoneLabel: '隔壁 · 收银台',
    isNew: true,
  },
  {
    slug: 'social-battery',
    title: '社交电量残余检测',
    hook: '6 幕实时掉电，测你剩几格电',
    category: '情绪续航',
    accent: '#0284C7',
    accentInk: '#0369A1',
    accentSoft: '#E0F2FE',
    mechanicLabel: '实时掉电',
    duration: '约 45 秒',
    specimen: 'battery',
    tier: 'B',
    basePlays: 468,
    order: 12,
    featured: false,
    cta: '去测社交电量',
    zoneLabel: '隔壁 · 充电站',
    isNew: true,
  },
  {
    slug: 'comm-style',
    title: '职场沟通风格诊断',
    hook: '5 幕分歧沙盘，测你的沟通说明书',
    category: '社交搭子',
    accent: '#0369A1',
    accentInk: '#075985',
    accentSoft: '#E5F2FA',
    mechanicLabel: '双轴分歧沙盘',
    duration: '约 45 秒',
    specimen: 'manual',
    tier: 'A',
    basePlays: 658,
    order: 13,
    featured: false,
    cta: '去测沟通风格',
    zoneLabel: '隔壁 · 沟通室',
    isNew: true,
  },
  {
    slug: 'friday-escape',
    title: '周五 17:55 逃生模拟器',
    hook: '17:55 开跑，准点冲出公司',
    category: '职场生存',
    accent: '#15803D',
    accentInk: '#166534',
    accentSoft: '#DCFCE7',
    mechanicLabel: '逐分钟倒计时',
    duration: '约 40 秒',
    specimen: 'exitpass',
    tier: 'B',
    basePlays: 427,
    order: 14,
    featured: false,
    cta: '去抢逃生通道',
    zoneLabel: '隔壁 · 安全出口',
    isNew: true,
  },
  {
    slug: 'side-hustle',
    title: '副业搞钱体质测试',
    hook: '6 幕下班试水，领副业许可证',
    category: '天赋搞钱',
    accent: '#B45309',
    accentInk: '#14532D',
    accentSoft: '#F6EED8',
    mechanicLabel: '下班试水模拟',
    duration: '约 45 秒',
    specimen: 'permit',
    tier: 'B',
    basePlays: 297,
    order: 15,
    featured: false,
    cta: '去领试水许可证',
    zoneLabel: '隔壁 · 工商窗口',
    isNew: true,
  },
  {
    slug: 'chill-index',
    title: '20+ 人生松弛感指数',
    hook: '6 幕紧绷瞬间，测你的松弛感',
    category: '情绪续航',
    accent: '#4D7C6F',
    accentInk: '#375F54',
    accentSoft: '#E3EEE9',
    mechanicLabel: '呼吸晴雨表',
    duration: '约 45 秒',
    specimen: 'chillpass',
    tier: 'B',
    basePlays: 254,
    order: 16,
    featured: false,
    cta: '去领通行证',
    zoneLabel: '隔壁 · 松弛站',
    isNew: true,
  },
  {
    slug: 'raise-battle',
    title: '加薪与谈 Offer 气场战',
    hook: '5 回合谈薪攻防，领战报卡',
    category: '天赋搞钱',
    accent: '#9A3412',
    accentInk: '#7C2D12',
    accentSoft: '#FBE9DC',
    mechanicLabel: '谈薪攻防模拟',
    duration: '约 45 秒',
    specimen: 'battlecard',
    tier: 'A',
    basePlays: 603,
    order: 17,
    featured: false,
    cta: '去领谈薪战报卡',
    zoneLabel: '隔壁 · 谈判桌',
    isNew: true,
  },
  {
    slug: 'monday-vibe',
    title: '周一早晨开机体检',
    hook: '5 幕早高峰测你的开机速度',
    category: '情绪续航',
    accent: '#1E3A8A',
    accentInk: '#172B66',
    accentSoft: '#E4EAF8',
    mechanicLabel: '早高峰开机自检',
    duration: '约 40 秒',
    specimen: 'bios',
    tier: 'S',
    basePlays: 1108,
    order: 18,
    featured: false,
    cta: '去测周一开机速度',
    zoneLabel: '隔壁 · 周一开机自检室',
    isNew: true,
  },
  {
    slug: 'crazy-style',
    title: '职场发疯文学体质鉴定',
    hook: '测你是哪种礼貌发疯流派',
    category: '社交搭子',
    accent: '#BE123C',
    accentInk: '#9F1239',
    accentSoft: '#FCE8EB',
    mechanicLabel: '双层发疯语录',
    duration: '约 40 秒',
    specimen: 'quote',
    tier: 'S',
    basePlays: 1384,
    order: 19,
    featured: false,
    cta: '去测你的发疯流派',
    zoneLabel: '隔壁 · 发疯文学编辑部',
    isNew: true,
  },
  {
    slug: 'decision-lens',
    title: '职场决策：直觉 vs 理性天平',
    hook: '6 组抉择，测你的决策人格',
    category: '天赋搞钱',
    accent: '#0F172A',
    accentInk: '#0F172A',
    accentSoft: '#E2E8F0',
    mechanicLabel: '光学焦距校准',
    duration: '约 45 秒',
    specimen: 'lens',
    tier: 'A',
    basePlays: 769,
    order: 20,
    featured: false,
    cta: '去校准决策天平',
    zoneLabel: '隔壁 · 决策光学室',
    isNew: true,
  },
  {
    slug: 'meeting-role',
    title: '会议室存活角色图鉴',
    hook: '5 幕拉齐会，测你的会议角色',
    category: '社交搭子',
    accent: '#4338CA',
    accentInk: '#3730A3',
    accentSoft: '#E0E7FF',
    mechanicLabel: '会议计时推演',
    duration: '约 40 秒',
    specimen: 'seat',
    tier: 'A',
    basePlays: 712,
    order: 21,
    featured: false,
    cta: '去领席位卡',
    zoneLabel: '隔壁 · 会议室观察席',
    isNew: true,
  },
];

export const LEGAL_DISCLAIMER =
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

export const S_TIER_ORDER = [
  'work-badge',
  'banwei-lab',
  'office-animal',
  'crazy-style',
  'monday-vibe',
] as const;

export const A_TIER_ORDER = [
  'work-buddy',
  'salary-ratio',
  'overthink-ct',
  'comm-style',
  'boundary-shield',
  'raise-battle',
  'decision-lens',
  'meeting-role',
] as const;

export const B_TIER_ORDER = [
  'boss-decoder',
  'survive-ep',
  'company-fit',
  'hidden-talent',
  'social-battery',
  'friday-escape',
  'side-hustle',
  'chill-index',
] as const;

export function getSitesByOrder(slugs: readonly string[]): SiteEntry[] {
  return slugs
    .map((slug) => getSite(slug))
    .filter((site): site is SiteEntry => Boolean(site));
}

export function getSite(slug: string): SiteEntry | undefined {
  return SITE_CATALOG.find((site) => site.slug === slug);
}

/** 首页筛选器只展示当前已有测试的分类，后续新增分类会自动出现 */
export function getActiveCategories(): Category[] {
  return CATEGORIES.filter((category) => SITE_CATALOG.some((site) => site.category === category));
}

/**
 * 跨测推荐轮换环：按分类错位排布，让每个测试都能均匀被推荐到。
 * 后续新增测试未列入此环时会按目录顺序自动补到环尾。
 */
const RECOMMEND_RING = [
  'boss-decoder',
  'company-fit',
  'banwei-lab',
  'overthink-ct',
  'work-badge',
  'office-animal',
  'survive-ep',
  'hidden-talent',
  'work-buddy',
  'boundary-shield',
  'salary-ratio',
  'social-battery',
  'comm-style',
  'friday-escape',
  'side-hustle',
  'chill-index',
  'raise-battle',
  'monday-vibe',
  'crazy-style',
  'decision-lens',
  'meeting-role',
];

/**
 * 跨测导流：根据当前 slug 沿轮换环顺时针取推荐，优先跨分类；
 * 同一当前测试的结果完全确定，全站每个测试彼此各被推荐 2–4 次。
 */
export function getRecommendations(slug: string, limit = 3): SiteEntry[] {
  const current = getSite(slug);
  if (!current || limit <= 0) return [];
  const ring = RECOMMEND_RING.filter((item) => Boolean(getSite(item)));
  for (const site of SITE_CATALOG) {
    if (!ring.includes(site.slug)) ring.push(site.slug);
  }
  const start = ring.indexOf(slug);
  const picked: SiteEntry[] = [];
  const take = (crossOnly: boolean) => {
    for (let step = 1; step < ring.length && picked.length < limit; step += 1) {
      const site = getSite(ring[(start + step) % ring.length]);
      if (!site || site.slug === slug || picked.some((item) => item.slug === site.slug)) continue;
      if (crossOnly && site.category === current.category) continue;
      picked.push(site);
    }
  };
  take(true);
  if (picked.length < limit) take(false);
  return picked;
}
