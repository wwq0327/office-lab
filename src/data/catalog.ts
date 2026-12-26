export type Category = '职场生存' | '情绪续航' | '天赋搞钱' | '社交搭子';

export type EngineId = 'im';

export type ResultCardStyle = 'editorial';

export type SpecimenKind = 'badge' | 'lab' | 'clap' | 'chat' | 'pass' | 'guide';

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

/** 跨测导流：优先推新上线测试，再补其他站，始终避开当前测试 */
export function getRecommendations(slug: string, limit = 3): SiteEntry[] {
  const fresh = SITE_CATALOG.filter((site) => site.slug !== slug && site.isNew);
  const rest = SITE_CATALOG.filter((site) => site.slug !== slug && !site.isNew);
  return [...fresh, ...rest].slice(0, limit);
}
