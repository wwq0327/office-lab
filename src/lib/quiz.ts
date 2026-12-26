export type Dimension = 'boundary' | 'composure' | 'savvy' | 'drive';

export type Scores = Record<Dimension, number>;

export type ChatMessage =
  | {
      kind: 'text';
      sender: string;
      text: string;
      roleTag?: string;
    }
  | {
      kind: 'voice';
      sender: string;
      duration: string;
      transcript: string;
      unread?: boolean;
    }
  | {
      kind: 'file';
      sender: string;
      fileName: string;
      fileMeta: string;
      fileExt: string;
    }
  | {
      kind: 'mention';
      sender: string;
      mentionLabel: string;
      text: string;
    }
  | {
      kind: 'calendar';
      sender: string;
      monthLabel: string;
      dayLabel: string;
      title: string;
      schedule: string;
      meta: string;
    }
  | {
      kind: 'system';
      text: string;
    };

export interface Reaction {
  replyFrom?: string;
  replyText?: string;
  narrator: string;
  moodTag: string;
}

export interface Option {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
  replyBubble: string;
  isAction?: boolean;
  os: string;
  weights: Partial<Scores>;
  reaction: Reaction;
}

export interface Question {
  id: number;
  channelType: 'dm' | 'group' | 'meeting' | 'notice';
  channelName: string;
  channelMeta: string;
  avatarText: string;
  avatarTone: string;
  time: string;
  unread?: string;
  statusTag: string;
  messages: ChatMessage[];
  options: Option[];
}

export interface Personality {
  id: string;
  code: string;
  title: string;
  en: string;
  department: string;
  rank: string;
  stampText: string;
  color: string;
  tint: string;
  verdict: string;
  hrNote: string;
  prescription: string;
  partner: string;
  nemesis: string;
  shareLead: string;
  stats: {
    pot: number;
    slack: number;
    bulletproof: number;
    onTime: number;
  };
  profile: Scores;
}

export const DIMENSIONS: Record<Dimension, string> = {
  boundary: '边界感',
  composure: '情绪稳态',
  savvy: '工位机灵度',
  drive: '职场表现欲',
};

export const STAT_LABELS = [
  { key: 'pot', label: '抗锅耐受力', hint: '黑锅飞来时的闪避与格挡' },
  { key: 'slack', label: '摸鱼隐蔽度', hint: '带薪喘气还不露馅的功力' },
  { key: 'bulletproof', label: '情绪防弹值', hint: '被「在吗」暴击后的回血速度' },
  { key: 'onTime', label: '准点下班率', hint: '到点合上电脑的果断程度' },
] as const;

export type StatKey = (typeof STAT_LABELS)[number]['key'];

export const QUESTIONS: Question[] = [
  {
    id: 1,
    channelType: 'dm',
    channelName: '老板 · Kevin',
    channelMeta: '直属上级 · 在线',
    avatarText: 'K',
    avatarTone: '#3B4A59',
    time: '周五 17:55',
    unread: '2',
    statusTag: '高频预警',
    messages: [
      { kind: 'text', sender: '老板 · Kevin', text: '在吗' },
      { kind: 'text', sender: '老板 · Kevin', text: '有个事想跟你碰一下，就两分钟' },
    ],
    options: [
      {
        key: 'A',
        text: '秒回「在的老板」，火速藏好摸鱼窗口',
        replyBubble: '在的老板！您说～',
        os: '手速比理智快三秒',
        weights: { drive: 3, composure: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '[微笑] 那打个语音？',
          narrator: '辞职信又写了一遍，手却稳稳按了接听。',
          moodTag: '条件反射',
        },
      },
      {
        key: 'B',
        text: '深吸一口气，回「在的，您说」',
        replyBubble: '在的，您说，方便打字吗',
        os: '先稳住，别自己加戏',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '没事，就问周一 PPT 放哪了',
          narrator: '虚惊一场，心率四秒回正。',
          moodTag: '恒温稳态',
        },
      },
      {
        key: 'C',
        text: '假装没看见，拎包到电梯口再回',
        replyBubble: '刚离开工位，不急的话周一处理～',
        os: '下班窗口，不接急活',
        weights: { boundary: 3, savvy: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '行，周一再说，周末愉快',
          narrator: '晚风一吹，这班瞬间值回票价。',
          moodTag: '极限脱身',
        },
      },
      {
        key: 'D',
        text: '先私聊搭子：「Kevin 找你没？」',
        replyBubble: '救命，Kevin 问我在吗，啥情况？',
        isAction: true,
        os: '没情报的秒回都是裸奔',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          replyFrom: '工位搭子 · 阿哲',
          replyText: '别慌，他就想借个投影线',
          narrator: '多问一句，省下一整晚胃痛。',
          moodTag: '情报先行',
        },
      },
    ],
  },
  {
    id: 2,
    channelType: 'group',
    channelName: '核心业务大群 (186)',
    channelMeta: '142 人已读 · 全员装死',
    avatarText: '群',
    avatarTone: '#5E6B52',
    time: '周一 09:42',
    unread: '99+',
    statusTag: '语音压迫',
    messages: [
      {
        kind: 'mention',
        sender: '部门总监 · Mark',
        mentionLabel: '@所有人',
        text: '周末复盘的新思路，这周节奏拉满',
      },
      {
        kind: 'voice',
        sender: '部门总监 · Mark',
        duration: '59"',
        transcript: '语音转文字：嗯…底层逻辑呢，还是要找准抓手…',
        unread: true,
      },
      { kind: 'system', text: '群里安静了四分钟，没人当出头鸟' },
    ],
    options: [
      {
        key: 'A',
        text: '倍速听完，整理三点发回大群',
        replyBubble: '收到！三点重点：1 对齐抓手 2 拆里程碑 3 周三交稿',
        os: '全场装死，这波我先露脸',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '部门总监 · Mark',
          replyText: '[强] 总结到位，按这个推进',
          narrator: '48 个「收到」刷屏，47 人在心里谢你。',
          moodTag: '高光控场',
        },
      },
      {
        key: 'B',
        text: '转文字扫一眼，没点名就放心了',
        replyBubble: '（悄咪咪看完全文，把大群折叠）',
        isAction: true,
        os: '没点我名，就是没叫我',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          narrator: '红点一划，这阵风就吹不到你工位。',
          moodTag: '佛系免伤',
        },
      },
      {
        key: 'C',
        text: '小群问搭子：「59 秒说了啥？」',
        replyBubble: '（三人小群）有人听了吗？我耳机没电',
        isAction: true,
        os: '真相只在小群流通',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          replyFrom: '三人摸鱼小群 · 阿哲',
          replyText: '就一句：周三前交表，其他都是氛围组',
          narrator: '一分钟省下 58 秒废话。',
          moodTag: '信息降噪',
        },
      },
      {
        key: 'D',
        text: '先苟着，等别人回了再跟「收到」',
        replyBubble: '收到',
        os: '人群是最好的防弹衣',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          narrator: '「收到」混进队形，零存在感完美打卡。',
          moodTag: '人群隐身',
        },
      },
    ],
  },
  {
    id: 3,
    channelType: 'group',
    channelName: '跨部门攻坚群 (19)',
    channelMeta: '老板刚进群 · 已读可见',
    avatarText: '协',
    avatarTone: '#A54A3A',
    time: '周二 14:20',
    unread: '3',
    statusTag: '飞锅现场',
    messages: [
      { kind: 'system', text: '协作方 · Tony 邀请 老板 · Kevin 加入群聊' },
      {
        kind: 'mention',
        sender: '协作方 · Tony',
        mentionLabel: '@你',
        text: '老板问进度呢，我们早备好了，就等你们最终确认哈 🙏',
      },
    ],
    options: [
      {
        key: 'A',
        text: '直接甩出带时间戳的截图和记录',
        replyBubble: '同步下时间线：上周五已发确认稿，截图见上～',
        os: '平时留痕，就为这一秒',
        weights: { savvy: 3, drive: 1 },
        reaction: {
          replyFrom: '协作方 · Tony',
          replyText: '哈哈看漏了！马上补马上补',
          narrator: '干脆利落一记反杀，空气都清新了。',
          moodTag: '证据焊死',
        },
      },
      {
        key: 'B',
        text: '先私聊 Tony 递台阶，再回大群',
        replyBubble: '（私聊 Tony）上周五那版发你邮箱啦，先对下口径？',
        isAction: true,
        os: '留点体面，以后还共事',
        weights: { composure: 3, savvy: 1 },
        reaction: {
          replyFrom: '协作方 · Tony',
          replyText: '哎呀没翻到，谢啦！我去群里更正',
          narrator: '锅原路退回，还赚了个人情。',
          moodTag: '体面拆弹',
        },
      },
      {
        key: 'C',
        text: '笑眯眯回：「排期是上周五那版哟～」',
        replyBubble: '配合没问题～确认稿上周五已发，排期按补齐数据后走哈',
        os: '加点波浪号，软钉子更稳',
        weights: { boundary: 3, savvy: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '行，Tony 抓紧补齐，别卡下游',
          narrator: '没说一句重话，字字都带刺。',
          moodTag: '温柔反击',
        },
      },
      {
        key: 'D',
        text: '趁机拉张交接清单，顺手定规矩',
        replyBubble: '已建共享进度表，责任人、截止时间都在里面了',
        os: '危机就是舞台',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '这表拉得好，后面按这个盯',
          narrator: '锅掀了，还顺手升了个项目经理。',
          moodTag: '反客为主',
        },
      },
    ],
  },
  {
    id: 4,
    channelType: 'dm',
    channelName: '需求方 · Rachel',
    channelMeta: '品牌部 · 正在输入',
    avatarText: 'R',
    avatarTone: '#8C6239',
    time: '周三 16:48',
    unread: '1',
    statusTag: '返工暴击',
    messages: [
      {
        kind: 'file',
        sender: '需求方 · Rachel',
        fileName: 'Q3增长方案_v12_终极定稿_真的不改了.pptx',
        fileMeta: '48.6 MB · 刚发来',
        fileExt: 'PPTX',
      },
      {
        kind: 'text',
        sender: '需求方 · Rachel',
        text: '刚跟老大过了一遍，还是第一版有最初的感觉，麻烦切回 V1 哈，辛苦宝子～',
      },
    ],
    options: [
      {
        key: 'A',
        text: '面无表情回「好的」，捞出 V1 备份',
        replyBubble: '好的，我把 V1 整理一下发你～',
        os: '情绪不能比工资先崩',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          replyFrom: '需求方 · Rachel',
          replyText: '爱你！！效率太高了',
          narrator: '「V1_千万别删」又封神了。',
          moodTag: '早有防备',
        },
      },
      {
        key: 'B',
        text: '先问清：「V1 要保留哪些点呀？」',
        replyBubble: '收到～这次锁定 V1 的核心原因是？我记下来免得返工',
        os: '不留字据，明天就到 V13',
        weights: { savvy: 3, drive: 1 },
        reaction: {
          replyFrom: '需求方 · Rachel',
          replyText: '哈哈好，我拉个邮件写清标准！',
          narrator: '一句话堵住 V13 的诞生。',
          moodTag: '防返工锁',
        },
      },
      {
        key: 'C',
        text: '温柔定调：「那定稿就锁 V1 咯」',
        replyBubble: '收到～终版就锁 V1 啦，再改咱们重新排期哦',
        os: '笑着把返工次数清零',
        weights: { boundary: 3, savvy: 1 },
        reaction: {
          replyFrom: '需求方 · Rachel',
          replyText: '嗯嗯一定，这次肯定定稿！',
          narrator: '微笑立好护城河，工时保住了。',
          moodTag: '体面划线',
        },
      },
      {
        key: 'D',
        text: '给 V1 换封面，改名「经典回归版」',
        replyBubble: '我把 V1 升级成「经典回归版」，半小时发你！',
        os: '包装够新，回头路也叫升级',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '需求方 · Rachel',
          replyText: '哇高级多了！老大肯定买账',
          narrator: '一分旧稿，卖出十分溢价。',
          moodTag: '包装大师',
        },
      },
    ],
  },
  {
    id: 5,
    channelType: 'meeting',
    channelName: '每日站会 · 3 号会议室',
    channelMeta: '进行中 · 11 人在线',
    avatarText: '会',
    avatarTone: '#3F6A6B',
    time: '周四 09:32',
    statusTag: '点名时刻',
    messages: [
      { kind: 'system', text: '实况：卡点在隔壁组，三天没审批，组长正坐对面喝美式' },
      {
        kind: 'text',
        sender: '组长 · Allen',
        roleTag: '主持人',
        text: '到你了，同步下进度。卡点今天下班前能闭环吗？',
      },
    ],
    options: [
      {
        key: 'A',
        text: '实话实说：「我们好了，等在隔壁审批」',
        replyBubble: '我这边已完成，卡在隔壁审批，麻烦帮推一下',
        os: '问题不上桌，老实人背锅',
        weights: { drive: 3, boundary: 1 },
        reaction: {
          replyFrom: '隔壁组长',
          replyText: '咳…我马上点通过',
          narrator: '对面端咖啡的手微微一抖。',
          moodTag: '坦荡上桌',
        },
      },
      {
        key: 'B',
        text: '投屏三栏清单：已完成 / 阻塞 / 协调',
        replyBubble: '已完成 85%，唯一阻塞标红：等审批',
        os: '表格不会说谎',
        weights: { savvy: 3, composure: 1 },
        reaction: {
          replyFrom: '组长 · Allen',
          replyText: '清晰，散会拉个五分钟小会',
          narrator: '像播报航班一样冷静，全场安心。',
          moodTag: '清晰拆解',
        },
      },
      {
        key: 'C',
        text: '轻描淡写：「正常推进，有进展同步」',
        replyBubble: '主线正常，有个审批在对齐，好了我更新',
        os: '早会不是辩论赛',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          replyFrom: '组长 · Allen',
          replyText: '好，下一位',
          narrator: '十秒安全过关，没揽新活。',
          moodTag: '极简通关',
        },
      },
      {
        key: 'D',
        text: '报风险，再顺手递上 B 计划',
        replyBubble: '等在审批，中午前过就今天闭环；不行我先跑备选',
        os: '先铺退路，最省心',
        weights: { composure: 3, savvy: 1 },
        reaction: {
          replyFrom: '组长 · Allen',
          replyText: '靠谱，有备选我就不慌了',
          narrator: '全组血压最高时，你自带降温贴。',
          moodTag: '定海神针',
        },
      },
    ],
  },
  {
    id: 6,
    channelType: 'dm',
    channelName: '工位搭子 · 阿哲',
    channelMeta: '茶水间前线 · 仅你可见',
    avatarText: '哲',
    avatarTone: '#6B5A7E',
    time: '午休 12:34',
    unread: '2',
    statusTag: '茶水间情报',
    messages: [
      {
        kind: 'text',
        sender: '工位搭子 · 阿哲',
        text: '别回头！刚听 HR 聊组织调整，咱们楼层下月可能「动态优化」',
      },
      {
        kind: 'text',
        sender: '工位搭子 · 阿哲',
        text: '是不是隔壁业务线？手里的瑞幸突然不甜了',
      },
    ],
    options: [
      {
        key: 'A',
        text: '立刻支棱，把半年业务风向盘一遍',
        replyBubble: '上季度预算缩减就不对劲，边吃边盘',
        os: '信息差是职场保暖内衣',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '工位搭子 · 阿哲',
          replyText: '还得是你，烤肉店我占好位了',
          narrator: '别人吃瓜，你吃出一份研报。',
          moodTag: '嗅觉拉满',
        },
      },
      {
        key: 'B',
        text: '回个「啊这…」，不打听不站队',
        replyBubble: '啊这…先别自己吓自己，消息还没落地呢',
        os: '我只是准点干饭的群众',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          replyFrom: '工位搭子 · 阿哲',
          replyText: '也是，天塌了有高个子顶着，干饭去',
          narrator: '不入风暴，工位延年益寿第一秘诀。',
          moodTag: '安全退场',
        },
      },
      {
        key: 'C',
        text: '回个吃瓜表情，顺手打开简历',
        replyBubble: '哇真的假的[吃瓜]（已默默打开简历文档）',
        os: '瓜可以吃，降落伞先叠好',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          narrator: '简历补上两个项目，心里踏实 80%。',
          moodTag: '居安思危',
        },
      },
      {
        key: 'D',
        text: '岔开话题：「先想想中午吃啥」',
        replyBubble: '别内耗啦，管不了架构，还管不了午饭吗！',
        os: '不预支焦虑，午饭才是真的',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          replyFrom: '工位搭子 · 阿哲',
          replyText: '被你一说饿了，加份酥肉！',
          narrator: '一顿热饭，治好俩人精神内耗。',
          moodTag: '人间松弛',
        },
      },
    ],
  },
  {
    id: 7,
    channelType: 'group',
    channelName: '部门通知群 (47)',
    channelMeta: '全员在线 · 撤回倒计时',
    avatarText: '通',
    avatarTone: '#B85A2C',
    time: '周四 15:11',
    unread: '4',
    statusTag: '大型社死',
    messages: [
      { kind: 'system', text: '你把「敬请知悉」打成了「敬请窒息」，全员公告已发出' },
      { kind: 'text', sender: '同事 · 小林', text: '哈哈哈哈哈救命，已截图留念' },
      { kind: 'text', sender: '同事 · 佳佳', text: '发自肺腑的错别字，建议别改 😂' },
    ],
    options: [
      {
        key: 'A',
        text: '大方接梗：「截图版权费五块」',
        replyBubble: '各位别白嫖截图哈，版权费五块，买奶茶 [狗头]',
        os: '自己先笑，尴尬就追不上',
        weights: { composure: 3, drive: 1 },
        reaction: {
          replyFrom: '部门通知群 (47)',
          replyText: '全群刷屏「哈哈哈」，老板也发了个 [破涕为笑]',
          narrator: '社死现场，秒变高情商标杆。',
          moodTag: '自嘲封神',
        },
      },
      {
        key: 'B',
        text: '两秒撤回，重发「输入法叛变了」',
        replyBubble: '（已撤回）更正：敬请知悉。输入法刚叛变了哈 🙏',
        os: '抢救速度决定尊严厚度',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          replyFrom: '同事 · 小林',
          replyText: '手速真快，我假装没截到 [捂脸]',
          narrator: '教科书级灭火，三十秒后没人记得。',
          moodTag: '光速抢救',
        },
      },
      {
        key: 'C',
        text: '锁屏去茶水间，半小时后发正事盖楼',
        replyBubble: '（离线二十分钟，回来默默发了份排期表）',
        isAction: true,
        os: '只要我不看，社死就不存在',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          narrator: '回来时群已经在拼下午茶了。冷处理永远滴神。',
          moodTag: '冷处理大师',
        },
      },
      {
        key: 'D',
        text: '顺势做成表情包，以后通知标配',
        replyBubble: '以后五百字长通知，统一用「敬请窒息」收尾！',
        os: '黑历史运营一下就是 IP',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '同事 · 佳佳',
          replyText: '哈哈哈以后最期待看你发通知！',
          narrator: '一次手滑，干成部门年度热梗。',
          moodTag: '自带热梗',
        },
      },
    ],
  },
  {
    id: 8,
    channelType: 'notice',
    channelName: 'HRBP · Vivi',
    channelMeta: '企业文化官 · 群公告',
    avatarText: 'V',
    avatarTone: '#A87A32',
    time: '周六 10:06',
    unread: '1',
    statusTag: '周末团建',
    messages: [
      {
        kind: 'calendar',
        sender: 'HRBP · Vivi',
        monthLabel: 'SAT',
        dayLabel: '周六',
        title: '凝心聚力 · 城郊湿地 8 公里徒步',
        schedule: '本周六 13:30-18:00 · 大巴统一出发',
        meta: '老板已接受 · 标注「自愿报名」',
      },
      {
        kind: 'mention',
        sender: 'HRBP · Vivi',
        mentionLabel: '@所有人',
        text: '完全自愿哦～不来的私聊报备下原因，积极接龙呀 🌸',
      },
    ],
    options: [
      {
        key: 'A',
        text: '第一个接龙，顺手订好农家菜',
        replyBubble: '1. 我报名！旁边农家菜 4.9 分，要订位吗～',
        os: '气氛组永不缺席',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: 'HRBP · Vivi',
          replyText: '太棒啦，果然你最给力 🌸',
          narrator: '全场唯一自带满格电量的人类。',
          moodTag: '满电营业',
        },
      },
      {
        key: 'B',
        text: '先装没看见，周五下午再看风向',
        replyBubble: '（划走，决定周五下午四点再探头）',
        isAction: true,
        os: '「自愿」二字，值得细品',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          narrator: '周五只有 4 人接龙，活动悄悄改聚餐了。',
          moodTag: '静观其变',
        },
      },
      {
        key: 'C',
        text: '拉三个同事，共建「错峰请假理由库」',
        replyBubble: '（小群）我约了拔智齿，你们别跟我撞哈',
        isAction: true,
        os: '团结，就是周末能躺平',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          replyFrom: 'HRBP · Vivi',
          replyText: '好的呢，注意休息呀～',
          narrator: '四人错峰报备，无一撞车。被窝颁你勋章。',
          moodTag: '错峰请假',
        },
      },
      {
        key: 'D',
        text: '大方回：「周六有安排，去不了啦」',
        replyBubble: 'Vivi 辛苦啦，周六有安排去不了，祝大家玩得开心～',
        os: '周末本来就属于我',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          replyFrom: 'HRBP · Vivi',
          replyText: '没问题呀，下次再约～',
          narrator: '你发现不心虚，就没人真为难你。',
          moodTag: '清醒拒载',
        },
      },
    ],
  },
  {
    id: 9,
    channelType: 'dm',
    channelName: '老板 · Kevin',
    channelMeta: '会议邀请',
    avatarText: 'K',
    avatarTone: '#396653',
    time: '周四 17:10',
    unread: '1',
    statusTag: '1对1面谈',
    messages: [
      {
        kind: 'calendar',
        sender: '老板 · Kevin',
        monthLabel: '1-1',
        dayLabel: '明天',
        title: '1-on-1 聊聊近期状态',
        schedule: '明天 16:00-16:30 · 玻璃小会议室 B',
        meta: '仅 2 人参加',
      },
      {
        kind: 'text',
        sender: '老板 · Kevin',
        text: '别紧张，随便聊聊最近状态，不用准备材料',
      },
    ],
    options: [
      {
        key: 'A',
        text: '嘴上说好，连夜肝三页复盘和规划',
        replyBubble: '好的老板，明天见！（连夜拉出三页复盘）',
        os: '「不用准备」＝「你最好准备了」',
        weights: { drive: 3, savvy: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '（会后）你想得很透，下个项目多带一点',
          narrator: '一场随便聊聊，聊成晋升铺垫。',
          moodTag: '有备无患',
        },
      },
      {
        key: 'B',
        text: '先探口风：「您想重点聊哪块？」',
        replyBubble: '收到～有想重点同步的板块吗，我先理理',
        os: '考前先打听考纲',
        weights: { savvy: 3, boundary: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '主要想听听你对新流程的吐槽，别紧张',
          narrator: '提前拿到真题范围，今晚能睡好觉。',
          moodTag: '精准探风',
        },
      },
      {
        key: 'C',
        text: '如实聊节奏，把边界和期待摆上桌',
        replyBubble: '正好我有些协作节奏和资源支持的想法想请教',
        os: '你评估我，我也评估这份工作',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          replyFrom: '老板 · Kevin',
          replyText: '好，我就爱听真话，明天敞开聊',
          narrator: '不卑不亢，反而赢得尊重。',
          moodTag: '平等对话',
        },
      },
      {
        key: 'D',
        text: '不焦虑，带杯拿铁从容赴约',
        replyBubble: '好呀，明天四点会议室 B 见～',
        os: '兵来将挡，水豚从不内耗',
        weights: { composure: 3, drive: 1 },
        reaction: {
          narrator: '没预演十万字小剧场。松弛比满屏笔记更有用。',
          moodTag: '从容赴约',
        },
      },
    ],
  },
  {
    id: 10,
    channelType: 'notice',
    channelName: '工位打卡助手',
    channelMeta: '今日最后一幕 · 写字楼大堂',
    avatarText: '卡',
    avatarTone: '#345163',
    time: '18:31',
    statusTag: '签退瞬间',
    messages: [
      { kind: 'system', text: '签退成功 · 18:31:02 · 今日工时已达标' },
      {
        kind: 'text',
        sender: '工位打卡助手',
        text: '推开旋转门，晚风扑面。兜里的工作手机忽然震了一下：',
      },
    ],
    options: [
      {
        key: 'A',
        text: '开启勿扰，戴上降噪耳机走人',
        replyBubble: '（长按开启「下班免打扰」，切到最爱的歌）',
        isAction: true,
        os: '工牌一摘，人类重启',
        weights: { boundary: 3, composure: 1 },
        reaction: {
          narrator: '音乐一响，你又变回闪闪发光的自己。',
          moodTag: '人类重启',
        },
      },
      {
        key: 'B',
        text: '瞄一眼确认不是火情，边走边复盘',
        replyBubble: '（确认只是系统日报，安心走向地铁站）',
        isAction: true,
        os: '复盘魂发作，好在没吃亏',
        weights: { savvy: 3, drive: 1 },
        reaction: {
          narrator: '晚风里给自己打个 95 分，今天通关。',
          moodTag: '通关结算',
        },
      },
      {
        key: 'C',
        text: '停三秒，把最后一句「收到」回完',
        replyBubble: '好的收到，明天一早推进！',
        os: '闭环强迫症，最后一步不能塌',
        weights: { drive: 3, composure: 1 },
        reaction: {
          narrator: '红点清零！现在专心决定晚饭吃啥。',
          moodTag: '丝滑闭环',
        },
      },
      {
        key: 'D',
        text: '看都不看，抬头看晚霞',
        replyBubble: '（手机塞回包底，先去买杯热甜水）',
        isAction: true,
        os: '工作谋生，晚霞才是生活',
        weights: { composure: 3, boundary: 1 },
        reaction: {
          narrator: '职场苦，晚风甜。今晚先当快乐小狗。',
          moodTag: '晚风治愈',
        },
      },
    ],
  },
];

export const PERSONALITIES: Personality[] = [
  {
    id: 'capybara',
    code: 'WK-2026-01',
    title: '情绪稳定水豚',
    en: 'CALM CAPYBARA',
    department: '情绪吞咽部',
    rank: '资深恒温专员 P6',
    stampText: '情绪稳定(装的)',
    color: '#546B48',
    tint: '#E9EFE4',
    verdict: '天塌了先让它自由落体，你负责在工位上慢慢眨眼。',
    hrNote: '连吃八条 59 秒语音也能稳住呼吸，但下班会在地铁站盯着灯箱发呆十分钟。',
    prescription: '世界再吵，慢半拍是在省电。今晚少消化一点，先吃口热乎的。',
    partner: '野生救火队长（TA 冲锋，你稳场）',
    nemesis: '把「紧急」当标点、十分钟问一次进度的人',
    shareLead: '确诊「情绪吞咽部 · 资深恒温专员」，谁在我工位装了监控？',
    stats: { pot: 94, slack: 68, bulletproof: 98, onTime: 74 },
    profile: { boundary: 56, composure: 84, savvy: 33, drive: 28 },
  },
  {
    id: 'ninja',
    code: 'WK-2026-02',
    title: '已读不回忍者',
    en: 'READ-RECEIPT NINJA',
    department: '已读不回特勤组',
    rank: '首席隐身官 L5',
    stampText: '下班即失联',
    color: '#2F4D5E',
    tint: '#E4ECF0',
    verdict: '弹窗在你眼里只是白噪音。不回，是在等对方自己想通。',
    hrNote: '18:30 准点消失，却从没耽误过正事，堪称部门边界感活化石。',
    prescription: '秒回不等于专业。该静音就静音，晚风和好觉都比小红点重要。',
    partner: '带薪喝水艺术家（挨着坐能静音一天）',
    nemesis: '发「在吗」三分钟没回就连环弹语音的人',
    shareLead: '正式入职「已读不回特勤组」，下班后请勿全网寻人',
    stats: { pot: 76, slack: 95, bulletproof: 86, onTime: 96 },
    profile: { boundary: 86, composure: 54, savvy: 40, drive: 22 },
  },
  {
    id: 'architect',
    code: 'WK-2026-03',
    title: 'PPT 建筑师',
    en: 'DECK ARCHITECT',
    department: '叙事包装研究院',
    rank: '首席画饼结构师 P8',
    stampText: '对齐颗粒度',
    color: '#B34130',
    tint: '#F6E7E2',
    verdict: '事可以还在草稿箱，汇报的底层逻辑必须严丝合缝。',
    hrNote: '能把「还没开始」说成「策略发散期」，最怕一句「随便做做就行」。',
    prescription: '把事讲漂亮是天赋，但不必每页都完美对齐。你本人就挺拿得出手。',
    partner: '会议室点头永动机（你搭台，TA 鼓掌）',
    nemesis: '嘴上「随便做做」，却让你改到 V12 的人',
    shareLead: '被鉴定为「叙事包装研究院 · 首席画饼结构师」，建议颁我鲁班奖',
    stats: { pot: 74, slack: 32, bulletproof: 62, onTime: 44 },
    profile: { boundary: 34, composure: 35, savvy: 52, drive: 82 },
  },
  {
    id: 'nodder',
    code: 'WK-2026-04',
    title: '会议室点头永动机',
    en: 'PERPETUAL NODDER',
    department: '表面配合事务司',
    rank: '资深点头专员 P5',
    stampText: '表面收到',
    color: '#9C702B',
    tint: '#F5ECDC',
    verdict: '三小时大会，你靠「嗯、对、收到」完成全部社交。',
    hrNote: '情绪价值输出极稳，手机备忘录里藏着全楼最厚的吐槽合集。',
    prescription: '总在暖场的人最容易累。今天试着说一次「这个我暂时接不了」。',
    partner: 'PPT 建筑师（TA 抛金句，你接话茬）',
    nemesis: '散会前五分钟突然要「重新对齐方向」的人',
    shareLead: '确诊「表面配合事务司 · 资深点头专员」，嘴上收到内心已离职',
    stats: { pot: 80, slack: 46, bulletproof: 88, onTime: 52 },
    profile: { boundary: 34, composure: 66, savvy: 44, drive: 56 },
  },
  {
    id: 'water-artist',
    code: 'WK-2026-05',
    title: '带薪喝水艺术家',
    en: 'PAID HYDRATIONIST',
    department: '窝囊费核算中心',
    rank: '带薪呼吸工程师 L4',
    stampText: '带薪呼吸许可',
    color: '#427374',
    tint: '#E3F0EF',
    verdict: '一天八杯水，杯杯喝在工时刀刃上，保温杯永远在岗。',
    hrNote: '精准掌握咖啡机、洗手间信号与老板巡场规律，摸鱼补贴算得明明白白。',
    prescription: '会给自己留喘息空隙，是成年人的了不起。多喝水，多看窗外。',
    partner: '已读不回忍者（一个接水，一个放风）',
    nemesis: '路过工位顺口让你「顺手拉个表」的人',
    shareLead: '喜提「带薪呼吸许可」，窝囊费核算中心喝水艺术家报到',
    stats: { pot: 72, slack: 98, bulletproof: 82, onTime: 94 },
    profile: { boundary: 68, composure: 52, savvy: 30, drive: 32 },
  },
  {
    id: 'firefighter',
    code: 'WK-2026-06',
    title: '野生救火队长',
    en: 'WILDFIRE RESPONDER',
    department: '兜底应急特战队',
    rank: '首席背锅灭火官 P7',
    stampText: '先救活再说',
    color: '#B55528',
    tint: '#F6E8DE',
    verdict: '哪里冒烟哪里有你，问题是十次救火九次火不是你点的。',
    hrNote: '拆弹能力全组顶尖，连擦三次屁股后会进入「只发句号」模式。',
    prescription: '能扛事是底气，但不是所有盘子都归你接。今晚让点火的人自己吹凉。',
    partner: '情绪稳定水豚（你狂奔，TA 递冰美式）',
    nemesis: '丢下「你帮盯下哈」就失联的人',
    shareLead: '刚领「兜底应急特战队」工牌，十次救火九次不是我点的',
    stats: { pot: 98, slack: 30, bulletproof: 54, onTime: 38 },
    profile: { boundary: 38, composure: 32, savvy: 82, drive: 48 },
  },
  {
    id: 'assassin',
    code: 'WK-2026-07',
    title: '礼貌性社恐刺客',
    en: 'POLITE LONE WOLF',
    department: '低功耗社交部',
    rank: '无痛退场执行官 L6',
    stampText: '礼貌勿扰',
    color: '#6A5B7C',
    tint: '#EDE8F2',
    verdict: '每句「好的呢～」都礼貌挑不出错，退场轻得像没来过。',
    hrNote: '能用六个字温柔终结一切寒暄，一听「破冰自我介绍」就想逃生。',
    prescription: '不用逼自己变社交达人，安静又有分寸本身就很迷人。',
    partner: '人间清醒观察员（一个眼神就懂）',
    nemesis: '在电梯里突然问「周末带带我」的社交悍匪',
    shareLead: '测出「低功耗社交部 · 无痛退场执行官」，最礼貌的语气划最清的线',
    stats: { pot: 70, slack: 86, bulletproof: 58, onTime: 88 },
    profile: { boundary: 68, composure: 34, savvy: 72, drive: 24 },
  },
  {
    id: 'observer',
    code: 'WK-2026-08',
    title: '人间清醒观察员',
    en: 'CLEAR-EYED OBSERVER',
    department: '职场真相存档处',
    rank: '首席吃瓜精算师 P7',
    stampText: '看破不说破',
    color: '#34614E',
    tint: '#E3EFE9',
    verdict: '第三版改稿就看穿了一切，只是笑着不拆穿，顺手存档加密。',
    hrNote: '能从一次「随便聊聊」里，听出未来半年的组织走势，内心已写完复盘。',
    prescription: '看得太透会累。偶尔关掉分析雷达，笨拙地开心一会儿也很好。',
    partner: '礼貌性社恐刺客（一个递情报，一个守秘密）',
    nemesis: '大谈「都是一家人」，一谈涨薪就失忆的人',
    shareLead: '原来我是「职场真相存档处 · 首席吃瓜精算师」，看破不说破',
    stats: { pot: 90, slack: 72, bulletproof: 92, onTime: 76 },
    profile: { boundary: 50, composure: 60, savvy: 62, drive: 28 },
  },
  {
    id: 'vibe-captain',
    code: 'WK-2026-09',
    title: '全员气氛组组长',
    en: 'MORALE CAPTAIN',
    department: '工位急救搞笑局',
    rank: '首席冷场终结者 L6',
    stampText: '苦中作乐',
    color: '#B55B34',
    tint: '#F6E8E0',
    verdict: '班再苦，也挡不住你甩出的神级表情包，全组笑点由你续命。',
    hrNote: '能把冷场救成名场面的润滑剂，只是逗笑完自己常默默刷手机。',
    prescription: '谢谢你把沉重托住，但不开心时不用营业。今天换别人来哄你。',
    partner: '会议室点头永动机（你抛梗，TA 笑场）',
    nemesis: '你活跃气氛半天，TA 冷冷回一个「。」的人',
    shareLead: '领到「工位急救搞笑局」工牌，职场再苦也要笑着发表情包',
    stats: { pot: 66, slack: 38, bulletproof: 78, onTime: 50 },
    profile: { boundary: 58, composure: 33, savvy: 55, drive: 55 },
  },
];

export const MAX_WEIGHT: Scores = (() => {
  const totals: Scores = { boundary: 0, composure: 0, savvy: 0, drive: 0 };
  for (const question of QUESTIONS) {
    for (const option of question.options) {
      for (const key of Object.keys(totals) as Dimension[]) {
        totals[key] = Math.max(totals[key], option.weights[key] ?? 0);
      }
    }
  }
  return totals;
})();

export function scoreAnswers(answers: number[]): Scores {
  const raw: Scores = { boundary: 0, composure: 0, savvy: 0, drive: 0 };
  answers.forEach((optionIndex, questionIndex) => {
    const option = QUESTIONS[questionIndex]?.options[optionIndex];
    if (!option) return;
    for (const key of Object.keys(raw) as Dimension[]) {
      raw[key] += option.weights[key] ?? 0;
    }
  });
  const normalized = {} as Scores;
  for (const key of Object.keys(raw) as Dimension[]) {
    const maxPossible = MAX_WEIGHT[key] * QUESTIONS.length;
    normalized[key] = Math.min(100, Math.round((raw[key] / maxPossible) * 150));
  }
  return normalized;
}

export interface MatchResult {
  personality: Personality;
  scores: Scores;
  stats: Personality['stats'];
  confidence: number;
}

const STAT_KEYS: StatKey[] = ['pot', 'slack', 'bulletproof', 'onTime'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function matchPersonality(answers: number[]): MatchResult {
  const scores = scoreAnswers(answers);
  let best = PERSONALITIES[0];
  let bestDistance = Infinity;

  for (const candidate of PERSONALITIES) {
    let sumSq = 0;
    for (const key of Object.keys(scores) as Dimension[]) {
      const diff = scores[key] - candidate.profile[key];
      sumSq += diff * diff;
    }
    const distance = Math.sqrt(sumSq);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }

  const stats = { ...best.stats };
  for (const statKey of STAT_KEYS) {
    const delta =
      ((scores.composure + scores.savvy - scores.boundary - scores.drive) / 4) * 0.08 +
      (statKey === 'onTime' ? (scores.boundary - 65) * 0.12 : 0) +
      (statKey === 'slack' ? (scores.boundary - 65) * 0.14 : 0) +
      (statKey === 'pot' ? (scores.savvy - 65) * 0.1 : 0) +
      (statKey === 'bulletproof' ? (scores.composure - 65) * 0.12 : 0);
    stats[statKey] = clamp(best.stats[statKey] + delta, 18, 99);
  }

  const confidence = clamp(100 - bestDistance * 0.75, 62, 99);
  return { personality: best, scores, stats, confidence };
}

export function buildShareCaption(nickname: string, result: MatchResult): string {
  const p = result.personality;
  return [
    `${p.shareLead}`,
    `🪪 工牌：${nickname}｜${p.title}（${p.department} · ${p.rank}）`,
    `🔴 检验红章：【${p.stampText}】`,
    `💬 出厂判词：“${p.verdict}”`,
    `🤝 天选搭子：${p.partner}`,
    `来测你的出厂工牌 👉 https://wanqing.wang/office-lab/work-badge/`,
  ].join('\n');
}
