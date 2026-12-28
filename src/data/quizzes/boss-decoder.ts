import type { ImQuiz, ResultProfile } from '../../lib/quiz-engine/types.ts';
import {
  BOSS_DUO_INVITE_DONE_LABEL,
  BOSS_DUO_INVITE_FAIL_TOAST,
  BOSS_DUO_INVITE_LABEL,
  BOSS_DUO_INVITE_NOTE,
  BOSS_DUO_INVITE_SUB_LABEL,
  BOSS_DUO_INVITE_TOAST,
  BOSS_RESULT_TITLES,
  bossRarityView,
  buildBossInviteUrl,
  getBossDuoView,
  isBossResultId,
  parseFromBoss,
} from '../../lib/boss-decoder-duo.ts';

const results: ResultProfile[] = [
  {
    id: 'believer',
    code: 'BD-01',
    grade: 'C 级',
    title: '画饼品鉴萌新',
    subtitle: '老板说啥你信啥，饼还没咽就饱了。',
    description:
      '你的回应以配合为主，很少先确认范围和资源。愿意配合是优点，但先问清边界，才不会让「成长」变成单向消耗。',
    stats: [
      { label: '边界清晰度', value: '0%' },
      { label: '高情商周旋', value: '0%' },
      { label: '接饼次数', value: '0 / 5 次' },
    ],
    stamp: '先别全信',
    tipLabel: '高情商反杀句 · 直接抄',
    tipLines: ['「我先按您说的记下来，回头拆完排期发您确认哈。」'],
    caption:
      '老板说「这个需求很简单」，我连标点符号都信了。测完《老板话术听译器》，领到一张「画饼品鉴萌新」免疫证书。#工位研究所 #老板话术',
  },
  {
    id: 'catcher',
    code: 'BD-02',
    grade: 'B 级',
    title: '老实接饼侠',
    subtitle: '嘴上说着有数，手里已经全接了。',
    description:
      '你已经能听出一点不对劲，但大多数时候还是先接下再说。试着把「好的」换成「好的，不过……」，会轻松很多。',
    stats: [
      { label: '边界清晰度', value: '0%' },
      { label: '高情商周旋', value: '0%' },
      { label: '接饼次数', value: '0 / 5 次' },
    ],
    stamp: '收到',
    tipLabel: '高情商反杀句 · 直接抄',
    tipLines: ['「行，我接。不过手头有两件，您帮我排个优先级？」'],
    caption:
      '老板的每句「很简单」，我都认真做了三小时。测完《老板话术听译器》，领到一张「老实接饼侠」免疫证书。#工位研究所 #老板话术',
  },
  {
    id: 'half-awake',
    code: 'BD-03',
    grade: 'A 级',
    title: '半醒打工人',
    subtitle: '前半句点头，后半句开始算账。',
    description:
      '你会在配合和澄清之间来回切换，遇到强势语气时偶尔心软。把范围和截止时间问清楚，你的边界就稳了。',
    stats: [
      { label: '边界清晰度', value: '0%' },
      { label: '高情商周旋', value: '0%' },
      { label: '接饼次数', value: '0 / 5 次' },
    ],
    stamp: '谨慎接饼',
    tipLabel: '高情商反杀句 · 直接抄',
    tipLines: ['「我理解您的意思，我先把范围和节点理出来，跟您对一下。」'],
    caption:
      '老板画饼我照单全收一半，剩下一半我当场切片。测完《老板话术听译器》，领到一张「半醒打工人」免疫证书。#工位研究所 #老板话术',
  },
  {
    id: 'translator',
    code: 'BD-04',
    grade: 'S 级',
    title: '潜台词听译官',
    subtitle: '老板一开口，字幕就在脑内滚动。',
    description:
      '你擅长先确认事实再表态：范围、时间、资源都问得明白，语气还不让人难堪。属于团队里让人放心的沟通者。',
    stats: [
      { label: '边界清晰度', value: '0%' },
      { label: '高情商周旋', value: '0%' },
      { label: '接饼次数', value: '0 / 5 次' },
    ],
    stamp: '已听译',
    tipLabel: '高情商反杀句 · 直接抄',
    tipLines: ['「收到。我确认下：范围、截止时间和验收人，以免我理解偏了。」'],
    caption:
      '老板刚开口，我的字幕组已经就位。测完《老板话术听译器》，领到一张「潜台词听译官」免疫证书。#工位研究所 #老板话术',
  },
  {
    id: 'immune',
    code: 'BD-05',
    grade: 'SSS 级',
    title: '反画饼满级选手',
    subtitle: '饼刚出锅，你已经把锅盖按住了。',
    description:
      '你能稳稳接住对方的面子，同时把任务缩水到合理范围。既不硬刚也不盲从，是建设性自我倡导的高分样本。',
    stats: [
      { label: '边界清晰度', value: '0%' },
      { label: '高情商周旋', value: '0%' },
      { label: '接饼次数', value: '0 / 5 次' },
    ],
    stamp: '百毒不侵',
    tipLabel: '高情商反杀句 · 直接抄',
    tipLines: ['「可以，我按这个范围做。新增的部分我们单独排期，您看哪天合适？」'],
    caption:
      '老板的饼还没出锅，我已经把范围和排期都递回去了。测完《老板话术听译器》，领到一张「反画饼满级选手」SSS 级免疫证书。#工位研究所 #老板话术',
  },
];

function roundPercent(value: number, max: number): string {
  return `${Math.round((value / max) * 100)}%`;
}

export const bossDecoder: ImQuiz = {
  engine: 'im',
  meta: {
    slug: 'boss-decoder',
    title: '老板话术听译器',
    hook: '老板每句话，都带潜台词',
    intro: '「很简单」「有空看一眼」「年轻人多锻炼」——5 幕老板经典消息，先听译潜台词，再挑一句回他。',
    category: '职场生存',
    accent: '#2352FF',
    accentInk: '#1B3FCB',
    accentSoft: '#E8EDFF',
    mechanicLabel: '消息听译',
    duration: '约 45 秒',
    cardStyle: 'editorial',
    engine: 'im',
    howTo: ['5 幕老板经典消息', '先点「听译」破译潜台词', '挑一句回复，领免疫证书'],
    coverNote: '5 幕消息 · 约 45 秒 · 纯本地',
    scienceNote: '计分参考：语用推理中的「言外之意」（Grice implicature）× 建设性沟通中的「自我倡导」（assertive communication），仅作趣味自测。',
    resultHeading: '证书已签发，存图发群。',
    saveLabel: '保存高清证书 PNG',
    certificateTitle: '职场反画饼免疫证书',
    certificateEn: 'CERTIFICATE OF PIE-IMMUNITY',
    certificateOrg: '工位研究所 · 职场免疫中心',
    certificateLead: '兹证明已完成 5 幕老板话术听译测试：',
  },
  results,
  scenes: [
    {
      id: 's1',
      time: '周一 09:12',
      sender: '老板 · 张总',
      senderMeta: '私聊窗口',
      avatar: '张',
      kind: 'dm',
      messages: [{ from: 'boss', text: '这个需求很简单，你上午先出个感觉。' }],
      highlight: '很简单',
      subtext: '今晚下班前就要，而且大概率改到第 5 版。',
      decodeNote: '「很简单」是老板世界里的语气词，不表示难度。',
      pieLevel: 88,
      choices: [
        {
          text: '好的老板，我马上做！',
          reaction: '你秒回了「好的」。三秒后老板补刀：「顺便把另外两个也做了。」',
          scores: { boundary: 0, tact: 2 },
          passive: true,
        },
        {
          text: '收到，大概几点要？',
          reaction: '老板：「不急，下班前。」——原来「上午」只是口头禅。',
          scores: { boundary: 1, tact: 3 },
        },
        {
          text: '行，先确认范围、截止时间和验收人。',
          reaction: '三连问完，老板把「很简单」改成「周三前给初版」。饼当场缩水。',
          scores: { boundary: 4, tact: 3 },
        },
        {
          text: '这么简单，您先做个示范？',
          reaction: '老板笑了：「我先看看你的思路。」好家伙，饼又圆回来了。',
          scores: { boundary: 2, tact: 0 },
        },
      ],
    },
    {
      id: 's2',
      time: '周二 18:47',
      sender: '老板 · 张总',
      senderMeta: '私聊窗口',
      avatar: '张',
      kind: 'dm',
      messages: [{ from: 'boss', text: '年轻人多锻炼，这个项目就交给你了，出了问题也是成长。' }],
      highlight: '年轻人多锻炼',
      subtext: '活全归你，资源没有，锅也顺便一起背。',
      decodeNote: '「成长」是加班费的同义词，而且不支持提现。',
      pieLevel: 95,
      choices: [
        {
          text: '谢谢老板栽培！',
          reaction: '你接下了「成长」。当晚它长成了 42 页需求文档。',
          scores: { boundary: 0, tact: 2 },
          passive: true,
        },
        {
          text: '能学到东西就行，我接。',
          reaction: '老板立刻转发 3 个群：「@你 这块全归你了。」成长来得比工资快。',
          scores: { boundary: 1, tact: 2 },
          passive: true,
        },
        {
          text: '锻炼可以，资源、人手和署名也给配齐？',
          reaction: '老板愣住：「你倒是想得挺全。」这句话被记进了「有想法」小本本。',
          scores: { boundary: 4, tact: 2 },
        },
        {
          text: '那我把成长点和交付标准写进周报。',
          reaction: '你发了一份「成长目标清单」。老板回：先做起来，别写那么细。',
          scores: { boundary: 2, tact: 4 },
        },
      ],
    },
    {
      id: 's3',
      time: '周三 21:03',
      sender: '项目冲锋群（28）',
      senderMeta: '工作大群',
      avatar: '冲',
      kind: 'group',
      messages: [
        { from: 'boss', text: '周末有空看一眼就行，不用特意回。' },
        { from: 'system', text: '群里 27 人已读，0 人回复' },
      ],
      highlight: '有空看一眼',
      subtext: '周六早上 9 点前必须看完，并且回得比谁都快。',
      decodeNote: '「不用特意回」=「我等着看谁先回」。',
      pieLevel: 91,
      choices: [
        {
          text: '好的，我周末盯着。',
          reaction: '「不用特意回」的意思是「必须回，还要快」。',
          scores: { boundary: 0, tact: 2 },
          passive: true,
        },
        {
          text: '收到，周日晚上我统一看一遍。',
          reaction: '老板：「要不等不及，周六上午吧。」边界往后挪了 24 小时。',
          scores: { boundary: 2, tact: 3 },
        },
        {
          text: '周六我有安排，周日 20 点前反馈可以吗？',
          reaction: '老板：「行吧，那周日。」时间被钉死，周末保住一半。',
          scores: { boundary: 4, tact: 4 },
        },
        {
          text: '有空就看，没空就周一处理。',
          reaction: '群里安静三秒。老板补了一句：「那周一早上我先看。」',
          scores: { boundary: 3, tact: 1 },
        },
      ],
    },
    {
      id: 's4',
      time: '周四 10:15',
      sender: '老板 · 张总',
      senderMeta: '私聊窗口',
      avatar: '张',
      kind: 'dm',
      messages: [{ from: 'boss', text: '预算就这么多，你发挥一下主观能动性。' }],
      highlight: '主观能动性',
      subtext: '钱一分不加，活一点不少，最好你自己再贴点。',
      decodeNote: '「主观能动性」翻译成大白话：自己想办法，别找我。',
      pieLevel: 86,
      choices: [
        {
          text: '好的，我想办法挤一挤。',
          reaction: '你挤的是自己的时间。老板很满意，预算一分没动。',
          scores: { boundary: 0, tact: 2 },
          passive: true,
        },
        {
          text: '预算不够的话，优先保哪一项？',
          reaction: '老板：「都要保。」空气安静了，你默默打开了排期表。',
          scores: { boundary: 2, tact: 3 },
        },
        {
          text: '那我把范围砍到预算能兜住的部分，附两个方案。',
          reaction: '老板看完两个方案：「早这么干不就好了。」其实是你帮他把锅端稳了。',
          scores: { boundary: 4, tact: 4 },
        },
        {
          text: '行，我试试看。',
          reaction: '「试试看」是职场最贵的词，最后都会变成「周五要」。',
          scores: { boundary: 0, tact: 1 },
          passive: true,
        },
      ],
    },
    {
      id: 's5',
      time: '周五 17:52',
      sender: '老板 · 张总',
      senderMeta: '私聊窗口',
      avatar: '张',
      kind: 'dm',
      messages: [{ from: 'boss', text: '我们不提倡加班，但今晚这个事比较急。' }],
      highlight: '不提倡加班',
      subtext: '今晚留下来做完，而且没有调休，明天照常到。',
      decodeNote: '「不提倡」只是态度，「今晚」才是重点。',
      pieLevel: 97,
      choices: [
        {
          text: '好的，我留下来弄完。',
          reaction: '17:53 你取消了晚饭。18:30 老板走了。19:40 事情才刚开始。',
          scores: { boundary: 0, tact: 2 },
          passive: true,
        },
        {
          text: '明白，大概需要多久？我评估下要不要改期。',
          reaction: '老板：「两小时吧。」你看了看表，又看了看准点下班的自己。',
          scores: { boundary: 2, tact: 3 },
        },
        {
          text: '今晚做可以，那周一早上我晚点到，先报备。',
          reaction: '老板：「……行吧。」你第一次把「急」明码标价。',
          scores: { boundary: 4, tact: 3 },
        },
        {
          text: '这个急的定义是？能明早十点前吗？',
          reaction: '老板：「其实……也不是不行。」原来「今晚」的保质期只有 3 秒。',
          scores: { boundary: 3, tact: 2 },
        },
      ],
    },
  ],
  resolve(answers) {
    const boundary = answers.reduce((sum, index, sceneIndex) => {
      const scene = this.scenes[sceneIndex];
      return sum + (scene?.choices[index]?.scores.boundary ?? 0);
    }, 0);
    if (boundary <= 4) return 'believer';
    if (boundary <= 9) return 'catcher';
    if (boundary <= 14) return 'half-awake';
    if (boundary <= 17) return 'translator';
    return 'immune';
  },
  decorate(answers, result) {
    let boundary = 0;
    let tact = 0;
    let passive = 0;
    answers.forEach((choiceIndex, sceneIndex) => {
      const choice = this.scenes[sceneIndex]?.choices[choiceIndex];
      if (!choice) return;
      boundary += choice.scores.boundary;
      tact += choice.scores.tact;
      if (choice.passive) passive += 1;
    });
    return {
      ...result,
      stats: [
        { label: '边界清晰度', value: roundPercent(boundary, 20), note: '敢把范围与时间说清' },
        { label: '高情商周旋', value: roundPercent(tact, 18), note: '不伤和气地表达立场' },
        { label: '接饼次数', value: `${passive} / 5 次`, note: '照单全收的回应' },
      ],
    };
  },
  duo: {
    parseFrom: parseFromBoss,
    buildInviteUrl: buildBossInviteUrl,
    getReport: getBossDuoView,
    getTitle: (id) => (isBossResultId(id) ? BOSS_RESULT_TITLES[id] : ''),
    bannerText: (otherTitle) => `收到「${otherTitle}」发来的反画饼段位挑战 · 测测你俩谁更清醒`,
    inviteLabel: BOSS_DUO_INVITE_LABEL,
    inviteDoneLabel: BOSS_DUO_INVITE_DONE_LABEL,
    inviteSubLabel: BOSS_DUO_INVITE_SUB_LABEL,
    quickInviteLabel: '邀请反画饼',
    inviteToast: BOSS_DUO_INVITE_TOAST,
    inviteFailToast: BOSS_DUO_INVITE_FAIL_TOAST,
    inviteNote: BOSS_DUO_INVITE_NOTE,
    kicker: '双人反画饼默契对比 · DUO PIE-DEFENSE',
    myRoleLabel: '我',
    otherRoleLabel: '对方',
    scoreSuffix: '反画饼默契指数',
    tipLabel: '合拍建议',
    privacyNote: '仅在本机浏览器中对比，不上传任何数据。',
    captionPrefix: '双人反画饼默契',
  },
  rarity: (resultId) => (isBossResultId(resultId) ? bossRarityView(resultId) : null),
};
