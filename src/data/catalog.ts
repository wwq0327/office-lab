export type Category = '职场生存' | '情绪续航' | '天赋搞钱' | '社交搭子';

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
  | 'receipt';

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
    featured: true,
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
    featured: false,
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
    featured: false,
    cta: '去打印小票',
    zoneLabel: '隔壁 · 收银台',
    isNew: true,
  },
];

export const LEGAL_DISCLAIMER =
  '本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考';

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
  'overthink-ct',
  'work-badge',
  'work-buddy',
  'office-animal',
  'hidden-talent',
  'boundary-shield',
  'survive-ep',
  'banwei-lab',
  'company-fit',
  'salary-ratio',
];

/**
 * 跨测导流：根据当前 slug 沿轮换环顺时针取推荐，优先跨分类；
 * 同一当前测试的结果完全确定，全站 11 个测试彼此各被推荐 3 次。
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
