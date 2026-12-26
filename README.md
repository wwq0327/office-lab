# 工位研究所 · 职场趣味测试集合站

职场很苦，但还是得笑着。工位上的小物件，对应 6 场可玩的趣味测试：

| 路由 | 测试 | 时长 |
| --- | --- | --- |
| `/` | 首页：画廊目录 + 分类筛选 | — |
| `/boss-decoder/` | 《老板话术听译器》：5 幕老板消息，先听译潜台词再回复，领「职场反画饼免疫证书」 | 约 45 秒 |
| `/work-badge/` | 《打工人出厂设置》：10 幕仿真职场 IM，9 种人格，领高清工牌 | 约 60 秒 |
| `/banwei-lab/` | 《班味浓度化验单》：2 滑块 + 2 多选 + 1 快问快答，出仿真化验单 | 约 45 秒 |
| `/survive-ep/` | 《你在公司能活过第几集？》：5 回合职场冒险，KPI / 精神值 / 人缘实时结算，6 种结局 + 定档海报 | 约 50 秒 |
| `/company-fit/` | 《大厂 / 小厂 / 自由职业适配度》：8 组极速二选一 + 土壤天平，5 种职场栖息地 + 登机牌 | 约 35 秒 |
| `/office-animal/` | 《职场野生动物图鉴》：6 幕工位生态观察情景投射 + 生态观察员手记，可返回上一题，6 种职场野生动物 + 自然博物馆图鉴卡 | 约 50 秒 |

- 线上地址：https://wanqing.wang/office-lab/（部署后生效）
- 仓库：https://github.com/wwq0327/office-lab

## 本地开发

```bash
pnpm install
pnpm dev
```

## 验证与子路径构建

```bash
pnpm check && pnpm typecheck && BASE_PATH=/office-lab pnpm build
node scripts/verify-office-animal.mjs
BASE_PATH=/office-lab pnpm preview
```

## 存图说明

测试结果页在桌面端会自动下载高清 PNG，同时弹出预览层；手机端（含微信 / 小红书内置浏览器）直接在预览层长按图片即可保存。

## 声明

本测试为职场趣味测评，仅供娱乐与自我觉察，不作为医学或专业心理诊疗参考。

## 自动部署

推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages。
