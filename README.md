# 工位研究所 · 职场趣味测试集合站

职场很苦，但还是得笑着。工位上的小物件，对应 11 场可玩的趣味测试：

| 路由 | 测试 | 时长 |
| --- | --- | --- |
| `/` | 首页：画廊目录 + 分类筛选 | — |
| `/boss-decoder/` | 《老板话术听译器》：5 幕老板消息，先听译潜台词再回复，领「职场反画饼免疫证书」 | 约 45 秒 |
| `/work-badge/` | 《打工人出厂设置》：10 幕仿真职场 IM，9 种人格，领高清工牌 | 约 60 秒 |
| `/banwei-lab/` | 《班味浓度化验单》：2 滑块 + 2 多选 + 1 快问快答，出仿真化验单 | 约 45 秒 |
| `/survive-ep/` | 《你在公司能活过第几集？》：5 回合职场冒险，KPI / 精神值 / 人缘实时结算，6 种结局 + 定档海报 | 约 50 秒 |
| `/company-fit/` | 《大厂 / 小厂 / 自由职业适配度》：8 组极速二选一 + 土壤天平，5 种职场栖息地 + 登机牌 | 约 35 秒 |
| `/office-animal/` | 《职场野生动物图鉴》：6 幕工位生态观察情景投射 + 生态观察员手记，可返回上一题，6 种职场野生动物 + 自然博物馆图鉴卡 | 约 50 秒 |
| `/overthink-ct/` | 《精神内耗 CT 报告》：3 幕脑内循环频率拉杆 + 2 幕深夜脑内弹幕多选，实时大脑内存占用条，4 维反刍指数 + 5 种内耗分型 + 脑内 CT 扫描胶片报告卡 | 约 45 秒 |
| `/hidden-talent/` | 《你的隐藏职场天赋 · 盖洛普轻量版》：5 幕高光瞬间直觉二选一 + 第 6 幕终极底牌 1–2 项，顶部四维星图实时点亮，6 种高光人设 + 职场隐藏天赋星图卡（可抄简历金句） | 约 45 秒 |
| `/work-buddy/` | 《你的天选职场搭子寻人启事》：搭子雷达 · 5 幕工位双人场景 4 选 1（可返回上一题），5 种天选搭子 + 复古街头寻搭启事（带可撕应聘纸条区） | 约 40 秒 |
| `/boundary-shield/` | 《职场边界感防御测试》：盾牌防线仪 · 6 幕越界现场 3 档应对（可返回上一题），5 种边界人设 + 边界防御说明书（含 3 句可复制高情商拒绝话术） | 约 45 秒 |
| `/salary-ratio/` | 《你的工位赚钱性价比小票》：收银台扫码核算 · 5 项体感指标 4 档点选（可返回上一题，顶部实时小票预览栏），5 种账单结论 + 锯齿热敏小票（最大扣分项 + 立刻回本小建议 + 条码） | 约 45 秒 |

- 线上地址：https://wanqing.wang/office-lab/
- 仓库：https://github.com/wwq0327/office-lab

## 本地开发

```bash
pnpm install
pnpm dev
```

## 验证与子路径构建

```bash
pnpm check && pnpm typecheck && BASE_PATH=/office-lab pnpm build
node scripts/verify-overthink-ct.mjs
node scripts/verify-hidden-talent.mjs
node scripts/verify-work-buddy.mjs
node scripts/verify-boundary-shield.mjs
node scripts/verify-salary-ratio.mjs
BASE_PATH=/office-lab pnpm preview
```

## 存图说明

测试结果页在桌面端会自动下载高清 PNG，同时弹出预览层；手机端（含微信 / 小红书内置浏览器）直接在预览层长按图片即可保存。

## 声明

本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。

## 自动部署

推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages。
